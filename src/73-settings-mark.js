		/* ---------------------------------- the settings page's own row mark */

		/**
		 * The Settings panel draws one glyph per section of its navigation out of
		 * a table of ids of its own — account, models, plugins, the agent presets,
		 * the archive — and one gear for every id that table has never heard of.
		 * This bundle's seat is one of those: a page beside the shipped ones, in a
		 * row that says "Purifier" under the same gear the General page wears.
		 *
		 * The 0.2.2 shell grew a `settings.section.icon` seat, and this bundle now
		 * takes it: the mark is a registration on that seat, so the shell draws it
		 * in the row's own glyph box, through React, with no pass of ours looking
		 * for anything by what it says. The row therefore keeps a pass for the
		 * shells this bundle still supports that predate the seat — a shell without
		 * it never runs the injection, so the registration is simply never made —
		 * and that pass stands down on any cell the seat has already painted.
		 *
		 * On the older shells the row keeps the pass that finds it by what it says:
		 * the shell's own glyph is stood aside with an attribute rather than
		 * removed — React owns it and renders it again on the next pass — and the
		 * mark takes the box that glyph had.
		 *
		 * The mark is the package's six petals and ringed core, redrawn for the
		 * navigation rather than copied from `icon.svg` whole. The package file
		 * is an app tile: a filled square that reads at 16px as a different kind of
		 * object beside the shell's line glyphs. The navigation version is a mask
		 * painted in `currentColor`, with the same 16px box and the shell's stroke
		 * weight, so it follows both themes and sits in the same visual row as the
		 * account, gear and plugin glyphs. `settings-nav.svg` is the drawing's home;
		 * `mark-table.mjs` writes the literal from it, and `verify.mjs` holds it to
		 * it character for character.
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
		 * The navigation glyph, as `mark-table.mjs` writes it from
		 * `settings-nav.svg`. It is a mask: transparent ground, white strokes, and
		 * the geometry the sheet paints with `currentColor`.
		 */
		const SETTINGS_NAV_ICON = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <g fill="none" stroke="#FFFFFF" stroke-width="18" stroke-linejoin="round" stroke-linecap="round" transform="translate(128 128) scale(1.12) translate(-128 -128)">

  <path d="M89.16 53.20A63.75 63.75 0 0 1 166.84 53.20A63.75 63.75 0 0 1 89.16 53.20Z"/>
  <path d="M173.36 56.96A63.75 63.75 0 0 1 212.20 124.24A63.75 63.75 0 0 1 173.36 56.96Z"/>
  <path d="M212.20 131.76A63.75 63.75 0 0 1 173.36 199.04A63.75 63.75 0 0 1 212.20 131.76Z"/>
  <path d="M166.84 202.80A63.75 63.75 0 0 1 89.16 202.80A63.75 63.75 0 0 1 166.84 202.80Z"/>
  <path d="M82.64 199.04A63.75 63.75 0 0 1 43.80 131.76A63.75 63.75 0 0 1 82.64 199.04Z"/>
  <path d="M43.80 124.24A63.75 63.75 0 0 1 82.64 56.96A63.75 63.75 0 0 1 43.80 124.24Z"/>
  <circle cx="128" cy="128" r="20"/>
  </g>
