/**
 * Purifier command line — the host half, driven without a host.
 *
 * The command route is the one thing this bundle does that changes the machine,
 * so what it hands the executor, where it runs, what it refuses and what it
 * clips are decisions worth pinning without a page, a shell or a Session. This
 * script mounts `lib/index.js` into a stub composition — a web server that keeps
 * the routes, a connection service that objects or does not, a workspace
 * registry, a logger, and a `shell` whose execution is a script — and then drives
 * the handler the way the browser half does.
 *
 * It is not the bundle's self-check: `verify.mjs` owns the browser half,
 * `verify.browser.mjs` drives it in a real browser, and this is the piece neither
 * of those can reach, because a route that spawns a process is not something a
 * page should have to start to be trusted.
 *
 * Usage:
 *   node command.test.mjs
 */

import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const failures = []
const lines = []

/**
 * Record one assertion.
 * @param label - what is being asserted.
 * @param ok - whether it held.
 * @param detail - what was seen, when that is worth printing.
 */
function check(label, ok, detail = '') {
	lines.push(`${ok ? 'ok  ' : 'FAIL'}  ${label}${detail === '' ? '' : ` — ${detail}`}`)
	if (!ok) failures.push(label)
}

/** One request, as `readBody` and the handler read it. */
function requestOf(body, { method = 'POST', type = 'application/json', headers = {} } = {}) {
	const text = body === undefined ? '' : body
	return {
		method,
		headers: { 'content-type': type, ...headers },
		async *[Symbol.asyncIterator]() {
			if (text !== '') yield Buffer.from(text, 'utf8')
		},
		resume() {},
		once() {},
	}
}

/** One response, recording what the handler answered. */
function responseOf() {
	return {
		statusCode: 0,
		headers: {},
		body: '',
		writableEnded: false,
		destroyed: false,
		setHeader(key, value) { this.headers[key] = value },
		end(payload) {
			this.writableEnded = true
			if (payload !== undefined) this.body += Buffer.isBuffer(payload) ? payload.toString('utf8') : String(payload)
		},
		once() {},
	}
}

/**
 * A scripted `shell`: the requests `resolve` was asked for, and one result per
 * execution, in the order given.
 * @param results - one entry per expected execution: the settled result, or a
 * thrower when the executor itself fails.
 * @returns the service, with the resolved specs it was handed.
 */
function shellOf(results) {
	const specs = []
	const shell = {
		specs,
		resolve: (request) => ({ ...request, workdir: request.workdir ?? '/default', timeoutMs: request.timeoutMs ?? 120000, resolved: true }),
		execute: (spec) => {
			specs.push(spec)
			const script = results.shift() ?? { exitCode: 0, stdout: { text: '', truncated: false }, stderr: { text: '', truncated: false } }
			return {
				result: async () => {
					if (typeof script === 'function') return script()
					return script
				},
			}
		},
	}
	return shell
}

/**
 * Mount the row the way the Loader does, and hand back the routes it registered.
 * @param options - the services the composition carries, and the fence's answer.
 * @returns the routes, the logged lines, and the disposers the row installed.
 */
function mount({ shell, workspaces, rejection, config } = {}) {
	const routes = new Map()
	const logged = []
	const disposers = []
	// The row contributes a system-prompt section as well as its routes — the
	// side conversation's guardrails, which this script does not drive — so the
	// composition carries the service and keeps what is registered on it.
	const sections = []
	const scoped = {
		effect(callback) {
			const dispose = callback()
			if (typeof dispose === 'function') disposers.push(dispose)
			return dispose
		},
		webServer: { register: (route) => { routes.set(route.path, route); return () => routes.delete(route.path) } },
		connection: { requestRejection: () => rejection },
		systemPrompt: { section: (section) => { sections.push(section); return () => {} } },
		logger: { warn: (line) => logged.push(line) },
		get: (name) => {
			if (name === 'shell') return shell
			if (name === 'workspaceRegistry') return workspaces
			return undefined
		},
	}
	const ctx = {
		inject: (deps, callback) => { callback(scoped); return () => {} },
		effect: scoped.effect,
		webServer: scoped.webServer,
		connection: scoped.connection,
		systemPrompt: scoped.systemPrompt,
		logger: scoped.logger,
		get: scoped.get,
	}
	return { ctx, routes, logged, disposers, sections, config }
}

/** Answer one request through the mounted exec route. */
async function call(api, body, init) {
	const route = api.routes.get('/purifier/exec')
	const response = responseOf()
	await route.handler(requestOf(body, init), response)
	return { status: response.statusCode, headers: response.headers, answer: response.body === '' ? null : JSON.parse(response.body) }
}

const { apply, Config } = await import(pathToFileURL(path.join(here, 'lib/index.js')).href)

/** Every route the row registers, so a change to one is visible to the others. */
const ROUTES = ['/purifier/complete', '/purifier/side', '/purifier/exec']

/* ------------------------------------------------------------- the route */

