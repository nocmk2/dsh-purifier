/**
 * Purifier core — the engine's own check, driven end to end.
 *
 * The engine's decisions are not model behaviour, so they should not need a
 * model to check. This script boots a scratch profile with a stubbed workflow
 * seam, lets the harness inside it run every scenario, and reports what held:
 * readiness scheduling, completion policies, repair passes, blocked
 * propagation, mode rules, plan validation, and what an independent rejection
 * does to a node that met its own contract.
 *
 * It shares the probe's scratch profile — the same bundle, a different overlay
 * — and never touches the profile you are using.
 *
 * Usage:
 *   node core.test.mjs          # boot the test composition and read the result
 *   node core.test.mjs --keep   # leave the result file for reading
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
const REPORT = process.env.DSH_PURIFIER_CORE_REPORT ?? '/tmp/dsh-purifier-core-test.json'
const MODES_REPORT = process.env.DSH_PURIFIER_MODES_REPORT ?? '/tmp/dsh-purifier-modes-test.json'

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
	fs.writeFileSync(path.join(PROFILE_DIR, 'package.json'), JSON.stringify(MANIFEST, undefined, 2) + '\n')
}

/**
 * Boot the scratch profile with the test overlay and return its output.
 * @returns the combined stdout and stderr.
 */
function boot() {
	const args = [PROFILE, '--patch', path.join(here, 'test', 'core.patch.yml'), 'core engine test']
	try {
		return execFileSync('dsh', args, { cwd: here, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 300000 })
	} catch (error) {
		// The model request fails without credentials; the mount and the harness are what is under test.
		return `${error.stdout ?? ''}${error.stderr ?? ''}`
	}
}

function main() {
	if (!fs.existsSync(path.join(here, 'lib', 'core', 'index.js'))) {
		console.error('core test: lib/core/index.js is missing — this script drives it, not a copy.')
		return 1
	}
	seedProfile()
	try {
		execFileSync('dsh', ['plugin', '--profile', PROFILE, 'install'], { cwd: PROFILE_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 300000 })
	} catch (error) {
		console.error(`core test: could not install the scratch profile — ${String(error.stderr ?? error)}`)
		return 1
	}
	if (!keep && fs.existsSync(REPORT)) fs.unlinkSync(REPORT)
	if (!keep && fs.existsSync(MODES_REPORT)) fs.unlinkSync(MODES_REPORT)

	const output = boot()
	const activated = !output.includes('did not activate')
	const read = (at) => {
		try {
			return JSON.parse(fs.readFileSync(at, 'utf8'))
		} catch {
			return undefined
		}
	}
	const report = read(REPORT)
	const modes = read(MODES_REPORT)

	if (report === undefined || modes === undefined) {
		console.error(`core test: ${report === undefined ? 'the engine harness' : 'the modes harness'} wrote no result — the composition did not mount.`)
		console.error(output.split('\n').filter(line => line.trim() !== '').slice(-12).join('\n'))
		return 1
	}
	console.log('— the engine —')
	console.log(report.lines.join('\n'))
	console.log('\n— the modes —')
	console.log(modes.lines.join('\n'))
	const allFailures = [...report.failures, ...modes.failures]
	if (!activated) {
		const complained = output.split('\n').find(line => line.includes('did not activate')) ?? ''
		console.log(`FAIL  the profile boots with every entry active — ${complained}`)
		allFailures.push('the profile boots with every entry active')
	}
	const total = report.lines.length + modes.lines.length + (activated ? 0 : 1)
	console.log(allFailures.length === 0
		? `\ncore test: all ${total} checks passed — ${report.batches} workflow batches, profile ${PROFILE}`
		: `\ncore test: ${allFailures.length} of ${total} checks failed`)
	return allFailures.length === 0 ? 0 : 1
}

process.exit(main())
