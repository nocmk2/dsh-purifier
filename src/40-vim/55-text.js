			/** The block the offsets belong to; a move to another one re-anchors. */
			let textStop = null
			/** The index of the character under the cursor, vim's own model. */
			let textOffset = 0
			/** Where a character selection started, or null when none is running. */
			let textAnchor = null
			/**
			 * The block the selection started in. A selection that has not left its
			 * block needs no more than the offset; one that `j` or `k` carried into
			 * another message is a range per block, and the block is what says which.
			 */
			let textAnchorStop = null
			/** Preferred grapheme column for successive vertical motions. */
			let textColumn = null
			/** Whether the running character selection is Vim's line-wise `V`. */
			let textLinewise = false
			/** An object selection's exact span, which is wider than its two cursor ends. */
			let textVisualSpan = null
			/** The boxes a character selection is drawn with, apart from the stop marks. */
			const textMarks = []
			/** The caret: a frame around the character the keys are moving. */
			const textCaret = document.createElement('div')
			textCaret.className = `${VIM_CLASS}-text`
			textCaret.style.display = 'none'
			layer.appendChild(textCaret)

			/**
			 * What kind of character a buffer position holds, which is all the word
			 * motions need: a CJK character is a word, a run of word characters is a
			 * word, a run of punctuation is one, and the spaces between them are what
			 * `w` skips.
			 * @param text - the buffer.
			 * @param at - where to look.
			 * @returns 'word', 'cjk', 'punct' or 'space'.
			 */
			const kindAt = (text, at, big = false) => {
				if (at < 0 || at >= text.length) return 'space'
				const char = text[at]
				if (/^[\r\n]/u.test(char)) return 'newline'
				if (/^\s/u.test(char)) return 'space'
				if (big) return 'word'
				if (/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(char)) return 'cjk'
				return /^[\p{L}\p{N}\p{M}_]/u.test(char) ? 'word' : 'punct'
			}

			const wordSpan = (cells, at, big = false) => {
				const kind = kindAt(cells, at, big)
				let start = at
				let end = at + 1
				if (kind !== 'cjk') {
					while (start > 0 && kindAt(cells, start - 1, big) === kind) start--
					while (end < cells.length && kindAt(cells, end, big) === kind) end++
				}
				return { start, end }
			}

			const wordMotion = (cells, at, key) => {
				if (key === 'b') {
					let before = Math.max(0, at - 1)
					while (before > 0 && /\s/u.test(cells[before])) before--
					return wordSpan(cells, before).start
				}
				const end = wordSpan(cells, at).end
				if (key === 'e' && end > at + 1 && /\S/u.test(cells[at])) return end - 1
				let next = end
				while (next < cells.length && /\s/u.test(cells[next])) next++
				if (next === cells.length) return cells.length - 1
				return key === 'w' ? next : wordSpan(cells, next).end - 1
			}

			/** The logical line that holds a grapheme offset. */
			const lineAt = (buffer, at) => buffer.lines[lineIndex(buffer, at)]

			/**
			 * Whether a blank line stands between two nonblank logical lines. The line
			 * list keeps only lines with characters, so a paragraph break is the run of
			 * line breaks in the gap rather than a line record of its own.
			 */
			const paragraphBreak = (buffer, above, below) => /\n[\t ]*\r?\n/u.test(
				buffer.text.slice(buffer.offsets[above.end], buffer.offsets[below.start]),
			)

			/**
			 * Vim's paragraph: the run of nonblank lines between blank ones, as one
			 * line-wise span. The outer form reaches the blank run on one side, which
			 * is what `ap` and `vap` add to the selection.
			 * @param buffer - the message's buffer.
			 * @param at - a character in the paragraph.
			 * @param around - whether to include the adjacent blank line.
			 * @returns the span, or null on an empty buffer.
			 */
			const paragraphSpan = (buffer, at, around) => {
				if (buffer.lines.length === 0) return null
				let first = lineIndex(buffer, at)
				let last = first
				while (first > 0 && !paragraphBreak(buffer, buffer.lines[first - 1], buffer.lines[first])) first--
				while (last + 1 < buffer.lines.length
					&& !paragraphBreak(buffer, buffer.lines[last], buffer.lines[last + 1])) last++
				let start = buffer.lines[first].start
				let end = buffer.lines[last].end
				if (around) {
					// One paragraph break belongs to the outer object: the run of blank
					// lines after this paragraph, or before the last one.
					if (last + 1 < buffer.lines.length) end = buffer.lines[last + 1].start
					else if (first > 0) start = buffer.lines[first - 1].end
				}
				return { start, end, linewise: true }
			}

			/** The first nonblank character on a logical line. */
			const firstNonblank = (buffer, line) => {
				let at = line.start
				while (at < line.end && /\s/u.test(buffer.cells[at])) at++
				return at === line.end ? line.start : at
			}

			/**
			 * One Vim motion inside one message. The caller owns the preferred column and
			 * the move across message edges; this answers only the local step.
			 * @param buffer - the message.
			 * @param at - the grapheme offset to move from.
			 * @param key - the motion.
			 * @returns the new offset and whether it changed.
			 */
			const moveWithin = (buffer, at, key) => {
				const row = lineIndex(buffer, at)
				const line = buffer.lines[row]
				if (line === undefined) return { at, moved: false }
				const before = at
				switch (key) {
					case 'h': at = Math.max(line.start, at - 1); break
					case 'l': at = Math.min(line.end - 1, at + 1); break
					case 'j':
					case 'k': {
						const next = row + (key === 'j' ? 1 : -1)
						if (next < 0 || next >= buffer.lines.length) return { at, moved: false }
						const target = buffer.lines[next]
						const column = textColumn ?? (at - line.start)
						at = Math.min(target.end - 1, target.start + column)
						break
					}
					case 'w':
					case 'b':
					case 'e': at = wordMotion(buffer.cells, at, key); break
					case '0': at = line.start; break
					case '^': at = firstNonblank(buffer, line); break
					case '$': at = line.end - 1; break
					case '{':
					case '}': {
						const span = paragraphSpan(buffer, at, false)
						if (span === null) return { at, moved: false }
						if (key === '{') {
							at = span.start
							if (at === before && at > 0) {
								let back = at - 1
								while (back > 0 && /\s/u.test(buffer.cells[back])) back--
								at = paragraphSpan(buffer, back, false)?.start ?? at
							}
						} else {
							at = span.end
							while (at < buffer.cells.length && /^[\r\n]$/u.test(buffer.cells[at])) at++
							if (at < buffer.cells.length) {
								at = firstNonblank(buffer, lineAt(buffer, at))
							} else at = buffer.cells.length - 1
						}
						break
					}
					default: return { at, moved: false }
				}
				at = Math.max(0, Math.min(buffer.cells.length - 1, at))
				return { at, moved: at !== before }
			}

			/** A word or paragraph, with the `a` form Vim gives it. */
			const objectSpan = (buffer, key, around) => {
				if (buffer.cells.length === 0) return null
				if (key === 'p') return paragraphSpan(buffer, textOffset, around)
				if (key !== 'w' && key !== 'W') return null
				const big = key === 'W'
				const span = wordSpan(buffer.cells, textOffset, big)
				if (!around) return span
				if (span.end < buffer.cells.length
					&& kindAt(buffer.cells, textOffset, big) === 'space'
					&& buffer.cells[span.end] !== '\n') {
					span.end = wordSpan(buffer.cells, span.end, big).end
				} else if (span.end < buffer.cells.length && kindAt(buffer.cells, span.end, big) === 'space') {
					span.end = wordSpan(buffer.cells, span.end, big).end
				} else if (span.start > 0 && kindAt(buffer.cells, span.start - 1, big) === 'space') {
					span.start = wordSpan(buffer.cells, span.start - 1, big).start
				}
				return span
			}

			const syncTextPosition = (stop) => {
				const buffer = messageBuffer(stop)
				if (textStop !== stop.el) {
					textStop = stop.el
					textOffset = 0
					textColumn = null
				}
				const line = buffer.lines[lineIndex(buffer, textOffset)]
				textOffset = line ? Math.max(line.start, Math.min(line.end - 1, textOffset)) : 0
				return buffer
			}

			/** Drop the text cursor and everything it had drawn. */
			const clearText = () => {
				textAnchor = null
				textAnchorStop = null
				textLinewise = false
				textVisualSpan = null
				trimPool(textMarks, 0)
				textCaret.style.display = 'none'
			}

			const charRect = (stop) => {
				const buffer = syncTextPosition(stop)
				if (!buffer.lines.length) return null
				const range = textRanges(buffer, textOffset, textOffset + 1)[0]
				return range?.getBoundingClientRect() ?? null
			}

			/**
			 * The messages a character selection covers, with grapheme bounds. A
			 * character selection keeps its two endpoints; a line-wise one widens them
			 * to the logical lines they stand on and carries the newline, which is what
			 * `V`, `yy` and `yip` copy.
			 * @returns one span per block, in document order.
			 */
			const selectedSpans = () => {
				const current = here()
				if (textVisualSpan !== null && current?.el === textAnchorStop) {
					return [{ buffer: messageBuffer(current), from: textVisualSpan.start, to: textVisualSpan.end }]
				}
				const anchorIndex = stops.findIndex((stop) => stop.el === textAnchorStop)
				if (anchorIndex < 0 || textAnchor === null || !here()?.content) return []
				const forward = anchorIndex < index || (anchorIndex === index && textAnchor <= textOffset)
				const [first, last, start, end] = forward
					? [anchorIndex, index, textAnchor, textOffset]
					: [index, anchorIndex, textOffset, textAnchor]
				const spans = []
				for (let i = first; i <= last; i++) {
					if (!stops[i].content) continue
					const buffer = messageBuffer(stops[i])
					if (buffer.cells.length === 0) continue
					const firstAt = i === first ? Math.min(start, buffer.cells.length - 1) : 0
					const lastAt = i === last ? Math.max(0, Math.min(end, buffer.cells.length - 1)) : buffer.cells.length - 1
					let from
					let to
					if (textLinewise) {
						const top = lineAt(buffer, firstAt)
						const bottom = lineAt(buffer, lastAt)
						from = i === first ? top.start : 0
						to = i === last ? bottom.end : buffer.cells.length
						// The line-wise range owns one line break, not the whole blank
						// run after it: `V` copies lines, while `ap` is the object that
						// reaches the paragraph break. A block ending the message has
						// no break inside it; the yank adds one.
						if (buffer.cells[to] === '\r' && buffer.cells[to + 1] === '\n') to += 2
						else if (buffer.cells[to] === '\r' || buffer.cells[to] === '\n') to += 1
					} else {
						from = i === first ? firstAt : 0
						to = i === last ? Math.min(lastAt + 1, buffer.cells.length) : buffer.cells.length
					}
					if (from < to) spans.push({ buffer, from, to })
				}
				return spans
			}

			const selectionRects = () => selectedSpans()
				.flatMap(({ buffer, from, to }) => textRanges(buffer, from, to))
				.flatMap((range) => [...range.getClientRects()])
				.filter((rect) => rect.width > 0 && rect.height > 0)

			const revealText = (stop) => {
				const buffer = syncTextPosition(stop)
				const range = textRanges(buffer, textOffset, textOffset + 1)[0]
				if (!range) return
				const rect = range.getBoundingClientRect()
				const port = portOf(stop.el)
				const box = port?.getBoundingClientRect()
				const top = Math.max(0, box?.top ?? 0) + 8
				const bottom = Math.min(window.innerHeight, box?.bottom ?? window.innerHeight) - 8
				const dy = rect.top < top ? rect.top - top : Math.max(0, rect.bottom - bottom)
				if (dy) {
					if (port) port.scrollTop += dy
					else window.scrollBy(0, dy)
					forgetBoxes()
				}
				const pre = range.startContainer.parentElement?.closest('pre')
				if (pre && pre.scrollWidth > pre.clientWidth) {
					const box = pre.getBoundingClientRect()
					if (rect.left < box.left) pre.scrollLeft += rect.left - box.left
					else if (rect.right > box.right) pre.scrollLeft += rect.right - box.right
				}
			}

			/**
			 * Draw the caret, and the boxes a character selection covers. Called on
			 * every repaint rather than from the text keys alone: the caret belongs to
			 * the mode, and a mode change is a paint — one that hid it only on the way
			 * out of a text key would leave the frame standing under INSERT.
			 */
			const paintText = () => {
				const stop = here()
				// The caret is TEXT's: the mode is the message read one level down, and
				// the cursor inside it is a character. A control has no characters to
				// stand between, and the stop layer's own reading keeps the box.
				const reading = stop !== undefined && stop.content === true
					&& (mode === 'text' || mode === 'textVisual')
				if (!live || !reading || !messageBuffer(stop).lines.length) {
					if (textCaret.style.display !== 'none') textCaret.style.display = 'none'
					trimPool(textMarks, 0)
					return
				}
				const rect = charRect(stop)
				if (rect === null) {
					textCaret.style.display = 'none'
				} else {
					textCaret.style.display = ''
					textCaret.style.transform = `translate(${Math.round(rect.left)}px, ${Math.round(rect.top)}px)`
					textCaret.style.width = `${Math.max(2, Math.round(rect.width))}px`
					textCaret.style.height = `${Math.round(rect.height)}px`
				}
				// A character selection is drawn as a highlight rather than as the box a
				// stop gets: it is the text that was chosen, and a frame around a line of
				// it would read as a block — which is the thing the two marks differ on.
				const rects = mode === 'textVisual' && textAnchor !== null ? selectionRects() : []
				for (let i = 0; i < rects.length; i++) {
					const mark = poolAt(marks, textMarks, i, `${VIM_CLASS}-select`)
					mark.style.display = ''
					place(mark, rects[i])
				}
				trimPool(textMarks, rects.length)
			}

			/** Enter TEXT on the message the cursor is standing on. */
			const enterText = () => {
				refresh()
				const stop = here()
				// TEXT is the conversation's own output. A control's label is a word to
				// press, not a paragraph to read, and the stop layer is what a reader
				// navigates the shell's own chrome with.
				if (stop === undefined || stop.content !== true) { flash('nothing to read here'); return }
				const buffer = syncTextPosition(stop)
				if (!buffer.lines.length) { flash('nothing to read here'); return }
				textAnchor = null
				textAnchorStop = null
				textLinewise = false
				setMode('text')
				revealText(stop)
			}

			/** Leave the text for the stops, remembering the character for next time. */
			const leaveText = () => {
				textColumn = null
				clearText()
				setMode('normal')
			}

			/**
			 * Start, switch or end a character selection. `v` and `V` are one state
			 * with a flag: while a selection is running, the other key switches its
			 * kind and the same key ends it, which is what Vim does and what lets a
			 * selection keep its anchor while the reader changes their mind.
			 * @param linewise - whether this is Vim's line-wise `V`.
			 * @returns whether the text took the key.
			 */
			const startTextVisual = (linewise) => {
				if (mode === 'textVisual') {
					if (textLinewise === linewise && textVisualSpan === null) {
						textAnchor = null
						textAnchorStop = null
						textVisualSpan = null
						setMode('text')
					} else {
						textLinewise = linewise
						textVisualSpan = null
						paint()
					}
					return true
				}
				const stop = here()
				if (stop === undefined || stop.content !== true) return false
				if (messageBuffer(stop).lines.length === 0) return false
				syncTextPosition(stop)
				textAnchor = textOffset
				textAnchorStop = stop.el
				textLinewise = linewise
				textVisualSpan = null
				setMode('textVisual')
				return true
			}

			/** `v` on a message, kept for the stop-level binding. */
			const selectText = () => {
				if (mode === 'text' || mode === 'textVisual') return startTextVisual(false)
				const stop = here()
				if (stop === undefined || stop.content !== true) return false
				enterText()
				if (mode !== 'text') return false
				return startTextVisual(false)
			}

			/**
			 * Put the character cursor where the page put it: the caret keeps its screen
			 * row, which is what vim does with a cursor while the window scrolls.
			 *
			 * A long answer is many screens, and the character the caret was on may now be
			 * above the top. The row it was on is asked of the document
			 * (`caretRangeFromPoint`) and mapped back to an offset in the message, which is
			 * exact and costs one hit test rather than a walk of the text.
			 * @param anchor - the caret's screen row before the page moved.
			 */
			const settleText = (anchor, port) => {
				const stop = here()
				if (stop === undefined || !messageBuffer(stop).lines.length) return
				if (typeof document.caretRangeFromPoint !== 'function') return
				const box = stop.el.getBoundingClientRect()
				const x = Math.max(20, Math.min(window.innerWidth - 20, Math.round(box.left + 40)))
				const viewport = port?.getBoundingClientRect()
				const top = Math.max(0, viewport?.top ?? 0) + 8
				const bottom = Math.min(window.innerHeight, viewport?.bottom ?? window.innerHeight) - 8
				const y = Math.max(top, Math.min(bottom, anchor))
				const range = document.caretRangeFromPoint(x, y)
				if (range === null || range === undefined) return
				const node = range.startContainer
				const message = node.parentElement?.closest(VIM_CONTENT)
				const target = message === stop.el ? index : stops.findIndex((one) => one.content && one.el === message)
				if (target < 0) return
				const buffer = messageBuffer(stops[target])
				const chunk = buffer.chunks.find((one) => one.node === node)
				if (!chunk) return
				index = target
				textStop = message
				const offset = chunk.start + range.startOffset
				textOffset = Math.max(0, firstTextIndex(buffer.cells.length, (i) => buffer.offsets[i + 1] > offset))
				textColumn = null
				syncTextPosition(stops[target])
			}

			/** Copy the running selection and leave VISUAL, the way Vim's `y` does. */
			const yankSelection = () => {
				const spans = selectedSpans()
				if (spans.length === 0) { flash('nothing to yank'); return }
				const pieces = spans.map(({ buffer, from, to }) => {
					const piece = buffer.text.slice(buffer.offsets[from], buffer.offsets[to])
					if (!textLinewise || piece.endsWith('\n')) return piece
					return `${piece}\n`
				})
				const text = textLinewise ? pieces.join('') : pieces.join('\n\n')
				const characters = spans.reduce((n, span) => n + span.to - span.from, Math.max(0, spans.length - 1) * (textLinewise ? 0 : 2))
				// Vim leaves the cursor at the head of the selection after a yank.
				const anchorIndex = stops.findIndex((stop) => stop.el === textAnchorStop)
				if (anchorIndex >= 0) {
					index = anchorIndex
					textStop = stops[anchorIndex].el
					textOffset = textAnchor
					textColumn = null
				}
				textAnchor = null
				textAnchorStop = null
				textLinewise = false
				textVisualSpan = null
				setMode('text')
				writeClipboard(text, 'the selection', characters)
			}

			/** Copy a buffer span, adding the line break a line-wise yank owns. */
			const yankSpan = (buffer, span) => {
				const text = buffer.text.slice(buffer.offsets[span.start], buffer.offsets[span.end])
				const linewise = span.linewise === true
				const copied = linewise && !text.endsWith('\n') ? `${text}\n` : text
				writeClipboard(copied, linewise ? 'the line' : 'the selection', span.end - span.start + (linewise ? 1 : 0))
			}

			/** `yy`: the whole logical line under the cursor, with its break. */
			const yankLine = () => {
				const stop = here()
				if (stop === undefined || stop.content !== true) { flash('nothing to yank'); return }
				const buffer = syncTextPosition(stop)
				const line = lineAt(buffer, textOffset)
				if (line === undefined) { flash('nothing to yank'); return }
				yankSpan(buffer, { start: line.start, end: line.end, linewise: true })
			}

			/**
			 * `y` plus a motion, as `yw`, `y$` or `yj`. The cursor is put back where it
			 * was before the motion, because an operator moves over text rather than
			 * through it.
			 * @param key - the motion, or `y` for the line.
			 */
			const yankMotion = (key) => {
				const stop = here()
				if (stop === undefined || stop.content !== true) { flash('nothing to yank'); return }
				const buffer = syncTextPosition(stop)
				if (buffer.cells.length === 0) { flash('nothing to yank'); return }
				if (key === 'y') { yankLine(); return }
				const line = lineAt(buffer, textOffset)
				if (line === undefined) return
				const before = textOffset
				if (key === 'w') {
					let end = wordSpan(buffer.cells, before).end
					while (end < line.end && /\s/u.test(buffer.cells[end])) end++
					if (end <= before) { flash('nothing to yank'); return }
					yankSpan(buffer, { start: before, end: Math.min(end, line.end) })
					return
				}
				if (key === 'l') {
					if (before >= line.end) { flash('nothing to yank'); return }
					yankSpan(buffer, { start: before, end: Math.min(before + 1, line.end) })
					return
				}
				const savedColumn = textColumn
				const { at } = moveWithin(buffer, before, key)
				textColumn = savedColumn
				const start = Math.min(before, at)
				const end = Math.max(before, at)
				if (key === 'j' || key === 'k') {
					yankSpan(buffer, {
						start: lineAt(buffer, start).start,
						end: lineAt(buffer, end).end,
						linewise: true,
					})
					return
				}
				const throughEnd = key === '$' || key === 'e'
				yankSpan(buffer, { start, end: throughEnd ? end + 1 : end })
			}

			/** `y` plus an object: `yiw`, `yaw`, `yip`, `yap`, and the W forms. */
			const yankObject = (around, key) => {
				const stop = here()
				if (stop === undefined || stop.content !== true) { flash('nothing to yank'); return }
				if (key !== 'w' && key !== 'W' && key !== 'p') return
				const buffer = syncTextPosition(stop)
				const span = objectSpan(buffer, key, around)
				if (span === null) { flash('nothing to yank'); return }
				yankSpan(buffer, span)
			}

			/** Move to a readable message, skipping inline controls and empty output. */
			const adjacentText = (direction) => {
				for (let i = index + direction; i >= 0 && i < stops.length; i += direction) {
					if (!stops[i].content) continue
					const buffer = messageBuffer(stops[i])
					if (!buffer.lines.length) continue
					index = i
					textStop = stops[i].el
					return buffer
				}
				return null
			}

			/** Put the cursor on the first character of a readable message. */
			const landOnText = (target, atEnd) => {
				const buffer = messageBuffer(stops[target])
				if (buffer.lines.length === 0) return false
				index = target
				textStop = stops[target].el
				if (atEnd) {
					textOffset = firstNonblank(buffer, buffer.lines[buffer.lines.length - 1])
				} else textOffset = buffer.lines[0].start
				textColumn = null
				return true
			}

			/** The first or last readable message, which is what `gg` and `G` land on. */
			const goToTextEnd = (where) => {
				refresh()
				const walk = []
				for (let i = 0; i < stops.length; i++) {
					if (stops[i].content && messageBuffer(stops[i]).lines.length > 0) walk.push(i)
				}
				if (walk.length === 0) { flash('nothing to read'); return false }
				const target = where === 'first' ? walk[0] : walk[walk.length - 1]
				landOnText(target, where === 'last')
				revealText(stops[index])
				return true
			}

			/**
			 * Move inside the current message, then across its edge when the key names a
			 * walk that continues there. This is t3's split: `j` and `k` walk lines and
			 * hand over to the next or previous message, while `h`, `l` and the word
			 * motions stay on the line or in the block.
			 * @param key - the motion.
			 * @param amount - how many times to take it.
			 */
			const moveText = (key, amount) => {
				const stop = here()
				if (stop === undefined || stop.content !== true) return
				textVisualSpan = null
				let buffer = syncTextPosition(stop)
				if (buffer.lines.length === 0) return
				const vertical = key === 'j' || key === 'k' || key === 'J' || key === 'K'
				if (vertical) textColumn ??= textOffset - lineAt(buffer, textOffset).start
				else textColumn = null
				for (let i = 0; i < amount; i++) {
					if (key === 'J' || key === 'K') {
						const direction = key === 'J' ? 1 : -1
						const before = index
						const neighbor = adjacentText(direction)
						if (neighbor === null) { index = before; break }
						buffer = neighbor
						textOffset = key === 'J'
							? buffer.lines[0].start
							: firstNonblank(buffer, buffer.lines[buffer.lines.length - 1])
						textColumn = null
						continue
					}
					const { at, moved } = moveWithin(buffer, textOffset, key)
					if (moved) { textOffset = at; continue }
					if (key !== 'j' && key !== 'k' && key !== '{' && key !== '}') break
					const direction = key === 'j' || key === '}' ? 1 : -1
					const before = index
					const neighbor = adjacentText(direction)
					if (neighbor === null) { index = before; break }
					buffer = neighbor
					if (direction > 0) textOffset = buffer.lines[0].start
					else textOffset = firstNonblank(buffer, buffer.lines[buffer.lines.length - 1])
					textColumn = null
				}
				revealText(stops[index])
			}

			/** The second key of f/F/t/T is a literal, including digits and punctuation. */
			const findTextCharacter = (prefix, event, amount) => {
				const stop = here()
				if (stop === undefined || stop.content !== true) return
				const buffer = syncTextPosition(stop)
				const line = lineAt(buffer, textOffset)
				if (line === undefined) return
				const target = event.key
				if (typeof target !== 'string' || [...target].length !== 1) return
				const forward = prefix === 'f' || prefix === 't'
				const step = forward ? 1 : -1
				for (let at = textOffset + step; at >= line.start && at < line.end; at += step) {
					if (buffer.cells[at] !== target || --amount > 0) continue
					if (prefix === 't') at = Math.max(line.start, at - 1)
					if (prefix === 'T') at = Math.min(line.end - 1, at + 1)
					textOffset = at
					textColumn = null
					revealText(stop)
					return
				}
			}

			/** The object key after `i`, `a`, `yi` or `ya`. */
			const textObjectKey = (event) => {
				if (event.code === 'KeyP') return 'p'
				if (event.code === 'KeyW') return event.shiftKey ? 'W' : 'w'
				return null
			}

			/** Apply an `i` or `a` object to a running selection. */
			const selectTextObject = (around, key) => {
				const stop = here()
				if (stop === undefined || stop.content !== true || mode !== 'textVisual') return false
				const buffer = syncTextPosition(stop)
				const span = objectSpan(buffer, key, around)
				if (span === null) return false
				textAnchorStop = stop.el
				textAnchor = span.start
				textLinewise = span.linewise === true
				textVisualSpan = { start: span.start, end: span.end }
				textOffset = textLinewise
					? lineAt(buffer, Math.max(span.start, span.end - 1)).start
					: span.end - 1
				textColumn = null
				revealText(stop)
				return true
			}

			const textKey = (event, amount) => {
				if (event.ctrlKey || event.altKey || event.metaKey) return false
				const { code, shiftKey } = event
				if (code === 'Escape') {
					if (mode === 'textVisual') {
						textAnchor = null
						textAnchorStop = null
						textLinewise = false
						textVisualSpan = null
						setMode('text')
					} else leaveText()
					return true
				}
				if (code === 'KeyV') return startTextVisual(shiftKey)
				if (code === 'KeyY' && !shiftKey) {
					if (mode === 'textVisual') yankSelection()
					else waitForKey('y')
					return true
				}
				if (code === 'KeyG' && shiftKey) {
					goToTextEnd('last')
					return true
				}
				const motion = textMotionFor(event)
				if (motion === null) return false
				moveText(motion, amount)
				return true
			}
			const textMotions = {
				KeyH: 'h', KeyL: 'l', KeyW: 'w', KeyB: 'b', KeyE: 'e', Digit0: '0',
				KeyJ: 'j', KeyK: 'k', ArrowDown: 'j', ArrowUp: 'k',
			}
			const shiftedTextMotions = {
				KeyJ: 'J', KeyK: 'K', Digit4: '$', Digit6: '^',
				BracketLeft: '{', BracketRight: '}',
			}
			/** The motion a key names in TEXT, or null when it names none. */
			const textMotionFor = (event) => (
				event.shiftKey ? shiftedTextMotions[event.code] : textMotions[event.code]
			) ?? null
			/** The motions the `y` operator can take. */
			const yankMotionFor = (event) => {
				if (!event.shiftKey) return ({
					KeyH: 'h', KeyJ: 'j', KeyK: 'k', KeyL: 'l', KeyW: 'w', KeyB: 'b', KeyE: 'e', Digit0: '0',
				})[event.code] ?? null
				return ({ Digit4: '$', Digit6: '^', BracketLeft: '{', BracketRight: '}' })[event.code] ?? null
			}

			/**
			 * The keys TEXT adds to the layer's help. Vim's own unit of operation is
			 * here rather than the stop: a motion moves the caret, `v` and `V` select
			 * characters or lines, and `y` is an operator waiting for a motion or an
			 * object.
			 */
			/**
			 * Whether a NORMAL key is a text operation on the message under the cursor.
			 * This is what makes the chat read the way t3's Vim does without a second
			 * Enter key: the first motion steps into the message and moves a character,
			 * while the stop layer keeps the keys on the shell's own controls.
			 * @param event - the keydown.
			 * @returns whether TEXT should take over.
			 */
			const messageStartsText = (event) => {
				const stop = here()
				if (stop === undefined || stop.content !== true) return false
				if (messageBuffer(stop).lines.length === 0) return false
				if (event.altKey || event.metaKey) return false
				const { code, shiftKey } = event
				if (event.ctrlKey) return ['KeyF', 'KeyB', 'KeyD', 'KeyU'].includes(code)
				if (shiftKey) {
					return ['KeyJ', 'KeyK', 'KeyG', 'KeyV', 'KeyF', 'KeyT', 'Digit4', 'Digit6',
						'BracketLeft', 'BracketRight', 'Space'].includes(code)
				}
				return ['KeyH', 'KeyJ', 'KeyK', 'KeyL', 'KeyW', 'KeyB', 'KeyE', 'KeyF', 'KeyT',
					'KeyV', 'KeyY', 'Digit0', 'KeyD', 'KeyU', 'Space', 'PageDown', 'PageUp',
					'ArrowDown', 'ArrowUp'].includes(code)
			}

			const VIM_TEXT_BINDINGS = [
				{ help: 'h l', about: 'One character left / right within the line' },
				{ help: 'w b e', about: 'Word forward / back / end (Chinese: a character)' },
				{ help: '0 ^ $', about: 'Line start / first nonblank / last character' },
				{ help: 'j k', about: 'Line down / up; continue into the adjacent message' },
				{ help: 'J K', about: 'Jump to the next / previous message' },
				{ help: 'gg G', about: 'First / last message' },
				{ help: '{ }', about: 'Previous / next paragraph' },
				{ help: 'f F t T', about: 'Find a character on this line, or stop just before it' },
				{ help: 'v', about: 'Select characters' },
				{ help: 'V', about: 'Select whole lines' },
				{ help: 'viw vaw viW vaW vip vap', about: 'Select a word, WORD or paragraph; a includes the space around it' },
				{ help: 'y', about: 'Yank a motion, line, word or paragraph' },
				{ help: 'ctrl-d ctrl-u d u', about: 'Half a screen down / up; a selection extends with it' },
				{ help: 'page-down page-up space shift-space', about: 'A screen on / back; a selection extends with the page' },
				{ help: 'esc', about: 'Return to the stops' },
			]
