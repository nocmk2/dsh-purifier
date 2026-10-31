/**
 * Purifier imports — the unit half of the test.
 *
 * The probe next door boots a real host and proves that an imported session is
 * a session the harness can resume. This file is the part that does not need a
 * host: it reads the fixture homes, checks what each reader makes of them, and
 * checks the two things an import does with what a reader returns — building
 * the event log, and writing it through the persistence seam.
 *
 * Splitting it this way is deliberate. The probe answers "does the harness
 * accept this?" once per run and takes a minute; these checks answer "does the
 * Claude Code reader merge a split reply, drop a tool result, and name the
 * session after the CLI's own title?" in a second, on every edit, in a plain
 * node with no profile, no services and no model.
 *
 *   node import.test.mjs
 */

import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { importTitle, createImporters, takeMessages } from './lib/import/readers.js'
import { importEvents } from './lib/import/session.js'
import { importSession, listSources } from './lib/import/index.js'
import { writeFixtures } from './test/import-fixtures.js'

import { createChecks } from './test/support/check.mjs'
const { check, lines, failures } = createChecks()

/** The roles of a conversation, as one string, for comparing a whole thread. */
const shape = (messages) => messages.map((message) => message.role[0]).join('')

/**
 * The texts of a conversation, for the checks that are about the words.
 * @param messages - the conversation.
 * @returns the texts.
 */
const texts = (messages) => messages.map((message) => message.text)

/** What the recording persistence seam collected, filled by `recording()`. */
const seam = { header: null, appended: [], flushed: 0, closed: 0, attached: false, warmed: [] }

