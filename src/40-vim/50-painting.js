			/* ------------------------------------------------------- the painting */

			/** Say something in the status line for a moment. */
			const flash = (text) => {
				note = text
				noteUntil = Date.now() + VIM_FLASH_MS
				if (noteTimer !== 0) window.clearTimeout(noteTimer)
				noteTimer = window.setTimeout(() => { note = ''; noteTimer = 0; paint() }, VIM_FLASH_MS + 20)
				paint()
			}

			/**
			 * Retire the last note. A note answers the key that raised it, so the
			 * next key the layer takes drops it — which is what keeps the status
			 * line showing where the cursor is rather than what it just did.
			 */
			const clearNote = () => {
				if (note === '') return false
				note = ''
				if (noteTimer !== 0) { window.clearTimeout(noteTimer); noteTimer = 0 }
				return true
			}

			/**
			 * Whether a turn is out on the composer on screen, read from the shell's
			 * own action disc: while a turn runs, that disc holds the stop glyph —
			 * the square the shell draws inside it — and nothing else the card holds
			 * does. It is the same read the run edge makes of the same button, kept
			 * here because the release below has to make its decision inside the key
			 * that raised it, where no subscription can answer.
			 * @returns whether the shell's disc says a turn is running.
			 */
			const composerRunning = () => {
				const card = document.querySelector?.(VIM_CARD)
				if (card === null || card === undefined || typeof card.querySelectorAll !== 'function') return false
				return [...card.querySelectorAll(VIM_DISC)].some((disc) => disc.querySelector(':scope > svg > rect') !== null)
			}

			/**
			 * Hand the keyboard back to the layer. INSERT is the only mode that
			 * types, and the field it typed into is the shell's, not this layer's:
			 * left focused, it keeps every key that arrives next — a control key is
			 * dropped by the browser, a character paints — while the cursor is drawn
			 * over the conversation, so the eye and the keyboard are in two places
			 * at once. The text stays; the selection it held does not, which is what
			 * vim does to a visual selection when it returns to NORMAL.
			 *
			 * A turn that is out is the one time the field is *kept*. The shell stops
			 * a running turn on two Escape presses, and it reads each press against
			 * the key's own target — the first element in the composed path, which is
			 * the field the key was delivered to. Released here, while the first of
			 * the two is still travelling, the field stops being that target before
			 * the shell's own listener runs: the composer counts once, the body
			 * counts never, the two presses are not the same press, and the stop is
			 * dropped with nothing on screen saying so. Held, both presses resolve to
			 * the field, and the release happens on the next Escape — by which time
			 * there is no run left to protect.
			 */
			const releaseField = (held) => {
				if (held === true && composerRunning()) return true
				const active = document.activeElement
				if (active === null || active === undefined) return false
				if (typeof active.closest !== 'function') return false
				if (active.closest(VIM_EDITABLE) === null) return false
				if (typeof active.blur === 'function') active.blur()
				return false
			}

			/**
			 * A field the release has kept for a turn that is out. The mode has
			 * already moved on — the layer is in NORMAL and the reader is reading —
			 * so what this holds is only the promise to hand the field back, which
			 * the next key that leaves it alone keeps.
			 */
			let heldField = false

			/**
			 * Say, on the layer's own overlay, whether a key that arrives now would
			 * be written into the composer. The stylesheet folds the card on that
			 * attribute; the layer still owns no shell element, and the card is never
			 * written — only the layer's own node says what the mode means.
			 *
			 * It is written when it changes rather than on every repaint: a repaint
			 * is not a state change, and how often a frame touches the DOM is part
			 * of what the drive holds. A layer that is turned off says nothing at
			 * all, so the card comes back the moment its keys do.
			 */
			const syncTyping = () => {
				const want = live ? (mode === 'insert' ? 'on' : 'off') : null
				const had = layer.getAttribute('data-typing')
				if (want === null) { if (had !== null) layer.removeAttribute('data-typing'); return }
				if (had !== want) layer.setAttribute('data-typing', want)
			}

			/**
			 * Put the draft's own scrollport back at its first line. The shelf shows
			 * the beginning of what is written; a field left scrolled to the caret at
			 * the end would show the last line of the draft instead, which is the one
			 * line a reader least wants to be shown.
			 */
			const topOfDraft = () => {
				const scroller = document.querySelector?.(VIM_SCROLL)
				if (scroller === null || scroller === undefined || typeof scroller.scrollTop !== 'number') return
				scroller.scrollTop = 0
			}

			/** Take a mode, and undo whatever the last one had put on screen. */
			const setMode = (next) => {
				if (mode === next) return
				const previous = mode
				clearSequence()
				mode = next
				if (previous === 'insert') {
					rememberDraftCaret()
					heldField = releaseField(true)
				}
				if (next === 'insert') draftCaret = null
				if (previous === 'hint') { hintTargets = []; trimPool(badgePool, 0) }
				if (previous === 'visual' && next !== 'visual') trimPool(markPool, 0)
				if (previous === 'help' && next !== 'help') helpBox.style.display = 'none'
				// The composer changes shape on the way in and out of INSERT, and that
				// is a change the page's own observer is never told about: the card is
				// folded by a rule, not by a node. So the level is stale, its boxes are
				// forgotten, and a cursor standing in the card — where the row's own
				// buttons disappear with the fold — re-reads the page at once rather
				// than painting a box that is no longer there.
				if ((previous === 'insert') !== (next === 'insert')) {
					syncTyping()
					stale = true
					forgetBoxes()
					const stop = stops[index]
					if (stop !== undefined && typeof stop.el.closest === 'function' && stop.el.closest(VIM_CARD) !== null) refresh(true)
					if (next !== 'insert') topOfDraft()
				}
				if (next === 'visual') {
					refresh(true)
					anchor = index
					paintMarks()
				}
				if (next === 'help') helpBox.style.display = ''
				paint()
			}

			/**
			 * With the controls in hand, what the status line adds to say so. The
			 * reading list is the default, so it goes unsaid; this is the one state
			 * the reader has to be told about, because `j` behaves differently in it
			 * and the shape it is walking looks the same on screen.
			 */
			const kindNote = () => (focus === 'control' && hasContent() ? ' · controls' : '')

			/**
			 * The stops in the reading list between two of them, controls included:
			 * what the marks cover and what a visual yank copies. It is the run the
			 * reader sees between the two ends rather than the two ends alone, so the
			 * buttons standing among the messages stay part of the selection.
			 * @param from - the earlier end, as a slot in `stops`.
			 * @param to - the later end.
			 * @returns the stops, in document order.
			 */
			const runBetween = (from, to) => {
				const walk = list()
				if (walk.length === 0) return []
				const first = walk[0]
				return stops.slice(first, walk[walk.length - 1] + 1)
					.filter((stop, at) => at + first >= from && at + first <= to)
			}

			/**
			 * Mark what visual mode has selected. One box per stop in the run, which
			 * is what the cursor and the status line were already counting.
			 */
			const paintMarks = () => {
				const cover = runBetween(Math.min(anchor, index), Math.max(anchor, index))
				for (let i = 0; i < cover.length; i++) {
					const mark = poolAt(marks, markPool, i, `${VIM_CLASS}-mark`)
					mark.style.display = ''
					place(mark, boxOf(cover[i]))
				}
				trimPool(markPool, cover.length)
			}

			/** What the status line's second half says for the current mode. */
			const statusText = () => {
				if (note !== '' && Date.now() < noteUntil) return note
				if (mode === 'help') return 'j / k scroll · esc closes'
				if (mode === 'hint') return `${hintTargets.filter((hint) => hint.label.startsWith(typed)).length} stops`
				if (mode === 'command') return 'enter runs · tab completes'
				if (mode === 'insert') return 'esc returns to normal'
				if (mode === 'text' || mode === 'textVisual') {
					const reading = here()
					if (!reading?.content) return ''
					const length = syncTextPosition(reading).cells.length
					const seat = seatOf()
					// Where in the message, and which message: the character is the
					// finer of the two counts and the one the keys are moving.
					return `${seat.at}/${seat.of} · ${length === 0 ? 0 : textOffset + 1}/${length} · ${nameOf(reading).slice(0, 40)}`
				}
				const stop = here()
				if (stop === undefined) return ''
				const seat = seatOf()
				// A level the cap cut says so: the count is the number of stops the
				// layer reads, not the number the page holds, and a reader who is not
				// told would take the last stop for the last message.
				return `${seat.at}/${seat.of}${capped ? '+' : ''} · ${nameOf(stop).slice(0, 60)}${kindNote()}`
			}

			/** Repaint the cursor, the status line and the line editor. */
			const paint = () => {
				syncTyping()
				if (!live) {
					statusBox.style.display = 'none'
					lineBox.style.display = 'none'
					helpBox.style.display = 'none'
					cursor.style.opacity = '0'
					// The text cursor is the one box the mode does not hide by itself:
					// painting is what puts it out, and a layer that is standing down
					// paints no more.
					clearText()
					// A layer that is turned off says nothing at all: the chip goes with
					// the line, and the mode the sheet reads for the shelf's own word goes
					// with it, so a card left unfolded carries no word from a mode it is
					// not in.
					if (layer.hasAttribute('data-mode')) layer.removeAttribute('data-mode')
					return
				}
				if ((mode === 'text' || mode === 'textVisual') && !here()?.content) {
					leaveText()
					return
				}
				statusBox.style.display = ''
				modeChip.textContent = VIM_MODE[mode] ?? mode
				modeChip.dataset.mode = mode
				// The mode the sheet reads for the shelf's own word. It is written on the
				// layer rather than left to the chip because the chip is not always inside
				// this node: the composer dock adopts the status line the moment a seat
				// exists, and a rule that asked for the chip as a descendant of the layer
				// stopped matching on every session that renders a dock — the shelf kept
				// its fold and lost the word that explains it. The layer is the one node
				// both places share, so the mode is said here and the sheet reads it here.
				if (layer.getAttribute('data-mode') !== mode) layer.setAttribute('data-mode', mode)
				detail.textContent = statusText()
				// What the cursor stands on. The box is the stop layer's mark — the shape a
				// control has, because a control is one box a pointer would press — and it
				// frames the block the reading list is on. TEXT is the one mode it stands
				// down in: the reader is inside the message and the caret is the cursor
				// there, so a frame around the whole answer would say the block is what was
				// picked. The selection that follows `v` is the other half of the same
				// rule: while a character selection runs, the box goes too, and the
				// highlight over the characters is the only thing on screen claiming to be
				// chosen. A block selection (`V`) keeps the boxes, because those *are* the
				// selection.
				const stop = mode === 'normal' || mode === 'visual' || mode === 'text'
					|| mode === 'textVisual' ? here() : undefined
				// The cursor is for the modes that move over the page; while a line
				// is open, the line is where the eye should be.
				const visible = stop !== undefined && mode !== 'text' && mode !== 'textVisual'
				if (visible) place(cursor, boxOf(stop))
				cursor.style.opacity = visible ? '1' : '0'
				cursor.dataset.mode = mode
				if (mode === 'command') {
					lineBox.style.display = ''
					lineBox.textContent = `:${typed}`
				} else if (mode === 'hint') {
					lineBox.style.display = ''
					lineBox.textContent = typed
				} else {
					lineBox.style.display = 'none'
				}
				if (pending !== '' || count !== '') {
					detail.textContent = `${statusText()} · ${count}${pending.length === 1 ? pending : keycap(pending)}`
				}
				// A selection is drawn rather than remembered: every repaint puts the marks
				// on the stops the range holds now, which is what makes `j` extend what the
				// reader sees and not only what the status line counts.
				if (mode === 'visual') paintMarks()
				// The text layer's own drawing: a bar on the character, and the boxes a
				// character selection covers. Called on every paint rather than from its
				// keys, because the mode is what it belongs to and a mode change is one
				// of these — a caret left standing under INSERT is the failure this
				// ordering prevents.
				paintText()
				// The labels are drawn from the same boxes the cursor is, and a scroll
				// re-reads them: a hint that did not come along would stand on the control
				// that moved into its place.
				if (mode === 'hint') drawHints()
			}

