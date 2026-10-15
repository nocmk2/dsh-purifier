/**
 * Purifier — one imported conversation, as a DSH Session.
 *
 * A Session is an append-only log of events, and that log *is* the
 * conversation: there is no separate transcript the model reads. So an import
 * is not a copy into a database — it is the writing of a log this harness would
 * have written itself, in the current format, such that the shell lists the
 * session, renders it, and resumes it with the imported turns as context.
 *
 * Three consequences shape the code below.
 *
 *   - **The shape has to be the current one.** `SESSION_FORMAT_VERSION` is 4,
 *     the header is a plain record, and every event carries a contiguous `seq`
 *     from zero. A log the current build cannot fold is refused rather than
 *     misread, so this file writes the same envelopes the agent loop writes —
 *     `turn/start`, `step/start`, the two message events, `step/end`,
 *     `turn/end` — rather than anything of this bundle's own.
 *   - **A message event is validated, not merely stored.** A `user/message`'s
 *     data *is* the message; an `assistant/message` wraps one and must name a
 *     provider and a model; both must carry `surfaceOp: 'append'` to be part of
 *     the surface the model sees. A `session/title` that is not a user title
 *     must cite the earlier human message it named the session after. All of
 *     that is checked at restore time, which is why the events here are built
 *     to the contract rather than to a shape that looked right in one log.
 *   - **Durability is a handle, not a file.** The session is created through
 *     `ctx.sessionPersistence`, the same seam the agent loop uses, so the
 *     backend — not this bundle — decides the file name, the directory and the
 *     compression. It is flushed before the handle is closed, and only then is
 *     the session listable.
 */

import { randomUUID } from 'node:crypto'

/**
 * The route a turn's clock takes when the source recorded no time of its own —
 * one second per message, counted back from now, which keeps the log monotone
 * without pretending to know when the conversation happened.
 * @param messages - the messages about to be written.
 * @returns the epoch milliseconds the first event is stamped with.
 */
function baseTime(messages) {
	return Date.now() - Math.max(0, messages.length) * 1000
}

/**
 * One conversation, as the events a DSH Session would have recorded for it.
 *
 * A turn opens at each user message and closes after the assistant's answer to
 * it; an answer that never came leaves its turn closed all the same, so the
 * stored log is balanced at the tail and a resume has nothing to repair. Every
 * message keeps the time its own agent recorded and takes the next second after
 * the previous event when it recorded none.
 *
 * @param messages - the conversation, oldest first.
 * @param options - the model to attribute the answers to, and the title to name
 *   the session by.
 * @returns the events, the number of turns and messages they carry, and the
 *   title when one was written.
 */
export function importEvents(messages, options = {}) {
	const provider = typeof options.provider === 'string' && options.provider !== '' ? options.provider : 'purifier-import'
	const model = typeof options.model === 'string' && options.model !== '' ? options.model : 'imported'
	const title = typeof options.title === 'string' ? options.title.trim() : ''
	const kept = (Array.isArray(messages) ? messages : []).filter((message) => typeof message?.text === 'string' && message.text !== '')
	const events = []
	let clock = baseTime(kept)
	/** The next event's clock: the message's own when it is later, else a second on. */
	const tick = (time) => {
		if (Number.isFinite(time) && time > clock) clock = Math.floor(time)
		else clock += 1000
		return clock
	}
	/**
	 * Append one event. The envelope is written here and nowhere else, so `seq`
	 * can only ever be the log's own next number.
	 * @param type - the event type.
	 * @param data - the event's payload.
	 * @param extra - surface metadata, when the event carries any.
	 * @returns the event's sequence number.
	 */
	const push = (type, data, extra = {}) => {
		events.push({ type, seq: events.length, time: tick(data.time), data: strip(data), ...extra })
		return events.length - 1
	}
	let turn = 0
	let open = false
	const closeTurn = () => {
		if (!open) return
		push('step/end', { turn, step: 1 })
		push('turn/end', { turn, reason: { kind: 'completed' } })
		open = false
	}
	let firstUser = -1
	for (const message of kept) {
		if (message.role === 'user') {
			closeTurn()
			turn += 1
			push('turn/start', { turn, time: message.time })
			push('step/start', { turn, step: 1, time: message.time })
			const at = push('user/message', {
				time: message.time,
				id: randomUUID(),
				role: 'user',
				content: [{ type: 'text', text: message.text }],
				source: { kind: 'user' },
			}, { surfaceOp: 'append' })
			if (firstUser < 0) firstUser = at
			open = true
			continue
		}
		if (!open) {
			// An answer with no question before it — a resumed transcript can open
			// mid-thread — still needs a turn to belong to.
			turn += 1
			push('turn/start', { turn, time: message.time })
			push('step/start', { turn, step: 1, time: message.time })
			open = true
		}
		push('assistant/message', {
			time: message.time,
			turn,
			step: 1,
			message: {
				id: randomUUID(),
				role: 'assistant',
				content: [{ type: 'text', text: message.text }],
				source: { kind: 'model', provider, model },
			},
			stream: [],
		}, { surfaceOp: 'append' })
	}
	closeTurn()
	// The title cites the first human message, which the format checks: a title
	// that is not the user's own must name the message it was derived from, and
	// that message has to stand earlier in the log. Writing it here rather than
	// at the head is what makes that true by construction.
	if (title !== '' && firstUser >= 0) {
		events.splice(firstUser + 1, 0, {
			type: 'session/title',
			seq: 0,
			time: events[firstUser].time,
			data: { title, messageSeqs: [firstUser], source: { kind: 'fallback' } },
		})
		for (let at = firstUser + 1; at < events.length; at += 1) events[at].seq = at
	}
	return { events, title: title === '' || firstUser < 0 ? '' : title, turns: turn, messages: kept.length }
}

