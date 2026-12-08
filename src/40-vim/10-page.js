			/* --------------------------------------------------- reading the page */

			/**
			 * Whether a stop can be reached at all: a disabled or inert control is
			 * not a stop, and a box without surface is one the shell has not
			 * rendered. Nothing here consults the computed style, which would force
			 * a style resolution per candidate.
			 * @param el - the candidate.
			 * @returns whether it is worth stopping on.
			 */
			const reachable = (el) => {
				if (el === null || el === undefined) return false
				if (el.disabled === true || el.getAttribute?.('aria-disabled') === 'true') return false
				if (typeof el.closest === 'function' && el.closest('[inert]') !== null) return false
				const rect = el.getBoundingClientRect()
				return rect.width >= 2 && rect.height >= 2
			}

			/**
			 * The first element any of these selectors names, skipping the ones the
			 * shell has not rendered. First match wins, so a selector list is an
			 * order of preference.
			 * @param selectors - candidate selectors.
			 * @returns the element, or null when none is on screen.
			 */
			const pick = (selectors) => {
				for (const selector of selectors) {
					const candidates = document.querySelectorAll(selector)
					for (const el of candidates) if (reachable(el)) return el
				}
				return null
			}

			/**
			 * The frame column an element is rendered in, or -1 when it is not inside
			 * one of the three. Read by the stop record and by the composer seat, so
			 * the two cannot disagree about which column a box is in.
			 * @param el - the element.
			 * @returns the column index, or -1.
			 */
			const paneOf = (el) => {
				if (el === null || el === undefined || typeof el.closest !== 'function') return -1
				for (let i = 0; i < VIM_PANES.length; i++) {
					if (el.closest(VIM_PANES[i]) !== null) return i
				}
				return -1
			}

			/**
			 * The stop's box, column and kind, read once and kept: a move re-reads
			 * the page only after the document changed, so a run of `j` measures it
			 * once. `content` is what separates the conversation's output from every
			 * control the shell wraps it in, which is the split `j` walks.
			 * @param el - the element a stop is for.
			 * @returns the stop record.
			 */
			const record = (el) => {
				const pane = paneOf(el)
				const content = el.matches?.(VIM_CONTENT) === true && el.closest(VIM_CHAT) !== null
				return { el, rect: null, pane, content, name: null }
			}

			/**
			 * The first `limit` characters of an element's text, in document order,
			 * without materializing the subtree: the element's own `textContent`
			 * builds the whole string first, and a message node can hold kilobytes.
			 * @param el - the element.
			 * @param limit - how many characters are wanted.
			 * @returns the text, whitespace collapsed.
			 */
			const textOf = (el, limit) => {
				let out = ''
				const stack = [el]
				while (stack.length > 0 && out.length < limit) {
					const node = stack.pop()
					if (node === null || node === undefined) continue
					if (node.nodeType === 3) { out += node.nodeValue ?? ''; continue }
					if (node.nodeType !== 1) continue
					const tag = node.tagName
					if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'SVG') continue
					const kids = node.childNodes
					if (kids === undefined) continue
					for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i])
				}
				return collapse(out).slice(0, limit)
			}

			/**
			 * What a stop is called. The accessible name the shell publishes wins,
			 * because it is the one string written for a reader; the text under it
			 * is the fallback.
			 * @param stop - the stop record.
			 * @returns its name, cached on the record.
			 */
			const nameOf = (stop) => {
				if (stop.name !== null) return stop.name
				const el = stop.el
				const named = el.getAttribute?.('aria-label') ?? el.getAttribute?.('title') ?? el.getAttribute?.('alt')
				stop.name = collapse(typeof named === 'string' ? named : '') || textOf(el, VIM_NAME) || el.tagName.toLowerCase()
				return stop.name
			}

			/**
			 * Every stop at the current level: the candidates inside the scope that
			 * have no other candidate between them and it. That containment rule is
			 * what makes a session row one stop and its buttons the next level,
			 * rather than four stops in a row.
			 *
			 * The output anchors and the focusable controls are one query, because
			 * they are one list: `querySelectorAll` answers in document order, which
			 * is the order the walk wants, and the two queries this used to be were
			 * merged by sorting the union — a `compareDocumentPosition` per pair,
			 * which at a long conversation's size cost more than everything else in
			 * the read put together. The two runs were read apart so that the
			 * controls, which come first in the shell's markup, could not spend the
			 * level's whole allowance before the first message was looked at — but
			 * the union was cut by one budget in document order either way, so the
			 * second query bought the sort and nothing else.
			 * @returns the stops, in document order.
			 */
			const readStops = () => {
				const root = scope ?? document.body
				if (root === null || root === undefined || typeof root.querySelectorAll !== 'function') return []
				const controls = root.querySelectorAll(`${VIM_STOPS},${VIM_CONTENT}`)
				const known = new Set(controls)
				const out = []
				capped = false
				for (const el of controls) {
					if (out.length >= VIM_MAX_STOPS) { capped = true; break }
					if (!reachable(el)) continue
					let parent = el.parentElement
					let nested = false
					while (parent !== null && parent !== undefined && parent !== root) {
						if (known.has(parent)) { nested = true; break }
						parent = parent.parentElement
					}
					if (nested) continue
					out.push(record(el))
				}
				return out
			}

			/**
			 * Re-read the page, keeping the cursor on the element it was on. The
			 * rebuild is lazy — a mutation marks the level stale and the next move
			 * pays for it — so a page that changes nothing costs nothing.
			 * @param force - re-read even when nothing said the page changed.
			 */
			const refresh = (force = false) => {
				if (!force && !stale) return
				const was = stops[index]?.el
				const had = hasContent()
				stops = readStops()
				stale = false
				// A level is only re-read when the page changed, so this is the other
				// place the modal question is worth asking: a menu revealed by a rule
				// rather than by a node moving is a change the observer is not watching
				// for, and it is asked before the next key rather than during it.
				readModal()
				const again = was === undefined ? -1 : stops.findIndex((stop) => stop.el === was)
				index = stops.length === 0 ? 0 : again >= 0 ? again : Math.min(index, stops.length - 1)
				if (mode === 'visual') anchor = Math.min(anchor, Math.max(0, stops.length - 1))
				const content = hasContent()
				awaitingOutput = !content
				// The reading list is where NORMAL opens — and this is where it says
				// when: the first read that actually holds output, not the first read.
				// A page read before its transcript arrived — the shell booting onto a
				// session, a new session's blank hero — is not that read, and seeding
				// it put the cursor on a session row in the column beside the
				// conversation; `j` then walked the shell's controls and stopped dead
				// at the last of them, with the answer out of reach until a jump named
				// it. Output appearing in a level that had none is the same moment, so
				// it enters the list the same way.
				//
				// Entered, not resumed: the index carried over from a level with no
				// output is the last one the cursor stood on, which on a boot is a
				// session row and on a session switch is wherever the previous page's
				// cut landed, so the list opens at its first stop — the first message,
				// which is the promise this whole split is for. `gc` and `gv` are the
				// other way round on purpose: there the cursor is being carried between
				// two lists on one page, and `settle` keeps its place.
				//
				// The gate is output *appearing*, not every rebuild: a reader who has
				// gone somewhere else on the page keeps that place when a later block
				// streams in, and a jump into the sidebar is not undone by the next
				// answer.
				if (content && (!seeded || !had)) {
					seeded = true
					const walk = list()
					if (walk.length > 0) index = walk[0]
				}
			}

			/**
			 * Whether a mutation came out of the layer's own overlay. Everything the
			 * layer draws lives inside the tree the observer watches, and `paint`
			 * rewrites the mode chip and the detail line every time it runs — so a
			 * record from those says nothing about the page and must not invalidate
			 * the level they were drawn from. Reading them as page changes is what
			 * made every key re-read the whole document.
			 * @param node - the record's target.
			 * @returns whether the layer drew it.
			 */
			const ownNode = (node) => {
				for (let at = node; at !== null && at !== undefined; at = at.parentNode) {
					if (at === layer || at === statusBox) return true
				}
				return false
			}

			/** Read whether the shell has a modal on top. Cheap, and only on a change. */
			const readModal = () => { modalUp = document.querySelector(VIM_MODAL) !== null }

			/**
			 * Whether a batch added a block of the conversation's own output. Only
			 * asked while the page is still waiting for one, which is the state a
			 * boot and a blank session share: the answer is read off the added nodes
			 * rather than the page, so a page that is not waiting pays nothing.
			 * @param records - the batch.
			 * @returns whether an output block came in with it.
			 */
			const outputArrived = (records) => records.some((record) => {
				for (const node of record.addedNodes) {
					if (node.nodeType !== 1) continue
					if (node.matches?.(VIM_CONTENT) === true) return true
					if (node.querySelector?.(VIM_CONTENT) !== null) return true
				}
				return false
			})

			/**
			 * Whether a key opens the command line. The line is kept while a modal is
			 * up, because it is how a menu or a dialog is dismissed.
			 * @param event - the keydown.
			 * @returns whether the key is `:`.
			 */
			const colonKey = (event) => event.code === 'Semicolon' && event.shiftKey === true
				&& !event.ctrlKey && !event.altKey

			/**
			 * Whether the layer stands down for something modal. The flag is read off
			 * the DOM when the page changes, which costs nothing between keys; a menu
			 * that closes without a node moving is caught here and the flag is put
			 * back in step rather than leaving the keyboard with the modal.
			 * @returns whether a modal holds the keyboard.
			 */
			const modalHolds = () => {
				if (!modalUp) return false
				modalUp = document.querySelector(VIM_MODAL) !== null
				return modalUp
			}

			/** Invalidate cached text when its contents or readability change.
			 * Geometry styles from the shell and our own overlay do not affect the buffer. */
			const observer = typeof MutationObserver === 'function'
				? new MutationObserver((records) => {
					// An empty batch is not a browser's: it is a hand-fired "something
					// changed", and it is read as one rather than as the layer's own.
					if (records.length !== 0 && records.every((record) => ownNode(record.target))) return
					stale = true
					let readingChanged = false
					for (const record of records) {
						const element = record.target.nodeType === 1 ? record.target : record.target.parentElement
						const message = element?.closest?.(VIM_CONTENT)
						if (message && messageBuffers.delete(message)) readingChanged = true
					}
					if (readingChanged && (mode === 'text' || mode === 'textVisual')) paint()
					readModal()
					// The one change acted on before a key: a page that had no output
					// gaining some. NORMAL opens on the output, and that opening is the
					// seed; leaving it to the next key would both keep the box standing
					// on a session row while the answer streams in and spend that key's
					// step on the seed rather than on the message it names.
					if (awaitingOutput && outputArrived(records)) {
						refresh()
						paint()
					}
				})
				: null
			observer?.observe(document.documentElement ?? host, {
				childList: true, subtree: true, characterData: true,
				attributeFilter: ['hidden', 'aria-hidden', 'role', 'contenteditable'],
			})

