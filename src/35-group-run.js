		/* --------------------------------------------- the running group's row */

		/**
		 * A Workspace group with live work inside says so on its own row.
		 *
		 * The light the stylesheet draws on a running Session hangs off that row's
		 * ongoing dot, and a folded group renders none of its rows: fold one and
		 * the glow, the orb and the dot leave the document with it, leaving the
		 * group's own row as the only thing on screen that could answer "is it
		 * still going?". That is where the answer goes — one mark on that row, and
		 * `130-group-run.css` says it on the glyph inside it: the breath where one
		 * can run, the accent held where none can.
		 *
		 * The document cannot answer the question either, for the same reason, so
		 * the state comes from the two snapshots the workspace browser itself
		 * derives its rows from: the Session list (`ctx.sessions.list`, where a
		 * Session is running or has a running subagent) and the Workspace registry
		 * (`ctx.workspaces.list`, which accounts Sessions to groups). A Session no
		 * Workspace accounts for is the shell's ungrouped bucket, whose key is the
		 * empty string.
		 *
		 * The tree is the one thing read from the document: which group nests in
		 * which is the shell's own grouping mode, visible only as rendered markup,
		 * and a group whose own child is folded renders no child section at all —
		 * so the relation is remembered from the last time it was on screen. A
		 * Workspace dragged under another Workspace is re-read when it renders.
		 */
		/** The row a Workspace group is named by: the one the shell keys `workspace:`. */
		const GROUP_ROW = "[class*='_projectRow']"
		/** The section one group's row heads; the shell nests one inside another. */
		const GROUP_SECTION = "[class*='_groupSection']"
		/** The mark this pass writes on a group row with live work under it. */
		const GROUP_MARK = 'data-purifier-running'
		/**
		 * The glyphs the marked row is dressed by, as the stylesheet names them: the
		 * folder the row leads with, and the chevron that stands in its place under
		 * the pointer. The two local names are shared — a conversation's folder chip
		 * and every disclosure chevron in the shell declare them too — so the pair
		 * stands behind the row this pass owns and nowhere else. The sheet reads the
		 * pair from here rather than spelling it twice, since both of the shapes it
		 * draws on them are drawn on the same two slots.
		 */
		const GROUP_GLYPH = `html [class*='_projectRow'][data-purifier-running] :is([class*='_folder'], [class*='_chevron'])`
		/** The prefix a group's row key is spelled with; a Session row spells `session:`. */
		const GROUP_KEY = 'workspace:'
		/** The ungrouped bucket's key, which is the shell's own `UNGROUPED_KEY`. */
		const GROUP_UNGROUPED = ''
		/** The column that renders the rows; the only place a group row mounts. */
		const GROUP_COLUMN = "[class*='_sidebarCol']"

		/**
		 * The group key a row names, or null for a row that names none.
		 * @param row - an element carrying a row key.
		 * @returns the key, which is the empty string for the ungrouped bucket.
		 */
		function groupKey(row) {
			const at = row.getAttribute('data-row-key')
			return typeof at === 'string' && at.startsWith(GROUP_KEY) ? at.slice(GROUP_KEY.length) : null
		}

		/**
		 * The row a group section heads. The shell renders the row as the section's
		 * first child, and it is the element the mark lands on and is read from.
		 * @param section - a group section, or null where there is none.
		 * @returns the row, or null when the section is not one or has not rendered.
		 */
		function sectionRow(section) {
			if (section === null || section === undefined) return null
			const first = (section.children ?? [])[0]
			return first !== undefined && groupKey(first) !== null ? first : null
		}

		/**
		 * The group keys with live work inside, out of the shell's own snapshots.
		 *
		 * "Live" is the ongoing dot's own pair — the Session is running, or one of
		 * its subagents is while the Session itself sits between turns — with one
		 * deliberate difference: a pending interaction outranks that dot, and this
		 * light is not outranked by it. A Session waiting on an approval is still
		 * working, and a folded group has no row left to say so.
		 * @param sessions - the Session service (`ctx.sessions`).
		 * @param workspaces - the Workspace service (`ctx.workspaces`).
		 * @returns the group keys, before the tree above them is walked.
		 */
		function groupSeeds(sessions, workspaces) {
			const list = sessions.list.getSnapshot()
			/** Whether one Session is doing anything the ongoing dot is drawn for. */
			const live = (id) => {
				// The snapshot is the shell's, and the two maps read here are read the
				// way the rail reads its own: a shell that renamed or dropped one of
				// them would otherwise take the whole apply down with it — this runs
				// inside the injection that mounts the row — rather than one light. A
				// map that is not there says what a Session that is not there says:
				// nothing about it is running.
				const summary = list.byId?.[id]
				if (summary === undefined) return false
				if (summary.running === true) return true
				const catalog = list.projectionsBySession?.[id]?.values?.subagentCatalog ?? []
				return catalog.some(child => list.byId?.[child.id]?.running === true)
			}
			const seeds = new Set()
			const accounted = new Set()
			for (const workspace of workspaces.list.getSnapshot().items) {
				for (const id of workspace.sessionIds) {
					accounted.add(id)
					if (live(id)) seeds.add(`${workspace.workspaceId}`)
				}
			}
			for (const id of list.ids) {
				if (accounted.has(id) || !live(id)) continue
				seeds.add(GROUP_UNGROUPED)
				break
			}
			return seeds
		}

		/** The group keys the snapshots last named. */
		let groupSeedsAt = new Set()
		/** Group key to the group it was last seen nested in. */
		const groupParents = new Map()
		/** The frame one pass waits for; a burst of changes costs a single pass. */
		let groupFrame = 0

		/** Ask for one pass on the next frame. */
		function wakeGroups() {
			if (groupFrame !== 0) return
			groupFrame = requestAnimationFrame(() => {
				groupFrame = 0
				paintGroups()
			})
		}

		/**
		 * Write the mark on every group row on screen: a row is lit when its own
		 * group, or any group nested under it, holds live work. Idempotent — it
		 * writes only what differs — so the watcher that calls it never sees its
		 * own writes, and it reads no layout at all.
		 */
		function paintGroups() {
			const rows = [...document.querySelectorAll(GROUP_ROW)]
			for (const row of rows) {
				const key = groupKey(row)
				if (key === null) continue
				// The section's parent is the wrapper the shell nests child groups
				// in, or the list itself; the nearest section above that is the
				// group this one stands under, which is the whole of the tree.
				const outer = row.parentElement?.parentElement?.closest?.(GROUP_SECTION) ?? null
				const parent = sectionRow(outer)
				const parentKey = parent === null ? null : groupKey(parent)
				if (parentKey !== null && parentKey !== key) groupParents.set(key, parentKey)
			}
			const hot = new Set()
			for (const seed of groupSeedsAt) {
				for (let key = seed; key !== undefined && !hot.has(key); key = groupParents.get(key)) hot.add(key)
			}
			for (const row of rows) {
				const key = groupKey(row)
				if (key === null) continue
				const lit = hot.has(key)
				if (lit === row.hasAttribute(GROUP_MARK)) continue
				if (lit) row.setAttribute(GROUP_MARK, '')
				else row.removeAttribute(GROUP_MARK)
			}
		}

		/**
		 * Follow the group rows, and the two snapshots behind them.
		 *
		 * The document is watched only where the rows are — the sidebar column —
		 * so a conversation streaming a message schedules no pass at all; the
		 * column is not rendered on a cold boot, so the body is watched only until
		 * it is. The snapshots are subscribed rather than polled, which is what
		 * makes a task that ends inside a folded group turn its group's light off:
		 * the rows that would have said so are not in the document to be seen.
		 * @param ctx - client root context.
		 * @returns disposer dropping both watchers, the pending frame and the marks.
		 */
		function installGroupRun(ctx) {
			if (typeof document === 'undefined' || document.body == null) return () => {}
			let columnWatch = null
			let bootWatch = null
			const watchColumn = (column) => {
				columnWatch?.disconnect()
				columnWatch = null
				if (typeof MutationObserver !== 'function' || column === null) return
				columnWatch = new MutationObserver(() => { wakeGroups() })
				columnWatch.observe(column, { childList: true, subtree: true })
			}
			const findColumn = () => {
				const column = document.querySelector(GROUP_COLUMN)
				if (column === null) return false
				bootWatch?.disconnect()
				bootWatch = null
				watchColumn(column)
				wakeGroups()
				return true
			}
			if (!findColumn() && typeof MutationObserver === 'function') {
				bootWatch = new MutationObserver(() => { findColumn() })
				bootWatch.observe(document.body, { childList: true, subtree: true })
			}
			// The two services may mount after this row does, so they are waited
			// for rather than read: until they answer, no group is lit, and the
			// first snapshot to arrive lights the screen as it stands.
			ctx.inject(['sessions', 'workspaces'], (scoped) => {
				const sessions = scoped.get('sessions')
				const workspaces = scoped.get('workspaces')
				if (sessions?.list == null || workspaces?.list == null) return
				scoped.effect(() => {
					const pull = () => {
						groupSeedsAt = groupSeeds(sessions, workspaces)
						wakeGroups()
					}
					const stops = [sessions.list.subscribe(pull), workspaces.list.subscribe(pull)]
					pull()
					return () => { for (const stop of stops) stop() }
				}, 'purifier: group snapshots')
			})
			return () => {
				bootWatch?.disconnect()
				columnWatch?.disconnect()
				bootWatch = null
				columnWatch = null
				if (groupFrame !== 0) cancelAnimationFrame(groupFrame)
				groupFrame = 0
				groupSeedsAt = new Set()
				groupParents.clear()
				for (const row of document.querySelectorAll(GROUP_ROW)) row.removeAttribute(GROUP_MARK)
			}
		}

		feature({
			id: 'group-run',
			effects: [{ label: 'purifier: running groups', build: installGroupRun }],
		})

