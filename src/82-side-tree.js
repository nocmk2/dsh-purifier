		/* ------------------------------------------------------- the side tree */

		/**
		 * The sidebar rows that are side conversations, and the line they hang from.
		 *
		 * A fork keeps no record of the thread it was cut from: the Session header is
		 * its id, its directory and its preset, and nothing else. So the relation
		 * exists in exactly one place — the declaration the browser half makes when it
		 * opens a pane — and the host half holds those pairs for as long as the panes
		 * stand. This feature reads them back over the same route, once on boot and
		 * again after every declaration, and marks the rows that answer to them.
		 *
		 * The mark is an attribute rather than a wrapper or an inserted node: the row
		 * belongs to React, which re-renders it on every list update, and an attribute
		 * survives that while a node this bundle inserted would not. The sheet draws
		 * the indent and the connector from the attribute, so a reorder takes the line
		 * with the row.
		 */

		/** The route the host half answers with the standing pairs. */
		const SIDE_TREE_ROUTE = '/purifier/side'
		/** The Session row the shell renders, keyed by the Session it stands for. */
		const SIDE_TREE_ROW = "[data-row-key^='session:']"
		/** The mark: the parent's id, for the sheet and for anything reading it. */
		const SIDE_TREE_ATTR = 'data-purifier-side'
		/** What the shell writes in front of the id on a Session row. */
		const SIDE_TREE_KEY = 'data-row-key'
		const SIDE_TREE_PREFIX = 'session:'
		/** Quiet time before a repaint, for the reason every pass here waits. */
		const SIDE_TREE_SETTLE_MS = 120
		/** The pairs, by child Session id: the host's last answer. */
		const SIDE_TREE = new Map()

		/**
		 * Set or clear one row's mark, from the pairs the host half last answered.
		 * @param row - a Session row the shell rendered.
		 */
		function sideTreePaintRow(row) {
			if (row === null || typeof row.getAttribute !== 'function') return
			const key = row.getAttribute(SIDE_TREE_KEY)
			if (typeof key !== 'string' || !key.startsWith(SIDE_TREE_PREFIX)) return
			const parent = SIDE_TREE.get(key.slice(SIDE_TREE_PREFIX.length))
			if (parent === undefined) {
				if (typeof row.hasAttribute === 'function' && row.hasAttribute(SIDE_TREE_ATTR)) row.removeAttribute(SIDE_TREE_ATTR)
				return
			}
			if (row.getAttribute(SIDE_TREE_ATTR) !== parent) row.setAttribute(SIDE_TREE_ATTR, parent)
		}

		/** One pass over every Session row the sidebar has drawn. */
		function sideTreePaint() {
			if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return
			for (const row of document.querySelectorAll(SIDE_TREE_ROW)) sideTreePaintRow(row)
		}

		/**
		 * Ask the host half which children stand declared, and repaint.
		 *
		 * A refusal, an offline host or an answer that is not the shape this asks for
		 * all leave the marks as they were: the pairs are the host's to know, and a
		 * stale line under a row is better than a pass that throws in a page somebody
		 * is reading.
		 * @returns nothing; the marks are the result.
		 */
		async function sideTreeRefresh() {
			if (typeof window === 'undefined' || typeof window.fetch !== 'function') return
			try {
				const response = await window.fetch(SIDE_TREE_ROUTE, { headers: { accept: 'application/json' } })
				if (response === null || response === undefined || response.ok !== true) return
				const answer = await response.json()
				if (answer === null || typeof answer !== 'object' || !Array.isArray(answer.pairs)) return
				SIDE_TREE.clear()
				for (const pair of answer.pairs) {
					if (typeof pair?.child !== 'string' || typeof pair?.parent !== 'string') continue
					SIDE_TREE.set(pair.child, pair.parent)
				}
			} catch {
				// Swallowed: the marks this pass cannot update are the marks the last
				// answer left, and a line nothing moved is not a failure anybody saw.
				return
			}
			sideTreePaint()
		}

		/**
		 * Install the marks: one pass now, one whenever the sidebar draws again, and
		 * whichever the host half's answer says to draw.
		 *
		 * The watcher reads the column the rows live in and nothing else — a streaming
		 * conversation is the column next door, and repainting a list that did not
		 * move would be work done for a neighbour's update.
		 * @param ctx - client root context.
		 */
		function installSideTree(ctx) {
			ctx.effect(() => {
				if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return () => {}
				sideTreePaint()
				void sideTreeRefresh()
				let observer = null
				let settle = null
				const column = document.querySelector("[class*='_sidebarCol']") ?? null
				const watch = () => {
					if (observer !== null || column === null || typeof MutationObserver !== 'function') return
					observer = new MutationObserver(() => {
						if (settle !== null) return
						settle = window.setTimeout(() => {
							settle = null
							sideTreePaint()
						}, SIDE_TREE_SETTLE_MS)
					})
					observer.observe(column, { childList: true, subtree: true })
				}
				watch()
				return () => {
					if (observer !== null) {
						observer.disconnect()
						observer = null
					}
					if (settle !== null) {
						window.clearTimeout(settle)
						settle = null
					}
				}
			}, 'purifier: side tree')
		}

		feature({ id: 'side-tree', setup: installSideTree })
