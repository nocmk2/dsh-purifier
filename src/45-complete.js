		/* -------------------------------------------------------- the completion */

		/** Presentation hooks for the ghost line; see the stylesheet. */
		const COMPLETE_CLASS = 'dsh-purifier-complete'

		/**
		 * Where the ghost asks for a continuation. The host half registers this
		 * route, and asking through it is the whole of what this feature wants
		 * from the host: the page is served from the same origin, so the request
		 * is an ordinary same-origin fetch carrying the shell's own cookie, and the
		 * route's trust fence — not this half — decides who may be answered.
		 */
		const COMPLETE_ROUTE = '/purifier/complete'

		/** The composer's editable, the shell's published hook for it. */
		const COMPLETE_INPUT = '[data-composer-input]'

		/**
		 * The narrowest room a continuation may be drawn in. Below this the ghost
		 * moves to the line below the caret rather than clipping itself to two
		 * characters and an ellipsis, which says less than the line would.
		 */
		const COMPLETE_ROOM = 72

		/**
		 * What the ghost line reads between a render and the timer that render
		 * starts. The seat below is React's; the ghost is not — its debounce, its
		 * request, its placement and its document listeners all live outside the
		 * render, so the seat publishes the handful of values they read here and
		 * the render is driven back from the other direction through `render`.
		 */
		const complete = {
			/** The ghost element itself, rendered by the seat. */
			box: null,
			/** The seat's state setter: what the ghost says. */
			render: null,
			/** The shell's published input actions: how a continuation is accepted. */
			actions: null,
			/** The draft the projection last carried. */
			draft: '',
			/** The submit machine's phase; a claim of its own owns the line. */
			phase: 'plain',
			/** What is on screen, which is what Tab takes. */
			text: '',
			/** The pending debounce, 0 when none is waiting. */
			timer: 0,
			/** The request in flight, or null; a newer keystroke aborts it. */
			call: null,
		}

		/** The composer's editable surface, or null when none is on screen. */
		function completeEditable() {
			const node = document.querySelector(COMPLETE_INPUT)
			return node !== null && typeof node.getBoundingClientRect === 'function' ? node : null
		}

		/** Whether the composer owns the caret right now. */
		function completeFocused(editable) {
			const active = document.activeElement
			return active !== null && active !== undefined && (active === editable || editable.contains(active))
		}

		/**
		 * Whether the caret is a bare insertion point at the end of the draft. A
		 * continuation continues what is written, so a selection, or text after the
		 * caret, is nothing to continue — and the ghost is drawn at the caret, so
		 * it must be the end of the line for the drawing to mean anything.
		 * @param editable - the composer's editable.
		 * @returns whether the caret stands at the end with nothing after it.
		 */
		function completeAtEnd(editable) {
			const selection = window.getSelection?.()
			if (selection === null || selection === undefined || selection.rangeCount !== 1) return false
			const range = selection.getRangeAt(0)
			if (!range.collapsed || !editable.contains(range.startContainer)) return false
			const tail = range.cloneRange()
			// Paragraph breaks are the editor's own layout, not text; only what a
			// reader would call writing after the caret counts.
			tail.setEnd(editable, editable.childNodes.length)
			return tail.toString().replace(/[\n\r]/g, '') === ''
		}

		/**
		 * Put the ghost where the caret is: in the next character's own cell, or at
		 * the start of the line below when the caret's line has no room left. The
		 * ghost is measured against the editable rather than against the card, so
		 * it lands on the text column whatever the shell's padding says.
		 * @param editable - the composer's editable.
		 * @returns whether the ghost was placed.
		 */
		function completePlace(editable) {
			const box = complete.box
			if (box === null) return false
			const frame = box.offsetParent ?? box.parentElement
			if (frame === null || frame === undefined) return false
			const selection = window.getSelection?.()
			if (selection === null || selection === undefined || selection.rangeCount !== 1) return false
			const caret = selection.getRangeAt(0).getBoundingClientRect()
			// A caret with no box is a selection the engine could not measure; there
			// is nowhere to draw, and guessing would draw on the wrong line.
			if (caret.width === 0 && caret.height === 0) return false
			const style = window.getComputedStyle(editable)
			const rect = editable.getBoundingClientRect()
			const left = rect.left + (parseFloat(style.paddingLeft) || 0)
			const right = rect.right - (parseFloat(style.paddingRight) || 0)
			const origin = frame.getBoundingClientRect()
			const room = right - caret.left
			const sameLine = room >= COMPLETE_ROOM
			// The metrics are copied rather than inherited: the ghost is drawn on a
			// card the shell may re-dress at any time, and a continuation that does
			// not sit on the draft's own baseline reads as a different paragraph.
			box.style.fontFamily = style.fontFamily
			box.style.fontSize = style.fontSize
			box.style.fontWeight = style.fontWeight
			box.style.fontStyle = style.fontStyle
			box.style.lineHeight = style.lineHeight
			box.style.letterSpacing = style.letterSpacing
			box.style.left = `${Math.round((sameLine ? caret.left : left) - origin.left)}px`
			box.style.top = `${Math.round((sameLine ? caret.top : caret.bottom) - origin.top)}px`
			box.style.maxWidth = `${Math.max(COMPLETE_ROOM, Math.round(sameLine ? room : right - left))}px`
			return true
		}

		/** Take the ghost off the line. */
		function completeHide() {
			if (complete.text === '') return
			complete.text = ''
			if (complete.render !== null) complete.render('')
		}

		/**
		 * Draw one continuation, if the caret is still where the question was
		 * asked. Both halves of that are re-read here: the ghost is drawn at the
		 * caret, so an unfocused composer or a caret that moved into the middle of
		 * the draft leaves it nowhere true to stand.
		 * @param text - the continuation to draw.
		 */
		function completeShow(text) {
			const editable = completeEditable()
			if (editable === null || complete.box === null) return
			if (!completeFocused(editable) || !completeAtEnd(editable)) return
			complete.text = text
			if (complete.render !== null) complete.render(text)
			completePlace(editable)
		}

		/**
		 * Ask the host for a continuation of the draft the projection last carried,
		 * and draw what comes back while the draft still says the same thing.
		 *
		 * Every gate is re-read here rather than trusted from the schedule: a
		 * second of standing still is also a second in which the caret can leave,
		 * a menu can claim the line, or an IME can open, and none of those want a
		 * completion drawn under them.
		 */
		async function completeAsk() {
			complete.timer = 0
			if (TUNING.completeEnabled !== 1) return
			const editable = completeEditable()
			if (editable === null || complete.actions === null) return
			if (complete.phase !== 'plain') return
			if (!completeFocused(editable)) return
			if (editable.hasAttribute('data-composer-composing')) return
			if (!completeAtEnd(editable)) return
			// The shell draws its own claim hint after the last paragraph, in the
			// same place the ghost would stand. Its hint is about what is being
			// typed at this moment, so it keeps the line.
			if (editable.style.getPropertyValue('--dsh-composer-hint') !== '') return
			const draft = complete.draft
			const call = new AbortController()
			complete.call = call
			let answer = null
			try {
				const response = await window.fetch(COMPLETE_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ draft }),
					signal: call.signal,
				})
				if (response.ok) answer = await response.json()
			} catch {
				// Aborted, offline, or refused. A continuation that does not arrive
				// is the ordinary case — the draft is not waiting on this — so the
				// only thing to do is leave the line as the user typed it.
				answer = null
			}
			if (complete.call === call) complete.call = null
			if (answer === null || call.signal.aborted) return
			// Typed on: the answer describes a draft that no longer exists.
			if (complete.draft !== draft) return
			const text = typeof answer.completion === 'string' ? answer.completion : ''
			if (text === '') return
			completeShow(text)
		}

		/** Drop the debounce and the request it became. */
		function completeCancel() {
			if (complete.timer !== 0) {
				window.clearTimeout(complete.timer)
				complete.timer = 0
			}
			const call = complete.call
			complete.call = null
			if (call !== null) call.abort()
		}

		/**
		 * The draft moved, so nothing on screen describes it any more: the ghost
		 * goes and a new question waits for the typing to stop.
		 * @param draft - the draft the projection now carries.
		 * @param phase - the submit machine's phase.
		 * @param actions - the shell's published input actions.
		 */
		function completeFollow(draft, phase, actions) {
			complete.draft = draft
			complete.phase = phase
			complete.actions = actions ?? null
			completeCancel()
			completeHide()
			if (TUNING.completeEnabled !== 1) return
			if (phase !== 'plain') return
			// A command line is not a sentence, and the model has nothing to add to
			// one: the `!` mode owns the line while it is there (see the command line).
			if (cmdIsLine(draft)) return
			// Whitespace is not something to continue from, and neither is a draft
			// too short to say what the writer is doing.
			if (draft.trim().length < TUNING.completeMinChars) return
			const wait = Math.max(0, TUNING.completeDelayMs)
			complete.timer = window.setTimeout(() => { void completeAsk() }, wait)
		}

		/**
		 * Take the continuation, through the shell's own asynchronous insertion:
		 * it is the shell that decides whether the draft still holds the span the
		 * completion was drawn for, whether the editor is locked, and how the write
		 * joins the undo history. A refusal is not an error — the ghost simply
		 * goes, which it does either way.
		 */
		function completeAccept() {
			const text = complete.text
			const actions = complete.actions
			completeHide()
			if (text === '' || actions === null) return
			if (typeof actions.captureInsertion !== 'function' || typeof actions.insertText !== 'function') return
			actions.insertText(text, actions.captureInsertion())
		}

		/**
		 * Watch the document while the seat is mounted: the two keys that decide
		 * the ghost, and every move that makes it stale.
		 *
		 * The key listener sits on the window in the capture phase, ahead of the
		 * composer's own keymap — that keymap is Lexical commands dispatched from a
		 * listener on the editable, so a capture-phase listener above the editable
		 * is what gets to answer Tab first. It only speaks while a ghost is on
		 * screen: with none, Tab is the shell's focus gesture and stays that way.
		 * @returns the disposer removing every listener.
		 */
		function completeWatch() {
			const onKeyDown = (event) => {
				if (complete.text === '') return
				if (event.isTrusted === false) return
				if (event.code === 'Escape') {
					// Escape is the shell's too — it closes menus and leaves the vim
					// layer's INSERT — so the ghost leaves without taking the key.
					completeHide()
					return
				}
				if (event.code !== 'Tab' || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return
				const editable = completeEditable()
				if (editable === null || !completeFocused(editable)) return
				event.preventDefault()
				event.stopPropagation()
				completeAccept()
			}
			const onMove = () => {
				if (complete.text === '') return
				const editable = completeEditable()
				if (editable === null || !completeFocused(editable) || !completeAtEnd(editable)) {
					completeHide()
					return
				}
				// The caret's own cell has not moved, but the box it was measured
				// against has: a scroll or a resize is what a stale ghost looks like.
				completePlace(editable)
			}
			const onLeave = () => { completeHide() }
			window.addEventListener('keydown', onKeyDown, true)
			document.addEventListener('selectionchange', onMove)
			document.addEventListener('focusin', onMove)
			document.addEventListener('focusout', onLeave)
			window.addEventListener('scroll', onMove, { passive: true, capture: true })
			window.addEventListener('resize', onMove)
			return () => {
				window.removeEventListener('keydown', onKeyDown, true)
				document.removeEventListener('selectionchange', onMove)
				document.removeEventListener('focusin', onMove)
				document.removeEventListener('focusout', onLeave)
				window.removeEventListener('scroll', onMove, { capture: true })
				window.removeEventListener('resize', onMove)
			}
		}

		/**
		 * The ghost's seat: the shell's own floating-entry slot, which renders
		 * inside the composer card above the text column. It publishes the box it
		 * renders and the shell's input actions, follows the draft through the
		 * shell's own selector hook, and draws the two things a completion is — the
		 * continuation, and the key that takes it.
		 * @param props - the slot's standard session share: the input hook and the
		 * shell's input actions.
		 * @returns the ghost element, empty until there is a continuation to draw.
		 */
		function CompletionSeat(props) {
			const box = useRef(null)
			const [text, setText] = useState('')
			const draft = props.useInput((state) => state.draft)
			const phase = props.useInput((state) => state.phase)

			useEffect(() => {
				const node = box.current
				if (node === null || node === undefined || typeof window === 'undefined') return () => {}
				complete.box = node
				complete.render = setText
				const stop = completeWatch()
				return () => {
					stop()
					completeCancel()
					completeHide()
					if (complete.box === node) {
						complete.box = null
						complete.render = null
					}
				}
			}, [])

			useEffect(() => {
				completeFollow(draft, phase, props.inputActions)
			}, [draft, phase, props.inputActions])

			return jsxs('div', {
				ref: box,
				className: COMPLETE_CLASS,
				'aria-hidden': 'true',
				children: [
					jsx('span', { key: 'text', className: `${COMPLETE_CLASS}-text`, children: text }),
					text === '' ? null : jsx('span', {
						key: 'key',
						className: `${COMPLETE_CLASS}-key`,
						// The pointer must not take the caret out of the composer on its
						// way to the key: the click is the gesture, the focus is not.
						onMouseDown: (event) => { event.preventDefault(); completeAccept() },
						children: 'Tab',
					}),
				],
			})
		}

		/**
		 * The completion stands in the composer card's floating-entry slot, which
		 * the shell renders inside the card the caret is measured against. Claimed
		 * for as long as this bundle is mounted; the occupant owns everything else.
		 */
		feature({
			id: 'completion',
			slots: [{
				name: 'conversation.input.overlay',
				options: { name: 'conversation.input.overlay', id: 'purifier-complete', order: 10 },
				occupant: CompletionSeat,
			}],
		})

