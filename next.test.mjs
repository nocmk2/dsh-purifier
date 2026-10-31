/**
 * Purifier next prompts — the host half, driven without a host.
 *
 * What this route decides is not model behaviour, so it should not need a model
 * to check: what it reads out of a Session log, what it refuses, what it makes of
 * a reply, and what it tells the browser half when there is nothing to say. This
 * script mounts `lib/index.js` into a stub composition — a web server that keeps
 * the routes, a connection service that objects or does not, a logger, a session
 * query whose log is a fixture, and an `llm` whose stream is a script — and then
 * drives the handler the way the browser half does.
 *
 * It is the third piece of the feature's own checking, beside `verify.mjs` (the
 * wiring and the seat, against the stub page) and `verify.browser.mjs` (the tab
 * and the panel in a real Chromium). What neither of those can reach is this: the
 * digest is built from a log that only a real Session writes, and the reply is
 * parsed from text only a model writes.
 *
 * Usage:
 *   node next.test.mjs
 */

import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
import { createChecks } from './test/support/check.mjs'
const { check, lines, failures } = createChecks()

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

/** One user message, as the log carries it. */
function userMessage(text) {
	return { type: 'user/message', data: { role: 'user', content: [{ type: 'text', text }] } }
}

/** One assistant message, as the log carries it. */
function assistantMessage(text) {
	return {
		type: 'assistant/message',
		data: { message: { role: 'assistant', content: [{ type: 'text', text }] } },
	}
}

/** One tool call, as the log carries it: the arguments are the model's own text. */
function toolCall(name, args, callId = 'c1') {
	return { type: 'tool/call', data: { turn: 1, step: 1, callId, name, arguments: JSON.stringify(args) } }
}

/**
 * One settled call. A failed one carries `error`, which is the shape the loop
 * writes; `isError` is the other shape the same fact can arrive in.
 */
function toolResult(callId = 'c1', failed = false, shape = 'error') {
	const failure = failed ? (shape === 'error' ? { error: { code: 'E_TOOL', message: 'it failed' } } : { isError: true }) : {}
	return { type: 'tool/result', data: { callId, message: { content: [] }, ...failure } }
}

/**
 * Mount the row the way the Loader does, and hand back the route it registered.
 * @param options - the services the composition carries, the log, and the fence.
 * @returns the route, the logged lines, and the disposers the row installed.
 */
