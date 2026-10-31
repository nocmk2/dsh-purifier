		/* --------------------------------------------------------------- caret */

		/**
		 * The caret, drawn rather than left to the browser.
		 *
		 * Three text fields get one: the shell's composer, which ships an
		 * accent-blue caret in an otherwise neutral card, and the two `<input>`s
		 * this bundle owns — its own box on the Plugins page and the sidebar
		 * wordmark's editor — which ship whatever the browser gives an input. All
		 * three are replaced by one overlay the knobs shape — a bar, a block or an
		 * underscore, at a thickness and on a blink this bundle owns — and the
		 * native caret is taken down only while that overlay is actually up.
		 *
		 * It is placed from the live selection rather than from a model of the
		 * field, so a click, a drag, a key, a paste and an autoscroll all move it
		 * the way they move the caret. Two measurements feed it, because the
		 * composer and the two inputs report differently. The composer is a
		 * contenteditable, so its caret is a collapsed range and the browser
		 * measures it — but a caret with no text in front of it reports 0×0, which
		 * is a composer that has just been emptied and every empty line in one, so
		 * the line is measured there with a zero-width character put in it and
		 * taken straight back out. The bundle's boxes are `<input>`s, whose caret
		 * no script can see — the selection APIs stop at their edge, and they are
		 * text fields rather than number boxes for exactly that reason, since a
		 * number box does not even report an index. So the text before the caret
		 * is laid out in a hidden copy of the box and the glyph at the caret is
		 * what the caret's box is read from there.
		 *
		 * Standing down is as much of the job as drawing: a blur, a selection that
		 * is not collapsed, an IME composition in flight and Lexical's own block
		 * cursor beside a chip all hand the field back to the browser. A caret that
		 * cannot be placed is the browser's, never a hole where a caret used to be.
		 */

		/** The overlay's own class; the sheet dresses it and knows its shapes. */
		const CARET_CLASS = 'dsh-purifier-caret'
		/** Written on the field the overlay stands in for; the sheet hides its caret. */
		const CARET_DOWN = 'data-purifier-caret'
		/** The shell's composer: the conversation's contenteditable. */
		const CARET_COMPOSER = '[data-composer-input]'
		/** Lexical's own block cursor, which is the caret it draws beside a chip. */
		const CARET_BLOCK = '[data-lexical-cursor]'
		/** The three shapes, by the value the knob carries. */
		const CARET_SHAPE_BLOCK = 1
		const CARET_SHAPE_UNDERSCORE = 2
		/** Nothing faster than this is a caret rather than a strobe. */
		const CARET_BLINK_FLOOR = 200
		/**
		 * What a block caret falls back to when there is no glyph to measure: six
		 * tenths of an em, which is where a Latin advance lands and is under the
		 * full em a CJK one takes.
		 */
		const CARET_BLOCK_FALLBACK = 0.6
		/**
		 * The displays a line is not. A block box is the paragraph the caret
		 * stands in, and a caret measured as tall as one is a caret as tall as the
		 * field; what carries a line is everything an inline box carries, and the
		 * test is written the way a browser answers it — the outer display, not
		 * the inner one, so an inline-flex chip is still a line.
		 */
		const CARET_BLOCK_LEVEL = /^(block|flow-root|flex|grid|list-item|table|ruby)/
		/**
		 * What a line takes when the block it is in states no line-height of its
		 * own — `normal` — which is the font's own em plus the leading every engine
		 * starts from.
		 */
		const CARET_LINE_FALLBACK = 1.2
		/**
		 * How often a placed caret is re-measured for a move nothing announced: a
		 * panel opening under the composer, a font arriving, a scroll inside a
		 * container that does not bubble. Only while the caret is up.
		 */
		const CARET_TICK = 400
		/**
		 * Every property that decides where a glyph lands, copied from the field
		 * onto the mirror before it is measured: the type, the spacing, the
		 * alignment and the box a glyph is laid out in — padding and border both,
		 * and the border *style* with the width, since a width over a style of
		 * `none` is no width at all and would leave the copy a hair wider than the
		 * field it copies.
		 */
		const CARET_MIRROR_PROPS = [
			'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
			'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
			'borderTopStyle', 'borderRightStyle', 'borderBottomStyle', 'borderLeftStyle',
			'fontFamily', 'fontSize', 'fontStyle', 'fontWeight', 'fontStretch', 'fontVariant',
			'letterSpacing', 'wordSpacing', 'lineHeight', 'textAlign', 'textIndent',
			'textTransform', 'direction', 'wordBreak', 'overflowWrap', 'tabSize',
		]

		/** The overlay, once the document can hold one. */
		let caretOverlay = null
		/** The mirror an input's caret is measured in; built on first use. */
		let caretMirrorNode = null
		/** The 2d context glyphs are measured on; built on first use, null when there is none. */
		let caretScratch = null
		/** The field the overlay is standing in for, or null while it is down. */
		let caretHeld = null
		/** The placement the overlay was last written with, so a repaint that moves nothing writes nothing. */
		let caretPlaced = ''
		/** The frame a requested repaint runs on; 0 while none is pending. */
		let caretPending = 0
		/** Whether an IME composition is in flight, which is the native caret's turn. */
		let caretComposing = false
		/** Whether the slow tick is running. */
		let caretTicking = false
		/** The tick's id, while one is running. */
		let caretTicker = 0

		/**
		 * A length out of a computed style, as a number. A property that does not
		 * resolve — `auto`, or a stub that answers with nothing at all — is zero
		 * rather than a NaN that would poison a transform.
		 * @param value - the computed value.
		 * @returns the length in pixels.
		 */
		function caretPx(value) {
			const number = Number.parseFloat(value)
			return Number.isFinite(number) ? number : 0
		}

		/**
		 * The blink the sheet is written with: the knob, clamped, and never faster
		 * than an eye can follow. Zero is the one value that is not a duration —
		 * it asks for a caret that does not blink, which the script expresses by
		 * leaving the animation off rather than by asking for a zero-length one.
		 * @returns milliseconds per blink, or 0 for a steady caret.
		 */
		function caretBlink() {
			const [min, max] = BOUNDS.caretBlinkMs
			const period = Math.min(max, Math.max(min, TUNING.caretBlinkMs))
			return period === 0 ? 0 : Math.max(CARET_BLINK_FLOOR, Math.round(period))
		}

		/** The bar's and the underscore's thickness, clamped to the range its form enforces. */
		function caretThickness() {
			const [min, max] = BOUNDS.caretWidth
			return Math.min(max, Math.max(min, TUNING.caretWidth))
		}

		/** The shape the knob picks, as the value the sheet's rules read. */
		function caretShape() {
			const shape = Math.round(TUNING.caretStyle)
			return shape === CARET_SHAPE_BLOCK ? 'block' : shape === CARET_SHAPE_UNDERSCORE ? 'underscore' : 'bar'
		}

		/**
		 * The mirror: a hidden copy of an input, in the body, that the caret inside
		 * one is measured in. It is one element for the life of the plugin — a caret
		 * moves far more often than a field is focused — and every property that
		 * places a glyph is copied onto it per measurement, because the fields this
		 * bundle draws for do not share a type.
		 * @returns the mirror element, or null where the document cannot hold one.
		 */
		function caretMirror() {
			if (caretMirrorNode !== null) return caretMirrorNode
			if (typeof document.createElement !== 'function') return null
			const node = document.createElement('div')
			node.className = `${CARET_CLASS}-mirror`
			node.setAttribute('aria-hidden', 'true')
			document.body?.appendChild?.(node)
			caretMirrorNode = node
			return node
		}

		/**
		 * The scratch context a glyph is measured on. The composer belongs to
		 * Lexical, which reverts any foreign node it finds in its own tree, so
		 * nothing may be inserted to measure with: the advance of a glyph is asked
		 * of a canvas carrying the composer's own type instead.
		 * @returns the context, or null where the document cannot make one.
		 */
		function caretCanvas() {
			if (caretScratch !== null) return caretScratch
			if (typeof document.createElement !== 'function') return null
			const context = document.createElement('canvas').getContext?.('2d')
			if (context === null || context === undefined || typeof context.measureText !== 'function') return null
			caretScratch = context
			return caretScratch
		}

		/**
		 * One glyph's advance in a given type. A `font` the canvas refuses leaves
		 * the context on its default and answers with a width that is merely wrong,
		 * which a block caret survives; the letter spacing the composer may carry is
		 * not part of it, and is not worth a second canvas pass on a caret.
		 * @param glyph - the character to measure.
		 * @param style - the computed style to measure it in.
		 * @returns the advance in pixels, 0 when nothing could be measured.
		 */
		function caretGlyphWidth(glyph, style) {
			const context = caretCanvas()
			if (context === null) return 0
			context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
			const width = context.measureText(glyph).width
			return Number.isFinite(width) ? width : 0
		}

		/**
		 * The advance of the glyph the caret stands in front of, in the composer's
		 * own type: the width a block caret takes, so what it covers is what the
		 * sheet's blend inverts. The text either side of the caret is read off the
		 * range — a caret at the end of a line has nothing in front of it and takes
		 * the glyph it follows instead.
		 * @param range - the collapsed caret range.
		 * @param style - the composer's computed style.
		 * @returns the advance in pixels, 0 when neither side has a glyph.
		 */
		function caretAdvance(range, style) {
			const node = range.startContainer
			const text = node.nodeType === 3 ? String(node.nodeValue ?? '') : ''
			const offset = range.startOffset
			const glyph = [...text.slice(offset)][0] ?? [...text.slice(0, offset)].at(-1)
			return glyph === undefined ? 0 : caretGlyphWidth(glyph, style)
		}

		/**
		 * One box as the caret sees it from a side: the edge the caret stands on,
		 * and the height it stands beside. A box the engine reports collapsed is no
		 * line — a 0×0 rect is the answer the line is read around in the first
		 * place — so it is nothing here rather than a caret at the origin.
		 * @param rect - the box, as the engine reports it.
		 * @param side - 1 for a box in front of the caret, -1 for one behind it.
		 * @returns the line's box in viewport coordinates, or null.
		 */
		function caretSideBox(rect, side) {
			if (rect === null || rect === undefined || !(rect.height > 0)) return null
			return { left: side > 0 ? rect.left : rect.right, top: rect.top, height: rect.height }
		}

		/**
		 * Whether a node lays out a line of its own or takes one from a parent: the
		 * outer display, asked the way a browser answers it, so an inline-flex chip
		 * is still a line and a paragraph never is. A block measured as a line
		 * would draw a caret as tall as the paragraph it holds.
		 * @param node - the element to ask about.
		 * @returns true when the node is block-level.
		 */
		function caretBlockLevel(node) {
			if (typeof getComputedStyle !== 'function') return false
			const display = getComputedStyle(node).display
			return typeof display === 'string' && CARET_BLOCK_LEVEL.test(display)
		}

		/**
		 * The box the caret borrows from one side of it: the inline box in front of
		 * the caret, else the one behind it, which on a line with no glyphs in it is
		 * the only thing that knows where the line is.
		 *
		 * The side is read into the box as well as out of it: a caret stands at the
		 * left edge of what is in front of it and at the right edge of what it has
		 * just left, so a chip the caret comes back to is entered from where the
		 * caret is rather than from where the chip started. A text node is read as
		 * the one character on that side rather than as a node, because a newline
		 * carries the line it *ends*: a caret in front of one stands at the start of
		 * the line after it, which is the box wanted here.
		 * @param container - the node the caret's range starts in.
		 * @param offset - where in that node the caret stands.
		 * @param side - 1 for the node in front of the caret, -1 for the one behind.
		 * @returns the line's box in viewport coordinates, or null.
		 */
		function caretLineSide(container, offset, side) {
			if (typeof document === 'undefined' || typeof document.createRange !== 'function') return null
			/** Whether the caret stands between the container's children rather than inside text. */
			const between = container.nodeType !== 3
			const node = between ? container.childNodes?.[side > 0 ? offset : offset - 1] ?? null : container
			if (node === null || node === undefined) return null
			if (node.nodeType === 3) {
				const text = String(node.nodeValue ?? '')
				const at = between ? (side > 0 ? 0 : text.length - 1) : side > 0 ? offset : offset - 1
				if (!(at >= 0) || at >= text.length) return null
				const range = document.createRange()
				range.setStart(node, at)
				range.setEnd(node, at + 1)
				return caretSideBox(range.getBoundingClientRect(), side)
			}
			if (caretBlockLevel(node)) return null
			return caretSideBox(node.getBoundingClientRect?.(), side)
		}

		/**
		 * The block the caret's line is laid out in: the nearest ancestor that lays
		 * out a line of its own — the paragraph a caret stands in, and for a root
		 * the editor has not put a paragraph into, the editable itself.
		 * @param container - the node the caret's range starts in.
		 * @returns the block element, or null.
		 */
		function caretBlockOf(container) {
			let node = container.nodeType === 3 ? container.parentElement : container
			while (node !== null && node !== undefined && node.nodeType === 1 && caretBlockLevel(node) === false) node = node.parentElement
			return node !== null && node !== undefined && node.nodeType === 1 ? node : null
		}

		/**
		 * The line read off the block itself, for a caret with nothing inline to
		 * read: a paragraph the shell has left empty, and the root of a composer
		 * Lexical has not put a paragraph into yet — the state the composer opens
		 * in, and the one a caret drawn at the card's own left edge, below the
		 * line it belongs to, comes from.
		 *
		 * The box is the block's own content edge rather than its border box: a
		 * caret belongs to the text, and the field's padding is the ground the text
		 * starts inside of. The line is the one the block lays its lines out on; a
		 * block that states none — `normal` — takes the font's own em at the
		 * leading every engine starts from.
		 * @param container - the node the caret's range starts in.
		 * @returns the line's box in viewport coordinates, or null.
		 */
		function caretBlockLine(container) {
			if (typeof getComputedStyle !== 'function') return null
			const block = caretBlockOf(container)
			if (block === null) return null
			const style = getComputedStyle(block)
			const height = caretPx(style.lineHeight) || caretPx(style.fontSize) * CARET_LINE_FALLBACK
			if (!(height > 0)) return null
			const rect = block.getBoundingClientRect()
			return {
				left: rect.left + caretPx(style.borderLeftWidth) + caretPx(style.paddingLeft),
				top: rect.top + caretPx(style.borderTopWidth) + caretPx(style.paddingTop),
				height,
			}
		}

		/**
		 * The line box the caret stands on, for the line the engine reports 0×0:
		 * an empty line has no glyphs, so the collapsed range inside it has no box
		 * — the state a composer opens in, and every empty line in one.
		 *
		 * Nothing is put into the line to measure it. The composer belongs to
		 * Lexical, whose reconciler watches its own tree: a node inserted there —
		 * even one taken straight back out, even with no layout read between the
		 * two — is a childList mutation the observer still delivers, and the
		 * editor commits an update for it. The shell turns every update into a
		 * trigger track (the draft editor registers an update listener that feeds
		 * `inputTriggers.track`), and a track over an empty draft closes the menu
		 * the + button has just opened: a caret repaint must not dismiss a menu
		 * nobody dismissed. So the line is read rather than made, and what is read
		 * is the box already standing at the caret — the inline box in front of it,
		 * else the one behind it, else the block the caret stands in, which is the
		 * answer for a line that holds nothing inline at all.
		 *
		 * Every one of the three is inside the field: the caret is placed from the
		 * text's own ground and never from a box the field is a child of, which is
		 * what drew it at the card's left edge. A caret whose line cannot be read
		 * at all is left to the browser, which is the answer this file gives
		 * everywhere else.
		 * @param container - the node the caret's range starts in.
		 * @param offset - where in that node the caret stands.
		 * @returns the line's box in viewport coordinates, or null.
		 */
		function caretLineBox(container, offset) {
			return caretLineSide(container, offset, 1)
				?? caretLineSide(container, offset, -1)
				?? caretBlockLine(container)
		}

		/**
		 * The caret's box inside the composer: the collapsed range the browser keeps
		 * for it. Chromium reports a 0×0 rect for a caret at the start of a block
		 * that holds no text — every composer that has just been emptied, and every
		 * empty line in one — and what that rect stands in front of is not a line
		 * box; the line is read for itself in that case, and the caret takes the
		 * line's own ground rather than the field's: the left edge where a glyph
		 * would start and the height of the line it stands on.
		 * @param composer - the contenteditable.
		 * @param style - its computed style, for the glyph a block caret takes.
		 * @returns the box in viewport coordinates, or null when there is no caret.
		 */
		function caretRangeBox(composer, style) {
			const selection = window.getSelection?.()
			if (selection === null || selection === undefined) return null
			if (selection.rangeCount === 0 || selection.isCollapsed !== true) return null
			const range = selection.getRangeAt(0)
			if (typeof composer.contains !== 'function' || !composer.contains(range.startContainer)) return null
			const rect = range.getBoundingClientRect()
			const box = rect.height > 0 ? rect : caretLineBox(range.startContainer, range.startOffset)
			if (box === null || !(box.height > 0)) return null
			return {
				left: box.left,
				top: box.top,
				height: box.height,
				advance: caretAdvance(range, style),
			}
		}

		/**
		 * The caret's box inside an `<input>`, which no script can read: the text up
		 * to the caret is laid out in the mirror, and the glyph at the caret is what
		 * the box is measured from — the one after it, or, at the end of the text,
		 * the one before it and its advance. A caret with nothing in front of it is
		 * the case a trailing space would otherwise answer for, and a space that
		 * hangs off a right-aligned line is not where the caret is.
		 * @param field - the focused input.
		 * @param style - its computed style.
		 * @returns the box in viewport coordinates, or null when it cannot be read.
		 */
		function caretFieldBox(field, style) {
			const index = field.selectionStart
			if (typeof index !== 'number') return null
			const rect = field.getBoundingClientRect()
			const mirror = caretMirror()
			if (mirror === null) return null
			for (const property of CARET_MIRROR_PROPS) mirror.style[property] = style[property]
			mirror.style.boxSizing = 'border-box'
			mirror.style.width = `${rect.width}px`
			mirror.textContent = ''
			const value = String(field.value ?? '')
			const after = value.slice(index, index + 1)
			const before = after === '' ? value.slice(index - 1, index) : ''
			const marker = document.createElement('span')
			// A caret in an empty box still needs a box to read, and a space has one.
			marker.textContent = after !== '' ? after : before !== '' ? before : ' '
			mirror.appendChild(document.createTextNode(value.slice(0, after === '' ? index - before.length : index)))
			mirror.appendChild(marker)
			const height = marker.offsetHeight
			if (!(height > 0)) return null
			const top = caretPx(style.borderTopWidth)
			const bottom = caretPx(style.borderBottomWidth)
			const scroll = typeof field.scrollLeft === 'number' ? field.scrollLeft : 0
			return {
				left: rect.left + caretPx(style.borderLeftWidth) + marker.offsetLeft + (after === '' ? marker.offsetWidth : 0) - scroll,
				top: rect.top + top + Math.max(0, (rect.height - top - bottom - height) / 2),
				height,
				advance: marker.offsetWidth,
			}
		}

		/**
		 * The field the overlay should be drawn for, or null when the browser's own
		 * caret has the floor: the knob turned off, an IME composition in flight,
		 * nothing focused, focus outside the three fields, or Lexical's own block
		 * cursor — which is already a caret, and a block one at that.
		 * @returns the field and how it reports its caret, or null.
		 */
		function caretTarget() {
			if (TUNING.caretEnabled < 1 || caretComposing) return null
			const active = document.activeElement ?? null
			if (active === null || typeof active.matches !== 'function') return null
			if (active.matches(CARET_COMPOSER)) {
				// The inert composer — a blank session with no workspace — is not
				// editable, and an uneditable box has no caret to stand in for.
				if (active.isContentEditable === false) return null
				if (typeof active.querySelector === 'function' && active.querySelector(CARET_BLOCK) !== null) return null
				return { element: active, editable: true }
			}
			// This bundle's own boxes, and only those: the classes are ours, so
			// the caret never lands in a field whose caret index cannot be read.
			// They report the same way — all three are `<input>`s — and they are
			// the box the form's sliders are typed into, the wordmark's own editor,
			// and the search box the settings page draws over the form: a page whose
			// one text field kept the browser's caret would read as a seam.
			if (active.matches(`.${CONFIG_CLASS}-input`)) return { element: active, editable: false }
			if (active.matches(`.${CONFIG_CLASS}-searchBox`)) return { element: active, editable: false }
			if (active.matches(`.${WORDS_CLASS}-editing`)) return { element: active, editable: false }
			return null
		}

		/**
		 * Take the overlay down and give the field its own caret back. Idempotent,
		 * because every event that cannot place a caret calls it.
		 */
		function standCaretDown() {
			if (caretHeld !== null) {
				if (typeof caretHeld.removeAttribute === 'function') caretHeld.removeAttribute(CARET_DOWN)
				caretHeld = null
			}
			if (caretOverlay !== null) {
				caretOverlay.dataset.shown = '0'
				caretPlaced = ''
			}
			stopCaretTick()
		}

		/**
		 * Start the blink over: a caret that has just moved is solid, and only
		 * starts blinking once it has stood still, which is what every editor this
		 * one is measured against does. A CSS animation cannot be restarted by
		 * rewriting the property that declares it; it takes the declaration, a
		 * style pass, and the declaration again. The read in the middle is what
		 * commits the first write, and it is a style read rather than a layout one:
		 * an animation name is not a length.
		 */
		function restartCaretBlink() {
			const overlay = caretOverlay
			if (overlay === null || caretBlink() === 0) return
			overlay.style.animation = 'none'
			void getComputedStyle(overlay).animationName
			overlay.style.animation = ''
		}

		/**
		 * Place the overlay, or stand it down. Everything a key, a click, a
		 * composition or the knobs report goes through this, and so does the slow
		 * tick; only the scroll waits for a frame. The write is skipped when the
		 * placement has not moved, so a repaint that changes nothing costs one
		 * measurement and no more.
		 */
		function paintCaret() {
			const overlay = caretOverlay
			if (overlay === null) return
			const target = caretTarget()
			if (target === null) { standCaretDown(); return }
			// Which field the caret is standing in. The vim layer folds the composer
			// outside INSERT — a card that looks ready to type while its keys go to
			// the page is the one thing a reader gets wrong about NORMAL — and a
			// caret blinking in that shelf would be the box making the same claim.
			// The stylesheet hides the overlay on this attribute, and the layers stay
			// independent: the caret says where it is, the vim sheet decides when a
			// caret in the composer means what it says.
			const field = target.element.matches?.(CARET_COMPOSER) === true ? 'composer' : 'field'
			if (overlay.dataset.field !== field) overlay.dataset.field = field
			const style = getComputedStyle(target.element)
			const box = target.editable ? caretRangeBox(target.element, style) : caretFieldBox(target.element, style)
			if (box === null) { standCaretDown(); return }
			const shape = caretShape()
			const thickness = caretThickness()
			// A bar and an underscore are the knob's own thickness; a block is as wide
			// as the glyph it stands in front of, so the character stays readable
			// through the blend the sheet paints it with.
			const em = caretPx(style.fontSize)
			const width = shape === 'block' ? (box.advance > 0 ? box.advance : em * CARET_BLOCK_FALLBACK) : thickness
			const height = shape === 'underscore' ? thickness : box.height
			const top = shape === 'underscore' ? box.top + box.height - height : box.top
			const placement = `${Math.round(box.left)}|${Math.round(top)}|${Math.round(width)}|${Math.round(height)}|${shape}`
			if (caretHeld !== target.element) {
				if (caretHeld !== null && typeof caretHeld.removeAttribute === 'function') caretHeld.removeAttribute(CARET_DOWN)
				caretHeld = target.element
				caretHeld.setAttribute(CARET_DOWN, 'on')
			}
			const blink = caretBlink() === 0 ? '0' : '1'
			if (overlay.dataset.blink !== blink) overlay.dataset.blink = blink
			if (placement !== caretPlaced) {
				caretPlaced = placement
				overlay.dataset.shape = shape
				overlay.style.width = `${width}px`
				overlay.style.height = `${height}px`
				overlay.style.transform = `translate(${box.left}px, ${top}px)`
				restartCaretBlink()
			}
			overlay.dataset.shown = '1'
			startCaretTick()
		}

		/**
		 * Ask for a repaint on the next frame. Only the scroll comes through here:
		 * scrolling moves the field under the caret rather than the caret inside
		 * it, so a frame of lag is invisible, and a scroll fires far more often
		 * than anything else that moves a caret. Everything a key or a click does
		 * repaints at once — a caret that waits for a frame is a caret the key has
		 * already outrun, and a frame is not promised to a window in the
		 * background.
		 */
		function requestCaret() {
			if (caretPending !== 0) return
			caretPending = requestAnimationFrame(() => {
				caretPending = 0
				paintCaret()
			})
		}

		/** Start the slow tick, which runs only while a caret is up. */
		function startCaretTick() {
			if (caretTicking) return
			caretTicking = true
			caretTicker = setInterval(paintCaret, CARET_TICK)
		}

		/** Stop the slow tick with the caret. */
		function stopCaretTick() {
			if (!caretTicking) return
			caretTicking = false
			clearInterval(caretTicker)
			caretTicker = 0
		}

		/**
		 * Stand the caret up: one overlay in the body, the listeners that move it,
		 * and the mirror it measures an input's caret in. The overlay carries no
		 * text and takes no pointer; it is decoration over a field the shell owns.
		 * @param ctx - client root context.
		 * @returns disposer taking the overlay, the listeners and the attribute back out.
		 */
		function installCaret(ctx) {
			if (typeof document === 'undefined' || typeof document.createElement !== 'function' || document.body == null) return () => {}
			const overlay = document.createElement('div')
			overlay.className = CARET_CLASS
			overlay.setAttribute('aria-hidden', 'true')
			overlay.dataset.shown = '0'
			overlay.dataset.blink = '1'
			overlay.dataset.shape = 'bar'
			document.body.appendChild(overlay)
			caretOverlay = overlay

			/**
			 * A composition is the native caret's turn: the IME draws over the text it
			 * is composing, and an overlay measured from a selection that has not
			 * settled yet is worse than the caret it replaced — for a keyboard that
			 * composes, that is every keystroke.
			 */
			const composing = () => { caretComposing = true; paintCaret() }
			const composed = () => { caretComposing = false; paintCaret() }
			/** A window in the background keeps no caret: the native one is gone, and
			 * so is this. */
			const blurred = () => { standCaretDown() }
			/**
			 * Everything that reports one interaction, and the one thing that reports
			 * a hundred: a scroll is the frame-coalesced path, the rest are immediate.
			 */
			const watched = [
				[document, 'selectionchange', paintCaret],
				[document, 'focusin', paintCaret],
				[document, 'focusout', paintCaret],
				[document, 'input', paintCaret, true],
				[document, 'keydown', paintCaret, true],
				[document, 'keyup', paintCaret, true],
				[document, 'mouseup', paintCaret, true],
				[document, 'compositionstart', composing, true],
				[document, 'compositionend', composed, true],
				[window, 'resize', paintCaret],
				[window, 'focus', paintCaret],
				[window, 'blur', blurred],
				[window, 'scroll', requestCaret, true],
			]
			for (const [at, type, handler, capture] of watched) {
				at.addEventListener(type, handler, capture === true ? { capture: true, passive: true } : false)
			}

			watchTuning(ctx, () => {
				if (TUNING.caretEnabled < 1) standCaretDown()
				else paintCaret()
			})

			return () => {
				for (const [at, type, handler, capture] of watched) {
					at.removeEventListener(type, handler, capture === true ? { capture: true, passive: true } : false)
				}
				stopCaretTick()
				if (caretPending !== 0) {
					cancelAnimationFrame(caretPending)
					caretPending = 0
				}
				standCaretDown()
				overlay.remove()
				caretMirrorNode?.remove?.()
				caretMirrorNode = null
				caretScratch = null
				caretOverlay = null
			}
		}

		/**
		 * The caret is one effect: it starts when the plugin mounts and takes its
		 * overlay, its listeners and its mirror back out with it.
		 */
		feature({ id: 'caret', effects: [{ label: 'purifier: caret', build: installCaret }] })
