		/* -------------------------------------------------- the side conversation */

		/** Presentation hooks for the side line; see the stylesheet. */
		const SIDE_CLASS = 'dsh-purifier-side'

		/**
		 * Where the browser half declares a side conversation to the host half.
		 * The fork itself is the shell's own navigation — the Session controller
		 * cuts it, exactly as the sidebar's own fork does — but what the child is
		 * told is the host's to say, so the browser half names the child here and
		 * the host half starts rendering its guardrails with it. The page is served
		 * from the same origin, so the declaration is an ordinary same-origin fetch
		 * and the route's trust fence decides who is answered.
		 */
		const SIDE_ROUTE = '/purifier/side'

		/** The composer's editable, the shell's published hook for it. */
		const SIDE_INPUT = '[data-composer-input]'

		/**
		 * How long a refusal or a failure stays on the line, in milliseconds. Long
		 * enough to read, short enough that the line goes back to saying what it
		 * was saying — and it always goes: nothing here waits for a click.
		 */
		const SIDE_NOTE_MS = 8000

		/**
		 * The side conversation, as one record. It is not a model of the shell: the
		 * two things it cannot answer for itself — which Session is on screen, and
		 * what the session list calls the Session it was cut from — are read from
		 * the shell's own stores when the line is drawn.
		 */
		const side = {
			/** The Session the open side conversation was cut from, or null. */
			parent: null,
			/** The open side Session itself, or null when none is open. */
			child: null,
			/** The parent's own name, as the line reads it back. */
			name: '',
			/** The Session the conversation area shows, from the shell's selection. */
			here: null,
			/** A refusal or a failure, and the Session it was said in. */
			note: '',
			noteFor: null,
			/** The timer that takes the note away; 0 when none is waiting. */
			timer: 0,
			/** Whether a start is in flight, so one gesture starts one Session. */
			busy: false,
			/** The client root context, for the gestures that arrive later. */
			ctx: null,
			/** The shell's services, while it provides them. */
			sessions: null,
			workspace: null,
			/** The shell's own selection store, which its navigation writes. */
			selection: null,
		}

		/**
		 * The dock seats on screen, each with the setter its render owns. The dock
		 * is the shell's row under the composer, and a Session's dock mounts and
		 * unmounts with that Session, so the line is pushed to whichever seats exist
		 * rather than to a seat this half keeps.
		 */
		const sideSeats = new Set()

		/**
		 * The box the line parks in when the shell renders no dock at all — a blank
		 * Session, whose composer is the whole of the view. It is this bundle's own
		 * element, and it takes no pointer events: it is the same line, not a second
		 * surface.
		 */
		const sideFallback = { node: null }

		/** The Session the conversation area is showing, or null when it shows none. */
		function sideHere() {
			const snapshot = side.selection?.getSnapshot?.()
			return typeof snapshot?.sessionId === 'string' ? snapshot.sessionId : null
		}

		/**
		 * The name a Session is read under: the shell's own label for it, which is
		 * the durable title, the project directory, or the id. The line says where
		 * the side conversation came from, so a Session with no label is named for
		 * what it is rather than left blank.
		 * @param id - the Session to name.
		 * @returns the label.
		 */
		function sideName(id) {
			const row = side.sessions?.list?.getSnapshot?.()?.byId?.[id]
			const label = typeof row?.displayTitle === 'string' ? row.displayTitle.trim() : ''
			return label === '' ? 'the main thread' : label
		}

		/**
		 * What the line says right now: a refusal or a failure while one stands, the
		 * side conversation's own label while it is the Session on screen, and
		 * nothing at all otherwise.
		 * @returns the line.
		 */
		function sideLine() {
			if (side.note !== '' && (side.noteFor === null || side.noteFor === side.here)) return side.note
			if (side.child === null || side.here !== side.child) return ''
			return side.name === ''
				? 'Side conversation · Esc to return'
				: `Side from ${side.name} · Esc to return`
		}

		/** Whether the line on screen is the side conversation's own, so a click leaves it. */
		function sideReturnable() {
			return side.child !== null && side.here === side.child
		}

		/** Draw the line wherever it is being read: the shell's dock, or the corner. */
		function sideDraw() {
			const line = sideLine()
			for (const seat of sideSeats) seat.set(line)
			const node = sideFallback.node
			if (node !== null) node.textContent = sideSeats.size === 0 ? line : ''
		}

		/**
		 * Say one line about a side conversation that did not happen, in the Session
		 * that asked for it. A refusal is not a state: it is said, it is read, and it
		 * goes, so the line the user is left with keeps describing what is true.
		 * @param sessionId - the Session the command was typed in.
		 * @param text - what to say.
		 */
		/** Take back whatever the line was last told, timer and all. */
		function sideForget() {
			if (side.timer !== 0) {
				window.clearTimeout(side.timer)
				side.timer = 0
			}
			side.note = ''
			side.noteFor = null
		}

		/**
		 * Say one line about a side conversation that did not happen, in the Session
		 * that asked for it. A refusal is not a state: it is said, it is read, and it
		 * goes, so the line the user is left with keeps describing what is true.
		 * @param sessionId - the Session the command was typed in.
		 * @param text - what to say.
		 */
		function sideSay(sessionId, text) {
			sideForget()
			side.note = text
			side.noteFor = sessionId ?? null
			sideDraw()
			side.timer = window.setTimeout(() => {
				side.timer = 0
				side.note = ''
				side.noteFor = null
				sideDraw()
			}, SIDE_NOTE_MS)
		}

		/**
		 * Declare or retract one side conversation on the host half. The declaration
		 * is what turns the guardrails on for that Session, so a child is used only
		 * after the host half has answered for it; a declaration that does not arrive
		 * is answered the way one that is refused is.
		 * @param action - `open` or `close`.
		 * @param session - the side Session.
		 * @param parent - the Session it was cut from, on `open`.
		 * @returns whether the host half accepted it.
		 */
		async function sideDeclare(action, session, parent) {
			try {
				const response = await window.fetch(SIDE_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify(action === 'open' ? { action, session, parent } : { action, session }),
				})
				if (!response.ok) return false
				const answer = await response.json()
				return answer !== null && typeof answer === 'object' && answer.ok === true
			} catch {
				// Offline, refused, or an answer that is not JSON. A child without
				// guardrails is worse than no child, so this is a refusal.
				return false
			}
		}

		/**
		 * Why a fork did not happen, in the words the composer's own notice can carry.
		 * The one refusal worth naming is the ordinary one: a Session with no
		 * completed turn has nothing to cut at, which is what a brand-new
		 * conversation is.
		 * @param error - what the fork threw.
		 * @returns the line to say.
		 */
		function sideForkReason(error) {
			const code = error?.rpcError?.code ?? error?.code
			if (code === 'session/fork-unavailable') {
				return 'This conversation has no completed turn to cut a side conversation from — send a message first, then try /side again.'
			}
			const message = error instanceof Error ? error.message : String(error)
			return `The side conversation could not be started: ${message}`
		}

		/**
		 * Show one Session in the conversation area, through the shell's own
		 * navigation — the same call a session row makes, so history, the draft and
		 * the jump list follow it the way they follow a click.
		 * @param sessionId - the Session to show.
		 */
		function sideOpen(sessionId) {
			try {
				side.workspace?.openSession?.(sessionId)
			} catch (error) {
				console.warn('purifier: the side conversation could not open a Session', error)
			}
		}

		/**
		 * Put one side Session away: retract the declaration, then archive it. A fork
		 * is durable — the Host keeps every Session it has ever made — so "discard"
		 * is the archive set, which is where the shell puts a Session the user is
		 * done with and where this one is a step further from being resumed by
		 * accident. Running work is stopped on the way out, which is what the side
		 * conversation's Escape means when it arrives mid-turn.
		 * @param child - the side Session to put away.
		 */
		async function sidePutAway(child) {
			await sideDeclare('close', child, null)
			try {
				await side.workspace?.archiveSession?.(child, { stopActivity: true })
			} catch (error) {
				console.warn('purifier: the side conversation could not be put away', error)
			}
		}

		/** Forget the open side conversation, without touching the Session. */
		function sideClear() {
			side.parent = null
			side.child = null
			side.name = ''
		}

		/**
		 * Ask the question the command line carried, inside the side Session. The
		 * Session is taken through the shell's own retention — the same borrow its
		 * composer makes before it sends — so the message reaches a Session that is
		 * loaded and addressed, and the question is an ordinary queued turn.
		 * @param child - the side Session.
		 * @param question - what to ask.
		 */
		async function sideAsk(child, question) {
			const sessions = side.sessions
			if (sessions === null || question === '') return
			try {
				await sessions.using(child, { source: 'purifierSide' }, async (reference) => {
					const binding = await reference.ready
					const session = binding?.session
					if (session === undefined || typeof session.prompt !== 'function') return
					await session.prompt([{ type: 'text', text: question }], 'queue')
				})
			} catch (error) {
				console.warn('purifier: the side question could not be sent', error)
			}
		}

		/**
		 * Start a side conversation: cut the Session at its last completed turn,
		 * declare the child to the host half, open it, and ask the question there
		 * when the command line carried one.
		 *
		 * Nothing is decided about a child the host half has not answered for. The
		 * fork is durable and stands in the session list from the moment it exists,
		 * so a child whose declaration failed is put away again rather than left
		 * behind as a conversation with no guardrails and no way back.
		 * @param ctx - client root context.
		 * @param sessionId - the Session to cut.
		 * @param question - the inline question, or the empty string.
		 * @returns whether a side conversation was started, and why not when it was not.
		 */
		async function sideStart(ctx, sessionId, question) {
			if (TUNING.sideEnabled !== 1) {
				return { ok: false, reason: 'The side conversation is switched off in this bundle\'s Configure form.' }
			}
			if (typeof sessionId !== 'string' || sessionId === '') {
				return { ok: false, reason: 'No Session is open to cut a side conversation from.' }
			}
			if (side.child !== null) {
				return { ok: false, reason: 'A side conversation is already open — press Esc to return before starting another.' }
			}
			if (side.busy) return { ok: false, reason: 'A side conversation is already starting.' }
			const sessions = side.sessions
			const workspace = side.workspace
			if (sessions === null || workspace === null) {
				return { ok: false, reason: 'The shell provides no Session service to cut a side conversation with.' }
			}
			side.busy = true
			try {
				let child = null
				try {
					child = await sessions.fork({ sessionId, increaseTitle: false })
				} catch (error) {
					return { ok: false, reason: sideForkReason(error) }
				}
				if (typeof child !== 'string' || child === '') {
					return { ok: false, reason: 'The side conversation came back without a Session.' }
				}
				if (!await sideDeclare('open', child, sessionId)) {
					await sidePutAway(child)
					return { ok: false, reason: 'The host half did not answer for the side conversation, so it was put away again.' }
				}
				side.parent = sessionId
				side.child = child
				side.name = sideName(sessionId)
				// A note answers an attempt and this one has just been answered: the
				// refusal that said "already open" — or any other line the last command
				// left — is not what a reader should be told while a new side
				// conversation is opening.
				sideForget()
				sideOpen(child)
				sideDraw()
				if (question !== '') await sideAsk(child, question)
				return { ok: true, reason: '' }
			} finally {
				side.busy = false
			}
		}

		/**
		 * Go back to where the side conversation was cut from, and put it away. The
		 * record is cleared before the navigation, so the shell's own selection
		 * change is read as an ordinary return rather than as leaving a side
		 * conversation behind.
		 * @param ctx - client root context.
		 */
		async function sideReturn(ctx) {
			const child = side.child
			const parent = side.parent
			if (child === null) return
			sideClear()
			sideDraw()
			if (parent !== null) sideOpen(parent)
			await sidePutAway(child)
		}

		/**
		 * Put the open side conversation away without going anywhere: the
		 * conversation area has already moved on by itself, which is what the shell
		 * does when a Session row is clicked or another thread is opened.
		 * @param ctx - client root context.
		 */
		async function sideDiscard(ctx) {
			const child = side.child
			if (child === null) return
			sideClear()
			sideDraw()
			await sidePutAway(child)
		}

		/**
		 * Follow the shell's own selection. The line belongs to whichever Session is
		 * on screen, and a side conversation the user has navigated away from is put
		 * away rather than kept: it was cut for one question, and leaving it behind
		 * would make it a second thread to maintain.
		 */
		function sideWatch() {
			const here = sideHere()
			if (here === side.here) return
			side.here = here
			sideDraw()
			if (side.child !== null && here !== side.child && side.ctx !== null) void sideDiscard(side.ctx)
		}

		/**
		 * Whether the composer holds nothing to send. Escape is the shell's key too
		 * — it closes menus, leaves the vim layer's INSERT and stops a running turn
		 * — so this is what says the shell has nothing of its own to do with it. An
		 * open IME owns the key as well: a composition cancels with it.
		 * @returns whether the composer is empty and not composing.
		 */
		function sideQuiet() {
			const node = document.querySelector(SIDE_INPUT)
			if (node === null || node === undefined) return true
			if (typeof node.hasAttribute === 'function' && node.hasAttribute('data-composer-composing')) return false
			const text = typeof node.textContent === 'string' ? node.textContent : ''
			return text.trim() === ''
		}

		/**
		 * Watch for the gesture that leaves a side conversation — Escape at an empty
		 * composer. The listener sits on the window in the capture phase, ahead of
		 * the shell's own keymap, and speaks only while a side conversation is open
		 * and on screen; with none, Escape is the shell's and stays that way.
		 * @returns the disposer removing the listener.
		 */
		function sideWatchKeys() {
			const onKeyDown = (event) => {
				if (side.child === null || side.ctx === null) return
				if (event.isTrusted === false) return
				if (event.code !== 'Escape' || event.repeat === true) return
				if (event.ctrlKey === true || event.metaKey === true || event.altKey === true || event.shiftKey === true) return
				if (!sideReturnable() || !sideQuiet()) return
				event.preventDefault()
				event.stopPropagation()
				void sideReturn(side.ctx)
			}
			window.addEventListener('keydown', onKeyDown, true)
			return () => window.removeEventListener('keydown', onKeyDown, true)
		}

		/**
		 * The `/side` row in the shell's own slash menu: a client-owned command
		 * whose whole behavior is here, so the menu's row, its label and its
		 * availability follow this bundle and the command never becomes a model
		 * message. The bare invocation is the whole of what a client command may
		 * answer — the command-line source below carries the argument form. The
		 * registry is a peer plugin's, and a profile bundle may mount before it, so
		 * the row is registered when the service arrives rather than read once and
		 * lost.
		 * @param ctx - client root context.
		 */
		function sideCommand(ctx) {
			ctx.inject(['commandUi'], (scoped) => {
				const commands = scoped.get('commandUi')
				if (commands === null || commands === undefined || typeof commands.register !== 'function') return
				scoped.effect(() => commands.register({
					name: 'side',
					label: () => 'Side conversation',
					description: () => 'Ask a quick question without disturbing this conversation',
					// The row is offered where a side conversation may start: switched on,
					// none open, and a Session on screen. The refusals that need a reason
					// are said by the start itself, which is where the reason is known.
					available: (session) => TUNING.sideEnabled === 1 && side.child === null && typeof session?.sessionId === 'string',
					ui: {
						kind: 'action',
						run: (session) => {
							void sideStart(ctx, session.sessionId, '').then((answer) => {
								if (!answer.ok) sideSay(session.sessionId, answer.reason)
							})
						},
					},
				}), 'purifier: side command')
			})
		}

		/**
		 * The argument a `/side` line carries, or null when the line is not one.
		 * `/sidebar` is not `/side`, so the token has to end where the name does.
		 * @param line - the trimmed draft.
		 * @returns the question (the empty string for a bare token), or null.
		 */
		function sideQuestion(line) {
			const text = String(line ?? '').trim()
			if (text === '/side') return ''
			if (!text.startsWith('/side')) return null
			if (!/\s/.test(text.slice(5, 6))) return null
			return text.slice(5).trim()
		}

		/**
		 * The composer's claim over `/side `: the token stays in the draft, the
		 * argument is hinted after it, and the submit that follows is this feature's.
		 * @param ctx - client root context.
		 * @param session - the Session the line was typed in.
		 * @returns the claim outcome.
		 */
		function sideClaim(ctx, session) {
			return {
				claim: {
					name: 'side',
					token: '/side ',
					hint: '[question]',
					submit: async (args) => {
						const answer = await sideStart(ctx, session?.sessionId, String(args ?? '').trim())
						// A refusal returns to the composer as its notice, which is also
						// what leaves the draft in place to be corrected.
						return answer.ok ? { kind: 'success' } : { kind: 'error', text: answer.reason }
					},
				},
			}
		}

		/**
		 * The command line the row cannot carry: `/side <question>`.
		 *
		 * A client-owned command is bare by contract — the shell's own resolver
		 * answers an argued line with nothing, and a slash line nothing claims is
		 * sent as an ordinary prompt — so the argument form is a trigger source of
		 * this bundle's own, on the shell's own `/` trigger. It publishes no
		 * candidates (the row above is the menu's row) and claims the token on
		 * space, which is what leaves the argument hint on the composer and hands
		 * the text back here on submit. Like the registry above, the trigger
		 * pipeline belongs to a peer plugin, so the source joins it on arrival.
		 *
		 * Empty is still an answer, and it has to be a promised one: the pipeline
		 * chains `.then` on what `candidates` returns, so a bare `[]` throws where
		 * it is called. That throw lands inside one menu open, after the roster has
		 * been seeded pending and before any later source has been asked, so every
		 * group on the `/` menu — the shell's own commands, context and skills
		 * included — stays a skeleton row for as long as the menu is up. A source
		 * that is first in the roster and silent is therefore not a source that
		 * shows nothing; it is a source that takes the whole menu down with it.
		 * @param ctx - client root context.
		 */
		function sideSource(ctx) {
			ctx.inject(['inputTriggers'], (scoped) => {
				const triggers = scoped.get('inputTriggers')
				if (triggers === null || triggers === undefined || typeof triggers.registerSource !== 'function') return
				scoped.effect(() => triggers.registerSource({
					trigger: '/',
					name: 'purifier-side',
					showGroupTitle: false,
					candidates: async () => [],
					onPick: () => undefined,
					matchSpace: (session, token) => (token === '/side' ? sideClaim(ctx, session) : undefined),
					matchEnter: (session, line) => {
						const question = sideQuestion(line)
						if (question === null) return undefined
						// A bare token the menu's row did not take — a side conversation is
						// already open, or the command is switched off — is refused here
						// rather than left to become a prompt.
						if (question === '') {
							void sideStart(ctx, session?.sessionId, '').then((answer) => {
								if (!answer.ok) sideSay(session?.sessionId, answer.reason)
							})
							return 'handled'
						}
						return sideClaim(ctx, session)
					},
				}), 'purifier: side command line')
			})
		}

		/**
		 * The line's seat in the shell's own composer dock, beside the turn stats.
		 * It renders nothing until there is something to say, and the line it draws
		 * is pushed in from the record above: a seat that mounts later — the side
		 * Session's own dock, most of all — reads the line on mount, because the
		 * navigation that brought it there happened before React rendered it.
		 * @param props - the slot's session share; the dock is session-scoped.
		 * @returns the line, or null when there is nothing to say.
		 */
		function SideSeat(props) {
			const [line, setLine] = useState('')
			const sessionId = props?.sessionId

			useEffect(() => {
				const seat = { sessionId, set: setLine }
				sideSeats.add(seat)
				setLine(sideLine())
				// A seat arriving or leaving changes where the line lives: the element the
				// line keeps for itself is blanked while a dock holds one, and takes the
				// line back when the dock goes. Without this the line is drawn twice — in
				// the dock and in the corner of the page — for as long as the dock is up.
				sideDraw()
				return () => { sideSeats.delete(seat); sideDraw() }
			}, [sessionId])

			if (line === '') return null
			const returnable = sideReturnable()
			return jsx('div', {
				className: SIDE_CLASS,
				// The stylesheet's cursor is the same fact the handler is: a line with
				// somewhere to go reads as one.
				'data-return': returnable ? 'true' : 'false',
				// The line is a gesture only where it has somewhere to go: a refusal
				// is a sentence, and a click on one means nothing.
				onMouseDown: returnable
					? (event) => {
						event.preventDefault()
						if (side.ctx !== null) void sideReturn(side.ctx)
					}
					: undefined,
				children: jsx('span', { className: `${SIDE_CLASS}-text`, children: line }),
			})
		}

		/**
		 * Hang the corner box on the page: this bundle's own element, ahead of the
		 * shell's root like the other overlays, and taking no pointer events. It is
		 * the line's home until the shell renders a dock to hold it — and a blank
		 * Session, which renders no dock, is exactly where a refusal is worth
		 * reading.
		 */
		function sideMount() {
			const node = sideFallback.node
			const host = document.body
			if (node === null || host === null || host === undefined) return
			const root = document.getElementById?.('root') ?? null
			if (root !== null && typeof host.insertBefore === 'function') host.insertBefore(node, root)
			else host.appendChild(node)
		}

		/**
		 * Take what the side conversation is built from: the two services the fork
		 * and the navigation belong to, the shell's selection, the command surface
		 * and the keyboard. Every one of them is optional — a shell that mounts this
		 * bundle without a command registry is still a shell — so each arrival
		 * installs only what it can carry.
		 * @param ctx - client root context.
		 * @returns the disposer putting back everything this feature installed.
		 */
		function installSide(ctx) {
			if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}
			side.ctx = ctx
			const stopKeys = sideWatchKeys()
			if (typeof document.createElement === 'function') {
				const box = document.createElement('div')
				box.className = `${SIDE_CLASS}-fallback`
				box.setAttribute('aria-hidden', 'true')
				sideFallback.node = box
				sideMount()
			}

			ctx.inject(['sessions', 'uiWorkspace'], (scoped) => {
				side.sessions = scoped.get('sessions') ?? null
				const workspace = scoped.get('uiWorkspace') ?? null
				side.workspace = workspace
				const selection = workspace?.selection
				if (selection !== null && selection !== undefined && typeof selection.subscribe === 'function') {
					side.selection = selection
					side.here = sideHere()
					const stop = selection.subscribe(() => { sideWatch() })
					scoped.effect(() => () => stop(), 'purifier: side selection')
				}
				scoped.effect(() => () => {
					side.sessions = null
					side.workspace = null
					side.selection = null
					side.here = null
				}, 'purifier: side services')
				// The line is read against the selection, so it is drawn now that both
				// the services and that store exist.
				sideDraw()
			})

			sideCommand(ctx)
			sideSource(ctx)
			return () => {
				stopKeys()
				side.ctx = null
				if (side.timer !== 0) {
					window.clearTimeout(side.timer)
					side.timer = 0
				}
				sideClear()
				side.note = ''
				side.noteFor = null
				sideFallback.node?.remove?.()
				sideFallback.node = null
			}
		}

		/**
		 * The side conversation: one command in the slash menu, one source for the
		 * line's argument form, one status line in the composer dock, and the
		 * keyboard gesture that leaves.
		 */
		feature({
			id: 'side',
			effects: [{ label: 'purifier: side conversation', build: installSide }],
			slots: [{
				name: 'conversation.composer.dock',
				options: { name: 'conversation.composer.dock', id: 'purifier-side', order: 11 },
				occupant: SideSeat,
			}],
		})
