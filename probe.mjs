/**
 * Purifier core — the probe, driven end to end.
 *
 * `lib/core.js` is the question; this script is the experiment. It builds a
 * scratch profile of its own (never the one you are using), links this checkout
 * into it, boots a real host with both probe overlays, and reads back the two
 * report files the rows write — one for the top-level mount, one for the mount
 * inside a preset's isolated group.
 *
 * What it proves, in the order the answers arrive:
 *
 *   1. Code in this checkout can import harness runtime packages. A linked
 *      package is outside the profile tree, so the specifier only resolves
 *      because `package.json` declares it as a peer.
 *   2. A row can register a model-facing tool through the real registry, and
 *      the registry hands the definition back and projects it into the schema
 *      the model is shown.
 *   3. A row can provide a service of its own into a preset's isolated realm —
 *      the shape every orchestration engine here uses.
 *   4. A preset's child row can name a subpath of this bundle, and two mounts
 *      of the same module can coexist because each lands in its own layer.
 *
 * It does not prove the model can call the tool: a scratch profile carries no
 * credentials, so the boot reaches the first model request and stops there. The
 * tool's schema is in the projection by then, which is what the check reads.
 *
 * Usage:
 *   node probe.mjs             # create/refresh the scratch profile and run
 *   node probe.mjs --keep      # leave the reports in /tmp for reading
 */

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const keep = process.argv.includes('--keep')
const PROFILE = process.env.DSH_PURIFIER_PROBE_PROFILE ?? 'purifier-probe'
const HOME = process.env.DSH_HOME ?? path.join(process.env.HOME ?? '', '.dsh')
const PROFILE_DIR = path.join(HOME, 'profiles', PROFILE)
const REPORT = process.env.DSH_PURIFIER_PROBE_REPORT ?? '/tmp/dsh-purifier-probe.json'
/** Each mount also writes its own file, named by its Loader entry id. */
const TOP_REPORT = REPORT.replace(/\.json$/, '-purifier-core-probe.json')
const PRESET_REPORT = REPORT.replace(/\.json$/, '-core-probe-row.json')

const failures = []
const lines = []

/**
 * Record one assertion.
 * @param label - what is being asserted.
 * @param ok - whether it held.
 * @param detail - what was actually seen, when that is worth printing.
 */
function check(label, ok, detail = '') {
	lines.push(`${ok ? 'ok  ' : 'FAIL'}  ${label}${detail === '' ? '' : ` — ${detail}`}`)
	if (!ok) failures.push(label)
}

/** The scratch profile's manifest: the two shipped layers plus this bundle. */
const MANIFEST = {
	name: `dsh-profile-${PROFILE}`,
	private: true,
	dependencies: { 'dsh-purifier': `link:${here}` },
	dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-headless', 'dsh-purifier'] } },
}

const WORKSPACE = 'packages:\n  - .\n\nnodeLinker: hoisted\nautoInstallPeers: false\n'
const CORDIS = '# dsh profile root — composed from patches; edit cordis.patch.yml instead.\n[]\n'
const PATCH = '# Your patch layer for this dsh profile, applied after every bundle layer.\n[]\n'

/** Write the profile scaffolding that is missing, without touching what exists. */
function seedProfile() {
	fs.mkdirSync(PROFILE_DIR, { recursive: true })
	const write = (name, text) => {
		const at = path.join(PROFILE_DIR, name)
		if (!fs.existsSync(at)) fs.writeFileSync(at, text)
	}
	write('pnpm-workspace.yaml', WORKSPACE)
	write('cordis.yml', CORDIS)
	write('cordis.patch.yml', PATCH)
	// The manifest is this script's own: it is rewritten every run so a moved
	// checkout stays linked rather than pointing at the previous path.
	fs.writeFileSync(path.join(PROFILE_DIR, 'package.json'), JSON.stringify(MANIFEST, undefined, 2) + '\n')
}

/**
 * Boot the scratch profile with both overlays and return its output.
 * @returns the combined stdout and stderr.
 */
function boot() {
	const args = [
		PROFILE,
		'--patch', path.join(here, 'probe.patch.yml'),
		'--patch', path.join(here, 'probe.preset.yml'),
		'call core_probe',
	]
	try {
		return execFileSync('dsh', args, { cwd: here, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 300000 })
	} catch (error) {
		// A failed model request is expected here: the boot is what is under test.
		return `${error.stdout ?? ''}${error.stderr ?? ''}`
	}
}

/**
 * Read one report, or report what is wrong with it.
 * @param at - the report path.
 * @returns the parsed report, or undefined.
 */
function readReport(at) {
	try {
		return JSON.parse(fs.readFileSync(at, 'utf8'))
	} catch {
		return undefined
	}
}

/** Assert one mount's report. */
function checkMount(label, report) {
	if (report === undefined) {
		check(`${label}: report written`, false, 'the row never activated')
		return
	}
	check(`${label}: runtime import resolved`, report.defineTool === 'function', `defineTool is ${report.defineTool}`)
	check(`${label}: tool registered`, report.registered === true, String(report.registered))
	check(`${label}: tool in the model-facing schema`, report.visible === true, String(report.visible))
}

function main() {
	if (!fs.existsSync(path.join(here, 'lib', 'probe.js'))) {
		console.error('probe: lib/probe.js is missing — this script drives that row, not a copy of it.')
		return 1
	}
	seedProfile()
	try {
		execFileSync('dsh', ['plugin', '--profile', PROFILE, 'install'], { cwd: PROFILE_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 300000 })
	} catch (error) {
		console.error(`probe: could not install the scratch profile — ${String(error.stderr ?? error)}`)
		return 1
	}
	if (!keep) for (const at of [REPORT, TOP_REPORT, PRESET_REPORT]) if (fs.existsSync(at)) fs.unlinkSync(at)

	const output = boot()
	check('the profile boots with every entry active', !output.includes('did not activate'), output.split('\n').find(line => line.includes('did not activate')) ?? '')

	const top = readReport(TOP_REPORT)
	const preset = readReport(PRESET_REPORT)
	checkMount('top-level row', top)
	checkMount('preset row', preset)
	check('the preset mount reached the engine service', typeof preset?.coreService === 'string' && preset.coreService.startsWith('purifierCore@'), String(preset?.coreService))
	check('the preset mount reached the worker path', preset?.services?.subagents === 'object', String(preset?.services?.subagents))
	check('the two mounts are distinct entries', top?.entry === 'purifier-core-probe' && preset?.entry === 'core-probe-row', `${top?.entry} / ${preset?.entry}`)

	console.log(lines.join('\n'))
	console.log(failures.length === 0
		? `\nprobe: all ${lines.length} checks passed — profile ${PROFILE}, reports in /tmp`
		: `\nprobe: ${failures.length} of ${lines.length} checks failed`)
	return failures.length === 0 ? 0 : 1
}

process.exit(main())