{
	const shell = shellOf([{ exitCode: 0, timedOut: false, timeoutMs: 20000, signal: undefined, stdout: { text: 'one\ntwo\n', truncated: false }, stderr: { text: '', truncated: false } }])
	const api = mount({
		shell,
		workspaces: { list: () => [{ id: 'w1', path: '/tmp/ws', sessionIds: ['session-1'] }] },
	})
	apply(api.ctx, {})
	check('the row registers the command route', api.routes.has('/purifier/exec'), [...api.routes.keys()].join(', '))
	const route = api.routes.get('/purifier/exec')
	check('the route is exact, and one of this package\'s own',
		route?.kind === 'exact' && ROUTES.includes(route?.path), `${route?.kind} ${route?.path}`)
	// The row contributes three routes; what is asserted is the consequence for
	// this one: dropping what the row installed takes it out, and applying the row
	// again puts it back.
	for (const dispose of api.disposers.splice(0)) dispose()
	check('the route is contributed as an effect, so unmounting removes it', !api.routes.has('/purifier/exec'))
	apply(api.ctx, {})
	check('applying the row again registers it once more', api.routes.has('/purifier/exec'))

	const ran = await call(api, JSON.stringify({ sessionId: 'session-1', command: 'git status' }))
	check('a command is run and answered with what it wrote',
		ran.status === 200 && ran.answer?.ok === true && ran.answer?.stdout === 'one\ntwo\n' && ran.answer?.exitCode === 0,
		JSON.stringify(ran.answer))
	check('the answer is JSON, uncached, and same-origin material only',
		ran.headers['content-type'] === 'application/json; charset=utf-8' && ran.headers['cache-control'] === 'no-store',
		JSON.stringify(ran.headers))
	check('the command runs in the Session\'s own workspace',
		ran.answer?.cwd === '/tmp/ws' && shell.specs[0]?.workdir === '/tmp/ws', `${ran.answer?.cwd} / ${shell.specs[0]?.workdir}`)
	check('the deadline is the knob\'s, and the run is given a signal it can be stopped by',
		shell.specs[0]?.timeoutMs === Config['~standard'].validate({}).value.cmdTimeoutMs
			&& shell.specs[0]?.signal instanceof AbortSignal,
		`${shell.specs[0]?.timeoutMs} / ${shell.specs[0]?.signal?.constructor?.name}`)
	check('the line is handed over as it was typed, trimmed',
		shell.specs[0]?.command === 'git status', String(shell.specs[0]?.command))
	check('how long it took is the host\'s own fact, not the executor\'s',
		Number.isFinite(ran.answer?.durationMs) && ran.answer.durationMs >= 0, String(ran.answer?.durationMs))
}

/* --------------------------------------------------------- what it reports */

{
	const shell = shellOf([{
		exitCode: 1,
		timedOut: false,
		timeoutMs: 20000,
		stdout: { text: 'partial\n', truncated: true },
		stderr: { text: 'boom\n', truncated: false },
		sandbox: { mode: 'workspace-write', denied: true },
	}])
	const api = mount({ shell })
	apply(api.ctx, {})
	const failed = await call(api, JSON.stringify({ command: 'make' }))
	check('a nonzero exit is a result, not a refusal',
		failed.status === 200 && failed.answer?.ok === true && failed.answer?.exitCode === 1, JSON.stringify(failed.answer))
	check('the two streams stay apart, and each says whether it was cut',
		failed.answer?.stdout === 'partial\n' && failed.answer?.stderr === 'boom\n'
			&& failed.answer?.truncated === true,
		`${JSON.stringify(failed.answer?.stdout)} / ${JSON.stringify(failed.answer?.stderr)} / ${failed.answer?.truncated}`)
	check('a sandbox that refused the command is named as one',
		failed.answer?.denied === true, String(failed.answer?.denied))
	check('a Session that belongs to no workspace leaves the executor its own default',
		failed.answer?.cwd === '' && shell.specs[0]?.workdir === '/default' && 'workdir' in shell.specs[0],
		`${failed.answer?.cwd} / ${shell.specs[0]?.workdir}`)
}

{
	const shell = shellOf([
		{ exitCode: null, timedOut: true, timeoutMs: 1000, stdout: { text: '', truncated: false }, stderr: { text: '', truncated: false } },
		{ exitCode: 0, stdout: { text: 'x'.repeat(10000), truncated: false }, stderr: { text: '', truncated: false } },
	])
	const api = mount({ shell })
	apply(api.ctx, {})
	const cut = await call(api, JSON.stringify({ command: 'sleep 60' }), {})
	check('a deadline is named rather than reported as an exit',
		cut.answer?.ok === true && cut.answer?.timedOut === true && cut.answer?.timeoutMs === 1000 && cut.answer?.exitCode === null,
		JSON.stringify({ timedOut: cut.answer?.timedOut, exitCode: cut.answer?.exitCode }))
	const clipped = await call(api, JSON.stringify({ command: 'yes' }), {})
	check('output past the knob is cut, and the answer says so',
		clipped.answer?.stdout.length === 8000 && clipped.answer?.truncated === true,
		`${clipped.answer?.stdout.length} characters, truncated ${clipped.answer?.truncated}`)
}

/* ----------------------------------------------------------- the refusals */

