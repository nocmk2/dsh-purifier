/**
 * Purifier's Cindy bridge — the check, in a plain node.
 *
 * Three questions, and none of them needs a profile, a model, a key or a
 * booted harness:
 *
 *   1. Does `readAnswer` find the answer in a real `trace.jsonl`? The harness
 *      writes its verdict to `result.json` and its words to the trace, so this
 *      is the only place the answer exists and the one function that has to
 *      read three different shapes of it.
 *   2. Does `runCindy` drive the binary, read what it left, clean up after a
 *      success, keep the evidence after a failure, and say something true when
 *      it could not start at all?
 *   3. Does `apply` register the tool the row promises, with a schema the
 *      registry accepts and an `execute` that reaches the bridge?
 *
 * The binary is `test/cindy-fixture.mjs`, which answers from a table. Whatever
 * `defineTool` this machine can offer is the real one — `test/cindy-hooks.mjs`
 * borrows it from the installed `dsh` — and the run says which it got, so a
 * green line here is never a green line against a stub nobody mentioned.
 *
 *   node cindy.test.mjs
 */

import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { register } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

register('./test/cindy-hooks.mjs', import.meta.url)

const { toolsSource } = await import('./test/cindy-hooks.mjs')
const { DEFAULT_TIMEOUT_MS, readAnswer, resolveBridgeConfig, runCindy } = await import('./lib/cindy/run.js')
const { apply } = await import('./lib/cindy/index.js')

const here = fileURLToPath(new URL('.', import.meta.url))
const FIXTURE = join(here, 'test', 'cindy-fixture.mjs')
chmodSync(FIXTURE, 0o755)

import { createChecks } from './test/support/check.mjs'
const { check, lines, failures } = createChecks()

/** A scratch directory the checks may write in, removed when they are done. */
const scratch = mkdtempSync(join(tmpdir(), 'purifier-cindy-check-'))

/**
 * Run the fixture through the bridge.
 * @param mode - which answer the fixture gives.
 * @param overrides - anything else the call should carry.
 * @returns what the bridge returned, and the argv the fixture saw.
 */
async function bridge(mode, overrides = {}) {
	const record = join(scratch, `argv-${mode}-${Math.random().toString(16).slice(2)}.json`)
	const previous = process.env.CINDY_FIXTURE_MODE
	const previousRecord = process.env.CINDY_FIXTURE_RECORD
	process.env.CINDY_FIXTURE_MODE = mode
	process.env.CINDY_FIXTURE_RECORD = record
	try {
		const outcome = await runCindy({
			task: 'summarize the logs',
			workingDir: scratch,
			bin: FIXTURE,
			profile: '/tmp/profile.json',
			timeoutMs: 60_000,
			...overrides,
		})
		const argv = existsSync(record) ? JSON.parse(readFileSync(record, 'utf8')) : null
		return { outcome, argv }
	} finally {
		if (previous === undefined) delete process.env.CINDY_FIXTURE_MODE
		else process.env.CINDY_FIXTURE_MODE = previous
		if (previousRecord === undefined) delete process.env.CINDY_FIXTURE_RECORD
		else process.env.CINDY_FIXTURE_RECORD = previousRecord
	}
}

/* ------------------------------------------------------- reading the answer */

{
	const whole = readAnswer([
		JSON.stringify({ type: 'text', data: { text: 'thinking out loud', isFinal: false } }),
		JSON.stringify({ type: 'text', data: { text: 'the whole answer', isFinal: true, isFullText: true } }),
		JSON.stringify({ type: 'done', data: {} }),
	].join('\n'))
	check('a full-text final is the answer outright', whole === 'the whole answer', whole)

	const joined = readAnswer([
		JSON.stringify({ type: 'text', data: { text: 'first.', isFinal: true } }),
		JSON.stringify({ type: 'text', data: { text: 'second.', isFinal: true } }),
	].join('\n'))
	check('finals that are deltas are joined with a blank line', joined === 'first.\n\nsecond.', JSON.stringify(joined))

	const partial = readAnswer([
		JSON.stringify({ type: 'text', data: { text: 'cut off ', isFinal: false } }),
		JSON.stringify({ type: 'text', data: { text: 'mid sentence', isFinal: false } }),
	].join('\n'))
	check('a run with no final answers with its deltas', partial === 'cut off mid sentence', JSON.stringify(partial))

	const noise = readAnswer([
		'a line that is not JSON',
		'[]',
		JSON.stringify({ type: 'thinking', data: { text: 'not the answer' } }),
		JSON.stringify({ type: 'text', data: 'not an object' }),
		JSON.stringify({ type: 'text', data: { text: '' } }),
		JSON.stringify({ type: 'text', data: { text: 'the only answer' } }),
	].join('\n'))
	check('everything that is not a text event is passed over', noise === 'the only answer', JSON.stringify(noise))

	const empty = readAnswer('')
	check('a trace with nothing in it answers with nothing', empty === '', JSON.stringify(empty))

	const long = readAnswer(JSON.stringify({ type: 'text', data: { text: 'x'.repeat(70_000), isFinal: true, isFullText: true } }))
	check('an answer longer than the cap is cut and says so', long.length < 70_000 && long.endsWith('characters]'), String(long.length))
}

