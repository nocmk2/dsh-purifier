/**
 * Purifier — the importers.
 *
 * One reader per coding agent that keeps its conversations on this machine, all
 * of them shaped the same way so the route and the panel above them never learn
 * a format: `list()` answers what that agent has, newest first, and `read(id)`
 * answers one conversation as a plain ordered list of messages.
 *
 * Three rules hold for every reader, and each was learned from a real corpus
 * rather than from a specification:
 *
 *   1. **A session id is never turned into a path.** `id` arrives from the
 *      browser, so a reader matches it against the sessions it has *itself*
 *      enumerated and reads a path it derived from a directory listing. A
 *      traversal-shaped id is then simply an id that matches nothing.
 *   2. **An unknown record is skipped, never fatal.** Each of these formats is
 *      an append-only log written by a tool that versions independently of this
 *      bundle, and each holds a dozen kinds of record of which two carry a
 *      conversation. A reader that threw on the first unknown type would break
 *      on the next release of an agent it does not own.
 *   3. **The conversation is text.** Tool calls, tool results, reasoning,
 *      injected context and compaction summaries are dropped rather than
 *      mapped: they name another harness's tools with another harness's ids,
 *      and a session that continues here calls this harness's own tools when it
 *      needs them.
 *
 * Everything here is `node:` only. The host half runs it inside the harness
 * process and the tests run it under a plain `node` against a fixture home, so
 * it must not reach for a service or for a bundled library.
 */

