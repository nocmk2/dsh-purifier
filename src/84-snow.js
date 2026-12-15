		/* -------------------------------------------------------------- the snow */

		/**
		 * Snowfall across the shell, an accumulated snow drift resting along every
		 * visible card's rounded top edge and every button's smaller top edge, and
		 * procedural ice frost — branching dendritic crystal needles, fine rime
		 * speckles, cold corner haze, and an icy rim glint — creeping inward from
		 * each card's corners.
		 *
		 * The canvas lives in the body rather than inside the composer card, for
		 * the same reason the loader orbs do: React owns `[data-composer-card]`,
		 * and the card's `::before` and `::after` pseudos are already spoken for
		 * by the focus light and the no-workspace outline. Sitting at `z-index: 8`
		 * with `pointer-events: none` places the snow and frost over the docked
		 * composer seat (7) while staying under an open trigger menu (9), the shell's
		 * menus (100), the drawn caret (30), the rail's flyouts (12–14), and modals.
		 *
		 * The expensive part — hundreds of 60° branching dendritic ice crystals
		 * and thousands of micro-rime speckles — is pre-rendered onto one offscreen
		 * canvas per card whenever its size, corner radius, theme, or frost
		 * intensity changes. Every animation frame then composites that frost with
		 * a single `drawImage`, updates the falling flakes, lands flakes that reach a
		 * surface's top edge into a smoothly diffused snow-cap heightfield, and
		 * breathes a handful of tiny corner crystal glints. When the shell publishes
		 * a session TPS, falling flake radii ease toward a matching size multiplier
		 * and cached card frost is rebuilt with longer, heavier crystals at the next
		 * stable level. Snow drifts, frosted footprints and collision boundaries
		 * keep their geometry. When Cindy's independent pet bundle is on the page,
		 * flakes that reach her body dissolve there and emit a throttled
		 * `purifier:snow-hit` on her overlay for the pet half to answer.
		 *
		 * Under `prefers-reduced-motion: reduce`, one crisp still frame is drawn
		 * (settled flakes, full snow drift, full card frost) and no animation loop
		 * runs. When `snowEnabled` is 0, the canvas and all listeners stand down
		 * completely.
		 */

		/** The viewport canvas class; its single rule lives in 158-snow.css. */
		const SNOW_CLASS = 'dsh-purifier-snow'
		/**
		 * Every raised card surface: the composer plus CSS-module roots whose own
		 * class token is `card` or ends in `Card`. The trailing underscore is what
		 * excludes `_cardTitle_`, `_cardIcon_`, `_cardMain_` and the other internals
		 * that share the prefix without being a surface.
		 */
		const SNOW_CARD = `[data-composer-card], [class*="_card_"], [class*="Card_"], .${CONFIG_CLASS}-field`
		/** Every button-like control. Snow settles on their top edges too. */
		const SNOW_CONTROL = 'button, [role="button"]'
		/** One query for every surface the snowfall can settle on. */
		const SNOW_TARGET = `${SNOW_CARD}, ${SNOW_CONTROL}`
		/** The next-prompts tab that may stand on a card's top edge. */
		const SNOW_TAB = '.dsh-purifier-next-tab'
		/** The independent Cindy pet, when its own bundle has her switched on. */
		const SNOW_PET = '.cindy-pet[data-on]'
		/** The ellipse over the pet's body, not her transparent 16:9 frame. */
		const SNOW_PET_HIT = '.cindy-pet-hit'
		/** Cross-bundle event emitted when a flake reaches the pet's body. */
		const SNOW_PET_EVENT = 'purifier:snow-hit'
		/** A small pause between pet reactions, so a flurry is not a metronome. */
		const SNOW_PET_REACT_MS = 1800
		/** The sidebar brand bot the snow-playing copy emerges from. */
		const SNOW_BOT_BRAND = '.dsh-purifier-bot'
		/** The snow-playing copy of that bot, mounted beside the snowfall canvas. */
		const SNOW_BOT_CLASS = 'dsh-purifier-snow-bot'
		/** The composer card whose snow drift the bot prefers to play on. */
		const SNOW_BOT_CARD = '[data-composer-card]'
		/** Bot diameter in CSS pixels: a touch larger than the 24px mark, so it reads in the snow. */
		const SNOW_BOT_SIZE = 38
		/** Seconds the hop from the brand mark to the play surface takes. */
		const SNOW_BOT_LEAP_S = 1.15
		/** Peak patrol speed across the snow surface, in CSS pixels per second. */
		const SNOW_BOT_WALK = 78
		/** One hop every this many seconds while playing. */
		const SNOW_BOT_HOP_EVERY = 2.6
		/** Seconds of playing before its collected snow cap is shaken off and regrows. */
		const SNOW_BOT_CAP_CYCLE_S = 8.4
		/** Radius around the pointer in which falling flakes feel its draught, in CSS px. */
		const SNOW_POINTER_RADIUS = 96
		/** Upper bound on snow dust kicked up by the pointer's trail and clicks. */
		const SNOW_SPRAY_MAX = 180
		/** Dust motes thrown up by one click in the snowfield. */
		const SNOW_BURST_COUNT = 22
		/** The composer stats pill that publishes the shell's TPS reading. */
		const SNOW_TPS_STAT = '[data-composer-stat="activity"]'
		/** TPS at or above this point draws the largest falling flakes. */
		const SNOW_TPS_MAX = 120
		/** Flake-size multipliers at zero TPS and at SNOW_TPS_MAX. */
		const SNOW_TPS_MIN_SCALE = 0.7
		const SNOW_TPS_MAX_SCALE = 1.45
		/** How often the stats pill is re-read, in ms. */
		const SNOW_TPS_READ_MS = 750
		/** Exponential time constant for easing falling flakes to a new size, in seconds. */
		const SNOW_TPS_EASE_S = 0.8
		/** Resolution of each card's live snow-cap accumulation heightfield. */
		const SNOW_CAP_BINS = 64
		/** Upper bound on live extra drift height added by landing flakes, in CSS px. */
		const SNOW_CAP_MAX_EXTRA = 3.2
		/** Minimum and maximum falling snowflake count across viewport sizes. */
		const SNOW_MIN_FLAKES = 48
		const SNOW_MAX_FLAKES = 128
		/** Target frame interval in ms (~30fps; slow drifting snow stays fluid at half the compositor cost). */
		const SNOW_FRAME_MS = 32

		/**
		 * Deterministic 32-bit PRNG (mulberry32), so a card's frost crystals stay
		 * anchored cleanly to its corners instead of jumping across redraws.
		 * @param seed - initial integer seed.
		 * @returns a generator returning numbers in `[0, 1)`.
		 */
		function snowRng(seed) {
			let state = seed >>> 0
			return () => {
				state = (state + 0x6d2b79f5) >>> 0
				let t = Math.imul(state ^ (state >>> 15), 1 | state)
				t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
				return ((t ^ (t >>> 14)) >>> 0) / 4294967296
			}
		}

		/** Clamp `value` into `[min, max]`. */
		function snowClamp(value, min, max) {
			return value < min ? min : value > max ? max : value
		}

		/** Smooth Hermite interpolation between `edge0` and `edge1`. */
		function snowSmooth(edge0, edge1, x) {
			const t = snowClamp((x - edge0) / (edge1 - edge0), 0, 1)
			return t * t * (3 - 2 * t)
		}

		/**
		 * Read the shell's current decode speed from the composer stats pill. The
		 * pill prints counts beside the speed in Detailed mode and the speed alone
		 * in Compact mode, but `N tok/s` is stable across both.
		 * @returns tokens per second, or null when the shell publishes no speed.
		 */
		function snowReadTps() {
			if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return null
			const text = document.querySelector(SNOW_TPS_STAT)?.textContent
			if (typeof text !== 'string') return null
			const match = /(\d+(?:[.,]\d+)?)\s*tok\/s/i.exec(text)
			if (match === null) return null
			const tps = Number(match[1].replace(',', '.'))
			return Number.isFinite(tps) && tps >= 0 ? tps : null
		}

		/**
		 * Map decode throughput to a monotonic visual-size multiplier. Higher TPS
		 * draws larger flakes and longer frost crystals; a session without a
		 * published speed keeps the original 1x distribution.
		 * @param tps - tokens per second, or null when unavailable.
		 * @returns multiplier for falling-snow and frost-crystal detail.
		 */
		function snowScaleForTps(tps) {
			if (tps === null) return 1
			return SNOW_TPS_MIN_SCALE
				+ (SNOW_TPS_MAX_SCALE - SNOW_TPS_MIN_SCALE) * snowSmooth(0, SNOW_TPS_MAX, tps)
		}

		/**
		 * Parse an `rgb(...)` or `rgba(...)` computed colour and answer whether it
		 * is dark (relative luminance below 0.5). Returns null for transparent or
		 * unparseable colours so callers can fall back to the next ancestor.
		 * @param color - computed CSS colour string.
		 * @returns true when dark, false when light, or null when transparent.
		 */
		function snowColorDark(color) {
			if (typeof color !== 'string') return null
			const parts = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)/i.exec(color)
			if (parts === null) return null
			const alpha = parts[4] === undefined ? 1 : Number(parts[4])
			if (!Number.isFinite(alpha) || alpha < 0.08) return null
			const r = Number(parts[1]) / 255
			const g = Number(parts[2]) / 255
			const b = Number(parts[3]) / 255
			return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.5
		}

		/**
		 * Decide whether the active surface is dark. The shell marks dark themes on
		 * `body[data-ds-dark-theme]`; fixtures that style a dark ground without the
		 * attribute are still read accurately from the card's or body's computed
		 * background colour.
		 * @param card - optional card surface to sample first.
		 * @returns true for dark mode, false for light mode.
		 */
		function snowIsDark(card) {
			if (document.body?.hasAttribute?.('data-ds-dark-theme')) return true
			if (typeof getComputedStyle === 'function') {
				if (card !== null && card !== undefined) {
					const cardDark = snowColorDark(getComputedStyle(card).backgroundColor)
					if (cardDark !== null) return cardDark
				}
				if (document.body !== null && document.body !== undefined) {
					const bodyDark = snowColorDark(getComputedStyle(document.body).backgroundColor)
					if (bodyDark !== null) return bodyDark
				}
			}
			return false
		}

		/**
		 * Read one card's four corner radii, clamped to half of its shorter side so
		 * rounded-rectangle paths never self-intersect on small or empty cards.
		 * @param card - the card or control element.
		 * @param width - card CSS width.
		 * @param height - card CSS height.
		 * @returns `{ tl, tr, br, bl }` in CSS pixels.
		 */
		function snowCardRadii(card, width, height) {
			const cap = Math.min(width / 2, height / 2)
			if (typeof getComputedStyle !== 'function') return { tl: Math.min(20, cap), tr: Math.min(20, cap), br: Math.min(20, cap), bl: Math.min(20, cap) }
			const style = getComputedStyle(card)
			const read = (value) => {
				const parsed = Number.parseFloat(value)
				return Number.isFinite(parsed) ? snowClamp(parsed, 0, cap) : Math.min(20, cap)
			}
			return {
				tl: read(style.borderTopLeftRadius),
				tr: read(style.borderTopRightRadius),
				br: read(style.borderBottomRightRadius),
				bl: read(style.borderBottomLeftRadius),
			}
		}

		/**
		 * Trace a rounded rectangle path on `ctx`, supporting independent corner
		 * radii without relying on `ctx.roundRect`.
		 */
		function snowRoundedPath(ctx, x, y, w, h, radii) {
			const tl = radii.tl
			const tr = radii.tr
			const br = radii.br
			const bl = radii.bl
			ctx.beginPath()
			ctx.moveTo(x + tl, y)
			ctx.lineTo(x + w - tr, y)
			if (tr > 0) ctx.arcTo(x + w, y, x + w, y + tr, tr)
			ctx.lineTo(x + w, y + h - br)
			if (br > 0) ctx.arcTo(x + w, y + h, x + w - br, y + h, br)
			ctx.lineTo(x + bl, y + h)
			if (bl > 0) ctx.arcTo(x, y + h, x, y + h - bl, bl)
			ctx.lineTo(x, y + tl)
			if (tl > 0) ctx.arcTo(x, y, x + tl, y, tl)
			ctx.closePath()
		}

		/**
		 * Whether a card or control is actually visible on screen rather than hidden
		 * off-viewport or covered by a full-screen panel (such as Settings). Three
		 * horizontal points across the surface are hit-tested so a single hovering
		 * badge or tooltip never causes a false occlusion.
		 * @param card - the card or control element.
		 * @param rect - its bounding client rect.
		 * @param viewW - viewport width.
		 * @param viewH - viewport height.
		 * @param control - true for a button-like control, which may be smaller.
		 * @returns true when the surface should receive snow.
		 */
		function snowCardExposed(card, rect, viewW, viewH, control) {
			const minWidth = control ? 18 : 40
			const minHeight = control ? 18 : 28
			if (rect.width < minWidth || rect.height < minHeight) return false
			if (rect.right <= 0 || rect.left >= viewW || rect.bottom <= 0 || rect.top >= viewH) return false
			// Controls are numerous. Their rendered CSS visibility is enough to skip
			// the closed flyouts and hidden composers; no per-button hit test.
			if (control && typeof card.checkVisibility === 'function'
				&& card.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) === false) return false
			if (control || typeof document.elementFromPoint !== 'function') return true
			const cy = snowClamp(rect.top + rect.height * 0.5, 1, viewH - 1)
			const probes = [
				snowClamp(rect.left + rect.width * 0.2, 1, viewW - 1),
				snowClamp(rect.left + rect.width * 0.5, 1, viewW - 1),
				snowClamp(rect.left + rect.width * 0.8, 1, viewW - 1),
			]
			for (const px of probes) {
				const hit = document.elementFromPoint(px, cy)
				if (hit !== null && (hit === card || card.contains?.(hit) === true)) return true
			}
			return false
		}

		/**
		 * Spatial frost density field in `[0, 1]` for point `(x, y)` inside a
		 * composer card of size `(w, h)`.
		 *
		 * The distribution is deliberately asymmetric so the typing area stays
		 * completely clear while the corners feel genuinely frozen:
		 *   - heavy frost cluster in the top-right corner sweeping down the right
		 *     edge and curling gently into the bottom-right corner;
		 *   - crisp secondary frost wedge in the bottom-left corner;
		 *   - whisper-light chill right on the top-left arc so it never touches the
		 *     first character or caret.
		 *
		 * Low-frequency angular waves break up the ellipses so no geometric contour
		 * ever reads as a synthetic gradient.
		 */
		function snowFrostField(x, y, w, h) {
			const wave = 0.88 + 0.12 * Math.sin(x * 0.043 + y * 0.057) * Math.cos(x * 0.029 - y * 0.061)

			// 1. Primary top-right frost cluster + upper-right edge reach.
			const rxTR = Math.min(w * 0.38, 310)
			const ryTR = Math.min(h * 1.18, 178)
			const dxTR = (w - x) / Math.max(1, rxTR)
			const dyTR = y / Math.max(1, ryTR)
			const distTR = Math.hypot(dxTR, dyTR) / wave
			const fTR = Math.pow(snowClamp(1 - distTR, 0, 1), 1.48)

			// 2. Right edge & bottom-right sweep (wraps smoothly down behind send/mic).
			const rxR = Math.min(w * 0.25, 215)
			const dxR = (w - x) / Math.max(1, rxR)
			const edgeBiasR = 0.58 + 0.42 * snowSmooth(0.2, 1.0, y / Math.max(1, h))
			const fR = Math.pow(snowClamp(1 - dxR / wave, 0, 1), 1.85) * 0.72 * edgeBiasR

			// 3. Bottom-right corner reinforcement.
			const rxBR = Math.min(w * 0.23, 195)
			const ryBR = Math.min(h * 0.72, 108)
			const distBR = Math.hypot((w - x) / Math.max(1, rxBR), (h - y) / Math.max(1, ryBR)) / wave
			const fBR = Math.pow(snowClamp(1 - distBR, 0, 1), 1.55) * 0.78

			// 4. Secondary bottom-left corner wedge.
			const rxBL = Math.min(w * 0.21, 176)
			const ryBL = Math.min(h * 0.84, 122)
			const distBL = Math.hypot(x / Math.max(1, rxBL), (h - y) / Math.max(1, ryBL)) / wave
			const fBL = Math.pow(snowClamp(1 - distBL, 0, 1), 1.52) * 0.90

			// 5. Whisper of cold rime hugging only the top-left corner curve.
			const rxTL = Math.min(w * 0.075, 58)
			const ryTL = Math.min(h * 0.40, 52)
			const distTL = Math.hypot(x / Math.max(1, rxTL), y / Math.max(1, ryTL)) / wave
			const fTL = Math.pow(snowClamp(1 - distTL, 0, 1), 1.75) * 0.28

			// Screen-blend the zones so overlapping right-edge regions build smoothly.
			const combined = 1 - (1 - fTR) * (1 - fR) * (1 - fBR) * (1 - fBL) * (1 - fTL)
			return snowClamp(combined, 0, 1)
		}

		/**
		 * Draw one recursive branching dendritic ice crystal needle. Real frost on
		 * glass grows along 60° hexagonal axes with sharp tapered tips and delicate
		 * feather barbs along each shaft.
		 * @param ctx - offscreen 2d context.
		 * @param x - origin x in card CSS pixels.
		 * @param y - origin y in card CSS pixels.
		 * @param angle - growth direction in radians.
		 * @param length - needle length in CSS pixels.
		 * @param width - base stroke width in CSS pixels.
		 * @param alpha - base opacity in `[0, 1]`.
		 * @param depth - recursion depth (`0` primary, `1` secondary, `2` micro-barb).
		 * @param rgb - `'r,g,b'` ink string for the active theme.
		 * @param rng - deterministic PRNG.
		 */
		function snowDrawDendrite(ctx, x, y, angle, length, width, alpha, depth, rgb, rng) {
			if (length < 2.2 || alpha < 0.03) return

			// Slight crystalline kink mid-shaft makes needles read like natural frost
			// rather than ruler lines while keeping hexagonal sharpness.
			const kink = depth === 0 ? (rng() - 0.5) * 0.10 : (rng() - 0.5) * 0.06
			const midT = 0.46 + rng() * 0.14
			const mx = x + Math.cos(angle) * length * midT
			const my = y + Math.sin(angle) * length * midT
			const angle2 = angle + kink
			const ex = mx + Math.cos(angle2) * length * (1 - midT)
			const ey = my + Math.sin(angle2) * length * (1 - midT)

			const grad = ctx.createLinearGradient(x, y, ex, ey)
			grad.addColorStop(0, `rgba(${rgb},${alpha.toFixed(3)})`)
			grad.addColorStop(0.5, `rgba(${rgb},${(alpha * 0.56).toFixed(3)})`)
			grad.addColorStop(1, `rgba(${rgb},0)`)

			ctx.strokeStyle = grad
			ctx.lineWidth = width
			ctx.lineCap = 'round'
			ctx.beginPath()
			ctx.moveTo(x, y)
			ctx.lineTo(mx, my)
			ctx.lineTo(ex, ey)
			ctx.stroke()

			if (depth >= 2) return

			// Spawn delicate 60° crystalline side-barbs along the shaft.
			const step = depth === 0 ? 6.4 + rng() * 4.2 : 5.2 + rng() * 3.0
			const count = Math.min(depth === 0 ? 7 : 3, Math.floor((length * 0.76) / step))
			const hex = Math.PI / 3
			for (let i = 1; i <= count; i++) {
				const t = snowClamp((i * step) / length + 0.14, 0.16, 0.90)
				let bx
				let by
				let segAngle
				if (t <= midT) {
					const local = t / midT
					bx = x + (mx - x) * local
					by = y + (my - y) * local
					segAngle = angle
				} else {
					const local = (t - midT) / (1 - midT)
					bx = mx + (ex - mx) * local
					by = my + (ey - my) * local
					segAngle = angle2
				}
				const remain = (1 - t) * length
				const branchBase = remain * (depth === 0 ? 0.30 + rng() * 0.24 : 0.28 + rng() * 0.20)
				const branchAlpha = alpha * (1 - t * 0.48) * (depth === 0 ? 0.76 : 0.65)
				const branchWidth = Math.max(0.24, width * 0.58)

				// Mostly alternating or paired 60° barbs like real window frost.
				if (rng() < 0.76) {
					const jitter = (rng() - 0.5) * 0.18
					snowDrawDendrite(ctx, bx, by, segAngle + hex + jitter, branchBase * (0.70 + rng() * 0.48), branchWidth, branchAlpha, depth + 1, rgb, rng)
				}
				if (rng() < 0.76) {
					const jitter = (rng() - 0.5) * 0.18
					snowDrawDendrite(ctx, bx, by, segAngle - hex + jitter, branchBase * (0.70 + rng() * 0.48), branchWidth, branchAlpha, depth + 1, rgb, rng)
				}
			}
		}

		/**
		 * Pre-render one composer card's complete interior frost texture onto an
		 * offscreen canvas: soft cold haze, dendritic 60° ice crystals, dense rime
		 * micro-speckles, and frosted corner rim highlights.
		 * @param width - card CSS width.
		 * @param height - card CSS height.
		 * @param radii - card corner radii `{ tl, tr, br, bl }`.
		 * @param dpr - device pixel ratio (capped at 2).
		 * @param dark - true for dark theme, false for light theme.
		 * @param frostScale - normalized frost strength in `[0, 1]`.
		 * @param crystalScale - TPS-derived multiplier for crystal length and weight.
		 * @param seed - deterministic seed for this card.
		 * @returns `{ canvas, glints }` where `glints` are pre-seeded sparkle points.
		 */
		function snowBuildFrost(width, height, radii, dpr, dark, frostScale, crystalScale, seed) {
			const canvas = document.createElement('canvas')
			const pw = Math.max(1, Math.round(width * dpr))
			const ph = Math.max(1, Math.round(height * dpr))
			canvas.width = pw
			canvas.height = ph
			const ctx = canvas.getContext('2d')
			const glints = []
			if (ctx === null || frostScale <= 0.005 || typeof ctx.save !== 'function' || typeof ctx.createRadialGradient !== 'function') {
				return { canvas, glints }
			}

			const rng = snowRng(seed)
			const w = width
			const h = height
			const crystalRgb = dark ? '234,244,255' : '92,148,214'
			const brightRgb = dark ? '248,252,255' : '125,176,235'
			const hazeRgb = dark ? '210,228,252' : '132,182,238'
			const rimRgb = dark ? '238,247,255' : '102,158,224'

			ctx.save()
			ctx.scale(dpr, dpr)

			// Clip strictly to the card's inner rounded silhouette so not a pixel of
			// frost ever spills past the border arc.
			snowRoundedPath(ctx, 0.5, 0.5, Math.max(1, w - 1), Math.max(1, h - 1), {
				tl: Math.max(0, radii.tl - 0.5),
				tr: Math.max(0, radii.tr - 0.5),
				br: Math.max(0, radii.br - 0.5),
				bl: Math.max(0, radii.bl - 0.5),
			})
			ctx.clip()

			/* ---- Layer 1: Cold frosted glass haze in the frozen corners ---- */
			const hazeGain = (dark ? 0.92 : 1.15) * frostScale
			const paintHaze = (cx, cy, rOuter, peak) => {
				const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rOuter)
				grad.addColorStop(0, `rgba(${hazeRgb},${(peak * hazeGain).toFixed(3)})`)
				grad.addColorStop(0.45, `rgba(${hazeRgb},${(peak * 0.40 * hazeGain).toFixed(3)})`)
				grad.addColorStop(1, `rgba(${hazeRgb},0)`)
				ctx.fillStyle = grad
				ctx.fillRect(0, 0, w, h)
			}
			paintHaze(w, 0, Math.min(w * 0.34, 260), 0.14)
			paintHaze(w, h * 0.72, Math.min(w * 0.24, 190), 0.09)
			paintHaze(0, h, Math.min(w * 0.18, 142), 0.11)
			paintHaze(0, 0, Math.min(w * 0.07, 52), 0.03)

			// Mottled cold vapour patches right inside the thickest frost corners.
			for (let i = 0; i < 40; i++) {
				const isRight = rng() < 0.70
				const cx = isRight ? w - rng() * Math.min(w * 0.32, 240) : rng() * Math.min(w * 0.17, 138)
				const cy = isRight ? rng() * h : h - rng() * Math.min(h * 0.75, 102)
				const f = snowFrostField(cx, cy, w, h)
				if (f < 0.16) continue
				const rad = 12 + rng() * 32
				const alpha = (0.010 + rng() * 0.022) * f * hazeGain
				const puff = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
				puff.addColorStop(0, `rgba(${hazeRgb},${alpha.toFixed(3)})`)
				puff.addColorStop(1, `rgba(${hazeRgb},0)`)
				ctx.fillStyle = puff
				ctx.beginPath()
				ctx.arc(cx, cy, rad, 0, Math.PI * 2)
				ctx.fill()
			}

			/* ---- Layer 2: Hair-thin dendritic ice crystal needles ---- */
			const crystalGain = (dark ? 0.82 : 0.96) * frostScale
			// Seedling needles grow longer and a touch heavier as the session's TPS
			// rises. Recursive barbs inherit the scaled parent length, so a larger
			// crystal also gathers more 60° side-branches instead of merely zooming.
			const drawCrystal = (x, y, angle, length, width, alpha, depth, rgb) => {
				snowDrawDendrite(
					ctx,
					x,
					y,
					angle,
					length * crystalScale,
					width * Math.sqrt(crystalScale),
					alpha,
					depth,
					rgb,
					rng,
				)
			}

			// 2a. Top edge stems (right third, varied slender ice needles shooting inward).
			const topSpan = Math.min(w * 0.35, 285)
			const topStart = Math.max(radii.tl, w - topSpan)
			const topEnd = Math.max(topStart + 10, w - radii.tr * 0.25)
			const topCount = Math.max(12, Math.round((topEnd - topStart) / 14))
			for (let i = 0; i < topCount; i++) {
				const u = (i + 0.15 + rng() * 0.7) / topCount
				const sx = topStart + u * (topEnd - topStart)
				const strength = Math.pow(u, 0.95)
				const len = (9 + strength * 36) * (0.55 + rng() * 0.75)
				const angle = Math.PI * 0.5 + (rng() - 0.5) * 0.98 + strength * 0.16
				const width = 0.36 + strength * 0.38 + rng() * 0.16
				const alpha = (0.12 + strength * 0.34) * (0.65 + rng() * 0.45) * crystalGain
				drawCrystal(sx, 0.5, angle, len, width, snowClamp(alpha, 0, 0.58), 0, crystalRgb)
			}

			// 2b. Top-right corner crystalline lattice (delicate translucent web, never blown out).
			const trWebCount = 12
			for (let i = 0; i < trWebCount; i++) {
				const t = i / (trWebCount - 1)
				const arcA = -Math.PI * 0.5 + t * (Math.PI * 0.52)
				const sx = w - radii.tr + Math.cos(arcA) * radii.tr
				const sy = radii.tr + Math.sin(arcA) * radii.tr
				const inward = arcA + Math.PI + (rng() - 0.5) * 0.82
				const len = (20 + rng() * 36) * (0.72 + 0.34 * Math.sin(t * Math.PI))
				const width = 0.42 + rng() * 0.36
				const alpha = (0.24 + rng() * 0.28) * crystalGain
				drawCrystal(sx, sy, inward, len, width, snowClamp(alpha, 0, 0.62), 0, brightRgb)
			}

			// Fine criss-crossing ice fracture lines right in the top-right corner.
			for (let i = 0; i < 9; i++) {
				const x1 = w - rng() * Math.min(w * 0.15, 108)
				const y1 = rng() * Math.min(h * 0.45, 58)
				const a = Math.PI * 0.55 + rng() * 1.15
				const len = (12 + rng() * 28) * crystalScale
				const x2 = x1 + Math.cos(a) * len
				const y2 = y1 + Math.sin(a) * len
				const f = snowFrostField((x1 + x2) * 0.5, (y1 + y2) * 0.5, w, h)
				if (f < 0.24) continue
				const grad = ctx.createLinearGradient(x1, y1, x2, y2)
				grad.addColorStop(0, `rgba(${brightRgb},0)`)
				grad.addColorStop(0.5, `rgba(${brightRgb},${(f * (0.22 + rng() * 0.24) * crystalGain).toFixed(3)})`)
				grad.addColorStop(1, `rgba(${brightRgb},0)`)
				ctx.strokeStyle = grad
				ctx.lineWidth = (0.36 + rng() * 0.30) * Math.sqrt(crystalScale)
				ctx.beginPath()
				ctx.moveTo(x1, y1)
				ctx.lineTo(x2, y2)
				ctx.stroke()
			}

			// 2c. Right edge stems (growing leftward, strongest near top-right & bottom-right).
			const rightStart = radii.tr * 0.55
			const rightEnd = Math.max(rightStart + 10, h - radii.br * 0.35)
			const rightCount = Math.max(9, Math.round((rightEnd - rightStart) / 10.5))
			for (let i = 0; i < rightCount; i++) {
				const u = (i + rng() * 0.7) / rightCount
				const sy = rightStart + u * (rightEnd - rightStart)
				const cornerWeight = Math.max(1 - u * 0.85, Math.pow(u, 1.8) * 0.76)
				const len = (12 + cornerWeight * 28) * (0.6 + rng() * 0.65)
				const angle = Math.PI + (rng() - 0.5) * 0.85
				const width = 0.36 + cornerWeight * 0.34 + rng() * 0.14
				const alpha = (0.14 + cornerWeight * 0.32) * (0.65 + rng() * 0.4) * crystalGain
				drawCrystal(w - 0.5, sy, angle, len, width, snowClamp(alpha, 0, 0.56), 0, crystalRgb)
			}

			// 2d. Bottom-right edge subtle shorter upward needles.
			const brSpan = Math.min(w * 0.20, 170)
			const brStart = Math.max(radii.bl, w - brSpan)
			const brEnd = Math.max(brStart + 8, w - radii.br * 0.25)
			const brCount = Math.max(6, Math.round((brEnd - brStart) / 18))
			for (let i = 0; i < brCount; i++) {
				const u = (i + rng() * 0.75) / brCount
				const sx = brStart + u * (brEnd - brStart)
				const len = (7 + u * 18) * (0.6 + rng() * 0.65)
				const angle = -Math.PI * 0.5 + (rng() - 0.5) * 0.85 - u * 0.2
				const alpha = (0.10 + u * 0.24) * (0.65 + rng() * 0.4) * crystalGain
				drawCrystal(sx, h - 0.5, angle, len, 0.34 + u * 0.26, snowClamp(alpha, 0, 0.48), 0, crystalRgb)
			}

			// 2e. Bottom-left corner wedge & delicate frost lattice (matches left close-up).
			const blWebCount = 10
			for (let i = 0; i < blWebCount; i++) {
				const t = i / (blWebCount - 1)
				const arcA = Math.PI * 0.5 + t * (Math.PI * 0.52)
				const sx = radii.bl + Math.cos(arcA) * radii.bl
				const sy = h - radii.bl + Math.sin(arcA) * radii.bl
				const inward = arcA + Math.PI + (rng() - 0.5) * 0.74
				const len = (14 + rng() * 26) * (0.70 + 0.36 * Math.sin(t * Math.PI))
				const width = 0.40 + rng() * 0.30
				const alpha = (0.20 + rng() * 0.26) * crystalGain
				drawCrystal(sx, sy, inward, len, width, snowClamp(alpha, 0, 0.54), 0, brightRgb)
			}

			// Delicate crossing fracture threads tucked into the bottom-left curve.
			for (let i = 0; i < 6; i++) {
				const x1 = rng() * Math.min(w * 0.09, 68)
				const y1 = h - rng() * Math.min(h * 0.40, 50)
				const a = -Math.PI * 0.45 + (rng() - 0.5) * 1.05
				const len = (10 + rng() * 22) * crystalScale
				const x2 = x1 + Math.cos(a) * len
				const y2 = y1 + Math.sin(a) * len
				const f = snowFrostField((x1 + x2) * 0.5, (y1 + y2) * 0.5, w, h)
				if (f < 0.22) continue
				const grad = ctx.createLinearGradient(x1, y1, x2, y2)
				grad.addColorStop(0, `rgba(${brightRgb},0)`)
				grad.addColorStop(0.5, `rgba(${brightRgb},${(f * (0.20 + rng() * 0.22) * crystalGain).toFixed(3)})`)
				grad.addColorStop(1, `rgba(${brightRgb},0)`)
				ctx.strokeStyle = grad
				ctx.lineWidth = (0.35 + rng() * 0.28) * Math.sqrt(crystalScale)
				ctx.beginPath()
				ctx.moveTo(x1, y1)
				ctx.lineTo(x2, y2)
				ctx.stroke()
			}

			// Shorter stems extending along the bottom-left edge & up the left edge.
			const blSpan = Math.min(w * 0.17, 140)
			for (let i = 0; i < 7; i++) {
				const u = (i + rng() * 0.7) / 7
				const sx = radii.bl * 0.65 + u * Math.max(10, blSpan - radii.bl * 0.65)
				const weight = 1 - u
				const len = (6 + weight * 15) * (0.6 + rng() * 0.6)
				const angle = -Math.PI * 0.5 + (rng() - 0.5) * 0.82 + weight * 0.2
				const alpha = (0.09 + weight * 0.22) * crystalGain
				drawCrystal(sx, h - 0.5, angle, len, 0.32 + weight * 0.24, snowClamp(alpha, 0, 0.46), 0, crystalRgb)
			}
			const leftSpan = Math.min(h * 0.56, 76)
			for (let i = 0; i < 6; i++) {
				const u = (i + rng() * 0.7) / 6
				const sy = h - radii.bl * 0.65 - u * Math.max(8, leftSpan - radii.bl * 0.65)
				const weight = 1 - u
				const len = (6 + weight * 15) * (0.6 + rng() * 0.6)
				const angle = (rng() - 0.5) * 0.78 - weight * 0.18
				const alpha = (0.09 + weight * 0.22) * crystalGain
				drawCrystal(0.5, sy, angle, len, 0.32 + weight * 0.24, snowClamp(alpha, 0, 0.44), 0, crystalRgb)
			}

			// 2f. Subtle tiny filaments tucked into top-left corner curve only.
			for (let i = 0; i < 3; i++) {
				const t = (i + 0.5) / 3
				const arcA = Math.PI + t * (Math.PI * 0.5)
				const sx = radii.tl + Math.cos(arcA) * radii.tl
				const sy = radii.tl + Math.sin(arcA) * radii.tl
				const inward = arcA + Math.PI + (rng() - 0.5) * 0.45
				drawCrystal(sx, sy, inward, 7 + rng() * 8, 0.34, (0.10 + rng() * 0.10) * crystalGain, 1, crystalRgb)
			}

			/* ---- Layer 3: Ultra-fine frosted rime dust & ice grain cloud ---- */
			const densityScale = snowClamp((w * h) / (760 * 140), 0.24, 1.85)
			const speckleTarget = Math.round(2200 * densityScale * frostScale)
			let placed = 0
			let tries = 0
			const maxTries = speckleTarget * 9
			while (placed < speckleTarget && tries < maxTries) {
				tries++
				let px
				let py
				const band = rng()
				if (band < 0.68) {
					px = w - Math.pow(rng(), 1.28) * Math.min(w * 0.46, 370)
					py = rng() * h
				} else if (band < 0.95) {
					px = Math.pow(rng(), 1.35) * Math.min(w * 0.26, 215)
					py = h - Math.pow(rng(), 1.2) * Math.min(h * 0.92, 136)
				} else {
					px = Math.pow(rng(), 1.5) * Math.min(w * 0.10, 80)
					py = Math.pow(rng(), 1.4) * Math.min(h * 0.45, 58)
				}
				const f = snowFrostField(px, py, w, h)
				if (f <= 0.015 || rng() > Math.pow(f, 1.18)) continue

				// Crisp sub-pixel to 0.9px frosty micro-grains matching glass rime texture.
				const r = (0.28 + Math.pow(rng(), 2.6) * 0.72) * Math.pow(crystalScale, 0.35)
				const alpha = (0.08 + rng() * 0.44) * (0.38 + 0.62 * f) * (dark ? 0.92 : 1.05) * frostScale
				ctx.fillStyle = `rgba(${rng() < 0.32 ? brightRgb : crystalRgb},${snowClamp(alpha, 0, 0.72).toFixed(3)})`
				ctx.beginPath()
				ctx.arc(px, py, r, 0, Math.PI * 2)
				ctx.fill()
				placed++
			}

			// Tight border-hugging rime crust along frosted perimeter segments.
			const crustCount = Math.round(320 * densityScale * frostScale)
			for (let i = 0; i < crustCount; i++) {
				const pick = rng()
				let px
				let py
				if (pick < 0.40) {
					px = w - Math.pow(rng(), 1.55) * Math.min(w * 0.32, 260)
					py = 0.6 + Math.pow(rng(), 1.9) * 9
				} else if (pick < 0.72) {
					px = w - 0.6 - Math.pow(rng(), 1.9) * 11
					py = rng() * h
				} else {
					px = Math.pow(rng(), 1.55) * Math.min(w * 0.18, 145)
					py = h - 0.6 - Math.pow(rng(), 1.9) * 11
				}
				const f = snowFrostField(px, py, w, h)
				if (f < 0.12) continue
				const r = (0.28 + Math.pow(rng(), 2.2) * 0.62) * Math.pow(crystalScale, 0.35)
				const alpha = (0.16 + rng() * 0.44) * f * (dark ? 0.90 : 1.05) * frostScale
				ctx.fillStyle = `rgba(${brightRgb},${snowClamp(alpha, 0, 0.76).toFixed(3)})`
				ctx.beginPath()
				ctx.arc(px, py, r, 0, Math.PI * 2)
				ctx.fill()
			}

			// Seed subtle animated pinpoint glint locations strictly inside dense corner frost.
			for (let i = 0; i < 12; i++) {
				const isTR = i < 8
				const gx = isTR
					? w - 4 - Math.pow(rng(), 1.7) * Math.min(w * 0.11, 78)
					: 4 + Math.pow(rng(), 1.7) * Math.min(w * 0.08, 56)
				const gy = isTR
					? 4 + Math.pow(rng(), 1.5) * Math.min(h * 0.55, 68)
					: h - 4 - Math.pow(rng(), 1.5) * Math.min(h * 0.38, 46)
				const f = snowFrostField(gx, gy, w, h)
				if (f < 0.45) continue
				glints.push({
					x: gx,
					y: gy,
					size: 0.9 + rng() * 0.8,
					phase: rng() * Math.PI * 2,
					speed: 0.7 + rng() * 1.1,
					strength: f,
				})
			}

			/* ---- Layer 4: Icy rim highlight along frosted corners ---- */
			const strokeRim = (cx, cy, radius, peak, widthPx) => {
				const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
				grad.addColorStop(0, `rgba(${rimRgb},${snowClamp(peak * crystalGain, 0, 0.80).toFixed(3)})`)
				grad.addColorStop(0.55, `rgba(${rimRgb},${snowClamp(peak * 0.38 * crystalGain, 0, 0.45).toFixed(3)})`)
				grad.addColorStop(1, `rgba(${rimRgb},0)`)
				ctx.strokeStyle = grad
				ctx.lineWidth = widthPx
				snowRoundedPath(ctx, 0.75, 0.75, Math.max(1, w - 1.5), Math.max(1, h - 1.5), {
					tl: Math.max(0, radii.tl - 0.75),
					tr: Math.max(0, radii.tr - 0.75),
					br: Math.max(0, radii.br - 0.75),
					bl: Math.max(0, radii.bl - 0.75),
				})
				ctx.stroke()
			}
			strokeRim(w, 0, Math.min(w * 0.32, 230), 0.62, 1.05)
			strokeRim(w, 0, Math.min(w * 0.20, 150), 0.14, 2.6)
			strokeRim(w, h, Math.min(w * 0.22, 160), 0.40, 0.95)
			strokeRim(0, h, Math.min(w * 0.19, 140), 0.50, 1.0)
			strokeRim(0, h, Math.min(w * 0.13, 94), 0.12, 2.4)
			strokeRim(0, 0, Math.min(w * 0.07, 50), 0.18, 0.85)

			ctx.restore()
			return { canvas, glints }
		}

		/**
		 * Exact Y coordinate of a card's rounded top edge at horizontal position
		 * `localX` (measured from `card.left`), so the snow drift sits flush along
		 * both rounded shoulders with no seam.
		 */
		function snowCardTopY(localX, width, top, tl, tr) {
			if (localX < tl && tl > 0) {
				const dx = tl - localX
				return top + tl - Math.sqrt(Math.max(0, tl * tl - dx * dx))
			}
			if (localX > width - tr && tr > 0) {
				const dx = localX - (width - tr)
				return top + tr - Math.sqrt(Math.max(0, tr * tr - dx * dx))
			}
			return top
		}

		/**
		 * Sculpted snow-cap thickness at normalized horizontal position `u ∈ [0, 1]`
		 * across the surface's snow span, combining smooth shoulder tapering,
		 * natural multi-harmonic drifts, fine snow-ridge irregularities, and live
		 * landing accumulation from `bins`. `capScale` keeps full blankets on cards
		 * from swallowing 20px icon buttons.
		 */
		function snowCapThickness(u, localX, width, tl, tr, seedPhase, bins, tabSpan, capScale) {
			// Taper smoothly to zero along both rounded shoulders so the drift melts
			// naturally into the card's corner arcs.
			const leftShoulder = Math.pow(snowSmooth(0, Math.min(0.11, (tl * 1.05) / Math.max(1, width)), u), 1.15)
			const rightShoulder = Math.pow(snowSmooth(1, Math.max(0.89, 1 - (tr * 1.05) / Math.max(1, width)), u), 1.15)
			let env = leftShoulder * rightShoulder

			// Part cleanly around the next-prompts tab if it is standing on the top edge.
			if (tabSpan !== null) {
				const clearL = snowSmooth(tabSpan.left - 10, tabSpan.left - 1, localX)
				const clearR = snowSmooth(tabSpan.right + 1, tabSpan.right + 10, localX)
				env *= 1 - clearL * (1 - clearR)
			}
			if (env <= 0.001) return 0

			// Sleek snow blanket with organic gentle mounds and fine crest scallops.
			const base = 5.4
			const drift = 0.85 * Math.sin(u * 10.2 + seedPhase)
				+ 0.58 * Math.sin(u * 23.7 + seedPhase * 1.9)
				+ 0.40 * Math.sin(u * 54.3 + seedPhase * 0.6)
				+ 0.34 * Math.sin(u * 108.0 + seedPhase * 2.7) * Math.cos(u * 61.0 + seedPhase)

			// Live accumulation from snowflakes that landed on this card.
			let extra = 0
			if (bins !== null) {
				const fIdx = snowClamp(u, 0, 1) * (bins.length - 1)
				const i0 = Math.floor(fIdx)
				const i1 = Math.min(bins.length - 1, i0 + 1)
				const frac = fIdx - i0
				extra = bins[i0] * (1 - frac) + bins[i1] * frac
			}

			return Math.max(0, (base + drift + extra) * env * capScale)
		}

		/** Vertical headroom above `card.top` reserved on each card's cached snow-cap canvas. */
		const SNOW_CAP_HEADROOM = 18

		/**
		 * Pre-render one card's accumulated snow blanket onto a tiny offscreen
		 * canvas so the 60fps loop never pays for per-frame `shadowBlur` or sine
		 * evaluation unless a flake actually lands or the card changes shape.
		 * @param entry - the card record with current rect, radii, capBins and tabSpan.
		 * @param dpr - active device pixel ratio.
		 * @returns `{ canvas, offsetY, width, height }` in CSS pixels.
		 */
		function snowBuildCap(entry, dpr) {
			const { rect, radii, capBins, seedPhase, tabSpan, dark, capScale } = entry
			const w = rect.width
			const tl = radii.tl
			const tr = radii.tr
			const xStartLocal = tl * 0.08
			const xEndLocal = w - tr * 0.08
			const span = xEndLocal - xStartLocal
			const offsetY = SNOW_CAP_HEADROOM
			const capHeight = offsetY + Math.ceil(Math.max(tl, tr)) + 6
			const canvas = document.createElement('canvas')
			canvas.width = Math.max(1, Math.round(w * dpr))
			canvas.height = Math.max(1, Math.round(capHeight * dpr))
			const ctx = canvas.getContext('2d')
			if (ctx === null || span < 16 || typeof ctx.save !== 'function') {
				return { canvas, offsetY, width: w, height: capHeight }
			}

			const steps = Math.max(24, Math.min(260, Math.round(span / 2.5)))
			const topX = new Float64Array(steps + 1)
			const topY = new Float64Array(steps + 1)
			const botY = new Float64Array(steps + 1)
			let minTopY = offsetY

			for (let i = 0; i <= steps; i++) {
				const u = i / steps
				const localX = xStartLocal + u * span
				const surface = snowCardTopY(localX, w, offsetY, tl, tr)
				const thick = snowCapThickness(u, localX, w, tl, tr, seedPhase, capBins, tabSpan, capScale)
				topX[i] = localX
				topY[i] = surface - thick
				botY[i] = surface + 0.9
				if (topY[i] < minTopY) minTopY = topY[i]
			}

			ctx.save()
			ctx.scale(dpr, dpr)
			ctx.beginPath()
			ctx.moveTo(topX[0], botY[0])
			for (let i = 0; i <= steps; i++) ctx.lineTo(topX[i], topY[i])
			for (let i = steps; i >= 0; i--) ctx.lineTo(topX[i], botY[i])
			ctx.closePath()

			const grad = ctx.createLinearGradient(0, minTopY, 0, offsetY + 1.5)
			if (dark) {
				grad.addColorStop(0, '#f8fbff')
				grad.addColorStop(0.58, '#edf4fc')
				grad.addColorStop(1, '#cedbeb')
			} else {
				grad.addColorStop(0, '#ffffff')
				grad.addColorStop(0.56, '#f1f7fe')
				grad.addColorStop(1, '#d3e3f5')
			}

			ctx.shadowColor = dark ? 'rgba(6,10,18,0.42)' : 'rgba(72,118,178,0.22)'
			ctx.shadowBlur = dark ? 3 : 4
			ctx.shadowOffsetY = 1
			ctx.fillStyle = grad
			ctx.fill()

			ctx.shadowColor = 'transparent'
			ctx.shadowBlur = 0
			ctx.shadowOffsetY = 0
			ctx.beginPath()
			ctx.moveTo(topX[0], topY[0])
			for (let i = 1; i <= steps; i++) ctx.lineTo(topX[i], topY[i])
			ctx.strokeStyle = dark ? 'rgba(255,255,255,0.68)' : 'rgba(145,184,230,0.42)'
			ctx.lineWidth = dark ? 0.6 : 0.75
			ctx.stroke()
			ctx.restore()
			return { canvas, offsetY, width: w, height: capHeight }
		}

		/**
		 * Pre-render a soft 32×32 radial snowflake/glint sprite so the 60fps loop
		 * never allocates `CanvasGradient` objects per particle.
		 */
		function snowBuildSprite(rgb) {
			const sprite = document.createElement('canvas')
			sprite.width = 32
			sprite.height = 32
			const ctx = sprite.getContext('2d')
			if (ctx === null || typeof ctx.createRadialGradient !== 'function') return null
			const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
			grad.addColorStop(0, `rgba(${rgb},1)`)
			grad.addColorStop(0.52, `rgba(${rgb},0.72)`)
			grad.addColorStop(1, `rgba(${rgb},0)`)
			ctx.fillStyle = grad
			ctx.fillRect(0, 0, 32, 32)
			return sprite
		}

		/**
		 * Create one falling snowflake particle with continuous depth parallax:
		 * distant flakes are tiny, dim, and slow; foreground flakes are brighter,
		 * crisp snow dots that drift slightly faster.
		 */
		function snowMakeFlake(width, height, randomY) {
			const z = Math.random()
			const r = 0.55 + Math.pow(z, 1.65) * 1.35
			return {
				x: Math.random() * Math.max(1, width),
				y: randomY ? Math.random() * Math.max(1, height) : -4 - Math.random() * 24,
				z,
				r,
				vy: 14 + z * 38 + Math.random() * 8,
				vx: (Math.random() - 0.5) * 7,
				swayAmp: 5 + (1 - z * 0.4) * 12,
				swayFreq: 0.45 + Math.random() * 0.75,
				swayPhase: Math.random() * Math.PI * 2,
				alpha: 0.24 + Math.pow(z, 0.85) * 0.72,
				twinklePhase: Math.random() * Math.PI * 2,
				twinkleFreq: 0.9 + Math.random() * 1.4,
				// Cursor draught and click kicks ease through these, so a flake parts
				// around the pointer and coasts back into the fall instead of snapping.
				pushX: 0,
				pushY: 0,
			}
		}

		/**
		 * Deposit one landed snowflake into a card's snow-cap heightfield,
		 * spreading it smoothly into neighbouring bins so the crest builds natural
		 * drifts rather than spiky columns.
		 */
		function snowDeposit(bins, u, amount) {
			const center = snowClamp(u, 0, 1) * (bins.length - 1)
			const idx = Math.round(center)
			const weights = [0.18, 0.55, 1.0, 0.55, 0.18]
			for (let offset = -2; offset <= 2; offset++) {
				const at = idx + offset
				if (at < 0 || at >= bins.length) continue
				bins[at] = Math.min(SNOW_CAP_MAX_EXTRA, bins[at] + amount * weights[offset + 2])
			}
		}

		/**
		 * Install the snowfall, per-surface snow caps, and card frost overlay.
		 *
		 * Follows `snowEnabled` and `snowFrost` live via `watchTuning`: turning
		 * `snowEnabled` off tears down the canvas and loop immediately, and moving
		 * `snowFrost` rebuilds each card's cached frost layer on the next frame.
		 * Disposing cleans up the canvas, observers, timers, and listeners.
		 * @param ctx - client root context.
		 * @returns disposer removing the canvas and every listener.
		 */
		function installSnow(ctx) {
			if (typeof document === 'undefined' || typeof document.createElement !== 'function' || document.body === null) {
				return () => {}
			}

			const reduced = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
				? window.matchMedia('(prefers-reduced-motion: reduce)')
				: { matches: false }

			let canvas = null
			let ctx2d = null
			let rich = false
			let viewW = 0
			let viewH = 0
			let dpr = 1
			let frame = 0
			let lastStamp = 0
			let startedAt = -1
			let cardCounter = 1
			let flakes = []
			let puffs = []
			const cards = new Map()
			let activeCards = []
			let lastScan = -1
			let disposed = false
			let darkFlakeSprite = null
			let lightFlakeSprite = null
			let darkGlintSprite = null
			let lightGlintSprite = null
			/** Current and target flake-size multipliers, eased between TPS reads. */
			let tpsScale = 1
			let tpsTarget = 1
			let lastTpsRead = -Infinity
			/** The active pet's body ellipse, refreshed with the card scan. */
			let petTarget = null
			let lastPetHitAt = -Infinity
			/** The snow-playing brand bot: its element, eye paths and last painted pose. */
			let snowBotRoot = null
			let snowBotEyes = []
			let snowBotPainted = [{ opacity: null, transform: null }, { opacity: null, transform: null }]
			/** Where the bot launched from and the snow strip it is playing on. */
			let snowBotStart = null
			let snowBotField = null
			/** Elapsed seconds at which the current leap-and-play cycle began. */
			let snowBotOrigin = null
			let snowBotPaint = { transform: '', cap: '', state: '' }
			/** The pointer's draught through the snowfield and the dust its trail throws. */
			const pointer = { active: false, x: 0, y: 0, vx: 0, vy: 0, energy: 0, trailX: 0, trailY: 0 }
			let spray = []

			/**
			 * Re-read the shell's TPS at a bounded cadence, then ease the visual size
			 * multiplier toward it. Falling flakes and landing puffs scale per frame;
			 * the frost cache rebuilds only when the quantized target changes. The
			 * collision, settling, snow cap and frosted footprint keep their
			 * geometry, so throughput cannot make the drift grow faster.
			 * @param stamp - current frame timestamp.
			 * @param dt - seconds since the previous rendered frame.
			 */
			const syncTpsScale = (stamp, dt) => {
				if (stamp - lastTpsRead >= SNOW_TPS_READ_MS) {
					lastTpsRead = stamp
					tpsTarget = snowScaleForTps(snowReadTps())
				}
				if (reduced.matches) {
					tpsScale = tpsTarget
					return
				}
				if (dt <= 0) return
				const step = 1 - Math.exp(-dt / SNOW_TPS_EASE_S)
				tpsScale += (tpsTarget - tpsScale) * step
				if (Math.abs(tpsTarget - tpsScale) < 0.002) tpsScale = tpsTarget
			}

			/** Resize the viewport canvas backing store and adapt snowflake count. */
			const fitViewport = () => {
				if (canvas === null) return
				const w = Math.max(1, window.innerWidth || 1280)
				const h = Math.max(1, window.innerHeight || 800)
				const ratio = Math.min(window.devicePixelRatio || 1, 2)
				if (w !== viewW || h !== viewH || ratio !== dpr) {
					viewW = w
					viewH = h
					dpr = ratio
					canvas.width = Math.max(1, Math.round(w * dpr))
					canvas.height = Math.max(1, Math.round(h * dpr))
				}
				const wanted = Math.round(snowClamp((viewW * viewH) / 14500, SNOW_MIN_FLAKES, SNOW_MAX_FLAKES))
				while (flakes.length < wanted) flakes.push(snowMakeFlake(viewW, viewH, true))
				if (flakes.length > wanted) flakes.length = wanted
			}

			/** Refresh the independent pet's body hit ellipse, if she is on the page. */
			const scanPet = () => {
				const node = typeof document.querySelector === 'function' ? document.querySelector(SNOW_PET) : null
				const hit = node !== null && typeof node.querySelector === 'function' ? node.querySelector(SNOW_PET_HIT) : null
				const rect = hit !== null && typeof hit.getBoundingClientRect === 'function' ? hit.getBoundingClientRect() : null
				petTarget = rect !== null && rect.width > 8 && rect.height > 8 ? { node, rect } : null
			}

			/**
			 * Mount the snow-playing copy of the brand bot beside the canvas.
			 *
			 * It is the same ball with two eye holes the sidebar wears, built from the
			 * shared geometry so the two cannot drift apart. The element sits under the
			 * canvas in paint order (both at z-index 8, the bot first in the body): the
			 * falling flakes and the snow drift therefore pass in front of it, which is
			 * what makes it read as being in the snow rather than pasted over it.
			 */
			const mountSnowBot = () => {
				if (snowBotRoot !== null || canvas === null || typeof document.createElement !== 'function') return
				const root = document.createElement('div')
				root.className = SNOW_BOT_CLASS
				root.setAttribute('aria-hidden', 'true')
				const maskId = 'dsh-purifier-snow-bot-eyes'
				root.innerHTML = `<svg viewBox="-112 -112 224 224" width="100%" height="100%" aria-hidden="true" focusable="false">`
					+ `<defs><mask id="${maskId}" maskUnits="userSpaceOnUse" x="-112" y="-112" width="224" height="224">`
					+ `<circle r="100" fill="#fff"></circle>`
					+ `<path data-dsh-purifier-snow-bot-eye="0" d="${EYE_PATH}" fill="#000"></path>`
					+ `<path data-dsh-purifier-snow-bot-eye="1" d="${EYE_PATH}" fill="#000"></path>`
					+ `</mask></defs>`
					+ `<circle r="100" fill="currentColor" mask="url(#${maskId})"></circle>`
					+ `</svg>`
				// Before the canvas: same z-index, earlier in order, so the snowfall
				// paints over the character and keeps it inside the weather.
				if (typeof document.body.insertBefore === 'function') document.body.insertBefore(root, canvas)
				else document.body.appendChild(root)
				snowBotRoot = root
				snowBotEyes = [...root.querySelectorAll('[data-dsh-purifier-snow-bot-eye]')]
				snowBotPainted = [{ opacity: null, transform: null }, { opacity: null, transform: null }]
				snowBotStart = null
				snowBotField = null
				snowBotOrigin = null
				snowBotPaint = { transform: '', cap: '', state: '' }
			}

			/** Take the snow bot out with the canvas it lives on. */
			const unmountSnowBot = () => {
				if (snowBotRoot !== null && typeof snowBotRoot.remove === 'function') snowBotRoot.remove()
				snowBotRoot = null
				snowBotEyes = []
				snowBotStart = null
				snowBotField = null
				snowBotOrigin = null
			}

			/**
			 * Read where the bot starts and where it can play. The composer's snow
			 * drift is the preferred surface; a page without a composer (Plugins,
			 * Settings) gives it an open band at the foot of the snowfield instead.
			 * A changed surface starts a fresh hop from the brand mark, so navigating
			 * pages does not leave the bot teleporting across the window.
			 */
			const scanSnowBot = () => {
				if (snowBotRoot === null) return
				let start = { x: 40, y: 56 }
				if (typeof document.querySelectorAll === 'function') {
					for (const node of document.querySelectorAll(SNOW_BOT_BRAND)) {
						if (typeof node.getBoundingClientRect !== 'function') continue
						const rect = node.getBoundingClientRect()
						if (rect.width > 0 && rect.height > 0) {
							start = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 }
							break
						}
					}
				}
				const card = typeof document.querySelector === 'function' ? document.querySelector(SNOW_BOT_CARD) : null
				const cardRect = card !== null && typeof card.getBoundingClientRect === 'function' ? card.getBoundingClientRect() : null
				const inset = SNOW_BOT_SIZE * 0.5 + 16
				let field = null
				if (cardRect !== null && cardRect.width >= inset * 2 + 24 && cardRect.height > 0
					&& cardRect.bottom > 0 && cardRect.top < viewH) {
					field = {
						minX: cardRect.left + inset,
						maxX: cardRect.right - inset,
						y: cardRect.top - SNOW_BOT_SIZE * 0.5 - 2,
						surface: 'composer',
					}
				}
				if (field === null) {
					const half = Math.min(260, Math.max(140, viewW * 0.22))
					field = {
						minX: Math.max(SNOW_BOT_SIZE, viewW * 0.5 - half),
						maxX: Math.min(viewW - SNOW_BOT_SIZE, viewW * 0.5 + half),
						y: viewH - SNOW_BOT_SIZE * 0.5 - 26,
						surface: 'open',
					}
				}
				const previous = snowBotField
				const moved = previous === null || previous.surface !== field.surface
					|| Math.abs(previous.minX - field.minX) > 2 || Math.abs(previous.maxX - field.maxX) > 2
					|| Math.abs(previous.y - field.y) > 2
				if (moved) snowBotOrigin = null
				snowBotStart = start
				snowBotField = field
			}

			/**
			 * Animate the snow bot. It leaps from the brand mark to the snow drift,
			 * patrols the drift at a ball's pace, hops every couple of seconds, watches
			 * the nearest falling flake with the shared eye geometry, and gathers a
			 * snow cap that it shakes off before beginning again. Under reduced motion
			 * it sits still on the drift in its collected cap, with no patrol or hop.
			 * @param elapsed - seconds since the snowfall mounted.
			 */
			const updateSnowBot = (elapsed) => {
				if (snowBotRoot === null || snowBotStart === null || snowBotField === null) return
				if (snowBotOrigin === null) snowBotOrigin = elapsed
				const still = reduced.matches
				const field = snowBotField
				const start = snowBotStart
				const playT = Math.max(0, elapsed - snowBotOrigin)
				const landX = (field.minX + field.maxX) * 0.5
				// A leap across a wider window takes a little longer and arcs a little
				// higher, so the trip from the sidebar mark never reads as a teleport.
				const leapDistance = Math.hypot(landX - start.x, field.y - start.y)
				const leapS = snowClamp(0.85 + leapDistance / 900, 0.95, 2.1)
				const leapArc = snowClamp(48 + leapDistance * 0.07, 48, 96)
				let x
				let y
				let scale
				let rotate
				let cap
				if (still) {
					x = (field.minX + field.maxX) * 0.5
					y = field.y
					scale = 1
					rotate = 0
					cap = 0.85
				} else if (playT < leapS) {
					const p = snowClamp(playT / leapS, 0, 1)
					const e = snowSmooth(0, 1, p)
					x = start.x + (landX - start.x) * e
					y = start.y + (field.y - start.y) * e - Math.sin(p * Math.PI) * leapArc
					scale = 0.62 + 0.38 * snowSmooth(0, 0.7, p)
					rotate = Math.sin(p * Math.PI) * -18
					cap = 0
				} else {
					const play = playT - leapS
					const span = Math.max(1, field.maxX - field.minX)
					const mid = (field.minX + field.maxX) * 0.5
					const angle = play * (SNOW_BOT_WALK * 2 / span)
					const dir = Math.cos(angle) >= 0 ? 1 : -1
					const patrol = Math.sin(angle)
					const hopPhase = (play % SNOW_BOT_HOP_EVERY) / 0.66
					const hop = hopPhase < 1 ? Math.sin(hopPhase * Math.PI) : 0
					const cycle = play % SNOW_BOT_CAP_CYCLE_S
					const shakeStart = SNOW_BOT_CAP_CYCLE_S - 0.95
					const shake = cycle > shakeStart ? Math.sin(((cycle - shakeStart) / 0.95) * Math.PI * 2) * (1 - (cycle - shakeStart) / 0.95) : 0
					const stride = Math.sin(play * 9.6)
					x = mid + (span * 0.5) * patrol
					y = field.y - hop * 14 - Math.abs(stride) * 1.2 - Math.max(0, shake) * 5
					scale = 1 + hop * 0.07
					rotate = dir * 4.5 * stride + shake * 6
					cap = snowSmooth(0, 4.6, cycle) * (1 - snowSmooth(shakeStart, SNOW_BOT_CAP_CYCLE_S, cycle))
				}
				const transform = `translate3d(${r2(x)}px, ${r2(y)}px, 0) rotate(${r2(rotate)}deg) scale(${r2(scale)})`
				const capText = String(r2(cap))
				const state = still ? 'still' : 'playing'
				if (snowBotPaint.transform !== transform && snowBotRoot.style !== undefined) snowBotRoot.style.transform = transform
				if (snowBotPaint.cap !== capText && typeof snowBotRoot.style?.setProperty === 'function') {
					snowBotRoot.style.setProperty('--dsh-purifier-snow-cap', capText)
				}
				if (snowBotPaint.state !== state) snowBotRoot.setAttribute('data-snow-state', state)
				snowBotPaint = { transform, cap: capText, state }

				let nx = 0
				let ny = 0
				if (!still && flakes.length > 0) {
					let best = null
					let bestD = Infinity
					for (const f of flakes) {
						const dx = f.x - x
						const dy = f.y - y
						const d = dx * dx + dy * dy
						if (d < bestD) {
							bestD = d
							best = { dx, dy }
						}
					}
					if (best !== null) {
						nx = snowClamp(best.dx / 170, -1, 1)
						ny = snowClamp(best.dy / 170, -1, 1)
					}
				}
				const life = still ? STILL_LIFE : liveliness(playT)
				const gaze = {
					yaw: TUNING.botRestYaw + nx * TUNING.botYaw + life.dYaw,
					pitch: TUNING.botRestPitch - ny * TUNING.botPitch + life.dPitch,
					roll: REST_ROLL + life.dRoll,
				}
				const poses = eyePoses(gaze, BALL, EYE_SPLIT)
				const lid = 0.06 + 0.94 * clamp01(life.lid)
				for (let i = 0; i < snowBotEyes.length; i++) {
					const node = snowBotEyes[i]
					if (node === null || node === undefined) continue
					const eye = poses[i]
					const was = snowBotPainted[i]
					if (eye.depth <= 0.02) {
						if (was.opacity !== '0') {
							node.setAttribute('opacity', '0')
							was.opacity = '0'
						}
						continue
					}
					const opacity = String(r2(clamp01(eye.depth / 0.12)))
					if (opacity !== was.opacity) {
						node.setAttribute('opacity', opacity)
						was.opacity = opacity
					}
					const matrix = `matrix(${r2(eye.a)},${r2(eye.b * lid)},${r2(eye.c)},${r2(eye.d * lid)},${r2(eye.x)},${r2(eye.y)})`
					if (matrix !== was.transform) {
						node.setAttribute('transform', matrix)
						was.transform = matrix
					}
				}
			}

			/** Throw one snow-dust mote into the air; the oldest goes when the pool is full. */
			const spawnSpray = (x, y, vx, vy, radius, life) => {
				if (spray.length >= SNOW_SPRAY_MAX) spray.shift()
				spray.push({ x, y, vx, vy, r: radius, life, max: life, alpha: 0.5 + Math.random() * 0.45 })
			}

			/**
			 * Follow the pointer across the page. The canvas takes no pointer events
			 * itself, so this listens on the window and never calls preventDefault:
			 * the page underneath keeps every click it had while the snow answers
			 * the gesture with a draught and a trail of loose dust.
			 * @param event - the pointer move.
			 */
			const onSnowPointerMove = (event) => {
				if (canvas === null || reduced.matches || event.pointerType === 'touch') return
				const x = Number(event.clientX)
				const y = Number(event.clientY)
				if (!Number.isFinite(x) || !Number.isFinite(y)) return
				if (!pointer.active) {
					pointer.active = true
					pointer.x = x
					pointer.y = y
					pointer.trailX = x
					pointer.trailY = y
					pointer.vx = 0
					pointer.vy = 0
					pointer.energy = 0.35
					return
				}
				const dx = x - pointer.x
				const dy = y - pointer.y
				pointer.vx = pointer.vx * 0.35 + dx * 0.65
				pointer.vy = pointer.vy * 0.35 + dy * 0.65
				pointer.x = x
				pointer.y = y
				const pace = Math.hypot(dx, dy)
				if (pace > 0.5) pointer.energy = Math.min(1, Math.max(pointer.energy, pace / 16))
				const trail = Math.hypot(x - pointer.trailX, y - pointer.trailY)
				if (trail >= 13) {
					pointer.trailX = x
					pointer.trailY = y
					const motes = trail > 34 ? 2 : 1
					for (let i = 0; i < motes; i++) {
						spawnSpray(
							x + (Math.random() - 0.5) * 7,
							y + (Math.random() - 0.5) * 7,
							-dx * 0.55 + (Math.random() - 0.5) * 26,
							-dy * 0.55 - 6 + (Math.random() - 0.5) * 18,
							0.7 + Math.random() * 1.2,
							0.28 + Math.random() * 0.24,
						)
					}
				}
			}

			/**
			 * A press in the snowfield throws a ring of dust and parts the flakes within
			 * reach. The listener is passive, so pressing a control still presses it.
			 */
			const onSnowPointerDown = (event) => {
				if (canvas === null || reduced.matches || event.pointerType === 'touch') return
				if (event.button !== undefined && event.button !== 0) return
				const x = Number(event.clientX)
				const y = Number(event.clientY)
				if (!Number.isFinite(x) || !Number.isFinite(y)) return
				pointer.active = true
				pointer.x = x
				pointer.y = y
				pointer.trailX = x
				pointer.trailY = y
				pointer.vx = 0
				pointer.vy = 0
				pointer.energy = 1
				for (let i = 0; i < SNOW_BURST_COUNT; i++) {
					const angle = (i / SNOW_BURST_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.35
					const speed = 42 + Math.random() * 132
					spawnSpray(
						x + Math.cos(angle) * 3,
						y + Math.sin(angle) * 3,
						Math.cos(angle) * speed,
						Math.sin(angle) * speed - 30,
						1.1 + Math.random() * 1.8,
						0.42 + Math.random() * 0.42,
					)
				}
				for (const f of flakes) {
					const dx = f.x - x
					const dy = f.y - y
					const distance = Math.hypot(dx, dy)
					if (distance >= 150 || distance <= 0.5) continue
					const falloff = 1 - distance / 150
					f.pushX += (dx / distance) * falloff * 260
					f.pushY += (dy / distance) * falloff * 260 - falloff * 24
				}
			}

			/** Leaving the window ends the draught; the dust already thrown finishes its fall. */
			const onSnowPointerLeave = () => {
				pointer.active = false
				pointer.energy = 0
				pointer.vx = 0
				pointer.vy = 0
			}

			/** Scan visible cards and controls, rebuilding stale caps and card frost. */
			const scanCards = (forceRebuild) => {
				const found = typeof document.querySelectorAll === 'function' ? [...document.querySelectorAll(SNOW_TARGET)] : []
				const seen = new Set(found)
				for (const [node] of cards) {
					if (!seen.has(node) || node.isConnected === false) cards.delete(node)
				}
				const frostPct = Math.round(snowClamp(TUNING.snowFrost, 0, 100))
				const frostScale = frostPct / 100
				const visible = []
				for (const node of found) {
					const rect = typeof node.getBoundingClientRect === 'function' ? node.getBoundingClientRect() : null
					const cardLike = typeof node.matches === 'function' && node.matches(SNOW_CARD)
					const control = !cardLike
					if (rect === null || !snowCardExposed(node, rect, viewW, viewH, control)) continue
					let entry = cards.get(node)
					if (entry === undefined) {
						const id = cardCounter++
						entry = {
							node,
							seed: (id * 2654435761) >>> 0,
							seedPhase: id * 1.732,
							capBins: new Float32Array(SNOW_CAP_BINS),
							cap: null,
							capKey: '',
							capDirty: true,
							lastCapBuild: -1,
							frost: null,
							glints: [],
							cacheKey: '',
							rect,
							radii: { tl: 20, tr: 20, br: 20, bl: 20 },
							dark: true,
							tabSpan: null,
							cardLike,
							capScale: control ? snowClamp(rect.height / 120, 0.24, 0.62) : 1,
						}
						cards.set(node, entry)
					}
					entry.rect = rect
					entry.radii = snowCardRadii(node, rect.width, rect.height)
					entry.dark = snowIsDark(node)
					entry.cardLike = cardLike
					entry.capScale = control ? snowClamp(rect.height / 120, 0.24, 0.62) : 1

					// Read any visible next-prompts tab standing on the card's top edge.
					const tab = typeof node.querySelector === 'function' ? node.querySelector(SNOW_TAB) : null
					if (tab !== null && typeof tab.getBoundingClientRect === 'function') {
						const tr = tab.getBoundingClientRect()
						entry.tabSpan = tr.width > 0 && tr.height > 0
							? { left: tr.left - rect.left, right: tr.right - rect.left }
							: null
					} else {
						entry.tabSpan = null
					}

					const rw = Math.round(rect.width)
					const rh = Math.round(rect.height)
					const rKey = `${Math.round(entry.radii.tl)},${Math.round(entry.radii.tr)},${Math.round(entry.radii.br)},${Math.round(entry.radii.bl)}`
					const tabKey = entry.tabSpan === null ? '' : `${Math.round(entry.tabSpan.left)}:${Math.round(entry.tabSpan.right)}`
					const capKey = `${rw}x${rh}:${rKey}:${dpr}:${entry.dark ? 1 : 0}:${tabKey}:${entry.capScale.toFixed(2)}`
					const crystalKey = Math.round(tpsTarget * 20)
					const key = `${rw}x${rh}:${rKey}:${dpr}:${entry.dark ? 1 : 0}:${frostPct}:${crystalKey}`
					if (rich && (forceRebuild || entry.capKey !== capKey || entry.cap === null)) {
						entry.cap = snowBuildCap(entry, dpr)
						entry.capKey = capKey
						entry.capDirty = false
					}
					if (rich && entry.cardLike && (forceRebuild || entry.cacheKey !== key || entry.frost === null)) {
						const built = snowBuildFrost(rect.width, rect.height, entry.radii, dpr, entry.dark, frostScale, tpsTarget, entry.seed)
						entry.frost = built.canvas
						entry.glints = built.glints
						entry.cacheKey = key
					} else if (!entry.cardLike) {
						entry.frost = null
						entry.glints = []
						entry.cacheKey = ''
					}
					visible.push(entry)
				}
				// Land on the highest surface first. DOM order would otherwise let a
				// button inside a card swallow a flake before the card's top ridge.
				visible.sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left)
				activeCards = visible
			}

			/** Paint one frame at timestamp `stamp` (ms). */
			const render = (stamp) => {
				if (canvas === null || ctx2d === null) return
				fitViewport()
				if (startedAt < 0) startedAt = stamp
				const dt = lastStamp > 0 ? Math.min(0.06, Math.max(0, (stamp - lastStamp) / 1000)) : 0
				lastStamp = stamp
				const elapsed = (stamp - startedAt) / 1000

				// Let the shell's displayed decode speed size the falling snow and its
				// crystalline frost before the card cache decides whether to rebuild.
				syncTpsScale(stamp, dt)

				// Re-scan cards every ~250ms, and refresh live positions every frame so
				// scrolling, resizing, or multiline typing stays pixel-locked.
				if (lastScan < 0 || stamp - lastScan > 250) {
					scanPet()
					scanCards(false)
					scanSnowBot()
					lastScan = stamp
				} else {
					for (const entry of activeCards) {
						if (entry.node.isConnected && typeof entry.node.getBoundingClientRect === 'function') {
							entry.rect = entry.node.getBoundingClientRect()
						}
					}
				}

				// Let the pointer's draught fade between moves, and let the dust it
				// kicked up fall back through the snowfield under its own weight.
				if (dt > 0) {
					const rest = Math.exp(-dt * 11)
					pointer.vx *= rest
					pointer.vy *= rest
					pointer.energy *= Math.exp(-dt * 2.4)
					for (let i = spray.length - 1; i >= 0; i--) {
						const p = spray[i]
						p.life -= dt
						if (p.life <= 0) {
							spray.splice(i, 1)
							continue
						}
						p.vy += 92 * dt
						const drag = Math.exp(-dt * 2.2)
						p.vx *= drag
						p.vy *= drag
						p.x += p.vx * dt
						p.y += p.vy * dt
					}
				}

				// Advance falling flakes and settle any that meet a surface's top edge.
				const wind = Math.sin(elapsed * 0.24) * 7
				if (!reduced.matches && dt > 0) {
					const pointerMotion = pointer.active ? Math.min(1, Math.hypot(pointer.vx, pointer.vy) / 14) : 0
					const draught = pointer.active ? 30 + pointerMotion * 230 + pointer.energy * 70 : 0
					const pushEase = 1 - Math.exp(-dt * (pointer.active ? 12 : 2.4))
					for (let i = 0; i < flakes.length; i++) {
						const f = flakes[i]
						let targetPushX = 0
						let targetPushY = 0
						if (pointer.active) {
							const dx = f.x - pointer.x
							const dy = f.y - pointer.y
							const distance = Math.hypot(dx, dy)
							if (distance < SNOW_POINTER_RADIUS && distance > 0.001) {
								const falloff = 1 - distance / SNOW_POINTER_RADIUS
								const force = falloff * falloff * draught * (0.55 + f.z * 0.55)
								const nx = dx / distance
								const ny = dy / distance
								// Outward and a little around the pointer: a draught, not a wall.
								targetPushX = (nx * 0.82 - ny * 0.57) * force
								targetPushY = (nx * 0.57 + ny * 0.82) * force
							}
						}
						f.pushX += (targetPushX - f.pushX) * pushEase
						f.pushY += (targetPushY - f.pushY) * pushEase
						f.y += (f.vy + f.pushY) * dt
						f.x += (f.vx + f.pushX + wind * (0.45 + f.z * 0.55) + Math.sin(elapsed * f.swayFreq + f.swayPhase) * f.swayAmp) * dt

						if (f.x < -8) f.x = viewW + 6
						else if (f.x > viewW + 8) f.x = -6

						// Check collision against each visible surface's top snow ridge.
						let landed = false
						for (let c = 0; c < activeCards.length; c++) {
							const entry = activeCards[c]
							const r = entry.rect
							// The list is top-sorted: everything below the flake's reach can
							// stop the walk, and everything far above it is not a landing yet.
							if (r.top > f.y + 14) break
							if (f.y < r.top - SNOW_CAP_HEADROOM) continue
							if (f.x < r.left || f.x > r.right) continue
							const padL = entry.radii.tl * 0.2
							const padR = entry.radii.tr * 0.2
							if (f.x < r.left + padL || f.x > r.right - padR) continue
							const localX = f.x - r.left
							const u = (localX - padL) / Math.max(1, r.width - padL - padR)
							const surface = snowCardTopY(localX, r.width, r.top, entry.radii.tl, entry.radii.tr)
							const capH = snowCapThickness(u, localX, r.width, entry.radii.tl, entry.radii.tr, entry.seedPhase, entry.capBins, entry.tabSpan, entry.capScale)
							if (f.y >= surface - capH - 1 && f.y <= r.top + 14) {
								snowDeposit(entry.capBins, u, 0.22 + f.z * 0.30)
								entry.capDirty = true
								if (puffs.length < 24) {
									puffs.push({ x: f.x, y: surface - capH, r: f.r * tpsScale * 1.4, life: 0.36, max: 0.36 })
								}
								landed = true
								break
							}
						}

						// The pet is another surface: a flake entering her body disappears
						// there and asks her bundle for a reaction. The event is throttled so
						// a dense flurry cannot turn into a clip carousel.
						if (!landed && petTarget !== null && petTarget.node.isConnected !== false) {
							const r = petTarget.rect
							const nx = (f.x - (r.left + r.width * 0.5)) / (r.width * 0.5)
							const ny = (f.y - (r.top + r.height * 0.5)) / (r.height * 0.5)
							if (nx * nx + ny * ny <= 1) {
								landed = true
								if (stamp - lastPetHitAt >= SNOW_PET_REACT_MS) {
									lastPetHitAt = stamp
									if (typeof window.CustomEvent === 'function') {
										petTarget.node.dispatchEvent(new window.CustomEvent(SNOW_PET_EVENT, {
											bubbles: true,
											detail: { x: f.x - r.left, y: f.y - r.top, size: f.r },
										}))
									}
								}
							}
						}

						if (landed || f.y > viewH + 8) {
							flakes[i] = snowMakeFlake(viewW, viewH, false)
						}
					}

					// Advance landing micro-puffs.
					for (let i = puffs.length - 1; i >= 0; i--) {
						puffs[i].life -= dt
						if (puffs[i].life <= 0) puffs.splice(i, 1)
					}
				}

				// Stub-DOM fallback: only calls the minimal 2D surface stubbed in verify.mjs.
				if (!rich) {
					ctx2d.clearRect(0, 0, canvas.width, canvas.height)
					ctx2d.fillStyle = 'rgb(240,247,255)'
					for (let i = 0; i < flakes.length; i++) {
						const f = flakes[i]
						ctx2d.globalAlpha = f.alpha
						ctx2d.beginPath()
						ctx2d.arc(f.x * dpr, f.y * dpr, f.r * tpsScale * dpr, 0, Math.PI * 2)
						ctx2d.fill()
					}
					ctx2d.globalAlpha = 1
					return
				}

				const pageDark = activeCards.length > 0 ? activeCards[0].dark : snowIsDark(null)
				ctx2d.clearRect(0, 0, canvas.width, canvas.height)
				ctx2d.save()
				ctx2d.scale(dpr, dpr)

				/* ---- 1. Falling snowflakes (excluding every card/control interior) ---- */
				const flakeRgb = pageDark ? '242,248,255' : '128,168,218'
				const flakeSprite = pageDark ? darkFlakeSprite : lightFlakeSprite
				ctx2d.fillStyle = `rgb(${flakeRgb})`
				for (let i = 0; i < flakes.length; i++) {
					const f = flakes[i]
					let insideCard = false
					for (let c = 0; c < activeCards.length; c++) {
						const r = activeCards[c].rect
						if (f.x >= r.left && f.x <= r.right && f.y >= r.top && f.y <= r.bottom) {
							insideCard = true
							break
						}
					}
					if (insideCard) continue

					const shimmer = reduced.matches ? 1 : 0.88 + 0.12 * Math.sin(elapsed * f.twinkleFreq + f.twinklePhase)
					const alpha = f.alpha * shimmer * (pageDark ? 0.96 : 0.72)

					const flakeR = f.r * tpsScale
					if (flakeR > 1.35 && flakeSprite !== null) {
						const rad = flakeR * 1.65
						ctx2d.globalAlpha = alpha
						ctx2d.drawImage(flakeSprite, f.x - rad, f.y - rad, rad * 2, rad * 2)
					} else {
						ctx2d.globalAlpha = alpha
						ctx2d.beginPath()
						ctx2d.arc(f.x, f.y, flakeR, 0, Math.PI * 2)
						ctx2d.fill()
					}
				}
				ctx2d.globalAlpha = 1

				/* ---- 2. Cards and controls: cached top snow drift + card corner frost ---- */
				const freezeIn = reduced.matches ? 1 : 0.55 + 0.45 * snowSmooth(0, 0.65, elapsed)
				const frostScale = snowClamp(TUNING.snowFrost, 0, 100) / 100

				for (let c = 0; c < activeCards.length; c++) {
					const entry = activeCards[c]
					const r = entry.rect

					// Refresh cached snow cap at most once every 300ms after flake landings.
					if (entry.capDirty && (entry.lastCapBuild < 0 || stamp - entry.lastCapBuild > 300)) {
						entry.cap = snowBuildCap(entry, dpr)
						entry.capDirty = false
						entry.lastCapBuild = stamp
					}

					// 2a. Sculpted white snow cap hugging the surface's rounded top edge.
					if (entry.cap !== null) {
						ctx2d.drawImage(entry.cap.canvas, r.left, r.top - entry.cap.offsetY, entry.cap.width, entry.cap.height)
					}

					// 2b. Cards get cached high-DPI dendritic frost, rime & an icy rim.
					if (frostScale > 0.005 && entry.frost !== null) {
						ctx2d.save()
						ctx2d.globalAlpha = freezeIn
						ctx2d.drawImage(entry.frost, r.left, r.top, r.width, r.height)

						// Subtle living pinpoint micro-glints nestled inside the corner frost.
						const glintSprite = entry.dark ? darkGlintSprite : lightGlintSprite
						if (!reduced.matches && entry.glints.length > 0 && glintSprite !== null) {
							for (let g = 0; g < entry.glints.length; g++) {
								const pt = entry.glints[g]
								const pulse = Math.pow(0.5 + 0.5 * Math.sin(elapsed * pt.speed + pt.phase), 5)
								const ga = pulse * 0.62 * pt.strength * frostScale * freezeIn
								if (ga < 0.05) continue
								const gx = r.left + pt.x
								const gy = r.top + pt.y
								const rad = pt.size * tpsScale * (1.2 + 0.7 * pulse)
								ctx2d.globalAlpha = ga
								ctx2d.drawImage(glintSprite, gx - rad, gy - rad, rad * 2, rad * 2)
							}
						}
						ctx2d.restore()
					}
				}

				/* ---- 2c. Loose dust the pointer brushed up and clicks threw ---- */
				if (spray.length > 0) {
					const dustSprite = pageDark ? darkGlintSprite : lightGlintSprite
					for (let i = 0; i < spray.length; i++) {
						const p = spray[i]
						const t = p.life / p.max
						const radius = p.r * (1.2 - t * 0.35)
						ctx2d.globalAlpha = Math.min(1, t * 1.6) * p.alpha
						if (dustSprite !== null) {
							const rad = radius * 2.6
							ctx2d.drawImage(dustSprite, p.x - rad, p.y - rad, rad * 2, rad * 2)
						} else {
							ctx2d.fillStyle = pageDark ? 'rgb(242,248,255)' : 'rgb(128,168,218)'
							ctx2d.fillRect(p.x - radius, p.y - radius, radius * 2, radius * 2)
						}
					}
					ctx2d.globalAlpha = 1
				}

				/* ---- 3. Soft landing sparkles on the snow cap crest ---- */
				for (let i = 0; i < puffs.length; i++) {
					const p = puffs[i]
					const t = p.life / p.max
					ctx2d.fillStyle = `rgba(255,255,255,${(t * 0.55).toFixed(3)})`
					ctx2d.beginPath()
					ctx2d.arc(p.x, p.y, p.r * (1 + (1 - t) * 0.8), 0, Math.PI * 2)
					ctx2d.fill()
				}

				ctx2d.restore()
				updateSnowBot(elapsed)
			}

			const stopLoop = () => {
				if (frame !== 0) {
					cancelAnimationFrame(frame)
					frame = 0
				}
			}

			const tick = (stamp) => {
				frame = 0
				if (disposed || canvas === null) return
				if (!document.hidden && (lastStamp === 0 || stamp - lastStamp >= SNOW_FRAME_MS)) render(stamp)
				if (!reduced.matches && !document.hidden) {
					frame = requestAnimationFrame(tick)
				}
			}

			const startLoop = () => {
				stopLoop()
				if (disposed || canvas === null) return
				lastStamp = 0
				if (reduced.matches) {
					render(typeof performance !== 'undefined' ? performance.now() : 0)
					return
				}
				if (!document.hidden) {
					frame = requestAnimationFrame(tick)
				}
			}

			/** Mount the viewport canvas when snow is enabled. */
			const mountCanvas = () => {
				if (canvas !== null) return
				canvas = document.createElement('canvas')
				canvas.className = SNOW_CLASS
				canvas.setAttribute('aria-hidden', 'true')
				document.body.appendChild(canvas)
				ctx2d = canvas.getContext('2d')
				rich = ctx2d !== null
					&& typeof ctx2d.save === 'function'
					&& typeof ctx2d.createLinearGradient === 'function'
					&& typeof ctx2d.createRadialGradient === 'function'
					&& typeof ctx2d.drawImage === 'function'
				if (rich) {
					darkFlakeSprite = snowBuildSprite('242,248,255')
					lightFlakeSprite = snowBuildSprite('128,168,218')
					darkGlintSprite = snowBuildSprite('255,255,255')
					lightGlintSprite = snowBuildSprite('118,176,242')
					mountSnowBot()
				}
				startedAt = -1
				lastScan = -1
				// Read the current speed before the first card scan so a session opened
				// with an existing TPS reading builds its frost at the right size
				// immediately instead of flashing the neutral level for one scan.
				syncTpsScale(0, 0)
				fitViewport()
				scanCards(true)
				if (rich) {
					scanSnowBot()
					updateSnowBot(0)
				}
				startLoop()
			}

			/** Tear down the viewport canvas and card caches when snow is off. */
			const unmountCanvas = () => {
				stopLoop()
				unmountSnowBot()
				if (canvas !== null) {
					canvas.remove()
					canvas = null
				}
				ctx2d = null
				rich = false
				darkFlakeSprite = null
				lightFlakeSprite = null
				darkGlintSprite = null
				lightGlintSprite = null
				cards.clear()
				activeCards = []
				flakes = []
				puffs = []
				viewW = 0
				viewH = 0
				tpsScale = 1
				tpsTarget = 1
				lastTpsRead = -Infinity
				petTarget = null
				lastPetHitAt = -Infinity
				pointer.active = false
				pointer.vx = 0
				pointer.vy = 0
				pointer.energy = 0
				spray = []
			}

			const syncEnabled = () => {
				if (disposed) return
				if (TUNING.snowEnabled >= 0.5) {
					if (canvas === null) mountCanvas()
					else {
						lastScan = -1
						scanCards(true)
						if (reduced.matches) render(typeof performance !== 'undefined' ? performance.now() : 0)
					}
				} else {
					unmountCanvas()
				}
			}

			const onResize = () => {
				if (canvas === null) return
				fitViewport()
				lastScan = -1
				scanCards(false)
				if (reduced.matches) render(typeof performance !== 'undefined' ? performance.now() : 0)
			}

			const onVisibility = () => {
				if (canvas === null) return
				if (document.hidden) stopLoop()
				else startLoop()
			}

			const onMotion = () => {
				if (canvas === null) return
				startLoop()
			}

			// Watch dark-theme flips on `body[data-ds-dark-theme]` so frost and snow
			// adapt immediately when the user switches between light and dark themes.
			let themeWatch = null
			if (typeof MutationObserver === 'function') {
				themeWatch = new MutationObserver(() => {
					if (canvas === null) return
					lastScan = -1
					scanCards(true)
					if (reduced.matches) render(typeof performance !== 'undefined' ? performance.now() : 0)
				})
				themeWatch.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
			}

			window.addEventListener('resize', onResize)
			document.addEventListener('visibilitychange', onVisibility)
			window.addEventListener('pointermove', onSnowPointerMove, { passive: true })
			window.addEventListener('pointerdown', onSnowPointerDown, { passive: true })
			document.addEventListener('pointerleave', onSnowPointerLeave, { passive: true })
			reduced.addEventListener?.('change', onMotion)
			watchTuning(ctx, syncEnabled)
			syncEnabled()

			return () => {
				disposed = true
				unmountCanvas()
				themeWatch?.disconnect()
				themeWatch = null
				window.removeEventListener('resize', onResize)
				document.removeEventListener('visibilitychange', onVisibility)
				window.removeEventListener('pointermove', onSnowPointerMove)
				window.removeEventListener('pointerdown', onSnowPointerDown)
				document.removeEventListener('pointerleave', onSnowPointerLeave)
				reduced.removeEventListener?.('change', onMotion)
			}
		}

		/**
		 * Snowfall, top snow drift, and composer frost: one effect that mounts its
		 * viewport canvas while `snowEnabled` is on and removes every trace when
		 * turned off or disposed.
		 */
		feature({
			id: 'snow',
			effects: [{ label: 'purifier: snowfall', build: installSnow }],
		})
