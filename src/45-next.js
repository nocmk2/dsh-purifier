		/* -------------------------------------------------------- the next prompts */

		/**
		 * Three things to say next, on a tab at the composer's own edge.
		 *
		 * A turn ends and the composer is empty. That is the moment the reader is
		 * deciding what to ask for, and the deciding is the expensive part — more
		 * expensive than the typing, which the completion already helps with once
		 * there is a draft to continue. So when a turn that was out in this Session
		 * stops being out, the host is asked for three things the reader could send,
		 * and the answer is drawn as a tab sitting on the composer card's top edge,
		 * directly above the first character of the draft it would become. A Session
		 * the page did not watch run — a reload, a fork, one opened from the sidebar
		 * after its turn ended — is asked about on first sight instead, because the
		 * transition this feature listens for happened before the seat existed. It is
		 * one ask per Session per page, and the host answers nothing when the log's
		 * last word is the user's rather than the assistant's.
		 *
		 * Tab opens it. The panel that unfolds is the same three as three rows, each
		 * with the move it makes and the message itself, and the reader picks one by
		 * pointer, by arrow and Enter, or by the row's own digit. What a pick does is
		 * put the message in the draft through the shell's own insertion and nothing
		 * else: it is never sent. A message a model wrote is a message the reader
		 * should get to read once more before it leaves, and the one key that sends
		 * belongs to the shell.
		 *
		 * The tab is only ever drawn over an empty draft, which is what keeps it out
		 * of the completion's way: the ghost is a continuation of what is written, and
		 * this is a question about what to write. The two are the same key's business
		 * at different moments, and neither ever has something to offer at the other's.
		 */

		/** Presentation hooks for the tab and the panel; see the stylesheet. */
		const NEXT_CLASS = 'dsh-purifier-next'

		/** Where the three are asked for. Same fence as the completion's route. */
		const NEXT_ROUTE = '/purifier/next'

		/**
		 * The composer's editable, read through the completion's own pair rather than
		 * again here: there is one field, and one definition of where it is and
		 * whether it holds the caret. See the completion above.
		 */
		const NEXT_INPUT = COMPLETE_INPUT

		/**
		 * How long the composer waits after a turn ends — or after it first sees a
		 * Session whose turn is already over — before asking. The running flag drops
		 * before the transcript it belongs to is committed, so a question asked on the
		 * same tick races the write it is about; this is the small patience that loses
		 * the race rarely enough that the retry below stays rare.
		 */
		const NEXT_SETTLE_MS = 400

		/** How long the one retry waits, when the log said the turn was not over yet. */
		const NEXT_RETRY_MS = 1400

		/**
		 * How many times one turn's ending may be asked about: the ask, and the one
		 * retry. A third would be a button the reader did not press.
		 */
		const NEXT_ASKS = 2

		/** How many Sessions' answers are kept, so a Session switched back to has its tab. */
		const NEXT_KEEP = 16

		/**
		 * What each Session's tab has to draw, by Session id.
		 *
		 * It lives outside the render because it outlives the seat: the answer belongs
		 * to the turn that ended, not to the element showing it, so a reader who
		 * switches to another Session and back finds the tab they left. It is bounded
		 * because a page open all week visits a lot of Sessions, and the oldest answer
		 * is the one nobody is coming back for.
		 */
		const NEXT_HELD = new Map()

		/** Every mounted seat, so an answer that lands wakes the one waiting for it. */
		const NEXT_SEATS = new Set()

		/** The two lines this feature writes, in the language the shell is read in. */
		function nextCopy(language) {
			return language === 'zh'
				? {
						label: '下一步',
						asking: '正在想下一步…',
						move: '移动',
						take: '填入',
						close: '关闭',
						again: '换一批',
						list: '接着可以这样说',
						open: '展开三条下一步建议',
						kinds: { carry: '继续', check: '核对', open: '补完' },
					}
				: {
						label: 'Next steps',
						asking: 'Thinking of what comes next…',
						move: 'move',
						take: 'insert',
						close: 'close',
						again: 'More',
						list: 'What you could say next',
						open: 'Show three suggested next messages',
						kinds: { carry: 'Continue', check: 'Check', open: 'Follow up' },
					}
		}

		/**
		 * The kinds the host answers with, which are the three directions this
		 * feature is a choice between: carry the work on, check it, open what was
		 * left unfinished. They are drawn rather than inferred from the order, so an
		 * answer that only names them for two of the three shows a chip on two.
		 * Anything the host sends that is not one of these is not drawn.
		 */
		const NEXT_KINDS = new Set(['carry', 'check', 'open'])

		/** Whether the tab is drawn at all. */
		function nextOn() {
			return TUNING.nextEnabled === 1
		}

		/**
		 * One Session's held answer, made on first sight.
		 *
		 * Everything that has to outlive a render lives here rather than in a ref:
		 * the answer, the wait, and the handful of values the document listeners read
		 * — what is open, which row is picked, the draft, the shell's actions and the
		 * node they are drawn in. A listener is installed once and answers keys for as
		 * long as the seat is up, so what it reads has to be current at the key rather
		 * than at the render that installed it, and a record keyed by Session is the
		 * one place both ends can reach. Three flags belong to the record rather than to a
		 * turn: `opened` is the one look this page takes at a Session on first sight, so
		 * opening it again asks nothing more; `retry` is whether an `unfinished` answer is
		 * worth waiting out — a turn's ending is, an opened Session is not; and `quiet`
		 * keeps an open ask from drawing a thinking tab over a conversation it may have
		 * nothing to say about.
		 * @param sessionId - the Session the composer is in.
		 * @param running - whether a turn was out when the record was made; the flag
		 * every later read is compared against, so a turn that ends is a transition
		 * rather than a state.
		 * @returns the record every read and write of this Session's tab goes through.
		 */
		function nextHeld(sessionId, running = false) {
			let held = NEXT_HELD.get(sessionId)
			if (held === undefined) {
				held = {
					state: 'idle', prompts: [], avoid: [], asks: 0, timer: 0, call: null, retry: true, quiet: false,
					opened: false, running, box: null, open: false, sel: 0, draft: '', actions: null, setOpen: null, setSel: null,
				}
				NEXT_HELD.set(sessionId, held)
				while (NEXT_HELD.size > NEXT_KEEP) NEXT_HELD.delete(NEXT_HELD.keys().next().value)
			}
			return held
		}

		/**
		 * Tell every seat showing this Session that its answer moved. A seat reads the
		 * held record at render, so this is the whole of how a fetch that lands becomes
		 * a tab on screen.
		 * @param sessionId - the Session whose answer changed.
		 */
		function nextWake(sessionId) {
			for (const seat of NEXT_SEATS) {
				if (seat.alive && seat.sessionId === sessionId) seat.wake((count) => count + 1)
			}
		}

		/** Drop the wait, and the request the wait became. */
		function nextCancel(held) {
			if (held.timer !== 0) {
				window.clearTimeout(held.timer)
				held.timer = 0
			}
			const call = held.call
			held.call = null
			if (call !== null) call.abort()
		}

		/**
		 * The answer as the tab and the panel draw it: at most three, each with a
		 * message in it, no two the same, and the kind of move it makes when the
		 * host named one of the three this draws chips for. Everything else the host
		 * may have sent is dropped here rather than drawn and guarded at every use.
		 * @param answer - the route's JSON answer, or null when there was none.
		 * @returns the prompts, in the order they were offered.
		 */
		function nextKept(answer) {
			const list = Array.isArray(answer?.prompts) ? answer.prompts : []
			const kept = []
			for (const one of list) {
				if (one === null || typeof one !== 'object') continue
				const text = typeof one.text === 'string' ? one.text.trim() : ''
				if (text === '') continue
				if (kept.some((held) => held.text === text)) continue
				const kind = typeof one.kind === 'string' && NEXT_KINDS.has(one.kind) ? one.kind : ''
				kept.push({ kind, title: typeof one.title === 'string' ? one.title.trim() : '', text })
				if (kept.length === 3) break
			}
			return kept
		}

		/**
		 * Ask the host for three things to say next, and hand them to the tab.
		 *
		 * Every gate is read at the answer rather than trusted from the schedule: a
		 * request takes seconds, which is also seconds in which the reader can send
		 * something, and a tab drawn for a turn that has been superseded is worse than
		 * no tab — it would be answering a question nobody asked any more.
		 * @param sessionId - the Session the composer is in.
		 * @param held - that Session's held record.
		 */
		async function nextAsk(sessionId, held) {
			held.timer = 0
			if (!nextOn()) return
			held.asks += 1
			// A quiet ask is the one made on first sight of a Session. There is no turn
			// the reader just watched end, and a tab saying "thinking" over a
			// conversation that may have nothing to say is a thing that appears and
			// goes; this ask draws when it has something to draw, and not before.
			if (!held.quiet) {
				held.state = 'asking'
				nextWake(sessionId)
			}
			const call = new AbortController()
			held.call = call
			let answer = null
			try {
				const response = await window.fetch(NEXT_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ session: sessionId, language: FORM_LANGUAGE, avoid: held.avoid }),
					signal: call.signal,
				})
				if (response.ok) answer = await response.json()
			} catch {
				// Aborted, offline, refused, or a body that is not JSON. Three
				// suggestions that do not arrive are the ordinary case — nothing is
				// waiting on this — so the only thing to do is draw no tab.
				answer = null
			}
			// Superseded while it was out: a newer ask owns the record now, and this
			// answer describes a turn that is already two turns old.
			if (held.call !== call) return
			held.call = null
			if (call.signal.aborted) return
			const prompts = nextKept(answer)
			if (prompts.length === 0) {
				// `unfinished` is the one reason worth asking again, and only when the
				// ask came from a turn that had just ended: the log had not yet
				// committed the answer the reader just watched arrive, so the question
				// was asked of a turn that is not over. An ask made because a Session
				// was opened is not raced that way — the log is already written — so a
				// user's last word there is the answer, not a wait.
				if (answer?.reason === 'unfinished' && held.retry && held.asks < NEXT_ASKS) {
					// Still the truth while it waits: the tab keeps its thinking face
					// rather than going out and coming back, which would read as a
					// failure and a second try rather than as one slow answer.
					held.timer = window.setTimeout(() => { void nextAsk(sessionId, held) }, NEXT_RETRY_MS)
					return
				}
				held.state = 'idle'
				nextWake(sessionId)
				return
			}
			held.state = 'ready'
			held.prompts = prompts
			// What was offered is what the next ask must not offer again, so the one
			// control the panel carries — ask for three others — has something to say.
			held.avoid = prompts.map((one) => one.text)
			nextWake(sessionId)
		}

		/**
		 * A turn has ended, or a Session has been opened after one: wait out the
		 * settle, then ask.
		 * @param sessionId - the Session the composer is in.
		 * @param held - that Session's held record.
		 * @param retry - whether an `unfinished` answer is worth asking about again.
		 * A turn that has just ended can be racing the log's write; a Session opened
		 * after the fact cannot, so its ask is answered once and no more.
		 * @param quiet - whether the ask draws its thinking tab. An opened Session does
		 * not: there is no turn the reader just watched end, and the ask may have
		 * nothing at all to say.
		 */
		function nextSchedule(sessionId, held, retry = true, quiet = false) {
			nextCancel(held)
			held.asks = 0
			held.retry = retry
			held.quiet = quiet
			held.timer = window.setTimeout(() => { void nextAsk(sessionId, held) }, Math.max(0, NEXT_SETTLE_MS))
		}

		/**
		 * A turn has started: the answer the tab is holding was about the work as it
		 * stood before it, so it goes — and so does the ask still out for it, because
		 * nobody is waiting for it any more.
		 * @param sessionId - the Session the composer is in.
		 * @param held - that Session's held record.
		 */
		function nextReset(sessionId, held) {
			nextCancel(held)
			held.asks = 0
			held.avoid = []
			if (held.state === 'idle' && held.prompts.length === 0) return
			held.state = 'idle'
			held.prompts = []
			nextWake(sessionId)
		}

		/**
		 * Ask again, for three others. The avoid list is what makes it that rather
		 * than the same three: the host is told what has already been offered.
		 * @param sessionId - the Session the composer is in.
		 * @param held - that Session's held record.
		 */
		function nextAgain(sessionId, held) {
			nextCancel(held)
			held.asks = 1
			held.retry = true
			held.quiet = false
			void nextAsk(sessionId, held)
		}

		/**
		 * Open the panel and put it away.
		 *
		 * Both write the record before the render: a listener reads the record at the
		 * key, and a key that arrives in the same tick as the one that opened the panel
		 * — Tab then Enter, the way the pair is actually pressed — has to see the panel
		 * already open rather than wait a render to be told.
		 * @param held - the Session's record.
		 */
		function nextOpen(held) {
			held.open = true
			if (typeof held.setOpen === 'function') held.setOpen(true)
		}

		/**
		 * Put the panel away. The pick is left where it was, so a panel opened again
		 * opens on the row the reader was last looking at.
		 * @param held - the Session's record.
		 */
		function nextClose(held) {
			held.open = false
			if (typeof held.setOpen === 'function') held.setOpen(false)
		}

		/**
		 * Move the pick to one row.
		 * @param held - the Session's record.
		 * @param index - the row to pick, already wrapped into range.
		 */
		function nextPick(held, index) {
			held.sel = index
			if (typeof held.setSel === 'function') held.setSel(index)
		}

		/**
		 * Put one of the three in the draft, through the shell's own asynchronous
		 * insertion — the same call the completion takes, for the same reasons: the
		 * shell decides whether the draft still holds the span the text was drawn for,
		 * whether the editor is locked, and how the write joins the undo history.
		 *
		 * Nothing is sent. The reader has the message in front of them, in the field
		 * they type in, with the caret after it: the send is theirs, as it is for
		 * anything else in that field.
		 * @param held - the Session's record: what is open, and the shell's actions.
		 * @param prompt - the one taken, or undefined when the row is not there.
		 */
		function nextTake(held, prompt) {
			nextClose(held)
			const actions = held.actions
			if (actions === null || prompt === undefined) return
			if (typeof actions.captureInsertion !== 'function' || typeof actions.insertText !== 'function') return
			actions.insertText(prompt.text, actions.captureInsertion())
		}

		/**
		 * Watch the document while the seat is mounted: the one key that opens the
		 * panel, and every key that walks it.
		 *
		 * The listener sits on the window in the capture phase, ahead of the composer's
		 * own keymap — that keymap is Lexical commands dispatched from a listener on
		 * the editable, so a capture-phase listener above the editable is what gets to
		 * answer Tab first. It claims Tab only while it has something to open, and only
		 * over an empty draft: with a draft in the field, or a completion ghost on the
		 * line, Tab is the shell's and the completion's, and this lets it pass.
		 *
		 * It runs after the completion's own listener, which is mounted first — this
		 * seat's `order` is the larger — and that is what `defaultPrevented` is read
		 * for: a key another listener has already answered is not this one's to answer
		 * again. The one case it exists for is Tab taken by a ghost in the same tick,
		 * where the draft this seat read is one keystroke out of date.
		 * @param sessionId - the Session the seat was mounted for.
		 * @returns the disposer removing every listener.
		 */
		function nextWatch(sessionId) {
			const onKeyDown = (event) => {
				if (event.isTrusted === false) return
				// A key another listener has already answered is not this one's to answer
				// again, and that is the whole rule: the completion taking a ghost with
				// Tab, the vim layer taking it for a stop in NORMAL, or the shell taking
				// Escape. This listener is installed after those, which is what makes the
				// flag worth reading and the order worth relying on.
				if (event.defaultPrevented) return
				// Read at the key rather than closed over at the install: the record is
				// what the render writes the draft and the open flag into, and a listener
				// holding a copy of those would answer the key before last.
				const held = nextHeld(sessionId)
				if (held.open) {
					// The panel is open: the three are the only thing on screen that is
					// being chosen between, so the keys that walk them are claimed. Every
					// other key passes through — typing closes the panel by emptying the
					// draft's emptiness, which is a state this does not have to police.
					if (held.state !== 'ready' || held.prompts.length === 0) return
					const count = held.prompts.length
					const take = (index) => {
						event.preventDefault()
						event.stopPropagation()
						nextTake(held, held.prompts[index])
					}
					if (event.code === 'Escape') {
						event.preventDefault()
						event.stopPropagation()
						nextClose(held)
						return
					}
					if (event.code === 'Tab' || event.code === 'ArrowDown' || event.code === 'ArrowUp') {
						event.preventDefault()
						event.stopPropagation()
						const step = event.code === 'ArrowUp' || (event.code === 'Tab' && event.shiftKey) ? count - 1 : 1
						nextPick(held, (held.sel + step) % count)
						return
					}
					if (event.code === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
						take(held.sel)
						return
					}
					const digit = /^Digit([1-9])$/.exec(event.code)
					if (digit !== null && Number(digit[1]) <= count) take(Number(digit[1]) - 1)
					return
				}
				if (event.code !== 'Tab' || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return
				if (held.state !== 'ready' || held.prompts.length === 0) return
				// A ghost on the line keeps Tab: it is mid-sentence, and this is not.
				if (complete.text !== '') return
				if (held.draft.trim() !== '') return
				const editable = completeEditable()
				if (editable === null || !completeFocused(editable)) return
				event.preventDefault()
				event.stopPropagation()
				nextPick(held, 0)
				nextOpen(held)
			}
			// A focus that has left the card closes the panel, because a menu standing
			// over a field nobody is in is a menu the next key would walk instead of the
			// page's. A focus the seat cannot place — a node it does not have, a target
			// the page never named — is left alone: closing on a guess would take the
			// panel away under a pointer that never left it.
			const onFocusOut = (event) => {
				const held = nextHeld(sessionId)
				if (!held.open) return
				const node = held.box
				const to = event.relatedTarget
				if (node === null || node === undefined || typeof node.contains !== 'function') return
				if (to !== null && to !== undefined && node.contains(to)) return
				const card = typeof node.closest === 'function' ? node.closest('[data-composer-card]') : null
				if (card !== null && to !== null && to !== undefined && card.contains(to)) return
				nextClose(held)
			}
			window.addEventListener('keydown', onKeyDown, true)
			document.addEventListener('focusout', onFocusOut)
			return () => {
				window.removeEventListener('keydown', onKeyDown, true)
				document.removeEventListener('focusout', onFocusOut)
			}
		}

		/**
		 * The tab's seat: the shell's floating-entry slot, which renders inside the
		 * composer card above the field.
		 *
		 * It reads the turn from the shell's own session snapshot — `running` — rather
		 * than subscribing to the Session list the way the run edge does: the seat is
		 * session-scoped, so the flag is already published to it, and the transition
		 * that matters is this Session's own. The answer it draws is read from the
		 * module's held record, which is what lets a fetch that lands while the reader
		 * is elsewhere still be there when they come back. A seat that mounts on a
		 * Session whose turn has already ended has no transition to read, so its first
		 * sight of the record is what asks — see the effect below.
		 * @param props - the slot's session share: the Session id, the input and session
		 * hooks, and the shell's input actions.
		 * @returns the tab and its panel, or null when there is nothing to draw.
		 */
		function NextSeat(props) {
			const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : null
			const useInput = typeof props?.useInput === 'function' ? props.useInput : nextNoHook
			const useSession = typeof props?.useSession === 'function' ? props.useSession : nextNoHook
			const draft = useInput((state) => state.draft) ?? ''
			const phase = useInput((state) => state.phase) ?? 'inert'
			const running = useSession((state) => state.running) === true
			const box = useRef(null)
			const [, wake] = useState(0)
			const [open, setOpen] = useState(false)
			const [sel, setSel] = useState(0)
			// The record is the seat's outside-the-render half: the answer, the wait,
			// and what the document listeners read. It is made once per Session — with
			// the turn's own flag, so a turn that ends is a transition and a seat that
			// mounted mid-turn is not one — and republished from this render below.
			const held = sessionId === null ? null : nextHeld(sessionId, running)

			if (held !== null) {
				held.draft = draft
				held.sel = sel
				held.open = open
				held.actions = props?.inputActions ?? null
				held.setOpen = setOpen
				held.setSel = setSel
			}

			const ready = held !== null && held.state === 'ready' && held.prompts.length > 0
			const asking = held !== null && held.state === 'asking'
			// The one shape the tab is drawn in: the switch is on, a turn is not out,
			// the composer's line is the plain one, and the draft is empty — a tab over
			// a draft would be offering to replace what the reader is already writing.
			const drawn = nextOn() && sessionId !== null && !running && phase === 'plain' && draft.trim() === '' && (ready || asking)

			useEffect(() => {
				if (typeof window === 'undefined') return () => {}
				const seat = { sessionId, wake, alive: true }
				NEXT_SEATS.add(seat)
				return () => {
					seat.alive = false
					NEXT_SEATS.delete(seat)
				}
			}, [sessionId])

			useEffect(() => {
				if (sessionId === null || held === null) return
				const before = held.running
				held.running = running
				// The first sight of a Session in this page is the composer that was
				// already standing when the page got here — a reload, a fork, a Session
				// opened from the sidebar. The turn it belongs to may have ended before
				// this seat existed, so the transition below never fires; ask once, and
				// let the host read the log and answer nothing when the last word is the
				// user's. A Session the page watched run has its flag already true, and
				// the transition is what asks for it.
				if (!held.opened) {
					held.opened = true
					if (nextOn() && !running && held.state === 'idle' && held.prompts.length === 0) nextSchedule(sessionId, held, false, true)
				}
				if (running) {
					// A turn that started makes the answer stale. A seat that mounted
					// mid-turn has nothing to make stale: the record was made with the
					// flag already true, so there is no transition to read.
					if (before !== true) nextReset(sessionId, held)
					return
				}
				if (before === true) nextSchedule(sessionId, held)
			}, [running, sessionId])

			// A tab is drawn over an empty draft and withdrawn when the draft is no
			// longer empty, so the panel goes with it: a panel open above a draft the
			// reader has started typing is a menu over the thing it is offering to say.
			useEffect(() => {
				if (!open || drawn) return
				if (held !== null) held.open = false
				setOpen(false)
			}, [open, drawn])

			useEffect(() => {
				if (sessionId === null || typeof window === 'undefined') return () => {}
				const record = nextHeld(sessionId)
				record.box = box.current
				const stop = nextWatch(sessionId)
				return () => {
					stop()
					record.box = null
				}
			}, [sessionId])

			// The tab lands on the composer's text column rather than on a number this
			// sheet would have to guess: the field's own left edge plus its own padding
			// is where the first character of a draft stands, and the tab is drawn
			// directly above that character.
			useEffect(() => {
				const node = box.current
				if (node === null || node === undefined || typeof window === 'undefined') return () => {}
				const card = typeof node.closest === 'function' ? node.closest('[data-composer-card]') : null
				if (card === null) return () => {}
				const measure = () => {
					const editable = card.querySelector(NEXT_INPUT)
					if (editable === null) return
					const style = window.getComputedStyle(editable)
					const inset = editable.getBoundingClientRect().left + (parseFloat(style.paddingLeft) || 0) - card.getBoundingClientRect().left
					node.style.setProperty('--dsh-purifier-next-inset', `${Math.max(0, Math.round(inset))}px`)
				}
				measure()
				window.addEventListener('resize', measure)
				return () => window.removeEventListener('resize', measure)
			}, [])

			if (!drawn) return null

			const copy = nextCopy(FORM_LANGUAGE)
			const prompts = ready ? held.prompts : []
			const at = Math.min(sel, Math.max(0, prompts.length - 1))
			const panelOpen = ready && open
			return jsxs('div', {
				ref: box,
				className: NEXT_CLASS,
				'data-open': panelOpen ? 'true' : 'false',
				'data-state': asking ? 'asking' : 'ready',
				children: [
					jsxs('div', {
						key: 'panel',
						className: `${NEXT_CLASS}-panel`,
						role: 'listbox',
						'aria-label': copy.list,
						'aria-hidden': panelOpen ? 'false' : 'true',
						children: [
							jsx('div', {
								key: 'rows',
								className: `${NEXT_CLASS}-rows`,
								children: prompts.map((prompt, index) => jsxs('div', {
									key: `row${index}`,
									className: `${NEXT_CLASS}-row`,
									role: 'option',
									'aria-selected': index === at ? 'true' : 'false',
									'data-active': index === at ? 'true' : 'false',
									// Which of the three directions this row is, as the host named
									// it: the drawn chip is the reader's version, and this is the
									// same fact before translation.
									'data-kind': prompt.kind,
									// The pointer must not take the caret out of the composer on
									// its way to a row: the click is the gesture, the focus is not.
									onMouseDown: (event) => { event.preventDefault() },
									onMouseEnter: () => setSel(index),
									onClick: () => nextTake(held, prompt),
									children: [										jsxs('span', {
											key: 'body',
											className: `${NEXT_CLASS}-body`,
											children: [
												// The head: the kind of move this row is, and the model's
												// own two to four words for it. A row whose answer named no
												// kind draws the title alone — a guessed chip beside a
												// message would be this feature asserting a direction the
												// suggestion may not have.
												prompt.kind === '' && prompt.title === '' ? null : jsxs('span', {
													key: 'head',
													className: `${NEXT_CLASS}-head`,
													children: [
														prompt.kind === '' ? null : jsx('span', {
															key: 'kind',
															className: `${NEXT_CLASS}-kind`,
															children: copy.kinds[prompt.kind],
														}),
														prompt.title === '' ? null : jsx('span', {
															key: 'title',
															className: `${NEXT_CLASS}-title`,
															children: prompt.title,
														}),
													],
												}),
												jsx('span', { key: 'text', className: `${NEXT_CLASS}-text`, children: prompt.text }),
											],
										}),
										jsx('span', { key: 'index', className: `${NEXT_CLASS}-index`, children: String(index + 1) }),
									],
								})),
							}),
							jsxs('div', {
								key: 'foot',
								className: `${NEXT_CLASS}-foot`,
								children: [
									jsxs('span', {
										key: 'hints',
										className: `${NEXT_CLASS}-hints`,
										children: [
											jsx('span', { key: 'keys', className: `${NEXT_CLASS}-kbd`, children: '↑↓' }),
											jsx('span', { key: 'move', children: copy.move }),
											jsx('span', { key: 'enter', className: `${NEXT_CLASS}-kbd`, children: '↵' }),
											jsx('span', { key: 'take', children: copy.take }),
											jsx('span', { key: 'esc', className: `${NEXT_CLASS}-kbd`, children: 'esc' }),
											jsx('span', { key: 'close', children: copy.close }),
										],
									}),
									jsx('button', {
										key: 'again',
										type: 'button',
										className: `${NEXT_CLASS}-again`,
										onMouseDown: (event) => { event.preventDefault() },
										onClick: () => nextAgain(sessionId, held),
										children: copy.again,
									}),
								],
							}),
						],
					}),
					jsxs('button', {
						key: 'tab',
						type: 'button',
						className: `${NEXT_CLASS}-tab`,
						'data-busy': asking ? 'true' : 'false',
						'aria-haspopup': 'listbox',
						'aria-expanded': panelOpen ? 'true' : 'false',
						'aria-label': copy.open,
						title: copy.open,
						onMouseDown: (event) => { event.preventDefault() },
						onClick: () => {
							if (!ready) return
							nextPick(held, 0)
							if (open) nextClose(held)
							else nextOpen(held)
						},
						children: [
							asking ? null : jsx('span', { key: 'key', className: `${NEXT_CLASS}-key`, children: panelOpen ? 'Esc' : 'Tab' }),
							jsx('span', { key: 'label', className: `${NEXT_CLASS}-label`, children: asking ? copy.asking : copy.label }),
							asking ? jsx('span', { key: 'light', className: `${NEXT_CLASS}-light`, 'aria-hidden': 'true' }) : null,
						],
					}),
				],
			})
		}

		/**
		 * The hook a seat reads through when a host published none: it answers
		 * undefined and never changes, so a shell that mounts this seat with a partial
		 * share draws nothing rather than throwing on a missing hook. It is a real hook
		 * — the count has to stay the same across every render of the seat — which is
		 * why it is one and not a plain function.
		 * @returns undefined, always.
		 */
		function nextNoHook() {
			const [held] = useState(undefined)
			return held
		}

		/**
		 * Follow what wakes the seat: the settings projection, which turns the tab on
		 * and off and is read at render.
		 * @param ctx - client root context.
		 * @returns the disposer dropping every seat and every wait.
		 */
		function installNext(ctx) {
			if (typeof window === 'undefined') return () => {}
			watchTuning(ctx, () => {
				for (const seat of NEXT_SEATS) if (seat.alive) seat.wake((count) => count + 1)
			})
			return () => {
				for (const seat of NEXT_SEATS) seat.alive = false
				NEXT_SEATS.clear()
				for (const held of NEXT_HELD.values()) nextCancel(held)
			}
		}

		/**
		 * The tab claims the composer card's floating-entry slot — the box the shell
		 * renders inside the card and above the field — because what it is is part of
		 * the card rather than an item of the row: it is drawn on the card's own top
		 * edge, above the character the draft would start at, and it takes no room from
		 * the field. Its `order` puts it after the completion's seat, which is what
		 * makes that seat's Tab run first and this one read `defaultPrevented`.
		 */
		feature({
			id: 'next',
			effects: [{ label: 'purifier: next prompts', build: installNext }],
			slots: [{
				name: 'conversation.input.overlay',
				options: { name: 'conversation.input.overlay', id: 'purifier-next', order: 15 },
				occupant: NextSeat,
			}],
		})