import { closeSync, openSync, readdirSync, readFileSync, readSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { zstdDecompressSync } from 'node:zlib'

/** What a module-level `require` is for: the two optional built-ins below. */
const require = createRequire(import.meta.url)

/** How many of an agent's newest sessions one listing carries. */
const LIST_LIMIT = 25

/** How many messages one import may carry, before the knob narrows it further. */
const MAX_MESSAGES = 600

/** The longest single message this bundle carries, in characters. */
const MAX_MESSAGE_CHARS = 24_000

/** The longest title this bundle carries, in characters. */
const MAX_TITLE_CHARS = 80

/**
 * Text an agent injected into a conversation on its own behalf. A reader drops
 * these rather than importing them, because they are the other agent's
 * environment talking — its tool policy, its context dump, its background
 * notices — and none of it is true of this harness. Agents that mark such text
 * in the record (OpenCode's `synthetic`, Claude Code's `isMeta`) do not need
 * this list; it is for the ones that only wrap it in a tag.
 */
const INJECTED = [
	'<system-reminder>',
	'<environment_context>',
	'<user_instructions>',
	'<skills_instructions>',
	'<app-context>',
	'<turn_meta>',
	'<command-name>',
	'<local-command-stdout>',
	'<local-command-caveat>',
	'[search-mode]',
	'[analyze-mode]',
	'[SYSTEM REMINDER',
	'[SYSTEM DIRECTIVE',
	'[BACKGROUND TASK COMPLETED]',
	'# AGENTS.md instructions',
	'<user_info>',
	'<environment_details>',
	'[UI_ACTION_TRIGGER]',
]

/**
 * Whether a message is the agent talking to itself. The check is on the start
 * of the trimmed text because every one of these forms is a tag or a bracketed
 * banner opened at its first character; a message that merely mentions one of
 * them keeps its place.
 * @param text - the message text.
 * @returns true when the text is an injection rather than a turn.
 */
function injected(text) {
	const head = text.trimStart()
	return INJECTED.some((mark) => head.startsWith(mark))
}

/**
 * Collapse a message the way a conversation carries it: no trailing whitespace,
 * and no run of blank lines long enough to read as a break in the session.
 * @param text - the raw text.
 * @returns the text to keep, or the empty string when there is none.
 */
function tidy(text) {
	if (typeof text !== 'string') return ''
	const trimmed = text.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').replace(/\n{4,}/g, '\n\n\n').trim()
	return trimmed.length > MAX_MESSAGE_CHARS ? `${trimmed.slice(0, MAX_MESSAGE_CHARS)}\n…` : trimmed
}

/**
 * One line, for a title: whitespace collapsed and the result cut at a word
 * boundary near the ceiling.
 * @param text - the text to name a session by.
 * @returns the title, or the empty string when there is nothing to name it by.
 */
function titleOf(text) {
	const flat = String(text ?? '').replace(/\s+/g, ' ').trim()
	if (flat.length <= MAX_TITLE_CHARS) return flat
	const edge = flat.lastIndexOf(' ', MAX_TITLE_CHARS)
	return (edge > MAX_TITLE_CHARS * 0.6 ? flat.slice(0, edge) : flat.slice(0, MAX_TITLE_CHARS)).trim()
}

/**
 * The first thing the user said, which is what every one of these agents falls
 * back to as a name.
 * @param messages - the conversation so far.
 * @returns the title.
 */
function firstAsk(messages) {
	const asked = (Array.isArray(messages) ? messages : []).find((message) => message.role === 'user' && message.text !== '')
	return titleOf(asked?.text ?? '')
}

/**
 * What to call a session, from whatever the agent recorded and whatever it
 * said. An agent's own title can be an injected banner rather than a name — one
 * CLI titles a session by the first thing it was told, which for an automated
 * run is its own context dump — so a recorded title has to survive the same
 * filter a message does before it is used, and the first real question is the
 * fallback.
 * @param found - a session as a reader read it.
 * @returns the title, or the empty string when the session has nothing to name
 *   it by.
 */
export function importTitle(found) {
	const recorded = titleOf(found?.title ?? '')
	if (recorded !== '' && !injected(recorded)) return recorded
	return firstAsk(found?.messages)
}

/**
 * The epoch milliseconds of a value that may be a number, an ISO string, or
 * nothing at all — three agents here use three of those spellings, and one uses
 * both across versions of itself.
 * @param value - the recorded time.
 * @returns the time in epoch milliseconds, or 0 when it cannot be read.
 */
function epoch(value) {
	if (typeof value === 'number' && Number.isFinite(value)) return value
	if (typeof value === 'string') {
		const parsed = Date.parse(value)
		if (Number.isFinite(parsed)) return parsed
	}
	return 0
}

/**
 * The modification time of a path, or 0 when it cannot be read. Every reader
 * prefers a time the agent recorded and falls back to this, because a session
 * whose own clock field is missing still has a file that was last written when
 * it was last used.
 * @param at - the path.
 * @returns the time in epoch milliseconds.
 */
function mtime(at) {
	try {
		return statSync(at).mtimeMs
	} catch {
		return 0
	}
}

/**
 * Whether a path is a directory, without throwing when it is not there.
 * @param at - the path.
 * @returns true when a directory stands there.
 */
function isDir(at) {
	try {
		return statSync(at).isDirectory()
	} catch {
		return false
	}
}

/**
 * Whether a path is a file, without throwing when it is not there.
 * @param at - the path.
 * @returns true when a file stands there.
 */
function isFile(at) {
	try {
		return statSync(at).isFile()
	} catch {
		return false
	}
}

/**
 * The entries of a directory, or none when it cannot be read: every reader here
 * answers for an agent that may not be installed at all.
 * @param at - the directory.
 * @returns the entry names.
 */
function entries(at) {
	try {
		return readdirSync(at)
	} catch {
		return []
	}
}

/**
 * Read a session log, decompressing it when the agent stores it that way. Codex
 * writes `.jsonl.zst` for all but a handful of its files, and each file is one
 * frame, so a single call decodes the whole log.
 * @param at - the log's path.
 * @returns the text, or the empty string when it cannot be read.
 */
function readLog(at) {
	try {
		const bytes = readFileSync(at)
		if (at.endsWith('.zst')) return zstdDecompressSync(bytes).toString('utf8')
		return bytes.toString('utf8')
	} catch {
		return ''
	}
}

/**
 * The first bytes of a session log, for the one question worth asking cheaply:
 * what the header record says. A compressed log is decompressed in full, which
 * is why only the candidates a page will show pay for this.
 * @param at - the log's path.
 * @param bytes - how much of a plain log to read.
 * @returns the prefix text.
 */
function readHead(at, bytes = 64 * 1024) {
	try {
		if (at.endsWith('.zst')) return zstdDecompressSync(readFileSync(at)).toString('utf8')
		const buffer = Buffer.alloc(bytes)
		const handle = openSync(at, 'r')
		try {
			const read = readSync(handle, buffer, 0, bytes, 0)
			return buffer.subarray(0, read).toString('utf8')
		} finally {
			closeSync(handle)
		}
	} catch {
		return ''
	}
}

/**
 * Parse a JSON-lines log, skipping every line that is not an object. A torn
 * final line is the ordinary shape of a session being written right now, and a
 * line in the middle that does not parse is a record from a newer writer — not
 * a reason to lose the rest of the log.
 * @param text - the log's text.
 * @returns the records.
 */
function jsonLines(text) {
	const records = []
	for (const line of text.split('\n')) {
		const trimmed = line.trim()
		if (trimmed === '' || trimmed[0] !== '{') continue
		try {
			const record = JSON.parse(trimmed)
			if (record !== null && typeof record === 'object' && !Array.isArray(record)) records.push(record)
		} catch {
			// Skipped on purpose: see above.
		}
	}
	return records
}

/**
 * Parse one JSON document, or nothing when it does not parse.
 * @param at - the file's path.
 * @returns the value, or undefined.
 */
function readJson(at) {
	try {
		return JSON.parse(readFileSync(at, 'utf8'))
	} catch {
		return undefined
	}
}

/**
 * A text block's words, from any of the spellings these agents use: a plain
 * string, an array of blocks of which the text ones count, or the block itself.
 * @param content - the recorded content.
 * @returns the text.
 */
function contentText(content) {
	if (typeof content === 'string') return content
	if (Array.isArray(content)) {
		return content
			.map((part) => (typeof part === 'string' ? part : typeof part?.text === 'string' ? part.text : ''))
			.join('')
	}
	if (content !== null && typeof content === 'object' && typeof content.text === 'string') return content.text
	return ''
}

/**
 * The block texts of a content array, keeping only the kinds that are text and
 * joining them the way paragraphs are joined.
 * @param content - the recorded content.
 * @param kinds - the block types that carry text.
 * @returns the text.
 */
function blockText(content, kinds = ['text', 'output_text', 'input_text']) {
	if (!Array.isArray(content)) return contentText(content)
	return content
		.filter((part) => kinds.includes(part?.type))
		.map((part) => (typeof part.text === 'string' ? part.text : ''))
		.join('\n')
}

/**
 * The directory a project slug names, which is how two of these agents record
 * where a session ran without ever storing the path: the slug is the path with
 * every character outside `[A-Za-z0-9]` turned into a dash, so it is lossy and
 * the answer is a path that *exists* rather than a reconstruction.
 *
 * The walk is greedy and longest-first, because a directory name may itself
 * contain a dash — `ad-plus-api` is one name, not three — and the longest run
 * of segments that names a real directory is the reading that keeps such a name
 * whole. Nothing is invented where no reading is real: an ambiguous or moved
 * project answers null, and the import then asks for a target instead.
 * @param slug - the slug, with or without its leading dash.
 * @returns the directory, or null.
 */
function slugDirectory(slug) {
	const segments = String(slug ?? '').replace(/^-+/, '').split('-').filter((part) => part !== '')
	let at = '/'
	let read = 0
	while (read < segments.length) {
		let matched = ''
		for (let take = Math.min(segments.length - read, 6); take >= 1; take -= 1) {
			const candidate = join(at, segments.slice(read, read + take).join('-'))
			if (isDir(candidate)) {
				matched = candidate
				read += take
				break
			}
		}
		if (matched === '') return null
		at = matched
	}
	return at === '/' ? null : at
}

/**
 * A conversation, trimmed and with the empty turns gone.
 * @param messages - the messages.
 * @returns the messages to keep.
 */
function kept(messages) {
	return messages.filter((message) => typeof message?.text === 'string' && message.text !== '').slice(-MAX_MESSAGES)
}

/* ----------------------------------------------------------- claude code */

/**
 * Claude Code keeps one JSON-lines transcript per session under a directory
 * named for the project, and the transcript is a *tree*: every record carries
 * the uuid of the one it follows, and one assistant reply is written as several
 * records — one per content block — that share a message id and are ordered by
 * `apiBlockIndex`. A reader here merges by message id and keeps the order the
 * file was written in, which for the surviving corpus is the order the
 * conversation happened in.
 *
 * Most of the file is dropped: `isMeta` records are the CLI talking to itself,
 * `tool_result` records are another harness's tools, sidechain records are
 * subagents, and the metadata records (`ai-title`, `last-prompt`, `cost-state`,
 * attachments) carry no conversation at all. `ai-title` is worth reading before
 * dropping: it is the name the CLI gave the session.
 */

/** Root of Claude Code's transcripts. */
const claudeRoot = (home) => join(home, '.claude', 'projects')

/**
 * Every transcript under the projects root, newest first. A session's own
 * directory may also hold `subagents/`, whose transcripts are other
 * conversations and not this one.
 * @param home - the home directory to read under.
 * @returns the candidates, newest first.
 */
function claudeFiles(home) {
	const found = []
	const root = claudeRoot(home)
	for (const project of entries(root)) {
		const directory = join(root, project)
		if (!isDir(directory)) continue
		for (const name of entries(directory)) {
			if (!name.endsWith('.jsonl')) continue
			const at = join(directory, name)
			if (!isFile(at)) continue
			found.push({ id: basename(name, '.jsonl'), at, project, updatedAt: mtime(at) })
		}
	}
	return found.sort((left, right) => right.updatedAt - left.updatedAt)
}

/**
 * One Claude Code transcript as a conversation.
 * @param at - the transcript's path.
 * @returns the messages, the title the CLI gave it, and where it ran.
 */
function readClaudeTranscript(at) {
	const messages = []
	const replies = new Map()
	let title = ''
	let cwd = ''
	for (const record of jsonLines(readLog(at))) {
		if (typeof record.cwd === 'string' && cwd === '') cwd = record.cwd
		if (record.type === 'ai-title' && typeof record.aiTitle === 'string') title = record.aiTitle
		if (record.isSidechain === true) continue
		if (record.type !== 'user' && record.type !== 'assistant') continue
		const message = record.message
		if (message === null || typeof message !== 'object') continue
		if (record.type === 'user') {
			// A user record is either the human or a tool's answer coming back;
			// `toolUseResult` and a tool_result content block are the two marks of
			// the second, and `isMeta` of the CLI's own notes.
			if (record.isMeta === true || record.toolUseResult !== undefined) continue
			if (Array.isArray(message.content) && message.content.some((part) => part?.type === 'tool_result')) continue
			if (record.origin?.kind !== undefined && record.origin.kind !== 'human') continue
			const text = tidy(blockText(message.content))
			if (text === '' || injected(text)) continue
			messages.push({ role: 'user', text, time: epoch(record.timestamp) })
			continue
		}
		const text = tidy(blockText(message.content))
		if (text === '' || injected(text)) continue
		const id = typeof message.id === 'string' ? message.id : ''
		const written = id === '' ? undefined : replies.get(id)
		if (written === undefined) {
			messages.push({ role: 'assistant', text, time: epoch(record.timestamp) })
			if (id !== '') replies.set(id, messages[messages.length - 1])
			continue
		}
		// One reply written as several records: the blocks are appended in the
		// order the writer stamped on them, which is the order they arrive in.
		written.text = tidy(`${written.text}\n${text}`)
		written.time = written.time || epoch(record.timestamp)
	}
	return { messages, title, cwd }
}

/* ------------------------------------------------------------------ codex */

/**
 * Codex writes one rollout per session under a date tree and — unlike every
 * other agent here — also keeps an index of them in SQLite: `threads` carries
 * the working directory, the generated name, the model and the last-activity
 * time, one row per rollout, which is what a listing reads instead of opening a
 * thousand compressed logs. The transcript is read only when a session is
 * imported, or when this build has no index at all.
 *
 * The transcript says every user turn twice: once as an event the app recorded,
 * once as a response item. The event copy is the clean one — the response item
 * carries the injected environment context — so a reader prefers the events and
 * falls back to response items only for a log that has none.
 */

/** Root of Codex's rollout tree. */
const codexRoot = (home) => join(home, '.codex', 'sessions')

/** Codex's session index, when this build keeps one. */
const codexIndex = (home) => join(home, '.codex', 'state_5.sqlite')

/**
 * The index rows for the newest sessions, or null when the index is absent or
 * this Node build has no SQLite. Read-only, and the column list is the one
 * build that writes it: a missing table or column is answered as "no index"
 * rather than as an empty history.
 * @param home - the home directory to read under.
 * @param limit - how many rows to ask for.
 * @returns the rows, or null.
 */
function codexThreads(home, limit) {
	let database
	try {
		const { DatabaseSync } = require('node:sqlite')
		database = new DatabaseSync(codexIndex(home), { readOnly: true })
		return database.prepare(
			'select id, rollout_path, cwd, title, name, recency_at_ms, updated_at_ms, model, archived'
			+ ' from threads where archived = 0 order by recency_at_ms desc limit ?',
		).all(limit)
	} catch {
		return null
	} finally {
		try {
			database?.close()
		} catch {
			// A close that fails changes nothing about the rows already read.
		}
	}
}

/**
 * Every rollout file under the date tree, newest first by name: the file name
 * carries the local time the session started at, which is enough to page a
 * listing without opening anything.
 * @param home - the home directory to read under.
 * @returns the candidates, newest first.
 */
function codexFiles(home) {
	const found = []
	const walk = (at, depth) => {
		for (const name of entries(at)) {
			const child = join(at, name)
			if (isDir(child)) {
				if (depth < 3) walk(child, depth + 1)
				continue
			}
			if (!/^rollout-.*\.jsonl(\.zst)?$/.test(name)) continue
			const stamp = /^rollout-(\d{4})-(\d{2})-(\d{2})T(\d{2})-(\d{2})-(\d{2})/.exec(name)
			const id = /-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl/.exec(name)?.[1] ?? ''
			found.push({
				id,
				at: child,
				startedAt: stamp === null ? 0 : epoch(`${stamp[1]}-${stamp[2]}-${stamp[3]}T${stamp[4]}:${stamp[5]}:${stamp[6]}`),
				updatedAt: mtime(child),
			})
		}
	}
	walk(codexRoot(home), 0)
	return found
		.filter((file) => file.id !== '')
		.sort((left, right) => right.startedAt - left.startedAt || right.at.localeCompare(left.at))
}

/**
 * One Codex rollout as a conversation.
 * @param at - the rollout's path.
 * @returns the messages, the model it ran on, and where it ran.
 */
function readCodexRollout(at) {
	const messages = []
	let cwd = ''
	let model = ''
	let events = 0
	for (const record of jsonLines(readLog(at))) {
		const payload = record.payload
		if (payload === null || typeof payload !== 'object') continue
		if (record.type === 'session_meta' || record.type === 'turn_context') {
			if (typeof payload.cwd === 'string' && payload.cwd !== '') cwd = payload.cwd
			if (typeof payload.model === 'string' && payload.model !== '') model = payload.model
			continue
		}
		if (record.type === 'event_msg') {
			if (payload.type !== 'item_completed' || payload.item?.type !== 'UserMessage') continue
			events += 1
			const text = tidy(contentText(payload.item.content))
			if (text === '' || injected(text)) continue
			messages.push({ role: 'user', text, time: epoch(record.timestamp) })
			continue
		}
		if (record.type !== 'response_item' || payload.type !== 'message') continue
		const text = tidy(blockText(payload.content))
		if (text === '' || injected(text)) continue
		if (payload.role === 'assistant') {
			messages.push({ role: 'assistant', text, time: epoch(record.timestamp) })
			continue
		}
		// The response item's user copy is the same turn the event already
		// recorded, injections included; it is imported only from a log written
		// before the events existed.
		if (payload.role === 'user' && events === 0) messages.push({ role: 'user', text, time: epoch(record.timestamp) })
	}
	return { messages, cwd, model }
}

/* ----------------------------------------------------------------- gemini */

/**
 * Gemini CLI keeps one JSON document per session under a directory named for
 * the project — by path hash in older builds, by basename in newer ones — and
 * the directory usually carries a `.project_root` file saying which directory
 * that was. Newer builds append to a `.jsonl` sibling of the same name, whose
 * message lines are interleaved with `{"$set":…}` patches that update the
 * header's `lastUpdated`.
 *
 * The same session can be found twice: the directory scheme changed, and a
 * rewritten file landed in the new place while the old one stayed. A listing
 * keeps the copy with the later `lastUpdated`.
 */

/** Root of Gemini's session tree. */
const geminiRoot = (home) => join(home, '.gemini', 'tmp')

/**
 * The SHA-256 of a path, in lower-case hex: the name older builds give a
 * project directory, and the `projectHash` every session records.
 * @param at - the project directory.
 * @returns the hash, or the empty string when the digest cannot be taken.
 */
function geminiHash(at) {
	try {
		const { createHash } = require('node:crypto')
		return createHash('sha256').update(at).digest('hex')
	} catch {
		return ''
	}
}

/**
 * The project directory a Gemini session ran in: the `.project_root` marker
 * beside the chats, the same marker under `history/`, or the path whose hash
 * the session records.
 * @param home - the home directory to read under.
 * @param project - the project directory's name.
 * @param hash - the `projectHash` the session records, when it has one.
 * @returns the directory, or null.
 */
function geminiProject(home, project, hash) {
	for (const marker of [
		join(geminiRoot(home), project, '.project_root'),
		join(home, '.gemini', 'history', project, '.project_root'),
	]) {
		try {
			const text = readFileSync(marker, 'utf8').trim()
			if (text !== '' && isDir(text)) return text
		} catch {
			// No marker here is the ordinary case for a newer build.
		}
	}
	if (typeof hash !== 'string' || hash === '') return null
	const projects = readJson(join(home, '.gemini', 'projects.json'))
	if (projects === null || typeof projects !== 'object') return null
	for (const candidate of Object.keys(projects)) {
		if (isDir(candidate) && geminiHash(candidate) === hash) return candidate
	}
	return null
}

/**
 * The header of a Gemini session: the whole document for a `.json`, and the
 * first line for a `.jsonl`, whose remaining lines are messages and patches.
 * @param at - the session file.
 * @returns the header record, or null.
 */
function geminiHeader(at) {
	if (at.endsWith('.jsonl')) {
		try {
			return JSON.parse(readHead(at).split('\n', 1)[0])
		} catch {
			return null
		}
	}
	const document = readJson(at)
	return document !== null && typeof document === 'object' ? document : null
}

/**
 * Every Gemini session, newest first and deduplicated by session id.
 * @param home - the home directory to read under.
 * @returns the candidates, newest first.
 */
function geminiFiles(home) {
	const found = new Map()
	for (const project of entries(geminiRoot(home))) {
		const chats = join(geminiRoot(home), project, 'chats')
		if (!isDir(chats)) continue
		for (const name of entries(chats)) {
			if (!/^session-.*\.jsonl?$/.test(name)) continue
			const at = join(chats, name)
			if (!isFile(at)) continue
			const header = geminiHeader(at)
			if (header === null || typeof header.sessionId !== 'string') continue
			const updatedAt = epoch(header.lastUpdated) || mtime(at)
			const previous = found.get(header.sessionId)
			if (previous !== undefined && previous.updatedAt >= updatedAt) continue
			found.set(header.sessionId, {
				id: header.sessionId,
				at,
				project,
				header,
				updatedAt,
				cwd: geminiProject(home, project, header.projectHash),
				title: typeof header.summary === 'string' ? header.summary : '',
			})
		}
	}
	return [...found.values()].sort((left, right) => right.updatedAt - left.updatedAt)
}

/**
 * One Gemini session as a conversation. A `.jsonl` session is read line by
 * line: the patches are not messages.
 * @param at - the session file.
 * @returns the messages.
 */
function readGeminiSession(at) {
	const records = at.endsWith('.jsonl')
		? jsonLines(readLog(at))
		: (() => {
			const document = readJson(at)
			return document !== null && typeof document === 'object' && Array.isArray(document.messages) ? document.messages : []
		})()
	const messages = []
	for (const record of records) {
		if (record.$set !== undefined || typeof record.type !== 'string') continue
		if (record.type === 'user') {
			const text = tidy(contentText(record.content))
			if (text === '' || injected(text)) continue
			messages.push({ role: 'user', text, time: epoch(record.timestamp) })
			continue
		}
		if (record.type !== 'gemini') continue
		const text = tidy(typeof record.content === 'string' ? record.content : contentText(record.content))
		if (text === '' || injected(text)) continue
		messages.push({ role: 'assistant', text, time: epoch(record.timestamp) })
	}
	return { messages }
}

/* --------------------------------------------------------------- opencode */

/**
 * OpenCode stores a conversation in three places, and a reader visits all
 * three: the session document names the project directory and the title, one
 * file per message carries its role and time, and one file per *part* carries
 * the words. Nothing in a message file says what was said.
 *
 * Two filters are OpenCode's own and better than any guess a reader could make:
 * `synthetic: true` on a part marks text the agent injected, and `error` on a
 * message marks a turn that never produced an answer.
 */

/** Root of OpenCode's storage. */
const opencodeRoot = (home) => join(home, '.local', 'share', 'opencode', 'storage')

/**
 * Every OpenCode session document, newest first.
 * @param home - the home directory to read under.
 * @returns the candidates, newest first.
 */
function opencodeSessions(home) {
	const found = []
	const root = join(opencodeRoot(home), 'session')
	for (const bucket of entries(root)) {
		const directory = join(root, bucket)
		if (!isDir(directory)) continue
		for (const name of entries(directory)) {
			if (!name.startsWith('ses_') || !name.endsWith('.json')) continue
			const at = join(directory, name)
			const document = readJson(at)
			if (document === null || typeof document !== 'object' || typeof document.id !== 'string') continue
			found.push({
				id: document.id,
				at,
				document,
				updatedAt: epoch(document.time?.updated) || mtime(at),
				cwd: typeof document.directory === 'string' ? document.directory : '',
				title: typeof document.title === 'string' ? document.title : '',
			})
		}
	}
	return found.sort((left, right) => right.updatedAt - left.updatedAt)
}

/**
 * One OpenCode session as a conversation: every message of the session, in the
 * order it was created, with the text parts of each joined.
 * @param home - the home directory to read under.
 * @param id - the session id.
 * @returns the messages.
 */
function readOpencodeSession(home, id) {
	const messages = []
	const directory = join(opencodeRoot(home), 'message', id)
	for (const name of entries(directory)) {
		if (!name.startsWith('msg_') || !name.endsWith('.json')) continue
		const message = readJson(join(directory, name))
		if (message === null || typeof message !== 'object') continue
		if (message.role !== 'user' && message.role !== 'assistant') continue
		if (message.error !== undefined) continue
		const parts = join(opencodeRoot(home), 'part', typeof message.id === 'string' ? message.id : '')
		const blocks = entries(parts)
			.filter((part) => part.startsWith('prt_') && part.endsWith('.json'))
			.map((part) => readJson(join(parts, part)))
			.filter((part) => part?.type === 'text' && part.synthetic !== true)
			.sort((left, right) => epoch(left.time?.start ?? left.time?.created) - epoch(right.time?.start ?? right.time?.created))
		const text = tidy(blocks.map((part) => (typeof part.text === 'string' ? part.text : '')).join('\n'))
		if (text === '' || injected(text)) continue
		messages.push({ role: message.role, text, time: epoch(message.time?.created) })
	}
	messages.sort((left, right) => left.time - right.time)
	return { messages }
}

/* ----------------------------------------------------------- cursor (cli) */

/**
 * Cursor's command-line agent writes the simplest transcript on this machine:
 * one line per message, `{role, message:{content:[…]}}`, with the user's turn
 * wrapped in a `<user_query>` tag and tool calls stored without results. What
 * it does not write is any metadata at all — no time, no directory, no model —
 * so everything but the words comes from the path, and the path is a project
 * slug.
 */

/** Root of the Cursor CLI's transcripts. */
const cursorRoot = (home) => join(home, '.cursor', 'projects')

/**
 * Every Cursor CLI transcript, newest first by write time. Two layouts stand
 * side by side: a transcript in its own directory (a session that has
 * subagents), and one flat in `agent-transcripts/`.
 * @param home - the home directory to read under.
 * @returns the candidates, newest first.
 */
function cursorFiles(home) {
	const found = []
	const root = cursorRoot(home)
	for (const project of entries(root)) {
		const transcripts = join(root, project, 'agent-transcripts')
		if (!isDir(transcripts)) continue
		for (const name of entries(transcripts)) {
			const at = join(transcripts, name)
			if (isDir(at)) {
				const inner = join(at, `${name}.jsonl`)
				if (isFile(inner)) found.push({ id: name, at: inner, project, updatedAt: mtime(inner) })
				continue
			}
			if (name.endsWith('.jsonl') && isFile(at)) {
				found.push({ id: basename(name, '.jsonl'), at, project, updatedAt: mtime(at) })
			}
		}
	}
	return found.sort((left, right) => right.updatedAt - left.updatedAt)
}

/**
 * The user's words, out of the tag Cursor wraps them in. The tag is packaging —
 * one turn's files and links ride inside it — and the text within is what was
 * typed.
 * @param text - the message text.
 * @returns the text to import.
 */
function unwrapUserQuery(text) {
	const match = /<user_query>\s*([\s\S]*?)\s*<\/user_query>/.exec(text)
	return match === null ? text : match[1].trim()
}

/**
 * One Cursor CLI transcript as a conversation.
 * @param at - the transcript's path.
 * @returns the messages.
 */
function readCursorTranscript(at) {
	const messages = []
	for (const record of jsonLines(readLog(at))) {
		if (record.role !== 'user' && record.role !== 'assistant') continue
		const text = tidy(blockText(record.message?.content))
		if (text === '' || injected(text)) continue
		messages.push({ role: record.role, text: record.role === 'user' ? unwrapUserQuery(text) : text, time: 0 })
	}
	return { messages }
}

/* --------------------------------------------------------- factory droid */

/**
 * Factory's Droid writes one JSON-lines session per conversation under a
 * project slug, and is the rare one that stores its own metadata up front: the
 * first record names the session, its title and its directory. Its messages
 * carry tool results, which are dropped the way every reader here drops them.
 */

/** Root of the Factory sessions. */
const factoryRoot = (home) => join(home, '.factory', 'sessions')

/**
 * Every Factory session, newest first by write time.
 * @param home - the home directory to read under.
 * @returns the candidates, newest first.
 */
function factoryFiles(home) {
	const found = []
	const root = factoryRoot(home)
	for (const project of entries(root)) {
		const directory = join(root, project)
		if (!isDir(directory)) continue
		for (const name of entries(directory)) {
			if (!name.endsWith('.jsonl')) continue
			const at = join(directory, name)
			if (!isFile(at)) continue
			found.push({ id: basename(name, '.jsonl'), at, project, updatedAt: mtime(at) })
		}
	}
	return found.sort((left, right) => right.updatedAt - left.updatedAt)
}

/**
 * One Factory session as a conversation.
 * @param at - the session's path.
 * @returns the messages, the title it recorded, and where it ran.
 */
function readFactorySession(at) {
	const messages = []
	let title = ''
	let cwd = ''
	for (const record of jsonLines(readLog(at))) {
		if (record.type === 'session_start') {
			const recorded = typeof record.sessionTitle === 'string' && record.sessionTitle !== 'New Session'
				? record.sessionTitle
				: record.title
			if (typeof recorded === 'string' && recorded !== '') title = recorded
			if (typeof record.cwd === 'string' && record.cwd !== '') cwd = record.cwd
			continue
		}
		if (record.type !== 'message') continue
		const message = record.message
		if (message?.role !== 'user' && message?.role !== 'assistant') continue
		const text = tidy(blockText(message.content))
		if (text === '' || injected(text)) continue
		messages.push({ role: message.role, text, time: epoch(record.timestamp) })
	}
	return { messages, title, cwd }
}

/* -------------------------------------------------------- deepseek (cli) */

/**
 * The DeepSeek command-line agent keeps one JSON document per session with its
 * own metadata block, which makes it the one reader here that needs nothing but
 * the file to be legible: the document says everything.
 */

/** Root of the DeepSeek CLI's sessions. */
const deepseekRoot = (home) => join(home, '.deepseek', 'sessions')

/**
 * Every DeepSeek CLI session, newest first.
 * @param home - the home directory to read under.
 * @returns the candidates, newest first.
 */
function deepseekFiles(home) {
	const found = []
	const root = deepseekRoot(home)
	for (const name of entries(root)) {
		if (!name.endsWith('.json')) continue
		const at = join(root, name)
		const document = readJson(at)
		const metadata = document?.metadata
		if (metadata === null || typeof metadata !== 'object') continue
		found.push({
			id: typeof metadata.id === 'string' ? metadata.id : basename(name, '.json'),
			at,
			document,
			updatedAt: epoch(metadata.updated_at) || mtime(at),
			cwd: typeof metadata.workspace === 'string' ? metadata.workspace : '',
			title: typeof metadata.title === 'string' ? metadata.title : '',
			model: typeof metadata.model === 'string' ? metadata.model : '',
		})
	}
	return found.sort((left, right) => right.updatedAt - left.updatedAt)
}

/**
 * One DeepSeek CLI session as a conversation.
 * @param document - the parsed session document.
 * @returns the messages.
 */
function readDeepseekSession(document) {
	const messages = []
	for (const message of Array.isArray(document?.messages) ? document.messages : []) {
		if (message?.role !== 'user' && message?.role !== 'assistant') continue
		const text = tidy(contentText(message.content))
		if (text === '' || injected(text)) continue
		messages.push({ role: message.role, text, time: 0 })
	}
	return { messages }
}

/* -------------------------------------------------------------- grok cli */

/**
 * The Grok CLI keeps one directory per session under a directory named for
 * the project — the working directory, URL-encoded — and in it a JSON-lines
 * `chat_history.jsonl` beside a `summary.json` that names the session and says
 * where it ran. The history is the model's own transcript: a `system` record,
 * then `user`, `assistant`, `reasoning` and `tool_result` records.
 *
 * What the corpus taught: a user turn the reader typed carries a
 * `prompt_index` and, in newer builds, wraps the words in a `<user_query>`
 * tag; a user record the CLI wrote on its own carries a
 * `synthetic_reason` (`system_reminder`, `task_completed`) and is dropped, and
 * each session opens with a user record that is the CLI's environment dump in a
 * `<user_info>` tag and marks itself no other way. An assistant record's content
 * is a string, and the empty string when the reply was only tool calls.
 */

/** Root of the Grok CLI's sessions. */
const grokRoot = (home) => join(home, '.grok', 'sessions')

/**
 * Every Grok session, newest first by when its history was last written.
 * @param home - the home directory to read under.
 * @returns the candidates, newest first.
 */
function grokFiles(home) {
	const found = []
	const root = grokRoot(home)
	for (const project of entries(root)) {
		const directory = join(root, project)
		if (!isDir(directory)) continue
		for (const id of entries(directory)) {
			const at = join(directory, id, 'chat_history.jsonl')
			if (!isFile(at)) continue
			found.push({ id, at, summary: join(directory, id, 'summary.json'), project, updatedAt: mtime(at) })
		}
	}
	return found.sort((left, right) => right.updatedAt - left.updatedAt)
}

/**
 * The project directory a Grok session's folder names: its working directory,
 * URL-encoded. A name that does not decode is a folder this reader did not
 * expect, and says nothing.
 * @param project - the folder name.
 * @returns the directory, or the empty string.
 */
function grokProject(project) {
	try {
		const decoded = decodeURIComponent(project)
		return decoded.startsWith('/') ? decoded : ''
	} catch {
		return ''
	}
}

/**
 * One Grok session as a conversation.
 * @param candidate - the session as `grokFiles` found it.
 * @returns the messages, the title the CLI gave it, the model, and where it ran.
 */
function readGrokSession(candidate) {
	const summary = readJson(candidate.summary)
	const messages = []
	for (const record of jsonLines(readLog(candidate.at))) {
		if (record.type === 'user') {
			if (record.synthetic_reason !== undefined && record.synthetic_reason !== null) continue
			// The reader's words arrive in a `<user_query>` tag, the Cursor CLI's
			// own spelling, which the newer Grok builds took over.
			const text = tidy(unwrapUserQuery(blockText(record.content, ['text'])))
			if (text === '' || injected(text)) continue
			messages.push({ role: 'user', text, time: 0 })
			continue
		}
		if (record.type !== 'assistant') continue
		const text = tidy(contentText(record.content))
		if (text === '' || injected(text)) continue
		messages.push({ role: 'assistant', text, time: 0 })
	}
	const recorded = typeof summary?.generated_title === 'string' && summary.generated_title !== ''
		? summary.generated_title
		: summary?.session_summary
	const cwd = typeof summary?.info?.cwd === 'string' && summary.info.cwd !== '' ? summary.info.cwd : grokProject(candidate.project)
	return {
		messages,
		title: typeof recorded === 'string' ? recorded : '',
		cwd,
		model: typeof summary?.current_model_id === 'string' ? summary.current_model_id : '',
		updatedAt: epoch(summary?.last_active_at) || epoch(summary?.updated_at) || candidate.updatedAt,
	}
}

/* ------------------------------------------------------------------ cline */

/**
 * Cline is an editor extension, so its sessions live in the editor's own
 * storage rather than under a dot-directory: one `tasks/<id>/` folder per task
 * in the extension's global storage, for every editor it is installed in, and a
 * `state/taskHistory.json` beside them that names each task and says where it
 * ran.
 *
 * Each task keeps two logs. `api_conversation_history.json` is what the model
 * was sent — the reader's words inside `<task>` and `<feedback>` tags, the
 * editor's state in `<environment_details>`, tool calls as XML in the text —
 * and `ui_messages.json` is what the panel showed, one record per bubble. The
 * second is the one with words in it, so it is the one read:
 *
 *   - the task itself is the first bubble, `say: "task"` in newer builds and a
 *     plain `say: "text"` in older ones, and `say: "user_feedback"` is every
 *     later thing the reader typed;
 *   - an answer is `say: "completion_result"`, `ask: "followup"` (a question
 *     back) or `ask: "plan_mode_respond"` — the last two may carry a JSON body
 *     whose words are its `question` or `response`;
 *   - every other `say: "text"` is the agent narrating its work between tool
 *     calls, which is its reasoning and is dropped — except the last of them in
 *     a turn that never reached an answer, which is the only reply that turn
 *     has;
 *   - a `partial` bubble is a frame of one still streaming, and is skipped.
 */

/** The extension's id, which names its storage folder in every editor. */
const CLINE_EXTENSION = 'saoudrizwan.claude-dev'

/** The editors whose storage is looked in, by the folder each one keeps. */
const CLINE_EDITORS = ['Code', 'Code - Insiders', 'Cursor', 'Windsurf', 'VSCodium', 'Trae']

/**
 * Where an application keeps its user data on this platform, under a home.
 * @param home - the home directory to read under.
 * @returns the directory that holds one folder per application.
 */
function appData(home) {
	if (process.platform === 'darwin') return join(home, 'Library', 'Application Support')
	if (process.platform === 'win32') return join(home, 'AppData', 'Roaming')
	return join(home, '.config')
}

/**
 * Every editor storage Cline has written to.
 * @param home - the home directory to read under.
 * @returns the storage roots that exist.
 */
function clineRoots(home) {
	return CLINE_EDITORS
		.map((editor) => join(appData(home), editor, 'User', 'globalStorage', CLINE_EXTENSION))
		.filter((root) => isDir(join(root, 'tasks')))
}

/**
 * Every Cline task, newest first. A task the history names is dated and titled
 * by it; a task it has forgotten is still a folder, dated by its log. An id two
 * editors share is the first editor's.
 * @param home - the home directory to read under.
 * @returns the candidates, newest first.
 */
function clineTasks(home) {
	const found = []
	const seen = new Set()
	for (const root of clineRoots(home)) {
		const history = readJson(join(root, 'state', 'taskHistory.json'))
		const named = new Map((Array.isArray(history) ? history : [])
			.filter((item) => item !== null && typeof item === 'object' && typeof item.id === 'string')
			.map((item) => [item.id, item]))
		for (const id of entries(join(root, 'tasks'))) {
			const at = join(root, 'tasks', id, 'ui_messages.json')
			if (seen.has(id) || !isFile(at)) continue
			seen.add(id)
			const item = named.get(id)
			const cwd = typeof item?.cwdOnTaskInitialization === 'string' && item.cwdOnTaskInitialization !== ''
				? item.cwdOnTaskInitialization
				: typeof item?.shadowGitConfigWorkTree === 'string' ? item.shadowGitConfigWorkTree : ''
			found.push({ id, at, updatedAt: epoch(item?.ts) || mtime(at), title: typeof item?.task === 'string' ? item.task : '', cwd })
		}
	}
	return found.sort((left, right) => right.updatedAt - left.updatedAt)
}

/**
 * The words of a bubble whose body may be JSON: a question back carries
 * `{ question, options }` and a plan reply `{ response, options }` in newer
 * builds, and plain text in older ones.
 * @param text - the bubble's text.
 * @param field - the field that holds the words when the body is JSON.
 * @returns the words.
 */
function clineWords(text, field) {
	if (typeof text !== 'string') return ''
	const trimmed = text.trim()
	if (!trimmed.startsWith('{')) return text
	try {
		const parsed = JSON.parse(trimmed)
		return typeof parsed?.[field] === 'string' ? parsed[field] : text
	} catch {
		return text
	}
}

/**
 * One Cline task as a conversation.
 * @param at - the task's `ui_messages.json`.
 * @returns the messages.
 */
function readClineTask(at) {
	const bubbles = readJson(at)
	const messages = []
	/** The agent's last narration since the reader last spoke, for a turn that never answered. */
	let pending = null
	let answered = false
	let opened = false
	const speak = (role, text, time) => {
		const tidied = tidy(text)
		if (tidied === '' || injected(tidied)) return false
		messages.push({ role, text: tidied, time })
		return true
	}
	/** The reader speaks: a turn that ended without an answer keeps its last words. */
	const close = () => {
		if (!answered && pending !== null) speak('assistant', pending.text, pending.time)
		pending = null
		answered = false
	}
	for (const bubble of Array.isArray(bubbles) ? bubbles : []) {
		if (bubble === null || typeof bubble !== 'object' || bubble.partial === true) continue
		const kind = bubble.type === 'say' ? bubble.say : bubble.type === 'ask' ? bubble.ask : undefined
		const time = epoch(bubble.ts)
		if (kind === 'task' || (kind === 'text' && !opened)) {
			opened = true
			close()
			speak('user', bubble.text, time)
			continue
		}
		opened = true
		if (kind === 'user_feedback') {
			close()
			speak('user', bubble.text, time)
			continue
		}
		if (kind === 'completion_result' || kind === 'followup' || kind === 'plan_mode_respond' || kind === 'plan_mode_response') {
			const field = kind === 'followup' ? 'question' : 'response'
			if (speak('assistant', clineWords(bubble.text, field), time)) {
				answered = true
				pending = null
			}
			continue
		}
		if (kind === 'text' && typeof bubble.text === 'string' && bubble.text.trim() !== '') pending = { text: bubble.text, time }
	}
	close()
	return { messages }
}

/* -------------------------------------------------------------------- pi */

/**
 * The `pi` coding agent keeps one JSON-lines conversation per session under a
 * directory named for the project, and it is the one tree here that is both
 * *flat* and *shared*: every session of a project lies in the same directory,
 * and the directory name is the project's path with each `/` and `.` turned
 * into a dash, wrapped in `--`. The session's own header record carries the
 * real `cwd`, so the slug is never resolved — it only has to be listed.
 *
 * The agent draws its base prompt in the *same* log as the conversation, as a
 * `system` message, and it appends whole re-statement logs after a compaction.
 * Both are dropped the way every reader here drops another harness's context:
 * they name another agent's rules and another agent's tools.
 *
 * What a reader has to know, learned from the corpus rather than a spec:
 *
 *   - one assistant *step* is one record, and a step that only called tools has
 *     no words at all — 12,000 of the corpus's 15,000 assistant records are
 *     exactly that — so the reply to a turn is the text of the records between
 *     two user records, joined;
 *   - `thinking` blocks are the model's reasoning and `toolCall` blocks are
 *     another harness's tools, and neither is a message;
 *   - an assistant record that failed carries `errorMessage` and usually no
 *     content (`stopReason: "error"`), which is a turn that never answered and
 *     is dropped rather than imported as an empty reply;
 *   - the CLI appends a `compaction` record that *summarises* the conversation
 *     up to that point, and users type `[compacted context]`-shaped turns of
 *     their own, so the marker is matched as a whole line rather than as text
 *     that may appear inside a real message.
 */

/** Root of the pi sessions. */
const piRoot = (home) => join(home, '.pi', 'agent', 'sessions')

/** One pi session file: `<ISO stamp with dashes>_<uuid>.jsonl`. */
const PI_FILE = /^(\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z)_([0-9a-f-]{36})\.jsonl$/

/**
 * Every pi session, newest first by the stamp in its file name — which is when
 * the session started, and is enough to page a listing without opening one.
 * @param home - the home directory to read under.
 * @returns the candidates, newest first.
 */
function piFiles(home) {
	const found = []
	const root = piRoot(home)
	for (const project of entries(root)) {
		const directory = join(root, project)
		if (!isDir(directory)) continue
		for (const name of entries(directory)) {
			const stamp = PI_FILE.exec(name)
			if (stamp === null) continue
			const at = join(directory, name)
			if (!isFile(at)) continue
			found.push({ id: stamp[2], at, project, startedAt: epoch(stamp[1].replace(/-/g, (dash, at) => (at >= 10 ? ':' : dash))), updatedAt: mtime(at) })
		}
	}
	return found.sort((left, right) => right.startedAt - left.startedAt || right.updatedAt - left.updatedAt)
}

/**
 * One pi session as a conversation.
 *
 * The records are read in two passes' worth of state rather than as a stream of
 * messages, because what a turn *said* is scattered over the steps it took to
 * say it: the words of the assistant records between one user record and the
 * next are the answer to it.
 *
 * @param at - the session's path.
 * @returns the messages, the model it last ran on, and where it ran.
 */
function readPiSession(at) {
	const messages = []
	let cwd = ''
	let model = ''
	let startedAt = 0
	/** The assistant's words since the last user turn, and when it first spoke. */
	let reply = []
	let repliedAt = 0
	/** Close the answer in progress, if it has any words. */
	const flush = () => {
		const text = tidy(reply.join('\n'))
		if (text !== '') messages.push({ role: 'assistant', text, time: repliedAt })
		reply = []
		repliedAt = 0
	}
	for (const record of jsonLines(readLog(at))) {
		const time = epoch(record.timestamp)
		if (record.type === 'session') {
			if (typeof record.cwd === 'string' && record.cwd !== '') cwd = record.cwd
			if (typeof record.timestamp === 'string') startedAt = epoch(record.timestamp)
			continue
		}
		if (record.type === 'model_change') {
			if (typeof record.modelId === 'string' && record.modelId !== '') model = record.modelId
			continue
		}
		// A compaction record is the CLI's own summary of the conversation so
		// far: it is another agent's context, not a turn anyone took.
		if (record.type === 'compaction') continue
		if (record.type !== 'message') continue
		const message = record.message
		if (message === null || typeof message !== 'object') continue
		if (typeof message.model === 'string' && message.model !== '') model = message.model
		if (message.role === 'user') {
			flush()
			const text = tidy(blockText(message.content))
			if (text === '' || injected(text) || compactedTurn(text)) continue
			messages.push({ role: 'user', text, time })
			continue
		}
		if (message.role !== 'assistant') continue
		const text = tidy(blockText(message.content))
		if (text === '' || injected(text)) continue
		reply.push(text)
		repliedAt = repliedAt || time
	}
	flush()
	return { messages, cwd, model, updatedAt: mtime(at), startedAt }
}

/**
 * Whether a user turn is the marker an agent writes in place of the history it
 * compacted away, rather than something a person typed. The marker stands alone
 * on its line in the corpus; a message that merely mentions it does not.
 * @param text - the message's text.
 * @returns true when the whole text is such a marker.
 */
function compactedTurn(text) {
	return /^\[(?:compacted context|compacted conversation|context compacted)\]$/i.test(text.trim())
}

/* --------------------------------------------------------------- purifier */

/**
 * The `purifier` coding agent — this bundle's own sibling — keeps one JSON
 * document per session in a flat directory, and the document is a *log of
 * queries* rather than of messages: each query is one thing the reader asked,
 * with the report the agent wrote back and every tool call it made in between.
 *
 * Three things about that shape decide the reader:
 *
 *   - the words of a turn are `input` and `report`, and the tool calls beside
 *     them are another harness's tools with another harness's ids, so they are
 *     dropped — the same rule as everywhere else in this file;
 *   - when a session runs out of context the app **rewrites the file** and
 *     prepends a summary-shaped query whose `input` is exactly
 *     `[compacted context]`; the older queries are gone. 159 sessions in the
 *     corpus carry one, and importing it would tell this harness that the user
 *     once asked it to compact something;
 *   - queries are written in the order they finish, and a resumed session can
 *     finish an older query after a newer one, so the document order is the
 *     conversation's order and the recorded timestamps are the times.
 *
 * Unlike every other reader here, the session's metadata — its own id, its
 * directory, its title and its model — is a sibling of the queries rather than
 * something a rewrite may drop, so nothing else has to be looked for.
 */

/** Root of the purifier sessions. */
const purifierRoot = (home) => join(home, '.purifier', 'sessions')

/**
 * Every purifier session, newest first. A file is a session when it is named
 * for one and carries the document's own fields; anything else in the
 * directory — the search index beside them, a backup — is not.
 * @param home - the home directory to read under.
 * @returns the candidates, newest first.
 */
function purifierSessions(home) {
	const found = []
	const root = purifierRoot(home)
	for (const name of entries(root)) {
		if (!name.endsWith('.json')) continue
		const at = join(root, name)
		const document = readJson(at)
		const id = typeof document?.session_id === 'string' ? document.session_id : ''
		if (id === '' || !Array.isArray(document.queries)) continue
		found.push({
			id,
			at,
			document,
			updatedAt: epoch(document.updated_at) || mtime(at),
			cwd: typeof document.workspace === 'string'
				? document.workspace
				: typeof document.workspace?.cwd === 'string' ? document.workspace.cwd : '',
			title: typeof document.title === 'string' ? document.title : '',
			model: typeof document.model === 'string' ? document.model : '',
		})
	}
	return found.sort((left, right) => right.updatedAt - left.updatedAt)
}

/**
 * One purifier session as a conversation: every query that is a real turn, its
 * question and its report, with the queries that carry no report at all — the
 * ones the app itself appended — left out.
 * @param document - the parsed session document.
 * @returns the messages.
 */
function readPurifierSession(document) {
	const messages = []
	for (const query of Array.isArray(document?.queries) ? document.queries : []) {
		const time = epoch(query?.timestamp)
		const asked = tidy(typeof query?.input === 'string' ? query.input : '')
		// The rewritten-history query is the app talking about itself, and its
		// report is the summary of everything the rewrite dropped: neither is a
		// turn, so the pair goes together.
		if (compactedTurn(asked)) continue
		if (asked !== '' && !injected(asked)) messages.push({ role: 'user', text: asked, time })
		const answer = tidy(typeof query?.report === 'string' ? query.report : '')
		if (answer !== '' && !injected(answer)) messages.push({ role: 'assistant', text: answer, time })
	}
	return { messages }
}

/* ------------------------------------------------------------------ cindy */

/**
 * Cindy is an application rather than a CLI, and it keeps its conversations in
 * SQLite: `cindy-*.db` under the user-data directory its build owns, one
 * database per signed-in account and a local one beside them, with a `sessions`
 * row per task and a `messages` row per thing that happened in it.
 *
 * Most of what the store records is not a conversation, and the corpus says
 * which parts:
 *
 *   - `thinking`, `tool_use` and `tool_result` are the model's reasoning and the
 *     app's tools, dropped by the same rule as every other reader here;
 *   - `ask_user` is the question card the app draws, and the user's answer is
 *     stored as the matching tool result rather than as a turn, so the exchange
 *     is a tool call and goes with them;
 *   - `agent_switch`, `error`, `context_rebuild` and `message_tombstone` are the
 *     app talking about the session rather than turns in it;
 *   - a message whose `rewind_at` is set was taken back — the app reads its own
 *     history with `rewind_at is null` — and a message at or before the session's
 *     `cleared_at` belongs to the conversation the user cleared away;
 *   - a user turn carrying `agent_meta.autoResume` or opening with
 *     `[UI_ACTION_TRIGGER]` is the app resuming itself, not the user asking.
 *
 * A user turn's `content` is a JSON object holding the words in `text` in the
 * builds this corpus came from; older ones stored a bare JSON string or an
 * array of strings, and the composer leaves a marker line where a turn quoted
 * something. All of those are read. An assistant turn is the words as written.
 */

/** The user-data folders Cindy's builds use, the region and channel deciding. */
const CINDY_APPS = ['CindyGlobal', 'Cindy', 'CindyDev']

/** The line the composer leaves where a turn quoted something. */
const CINDY_QUOTE = '> <!-- cindy-composer-quote -->'

/**
 * The directories Cindy's builds keep their data in, when they exist.
 * @param home - the home directory to read under.
 * @returns the directories.
 */
function cindyRoots(home) {
	return CINDY_APPS
		.map((name) => join(appData(home), name))
		.filter((root) => isDir(root))
}

/**
 * Every database Cindy has written, in every build's directory. A backup is a
 * `.bak…` sibling rather than a `.db`, and the app's lock files never carry the
 * prefix, so the name is the whole filter.
 * @param home - the home directory to read under.
 * @returns the database paths.
 */
function cindyDatabases(home) {
	const found = []
	for (const root of cindyRoots(home)) {
		for (const name of entries(root)) {
			if (!/^cindy-.*\.db$/.test(name)) continue
			const at = join(root, name)
			if (isFile(at)) found.push(at)
		}
	}
	return found
}

/**
 * The directory the panel names as the one Cindy keeps its sessions in: the
 * one a database was found in, or where the global build would keep it.
 * @param home - the home directory to read under.
 * @returns the directory.
 */
function cindyRoot(home) {
	const at = cindyDatabases(home)[0]
	if (at !== undefined) return dirname(at)
	return cindyRoots(home)[0] ?? join(appData(home), CINDY_APPS[0])
}

/**
 * One Cindy database, opened read-only, or null when this Node has no SQLite or
 * the file is not one. The app may be running, and its writer's lock is not
 * this reader's to take.
 * @param at - the database path.
 * @returns the handle, or null.
 */
function openCindy(at) {
	try {
		const { DatabaseSync } = require('node:sqlite')
		return new DatabaseSync(at, { readOnly: true })
	} catch {
		return null
	}
}

/**
 * How many messages each session holds, by the roles and removal rules the
 * reader applies to the conversation itself: the two speaking roles, nothing
 * taken back, nothing from before the session was cleared, and nothing the app
 * wrote to resume itself. A database whose schema predates one of those columns
 * answers with the count it can still take, and one this build cannot query at
 * all answers with none: a store that changed shape is a listing without those
 * rows rather than a reader that throws.
 * @param database - the open database.
 * @returns the counts, by session id.
 */
function cindyCounts(database) {
	const counts = new Map()
	try {
		const rows = database.prepare(
			'select m.session_id as id, count(*) as found from messages m'
			+ ' join sessions s on s.id = m.session_id'
			+ " where m.role in ('user', 'assistant') and m.rewind_at is null"
			+ ' and (s.cleared_at is null or m.created_at > s.cleared_at)'
			+ ' and (m.agent_meta is null or case when json_valid(m.agent_meta)'
			+ " then json_extract(m.agent_meta, '$.autoResume') end is not 1)"
			+ ' group by m.session_id',
		).all()
		for (const row of rows) counts.set(row.id, Number(row.found))
		return counts
	} catch {
		// A build without one of those columns: take what it has.
	}
	try {
		const rows = database.prepare(
			"select session_id as id, count(*) as found from messages where role in ('user', 'assistant') group by session_id",
		).all()
		for (const row of rows) counts.set(row.id, Number(row.found))
	} catch {
		// A database this build cannot query contributes no sessions.
	}
	return counts
}

/**
 * Every Cindy session that holds a conversation, newest first. A session with
 * nothing in it — the app creates the row the moment a task opens — is not
 * something to import, and a hidden or deleted one is not something to offer.
 * The same task can stand in more than one database after an account or a build
 * changed, and the copy whose clock is later is the one the reader keeps.
 * @param home - the home directory to read under.
 * @returns the candidates, newest first.
 */
function cindySessions(home) {
	const found = new Map()
	for (const at of cindyDatabases(home)) {
		const database = openCindy(at)
		if (database === null) continue
		try {
			const counts = cindyCounts(database)
			for (const row of database.prepare('select * from sessions order by updated_at desc').all()) {
				if (typeof row.id !== 'string' || row.id === '') continue
				if (row.status === 'deleted') continue
				if (row.hidden_at !== null && row.hidden_at !== undefined) continue
				const messages = counts.get(row.id) ?? 0
				if (messages === 0) continue
				const updatedAt = epoch(row.updated_at) || mtime(at)
				const previous = found.get(row.id)
				if (previous !== undefined && previous.updatedAt >= updatedAt) continue
				// The app's placeholder for a task it has not named: the first
				// question is a better name for an import than those words.
				const title = typeof row.title === 'string' && row.title !== 'New CCS' ? row.title : ''
				found.set(row.id, {
					id: row.id,
					at,
					updatedAt,
					messages,
					title,
					cwd: typeof row.working_dir === 'string' ? row.working_dir : '',
					model: typeof row.model === 'string' ? row.model : '',
					clearedAt: typeof row.cleared_at === 'number' ? row.cleared_at : null,
				})
			}
		} catch {
			// A database that does not have these tables is one this reader does
			// not know; the other databases are still read.
		} finally {
			try {
				database.close()
			} catch {
				// A close that fails changes nothing about the rows already read.
			}
		}
	}
	return [...found.values()].sort((left, right) => right.updatedAt - left.updatedAt)
}

/**
 * Whether the app wrote a user turn to resume itself. The marker lives in the
 * record's `agent_meta`, which the app writes as a JSON object.
 * @param meta - the recorded metadata.
 * @returns true when the turn is the app's own.
 */
function autoResumed(meta) {
	if (typeof meta !== 'string' || meta === '') return false
	try {
		const parsed = JSON.parse(meta)
		return parsed !== null && typeof parsed === 'object' && parsed.autoResume === true
	} catch {
		return false
	}
}

/**
 * The words of one message, from the spellings the corpus holds: a JSON object
 * with `text` (the current user turn), a bare JSON string (an older one), an
 * array of strings (older still), or the text itself. The composer's quote
 * marker is a line rather than a character, so it is dropped by line.
 * @param role - the message's role.
 * @param content - the stored content.
 * @returns the words.
 */
function cindyText(role, content) {
	if (typeof content !== 'string' || content === '') return ''
	// The marker is the composer's, and it is a line rather than a character.
	const plain = (text) => text.split('\n').filter((line) => line.trimStart() !== CINDY_QUOTE).join('\n')
	try {
		const parsed = JSON.parse(content)
		if (typeof parsed === 'string') return plain(parsed)
		if (role === 'user') {
			const held = parsed !== null
				&& typeof parsed === 'object'
				&& !Array.isArray(parsed)
				&& typeof parsed.text === 'string'
			if (held) return plain(parsed.text)
			if (Array.isArray(parsed)) return plain(contentText(parsed))
			return ''
		}
		return plain(content)
	} catch {
		return plain(content)
	}
}

/**
 * One session's conversation, read out of the database its listing named.
 * @param database - the open database.
 * @param candidate - the session as `cindySessions` found it.
 * @returns the messages.
 */
function cindyMessages(database, candidate) {
	const messages = []
	const rows = database
		.prepare('select * from messages where session_id = ? order by created_at, rowid')
		.all(candidate.id)
	for (const message of rows) {
		if (message.role !== 'user' && message.role !== 'assistant') continue
		if (message.rewind_at !== null && message.rewind_at !== undefined) continue
		if (message.role === 'user' && autoResumed(message.agent_meta)) continue
		const time = epoch(message.created_at)
		if (candidate.clearedAt !== null && time !== 0 && time <= candidate.clearedAt) continue
		const text = tidy(cindyText(message.role, message.content))
		if (text === '' || injected(text)) continue
		messages.push({ role: message.role, text, time })
	}
	return messages
}

/**
 * One Cindy session as a conversation, matched against the sessions this reader
 * enumerated: an id that names nothing it offers is no session.
 * @param home - the home directory to read under.
 * @param id - the session id the browser asked for.
 * @returns the conversation, or null.
 */
function readCindySession(home, id) {
	const candidate = cindySessions(home).find((entry) => entry.id === id)
	if (candidate === undefined) return null
	const database = openCindy(candidate.at)
	if (database === null) return null
	try {
		return {
			messages: cindyMessages(database, candidate),
			title: candidate.title,
			cwd: candidate.cwd,
			model: candidate.model,
			updatedAt: candidate.updatedAt,
		}
	} finally {
		try {
			database.close()
		} catch {
			// The conversation is already read.
		}
	}
}

/* ------------------------------------------------------------ the registry */

/**
 * Every reader, as one table. Each entry answers where its agent keeps its
 * sessions and the two questions the route asks, and one shared pager turns
 * whatever a listing read into the rows the panel draws — so the shape of a
 * session is decided once rather than per agent.
 *
 * @param options - the home to read under, and how many sessions a page holds.
 * @returns the readers, in the order the panel offers them.
 */
export function createImporters(options = {}) {
	const home = options.home ?? homedir()
	const limit = Math.max(1, Math.min(options.limit ?? LIST_LIMIT, 100))

	/**
	 * One session row, as the panel sees it. `messages` is a count: a listing
	 * carries twenty-five rows and the words are read again — for the one that
	 * is imported — so nothing here holds a conversation.
	 * @param agent - the reader's id.
	 * @param found - what the reader learned about the session.
	 * @returns the row.
	 */
	const row = (agent, found) => {
		return {
			agent,
			id: found.id,
			title: importTitle(found) || found.id.slice(0, 12),
			cwd: typeof found.cwd === 'string' && isDir(found.cwd) ? found.cwd : null,
			model: typeof found.model === 'string' ? found.model : '',
			updatedAt: Number(found.updatedAt ?? 0),
			messages: Array.isArray(found.messages) ? found.messages.length : Number(found.messages ?? 0),
		}
	}

	/**
	 * One agent's page: its newest sessions, read one by one so that a single
	 * unreadable file is a row missing rather than an empty panel, and counted
	 * against everything the reader found rather than against the page.
	 * @param agent - the reader's id.
	 * @param candidates - every session found, newest first.
	 * @param read - how to read one of them.
	 * @returns the page, and how much was found.
	 */
	const page = (agent, candidates, read) => {
		const sessions = []
		for (const candidate of candidates.slice(0, limit)) {
			try {
				sessions.push(row(agent, { ...candidate, ...read(candidate) }))
			} catch {
				// A session this build cannot read is one row fewer, and the count
				// below still says how many are there.
			}
		}
		return { found: candidates.length, sessions }
	}

	/**
	 * Read one conversation by id, from the candidates the reader enumerated.
	 * @param agent - the reader's id.
	 * @param candidates - every session found.
	 * @param id - the session id the browser asked for.
	 * @param read - how to read the candidate.
	 * @returns the conversation, or null when no session has that id.
	 */
	const one = (agent, candidates, id, read) => {
		const found = candidates.find((candidate) => candidate.id === id)
		if (found === undefined) return null
		return { agent, id, ...found, ...read(found) }
	}

	return [
		{
			id: 'claude-code',
			label: 'Claude Code',
			root: claudeRoot(home),
			list: () => page('claude-code', claudeFiles(home), (candidate) => readClaudeTranscript(candidate.at)),
			read: (id) => one('claude-code', claudeFiles(home), id, (candidate) => readClaudeTranscript(candidate.at)),
		},
		{
			id: 'codex',
			label: 'Codex',
			root: codexRoot(home),
			list: () => {
				const rows = codexThreads(home, 1000)
				if (rows !== null) {
					// The index carries everything the panel draws except how many
					// messages a session has, which only the rollout knows and which
					// reading a thousand compressed logs would cost more than it is
					// worth: the count arrives when the session is imported.
					return {
						found: rows.length,
						sessions: rows.slice(0, limit).map((row) => ({
							agent: 'codex',
							id: String(row.id),
							title: titleOf(String(row.name ?? row.title ?? '')) || String(row.id).slice(0, 12),
							cwd: typeof row.cwd === 'string' && isDir(row.cwd) ? row.cwd : null,
							model: String(row.model ?? ''),
							updatedAt: Number(row.recency_at_ms ?? row.updated_at_ms ?? 0),
							messages: 0,
						})),
					}
				}
				return page('codex', codexFiles(home), (candidate) => {
					const rollout = readCodexRollout(candidate.at)
					return { ...rollout, title: firstAsk(rollout.messages) }
				})
			},
			read: (id) => {
				const rows = codexThreads(home, 4000)
				const indexed = rows?.find((candidate) => String(candidate.id) === id)
				if (indexed !== undefined && isFile(String(indexed.rollout_path))) {
					const rollout = readCodexRollout(String(indexed.rollout_path))
					return {
						agent: 'codex',
						id,
						at: String(indexed.rollout_path),
						...rollout,
						cwd: rollout.cwd || String(indexed.cwd ?? ''),
						model: rollout.model || String(indexed.model ?? ''),
						title: String(indexed.name ?? indexed.title ?? ''),
					}
				}
				return one('codex', codexFiles(home), id, (candidate) => readCodexRollout(candidate.at))
			},
		},
		{
			id: 'gemini',
			label: 'Gemini CLI',
			root: geminiRoot(home),
			list: () => page('gemini', geminiFiles(home), (candidate) => readGeminiSession(candidate.at)),
			read: (id) => one('gemini', geminiFiles(home), id, (candidate) => readGeminiSession(candidate.at)),
		},
		{
			id: 'opencode',
			label: 'OpenCode',
			root: opencodeRoot(home),
			list: () => page('opencode', opencodeSessions(home), (candidate) => readOpencodeSession(home, candidate.id)),
			read: (id) => one('opencode', opencodeSessions(home), id, (candidate) => readOpencodeSession(home, candidate.id)),
		},
		{
			id: 'cursor-agent',
			label: 'Cursor CLI',
			root: cursorRoot(home),
			list: () => page('cursor-agent', cursorFiles(home), (candidate) => ({
				...readCursorTranscript(candidate.at),
				cwd: slugDirectory(candidate.project),
			})),
			read: (id) => one('cursor-agent', cursorFiles(home), id, (candidate) => ({
				...readCursorTranscript(candidate.at),
				cwd: slugDirectory(candidate.project),
			})),
		},
		{
			id: 'factory',
			label: 'Factory Droid',
			root: factoryRoot(home),
			list: () => page('factory', factoryFiles(home), (candidate) => readFactorySession(candidate.at)),
			read: (id) => one('factory', factoryFiles(home), id, (candidate) => readFactorySession(candidate.at)),
		},
		{
			id: 'grok',
			label: 'Grok CLI',
			root: grokRoot(home),
			list: () => page('grok', grokFiles(home), (candidate) => readGrokSession(candidate)),
			read: (id) => one('grok', grokFiles(home), id, (candidate) => readGrokSession(candidate)),
		},
		{
			id: 'cline',
			label: 'Cline',
			root: clineRoots(home)[0] ?? join(appData(home), 'Code', 'User', 'globalStorage', CLINE_EXTENSION),
			list: () => page('cline', clineTasks(home), (candidate) => readClineTask(candidate.at)),
			read: (id) => one('cline', clineTasks(home), id, (candidate) => readClineTask(candidate.at)),
		},
		{
			id: 'deepseek-cli',
			label: 'DeepSeek CLI',
			root: deepseekRoot(home),
			list: () => page('deepseek-cli', deepseekFiles(home), (candidate) => readDeepseekSession(candidate.document)),
			read: (id) => one('deepseek-cli', deepseekFiles(home), id, (candidate) => readDeepseekSession(candidate.document)),
		},
		{
			id: 'pi',
			label: 'pi',
			root: piRoot(home),
			list: () => page('pi', piFiles(home), (candidate) => readPiSession(candidate.at)),
			read: (id) => one('pi', piFiles(home), id, (candidate) => readPiSession(candidate.at)),
		},
		{
			id: 'cindy',
			label: 'Cindy',
			root: cindyRoot(home),
			list: () => page('cindy', cindySessions(home), (candidate) => ({ messages: candidate.messages })),
			read: (id) => readCindySession(home, id),
		},
		{
			id: 'purifier',
			label: 'Purifier',
			root: purifierRoot(home),
			list: () => page('purifier', purifierSessions(home), (candidate) => readPurifierSession(candidate.document)),
			read: (id) => one('purifier', purifierSessions(home), id, (candidate) => readPurifierSession(candidate.document)),
		},
	]
}

/**
 * The messages one session carries into an import, trimmed at the knob's
 * ceiling and never beyond this module's own.
 * @param messages - the conversation.
 * @param max - the caller's ceiling.
 * @returns the messages to import.
 */
export function takeMessages(messages, max) {
	const asked = Number.isFinite(max) ? Math.floor(max) : MAX_MESSAGES
	const ceiling = Math.max(1, Math.min(asked, MAX_MESSAGES))
	return kept(messages).slice(-ceiling)
}

export { MAX_MESSAGES, LIST_LIMIT }
