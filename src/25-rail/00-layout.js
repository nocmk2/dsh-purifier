		/* ------------------------------------------------------- the sidebar rail */

		/**
		 * The collapse has two stops, and the shell only knows one. Its layout
		 * holds a boolean — collapsed or not — and on macOS, and behind the
		 * Windows caption, a collapsed column is zero wide: the rail the other
		 * platforms keep is not there to fall back to. So the second stop lives
		 * in this bundle: the column's *first grid track* is written to the
		 * rail's width while the rail stands, and left at the shell's own zero
		 * while the column is hidden. Nothing else about the frame is touched —
		 * the centre's protected minimum and the right column's ceiling stay the
		 * shell's solve.
		 *
		 * The stage rides the layout service rather than a listener on the
		 * button, because `toggleSidebar` is the one door into the collapse:
		 * the rail's own control, the window-chrome control macOS draws once the
		 * column is gone, and the keyboard shortcut all call it. From the rail a
		 * click takes the second stop without asking the shell for anything;
		 * from hidden it is the shell's own expand, and the stage returns to the
		 * rail for the next collapse. It is not persisted anywhere: the shell
		 * boots expanded, so the first collapse of a session is always the rail.
		 *
		 * The rail has no labels — the shell unmounts them with the wide
		 * content — so the stylesheet draws one character under each glyph, from
		 * `data-purifier-mark`, which the pass below writes out of the control's
		 * own accessible name. That name is the localized one the shell already
		 * publishes for the tooltip, so the character follows the locale and
		 * needs no table of its own.
		 */

		/** The stage attribute: read by the stylesheet, written only while collapsed. */
		const RAIL_ATTRIBUTE = 'data-purifier-rail'
		/** The character a rail control draws under its glyph. */
		const RAIL_MARK = 'data-purifier-mark'
		/** Stamped on the frame for the one move between the two stops. */
		const RAIL_EASING = 'data-purifier-easing'
		/** Stamped on the frame while a drag the rail owns is in flight. */
		const RAIL_DRAGGING = 'data-purifier-dragging'
		/** The light such a drag pulls out of the edge, drawn at the two numbers it carries. */
		const RAIL_BEAM_CLASS = 'dsh-purifier-drag-beam'
		/** How far outside the column the rail's own drag still answers. */
		const RAIL_EDGE_OUT = 6
		/** A rail pulled past this has been pulled far enough to become the sidebar. */
		const RAIL_SNAP_OUT = 64
		/** A sidebar pulled in below this has been pulled far enough to become the rail. */
		const SIDEBAR_SNAP_IN = 240
		/** The shell's own floor for a dragged sidebar; below it the drag is the rail's. */
		const SIDEBAR_FLOOR = 264
		/** The track move's own length: the shell unmounts the wide sidebar then. */
		const RAIL_MOVE_MS = 150
		/** How long that stamp stays: the move and enough tail for its last frame. */
		const RAIL_EASE_MS = RAIL_MOVE_MS + 50
		/** The two stops, by the value the stage attribute carries. */
		const RAIL_MINI = 'mini'
		const RAIL_HIDDEN = 'hidden'
		/** The sidebar column; verify.mjs checks the layout package owns its name. */
		const RAIL_COLUMN = "[class*='_sidebarCol']"
		/** The rail toggle wears the brand mark, and that cell is the bot's — not a row's. */
		const RAIL_BRAND = "[class*='_railMark']"
		/** The sidebar's own collapse control: the head's cell in the rail, chrome's outside it. */
		const RAIL_TOGGLE = "[class*='_toggle']"
		/** The sidebar's root; the shell marks the narrow copy with a `_collapsed` class. */
		const RAIL_ROOT = "[class*='_root']"
		/**
		 * The frame's drawer state. Below the shell's 768px breakpoint (and off the
		 * Windows titlebar paths) the column stops being a grid track and is laid
		 * over the page at viewport width, so the leading track is not the column's
		 * width there and writing it is a second, conflicting layout.
		 */
		const RAIL_DRAWER = 'data-sidebar-drawer'
		/** Han, kana and Hangul are words in one character; Latin is not. */
		const RAIL_WORD = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff66-\uff9f]/
		/** What separates the words of a label, for the initials a Latin one shortens to. */
		const RAIL_BREAK = /[\s,.;:!?、，。；：！？·|/()[\]]+/

		/** The rail's width: the knob, clamped to the range its form enforces. */
		function railWidth() {
			const [min, max] = BOUNDS.railWidth
			return Math.min(max, Math.max(min, TUNING.railWidth))
		}

		/**
		 * The box one rail row stands in. It is the brand mark's own 24px at the
		 * shipped default — the rail at its narrowest is exactly the mark plus a
		 * 4px side — and it grows with the knob up to the 36px the shell's own
		 * rail draws its controls in, so widening the column makes the icons and
		 * their hit areas larger instead of only adding air around them.
		 * @returns the row box in pixels.
		 */
		function railBox() {
			return Math.max(24, Math.min(36, Math.round(railWidth()) - 8))
		}

		/** The glyph in that box: the shell's 16px wide-row step at the mark's box, its rail's 18px at the widest. */
		function railGlyph() {
			return Math.round(16 + (railBox() - 24) / 6)
		}

		/**
		 * The character under the glyph, and the line it sits on. It is the one
		 * word the reader gets per row, so it is set at the size the shell's own
		 * captions use rather than shrunk to fit: the rail is legible before it is
		 * narrow, which is why the box never goes below 24px in the first place.
		 */
		function railCaption() {
			return Math.round(11 + Math.min(2, (railBox() - 24) / 6))
		}

		function railLine() {
			return railCaption() + 2
		}

		/** The whole row: glyph, gap, and the character's line. */
		function railRow() {
			return railGlyph() + 2 + railLine()
		}

		/**
		 * The character a Session's own tile draws at. A tile holds that character
		 * and nothing else — no glyph rides above it — so it is set larger than a
		 * caption and steps with the box the same way.
		 * @returns the tile's font size in pixels.
		 */
		function railTile() {
			return railGlyph() - 4
		}

		/** Which stop the collapsed column is showing. */
		let railStage = RAIL_MINI
		/**
		 * Whether the rail is still mounted. Its knob watch is the settings
		 * provider's, not this effect's, so it outlives the disposer below and
		 * would otherwise paint a rail back onto a column this bundle has already
		 * given up — the stage attribute, the track, the directory and all.
		 */
		let railInstalled = false
		/** The frame, and the column inside it, once the shell has rendered both. */
		let railFrame = null
		let railColumn = null
		/** The timer the easing stamp is dropped on, so a second move restarts it. */
		let railEaseTimer = 0
		/** The pass that places the directory once the column has landed. */
		let railSettleTimer = 0
		/** The live edge drag: which edge owns it, where it started, and how wide it got. */
		let railDrag = null
		/** The light a drag pulls out of the edge, once one has been taken hold of. */
		let railBeam = null
		/** The layout service, and the toggle it shipped, once the rail patched it. */
		let railLayout = null
		let railToggleOriginal = null
		/** The watchers: the shell's own frame attributes, the rail's rows, the boot. */
		let railFrameWatch = null
		let railRowWatch = null
		let railBootWatch = null
		/** The root whose class says the shell has swapped wide content for the rail. */
		let railRootWatch = null
		let railRootTarget = null
		/**
		 * The box the directory stands over, watched while the rail stands. The
		 * stage arrives when the shell swaps in the narrow root, which can be a
		 * frame before the track has finished settling, so the first placement can
		 * measure a box that shifts a few pixels as the column lands. Nothing under
		 * the folder list moves by itself after that: only a store pass or a window
		 * resize asks for a second placement, so the folders could keep that early
		 * left edge and top until one arrives. That is the row of folders standing
		 * a few pixels off the rail's own axis under the search row, sometimes,
		 * depending on whether a Session happened to update in the meantime.
		 */
		let railListBoxWatch = null
		/** What that watcher is bound to, so a box React replaced is bound again. */
		let railListBoxTarget = null

		/**
		 * Whether the shell is drawing the column as an overlay rather than a track.
		 *
		 * The rail is a track: it decides how wide the leading column is. In drawer
		 * mode the shell has already decided — the column is the viewport, floating
		 * over the page — and a track write there does nothing useful and fights the
		 * shell's own rule the next time it repaints.
		 * @returns whether the frame is in its drawer state.
		 */
		function railDrawer() {
			return railFrame !== null && typeof railFrame.hasAttribute === 'function' && railFrame.hasAttribute(RAIL_DRAWER)
		}

		/**
		 * The shell's own track template with its leading track replaced. Only
		 * the first track moves: what follows it is the shell's solve, and
		 * re-deriving that here would be a second layout engine.
		 * @param template - the frame's `grid-template-columns`.
		 * @param track - the leading track to write, e.g. `32px`.
		 * @returns the template to write, or the empty string when there is none.
		 */
		function railTemplate(template, track) {
			if (typeof template !== 'string' || !/^\s*\S+/.test(template)) return ''
			return `${track}${template.replace(/^\s*\S+/, '')}`
		}

		/**
		 * What a control's accessible name shortens to in the rail. A Han, kana or
		 * Hangul name is a word in one character — 会话 is 会 — and that is the
		 * whole label the reader needs. A Latin one is not: two initials are a
		 * code the reader has to learn, and one letter is worse, so a Latin label
		 * draws nothing unless the knob asks for initials, and nothing at all is
		 * drawn while the knob is off.
		 * @param label - the control's accessible name, or null when it has none.
		 * @returns the character (or two), empty when the rail should draw none.
		 */
		function railMark(label) {
			if (TUNING.railMarks < 1) return ''
			const text = typeof label === 'string' ? label.trim() : ''
			if (text === '') return ''
			const words = text.split(RAIL_BREAK).filter(word => word !== '')
			const [first] = [...(words[0] ?? '')]
			if (first === undefined) return ''
			if (RAIL_WORD.test(first)) return first
			if (TUNING.railMarks < 2) return ''
			return words.slice(0, 2).map(word => [...word][0] ?? '').join('').toUpperCase()
		}

		/**
		 * Write the mark every rail row draws under its glyph, and take back the
		 * one a row no longer earns: the knob can turn the characters off, or down
		 * to the names a single character already says. The accessible name is the
		 * only copy of the label left in the DOM once the shell has unmounted the
		 * wide content, and it is the localized copy, so the character needs no
		 * table. The rail's toggle is skipped: its box is the brand mark's, which
		 * already shows what it is.
		 */
		function markRailRows() {
			for (const row of document.querySelectorAll(`${RAIL_COLUMN} button`)) {
				if (row.querySelector(RAIL_BRAND) !== null) continue
				const mark = railMark(row.getAttribute('aria-label') ?? row.getAttribute('title'))
				if (mark === '') {
					if (row.hasAttribute(RAIL_MARK)) row.removeAttribute(RAIL_MARK)
					continue
				}
				if (row.getAttribute(RAIL_MARK) !== mark) row.setAttribute(RAIL_MARK, mark)
			}
			// A row the shell mounts after the collapse arrives without a mark, and
			// so does a head the shell has re-rendered: both passes ride this one.
			seatRailHead(true)
		}

		/**
		 * Whether the rail's head is a control. Its cell is the mark's — the bot,
		 * which the column does not travel with either — and the button a reader
		 * clicks stands in the window's chrome now, so the head is a picture: the
		 * sheet already sends the pointer past it, and this is the same decision
		 * for the keyboard, which would otherwise be offered a button the mouse
		 * cannot use. The shell's own name and focus ring are left where they are;
		 * what changes is whether the cell is in the tab order at all.
		 * @param inert - whether the head is the mark's alone.
		 */
		function seatRailHead(inert) {
			const head = railColumn?.querySelector?.(RAIL_TOGGLE) ?? null
			if (head === null) return
			if (inert) {
				head.setAttribute('tabindex', '-1')
				head.setAttribute('aria-hidden', 'true')
				return
			}
			head.removeAttribute('tabindex')
			head.removeAttribute('aria-hidden')
		}

		/**
		 * Follow the rail's own rows while it stands: panels and footer seats can
		 * mount after the collapse, and each one arrives without a mark. Off
		 * while the shell is expanded — the rail's rules are scoped to the stage
		 * attribute, so there is nothing to mark and nothing to watch.
		 * @param active - whether the rail is the state on screen.
		 */
		function watchRailRows(active) {
			if (typeof MutationObserver !== 'function' || railColumn === null) return
			if (active && railRowWatch === null) {
				railRowWatch = new MutationObserver(() => { markRailRows() })
				railRowWatch.observe(railColumn, { childList: true, subtree: true })
			} else if (!active && railRowWatch !== null) {
				railRowWatch.disconnect()
				railRowWatch = null
			}
		}

		/**
		 * The sidebar root, found through the toggle it owns rather than by the
		 * first `_root` in the column: the column also holds nested roots for the
		 * panel list and its rows, and only the outer one carries the shell's
		 * `_collapsed` state. The fallback keeps a shell that has not mounted its
		 * toggle yet from leaving the rail with no root to watch.
		 * @returns the sidebar root, or null before the shell has drawn it.
		 */
		function railRoot() {
			if (railColumn === null) return null
			const toggle = railColumn.querySelector?.(RAIL_TOGGLE) ?? null
			return toggle?.closest?.(RAIL_ROOT) ?? railColumn.querySelector?.(RAIL_ROOT) ?? null
		}

		/**
		 * Whether the shell has replaced its wide sidebar with the narrow one. A
		 * collapse keeps the wide content mounted at its frozen width for the
		 * length of its fade, and only then swaps in the root the rail's own rules
		 * dress. Applying the stage before that swap restyles the wide content
		 * under the reader — labels jump left, rows shrink, the directory appears
		 * over a column that is still 260px wide — so the stage waits for this
		 * class and the track keeps moving without it.
		 * @returns whether the narrow root is the sidebar's current rendering.
		 */
		function railSettled() {
			const root = railRoot()
			if (root === null || typeof root.className !== 'string') return false
			return root.className.split(/\s+/).some(name => name.includes('_collapsed'))
		}

		/**
		 * Follow the sidebar root's class while it is in hand. React reuses that
		 * node across a collapse, so the class change is the moment the wide
		 * content is unmounted; a shell that replaces the node is picked up again
		 * by the next paint, and the frame's own attribute watch asks for one.
		 */
		function watchRailRoot() {
			const root = railRoot()
			if (root === railRootTarget) return
			railRootWatch?.disconnect()
			railRootWatch = null
			railRootTarget = root
			if (root === null || typeof MutationObserver !== 'function') return
			railRootWatch = new MutationObserver(() => { paintRail() })
			railRootWatch.observe(root, { attributes: true, attributeFilter: ['class'] })
		}

		/** Write the track for the current stage, without touching the stage itself. */
		function moveRailTrack() {
			if (railFrame === null || railDrag !== null || railDrawer()) return
			const style = railFrame.style
			const next = railTemplate(style.gridTemplateColumns, railStage === RAIL_MINI ? `${railWidth()}px` : '0px')
			if (next === '' || next === style.gridTemplateColumns) return
			easeRail()
			style.gridTemplateColumns = next
		}

		/**
		 * Place the directory again once the column has landed.
		 *
		 * The box the folder column is drawn over can move without changing size:
		 * a collapse swaps the wide content for the rail, and the region's list
		 * area drops a row under the two controls. A ResizeObserver does not fire
		 * for a move, and nothing else asks the directory for a fresh measurement,
		 * so the folders keep the box they were first placed against until a store
		 * pass happens to redraw them — in practice, until the reader sends a
		 * message. One pass on the move's own length puts them on the box they are
		 * actually standing over.
		 */
		function settleRailDirectory() {
			window.clearTimeout(railSettleTimer)
			railSettleTimer = window.setTimeout(() => {
				railSettleTimer = 0
				paintRailList()
			}, RAIL_MOVE_MS + 50)
		}

		/**
		 * Put the frame in the stage the operator left it in. Idempotent by
		 * construction — both watchers call it, and it writes only what differs —
		 * so the attribute and track writes it makes never come back as work.
		 */
		function paintRail() {
			if (!railInstalled) return
			if (railFrame === null || railFrame.isConnected !== true) {
				if (!findRail()) return
			}
			const root = document.documentElement
			watchRailRoot()
			if (!railFrame.hasAttribute('data-sidebar-collapsed')) {
				// Expanded: the next collapse starts at the rail.
				railStage = RAIL_MINI
				window.clearTimeout(railSettleTimer)
				if (root.hasAttribute(RAIL_ATTRIBUTE)) root.removeAttribute(RAIL_ATTRIBUTE)
				seatRailHead(false)
				watchRailRows(false)
				watchRailList(false)
				return
			}
			// The shell keeps the wide content on screen for the length of its
			// fade and swaps the narrow root in at settle. Move the track now; hold
			// the stage back until that root exists, or the rail's rules would be
			// laid over the wide content that is still fading out.
			if (!railSettled()) {
				window.clearTimeout(railSettleTimer)
				if (root.hasAttribute(RAIL_ATTRIBUTE)) root.removeAttribute(RAIL_ATTRIBUTE)
				seatRailHead(false)
				watchRailRows(false)
				watchRailList(false)
				moveRailTrack()
				return
			}
			if (root.getAttribute(RAIL_ATTRIBUTE) !== railStage) root.setAttribute(RAIL_ATTRIBUTE, railStage)
			// A drag the rail owns writes the track itself, and every one of those
			// writes arrives back here through the frame watcher: laying the knob's
			// width over it would tug the column out from under the pointer that is
			// pulling it. The stage standing is the drag's own state and the rows
			// and the directory are already marked and watched from the move that
			// entered it, so there is nothing else here the drag needs.
			const mini = railStage === RAIL_MINI
			watchRailRows(mini)
			if (mini) {
				markRailRows()
				watchRailList(true)
				settleRailDirectory()
			} else {
				// Hidden: the column is gone and the shell's own seat carries the
				// control — the same box the expanded toggle stands in.
				window.clearTimeout(railSettleTimer)
				seatRailHead(false)
				watchRailList(false)
			}
			if (railDrag !== null) return
			// The two stops are this bundle's; the shell's template only carries
			// whatever its own solve wrote — a zero on macOS, the 56px rail
			// elsewhere — and both are replaced here.
			moveRailTrack()
		}

		/**
		 * Point the rail at the shell's frame, and watch the two attributes the
		 * stage is read from. The column names the frame — it is the frame's own
		 * child in the layout package's markup — and the watcher is re-bound
		 * when either element is replaced.
		 * @returns whether the frame is in hand.
		 */
		function findRail() {
			const column = document.querySelector(RAIL_COLUMN)
			if (column === null || column.parentElement == null) return false
			if (railColumn !== column) {
				watchRailRows(false)
				railRootWatch?.disconnect?.()
				railRootWatch = null
				railRootTarget = null
				// The directory's watcher is bound to the column it was placed
				// against; a column the shell replaced is not that column, so drop
				// the binding and let the next placement take the new one.
				railListBoxWatch?.disconnect?.()
				railListBoxWatch = null
				railListBoxTarget = null
				railColumn?.removeEventListener?.('pointerdown', onRailEdgeDown, true)
				railColumn = column
				railColumn.addEventListener?.('pointerdown', onRailEdgeDown, true)
			}
			if (railFrame === column.parentElement) return true
			railFrameWatch?.disconnect()
			railFrame = column.parentElement
			if (typeof MutationObserver === 'function') {
				railFrameWatch = new MutationObserver(() => { paintRail() })
				railFrameWatch.observe(railFrame, { attributes: true, attributeFilter: ['style', 'data-sidebar-collapsed'] })
			}
			return true
		}

		/**
		 * Wait for the shell's frame. The bundle mounts beside the shell's own
		 * rows rather than under them, so on a cold boot the column can be a
		 * frame or two away from existing; this watcher is dropped the moment it
		 * answers.
		 */
		function watchRailBoot() {
			if (typeof MutationObserver !== 'function') return
			railBootWatch = new MutationObserver(() => {
				if (!findRail()) return
				railBootWatch?.disconnect()
				railBootWatch = null
				paintRail()
			})
			railBootWatch.observe(document.body, { childList: true, subtree: true })
		}

		/**
		 * Let the frame ease the track move that is about to be written. The
		 * stamp has to be on the frame *before* the track changes: a transition
		 * arriving afterwards only holds still the move after it, and leaves the
		 * one that mattered instant. It carries the rail's own 150ms curve — the
		 * shell swaps its wide content for the rail at that same 150ms — rather
		 * than the shell's slower track token, so the rail arrives on the pixel it
		 * was measured at instead of while the column is still collapsing under
		 * it. The shell's own data-animating stamp is set later, by its layout
		 * effect; this one is already in place for the first style resolution.
		 */
		function easeRail() {
			if (railFrame === null) return
			railFrame.setAttribute(RAIL_EASING, '')
			window.clearTimeout(railEaseTimer)
			railEaseTimer = window.setTimeout(() => { railFrame?.removeAttribute(RAIL_EASING) }, RAIL_EASE_MS)
		}

		/**
		 * Move the collapse's stage. The write itself is `paintRail`'s; this only
		 * names the intent for the toggle below.
		 * @param next - the stage to move to.
		 */
		function stepRail(next) {
			if (next === railStage) return
			railStage = next
			paintRail()
		}

		/** Let the frame follow the pointer with no transition at all. */
		function dragOn(on) {
			if (railFrame === null) return
			if (on) railFrame.setAttribute(RAIL_DRAGGING, '')
			else railFrame.removeAttribute(RAIL_DRAGGING)
		}

		/**
		 * The light the edge drag pulls out. Nothing on screen moves under the
		 * hand but the column itself, so the seam lights while the pointer is
		 * down; the sheet draws the whole of it from the frame's own dragging
		 * stamp, and this only ever says which edge to stand on and where the
		 * pointer took hold of it. One node, made on the first drag and kept:
		 * a release puts the light out rather than taking it off the page, so
		 * the fade has something to stand on.
		 * @returns the node, or null before there is a body to put it in.
		 */
		function beamNode() {
			if (railBeam !== null) return railBeam
			if (typeof document === 'undefined' || document.body == null) return null
			const node = document.createElement('div')
			node.className = RAIL_BEAM_CLASS
			node.setAttribute('aria-hidden', 'true')
			// Ahead of the app root, like the vim layer and for the same reason:
			// the desktop shell gives `#root` the window's draggable regions and
			// marks every other child of the body `no-drag`, and Chromium gives
			// the overlap to whichever stands last. This one is a line down the
			// edge of the window, so it crosses the title bar's own band.
			document.body.insertBefore(node, document.body.firstChild ?? null)
			railBeam = node
			return node
		}

		/**
		 * Stand the light on the edge a drag is writing, drawn from the point it
		 * was taken hold of. The grip is the press's own line and it never moves:
		 * the drag is a horizontal one, and a light that followed the pointer down
		 * the edge would be a light the reader is dragging rather than one the
		 * edge is.
		 * @param x - the edge, in viewport pixels.
		 * @param y - the grip, when this is the press; omitted on every move.
		 */
		function aimBeam(x, y) {
			const node = beamNode()
			if (node === null) return
			node.style.transform = `translate3d(${Math.round(x)}px, 0, 0)`
			if (y !== undefined) node.style.top = `${Math.round(y)}px`
		}

		/** Write one width into the lead track, whatever the knob says. */
		function dragTrack(width) {
			if (railFrame === null || railDrawer()) return
			const style = railFrame.style
			const next = railTemplate(style.gridTemplateColumns, `${Math.round(width)}px`)
			if (next === '' || next === style.gridTemplateColumns) return
			style.gridTemplateColumns = next
		}

		/** Leave the rail for the sidebar: the shell's own expand, eased from the width on screen. */
		function expandRail() {
			railToggleOriginal?.call(railLayout)
		}

		/**
		 * How much of the column's right side is the rail's own handle. It is the
		 * padding the column keeps beside its rows and nothing more: a row is the
		 * width of the box, so a band wider than the gap would swallow presses meant
		 * for the rows — and the directory is a column of one-character buttons
		 * where every pixel is the tile's.
		 * @returns the band's width inside the column, in pixels.
		 */
		function railEdge() {
			return Math.max(2, Math.round((railWidth() - railBox()) / 2))
		}

		/**
		 * A press inside the rail's right edge starts the rail's own drag. The
		 * shell hides its sidebar handle while the column is collapsed, and the
		 * width a reader drags out to is the knob itself.
		 */
		function onRailEdgeDown(event) {
			if (railDrag !== null || railColumn === null || event.button > 0) return
			if (document.documentElement.getAttribute(RAIL_ATTRIBUTE) !== RAIL_MINI) return
			const rect = railColumn.getBoundingClientRect()
			if (event.clientX < rect.right - railEdge() || event.clientX > rect.right + RAIL_EDGE_OUT) return
			event.preventDefault()
			railColumn.setPointerCapture?.(event.pointerId)
			railDrag = { kind: 'rail', from: rect.width, left: rect.left, startX: event.clientX, width: rect.width }
			// The light is aimed before the stamp that lights it: the frame it is
			// read on has to be the one it is standing on, or the first frame of
			// the drag paints a ray at whatever edge the last drag left behind.
			aimBeam(rect.right, event.clientY)
			dragOn(true)
		}

		/**
		 * A press on the shell's sidebar handle is a drag the rail means to own
		 * once it passes the layout's own floor: the store clamps a dragged
		 * sidebar at 264px, and what a reader is asking for down there is the
		 * rail. The press is taken in the capture phase, so the shell never
		 * starts the drag the rail is about to finish.
		 */
		function onHandleDown(event) {
			if (railDrag !== null || railFrame === null || railColumn === null) return
			if (railFrame.hasAttribute('data-sidebar-collapsed')) return
			const handle = event.target?.closest?.("[class*='_handle'][data-side='sidebar']")
			if (handle == null) return
			const rect = railColumn.getBoundingClientRect()
			event.preventDefault()
			event.stopPropagation()
			handle.setPointerCapture?.(event.pointerId)
			railDrag = { kind: 'sidebar', from: rect.width, left: rect.left, startX: event.clientX, width: rect.width }
			aimBeam(rect.right, event.clientY)
			dragOn(true)
		}

		/** The pointer moving a drag the rail owns. */
		function onDragMove(event) {
			const drag = railDrag
			if (drag === null) return
			const width = drag.kind === 'rail'
				? Math.max(8, Math.min(120, drag.from + (event.clientX - drag.startX)))
				: Math.max(24, Math.min(420, event.clientX - drag.left))
			drag.width = width
			// The light stands where the width does — the column's own left edge,
			// which is the frame's on every platform — rather than under the
			// pointer, because below the shell's floor the drag clamps and the edge
			// stops following it. What the reader is pulling is the edge.
			aimBeam(drag.left + width)
			// Above the shell's floor the shell still owns the width — its own
			// render writes the track — and below it the write is the rail's.
			if (drag.kind === 'sidebar' && width >= SIDEBAR_FLOOR && typeof railLayout?.panels?.setSidebar === 'function') {
				railLayout.panels.setSidebar(width)
				return
			}
			dragTrack(width)
		}

		/**
		 * The pointer letting go: the width it stopped at picks the stop. A rail
		 * dragged out becomes the sidebar, one dragged in below the knob's own
		 * floor hides, and anything between is the knob's new value — so the edge
		 * is a continuous control over how much sidebar there is, and the two
		 * stops are what it snaps to at either end.
		 */
		function onDragUp() {
			const drag = railDrag
			if (drag === null) return
			railDrag = null
			dragOn(false)
			const width = drag.width ?? drag.from
			if (drag.kind === 'rail') {
				if (width > RAIL_SNAP_OUT) { expandRail(); return }
				if (width < BOUNDS.railWidth[0]) { stepRail(RAIL_HIDDEN); return }
				applyKnob('railWidth', Math.round(width))
				paintRail()
				return
			}
			if (width < SIDEBAR_SNAP_IN) {
				// The shell's own toggle, from an expanded column: it collapses, and
				// the rail takes the stage over on the way.
				railToggleOriginal?.call(railLayout)
				return
			}
			easeRail()
			railLayout?.panels?.setSidebar?.(Math.max(SIDEBAR_FLOOR, Math.round(width)))
		}

		/**
		 * Take the collapse's second stop through the shell's own toggle. The
		 * layout service is the one door into it — the sidebar's own control,
		 * wherever the sheet has placed it, the window-chrome control and the
		 * keyboard shortcut all call this method — so one patch covers every
		 * path, with no listener on any button.
		 * @param ctx - client root context.
		 */
		function patchRailToggle(ctx) {
			ctx.inject(['layout'], (scoped) => {
				const layout = scoped.get('layout')
				if (layout == null || typeof layout.toggleSidebar !== 'function' || Object.isFrozen(layout)) return
				const previous = layout.toggleSidebar
				const own = Object.prototype.hasOwnProperty.call(layout, 'toggleSidebar')
				railLayout = layout
				railToggleOriginal = previous
				layout.toggleSidebar = function purifierToggleSidebar() {
					const collapsed = railFrame !== null && railFrame.hasAttribute('data-sidebar-collapsed')
					if (collapsed && railStage === RAIL_MINI) {
						// The rail is the first stop, so this click takes the second:
						// nothing to ask the shell, which already has the column closed.
						stepRail(RAIL_HIDDEN)
						return
					}
					// The shell writes the track from a layout effect after the
					// call returns. Stamp the curve now, while there is still a
					// transition property to resolve with the first new style.
					easeRail()
					previous.call(layout)
				}
				scoped.effect(() => () => {
					if (own) layout.toggleSidebar = previous
					else delete layout.toggleSidebar
				}, 'purifier: rail toggle')
			})
		}

		/**
		 * Stand the rail up: find the frame, follow it, and take over the toggle.
		 * @param ctx - client root context.
		 * @returns disposer dropping every watcher and restoring the toggle.
		 */
		function installRail(ctx) {
			if (typeof document === 'undefined' || document.body == null) return () => {}
			railInstalled = true
			if (findRail()) paintRail()
			else watchRailBoot()
			patchRailToggle(ctx)
			installRailList(ctx)
			installRailLanguage(ctx)
			installRailOpen(ctx)
			// The pointer that drives both drags: the rail's own edge and the
			// sidebar handle the shell stops owning past its floor.
			document.addEventListener('pointerdown', onHandleDown, true)
			document.addEventListener('pointermove', onDragMove, true)
			document.addEventListener('pointerup', onDragUp, true)
			document.addEventListener('pointercancel', onDragUp, true)
			watchTuning(ctx, paintRail)
			return () => {
				railInstalled = false
				window.clearTimeout(railEaseTimer)
				window.clearTimeout(railSettleTimer)
				document.removeEventListener('pointerdown', onHandleDown, true)
				document.removeEventListener('pointermove', onDragMove, true)
				document.removeEventListener('pointerup', onDragUp, true)
				document.removeEventListener('pointercancel', onDragUp, true)
				railColumn?.removeEventListener?.('pointerdown', onRailEdgeDown, true)
				// A drag does not outlive the effect that owns it. Unmounting
				// mid-gesture would otherwise leave the frame carrying the stamp
				// that holds its easing still, and a lit line on the edge with no
				// drag behind it.
				railDrag = null
				dragOn(false)
				railBeam?.remove()
				railBeam = null
				railLayout = null
				railToggleOriginal = null
				watchRailList(false)
				railList?.remove()
				railList = null
				railFolderNodes.clear()
				railGroups = []
				railFlyout?.remove()
				railFlyout = null
				railFlyoutTitle = null
				railFlyoutRows = null
				railFlyoutRowsById.clear()
				railFlyoutGroup = null
				railFlyoutAnchor = null
				railCard?.remove()
				railCard = null
				railCardLines = {}
				railBootWatch?.disconnect()
				railFrameWatch?.disconnect()
				railRootWatch?.disconnect()
				watchRailRows(false)
				railBootWatch = null
				railFrameWatch = null
				railRootWatch = null
				railRootTarget = null
				railFrame = null
				railColumn = null
				document.documentElement?.removeAttribute?.(RAIL_ATTRIBUTE)
			}
		}

		feature({
			id: 'rail',
			effects: [{ label: 'purifier: sidebar rail', build: installRail }],
		})


