/**
 * Purifier side conversation — the host half, driven without a host.
 *
 * The guardrails a side conversation runs under are not model behaviour, so they
 * should not need a model to check. This script mounts `lib/index.js` into a
 * stub composition — a web server that keeps the routes, a connection service
 * that objects or does not, a system prompt that keeps the sections it is handed
 * — and then drives the two halves the browser half talks to: the declaration
 * route, and the section the declaration turns on.
 *
 * It is not the bundle's self-check: `verify.mjs` owns the browser half —
 * including everything the browser half does with these two — and
 * `verify.browser.mjs` drives the page in a real browser. This is the piece
 * neither of those can reach, the node half's own logic.
 *
 * Usage:
 *   node side.test.mjs
 */

import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
import { createChecks } from './test/support/check.mjs'
const { check, lines, failures } = createChecks()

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
 * A composition with the three services the host half asks for: a web server
 * that keeps what is registered on it, a connection service whose fence objects
 * or does not, and a system prompt that keeps its sections.
 * @param options - the fence's answer.
 * @returns the context to apply the row with, and everything read back.
 */
function mount({ rejection } = {}) {
	const routes = new Map()
	const sections = []
	const disposers = []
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
		logger: { warn: () => {} },
		get: () => undefined,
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
	return { ctx, routes, sections, disposers }
}

/**
 * Declare one side conversation, the way the browser half does.
 * @param api - the mounted row.
 * @param body - the declaration.
 * @returns the answer, parsed.
 */
async function declare(api, body) {
	const response = responseOf()
	await api.routes.get('/purifier/side').handler(requestOf(JSON.stringify(body)), response)
	return { status: response.statusCode, headers: response.headers, answer: response.body === '' ? null : JSON.parse(response.body) }
}

/**
 * What the model would be told for one Session.
 * @param api - the mounted row.
 * @param session - the Session id.
 * @returns the section's text.
 */
function told(api, session) {
	return api.sections[0].text({ agent: { session: { id: session } } })
}

const { apply, Config } = await import(pathToFileURL(path.join(here, 'lib/index.js')).href)

/* ------------------------------------------------------- the declarations */

{
	const api = mount()
	apply(api.ctx, {})
	const route = api.routes.get('/purifier/side')
	check('the row registers a side-conversation route of its own',
		route !== undefined, [...api.routes.keys()].join(', '))
	check('the route is exact, and a path of this package',
		route?.kind === 'exact' && route?.path.startsWith('/purifier/'), `${route?.kind} ${route?.path}`)
	check('the guardrails are one named section of the system prompt',
		api.sections.length === 1 && api.sections[0].name === 'purifier:side' && api.sections[0].order === 450,
		JSON.stringify(api.sections.map(section => [section.name, section.order])))

	check('an ordinary Session is told nothing at all',
		told(api, 'session-main') === '', JSON.stringify(told(api, 'session-main')))
	check('an assembly with no agent is told nothing either',
		api.sections[0].text({}) === '' && api.sections[0].text(undefined) === '')

	const opened = await declare(api, { action: 'open', session: 'session-side', parent: 'session-main' })
	check('a declaration is accepted and answered in one shape',
		opened.status === 200 && opened.answer?.ok === true && opened.answer?.action === 'open',
		`${opened.status} ${JSON.stringify(opened.answer)}`)
	const text = told(api, 'session-side')
	check('the declared child is told it is a side conversation, not the main thread',
		text.includes('side conversation') && text.includes('not the main thread'), JSON.stringify(text.slice(0, 60)))
	check('the inherited history is named as reference and not as a task',
		text.includes('inherited history') && text.includes('reference material')
		&& text.includes('after that boundary'), 'the boundary paragraph')
	check('inspection is allowed and mutation is not',
		text.includes('Non-mutating inspection is welcome') && text.includes('Do not modify files')
		&& text.includes('escalated permissions'), 'the guardrail paragraph')
	check('the parent Session is told nothing by the child\'s declaration',
		told(api, 'session-main') === '')

	const closed = await declare(api, { action: 'close', session: 'session-side' })
	check('retracting the declaration takes the guardrails away',
		closed.status === 200 && closed.answer?.ok === true && told(api, 'session-side') === '',
		JSON.stringify(closed.answer))
	check('retracting a Session that was never declared is not an error',
		(await declare(api, { action: 'close', session: 'session-unknown' })).answer?.ok === true)

	// Every contribution is an effect. The routes here are not the only ones a
	// bundle may register, so what is asserted is the consequence rather than a
	// count: dropping what this row installed takes its route and its section
	// back out, and applying it again puts them back.
	for (const dispose of api.disposers) dispose()
	check('the route and the section are effects, so unmounting removes them',
		!api.routes.has('/purifier/side') && api.sections.length === 0,
		`${api.routes.size} route(s), ${api.sections.length} section(s)`)
	apply(api.ctx, {})
	check('applying the row again puts them back',
		api.routes.has('/purifier/side') && api.sections.length === 1,
		`${api.routes.size} route(s), ${api.sections.length} section(s)`)
}

/* ------------------------------------------------------------ the refusals */

