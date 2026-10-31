		/* ---------------------------------- the settings page's own row mark */

		/**
		 * The Settings panel draws one glyph per section of its navigation out of
		 * a table of ids of its own — account, models, plugins, the agent presets,
		 * the archive — and one gear for every id that table has never heard of.
		 * This bundle's seat is one of those: a page beside the shipped ones, in a
		 * row that says "Purifier" under the same gear the General page wears.
		 *
		 * There is no hook to hang a mark on. The panel builds its rows out of the
		 * `{ id, order, label }` of each registration — every other option is
		 * dropped before the navigation sees it — picks the glyph by id inside a
		 * function this bundle cannot reach, and draws a cell that carries no id
		 * of its own for a rule to name. So the mark is drawn the way the preset
		 * marks are: the row is found by what it says, the shell's own glyph is
		 * stood aside with an attribute rather than removed — React owns it and
		 * renders it again on the next pass — and the drawing is an `img` in the
		 * box that glyph had.
		 *
		 * The drawing is the package's own mark, `icon.svg`. It is what the
		 * shell's plugin inventory already shows for this bundle on the Plugins
		 * page and in the Installed list, so the row says which plugin it belongs
		 * to in the words the rest of the app says it with; `mark-table.mjs`
		 * writes the literal from the file, and `verify.mjs` holds it to it
		 * character for character.
		 */

		/** The class the drawn mark wears; its rules live in the sheet. */
		const SETTINGS_MARK_CLASS = `${SETTINGS_PAGE_CLASS}-mark`

		/**
		 * The attribute that names the drawing, and the one that stands the shell's
		 * glyph aside — two rather than one, for the reason the mode marks keep
		 * two: a pass looking for its own drawing must never find the shell's glyph
		 * and take it out of the tree.
		 */
		const SETTINGS_MARK_ATTRIBUTE = 'data-purifier-settings-mark'
		const SETTINGS_MARK_OFF = 'data-purifier-settings-glyph-off'

		/**
		 * One row of the panel's navigation, whichever section it stands for. The
		 * local name is `settings-general`'s alone among the installed bundles,
		 * which `verify.mjs` checks — a page that reached for a shared name would
		 * be a page marking some other list's rows.
		 */
		const SETTINGS_NAV_CELL = "[class*='_navCell']"

		/** How long a pass waits for a document that is merely busy. */
		const SETTINGS_MARK_SETTLE_MS = 120

		/**
		 * The package's own mark, as `mark-table.mjs` writes it from `icon.svg`.
		 * `verify.mjs` compares this literal with that file, so a redrawn mark is
		 * `npm run marks` and a build rather than an edit here.
		 */
		const SETTINGS_MARK_ICON = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Purifier icon</title>
  <desc id="desc">Six petals around a ringed core: the fan that draws the air in, and the core it turns on.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>

  <path d="M89.16 53.20A63.75 63.75 0 0 1 166.84 53.20A63.75 63.75 0 0 1 89.16 53.20Z" fill="none" stroke="#F1F5F2" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M173.36 56.96A63.75 63.75 0 0 1 212.20 124.24A63.75 63.75 0 0 1 173.36 56.96Z" fill="none" stroke="#F1F5F2" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M212.20 131.76A63.75 63.75 0 0 1 173.36 199.04A63.75 63.75 0 0 1 212.20 131.76Z" fill="none" stroke="#F1F5F2" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M166.84 202.80A63.75 63.75 0 0 1 89.16 202.80A63.75 63.75 0 0 1 166.84 202.80Z" fill="none" stroke="#F1F5F2" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M82.64 199.04A63.75 63.75 0 0 1 43.80 131.76A63.75 63.75 0 0 1 82.64 199.04Z" fill="none" stroke="#F1F5F2" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M43.80 124.24A63.75 63.75 0 0 1 82.64 56.96A63.75 63.75 0 0 1 43.80 124.24Z" fill="none" stroke="#F1F5F2" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"/>
  <circle cx="128" cy="128" r="14.96" fill="none" stroke="#F1F5F2" stroke-width="6.5"/>
  <circle cx="128" cy="128" r="24.64" fill="none" stroke="#F1F5F2" stroke-width="6.5"/>
