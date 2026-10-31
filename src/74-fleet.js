		/* --------------------------------------------------------- the fleet door */

		/**
		 * The Fleet view in the right sidebar.
		 *
		 * `dsh-context` draws the agent family — this agent, its parents, and every
		 * subagent as one card each — as a *Fleet* tab of the conversation, and in
		 * the right column it offers its context dashboard alone. That view is not
		 * private to the plugin, though: it is an entry in the shell's
		 * `conversation.view` slot, and the column's page types are a registry any
		 * bundle may contribute to. So this feature reads the entry out of the slot
		 * registry and stands the same view behind a door of its own — a page type
		 * whose body mounts that very component with the sidebar's own props, and
		 * the guide entry that opens it, beside the doors the shell ships for Files,
		 * Context, the terminal and the browser.
		 *
		 * The family is not re-drawn. The panel under the door is the component
		 * `dsh-context` registered, mounted where the conversation would have mounted
		 * it, so a release that changes the Fleet tab changes this panel with it —
		 * and a column whose plugin is gone simply has no door. What the door does
		 * add above it is the run's graph (`73-fleet-graph.js`), because a terran
		 * plan's nodes are not subagent Sessions and the family alone cannot show
		 * them. The door is also the one thing the shell counts: the guide drops
		 * every entry's description once more than four entries are listed, so a
		 * column with this door shows five titles and no subtitles. `fleetEnabled`
		 * is how a reader takes it back, graph and all.
		 */

		/** The slot the plugin registers its Fleet view in. */
		const FLEET_SLOT = 'conversation.view'
		/** The id that entry carries there. */
		const FLEET_VIEW = 'fleet'

		/**
		 * This bundle's page type in the right column. The id is the identity the
		 * tab system keys by — the shell's own are package names — and the kind is
		 * what `openTab` and the guide entry name.
		 */
		const FLEET_TYPE = 'dsh-purifier/fleet'
		const FLEET_KIND = 'purifier-fleet'

		/** The panel's own box: the graph band and the plugin's view under it. */
		const FLEET_PANEL_CLASS = 'dsh-purifier-fleet'

		/**
		 * Where the guide stands it: after Context (20) and the terminal (20), which
		 * are the two doors whose order it must not disturb, and before the browser
		 * (30).
		 */
		const FLEET_GUIDE_ORDER = 25

		/**
		 * What the door is called, in the reader's language: the guide entry and the
		 * tab chip read the same word, which is the word the plugin's own tab wears.
		 */
		const FLEET_COPY = {
			en: {
				title: 'Fleet',
				description: 'This agent, its parents and every subagent, live — with a core run’s plan above them.',
			},
			zh: {
				title: '编队',
				description: '本代理、它的上级与每个子代理，实时；核心运行的图在其上。',
			},
		}

		/**
		 * The guide's glyph: one node over two, joined by a fork — the family the
		 * panel draws, at the size a guide card hands its entries.
		 *
		 * It is drawn here rather than imported, because this bundle's only externals
		 * are React and its jsx runtime. A guide entry supplies its own ink anyway —
		 * the card hands a class to the entries that have no icon, not to the ones
		 * that do — so the stroke is `currentColor` and the card's icon cell is what
		 * colours it.
		 * @param props - the size the guide card asks an entry's icon for.
		 * @returns the glyph.
		 */
		function FleetGlyph(props) {
			const size = typeof props?.size === 'number' ? props.size : 22
			return jsxs('svg', {
				width: size,
				height: size,
				viewBox: '0 0 24 24',
				fill: 'none',
				stroke: 'currentColor',
				strokeWidth: 1.5,
				strokeLinecap: 'round',
				strokeLinejoin: 'round',
				'aria-hidden': 'true',
				focusable: 'false',
				children: [
					jsx('circle', { key: 'self', cx: 12, cy: 5, r: 3 }),
					jsx('path', { key: 'stem', d: 'M12 8v3' }),
					jsx('path', { key: 'fork', d: 'M5.5 14v-1.2a1.8 1.8 0 0 1 1.8-1.8h9.4a1.8 1.8 0 0 1 1.8 1.8V14' }),
					jsx('circle', { key: 'left', cx: 5.5, cy: 17, r: 3 }),
					jsx('circle', { key: 'right', cx: 18.5, cy: 17, r: 3 }),
				],
			})
		}

		/**
		 * The Fleet view as the registry holds it right now, or null when nothing
		 * currently registers one.
		 *
		 * The winners view is asked for first — it drops the entries a crash retired
		 * and keeps one entry per cell — and the raw ledger is the fallback for a
		 * shell that predates it.
		 * @param slots - the shell's slot service.
		 * @returns the component the conversation would have rendered, or null.
		 */
		function fleetView(slots) {
			const read = typeof slots?.entriesOfSlot === 'function' ? slots.entriesOfSlot.bind(slots)
				: typeof slots?.entries === 'function' ? slots.entries.bind(slots) : null
			if (read === null) return null
			let entries
			try {
				entries = read(FLEET_SLOT)
			} catch {
				// A registry that refuses the read holds no view this bundle can mount.
				return null
			}
			if (!Array.isArray(entries)) return null
			for (const entry of entries) {
				if (entry?.options?.id === FLEET_VIEW && typeof entry.component === 'function') return entry.component
			}
			return null
		}

		/**
		 * The panel: whatever the Fleet view is at this render, mounted with the props
		 * this seat was handed — the column's own session share, which is the same one
		 * the context dashboard beside it reads — under the run's graph.
		 *
		 * The graph sits above the view rather than inside it because the Fleet view
		 * is the plugin's and is not edited here: the view knows the agent family,
		 * and the plan a terran Session runs is not in that family. The band asks the
		 * same board the head's core control does, so the two cannot disagree, and a
		 * Session with no plan adds no band at all — the view is the whole panel then.
		 *
		 * The view is looked up per render rather than captured when the door was
		 * registered, because the registration behind it can be replaced under a live
		 * page (a plugin update). A render that finds none is the frame before the
		 * door comes down, so it draws nothing rather than a panel of its own.
		 * @param slots - the shell's slot service.
		 * @returns the occupant.
		 */
		function fleetPanel(slots) {
			return function FleetPanel(props) {
				const view = fleetView(slots)
				if (view === null) return null
				const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined
				return jsxs('div', {
					className: FLEET_PANEL_CLASS,
					children: [
						jsx(FleetGraph, { key: 'graph', sessionId }),
						jsx('div', {
							key: 'view',
							className: `${FLEET_PANEL_CLASS}-body`,
							children: jsx(view, props),
						}),
					],
				})
			}
		}

		/**
		 * Close every Fleet panel standing open.
		 *
		 * A door taken away while its panel is on screen would leave the shell a tab
		 * with no type to dispatch to — the pane keeps its chip and loses its body —
		 * so the panel goes when the door does, through the same navigation face the
		 * column's own controls use.
		 * @param sidebarRight - the navigation controller, when the column has one.
		 */
		function fleetCloseTabs(sidebarRight) {
			const open = sidebarRight?.openTabs?.getSnapshot?.()
			if (!Array.isArray(open)) return
			for (const tab of open) {
				if (tab?.kind !== FLEET_KIND || typeof tab.tabId !== 'string') continue
				try {
					sidebarRight.close?.(tab.tabId)
				} catch {
					// The tab was already gone; there is nothing left to close.
				}
			}
		}

		/**
		 * The door as it stands: the services the column answered with, and the
		 * registrations the shell is holding while the door is open.
		 */
		const fleet = {
			services: null,
			standing: null,
		}

		/**
		 * Stand the door up, or take it down, whichever the column and the knob ask
		 * for now. Idempotent, because it runs on every change of the slot's
		 * registrations and of the knobs, and the answer is usually the one already
		 * standing.
		 */
		function fleetReconcile() {
			const services = fleet.services
			if (services === null) return
			const wanted = TUNING.fleetEnabled === 1 && fleetView(services.slots) !== null
			if (!wanted) {
				fleet.standing?.()
				fleet.standing = null
				fleetCloseTabs(services.sidebarRight)
				return
			}
			if (fleet.standing === null) fleet.standing = fleetDoor(services.slots, services.tabs)
		}

		/**
		 * Register the door: the page type with its guide entry, and the body the
		 * pane dispatches that type to.
		 *
		 * The type is what the guide is built from, so a column that cannot take it —
		 * an id another bundle already holds — gets no door at all rather than half of
		 * one. The body is claimed through the declaration's own lifetime, because
		 * the pane seat may be declared after this bundle applies and a registration
		 * into an undeclared slot is refused.
		 * @param slots - the shell's slot service.
		 * @param tabs - the right column's tab-type registry.
		 * @returns the disposer that takes both back.
		 */
		function fleetDoor(slots, tabs) {
			const copy = () => pick(FLEET_COPY, FORM_LANGUAGE)
			const standing = []
			try {
				standing.push(tabs.register({
					id: FLEET_TYPE,
					kind: FLEET_KIND,
					title: () => copy().title,
					guide: [{
						id: 'fleet',
						order: FLEET_GUIDE_ORDER,
						title: () => copy().title,
						description: () => copy().description,
						icon: FleetGlyph,
					}],
				}))
			} catch {
				return () => {}
			}
			standing.push(slots.inject?.('sidebar.right.pane.tab', () => slots.register(
				{ name: 'sidebar.right.pane.tab', key: FLEET_TYPE },
				fleetPanel(slots),
			)))
			return () => { for (const undo of standing.splice(0)) undo?.() }
		}

		/**
		 * Hold the door open for exactly as long as the column can fill it.
		 *
		 * The Fleet view comes and goes with the plugin's own settings and life, so
		 * the door follows the slot's registrations rather than being decided once at
		 * load; the knob is watched the same way, and read again on every
		 * reconciliation so a value that arrives with the settings projection is the
		 * one the door stands on.
		 * @param ctx - client root context.
		 * @returns the disposer dropping the watch and whatever is standing.
		 */
		function installFleetDoor(ctx) {
			ctx.inject(['slots', 'sidebarRightTabs', 'sidebarRight'], (scoped) => {
				const slots = scoped.get('slots')
				const tabs = scoped.get('sidebarRightTabs')
				if (slots == null || tabs == null || typeof tabs.register !== 'function') return
				fleet.services = { slots, tabs, sidebarRight: scoped.get('sidebarRight') }
				const stop = slots.subscribe?.(FLEET_SLOT, fleetReconcile)
				fleetReconcile()
				return () => {
					stop?.()
					fleet.standing?.()
					fleet.standing = null
					fleet.services = null
				}
			})
			watchTuning(ctx, fleetReconcile)
			return () => {
				fleet.standing?.()
				fleet.standing = null
				fleet.services = null
			}
		}

		/**
		 * The Fleet door: the plugin's own Fleet view, standing in the right column
		 * beside the context dashboard, opened from the guide as Files, Context, the
		 * terminal and the browser are.
		 */
		feature({
			id: 'fleet-door',
			effects: [{ label: 'purifier: fleet door', build: installFleetDoor }],
		})