function mount({ llm, selection, rejection, config, events, sessionQuery } = {}) {
	const routes = new Map()
	const logged = []
	const disposers = []
	const leases = { disposed: 0 }
	const scoped = {
		effect(callback) {
			const dispose = callback()
			if (typeof dispose === 'function') disposers.push(dispose)
			return dispose
		},
		webServer: { register: (route) => { routes.set(route.path, route); return () => routes.delete(route.path) } },
		connection: { requestRejection: () => rejection },
		systemPrompt: { section: () => () => {} },
		logger: { warn: (line) => logged.push(line) },
		get: (name) => {
			if (name === 'llm') return llm
			if (name === 'agentDefaultModel') return selection === undefined ? undefined : { currentSelection: () => selection }
			// The service's real shape: a lease over the log, let go by the caller. The
			// stub counts the disposals so the route can be held to taking one.
			if (name === 'sessionQuery') {
				if (sessionQuery !== undefined) return sessionQuery
				return events === undefined ? undefined : {
					observeSession: async () => ({
						events,
						[Symbol.dispose]() { leases.disposed += 1 },
					}),
				}
			}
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
	return { ctx, routes, logged, disposers, leases }
}

/** Answer one request through the mounted route. */
async function call(api, body, init) {
	const response = responseOf()
	await api.routes.get('/purifier/next').handler(requestOf(body, init), response)
	return { status: response.statusCode, headers: response.headers, answer: response.body === '' ? null : JSON.parse(response.body) }
}

/** A JSON reply, the way the model is asked for one. */
function reply(list) {
	return [{ type: 'text-delta', index: 0, text: JSON.stringify({ prompts: list }) }, { type: 'finish', reason: { kind: 'stop' } }]
}

const { apply, Config } = await import(pathToFileURL(path.join(here, 'lib/index.js')).href)

/** A conversation with one finished turn in it: what the route is asked about. */
const FINISHED = [
	userMessage('把 import 面板拆出来'),
	toolCall('read_file', { file_path: 'lib/index.js' }, 'c1'),
	toolResult('c1'),
	toolCall('bash', { command: 'npm test' }, 'c2'),
	toolResult('c2', true),
	toolCall('edit_file', { file_path: 'lib/import/readers.js' }, 'c3'),
	toolResult('c3', true, 'isError'),
	assistantMessage('拆好了，但有一个 fixture 的路径要对一下。'),
]

/* ------------------------------------------------------------- the route */

{
	const llm = llmOf([reply([
		{ title: '修那个 fixture', text: '把 fixture 的路径改成新的读取入口，再跑一遍测试' },
		{ title: '先跑测试', text: 'npm test 里的那个失败先看一眼' },
		{ title: '看看 diff', text: '这次改了哪几个文件，有没有顺手的改动' },
	])])
	const api = mount({ llm, selection: { provider: 'nova', model: 'example/example-model' }, events: FINISHED })
	apply(api.ctx, {})
	check('the row registers the next-prompts route', api.routes.has('/purifier/next'), [...api.routes.keys()].join(', '))
	const route = api.routes.get('/purifier/next')
	check('the route is exact, and it is a path of this package', route?.kind === 'exact' && route?.path.startsWith('/purifier/'), `${route?.kind} ${route?.path}`)
	for (const dispose of api.disposers.splice(0)) dispose()
	check('the route is contributed as an effect, so unmounting removes it', !api.routes.has('/purifier/next'))
	apply(api.ctx, {})
	check('applying the row again registers it once more', api.routes.has('/purifier/next'))

	const answer = await call(api, JSON.stringify({ session: 'sess-1', language: 'zh' }))
	check('a Session with a finished turn is answered with three things to say',
		answer.status === 200 && answer.answer?.prompts?.length === 3 && answer.answer?.reason === 'ok',
		JSON.stringify(answer.answer))
	check('each one carries a message and the move it makes',
		answer.answer?.prompts?.every((one) => typeof one.text === 'string' && one.text !== '' && typeof one.title === 'string' && one.title !== ''),
		JSON.stringify(answer.answer?.prompts))
	check('the answer is JSON, uncached, and same-origin material only',
		answer.headers['content-type'] === 'application/json; charset=utf-8' && answer.headers['cache-control'] === 'no-store',
		JSON.stringify(answer.headers))
	check('the observation the log was read through is let go, not held warm',
		api.leases.disposed === 1, String(api.leases.disposed))

	const options = llm.calls[0]
	check('the call takes the composition\'s own route',
		options?.provider === 'nova' && options?.model === 'example/example-model',
		`${options?.provider} / ${options?.model}`)
	check('the call is bounded: three short messages and their titles',
		options?.maxTokens === 420, String(options?.maxTokens))
	check('the model is told what it is proposing, once',
		typeof options?.system === 'string' && options.system.includes('might say next')
		&& options.system.includes('one of each kind, never two of the same')
		&& /^carry:/m.test(options.system) && /^check:/m.test(options.system) && /^open:/m.test(options.system)
		&& options.system.includes('"kind":"carry"'),
		String(options?.system).split('\n')[0])
	check('the call carries a signal a stopped reader can abort', options?.signal instanceof AbortSignal)

	// The digest: what was said, what was done, and what came back failed. The
	// transcript the hover card is written from drops all of this, which is why
	// this route reads the log rather than reusing that read.
	const digest = String(options?.messages?.[0]?.content?.[0]?.text)
	check('what the user asked is carried, in their own words', digest.includes('把 import 面板拆出来'), digest.slice(0, 120))
	check('what the assistant answered is carried too', digest.includes('拆好了'), digest.slice(0, 120))
	check('a tool call is carried as the one argument that names it',
		digest.includes('read_file') && digest.includes('lib/index.js') && digest.includes('npm test'),
		digest.slice(0, 240))
	check('and a call that came back failed is marked where it stands, with what it said',
		digest.includes('npm test (failed: it failed)'), digest.slice(0, 240))
	check('the two shapes a failed result arrives in are both read',
		/npm test \(failed: it failed\)/.test(digest) && /readers\.js \(failed\)/.test(digest), digest.slice(0, 300))
	check('the digest arrives framed, so no line of it can read as an instruction',
		options?.messages?.length === 1 && options.messages[0].role === 'user'
			&& digest.includes('The tail of the conversation'),
		JSON.stringify(options?.messages?.[0]?.content))
	check('the reader\'s language is carried to the titles',
		String(options?.system).includes('Simplified Chinese'), String(options?.system).split('\n').pop())
}

/* --------------------------------------------------------------- the reply */

{
	// A model that ignores the schema and answers with a list is still answering:
	// a proposal dropped over its punctuation would be this route failing at the
	// one thing it does.
	const llm = llmOf([[{ type: 'text-delta', index: 0, text: '```\n1. 先跑测试 — npm test 里的失败先看一眼\n2. 修 fixture: 把路径改成新的入口\n3. 看看 diff：这次改了哪几个文件\n```' }, { type: 'finish', reason: { kind: 'stop' } }]])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: FINISHED })
	apply(api.ctx, {})
	const answer = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('a fenced list is read as three prompts',
		answer.answer?.prompts?.length === 3 && answer.answer.prompts[0].text.startsWith('npm test'),
		JSON.stringify(answer.answer?.prompts))
	check('a numbered line keeps its own title',
		answer.answer?.prompts?.[1]?.title === '修 fixture' && answer.answer.prompts[1].text.startsWith('把路径'),
		JSON.stringify(answer.answer?.prompts?.[1]))
	check('a line with no label keeps its colon',
		answer.answer?.prompts?.[2]?.title === '看看 diff' && answer.answer.prompts[2].text.startsWith('这次改了'),
		JSON.stringify(answer.answer?.prompts?.[2]))
}

