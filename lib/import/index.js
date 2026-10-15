/**
 * Purifier — the import surface.
 *
 * Two calls, and one of them is a read. `listSources` answers what other
 * agents on this machine have to offer — one row per session, newest first,
 * with the metadata the panel draws and no conversation at all — and
 * `importSession` turns one of those rows into a DSH Session through the
 * persistence seam. Both are thin on purpose: the formats live in
 * `./readers.js`, the log is written in `./session.js`, and what is left here
 * is the mapping between the two and the rules about what may be asked for.
 *
 * An import is asked for by *id*, never by path. The id is matched against the
 * sessions the reader itself enumerated, so the browser can name a session and
 * cannot name a file: there is no string it can send that makes this module
 * read something the agent in question does not already list.
 */

import { statSync } from 'node:fs'

import { createImporters, importTitle, takeMessages } from './readers.js'
import { createImportedSession } from './session.js'

/**
 * Whether a path names a directory that is really there, without throwing when
 * it is not. The one thing an import accepts from the browser is the project to
 * file the new session under, and a directory that does not exist is not a
 * project: the source's own directory is the answer then, and the shell lists
 * the session the way it lists any session it cannot place.
 * @param at - the path a request named.
 * @returns true when a directory stands there.
 */
function isDirectory(at) {
	try {
		return statSync(at).isDirectory()
	} catch {
		return false
	}
}

/** How many sessions one agent offers in a listing. */
const PAGE = 25

/**
 * The readers, built once per call rather than once per process: a listing is
 * the moment the machine is asked what it has, and an agent installed while
 * this page is open should appear on the next scan.
 * @param options - where to read, and how many rows a page holds.
 * @returns the readers.
 */
function readers(options) {
	return createImporters({ home: options.home, limit: options.limit ?? PAGE })
}

/**
 * What the other agents on this machine have, as the panel's own menu.
 *
 * Only agents that keep sessions *here* are listed as available, and an agent
 * whose directory is missing is still answered — with `available: false` and no
 * rows — because "not installed" is a fact the panel should be able to say
 * rather than a silence.
 *
 * @param options - where to read, and how many rows a page holds.
 * @returns one entry per known agent.
 */
export function listSources(options = {}) {
	const agents = []
	for (const reader of readers(options)) {
		try {
			const page = reader.list()
			agents.push({
				id: reader.id,
				label: reader.label,
				root: reader.root,
				available: page.sessions.length > 0 || page.found > 0,
				found: page.found,
				sessions: page.sessions,
			})
		} catch (error) {
			// One agent's directory being unreadable is that agent's answer, not
			// the whole panel's: the others are still listed.
			agents.push({
				id: reader.id,
				label: reader.label,
				root: reader.root,
				available: false,
				found: 0,
				sessions: [],
				error: explain(error),
			})
		}
	}
	return { ok: true, agents }
}

/**
 * One source session, read into this harness's log.
 *
 * The directory the imported session is filed under is the caller's choice when
 * it names one — the panel offers the projects this profile already keeps — and
 * otherwise the directory the source agent recorded, when it is still there.
 * Nothing is invented: a session whose project is gone imports unfiled, and the
 * shell lists it the way it lists any session it cannot place.
 *
 * @param ctx - the host plugin context.
 * @param request - the accepted request: `agent`, `id`, and optionally
 *   `project` and `maxMessages`.
 * @param options - where to read, and the ceiling on the conversation.
 * @returns the written session, or the reason it was not written.
 */
export async function importSession(ctx, request, options = {}) {
	const reader = readers(options).find((candidate) => candidate.id === request.agent)
	if (reader === undefined) return { ok: false, reason: 'unknown-agent' }
	let found
	try {
		found = reader.read(request.id)
	} catch (error) {
		return { ok: false, reason: `read: ${explain(error)}` }
	}
	if (found === null || found === undefined) return { ok: false, reason: 'unknown-session' }
	const messages = takeMessages(found.messages, request.maxMessages ?? options.maxMessages)
	if (messages.length === 0) return { ok: false, reason: 'no-messages' }
	const asked = typeof request.project === 'string' && request.project !== '' && isDirectory(request.project) ? request.project : null
	const cwd = asked ?? found.cwd
	const provider = typeof options.provider === 'string' && options.provider !== '' ? options.provider : undefined
	const model = typeof options.model === 'string' && options.model !== '' ? options.model : found.model
	return createImportedSession(ctx, {
		messages,
		title: importTitle(found),
		cwd: typeof cwd === 'string' && cwd !== '' ? cwd : null,
		provider,
		model,
		agent: reader.id,
	})
}

/**
 * One failure as a line. The harness's own errors carry a code and a message;
 * anything else is stringified rather than dropped.
 * @param failure - the thrown value.
 * @returns the line.
 */
function explain(failure) {
	if (failure === null || typeof failure !== 'object') return String(failure)
	const code = typeof failure.code === 'string' ? failure.code : ''
	const message = typeof failure.message === 'string' ? failure.message : String(failure)
	return code === '' ? message : `${code}: ${message}`
}
