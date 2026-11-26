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

		/**
		 * The resource protocol a side conversation is addressed by, and the shape
		 * of one address: the child Session in the path, the Session it was cut
		 * from in the query.
		 *
		 * The address is how the conversation survives everything the page does to
		 * it. A tab record keeps its `contentId` — the address it was opened at —
		 * across a reload and a main-Session switch, while the navigation
		 * parameters a page type would carry do not survive either; so the child is
		 * named in the address, the shell's own resource model holds the reference
		 * that address resolves to, and the pane has a conversation to draw the
		 * moment it is restored. This is the shape `ui-subagent` addresses its own
		 * embedded conversations with, for the same two reasons.
		 */
		const SIDE_PROTOCOL = 'purifierside'
		const SIDE_ADDRESS = `dsh-resource://${SIDE_PROTOCOL}/session/`

		/**
		 * This bundle's page type in the right column: the id is the identity the
		 * tab system keys the body by — the shell's own ids are package names — and
		 * the kind is what `openResource` names and what the close handler is
		 * registered against.
		 */
		const SIDE_TYPE = 'dsh-purifier/side'
		const SIDE_KIND = 'purifier-side'

		/**
		 * The slot the pane's body declares for the conversation it shows. The
		 * child Session is bound by a provider around that slot, and a slot
		 * occupant is where the framework hands the *bound* Session's own standard
		 * props — the conversation factory among them — so this seat is what turns
		 * "a reference" into "a conversation": the same two-step `ui-subagent`
		 * uses, with a name no other bundle declares.
		 */
		const SIDE_SLOT = 'purifier.side.conversation'

		/**
		 * How long a refusal or a failure stays on the line, in milliseconds. Long
		 * enough to read, short enough that the line goes back to saying what it
		 * was saying — and it always goes: nothing here waits for a click.
		 */
		const SIDE_NOTE_MS = 8000

		/**
		 * The side conversation, as one record. It is not a model of the shell: the
		 * child Session, the Session it was cut from and the name that Session is
		 * read under are the whole of what this half remembers, and every one of
		 * them is a fact about a fork that is now an ordinary Session in the list.
		 */
		const side = {
			/** The Session the open side conversation was cut from, or null. */
			parent: null,
			/** The open side Session itself, or null when none is open. */
			child: null,
			/** The parent's own name, as the pane's tab reads it back. */
			name: '',
			/** A refusal or a failure, and the Session it was said in. */
			note: '',
			noteFor: null,
			/** The timer that takes the note away; 0 when none is waiting. */
			timer: 0,
			/** Whether a start is in flight, so one gesture starts one Session. */
			busy: false,
			/** The shell's services, while it provides them. */
			sessions: null,
			workspace: null,
		}

		/**
		 * The right column, as the side conversation needs it: the slot registry the
		 * pane's two seats are claimed through, the resource model the conversation
		 * is addressed by, the tab-type registry the pane dispatches the type with,
		 * and the navigation face that opens and closes it. All four arrive
		 * together and are answered for together, because a shell that has one of
		 * them and not the others has no column to open a side conversation in.
		 */
		const sidePane = {
			services: null,
			/** The disposer taking back every registration the pane stands on. */
			standing: null,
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

		/**
		 * The address one side conversation is opened at, and read back from.
		 * @param child - the side Session.
		 * @param parent - the Session it was cut from, or null.
		 * @returns the resource address.
		 */
		function sideAddress(child, parent) {
			const query = typeof parent === 'string' && parent !== '' ? `?parent=${encodeURIComponent(parent)}` : ''
			return `${SIDE_ADDRESS}${encodeURIComponent(child)}${query}`
		}

		/**
		 * One address, as this feature reads it, or null when it is another address
		 * or a malformed one. The query is optional: an address restored from a
		 * layout the parent was never recorded in still names its child, and the
		 * tab's title falls back to the second person rather than failing.
		 * @param address - a possible side-conversation address.
		 * @returns the child and the parent, or null.
		 */
		function sideAddressParse(address) {
			let url
			try {
				url = new URL(address)
			} catch {
				return null
			}
			if (url.protocol !== 'dsh-resource:' || url.hostname.toLowerCase() !== SIDE_PROTOCOL) return null
			const parts = url.pathname.split('/').filter(Boolean)
			if (parts.length !== 2 || parts[0] !== 'session') return null
			try {
				const child = decodeURIComponent(parts[1])
				const parent = url.searchParams.get('parent')
				return { child, parent: parent === null || parent === '' ? null : parent }
			} catch {
				return null
			}
		}

		/**
		 * The name a Session is read under: the shell's own label for it, which is
		 * the durable title, the project directory, or the id. The pane says where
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
		 * What the tab is called: the fork is named after the thread it was cut
		 * from, which is the one thing a reader needs to know about it. The title is
		 * captured by the tab system when the tab opens, so the name is read once,
		 * there, rather than kept in step afterwards.
		 * @param address - the open address.
		 * @returns the title.
		 */
		function sideTitle(address) {
			const parsed = sideAddressParse(address)
			if (parsed === null || parsed.parent === null) return 'Side conversation'
			const name = sideName(parsed.parent)
			return name === '' ? 'Side conversation' : `Side from ${name}`
		}

		/**
		 * What the line says right now: the refusal or failure standing against the
		 * Session reading it, and nothing at all otherwise. The side conversation
		 * itself is not announced here any more — it is a tab in the right column
		 * with its own chip and its own close control, and the line's whole job is
		 * to say the things that did not happen.
		 * @param sessionId - the Session the seat reading it belongs to.
		 * @returns the line.
		 */
		function sideLine(sessionId) {
			if (side.note === '') return ''
			if (side.noteFor !== null && sessionId !== undefined && side.noteFor !== sessionId) return ''
			return side.note
		}

		/** Draw the line wherever it is being read: the shell's dock, or the corner. */
		function sideDraw() {
			for (const seat of sideSeats) seat.set(sideLine(seat.sessionId))
			const node = sideFallback.node
			if (node !== null) {
				const held = sideSeats.size > 0
				node.textContent = held ? '' : sideLine(side.noteFor ?? undefined)
			}
		}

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
				const declared = answer !== null && typeof answer === 'object' && answer.ok === true
				// The sidebar marks its rows from the same fact this call just changed,
				// and the feature that draws them lives later in the assembly than this
				// one: the call is made when the answer is known rather than at load.
				if (declared && typeof sideTreeRefresh === 'function') void sideTreeRefresh()
				return declared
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
		 * Why the pane did not take the conversation. The column's own refusals are
		 * the write paths': a frame with no adopted surface for the Session on
		 * screen, or a tab type the column never registered.
		 * @param error - what the open threw.
		 * @returns the line to say.
		 */
		function sidePaneReason(error) {
			const message = error instanceof Error ? error.message : String(error)
			return `The side conversation could not be opened beside this one: ${message}`
		}

		/**
		 * The side tab standing in the column for one Session, or null. The layout is
		 * the authority — it outlives a reload, and this half does not — so the
		 * question "is one already open?" is asked of the column rather than of the
		 * record above.
		 * @param right - the column's navigation face, or null.
		 * @param sessionId - the Session whose column is asked.
		 * @returns the standing tab, or null.
		 */
		function sideStandingTab(right, sessionId) {
			const open = right?.openTabs?.getSnapshot?.()
			if (!Array.isArray(open)) return null
			for (const tab of open) {
				if (tab?.kind !== SIDE_KIND) continue
				if (typeof sessionId === 'string' && tab.sessionId !== sessionId) continue
				if (typeof tab.contentId !== 'string' || tab.contentId === '') continue
				return tab
			}
			return null
		}

		/**
		 * Wait until a resource stream is no longer wanted. A stream that has already
		 * been aborted resolves at once, so a provider that is opened and released in
		 * the same tick still ends.
		 * @param signal - the stream's abort signal, when the shell hands one.
		 * @returns a promise that settles with the signal.
		 */
		function sideUntilAborted(signal) {
			if (signal === undefined || signal === null || signal.aborted === true) return Promise.resolve()
			return new Promise((resolve) => {
				signal.addEventListener('abort', () => { resolve() }, { once: true })
			})
		}

		/**
		 * The resource a side conversation is read through: one address in, the child
		 * Session's retained reference out, held for exactly as long as the pane
		 * holds the address.
		 *
		 * The reference is the shell's own — `retain` is what the column's shipped
		 * chat tab borrows a Session with — and it is released when the tab record
		 * goes away or the plugin unloads, which is what the abort signal marks. The
		 * Session itself is untouched by any of it: a fork is durable, and letting go
		 * of a reference is not closing a conversation.
		 * @param sessions - the shell's Session service.
		 * @returns the protocol's provider.
		 */
		function sideResource(sessions) {
			return {
				protocol: SIDE_PROTOCOL,
				async *open(address, context) {
					const parsed = sideAddressParse(address)
					if (parsed === null) throw new Error(`purifier: not a side conversation address: ${address}`)
					const signal = context?.signal
					if (signal?.aborted === true) return
					const reference = sessions.retain(parsed.child, { source: 'purifierSide', signal })
					try {
						yield { ok: true, value: { address, parent: parsed.parent, reference } }
						await sideUntilAborted(signal)
					} finally {
						reference.release()
					}
				},
			}
		}

		/**
		 * The pane's body: the conversation behind the tab's own address, in the tab.
		 *
		 * The address is read from the tab record rather than remembered here,
		 * because the record is what survives a reload: a restored tab re-opens the
		 * same resource, the provider retains the same child Session again, and the
		 * pane draws the conversation it was showing. Everything below the provider
		 * belongs to the child — its transcript, its composer, its running turn —
		 * and nothing about the Session on screen changes to show it.
		 *
		 * The five shares this component reads are the framework's, handed to every
		 * occupant: a shell that provides fewer of them has no conversation to draw
		 * here, and says so by drawing nothing. The two reads are hooks, so the
		 * refusal above them is a property of the registration rather than of a
		 * render — the shell hands the same shares to every render of one seat.
		 * @param props - the tab body's own share, plus the framework's.
		 * @returns the bound conversation, or nothing.
		 */
		function SideTabBody(props) {
			const useTabInfo = props?.useTabInfo
			const useResource = props?.useResource
			const SessionProvider = props?.SessionProvider
			const renderSlot = props?.renderSlot
			if (typeof useTabInfo !== 'function' || typeof useResource !== 'function'
				|| typeof SessionProvider !== 'function' || typeof renderSlot !== 'function') return null
			const info = useTabInfo()
			const address = info?.tab?.contentId
			const resource = useResource(typeof address === 'string' ? address : '')
			const reference = resource?.value?.reference
			if (reference === undefined || reference === null) return sidePaneHeld(resource)
			return jsx(SessionProvider, { session: reference, children: renderSlot(SIDE_SLOT, {}) })
		}

		/**
		 * What a pane shows while its conversation is not there to draw: nothing at
		 * all while the reference is on its way, and the resource's own words when
		 * the stream reported a failure. A tab that is still loading is a tab that is
		 * about to be a conversation, and a spinner of this bundle's own would be a
		 * second surface over the shell's.
		 * @param resource - the snapshot the address resolved to.
		 * @returns the notice, or null.
		 */
		function sidePaneHeld(resource) {
			if (resource?.status !== 'failed') return null
			const failure = resource.failure
			const text = typeof failure?.message === 'string' && failure.message !== ''
				? failure.message
				: 'The side conversation could not be read.'
			return jsx('div', { className: `${SIDE_CLASS}-pane`, children: text })
		}

		/**
		 * The conversation itself, in the seat under the provider — the one place the
		 * framework hands the *child's* standard props rather than the column's.
		 *
		 * The assembly is the shell's own, through the same Component Factory the
		 * main conversation's body and the shipped chat tab both render, with the two
		 * choices an embedded occurrence makes: the embedded variant, which is the
		 * shell's own name for a conversation that is not the main one, and a fixed
		 * Chat view in place of the View tabs the main occurrence draws. The phase is
		 * read off the child Session exactly as the shipped embedded occurrence reads
		 * it, because a fork opens with its parent's history already in it and must
		 * not be drawn as a blank Session while that history loads.
		 * @param props - the seat's own share, plus the framework's.
		 * @returns the conversation, or nothing.
		 */
		function SidePanel(props) {
			const useSession = props?.useSession
			const useConversation = props?.useConversation
			const useSessions = props?.useSessions
			const renderFactorySlot = props?.renderFactorySlot
			if (typeof useSession !== 'function' || typeof useConversation !== 'function'
				|| typeof useSessions !== 'function' || typeof renderFactorySlot !== 'function') return null
			const sessionId = props?.sessionId
			const session = useSession(value => value)
			const conversation = useConversation(value => value)
			const active = (conversation?.activeTargets?.size ?? 0) > 0
				|| (session?.blank !== true && session?.awaitingFirstTurn !== true)
				|| session?.running === true
			const shellPhase = active ? 'active' : session?.promptAttempted === true ? 'engaging' : 'blank'
			const summaryBlank = useSessions(state => state?.byId?.[sessionId]?.blank)
			const settling = shellPhase === 'blank' && session?.openState === 'loading' && summaryBlank !== true
			const hero = shellPhase === 'blank' && (session?.openState === 'open' || summaryBlank === true)
			const phase = settling ? 'settling' : hero ? 'hero' : 'active'
			return renderFactorySlot('conversation.content', { variant: 'embedded', phase, hero }, {
				slots: { views: SideFixedChat },
			})
		}

		/**
		 * The one local component the factory takes from this feature: Chat, fixed,
		 * because a pane beside the main conversation is not where a reader switches
		 * targets. The factory hands a local component its own props — the child
		 * declarations among them — so the view is rendered the way the factory's
		 * default would render it, at the id the shipped chat tab fixes too.
		 * @param props - the factory's local share.
		 * @returns the Chat view.
		 */
		function SideFixedChat(props) {
			return typeof props?.renderSlot === 'function' ? props.renderSlot('conversation.session', { view: 'chat' }) : null
		}

		/**
		 * The one seat the pane's body declares under itself: where the child
		 * Session's conversation is rendered. It is built rather than written in
		 * place because the declaration is keyed by a constant — a slot name no
		 * other bundle declares — and a literal here would be the only part of the
		 * registration that could drift from the name the body renders.
		 * @returns the body's child declarations.
		 */
		function sideChildren() {
			const children = {}
			children[SIDE_SLOT] = { kind: 'single', scope: 'session' }
			return children
		}

		/**
		 * Stand the pane's four registrations up, and take them all back together.
		 *
		 * The resource comes first, so an address is resolvable by the time anything
		 * can open one; the type comes second, because the title it carries is
		 * captured when a tab opens; the two seats follow, each claimed through the
		 * declaration's own lifetime — the pane seat is declared by another package
		 * and may arrive after this bundle applies, and a registration into an
		 * undeclared slot is refused; and the close handler last, which is where the
		 * fork is put away when its tab is.
		 *
		 * A column that refuses any of them — an id another bundle already holds, a
		 * protocol already served — gets no pane at all rather than half of one, and
		 * `/side` refuses in words from there.
		 * @param services - the column's faces.
		 * @returns the disposer taking the registrations back.
		 */
		function sidePaneDoor(services) {
			const standing = []
			try {
				standing.push(services.resources.register(sideResource(services.sessions)))
			} catch {
				return () => {}
			}
			try {
				standing.push(services.tabs.register({
					id: SIDE_TYPE,
					kind: SIDE_KIND,
					patterns: [`${SIDE_ADDRESS}**`],
					canOpen: address => sideAddressParse(address) !== null,
					title: address => sideTitle(address),
				}))
			} catch {
				for (const undo of standing.splice(0)) undo?.()
				return () => {}
			}
			standing.push(services.slots.inject?.('sidebar.right.pane.tab', () => services.slots.register(
				{ name: 'sidebar.right.pane.tab', key: SIDE_TYPE, children: sideChildren() },
				SideTabBody,
			)))
			standing.push(services.slots.inject?.(SIDE_SLOT, () => services.slots.register(
				{ name: SIDE_SLOT },
				SidePanel,
			)))
			standing.push(services.right?.registerCloseHandler?.(SIDE_KIND, sideClosed))
			return () => { for (const undo of standing.splice(0)) undo?.() }
		}

		/**
		 * One side tab closing: the fork behind it goes with it.
		 *
		 * A fork is durable and stands in the Session list from the moment it exists,
		 * so "discard" is the archive set, which is where the shell puts a Session the
		 * user is done with and where this one is a step further from being resumed by
		 * accident. Running work is stopped on the way out, which is what closing the
		 * tab of a side conversation mid-turn means. Nothing here waits for the
		 * archive to land: the close is the user's, and the handler's contract is to
		 * retain the cleanup, not to hold up the gesture.
		 * @param sessionId - the Session whose column held the tab.
		 * @param tab - the record being closed.
		 */
		function sideClosed(sessionId, tab) {
			const parsed = sideAddressParse(typeof tab?.contentId === 'string' ? tab.contentId : '')
			if (parsed === null) return
			if (side.child === parsed.child) sideClear()
			void sidePutAway(parsed.child)
		}

		/**
		 * Put one side Session away: retract the declaration, then archive it. A fork
		 * is durable — the Host keeps every Session it has ever made — so "discard"
		 * is the archive set, where this one is a step further from being resumed by
		 * accident. Running work is stopped on the way out.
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
		 * declare the child to the host half, open it in the right column beside the
		 * conversation it came from, and ask the question there when the command line
		 * carried one.
		 *
		 * Nothing is decided about a child the host half has not answered for, and
		 * nothing is left behind by a column that will not take it: the fork is put
		 * away again in both cases rather than left as a conversation with no
		 * guardrails, or with guardrails and nowhere to be read.
		 * @param sessionId - the Session to cut.
		 * @param question - the inline question, or the empty string.
		 * @returns whether a side conversation was started, and why not when it was not.
		 */
		async function sideStart(sessionId, question) {
			if (TUNING.sideEnabled !== 1) {
				return { ok: false, reason: 'The side conversation is switched off in this bundle\'s Configure form.' }
			}
			if (typeof sessionId !== 'string' || sessionId === '') {
				return { ok: false, reason: 'No Session is open to cut a side conversation from.' }
			}
			const pane = sidePane.services
			if (pane === null) {
				return { ok: false, reason: 'This shell has no right column to open a side conversation in.' }
			}
			// The column is the authority on what is already open, because the layout
			// outlives this half: a restored tab is a side conversation this page never
			// started, and starting a second one beside it is not what the gesture asked
			// for. Revealing the standing tab is the whole answer — it expands the
			// column it is in — and the line says why nothing new was cut.
			const standing = sideStandingTab(pane.right, sessionId)
			if (standing !== null) {
				try {
					pane.right.openResource(standing.contentId, { kind: SIDE_KIND })
				} catch (error) {
					console.warn('purifier: the standing side conversation could not be revealed', error)
				}
				return { ok: false, reason: 'A side conversation is already open beside this one — close its tab in the right column to start another.' }
			}
			// A record with no tab behind it is what a page that never saw the tab close
			// leaves — another window's column, a layout restored without this half. The
			// column is the authority on what is open, so the record is dropped rather
			// than kept as a conversation nothing is showing.
			if (side.child !== null) sideClear()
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
					// The fork's own title is bumped, the way the shell's own fork bumps
					// it: in the directory this child is a Session beside its parent, and
					// two rows reading the same name would be two rows a reader cannot
					// tell apart. What the right column calls it is a separate thing — the
					// tab says which thread it was cut from — so the bump costs nothing
					// there.
					child = await sessions.fork({ sessionId, increaseTitle: true })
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
				try {
					// A pane of its own when the column has the room, which is what puts
					// the side conversation *beside* whatever else is in the column rather
					// than in front of it; the column falls back to the pane it has.
					pane.right.openResource(sideAddress(child, sessionId), { kind: SIDE_KIND, preferNewPane: true })
				} catch (error) {
					sideClear()
					await sidePutAway(child)
					return { ok: false, reason: sidePaneReason(error) }
				}
				sideDraw()
				if (question !== '') await sideAsk(child, question)
				return { ok: true, reason: '' }
			} finally {
				side.busy = false
			}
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
					description: () => 'Ask a quick question in a pane beside this conversation',
					// The row follows the knob and nothing else. It used to hide itself until
					// a right column and a Session were both in hand, which read as the
					// command not existing: a menu row that vanishes for a reason the reader
					// cannot see is a row that cannot be found, and the reasons — no column,
					// no Session, already open — are exactly what the start itself says when
					// it is asked. So it is always listed while the feature is on, and the
					// press answers with the sentence that explains it.
					available: () => TUNING.sideEnabled === 1,
					ui: {
						kind: 'action',
						run: (session) => {
							void sideStart(session.sessionId, '').then((answer) => {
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
		function sideClaim(session) {
			return {
				claim: {
					name: 'side',
					token: '/side ',
					hint: '[question]',
					submit: async (args) => {
						const answer = await sideStart(session?.sessionId, String(args ?? '').trim())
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
					matchSpace: (session, token) => (token === '/side' ? sideClaim(session) : undefined),
					matchEnter: (session, line) => {
						const question = sideQuestion(line)
						if (question === null) return undefined
						// A bare token the menu's row did not take — a side conversation is
						// already open, or the command is switched off — is refused here
						// rather than left to become a prompt.
						if (question === '') {
							void sideStart(session?.sessionId, '').then((answer) => {
								if (!answer.ok) sideSay(session?.sessionId, answer.reason)
							})
							return 'handled'
						}
						return sideClaim(session)
					},
				}), 'purifier: side command line')
			})
		}

		/**
		 * The line's seat in the shell's own composer dock, beside the turn stats.
		 * It renders nothing until there is something to say, and the only thing it
		 * ever has to say now is a refusal or a failure: an open side conversation
		 * announces itself in the right column, where it can be read, closed and
		 * typed into. A seat that mounts later reads the line on mount, because the
		 * command that said it may have run before this dock existed.
		 * @param props - the slot's session share; the dock is session-scoped.
		 * @returns the line, or null when there is nothing to say.
		 */
		function SideSeat(props) {
			const [line, setLine] = useState('')
			const sessionId = props?.sessionId

			useEffect(() => {
				const seat = { sessionId, set: setLine }
				sideSeats.add(seat)
				setLine(sideLine(sessionId))
				// A seat arriving or leaving changes where the line lives: the element the
				// line keeps for itself is blanked while a dock holds one, and takes the
				// line back when the dock goes. Without this the line is drawn twice — in
				// the dock and in the corner of the page — for as long as the dock is up.
				sideDraw()
				return () => { sideSeats.delete(seat); sideDraw() }
			}, [sessionId])

			if (line === '') return null
			return jsx('div', {
				className: SIDE_CLASS,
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
		 * Stand the pane up for as long as the shell provides the column it needs.
		 *
		 * The five services arrive as one question rather than five, because the
		 * pane is one feature: a column without a resource model behind it cannot
		 * hold a conversation, and a resource model without a column has nowhere to
		 * draw one. The Session service is read here as well as in the effect below,
		 * because the provider hands it to the resource and the resource outlives any
		 * one command.
		 * @param ctx - client root context.
		 */
		function installSidePane(ctx) {
			ctx.inject(['slots', 'resources', 'sessions', 'sidebarRightTabs', 'sidebarRight'], (scoped) => {
				const slots = scoped.get('slots')
				const resources = scoped.get('resources')
				const tabs = scoped.get('sidebarRightTabs')
				if (slots == null || typeof slots.register !== 'function') return
				if (resources == null || typeof resources.register !== 'function') return
				if (tabs == null || typeof tabs.register !== 'function') return
				const sessions = scoped.get('sessions') ?? side.sessions
				if (sessions == null || typeof sessions.retain !== 'function') return
				sidePane.services = { slots, resources, tabs, sessions, right: scoped.get('sidebarRight') ?? null }
				sidePane.standing = sidePaneDoor(sidePane.services)
				return () => {
					sidePane.standing?.()
					sidePane.standing = null
					sidePane.services = null
				}
			})
		}

		/**
		 * Take what the side conversation is built from: the two services the fork
		 * and the putting-away belong to, the column the pane lives in, and the
		 * keyboard. Every one of them is optional — a shell that mounts this bundle
		 * without a right column is still a shell, and `/side` says so — so each
		 * arrival installs only what it can carry.
		 * @param ctx - client root context.
		 * @returns the disposer putting back everything this feature installed.
		 */
		function installSide(ctx) {
			if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}
			if (typeof document.createElement === 'function') {
				const box = document.createElement('div')
				box.className = `${SIDE_CLASS}-fallback`
				box.setAttribute('aria-hidden', 'true')
				sideFallback.node = box
				sideMount()
			}

			ctx.inject(['sessions', 'uiWorkspace'], (scoped) => {
				side.sessions = scoped.get('sessions') ?? null
				side.workspace = scoped.get('uiWorkspace') ?? null
				scoped.effect(() => () => {
					side.sessions = null
					side.workspace = null
				}, 'purifier: side services')
			})

			installSidePane(ctx)
			sideCommand(ctx)
			sideSource(ctx)
			return () => {
				if (side.timer !== 0) {
					window.clearTimeout(side.timer)
					side.timer = 0
				}
				sideClear()
				side.note = ''
				side.noteFor = null
				sidePane.standing?.()
				sidePane.standing = null
				sidePane.services = null
				sideFallback.node?.remove?.()
				sideFallback.node = null
			}
		}

		/**
		 * The side conversation: one command in the slash menu, one source for the
		 * line's argument form, one tab in the right column holding a fork of the
		 * conversation it was asked from, and the line the composer dock shows when
		 * one did not happen.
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
