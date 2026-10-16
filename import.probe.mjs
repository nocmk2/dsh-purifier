/**
 * Purifier imports — the probe, driven end to end.
 *
 * `lib/import/` is the code under test and `lib/import-probe.js` is the
 * experiment; this script is what runs it in a real host. It builds a scratch
 * profile of its own (never the one you are using), links this checkout into
 * it, boots the harness with the probe's overlay, and reads back the report the
 * row wrote.
 *
 * What it proves, in the order the checks come back: that a listing sees every
 * agent's sessions, that an import writes a log the installed Session package
 * accepts, that the log's tail is balanced, that the session is filed under the
 * project it ran in, that the session query adopts it, and that the agent loop
 * resumes it — which is the difference between importing a conversation and
 * importing a transcript.
 *
 * The fixture home and the sessions root both live under a temporary directory
 * of this run's own, so nothing here reads or writes the history of the machine
 * it runs on.
 *
 * Usage:
 *   node import.probe.mjs           # build the scratch profile, boot, report
 *   node import.probe.mjs --keep    # leave the fixture home and the report
 */

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const keep = process.argv.includes('--keep')
const PROFILE = process.env.DSH_PURIFIER_IMPORT_PROFILE ?? 'purifier-import-probe'
const HOME = process.env.DSH_HOME ?? path.join(process.env.HOME ?? '', '.dsh')
const PROFILE_DIR = path.join(HOME, 'profiles', PROFILE)
/** One temporary root per run: the fixture home, the session logs, the report. */
const ROOT = process.env.DSH_PURIFIER_IMPORT_ROOT ?? fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-purifier-import-'))
const FIXTURE_HOME = path.join(ROOT, 'home')
const SESSIONS = path.join(ROOT, 'sessions')
const STORAGES = path.join(ROOT, 'storages')
const REPORT = path.join(ROOT, 'report.json')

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
	fs.writeFileSync(path.join(PROFILE_DIR, 'package.json'), `${JSON.stringify(MANIFEST, undefined, 2)}\n`)
}

/**
 * Boot the scratch profile with the probe overlay and return its output. The
 * boot reaches a model request it has no credentials for, which is expected:
 * the row does its work at activation, and the failure afterwards is the
 * prompt, not the probe.
 * @returns the combined stdout and stderr.
 */
function boot() {
	const args = [
		PROFILE,
		'--patch', path.join(here, 'test', 'import.patch.yml'),
		'call core_probe',
	]
	try {
		return execFileSync('dsh', args, {
			cwd: here,
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'pipe'],
			timeout: 300000,
			env: {
				...process.env,
				DSH_PURIFIER_IMPORT_HOME: FIXTURE_HOME,
				DSH_PURIFIER_IMPORT_SESSIONS: SESSIONS,
				DSH_PURIFIER_IMPORT_STORAGES: STORAGES,
				DSH_PURIFIER_IMPORT_REPORT: REPORT,
			},
		})
	} catch (error) {
		return `${error.stdout ?? ''}${error.stderr ?? ''}`
	}
}

function main() {
	if (!fs.existsSync(path.join(here, 'lib', 'import-probe.js'))) {
		console.error('probe: lib/import-probe.js is missing — this script drives that row, not a copy of it.')
		return 1
	}
	fs.rmSync(FIXTURE_HOME, { recursive: true, force: true })
	fs.rmSync(SESSIONS, { recursive: true, force: true })
	fs.rmSync(STORAGES, { recursive: true, force: true })
	fs.rmSync(REPORT, { force: true })
	seedProfile()
	try {
		execFileSync('dsh', ['plugin', '--profile', PROFILE, 'install'], { cwd: PROFILE_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 300000 })
	} catch (error) {
		console.error(`probe: could not install the scratch profile — ${String(error.stderr ?? error)}`)
		return 1
	}

	const output = boot()
	check('the profile boots with every entry active', !output.includes('did not activate'), output.split('\n').find(line => line.includes('did not activate')) ?? '')

	let report
	try {
		report = JSON.parse(fs.readFileSync(REPORT, 'utf8'))
	} catch {
		report = undefined
	}
	if (report === undefined) {
		console.error(`${lines.join('\n')}\nprobe: the row wrote no report at ${REPORT}`)
		console.error(output.split('\n').slice(-20).join('\n'))
		return 1
	}
	for (const entry of report.checks ?? []) check(`${entry.detail === '' ? '' : ''}${entry.label}`, entry.ok === true, entry.detail)
	if (report.error !== '') check('the probe ran to the end', false, `${report.error} ${JSON.stringify(report.stack ?? [])}`)
	check('eleven sessions were written', (report.created ?? []).length === 11, String((report.created ?? []).length))
	check('every written session was resumed by the agent loop', (report.resumed ?? []).length === (report.created ?? []).length, `${(report.resumed ?? []).length} of ${(report.created ?? []).length}`)

	console.log(lines.join('\n'))
	console.log(failures.length === 0
		? `\nprobe: all ${lines.length} import checks passed — fixture home ${FIXTURE_HOME}`
		: `\nprobe: ${failures.length} of ${lines.length} import checks failed`)
	if (!keep) fs.rmSync(ROOT, { recursive: true, force: true })
	return failures.length === 0 ? 0 : 1
}

process.exit(main())
