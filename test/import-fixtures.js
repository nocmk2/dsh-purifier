/**
 * Fixture homes for the import tests.
 *
 * The importer reads seven other agents' transcript trees, and none of those
 * trees is here to read: a test that pointed at this machine's own `~/.claude`
 * and `~/.codex` would pass or fail on whose laptop it ran on, and would be
 * asserting against a corpus that changes under it. So the fixtures below write
 * one small home in each agent's *real* layout — the same file names, the same
 * envelopes, the same traps — and the tests read that.
 *
 * The traps are the point. Every one of them was found in a real corpus:
 *
 *   - Claude Code writes one assistant reply as several records sharing a
 *     message id, and marks its own records `isMeta` and tool answers with a
 *     `tool_result` block;
 *   - Codex says every user turn twice, once as an event (clean) and once as a
 *     response item (injections included), keeps its index in SQLite, and
 *     compresses rollouts;
 *   - Gemini spells a user's content as a string or as a list, appends `$set`
 *     patches to its `.jsonl` form, and can hold the same session twice after
 *     the project directory scheme changed;
 *   - OpenCode keeps the words in part files, marks injected text `synthetic`,
 *     and marks a failed turn with `error`;
 *   - Cursor's CLI wraps the user's turn in a tag, and its sessions resolve
 *     their directory only through a lossy project slug;
 *   - Factory and the DeepSeek CLI wrap injected context in tags of their own.
 *
 * Nothing here is a subset of a product file: each fixture is written to be the
 * smallest log that still carries every one of those shapes.
 */

import { mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { zstdCompressSync } from 'node:zlib'

/** Write a file, creating its directory. */
function put(at, text) {
	mkdirSync(dirname(at), { recursive: true })
	writeFileSync(at, text)
}

/** One JSON-lines document: the records, one per line. */
function lines(records) {
	return `${records.map((record) => JSON.stringify(record)).join('\n')}\n`
}

/** One JSON document, written as the agents write theirs. */
function json(value) {
	return `${JSON.stringify(value)}\n`
}

/**
 * Write every fixture home under a root.
 *
 * @param root - the directory to build the fixture home in.
 * @param options - the project directory each fixture session ran in; a real
 *   directory has to exist for a reader to resolve it, so tests pass a path
 *   they created.
 * @returns what the tests expect to find, per agent.
 */
export function writeFixtures(root, options = {}) {
	const wanted = options.project ?? join(root, 'project')
	mkdirSync(wanted, { recursive: true })
	// The canonical path, because that is what a reader resolves and what a
	// workspace registry files a session under: on macOS a temporary directory
	// is reached through `/var`, which is a symlink to `/private/var`, and a
	// manifest holding the short spelling would compare against the long one.
	const project = realpathSync(wanted)

	/* --------------------------------------------------------- claude code */
	// One human turn, the CLI's own notes, a tool answer, and one reply split
	// across two records that share a message id. Only the human turn and the
	// reply are a conversation.
	put(join(root, '.claude', 'projects', '-fixture-claude', 'claude-session-1.jsonl'), lines([
		{ type: 'user', uuid: 'u1', parentUuid: null, sessionId: 'claude-session-1', timestamp: '2026-03-01T10:00:00.000Z', cwd: project, origin: { kind: 'human' }, message: { role: 'user', content: 'how does the parser work' } },
		{ type: 'attachment', uuid: 'a1', parentUuid: 'u1', sessionId: 'claude-session-1', timestamp: '2026-03-01T10:00:00.100Z', attachment: { type: 'date' } },
		{ type: 'assistant', uuid: 's1', parentUuid: 'a1', sessionId: 'claude-session-1', timestamp: '2026-03-01T10:00:01.000Z', message: { id: 'msg-1', role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'thinking', thinking: 'internal' }] } },
		{ type: 'assistant', uuid: 's2', parentUuid: 's1', sessionId: 'claude-session-1', timestamp: '2026-03-01T10:00:02.000Z', apiBlockIndex: 1, message: { id: 'msg-1', role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'text', text: 'It reads one line at a time.' }] } },
		{ type: 'assistant', uuid: 's3', parentUuid: 's2', sessionId: 'claude-session-1', timestamp: '2026-03-01T10:00:03.000Z', apiBlockIndex: 2, message: { id: 'msg-1', role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'tool_use', id: 'tool-1', name: 'Read', input: {} }] } },
		{ type: 'user', uuid: 'u2', parentUuid: 's3', sessionId: 'claude-session-1', timestamp: '2026-03-01T10:00:04.000Z', toolUseResult: { stdout: 'x' }, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'tool-1', content: 'file body' }] } },
		{ type: 'user', uuid: 'u3', parentUuid: 'u2', sessionId: 'claude-session-1', timestamp: '2026-03-01T10:00:05.000Z', isMeta: true, message: { role: 'user', content: '<command-name>/clear</command-name>' } },
		{ type: 'ai-title', sessionId: 'claude-session-1', aiTitle: 'Parser walkthrough' },
		{ type: 'user', uuid: 'u4', parentUuid: 'u3', sessionId: 'claude-session-1', timestamp: '2026-03-01T10:01:00.000Z', origin: { kind: 'human' }, message: { role: 'user', content: 'and the second pass?' } },
	]))

	/* --------------------------------------------------------------- codex */
	const codexHome = join(root, '.codex', 'sessions', '2026', '03', '02')
	// The event copy of the turn is the clean one; the response item beside it
	// carries an injected environment context.
	const rollout = [
		{ timestamp: '2026-03-02T09:00:00.000Z', type: 'session_meta', payload: { id: 'codex-session-1', cwd: project, model: 'gpt-5.6-luna', cli_version: '0.162.0' } },
		{ timestamp: '2026-03-02T09:00:00.100Z', type: 'turn_context', payload: { cwd: project, model: 'gpt-5.6-luna' } },
		{ timestamp: '2026-03-02T09:00:01.000Z', type: 'event_msg', payload: { type: 'item_completed', item: { type: 'UserMessage', content: [{ type: 'text', text: 'list the failing tests' }] } } },
		{ timestamp: '2026-03-02T09:00:01.001Z', type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: '<environment_context>\n  <cwd>/fixture</cwd>\n</environment_context>' }] } },
		{ timestamp: '2026-03-02T09:00:02.000Z', type: 'response_item', payload: { type: 'reasoning', summary: [] } },
		{ timestamp: '2026-03-02T09:00:03.000Z', type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'Three of them fail.' }] } },
		{ timestamp: '2026-03-02T09:00:04.000Z', type: 'event_msg', payload: { type: 'token_count', info: {} } },
	]
	put(join(codexHome, 'rollout-2026-03-02T09-00-00-11111111-2222-3333-4444-555555555555.jsonl.zst'), zstdCompressSync(Buffer.from(lines(rollout), 'utf8')))
	// A second, older rollout left plain, because the corpus has both.
	put(join(codexHome, 'rollout-2026-03-01T09-00-00-66666666-7777-8888-9999-000000000000.jsonl'), lines([
		{ timestamp: '2026-03-01T09:00:00.000Z', type: 'session_meta', payload: { id: 'codex-session-2', cwd: project, model: 'gpt-5.6-luna' } },
		{ timestamp: '2026-03-01T09:00:01.000Z', type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'older turn' }] } },
		{ timestamp: '2026-03-01T09:00:02.000Z', type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'older answer' }] } },
	]))
	writeCodexIndex(join(root, '.codex', 'state_5.sqlite'), [
		{ id: 'codex-session-1', rollout: join(codexHome, 'rollout-2026-03-02T09-00-00-11111111-2222-3333-4444-555555555555.jsonl.zst'), cwd: project, title: 'list the failing tests', name: 'Failing tests', recency: Date.parse('2026-03-02T09:00:04.000Z'), model: 'gpt-5.6-luna' },
		{ id: 'codex-session-2', rollout: join(codexHome, 'rollout-2026-03-01T09-00-00-66666666-7777-8888-9999-000000000000.jsonl'), cwd: project, title: 'older turn', name: '', recency: Date.parse('2026-03-01T09:00:02.000Z'), model: 'gpt-5.6-luna' },
	])

	/* -------------------------------------------------------------- gemini */
	const geminiChats = join(root, '.gemini', 'tmp', 'fixture-project', 'chats')
	// The marker lives under `history/`, which is where the CLI writes it for a
	// directory named by project rather than by hash.
	put(join(root, '.gemini', 'history', 'fixture-project', '.project_root'), `${project}\n`)
	// The same session twice: an older `.json` copy and the `.jsonl` the newer
	// build appends to, whose last line is a patch rather than a message.
	put(join(geminiChats, 'session-2026-03-03T08-00-aaaa1111.json'), json({
		sessionId: 'aaaa1111-2222-3333-4444-555555555555',
		projectHash: 'fixture',
		startTime: '2026-03-03T08:00:00.000Z',
		lastUpdated: '2026-03-03T08:10:00.000Z',
		summary: 'Gemini fixture',
		messages: [
			{ id: 'g1', timestamp: '2026-03-03T08:00:01.000Z', type: 'user', content: [{ text: 'first question' }] },
			{ id: 'g2', timestamp: '2026-03-03T08:00:02.000Z', type: 'gemini', content: 'first answer', thoughts: [{ subject: 'noise' }], toolCalls: [{ name: 'read_file' }] },
			{ id: 'g3', timestamp: '2026-03-03T08:00:03.000Z', type: 'user', content: 'second question' },
			{ id: 'g4', timestamp: '2026-03-03T08:00:04.000Z', type: 'gemini', content: '' },
		],
	}))
	put(join(geminiChats, 'session-2026-03-03T08-00-aaaa1111.jsonl'), lines([
		{ sessionId: 'aaaa1111-2222-3333-4444-555555555555', projectHash: 'fixture', startTime: '2026-03-03T08:00:00.000Z', lastUpdated: '2026-03-03T08:20:00.000Z', summary: 'Gemini fixture' },
		{ id: 'g1', timestamp: '2026-03-03T08:00:01.000Z', type: 'user', content: 'first question' },
		{ id: 'g2', timestamp: '2026-03-03T08:00:02.000Z', type: 'gemini', content: 'first answer' },
		{ $set: { lastUpdated: '2026-03-03T08:20:00.000Z' } },
	]))

	/* ------------------------------------------------------------ opencode */
	const opencode = join(root, '.local', 'share', 'opencode', 'storage')
	put(join(opencode, 'session', 'fixture', 'ses_fixture0001.json'), json({
		id: 'ses_fixture0001',
		projectID: 'fixture',
		directory: project,
		title: 'OpenCode fixture',
		time: { created: Date.parse('2026-03-04T07:00:00.000Z'), updated: Date.parse('2026-03-04T07:00:10.000Z') },
	}))
	put(join(opencode, 'message', 'ses_fixture0001', 'msg_fixture0001.json'), json({
		id: 'msg_fixture0001', sessionID: 'ses_fixture0001', role: 'user', time: { created: Date.parse('2026-03-04T07:00:01.000Z') },
	}))
	put(join(opencode, 'part', 'msg_fixture0001', 'prt_a.json'), json({ id: 'prt_a', type: 'text', text: '[search-mode]\nMAXIMIZE SEARCH EFFORT.', synthetic: true, time: { start: 1 }, messageID: 'msg_fixture0001', sessionID: 'ses_fixture0001' }))
	put(join(opencode, 'part', 'msg_fixture0001', 'prt_b.json'), json({ id: 'prt_b', type: 'text', text: 'what changed today', time: { start: 2 }, messageID: 'msg_fixture0001', sessionID: 'ses_fixture0001' }))
	put(join(opencode, 'message', 'ses_fixture0001', 'msg_fixture0002.json'), json({
		id: 'msg_fixture0002', sessionID: 'ses_fixture0001', role: 'assistant', time: { created: Date.parse('2026-03-04T07:00:05.000Z') },
	}))
	put(join(opencode, 'part', 'msg_fixture0002', 'prt_c.json'), json({ id: 'prt_c', type: 'reasoning', text: 'thinking', time: { start: 3 }, messageID: 'msg_fixture0002', sessionID: 'ses_fixture0001' }))
	put(join(opencode, 'part', 'msg_fixture0002', 'prt_d.json'), json({ id: 'prt_d', type: 'text', text: 'Two files changed.', time: { start: 4 }, messageID: 'msg_fixture0002', sessionID: 'ses_fixture0001' }))
	put(join(opencode, 'message', 'ses_fixture0001', 'msg_fixture0003.json'), json({
		id: 'msg_fixture0003', sessionID: 'ses_fixture0001', role: 'assistant', time: { created: Date.parse('2026-03-04T07:00:09.000Z') }, error: { name: 'ProviderError' },
	}))

	/* -------------------------------------------------------- cursor (cli) */
	// The nested layout: a transcript in its own directory, with a subagent
	// beside it that is not this session.
	put(join(root, '.cursor', 'projects', '-fixture-cursor', 'agent-transcripts', 'cursor-session-1', 'cursor-session-1.jsonl'), lines([
		{ role: 'user', message: { content: [{ type: 'text', text: '<user_query>\nwhy is the build slow\n</user_query>' }] } },
		{ role: 'assistant', message: { content: [{ type: 'text', text: 'Because the watcher rebuilds twice.' }, { type: 'tool_use', name: 'Shell', input: {} }] } },
	]))
	put(join(root, '.cursor', 'projects', '-fixture-cursor', 'agent-transcripts', 'cursor-session-1', 'subagents', 'cursor-sub-1.jsonl'), lines([
		{ role: 'user', message: { content: [{ type: 'text', text: 'a subagent turn' }] } },
	]))

	/* ------------------------------------------------------ factory droid */
	put(join(root, '.factory', 'sessions', '-fixture-factory', 'factory-session-1.jsonl'), lines([
		{ type: 'session_start', id: 'factory-session-1', title: 'factory fixture', sessionTitle: 'Droid fixture', cwd: project, version: 2 },
		{ type: 'message', id: 'f1', timestamp: '2026-03-05T06:00:00.000Z', message: { role: 'user', content: [{ type: 'text', text: '<system-reminder>\nUser system info (darwin)\n</system-reminder>' }] } },
		{ type: 'message', id: 'f2', timestamp: '2026-03-05T06:00:01.000Z', message: { role: 'user', content: [{ type: 'text', text: 'what does the entry point do' }] } },
		{ type: 'message', id: 'f3', timestamp: '2026-03-05T06:00:02.000Z', message: { role: 'assistant', content: [{ type: 'text', text: 'It starts the server.' }, { type: 'tool_result', text: 'noise' }] } },
		{ type: 'todo_state', todos: [] },
	]))

	/* ------------------------------------------------------- deepseek cli */
	put(join(root, '.deepseek', 'sessions', 'deepseek-session-1.json'), json({
		schema_version: 1,
		metadata: {
			id: 'deepseek-session-1',
			title: '<turn_meta>',
			created_at: '2026-03-06T05:00:00.000Z',
			updated_at: '2026-03-06T05:00:10.000Z',
			message_count: 3,
			model: 'example-model',
			workspace: project,
		},
		messages: [
			{ role: 'user', content: [{ type: 'text', text: '<turn_meta>\nCurrent local date: 2026-03-06\n</turn_meta>' }] },
			{ role: 'user', content: [{ type: 'text', text: 'summarize the fixture' }] },
			{ role: 'assistant', content: [{ type: 'text', text: 'It is small on purpose.' }] },
		],
	}))

	// One agent that is not installed, so the panel's "not here" branch is real
	// rather than assumed: `iFlow` never appears in this home.
	return {
		project,
		agents: {
			'claude-code': { found: 1, id: 'claude-session-1', title: 'Parser walkthrough', messages: 3, cwd: project },
			codex: { found: 2, id: 'codex-session-1', title: 'Failing tests', messages: 2, cwd: project },
			gemini: { found: 1, id: 'aaaa1111-2222-3333-4444-555555555555', title: 'Gemini fixture', messages: 2, cwd: project },
			opencode: { found: 1, id: 'ses_fixture0001', title: 'OpenCode fixture', messages: 2, cwd: project },
			'cursor-agent': { found: 1, id: 'cursor-session-1', title: 'why is the build slow', messages: 2, cwd: null },
			factory: { found: 1, id: 'factory-session-1', title: 'Droid fixture', messages: 2, cwd: project },
			'deepseek-cli': { found: 1, id: 'deepseek-session-1', title: 'summarize the fixture', messages: 2, cwd: project },
		},
	}
}

