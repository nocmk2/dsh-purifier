		/* --------------------------------------------------------- the view rail */

		/**
		 * Where the Session's view switcher stands, which is the one thing about the
		 * rail the stylesheet cannot decide: CSS carries every variant, and this
		 * attribute is what chooses between them. The shell keeps the tabs in a
		 * second row of the conversation header; the rail stands them on their end
		 * at either edge of the column instead, and the stop that names the shell's
		 * own head writes no attribute at all — so the head the shell draws is what
		 * is left when nothing matches, which is also what an unmount leaves
		 * behind.
		 */
		const VIEW_RAIL_ATTRIBUTE = 'data-purifier-view-rail'
		/** The stage each stop writes, in the order the knob declares them. */
		const VIEW_RAILS = ['head', 'left', 'right']

		/**
		 * The stage the knob asks for. The host clamps what it persists, but this is
		 * a number that arrives through the settings projection, so it is clamped
		 * again here: an unknown stop falls back to the shipped one rather than
		 * leaving the sheet without a stage to match.
		 * @returns 'head', 'left' or 'right'.
		 */
		function viewRailStage() {
			const [min, max] = BOUNDS.viewRail
			const at = Math.round(Math.min(max, Math.max(min, TUNING.viewRail)))
			return VIEW_RAILS[at] ?? VIEW_RAILS[1]
		}

		/**
		 * Write the stage, or take it back for the shell's own head. Idempotent:
		 * the mutation observer the sidebar rail keeps does not watch the document
		 * element, and a knob that has not moved writes the same value.
		 */
		function paintViewRail() {
			const stage = viewRailStage()
			if (stage === VIEW_RAILS[0]) document.documentElement.removeAttribute(VIEW_RAIL_ATTRIBUTE)
			else document.documentElement.setAttribute(VIEW_RAIL_ATTRIBUTE, stage)
		}

		/**
		 * Stand the rail up, or hand the head back to the shell. There is no
		 * listener here: the sheet does the work, and this effect owns the one
		 * attribute that tells it which way.
		 * @param ctx - client root context.
		 * @returns disposer dropping the watch and the attribute.
		 */
		function installViewRail(ctx) {
			if (typeof document === 'undefined' || document.body == null) return () => {}
			paintViewRail()
			watchTuning(ctx, paintViewRail)
			return () => { document.documentElement?.removeAttribute?.(VIEW_RAIL_ATTRIBUTE) }
		}

		feature({
			id: 'view-rail',
			effects: [{ label: 'purifier: view rail', build: installViewRail }],
		})
