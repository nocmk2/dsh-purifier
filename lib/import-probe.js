/**
 * Purifier — the import probe.
 *
 * `lib/import/` reads other agents' transcripts and writes a DSH Session; this
 * row is the experiment that asks whether what it wrote is a Session the
 * harness itself accepts. It runs inside a real host, against a *fixture* home
 * rather than this machine's, and it uses nothing but the services a shipped
 * profile mounts: `sessionPersistence` to write the log, the workspace registry
 * to file it, and the session query and agent loop to read it back the way the
 * shell would.
 *
 * The eight questions, in the order the answers arrive:
 *
 *   1. Does a listing see every fixture agent, and only the sessions each one
 *      has — with no conversation in the answer?
 *   2. Does an import write a session at all, and does the header carry the
 *      directory the source recorded?
 *   3. Does the stored log read back with contiguous sequence numbers, and does
 *      the installed Session package accept it? This is the check that matters
 *      most: a log the current build would refuse is an import that cannot be
 *      opened, and it would fail in the browser, not here.
 *   4. Can the shell's list name it before anyone opens it? A cold list row is
 *      read from the projection cache rather than the log, and a log this
 *      bundle wrote was never live — so a missing checkpoint is a Session that
 *      stands in the sidebar as "Untitled" until it is opened once.
 *   5. Is the tail balanced — no interrupted turn for a resume to repair?
 *   6. Does the session appear in the workspace it was filed under?
 *   7. Does the session query adopt it the way the headless runner does?
 *   8. Does the agent loop *resume* it — the whole point of an import, since a
 *      session that cannot be continued is a transcript, not a session?
 *
 * Every check is recorded rather than thrown, so one failure does not hide the
 * state of the others; the driver reads the report file and prints them.
 */

import { realpathSync, writeFileSync } from 'node:fs'

import { Session, SessionId, SessionLogOffset, interruptedTurnClosers } from '@deepseek-ai/dsh-session'

import { writeFixtures } from '../test/import-fixtures.js'
import { importSession, listSources } from './import/index.js'

/** Loader-facing plugin name. */
export const name = 'purifier-import-probe'

/** The services an import and its checks need: all of them are base rows. */
export const inject = ['sessionPersistence', 'workspaceRegistry']

/** Where the fixture home is built; a driver points this at a scratch path. */
const HOME = process.env.DSH_PURIFIER_IMPORT_HOME ?? '/tmp/dsh-purifier-import-home'

/** Where the report lands. */
const REPORT = process.env.DSH_PURIFIER_IMPORT_REPORT ?? '/tmp/dsh-purifier-import-probe.json'

/**
 * The whole experiment.
 * @param ctx - the host plugin context.
 */