{
	// Four proposals, two of them the same, and one of them a shape the schema did
	// not ask for: the browser half is handed three distinct messages with
	// something in them, which is all the panel can draw.
	const llm = llmOf([reply([
		{ title: 'a', text: '第一条' },
		{ title: 'b', text: '第一条' },
		{ title: 'c', text: '   ' },
		{ title: 'd', text: '第二条' },
		{ title: 'e', text: '第三条' },
		'第四条',
	])])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: FINISHED })
	apply(api.ctx, {})
	const answer = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('the answer is cut to three, deduplicated, and never empty',
		answer.answer?.prompts?.length === 3
		&& answer.answer.prompts.map((one) => one.text).join(' ') === '第一条 第二条 第三条',
		JSON.stringify(answer.answer?.prompts))
	check('a plain string is taken as the message it is',
		answer.answer?.prompts?.[0]?.title === 'a' && answer.answer.prompts[0].text === '第一条',
		JSON.stringify(answer.answer?.prompts?.[0]))
}

{
	const llm = llmOf([[{ type: 'text-delta', index: 0, text: '{"prompts": []}' }, { type: 'finish', reason: { kind: 'stop' } }]])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: FINISHED })
	apply(api.ctx, {})
	const answer = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('a list that parsed is the answer, even when it is empty',
		answer.answer?.prompts?.length === 0 && answer.answer?.reason === 'empty',
		JSON.stringify(answer.answer))
}

