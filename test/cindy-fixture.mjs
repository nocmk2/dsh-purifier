#!/usr/bin/env node
/**
 * A `cindy-headless` that answers from a table.
 *
 * The bridge spawns a binary and reads two files out of the directory it was
 * pointed at, so that is exactly what this stands in for: it takes the same
 * `run` arguments, writes `result.json`, `trace.jsonl` and `usage.json` the way
 * the real harness does, and exits the way the real one does. The checks can
 * then hold the bridge to the contract without a profile, a model, a key, or a
 * minute of anyone's time.
 *
 * `CINDY_FIXTURE_MODE` picks the answer:
 *
 *   pass       a passed run whose final text is complete (`isFullText`)
 *   fragments  a passed run whose finals are deltas, so the answer is their join
 *   deltas     a run that stopped before any final, so the answer is the deltas
 *   fail       a failed run that names why, with its artifacts left behind
 *   timeout    a run that reached its deadline, with a partial trace
 *   crash      a run that exits non-zero having written nothing
 *   quiet      a run that exits zero having written nothing
 *
 * `CINDY_FIXTURE_RECORD`, when set, receives the argv it was called with, which
 * is how the checks see the command line the bridge actually built.
 */

import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const argv = process.argv.slice(2)

/**
 * The value of one `--flag`, as the real CLI parses them.
 * @param name - the flag.
 * @returns the value, or undefined.
 */
function flag(name) {
	const at = argv.indexOf(name)
	return at >= 0 ? argv[at + 1] : undefined
}

const mode = process.env.CINDY_FIXTURE_MODE ?? 'pass'
const out = flag('--output-dir')
const task = flag('--task') ?? ''
if (out === undefined) {
	process.stderr.write('cindy-headless: --profile is required\n')
	process.exit(2)
}
const record = process.env.CINDY_FIXTURE_RECORD
if (record !== undefined && record !== '') writeFileSync(record, JSON.stringify({ argv, task, workingDir: flag('--working-dir') ?? null }) + '\n', 'utf8')

mkdirSync(out, { recursive: true })
const write = (name, value) => writeFileSync(join(out, name), typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n', 'utf8')

/** One trace line, as `trace.jsonl` writes them. */
const line = (event) => JSON.stringify(event) + '\n'
/** A `text` event, in the shape maker-core emits. */
const text = (value, final, full) => ({ type: 'text', data: { text: value, isFinal: final, ...(full ? { isFullText: true } : {}) } })

switch (mode) {
	case 'pass':
		write('trace.jsonl', line(text('working', false)) + line(text(`done: ${task}`, true, true)) + line({ type: 'done', data: {} }))
		write('result.json', { schemaVersion: 2, status: 'PASSED', timedOut: false, durationMs: 12 })
		write('usage.json', { tokenUsage: 42 })
		process.stdout.write(JSON.stringify({ status: 'PASSED' }) + '\n')
		process.exit(0)
	case 'fragments':
		write('trace.jsonl', line(text('first half. ', false)) + line(text('first half. ', true)) + line(text('second half.', true)))
		write('result.json', { schemaVersion: 2, status: 'PASSED', timedOut: false })
		process.exit(0)
	case 'deltas':
		write('trace.jsonl', line(text('cut off ', false)) + line(text('mid sentence', false)))
		write('result.json', { schemaVersion: 2, status: 'FAILED_AGENT', timedOut: false, error: 'the agent stopped early' })
		process.exit(1)
	case 'fail':
		write('trace.jsonl', line(text('I could not do it.', true, true)))
		write('result.json', { schemaVersion: 2, status: 'FAILED_AGENT', timedOut: false, error: 'the agent gave up on the task' })
		process.exit(1)
	case 'timeout':
		write('trace.jsonl', line(text('partial answer so far', false)))
		write('result.json', { schemaVersion: 2, status: 'FAILED_AGENT', timedOut: true })
		process.exit(1)
	case 'crash':
		process.stderr.write('cindy-headless: could not find the agent binary\n')
		process.exit(3)
	case 'quiet':
		process.exit(0)
	default:
		process.stderr.write(`cindy-fixture: unknown mode ${mode}\n`)
		process.exit(2)
}