const root = mkdtempSync(join(tmpdir(), 'dsh-purifier-import-test-'))
try {
	const manifest = writeFixtures(root)
	const importers = createImporters({ home: root, limit: 5 })
	const byId = new Map(importers.map((importer) => [importer.id, importer]))

	/* ------------------------------------------------------- what is listed */

	const listing = listSources({ home: root, limit: 5 })
	check('the listing answers for all twelve agents', listing.agents.length === 12, listing.agents.map((agent) => agent.id).join(', '))
	for (const [agent, want] of Object.entries(manifest.agents)) {
		const found = listing.agents.find((entry) => entry.id === agent)
		check(`${agent}: found count`, found?.found === want.found, `${found?.found} of ${want.found}`)
		check(`${agent}: newest first`, found?.sessions[0]?.id === want.id, String(found?.sessions[0]?.id))
		check(`${agent}: title`, found?.sessions[0]?.title === want.title, JSON.stringify(found?.sessions[0]?.title))
		check(`${agent}: the row is metadata only`,
			typeof found?.sessions[0]?.messages === 'number' && found.sessions[0].text === undefined)
		const available = listing.agents.filter((entry) => entry.available).map((entry) => entry.id)
		check('an agent with nothing is not offered', !available.includes('iflow'), available.join(', '))
	}

	/* ------------------------------------------------------ what is read */

	const claude = byId.get('claude-code').read('claude-session-1')
	check('claude code: only the conversation is imported', shape(claude.messages) === 'uau', shape(claude.messages))
	check('claude code: a reply split across records is one message',
		claude.messages[1].text === 'It reads one line at a time.', JSON.stringify(claude.messages[1].text))
	check('claude code: the CLI’s own title is used', importTitle(claude) === 'Parser walkthrough', importTitle(claude))
	check('claude code: the recorded directory is read', claude.cwd === manifest.project, String(claude.cwd))

	const codex = byId.get('codex').read('codex-session-1')
	check('codex: the event copy of a turn is preferred to the injected response item',
		texts(codex.messages).join('|') === 'list the failing tests|Three of them fail.', texts(codex.messages).join('|'))
	check('codex: the model is read off the rollout', codex.model === 'gpt-5.6-luna', String(codex.model))
	const older = byId.get('codex').read('codex-session-2')
	check('codex: a log with no events still imports its response items',
		texts(older.messages).join('|') === 'older turn|older answer', texts(older.messages).join('|'))

	const gemini = byId.get('gemini').read('aaaa1111-2222-3333-4444-555555555555')
	check('gemini: the newer copy of a session wins the dedupe',
		texts(gemini.messages).join('|') === 'first question|first answer', texts(gemini.messages).join('|'))
	check('gemini: the project marker names the directory', gemini.cwd === manifest.project, String(gemini.cwd))
	check('gemini: an empty answer is not a message', gemini.messages.length === 2, String(gemini.messages.length))

	const opencode = byId.get('opencode').read('ses_fixture0001')
	check('opencode: the text lives in the parts, not the messages',
		texts(opencode.messages).join('|') === 'what changed today|Two files changed.', texts(opencode.messages).join('|'))
	check('opencode: an injected part is dropped', !opencode.messages.some((message) => message.text.includes('search-mode')))
	check('opencode: a failed turn is dropped', !opencode.messages.some((message) => message.text === ''))
	check('opencode: the session directory is the project', opencode.cwd === manifest.project, String(opencode.cwd))

	const cursor = byId.get('cursor-agent').read('cursor-session-1')
	check('cursor: the user query is unwrapped', cursor.messages[0].text === 'why is the build slow', JSON.stringify(cursor.messages[0].text))
	check('cursor: a tool call is not a message', cursor.messages.length === 2, String(cursor.messages.length))
	check('cursor: a subagent transcript is not this session', !texts(cursor.messages).some((text) => text.includes('subagent')))
	check('cursor: an unresolvable project slug answers null', cursor.cwd === null, String(cursor.cwd))

	const factory = byId.get('factory').read('factory-session-1')
	check('factory: injected context is dropped', !texts(factory.messages).some((text) => text.includes('system-reminder')))
	check('factory: the recorded session title is used', importTitle(factory) === 'Droid fixture', importTitle(factory))
	check('factory: the tool result is not a message', shape(factory.messages) === 'ua', shape(factory.messages))

	const grok = byId.get('grok').read('grok-session-1')
	check('grok: what the CLI wrote itself is dropped, the marked and the unmarked alike',
		texts(grok.messages).join('|') === 'why does the cache miss|The key includes a timestamp, so it never repeats.', texts(grok.messages).join('|'))
	check('grok: the session\'s own title, model and directory are read off its summary',
		importTitle(grok) === 'Cache misses' && grok.model === 'grok-4.6' && grok.cwd === manifest.project,
		`${importTitle(grok)} / ${grok.model} / ${grok.cwd}`)
	check('grok: a folder with no history yet is not a session', byId.get('grok').read('grok-session-0') === null)

	const clineTask = byId.get('cline').read('1772770000001')
	check('cline: the reader\'s words and the answers are kept, and the narration between tool calls is not',
		shape(clineTask.messages) === 'uauaua' && !texts(clineTask.messages).some((text) => text.includes('I will read the file')),
		JSON.stringify(texts(clineTask.messages)))
	check('cline: a streamed bubble is read once, from its last frame', texts(clineTask.messages)[1] === 'Renamed the helper in two places.', JSON.stringify(texts(clineTask.messages)[1]))
	check('cline: a question back is its question, not its JSON', texts(clineTask.messages)[3] === 'Which docs folder?', JSON.stringify(texts(clineTask.messages)[3]))
	check('cline: a turn that never reached an answer keeps its last words',
		texts(clineTask.messages)[5] === 'The docs folder is empty, so there was nothing to update.', JSON.stringify(texts(clineTask.messages)[5]))
	check('cline: the task history names it and says where it ran', importTitle(clineTask) === 'rename the helper' && clineTask.cwd === manifest.project,
		`${importTitle(clineTask)} / ${clineTask.cwd}`)
	const clineNewer = byId.get('cline').read('1772770000002')
	check('cline: a newer build\'s task bubble and plan reply are read too, from another editor\'s storage',
		texts(clineNewer.messages).join('|') === 'explain the parser|It is a recursive descent parser.', texts(clineNewer.messages).join('|'))

	const deepseek = byId.get('deepseek-cli').read('deepseek-session-1')
	check('deepseek cli: the injected turn meta is dropped', !texts(deepseek.messages).some((text) => text.includes('turn_meta')))
	check('deepseek cli: an injected title falls back to the first question',
		importTitle(deepseek) === 'summarize the fixture', importTitle(deepseek))
	check('deepseek cli: the workspace is the project', deepseek.cwd === manifest.project, String(deepseek.cwd))

	const pi = byId.get('pi').read('11111111-2222-3333-4444-555555555555')
	check('pi: the CLI\'s own system prompt and its compaction summary are not turns',
		!texts(pi.messages).some((text) => text.includes('expert coding assistant') || text.includes('## Goal')),
		JSON.stringify(texts(pi.messages)))
	check('pi: a turn the model answered across several steps is one reply',
		shape(pi.messages) === 'uaua' && texts(pi.messages)[1] === 'The watcher rebuilds twice.', JSON.stringify(texts(pi.messages)))
	check('pi: a step that only called tools, and a turn that failed, are not messages',
		!texts(pi.messages).some((text) => text === '' || text.includes('model is blocked')))
	check('pi: the marker the CLI writes after a compaction is not a question',
		!texts(pi.messages).some((text) => text.includes('[compacted context]')))
	check('pi: the header names the directory and the last model',
		pi.cwd === manifest.project && pi.model === 'pi-fixture-1', `${pi.cwd} / ${pi.model}`)
	check('pi: the session is named after the first question', importTitle(pi) === 'why is the build slow', importTitle(pi))

	const purifier = byId.get('purifier').read('purifier-session-1')
	check('purifier: a query is a question and its report, and the tool calls are neither',
		texts(purifier.messages).join('|') === 'what does the entry point do|It starts the server.|and the port|Eight thousand and eighty.',
		texts(purifier.messages).join('|'))
	check('purifier: the marker the app writes when it rewrites the file is not a turn',
		!texts(purifier.messages).some((text) => text.includes('[compacted context]') || text.includes('continued from a previous conversation')))
	check('purifier: the document names the workspace, the model and the title',
		purifier.cwd === manifest.project && purifier.model === 'purifier-fixture-1' && importTitle(purifier) === 'what does the entry point do',
		`${purifier.cwd} / ${purifier.model} / ${importTitle(purifier)}`)

	const cindy = byId.get('cindy').read('cindy-session-1')
	check('cindy: the two speaking roles are the turns, and a question card, a rewound turn and the app resuming itself are not',
		shape(cindy.messages) === 'uaaua', JSON.stringify(texts(cindy.messages)))
	check('cindy: a turn of progress stays the several assistant rows the app wrote',
		texts(cindy.messages)[1] === 'It watches the directory it writes to.' && texts(cindy.messages)[2] === 'The cache is keyed by time.',
		JSON.stringify(texts(cindy.messages).slice(1, 3)))
	check('cindy: a turn stored as a bare JSON string is unquoted',
		texts(cindy.messages)[3] === 'and the build cache?', JSON.stringify(texts(cindy.messages)[3]))
	check('cindy: the composer’s quote marker is not text',
		texts(cindy.messages)[4] === 'It is keyed by time.\n> the old timer', JSON.stringify(texts(cindy.messages)[4]))
	check('cindy: the title, model and directory are the session’s own row, and the newest copy of it wins',
		importTitle(cindy) === 'Cindy fixture' && cindy.model === 'cindy-fixture-1' && cindy.cwd === manifest.project,
		`${importTitle(cindy)} / ${cindy.model} / ${cindy.cwd}`)
	const cleared = byId.get('cindy').read('cindy-session-2')
	check('cindy: what the user cleared away is not imported',
		texts(cleared.messages).join('|') === 'after the clear|a fresh start', texts(cleared.messages).join('|'))
	check('cindy: a hidden, deleted or empty task is not offered',
		['cindy-session-3', 'cindy-session-4', 'cindy-session-5'].every((id) => byId.get('cindy').read(id) === null))

	/* ---------------------------------------------------- what is refused */

	check('an unknown agent is refused', (await importSession(fake(), { agent: 'nope', id: 'x' }, { home: root })).reason === 'unknown-agent')
	check('an unknown session is refused', (await importSession(fake(), { agent: 'codex', id: 'no-such-session' }, { home: root })).reason === 'unknown-session')
	check('a traversal-shaped id matches nothing',
		(await importSession(fake(), { agent: 'codex', id: '../../etc/passwd' }, { home: root })).reason === 'unknown-session')
	check('an import with no persistence backend says so',
		(await importSession({ get: () => null }, { agent: 'codex', id: 'codex-session-1' }, { home: root })).reason === 'unavailable')

	/* --------------------------------------------------- the log it writes */

	const { events, title, turns } = importEvents([
		{ role: 'user', text: 'one', time: 1_700_000_000_000 },
		{ role: 'assistant', text: 'two', time: 1_700_000_005_000 },
		{ role: 'user', text: 'three' },
	], { title: 'Fixture session', provider: 'fixture-provider', model: 'fixture-model' })
	check('the log starts at zero and never skips', events.every((event, at) => event.seq === at), events.map((event) => event.seq).join(','))
	check('the log is balanced at the tail',
		events.at(-1)?.type === 'turn/end' && events.at(-2)?.type === 'step/end', events.slice(-2).map((event) => event.type).join(','))
	check('the clock never walks backwards', events.every((event, at) => at === 0 || event.time >= events[at - 1].time))
	check('every message event is appended to the surface',
		events.filter((event) => event.type === 'user/message' || event.type === 'assistant/message').every((event) => event.surfaceOp === 'append'))
	const assistant = events.find((event) => event.type === 'assistant/message')
	check('an answer names the route it is attributed to',
		assistant?.data.message.source.provider === 'fixture-provider' && assistant.data.message.source.model === 'fixture-model',
		JSON.stringify(assistant?.data.message.source))
	check('an answer carries the settlement fields the format checks',
		assistant?.data.turn === 1 && assistant?.data.step === 1 && Array.isArray(assistant?.data.stream))
	const titleEvent = events.find((event) => event.type === 'session/title')
	const firstUser = events.findIndex((event) => event.type === 'user/message')
	check('the title event cites the earlier human message',
		titleEvent?.data.messageSeqs[0] === firstUser && titleEvent.data.source.kind === 'fallback' && firstUser < events.indexOf(titleEvent),
		JSON.stringify(titleEvent?.data))
	check('the title is reported back', title === 'Fixture session' && turns === 2, `${title} / ${turns}`)
	check('an empty conversation writes nothing', importEvents([]).events.length === 0)
	check('a nameless conversation writes no title event',
		importEvents([{ role: 'user', text: 'x' }]).events.every((event) => event.type !== 'session/title'))

	/* --------------------------------------------------- what the seam gets */

	const written = await importSession(recording(manifest.project), { agent: 'codex', id: 'codex-session-1', maxMessages: 20 }, { home: root, provider: 'p', model: 'm' })
	check('an import through the seam writes through persistence', written.ok === true, written.reason ?? '')
	check('the created header is the current format', seam.header?.version === 4 && String(seam.header.id).startsWith('session-'), JSON.stringify(seam.header))
	check('the header carries the directory, and no preset of its own',
		seam.header?.cwd === manifest.project && seam.header.agentPreset === undefined, JSON.stringify(seam.header))
	check('the log is appended once and flushed before the handle closes',
		seam.appended.length === 1 && seam.flushed === 1 && seam.closed === 1, `${seam.appended.length}/${seam.flushed}/${seam.closed}`)
	check('the log written through the seam is the conversation',
		seam.appended[0].map((event) => event.type).join(',')
			=== 'turn/start,step/start,user/message,session/title,assistant/message,step/end,turn/end',
		seam.appended[0].map((event) => event.type).join(','))
	check('the session is filed under the project', seam.attached === true)
	check('the written log is folded into the projection cache, so the list can name it',
		seam.warmed.length === 1
			&& seam.warmed[0].header.id === seam.header.id
			&& seam.warmed[0].cut === 0
			&& seam.warmed[0].events === seam.appended[0],
		`${seam.warmed.length} fold(s) for ${String(seam.header?.id)}`)
	const uncached = await importSession(recording(manifest.project, { cache: false }), { agent: 'codex', id: 'codex-session-1' }, { home: root })
	check('an import without a projection cache still writes', uncached.ok === true, uncached.reason ?? '')

	/* ---------------------------------------------------------------- limits */

	const long = Array.from({ length: 40 }, (_, at) => ({ role: at % 2 === 0 ? 'user' : 'assistant', text: `m${at}` }))
	check('the ceiling keeps the newest messages, oldest first',
		takeMessages(long, 5).map((message) => message.text).join(',') === 'm35,m36,m37,m38,m39',
		takeMessages(long, 5).map((message) => message.text).join(','))
	check('a ceiling below one is one, not none', takeMessages(long, 0).length === 1)
	check('a ceiling above the hard stop is the hard stop', takeMessages(long, 100000).length === 40)
	const capped = await importSession(recording(manifest.project), { agent: 'claude-code', id: 'claude-session-1' }, { home: root, maxMessages: 1 })
	check('an import carries the ceiling the knob declares',
		capped.messages === 1 && capped.turns === 1 && capped.events === 6,
		`${capped.messages} messages, ${capped.turns} turns, ${capped.events} events`)
} finally {
	rmSync(root, { recursive: true, force: true })
}

