			/* ------------------------------------------------------- the actions */

			/**
			 * Do what a pointer would do to the stop: press it, or put the caret in
			 * it. A control is clicked through the same event a pointer sends, so
			 * the app's own handler runs and nothing here has to know what it does.
			 */
			const activate = () => {
				refresh()
				const stop = here()
				if (stop === undefined) { flash('nothing to activate'); return }
				const el = stop.el
				if (el.matches?.(VIM_COMPOSER) === true) { insertAtComposer(); return }
				if (el.matches?.(VIM_EDITABLE) === true) {
					focusWithoutScroll(el)
					setMode('insert')
					return
				}
				if (typeof el.click === 'function') {
					el.click()
					// A click can replace the whole view; the next move re-reads it.
					stale = true
					paint()
					return
				}
				focusWithoutScroll(el)
			}

			/**
			 * Put the caret in a field without letting the browser move the page
			 * to it. Revealing is `reveal()`'s job — it knows the ports and the
			 * inline axis, and it only runs when the cursor moves — while a focus
			 * the engine scrolls is a second, unasked-for move: the layer would
			 * draw its cursor on a stop that is on screen and scroll the column
			 * under it at the same time.
			 * @param el - the element to focus.
			 */
			const focusWithoutScroll = (el) => {
				if (typeof el.focus !== 'function') return
				try { el.focus({ preventScroll: true }) } catch { el.focus() }
			}

			/**
			 * Whether the composer is holding a command line — a draft whose first
			 * character is the `!` mark. The line belongs to the shell, and so does the
			 * key that runs it: the completion feature already stands aside for it, and
			 * Enter has to as well. A reader who types `!ls`, leaves INSERT to read the
			 * line back and presses the key the hint above it names would otherwise
			 * activate whatever stop the cursor happens to be on.
			 * @returns whether a command line is waiting in the composer.
			 */
			const commandLineWaiting = () => {
				const composer = pick([VIM_COMPOSER])
				const draft = composer === null ? '' : String(composer.textContent ?? '')
				return draft.trimStart().startsWith('!')
			}

			// Remember a collapsed insertion point independently of the live DOM Selection.
			// A contenteditable can rebuild its children when the composer regains focus.
			let draftCaret = null
			const rememberDraftCaret = () => {
				draftCaret = null
				const composer = document.activeElement?.closest?.(VIM_COMPOSER)
				const selection = window.getSelection?.()
				const node = selection?.focusNode
				if (!composer || !node || !composer.contains(node)) return
				const path = []
				for (let child = node; child !== composer; child = child.parentNode) {
					path.push(Array.prototype.indexOf.call(child.parentNode.childNodes, child))
				}
				draftCaret = { composer, url: window.location?.href, markup: composer.innerHTML, path: path.reverse(), offset: selection.focusOffset }
			}

			/** `i` and `a`: the composer, and the mode that types into it. */
			const insertAtComposer = () => {
				const composer = pick([VIM_COMPOSER])
				if (composer === null) { setMode('insert'); flash('no composer on screen'); return }
				// INSERT hides the stop cursor, and the composer is reached from any
				// column: `i` in the sidebar on a blank Session used to carry that
				// sidebar row through the draft and put the cursor back on it with the
				// Escape that left INSERT, while the reader was looking at the composer
				// the whole time. Bring the seat into the composer's column first, but
				// only when it stands somewhere else — a message in the conversation is
				// the reader's own position, and a follow-up typed from it returns to
				// the message.
				refresh()
				const composerPane = paneOf(composer)
				if (composerPane >= 0 && here()?.pane !== composerPane) {
					const at = stops.findIndex((stop) => stop.el === composer || stop.el.contains?.(composer) === true)
					if (at >= 0) index = at
				}
				const saved = draftCaret
				draftCaret = null
				focusWithoutScroll(composer)
				setMode('insert')
				if (composing) return
				const selection = window.getSelection?.()
				if (selection != null && typeof document.createRange === 'function') {
					const range = document.createRange()
					range.selectNodeContents(composer)
					range.collapse(false)
					if (saved?.composer === composer && saved.url === window.location?.href && saved.markup === composer.innerHTML) {
						const node = saved.path.reduce((parent, at) => parent?.childNodes[at], composer)
						if (node && saved.offset <= (node.nodeType === 3 ? node.length : node.childNodes.length)) {
							range.setStart(node, saved.offset)
							range.collapse(true)
						}
					}
					selection.removeAllRanges()
					selection.addRange(range)
				}
			}

			/** Copy the cursor's stop to the clipboard. */
			const yankStop = () => {
				refresh()
				const stop = here()
				if (stop === undefined) { flash('nothing to yank'); return }
				writeClipboard(textOf(stop.el, VIM_YANK), 'stop')
			}

			/** Copy the whole conversation, which is what `Y` is for. */
			const yankConversation = () => {
				const source = document.querySelector(`[data-conversation-scroll], ${VIM_CONVERSATION}`) ?? document.body
				if (source === null) { flash('nothing to yank'); return }
				writeClipboard(textOf(source, VIM_YANK * 20), 'conversation')
			}

			/**
			 * Put text on the clipboard, and say so. The async clipboard is the
			 * real path; the textarea is the fallback for a document the permission
			 * was not granted to, which is what a plain browser gives an unfocused
			 * page.
			 * @param text - what to copy.
			 * @param what - what to call it in the status line.
			 */
			const writeClipboard = (text, what, characters = text.length) => {
				if (text === '') { flash('nothing to yank'); return }
				const done = () => flash(`yanked ${characters} characters of ${what}`)
				const clipboard = window.navigator?.clipboard
				if (clipboard?.writeText !== undefined) {
					clipboard.writeText(text).then(done, () => { fallbackCopy(text) ? done() : flash('the clipboard refused') })
					return
				}
				fallbackCopy(text) ? done() : flash('the clipboard refused')
			}

			/**
			 * The pre-async copy path: a selection the document makes itself.
			 * @param text - what to copy.
			 * @returns whether the document accepted it.
			 */
			const fallbackCopy = (text) => {
				if (typeof document.execCommand !== 'function') return false
				const area = document.createElement('textarea')
				area.value = text
				area.setAttribute('readonly', '')
				area.style.position = 'fixed'
				area.style.left = '-9999px'
				host.appendChild(area)
				if (typeof area.select === 'function') area.select()
				let ok = false
				try { ok = document.execCommand('copy') === true } catch { ok = false }
				area.remove()
				return ok
			}

			/* -------------------------------------------------------- the jumper */

			/** Remember where the cursor was, for `ctrl-o`. */
			const pushJump = () => {
				jumps.length = jumpAt < 0 ? 0 : Math.min(jumpAt, jumps.length)
				jumps.push({ scope, index })
				if (jumps.length > 100) jumps.shift()
				// The reader is about to land on a stop the list does not hold yet, so
				// the list's cursor stands one past its end until they leave it again.
				jumpAt = jumps.length
			}

			/**
			 * Walk the jump list. Stepping back lands where the list says; stepping
			 * forward returns from there, so both directions read the same record
			 * from opposite sides.
			 *
			 * A stop a jump landed on was never a record — the list holds the stop the
			 * reader left, not the one they arrived at — so leaving it is what puts it
			 * on the list. Without that, the first `ctrl-o` after a jump has nothing
			 * behind it to land on and only says "oldest jump", while the stop the
			 * reader actually came from stands one entry further along.
			 * @param direction - which way through the list.
			 */
			const stepJump = (direction) => {
				if (jumps.length === 0) { flash('no jumps yet'); return }
				if (direction < 0 && jumpAt >= jumps.length) {
					jumps.push({ scope, index })
					jumpAt = jumps.length - 1
				}
				const target = jumpAt + direction
				if (target < 0 || target >= jumps.length) { flash(direction < 0 ? 'oldest jump' : 'newest jump'); return }
				jumpAt = target
				const mark = jumps[target]
				scope = mark.scope
				stale = true
				refresh(true)
				index = Math.max(0, Math.min(stops.length - 1, mark.index))
				settle()
				reveal()
			}

			/* --------------------------------------------------------- the hints */

			/**
			 * Labels for `count` stops, shortest first. The alphabet is walked
			 * least-significant digit first, so the first character typed narrows
			 * the field as far as one character can.
			 * @param count - how many stops need a label.
			 * @returns one label per stop, in the order given.
			 */
			const hintLabels = (wanted) => {
				const base = VIM_HINT_KEYS.length
				let width = 1
				while (Math.pow(base, width) < wanted) width += 1
				const out = []
				for (let i = 0; i < wanted; i++) {
					let n = i
					let label = ''
					for (let d = 0; d < width; d++) {
						label += VIM_HINT_KEYS[n % base]
						n = Math.floor(n / base)
					}
					out.push(label)
				}
				return out
			}

			/**
			 * Open a hint session: every stop gets a label, and a typed label acts
			 * on its stop. `F` goes into the stop instead of pressing it, which is
			 * how a container is opened without a pointer.
			 * @param descendInto - whether a chosen stop becomes the new level.
			 */
			const openHints = (descendInto) => {
				refresh(true)
				if (stops.length === 0) { flash('no hints here'); return }
				// Reading order, not document order: labels are found by eye, and
				// the eye reads the rows of a column before it reads the markup.
				const order = [...stops].sort((a, b) => {
					const rowA = Math.round(boxOf(a).top / VIM_HINT_ROW)
					const rowB = Math.round(boxOf(b).top / VIM_HINT_ROW)
					return rowA === rowB ? boxOf(a).left - boxOf(b).left : rowA - rowB
				})
				const labels = hintLabels(order.length)
				hintTargets = order.map((stop, at) => ({ stop, el: stop.el, label: labels[at] }))
				hintDescend = descendInto
				typed = ''
				setMode('hint')
				paintHints()
			}

			/**
			 * Draw the labels that still match what has been typed, and say which they
			 * are. The drawing is its own move because a repaint has to be able to make
			 * it: the boxes the labels stand on are re-read by a scroll, and a label
			 * left at the old box names one control while standing over another — which
			 * is worse than no label, because the reader presses it.
			 * @returns the hints still on offer.
			 */
			const drawHints = () => {
				const left = hintTargets.filter((hint) => hint.label.startsWith(typed))
				// The labels were made from the level as it stood when the hints opened,
				// and a scroll since has read that level again — so the box a label stands
				// on is looked up by the element it names rather than read off the record
				// the label was made with. One map per draw, not one search per label.
				const boxes = new Map(stops.map((stop) => [stop.el, boxOf(stop)]))
				for (let i = 0; i < left.length; i++) {
					const badge = poolAt(badges, badgePool, i, `${VIM_CLASS}-hint`)
					const rect = boxes.get(left[i].el) ?? boxOf(left[i].stop)
					badge.textContent = left[i].label
					badge.style.display = ''
					badge.style.transform = `translate(${Math.round(rect.left)}px, ${Math.round(rect.top)}px)`
				}
				trimPool(badgePool, left.length)
				return left
			}

			/** Draw the labels, and act on the one key they leave. */
			const paintHints = () => {
				const left = drawHints()
				// With one label left there is nothing to disambiguate — the rest of
				// its own label, if any, is already decided — so the hint fires
				// without waiting for another key.
				if (left.length === 1) takeHint(left[0])
				else paint()
			}

			/** Close the hint session and hand the level back to NORMAL. */
			const closeHints = () => {
				hintTargets = []
				typed = ''
				trimPool(badgePool, 0)
				if (mode === 'hint') mode = 'normal'
			}

			/** Act on one hinted stop. */
			const takeHint = (hint) => {
				const el = hint.stop.el
				const descendInto = hintDescend
				closeHints()
				refresh(true)
				const at = stops.findIndex((candidate) => candidate.el === el)
				if (at >= 0) index = at
				settle()
				pushJump()
				if (descendInto) descend()
				else activate()
				paint()
			}

			// There is deliberately no `/` search here. A stop is reached by name
			// through the hint labels (`f`), which lands on what is on screen in
			// one keystroke, where a query answers with a list of matches to walk
			// — and the layer wants one way to a stop, not two that disagree
			// about what "the next one" means.