</svg>`


		/**
		 * The mask, as the data URL both painters hand the browser. Built once:
		 * the drawing is a constant, the encoder is not, and a seat that renders on
		 * every settings open should not re-encode it each time.
		 * @returns the drawing as a data URL.
		 */
		let settingsNavSourceValue = null
		function settingsNavSource() {
			if (settingsNavSourceValue === null) settingsNavSourceValue = svgSource(SETTINGS_NAV_ICON)
			return settingsNavSourceValue
		}

		/**
		 * The mark, as the shell's `settings.section.icon` seat renders it.
		 *
		 * This is the same drawing the older shells get from the pass below, in
		 * the same box: the shell asks the seat for a glyph of a given size and
		 * renders what comes back inside the row's own `<span class="…_navIcon">`,
		 * so the element, its class, and the attribute that names the drawing are
		 * the pass's own — one drawing, two ways of arriving at it.
		 *
		 * The row's ink is `currentColor`, and the mark is painted rather than
		 * tinted: an alpha-only mask filled with whatever colour the row is drawn
		 * in, which is what keeps it beside the account and gear glyphs in either
		 * theme. `aria-hidden` because the row's own label already says what the
		 * seat is; the mark is decoration, not a second name for the page.
		 * @param props - the seat's owner props: the box the shell asked for, and
		 * whether this row is the open one.
		 * @returns the mark.
		 */
		function SettingsNavIcon(props) {
			const box = Number.isFinite(props?.size) ? props.size : 16
			const source = settingsNavSource()
			return jsx('span', {
				className: SETTINGS_MARK_CLASS,
				[SETTINGS_MARK_ATTRIBUTE]: SETTINGS_PAGE_ID,
				'aria-hidden': 'true',
				role: 'presentation',
				style: {
					backgroundColor: 'currentColor',
					WebkitMaskImage: `url("${source}")`,
					maskImage: `url("${source}")`,
					width: `${box}px`,
					height: `${box}px`,
					WebkitMaskSize: `${box}px ${box}px`,
					maskSize: `${box}px ${box}px`,
				},
			})
		}

		/**
		 * The mark a seat registration painted into a cell, if one is there.
		 *
		 * It sits INSIDE the shell's glyph box rather than beside it — that box is
		 * what the seat renders into — which is why the pass has to tell the two
		 * apart before it does anything: on a seat-painted cell the box is the
		 * mark's parent, so standing the box aside would hide the mark the shell
		 * just drew. Only the pass's own mark is a direct child of the cell.
		 * @param cell - one cell of the panel's navigation.
		 * @returns the seated mark, or null when the shell has no seat here.
		 */
		function settingsSeatedMark(cell) {
			if (typeof cell.querySelector !== 'function') return null
			const mark = cell.querySelector(`[${SETTINGS_MARK_ATTRIBUTE}]`)
			return mark !== null && mark.parentElement !== cell ? mark : null
		}

		/** The mark this pass drew into a cell, if it is still there. */
		function settingsDrawnMark(cell) {
			for (const child of cell.children) {
				if (typeof child.hasAttribute === 'function' && child.hasAttribute(SETTINGS_MARK_ATTRIBUTE)) return child
			}
			return null
		}

		/**
		 * The box the shell put its glyph in, if it rendered one.
		 *
		 * The shell this bundle first drew against put the `<svg>` directly in the
		 * cell. The 0.2.2 shell added a `settings.section.icon` seat and wrapped the
		 * fallback in a `<span class="..._navIcon">`; looking only for a direct
		 * `<svg>` therefore missed the wrapper every time and left the gear standing
		 * beside the mark. Both shapes answer here, and the same attribute stands
		 * either one aside.
		 * @param cell - one cell of the panel's navigation.
		 * @returns the direct child that owns the glyph's box.
		 */
		function settingsShellGlyph(cell) {
			for (const child of cell.children) {
				const tag = String(child.tagName).toLowerCase()
				if (tag === 'svg') return child
				if (tag === 'span' && String(child.className).includes('_navIcon')) return child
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
		 * @param source - the mask, as a data URL.
		 */
		function paintSettingsMark(cell, names, source) {
			const said = typeof cell.textContent === 'string' ? cell.textContent.trim() : ''
			// The seat drew this row's icon already, into the shell's own box. There is
			// nothing to paint, and — because that box is the mark's parent — nothing
			// that may be stood aside either.
			if (settingsSeatedMark(cell) !== null) return
			const drawn = settingsDrawnMark(cell)
			const glyph = settingsShellGlyph(cell)
			if (!names.has(said)) {
				if (drawn !== null) drawn.remove()
				if (glyph !== null) glyph.removeAttribute(SETTINGS_MARK_OFF)
				return
			}
			// React may replace the glyph (or the span around it) on a later pass while
			// leaving this pass's mark in place. The mark is still right, but the new
			// box has to be stood aside again; returning on the mark alone would leave
			// the shell's gear visible beside it.
			if (drawn !== null) {
				if (glyph !== null) glyph.setAttribute(SETTINGS_MARK_OFF, '')
				return
			}
			const mark = document.createElement('span')
			mark.setAttribute(SETTINGS_MARK_ATTRIBUTE, SETTINGS_PAGE_ID)
			mark.className = SETTINGS_MARK_CLASS
			mark.setAttribute('aria-hidden', 'true')
			mark.setAttribute('role', 'presentation')
			// The drawing is alpha-only, so it is painted with the row's own ink
			// rather than a colour of its own — the same `currentColor` every other
			// glyph in this navigation uses, in either theme.
			mark.style.backgroundColor = 'currentColor'
			mark.style.webkitMaskImage = `url("${source}")`
			mark.style.maskImage = `url("${source}")`
			// Before the shell's own glyph box rather than after it, so the mark takes
			// the leading slot the navigation's icons stand in and the name follows
			// it; a cell drawn without a glyph falls back to its own front.
			cell.insertBefore(mark, glyph ?? cell.firstChild)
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
				const source = settingsNavSource()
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
		 * a reader opens it, which is why the older-shell path is a watcher rather
		 * than a slot. The seat is the other half: where the shell has one, the
		 * row's icon is a registration like any other, and a shell that has never
		 * heard of `settings.section.icon` simply never runs the injection, leaving
		 * the watcher to paint the row as it always has.
		 */
		feature({
			id: 'settings-mark',
			slots: [{
				name: 'settings.section.icon',
				options: {
					name: 'settings.section.icon',
					id: SETTINGS_PAGE_ID,
					order: SETTINGS_PAGE_ORDER,
				},
				occupant: SettingsNavIcon,
			}],
			setup: installSettingsMark,
		})