export async function apply(ctx) {
	const report = { home: HOME, checks: [], created: [], resumed: [], error: '' }
	/**
	 * Record one assertion.
	 * @param label - what is being asserted.
	 * @param ok - whether it held.
	 * @param detail - what was actually seen, when that is worth keeping.
	 */
	const check = (label, ok, detail = '') => {
		report.checks.push({ label, ok: ok === true, detail: String(detail) })
	}
	try {
		const manifest = writeFixtures(HOME)
		report.manifest = manifest.agents

		/* ------------------------------------------------------- the listing */
		const listing = listSources({ home: HOME, limit: 5 })
		const found = new Map(listing.agents.map((agent) => [agent.id, agent]))
		check('every fixture agent is listed', listing.agents.length === Object.keys(manifest.agents).length, listing.agents.map((agent) => agent.id).join(', '))
		for (const [id, want] of Object.entries(manifest.agents)) {
			const agent = found.get(id)
			check(`${id}: the listing finds what is there`, agent?.found === want.found, `found ${agent?.found} of ${want.found}`)
			check(`${id}: the newest session is the one the fixture wrote`, agent?.sessions[0]?.id === want.id, String(agent?.sessions[0]?.id))
			check(`${id}: the row carries no conversation`, agent?.sessions.every((session) => session.messages === undefined || typeof session.messages === 'number') === true)
		}

		/* -------------------------------------------------------- the import */
		const model = ctx.get('agentDefaultModel', false)?.currentSelection?.() ?? { provider: 'purifier-import', model: 'fixture' }
		report.route = model
		for (const [agent, want] of Object.entries(manifest.agents)) {
			const written = await importSession(ctx, { agent, id: want.id, maxMessages: 20 }, {
				home: HOME,
				provider: model.provider,
				model: model.model,
			})
			check(`${agent}: the import wrote a Session`, written.ok === true, written.reason ?? '')
			if (written.ok !== true) continue
			report.created.push({ agent, id: written.sessionId, title: written.title, messages: written.messages, turns: written.turns, cwd: written.cwd, workspace: written.workspace })

			/* -------------------------------------------------- what landed */
			const reader = await ctx.sessionPersistence.open(written.sessionId, 'read')
			let stored
			try {
				stored = await reader.read(0)
			} finally {
				await reader.close().catch(() => {})
			}
			// The header belongs to the handle, not to a read: `read` answers the
			// event slice, and the metadata that was stored with the log is the
			// handle's own. It is copied into a plain record because that is what
			// the Session package validates — a backend may hand back a frozen or
			// class-shaped object, and neither is a stored JSON record.
			const header = JSON.parse(JSON.stringify(reader.header ?? stored.header ?? null))
			const events = stored.events
			check(`${agent}: the log starts at seq 0 and never skips`,
				events.every((event, at) => event.seq === at), events.map((event) => event.seq).join(','))
			const wanted = want.cwd === null ? null : realpathSync(manifest.project)
			check(`${agent}: the header carries the directory the agent recorded`,
				(wanted === null && header.cwd === undefined) || String(header.cwd ?? '') === String(wanted ?? ''),
				`${String(header.cwd)} for ${String(wanted)}`)
			check(`${agent}: the log holds a title event`,
				events.some((event) => event.type === 'session/title'))
			// The shell's expanded list and its rail label a cold Session from the
			// projection cache alone and never fold its log; an import that only
			// wrote the log would be named "Untitled" until someone opened it.
			const cache = ctx.get('sessionProjectionCache', false)
			if (cache !== undefined && typeof cache.cachedSnapshot === 'function') {
				const hints = cache.cachedSnapshot(header)
				const named = hints?.values?.title
				check(`${agent}: the shell's list can name it before anyone opens it`,
					written.title === '' ? named === undefined : named === written.title,
					JSON.stringify(named ?? null))
			}
			try {
				const restored = Session.fromRestore(
					SessionId(written.sessionId),
					structuredClone(events),
					header,
					SessionLogOffset(0),
					'detached',
				)
				check(`${agent}: the installed Session package accepts the log`, restored.log.length >= events.length, `${restored.log.length} events`)
			} catch (error) {
				check(`${agent}: the installed Session package accepts the log`, false, String(error?.message ?? error))
			}
			check(`${agent}: the tail is balanced, so a resume has nothing to repair`,
				interruptedTurnClosers(events).length === 0, `${interruptedTurnClosers(events).length} closers`)
			const workspace = ctx.workspaceRegistry.list().find((candidate) => candidate.sessionIds.includes(written.sessionId))
			check(`${agent}: the session is filed under its project`,
				wanted === null ? workspace === undefined : workspace?.path === wanted,
				`${String(workspace?.path)} for ${String(wanted)}`)

			/* --------------------------------------------------- adoption */
			const query = ctx.get('sessionQuery', false)
			if (query !== undefined && typeof query.observeSession === 'function') {
				try {
					const observation = await query.observeSession(written.sessionId)
					const observed = observation?.events ?? []
					check(`${agent}: the session query adopts it`, observed.length === events.length, `${observed.length} events`)
					await observation?.release?.()
				} catch (error) {
					check(`${agent}: the session query adopts it`, false, String(error?.message ?? error))
				}
			}

			/* ---------------------------------------------------- resuming */
			const agents = ctx.get('agents', false)
			if (agents !== undefined && typeof agents.resume === 'function') {
				try {
					const handle = await agents.resume({ resumeSessionId: written.sessionId })
					const resumed = handle?.agent?.session
					check(`${agent}: the agent loop resumes it`, resumed?.id === written.sessionId, String(resumed?.id))
					check(`${agent}: the resumed session still holds the imported turns`,
						(resumed?.log ?? []).filter((event) => event.type === 'user/message' || event.type === 'assistant/message').length >= 2,
						String((resumed?.log ?? []).length))
					report.resumed.push({ agent, id: written.sessionId, events: (resumed?.log ?? []).length })
					await handle.dispose?.()
				} catch (error) {
					check(`${agent}: the agent loop resumes it`, false, String(error?.message ?? error))
				}
			}
		}
	} catch (error) {
		report.error = `${error?.name ?? 'Error'}: ${error?.message ?? String(error)}`
		report.stack = String(error?.stack ?? '').split('\n').slice(0, 8)
	}
	try {
		writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`)
	} catch {
		// A read-only /tmp is not this row's problem: the boot's own output is.
	}
	ctx.logger?.info?.(`purifier import probe: ${REPORT}`)
}
