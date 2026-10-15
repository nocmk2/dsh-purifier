/**
 * Purifier approval note — the host half, driven without a host.
 *
 * The note sends a command an agent wants to run to a model and draws what
 * comes back on the card that asks the reader to approve it. What it sends, how
 * the command is framed so no line of it reads as an instruction, which model it
 * asks, what it does with a model that runs on, and every way it says nothing
 * are decisions worth pinning without a page or a model: this script mounts
 * `lib/index.js` into a stub composition with a scripted `llm` and drives the
 * route the way the card does.
 *
 * Usage:
 *   node explain.test.mjs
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
 * A scripted `llm`: one stream per call, in the order given.
 * @param scripts - one entry per expected call: the chunks to yield, or a thrower.
 * @returns the service, with the options each call was made with.
 */
function llmOf(scripts) {
	const calls = []
	return {
		calls,
		stream(options) {
			calls.push(options)
			const script = scripts.shift() ?? [{ type: 'finish', reason: { kind: 'stop' } }]
			if (typeof script === 'function') return script()
			return (async function* generate() {
				for (const chunk of script) yield chunk
			})()
		},
	}
}

/**
 * Mount the row the way the Loader does.
 * @param options - the services the composition carries, and the fence's answer.
 * @returns the routes and the logged lines.
 */
function mount({ llm, selection, rejection } = {}) {
	const routes = new Map()
	const logged = []
	const scoped = {
		effect(callback) { return callback() },
		webServer: { register: (route) => { routes.set(route.path, route); return () => routes.delete(route.path) } },
		connection: { requestRejection: () => rejection },
		systemPrompt: { section: () => () => {} },
		logger: { warn: (line) => logged.push(line) },
		get: (name) => {
			if (name === 'llm') return llm
			if (name === 'agentDefaultModel') return selection === undefined ? undefined : { currentSelection: () => selection }
			return undefined
		},
	}
	return { ctx: { ...scoped, inject: (deps, callback) => { callback(scoped); return () => {} } }, routes, logged }
}

/** Answer one request through the mounted note route. */
async function call(api, body, init) {
	const response = responseOf()
	await api.routes.get('/purifier/explain').handler(requestOf(body, init), response)
	return { status: response.statusCode, headers: response.headers, answer: response.body === '' ? null : JSON.parse(response.body) }
}

const { apply } = await import(pathToFileURL(path.join(here, 'lib/index.js')).href)
const selection = { provider: 'deepseek', model: 'deepseek-chat' }
const text = (value) => [{ type: 'text-delta', text: value }, { type: 'finish', reason: { kind: 'stop' } }]

/* ------------------------------------------------------------- the note */

{
	const llm = llmOf([text('Deletes every untracked file in the repository, including ignored ones; this cannot be undone.')])
	const api = mount({ llm, selection })
	apply(api.ctx, {})
	check('the row registers the note route, exact', api.routes.get('/purifier/explain')?.kind === 'exact', [...api.routes.keys()].join(', '))
	const said = await call(api, JSON.stringify({ tool: 'bash', command: 'git clean -fdx', language: 'en' }))
	check('a command is answered with one sentence about it',
		said.status === 200 && said.answer?.reason === 'ok' && said.answer.explanation.startsWith('Deletes every untracked file'),
		JSON.stringify(said.answer))
	check('the answer is JSON and uncached', said.headers['content-type'] === 'application/json; charset=utf-8' && said.headers['cache-control'] === 'no-store', JSON.stringify(said.headers))
	const asked = llm.calls[0]
	check('the model asked is the one the composition already selects', asked?.provider === 'deepseek' && asked?.model === 'deepseek-chat', `${asked?.provider} / ${asked?.model}`)
	check('the command arrives JSON-framed under its own key, beside the tool that asked',
		asked?.messages?.[0]?.content?.[0]?.text === `Command waiting for approval:\n${JSON.stringify({ tool: 'bash', command: 'git clean -fdx' })}`,
		JSON.stringify(asked?.messages?.[0]?.content?.[0]?.text))
	check('the model is told to lead with what cannot be undone, and to answer in English',
		asked?.system.includes('cannot be undone, say that first') && asked?.system.endsWith('Write the sentence in English.'), JSON.stringify(asked?.system))
	check('one note is bounded in tokens and in time', asked?.maxTokens === 120 && asked?.signal instanceof AbortSignal, `${asked?.maxTokens} / ${asked?.signal?.constructor?.name}`)
}

{
	const llm = llmOf([text('删除仓库里所有未跟踪的文件，无法恢复。')])
	const api = mount({ llm, selection })
	apply(api.ctx, {})
	const said = await call(api, JSON.stringify({ tool: 'bash', command: 'git clean -fdx', language: 'zh' }))
	check('a reader in Chinese is answered in Chinese', said.answer?.explanation === '删除仓库里所有未跟踪的文件，无法恢复。' && llm.calls[0]?.system.endsWith('Write the sentence in Simplified Chinese.'),
		`${said.answer?.explanation} / ${JSON.stringify(llm.calls[0]?.system.slice(-44))}`)
}

