		/* ---------------------------------------------------------- the run edge */

		/**
		 * The run edge: the composer card's own right-hand margin as the card's action
		 * control while a turn is out — lit, and pressed to stop the turn.
		 *
		 * The shell draws that control as a single disc in the trailing corner: the
		 * arrow while there is something to send, the square while a turn is out. It
		 * also reports a running turn a second time, in a line of blue text after the
		 * last message — `深度求索中，用时 2 分 57 秒 ···` — a screen away from the
		 * card where the reader's hand is. While a turn is out the edge is both: the
		 * disc's one job, at the full height of the card, with the run's light on it.
		 *
		 * It exists only while a turn does. An idle composer has nothing running to
		 * report and nothing to stop, and a lit or tinted margin on it would say
		 * otherwise; it keeps the shell's own send disc in the corner where it always
		 * was, and the edge comes in with the run and goes with it.
		 *
		 * It carries no clock. A duration set down a 34px edge is a column of glyphs
		 * the reader has to stop and read, on the one control whose job is to be found
		 * and pressed; the light already says the turn is still going, and that is
		 * the whole of what the edge has to say about it. The length of the turn is
		 * the shell's own line after the last message, which stays where the shell
		 * writes it — the edge was never the place for a clock.
		 *
		 * It is a strip rather than a pill because that margin is the one part of the
		 * card that is already dead space — the field, the controls row and the dock
		 * all stop short of it — so the control takes no room the composer was using
		 * and reads as part of the card's own shape. The whole strip is the button.
		 *
		 * What a press does is never decided here. The shell's own disc stays in the
		 * tree, hidden by ink, and the edge reads it and presses it: its label, its
		 * disabled state and which glyph it holds are what the edge draws, and its
		 * handler is what runs. That one rule is what makes the edge the disc rather
		 * than a second control beside it — an empty draft cannot be sent, a turn
		 * with a draft waiting queues it, a turn with none stops — because every one
		 * of those is the shell's decision, made where the shell makes it. The press
		 * a run can take is a stop, or — with a draft typed while it runs — a queue.
		 */

		/** The strip's element, in the shell's own naming convention. */
		const FLOW_CLASS = 'dsh-purifier-flow'

		/**
		 * The shell's own action discs in a composer card, narrowed the way the
		 * composer sheet narrows them: `primary` is a local name several packages
		 * declare, and only the buttons that follow the controls row in the trailing
		 * group are the card's. There are two of them while a continuable subagent
		 * runs — the interrupt, then the primary — and one otherwise.
		 */
		const FLOW_DISCS = "[class*='_standardControls'] ~ [class*='_primary']"

		/**
		 * The Session list the running flag is read from, and every mounted edge, so
		 * a Session that starts or stops running wakes the one drawing it.
		 */
		const flow = { sessions: null }
		const flowSeats = new Set()

		/**
		 * Whether a Session is running, from the shell's own Session list — the one
		 * place the flag is published, and the same read the composer's own stop
		 * button is drawn from.
		 * @param sessionId - the Session, or null when the seat has none.
		 * @returns whether the list says it is running.
		 */
		function flowRunning(sessionId) {
			if (sessionId === null) return false
			return flow.sessions?.list?.getSnapshot?.()?.byId?.[sessionId]?.running === true
		}

		/**
		 * Stop the turn a Session is running, through the same face the shell's own
		 * stop disc uses.
		 *
		 * That face is not a prop of this slot. The shell's composer publishes `stop`
		 * to the entry it renders the bar from — the `conversation.composer.bar` slot's
		 * own inject — and a slot nested inside that bar, which is what this seat is,
		 * does not inherit it. What is reachable is what the shell's `stop` is made of:
		 * the Session's scope, the Conversation socket on it, and `cancel()`. That is
		 * the same call the shipped button makes, one indirection shallower, so an
		 * interrupted turn ends exactly the way the shell ends one.
		 *
		 * `props.stop` is still honoured when a host hands one down — a shell that
		 * publishes it into this slot is a shell this seat should not argue with — but
		 * it is the fallback rather than the plan.
		 * @param sessionId - the Session whose turn is out.
		 * @param props - the seat's own share, for a host that published a stop there.
		 * @returns whether a stop was actually asked for.
		 */
		function flowStop(sessionId, props) {
			if (typeof props?.stop === 'function') {
				props.stop()
				return true
			}
			if (sessionId === null) return false
			const scoped = typeof flow.sessions?.scope === 'function' ? flow.sessions.scope(sessionId) : undefined
			const conversation = scoped?.get?.('conversation')
			if (conversation === null || conversation === undefined || typeof conversation.cancel !== 'function') return false
			const answer = conversation.cancel()
			// `cancel` answers a promise; a rejection is the shell's business, not this
			// control's, and must not surface as an unhandled one.
			if (answer !== null && answer !== undefined && typeof answer.catch === 'function') void answer.catch(() => {})
			return true
		}

		/**
		 * What the shell's own disc would do if it were pressed now, read off the
		 * card it is drawn in.
		 *
		 * The disc is the shell's whole decision about the composer's action, and it
		 * publishes all of it in the tree: `disabled` while there is nothing it can do
		 * (an empty draft, an upload still going), the shipped square glyph while a
		 * press stops the turn, the arrow while it sends — and while a turn is out
		 * with a draft waiting, the arrow again, because the shell queues that draft
		 * rather than stopping the turn. The label names it in the reader's language.
		 *
		 * The disc the edge stands in for is the last one; the interrupt a continuable
		 * subagent adds before it is the press of last resort, taken only while the
		 * primary itself can do nothing.
		 * @param card - the composer card, or null before the seat has one.
		 * @returns the disc a press would reach (null when none can act), whether
		 * that press stops rather than sends, and the label naming it.
		 */
		function flowDisc(card) {
			const discs = card === null || typeof card.querySelectorAll !== 'function' ? [] : [...card.querySelectorAll(FLOW_DISCS)]
			const primary = discs.length > 0 ? discs[discs.length - 1] : null
			const halt = discs.length > 1 ? discs[0] : null
			const stops = (disc) => disc !== null && disc.querySelector(':scope > svg > rect') !== null
			const label = (disc) => (disc === null ? '' : disc.getAttribute('aria-label') ?? '')
			if (primary !== null && !primary.disabled) return { press: primary, stop: stops(primary), label: label(primary) }
			if (halt !== null && !halt.disabled) return { press: halt, stop: true, label: label(halt) }
			return { press: null, stop: stops(primary), label: label(primary) }
		}

		/**
		 * Read one seat's Session and tell it what the list says.
		 * @param seat - the mounted edge.
		 */
		function flowRead(seat) {
			if (!seat.alive) return
			seat.set(flowRunning(seat.sessionId))
		}

		/**
		 * Wake every edge whose Session started or stopped running, and tell the
		 * rest nothing: the list carries other Sessions' news too.
		 */
		function flowWake() {
			for (const seat of flowSeats) {
				const running = flowRunning(seat.sessionId)
				if (running === seat.running) continue
				seat.running = running
				flowRead(seat)
			}
		}

		/**
		 * The run edge: drawn while the composer's Session has a turn out, and at no
		 * other time.
		 *
		 * It is the composer card's own right-hand margin, brought to life: a strip as
		 * tall as the card, fused to its rounded edge rather than sitting in the
		 * controls row below the field.
		 *
		 * Two things are read, from two places, and neither is guessed. Whether a turn
		 * is out comes from the shell's Session list — that is what lights the edge.
		 * What a press does comes from the shell's own disc,
		 * through `flowDisc`, watched for as long as the seat is mounted: the arrow
		 * or the square, ready or not, and the label in the reader's language.
		 *
		 * `data-kind` says which glyph the edge draws: `stop`, or `send` while a
		 * draft typed during the run would be queued by the press.
		 * @param props - the slot's session share: the Session id, and a stop a host
		 * may publish for it.
		 * @returns the edge, or null while no turn is out or the knob turns it off.
		 */
		function FlowSeat(props) {
			const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : null
			const box = useRef(null)
			const enabled = TUNING.flowEnabled === 1
			// The list is read at render as well as written by the subscription below,
			// so the edge is right on the very first paint: a Session switched back to
			// mid-turn renders with the run already out, rather than after a second pass
			// the reader would see as a flash of nothing.
			const [running, setRunning] = useState(() => flowRunning(sessionId))
			const [disc, setDisc] = useState(() => ({ ready: false, stop: false, label: '' }))
			const [, setKnobs] = useState(0)
			const live = running || flowRunning(sessionId)
			// Whether the edge is in the card at all: the knob, a Session to act for, and
			// a turn out on it. The effects below are keyed to it, because the element
			// they reach for exists only while it holds.
			const drawn = enabled && sessionId !== null && live

			useEffect(() => {
				if (typeof window === 'undefined') return () => {}
				const seat = { sessionId, set: setRunning, knobs: setKnobs, alive: true, running: flowRunning(sessionId) }
				flowSeats.add(seat)
				flowRead(seat)
				return () => {
					seat.alive = false
					flowSeats.delete(seat)
				}
			}, [sessionId])

			// The shell's disc, followed for as long as the edge stands in for it. Its
			// state is all attributes and children — `disabled`, the label, which glyph
			// it holds — so a mutation watch on the card is the whole subscription, and
			// it costs one read of two buttons per change. The read is kept only when it
			// differs, so a keystroke that changes nothing about the disc re-renders
			// nothing.
			useEffect(() => {
				const node = box.current
				const card = node === null || node === undefined || typeof node.closest !== 'function' ? null : node.closest('[data-composer-card]')
				if (card === null || typeof window === 'undefined' || typeof window.MutationObserver !== 'function') return () => {}

				/**
				 * Put the strip's corner mark on the line the row's own controls keep.
				 *
				 * The controls line is not a constant of the card: the 0.2 shell drew a
				 * 36px row around 28px controls (20px from the card's foot), while 0.3
				 * draws a 44px row around 32px controls (24px from the foot). Reading
				 * the trailing group's actual centre instead of hard-coding a foot
				 * inset keeps the mark, its hover box and the microphone on one line in
				 * either build. The stylesheet's 20px fallback is the 0.2 line.
				 */
				const align = () => {
					if (node === null || node === undefined || typeof card.getBoundingClientRect !== 'function') return
					const row = typeof card.querySelector === 'function' ? card.querySelector("[class*='_row']") : null
					const controls = row === null ? null : row.querySelector("[class*='_trailing']") ?? row
					if (controls === null || typeof controls.getBoundingClientRect !== 'function') return
					const frame = card.getBoundingClientRect()
					const line = controls.getBoundingClientRect()
					if (!(frame.height > 0) || !(line.height > 0)) return
					const next = `${Math.round((frame.bottom - (line.top + line.height / 2)) * 10) / 10}px`
					if (typeof node.style?.setProperty === 'function' && node.style.getPropertyValue('--purifier-action-center') !== next) {
						node.style.setProperty('--purifier-action-center', next)
					}
				}
				const read = () => {
					align()
					const next = flowDisc(card)
					const ready = next.press !== null
					setDisc((held) => (held.ready === ready && held.stop === next.stop && held.label === next.label ? held : { ready, stop: next.stop, label: next.label }))
				}
				const watch = new window.MutationObserver(read)
				watch.observe(card, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled', 'aria-label'] })
				const resize = typeof window.ResizeObserver === 'function' ? new window.ResizeObserver(align) : null
				if (resize !== null && typeof resize.observe === 'function') resize.observe(card)
				read()
				return () => {
					watch.disconnect()
					if (resize !== null && typeof resize.disconnect === 'function') resize.disconnect()
				}
			}, [drawn])

			if (!drawn) return null

			// A turn whose disc can do nothing — the shell drew no stop it could press —
			// is still a turn the edge can stop: the Session's own cancel is the same
			// call the shell's stop is made of. So a drawn edge always has a press.
			const stop = disc.stop || !disc.ready
			const label = disc.label !== '' ? disc.label : (stop ? '停止' : '发送')

			// The press is the shell's disc, pressed: its handler decides between send,
			// queue and stop, exactly as it would for the pointer it was drawn for. The
			// disc is read again at the press rather than taken from the last render,
			// because a draft typed a moment ago is what turns a stop into a send.
			const press = () => {
				const node = box.current
				const card = node === null || node === undefined || typeof node.closest !== 'function' ? null : node.closest('[data-composer-card]')
				const current = flowDisc(card)
				if (current.press !== null) {
					current.press.click()
					return
				}
				if (flowRunning(sessionId)) flowStop(sessionId, props)
			}

			return jsxs('button', {
				ref: box,
				type: 'button',
				className: FLOW_CLASS,
				'data-kind': stop ? 'stop' : 'send',
				'aria-label': label,
				title: label,
				// The pointer must not take the caret out of the composer on its way
				// to the control, which is the same bargain the shell's own buttons
				// make.
				onMouseDown: (event) => { event.preventDefault() },
				onClick: press,
				children: [
					jsx('span', { key: 'light', className: `${FLOW_CLASS}-light`, 'aria-hidden': 'true' }),
					jsx('span', { key: 'glyph', className: `${FLOW_CLASS}-${stop ? 'stop' : 'send'}`, 'aria-hidden': 'true' }),
				],
			})
		}

		/**
		 * Follow what wakes the edge: the Session list, whose running flags start and
		 * end a turn. A seat reads the flag on mount as well, because the run may have
		 * started before React rendered it — a Session switched back to mid-turn is
		 * exactly that case.
		 * @param ctx - client root context.
		 * @returns the disposer dropping the watch and every seat.
		 */
		function installFlow(ctx) {
			if (typeof window === 'undefined') return () => {}
			ctx.inject(['sessions'], (scoped) => {
				const sessions = scoped.get('sessions')
				if (sessions?.list == null || typeof sessions.list.subscribe !== 'function') return
				flow.sessions = sessions
				scoped.effect(() => {
					const stop = sessions.list.subscribe(flowWake)
					flowWake()
					return () => {
						stop()
						flow.sessions = null
					}
				}, 'purifier: flow sessions')
			})
			// A knob that moves re-renders every edge — the switch draws or removes it —
			// and then wakes the ones whose run changed meanwhile.
			watchTuning(ctx, () => {
				for (const seat of flowSeats) if (seat.alive) seat.knobs((count) => count + 1)
				flowWake()
			})
			return () => {
				for (const seat of flowSeats) seat.alive = false
				flowSeats.clear()
			}
		}

		/**
		 * The run edge: the composer card's own right-hand margin as the card's action
		 * control while a turn is out, and nothing while one is not. It claims the card's
		 * floating-entry slot — the box the shell renders inside the card and above
		 * the field — because what it is is part of the card rather than an item of
		 * the row: the sheet hangs it the full height of that box, against the edge,
		 * so it needs no measuring of the card and takes no room from the field.
		 */
		feature({
			id: 'flow',
			effects: [{ label: 'purifier: run edge', build: installFlow }],
			slots: [{
				name: 'conversation.input.overlay',
				options: { name: 'conversation.input.overlay', id: 'purifier-flow', order: 5 },
				occupant: FlowSeat,
			}],
		})