/** A context with no services at all: the refusals that need none. */
function fake() {
	return { get: () => null }
}

/**
 * A context whose persistence seam records everything an import writes, and
 * whose workspace registry records the attach — the services an import needs,
 * without a host. The projection cache is optional so the fail-soft path can
 * be held to "still an import" as well.
 * @param project - the directory the recording registry answers with.
 * @param options - set `cache: false` to mount no projection cache.
 * @returns the context.
 */
function recording(project, options = {}) {
	const handle = {
		append: async (events) => { seam.appended.push(events) },
		flush: async () => { seam.flushed += 1 },
		close: async () => { seam.closed += 1 },
	}
	const ctx = {
		get: (name) => {
			if (name === 'sessionPersistence') {
				return { create: async (header) => { seam.header = header; return handle } }
			}
			if (name === 'workspaceRegistry') {
				return {
					create: async () => ({
						path: project,
						attachSession: async () => { seam.attached = true },
					}),
				}
			}
			if (name === 'sessionProjectionCache' && options.cache !== false) {
				return {
					coldSnapshot: (header, cut, events) => { seam.warmed.push({ header, cut, events }) },
					cachedSnapshot: () => (seam.warmed.length === 0 ? undefined : { values: { title: 'warmed' } }),
				}
			}
			return undefined
		},
		logger: { warn: () => {} },
	}
	return ctx
}

console.log(lines.join('\n'))
console.log(failures.length === 0
	? `\nimports: all ${lines.length} checks passed`
	: `\nimports: ${failures.length} of ${lines.length} checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