{
	const llm = llmOf([[{ type: 'text-delta', index: 0, text: 'I think you should run the tests.' }, { type: 'finish', reason: { kind: 'stop' } }]])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: FINISHED })
	apply(api.ctx, {})
	const answer = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('prose is not a proposal: a reply that is not a list is answered as empty',
		answer.answer?.prompts?.length === 0 && answer.answer?.reason === 'empty',
		JSON.stringify(answer.answer))
}

{
	// A list without markers is still a list when every line labels its move; the
	// marker is what a line with no label needs, not what the reply needs.
	const llm = llmOf([[{ type: 'text-delta', index: 0, text: '跑测试：把失败的那个先看一眼\n修路径：fixture 的入口换掉\n看 diff：这次改了哪几个文件' }, { type: 'finish', reason: { kind: 'stop' } }]])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: FINISHED })
	apply(api.ctx, {})
	const answer = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('an unmarked list of labelled lines is read as three prompts',
		answer.answer?.prompts?.length === 3 && answer.answer.prompts[0].title === '跑测试'
		&& answer.answer.prompts[2].text === '这次改了哪几个文件',
		JSON.stringify(answer.answer?.prompts))
}

/* --------------------------------------------------------------- the kinds */

{
	// The three are three directions, and the direction is data rather than a
	// sentence in the prompt: it comes back on each one, and the browser half draws
	// it. An answer with no kinds at all is still an answer, and carries none.
	const llm = llmOf([reply([
		{ kind: 'carry', title: '修路径', text: '把 fixture 的路径换成新的读取入口' },
		{ kind: 'check', title: '跑测试', text: 'npm test 再跑一遍，看还有没有红的' },
		{ kind: 'open', title: '看 diff', text: '这次改动有没有碰到别的读取器' },
	])])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: FINISHED })
	apply(api.ctx, {})
	const answer = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('each of the three arrives as the kind of move it is',
		answer.answer?.prompts?.map((one) => one.kind).join(',') === 'carry,check,open',
		JSON.stringify(answer.answer?.prompts?.map((one) => one.kind)))
}

{
	// A reply that names two checks and one carry has one direction twice. The
	// second check is kept only because nothing else claimed the third slot — an
	// answer of two rows is a thinner choice than one of three, and the two it has
	// still differ.
	const llm = llmOf([reply([
		{ kind: 'check', title: 'a', text: '跑一遍测试' },
		{ kind: 'check', title: 'b', text: '再看一眼那个报错' },
		{ kind: 'carry', title: 'c', text: '把路径改掉' },
	])])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: FINISHED })
	apply(api.ctx, {})
	const answer = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('one of each kind is preferred over the order they arrived in',
		answer.answer?.prompts?.map((one) => one.kind).join(',') === 'check,carry,check',
		JSON.stringify(answer.answer?.prompts?.map((one) => one.kind)))
	check('and the duplicate is only kept in the slot nothing else claimed',
		answer.answer?.prompts?.length === 3, String(answer.answer?.prompts?.length))
}

{
	// A model that says `continue`, `verify` or `follow-up` has answered the same
	// question in its own vocabulary: the kind is read through the names it gives
	// rather than the entry dropped over the word.
	const llm = llmOf([reply([
		{ kind: 'Continue', title: 'a', text: '接着改' },
		{ kind: 'verify', title: 'b', text: '跑一遍测试' },
		{ kind: 'follow-up', title: 'c', text: '那个没验过的假设怎么办' },
	])])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: FINISHED })
	apply(api.ctx, {})
	const answer = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('the kind is read through the name the model gave it',
		answer.answer?.prompts?.map((one) => one.kind).join(',') === 'carry,check,open',
		JSON.stringify(answer.answer?.prompts))
}