</svg>`

		/** The mark this pass drew into a cell, if it is still there. */
		function settingsDrawnMark(cell) {
			for (const child of cell.children) {
				if (String(child.tagName).toLowerCase() !== 'img') continue
				if (typeof child.hasAttribute === 'function' && child.hasAttribute(SETTINGS_MARK_ATTRIBUTE)) return child
			}
			return null
		}

		/** The shell's own glyph in a cell, if the shell rendered it. */
		function settingsShellGlyph(cell) {
			for (const child of cell.children) {
				if (String(child.tagName).toLowerCase() === 'svg') return child
			}
			return null
		}

		/**
		 * Give one navigation cell this bundle's mark, or take a stale one back out
		 * and hand the cell its glyph again.
		 *
		 * The cell is asked what it says rather than what it is: the label is the
		 * only thing this bundle's seat carries into that list, and it is read in
		 * both of the readings the seat answers to, so a language the row was drawn
		 * in is not a language the mark falls off in.
		 * @param cell - one cell of the panel's navigation.
		 * @param names - the labels this bundle's row answers to.
		 * @param source - the mark, as the data URL an `img` takes.
		 */
		function paintSettingsMark(cell, names, source) {
			const said = typeof cell.textContent === 'string' ? cell.textContent.trim() : ''
			const drawn = settingsDrawnMark(cell)
			const glyph = settingsShellGlyph(cell)
			if (!names.has(said)) {
				if (drawn === null) return
				drawn.remove()
				if (glyph !== null) glyph.removeAttribute(SETTINGS_MARK_OFF)
				return
			}
			if (drawn !== null) return
			const image = document.createElement('img')
			image.setAttribute(SETTINGS_MARK_ATTRIBUTE, SETTINGS_PAGE_ID)
			image.className = SETTINGS_MARK_CLASS
			image.src = source
			image.alt = ''
			image.setAttribute('aria-hidden', 'true')
			// Before the shell's own glyph rather than after it, so the mark takes
			// the leading slot the navigation's icons stand in and the name follows
			// it; a cell drawn without a glyph falls back to its own front.
			cell.insertBefore(image, glyph ?? cell.firstChild)
			if (glyph !== null) glyph.setAttribute(SETTINGS_MARK_OFF, '')
		}

		/**
		 * Install the mark: one pass now, then a pass whenever the document moves —
		 * at once when what arrived holds a navigation cell, because the panel is
		 * built in one commit and a row that wore the gear for a tenth of a second
		 * before its own mark landed would be a flash on every open.
		 *
		 * The watcher reads child lists only. A mark belongs to a row for as long
		 * as the row is ours, so a label that React rewrites in place is not a
		 * reason to look again — and the pages this bundle lives beside stream
		 * characters into their own text nodes by the thousand.
		 * @param ctx - client root context.
		 */
		function installSettingsMark(ctx) {
			ctx.effect(() => {
				if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return () => {}
				const root = document.documentElement ?? document.body ?? null
				const names = new Set([SETTINGS_PAGE_COPY.en.nav, SETTINGS_PAGE_COPY.zh.nav])
				// The same helper the mode marks build their drawings with: the file
				// travels as text rather than as base64, so it stays legible.
				const source = svgSource(SETTINGS_MARK_ICON)
				let observer = null
				let settle = null

				/** One pass over every navigation row the panel has drawn. */
				const sweep = () => {
					for (const cell of document.querySelectorAll(SETTINGS_NAV_CELL)) paintSettingsMark(cell, names, source)
				}

				/** Whether a node that just arrived is, or holds, a navigation row. */
				const carriesRow = (node) => {
					if (node === null || typeof node !== 'object') return false
					if (typeof node.matches === 'function' && node.matches(SETTINGS_NAV_CELL)) return true
					return typeof node.querySelector === 'function' && node.querySelector(SETTINGS_NAV_CELL) !== null
				}

				/** Stop watching; a pass already scheduled is cancelled. */
				const standDown = () => {
					if (observer !== null) {
						observer.disconnect()
						observer = null
					}
					if (settle !== null) {
						window.clearTimeout(settle)
						settle = null
					}
				}

				/** Take every mark back out and give the rows their glyphs. */
				const withdraw = () => {
					for (const cell of document.querySelectorAll(SETTINGS_NAV_CELL)) {
						const drawn = settingsDrawnMark(cell)
						if (drawn !== null) drawn.remove()
						const glyph = settingsShellGlyph(cell)
						if (glyph !== null) glyph.removeAttribute(SETTINGS_MARK_OFF)
					}
				}

				/** Watch the document for the panel the shell mounts later. */
				const watch = () => {
					if (observer !== null || root === null || typeof MutationObserver !== 'function') return
					observer = new MutationObserver((records) => {
						for (const record of records) {
							for (const node of record.addedNodes ?? []) {
								if (!carriesRow(node)) continue
								sweep()
								return
							}
						}
						if (settle !== null) return
						settle = window.setTimeout(() => {
							settle = null
							sweep()
						}, SETTINGS_MARK_SETTLE_MS)
					})
					observer.observe(root, { childList: true, subtree: true })
				}

				sweep()
				watch()
				return () => {
					standDown()
					withdraw()
				}
			}, 'purifier: settings mark')
		}

		/**
		 * The mark owns no service of its own: the panel is the shell's, drawn when
		 * a reader opens it, which is why this is a watcher rather than a slot.
		 */
		feature({ id: 'settings-mark', setup: installSettingsMark })
