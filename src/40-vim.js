		/* ----------------------------------------------------------- vim layer */

		/**
		 * Vim control of the whole shell, for a user who would rather not reach
		 * for the pointer.
		 *
		 * What it moves over is the rendered document rather than a model of the
		 * app: every control the browser would let a pointer reach is a *stop*,
		 * ordered the way the document is ordered and grouped by the stop that
		 * contains it — so a session row is one stop, and its action buttons are
		 * the level under it. Nothing here enumerates the shell's components,
		 * which is what keeps it working when they change. The names it does
		 * depend on are the hooks the shell publishes on purpose (`data-*`, and
		 * the `aria-keyshortcuts` its own controls advertise) plus a handful of
		 * CSS Module local names; verify.mjs checks every one of them against the
		 * installed bundles, so a shell rename fails the self-check instead of
		 * quietly turning a command into a no-op.
		 *
		 * The keyboard is taken on `window` in the capture phase, ahead of the
		 * shell's own bubble-phase adapter, and only outside INSERT: a captured
		 * key is prevented, so neither the app nor the page sees it. INSERT passes
		 * everything through — including the Escape that leaves it, because the
		 * shell stops a running turn on two Escape presses, and swallowing the
		 * first would make it three.
		 */

		/** The layer's class prefix; every element it owns is named under it. */
		const VIM_CLASS = 'dsh-purifier-vim'
		/** What the layer is doing. The status line and the key tables read it. */
		const VIM_MODE = {
			normal: 'NORMAL',
			insert: 'INSERT',
			visual: 'VISUAL',
			hint: 'HINT',
			command: 'COMMAND',
			search: 'SEARCH',
			help: 'HELP',
		}
		/**
		 * What counts as a stop. The semantic roles come first because they are
		 * what the shell publishes on purpose; the element names under them catch
		 * the ordinary controls. A stop nested inside another stop is not in the
		 * same list as it — it is the level below it, reached with `l`.
		 */
		const VIM_STOPS = [
			'a[href]', 'button', 'input', 'textarea', 'select', 'summary',
			'[contenteditable="true"]', '[contenteditable=""]', '[data-composer-input]',
			'[role="button"]', '[role="link"]', '[role="tab"]', '[role="menuitem"]',
			'[role="menuitemcheckbox"]', '[role="menuitemradio"]', '[role="option"]',
			'[role="checkbox"]', '[role="switch"]', '[role="radio"]', '[role="combobox"]',
			'[role="treeitem"]', '[role="row"]', '[role="gridcell"]',
			'[data-row-key]', '[data-chat-node-key]', '[data-chat-turn]', '[data-dockkit-tab]',
			'[data-disclosure-row]', '[data-composer-card]',
			'[data-files-row]', '[data-plugin-row]', '[data-sidebar-right-tab]',
			'[data-question-key]', '[data-plan-review-key]', '[data-presented-file]',
			'[tabindex]:not([tabindex="-1"])',
		].join(',')
		/**
		 * The frame's three columns. A stop belongs to the column it is rendered
		 * in, which is how `j`/`k` stay inside one pane until it runs out, and what
		 * `gd`, `gm` and `gr` name.
		 */
		const VIM_PANES = ["[class*='_sidebarCol']", "[class*='_centerCol']", '[data-rightbar-col]']
		/** The composer: `i` puts the caret here, and `l` goes into it. */
		const VIM_COMPOSER = '[data-composer-input]'
		/** Where the shell renders a conversation's live turn. `:stop` targets it. */
		const VIM_CONVERSATION = '[data-conversation-region]'
		/** An editable that is not the composer: focusing one means typing in it. */
		const VIM_EDITABLE = 'input, textarea, select, [contenteditable="true"], [contenteditable=""]'
		/** The shell's own modal marker, the pair its shortcut adapter arbitrates by. */
		const VIM_MODAL = '[role="dialog"][aria-modal="true"], [role="menu"]'
		/** The hint alphabet, home row first: the earliest labels are the easiest. */
		const VIM_HINT_KEYS = 'asdfghjklqwertyuiopzxcvbnm'
		/** Two hint badges within this many pixels of each other share a row. */
		const VIM_HINT_ROW = 14
		/** The most stops one page may offer. Past this the shell is not a UI. */
		const VIM_MAX_STOPS = 1200
		/** How much of a stop's text a name, a search or a yank carries. */
		const VIM_NAME = 120
		const VIM_YANK = 20000
		/** How long a status-line note stays up, in milliseconds. */
		const VIM_FLASH_MS = 2600
		/**
		 * The shell controls the layer may drive, for a control that advertises no
		 * key of its own. The first choice is always the `aria-keyshortcuts` the
		 * shell puts on the control it bound a command to, which follows the user's
		 * own rebinding and needs no name from this bundle; these are the fallback.
		 * verify.mjs checks every selector here against the installed bundles.
		 */
		const VIM_NEW_SESSION = ["[class*='_newSession']"]
		const VIM_SETTINGS = ["[class*='_triggerRow'] button"]
		const VIM_SEARCH = ["[class*='_searchSlot'] input", "[class*='_searchButton']"]
		/**
		 * The `:` commands that drive the shell. A row is either a shell command —
		 * reached through its control — or one of the layer's own, named by `own`
		 * and handled in `runOwn`.
		 */
		const VIM_SHELL_COMMANDS = [
			{ names: ['new', 'enew', 'session'], about: 'Start a new session', id: 'session.new', selectors: VIM_NEW_SESSION },
			{ names: ['search', 'find'], about: 'Search sessions', id: 'session.search', selectors: VIM_SEARCH },
			{ names: ['settings', 'set'], about: 'Open settings', id: 'settings.open', selectors: VIM_SETTINGS },
			{ names: ['shortcuts', 'keys'], about: 'The shell\'s own key reference', id: 'shortcuts.open' },
			{ names: ['sidebar', 'sb'], about: 'Toggle the left sidebar', id: 'sidebar.left.toggle' },
			{ names: ['right', 'rb'], about: 'Toggle the right pane', id: 'sidebar.right.toggle' },
			{ names: ['files', 'file'], about: 'Open the files pane', id: 'workspace.files' },
			{ names: ['browser', 'web'], about: 'Open the browser pane', id: 'browser.new' },
			{ names: ['terminal', 'term'], about: 'Open a terminal pane', id: 'terminal.new' },
			{ names: ['add', 'workspace'], about: 'Add a workspace', id: 'workspace.add' },
			{ names: ['rename'], about: 'Rename the session', id: 'session.rename' },
			{ names: ['fork'], about: 'Fork the session', id: 'session.fork' },
			{ names: ['archive'], about: 'Archive the session', id: 'session.archive' },
			{ names: ['theme', 'colorscheme'], about: 'Theme: light, dark, or system', own: 'theme' },
			{ names: ['stop'], about: 'Stop the running turn', own: 'stop' },
		]
		/**
		 * What the layer answers to on its own. The shell's rows are appended to
		 * these so `:` completion and the help panel read one list.
		 */
		const VIM_OWN_COMMANDS = [
			{ names: ['help', 'h'], about: 'This help', own: 'help' },
			{ names: ['hint'], about: 'Hint every stop', own: 'hint' },
			{ names: ['noh', 'nohlsearch'], about: 'Clear the search', own: 'noh' },
			{ names: ['vim'], about: 'Vim: on, off, or toggle', own: 'vim' },
			{ names: ['q', 'quit'], about: 'Dismiss the open menu or dialog', own: 'q' },
			{ names: ['yank', 'copy'], about: 'Yank the conversation', own: 'yank' },
			{ names: ['top'], about: 'First stop', own: 'top' },
			{ names: ['bottom'], about: 'Last stop', own: 'bottom' },
			{ names: ['pane'], about: 'The sidebar, conversation, or right pane', own: 'pane' },
		]

		/** Collapse whitespace, which is what almost every string here wants. */
		const collapse = (text) => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '')
		/** Escape a string for the help panel's markup. */
		const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (char) => (
			char === '&' ? '&amp;' : char === '<' ? '&lt;' : char === '>' ? '&gt;' : '&quot;'
		))
		/** The keycap for a physical code, as the status line shows it. */
		const keycap = (code) => code.replace(/^Key/, '').toLowerCase()

		/**
		 * Where the status line lives. The shell's composer dock is a list slot
		 * the bundle occupies, and that occupant publishes the box it renders; the
		 * layer moves the status line into it, so the mode reads as one of the
		 * shell's own dock items beside the turn stats rather than as a floating
		 * pill. One status line, so one seat: the occupant sets it on mount and
		 * clears it on unmount, and each watcher moves the line with it.
		 */
		const vimSeat = { node: null, watch: new Set() }

		/**
		 * Set the box the status line should live in.
		 * @param node - the seat's box, or the box that is going away.
		 * @param gone - whether the box is being taken away rather than offered.
		 */
		const setVimSeat = (node, gone = false) => {
			// A seat that leaves after a later one mounted does not take the line
			// with it: only the box the line is actually in can be lost.
			if (gone && vimSeat.node !== node) return
			vimSeat.node = gone ? null : node
			for (const watcher of vimSeat.watch) watcher(vimSeat.node)
		}

		/**
		 * The status line's seat in the shell's composer dock: an empty box the
		 * vim layer adopts, rendered under the composer beside the shell's own
		 * stats. It renders nothing itself — the line is the layer's element, and
		 * only the dock's own row is borrowed. A blank session renders no dock at
		 * all, and then the layer's overlay carries the line instead.
		 * @returns the seat element.
		 */
		function VimStatusSeat() {
			const host = useRef(null)
			useEffect(() => {
				const node = host.current
				if (node === null || node === undefined) return () => {}
				setVimSeat(node)
				return () => setVimSeat(node, true)
			}, [])
			return jsx('div', { className: `${VIM_CLASS}-seat`, ref: host })
		}

		/**
		 * The vim layer itself: one capture-phase keyboard listener, one overlay,
		 * and the state they share. It returns a disposer that puts the document
		 * back the way it found it — the layer owns no shell element and rewrites
		 * none.
		 * @param ctx - client root context, for the settings projection.
		 * @returns disposer removing the listener and every node the layer added.
		 */
		function installVim(ctx) {
			if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}
			const host = document.body
			if (host === null || host === undefined || typeof host.appendChild !== 'function') return () => {}

			/* ------------------------------------------------------- the overlay */

			const layer = document.createElement('div')
			layer.className = VIM_CLASS
			layer.setAttribute('aria-hidden', 'true')
			const cursor = document.createElement('div')
			cursor.className = `${VIM_CLASS}-cursor`
			const marks = document.createElement('div')
			marks.className = `${VIM_CLASS}-marks`
			const badges = document.createElement('div')
			badges.className = `${VIM_CLASS}-hints`
			const statusBox = document.createElement('div')
			statusBox.className = `${VIM_CLASS}-status`
			const modeChip = document.createElement('span')
			modeChip.className = `${VIM_CLASS}-mode`
			const detail = document.createElement('span')
			detail.className = `${VIM_CLASS}-detail`
			const lineBox = document.createElement('div')
			lineBox.className = `${VIM_CLASS}-line`
			const helpBox = document.createElement('div')
			helpBox.className = `${VIM_CLASS}-help`
			// Closed from the first frame: the panel paints as a box even with
			// nothing in it, and `?` is the only thing that opens it. Leaving this
			// to the mode change that closes it again is what left an empty panel
			// on screen for every session that never opened the help.
			helpBox.style.display = 'none'
			statusBox.appendChild(modeChip)
			statusBox.appendChild(detail)
			layer.appendChild(cursor)
			layer.appendChild(marks)
			layer.appendChild(badges)
			layer.appendChild(statusBox)
			layer.appendChild(lineBox)
			layer.appendChild(helpBox)
			host.appendChild(layer)
			// The status line moves into the shell's dock the moment a seat
			// exists, and back into the overlay when that row goes away.
			let seat = layer
			const adoptSeat = (node) => {
				const next = node ?? layer
				if (seat === next) return
				seat = next
				seat.appendChild(statusBox)
			}
			vimSeat.watch.add(adoptSeat)
			adoptSeat(vimSeat.node)
			const markPool = []
			const badgePool = []

			/**
			 * One pooled node, grown on demand: a hint session makes a badge per
			 * stop, and the next one reuses them rather than rebuilding the pool.
			 * @param parent - container the pool lives in.
			 * @param pool - the pool itself, appended to as it grows.
			 * @param index - which member is wanted.
			 * @param className - the class a new member is created with.
			 * @returns the member.
			 */
			const poolAt = (parent, pool, index, className) => {
				while (pool.length <= index) {
					const node = document.createElement('div')
					node.className = className
					parent.appendChild(node)
					pool.push(node)
				}
				return pool[index]
			}

			/**
			 * Show the first `count` members of a pool and hide the rest.
			 * @param pool - the pool.
			 * @param count - how many are in use.
			 */
			const trimPool = (pool, count) => {
				for (let i = 0; i < pool.length; i++) pool[i].style.display = i < count ? '' : 'none'
			}

			/**
			 * Put a box over a rect, in the viewport coordinates the rect is in.
			 * @param node - the box.
			 * @param rect - what it covers.
			 */
			const place = (node, rect) => {
				node.style.transform = `translate(${Math.round(rect.left)}px, ${Math.round(rect.top)}px)`
				node.style.width = `${Math.round(rect.width)}px`
				node.style.height = `${Math.round(rect.height)}px`
			}

			/* --------------------------------------------------------- the state */

			/** Whether the layer answers at all; the knob and `:vim` both write it. */
			let live = TUNING.vimEnabled >= 0.5
			/** How long a `g` or `z` waits for its second key. */
			let sequenceMs = TUNING.vimSequenceMs
			/** Focusing an editable that is not the composer means typing in it. */
			let autoInsert = TUNING.vimAutoInsert >= 0.5
			/** One of VIM_MODE's keys. */
			let mode = 'normal'
			/** The element whose stops are being walked; null is the whole document. */
			let scope = null
			/** The scopes `h` walks back out through. */
			const scopeStack = []
			/** The current level: every stop with no stop between it and `scope`. */
			let stops = []
			/** Where the cursor is in `stops`. */
			let index = 0
			/** Set by any DOM change; the next move re-reads the page. */
			let stale = true
			/** The count prefix being typed, as a string. */
			let count = ''
			/** The open prefix (`g` or `z`), or ''. */
			let pending = ''
			let pendingTimer = 0
			/** What a hint, command or search line has been given so far. */
			let typed = ''
			/** The hint session's stops, each with its label, and what a pick does. */
			let hintTargets = []
			let hintDescend = false
			/** The stops a search matched, in walk order, and where it has walked to. */
			let found = []
			let foundAt = -1
			/** Command history, oldest first, and where the line editor is in it. */
			const history = []
			let historyAt = 0
			/** A note under the mode chip, and when it expires. */
			let note = ''
			let noteUntil = 0
			let noteTimer = 0
			/** Visual mode's anchor, as an index into `stops`. */
			let anchor = 0
			const jumps = []
			let jumpAt = -1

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
			 * The stop's box and column, read once and kept: a move re-reads the
			 * page only after the document changed, so a run of `j` measures it once.
			 * @param el - the element a stop is for.
			 * @returns the stop record.
			 */
			const record = (el) => {
				let pane = -1
				if (typeof el.closest === 'function') {
					for (let i = 0; i < VIM_PANES.length; i++) {
						if (el.closest(VIM_PANES[i]) !== null) { pane = i; break }
					}
				}
				return { el, rect: el.getBoundingClientRect(), pane, name: null }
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
			 * @returns the stops, in document order.
			 */
			const readStops = () => {
				const root = scope ?? document.body
				if (root === null || root === undefined || typeof root.querySelectorAll !== 'function') return []
				const all = root.querySelectorAll(VIM_STOPS)
				const known = new Set(all)
				const out = []
				for (const el of all) {
					if (out.length >= VIM_MAX_STOPS) break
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
				stops = readStops()
				stale = false
				const again = was === undefined ? -1 : stops.findIndex((stop) => stop.el === was)
				index = stops.length === 0 ? 0 : again >= 0 ? again : Math.min(index, stops.length - 1)
				if (mode === 'visual') anchor = Math.min(anchor, Math.max(0, stops.length - 1))
			}

			/** Any DOM change invalidates the level; so does a resize, which moves
			 * every rect the cursor was placed from. Only structure is watched —
			 * watching attributes would make the layer's own cursor rewrite the
			 * level on every frame it paints. */
			const observer = typeof MutationObserver === 'function'
				? new MutationObserver(() => { stale = true })
				: null
			observer?.observe(document.documentElement ?? host, { childList: true, subtree: true, characterData: true })

			/* ------------------------------------------------------- the movement */

			/** Where the cursor is, or undefined on an empty level. */
			const here = () => stops[index]

			/**
			 * Walk `delta` stops, staying inside the pane the cursor is in while
			 * that pane still has somewhere to go. A sidebar of forty sessions
			 * should not hand the cursor to the conversation halfway down it.
			 * @param delta - how many stops to move, signed.
			 */
			const moveStops = (delta) => {
				refresh()
				if (stops.length === 0) { flash('nothing to move over'); return }
				const step = delta < 0 ? -1 : 1
				for (let n = 0; n < Math.abs(delta); n++) {
					const pane = here().pane
					let next = index + step
					if (pane >= 0) {
						while (next >= 0 && next < stops.length && stops[next].pane !== pane) next += step
					}
					if (next < 0 || next >= stops.length) {
						// The pane ran out: carry on into the next one rather than
						// refusing to move, which is what document order gives.
						next = index + step
						if (next < 0 || next >= stops.length) break
					}
					index = next
				}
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
				if (stops.length === 0) { flash('nothing to move over'); return }
				const next = Math.max(0, Math.min(stops.length - 1, at))
				if (remember && next !== index) pushJump()
				index = next
				reveal()
			}

			/**
			 * The same, for a stop that is already known: search hits and hints
			 * point at elements rather than at positions.
			 * @param el - the element to land on.
			 * @param remember - whether to push the jump list.
			 * @returns whether the element is a stop at this level.
			 */
			const goToElement = (el, remember = false) => {
				refresh()
				const at = stops.findIndex((stop) => stop.el === el)
				if (at < 0) return false
				if (remember) pushJump()
				index = at
				reveal()
				return true
			}

			/** Bring the cursor's stop into view, then repaint. */
			const reveal = () => {
				const stop = here()
				if (stop !== undefined && typeof stop.el.scrollIntoView === 'function') {
					stop.el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
				}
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
					if (direction < 0 ? stops[i].rect.top < edge : stops[i].rect.top > edge) break
				}
				return at
			}

			/** Move by half a viewport. */
			const scrollHalf = (direction) => {
				refresh()
				const stop = here()
				if (stop === undefined) return
				goTo(stopPast(stop.rect.top + (window.innerHeight / 2) * (direction < 0 ? -1 : 1), direction))
			}

			/** Move by a whole viewport. */
			const scrollPage = (direction) => {
				refresh()
				const stop = here()
				if (stop === undefined) return
				goTo(stopPast(stop.rect.top + window.innerHeight * (direction < 0 ? -1 : 1), direction))
			}

			/**
			 * The stops the window is actually showing. `H`, `M` and `L` read this, so
			 * "the screen" means what the eye can see rather than what the level holds.
			 * @returns the first and last visible index, or null when none is.
			 */
			const visibleRange = () => {
				refresh()
				const bottom = window.innerHeight
				let from = -1
				let to = -1
				for (let i = 0; i < stops.length; i++) {
					const rect = stops[i].rect
					if (rect.top > bottom || rect.top + rect.height < 0) continue
					if (from < 0) from = i
					to = i
				}
				return from < 0 ? null : { from, to }
			}

			/**
			 * Land on one edge of the screen, or its middle.
			 * @param where - 'first', 'middle' or 'last'.
			 */
			const goToVisible = (where) => {
				const range = visibleRange()
				if (range === null) { flash('nothing on screen'); return }
				const at = where === 'first' ? range.from : where === 'last' ? range.to : Math.floor((range.from + range.to) / 2)
				goTo(at, true)
			}

			/** Put the cursor's stop in the middle of the window, as `zz` does. */
			const centreStop = () => {
				refresh()
				const stop = here()
				if (stop === undefined || typeof stop.el.scrollIntoView !== 'function') return
				stop.el.scrollIntoView({ block: 'center', inline: 'nearest' })
				paint()
			}

			/** Go into the stop under the cursor: its own controls become the level. */
			const descend = () => {
				refresh()
				const stop = here()
				if (stop === undefined) return
				const inner = stop.el.querySelectorAll?.(VIM_STOPS) ?? []
				const usable = [...inner].some((el) => reachable(el))
				if (!usable) {
					// Nothing to go into: the stop is a control, so `l` does what
					// `enter` does rather than nothing at all.
					activate()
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
				reveal()
			}

			/** Land on the first stop of one of the frame's columns. */
			const goToPane = (pane) => {
				refresh()
				const at = stops.findIndex((stop) => stop.pane === pane)
				if (at < 0) { flash(`nothing in pane ${pane + 1}`); return }
				goTo(at, true)
			}

			/** Land on the last stop of the cursor's own column, as `$` does. */
			const goToPaneEnd = () => {
				refresh()
				const pane = here()?.pane ?? -1
				let at = -1
				for (let i = stops.length - 1; i >= 0; i--) {
					if (stops[i].pane === pane) { at = i; break }
				}
				if (at < 0) { flash('nothing here'); return }
				goTo(at, true)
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
					const at = stops.findIndex((stop) => stop.pane === pane)
					if (at >= 0) { goTo(at, true); return }
				}
				flash(direction < 0 ? 'first pane' : 'last pane')
			}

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
					if (typeof el.focus === 'function') el.focus()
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
				if (typeof el.focus === 'function') el.focus()
			}

			/** `i` and `a`: the composer, and the mode that types into it. */
			const insertAtComposer = () => {
				const composer = pick([VIM_COMPOSER])
				if (composer === null) { setMode('insert'); flash('no composer on screen'); return }
				if (typeof composer.focus === 'function') composer.focus()
				setMode('insert')
				// The caret belongs at the end of what is already written, which is
				// what a contenteditable does not do on focus.
				const selection = window.getSelection?.()
				if (selection !== undefined && typeof document.createRange === 'function') {
					const range = document.createRange()
					range.selectNodeContents(composer)
					range.collapse(false)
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
			const writeClipboard = (text, what) => {
				if (text === '') { flash('nothing to yank'); return }
				const done = () => flash(`yanked ${text.length} characters of ${what}`)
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
				jumps.length = jumpAt + 1
				jumps.push({ scope, index })
				if (jumps.length > 100) jumps.shift()
				jumpAt = jumps.length - 1
			}

			/**
			 * Walk the jump list. Stepping back lands where the list says; stepping
			 * forward returns from there, so both directions read the same record
			 * from opposite sides.
			 * @param direction - which way through the list.
			 */
			const stepJump = (direction) => {
				if (jumps.length === 0) { flash('no jumps yet'); return }
				const target = jumpAt + direction
				if (target < 0 || target >= jumps.length) { flash(direction < 0 ? 'oldest jump' : 'newest jump'); return }
				jumpAt = target
				const mark = jumps[target]
				scope = mark.scope
				stale = true
				refresh(true)
				index = Math.max(0, Math.min(stops.length - 1, mark.index))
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
					const rowA = Math.round(a.rect.top / VIM_HINT_ROW)
					const rowB = Math.round(b.rect.top / VIM_HINT_ROW)
					return rowA === rowB ? a.rect.left - b.rect.left : rowA - rowB
				})
				const labels = hintLabels(order.length)
				hintTargets = order.map((stop, at) => ({ stop, label: labels[at] }))
				hintDescend = descendInto
				typed = ''
				setMode('hint')
				paintHints()
			}

			/** Draw the labels that still match what has been typed. */
			const paintHints = () => {
				const left = hintTargets.filter((hint) => hint.label.startsWith(typed))
				for (let i = 0; i < left.length; i++) {
					const badge = poolAt(badges, badgePool, i, `${VIM_CLASS}-hint`)
					const rect = left[i].stop.rect
					badge.textContent = left[i].label
					badge.style.display = ''
					badge.style.transform = `translate(${Math.round(rect.left)}px, ${Math.round(rect.top)}px)`
				}
				trimPool(badgePool, left.length)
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
				pushJump()
				if (descendInto) descend()
				else activate()
				paint()
			}

			/* -------------------------------------------------------- the search */

			/** Open the `:` or `/` line. */
			const openLine = (kind) => {
				typed = ''
				historyAt = history.length
				setMode(kind)
				paint()
			}

			/** Run what the `:` line holds, or commit what the `/` line found. */
			const commitLine = () => {
				const line = typed
				typed = ''
				if (mode === 'search') {
					setMode('normal')
					runSearch(line)
					return
				}
				setMode('normal')
				if (line.trim() === '') return
				history.push(line)
				if (history.length > 50) history.shift()
				historyAt = history.length
				runCommand(line.trim())
			}

			/**
			 * Mark every stop the query appears in and land on the first one.
			 * @param query - the search text.
			 */
			const runSearch = (query) => {
				found = []
				foundAt = -1
				trimPool(markPool, 0)
				if (query === '') { stale = true; paint(); flash('search cleared'); return }
				refresh(true)
				const needle = query.toLowerCase()
				found = stops.filter((stop) => nameOf(stop).toLowerCase().includes(needle))
				if (found.length === 0) { paint(); flash(`no match for ${query}`); return }
				for (let i = 0; i < found.length; i++) {
					const mark = poolAt(marks, markPool, i, `${VIM_CLASS}-mark`)
					mark.style.display = ''
					place(mark, found[i].rect)
				}
				trimPool(markPool, found.length)
				foundAt = 0
				index = Math.max(0, stops.findIndex((stop) => stop.el === found[0].el))
				reveal()
				flash(`${found.length} match${found.length === 1 ? '' : 'es'} for ${query}`)
			}

			/** Walk the matches `n` and `N` found. */
			const stepMatch = (direction) => {
				if (found.length === 0) { flash('no search yet'); return }
				foundAt = (foundAt + direction + found.length) % found.length
				const mark = found[foundAt]
				if (mark === undefined || !goToElement(mark.el)) { flash('the page moved on'); return }
				flash(`${foundAt + 1}/${found.length}`)
			}

			/* ------------------------------------------------------- the command */

			/**
			 * Every `:` name, the layer's own first and the shell's after, which is
			 * the order the help panel and `tab` completion both read.
			 * @returns the rows.
			 */
			const commandRows = () => [...VIM_OWN_COMMANDS, ...VIM_SHELL_COMMANDS]

			/**
			 * Run one `:` line: a name, then whatever the command takes.
			 * @param line - the trimmed line.
			 */
			const runCommand = (line) => {
				const at = line.search(/\s/)
				const name = (at < 0 ? line : line.slice(0, at)).toLowerCase()
				const argument = at < 0 ? '' : line.slice(at).trim()
				const own = VIM_OWN_COMMANDS.find((row) => row.names.includes(name))
				if (own !== undefined) { runOwn(own.own, argument); return }
				const shell = VIM_SHELL_COMMANDS.find((row) => row.names.includes(name))
				if (shell === undefined) { flash(`not a command: ${name}`); return }
				if (shell.own !== undefined) { runOwn(shell.own, argument); return }
				runShell(shell.id, shell.selectors)
			}

			/** The commands the layer answers itself. */
			const runOwn = (own, argument) => {
				if (own === 'help') { openHelp(); return }
				if (own === 'hint') { openHints(false); return }
				if (own === 'noh') { runSearch(''); return }
				if (own === 'top') { goTo(0, true); return }
				if (own === 'bottom') { goTo(stops.length - 1, true); return }
				if (own === 'yank') { yankConversation(); return }
				if (own === 'q') { dismiss(); return }
				if (own === 'stop') { stopTurn(); return }
				if (own === 'vim') {
					const wanted = argument.toLowerCase()
					live = wanted === 'on' ? true : wanted === 'off' ? false : !live
					if (!live) {
						clearSequence()
						trimPool(badgePool, 0)
						trimPool(markPool, 0)
						helpBox.style.display = 'none'
						mode = 'normal'
					}
					paint()
					flash(live ? 'vim on' : 'vim off — the knob or a reload brings it back')
					return
				}
				if (own === 'theme') {
					const theme = ctx.get('theme')
					if (typeof theme?.setTheme !== 'function') { flash('no theme service here'); return }
					if (argument === '') { flash(`theme is ${theme.getTheme?.()?.preference ?? 'unknown'}`); return }
					try { theme.setTheme(argument.toLowerCase()) } catch { flash(`unknown theme: ${argument}`) }
					return
				}
				if (own === 'pane') {
					const pane = { sidebar: 0, list: 0, sessions: 0, main: 1, conversation: 1, chat: 1, right: 2 }[argument.toLowerCase()]
					if (pane === undefined) { flash('pane: sidebar, conversation, or right'); return }
					goToPane(pane)
				}
			}

			/**
			 * Drive one of the shell's own controls. The first choice is the control
			 * that advertises the command's key: `aria-keyshortcuts` is written by
			 * the component that bound it, so it follows a rebinding and needs no
			 * name from this bundle. The fallback selectors catch a control the
			 * shell never gave a key to.
			 * @param id - the shell's command id.
			 * @param selectors - fallbacks, for a command the shell advertises.
			 */
			const runShell = (id, selectors = []) => {
				const label = invokeCommand(id)
				if (label !== null) { stale = true; flash(label); return }
				// No registry to hand it to: fall back to pressing the control the shell
				// bound it to, which is what a pointer would do.
				const advertised = ariaForCommand(id)
				const el = advertised === null ? null : pick([advertised])
				const target = el ?? (selectors.length === 0 ? null : pick(selectors))
				if (target === null) { flash(`no control for ${id}`); return }
				if (typeof target.click === 'function') target.click()
				stale = true
				paint()
			}

			/**
			 * Hand one of the shell's commands to the shell.
			 *
			 * The shortcut service publishes its catalogue but no dispatch, and several
			 * of these commands — rename, fork, archive — own no control at all: they
			 * live in a menu, behind a pointer. The registry behind the service is the
			 * object the native menu path invokes through, and "run this command
			 * without a key" is exactly what that entry point is for, so it is reached
			 * first. It is an internal field, which is why it is reached defensively and
			 * why the control route below it stays: `verify.mjs` checks the installed
			 * service still carries it, and a shell that drops it loses nothing but the
			 * commands that never had a control.
			 * @param id - the shell's command id.
			 * @returns the command's label, or null when the shell cannot be reached.
			 */
			const invokeCommand = (id) => {
				const service = ctx.get('shortcuts')
				const registry = service?.registry
				if (typeof registry?.invoke !== 'function') return null
				const rows = service.catalog?.getSnapshot?.()
				const row = typeof rows?.find === 'function' ? rows.find((entry) => entry.id === id) : undefined
				if (row === undefined) return null
				const region = activeRegion()
				const modal = topModal()
				registry.invoke(id, { region, modal, target: document.activeElement ?? null })
				return typeof row.label === 'string' && row.label !== '' ? row.label : id
			}

			/** The input owner the shell would resolve for this document right now. */
			const activeRegion = () => {
				const active = document.activeElement
				if (active === null || active === undefined || typeof active.closest !== 'function') return 'page'
				if (active.closest('.xterm') !== null) return 'terminal'
				return active.matches?.(VIM_EDITABLE) === true ? 'editable' : 'page'
			}

			/** The shell's own modal id for the topmost overlay, or null. */
			const topModal = () => {
				const open = [...document.querySelectorAll(VIM_MODAL)].filter(reachable)
				const top = open[open.length - 1]
				if (top === undefined) return null
				return top.dataset?.shortcutModal ?? 'other'
			}

			/**
			 * The selector for the control the shell bound a command to, if any. The
			 * catalog carries the ARIA form of the accepted binding, and every
			 * component that owns a control puts the same string on it — so the two
			 * meet here without either side knowing the other.
			 * @param id - the shell's command id.
			 * @returns a selector, or null when nothing says where the control is.
			 */
			const ariaForCommand = (id) => {
				const shortcuts = ctx.get('shortcuts')
				const rows = shortcuts?.catalog?.getSnapshot?.()
				const row = typeof rows?.find === 'function' ? rows.find((entry) => entry.id === id) : undefined
				const aria = row?.aria
				return typeof aria === 'string' && aria !== '' ? `[aria-keyshortcuts="${aria.replace(/"/g, '\\"')}"]` : null
			}

			/**
			 * `:stop`, and the layer's own way out of a running turn. The shell stops
			 * on two Escape presses inside its own window, addressed to the turn's
			 * region, so the layer presses the key rather than reaching for the
			 * button — the button carries a localized label and a disabled state, and
			 * the key carries neither.
			 */
			const stopTurn = () => {
				const region = document.querySelector(VIM_CONVERSATION)
				if (region === null || typeof region.dispatchEvent !== 'function') { flash('no running turn here'); return }
				for (const delay of [0, 90]) {
					window.setTimeout(() => {
						region.dispatchEvent(new window.KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }))
					}, delay)
				}
				flash('stopping')
			}

			/** Dismiss what is on top: a menu, a dialog, or the search marks. */
			const dismiss = () => {
				const open = [...document.querySelectorAll(VIM_MODAL)].filter(reachable)
				const top = open[open.length - 1]
				if (top !== undefined && typeof top.dispatchEvent === 'function') {
					window.setTimeout(() => {
						top.dispatchEvent(new window.KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }))
					}, 0)
					return
				}
				if (found.length > 0) { runSearch(''); return }
				flash('nothing to dismiss')
			}

			/* ---------------------------------------------------------- the help */

			/** Open the panel that lists every key and every `:` command. */
			const openHelp = () => {
				renderHelp()
				setMode('help')
				paint()
			}

			/** Build the help. The rows are the key table, so it cannot drift. */
			const renderHelp = () => {
				const rows = [['esc', 'leave the line or the panel; the shell keeps its own Escape']]
				for (const binding of VIM_BINDINGS) {
					if (binding.help !== undefined && binding.about !== undefined) rows.push([binding.help, binding.about])
				}
				rows.push(['', ''])
				for (const row of commandRows()) rows.push([`:${row.names[0]}`, row.about])
				helpBox.innerHTML = `<div class="${VIM_CLASS}-title">purifier vim</div>`
					+ rows.map(([key, about]) => `<div class="${VIM_CLASS}-row"><b>${escapeHtml(key)}</b><span>${escapeHtml(about)}</span></div>`).join('')
			}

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

			/** Take a mode, and undo whatever the last one had put on screen. */
			const setMode = (next) => {
				if (mode === next) return
				const previous = mode
				mode = next
				if (previous === 'hint') { hintTargets = []; trimPool(badgePool, 0) }
				if (previous === 'visual' && next !== 'visual') trimPool(markPool, 0)
				if (previous === 'help' && next !== 'help') helpBox.style.display = 'none'
				if (next === 'visual') {
					refresh(true)
					anchor = index
					paintMarks()
				}
				if (next === 'help') helpBox.style.display = ''
				paint()
			}

			/** Mark the stops visual mode has selected. */
			const paintMarks = () => {
				const from = Math.min(anchor, index)
				const to = Math.max(anchor, index)
				const picked = stops.slice(from, to + 1)
				for (let i = 0; i < picked.length; i++) {
					const mark = poolAt(marks, markPool, i, `${VIM_CLASS}-mark`)
					mark.style.display = ''
					place(mark, picked[i].rect)
				}
				trimPool(markPool, picked.length)
			}

			/** What the status line's second half says for the current mode. */
			const statusText = () => {
				if (note !== '' && Date.now() < noteUntil) return note
				if (mode === 'help') return 'j / k scroll · esc closes'
				if (mode === 'hint') return `${hintTargets.filter((hint) => hint.label.startsWith(typed)).length} stops`
				if (mode === 'command') return 'enter runs · tab completes'
				if (mode === 'search') return 'enter commits · n / N walk the matches'
				if (mode === 'insert') return 'esc returns to normal'
				const stop = here()
				return stop === undefined ? '' : `${index + 1}/${stops.length} · ${nameOf(stop).slice(0, 60)}`
			}

			/** Repaint the cursor, the status line and the line editor. */
			const paint = () => {
				if (!live) {
					statusBox.style.display = 'none'
					lineBox.style.display = 'none'
					helpBox.style.display = 'none'
					cursor.style.opacity = '0'
					return
				}
				statusBox.style.display = ''
				modeChip.textContent = VIM_MODE[mode] ?? mode
				modeChip.dataset.mode = mode
				detail.textContent = statusText()
				const stop = mode === 'normal' || mode === 'visual' ? here() : undefined
				// The cursor is for the modes that move over the page; while a line
				// is open, the line is where the eye should be.
				const visible = stop !== undefined
				if (visible) place(cursor, stop.rect)
				cursor.style.opacity = visible ? '1' : '0'
				cursor.dataset.mode = mode
				if (mode === 'command' || mode === 'search') {
					lineBox.style.display = ''
					lineBox.textContent = `${mode === 'command' ? ':' : '/'}${typed}`
				} else if (mode === 'hint') {
					lineBox.style.display = ''
					lineBox.textContent = typed
				} else {
					lineBox.style.display = 'none'
				}
				if (pending !== '' || count !== '') {
					detail.textContent = `${statusText()} · ${count}${pending === '' ? '' : keycap(pending)}`
				}
			}

			/* ------------------------------------------------------ the keyboard */

			/** Reset the count and the open prefix, as every fresh binding does. */
			const clearSequence = () => {
				count = ''
				pending = ''
				if (pendingTimer !== 0) { window.clearTimeout(pendingTimer); pendingTimer = 0 }
			}

			/**
			 * The keys the layer answers to, in one table: the physical codes, the
			 * action, and the line the help panel shows. The dispatcher and the help
			 * are two readers of this list, so a key cannot be bound without being
			 * documented, or documented without being bound. A `prefix` row with no
			 * `key` is a two-key opener (`g`, `z`); the rest fire on their own.
			 */
			const VIM_BINDINGS = [
				{ key: 'KeyJ', alt: 'ArrowDown', help: 'j', about: 'Next stop', run: (n) => moveStops(n) },
				{ key: 'KeyK', alt: 'ArrowUp', help: 'k', about: 'Previous stop', run: (n) => moveStops(-n) },
				{ key: 'KeyH', help: 'h', about: 'Out one level', run: () => ascend() },
				{ key: 'KeyL', help: 'l', about: 'Into the stop', run: () => descend() },
				{ key: 'KeyG', shift: true, help: 'G', about: 'Last stop', run: () => goTo(stops.length - 1, true) },
				{ key: 'KeyH', shift: true, help: 'H', about: 'First stop on screen', run: () => goToVisible('first') },
				{ key: 'KeyM', help: 'M', about: 'Middle stop on screen', run: () => goToVisible('middle') },
				{ key: 'KeyL', shift: true, help: 'L', about: 'Last stop on screen', run: () => goToVisible('last') },
				{ key: 'Digit0', help: '0', about: 'First stop in the pane', run: () => goToPane(here()?.pane ?? 0) },
				{ key: 'Digit4', shift: true, help: '$', about: 'Last stop in the pane', run: () => goToPaneEnd() },
				{ key: 'KeyD', help: 'd', about: 'Half a screen on', run: (n) => scrollHalf(n) },
				{ key: 'KeyU', help: 'u', about: 'Half a screen back', run: (n) => scrollHalf(-n) },
				{ key: 'KeyD', control: true, help: 'ctrl-d', about: 'Half a screen on', run: (n) => scrollHalf(n) },
				{ key: 'KeyU', control: true, help: 'ctrl-u', about: 'Half a screen back', run: (n) => scrollHalf(-n) },
				{ key: 'KeyF', control: true, help: 'ctrl-f', about: 'A screen on', run: (n) => scrollPage(n) },
				{ key: 'KeyB', control: true, help: 'ctrl-b', about: 'A screen back', run: (n) => scrollPage(-n) },
				{ key: 'Space', help: 'space', about: 'A screen on', run: (n) => scrollPage(n) },
				{ key: 'PageDown', help: 'page-down', about: 'A screen on', run: (n) => scrollPage(n) },
				{ key: 'PageUp', help: 'page-up', about: 'A screen back', run: (n) => scrollPage(-n) },
				{ key: 'KeyN', help: 'n', about: 'Next match', run: (n) => stepMatch(n) },
				{ key: 'KeyN', shift: true, help: 'N', about: 'Previous match', run: (n) => stepMatch(-n) },
				{ key: 'Slash', help: '/', about: 'Search the stops', run: () => openLine('search') },
				{ key: 'Semicolon', shift: true, help: ':', about: 'Run a command', run: () => openLine('command') },
				{ key: 'KeyF', help: 'f', about: 'Hint: activate', run: () => openHints(false) },
				{ key: 'KeyF', shift: true, help: 'F', about: 'Hint: go into', run: () => openHints(true) },
				{ key: 'Slash', shift: true, help: '?', about: 'This help', run: () => openHelp() },
				{ key: 'KeyV', help: 'v', about: 'Select stops', run: () => setMode('visual') },
				{ key: 'KeyY', help: 'y', about: 'Yank the stop', run: () => yankStop() },
				{ key: 'KeyY', shift: true, help: 'Y', about: 'Yank the conversation', run: () => yankConversation() },
				{ key: 'KeyI', help: 'i', about: 'Insert at the composer', run: () => insertAtComposer() },
				{ key: 'KeyA', help: 'a', about: 'Insert at the composer', run: () => insertAtComposer() },
				{ key: 'KeyO', help: 'o', about: 'New session, then insert', run: () => { runShell('session.new', VIM_NEW_SESSION); insertAtComposer() } },
				{ key: 'KeyO', shift: true, help: 'O', about: 'New session', run: () => runShell('session.new', VIM_NEW_SESSION) },
				{ key: 'Enter', help: 'enter', about: 'Activate the stop', run: () => activate() },
				{ key: 'KeyX', help: 'x', about: 'Click the stop', run: () => activate() },
				{ key: 'KeyR', help: 'r', about: 'Re-read the page', run: () => { stale = true; refresh(true); paint(); flash('re-read') } },
				{ key: 'BracketLeft', help: '[', about: 'Previous pane', run: () => stepPane(-1) },
				{ key: 'BracketRight', help: ']', about: 'Next pane', run: () => stepPane(1) },
				{ key: 'Tab', help: 'tab', about: 'Next stop', run: (n) => moveStops(n) },
				{ key: 'Tab', shift: true, help: 'shift-tab', about: 'Previous stop', run: (n) => moveStops(-n) },
				{ key: 'KeyO', control: true, help: 'ctrl-o', about: 'Back in the jump list', run: () => stepJump(-1) },
				{ key: 'KeyI', control: true, help: 'ctrl-i', about: 'Forward in the jump list', run: () => stepJump(1) },
				{ prefix: 'KeyG', help: 'g', about: 'Go to…' },
				{ prefix: 'KeyG', key: 'KeyG', help: 'gg', about: 'First stop', run: () => goTo(0, true) },
				{ prefix: 'KeyG', key: 'KeyI', help: 'gi', about: 'Insert at the composer', run: () => insertAtComposer() },
				{ prefix: 'KeyG', key: 'KeyN', help: 'gn', about: 'New session', run: () => runShell('session.new', VIM_NEW_SESSION) },
				{ prefix: 'KeyG', key: 'KeyS', help: 'gs', about: 'Settings', run: () => runShell('settings.open', VIM_SETTINGS) },
				{ prefix: 'KeyG', key: 'KeyB', help: 'gb', about: 'Toggle the sidebar', run: () => runShell('sidebar.left.toggle') },
				{ prefix: 'KeyG', key: 'KeyR', shift: true, help: 'gR', about: 'Toggle the right pane', run: () => runShell('sidebar.right.toggle') },
				{ prefix: 'KeyG', key: 'KeyD', help: 'gd', about: 'The session list', run: () => goToPane(0) },
				{ prefix: 'KeyG', key: 'KeyM', help: 'gm', about: 'The conversation', run: () => goToPane(1) },
				{ prefix: 'KeyG', key: 'KeyR', help: 'gr', about: 'The right pane', run: () => goToPane(2) },
				{ prefix: 'KeyG', key: 'KeyY', help: 'gy', about: 'Yank the conversation', run: () => yankConversation() },
				{ prefix: 'KeyG', key: 'KeyH', help: 'gh', about: 'This help', run: () => openHelp() },
				{ prefix: 'KeyZ', help: 'z', about: 'Zoom…' },
				{ prefix: 'KeyZ', key: 'KeyZ', help: 'zz', about: 'Centre the stop', run: () => centreStop() },
			]

			/**
			 * Whether a binding's modifiers are exactly what the key carries. Exact
			 * rather than a subset: the layer must not take a combination the shell
			 * answers to, so `ctrl-d` and `d` are different rows and neither shadows
			 * the other's key.
			 * @param binding - the table row.
			 * @param event - the keydown.
			 * @returns whether this row is the one.
			 */
			const matchModifiers = (binding, event) => (binding.control === true) === event.ctrlKey
				&& (binding.shift === true) === event.shiftKey
				&& !event.altKey && !event.metaKey

			/**
			 * One key in NORMAL or VISUAL: a count, an opener, or a bound action.
			 * @param event - the keydown.
			 * @returns whether the layer took the key.
			 */
			const keyCommand = (event) => {
				const code = event.code
				// A count is digits; a leading zero is not, which is how `0` keeps
				// its own binding, and a shifted digit is punctuation.
				if (/^Digit[0-9]$/.test(code) && !event.shiftKey && !(code === 'Digit0' && count === '')) {
					count = (count + code.slice(5)).replace(/^0+(?=\d)/, '').slice(0, 4)
					return true
				}
				const amount = count === '' ? 1 : Math.max(1, Number(count))
				if (mode === 'visual' && visualKey(event, amount)) { clearSequence(); paint(); return true }
				if (pending !== '') {
					const row = VIM_BINDINGS.find((binding) => binding.prefix === pending && binding.key === code && matchModifiers(binding, event))
					clearSequence()
					if (row?.run !== undefined && row.run !== null) row.run(amount)
					paint()
					return true
				}
				const opener = VIM_BINDINGS.find((binding) => binding.prefix === code && binding.key === undefined && matchModifiers(binding, event))
				if (opener !== undefined) {
					count = ''
					pending = code
					paint()
					pendingTimer = window.setTimeout(() => { pending = ''; pendingTimer = 0; paint() }, sequenceMs)
					return true
				}
				const row = VIM_BINDINGS.find((binding) => binding.key === code && binding.prefix === undefined && matchModifiers(binding, event))
					?? (event.code === 'ArrowDown' || event.code === 'ArrowUp'
						? VIM_BINDINGS.find((binding) => binding.alt === code)
						: undefined)
				clearSequence()
				if (row?.run === undefined || row.run === null) {
					// A key no row claims. A character would land in whatever field
					// the shell still has focused, so it is swallowed; anything else
					// — Escape, a function key, a browser chord — belongs to the app
					// or to the page.
					paint()
					return printable(event) !== null
				}
				row.run(amount)
				paint()
				return true
			}

			/**
			 * The keys VISUAL adds on top of movement.
			 * @param event - the keydown.
			 * @param amount - the count in force.
			 * @returns whether it was one of them.
			 */
			const visualKey = (event, amount) => {
				if (event.code === 'Escape' && !event.ctrlKey) { setMode('normal'); return true }
				if (event.code === 'KeyV' && !event.ctrlKey && !event.shiftKey) { setMode('normal'); return true }
				if (event.code === 'KeyY' && !event.ctrlKey && !event.shiftKey) {
					const from = Math.min(anchor, index)
					const to = Math.max(anchor, index)
					writeClipboard(stops.slice(from, to + 1).map((stop) => textOf(stop.el, VIM_YANK)).join('\n\n'), 'selection')
					return true
				}
				if (event.code === 'KeyG' && event.shiftKey) { goTo(stops.length - 1); paintMarks(); return true }
				return false
			}

			/**
			 * One key while a line is open: HINT takes a label, `:` and `/` take
			 * text, and the editing keys work in both.
			 * @param event - the keydown.
			 * @returns whether the layer took the key.
			 */
			const keyText = (event) => {
				if (event.code === 'Escape' && !event.ctrlKey) { typed = ''; setMode('normal'); return true }
				if (event.code === 'Backspace' && !event.ctrlKey) {
					typed = typed.slice(0, -1)
					if (mode === 'hint') paintHints()
					else paint()
					return true
				}
				if (mode === 'command') {
					if (event.code === 'Enter') { commitLine(); return true }
					if (event.code === 'Tab') { typed = completeCommand(typed); paint(); return true }
					if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
						if (history.length > 0) {
							historyAt = Math.max(0, Math.min(history.length, historyAt + (event.code === 'ArrowUp' ? -1 : 1)))
							typed = history[historyAt] ?? ''
							paint()
						}
						return true
					}
				}
				if (mode === 'search' && event.code === 'Enter') { commitLine(); return true }
				const char = printable(event)
				if (char === null) return false
				typed += char
				if (mode === 'hint') {
					if (!hintTargets.some((hint) => hint.label.startsWith(typed))) {
						typed = ''
						paintHints()
						flash('no hint starts with that')
						return true
					}
					paintHints()
					return true
				}
				paint()
				return true
			}

			/**
			 * The character a keydown types, or null for a key that types nothing.
			 * `event.key` is the layout's answer, which is what a line editor wants;
			 * a bare modifier or a function key has no length.
			 * @param event - the keydown.
			 * @returns one character, or null.
			 */
			const printable = (event) => {
				if (event.ctrlKey || event.metaKey || event.altKey) return null
				const key = event.key
				return typeof key === 'string' && key.length === 1 ? key : null
			}

			/**
			 * Complete a partial `:` name from the table.
			 * @param line - what has been typed.
			 * @returns the line to show.
			 */
			const completeCommand = (line) => {
				if (line.includes(' ')) return line
				const names = commandRows().flatMap((row) => row.names)
				return names.find((name) => name.startsWith(line)) ?? line
			}

			/**
			 * The one listener. It runs in the capture phase, ahead of the shell's
			 * own adapter and ahead of the app's handlers, and it only consumes a key
			 * when the mode says the layer owns the keyboard.
			 * @param event - the keydown.
			 */
			const onKeyDown = (event) => {
				if (!live) return
				if (event.isTrusted === false) return
				if (event.defaultPrevented) return
				if (event.metaKey) return
				const target = event.composedPath?.()[0] ?? event.target
				const element = target instanceof Element ? target : null
				if (mode === 'insert') {
					// The shell stops a running turn on two Escape presses; the first
					// one both leaves INSERT and still reaches it, so neither is lost.
					if (event.code === 'Escape' && !event.ctrlKey && !event.altKey && !event.shiftKey) { setMode('normal'); return }
					if (event.ctrlKey && !event.altKey && event.code === 'BracketLeft') { event.preventDefault(); setMode('normal') }
					return
				}
				if (event.ctrlKey && event.altKey) return
				// A chord aimed at a field the shell focused is the field's, not the
				// layer's: normal mode owns bare keys, not the editing chords.
				if (event.ctrlKey && element !== null && element.closest?.(VIM_EDITABLE) !== null) return
				// A note belongs to the key that raised it; the next one retires it,
				// so the line falls back to saying where the cursor is.
				const noted = clearNote()
				const consumed = mode === 'command' || mode === 'search' || mode === 'hint'
					? keyText(event)
					: mode === 'help' ? keyHelp(event) : keyCommand(event)
				if (consumed) {
					event.preventDefault()
					event.stopPropagation()
				} else if (noted) paint()
			}

			/**
			 * The help panel scrolls with the movement keys and closes on Escape or
			 * `q`, so reading it needs no pointer either.
			 * @param event - the keydown.
			 * @returns whether the layer took the key.
			 */
			const keyHelp = (event) => {
				if (event.code === 'Escape' || (event.code === 'KeyQ' && !event.ctrlKey)) { setMode('normal'); return true }
				const height = window.innerHeight
				const step = event.code === 'KeyJ' || event.code === 'ArrowDown' ? 40
					: event.code === 'KeyK' || event.code === 'ArrowUp' ? -40
						: event.code === 'PageDown' || (event.ctrlKey && event.code === 'KeyD') ? height * 0.6
							: event.code === 'PageUp' || (event.ctrlKey && event.code === 'KeyU') ? -height * 0.6
								: event.code === 'KeyG' && event.shiftKey ? helpBox.scrollHeight
									: event.code === 'KeyG' ? -helpBox.scrollHeight : 0
				if (step === 0) return false
				if (helpBox.scrollTop !== undefined) helpBox.scrollTop += step
				return true
			}

			/**
			 * A press inside a text field means the user is typing there, with one
			 * exception: the composer is where `i` puts them, and the shell focuses
			 * it on its own whenever a session opens.
			 * @param event - the pointerdown.
			 */
			const onPointerDown = (event) => {
				if (!live) return
				const target = event.composedPath?.()[0] ?? event.target
				const element = target instanceof Element ? target : null
				if (element === null || typeof element.closest !== 'function') return
				if (element.closest('.xterm') !== null) { setMode('insert'); return }
				const field = element.closest(VIM_EDITABLE)
				if (field === null) return
				if (autoInsert && field.matches?.(VIM_COMPOSER) !== true) setMode('insert')
			}

			/**
			 * The shell focuses a field on its own — a rename box, a dialog's first
			 * input, a terminal. Following that is what keeps a modal usable without
			 * a mode change, and it is why the composer is excluded: vim means NORMAL
			 * there until the user says otherwise.
			 * @param event - the focus event.
			 */
			const onFocusIn = (event) => {
				if (!live || !autoInsert || mode === 'insert') return
				const target = event.composedPath?.()[0] ?? event.target
				const element = target instanceof Element ? target : null
				if (element === null || typeof element.closest !== 'function') return
				if (element.matches?.(VIM_COMPOSER) === true) return
				if (element.closest(VIM_EDITABLE) === null) return
				setMode('insert')
			}

			/* ------------------------------------------------------------- wiring */

			/** Keep the runtime flags in step with the knob the moment the
			 * projection moves it. */
			const readKnobs = () => {
				sequenceMs = TUNING.vimSequenceMs
				autoInsert = TUNING.vimAutoInsert >= 0.5
				const wanted = TUNING.vimEnabled >= 0.5
				if (wanted !== live) {
					live = wanted
					if (!live) {
						clearSequence()
						trimPool(badgePool, 0)
						trimPool(markPool, 0)
						helpBox.style.display = 'none'
						mode = 'normal'
					}
				}
				paint()
			}
			// The watch belongs to the injected settings scope, which cordis
			// disposes with this plugin: there is nothing here to release.
			watchTuning(ctx, readKnobs)

			// A scroll moves every rect the cursor was placed from, so the level is
			// re-read once per frame rather than once per scroll event.
			let scrollPending = 0
			const onScroll = () => {
				if (!live || scrollPending !== 0) return
				scrollPending = window.requestAnimationFrame(() => {
					scrollPending = 0
					stale = true
					refresh(true)
					paint()
				})
			}
			const onResize = () => { if (!live) return; stale = true; refresh(true); paint() }
			const onWindowBlur = () => { clearSequence(); paint() }

			window.addEventListener('keydown', onKeyDown, true)
			window.addEventListener('pointerdown', onPointerDown, true)
			window.addEventListener('focusin', onFocusIn, true)
			window.addEventListener('scroll', onScroll, { passive: true, capture: true })
			window.addEventListener('resize', onResize)
			window.addEventListener('blur', onWindowBlur)
			stale = true
			refresh(true)
			paint()

			return () => {
				window.removeEventListener('keydown', onKeyDown, true)
				window.removeEventListener('pointerdown', onPointerDown, true)
				window.removeEventListener('focusin', onFocusIn, true)
				window.removeEventListener('scroll', onScroll, { capture: true })
				window.removeEventListener('resize', onResize)
				window.removeEventListener('blur', onWindowBlur)
				if (scrollPending !== 0) window.cancelAnimationFrame(scrollPending)
				if (pendingTimer !== 0) window.clearTimeout(pendingTimer)
				if (noteTimer !== 0) window.clearTimeout(noteTimer)
				observer?.disconnect()
				vimSeat.watch.delete(adoptSeat)
				layer.remove()
			}
		}

		/**
		 * The layer, and the status line's home in the shell's own chrome: a list
		 * slot in the composer dock, where it renders beside the turn stats under
		 * the composer. Ranked after them, so the row keeps its own order.
		 */
		feature({
			id: 'vim',
			effects: [{ label: 'purifier: vim layer', build: installVim }],
			slots: [{
				name: 'conversation.composer.dock',
				options: { name: 'conversation.composer.dock', id: 'purifier-vim', order: 10 },
				occupant: VimStatusSeat,
			}],
		})


