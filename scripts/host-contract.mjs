#!/usr/bin/env node
/**
 * The host contract, as the host itself reports it.
 *
 * `dsh --profile <probe> --dump-config-schema` composes the profile's bundles and
 * then asks each row's `Config` what it is. Three kinds of answer matter here:
 *
 *   - a row the inspector reports `unsupported` — a `Config` the host could not
 *     read at all. This bundle's own row must never be one: it is the shape the
 *     settings page and the Loader's config validation stand on.
 *   - an `error` diagnostic on a path this bundle does not own — the shipped
 *     `@deepseek-ai/dsh-agent-preset` rows report `unrecognized Loader tree
 *     carrier` in 0.2.2-rc.3, and so does the official `web` profile with no
 *     bundle of ours in it. Those are allowlisted by path; anything new is a
 *     failure.
 *   - a `warning` — reported, never fatal.
 *
 * The command's own exit code is NOT the gate: the upstream carrier errors keep it
 * at 1 on a composition that is behaving. The gate is the two sets above.
 *
 * Running it needs a `dsh` on PATH and a profile that links this bundle. Both are
 * local conveniences, so a checkout without them skips rather than fails — the
 * point is to catch drift where the host is present, not to make CI depend on one
 * developer's install. Pass `--from <file>` to judge a dump that is already on
 * disk instead of running the host.
 */

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'

/**
 * One composed row, as the schema dump reports it.
 * @typedef {{ path?: string, id?: string, name?: string, status?: string }} ComposedRow
 */

/**
 * One diagnostic the inspector printed.
 * @typedef {{ path?: string, level?: string, message?: string }} ReportDiagnostic
 */

/**
 * The `x-cordis` half of the dump: what the host made of every row.
 * @typedef {{ entries?: ComposedRow[], diagnostics?: ReportDiagnostic[], complete?: boolean }} CordisReport
 */

/** The profile the check composes: base + headless + this bundle, and nothing else. */
const PROFILE = process.env.DSH_CONTRACT_PROFILE ?? 'purifier-probe'

/** The profiles root the CLI itself reads. */
const HOME = process.env.DSH_HOME ?? path.join(homedir(), '.dsh')

/**
 * Error paths this bundle does not own and cannot fix: the shipped agent-preset
 * rows report their own carrier shape, in this profile and in the official `web`
 * one alike. A new error path is drift.
 */
const ALLOWED_ERROR_PATHS = new Set(['/98', '/99', '/100'])

/** What the run concluded, one line per rule. */
const lines = []

/** Say one line on stdout.
 * @param {string} line
 */
function say(line) {
	lines.push(line)
	console.log(line)
}

/** Read `--from <file>` and make sure the value is not another flag.
 * @param {string[]} argv
 * @returns {string | null}
 */
function fromArgument(argv) {
	const at = argv.indexOf('--from')
	if (at < 0) return null
	const value = argv[at + 1]
	if (value === undefined || value.startsWith('--')) throw new Error('--from requires a path')
	return value
}

/** Compose the probe profile and return the dump, or null when it cannot run here.
 * @param {string[]} args
 * @returns {string | null}
 */
function compose(args) {
	const from = fromArgument(args)
	if (from !== null) {
		if (!existsSync(from)) throw new Error(`--from: no such file: ${from}`)
		return readFileSync(from, 'utf8')
	}
	const probe = path.join(HOME, 'profiles', PROFILE, 'package.json')
	if (!existsSync(probe)) {
		say(`skip: no probe profile at ${probe} (set DSH_HOME or create one that links this bundle)`)
		return null
	}
	const bin = process.env.DSH_CONTRACT_BIN ?? 'dsh'
	const probeRun = spawnSync(bin, ['--profile', PROFILE, '--dump-config-schema'], {
		encoding: 'utf8',
		maxBuffer: 64 * 1024 * 1024,
		timeout: 120_000,
	})
	if (probeRun.error !== undefined && /** @type {NodeJS.ErrnoException} */ (probeRun.error).code === 'ENOENT') {
		say(`skip: no \`${bin}\` on PATH (set DSH_CONTRACT_BIN to the launcher)`)
		return null
	}
	if (probeRun.error !== undefined) throw probeRun.error
	// stderr carries the diagnostics the inspector chose to print; the JSON on
	// stdout carries the same report in a form that can be counted.
	return probeRun.stdout
}