{
	// The line parse has no vocabulary to say a kind in, so those entries carry
	// none: a guessed chip beside a message would assert a direction it may not
	// have, and the panel draws the title alone.
	const llm = llmOf([[{ type: 'text-delta', index: 0, text: '1. 先跑测试\n2. 改路径\n3. 看 diff' }, { type: 'finish', reason: { kind: 'stop' } }]])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: FINISHED })
	apply(api.ctx, {})
	const answer = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('a reply with no kinds is still three messages, carrying none',
		answer.answer?.prompts?.length === 3 && answer.answer.prompts.every((one) => one.kind === ''),
		JSON.stringify(answer.answer?.prompts?.map((one) => one.kind)))
}

/* ------------------------------------------------------------ what it reads */

{
	// A turn that has been asked but not answered: the assistant message is
	// committed after the running flag drops, so this is the ordinary race, and
	// the browser half asks once more when it is told.
	const llm = llmOf([])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: [userMessage('先看看这个'), toolCall('read_file', { file_path: 'a.js' })] })
	apply(api.ctx, {})
	const answer = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('a log whose last word is the user\'s is answered as unfinished, and asks nothing',
		answer.answer?.reason === 'unfinished' && answer.answer?.prompts?.length === 0 && llm.calls.length === 0,
		JSON.stringify(answer.answer))
}

{
	const llm = llmOf([])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: [] })
	apply(api.ctx, {})
	const answer = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('a Session with no conversation is answered as empty',
		answer.answer?.reason === 'empty' && answer.answer?.prompts?.length === 0, JSON.stringify(answer.answer))
}

{
	// What was offered comes back as what not to offer: the panel has one control
	// that asks for three others, and this is what makes them others.
	const llm = llmOf([reply([{ title: 'x', text: '另一条' }])])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: FINISHED })
	apply(api.ctx, {})
	await call(api, JSON.stringify({ session: 'sess-1', avoid: ['第一条', '第二条', '', 7] }))
	const asked = String(llm.calls[0]?.messages?.[0]?.content?.[0]?.text)
	check('the three already offered are carried as what not to repeat',
		asked.includes('Already offered') && asked.includes('第一条') && asked.includes('第二条') && !asked.includes('7'),
		asked.slice(-160))
}

{
	// The log is read through the Session query, and a profile without one has no
	// conversation to be asked about rather than a failure to report.
	const llm = llmOf([])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' } })
	apply(api.ctx, {})
	const answer = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('a composition with no Session query is answered as empty, quietly',
		answer.status === 200 && answer.answer?.reason === 'empty' && api.logged.length === 0,
		`${JSON.stringify(answer.answer)} / ${api.logged.join(' | ')}`)
}

{
	// A shell that offers only the whole-log form still answers: the observation
	// lease is the preferred face, not the only one.
	const llm = llmOf([reply([{ title: 'x', text: '一条' }])])
	const api = mount({
		llm,
		selection: { provider: 'nova', model: 'm' },
		sessionQuery: { readSession: async () => ({ events: FINISHED }) },
	})
	apply(api.ctx, {})
	const answer = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('a service that offers only the whole-log read is still read',
		answer.answer?.reason === 'ok' && answer.answer?.prompts?.length === 1, JSON.stringify(answer.answer))
}

/* --------------------------------------------------------- what it reads */

