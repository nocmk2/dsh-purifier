		/**
		 * Put one folder's icon in the state the directory is showing: closed
		 * while nothing is open, the shell's folder-open while its panel stands.
		 * The glyph is only rewritten when the state changes, so a redraw that
		 * moves nothing does not touch the SVG.
		 * @param node - the folder button.
		 * @param open - whether its panel is the one on screen.
		 */
		function setRailFolderOpen(node, open) {
			if (node.hasAttribute(RAIL_FOLDER_OPENED) !== open) {
				node.innerHTML = open ? RAIL_GLYPH_OPEN : RAIL_GLYPH_CLOSED
				if (open) node.setAttribute(RAIL_FOLDER_OPENED, '')
				else node.removeAttribute(RAIL_FOLDER_OPENED)
			}
			node.setAttribute('aria-expanded', open ? 'true' : 'false')
		}

		/** Set a flag attribute only when it differs, so a redraw is not a mutation. */
		function setRailFlag(node, name, on) {
			if (on) {
				if (!node.hasAttribute(name)) node.setAttribute(name, '')
			} else if (node.hasAttribute(name)) {
				node.removeAttribute(name)
			}
		}

		/**
		 * One folder in the list. It carries the Workspace's whole key rather than
		 * a position, so a folder that stays put keeps its node; the panel it
		 * stands for is named by `aria-controls`, and its expanded state is the
		 * shell's own.
		 * @param key - the Workspace id, or the empty string for Ungrouped.
		 * @returns the button.
		 */
		function railFolderNode(key) {
			const node = document.createElement('button')
			node.type = 'button'
			node.className = RAIL_FOLDER_CLASS
			node.setAttribute(RAIL_FOLDER_KEY, key)
			node.setAttribute('aria-haspopup', 'true')
			node.setAttribute('aria-expanded', 'false')
			node.setAttribute('aria-controls', RAIL_FLYOUT_ID)
			node.innerHTML = RAIL_GLYPH_CLOSED
			node.addEventListener('pointerenter', () => { armRailFlyout(node) })
			node.addEventListener('pointerleave', () => { disarmRailFlyout() })
			node.addEventListener('click', (event) => {
				event.preventDefault?.()
				toggleRailFlyout(node)
			})
			node.addEventListener('keydown', (event) => {
				if (event.key !== 'ArrowRight') return
				const group = railGroupOf(node)
				if (group === undefined) return
				event.preventDefault?.()
				if (railFlyoutGroup?.mapKey !== group.mapKey || railFlyout?.style.display === 'none') showRailFlyout(group, node, true)
				focusFirstRailRow()
			})
			return node
		}

		/**
		 * The group a folder button stands for, read from the pass that drew it
		 * rather than from the DOM.
		 * @param node - the folder button.
		 * @returns its group, or undefined after the folder has left.
		 */
		function railGroupOf(node) {
			const key = node?.getAttribute?.(RAIL_FOLDER_KEY)
			if (typeof key !== 'string') return undefined
			const mapKey = railGroupKey(key)
			return railGroups.find(group => group.mapKey === mapKey)
		}

		/**
		 * Write one folder's state onto its button. The icon's own open state is
		 * the panel's, not the group's: a folder that opens onto a panel is open,
		 * and the one that was open before it is closed again.
		 * @param node - the folder button.
		 * @param group - the group it now stands for.
		 */
		function updateRailFolder(node, group) {
			if (node.getAttribute(RAIL_FOLDER_KEY) !== group.key) node.setAttribute(RAIL_FOLDER_KEY, group.key)
			if (node.getAttribute('aria-label') !== group.label) node.setAttribute('aria-label', group.label)
			// No `title`: the panel header is the folder's name, and a native
			// tooltip hovering beside the glyph is a second, smaller label that
			// arrives a second later. The accessible name above is what a screen
			// reader needs; the panel is what a pointer gets.
			if (node.hasAttribute('title')) node.removeAttribute('title')
			setRailFlag(node, RAIL_FOLDER_RUNNING, group.running)
			setRailFlag(node, RAIL_FOLDER_CURRENT, group.sessions.some(summary => summary.id === railListCurrent))
			const open = railFlyout !== null && railFlyout.style.display !== 'none' && railFlyoutGroup?.mapKey === group.mapKey
			setRailFolderOpen(node, open)
		}

		/**
		 * The panel: a header that names the folder and a column of rows under it,
		 * dressed from the expanded list's own numbers. It is built once, moved
		 * with the folder it belongs to, and kept between opens so the rows it
		 * already has keep their focus and their scroll.
		 * @returns the panel, or null before there is a body to put it in.
		 */
		function buildRailFlyout() {
			if (railFlyout !== null) return railFlyout
			if (typeof document === 'undefined' || document.body == null) return null
			const panel = document.createElement('div')
			panel.id = RAIL_FLYOUT_ID
			panel.className = RAIL_FLYOUT_CLASS
			panel.setAttribute('role', 'group')
			panel.setAttribute('aria-hidden', 'true')
			panel.style.display = 'none'
			const head = document.createElement('div')
			head.className = RAIL_FLYOUT_HEAD_CLASS
			const icon = document.createElement('span')
			icon.className = RAIL_FLYOUT_ICON_CLASS
			icon.innerHTML = RAIL_GLYPH_OPEN
			const title = document.createElement('span')
			title.className = RAIL_FLYOUT_TITLE_CLASS
			head.appendChild(icon)
			head.appendChild(title)
			const rows = document.createElement('div')
			rows.className = RAIL_ROWS_CLASS
			rows.addEventListener('scroll', () => {
				hideRailCard()
				scheduleRailLast(80)
			})
			panel.appendChild(head)
			panel.appendChild(rows)
			panel.addEventListener('pointerenter', cancelRailFlyoutClose)
			panel.addEventListener('pointerleave', () => { disarmRailFlyout() })
			document.body.appendChild(panel)
			railFlyout = panel
			railFlyoutTitle = title
			railFlyoutRows = rows
			return panel
		}

		/**
		 * One Session row, in the shell's expanded row: a 16px leading cell for
		 * the running mark, the title, and the compact time. The row opens its
		 * Session through the Client's own navigation, which is the call the
		 * shell's own rows make.
		 * @param id - the Session the row stands for.
		 * @returns the row button.
		 */
		function railRowNode(id) {
			const row = document.createElement('button')
			row.type = 'button'
			row.className = RAIL_ROW_CLASS
			row.setAttribute(RAIL_ROW_SESSION, id)
			const lead = document.createElement('span')
			lead.className = RAIL_ROW_LEAD_CLASS
			const body = document.createElement('span')
			body.className = RAIL_ROW_BODY_CLASS
			const head = document.createElement('span')
			head.className = RAIL_ROW_HEAD_CLASS
			const title = document.createElement('span')
			title.className = RAIL_ROW_TITLE_CLASS
			const time = document.createElement('span')
			time.className = RAIL_ROW_TIME_CLASS
			const last = document.createElement('span')
			last.className = RAIL_ROW_LAST_CLASS
			head.appendChild(title)
			head.appendChild(time)
			body.appendChild(head)
			body.appendChild(last)
			row.appendChild(lead)
			row.appendChild(body)
			row.addEventListener('click', () => { onRailRow(row) })
			row.addEventListener('pointerenter', () => {
				cancelRailFlyoutClose()
				armRailCard(row)
			})
			row.addEventListener('pointerleave', hideRailCard)
			row.addEventListener('keydown', onRailRowKey)
			return row
		}

		/**
		 * Write one row's state. The leading cell is the shell's own running
		 * mark: a 14px spinner in the tertiary ink, which is the one place this
		 * panel may spend an animation, because it is saying the same thing the
		 * expanded row says with the same glyph. The title and the compact time
		 * are the shell's row too, down to the bucket the time is told in.
		 * @param row - the row button.
		 * @param summary - the Session it now stands for.
		 */
		function updateRailRow(row, summary) {
			const id = summary.id
			if (row.getAttribute(RAIL_ROW_SESSION) !== id) row.setAttribute(RAIL_ROW_SESSION, id)
			const title = railRowTitle(summary)
			if (row.getAttribute('aria-label') !== title) row.setAttribute('aria-label', title)
			// The row's title is drawn in the panel and, in full, on the card; a
			// native tooltip would be a third copy, after the platform's own delay.
			if (row.hasAttribute('title')) row.removeAttribute('title')
			const [lead, body] = row.children
			const [head, last] = body?.children ?? []
			const [titleNode, timeNode] = head?.children ?? []
			if (titleNode !== undefined && titleNode.textContent !== title) titleNode.textContent = title
			const running = summary.running === true
			if (running !== row.hasAttribute(RAIL_ROW_RUNNING)) {
				setRailFlag(row, RAIL_ROW_RUNNING, running)
				if (lead !== undefined) lead.innerHTML = running ? RAIL_SPINNER_HTML : ''
			}
			const stamp = summary.blank === true ? '' : railRowTime(summary.updatedAt)
			if (timeNode !== undefined && timeNode.textContent !== stamp) timeNode.textContent = stamp
			if (last !== undefined) paintRailLast(row, summary)
			if (id === railListCurrent) row.setAttribute('aria-current', 'page')
			else row.removeAttribute('aria-current')
		}

		/**
		 * Redraw the panel's content from one group, reusing the rows it already
		 * has by Session. A Session that keeps its place keeps its node, so a
		 * title landing late only rewrites text; a Session that leaves takes its
		 * row with it.
		 * @param group - the group the panel is showing.
		 */
		function renderRailFlyout(group) {
			if (railFlyout === null || railFlyoutRows === null) return
			railFlyout.setAttribute('aria-label', group.label)
			setRailFlag(railFlyout, RAIL_FOLDER_CURRENT, group.sessions.some(summary => summary.id === railListCurrent))
			if (railFlyoutTitle !== null) {
				if (railFlyoutTitle.textContent !== group.label) railFlyoutTitle.textContent = group.label
				railFlyoutTitle.title = group.label
			}
			const wanted = new Set(group.sessions.map(summary => summary.id))
			for (const [id, row] of railFlyoutRowsById) {
				if (wanted.has(id)) continue
				row.remove()
				railFlyoutRowsById.delete(id)
			}
			for (const [at, summary] of group.sessions.entries()) {
				let row = railFlyoutRowsById.get(summary.id)
				if (row === undefined) {
					row = railRowNode(summary.id)
					railFlyoutRowsById.set(summary.id, row)
				}
				updateRailRow(row, summary)
				// Appending an existing child moves it to the end, which is what makes
				// the store's order the panel's order without a second list of keys. A
				// row already in its place is left where it is.
				if (railFlyoutRows.children[at] !== row) railFlyoutRows.appendChild(row)
			}
		}

		/**
		 * Stand the panel beside the column and against the folder it belongs to,
		 * keeping the whole of it inside the window. Its rows scroll inside the
		 * box rather than growing it: a folder of forty Sessions is a panel the
		 * height of the window, not one that starts above it.
		 */
		function paintRailFlyout() {
			if (railFlyout === null || railFlyout.style.display === 'none') return
			const anchor = railFlyoutAnchor
			if (anchor === null || anchor.isConnected !== true) {
				hideRailFlyout()
				return
			}
			const at = anchor.getBoundingClientRect()
			const column = document.querySelector(RAIL_COLUMN)?.getBoundingClientRect?.()
			const left = Math.round((column?.right ?? at.right) + 8)
			railFlyout.style.left = `${left}px`
			const viewport = window.innerHeight ?? 800
			railFlyout.style.maxHeight = `${Math.max(160, Math.min(480, Math.round(viewport - 16)))}px`
			// Measure the panel at the width it will stand in, then choose the side
			// of the folder it opens on: below it when the window has room, and
			// above it — bottom edge to the folder's own — when it does not. A
			// panel clamped to the viewport instead would stand hundreds of pixels
			// away from the folder that raised it.
			const box = railFlyout.getBoundingClientRect()
			const below = at.top + box.height <= viewport - 8
			const top = below ? at.top : Math.max(8, at.bottom - box.height)
			railFlyout.style.top = `${Math.round(top)}px`
		}

		/**
		 * A folder-to-folder turn, eased: the panel stays where it is, so the eye
		 * would otherwise see the header and the rows replace themselves in one
		 * frame. A short fade and a two-pixel lift give the new content a moment to
		 * arrive without turning a pointer crossing the column into an animation
		 * show. The browser's reduced-motion preference takes it away entirely.
		 */
		function swapRailFlyout() {
			if (railFlyout === null || typeof railFlyout.animate !== 'function') return
			try {
				if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true) return
				if (railFlyoutSwap !== null) railFlyoutSwap.cancel()
				railFlyoutSwap = railFlyout.animate([
					{ opacity: 0.55, transform: 'translateY(-2px)' },
					{ opacity: 1, transform: 'translateY(0)' },
				], { duration: 110, easing: 'cubic-bezier(.2, .8, .2, 1)' })
			} catch {
				// A panel that cannot animate is still the panel that changed folders.
			}
		}

		/** Move focus to the first row of the open panel, if it has one. */
		function focusFirstRailRow() {
			const first = railFlyoutRows?.querySelector?.(`.${RAIL_ROW_CLASS}`)
			first?.focus?.({ preventScroll: true })
		}

		/**
		 * Hand the pointer's folder to the panel. The delay depends on whether a
		 * panel is already standing: the first one waits for the pointer to settle,
		 * and a move between folders — a reader reading the list — is shown at once
		 * enough to feel like one surface following the pointer rather than two.
		 * @param node - the folder the pointer entered.
		 */
		function armRailFlyout(node) {
			const group = railGroupOf(node)
			if (group === undefined) return
			cancelRailFlyoutClose()
			window.clearTimeout(railFlyoutTimer)
			const open = railFlyout !== null && railFlyout.style.display !== 'none'
			if (open && railFlyoutGroup?.mapKey === group.mapKey) return
			// Already standing: turn to the new folder now. The panel is one surface
			// the pointer is moving across, not a fresh popup per folder, and a timer
			// here only makes the list feel behind the hand.
			if (open) {
				showRailFlyout(group, node, railFlyoutPinned)
				return
			}
			railFlyoutTimer = window.setTimeout(() => {
				railFlyoutTimer = 0
				showRailFlyout(group, node, railFlyoutPinned)
			}, RAIL_FLYOUT_DELAY)
		}

		/**
		 * Give the pointer its room to cross the gap. A pinned panel is not on the
		 * pointer's clock — it was asked for with a click — so leaving the folder
		 * cannot take it down.
		 */
		function disarmRailFlyout() {
			if (railFlyoutPinned) return
			window.clearTimeout(railFlyoutTimer)
			window.clearTimeout(railFlyoutCloseTimer)
			railFlyoutCloseTimer = window.setTimeout(() => {
				railFlyoutCloseTimer = 0
				hideRailFlyout()
			}, RAIL_FLYOUT_GRACE)
		}

		/** The pointer came back, or arrived on the panel: call the close off. */
		function cancelRailFlyoutClose() {
			window.clearTimeout(railFlyoutCloseTimer)
			railFlyoutCloseTimer = 0
		}

		/**
		 * Open the panel on one folder. The panel is built once and then reused;
		 * a folder that opens has the shell's open-folder glyph, and every other
		 * folder puts its closed one back.
		 * @param group - the group to show.
		 * @param node - the folder the panel stands beside.
		 * @param pinned - whether the panel stays after the pointer leaves.
		 */
		function showRailFlyout(group, node, pinned) {
			if (railList === null || buildRailFlyout() === null) return
			window.clearTimeout(railFlyoutTimer)
			window.clearTimeout(railFlyoutCloseTimer)
			railFlyoutTimer = 0
			railFlyoutCloseTimer = 0
			const wasOpen = railFlyout !== null && railFlyout.style.display !== 'none'
			const switched = railFlyoutGroup === null || railFlyoutGroup.mapKey !== group.mapKey
			railFlyoutPinned = pinned === true
			railFlyoutGroup = group
			railFlyoutAnchor = node
			if (switched && railFlyoutRows !== null) railFlyoutRows.scrollTop = 0
			renderRailFlyout(group)
			for (const other of railFolderNodes.values()) setRailFolderOpen(other, other === node)
			node.setAttribute('aria-expanded', 'true')
			railFlyout.style.display = 'flex'
			railFlyout.removeAttribute('aria-hidden')
			paintRailFlyout()
			// The first placement is a jump to a box that may be anywhere against the
			// window; only the moves after it are worth easing. The attribute is set
			// after that first placement so the opening frame cannot animate from the
			// top-left corner.
			railFlyout.setAttribute(RAIL_FLYOUT_SHOWN, '')
			if (wasOpen && switched) swapRailFlyout()
			scheduleRailLast(0)
		}

		/**
		 * Take the panel down. The folder's glyph closes again, and the card —
		 * which is anchored to a row in it — goes with it.
		 * @param options - `restoreFocus` hands the keyboard back to the folder
		 * that opened the panel, for the Escape and Left that close it.
		 */
		function hideRailFlyout(options) {
			const anchor = railFlyoutAnchor
			window.clearTimeout(railFlyoutTimer)
			window.clearTimeout(railFlyoutCloseTimer)
			railFlyoutTimer = 0
			railFlyoutCloseTimer = 0
			railFlyoutPinned = false
			railFlyoutGroup = null
			railFlyoutAnchor = null
			cancelRailLast()
			if (railFlyoutSwap !== null) {
				railFlyoutSwap.cancel()
				railFlyoutSwap = null
			}
			if (railFlyout !== null) {
				railFlyout.style.display = 'none'
				railFlyout.setAttribute('aria-hidden', 'true')
				railFlyout.removeAttribute(RAIL_FLYOUT_SHOWN)
			}
			for (const node of railFolderNodes.values()) setRailFolderOpen(node, false)
			hideRailCard()
			if (options?.restoreFocus === true) anchor?.focus?.({ preventScroll: true })
		}

		/**
		 * A click on a folder: the first one opens and pins it, a second one on
		 * the pinned folder closes it. Pinning is what makes the panel usable by
		 * keyboard and by a pointer that wants to travel into it: a hover-only
		 * panel is a panel whose rows a reader can never reach.
		 * @param node - the folder that was clicked.
		 */
		function toggleRailFlyout(node) {
			const group = railGroupOf(node)
			if (group === undefined) return
			const open = railFlyout !== null && railFlyout.style.display !== 'none' && railFlyoutGroup?.mapKey === group.mapKey
			if (open && railFlyoutPinned) {
				hideRailFlyout({ restoreFocus: true })
				return
			}
			showRailFlyout(group, node, true)
			focusFirstRailRow()
		}

		/** Open one Session from its row, through the Client's own navigation. */
		function onRailRow(row) {
			const id = row?.getAttribute?.(RAIL_ROW_SESSION)
			if (typeof id !== 'string' || id === '') return
			hideRailFlyout()
			railOpen?.(id)
		}

		/**
		 * The keyboard's way along the panel: Up and Down walk its rows, and Left
		 * or Escape closes it and hands focus back to the folder. The panel is a
		 * second surface beside the rail, so its own keys are its own; the layer
		 * above it still gets every key it does not claim.
		 * @param event - the row's keydown.
		 */
		function onRailRowKey(event) {
			const rows = railFlyoutRows === null ? [] : [...railFlyoutRows.querySelectorAll(`.${RAIL_ROW_CLASS}`)]
			const at = rows.indexOf(event.currentTarget)
			if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
				if (rows.length < 2 || at < 0) return
				event.preventDefault?.()
				const next = rows[Math.max(0, Math.min(rows.length - 1, at + (event.key === 'ArrowDown' ? 1 : -1)))]
				next?.focus?.({ preventScroll: false })
				return
			}
			if (event.key !== 'Escape' && event.key !== 'ArrowLeft') return
			event.preventDefault?.()
			event.stopPropagation?.()
			hideRailFlyout({ restoreFocus: true })
		}

		/**
		 * A press outside both surfaces is a reader leaving the panel. The rail's
		 * own folder buttons count as inside: their click is what pins the panel,
		 * and it arrives after the press.
		 * @param event - the document's pointerdown.
		 */
		function onRailOutsidePointer(event) {
			if (railFlyout === null || railFlyout.style.display === 'none') return
			const target = event.target
			if (railFlyout.contains?.(target) === true || railList?.contains?.(target) === true) return
			hideRailFlyout()
		}

		/**
		 * Escape is the shell's own key for a running turn, and the rail's panel is
		 * nearer than the turn while it stands: the panel closes first, and only a
		 * second Escape reaches the shell. The listener is in the capture phase for
		 * that reason, so the layer below never sees the key that closed the panel.
		 * @param event - the document's keydown.
		 */
		function onRailFlyoutKey(event) {
			if (event.key !== 'Escape' || railFlyout === null || railFlyout.style.display === 'none') return
			event.preventDefault?.()
			event.stopPropagation?.()
			hideRailFlyout({ restoreFocus: true })
		}

		/** A scroll under the panel is a scroll under the row the card describes. */
		function onRailListScroll() {
			hideRailCard()
			if (railFlyout !== null && railFlyout.style.display !== 'none') hideRailFlyout()
		}

		/**
		 * Follow the box the directory stands over while the rail stands. The
		 * stage turns to the rail the moment the column is asked to collapse, but
		 * the shell eases its track and keeps the wide content mounted until the
		 * move is over: the first placement is therefore measured on the expanded
		 * box, and nothing asks for a second one when that box finally shrinks to
		 * the rail's. A ResizeObserver is the engine's own answer to "the layout
		 * moved" — not a store pass, not a window resize — so it is bound to the
		 * box being measured, and rebound when React replaces it. Three targets are
		 * watched: the column that is animating, the region that owns the box, and
		 * the box itself. The region is the one that survives the shell swapping
		 * the wide content for the rail's — the box inside it is React's, and a
		 * swap that lands after the last frame of the track would otherwise leave
		 * the watcher holding a node that is no longer on the page.
		 * @param box - the element the directory is being placed over.
		 */
		function watchRailListBox(box) {
			if (typeof ResizeObserver !== 'function' || box == null) return
			if (railListBoxWatch === null) railListBoxWatch = new ResizeObserver(() => { paintRailList() })
			if (railListBoxTarget === box) return
			railListBoxWatch.disconnect()
			if (railColumn !== null) railListBoxWatch.observe(railColumn)
			const region = document.querySelector(RAIL_LIST_REGION)
			if (region !== null && region !== box) railListBoxWatch.observe(region)
			railListBoxWatch.observe(box)
			railListBoxTarget = box
		}

