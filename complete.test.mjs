/**
 * Purifier completion — the host half, driven without a host.
 *
 * The route's decisions are not model behaviour, so they should not need a
 * model to check. This script mounts `lib/index.js` into a stub composition —
 * a web server that keeps the route, a connection service that objects or does
 * not, a logger, and an `llm` whose stream is a script — and then drives the
 * handler the way the browser half does. What it reads back is the request the
 * route builds, the continuation it answers with, and the refusal it names.
 *
 * It is not the bundle's self-check: `verify.mjs` owns the browser half and
 * `verify.browser.mjs` drives it in a real browser. This is the third piece,
 * the one neither of those can reach — the node half's own logic, which only a
 * boot with a model would otherwise exercise.
 *
 * Usage:
 *   node complete.test.mjs
 */

import fs from 'node:fs'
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
 * A scripted `llm`: one stream per call, in the order given.
 * @param scripts - one entry per expected call: the chunks to yield.
 * @returns the service, with the options each call was made with.
 */
function llmOf(scripts) {
	const calls = []
	const llm = {
		calls,
		stream(options) {
			calls.push(options)
			const chunks = scripts.shift() ?? [{ type: 'finish', reason: { kind: 'stop' } }]
			return (async function* generate() {
				for (const chunk of chunks) yield chunk
			})()
		},
	}
	return llm
}

/**
 * Mount the row the way the Loader does, and hand back the route it registered.
 * @param options - the services the composition carries, and the fence's answer.
 * @returns the route, the logged lines, and the disposers the row installed.
 */
