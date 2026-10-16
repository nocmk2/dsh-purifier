/**
 * Purifier — the Cindy bridge, without the harness in it.
 *
 * Cindy is another agent harness that lives on this machine, and
 * `cindy-headless` is the one entry to it that does not need its Electron app:
 * `run` takes a task, an agent backend (Claude Code, Codex or Pi), a model
 * route read out of a profile file, and a working directory, and drives one
 * Session to its end. A session here can hand a job to that Session.
 *
 * This module is everything that can be checked without a composition —
 * resolve what to call, call it, read the answer out of what it wrote. The
 * tool that faces the model is beside it in `index.js`.
 *
 * Three facts about `cindy-headless run` shape the code below:
 *
 *   - It is a benchmark harness, so `result.json` is a verdict — status,
 *     reward, ids — and not the answer. The answer was streamed as
 *     AgentEvents into `trace.jsonl`, one JSON object per line, which is why
 *     `readAnswer` exists at all.
 *   - It isolates itself: a temporary `HOME`, its own `CLAUDE_CONFIG_DIR`, and
 *     a serialized environment lease that admits one run at a time. So a
 *     Session it runs is not this one — no shared history, no shared config,
 *     and two calls never overlap.
 *   - It owns its own deadline. `--timeout-ms` makes it stop itself and still
 *     write its artifacts, so a run that times out still yields the trace
 *     written up to that point; a caller that kills it instead yields nothing.
 *     The tool therefore lets headless hold the deadline and only keeps a
 *     longer one of its own as a backstop.
 */

import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** The deadline headless takes when nothing names one: its own default. */
export const DEFAULT_TIMEOUT_MS = 1_800_000

/** The longest task this bridge will hand over, in characters. */
export const MAX_TASK_CHARS = 60_000

/** The most answer text one call returns, in characters. */
export const MAX_ANSWER_CHARS = 60_000

/** The most stderr one call keeps for a failure report, in characters. */
const MAX_STDERR_CHARS = 4_000

/** The most of `trace.jsonl` read; past it the tail is read instead. */
const MAX_TRACE_BYTES = 64 * 1024 * 1024

/** How much of a too-large trace is read, from its end: the answer is there. */
const TRACE_TAIL_BYTES = 8 * 1024 * 1024

/** The environment variables this bridge reads, named once. */
export const ENV = {
	/** The executable to call. A path, or a name to look up on PATH. */
	bin: 'CINDY_HEADLESS_BIN',
	/** The profile file the run reads its model route out of. */
	profile: 'CINDY_HEADLESS_PROFILE',
	/** The deadline handed to headless, in milliseconds. */
	timeoutMs: 'CINDY_HEADLESS_TIMEOUT_MS',
	/** The working directory to run in, when the call names none. */
	workingDir: 'CINDY_HEADLESS_WORKING_DIR',
}

/**
 * What this machine is configured to call. Read at each call rather than at
 * mount, so an environment changed under a running composition is obeyed the
 * way every other knob here is.
 * @param env - the environment to read; defaults to this process's.
 * @returns the resolved settings, with `profile` null when none is named.
 */
export function resolveBridgeConfig(env = process.env) {
	const bin = typeof env[ENV.bin] === 'string' && env[ENV.bin].trim() !== '' ? env[ENV.bin].trim() : 'cindy-headless'
	const profile = typeof env[ENV.profile] === 'string' && env[ENV.profile].trim() !== '' ? env[ENV.profile].trim() : null
	const workingDir = typeof env[ENV.workingDir] === 'string' && env[ENV.workingDir].trim() !== '' ? env[ENV.workingDir].trim() : null
	const raw = env[ENV.timeoutMs]
	const parsed = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : Number.NaN
	const timeoutMs = Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : DEFAULT_TIMEOUT_MS
	return { bin, profile, workingDir, timeoutMs }
}

/**
 * One line of `trace.jsonl`, parsed, or null when it is not an object.
 * @param line - the line.
 * @returns the event, or null.
 */
function parseEvent(line) {
	const text = line.trim()
	if (text === '') return null
	try {
		const value = JSON.parse(text)
		return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : null
	} catch {
		return null
	}
}

