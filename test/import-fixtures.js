/**
 * Fixture homes for the import tests.
 *
 * The importer reads twelve other agents' transcript trees, and none of those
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
 *   - Factory and the DeepSeek CLI wrap injected context in tags of their own;
 *   - the Grok CLI marks the records it writes itself with a
 *     `synthetic_reason`, except the environment dump that opens every
 *     session, and wraps the reader's words in a `<user_query>` tag;
 *   - Cline lives in an editor's storage rather than a dot-directory, keeps
 *     what its panel showed apart from what the model was sent, narrates its
 *     work between tool calls in bubbles shaped exactly like its answers, and
 *     streams each bubble as a run of `partial` frames;
 *   - `pi` writes one JSON-lines conversation per session under a directory
 *     slugged from the project path, opens the log with its own system prompt,
 *     records one assistant *step* per record of which most carry no words at
 *     all, marks an assistant record that failed with `errorMessage`, and
 *     appends a `compaction` record that summarises the turns before it;
 *   - `purifier` writes one JSON document per session whose conversation is a
 *     list of *queries*, each with the question, the report and the tool calls
 *     between them, and rewrites that list — prepending a `[compacted context]`
 *     query with no report — when the session runs out of context.
 *   - Cindy is an app, and keeps its conversations in SQLite rather than in
 *     files: a session row per task and a message row per thing that happened.
 *     The conversation is its `user` and `assistant` rows; a turn with
 *     `rewind_at` was taken back, one at or before `cleared_at` belongs to a
 *     conversation the user cleared away, one marked `agent_meta.autoResume`
 *     is the app resuming itself, and the words of an older user turn are a
 *     bare JSON string rather than an object.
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

	/* ------------------------------------------------------------ grok cli */
	const grokSession = join(root, '.grok', 'sessions', encodeURIComponent(project), 'grok-session-1')
	put(join(grokSession, 'chat_history.jsonl'), lines([
		{ type: 'system', content: 'You are Grok, an interactive CLI.' },
		{ type: 'user', content: [{ type: 'text', text: '<system-reminder>\nThe following skills are available.\n</system-reminder>' }], synthetic_reason: 'system_reminder' },
		{ type: 'user', content: [{ type: 'text', text: '<user_info>\nOS Version: macos\nShell: zsh\n</user_info>' }] },
		{ type: 'user', content: [{ type: 'text', text: '<user_query>\nwhy does the cache miss\n</user_query>' }], prompt_index: 0 },
		{ type: 'reasoning', id: 'rs_1', summary: [{ type: 'summary_text', text: 'reading the key' }], encrypted_content: 'x' },
		{ type: 'assistant', content: '', tool_calls: [{ id: 'call_1', function: { name: 'read_file', arguments: '{}' } }], model_id: 'grok-4.6' },
		{ type: 'tool_result', tool_call_id: 'call_1', content: 'const key = Date.now()' },
		{ type: 'assistant', content: 'The key includes a timestamp, so it never repeats.', model_id: 'grok-4.6' },
		{ type: 'user', content: [{ type: 'text', text: 'The task is complete.' }], synthetic_reason: 'task_completed' },
	]))
	put(join(grokSession, 'summary.json'), json({
		info: { id: 'grok-session-1', cwd: project },
		session_summary: 'Cache key question',
		generated_title: 'Cache misses',
		created_at: '2026-03-07T05:00:00.000Z',
		updated_at: '2026-03-07T05:00:30.000Z',
		last_active_at: '2026-03-07T05:00:30.000Z',
		current_model_id: 'grok-4.6',
	}))
	// What else stands in a project folder: the prompt history is a file, not a
	// session, and a session folder with no history yet is not a session either.
	put(join(root, '.grok', 'sessions', encodeURIComponent(project), 'prompt_history.jsonl'), lines([{ prompt: 'why does the cache miss' }]))
	put(join(root, '.grok', 'sessions', encodeURIComponent(project), 'grok-session-0', 'summary.json'), json({ info: { id: 'grok-session-0' } }))

	/* ----------------------------------------------------------------- cline */
	// An editor keeps its data where its platform says, and Cline keeps its
	// tasks in the editor's global storage, under the extension's own id.
	const appData = process.platform === 'darwin'
		? join(root, 'Library', 'Application Support')
		: process.platform === 'win32' ? join(root, 'AppData', 'Roaming') : join(root, '.config')
	const cline = join(appData, 'Code', 'User', 'globalStorage', 'saoudrizwan.claude-dev')
	put(join(cline, 'state', 'taskHistory.json'), json([
		{ id: '1772770000001', ts: 1772771000000, task: 'rename the helper', cwdOnTaskInitialization: project, tokensIn: 10, tokensOut: 5 },
	]))
	put(join(cline, 'tasks', '1772770000001', 'api_conversation_history.json'), json([
		{ role: 'user', content: [{ type: 'text', text: '<task>\nrename the helper\n</task>' }, { type: 'text', text: '<environment_details>\n# VSCode Visible Files\n</environment_details>' }] },
	]))
	put(join(cline, 'tasks', '1772770000001', 'ui_messages.json'), json([
		{ ts: 1772770000001, type: 'say', say: 'text', text: 'rename the helper', images: [] },
		{ ts: 1772770000002, type: 'say', say: 'api_req_started', text: '{"request":"<task>\\nrename the helper\\n</task>"}' },
		{ ts: 1772770000003, type: 'say', say: 'text', text: 'The user wants a rename. I will read the file first.', partial: false },
		{ ts: 1772770000004, type: 'ask', ask: 'tool', text: '{"tool":"readFile","path":"src/helper.js"}' },
		{ ts: 1772770000005, type: 'say', say: 'completion_result', text: 'Renamed the helper in two', partial: true },
		{ ts: 1772770000006, type: 'say', say: 'completion_result', text: 'Renamed the helper in two places.', partial: false },
		{ ts: 1772770000007, type: 'ask', ask: 'completion_result', text: '' },
		{ ts: 1772770000008, type: 'say', say: 'user_feedback', text: 'also update the docs' },
		{ ts: 1772770000009, type: 'say', say: 'text', text: 'Updating the docs now.', partial: false },
		{ ts: 1772770000010, type: 'ask', ask: 'followup', text: '{"question":"Which docs folder?","options":["docs","wiki"]}', partial: false },
		{ ts: 1772770000011, type: 'say', say: 'user_feedback', text: 'docs' },
		{ ts: 1772770000012, type: 'say', say: 'text', text: 'The docs folder is empty, so there was nothing to update.', partial: false },
		{ ts: 1772770000013, type: 'ask', ask: 'api_req_failed', text: '429 Resource has been exhausted' },
	]))
	// A task from another editor, written by a newer build: the task is its own
	// kind of bubble, and the history never heard of it.
	const clineCursor = join(appData, 'Cursor', 'User', 'globalStorage', 'saoudrizwan.claude-dev')
	put(join(clineCursor, 'tasks', '1772770000002', 'ui_messages.json'), json([
		{ ts: 1772780000001, type: 'say', say: 'task', text: 'explain the parser' },
		{ ts: 1772780000002, type: 'ask', ask: 'plan_mode_respond', text: '{"response":"It is a recursive descent parser.","options":[]}' },
	]))

	/* ------------------------------------------------------------------ pi */
	// The CLI draws its own system prompt into the same log as the conversation,
	// spends several assistant records on tool calls with no words in them, fails
	// one outright, and closes the history with a compaction. Only the two turns
	// and the one answer that carries words are a conversation.
	const piDirectory = join(root, '.pi', 'agent', 'sessions', '--fixture--pi--')
	put(join(piDirectory, '2026-03-08T04-00-00-000Z_11111111-2222-3333-4444-555555555555.jsonl'), lines([
		{ type: 'session', version: 3, id: '11111111-2222-3333-4444-555555555555', timestamp: '2026-03-08T04:00:00.000Z', cwd: project },
		{ type: 'model_change', id: 'm1', parentId: null, timestamp: '2026-03-08T04:00:00.100Z', provider: 'fixture-provider', modelId: 'pi-fixture-1' },
		{ type: 'thinking_level_change', id: 'm2', parentId: 'm1', timestamp: '2026-03-08T04:00:00.200Z', thinkingLevel: 'high' },
		{ type: 'message', id: 's1', parentId: 'm2', timestamp: '2026-03-08T04:00:01.000Z', message: { role: 'system', content: 'You are an expert coding assistant operating inside pi.' } },
		{ type: 'message', id: 'u1', parentId: 's1', timestamp: '2026-03-08T04:00:02.000Z', message: { role: 'user', content: [{ type: 'text', text: 'why is the build slow' }], timestamp: 1772942402000 } },
		{ type: 'message', id: 'a1', parentId: 'u1', timestamp: '2026-03-08T04:00:03.000Z', message: { role: 'assistant', content: [{ type: 'toolCall', id: 'call_1', name: 'bash', arguments: { command: 'ls' } }], model: 'pi-fixture-1', stopReason: 'toolUse' } },
		{ type: 'message', id: 'r1', parentId: 'a1', timestamp: '2026-03-08T04:00:04.000Z', message: { role: 'toolResult', toolCallId: 'call_1', toolName: 'bash', content: [{ type: 'text', text: 'src test' }], isError: false } },
		{ type: 'message', id: 'a2', parentId: 'r1', timestamp: '2026-03-08T04:00:05.000Z', message: { role: 'assistant', content: [{ type: 'thinking', thinking: 'the watcher rebuilds twice' }, { type: 'text', text: 'The watcher rebuilds twice.' }], model: 'pi-fixture-1', stopReason: 'stop' } },
		{ type: 'message', id: 'u2', parentId: 'a2', timestamp: '2026-03-08T04:00:06.000Z', message: { role: 'user', content: [{ type: 'text', text: 'and the second pass?' }] } },
		{ type: 'message', id: 'a3', parentId: 'u2', timestamp: '2026-03-08T04:00:07.000Z', message: { role: 'assistant', content: [{ type: 'text', text: 'The second pass reads what the first wrote.' }], model: 'pi-fixture-1', stopReason: 'stop' } },
		{ type: 'compaction', id: 'c1', parentId: 'a3', timestamp: '2026-03-08T04:00:08.000Z', summary: '## Goal\nUnderstand the build.' },
		{ type: 'message', id: 'u3', parentId: 'c1', timestamp: '2026-03-08T04:00:09.000Z', message: { role: 'user', content: [{ type: 'text', text: '[compacted context]' }] } },
		{ type: 'message', id: 'a4', parentId: 'u3', timestamp: '2026-03-08T04:00:10.000Z', message: { role: 'assistant', content: [], model: 'pi-fixture-1', stopReason: 'error', errorMessage: '403: model is blocked' } },
	]))
	// What else stands in the projects root: a session file whose name is not
	// this build's, which is a file rather than a session.
	put(join(piDirectory, 'notes.jsonl'), lines([{ type: 'session', id: 'not-a-session' }]))

	/* ------------------------------------------------------------ purifier */
	// The words of a turn are the query's `input` and its `report`; the tool
	// calls beside them are another harness's. The first query is what the app
	// wrote when it rewrote the file, and is not a turn.
	put(join(root, '.purifier', 'sessions', 'purifier-session-1.json'), json({
		session_id: 'purifier-session-1',
		model: 'purifier-fixture-1',
		workspace: { cwd: project, name: 'fixture' },
		created_at: '2026-03-09T03:00:00.000Z',
		updated_at: '2026-03-09T03:00:20.000Z',
		queries: [
			{ input: '[compacted context]', report: 'This session is being continued from a previous conversation that ran out of context.', timestamp: '2026-03-09T03:00:20.000Z' },
			{ id: 'q1', input: 'what does the entry point do', report: 'It starts the server.', timestamp: '2026-03-09T03:00:05.000Z', tool_calls: [{ id: 'call_1', name: 'read_file', input: { path: 'src/main.rs' } }] },
			{ id: 'q2', input: 'and the port', report: 'Eight thousand and eighty.', timestamp: '2026-03-09T03:00:10.000Z' },
		],
	}))
	// What else stands in the sessions directory: the app's own search index.
	put(join(root, '.purifier', 'sessions', 'session-index.db'), 'not a session\n')

	/* ----------------------------------------------------------------- cindy */
	// Cindy is an application rather than a CLI, so its sessions are rows in
	// SQLite rather than a transcript tree: a session row per task, a message
	// row per thing that happened in it. The conversation is its two speaking
	// roles; the rest is the model's reasoning, the app's tools, a question card
	// answered as a tool result, a turn the user took back, one the app wrote to
	// resume itself, and the rows a hidden, deleted or empty task leaves behind.
	const cindyAt = Date.parse('2026-03-10T08:00:00.000Z')
	const cindy = join(appData, 'CindyGlobal')
	const cindyMessages = [
		{ session: 'cindy-session-1', role: 'user', created: cindyAt + 1_000, content: JSON.stringify({ text: 'why does the watcher rebuild twice', images: [], files: [], slashCommandRanges: [] }) },
		{ session: 'cindy-session-1', role: 'thinking', created: cindyAt + 2_000, content: JSON.stringify({ kind: 'thinking', text: 'the watcher writes into the directory it watches' }) },
		{ session: 'cindy-session-1', role: 'tool_use', created: cindyAt + 3_000, content: JSON.stringify({ toolUseId: 'call_1', toolName: 'bash', input: { command: 'ls' } }) },
		{ session: 'cindy-session-1', role: 'tool_result', created: cindyAt + 4_000, content: 'src dist' },
		{ session: 'cindy-session-1', role: 'assistant', created: cindyAt + 5_000, content: 'It watches the directory it writes to.' },
		// A turn's progress is several assistant rows, with the tools between them
		// dropped: both rows are words the user saw, so both are kept.
		{ session: 'cindy-session-1', role: 'assistant', created: cindyAt + 5_500, content: 'The cache is keyed by time.' },
		// An older build stored a user turn as a bare JSON string, and the
		// composer marks a quoted turn with a line of its own.
		{ session: 'cindy-session-1', role: 'user', created: cindyAt + 6_000, content: JSON.stringify('and the build cache?') },
		{ session: 'cindy-session-1', role: 'assistant', created: cindyAt + 7_000, content: 'It is keyed by time.\n> <!-- cindy-composer-quote -->\n> the old timer' },
		{ session: 'cindy-session-1', role: 'ask_user', created: cindyAt + 8_000, content: JSON.stringify({ requestId: 'ask-1', questions: [{ question: 'which cache?', options: [] }], status: 'answered', answers: {} }) },
		{ session: 'cindy-session-1', role: 'user', created: cindyAt + 9_000, content: JSON.stringify({ text: '[UI_ACTION_TRIGGER] The previous turn errored partway through.' }), agentMeta: JSON.stringify({ autoResume: true }) },
		{ session: 'cindy-session-1', role: 'user', created: cindyAt + 10_000, content: JSON.stringify({ text: 'an edited turn' }), rewindAt: cindyAt + 10_000 },
		{ session: 'cindy-session-1', role: 'error', created: cindyAt + 11_000, content: JSON.stringify({ message: '429' }) },
		{ session: 'cindy-session-2', role: 'user', created: cindyAt + 1_000, content: JSON.stringify({ text: 'an old question' }) },
		{ session: 'cindy-session-2', role: 'assistant', created: cindyAt + 2_000, content: 'an old answer' },
		{ session: 'cindy-session-2', role: 'user', created: cindyAt + 4_000, content: JSON.stringify({ text: 'after the clear' }) },
		{ session: 'cindy-session-2', role: 'assistant', created: cindyAt + 5_000, content: 'a fresh start' },
		{ session: 'cindy-session-3', role: 'user', created: cindyAt + 1_000, content: JSON.stringify({ text: 'hidden question' }) },
		{ session: 'cindy-session-3', role: 'assistant', created: cindyAt + 2_000, content: 'hidden answer' },
		{ session: 'cindy-session-4', role: 'user', created: cindyAt + 1_000, content: JSON.stringify({ text: 'deleted question' }) },
		{ session: 'cindy-session-4', role: 'assistant', created: cindyAt + 2_000, content: 'deleted answer' },
	]
	writeCindyDatabase(join(cindy, 'cindy-cmsfixture0001.db'), [
		{ id: 'cindy-session-1', title: 'Cindy fixture', cwd: project, model: 'cindy-fixture-1', created: cindyAt, updated: cindyAt + 12_000 },
		// Cleared midway: an earlier conversation the user threw away.
		{ id: 'cindy-session-2', title: 'Cleared fixture', cwd: project, model: 'cindy-fixture-1', created: cindyAt, cleared: cindyAt + 3_000, updated: cindyAt + 6_000 },
		// Newer than either, and not something to offer.
		{ id: 'cindy-session-3', title: 'Hidden fixture', cwd: project, model: 'cindy-fixture-1', created: cindyAt, hidden: cindyAt + 14_000, updated: cindyAt + 14_000 },
		{ id: 'cindy-session-4', title: 'Deleted fixture', cwd: project, model: 'cindy-fixture-1', status: 'deleted', created: cindyAt, updated: cindyAt + 13_000 },
		// The row the app creates the moment a task opens, before anything is said.
		{ id: 'cindy-session-5', title: 'Empty task', cwd: project, model: 'cindy-fixture-1', created: cindyAt, updated: cindyAt + 15_000 },
	], cindyMessages)
	// A second database, from before an account changed: the same task stands
	// in it, older and with less of itself, and the newer copy is the one read.
	writeCindyDatabase(join(cindy, 'cindy-local-v1.db'), [
		{ id: 'cindy-session-1', title: 'Stale copy', cwd: project, model: 'cindy-fixture-0', created: cindyAt - 3_600_000, updated: cindyAt - 3_600_000 },
	], [
		{ session: 'cindy-session-1', role: 'user', created: cindyAt - 3_600_000, content: json({ text: 'stale question' }) },
		{ session: 'cindy-session-1', role: 'assistant', created: cindyAt - 3_599_000, content: 'stale answer' },
	])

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
			grok: { found: 1, id: 'grok-session-1', title: 'Cache misses', messages: 2, cwd: project },
			// The other editor's task was written now, so it is the newest.
			cline: { found: 2, id: '1772770000002', title: 'explain the parser', messages: 2, cwd: null },
			// Written earlier than Cline's second task but later than everything
			// else, so the `pi` page is the whole project's one file.
			pi: { found: 1, id: '11111111-2222-3333-4444-555555555555', title: 'why is the build slow', messages: 4, cwd: project },
			purifier: { found: 1, id: 'purifier-session-1', title: 'what does the entry point do', messages: 4, cwd: project },
			// Two tasks hold a conversation; the hidden, deleted and empty rows
			// beside them are newer and are not offered, and the stale copy the
			// second database carries is not the one read.
			cindy: { found: 2, id: 'cindy-session-1', title: 'Cindy fixture', messages: 5, cwd: project },
		},
	}
}