/**
 * Codex's session index, in the shape its own build writes it: the columns the
 * importer reads are the ones this creates, and the extra columns stand for the
 * ones it does not.
 * @param at - the database path.
 * @param rows - the sessions to index.
 */
function writeCodexIndex(at, rows) {
	// Required rather than imported at the top of the module: `node:sqlite` is
	// the one optional built-in these fixtures need, and a Node without it
	// should still be able to import the module and read its other shapes.
	const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite')
	mkdirSync(dirname(at), { recursive: true })
	// A fixture root may be written over — a test that runs twice under the same
	// TMPDIR is the ordinary case — so the index starts from nothing.
	rmSync(at, { force: true })
	const database = new DatabaseSync(at)
	try {
		database.exec('create table threads (id text primary key, rollout_path text, cwd text, title text, name text, recency_at_ms integer, updated_at_ms integer, model text, archived integer, git_branch text, cli_version text)')
		const insert = database.prepare('insert into threads (id, rollout_path, cwd, title, name, recency_at_ms, updated_at_ms, model, archived, git_branch, cli_version) values (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)')
		for (const row of rows) insert.run(row.id, row.rollout, row.cwd, row.title, row.name, row.recency, row.recency, row.model, 'main', '0.162.0')
	} finally {
		database.close()
	}
}