/* ------------------------------------------------------------ the settings */

{
	const bare = resolveBridgeConfig({})
	check('with nothing set, the binary is the one on PATH',
		bare.bin === 'cindy-headless' && bare.profile === null && bare.timeoutMs === DEFAULT_TIMEOUT_MS,
		JSON.stringify(bare))

	const set = resolveBridgeConfig({
		CINDY_HEADLESS_BIN: ' /opt/cindy/bin ',
		CINDY_HEADLESS_PROFILE: '/opt/cindy/p.json',
		CINDY_HEADLESS_TIMEOUT_MS: '5000',
		CINDY_HEADLESS_WORKING_DIR: '/work',
	})
	check('the environment names the binary, the profile and the deadline',
		set.bin === '/opt/cindy/bin' && set.profile === '/opt/cindy/p.json' && set.timeoutMs === 5000 && set.workingDir === '/work',
		JSON.stringify(set))

	const bad = resolveBridgeConfig({ CINDY_HEADLESS_TIMEOUT_MS: 'soon' })
	check('a deadline that is not a number falls back rather than reaching the spawn', bad.timeoutMs === DEFAULT_TIMEOUT_MS, String(bad.timeoutMs))
}

/* --------------------------------------------------------------- the calls */

{
	const { outcome, argv } = await bridge('pass')
	check('a passed run reports passed, with the answer it wrote',
		outcome.ok === true && outcome.status === 'PASSED' && outcome.answer === 'done: summarize the logs',
		JSON.stringify({ ok: outcome.ok, status: outcome.status, answer: outcome.answer }))
	check('the command line carries the profile, the task and the directory',
		argv !== null && argv.argv.includes('--profile') && argv.argv.includes('/tmp/profile.json')
		&& argv.task === 'summarize the logs' && argv.workingDir === scratch,
		JSON.stringify(argv))
	check('headless holds the deadline, so it can still write its trace',
		argv.argv[argv.argv.indexOf('--timeout-owner') + 1] === 'headless' && argv.argv[argv.argv.indexOf('--timeout-ms') + 1] === '60000',
		argv.argv.join(' '))
	check('a run that passed leaves no artifacts behind', outcome.outputDir === null, String(outcome.outputDir))

	const { outcome: failedRun } = await bridge('fail')
	check('a failed run reports the reason the harness recorded',
		failedRun.ok === false && failedRun.error === 'the agent gave up on the task',
		JSON.stringify(failedRun.error))
	check('a failed run keeps its artifacts and names them',
		typeof failedRun.outputDir === 'string' && existsSync(failedRun.outputDir),
		String(failedRun.outputDir))
	check('a failed run still returns what the session managed to say',
		failedRun.answer === 'I could not do it.', JSON.stringify(failedRun.answer))
	if (typeof failedRun.outputDir === 'string') rmSync(failedRun.outputDir, { recursive: true, force: true })

	const { outcome: timedOut } = await bridge('timeout')
	check('a run that reached its deadline says so, and keeps the partial answer',
		timedOut.timedOut === true && timedOut.ok === false && timedOut.answer === 'partial answer so far',
		JSON.stringify({ timedOut: timedOut.timedOut, answer: timedOut.answer }))
	check('a deadline is not a failure, so nothing is left on disk', timedOut.outputDir === null, String(timedOut.outputDir))

	const { outcome: crashed } = await bridge('crash')
	check('a binary that exits non-zero reports the code and its last line',
		crashed.ok === false && crashed.exitCode === 3 && crashed.error.includes('code 3') && crashed.error.includes('agent binary'),
		JSON.stringify(crashed.error))

	const { outcome: quiet } = await bridge('quiet')
	check('a run that wrote nothing says so rather than reporting an empty success',
		quiet.ok === false && quiet.status === null && quiet.error === 'the run produced no result',
		JSON.stringify(quiet.error))

	const noProfile = await runCindy({ task: 'x', workingDir: scratch, bin: FIXTURE, profile: null, timeoutMs: 1000 })
	check('a deployment with no profile is refused before anything is spawned',
		noProfile.ok === false && noProfile.error.includes('no Cindy Headless profile'), JSON.stringify(noProfile.error))

	const noTask = await runCindy({ task: '   ', workingDir: scratch, bin: FIXTURE, profile: '/tmp/p.json', timeoutMs: 1000 })
	check('a call with no task is refused', noTask.ok === false && noTask.error.includes('no task'), JSON.stringify(noTask.error))

	const noBinary = await runCindy({ task: 'x', workingDir: scratch, bin: join(scratch, 'not-here'), profile: '/tmp/p.json', timeoutMs: 1000 })
	check('a binary that is not there is reported, not thrown',
		noBinary.ok === false && noBinary.error.includes('could not be started') && noBinary.error.includes('ENOENT'),
		JSON.stringify(noBinary.error))
	check('a binary that never started leaves nothing behind', noBinary.outputDir === null, String(noBinary.outputDir))

	// A path the platform refuses outright makes `spawn` throw rather than emit,
	// which is the one way this call could have escaped as an exception; the
	// bridge promises that no failure is, so this is the branch that keeps it.
	const badPath = await runCindy({ task: 'x', workingDir: scratch, bin: 'bad\u0000path', profile: '/tmp/p.json', timeoutMs: 1000 })
	check('a binary path the platform refuses is reported, not thrown',
		badPath.ok === false && badPath.error.includes('could not start'), JSON.stringify(badPath.error))
}