/**
 * Cindy's session store, in the shape its own build writes it: the two tables
 * the importer reads, with only the columns it asks for. A fixture that grew
 * every column the app has would be a migration to maintain, and the reader
 * reads by name rather than by position.
 * @param at - the database path.
 * @param sessions - one row per task.
 * @param messages - one row per thing that happened in one.
 */
function writeCindyDatabase(at, sessions, messages) {
	const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite')
	mkdirSync(dirname(at), { recursive: true })
	rmSync(at, { force: true })
	const database = new DatabaseSync(at)
	try {
		database.exec('create table sessions (id text primary key, title text not null default \'\', working_dir text, model text not null default \'\', status text not null default \'active\', hidden_at integer, cleared_at integer, created_at integer not null, updated_at integer not null)')
		database.exec('create table messages (id text primary key, session_id text not null, role text not null, content text not null, agent_meta text, created_at integer not null, rewind_at integer)')
		const session = database.prepare('insert into sessions (id, title, working_dir, model, status, hidden_at, cleared_at, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?)')
		for (const row of sessions) {
			session.run(row.id, row.title, row.cwd, row.model, row.status ?? 'active', row.hidden ?? null, row.cleared ?? null, row.created, row.updated)
		}
		const message = database.prepare('insert into messages (id, session_id, role, content, agent_meta, created_at, rewind_at) values (?, ?, ?, ?, ?, ?, ?)')
		messages.forEach((row, index) => {
			message.run(`cindy-message-${index}`, row.session, row.role, row.content, row.agentMeta ?? null, row.created, row.rewindAt ?? null)
		})
	} finally {
		database.close()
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