/**
 * The answer a run produced, read out of its normalized trace.
 *
 * `trace.jsonl` is the AgentEvent stream: `text` events carry the assistant's
 * words, `isFinal` marks the one that closes a message, and `isFullText` marks
 * the ones that carry that whole message rather than the last delta of it
 * (Codex and Pi calibrate this way; Claude Code streams deltas throughout).
 * So a full-text final is the answer outright, joined finals are the answer
 * when no event claims to be complete, and the trailing deltas are the answer
 * for a run that was cut off before any of them closed.
 * @param trace - the file's text.
 * @returns the answer, trimmed, and possibly empty.
 */
export function readAnswer(trace) {
	const finals = []
	const deltas = []
	for (const line of trace.split('\n')) {
		const event = parseEvent(line)
		if (event === null || event.type !== 'text') continue
		const data = event.data
		if (data === null || typeof data !== 'object' || Array.isArray(data)) continue
		if (typeof data.text !== 'string' || data.text === '') continue
		if (data.isFinal === true) finals.push({ text: data.text, full: data.isFullText === true })
		else deltas.push(data.text)
	}
	const whole = finals.filter((entry) => entry.full).pop()
	if (whole !== undefined) return clampAnswer(whole.text)
	if (finals.length > 0) return clampAnswer(finals.map((entry) => entry.text).join('\n\n'))
	return clampAnswer(deltas.join(''))
}

/**
 * The answer as the caller receives it: never longer than the cap, and cut at
 * a line when one is near the end, because a truncated sentence reads as a
 * wrong answer where a truncated block reads as a truncated block.
 * @param text - the answer.
 * @returns the answer, capped.
 */
function clampAnswer(text) {
	const trimmed = text.trim()
	if (trimmed.length <= MAX_ANSWER_CHARS) return trimmed
	const cut = trimmed.slice(0, MAX_ANSWER_CHARS)
	const edge = cut.lastIndexOf('\n')
	return `${edge > MAX_ANSWER_CHARS * 0.6 ? cut.slice(0, edge) : cut}\n\n[answer cut at ${MAX_ANSWER_CHARS} characters]`
}

/**
 * Read a file's text, or its tail when the file is larger than the cap. A long
 * benchmark trace can run to hundreds of megabytes and the answer is at its
 * end; reading it whole to find that would be the reason the bridge falls over.
 * @param path - the file.
 * @param cap - the most bytes to read from the end.
 * @returns the text, or null when the file cannot be read.
 */
async function readCapped(path, cap) {
	try {
		const info = await stat(path)
		if (info.size <= cap) return await readFile(path, 'utf8')
		const handle = await readFile(path)
		const tail = handle.subarray(Math.max(0, handle.length - cap)).toString('utf8')
		// The cut almost certainly lands mid-line; that partial first line is not
		// an event and would only ever parse as a failure.
		const firstBreak = tail.indexOf('\n')
		return firstBreak < 0 ? tail : tail.slice(firstBreak + 1)
	} catch {
		return null
	}
}

/**
 * Run one task through Cindy Headless.
 *
 * The artifacts land in a temporary directory, which is removed once they have
 * been read — except when the run failed, where the directory is kept and named
 * in the result, because the trace is the only place a failure explains itself
 * and deleting it would delete the evidence.
 * @param options - what to run, and as whom.
 * @returns the outcome, never thrown: a failure is a value here.
 */
