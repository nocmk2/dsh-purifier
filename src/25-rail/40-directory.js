		/**
		 * The horizontal centre of the rail's own rows. The brand cell is the one
		 * control the rail always keeps, and it stands on that axis with whatever
		 * padding the sheet gives the column; the two rows under it are the next
		 * best answer for a shell that has not mounted the cell yet. Read rather
		 * than computed from the knob: the column's axis is the sheet's business,
		 * and a shell that moves its controls takes the folders with it.
		 * @returns the centre in pixels, or null before the column has a control.
		 */
		function railAxis() {
			if (railColumn === null) return null
			for (const selector of [RAIL_TOGGLE, "[class*='_newSession']", "[class*='_panelRow']", 'button']) {
				const rect = railColumn.querySelector?.(selector)?.getBoundingClientRect?.()
				// A cell the shell has hidden for this stage answers a zero-width box;
				// the next row is the same axis, one control down.
				if (rect != null && rect.width > 0) return rect.left + rect.width / 2
			}
			return null
		}

		/**
		 * Where the directory's left edge stands: its own box centred on that axis,
		 * so a folder's glyph hangs under the row above it however the shell has
		 * inset the list area. The area's own left is the fallback for a shell whose
		 * rows have not been measured yet, which is also the box a stub that models
		 * the DOM loosely answers.
		 * @param fallback - the box's own left edge, in pixels.
		 * @returns the translate's x, in whole pixels.
		 */
		function railListLeft(fallback) {
			const axis = railAxis()
			return Math.round(axis === null ? fallback : axis - railBox() / 2)
		}

		/**
		 * Stand the directory over the box the shell leaves for it — the list area
		 * under the region's two controls — so the scrolling region stays the
		 * shell's and nothing here needs a second layout of its own. A shell that
		 * renames that box still gets a directory: the fallback measures under the
		 * two rows the region's controls take.
		 *
		 * The box gives the column its top and its height, and only those: the
		 * shell lays that box out for the wide sidebar's rows, and its left edge is
		 * a few pixels inside the column — an inset the region gives up when the
		 * column collapses and the list area inside it does not, so a directory
		 * placed flush with it stands those pixels to the right of the glyphs above
		 * it. What the reader sees as the rail's axis is the rows, so the folders
		 * are centred on a row instead.
		 */
		function paintRailList() {
			if (railList === null) return
			const mini = document.documentElement.getAttribute(RAIL_ATTRIBUTE) === RAIL_MINI
			const area = mini ? document.querySelector(RAIL_LIST_AREA) : null
			const region = area === null && mini ? document.querySelector(RAIL_LIST_REGION) : null
			if (area === null && region === null) {
				railList.style.display = 'none'
				hideRailFlyout()
				return
			}
			const box = area ?? region
			watchRailListBox(box)
			const rect = box.getBoundingClientRect()
			const top = area === null ? Math.round(rect.top) + railRow() * 2 + 6 : Math.round(rect.top)
			railList.style.transform = `translate(${railListLeft(rect.left)}px, ${top}px)`
			railList.style.width = `${railBox()}px`
			railList.style.maxHeight = `${Math.max(railRow(), Math.round(rect.bottom) - top)}px`
			railList.style.display = railFolderNodes.size === 0 ? 'none' : 'flex'
			if (railFolderNodes.size === 0) {
				hideRailFlyout()
				return
			}
			// A box that changed shape has moved the folders under whatever the list
			// was scrolled to: the window shrank and the region with it, or the knob
			// widened the rail and every folder grew taller. The folder holding the
			// open Session is what the directory is for, so a box of a new shape
			// forgets that it has already placed it and the reveal below puts it back
			// in view — while a box that is only re-placed, which is every other
			// pass, leaves the reader where they are.
			const shape = `${railList.clientHeight}x${railList.clientWidth}`
			if (shape !== railListShape) {
				railListShape = shape
				railListRevealed = ''
			}
			revealRailList(railListCurrent)
			paintRailFlyout()
			repaintRailCard()
		}

		/**
		 * Bring the folder holding the open Session into the directory's view. The
		 * list is what the rail is for — the shell keeps it out of a collapsed
		 * column on purpose, and a reader who collapses the column is reaching for
		 * it — while the box the directory is drawn over holds a fraction of the
		 * rows, under a scrollbar this sheet hides. Left alone, a long list shows
		 * its oldest folders and the one the reader is in is neither on screen nor
		 * reachable by any hint that there is more below. So that folder is placed
		 * at the head of the box when the directory is first drawn and when the
		 * open Session moves, and a redraw that leaves it where it is moves
		 * nothing: what a reader has scrolled to is theirs.
		 * @param current - the Session the shell has open, or the empty string.
		 */
		function revealRailList(current) {
			if (railList === null || current === railListRevealed) return
			if (current === '') {
				railListRevealed = current
				return
			}
			const group = railGroups.find(candidate => candidate.sessions.some(summary => summary.id === current))
			if (group === undefined) return
			const node = railFolderNodes.get(group.mapKey)
			if (node === undefined) return
			railListRevealed = current
			const top = node.offsetTop
			if (top >= railList.scrollTop && top + node.offsetHeight <= railList.scrollTop + railList.clientHeight) return
			railList.scrollTop = top
		}

		/**
		 * Read the stores and draw the folders. A folder that keeps its Workspace
		 * keeps its node; the panel, if it is up, is redrawn from the group the
		 * pass now holds so a title landing late or a Session starting to run is
		 * written without reopening it.
		 */
		function drawRailList() {
			const groups = railGroupsNow()
			railGroups = groups
			if (railList === null) {
				railList = document.createElement('div')
				railList.className = RAIL_LIST_CLASS
				// A card is anchored to a row's box, so the card goes with a scroll
				// rather than pointing at a row that has moved out from under it.
				railList.addEventListener('scroll', onRailListScroll)
				document.body.appendChild(railList)
			}
			const wanted = new Set(groups.map(group => group.mapKey))
			for (const [key, node] of railFolderNodes) {
				if (wanted.has(key)) continue
				if (railFlyoutGroup?.mapKey === key) hideRailFlyout()
				node.remove()
				railFolderNodes.delete(key)
			}
			for (const [at, group] of groups.entries()) {
				let node = railFolderNodes.get(group.mapKey)
				if (node === undefined) {
					node = railFolderNode(group.key)
					railFolderNodes.set(group.mapKey, node)
				}
				updateRailFolder(node, group)
				// Appending an existing child moves it to the end, which is what makes
				// the registry's order the column's order without a second key list. A
				// folder already standing in its place is not moved at all: the write
				// is a mutation and, in a stub that models the DOM loosely, a copy.
				if (railList.children[at] !== node) railList.appendChild(node)
			}
			paintRailList()
			revealRailList(railListCurrent)
			if (railFlyout !== null && railFlyout.style.display !== 'none') {
				const next = groups.find(group => group.mapKey === railFlyoutGroup?.mapKey)
				if (next === undefined) hideRailFlyout()
				else {
					railFlyoutGroup = next
					renderRailFlyout(next)
					paintRailFlyout()
					scheduleRailLast(0)
				}
			}
		}

		/**
		 * Follow the Session list and the Workspace registry while the rail is the
		 * state on screen, and only then: both snapshots answer the whole question
		 * the moment the column collapses, so an expanded or hidden sidebar
		 * subscribes to nothing.
		 * @param active - whether the rail is showing.
		 */
		function watchRailList(active) {
			if (!active) {
				hideRailFlyout()
				hideRailCard()
				for (const stop of railListStops.values()) stop()
				railListStops.clear()
				railListBoxWatch?.disconnect?.()
				railListBoxWatch = null
				railListBoxTarget = null
				if (railList !== null) railList.style.display = 'none'
				if (railListWatching) {
					window.removeEventListener('resize', paintRailList)
					document.removeEventListener('pointerdown', onRailOutsidePointer, true)
					document.removeEventListener('keydown', onRailFlyoutKey, true)
					railListWatching = false
				}
				return
			}
			if (railListStore === null) return
			drawRailList()
			// The list, the Workspace registry and the open Session are three stores,
			// and any of them can change what the directory shows: a row archived in
			// the shell's own menu is not a row of a folder either, and a folder can
			// arrive, be renamed or lose its last Session. They arrive one at a time
			// — the list first, the open Session after it — so what is followed is
			// remembered rather than decided once: a pass that ran before one of them
			// was handed over would otherwise leave the directory deaf to it.
			for (const store of [railListStore, railWorkspaceStore, railListSelection]) {
				if (store == null || typeof store.subscribe !== 'function' || railListStops.has(store)) continue
				const stop = store.subscribe(() => { drawRailList() })
				if (typeof stop === 'function') railListStops.set(store, stop)
			}
			if (!railListWatching) {
				window.addEventListener('resize', paintRailList)
				document.addEventListener('pointerdown', onRailOutsidePointer, true)
				document.addEventListener('keydown', onRailFlyoutKey, true)
				railListWatching = true
			}
		}

		/**
		 * Take the stores the directory reads. Both are peer plugins' — Sessions
		 * and the Workspace registry that carries the folders, the archive set and
		 * the pin order — so they arrive through `inject` rather than being read
		 * eagerly. The registry is optional: a composition without the Workspace
		 * browser still gets folders, read from each Session's working directory.
		 * @param ctx - client root context.
		 */
		function installRailList(ctx) {
			ctx.inject(['sessions', 'workspaces'], (scoped) => {
				const store = scoped.get('sessions')?.list
				const registry = scoped.get('workspaces')?.list
				if (store == null || typeof store.subscribe !== 'function' || typeof store.getSnapshot !== 'function') return
				railListStore = store
				railWorkspaceStore = registry != null && typeof registry.getSnapshot === 'function' ? registry : null
				// The list is drawn by the rail's pass, and this store is handed over
				// after the pass the mount already made. An app that starts with the
				// column collapsed and every knob already holding the value the host
				// serves gets no second pass from anywhere — a projection that moves
				// nothing is not a change, and the frame's own attributes are still —
				// so a boot into the rail drew a column of folders with no directory in
				// it until the reader expanded and collapsed again. Asking here is the
				// same idempotent pass those two ask for, and it costs a comparison
				// when the rail is already drawn.
				watchRailList(railStage === RAIL_MINI)
				scoped.effect(() => () => {
					watchRailList(false)
					window.removeEventListener('resize', paintRailList)
					railListStore = null
					railWorkspaceStore = null
					railList?.remove()
					railList = null
					railFolderNodes.clear()
					railGroups = []
					if (railFlyoutSwap !== null) {
						railFlyoutSwap.cancel()
						railFlyoutSwap = null
					}
					cancelRailLast()
					railLastCache.clear()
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
		 * Take the locale the rail's own labels are written in. It is read when a
		 * row or a card is drawn rather than followed: a panel can be up for as
		 * long as a pointer rests, so what it needs is the locale in force then,
		 * and a watch nothing else wants would hold a subscription for the whole
		 * life of the rail.
		 * @param ctx - client root context.
		 */
		function installRailLanguage(ctx) {
			ctx.inject(['locale'], (scoped) => {
				railLocale = scoped.get('locale') ?? null
				scoped.effect(() => () => { railLocale = null }, 'purifier: rail directory locale')
			})
		}

		/**
		 * Take the two things the directory cannot answer for itself: which
		 * Session is open, and how a row opens one. Both belong to the Workspace
		 * service, which is what the shell's own rows call, so a row navigates
		 * exactly the way a list row does. It is a second injection rather than a
		 * clause of the first: a directory that cannot open anything is still a
		 * directory, and waiting for both services would leave the rail empty if
		 * the browser's own ever went missing.
		 * @param ctx - client root context.
		 */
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
				// Which Session is open is part of which folder the directory brings
				// into view and which row it fills — a blank one is a row only while
				// it is the reader's — so the list is asked for again once the
				// selection is in hand, for the same reason the store above asks:
				// both arrive after the mount's own pass.
				watchRailList(railStage === RAIL_MINI)
				scoped.effect(() => () => {
					railListSelection = null
					railOpen = null
				}, 'purifier: rail directory navigation')
			})
		}