{
	const api = mount({ rejection: 401 })
	apply(api.ctx, {})
	const refused = await declare(api, { action: 'open', session: 'session-side', parent: 'session-main' })
	check('the trust fence answers first, and answers alone',
		refused.status === 401 && refused.answer === null, `${refused.status} / ${refused.answer}`)
	check('a refused declaration never reaches the prompt',
		told(api, 'session-side') === '')
}

{
	const api = mount()
	apply(api.ctx, {})
	const route = api.routes.get('/purifier/side')
	const answer = async (body, init) => {
		const response = responseOf()
		await route.handler(requestOf(body, init), response)
		return { status: response.statusCode, headers: response.headers, answer: response.body === '' ? null : JSON.parse(response.body) }
	}
	const read = await answer(undefined, { method: 'GET' })
	check('a GET reads back the pairs standing declared, without touching them',
		read.status === 200 && read.answer?.ok === true && Array.isArray(read.answer?.pairs),
		`${read.status} ${JSON.stringify(read.answer)}`)
	const wrong = await answer(undefined, { method: 'PUT' })
	check('any other method is refused, and the allowance names both verbs',
		wrong.status === 405 && wrong.headers.allow === 'GET, POST' && wrong.answer?.reason === 'method',
		`${wrong.status} ${wrong.headers.allow} ${JSON.stringify(wrong.answer)}`)
	const typed = await answer('{}', { type: 'text/plain' })
	check('a body that is not JSON is refused before it is read',
		typed.status === 415 && typed.answer?.reason === 'media-type', `${typed.status} ${JSON.stringify(typed.answer)}`)
	const broken = await answer('{')
	check('a body that does not parse is a bad request',
		broken.status === 400 && broken.answer?.reason === 'bad-request', JSON.stringify(broken.answer))
	const huge = await answer(JSON.stringify({ action: 'open', session: 'a'.repeat(17 * 1024), parent: 'p' }))
	check('a body over the ceiling is refused rather than buffered',
		huge.status === 413 && huge.answer?.reason === 'too-large', `${huge.status} ${JSON.stringify(huge.answer)}`)
	for (const [label, body] of [
		['a missing Session', { action: 'open', parent: 'session-main' }],
		['a Session that is not a string', { action: 'open', session: 7, parent: 'session-main' }],
		['a Session carrying a control character', { action: 'open', session: 'session\nmain', parent: 'session-main' }],
		['a Session longer than any id', { action: 'open', session: 's'.repeat(201), parent: 'session-main' }],
	]) {
		const refused = await answer(JSON.stringify(body))
		check(`${label} is refused as a Session`, refused.status === 400 && refused.answer?.reason === 'bad-session',
			`${refused.status} ${JSON.stringify(refused.answer)}`)
	}
	const parentless = await answer(JSON.stringify({ action: 'open', session: 'session-side' }))
	check('an open declaration without a parent is refused',
		parentless.status === 400 && parentless.answer?.reason === 'bad-parent', JSON.stringify(parentless.answer))
	const unknown = await answer(JSON.stringify({ action: 'sideways', session: 'session-side' }))
	check('an action this half does not know is refused',
		unknown.status === 400 && unknown.answer?.reason === 'bad-action', JSON.stringify(unknown.answer))
	check('none of the refusals declared anything', told(api, 'session-side') === '')
}

/* ------------------------------------------------------------- the bound */

{
	const api = mount()
	apply(api.ctx, {})
	const open = (session) => declare(api, { action: 'open', session, parent: 'session-main' })
	for (let at = 0; at < 16; at += 1) await open(`session-${at}`)
	check('the bound holds sixteen declarations at once',
		told(api, 'session-0').includes('side conversation') && told(api, 'session-15').includes('side conversation'))
	// A repeat is one declaration, so it must not evict the one that is oldest.
	await open('session-0')
	await open('session-16')
	check('declaring the same child twice does not evict anybody else',
		told(api, 'session-1').includes('side conversation'), 'session-1 survived the repeat')
	check('the oldest declaration goes when the bound is passed',
		told(api, 'session-16').includes('side conversation') && told(api, 'session-0') === '',
		'session-16 in, session-0 out')
}

/* -------------------------------------------------------------- the knob */

{
	const values = Config['~standard'].validate({}).value
	check('the knob is declared, and it ships on', values.sideEnabled === 1, String(values.sideEnabled))
	check('the knob is clamped to its bounds',
		Config['~standard'].validate({ sideEnabled: 7 }).value.sideEnabled === 1
		&& Config['~standard'].validate({ sideEnabled: -3 }).value.sideEnabled === 0)
	const field = Config.dict.sideEnabled
	check('the field is live-editable, bounded, and labelled',
		field?.meta?.volatile === true && field.meta.min === 0 && field.meta.max === 1
		&& typeof field.meta.description === 'string', JSON.stringify(field?.meta))
	const order = Object.keys(Config.dict)
	// Where the row stands among the composer's features rather than which row comes
	// next to it: the completion, the next prompts and the command line are declared
	// side by side, and a feature added between two of them is not this knob moving.
	check('the form carries the knob among the composer features it sits beside',
		order.indexOf('sideEnabled') > order.indexOf('completeEnabled')
		&& order.indexOf('sideEnabled') < order.indexOf('cmdEnabled'), order.join(', '))
}

console.log(lines.join('\n'))
console.log(failures.length === 0
	? `\nside: all ${lines.length} checks passed`
	: `\nside: ${failures.length} of ${lines.length} checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