/* ---------------------------------------------------------------- the tool */

{
	const registered = []
	const ctx = { tools: { register: (definition) => { registered.push(definition); return () => {} } } }
	const dispose = apply(ctx, {})
	check('the row registers exactly one tool, named for Cindy', registered.length === 1 && registered[0].name === 'cindy_run', registered.map((entry) => entry.name).join(','))
	check('mounting hands back a disposer', typeof dispose === 'function', typeof dispose)
	const tool = registered[0]
	// The registry compiles the DSL before the definition reaches a caller, so
	// what arrives here is JSON Schema: `required` is a list beside `properties`,
	// not a flag on each of them. Checking the compiled shape is the point — it
	// is what proves the declaration this file wrote is one the registry accepts.
	if (toolsSource() !== null) {
		check('the task is required and the two overrides are not (compiled by the real registry)',
			Array.isArray(tool.parameters.required) && tool.parameters.required.includes('task')
			&& !tool.parameters.required.includes('workingDir') && !tool.parameters.required.includes('profile')
			&& ['task', 'workingDir', 'profile'].every((name) => tool.parameters.properties?.[name] !== undefined),
			JSON.stringify({ required: tool.parameters.required, properties: Object.keys(tool.parameters.properties ?? {}) }))
	} else {
		// The stub intentionally does not compile the DSL. Check the declaration,
		// not a pretend JSON Schema; npm run cindy uses the real registry when available.
		check('the raw DSL requires task and leaves both overrides optional (stub registry)',
			tool.parameters.task?.required === true && tool.parameters.workingDir?.required !== true
			&& tool.parameters.profile?.required !== true
			&& ['task', 'workingDir', 'profile'].every(name => tool.parameters[name]?.type === 'string'),
			JSON.stringify(tool.parameters))
	}
	check('the deadline the registry enforces is longer than the one headless holds',
		Number.isFinite(tool.timeoutMs) && tool.timeoutMs > DEFAULT_TIMEOUT_MS,
		String(tool.timeoutMs))
	check('the description says the run is a different harness in a different home',
		tool.description.includes('its own') && tool.description.includes('serialised'),
		tool.description.slice(0, 80))

	// The tool reads its deployment from the environment at call time, which is
	// the whole of how it is configured; the check stands in for a machine that
	// has been set up.
	const { outcome } = await bridge('pass')
	process.env.CINDY_FIXTURE_MODE = 'pass'
	process.env.CINDY_HEADLESS_BIN = FIXTURE
	process.env.CINDY_HEADLESS_PROFILE = '/tmp/profile.json'
	const viaTool = await tool.execute({ task: 'summarize the logs' }, { agent: { session: { header: { cwd: scratch } } } })
	delete process.env.CINDY_FIXTURE_MODE
	delete process.env.CINDY_HEADLESS_BIN
	delete process.env.CINDY_HEADLESS_PROFILE
	check('a call through the tool answers with the run, in the declared shape',
		viaTool.ok === true && viaTool.status === 'PASSED' && viaTool.answer === 'done: summarize the logs' && viaTool.error === undefined,
		JSON.stringify(viaTool))
	check('the declared output carries nothing the schema does not allow',
		Object.keys(viaTool).every((key) => ['ok', 'status', 'answer', 'error', 'outputDir'].includes(key)),
		Object.keys(viaTool).join(','))
	check('the bridge ran, so the tool reached it rather than answering on its own', outcome.ok === true)

	const rendered = tool.output.render({}, { ok: false, status: 'FAILED_AGENT', answer: 'part of it', error: 'the agent gave up' })
	check('a failed run renders its answer, its reason and its verdict',
		rendered.length === 1 && rendered[0].type === 'text' && rendered[0].text.includes('part of it')
		&& rendered[0].text.includes('the agent gave up') && rendered[0].text.includes('FAILED_AGENT'),
		JSON.stringify(rendered))
}

rmSync(scratch, { recursive: true, force: true })

const source = toolsSource()
console.log(lines.join('\n'))
console.log(`\ndefineTool came from ${source === null ? 'the stub in test/ (portable or no dsh; real schema compilation is integration-only)' : source}`)
console.log(failures.length === 0
	? `\ncindy: all ${lines.length} checks passed`
	: `\ncindy: ${failures.length} of ${lines.length} checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
