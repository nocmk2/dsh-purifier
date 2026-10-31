		/* --------------------------------------------------------- the core board */

		/**
		 * What a purifier core run is doing, in the session head.
		 *
		 * `core_run` blocks until its run settles, and a run is minutes of child
		 * agents: while it is out, the conversation shows one tool call that says
		 * nothing, and when it comes back the answer is a report written for the
		 * model. The board is the reader's view of the same run — the objective, one
		 * row per node with its state as the engine moves it, the attempts a repair
		 * took, and the verifier's verdict — as a control in the head beside the
		 * shell's own background-jobs list, which is the shape a "what is running in
		 * this Session" control already has here.
		 *
		 * The plan is the host's: the engine posts every move of it to a board the
		 * bundle's host row reads back on `/purifier/core`. A Session that never
		 * declared a plan answers null and draws nothing. The board is read once
		 * when it mounts, again whenever the Session starts or stops running, and
		 * every `CORE_POLL_MS` while either the Session or the plan says it is still
		 * going — so a page whose Sessions are idle asks nothing at all.
		 */

		/** Presentation hooks for the board; see the sheet. */
		const CORE_CLASS = 'dsh-purifier-core'

		/** Where the board is read. */
		const CORE_ROUTE = '/purifier/core'

		/** How often a live run is read again, in milliseconds. */
		const CORE_POLL_MS = 1500

		/** The node states that are settled — what the trigger's count counts. */
		const CORE_SETTLED = new Set(['success', 'partial', 'unverified', 'failure', 'blocked', 'skipped'])

		/**
		 * The boards on screen, as one record: the Session list a running flag is
		 * read from, and every mounted seat, so a Session that starts or stops
		 * running wakes the seat drawing it.
		 */
		const coreBoard = {
			sessions: null,
			seats: new Set(),
		}

		/**
		 * Whether a Session is running, from the shell's own Session list.
		 * @param sessionId - the Session.
		 * @returns whether the list says it is running.
		 */
		function coreRunning(sessionId) {
			return coreBoard.sessions?.list?.getSnapshot?.()?.byId?.[sessionId]?.running === true
		}

		/**
		 * Whether a plan is still going, by its own account.
		 * @param board - the plan as the host posted it.
		 * @returns whether its phase is one with work out.
		 */
		function coreLive(board) {
			return board !== null && (board.phase === 'running' || board.phase === 'verifying')
		}

		/**
		 * Read one Session's plan from the host half.
		 * @param sessionId - the Session.
		 * @param signal - aborted when the seat stops waiting.
		 * @returns the plan, or null when there is none to draw — including when
		 * the host half refused, failed, or never answered.
		 */
		async function coreRead(sessionId, signal) {
			try {
				const response = await window.fetch(CORE_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ session: sessionId }),
					signal,
				})
				if (!response.ok) return null
				const answer = await response.json()
				if (answer === null || typeof answer !== 'object' || answer.ok !== true) return null
				const board = answer.board
				return board !== null && typeof board === 'object' && Array.isArray(board.nodes) ? board : null
			} catch {
				// Offline, aborted, or not JSON: a board that cannot be read is a
				// board that is not drawn, and the next wake asks again.
				return null
			}
		}

		/**
		 * Read a seat's plan now, and keep reading while it is live. One read is out
		 * per seat at a time; a wake that lands while one is out is answered by it.
		 *
		 * A seat may carry its own `enabled` predicate. The core board reads the
		 * knob, because that switch is its own; the Fleet panel's graph is part of
		 * the door and has no second switch, so it reads whatever the panel's life
		 * asks of it and stays live while it is mounted. A seat without the
		 * predicate is the board's, which is what keeps this call site the only
		 * place the knob is consulted.
		 * @param seat - the mounted seat.
		 */
		function corePull(seat) {
			if (!seat.alive) return
			if (seat.timer !== 0) {
				window.clearTimeout(seat.timer)
				seat.timer = 0
			}
			const enabled = typeof seat.enabled === 'function' ? seat.enabled() : TUNING.coreBoardEnabled === 1
			if (!enabled) {
				seat.set(null)
				return
			}
			if (seat.call !== null) return
			const call = new AbortController()
			seat.call = call
			void coreRead(seat.sessionId, call.signal).then((board) => {
				if (seat.call === call) seat.call = null
				if (!seat.alive || call.signal.aborted) return
				seat.set(board)
				if (coreRunning(seat.sessionId) || coreLive(board)) {
					seat.timer = window.setTimeout(() => { seat.timer = 0; corePull(seat) }, CORE_POLL_MS)
				}
			})
		}

		/**
		 * Wake every seat whose Session started or stopped running: the start is
		 * when a run may begin, and the stop is when the last of it has to be read.
		 */
		function coreWake() {
			for (const seat of coreBoard.seats) {
				const running = coreRunning(seat.sessionId)
				if (running === seat.running) continue
				seat.running = running
				corePull(seat)
			}
		}

		/**
		 * What the trigger and the head say the run is doing.
		 * @param board - the plan.
		 * @returns the words.
		 */
		function corePhaseText(board) {
			if (board.phase === 'running') return 'running…'
			if (board.phase === 'verifying') return 'verifying…'
			if (board.phase === 'planned') return 'planned'
			const verdict = board.verdict?.verdict
			if (verdict === 'keep') return 'verified'
			if (verdict === 'reject') return 'rejected'
			return 'settled'
		}

		/**
		 * One node's row: its state, its id, what it found or what it was for, how
		 * many attempts it took, and what it waited on.
		 * @param node - one node as the plan carries it.
		 * @returns the row.
		 */
		function coreNodeRow(node) {
			const summary = typeof node.summary === 'string' && node.summary !== '' ? node.summary : node.goal
			const after = Array.isArray(node.dependsOn) && node.dependsOn.length > 0 ? `after ${node.dependsOn.join(', ')}` : ''
			const attempts = Number.isFinite(node.attempts) && node.attempts > 1 ? `×${node.attempts}` : ''
			return jsxs('li', {
				key: node.id,
				className: `${CORE_CLASS}-node`,
				'data-state': node.state,
				children: [
					jsx('span', { key: 'dot', className: `${CORE_CLASS}-dot`, 'aria-hidden': 'true' }),
					jsxs('span', {
						key: 'main',
						className: `${CORE_CLASS}-main`,
						children: [
							jsxs('span', {
								key: 'primary',
								className: `${CORE_CLASS}-primary`,
								children: [
									jsx('span', { key: 'id', className: `${CORE_CLASS}-id`, children: node.id }),
									jsx('span', { key: 'state', className: `${CORE_CLASS}-state`, children: node.state }),
									attempts === '' ? null : jsx('span', { key: 'attempts', className: `${CORE_CLASS}-attempts`, children: attempts }),
								],
							}),
							jsx('span', { key: 'summary', className: `${CORE_CLASS}-summary`, title: summary, children: summary }),
							after === '' ? null : jsx('span', { key: 'after', className: `${CORE_CLASS}-after`, children: after }),
						],
					}),
				],
			})
		}

		/**
		 * The open board: the run's mode, where it is, what it is for, a row per
		 * node in the order the plan declares them, and the verdict when there is
		 * one.
		 * @param board - the plan.
		 * @returns the menu.
		 */
		function coreMenu(board) {
			const verdict = board.verdict
			const reasons = Array.isArray(verdict?.reasons) ? verdict.reasons.filter(item => typeof item === 'string' && item !== '') : []
			const missing = Array.isArray(verdict?.missing) ? verdict.missing.filter(item => typeof item === 'string' && item !== '') : []
			return jsxs('div', {
				className: `${CORE_CLASS}-menu`,
				role: 'dialog',
				'aria-label': 'Purifier core run',
				children: [
					jsxs('div', {
						key: 'head',
						className: `${CORE_CLASS}-head`,
						children: [
							jsx('span', { key: 'mode', className: `${CORE_CLASS}-mode`, children: String(board.mode ?? '') }),
							jsx('span', { key: 'phase', className: `${CORE_CLASS}-phase`, 'data-phase': board.phase, children: corePhaseText(board) }),
						],
					}),
					jsx('div', { key: 'objective', className: `${CORE_CLASS}-objective`, children: String(board.objective ?? '') }),
					jsx('ul', { key: 'nodes', className: `${CORE_CLASS}-nodes`, children: board.nodes.map(coreNodeRow) }),
					verdict === undefined || verdict === null ? null : jsxs('div', {
						key: 'verdict',
						className: `${CORE_CLASS}-verdict`,
						'data-verdict': verdict.verdict,
						children: [
							jsx('span', { key: 'word', className: `${CORE_CLASS}-verdictWord`, children: `verifier: ${verdict.verdict}` }),
							reasons.length === 0 ? null : jsx('span', { key: 'reasons', className: `${CORE_CLASS}-reasons`, children: reasons.join('; ') }),
							missing.length === 0 ? null : jsx('span', { key: 'missing', className: `${CORE_CLASS}-reasons`, children: `missing: ${missing.join('; ')}` }),
						],
					}),
				],
			})
		}

		/**
		 * The board's seat in the session head: a trigger that says how far the run
		 * has got, and the board it opens. It draws nothing for a Session with no
		 * plan, so every other Session's head is exactly the shell's.
		 * @param props - the slot's session share.
		 * @returns the control, or null when there is no plan to show.
		 */
		function CoreBoardSeat(props) {
			const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : null
			const [board, setBoard] = useState(null)
			const [open, setOpen] = useState(false)
			const root = useRef(null)

			useEffect(() => {
				if (sessionId === null || typeof window === 'undefined') return () => {}
				const seat = { sessionId, set: setBoard, timer: 0, call: null, alive: true, running: coreRunning(sessionId) }
				coreBoard.seats.add(seat)
				corePull(seat)
				return () => {
					seat.alive = false
					coreBoard.seats.delete(seat)
					if (seat.timer !== 0) window.clearTimeout(seat.timer)
					seat.call?.abort()
				}
			}, [sessionId])

			useEffect(() => {
				if (!open || typeof window === 'undefined') return () => {}
				// A press anywhere else closes the board, the way the shell's own
				// popovers close; Escape closes it and is taken, because an open
				// board is the thing the key is for until it is gone.
				const onPress = (event) => {
					const node = root.current
					if (node !== null && typeof node.contains === 'function' && node.contains(event.target)) return
					setOpen(false)
				}
				const onKey = (event) => {
					if (event.key !== 'Escape') return
					event.preventDefault()
					event.stopPropagation()
					setOpen(false)
				}
				window.addEventListener('pointerdown', onPress, true)
				window.addEventListener('keydown', onKey, true)
				return () => {
					window.removeEventListener('pointerdown', onPress, true)
					window.removeEventListener('keydown', onKey, true)
				}
			}, [open])

			if (TUNING.coreBoardEnabled !== 1 || board === null || board.nodes.length === 0) return null
			const settled = board.nodes.filter(node => CORE_SETTLED.has(node.state)).length
			return jsxs('div', {
				ref: root,
				className: CORE_CLASS,
				'data-phase': board.phase,
				children: [
					jsxs('button', {
						key: 'trigger',
						type: 'button',
						className: `${CORE_CLASS}-trigger`,
						'aria-expanded': open ? 'true' : 'false',
						title: String(board.objective ?? ''),
						onClick: () => setOpen(!open),
						children: [
							jsx('span', { key: 'dot', className: `${CORE_CLASS}-triggerDot`, 'aria-hidden': 'true' }),
							jsx('span', { key: 'label', className: `${CORE_CLASS}-label`, children: 'core' }),
							jsx('span', { key: 'count', className: `${CORE_CLASS}-count`, children: `${settled}/${board.nodes.length}` }),
							jsx('span', { key: 'chevron', className: `${CORE_CLASS}-chevron`, 'aria-hidden': 'true' }),
						],
					}),
					open ? coreMenu(board) : null,
				],
			})
		}

		/**
		 * Follow what wakes the boards: the Session list, whose running flags start
		 * and end a run, and the knob, which draws the boards or takes them away.
		 * @param ctx - client root context.
		 * @returns the disposer dropping every seat's timer and read.
		 */
		function installCoreBoard(ctx) {
			if (typeof window === 'undefined') return () => {}
			ctx.inject(['sessions'], (scoped) => {
				const sessions = scoped.get('sessions')
				if (sessions?.list == null || typeof sessions.list.subscribe !== 'function') return
				coreBoard.sessions = sessions
				scoped.effect(() => {
					const stop = sessions.list.subscribe(coreWake)
					coreWake()
					return () => {
						stop()
						coreBoard.sessions = null
					}
				}, 'purifier: core board sessions')
			})
			watchTuning(ctx, () => { for (const seat of coreBoard.seats) corePull(seat) })
			return () => {
				for (const seat of coreBoard.seats) {
					seat.alive = false
					if (seat.timer !== 0) window.clearTimeout(seat.timer)
					seat.call?.abort()
				}
				coreBoard.seats.clear()
			}
		}

		/**
		 * The core board: one control in the session head's action row, after the
		 * shell's own background-jobs list, and the effect that keeps it current.
		 */
		feature({
			id: 'core-board',
			effects: [{ label: 'purifier: core board', build: installCoreBoard }],
			slots: [{
				name: 'conversation.session.header.actions',
				options: { name: 'conversation.session.header.actions', id: 'purifier-core-board', order: 30 },
				occupant: CoreBoardSeat,
			}],
		})
