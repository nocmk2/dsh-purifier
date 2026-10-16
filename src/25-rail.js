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
		/** How long that stamp stays: the shell's own collapse curve, and its tail. */
		const RAIL_EASE_MS = 300
		/** The two stops, by the value the stage attribute carries. */
		const RAIL_MINI = 'mini'
		const RAIL_HIDDEN = 'hidden'
		/** The sidebar column; verify.mjs checks the layout package owns its name. */
		const RAIL_COLUMN = "[class*='_sidebarCol']"
		/** The rail toggle wears the brand mark, and that cell is the bot's — not a row's. */
		const RAIL_BRAND = "[class*='_railMark']"
		/** The sidebar's own collapse control: the head's cell in the rail, chrome's outside it. */
		const RAIL_TOGGLE = "[class*='_toggle']"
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
			if (!railFrame.hasAttribute('data-sidebar-collapsed')) {
				// Expanded: the next collapse starts at the rail.
				railStage = RAIL_MINI
				if (root.hasAttribute(RAIL_ATTRIBUTE)) root.removeAttribute(RAIL_ATTRIBUTE)
				seatRailHead(false)
				watchRailRows(false)
				watchRailList(false)
				return
			}
			if (root.getAttribute(RAIL_ATTRIBUTE) !== railStage) root.setAttribute(RAIL_ATTRIBUTE, railStage)
			// A drag the rail owns writes the track itself, and every one of those
			// writes arrives back here through the frame watcher: laying the knob's
			// width over it would tug the column out from under the pointer that is
			// pulling it. The stage standing is the drag's own state and the rows
			// and the directory are already marked and watched from the move that
			// entered it, so there is nothing else here the drag needs.
			if (railDrag !== null) return
			watchRailRows(railStage === RAIL_MINI)
			// The two stops are this bundle's; the shell's template only carries
			// whatever its own solve wrote — a zero on macOS, the 56px rail
			// elsewhere — and both are replaced here.
			const style = railFrame.style
			const next = railTemplate(style.gridTemplateColumns, railStage === RAIL_MINI ? `${railWidth()}px` : '0px')
			if (next !== '' && next !== style.gridTemplateColumns) {
				easeRail()
				style.gridTemplateColumns = next
			}
			if (railStage === RAIL_MINI) {
				markRailRows()
				watchRailList(true)
			} else {
				// Hidden: the column is gone and the shell's own seat carries the
				// control — the same box the expanded toggle stands in.
				seatRailHead(false)
				watchRailList(false)
			}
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
		 * one that mattered instant. The shell stamps its own animating
		 * attribute around its own toggles; the rail's first stop rides that one,
		 * and both stops carry this one as well, so a collapse is eased whether
		 * the shell asked for it or the rail did.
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
			if (railFrame === null) return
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
				railTiles = []
				railBootWatch?.disconnect()
				railFrameWatch?.disconnect()
				watchRailRows(false)
				railBootWatch = null
				railFrameWatch = null
				railFrame = null
				railColumn = null
				document.documentElement?.removeAttribute?.(RAIL_ATTRIBUTE)
			}
		}

		feature({
			id: 'rail',
			effects: [{ label: 'purifier: sidebar rail', build: installRail }],
		})


		/* ------------------------------------------------ the Sessions in the rail */

		/**
		 * The rail's own directory. Rail state renders the browsing region's two
		 * controls and nothing else — the shell keeps the Session list out of a
		 * collapsed column on purpose — so the rail is a stack of glyphs over a
		 * hole the height of the window, and neither what is running nor what was
		 * being read is on screen. That is the one thing a collapse should not
		 * cost: the list is what a reader collapses *to* reach.
		 *
		 * Everything it needs is already in the Session list snapshot the Client
		 * holds — a title and a `running` flag per row — so the directory is one
		 * subscription over that store, a tile per row in the store's own order,
		 * and the store that names the open Session marks which one that is. The
		 * tiles live in `document.body` and are moved over the region's own list
		 * area with `transform`, the way the loading orbs are: the region's
		 * children are React's, and appending to them would fight reconciliation.
		 */
		const RAIL_LIST_CLASS = 'dsh-purifier-rail-list'
		/** The empty box the shell leaves under the region's two controls, and the region itself. */
		const RAIL_LIST_AREA = `${RAIL_COLUMN} [class*='_regionArea'] [class*='_listArea']`
		const RAIL_LIST_REGION = `${RAIL_COLUMN} [class*='_regionArea']`
		/** One Session's tile, the flag a running one carries, and its Session id. */
		const RAIL_TILE_CLASS = 'dsh-purifier-rail-tile'
		const RAIL_TILE_RUNNING = 'data-purifier-running'
		const RAIL_TILE_SESSION = 'data-purifier-session'
		/** What a tile draws while its Session has no title yet. */
		const RAIL_TILE_IDLE = '·'

		/** The card a tile shows on hover, and the lines it draws. */
		const RAIL_CARD_CLASS = 'dsh-purifier-rail-card'
		const RAIL_CARD_LINES = ['title', 'meta', 'where', 'note']
		/** How long the pointer rests on a tile before the card is worth showing. */
		const RAIL_CARD_DELAY = 140
		/** Where the card's summary is asked for. */
		const RAIL_CARD_ROUTE = '/purifier/brief'
		/**
		 * Summaries already given, by Session, in the language they were written
		 * in. A card is raised and dropped dozens of times over one rail — every
		 * pass over a tile, every scroll, every knob — and each one is a model
		 * call over a conversation, so the answer is kept rather than asked for
		 * again. Bounded, because a long-lived page hovers a lot of Sessions.
		 */
		const RAIL_CARD_NOTES = new Map()
		/** How many summaries the cache keeps. */
		const RAIL_CARD_NOTE_LIMIT = 32
		/** What the card calls a Session's two states, in the reader's language. */
		const RAIL_CARD_WORDS = {
			en: { running: 'Running', idle: 'Idle' },
			zh: { running: '运行中', idle: '空闲' },
		}
		/** The units a "how long ago" is told in, largest first. */
		const RAIL_CARD_UNITS = [
			['day', 86400000],
			['hour', 3600000],
			['minute', 60000],
		]

		/** The directory, once it is on screen, and the tiles it currently holds. */
		let railList = null
		let railTiles = []
		/** What it reads: the Session list, the archive set behind it, and the open Session. */
		let railListStore = null
		let railListArchive = null
		let railListSelection = null
		/** How it opens one, and the subscriptions it holds while showing. */
		let railOpen = null
		let railListStops = new Map()
		/** The box the directory was last placed in, as the engine measured it. */
		let railListShape = ''
		/** The Session the directory last drew, which a re-measure brings back into view. */
		let railListCurrent = ''
		/** The card on screen, its own lines, and the tile it belongs to. */
		let railCard = null
		let railCardLines = {}
		let railCardTile = null
		let railCardTimer = 0
		/** The summary call in flight, the Session it is being asked about, and its line. */
		let railCardCall = null
		let railCardAsk = ''
		let railCardNote = ''
		/** The Session whose tile the directory last brought into view. */
		let railListRevealed = ''
		/** The shell's locale, read when a card is drawn rather than followed. */
		let railLocale = null

		/**
		 * The character a Session is known by in the rail: its own first character
		 * when that character is a word, and its first letter when it is not — the
		 * rule the captions above it follow. A tile has no glyph to fall back on,
		 * so unlike a rail row it always draws something.
		 * @param title - the Session's display title.
		 * @returns one character.
		 */
		function railTileMark(title) {
			const text = typeof title === 'string' ? title.trim() : ''
			const [first] = [...text]
			if (first === undefined) return RAIL_TILE_IDLE
			return RAIL_WORD.test(first) ? first : first.toUpperCase()
		}

		/**
		 * Whether a Session is a row of the directory. The shell has a rule for
		 * this and the rail follows that one rather than inventing a second: a
		 * subagent's own Session is not a row (its parent's header carries it), a
		 * blank Session is a row only while it is the one the reader is in, and an
		 * archived Session is a row the reader has put away. Reading the raw list
		 * without them would fill the rail with rows the shell itself never draws.
		 * @param summary - one Session's summary.
		 * @param current - the Session the shell has open, or the empty string.
		 * @param archived - the ids the Workspace registry reports as archived.
		 * @returns whether the Session gets a tile.
		 */
		function railVisible(summary, current, archived) {
			if (summary?.origin === 'subagent') return false
			if (summary?.blank === true && summary.id !== current) return false
			return !archived.has(summary?.id)
		}

		/**
		 * The language the card is drawn in, read at the moment it is drawn: a card
		 * is up for as long as a pointer rests on a tile, so what it needs is the
		 * locale in force then — and a watch nothing else wants would hold a
		 * subscription for the whole life of the rail.
		 * @returns the shell's active locale id, or the empty string.
		 */
		function railLanguage() {
			return String(railLocale?.getSnapshot?.().active ?? '')
		}

		/**
		 * The words the card adds to what the list already knows, in the language
		 * the shell is reading. They are the only strings this bundle writes for
		 * the rail: everything above them is the shell's own copy, which is what
		 * lets the directory follow a locale it never translated for.
		 * @returns the two state words.
		 */
		function railWords() {
			return railLanguage().toLowerCase().startsWith('zh') ? RAIL_CARD_WORDS.zh : RAIL_CARD_WORDS.en
		}

		/**
		 * How long ago a Session last moved, in the reader's own language. Intl
		 * carries the unit names, so the card does not; a runtime without it simply
		 * drops this line rather than showing a number without a unit.
		 * @param stamp - the Session's last update, in milliseconds.
		 * @returns the phrase, or the empty string.
		 */
		function railCardStamp(stamp) {
			if (typeof stamp !== 'number' || !Number.isFinite(stamp)) return ''
			const elapsed = Date.now() - stamp
			const [unit, size] = RAIL_CARD_UNITS.find(([, span]) => elapsed >= span) ?? RAIL_CARD_UNITS[RAIL_CARD_UNITS.length - 1]
			const language = railLanguage()
			try {
				return new Intl.RelativeTimeFormat(language === '' ? undefined : language, { numeric: 'auto' })
					.format(-Math.max(1, Math.round(elapsed / size)), unit)
			} catch (error) {
				return ''
			}
		}

		/**
		 * The folder a Session lives in, which is how the shell's own list groups
		 * it and the one thing a flat rail list loses.
		 * @param cwd - the Session's working directory.
		 * @returns the last segment of the path, or the empty string.
		 */
		function railCardFolder(cwd) {
			const path = typeof cwd === 'string' ? cwd.trim().replace(/[\\/]+$/, '') : ''
			if (path === '') return ''
			return path.split(/[\\/]/).pop() ?? ''
		}

		/**
		 * Stand the card beside the tile it belongs to. Beside rather than over it:
		 * the tile is what the reader is pointing at, and the rail is 40px wide.
		 * @param tile - the tile the pointer is on.
		 */
		function paintRailCard(tile) {
			if (railCard === null) return
			const at = tile.getBoundingClientRect()
			const column = document.querySelector(RAIL_COLUMN)
			const edge = column?.getBoundingClientRect?.().right ?? at.right
			railCard.style.left = `${Math.round(edge + 8)}px`
			railCard.style.top = `${Math.round(at.top)}px`
			// A card on the last tile would hang off the window; the measurement is
			// its own height, so it is read once, while the card is up.
			const box = railCard.getBoundingClientRect()
			const room = (window.innerHeight ?? box.bottom) - box.height - 8
			if (box.bottom > room + box.height) railCard.style.top = `${Math.round(Math.max(8, Math.min(at.top, room)))}px`
		}

		/**
		 * Write one line of the card, or hide it when it has nothing to say. One
		 * place, so a line that arrives late — the summary — is written by the
		 * same rule as the three that are already known.
		 * @param line - which of the card's lines.
		 * @param text - what it says; the empty string hides it.
		 */
		function railCardLine(line, text) {
			const node = railCardLines[line]
			if (node === undefined) return
			if (node.textContent !== text) node.textContent = text
			node.hidden = text === ''
		}

		/**
		 * What the card says about a Session, from the list alone: the whole
		 * title, whether it is running and how long ago it moved, and the folder
		 * it lives in. The summary is not here — it arrives from the host, and it
		 * is written when it does.
		 * @param summary - one Session's summary.
		 * @param id - the Session's id, drawn when the list has no title for it.
		 * @returns the three lines the list can answer for itself.
		 */
		function railCardKnown(summary, id) {
			const title = typeof summary.displayTitle === 'string' && summary.displayTitle.trim() !== '' ? summary.displayTitle : id
			const running = summary.running === true
			const stamp = railCardStamp(summary.updatedAt)
			const words = railWords()
			return {
				title,
				meta: stamp === '' ? (running ? words.running : '') : `${running ? `${words.running} · ` : ''}${stamp}`,
				where: railCardFolder(summary.cwd),
			}
		}

		/**
		 * Take the summary call down. A card that leaves while its line is being
		 * written is a conversation the host has no reader for: the fetch is
		 * aborted, which closes that connection, and the answer is dropped rather
		 * than written onto whatever card stands there next.
		 */
		function cancelRailCardNote() {
			railCardAsk = ''
			if (railCardCall !== null) {
				railCardCall.abort()
				railCardCall = null
			}
		}

		/**
		 * Ask the host what this Session is working on, and write the answer onto
		 * the card if it is still the card that asked.
		 *
		 * The line is the one thing on the card that is not in the Session list,
		 * so it is asked for rather than read, and the card is drawn without it
		 * meanwhile: the pointer is already resting on the tile, and three lines
		 * that are true now beat four in a second. The answer is cached per
		 * Session and language, because a pointer crossing a rail raises the same
		 * card over and over and each raise is a model call over a conversation.
		 * @param id - the Session the card is drawn for.
		 * @param language - the language the shell is read in.
		 */
		function askRailCardNote(id, language) {
			const key = `${language}\u0000${id}`
			// A card is redrawn on every pass over the list — a title landing late,
			// the open Session moving — and each of those passes is the same
			// question about the same Session. Only one is asked: a call already in
			// flight for this key is left to finish rather than aborted and started
			// again, which would restart the model call on every store change.
			if (railCardAsk === key) return
			cancelRailCardNote()
			const cached = RAIL_CARD_NOTES.get(key)
			if (cached !== undefined) {
				railCardNote = cached
				railCardLine('note', cached)
				if (railCardTile !== null) paintRailCard(railCardTile)
				return
			}
			if (TUNING.railCardNote !== 1) return
			const call = new AbortController()
			railCardCall = call
			railCardAsk = key
			void (async () => {
				let text = ''
				try {
					const response = await window.fetch(RAIL_CARD_ROUTE, {
						method: 'POST',
						headers: { 'content-type': 'application/json' },
						body: JSON.stringify({ session: id, language }),
						signal: call.signal,
					})
					if (response.ok) {
						const answer = await response.json()
						if (typeof answer?.brief === 'string') text = answer.brief
					}
				} catch (error) {
					// Offline, aborted, refused: the card is complete without this
					// line, and a card is not a place to report a failed model call.
					text = ''
				}
				if (railCardCall === call) railCardCall = null
				if (railCardAsk === key) railCardAsk = ''
				if (call.signal.aborted || text === '') return
				RAIL_CARD_NOTES.set(key, text)
				while (RAIL_CARD_NOTES.size > RAIL_CARD_NOTE_LIMIT) {
					RAIL_CARD_NOTES.delete(RAIL_CARD_NOTES.keys().next().value)
				}
				// The pointer may have moved on while the line was being written,
				// and the tile it moved to is a different Session: the line belongs
				// to the card that asked, so it is written only onto that one.
				if (railCardTile === null || railCardTile.getAttribute(RAIL_TILE_SESSION) !== id) return
				if (railCard.getAttribute('data-purifier-note') !== key) return
				railCardNote = text
				railCardLine('note', text)
				paintRailCard(railCardTile)
			})()
		}

		/**
		 * Draw the card for one tile. A tile is a single character — that is what
		 * makes the rail a rail — so everything else the list knows about the
		 * Session has to be reachable somewhere: the whole title, whether it is
		 * running, how long ago it last moved, the folder it lives in, and a line
		 * on what the Session is actually working on.
		 * @param tile - the tile the pointer came to rest on.
		 */
		function showRailCard(tile) {
			const id = tile.getAttribute(RAIL_TILE_SESSION) ?? ''
			const summary = railListStore?.getSnapshot?.()?.byId?.[id]
			if (summary == null) return
			if (railCard === null) {
				railCard = document.createElement('div')
				railCard.className = RAIL_CARD_CLASS
				railCard.setAttribute('role', 'tooltip')
				for (const line of RAIL_CARD_LINES) {
					const node = document.createElement('p')
					node.className = `${RAIL_CARD_CLASS}-${line}`
					railCardLines[line] = node
					railCard.appendChild(node)
				}
				document.body.appendChild(railCard)
			}
			const lines = railCardKnown(summary, id)
			for (const line of ['title', 'meta', 'where']) railCardLine(line, lines[line])
			railCard.setAttribute('data-purifier-state', summary.running === true ? 'running' : 'idle')
			railCardTile = tile
			// A card that is raised again for the Session it was already describing
			// keeps the line it has: the summary is about the Session, not about this
			// raise of the card, and a pointer that leaves and comes back has not
			// made the conversation different.
			const language = railLanguage().toLowerCase().startsWith('zh') ? 'zh' : 'en'
			if (railCardNote !== '' && railCard.getAttribute('data-purifier-note') === `${language}\u0000${id}`) {
				railCardLine('note', railCardNote)
			} else {
				railCardNote = ''
				railCardLine('note', '')
				railCard.setAttribute('data-purifier-note', `${language}\u0000${id}`)
				askRailCardNote(id, language)
			}
			paintRailCard(tile)
			railCard.style.display = 'flex'
		}

		/** Take the card down: the pointer left, the list moved, or the rail did. */
		function hideRailCard() {
			window.clearTimeout(railCardTimer)
			railCardTimer = 0
			railCardTile = null
			railCardNote = ''
			cancelRailCardNote()
			if (railCard !== null) railCard.style.display = 'none'
		}

		/**
		 * Arm the card for a tile. The pointer has to rest there: a rail is a column
		 * of 33px rows, and a card that opened on the way past would flicker over
		 * every one of them.
		 * @param tile - the tile the pointer entered.
		 */
		function armRailCard(tile) {
			window.clearTimeout(railCardTimer)
			railCardTimer = window.setTimeout(() => {
				railCardTimer = 0
				showRailCard(tile)
			}, RAIL_CARD_DELAY)
		}

		/**
		 * Stand the directory over the box the shell leaves for it — the list area
		 * under the region's two controls — so the scrolling region stays the
		 * shell's and nothing here needs a second layout of its own. A shell that
		 * renames that box still gets a directory: the fallback measures under the
		 * two rows the region's controls take.
		 */
		function paintRailList() {
			if (railList === null) return
			const mini = document.documentElement.getAttribute(RAIL_ATTRIBUTE) === RAIL_MINI
			const area = mini ? document.querySelector(RAIL_LIST_AREA) : null
			const region = area === null && mini ? document.querySelector(RAIL_LIST_REGION) : null
			if (area === null && region === null) {
				railList.style.display = 'none'
				return
			}
			const box = (area ?? region).getBoundingClientRect()
			const top = area === null ? Math.round(box.top) + railRow() * 2 + 6 : Math.round(box.top)
			railList.style.transform = `translate(${Math.round(box.left)}px, ${top}px)`
			railList.style.width = `${railBox()}px`
			railList.style.maxHeight = `${Math.max(railRow(), Math.round(box.bottom) - top)}px`
			railList.style.display = railTiles.length === 0 ? 'none' : 'flex'
			// A box that changed shape has moved the rows under whatever the list was
			// scrolled to: the window shrank and the region with it, or the knob
			// widened the rail and every tile grew taller. The open Session's tile is
			// what the directory is for, so a box of a new shape forgets that it has
			// already placed it and the reveal below it puts it back in view — while a
			// box that is only re-placed, which is every other pass, leaves the reader
			// where they are.
			const shape = `${railList.clientHeight}x${railList.clientWidth}`
			if (shape !== railListShape) {
				railListShape = shape
				railListRevealed = ''
			}
			revealRailList(railListCurrent)
			// A card is anchored to a tile that just moved with the rail.
			repaintRailCard()
		}

		/** Repaint the card if it is up, so a knob that moves the rail moves it too. */
		function repaintRailCard() {
			if (railCard !== null && railCardTile !== null && railCard.style.display !== 'none') paintRailCard(railCardTile)
		}

		/** Open the Session a tile stands for, through the Client's own navigation. */
		function onRailTile(event) {
			const id = event.currentTarget?.getAttribute?.(RAIL_TILE_SESSION)
			if (typeof id !== 'string' || id === '') return
			hideRailCard()
			railOpen?.(id)
		}

		/**
		 * Read the Session list and draw it. Every row the Client holds and the
		 * shell would draw is one tile, in the store's own order, so the rail reads
		 * like the list it stands in for; the row a reader has open is filled, and
		 * a running one is lit — both are states the stylesheet draws off the
		 * attributes written here.
		 */
		function drawRailList() {
			const snapshot = railListStore?.getSnapshot?.()
			if (snapshot == null) return
			const current = railListSelection?.getSnapshot?.()?.sessionId ?? ''
			railListCurrent = current
			const archived = new Set(railListArchive?.getSnapshot?.()?.archivedSessionIds ?? [])
			const ids = (snapshot.ids ?? []).filter(id => snapshot.byId?.[id] !== undefined && railVisible(snapshot.byId[id], current, archived))
			if (railList === null) {
				railList = document.createElement('div')
				railList.className = RAIL_LIST_CLASS
				// The list scrolls under a card that is anchored to a tile's box, so
				// the card goes with the scroll rather than pointing at a row that has
				// moved out from under it.
				railList.addEventListener('scroll', hideRailCard)
				document.body.appendChild(railList)
			}
			// Reuse the tiles by position: a Session that keeps its place keeps its
			// node, so a title that lands late only rewrites text. A tile that is
			// taken away with its Session takes a card standing on it down with it:
			// the card is anchored to a box that is about to leave the document.
			while (railTiles.length > ids.length) {
				const dropped = railTiles.pop()
				if (dropped === undefined) continue
				if (railCardTile === dropped) hideRailCard()
				dropped.remove()
			}
			ids.forEach((id, at) => {
				const summary = snapshot.byId[id]
				let tile = railTiles[at]
				if (tile === undefined) {
					tile = document.createElement('button')
					tile.type = 'button'
					tile.className = RAIL_TILE_CLASS
					tile.addEventListener('click', onRailTile)
					tile.addEventListener('pointerenter', () => { armRailCard(tile) })
					tile.addEventListener('pointerleave', hideRailCard)
					railList.appendChild(tile)
					railTiles[at] = tile
				}
				const title = typeof summary.displayTitle === 'string' ? summary.displayTitle : ''
				const mark = railTileMark(title)
				if (tile.textContent !== mark) tile.textContent = mark
				const label = title === '' ? id : title
				if (tile.getAttribute(RAIL_TILE_SESSION) !== id) tile.setAttribute(RAIL_TILE_SESSION, id)
				if (tile.getAttribute('aria-label') !== label) tile.setAttribute('aria-label', label)
				if (tile.getAttribute('title') !== label) tile.setAttribute('title', label)
				const running = summary.running === true
				if (running !== tile.hasAttribute(RAIL_TILE_RUNNING)) {
					if (running) tile.setAttribute(RAIL_TILE_RUNNING, '')
					else tile.removeAttribute(RAIL_TILE_RUNNING)
				}
				if (id === current) tile.setAttribute('aria-current', 'page')
				else tile.removeAttribute('aria-current')
				// A card that is up belongs to the tile that raised it, and this pass
				// may have handed that tile to another Session — the row above it
				// archived, the list reordered, a Session created at the head. The card
				// is what the pointer is reading, so it is redrawn from what the tile
				// now holds, and only once the tile has been told: asked before the
				// writes above, it would describe the Session that just left, which is
				// the one title a reader must not be shown under the pointer.
				if (railCardTile === tile) showRailCard(tile)
			})
			paintRailList()
			revealRailList(current)
		}

		/**
		 * Bring the open Session's tile into the directory's view.
		 *
		 * The list is what the rail is for — the shell keeps it out of a collapsed
		 * column on purpose, and a reader who collapses the column is reaching for
		 * it — while the box the directory is drawn over holds a fraction of the
		 * rows, under a scrollbar this sheet hides. Left alone, a long list shows its
		 * oldest rows and the Session the reader is in is neither on screen nor
		 * reachable by any hint that there is more below. So the row the reader is in
		 * is placed at the head of the box when the directory is first drawn and when
		 * the open Session moves, and a redraw that leaves it where it is moves
		 * nothing: what a reader has scrolled to is theirs, and a title arriving late
		 * is no reason to take it away.
		 * @param current - the Session the shell has open, or the empty string.
		 */
		function revealRailList(current) {
			if (railList === null || current === railListRevealed) return
			railListRevealed = current
			if (current === '') return
			const tile = railTiles.find(node => node.getAttribute(RAIL_TILE_SESSION) === current)
			if (tile === undefined) return
			const top = tile.offsetTop
			if (top >= railList.scrollTop && top + tile.offsetHeight <= railList.scrollTop + railList.clientHeight) return
			railList.scrollTop = top
		}

		/**
		 * Follow the Session list while the rail is the state on screen, and only
		 * then: the snapshot answers the whole question the moment the column
		 * collapses, so an expanded or hidden sidebar subscribes to nothing.
		 * @param active - whether the rail is showing.
		 */
		function watchRailList(active) {
			if (!active) {
				hideRailCard()
				for (const stop of railListStops.values()) stop()
				railListStops.clear()
				if (railList !== null) railList.style.display = 'none'
				return
			}
			if (railListStore === null) return
			drawRailList()
			// The list, the archive set and the open Session are three stores, and
			// any of them can change what the directory shows: a row archived in the
			// shell's own menu is not a row of the rail's list either. They arrive
			// one at a time — the list first, the open Session after it — so what is
			// followed is remembered rather than decided once: a pass that ran before
			// one of them was handed over would otherwise leave the directory deaf to
			// it, and moving between Sessions is the one change a reader makes while
			// looking at the rail.
			for (const store of [railListStore, railListArchive, railListSelection]) {
				if (store == null || typeof store.subscribe !== 'function' || railListStops.has(store)) continue
				const stop = store.subscribe(() => { drawRailList() })
				if (typeof stop === 'function') railListStops.set(store, stop)
			}
			window.addEventListener('resize', paintRailList)
		}

		/**
		 * Take the two stores the directory reads. Both are peer plugins' —
		 * Sessions and the Workspace registry that carries the archive set — so
		 * they arrive through `inject` rather than being read eagerly.
		 * @param ctx - client root context.
		 */
		function installRailList(ctx) {
			ctx.inject(['sessions', 'workspaces'], (scoped) => {
				const store = scoped.get('sessions')?.list
				const archive = scoped.get('workspaces')?.list
				if (store == null || typeof store.subscribe !== 'function' || typeof store.getSnapshot !== 'function') return
				railListStore = store
				railListArchive = typeof archive?.subscribe === 'function' ? archive : null
				// The list is drawn by the rail's pass, and this store is handed over
				// after the pass the mount already made. An app that starts with the
				// column collapsed and every knob already holding the value the host
				// serves gets no second pass from anywhere — a projection that moves
				// nothing is not a change, and the frame's own attributes are still —
				// so a boot into the rail drew a column of icons with no directory in
				// it until the reader expanded and collapsed again. Asking here is the
				// same idempotent pass those two ask for, and it costs a comparison
				// when the rail is already drawn.
				watchRailList(railStage === RAIL_MINI)
				scoped.effect(() => () => {
					watchRailList(false)
					window.removeEventListener('resize', paintRailList)
					railListStore = null
					railListArchive = null
					railList?.remove()
					railList = null
					railTiles = []
					railCard?.remove()
					railCard = null
					railCardLines = {}
					cancelRailCardNote()
					railCardNote = ''
					RAIL_CARD_NOTES.clear()
					railListRevealed = ''
					railListCurrent = ''
					railListShape = ''
				}, 'purifier: rail directory')
			})
		}

		/**
		 * Take the two things the directory cannot answer for itself: which
		 * Session is open, and how a tile opens one. Both belong to the Workspace
		 * service, which is what the shell's own rows call, so a tile navigates
		 * exactly the way a list row does. It is a second injection rather than a
		 * clause of the first: a directory that cannot open anything is still a
		 * directory, and waiting for both services would leave the rail empty if
		 * the browser's own ever went missing.
		 * @param ctx - client root context.
		 */
		function installRailLanguage(ctx) {
			ctx.inject(['locale'], (scoped) => {
				railLocale = scoped.get('locale') ?? null
				scoped.effect(() => () => { railLocale = null }, 'purifier: rail directory locale')
			})
		}

		function installRailOpen(ctx) {
			ctx.inject(['uiWorkspace'], (scoped) => {
				const workspace = scoped.get('uiWorkspace')
				if (workspace == null) return
				const selection = workspace.selection
				if (selection != null && typeof selection.subscribe === 'function') railListSelection = selection
				if (typeof workspace.openSession === 'function') {
					railOpen = (id) => {
						try {
							workspace.openSession(id)
						} catch (error) {
							console.warn('purifier: the rail could not open a Session', error)
						}
					}
				}
				// Which Session is open is part of which rows the directory draws — a
				// blank one is a row only while it is the reader's — so the list is
				// asked for again once the selection is in hand, for the same reason
				// the store above asks: both arrive after the mount's own pass.
				watchRailList(railStage === RAIL_MINI)
				scoped.effect(() => () => {
					railListSelection = null
					railOpen = null
				}, 'purifier: rail directory navigation')
			})
		}