{
	const llm = llmOf([
		text('"Lists the files in the current directory; it changes nothing."'),
		text('\n\nRemoves the build directory.\nThen it does more.'),
		text(`Rewrites ${'every single file under the source tree '.repeat(12)}`),
	])
	const api = mount({ llm, selection })
	apply(api.ctx, {})
	const quoted = await call(api, JSON.stringify({ command: 'ls' }))
	check('quotes the model wrapped the sentence in are packaging, not the note',
		quoted.answer?.explanation === 'Lists the files in the current directory; it changes nothing.', JSON.stringify(quoted.answer?.explanation))
	const lined = await call(api, JSON.stringify({ command: 'rm -rf build' }))
	check('only the first line that says something is kept', lined.answer?.explanation === 'Removes the build directory.', JSON.stringify(lined.answer?.explanation))
	const long = await call(api, JSON.stringify({ command: 'sed -i s/a/b/ **/*' }))
	check('a note that runs on is cut between words, and says it was cut',
		long.answer?.explanation.length <= 281 && long.answer.explanation.endsWith('…') && !long.answer.explanation.endsWith(' …'),
		`${long.answer?.explanation.length}: ${JSON.stringify(long.answer?.explanation.slice(-24))}`)
	check('a language the route does not know is English', llm.calls[0]?.system.endsWith('Write the sentence in English.'))
}

/* ------------------------------------------------------------ the silences */

{
	const api = mount({ llm: llmOf([]), selection, rejection: 401 })
	apply(api.ctx, {})
	const fenced = await call(api, JSON.stringify({ command: 'ls' }))
	check('the trust fence answers first, and answers alone', fenced.status === 401 && fenced.answer === null, `${fenced.status} / ${fenced.answer}`)
}

{
	const llm = llmOf([])
	const api = mount({ llm, selection })
	apply(api.ctx, { explainEnabled: 0 })
	const off = await call(api, JSON.stringify({ command: 'ls' }))
	check('the switch off sends nothing and says so', off.status === 200 && off.answer?.explanation === '' && off.answer.reason === 'off' && llm.calls.length === 0, JSON.stringify(off.answer))
	const none = mount({ llm: undefined, selection })
	apply(none.ctx, {})
	check('a composition with no model says unavailable', (await call(none, JSON.stringify({ command: 'ls' }))).answer?.reason === 'unavailable')
	const unrouted = mount({ llm: llmOf([]), selection: undefined })
	apply(unrouted.ctx, {})
	check('a composition with no selected model says so', (await call(unrouted, JSON.stringify({ command: 'ls' }))).answer?.reason === 'no-route')
}

{
	const api = mount({ llm: llmOf([]), selection })
	apply(api.ctx, {})
	const empty = await call(api, JSON.stringify({ command: '   ' }))
	check('an empty command is a bad request', empty.status === 400 && empty.answer?.reason === 'bad-request', JSON.stringify(empty.answer))
	const long = await call(api, JSON.stringify({ command: 'x'.repeat(8 * 1024 + 1) }))
	check('a command past the ceiling is a bad request', long.status === 400 && long.answer?.reason === 'bad-request', JSON.stringify(long.answer))
	const broken = await call(api, 'not json')
	check('a body that does not parse is a bad request', broken.status === 400 && broken.answer?.reason === 'bad-request', JSON.stringify(broken.answer))
	const got = await call(api, undefined, { method: 'GET' })
	check('a method that is not POST is refused with the one that is', got.status === 405 && got.headers.allow === 'POST', `${got.status} / ${got.headers.allow}`)
	const typed = await call(api, 'command=ls', { type: 'text/plain' })
	check('a body that is not JSON is refused before it is read', typed.status === 415, String(typed.status))
}

{
	const failure = new Error('socket hang up')
	const llm = llmOf([
		() => { throw failure },
		[{ type: 'finish', reason: { kind: 'error', failure: { code: 'quota', message: 'out of credit' } } }],
		[{ type: 'finish', reason: { kind: 'tool-calls' } }],
		[{ type: 'text-delta', text: '   ' }, { type: 'finish', reason: { kind: 'stop' } }],
	])
	const api = mount({ llm, selection })
	apply(api.ctx, {})
	const thrown = await call(api, JSON.stringify({ command: 'ls' }))
	check('a call that throws is an empty note and a line in the log', thrown.answer?.reason === 'error' && api.logged.some(line => line.includes('socket hang up')), `${JSON.stringify(thrown.answer)} / ${JSON.stringify(api.logged)}`)
	const errored = await call(api, JSON.stringify({ command: 'ls' }))
	check('a call that ends in error says so, and names the failure in the log', errored.answer?.reason === 'error' && api.logged.some(line => line.includes('quota: out of credit')), JSON.stringify(api.logged))
	const tooled = await call(api, JSON.stringify({ command: 'ls' }))
	check('a model that answered with a tool call is not a note', tooled.answer?.explanation === '' && tooled.answer.reason === 'tool-calls', JSON.stringify(tooled.answer))
	const blank = await call(api, JSON.stringify({ command: 'ls' }))
	check('a model that said nothing is an empty note', blank.answer?.explanation === '' && blank.answer.reason === 'empty', JSON.stringify(blank.answer))
}

console.log(lines.join('\n'))
console.log(failures.length === 0
	? `\nexplain: all ${lines.length} checks passed`
	: `\nexplain: ${failures.length} of ${lines.length} checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
