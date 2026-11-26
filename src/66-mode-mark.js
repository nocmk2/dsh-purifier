		/* ---------------------------------------------------- the modes, marked */

		/**
		 * The class the drawn mark wears, and the attribute that names the drawing
		 * inside it — `<mode>:<kind>`, so a pass can tell a badge from a glyph and a
		 * mark that is already right from one whose mode moved under it.
		 *
		 * `MARK_OFF_ATTRIBUTE` is the other half: the shell's own generic glyph is
		 * stood aside, never removed, because React owns it and renders it again on
		 * the next pass. It wears its own attribute rather than a value of the
		 * mark's, so a pass looking for its own drawing can never find the shell's
		 * glyph and take it out of the tree.
		 */
		const MARK_CLASS = 'dsh-purifier-mode'
		const MARK_ATTRIBUTE = 'data-purifier-mark'
		const MARK_OFF_ATTRIBUTE = 'data-purifier-glyph-off'

		/**
		 * Every preset the shell shows a name for, with the drawing that stands
		 * beside it.
		 *
		 * A Loader row's icon reaches the Plugins page through its module's
		 * manifest — the manifest at `<specifier>/package.json` and the `icon` path
		 * inside it — so a row wears a mark of its own only by naming a module of
		 * its own. That is how this bundle's three rows do it. It cannot be how the
		 * shell's four do it: their rows name `@deepseek-ai/dsh-agent-preset` in
		 * the web-app layer, and a loader patch may not rename a row, so nothing
		 * outside the shell can hand `preset-standard` a different specifier.
		 *
		 * So the four are drawn here instead. The roster publishes every preset the
		 * shell can start a task under, and every surface that shows one renders
		 * its name: the marks ride those names, in both readings, and the shell's
		 * own four wear their mark for the same reason this bundle's three do.
		 *
		 * The four the shell ships wear the purifier core's brackets around their
		 * own ink, because they speak for the core this bundle is built on. The
		 * three this bundle declares do not. A mode *is* a row in the picker's
		 * menu, and the brand mark on all three of them said less about which one
		 * was chosen than three drawings of their own say, so each mode draws the
		 * menu it appears in: protoss one row, zerg three rows joined by nothing,
		 * terran three rows hanging off one rail — on the tile every mark of this
		 * bundle stands on.
		 *
		 * What separates a drawing's furniture from its ink is a comment,
		 * `<!-- ink -->`, and not a shape: the ink is everything below it.
		 * `mark-table.mjs`, `preset-icons.browser.mjs` and `verify.mjs` all read a
		 * file at that seam, which is what lets one rule serve both families —
		 * the three put their rows directly under the tile, the shell's four put
		 * theirs under the brackets, and neither has to be guessed from geometry.
		 *
		 * `tile` is the whole file — the family tile, the brackets or the rows, and
		 * the ink — and `mark` is the ink alone. A list row has room for a badge;
		 * the chip and the session header have the box the shell's own generic
		 * glyph was drawn in, and the tile at 14px would be mud. `verify.mjs` holds
		 * both strings to `lib/presets/<mode>/icon.svg`, which is the drawing's one
		 * home.
		 *
		 * The three this bundle declares take their names from the copy table
		 * above, so a translation moves in one place. The shell's four are
		 * translated by the shell, from its own dictionary, so both readings are
		 * pinned here — a shell that renames one of them stops showing its mark
		 * rather than showing the wrong one.
		 */
		const MODE_MARKS = [
			{
				id: 'standard',
				names: ['Standard mode', '标准模式'],
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Standard mode</title>
  <desc id="desc">The purifier core brackets around one green hexagon: the whole kit, in its plainest form.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <path d="M97 55 67 73 67 183 97 201" fill="none" stroke="#F1F5F2" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M159 55 189 73 189 183 159 201" fill="none" stroke="#C8D0CD" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <!-- ink -->
  <path d="M128 96 156 112 156 144 128 160 100 144 100 112Z" fill="none" stroke="#4FCF95" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M128 116 142 124 142 140 128 148 114 140 114 124Z" fill="#CFF6E4"/>
</svg>`,
				mark: `<path d="M128 96 156 112 156 144 128 160 100 144 100 112Z" fill="none" stroke="#4FCF95" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M128 116 142 124 142 140 128 148 114 140 114 124Z" fill="#CFF6E4"/>`,
			},
			{
				id: 'ptc',
				names: ['PTC mode', 'PTC 模式'],
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">PTC mode</title>
  <desc id="desc">The purifier core brackets around three cyan bars, each shorter than the last: many calls in, one result out.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <path d="M97 55 67 73 67 183 97 201" fill="none" stroke="#F1F5F2" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M159 55 189 73 189 183 159 201" fill="none" stroke="#C8D0CD" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <!-- ink -->
  <path d="M98 108 158 108" fill="none" stroke="#2FB6CC" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M108 128 148 128" fill="none" stroke="#5FD8E8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M118 148 138 148" fill="none" stroke="#C6F4FB" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
</svg>`,
				mark: `<path d="M98 108 158 108" fill="none" stroke="#2FB6CC" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M108 128 148 128" fill="none" stroke="#5FD8E8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M118 148 138 148" fill="none" stroke="#C6F4FB" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>`,
			},
			{
				id: 'minimal',
				names: ['Minimal mode', '极简模式'],
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Minimal mode</title>
  <desc id="desc">The purifier core brackets around a single small grey shard: the fewest moving parts the core will run with.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <path d="M97 55 67 73 67 183 97 201" fill="none" stroke="#F1F5F2" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M159 55 189 73 189 183 159 201" fill="none" stroke="#C8D0CD" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <!-- ink -->
  <path d="M128 102 150 128 128 154 106 128Z" fill="none" stroke="#9AA8B2" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M128 118 139 128 128 138 117 128Z" fill="#E7EDF2"/>
</svg>`,
				mark: `<path d="M128 102 150 128 128 154 106 128Z" fill="none" stroke="#9AA8B2" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M128 118 139 128 128 138 117 128Z" fill="#E7EDF2"/>`,
			},
			{
				id: 'cordis',
				names: ['Creator mode', '创造模式'],
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Creator mode</title>
  <desc id="desc">The purifier core brackets around a rose plus: one more thing added to the shell, written for it.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <path d="M97 55 67 73 67 183 97 201" fill="none" stroke="#F1F5F2" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M159 55 189 73 189 183 159 201" fill="none" stroke="#C8D0CD" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <!-- ink -->
  <path d="M108 128 148 128" fill="none" stroke="#E469A8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M128 108 128 148" fill="none" stroke="#F3A9CE" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
</svg>`,
				mark: `<path d="M108 128 148 128" fill="none" stroke="#E469A8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M128 108 128 148" fill="none" stroke="#F3A9CE" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>`,
			},
			{
				id: 'protoss',
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Protoss mode</title>
  <desc id="desc">A single amber menu row: the line, one agent and one loop.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <!-- ink -->
  <rect x="58" y="118" width="140" height="20" rx="10" fill="none" stroke="#E0A33C" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="122" width="34" height="12" rx="6" fill="#F6D79A"/>
</svg>`,
				mark: `<rect x="58" y="118" width="140" height="20" rx="10" fill="none" stroke="#E0A33C" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="122" width="34" height="12" rx="6" fill="#F6D79A"/>`,
			},
			{
				id: 'zerg',
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Zerg mode</title>
  <desc id="desc">Three equal violet menu rows joined by nothing: independent workers, fanned out at once.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <!-- ink -->
  <rect x="58" y="62" width="140" height="20" rx="10" fill="none" stroke="#9A7BE0" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="66" width="34" height="12" rx="6" fill="#D7C8F7"/>
  <rect x="58" y="118" width="140" height="20" rx="10" fill="none" stroke="#9A7BE0" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="122" width="34" height="12" rx="6" fill="#D7C8F7"/>
  <rect x="58" y="174" width="140" height="20" rx="10" fill="none" stroke="#9A7BE0" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="178" width="34" height="12" rx="6" fill="#D7C8F7"/>
</svg>`,
				mark: `<rect x="58" y="62" width="140" height="20" rx="10" fill="none" stroke="#9A7BE0" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="66" width="34" height="12" rx="6" fill="#D7C8F7"/>
  <rect x="58" y="118" width="140" height="20" rx="10" fill="none" stroke="#9A7BE0" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="122" width="34" height="12" rx="6" fill="#D7C8F7"/>
  <rect x="58" y="174" width="140" height="20" rx="10" fill="none" stroke="#9A7BE0" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="178" width="34" height="12" rx="6" fill="#D7C8F7"/>`,
			},
			{
				id: 'terran',
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Terran mode</title>
  <desc id="desc">Three blue menu rows hanging off one darker rail: ordered steps, joined by explicit edges.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <!-- ink -->
  <rect x="52" y="56" width="22" height="144" rx="11" fill="#2B3138"/>
  <rect x="84" y="62" width="112" height="20" rx="10" fill="none" stroke="#4E86D8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="107" y="66" width="27" height="12" rx="6" fill="#A8C6F2"/>
  <rect x="84" y="118" width="112" height="20" rx="10" fill="none" stroke="#4E86D8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="107" y="122" width="27" height="12" rx="6" fill="#A8C6F2"/>
  <rect x="84" y="174" width="112" height="20" rx="10" fill="none" stroke="#4E86D8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="107" y="178" width="27" height="12" rx="6" fill="#A8C6F2"/>
</svg>`,
				mark: `<rect x="52" y="56" width="22" height="144" rx="11" fill="#2B3138"/>
  <rect x="84" y="62" width="112" height="20" rx="10" fill="none" stroke="#4E86D8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="107" y="66" width="27" height="12" rx="6" fill="#A8C6F2"/>
  <rect x="84" y="118" width="112" height="20" rx="10" fill="none" stroke="#4E86D8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="107" y="122" width="27" height="12" rx="6" fill="#A8C6F2"/>
  <rect x="84" y="174" width="112" height="20" rx="10" fill="none" stroke="#4E86D8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="107" y="178" width="27" height="12" rx="6" fill="#A8C6F2"/>`,
			},
		]

		/**
		 * Where the shell renders a preset's name, and what the mark is there.
		 *
		 * A list row's name is a line of text, so its mark is a badge: the whole
		 * tile, on the text's baseline. The chip and the session header have a box
		 * the shell already fills with one generic glyph, so there the mark takes
		 * that box: the ink alone, and the shell's glyph is stood aside rather than
		 * removed, because React owns it and renders it again on the next pass.
		 * `aside` says where that glyph is — before the chip's label, inside the
		 * header's.
		 */
		const MARK_SURFACES = [
			{ selector: '[class*="_itemName"]', kind: 'tile' },
			{ selector: '[class*="_cardName"]', kind: 'tile' },
			{ selector: '[class*="_seatLabel"]', kind: 'glyph', aside: 'before' },
			// The header's label is the one shared local name in this list, so it is
			// asked for inside the seat that renders it rather than page-wide — the
			// same scoped selector the copy overlay reads it by.
			{ selector: COPY_HEADER_LABEL, kind: 'glyph', aside: 'inside' },
		]

		/**
		 * Quiet time before a pass, for the same reason the copy overlay waits: a
		 * streamed answer mutates the document constantly and none of it can change
		 * which preset a name belongs to. A picker row is created on demand, the
		 * roster renders after its read arrives, and the chip is remounted when a
		 * task starts — all of which this catches, one quiet moment later.
		 */
		const MARK_SETTLE_MS = 120

		/**
		 * The marks, keyed by the name the shell renders them under: both readings
		 * of the three this bundle translates, and the pinned pair of the shell's
		 * four.
		 * @returns name to mark, for the lookup a pass makes per element.
		 */
		function markIndex() {
			const index = new Map()
			for (const mode of MODE_MARKS) {
				const copy = MODE_COPY.find(entry => entry.id === mode.id)
				for (const name of copy === undefined ? mode.names : [copy.name, copy.zh.name]) index.set(name, mode)
			}
			return index
		}

		/**
		 * Each mode's drawing as the two sources an `img` takes: the file itself
		 * for a badge, and an SVG holding only its ink for the box the shell's
		 * glyph was drawn in.
		 * @returns mode id to `{ tile, glyph }` data URLs.
		 */
		function markSources() {
			const sources = new Map()
			for (const mode of MODE_MARKS) {
				sources.set(mode.id, {
					tile: svgSource(mode.tile),
					glyph: svgSource(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">${mode.mark}</svg>`),
				})
			}
			return sources
		}

		/**
		 * One drawing as a data URL. The file travels as text rather than as base64
		 * because a drawing is read here, not uploaded: percent-encoding is what an
		 * `img` takes, and it keeps a mark a legible string in a bug report.
		 * @param svg - the drawing's markup.
		 * @returns the URL.
		 */
		function svgSource(svg) {
			return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
		}

		/** The mark this overlay drew into an element, if it is still there. */
		function drawnMark(element) {
			for (const child of element.children) {
				if (String(child.tagName).toLowerCase() !== 'img') continue
				if (typeof child.hasAttribute === 'function' && child.hasAttribute(MARK_ATTRIBUTE)) return child
			}
			return null
		}

		/** The shell's own generic glyph for a surface, if the shell rendered it. */
		function shellGlyph(element, aside) {
			if (aside === 'before') {
				const before = element.previousElementSibling
				return before != null && String(before.tagName).toLowerCase() === 'svg' ? before : null
			}
			for (const child of element.children) {
				if (String(child.tagName).toLowerCase() === 'svg') return child
			}
			return null
		}

		/** Stand the shell's glyph aside, so the mark takes its box. */
		function hideGlyph(element, aside) {
			const glyph = shellGlyph(element, aside)
			if (glyph !== null) glyph.setAttribute(MARK_OFF_ATTRIBUTE, '')
		}

		/** Give the shell's glyph its box back. */
		function showGlyph(element, aside) {
			const glyph = shellGlyph(element, aside)
			if (glyph !== null) glyph.removeAttribute(MARK_OFF_ATTRIBUTE)
		}

		/**
		 * Give one named element its mode's mark, or take a stale one back out.
		 *
		 * The element is asked what it says rather than what it is: the roster's
		 * ids reach the picker's store and stop there, while the name is what every
		 * surface renders — which also means a preset this bundle has no drawing
		 * for, a reader's own, is left exactly as the shell drew it.
		 * @param element - a node from one of the mark surfaces.
		 * @param surface - the surface it answered to, which is what the box is.
		 * @param marks - the table, keyed by name.
		 * @param sources - the table, keyed by mode id.
		 */
		function paintMark(element, surface, marks, sources) {
			const said = typeof element.textContent === 'string' ? element.textContent.trim() : ''
			const mode = marks.get(said)
			const drawn = drawnMark(element)
			if (mode === undefined) {
				if (drawn === null) return
				drawn.remove()
				if (surface.kind === 'glyph') showGlyph(element, surface.aside)
				return
			}
			// A mode that moved under a mark — a picker row reused for another
			// preset, or the chip after a switch — swaps the drawing in place.
			const wanted = `${mode.id}:${surface.kind}`
			if (drawn !== null && drawn.getAttribute(MARK_ATTRIBUTE) === wanted) return
			if (drawn !== null) drawn.remove()
			const image = document.createElement('img')
			image.setAttribute(MARK_ATTRIBUTE, wanted)
			image.className = `${MARK_CLASS}-${surface.kind}`
			image.src = sources.get(mode.id)[surface.kind]
			image.alt = ''
			image.setAttribute('aria-hidden', 'true')
			element.insertBefore(image, element.firstChild)
			if (surface.kind === 'glyph') hideGlyph(element, surface.aside)
		}

		/**
		 * Install the marks: one pass now, then a debounced pass whenever the
		 * document moves.
		 *
		 * The copy overlay watches the same document, but only while the shell
		 * reads Chinese, because that is when it has copy to restore. A mark
		 * belongs to a mode in either language, so this pass keeps its own watcher
		 * in both, and the two never touch the same node: copy lives in text, a
		 * mark is an element beside it.
		 * @param ctx - client root context.
		 */
		function installModeMark(ctx) {
			ctx.effect(() => {
				if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return () => {}
				const root = document.documentElement ?? document.body ?? null
				const marks = markIndex()
				const sources = markSources()
				let observer = null
				let settle = null

				/** One pass over every surface. */
				const sweep = () => {
					for (const surface of MARK_SURFACES) {
						for (const element of document.querySelectorAll(surface.selector)) paintMark(element, surface, marks, sources)
					}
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

				/** Take every mark back out and give the shell its glyphs. */
				const withdraw = () => {
					for (const surface of MARK_SURFACES) {
						for (const element of document.querySelectorAll(surface.selector)) {
							const drawn = drawnMark(element)
							if (drawn !== null) drawn.remove()
							if (surface.kind === 'glyph') showGlyph(element, surface.aside)
						}
					}
				}

				/** Watch the document for the surfaces the shell mounts later. */
				const watch = () => {
					if (observer !== null || root === null || typeof MutationObserver !== 'function') return
					observer = new MutationObserver(() => {
						if (settle !== null) return
						settle = window.setTimeout(() => {
							settle = null
							sweep()
						}, MARK_SETTLE_MS)
					})
					observer.observe(root, { childList: true, subtree: true, characterData: true })
				}

				sweep()
				watch()
				return () => {
					standDown()
					withdraw()
				}
			}, 'purifier: mode marks')
		}

		feature({ id: 'mode-mark', setup: installModeMark })