/** Judge one dump, returning the number of rules that failed.
 * @param {string} text
 * @returns {number}
 */
function judge(text) {
	let report
	try {
		report = JSON.parse(text)
	} catch {
		say(`FAIL  the dump is not JSON (${text.length} byte(s)); the CLI printed something else`)
		return 1
	}
	const cordis = /** @type {CordisReport | undefined} */ (report['x-cordis'])
	if (cordis === undefined || !Array.isArray(cordis.entries)) {
		say('FAIL  the dump carries no x-cordis.entries')
		return 1
	}
	const entries = cordis.entries
	const diagnostics = cordis.diagnostics ?? []
	let failed = 0

	// 1. No row of this bundle may be unreadable.
	const unsupported = entries.filter((entry) => entry.status === 'unsupported')
	const mine = unsupported.filter((entry) => String(entry.id ?? '').startsWith('purifier') || String(entry.name ?? '').includes('purifier'))
	if (mine.length > 0) {
		failed += 1
		say(`FAIL  ${mine.length} row(s) of this bundle are 'unsupported': ${mine.map((entry) => `${entry.path} ${entry.id}`).join(', ')}`)
	} else {
		say(`ok    no row of this bundle is 'unsupported' (${unsupported.length} unsupported row(s) overall)`)
	}

	// 2. No error outside the allowlist.
	const errors = diagnostics.filter((diagnostic) => diagnostic.level === 'error')
	const stray = errors.filter((diagnostic) => !ALLOWED_ERROR_PATHS.has(String(diagnostic.path)))
	if (stray.length > 0) {
		failed += 1
		say(`FAIL  ${stray.length} error diagnostic(s) outside the allowlist: ${stray.map((diagnostic) => `${diagnostic.path} ${diagnostic.message}`).join(' | ')}`)
	} else {
		say(`ok    every error diagnostic is one of the ${ALLOWED_ERROR_PATHS.size} known upstream paths (${errors.map((diagnostic) => diagnostic.path).join(', ') || 'none'})`)
	}

	// 3. The warnings are reported, not judged: they are how the host says it had
	//    to fall back, which is worth seeing and not worth failing on.
	const warnings = diagnostics.filter((diagnostic) => diagnostic.level === 'warning')
	say(`note  ${warnings.length} warning diagnostic(s): ${warnings.map((diagnostic) => diagnostic.path).join(', ') || 'none'}`)

	// 4. The probe has to be the profile this gate thinks it is: a profile whose
	//    bundles changed would make the two rules above pass about nothing.
	const names = entries.map((entry) => String(entry.name ?? ''))
	if (!names.some((name) => name === 'dsh-purifier' || name.startsWith('dsh-purifier/'))) {
		failed += 1
		say(`FAIL  the dump holds no dsh-purifier row — the profile does not link this bundle (${entries.length} entries)`)
	} else {
		say(`ok    the dump holds this bundle's rows (${names.filter((name) => name.startsWith('dsh-purifier')).length} of ${entries.length} entries)`)
	}
	return failed
}

try {
	const dump = compose(process.argv.slice(2))
	if (dump === null) {
		console.log('host contract: skipped (nothing to judge on this machine)')
		process.exit(0)
	}
	const failed = judge(dump)
	console.log(failed === 0 ? 'host contract: ok' : `host contract: ${failed} rule(s) failed`)
	process.exit(failed === 0 ? 0 : 1)
} catch (error) {
	console.error(`host contract: ${error instanceof Error ? error.message : String(error)}`)
	process.exit(1)
}
