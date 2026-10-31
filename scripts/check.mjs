import { spawn, execFileSync } from 'node:child_process'
import { closeSync, mkdirSync, mkdtempSync, openSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROOT } from '../test/support/environment.mjs'
import { groups, suites } from '../test/suites.mjs'

/** Parse before doing any work: a misspelled suite must not run the full checks. */
export function parseArgs(/** @type {string[]} */ args) {
	const options = { group: 'default', ids: /** @type {string[]} */ ([]), timeout: /** @type {number | undefined} */ (undefined), strict: false, list: false, help: false }
	for (let i = 0; i < args.length; i += 1) {
		const arg = args[i]
		if (arg === '--strict') options.strict = true
		else if (arg === '--list') options.list = true
		else if (arg === '--help' || arg === '-h') options.help = true
		else if (arg === '--all') options.group = 'all'
		else if (['--suite', '--group', '--timeout'].includes(arg)) {
			const value = args[++i]
			if (!value || value.startsWith('--')) throw new Error(`${arg} requires a value`)
			if (arg === '--suite') options.ids.push(...value.split(','))
			else if (arg === '--group') options.group = value
			else {
				const seconds = Number(value)
				if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 86400) throw new Error('--timeout must be between 0 and 86400 seconds (exclusive of 0)')
				options.timeout = seconds * 1000
			}
		} else throw new Error(`unknown option: ${arg}`)
	}
	if (!Object.hasOwn(groups, options.group)) throw new Error(`unknown group: ${options.group}`)
	for (const id of options.ids) if (!suites.some(suite => suite.id === id)) throw new Error(`unknown suite: ${id}`)
	return options
}

/**
 * Run one isolated process and preserve all output, even on a hang or crash.
 * POSIX process groups include browsers and fixture grandchildren.
 * @param {string[]} args
 * @param {{ log: string, timeout: number, cwd?: string, env?: NodeJS.ProcessEnv, signal?: AbortSignal }} options
 * @returns {Promise<{ code: number | null, signal: NodeJS.Signals | null, timedOut: boolean, interrupted: boolean, durationMs: number }>}
 */
export function runProcess(args, { log, timeout, cwd = ROOT, env = process.env, signal }) {
	if (signal?.aborted) return Promise.resolve({ code: null, signal: null, timedOut: false, interrupted: true, durationMs: 0 })
	const fd = openSync(log, 'w')
	const started = Date.now()
	return new Promise((resolve, reject) => {
		let timedOut = false
		let interrupted = false
		/** @type {ReturnType<typeof setTimeout> | undefined} */
		let escalation
		let child
		try {
			child = spawn(process.execPath, args, { cwd, env, stdio: ['ignore', fd, fd], detached: process.platform !== 'win32' })
		} catch (error) {
			closeSync(fd)
			reject(error)
			return
		}
		const kill = (/** @type {NodeJS.Signals} */ name) => {
			if (!child.pid) return
			try {
				if (process.platform === 'win32') execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', timeout: 5000 })
				else process.kill(-child.pid, name)
			} catch { /* Already exited. */ }
		}
		const stop = () => {
			kill('SIGTERM')
			if (!escalation) escalation = setTimeout(() => kill('SIGKILL'), 2000)
		}
		const abort = () => { interrupted = true; stop() }
		const timer = setTimeout(() => { timedOut = true; stop() }, timeout)
		signal?.addEventListener('abort', abort, { once: true })
		if (signal?.aborted) abort()
		child.once('error', reject)
		child.once('close', (code, exitSignal) => {
			clearTimeout(timer)
			clearTimeout(escalation)
			signal?.removeEventListener('abort', abort)
			if (timedOut || interrupted) kill('SIGKILL')
			closeSync(fd)
			resolve({ code, signal: exitSignal, timedOut, interrupted, durationMs: Date.now() - started })
		})
	})
}

export async function main(/** @type {string[]} */ args) {
	const options = parseArgs(args)
	if (options.help) {
		console.log('Usage: node scripts/check.mjs [--group portable|default|browser|live|all] [--suite id[,id]] [--timeout seconds] [--strict] [--list]')
		return 0
	}
	const ids = [...new Set(options.ids.length ? options.ids : groups[options.group])]
	if (options.list) {
		for (const suite of suites) console.log(`${ids.includes(suite.id) ? '*' : ' '} ${suite.id.padEnd(17)} node ${suite.args.join(' ')}`)
		return 0
	}
	const results = mkdtempSync(path.join(tmpdir(), 'dsh-purifier-check-'))
	console.log(`Logs: ${results}`)
	if (ids.some(id => groups.live.includes(id))) console.log('Live checks install/boot scratch DSH profiles; these suites run serially.')
	const controller = new AbortController()
	let interruptedCode = 0
	const interrupt = () => { interruptedCode = 130; controller.abort() }
	const terminate = () => { interruptedCode = 143; controller.abort() }
	process.once('SIGINT', interrupt)
	process.once('SIGTERM', terminate)
	let failures = 0
	try {
		for (const id of ids) {
			if (controller.signal.aborted) break
			const suite = suites.find(entry => entry.id === id)
			if (!suite) throw new Error(`unknown suite: ${id}`)
			const scratch = path.join(results, `${id}-tmp`)
			mkdirSync(scratch)
			const log = path.join(results, `${id}.log`)
			const env = {
				...process.env, ...suite.env, TMPDIR: scratch, TMP: scratch, TEMP: scratch,
				...(options.group === 'portable' ? { PURIFIER_PORTABLE: '1' } : {}),
				...(options.strict || process.env.CI ? { PURIFIER_STRICT: '1' } : {}),
			}
			const result = await runProcess(suite.args, { log, env, timeout: options.timeout ?? suite.timeout ?? 180_000, signal: controller.signal })
			const output = readFileSync(log, 'utf8')
			const skipped = /^skip\s+/m.test(output)
			const ok = result.code === 0 && !result.timedOut && !result.interrupted && !(env.PURIFIER_STRICT === '1' && skipped)
			if (!ok) failures += 1
			console.log(`${ok ? skipped ? 'SKIP' : 'PASS' : result.timedOut ? 'TIMEOUT' : 'FAIL'} ${id} (${(result.durationMs / 1000).toFixed(1)}s)${skipped ? ' — some checks did not run; see log' : ''}`)
			if (!ok) console.error(output.trim().split('\n').slice(-20).join('\n'))
		}
	} finally {
		process.removeListener('SIGINT', interrupt)
		process.removeListener('SIGTERM', terminate)
	}
	console.log(`\n${failures} failed suite(s). Logs retained at ${results}`)
	return interruptedCode || (failures ? 1 : 0)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	try { process.exitCode = await main(process.argv.slice(2)) }
	catch (error) { console.error(error instanceof Error ? error.message : error); process.exitCode = 1 }
}