{
	const shell = shellOf([{ exitCode: 0, stdout: { text: 'nope', truncated: false }, stderr: { text: '', truncated: false } }])
	const api = mount({ shell, rejection: 401 })
	apply(api.ctx, {})
	const refused = await call(api, JSON.stringify({ sessionId: 'session-1', command: 'rm -rf /' }))
	check('the trust fence answers first, and answers alone',
		refused.status === 401 && refused.answer === null, `${refused.status} / ${refused.answer}`)
	check('a refused request never reaches the executor', shell.specs.length === 0, `${shell.specs.length} execution(s)`)
}

{
	const shell = shellOf([])
	const api = mount({ shell })
	apply(api.ctx, {})
	const got = await call(api, undefined, { method: 'GET' })
	check('a method that is not POST is refused with the one that is',
		got.status === 405 && got.headers.allow === 'POST' && got.answer?.reason === 'method', `${got.status} / ${got.answer?.reason}`)
	const typed = await call(api, 'command=ls', { type: 'text/plain' })
	check('a body that is not JSON is refused before it is read',
		typed.status === 415 && typed.answer?.reason === 'media-type', `${typed.status} / ${typed.answer?.reason}`)
	const broken = await call(api, 'not json at all')
	check('a body that does not parse is a bad request',
		broken.status === 400 && broken.answer?.reason === 'bad-request', `${broken.status} / ${broken.answer?.reason}`)
	const empty = await call(api, JSON.stringify({ command: '   ' }))
	check('a line with nothing after the mark never reaches the executor',
		empty.status === 400 && empty.answer?.reason === 'bad-command' && shell.specs.length === 0, `${empty.status} / ${empty.answer?.reason}`)
	const long = await call(api, JSON.stringify({ command: 'x'.repeat(8 * 1024 + 1) }))
	check('a command past the ceiling is refused rather than run',
		long.status === 400 && long.answer?.reason === 'bad-command', `${long.status} / ${long.answer?.reason}`)
	const huge = await call(api, JSON.stringify({ command: 'x'.repeat(64 * 1024) }))
	check('a body past the body ceiling is refused, not read',
		huge.status === 413 && huge.answer?.reason === 'too-large', `${huge.status} / ${huge.answer?.reason}`)
	check('none of the refusals reached the executor', shell.specs.length === 0, `${shell.specs.length} execution(s)`)
}

{
	const shell = shellOf([{ exitCode: 0, stdout: { text: 'ran', truncated: false }, stderr: { text: '', truncated: false } }])
	const api = mount({ shell, config: { cmdEnabled: 0 } })
	apply(api.ctx, { cmdEnabled: 0 })
	const off = await call(api, JSON.stringify({ command: 'ls' }))
	check('the switch off refuses the line with its own name',
		off.status === 200 && off.answer?.ok === false && off.answer?.reason === 'off', JSON.stringify(off.answer))
	const on = mount({ shell })
	apply(on.ctx, {})
	const ran = await call(on, JSON.stringify({ command: 'ls' }))
	check('and the same line runs with the switch on', ran.answer?.ok === true && shell.specs.length === 1, JSON.stringify(ran.answer))
}

{
	const api = mount({ shell: undefined })
	apply(api.ctx, {})
	const absent = await call(api, JSON.stringify({ command: 'ls' }))
	check('a composition with no shell executor still answers, and says why',
		absent.status === 200 && absent.answer?.ok === false && absent.answer?.reason === 'unavailable', JSON.stringify(absent.answer))
}

/* ------------------------------------------------- what the executor throws */

{
	const failure = new Error('spawn bash ENOENT')
	const shell = shellOf([() => { throw failure }])
	const api = mount({ shell })
	apply(api.ctx, {})
	const broke = await call(api, JSON.stringify({ command: 'ls' }))
	check('an executor that fails is a sentence the console can print, and a line in the log',
		broke.status === 200 && broke.answer?.ok === false && String(broke.answer?.reason).startsWith('error: ')
			&& api.logged.length === 1 && api.logged[0].includes('ENOENT'),
		`${JSON.stringify(broke.answer)} / ${JSON.stringify(api.logged)}`)
}

/* ---------------------------------------------------------- the workspace read */

{
	const shell = shellOf([{ exitCode: 0, stdout: { text: '', truncated: false }, stderr: { text: '', truncated: false } }])
	const api = mount({
		shell,
		workspaces: { list: () => { throw new Error('registry is offline') } },
	})
	apply(api.ctx, {})
	const ran = await call(api, JSON.stringify({ sessionId: 'session-1', command: 'pwd' }))
	check('a registry that cannot answer does not refuse the command',
		ran.answer?.ok === true && shell.specs[0]?.workdir === '/default', JSON.stringify(ran.answer?.reason ?? ran.answer?.cwd))
	check('and the log says why the workspace could not be read',
		api.logged.some((line) => line.includes('registry is offline')), JSON.stringify(api.logged))
}

console.log(lines.join('\n'))
console.log(failures.length === 0
	? `\nall ${lines.length} checks passed`
	: `\n${failures.length} of ${lines.length} checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
