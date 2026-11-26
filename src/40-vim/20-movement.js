			/* ------------------------------------------------------- the movement */

			/** Whether this level holds any of the conversation's output at all. */
			const hasContent = () => stops.some((stop) => stop.content === true)

			/**
			 * What the cursor is actually reading. Content mode is the split the
			 * layer is for: `j` walks messages, and a message's buttons, the
			 * composer, the sidebar and the right pane are not messages. Wanted only
			 * while there is output to walk, so a blank session, a file list or a
			 * settings page keeps the ordinary stop list instead of an empty one.
			 * @returns 'content' or 'control'.
			 */
			const kind = () => (focus === 'content' && hasContent()) ? 'content' : 'control'

			/**
			 * The stops the cursor may stand on, in document order. Indices are
			 * indices into `stops` either way, so a jump, a mark and the jump list
			 * keep their meaning when the list changes underneath them.
			 * @returns the walkable stops.
			 */
			const list = () => {
				if (kind() === 'control') return stops.map((_, at) => at)
				const out = []
				for (let i = 0; i < stops.length; i++) if (stops[i].content === true) out.push(i)
				return out
			}

			/**
			 * Put the cursor on the stop nearest where it already was, once the list
			 * it walks has changed. A change of kind leaves the cursor on the message
			 * it was reading — or on the control it was pressing — rather than at the
			 * top of the other list.
			 */
			const settle = () => {
				const at = list()
				if (at.length === 0) return
				if (at.includes(index)) return
				let best = at[0]
				for (const candidate of at) {
					if (Math.abs(candidate - index) < Math.abs(best - index)) best = candidate
				}
				index = best
			}

			/** Choose what the cursor walks, and bring the cursor with it. */
			const setFocus = (next) => {
				focus = next
				// A named walk outranks the character reader: `gv` and `gc` are how
				// the two lists are named, and a caret left standing in a message
				// would make the controls the cursor just asked for unreachable.
				if (next !== 'content' && (mode === 'text' || mode === 'textVisual')) leaveText()
				settle()
				reveal()
			}

			/** Where the cursor is, or undefined on an empty level. */
			const here = () => stops[index]

			/**
			 * Walk `delta` stops of the kind the cursor is reading, staying inside
			 * the pane the cursor is in while that pane still has somewhere to go. A
			 * sidebar of forty sessions should not hand the cursor to the
			 * conversation halfway down it, and an answer should not hand it to the
			 * composer's buttons.
			 * @param delta - how many stops to move, signed.
			 * @param want - the kind to walk, when the key names one.
			 */
			const moveStops = (delta, want) => {
				if (want !== undefined && want !== kind()) setFocus(want)
				refresh()
				// The column the cursor is already standing in comes first, and before
				// the settle below: a cursor in the sidebar is in the sidebar, and `j`
				// there means the next control, not the next message next door.
				const column = here()?.pane ?? -1
				let at = list()
				let seat = at.indexOf(index)
				if (seat < 0 && column >= 0) {
					at = stops.map((stop, slot) => (stop.pane === column ? slot : -1)).filter((slot) => slot >= 0)
					seat = at.indexOf(index)
				}
				if (seat < 0) { settle(); seat = at.indexOf(index) }
				if (seat < 0) seat = 0
				if (at.length === 0) { flash('nothing to move over'); return }
				const step = delta < 0 ? -1 : 1
				for (let n = 0; n < Math.abs(delta); n++) {
					const pane = stops[at[seat]].pane
					let next = seat + step
					if (pane >= 0) {
						while (next >= 0 && next < at.length && stops[at[next]].pane !== pane) next += step
					}
					if (next < 0 || next >= at.length) {
						// The pane ran out: carry on into the next one rather than
						// refusing to move, which is what document order gives.
						next = seat + step
						if (next < 0 || next >= at.length) break
					}
					seat = next
				}
				index = at[seat]
				reveal()
			}

			/**
			 * Put the cursor on one stop, remembering where it came from when this
			 * is a jump rather than a step, so `ctrl-o` can come back.
			 * @param at - the stop index.
			 * @param remember - whether this is a jump worth remembering.
			 */
			const goTo = (at, remember = false) => {
				refresh()
				const walk = list()
				if (walk.length === 0) { flash('nothing to move over'); return }
				const next = Math.max(walk[0], Math.min(walk[walk.length - 1], at))
				if (remember && next !== index) pushJump()
				index = next
				reveal()
			}

			/** The first or last stop of the kind the cursor is reading. */
			const goToEnd = (where) => {
				refresh()
				const walk = list()
				if (walk.length === 0) { flash('nothing to move over'); return }
				goTo(where === 'first' ? walk[0] : walk[walk.length - 1], true)
			}

			/**
			 * Where the cursor stands in the list it walks, one-based, and how long
			 * that list is. Asking for another stop gives its place in the same list —
			 * the pane-local commands read that — and a stop the list does not hold,
			 * a column the reading list never covered, counts against every stop the
			 * column has instead.
			 * @param at - the stop to place; the cursor's own by default.
			 * @returns the place, and the length it is a place in.
			 */
			const seatOf = (at = index) => {
				const walk = list()
				const seat = walk.indexOf(at)
				if (seat >= 0) return { at: seat + 1, of: walk.length }
				const pane = stops[at]?.pane ?? -1
				if (pane < 0) return { at: 1, of: walk.length }
				const column = stops.filter((stop) => stop.pane === pane)
				return { at: column.findIndex((stop) => stop === stops[at]) + 1, of: column.length }
			}

			/**
			 * Bring a stop into view, and keep the page still while doing it.
			 *
			 * The vertical move — and the inline move for a stop that fits — is the
			 * engine's. What the engine is not allowed to do is walk a port sideways
			 * for a stop it cannot show: Chromium's `inline: 'nearest'` on a message
			 * wider than the transcript (a wide table, a run of long code lines)
			 * scrolls the transcript to that stop's own start edge, and the whole
			 * column reads as having jumped left and stayed there. When the stop is
			 * wider than the port *and* its start edge was in view already there is
			 * no edge left to chase, so the port's inline position is put back. A
			 * stop that does fit keeps the engine's own answer, which is what brings
			 * a control inside a scrolled strip into view.
			 * @param el - the stop to reveal.
			 * @param block - the vertical alignment: 'nearest' for a step, 'center' for `zz`.
			 */
			const revealInto = (el, block) => {
				if (typeof el.scrollIntoView !== 'function') return
				const rect = el.getBoundingClientRect()
				const ports = []
				for (let node = el.parentElement; node !== null && node !== undefined; node = node.parentElement) {
					if (node.scrollWidth > node.clientWidth) {
						const box = node.getBoundingClientRect()
						ports.push({ node, left: node.scrollLeft, start: rect.left >= box.left })
					}
					if (node === document.scrollingElement || node === document.documentElement || node === document.body) break
				}
				el.scrollIntoView({ block, inline: 'nearest' })
				for (const port of ports) {
					if (!port.start || port.node.scrollLeft === port.left) continue
					if (rect.width <= port.node.clientWidth) continue
					port.node.scrollLeft = port.left
				}
			}

			/**
			 * A stop's box, measured the first time it is asked for. Nothing is
			 * measured when the level is read: a conversation of two thousand
			 * messages would pay four thousand layout reads to move the cursor over
			 * one of them, and the boxes are wanted one at a time — the cursor's own
			 * for a step, the whole level only for a screen (`H`, `M`, `L`, a half
			 * page) or a hint session.
			 * @param stop - the stop record.
			 * @returns its box, in viewport coordinates.
			 */
			const boxOf = (stop) => {
				if (stop.rect === null) stop.rect = stop.el.getBoundingClientRect()
				return stop.rect
			}

			/**
			 * Forget every box: something moved them. Only the ones asked for after
			 * this are read again, so a scroll costs the cursor's own box rather than
			 * one per stop — the whole level is measured again only when a screen is
			 * asked for. A forgetting pass touches no layout, which is the point: it
			 * can run on every scroll frame.
			 */
			const forgetBoxes = () => {
				for (const stop of stops) stop.rect = null
			}

			/**
			 * Bring the cursor's stop into view, then repaint.
			 * @param block - the alignment the engine is asked for. The walk keeps the
			 * stop near, which is what a step wants; `zz` centres it.
			 */
			const reveal = (block = 'nearest') => {
				const stop = here()
				if (stop === undefined) { paint(); return }
				const before = stop.el.getBoundingClientRect()
				revealInto(stop.el, block)
				const after = stop.el.getBoundingClientRect()
				// The boxes were read before the reveal moved the port the stop stands
				// in, so a reveal that moved anything forgets them; the paint below
				// reads the cursor's own back, and a screen asked for later reads the
				// level afresh. A reveal that moved nothing has the stop's box in hand
				// and leaves the rest alone.
				if (after.top !== before.top || after.left !== before.left) forgetBoxes()
				else stop.rect = after
				paint()
			}

			/**
			 * The first stop past an edge, walking one way: a screen jump lands on
			 * the first thing that was not already on screen.
			 * @param edge - the vertical line to cross.
			 * @param direction - which way to walk.
			 * @returns the stop index, or the cursor's own when there is none.
			 */
			const stopPast = (edge, direction) => {
				const order = direction < 0 ? index - 1 : index + 1
				if (order < 0 || order >= stops.length) return index
				let at = order
				for (let i = order; i >= 0 && i < stops.length; i += direction < 0 ? -1 : 1) {
					at = i
					if (direction < 0 ? boxOf(stops[i]).top < edge : boxOf(stops[i]).top > edge) break
				}
				return at
			}

			/**
			 * The box the cursor's reading scrolls in: the nearest ancestor that scrolls
			 * vertically. A transcript is a scrolled column inside the frame rather than
			 * the window, which is the case a `window.scrollBy` gets wrong — and the case
			 * that made a page key on a long answer do nothing at all.
			 * @param el - where to start walking up from.
			 * @returns the port, or null for a page that scrolls as a document.
			 */
			const portOf = (el) => {
				for (let node = el?.parentElement ?? null; node !== null && node !== undefined; node = node.parentElement) {
					if (node.scrollHeight > node.clientHeight + 1) {
						const flow = typeof window.getComputedStyle === 'function'
							? window.getComputedStyle(node)?.overflowY ?? ''
							: ''
						if (flow === 'auto' || flow === 'scroll' || flow === 'overlay') return node
					}
					if (node === document.body || node === document.documentElement) break
				}
				return null
			}

			/** Whether a stop's box is on the window at all. */
			const onWindow = (stop) => {
				const rect = boxOf(stop)
				return rect.top < window.innerHeight && rect.top + rect.height > 0
			}

			/**
			 * Hand the cursor to the stop nearest a screen row, in the column it is in,
			 * among the stops the window shows. A page that was made of text rather than
			 * of a landing can leave the box behind the scroll; a box nobody can see is a
			 * focus the reader has lost.
			 * @param anchor - the row to measure from.
			 */
			const nearestOnWindow = (anchor) => {
				const stop = here()
				if (stop === undefined) return
				let best = index
				let gap = Infinity
				for (const at of list()) {
					const one = stops[at]
					if (stop.pane >= 0 && one.pane !== stop.pane) continue
					const box = boxOf(one)
					if (box.top >= window.innerHeight || box.top + box.height <= 0) continue
					const distance = Math.abs(box.top - anchor)
					if (distance < gap) { gap = distance; best = at }
				}
				index = best
			}

			/**
			 * Move by the screen. The cursor's box leads and the view follows it — the
			 * order the page has always had, and the one the focus is read in.
			 *
			 * A page lands on a stop: the nearest one in the cursor's own column whose
			 * top is a screen away, and no further than a screen past that line. That
			 * window is the whole rule — the short blocks a transcript is made of land
			 * inside it, so the box moves a screen and the port follows it, and a single
			 * answer taller than the window does not: its next block is further off than
			 * a screen, so there is nothing for the box to land on and the page is made
			 * of the text instead. The port then scrolls by the step and the box stays on
			 * the block it is in, which is where the reader is.
			 * @param direction - 1 for on, -1 for back.
			 * @param pixels - how far, before the direction is applied.
			 */
			const pageBy = (direction, pages) => {
				refresh()
				const stop = here()
				if (stop === undefined) return
				const port = portOf(stop.el)
				const pixels = pages * (port?.clientHeight || window.innerHeight)
				const step = pixels * direction
				const top = boxOf(stop).top
				const edge = top + step
				let next = -1
				let gap = Infinity
				for (const at of list()) {
					if (at === index) continue
					const one = stops[at]
					if (stop.pane >= 0 && one.pane !== stop.pane) continue
					const box = boxOf(one)
					const past = direction < 0 ? box.top + box.height <= edge : box.top >= edge
					if (past === false) continue
					const distance = Math.abs(box.top - edge)
					if (distance > pixels) continue
					if (distance < gap) { gap = distance; next = at }
				}
				if (next >= 0) { goTo(next); return }
				// Nothing to land on. The port scrolls by the step, and the cursor keeps
				// the row it was reading — the box, if it is drawn, travels with the text
				// it frames; the caret in TEXT is put back on that row after the move.
				const caret = (mode === 'text' || mode === 'textVisual') && stop.content ? charRect(stop) : null
				const before = port === null ? window.scrollY ?? 0 : port.scrollTop
				if (port === null) {
					if (typeof window.scrollBy === 'function') window.scrollBy(0, step)
				} else {
					port.scrollTop = before + step
				}
				const after = port === null ? window.scrollY ?? 0 : port.scrollTop
				if (after === before) {
					// A page with nothing that scrolls — nothing to scroll is a page of
					// stops, which is where this key started: the line a screen away, and
					// the first stop past it. A port already at its end is not that page:
					// there the reader has reached the last of the text.
					if (port === null) goTo(stopPast(edge, direction))
					else paint()
					return
				}
				forgetBoxes()
				if (caret) settleText(caret.top + caret.height / 2, port)
				else if (!onWindow(stop)) nearestOnWindow(top)
				paint()
			}

			/** Move by half a viewport, `count` times. */
			const scrollHalf = (direction, times = 1) => pageBy(direction, times / 2)

			/** Move by a whole viewport, `count` times. */
			const scrollPage = (direction, times = 1) => pageBy(direction, times)

			/**
			 * The stops the window is actually showing. `H`, `M` and `L` read this, so
			 * "the screen" means what the eye can see rather than what the level holds.
			 * The indices are listed rather than only bracketed, because the span
			 * between the first and the last is not the screen: the stops a column has
			 * scrolled past lie between them, and they are the ones nobody can see.
			 * @returns the visible indices and their ends, or null when none is.
			 */
			const visibleRange = () => {
				refresh()
				const bottom = window.innerHeight
				const shown = []
				for (let i = 0; i < stops.length; i++) {
					const rect = boxOf(stops[i])
					if (rect.top > bottom || rect.top + rect.height < 0) continue
					shown.push(i)
				}
				return shown.length === 0 ? null : { from: shown[0], to: shown[shown.length - 1], shown }
			}

			/**
			 * Land on one edge of the screen, or its middle.
			 *
			 * The middle is the middle of what is *on* the screen, not of the span
			 * between its ends: a conversation scrolled a hundred messages past, with
			 * the session list still at the top, has a span whose middle index is a
			 * message that went by long ago — `M` would scroll the reader back to a
			 * stop they could not see and call it the middle of the screen.
			 * @param where - 'first', 'middle' or 'last'.
			 */
			const goToVisible = (where) => {
				const range = visibleRange()
				if (range === null) { flash('nothing on screen'); return }
				const at = where === 'first' ? range.from
					: where === 'last' ? range.to
						: range.shown[Math.floor(range.shown.length / 2)]
				goTo(at, true)
			}

			/** Put the cursor's stop in the middle of the window, as `zz` does. */
			const centreStop = () => {
				refresh()
				// Through the same door as every other scroll: `zz` moves the port, and
				// the boxes the cursor and the window are read from have to be read
				// again afterwards. Scrolls here used to paint from the boxes measured
				// before the move, which put the cursor on whatever row had taken that
				// place — and left `H`/`M`/`L` answering from the window as it was
				// before the scroll. It only showed once the level stopped being
				// re-read on every key.
				reveal('center')
			}

			/**
			 * Go into the stop under the cursor: its own controls become the level.
			 * A stop with nothing inside it is where the level ends, and `l` stops
			 * there rather than pressing it. Pressing is `enter`'s, and only
			 * `enter`'s: a movement key that presses what it cannot walk into makes
			 * the walk a button — a hand reading the page with `l` clicks every leaf
			 * it lands on, which is a click the reader never asked for and cannot
			 * tell from the walk.
			 */
			const descend = () => {
				refresh()
				const stop = here()
				if (stop === undefined) return
				const inner = stop.el.querySelectorAll?.(VIM_STOPS) ?? []
				const usable = [...inner].some((el) => reachable(el))
				if (!usable) {
					flash('nothing to go into')
					return
				}
				pushJump()
				scopeStack.push({ scope, el: stop.el })
				scope = stop.el
				stale = true
				refresh(true)
				paint()
			}

			/**
			 * Walk back out one level, `h`; at the top there is nowhere to go. The
			 * cursor lands back on the stop it went into, which is where the eye
			 * left the level above.
			 */
			const ascend = () => {
				if (scopeStack.length === 0) { flash('top level'); return }
				pushJump()
				const out = scopeStack.pop()
				scope = out?.scope ?? null
				stale = true
				refresh(true)
				const at = out === undefined ? -1 : stops.findIndex((candidate) => candidate.el === out.el)
				if (at >= 0) index = at
				settle()
				reveal()
			}

			/**
			 * Walk to one stop without crossing a column on the way, which is what a
			 * column jump means: the cursor lands on the first stop of that column the
			 * walk can reach, not on it while stepping over the controls in between.
			 * @param at - the stop to land on, as a slot in `stops`.
			 * @param remember - whether the jump belongs in the jump list.
			 */
			const walkTo = (at, remember) => {
				refresh()
				if (at < 0 || at >= stops.length) { flash('nothing to move over'); return }
				const pane = stops[at].pane
				let next = at
				if (pane >= 0) {
					// The first stop of that column the walk can reach at or after it.
					// A column the reading list does not cover — the sidebar holds
					// sessions, not answers — has no such seat, and the column the
					// caller named is the fallback: the jump is what reaches it.
					next = -1
					const walk = list()
					for (const seat of walk) {
						if (stops[seat].pane !== pane) continue
						if (seat >= at) { next = seat; break }
					}
					if (next < 0) next = at
				}
				if (remember && next !== index) pushJump()
				index = next
				reveal()
			}

			/**
			 * The nearest stop of a column the cursor may walk to, and the one the
			 * column commands take. Reading finds the column's own output — `gm` lands
			 * on the first message, which is what a reader who says "the conversation"
			 * means, and `0` on the first message of the one they are in — while a
			 * column with no output at all is still somewhere to go: the sidebar is the
			 * sidebar, messages or no messages, and the walk there is its own controls.
			 * @param pane - the column's index in VIM_PANES.
			 * @param fromEnd - whether to land on the column's last stop instead.
			 * @returns an index into `stops`, or -1.
			 */
			const paneSeat = (pane, fromEnd = false) => {
				const walk = list()
				for (let n = fromEnd ? walk.length - 1 : 0; fromEnd ? n >= 0 : n < walk.length; n += fromEnd ? -1 : 1) {
					if (stops[walk[n]].pane === pane) return walk[n]
				}
				for (let n = fromEnd ? stops.length - 1 : 0; fromEnd ? n >= 0 : n < stops.length; n += fromEnd ? -1 : 1) {
					if (stops[n].pane === pane) return n
				}
				return -1
			}

			/** Land on the first stop of one of the frame's columns. */
			const goToPane = (pane) => {
				refresh()
				const at = paneSeat(pane)
				if (at < 0) { flash(`nothing in pane ${pane + 1}`); return }
				walkTo(at, true)
			}

			/** `0`: the first stop the cursor's own column offers to the walk. */
			const goToPaneStart = () => {
				refresh()
				const pane = here()?.pane ?? 0
				const at = paneSeat(pane)
				if (at < 0) { flash('nothing here'); return }
				walkTo(at, true)
			}

			/** `$`: and the last. */
			const goToPaneEnd = () => {
				refresh()
				const pane = here()?.pane ?? 0
				const at = paneSeat(pane, true)
				if (at < 0) { flash('nothing here'); return }
				walkTo(at, true)
			}

			/**
			 * The next column that has stops in it. The frame's columns are fixed,
			 * so one that renders nothing — a collapsed right pane — is skipped
			 * rather than landed on.
			 * @param direction - which way to look.
			 */
			const stepPane = (direction) => {
				refresh()
				const current = here()?.pane ?? -1
				for (let pane = current + direction; pane >= 0 && pane < VIM_PANES.length; pane += direction) {
					const at = paneSeat(pane)
					if (at >= 0) { walkTo(at, true); return }
				}
				flash(direction < 0 ? 'first pane' : 'last pane')
			}