{
	// The shapes the log actually writes, rather than the fixture's shorthand: the
	// identity of a result is on the message it answers with, and the failure is
	// the message's own flag. Reading only the top of the data — as this route did
	// — left every failed call as an anonymous line somewhere after it.
	const real = [
		userMessage('把 import 面板拆出来'),
		{ type: 'tool/call', data: { turn: 1, step: 1, callId: 'c1', name: 'read_file', arguments: JSON.stringify({ file_path: 'lib/import.js' }) } },
		{
			type: 'tool/result',
			data: {
				turn: 1,
				step: 1,
				message: {
					role: 'tool',
					toolCallId: 'c1',
					isError: true,
					content: [{ type: 'text', text: "Error: ENOENT: no such file or directory, open 'lib/import.js'\n    at read (lib/readers.js:12:9)" }],
				},
			},
		},
		assistantMessage('那个文件已经不在了，入口换到了 lib/import/index.js。'),
	]
	const llm = llmOf([reply([{ title: 'x', text: '一条' }])])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: real })
	apply(api.ctx, {})
	await call(api, JSON.stringify({ session: 'sess-1' }))
	const digest = String(llm.calls[0]?.messages?.[0]?.content?.[0]?.text)
	check('a failed call is marked on the call it belongs to, as the log writes it',
		digest.includes("read_file — lib/import.js (failed: ENOENT: no such file or directory, open 'lib/import.js')"),
		digest.slice(0, 300))
	check('and the first line of the failure is where the mark is, not the whole trace',
		!digest.includes('at read (lib/readers.js:12:9)'), digest.slice(0, 300))
	check('nothing is invented for a call whose identity is on the message',
		!digest.includes('a call came back failed'), digest.slice(0, 300))
}

{
	// One turn of real work is a dozen tool calls, so a window counted in lines can
	// be nothing but them. The window is cut at the user's message, and the ask is
	// the one line the character ceiling may not trim: everything else in the
	// digest is read to make sense of it.
	const heavy = [userMessage('把整个 import 面板拆成读取器')]
	for (let at = 0; at < 80; at += 1) {
		heavy.push({ type: 'tool/call', data: { turn: 1, step: at + 1, callId: `h${at}`, name: 'bash', arguments: JSON.stringify({ command: `npm test -- --filter=panel-${at}-${'x'.repeat(60)}` }) } })
	}
	heavy.push(assistantMessage('拆到一半，读取器分好了，面板还没接。'))
	const llm = llmOf([reply([{ title: 'x', text: '一条' }])])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: heavy })
	apply(api.ctx, {})
	await call(api, JSON.stringify({ session: 'sess-1' }))
	const digest = String(llm.calls[0]?.messages?.[0]?.content?.[0]?.text)
	check('a turn made of eighty calls still carries the ask it was given',
		digest.includes('把整个 import 面板拆成读取器'), digest.slice(0, 200))
	check('and the gap between that ask and the tail is said rather than silent',
		digest.includes('\\n…\\n'), digest.slice(0, 200))
	check('while the ceiling still keeps the digest near the size it was given',
		digest.length < 12 * 1024, `${digest.length} chars`)
}

{
	// Four turns more than the window holds: the answer is about where the work
	// stands, so the oldest go and the newest stay — counted in turns, not lines,
	// which is what keeps a turn's ask beside the calls that followed it.
	const many = []
	for (let turn = 1; turn <= 20; turn += 1) {
		many.push(userMessage(`第${turn}轮：把第 ${turn} 步做完`))
		many.push(assistantMessage(`第${turn}轮做完了。`))
	}
	const llm = llmOf([reply([{ title: 'x', text: '一条' }])])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: many })
	apply(api.ctx, {})
	await call(api, JSON.stringify({ session: 'sess-1' }))
	const digest = String(llm.calls[0]?.messages?.[0]?.content?.[0]?.text)
	check('the window holds the newest sixteen turns, each with the ask that began it',
		digest.includes('第5轮：把第 5 步做完') && digest.includes('第20轮：把第 20 步做完')
		&& !digest.includes('第4轮：把第 4 步做完'),
		digest.slice(0, 200))
}

/* ------------------------------------------------------------- the refusals */

{
	const api = mount({ llm: llmOf([]), selection: { provider: 'nova', model: 'm' }, events: FINISHED, rejection: 401 })
	apply(api.ctx, {})
	const refused = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('the trust fence answers first, and answers alone',
		refused.status === 401 && refused.answer === null, `${refused.status} / ${refused.answer}`)
}