export async function runCindy(options) {
	const { task, workingDir, bin, profile, timeoutMs, signal } = options
	const startedAt = Date.now()
	if (typeof profile !== 'string' || profile === '') {
		return failed('no Cindy Headless profile is configured', { code: 'no-profile' })
	}
	if (typeof task !== 'string' || task.trim() === '') {
		return failed('no task was given', { code: 'no-task' })
	}
	let outputDir = null
	try {
		outputDir = await mkdtemp(join(tmpdir(), 'purifier-cindy-'))
	} catch (error) {
		return failed(`could not make a working directory: ${describe(error)}`, { code: 'no-output-dir' })
	}
	const args = [
		'run',
		'--profile', profile,
		'--task', task,
		...(workingDir === undefined || workingDir === null || workingDir === '' ? [] : ['--working-dir', workingDir]),
		'--output-dir', outputDir,
		'--timeout-owner', 'headless',
		'--timeout-ms', String(timeoutMs),
	]
	const child = await new Promise((resolve) => {
		try {
			resolve(spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'], ...(signal ? { signal } : {}) }))
		} catch (error) {
			resolve({ spawnError: error })
		}
	})
	if (child.spawnError !== undefined) {
		await discard(outputDir)
		return failed(`could not start ${bin}: ${describe(child.spawnError)}`, { code: 'spawn-failed' })
	}
	let stdout = ''
	let stderr = ''
	child.stdout?.on('data', (chunk) => { stdout = capTail(stdout + chunk.toString('utf8'), MAX_STDERR_CHARS) })
	child.stderr?.on('data', (chunk) => { stderr = capTail(stderr + chunk.toString('utf8'), MAX_STDERR_CHARS) })
	const exit = await new Promise((resolve) => {
		child.on('error', (error) => resolve({ error }))
		child.on('close', (code, signalName) => resolve({ code, signal: signalName }))
	})
	const durationMs = Date.now() - startedAt
	const result = await readJson(join(outputDir, 'result.json'))
	const trace = await readCapped(join(outputDir, 'trace.jsonl'), MAX_TRACE_BYTES)
	const answer = trace === null ? '' : readAnswer(trace)
	const status = result !== null && typeof result.status === 'string' ? result.status : null
	const usage = await readJson(join(outputDir, 'usage.json'))
	const timedOut = result !== null && result.timedOut === true
	const ok = exit.error === undefined && exit.code === 0 && status === 'PASSED'
	// Artifacts are kept when a run failed after writing some, because the trace
	// is where a failure explains itself. A run that never started has nothing
	// to keep, and leaving an empty directory behind for it would be litter
	// pretending to be evidence.
	const kept = !ok && !timedOut && (result !== null || trace !== null) ? outputDir : null
	if (kept === null) await discard(outputDir)
	return {
		ok,
		status,
		answer,
		usage,
		timedOut,
		durationMs,
		outputDir: kept,
		exitCode: exit.error === undefined ? exit.code ?? null : null,
		signal: exit.error === undefined ? exit.signal ?? null : null,
		stderr: stderr.trim(),
		stdout: stdout.trim(),
		error: ok ? null : explainFailure({ result, status, exit, stderr, timedOut, answer }),
	}
}

/**
 * Why a run did not pass, in the words a caller can act on. The harness's own
 * `result.json` says the most when it exists; the transport's answer is the
 * fallback, because a binary that never started reads nothing like a task that
 * failed.
 * @param input - what the run left behind.
 * @returns one line.
 */
function explainFailure({ result, status, exit, stderr, timedOut, answer }) {
	if (timedOut) return `the run reached its deadline${answer === '' ? ' before producing an answer' : '; the answer is partial'}`
	if (result !== null && typeof result.error === 'string' && result.error !== '') return result.error
	if (exit.error !== undefined) return `the run could not be started or read: ${describe(exit.error)}`
	if (typeof exit.code === 'number' && exit.code !== 0) {
		// Trimmed before the split, because a process that ends its stderr with a
		// newline would otherwise hand back the empty string after it — a failure
		// report that says only that something failed.
		const spoken = stderr.trim()
		const tail = spoken === '' ? '' : `: ${spoken.split('\n').slice(-1)[0]}`
		return `cindy-headless exited with code ${exit.code}${tail}`
	}
	if (typeof exit.signal === 'string' && exit.signal !== '') return `the run was stopped by ${exit.signal}`
	if (status !== null) return `the run finished as ${status}`
	return 'the run produced no result'
}

/** One failure, in the shape every return from `runCindy` has. */
function failed(message, extra = {}) {
	return {
		ok: false,
		status: null,
		answer: '',
		usage: null,
		timedOut: false,
		durationMs: 0,
		outputDir: null,
		exitCode: null,
		signal: null,
		stderr: '',
		stdout: '',
		error: message,
		...extra,
	}
}

/** JSON at a path, or null when it is missing or is not an object. */
async function readJson(path) {
	try {
		const value = JSON.parse(await readFile(path, 'utf8'))
		return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : null
	} catch {
		return null
	}
}

/** The last `limit` characters of `text`; the tail is where a failure speaks. */
function capTail(text, limit) {
	return text.length <= limit ? text : text.slice(text.length - limit)
}

/** Remove a directory, saying nothing when it is already gone. */
async function discard(path) {
	if (path === null) return
	try {
		await rm(path, { recursive: true, force: true })
	} catch {
		// A directory that will not go is the operating system's business, not
		// this call's: the run's outcome is already decided.
	}
}

/** An error as one line. */
export function describe(error) {
	return error instanceof Error ? error.message : String(error)
}
