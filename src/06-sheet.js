		/* ------------------------------------------------------------- the sheet */

		/**
		 * The stylesheet, as the fragments under `src/55-sheet/` write it: one file
		 * per thing the sheet dresses, in the order their rules stand. Class names
		 * are CSS Module output (`<hash>_<localName>`), so every selector matches on
		 * the stable local-name suffix; each suffix is checked against the installed
		 * UI bundles by verify.mjs, and each fragment's own comment says what its
		 * rules are for.
		 */
		const SHEETS = []

		/**
		 * Contribute one fragment of the stylesheet.
		 * @param fragment - a function returning the text rather than the text
		 * itself: the sheet interpolates the live knobs, and `installStylesheet`
		 * re-reads every fragment when one of them moves.
		 */
		function sheet(fragment) {
			SHEETS.push(fragment)
		}

		/**
		 * The whole stylesheet: every fragment, in the order it was contributed.
		 * @returns the CSS the one style tag carries.
		 */
		function stylesheet() {
			return SHEETS.map(fragment => fragment()).join('')
		}

		/**
		 * The sheet installs like any other feature — it is one effect, and the
		 * installer lives with the write path it shares the tag with.
		 */
		feature({
			id: 'sheet',
			effects: [{ label: 'purifier: stylesheet', build: installStylesheet }],
		})