/**
 * One payload, without the private `time` a builder carries between the two
 * halves of this module.
 * @param data - the payload as it was built.
 * @returns the payload to store.
 */
function strip(data) {
	const { time: _time, ...rest } = data
	return rest
}

/**
 * Write one imported conversation into a durable Session.
 *
 * The session is created with this harness's own header — the current format
 * version, a fresh id, the directory the turn will run in — and the events land
 * through the persistence handle, which is the only writer of a session log.
 * Nothing is written when no backend is mounted, and nothing is left open when
 * one is: a half-written session is worse than a refusal, so a failure after
 * `create` closes the handle and answers with the reason.
 *
 * The workspace attachment that follows is best-effort by design. A session
 * whose directory no longer exists, or a profile with no workspace registry,
 * still holds a readable conversation; it simply stands outside the project
 * list, which is where the shell puts any session it cannot place.
 *
 * @param ctx - the host plugin context.
 * @param options - the conversation, its title, the directory to file it under,
 *   and the provider/model to attribute its answers to.
 * @returns the session id, the counts the panel reports, or the reason it could
 *   not be written.
 */
export async function createImportedSession(ctx, options) {
	const persistence = ctx?.get?.('sessionPersistence', false) ?? null
	if (persistence === null || typeof persistence.create !== 'function') {
		return { ok: false, reason: 'unavailable' }
	}
	const cwd = typeof options.cwd === 'string' && options.cwd !== '' ? options.cwd : null
	const { events, title, turns, messages } = importEvents(options.messages, options)
	if (events.length === 0) return { ok: false, reason: 'empty' }
	const id = `session-${randomUUID()}`
	const header = {
		version: 4,
		id,
		createdAt: Date.now(),
		...(cwd === null ? {} : { cwd }),
		isSeeded: false,
	}
	let handle
	try {
		handle = await persistence.create(header)
	} catch (error) {
		return { ok: false, reason: `create: ${explain(error)}` }
	}
	try {
		await handle.append(events)
		await handle.flush()
	} catch (error) {
		return { ok: false, reason: `write: ${explain(error)}`, sessionId: id }
	} finally {
		try {
			await handle.close()
		} catch {
			// A close that fails after a flush changes nothing that was written.
		}
	}
	const placed = await attachWorkspace(ctx, id, cwd)
	return { ok: true, sessionId: id, title, turns, messages, events: events.length, cwd, workspace: placed }
}

/**
 * File a freshly written session under its project, when the profile keeps a
 * registry and the directory is still there to file it under.
 * @param ctx - the host plugin context.
 * @param sessionId - the session to attach.
 * @param cwd - the directory it ran in, or null.
 * @returns the workspace path, or null when it stands outside the list.
 */
async function attachWorkspace(ctx, sessionId, cwd) {
	if (cwd === null) return null
	const registry = ctx?.get?.('workspaceRegistry', false) ?? null
	if (registry === null || typeof registry.create !== 'function') return null
	try {
		const project = await registry.create(cwd)
		await project.attachSession(sessionId)
		return typeof project.path === 'string' ? project.path : cwd
	} catch (error) {
		warn(ctx, `the imported session could not be filed under ${cwd} — ${explain(error)}`)
		return null
	}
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

/**
 * Say one line about an import that could not be filed. The host's logger is
 * optional the way everything else here is: a composition without one still
 * imports, it simply imports quietly.
 * @param ctx - the host plugin context.
 * @param message - the line to log.
 */
function warn(ctx, message) {
	try {
		ctx?.logger?.warn?.(`purifier: ${message}`)
	} catch {
		// A logger that refuses a line is not a reason to fail an import.
	}
}
