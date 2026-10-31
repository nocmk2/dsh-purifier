		/* ------------------------------------------------------ the fleet graph */

		/**
		 * The plan a purifier core run executes, as a graph, at the top of the
		 * Fleet panel.
		 *
		 * The Fleet view is `dsh-context`'s: it draws the agent family — this
		 * agent and its subagent Sessions — and a terran run's work is not in that
		 * family. The engine starts each node as a fresh child of the workflow
		 * seam, not as a subagent Session, so the family a terran Session can see
		 * is one agent while the run itself is a graph of five. The panel reads
		 * the same board the head's core control reads (`lib/core/board.js`), and
		 * draws what that family cannot: the nodes, their dependency edges, and
		 * where each one stands.
		 *
		 * It is a band above the plugin's view rather than a second page, so the
		 * two structures sit in one panel: the run's graph on top, the agent
		 * family below. A Session that never declared a plan draws nothing here,
		 * which is every Session that never asked the core for one.
		 */

		/** Presentation hooks for the graph; see the sheet. */
		const FLEET_GRAPH_CLASS = 'dsh-purifier-graph'

		/** The width the graph is laid out in, in pixels; the panel scrolls it when narrower. */
		const FLEET_GRAPH_WIDTH = 400

		/** The side gutter an edge spanning more than one row runs down, out of the chips' way. */
		const FLEET_GRAPH_GUTTER = 20

		/** How far an edge leaves a chip before it turns, and the gap between two lanes. */
		const FLEET_GRAPH_LEAD = 8
		const FLEET_GRAPH_LANE = 5

		/** One node chip's height, and the gap between two waves. */
		const FLEET_GRAPH_NODE_H = 26
		const FLEET_GRAPH_ROW_GAP = 26

		/** The gap between two chips of one wave. */
		const FLEET_GRAPH_GAP_X = 8

		/** The narrowest and widest a chip may be, so an id stays readable. */
		const FLEET_GRAPH_NODE_MIN = 52
		const FLEET_GRAPH_NODE_MAX = 96

		/** What the band calls itself, in the reader's language. */
		const FLEET_GRAPH_COPY = {
			en: {
				title: 'core graph',
				open: 'Collapse the graph',
				closed: 'Expand the graph',
			},
			zh: {
				title: '核心图',
				open: '收起图',
				closed: '展开图',
			},
		}

		/**
		 * Lay a plan out as waves: one row per dependency depth, each chip over the
		 * mean of its parents, and an edge from a parent's foot to its child's
		 * head. Positions are in the stage's own pixels, because the stage is what
		 * the edges are drawn against and a percentage would make the stroke width
		 * depend on the panel.
		 * @param board - the plan as the host posted it.
		 * @returns the chips, the edges, and the stage they fit in.
		 */
		function fleetGraphLayout(board) {
			const nodes = (Array.isArray(board.nodes) ? board.nodes : []).filter(node =>
				node !== null && typeof node === 'object' && typeof node.id === 'string' && node.id !== '')
			// A plan's waves are the depths its nodes report. Bundle them by depth
			// rather than by array index: a malformed wave is never allowed to turn
			// into a sparse array the filter then walks, and a depth with no nodes
			// (which a plan should never publish) simply has no row.
			const levels = new Map()
			for (const node of nodes) {
				const depth = Number.isFinite(node.wave) && node.wave >= 0 ? Math.trunc(node.wave) : 0
				const row = levels.get(depth)
				if (row === undefined) levels.set(depth, [node])
				else row.push(node)
			}
			const rows = [...levels.entries()].sort((left, right) => left[0] - right[0]).map(entry => entry[1])
			const columns = Math.max(1, ...rows.map(row => row.length))
			const chipWidth = Math.max(
				FLEET_GRAPH_NODE_MIN,
				Math.min(FLEET_GRAPH_NODE_MAX, Math.floor((FLEET_GRAPH_WIDTH - (columns - 1) * FLEET_GRAPH_GAP_X) / columns)),
			)
			const contentWidth = Math.max(FLEET_GRAPH_WIDTH, columns * chipWidth + (columns - 1) * FLEET_GRAPH_GAP_X)
			const width = contentWidth + FLEET_GRAPH_GUTTER * 2
			const height = rows.length === 0
				? 0
				: rows.length * FLEET_GRAPH_NODE_H + (rows.length - 1) * FLEET_GRAPH_ROW_GAP
			const placed = new Map()
			const chips = []
			const minCenter = FLEET_GRAPH_GUTTER + chipWidth / 2
			const maxCenter = width - FLEET_GRAPH_GUTTER - chipWidth / 2
			rows.forEach((row, level) => {
				const rowWidth = row.length * chipWidth + (row.length - 1) * FLEET_GRAPH_GAP_X
				const rowLeft = FLEET_GRAPH_GUTTER + (contentWidth - rowWidth) / 2
				const top = level * (FLEET_GRAPH_NODE_H + FLEET_GRAPH_ROW_GAP)
				// A node sits over what it depends on, not at whatever index its row
				// happens to give it: a bar of three roots and a join of two of them
				// reads as a bar and a join only if the join is under the two. The
				// desired centre is the mean of the parents' centres; a node with no
				// parents keeps the row's own even spacing.
				const centers = row.map((node, at) => {
					const parents = (Array.isArray(node.dependsOn) ? node.dependsOn : [])
						.map(id => placed.get(id))
						.filter(parent => parent !== undefined)
					if (parents.length === 0) return rowLeft + at * (chipWidth + FLEET_GRAPH_GAP_X) + chipWidth / 2
					let sum = 0
					for (const parent of parents) sum += parent.x + parent.width / 2
					return sum / parents.length
				})
				// Keep the plan's order and the chips apart: a forward pass enforces the
				// minimum pitch, an overflow is taken off the whole row, and a backward
				// pass keeps the last chip from being pushed back out of the stage.
				for (let at = 1; at < centers.length; at++) {
					centers[at] = Math.max(centers[at], centers[at - 1] + chipWidth + FLEET_GRAPH_GAP_X)
				}
				const overflow = centers.length === 0 ? 0 : centers[centers.length - 1] - maxCenter
				if (overflow > 0) for (let at = 0; at < centers.length; at++) centers[at] -= overflow
				for (let at = centers.length - 2; at >= 0; at--) {
					centers[at] = Math.min(centers[at], centers[at + 1] - chipWidth - FLEET_GRAPH_GAP_X)
				}
				if (centers.length > 0 && centers[0] < minCenter) {
					const push = minCenter - centers[0]
					for (let at = 0; at < centers.length; at++) centers[at] += push
				}
				row.forEach((node, at) => {
					const chip = { node, x: centers[at] - chipWidth / 2, y: top, width: chipWidth, height: FLEET_GRAPH_NODE_H }
					placed.set(node.id, chip)
					chips.push(chip)
				})
			})
			const edges = []
			// A direct bezier between two rows is the shape an adjacency deserves. An
			// edge that spans a row in between would run under that row's chips and
			// disappear behind them, so it leaves the row, runs down a lane in the side
			// gutter, and comes back in above its child: visible at any depth, at the
			// cost of a right angle. Three lanes a side; a fourth edge reuses one.
			const lanes = { left: 0, right: 0 }
			for (const chip of chips) {
				const dependsOn = Array.isArray(chip.node.dependsOn) ? chip.node.dependsOn : []
				for (const id of dependsOn) {
					const parent = placed.get(id)
					if (parent === undefined) continue
					const x1 = parent.x + parent.width / 2
					const y1 = parent.y + parent.height
					const x2 = chip.x + chip.width / 2
					const y2 = chip.y
					// A direct bezier is the shape an adjacency deserves. It is only
					// wrong when it would pass through a chip in a row between the two,
					// where the chip's own fill hides it; then the edge leaves the row,
					// runs down a lane in the side gutter, and comes back in above its
					// child. Three lanes a side; a fourth edge reuses one.
					const bend = Math.max(10, (y2 - y1) / 2)
					const blocked = chips.some((other) => {
						if (other === parent || other === chip) return false
						if (other.y <= y1 || other.y + other.height >= y2) return false
						for (let step = 1; step < 20; step++) {
							const t = step / 20
							const it = 1 - t
							const x = it * it * it * x1 + 3 * it * it * t * x1 + 3 * it * t * t * x2 + t * t * t * x2
							const y = it * it * it * y1 + 3 * it * it * t * (y1 + bend) + 3 * it * t * t * (y2 - bend) + t * t * t * y2
							if (x >= other.x - 2 && x <= other.x + other.width + 2 && y >= other.y && y <= other.y + other.height) return true
						}
						return false
					})
					let path
					if (blocked) {
						const side = x2 < width / 2 ? 'left' : 'right'
						const lane = lanes[side]++
						const offset = FLEET_GRAPH_LANE + (lane % 3) * FLEET_GRAPH_LANE
						const x = side === 'left' ? offset : width - offset
						path = `M ${x1} ${y1} L ${x1} ${y1 + FLEET_GRAPH_LEAD} L ${x} ${y1 + FLEET_GRAPH_LEAD} L ${x} ${y2 - FLEET_GRAPH_LEAD} L ${x2} ${y2 - FLEET_GRAPH_LEAD} L ${x2} ${y2}`
					} else {
						path = `M ${x1} ${y1} C ${x1} ${y1 + bend}, ${x2} ${y2 - bend}, ${x2} ${y2}`
					}
					edges.push({
						from: id,
						to: chip.node.id,
						state: parent.node.state,
						live: chip.node.state === 'running',
						d: path,
					})
				}
			}
			return { chips, edges, width, height }
		}

		/**
		 * One node chip: its state dot, its id, and the attempts a repair took.
		 * The whole goal and any finding ride in the native title, because a chip
		 * is one word wide in a narrow column and the reader can still ask.
		 * @param chip - the placed node.
		 * @returns the chip.
		 */
		function fleetGraphNode(chip) {
			const node = chip.node
			const summary = typeof node.summary === 'string' && node.summary !== '' ? node.summary : ''
			const goal = typeof node.goal === 'string' ? node.goal : ''
			const detail = summary !== '' ? summary : goal
			const attempts = Number.isFinite(node.attempts) && node.attempts > 1 ? `×${node.attempts}` : null
			return jsxs('div', {
				key: node.id,
				className: `${FLEET_GRAPH_CLASS}-node`,
				'data-state': node.state,
				title: detail === '' ? `${node.id} · ${node.state}` : `${node.id} · ${node.state} — ${detail}`,
				style: {
					left: `${chip.x}px`,
					top: `${chip.y}px`,
					width: `${chip.width}px`,
					height: `${chip.height}px`,
				},
				children: [
					jsx('span', { key: 'dot', className: `${FLEET_GRAPH_CLASS}-dot`, 'aria-hidden': 'true' }),
					jsx('span', { key: 'id', className: `${FLEET_GRAPH_CLASS}-id`, children: node.id }),
					attempts === null ? null : jsx('span', { key: 'attempts', className: `${FLEET_GRAPH_CLASS}-attempts`, children: attempts }),
				],
			})
		}

		/**
		 * The one edge shape in the graph: down from the parent's foot, into the
		 * child's head, with the curvature growing with the drop and clamped so a
		 * short edge is still a curve rather than a diagonal.
		 * @param edge - one placed edge.
		 * @returns the path.
		 */
		function fleetGraphEdge(edge) {
			return jsx('path', {
				key: `${edge.from}->${edge.to}`,
				className: `${FLEET_GRAPH_CLASS}-link`,
				d: edge.d,
				'data-state': edge.state,
				'data-live': edge.live ? 'true' : 'false',
			})
		}

		/**
		 * The band: the run's mode, where it is and how far, the objective, and the
		 * graph itself. It asks the host for its own Session's plan and follows it
		 * the way the head's core control does — once when it mounts, again when
		 * the Session starts or stops running, and every poll while work is out —
		 * through the same seat ledger, so the two surfaces cannot disagree about
		 * when to ask.
		 * @param props - the panel's session share.
		 * @returns the band, or null when the Session has no plan.
		 */
		function FleetGraph(props) {
			const sessionId = typeof props?.sessionId === 'string' && props.sessionId !== '' ? props.sessionId : null
			const [board, setBoard] = useState(null)
			const [open, setOpen] = useState(true)

			useEffect(() => {
				// A panel that moves to another Session must not paint the last one's
				// plan while the new read is out; an empty board is the honest state
				// until the host answers.
				setBoard(null)
				if (sessionId === null || typeof window === 'undefined') return () => {}
				const seat = {
					sessionId,
					set: setBoard,
					timer: 0,
					call: null,
					alive: true,
					running: coreRunning(sessionId),
					// The door is the switch here: the band mounts with the panel and
					// goes with it, so it stays live for exactly as long as it is seen.
					enabled: () => true,
				}
				coreBoard.seats.add(seat)
				corePull(seat)
				return () => {
					seat.alive = false
					coreBoard.seats.delete(seat)
					if (seat.timer !== 0) window.clearTimeout(seat.timer)
					seat.call?.abort()
				}
			}, [sessionId])

			if (board === null || !Array.isArray(board.nodes) || board.nodes.length === 0) return null
			const layout = fleetGraphLayout(board)
			if (layout.chips.length === 0) return null
			const copy = pick(FLEET_GRAPH_COPY, FORM_LANGUAGE)
			const settled = board.nodes.filter(node => CORE_SETTLED.has(node.state)).length
			const objective = typeof board.objective === 'string' ? board.objective.trim() : ''
			const mode = typeof board.mode === 'string' ? board.mode : ''
			return jsxs('section', {
				className: FLEET_GRAPH_CLASS,
				'data-phase': board.phase,
				'data-mode': mode,
				'aria-label': copy.title,
				children: [
					jsxs('div', {
						key: 'head',
						className: `${FLEET_GRAPH_CLASS}-head`,
						children: [
							jsx('span', { key: 'title', className: `${FLEET_GRAPH_CLASS}-title`, children: copy.title }),
							mode === '' ? null : jsx('span', { key: 'mode', className: `${FLEET_GRAPH_CLASS}-mode`, children: mode }),
							jsx('span', {
								key: 'count',
								className: `${FLEET_GRAPH_CLASS}-count`,
								title: `${settled} of ${board.nodes.length} nodes settled`,
								children: `${settled}/${board.nodes.length}`,
							}),
							jsx('span', { key: 'phase', className: `${FLEET_GRAPH_CLASS}-phase`, 'data-phase': board.phase, children: corePhaseText(board) }),
							jsx('button', {
								key: 'toggle',
								type: 'button',
								className: `${FLEET_GRAPH_CLASS}-toggle`,
								'aria-expanded': open ? 'true' : 'false',
								'aria-label': open ? copy.open : copy.closed,
								title: open ? copy.open : copy.closed,
								onClick: () => setOpen(!open),
								children: jsx('span', { className: `${FLEET_GRAPH_CLASS}-chevron`, 'aria-hidden': 'true' }),
							}),
						],
					}),
					objective === '' ? null : jsx('div', {
						key: 'objective',
						className: `${FLEET_GRAPH_CLASS}-objective`,
						title: objective,
						children: objective,
					}),
					open ? jsx('div', {
						key: 'viewport',
						className: `${FLEET_GRAPH_CLASS}-viewport`,
						children: jsxs('div', {
							className: `${FLEET_GRAPH_CLASS}-stage`,
							style: { width: `${layout.width}px`, height: `${layout.height}px` },
							children: [
								layout.edges.length === 0 ? null : jsx('svg', {
									key: 'links',
									className: `${FLEET_GRAPH_CLASS}-links`,
									width: layout.width,
									height: layout.height,
									viewBox: `0 0 ${layout.width} ${layout.height}`,
									'aria-hidden': 'true',
									children: layout.edges.map(edge => fleetGraphEdge(edge)),
								}),
								...layout.chips.map(chip => fleetGraphNode(chip)),
							],
						}),
					}) : null,
				],
			})
		}