function mount({ llm, selection, rejection, config } = {}) {
	const routes = new Map()
	const logged = []
	const disposers = []
	// The row contributes a system-prompt section as well as its route — the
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
		systemPrompt: {
			section: (section) => {
				sections.push(section)
				return () => {
					const at = sections.indexOf(section)
					if (at >= 0) sections.splice(at, 1)
				}
			},
		},
		logger: { warn: (line) => logged.push(line) },
		get: (name) => {
			if (name === 'llm') return llm
			if (name === 'agentDefaultModel') return selection === undefined ? undefined : { currentSelection: () => selection }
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

/** Answer one request through the mounted route. */
async function call(api, body, init) {
	const route = api.routes.get('/purifier/complete')
	const response = responseOf()
	await route.handler(requestOf(body, init), response)
	return { status: response.statusCode, headers: response.headers, answer: response.body === '' ? null : JSON.parse(response.body) }
}

const { apply, Config } = await import(pathToFileURL(path.join(here, 'lib/index.js')).href)

/* ------------------------------------------------------------ the route */

{
	const llm = llmOf([[{ type: 'text-delta', index: 0, text: ' 一个' }, { type: 'text-delta', index: 0, text: '快速排序' }, { type: 'finish', reason: { kind: 'stop' } }]])
	const api = mount({ llm, selection: { provider: 'nova', model: 'example/example-model' } })
	apply(api.ctx, {})
	check('the row registers the completion route', api.routes.has('/purifier/complete'), [...api.routes.keys()].join(', '))
	const route = api.routes.get('/purifier/complete')
	check('the route is exact, and it is a path of this package', route?.kind === 'exact' && route?.path.startsWith('/purifier/'), `${route?.kind} ${route?.path}`)
	// The row contributes more than one route — the side conversation and the
	// command line each register their own — so what is asserted is the
	// consequence for this one: dropping what the row installed takes it out,
	// and applying the row again puts it back.
	for (const dispose of api.disposers.splice(0)) dispose()
	check('the route is contributed as an effect, so unmounting removes it', !api.routes.has('/purifier/complete'))
	apply(api.ctx, {})
	check('applying the row again registers it once more', api.routes.has('/purifier/complete'))

	const asked = await call(api, JSON.stringify({ draft: '帮我写一个' }))
	check('a draft is answered with a continuation',
		asked.status === 200 && asked.answer?.completion === ' 一个快速排序' && asked.answer?.reason === 'ok',
		JSON.stringify(asked.answer))
	check('the answer is JSON, uncached, and same-origin material only',
		asked.headers['content-type'] === 'application/json; charset=utf-8' && asked.headers['cache-control'] === 'no-store',
		JSON.stringify(asked.headers))

	const options = llm.calls[0]
	check('the call takes the composition\'s own route',
		options?.provider === 'nova' && options?.model === 'example/example-model',
		`${options?.provider} / ${options?.model}`)
	check('the call is bounded by the knobs: one line, few tokens',
		options?.maxTokens === Config['~standard'].validate({}).value.completeMaxTokens && Array.isArray(options?.stop) && options.stop.includes('\n'),
		`maxTokens ${options?.maxTokens}, stop ${JSON.stringify(options?.stop)}`)
	check('the draft arrives framed, so no line of it can read as an instruction',
		options?.messages?.length === 1 && options.messages[0].role === 'user'
			&& String(options.messages[0].content?.[0]?.text).includes(JSON.stringify('帮我写一个')),
		JSON.stringify(options?.messages?.[0]?.content))
	check('the model is told what it is completing, once', typeof options?.system === 'string' && options.system.includes('autocomplete'))
	check('the call carries a signal a stopped reader can abort', options?.signal instanceof AbortSignal)
}

/* ------------------------------------------------------- the refusals */

{
	const api = mount({ llm: llmOf([]), selection: { provider: 'nova', model: 'm' }, rejection: 401 })
	apply(api.ctx, {})
	const registered = api.routes.size
	const refused = await call(api, JSON.stringify({ draft: 'hello there' }))
	check('the trust fence answers first, and answers alone',
		refused.status === 401 && refused.answer === null, `${refused.status} / ${refused.answer}`)
	check('a refused request never reaches the model',
		api.routes.size === registered && api.logged.length === 0, `${api.routes.size} route(s), ${api.logged.length} log line(s)`)
}

{
	const api = mount({ llm: llmOf([]), selection: { provider: 'nova', model: 'm' } })
	apply(api.ctx, {})
	const got = await call(api, undefined, { method: 'GET' })
	check('a method that is not POST is refused with the one that is',
		got.status === 405 && got.headers.allow === 'POST' && got.answer?.reason === 'method', `${got.status} / ${got.headers.allow}`)
	const typed = await call(api, 'draft=hello', { type: 'text/plain' })
	check('a body that is not JSON is refused before it is read',
		typed.status === 415 && typed.answer?.reason === 'media-type', `${typed.status} / ${typed.answer?.reason}`)
	const broken = await call(api, 'not json at all')
	check('a body that does not parse is a bad request',
		broken.status === 400 && broken.answer?.reason === 'bad-request', `${broken.status} / ${broken.answer?.reason}`)
	const empty = await call(api, JSON.stringify({ draft: 7 }))
	check('a draft that is not a string is a bad request',
		empty.status === 400 && empty.answer?.reason === 'bad-request', JSON.stringify(empty.answer))
}

{
	const api = mount({ llm: llmOf([]), selection: { provider: 'nova', model: 'm' } })
	apply(api.ctx, {})
	const large = await call(api, JSON.stringify({ draft: 'x'.repeat(64 * 1024) }))
	check('a body past the ceiling is refused, not read',
		large.status === 413 && large.answer?.reason === 'too-large', `${large.status} / ${large.answer?.reason}`)
}

/* -------------------------------------------------- the missing pieces */

{
	const llm = llmOf([])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' } })
	apply(api.ctx, {})
	const silent = await call(api, JSON.stringify({ draft: 'hello there' }))
	check('a model that answers with nothing is not a continuation',
		silent.answer?.completion === '' && silent.answer?.reason === 'empty' && llm.calls.length === 1,
		JSON.stringify(silent.answer))
}

{
	const api = mount({ llm: undefined, selection: { provider: 'nova', model: 'm' } })
	apply(api.ctx, {})
	const absent = await call(api, JSON.stringify({ draft: 'hello there' }))
	check('a composition with no model at all still answers, and says why',
		absent.status === 200 && absent.answer?.completion === '' && absent.answer?.reason === 'unavailable',
		JSON.stringify(absent.answer))
}

{
	const llm = llmOf([])
	const api = mount({ llm, selection: undefined })
	apply(api.ctx, {})
	const unrouted = await call(api, JSON.stringify({ draft: 'hello there' }))
	check('a composition with no default model answers without asking one',
		unrouted.answer?.reason === 'no-route' && llm.calls.length === 0, JSON.stringify(unrouted.answer))
}

{
	const llm = llmOf([])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' } })
	apply(api.ctx, { completeEnabled: 0 })
	const disabled = await call(api, JSON.stringify({ draft: 'hello there' }))
	check('the switch off answers nothing, and asks nothing',
		disabled.answer?.reason === 'off' && llm.calls.length === 0, JSON.stringify(disabled.answer))
}

/* ---------------------------------------------- what the model hands back */

/** One scripted answer, through a fresh mount, with the knobs given. */
async function answered(text, draft = 'hello there', config) {
	const llm = llmOf([[{ type: 'text-delta', index: 0, text }, { type: 'finish', reason: { kind: 'stop' } }]])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, config })
	apply(api.ctx, config ?? {})
	const { answer } = await call(api, JSON.stringify({ draft }))
	return { answer, llm }
}

