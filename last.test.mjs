/**
 * Purifier rail last lines — the batch route without a host.
 *
 * The rail asks one request for the visible Sessions' most recent assistant
 * text. This mounts the real `apply` into a stub composition with a scripted
 * `sessionQuery` and drives the route: the last text, the empty, missing,
 * broken and tool-only cases, the batch bound, the cache by `updatedAt`, and
 * every refusal that is not a per-item answer.
 *
 * Usage:
 *   node last.test.mjs
 */

import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
import { createChecks } from './test/support/check.mjs'
const { check, lines, failures } = createChecks()

/** One request, as `readBody` reads it. */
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

/** One response, recording the answer. */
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

/** One assistant message event. */
const assistant = (text, seq = 1) => ({
	type: 'assistant/message',
	seq,
	data: { message: { content: [{ type: 'text', text }] } },
})

/** One user message event. */
const user = (text, seq = 1) => ({
	type: 'user/message',
	seq,
	data: { content: [{ type: 'text', text }] },
})

/** A failure with the query service's code. */
const failure = (code) => Object.assign(new Error(code), { code })

/**
 * Mount the row the way the Loader does.
 * @param options - the events per Session, a refusal, and a rejection code.
 * @returns the routes, the reads, and the context.
 */
function mount({ events = {}, rejection, broken = {} } = {}) {
	const routes = new Map()
	const reads = []
	const logged = []
	const query = {
		observeSession(id, options = {}) {
			reads.push(id)
			if (broken[id] !== undefined) throw broken[id]
			const eventsFor = events[id] ?? []
			options.signal?.throwIfAborted?.()
			return Promise.resolve({
				events: eventsFor,
				[Symbol.dispose]() {},
			})
		},
	}
	const scoped = {
		effect(callback) { return callback() },
		webServer: { register: (route) => { routes.set(route.path, route); return () => routes.delete(route.path) } },
		connection: { requestRejection: () => rejection },
		systemPrompt: { section: () => () => {} },
		logger: { warn: (line) => logged.push(line) },
		get: (name) => (name === 'sessionQuery' ? query : undefined),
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
	return { ctx, routes, reads, logged }
}

/** Answer one batch through the mounted route. */
async function call(api, body, init) {
	const response = responseOf()
	await api.routes.get('/purifier/last').handler(requestOf(body, init), response)
	return {
		status: response.statusCode,
		headers: response.headers,
		answer: response.body === '' ? null : JSON.parse(response.body),
	}
}

const { apply } = await import(pathToFileURL(path.join(here, 'lib/index.js')).href)

/* ------------------------------------------------------------ the answers */

{
	const events = {
		's-one': [user('question', 1), assistant('first answer', 2), assistant('last answer', 3)],
		's-empty': [user('just a question', 1)],
		's-tool': [assistant('text before the call', 1), { type: 'assistant/message', seq: 2, data: { message: { content: [{ type: 'tool-call' }] } } }],
		's-long': [assistant('x'.repeat(220), 1)],
		's-mark': [assistant('**bold** and `code` with [a link](https://example.com)', 1)],
		's-code': [assistant('```js\nconst answer = 42\n```', 1)],
	}
	const api = mount({
		events,
		broken: {
			's-missing': failure('SESSION_QUERY_SESSION_NOT_FOUND'),
			's-broken': failure('SESSION_QUERY_PERSISTENCE_FAILED'),
		},
	})
	apply(api.ctx, {})
	check('the row registers the batch last-line route', api.routes.has('/purifier/last'), [...api.routes.keys()].join(', '))
	const items = [
		{ id: 's-one', updatedAt: 10 },
		{ id: 's-empty', updatedAt: 11 },
		{ id: 's-tool', updatedAt: 12 },
		{ id: 's-long', updatedAt: 13 },
		{ id: 's-mark', updatedAt: 16 },
		{ id: 's-code', updatedAt: 17 },
		{ id: 's-missing', updatedAt: 14 },
		{ id: 's-broken', updatedAt: 15 },
	]
	const said = await call(api, JSON.stringify({ items }))
	const byId = Object.fromEntries((said.answer?.items ?? []).map(item => [item.id, item]))
	check('the batch answers every well-shaped item with one HTTP 200',
		said.status === 200 && said.answer?.items?.length === items.length, JSON.stringify(said.answer))
	check('the last assistant text is the last thing the assistant said',
		byId['s-one']?.state === 'ok' && byId['s-one']?.text === 'last answer',
		JSON.stringify(byId['s-one']))
	check('a Session with no assistant text is empty, not missing',
		byId['s-empty']?.state === 'empty' && byId['s-empty']?.text === '',
		JSON.stringify(byId['s-empty']))
	check('a trailing tool call does not hide the text before it',
		byId['s-tool']?.text === 'text before the call', JSON.stringify(byId['s-tool']))
	check('a long answer is flattened to one bounded line',
		byId['s-long']?.text?.length === 160 && byId['s-long']?.text?.endsWith('…'),
		`${byId['s-long']?.text?.length}: ${JSON.stringify(byId['s-long']?.text?.slice(-8))}`)
	check('markdown packaging is taken out of the prose the row draws',
		byId['s-mark']?.text === 'bold and code with a link', JSON.stringify(byId['s-mark']?.text))
	check('a code-only answer keeps its code rather than becoming no reply',
		byId['s-code']?.state === 'ok' && byId['s-code']?.text === 'const answer = 42', JSON.stringify(byId['s-code']))
	check('a deleted log is missing rather than an empty answer',
		byId['s-missing']?.state === 'missing' && byId['s-missing']?.text === '',
		JSON.stringify(byId['s-missing']))
	check('a broken log is an error and does not fail the batch',
		byId['s-broken']?.state === 'error', JSON.stringify(byId['s-broken']))
	check('the answer is JSON and uncached', said.headers['content-type'] === 'application/json; charset=utf-8' && said.headers['cache-control'] === 'no-store', JSON.stringify(said.headers))

	// The same stamp is the same answer: the second request must not read the
	// logs again. A new stamp is the invalidation, and only that Session is read.
	const readsAfterFirst = api.reads.length
	const again = await call(api, JSON.stringify({ items }))
	check('the same updatedAt is served from the route cache without a second read',
		again.status === 200 && api.reads.length === readsAfterFirst, `${readsAfterFirst} -> ${api.reads.length} read(s)`)
	const moved = items.map(item => item.id === 's-one' ? { ...item, updatedAt: 99 } : item)
	const reread = await call(api, JSON.stringify({ items: moved }))
	check('a new updatedAt re-reads only the Session that moved',
		reread.status === 200 && api.reads.length === readsAfterFirst + 1 && api.reads.at(-1) === 's-one',
		`${api.reads.slice(readsAfterFirst).join(',')}`)
}

/* ------------------------------------------------------------ the refusals */

{
	const api = mount()
	apply(api.ctx, {})
	const tooMany = Array.from({ length: 25 }, (_, at) => ({ id: `s-${at}`, updatedAt: at }))
	check('a batch over the bound is refused before anything is read',
		(await call(api, JSON.stringify({ items: tooMany }))).status === 400 && api.reads.length === 0,
		`${api.reads.length} read(s)`)
	check('a body without items is refused',
		(await call(api, JSON.stringify({ nope: true }))).status === 400)
	check('an item with a path-shaped id is refused',
		(await call(api, JSON.stringify({ items: [{ id: '../../etc/passwd', updatedAt: 1 }] }))).status === 400)
	check('an item without a numeric stamp is refused',
		(await call(api, JSON.stringify({ items: [{ id: 's-one', updatedAt: 'now' }] }))).status === 400)
	check('a body that is not JSON is refused',
		(await call(api, '{')).status === 400)
	check('a non-POST is refused with its allow header',
		(await call(api, '', { method: 'GET' })).status === 405)
	check('a body that is not JSON content is refused',
		(await call(api, '{}', { type: 'text/plain' })).status === 415)
}

{
	const api = mount({ rejection: 401 })
	apply(api.ctx, {})
	const denied = await call(api, JSON.stringify({ items: [{ id: 's-one', updatedAt: 1 }] }))
	check('the trust fence answers before the body is read',
		denied.status === 401 && api.reads.length === 0, `${denied.status} / ${api.reads.length} read(s)`)
}

console.log(lines.join('\n'))
console.log(`\n${lines.length - failures.length} of ${lines.length} last-line checks passed`)
if (failures.length > 0) {
	console.error(failures.map(label => `  ${label}`).join('\n'))
	process.exit(1)
}