{
	const api = mount({ llm: llmOf([]), selection: { provider: 'nova', model: 'm' }, events: FINISHED })
	apply(api.ctx, {})
	const wrongMethod = await call(api, JSON.stringify({ session: 'sess-1' }), { method: 'GET' })
	check('a method this route does not answer is told so',
		wrongMethod.status === 405 && wrongMethod.headers.allow === 'POST' && wrongMethod.answer?.reason === 'method',
		`${wrongMethod.status} / ${wrongMethod.headers.allow}`)
	const wrongType = await call(api, JSON.stringify({ session: 'sess-1' }), { type: 'text/plain' })
	check('a body that is not JSON is refused before it is read',
		wrongType.status === 415 && wrongType.answer?.reason === 'media-type', String(wrongType.status))
	const notJson = await call(api, 'not json at all')
	check('a body that does not parse names no Session',
		notJson.status === 400 && notJson.answer?.reason === 'bad-session', JSON.stringify(notJson.answer))
	const noSession = await call(api, JSON.stringify({ language: 'zh' }))
	check('a request naming no Session is a bad request',
		noSession.status === 400 && noSession.answer?.reason === 'bad-session', JSON.stringify(noSession.answer))
	const badSession = await call(api, JSON.stringify({ session: '../../etc/passwd' }))
	check('a Session id that is a path is not a Session',
		badSession.status === 400 && badSession.answer?.reason === 'bad-session', JSON.stringify(badSession.answer))
	const tooLarge = await call(api, JSON.stringify({ session: 'sess-1', avoid: ['x'.repeat(64 * 1024)] }))
	check('a body past the ceiling is refused rather than buffered',
		tooLarge.status === 413 && tooLarge.answer?.reason === 'too-large', String(tooLarge.status))
}

{
	const llm = llmOf([])
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: FINISHED, config: { nextEnabled: 0 } })
	apply(api.ctx, { nextEnabled: 0 })
	const off = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('the switch off answers with nothing and asks nothing',
		off.answer?.prompts?.length === 0 && off.answer?.reason === 'off' && llm.calls.length === 0,
		JSON.stringify(off.answer))
	check('the switch is declared, and it ships on', Config['~standard'].validate({}).value.nextEnabled === 1)
	check('the knob is clamped to its bounds',
		Config['~standard'].validate({ nextEnabled: 7 }).value.nextEnabled === 1
		&& Config['~standard'].validate({ nextEnabled: -3 }).value.nextEnabled === 0)
}

{
	const api = mount({ selection: { provider: 'nova', model: 'm' }, events: FINISHED })
	apply(api.ctx, {})
	const noModel = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('a composition with no model says so rather than failing',
		noModel.answer?.reason === 'unavailable' && noModel.answer?.prompts?.length === 0, JSON.stringify(noModel.answer))
}

{
	const api = mount({ llm: llmOf([]), events: FINISHED })
	apply(api.ctx, {})
	const noRoute = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('a composition with no selected model says so rather than failing',
		noRoute.answer?.reason === 'no-route' && noRoute.answer?.prompts?.length === 0, JSON.stringify(noRoute.answer))
}

{
	// A call that stops arriving is the ordinary case: the tab appears for an
	// answer and not otherwise, so this is answered rather than thrown, and the
	// host's log carries the one line the browser half has nowhere to put.
	const llm = {
		calls: [],
		stream() {
			throw new Error('the model went away')
		},
	}
	const api = mount({ llm, selection: { provider: 'nova', model: 'm' }, events: FINISHED })
	apply(api.ctx, {})
	const broke = await call(api, JSON.stringify({ session: 'sess-1' }))
	check('a model call that throws is answered as an error, with a line in the log',
		broke.status === 200 && broke.answer?.reason === 'error' && broke.answer?.prompts?.length === 0
		&& api.logged.some((line) => line.includes('next-prompts call failed')),
		JSON.stringify(api.logged))
}

console.log(lines.join('\n'))
console.log(failures.length === 0
	? `\nnext: all ${lines.length} checks passed`
	: `\nnext: ${failures.length} of ${lines.length} checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