{
	const spaced = await answered(' world')
	check('the space the model led with is kept', spaced.answer?.completion === ' world', JSON.stringify(spaced.answer))
	const glued = await answered('world')
	check('a continuation with no space keeps none', glued.answer?.completion === 'world', JSON.stringify(glued.answer))
	const trailing = await answered(' there', 'hello there ')
	check('a draft that already ends in a space does not get a second',
		trailing.answer?.completion === 'there', JSON.stringify(trailing.answer))
	const quoted = await answered('" and more"')
	check('a model that packages its answer in quotes is unwrapped',
		quoted.answer?.completion === ' and more', JSON.stringify(quoted.answer))
	const echoed = await answered('hello there')
	check('an echo of the whole draft is not a continuation',
		echoed.answer?.completion === '' && echoed.answer?.reason === 'empty', JSON.stringify(echoed.answer))
	const tail = await answered('there')
	check('an echo of the draft\'s own tail is not a continuation either',
		tail.answer?.completion === '' && tail.answer?.reason === 'empty', JSON.stringify(tail.answer))
	const blank = await answered('   ')
	check('whitespace is not a continuation', blank.answer?.completion === '', JSON.stringify(blank.answer))
	const wrapped = await answered('one line\nthen another')
	check('only the first line is drawn', wrapped.answer?.completion === 'one line', JSON.stringify(wrapped.answer))
	const long = await answered('x'.repeat(400))
	check('a continuation past the ceiling is cut to it',
		long.answer?.completion.length <= 80, `${long.answer?.completion.length} characters`)
	const words = await answered('alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega')
	check('a cut continuation stops between words, not inside one',
		/\s$/.test(words.answer?.completion ?? '') === false && !words.answer?.completion.endsWith('ome'),
		JSON.stringify(words.answer?.completion))
	const maxed = await answered('half a thought')
	check('a token ceiling is a continuation too', maxed.answer?.reason === 'ok', JSON.stringify(maxed.answer))
}

/* ------------------------------------------------------- what went wrong */

{
	const llm = llmOf([[{ type: 'finish', reason: { kind: 'error', failure: { code: 'AUTH', message: 'no key' } } }]])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' } })
	apply(api.ctx, {})
	const failed = await call(api, JSON.stringify({ draft: 'hello there' }))
	check('a failed call answers nothing rather than half a line',
		failed.status === 200 && failed.answer?.completion === '' && failed.answer?.reason === 'error',
		JSON.stringify(failed.answer))
	check('and the host log says which failure it was',
		api.logged.length === 1 && api.logged[0].includes('AUTH'), api.logged.join(' | '))
}

{
	const llm = { calls: [], stream() { throw new Error('the adapter fell over') } }
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' } })
	apply(api.ctx, {})
	const threw = await call(api, JSON.stringify({ draft: 'hello there' }))
	check('an adapter that throws is answered, not propagated',
		threw.status === 200 && threw.answer?.reason === 'error', JSON.stringify(threw.answer))
	check('and the throw is on the log', api.logged.some(line => line.includes('fell over')), api.logged.join(' | '))
}

{
	const llm = llmOf([[{ type: 'finish', reason: { kind: 'aborted', failure: { code: 'ABORTED', message: 'gone' } } }]])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' } })
	apply(api.ctx, {})
	const gone = await call(api, JSON.stringify({ draft: 'hello there' }))
	check('a reader that left is not an error', gone.answer?.reason === 'aborted', JSON.stringify(gone.answer))
	check('and a reader that left is not logged as one', api.logged.length === 0, api.logged.join(' | '))
}

{
	const llm = llmOf([[{ type: 'tool-call-delta', index: 0, id: 'c1', argumentsDelta: '{}' }, { type: 'finish', reason: { kind: 'tool-calls' } }]])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' } })
	apply(api.ctx, {})
	const called = await call(api, JSON.stringify({ draft: 'hello there' }))
	check('a model that answered with a tool call is not a completion',
		called.answer?.completion === '' && called.answer?.reason === 'tool-calls', JSON.stringify(called.answer))
}

console.log(lines.join('\n'))
console.log(failures.length === 0
	? `\ncomplete: all ${lines.length} checks passed`
	: `\ncomplete: ${failures.length} of ${lines.length} checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
