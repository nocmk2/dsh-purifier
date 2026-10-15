/**
 * Purifier core board — the host half, driven without a host.
 *
 * The board is where the engine, inside a preset's own group, and the bundle's
 * host row, in the host realm, meet: the engine posts each move of a plan and
 * the row's route reads it back for the page. Two things about that are worth
 * pinning without booting anything. The board has to be one board however many
 * times the package is evaluated — that is the reason it lives on `globalThis` —
 * so this script imports the module twice, as two distinct evaluations, and
 * reads one's writes through the other. And the route has to stand behind the
 * fence and answer every refusal in the one shape the page reads.
 *
 * What the engine posts and when is `core.test.mjs`'s, which runs the engine in
 * a real host.
 *
 * Usage:
 *   node board.test.mjs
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

const boardUrl = pathToFileURL(path.join(here, 'lib/core/board.js')).href
// Two evaluations of the same file: the query makes the second a module of its
// own, which is what a second mount or a reload of the package is.
const one = await import(`${boardUrl}?evaluation=one`)
const two = await import(`${boardUrl}?evaluation=two`)

/* ------------------------------------------------------------- the board */

{
	const plan = (objective) => ({ objective, mode: 'terran', nodes: [{ id: 'a', goal: 'do a', state: 'pending' }], counts: { pending: 1 } })
	check('two evaluations of the module are two modules', one !== two && one.publish !== two.publish)
	one.publish('session-1', plan('first'), one.PHASE.planned)
	const seen = two.read('session-1')
	check('one evaluation\'s post is the other\'s read', seen?.objective === 'first' && seen.phase === 'planned' && Number.isFinite(seen.updatedAt),
		JSON.stringify(seen))
	check('a Session that posted nothing reads as null', one.read('session-nobody') === null)
	two.publish('session-1', plan('second'), two.PHASE.running)
	check('a later post replaces the earlier one', one.read('session-1')?.objective === 'second' && one.read('session-1')?.phase === 'running')
	one.publish('', plan('nobody'), one.PHASE.planned)
	one.publish('session-2', null, one.PHASE.planned)
	check('a post with no owner or no plan is not kept', one.read('') === null && one.read('session-2') === null)

	for (let index = 0; index < one.BOARD_LIMIT + 5; index += 1) one.publish(`bulk-${index}`, plan(`bulk ${index}`), one.PHASE.settled)
	check('the board keeps a bounded number of plans, the least recently moved going first',
		one.read('bulk-0') === null && one.read('bulk-4') === null && one.read('bulk-5') !== null && one.read(`bulk-${one.BOARD_LIMIT + 4}`) !== null,
		`${['bulk-0', 'bulk-5'].map(id => `${id}: ${one.read(id) === null ? 'gone' : 'kept'}`).join(', ')}`)
	one.publish('bulk-5', plan('moved again'), one.PHASE.running)
	for (let index = 0; index < 3; index += 1) one.publish(`late-${index}`, plan('late'), one.PHASE.planned)
	check('a plan that moves again is the newest, not the oldest', one.read('bulk-5')?.objective === 'moved again' && one.read('bulk-6') === null,
		`${one.read('bulk-5')?.objective} / ${one.read('bulk-6') === null ? 'gone' : 'kept'}`)
	two.forget('bulk-5')
	check('a forgotten plan is gone for every evaluation', one.read('bulk-5') === null)
}

/* ------------------------------------------------------------- the route */

/** One request, as `readBody` and the handler read it. */
function requestOf(body, { method = 'POST', type = 'application/json' } = {}) {
	const text = body === undefined ? '' : body
	return {
		method,
		headers: { 'content-type': type },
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
 * Mount the row the way the Loader does, and hand back the routes it registered.
 * @param rejection - what the fence answers, or undefined to let a request in.
 * @returns the routes and the context.
 */
function mount(rejection) {
	const routes = new Map()
	const scoped = {
		effect(callback) { return callback() },
		webServer: { register: (route) => { routes.set(route.path, route); return () => routes.delete(route.path) } },
		connection: { requestRejection: () => rejection },
		systemPrompt: { section: () => () => {} },
		logger: { warn: () => {} },
		get: () => undefined,
	}
	const ctx = { ...scoped, inject: (deps, callback) => { callback(scoped); return () => {} } }
	return { ctx, routes }
}

/** Answer one request through the mounted board route. */
async function call(api, body, init) {
	const response = responseOf()
	await api.routes.get('/purifier/core').handler(requestOf(body, init), response)
	return { status: response.statusCode, headers: response.headers, answer: response.body === '' ? null : JSON.parse(response.body) }
}

const { apply } = await import(pathToFileURL(path.join(here, 'lib/index.js')).href)

{
	const api = mount(undefined)
	apply(api.ctx, {})
	check('the row registers the board route, exact', api.routes.get('/purifier/core')?.kind === 'exact', [...api.routes.keys()].join(', '))
	one.publish('session-route', { objective: 'read me', mode: 'zerg', nodes: [{ id: 'shard', goal: 'a shard', state: 'success' }] }, one.PHASE.settled)
	const read = await call(api, JSON.stringify({ session: 'session-route' }))
	check('a posted plan is read back, as posted', read.status === 200 && read.answer?.ok === true && read.answer.board?.objective === 'read me' && read.answer.board.phase === 'settled',
		JSON.stringify(read.answer))
	check('the answer is JSON and uncached', read.headers['content-type'] === 'application/json; charset=utf-8' && read.headers['cache-control'] === 'no-store', JSON.stringify(read.headers))
	const none = await call(api, JSON.stringify({ session: 'session-without-a-plan' }))
	check('a Session with no plan answers null rather than refusing', none.status === 200 && none.answer?.ok === true && none.answer.board === null, JSON.stringify(none.answer))
	const bad = await call(api, JSON.stringify({ session: '../../etc/passwd' }))
	check('an id that is not one is refused', bad.status === 400 && bad.answer?.reason === 'bad-session', JSON.stringify(bad.answer))
	const missing = await call(api, JSON.stringify({}))
	check('a request that names no Session is refused', missing.status === 400 && missing.answer?.reason === 'bad-session', JSON.stringify(missing.answer))
	const broken = await call(api, 'not json')
	check('a body that does not parse is refused the same way', broken.status === 400 && broken.answer?.reason === 'bad-session', JSON.stringify(broken.answer))
	const got = await call(api, undefined, { method: 'GET' })
	check('a method that is not POST is refused with the one that is', got.status === 405 && got.headers.allow === 'POST', `${got.status} / ${got.headers.allow}`)
	const typed = await call(api, 'session=x', { type: 'text/plain' })
	check('a body that is not JSON is refused before it is read', typed.status === 415, String(typed.status))
}

{
	const api = mount(403)
	apply(api.ctx, {})
	const fenced = await call(api, JSON.stringify({ session: 'session-route' }))
	check('the trust fence answers first, and answers alone', fenced.status === 403 && fenced.answer === null, `${fenced.status} / ${JSON.stringify(fenced.answer)}`)
}

{
	const api = mount(undefined)
	apply(api.ctx, { coreBoardEnabled: 0 })
	const off = await call(api, JSON.stringify({ session: 'session-route' }))
	check('the switch off refuses with its own name, and hands over no plan', off.status === 200 && off.answer?.ok === false && off.answer.reason === 'off' && off.answer.board === undefined,
		JSON.stringify(off.answer))
}

console.log(lines.join('\n'))
console.log(failures.length === 0
	? `\nboard: all ${lines.length} checks passed`
	: `\nboard: ${failures.length} of ${lines.length} checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
