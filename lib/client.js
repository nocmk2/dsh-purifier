/**
 * Purifier — browser half.
 *
 * This file is the artifact's banner: the first fragment of the concatenation
 * `assemble.mjs` writes into `lib/client.js`, and the one that opens the
 * registration every later fragment lives inside. It is written directly
 * against the two contracts the shell enforces — an out-of-tree profile bundle
 * has no tsdown face.
 *
 *   1. `window.__ModuleLoader__.load({ id, factory })` only registers the
 *      factory; `id` must equal this package's name because that is the row id
 *      the boot graph carries. Module bodies (and any CSS injection) belong
 *      inside the factory, which materializes on first import.
 *   2. The materialized exports are an ordinary Cordis plugin face (`apply`,
 *      with `inject` for the services it reads), plus one handle the self-check
 *      regenerates this package's logo files from. The only imports are baseline
 *      module-table externals: `react`, `react/jsx-runtime`.
 *
 * The bundle contributes four things: a stylesheet, one occupant for the
 * sidebar's brand mark — a bot whose gaze follows the pointer, in the box the
 * shipped whale mark used to fill — the bundle's own configuration form on the
 * Plugins page, which is where the host half's knobs are edited, and the vim
 * layer that drives the whole shell from the keyboard. The logo is not one of
 * them: it is a file this module writes (`icon.svg`), which the shell's plugin
 * inventory reads out of the manifest without ever mounting the bundle in a
 * page. Each of the four is one file under `src/`; see the README's Layout.
 */

/** This package's name, which is also the loader id and the bundle's slot key. */
const PACKAGE = 'dsh-purifier'

window.__ModuleLoader__.load({
	id: PACKAGE,
	factory: (require) => {
		var module = { exports: {} }
		var exports = module.exports
		Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
		const { jsx, jsxs } = require('react/jsx-runtime')
		const { useEffect, useId, useRef, useState } = require('react')

		/* ---------------------------------------------------------- the features */

		/**
		 * Every feature this bundle contributes, in the order the files under
		 * `src/` declare them. A feature owns its own stylesheet fragments, its own
		 * effects and its own slot claims, and appends itself here; `apply` walks
		 * this table and never learns a name, so a session adding a feature adds a
		 * file and meets no other session's edits.
		 */
		const FEATURES = []

		/**
		 * Register one feature, contributed for as long as this plugin is mounted.
		 * @param definition - what the feature contributes: the `id` a failure names
		 * it by, the `effects` to install (each with the label cordis reports and
		 * the builder it runs), the `slots` to claim (`name` to inject into,
		 * `options` as the shell's registration takes them, `occupant` to render),
		 * and a `setup` for what is neither.
		 */
		function feature(definition) {
			FEATURES.push(definition)
		}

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

		/* -------------------------------------------------------------- the knobs */

		/**
		 * The knobs, with the defaults the host half declares. The settings
		 * projection replaces them in place, so every use site below reads the
		 * current value rather than a constant.
		 */
		const TUNING = {
			orbSpin: 2.2,
			orbParticles: 48,
			glowBreath: 2.6,
			glowDrift: 7,
			botYaw: 16,
			botPitch: 13,
			vimEnabled: 1,
			vimAutoInsert: 1,
			vimSequenceMs: 900,
		}
		/**
		 * The declared defaults, kept apart from the live table: the projection
		 * overwrites `TUNING` in place, so by the time someone presses "Use
		 * defaults" that table holds whatever the host last served. These are the
		 * values the bundle patch ships, and what the form offers as defaults.
		 */
		const DEFAULTS = Object.freeze({ ...TUNING })
		/**
		 * The range each knob's form enforces, mirroring the host half's declared
		 * bounds. The host clamps what it persists, but the browser half also
		 * reads values straight out of the settings projection, so it clamps
		 * again: a value that got past the form must not be able to build a NaN
		 * lattice, or an `animation` declaration the CSS parser throws away.
		 * verify.mjs fails if these ranges drift from the host's.
		 */
		const BOUNDS = {
			orbSpin: [0, 8],
			orbParticles: [12, 200],
			glowBreath: [0.4, 12],
			glowDrift: [0, 60],
			botYaw: [0, 60],
			botPitch: [0, 60],
			vimEnabled: [0, 1],
			vimAutoInsert: [0, 1],
			vimSequenceMs: [200, 3000],
		}
		/**
		 * The row id the bundle patch declares. It is the Loader entry's id, and
		 * the settings service keys a plugin's configuration by that id — so this
		 * one string is both the row the shell mounts and the namespace the form
		 * is served under.
		 */
		const NAMESPACE = 'purifier'
		/**
		 * The two keys the Plugins page dispatches a bundle's configuration under:
		 * the bundle's own section by package name, and one row's page by
		 * `<package name>#<row id>`.
		 */
		const BUNDLE_KEY = PACKAGE
		const ROW_KEY = `${PACKAGE}#${NAMESPACE}`
		/**
		 * The form's rows: the knob, the label it shows, and the step its input
		 * takes. Keys follow the host half's field order — that order is the form's
		 * row order — and verify.mjs fails if this table and the host's Config stop
		 * naming the same knobs.
		 */
		const KNOBS = [
			{ key: 'orbSpin', label: 'Orb spin (rad/s)', step: 0.1 },
			{ key: 'orbParticles', label: 'Orb particles', step: 1 },
			{ key: 'glowBreath', label: 'Glow breath (s)', step: 0.1 },
			{ key: 'glowDrift', label: 'Glow drift (s)', step: 0.1 },
			{ key: 'botYaw', label: 'Bot gaze yaw (°)', step: 1 },
			{ key: 'botPitch', label: 'Bot gaze pitch (°)', step: 1 },
			{ key: 'vimEnabled', label: 'Vim keys (0 or 1)', step: 1 },
			{ key: 'vimAutoInsert', label: 'Vim: type in new fields (0 or 1)', step: 1 },
			{ key: 'vimSequenceMs', label: 'Vim key sequence (ms)', step: 50 },
		]
		/**
		 * What each knob does, in the host half's own words: the `description` its
		 * Config declares, which the shell's schema-derived page has room for and
		 * this form does not. The browser half cannot read a Config, only the
		 * values the settings service projects, so this is a copy — and verify.mjs
		 * fails when it stops matching the host's field, the way it compares the
		 * defaults and the ranges for the same reason.
		 */
		const HINTS = {
			orbSpin: 'Orb yaw rate in radians per second; one turn takes 2*pi / orbSpin seconds',
			orbParticles: 'Particles on the orb sphere',
			glowBreath: 'Seconds per breath of the running row glow',
			glowDrift: 'Seconds for the glow gradient to travel its edge, or 0 to hold it still',
			botYaw: 'Degrees the bot gaze turns toward the pointer, horizontally',
			botPitch: 'Degrees the bot gaze turns toward the pointer, vertically',
			vimEnabled: 'Vim keys over the whole shell; 1 on, 0 off',
			vimAutoInsert: 'Typing mode when the shell focuses a text field other than the composer',
			vimSequenceMs: 'Milliseconds a two-key command such as gg waits for its second key',
		}

		/* ------------------------------------------------------------- geometry */

		/**
		 * The eyes are painted on a sphere, not laid flat: each one takes the
		 * sphere's tangent frame at its own position and is projected
		 * orthographically, so its compression and tilt near the limb follow from
		 * the geometry instead of being animated.
		 *
		 * The model and its constants are bloub's (`../bloub`, `src/bot/face.ts`);
		 * they are measurements of the x.ai reference video, not choices — the eye
		 * nearer the limb measures 0.69 of the far one, which is exactly that
		 * model's depth factor at that distance from the centre. Rounding them
		 * breaks the resemblance, so they travel unchanged.
		 */
		const EYE_SPLIT = 15.46
		const EYE_W = 0.186
		const EYE_H = 0.412
		/** Rest orientation; the pointer aims the head around it. */
		const REST_GAZE = { yaw: 28.49, pitch: 28.62, roll: -13 }

		/** Ball radius in user units, and the half canvas that keeps a margin. */
		const BALL = 100
		const VIEWBOX = 112
		/** Exponential follow constant for the pointer, in seconds. */
		const FOLLOW_TAU = 0.12
		/** Time constant of a blink, and the schedule it repeats on. */
		const BLINK_DUR = 0.18
		const BLINK_SPAN = 900

		/** Round to two decimals: halves the weight of the strings written per frame. */
		const r2 = (v) => Math.round(v * 100) / 100
		const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)

		/**
		 * Rotate two vectors of an orthonormal frame inside their common plane.
		 * @param u - first axis.
		 * @param v - second axis.
		 * @param angle - rotation in radians.
		 * @returns the rotated pair.
		 */
		function spin(u, v, angle) {
			const c = Math.cos(angle)
			const s = Math.sin(angle)
			return [
				[u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s],
				[v[0] * c - u[0] * s, v[1] * c - u[1] * s, v[2] * c - u[2] * s],
			]
		}

		const deg = (d) => (d * Math.PI) / 180

		/**
		 * Head frame, then one frame per eye. Screen frame: x right, y down, z
		 * toward the viewer. Index 0 is the inner eye, 1 the outer one.
		 * @param gaze - head orientation in degrees.
		 * @param scale - ball radius in user units.
		 * @param split - half the eye separation, in degrees on the sphere.
		 * @returns both eye poses, each with its tangent matrix and normal depth.
		 */
		function eyePoses(gaze, scale, split) {
			let f = [0, 0, 1]
			let right = [1, 0, 0]
			let down = [0, 1, 0]
			// Yaw swings forward toward right; pitch swings forward toward up,
			// which is the opposite of down; roll tilts the head in its own plane.
			;[f, right] = spin(f, right, deg(gaze.yaw))
			;[down, f] = spin(down, f, deg(gaze.pitch))
			;[right, down] = spin(right, down, deg(gaze.roll))
			const build = (side) => {
				const [ef, er] = spin(f, right, deg(split * side))
				return { x: ef[0] * scale, y: ef[1] * scale, a: er[0], b: er[1], c: down[0], d: down[1], depth: ef[2] }
			}
			return [build(-1), build(1)]
		}

		/**
		 * Capsule outline centred on the origin, tall along y.
		 * @param w - width.
		 * @param h - height.
		 * @returns an SVG path.
		 */
		function capsulePath(w, h) {
			const hw = Math.max(w, 0.01) / 2
			const hh = Math.max(h, 0.01) / 2
			const r = Math.min(hw, hh)
			return `M${r2(-hw)} ${r2(-hh + r)}`
				+ `A${r2(r)} ${r2(r)} 0 0 1 ${r2(-hw + r)} ${r2(-hh)}`
				+ `L${r2(hw - r)} ${r2(-hh)}`
				+ `A${r2(r)} ${r2(r)} 0 0 1 ${r2(hw)} ${r2(-hh + r)}`
				+ `L${r2(hw)} ${r2(hh - r)}`
				+ `A${r2(r)} ${r2(r)} 0 0 1 ${r2(hw - r)} ${r2(hh)}`
				+ `L${r2(-hw + r)} ${r2(hh)}`
				+ `A${r2(r)} ${r2(r)} 0 0 1 ${r2(-hw)} ${r2(hh - r)}Z`
		}

		/**
		 * Sum of three sines at a shared period: a drift that never visibly
		 * repeats, and a pure function of time, so a paused bot resumes on the
		 * same image it would have reached anyway.
		 * @param t - seconds.
		 * @param period - seconds per cycle.
		 * @param seed - phase offset.
		 * @returns a value in about -1..1.
		 */
		function loopNoise(t, period, seed) {
			const p = (t / period) * Math.PI * 2
			return 0.55 * Math.sin(p + seed) + 0.3 * Math.sin(2 * p + seed * 1.7 + 1.1) + 0.15 * Math.sin(3 * p + seed * 2.3 + 2.4)
		}

		/**
		 * Deterministic blink schedule, drawn once: same times on every mount.
		 * @returns blink start times in seconds, ascending.
		 */
		const BLINKS = (() => {
			const out = []
			let a = 0x5eed
			const rng = () => {
				a = (a + 0x6d2b79f5) >>> 0
				let t = Math.imul(a ^ (a >>> 15), 1 | a)
				t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
				return ((t ^ (t >>> 14)) >>> 0) / 4294967296
			}
			let t = 1.4
			while (t < BLINK_SPAN) {
				out.push(t)
				// 1.9 to 4.6 seconds apart, with an occasional double blink
				t += 1.9 + rng() * 2.7
				if (rng() < 0.18) {
					out.push(t)
					t += 0.24
				}
			}
			return out
		})()

		/**
		 * Eye opening at one instant: fast close, slower reopen, then held open.
		 * The schedule repeats, so a long-lived sidebar keeps blinking.
		 *
		 * The blink in force is the last one that has started, and the schedule
		 * is ascending, so this is a binary search: the scan it replaces walked
		 * up to every blink of the cycle on every frame of every mounted bot.
		 * @param t - seconds since mount.
		 * @returns 1 open, 0 closed.
		 */
		function blinkLid(t) {
			const cycle = t % BLINK_SPAN
			let low = 0
			let high = BLINKS.length - 1
			let started = -1
			while (low <= high) {
				const mid = (low + high) >> 1
				if (BLINKS[mid] <= cycle) {
					started = mid
					low = mid + 1
				} else {
					high = mid - 1
				}
			}
			if (started < 0) return 1
			const k = (cycle - BLINKS[started]) / BLINK_DUR
			return k <= 1 ? (k < 0.45 ? 1 - k / 0.45 : (k - 0.45) / 0.55) : 1
		}

		/**
		 * Idle life as pure offsets from the current pose. Bloub also drifts and
		 * breathes the body; both are under 0.7% of the radius, which is a
		 * fraction of a pixel in a mark this size, so only the gaze and the lids
		 * are carried over.
		 * @param t - seconds since mount.
		 * @returns gaze offsets in degrees and the lid opening.
		 */
		function liveliness(t) {
			return {
				dYaw: loopNoise(t, 11.3, 0.4) * 5.5 + loopNoise(t, 3.7, 2.1) * 1.6,
				dPitch: loopNoise(t, 9.1, 1.3) * 4.2 + loopNoise(t, 4.3, 0.7) * 1.3,
				dRoll: loopNoise(t, 13.7, 3.2) * 2.2,
				lid: blinkLid(t),
			}
		}

		/** The idle pose, for a viewer who asked for reduced motion. */
		const STILL_LIFE = { dYaw: 0, dPitch: 0, dRoll: 0, lid: 1 }

		/* ----------------------------------------------------------------- bot */

		/** Presentation-only hooks for the mark's occupant; see the stylesheet. */
		const BOT_CLASS = 'dsh-purifier-bot'

		/** One eye outline, in ball-radius units; placed by a per-frame matrix. */
		const EYE_PATH = capsulePath(EYE_W * BALL, EYE_H * BALL)

		/**
		 * The mark's occupant: a ball with two eyes punched through it, aimed at
		 * the pointer.
		 *
		 * Eyes are real holes in the silhouette rather than shapes painted on it,
		 * so a gaze that slides toward the limb is clipped by the body the way a
		 * hole would be. Two instances can be mounted at once (the expanded
		 * brand row and the collapsed rail), so the mask carries its own id.
		 *
		 * The animation runs outside React: a frame writes two attributes on two
		 * paths, which is not worth a reconciliation per frame on an element that
		 * stays mounted for the life of the window.
		 * @param props - host-supplied mark presentation.
		 * @returns the bot element tree.
		 */
		function BrandBot({ size = 24 }) {
			const host = useRef(null)
			const eyeA = useRef(null)
			const eyeB = useRef(null)
			const maskId = 'purifier-bot-' + useId().replace(/[^a-zA-Z0-9_-]/g, '')

			useEffect(() => {
				const svg = host.current
				if (svg === null || typeof window === 'undefined') return () => {}
				const eyes = [eyeA.current, eyeB.current]
				const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

				/**
				 * The mark's box. Re-measured at the top of a frame that follows a
				 * move, never inside the event that reports it: a pointer arrives
				 * far more often than a frame, and every measurement forces layout.
				 */
				let box = svg.getBoundingClientRect()
				let boxStale = false
				const measure = () => { boxStale = true }

				/** What each eye was last painted with, so a frame writes only what
				 * moved rather than the whole pose. */
				const painted = [
					{ opacity: null, transform: null },
					{ opacity: null, transform: null },
				]

				let pointer = null
				let wantX = 0
				let wantY = 0
				let aimX = 0
				let aimY = 0
				let last = 0
				let raf = 0

				const paint = (t, nx, ny) => {
					const life = reduced.matches ? STILL_LIFE : liveliness(t)
					const gaze = {
						yaw: REST_GAZE.yaw + nx * TUNING.botYaw + life.dYaw,
						// Screen y grows downward while a positive pitch looks up.
						pitch: REST_GAZE.pitch - ny * TUNING.botPitch + life.dPitch,
						roll: REST_GAZE.roll + life.dRoll,
					}
					const poses = eyePoses(gaze, BALL, EYE_SPLIT)
					// A blink is a vertical squash on screen, so it scales the
					// tangent frame's second column and nothing else.
					const lid = 0.06 + 0.94 * clamp01(life.lid)
					for (let i = 0; i < 2; i++) {
						const node = eyes[i]
						if (node === null) continue
						const eye = poses[i]
						const was = painted[i]
						if (eye.depth <= 0.02) {
							// Past the limb: the sphere turned the eye away.
							if (was.opacity !== '0') {
								node.setAttribute('opacity', '0')
								was.opacity = '0'
							}
							continue
						}
						// Only what moved is written: with a still pointer under
						// reduced motion consecutive frames draw the identical pose,
						// and the later ones write nothing at all.
						const opacity = String(r2(clamp01(eye.depth / 0.12)))
						if (opacity !== was.opacity) {
							node.setAttribute('opacity', opacity)
							was.opacity = opacity
						}
						const transform = `matrix(${r2(eye.a)},${r2(eye.b * lid)},${r2(eye.c)},${r2(eye.d * lid)},${r2(eye.x)},${r2(eye.y)})`
						if (transform !== was.transform) {
							node.setAttribute('transform', transform)
							was.transform = transform
						}
					}
				}

				const onPointerMove = (event) => {
					// A lifted finger leaves no cursor behind: following the last
					// touch would read as a bug, so touch never aims.
					if (event.pointerType === 'touch') return
					pointer = { x: event.clientX, y: event.clientY }
					measure()
				}
				const onPointerLeave = () => { pointer = null }

				const frame = (now) => {
					raf = requestAnimationFrame(frame)
					if (document.hidden) return
					const dt = last === 0 ? 1 / 60 : Math.min(0.1, (now - last) / 1000)
					last = now
					if (boxStale) {
						box = svg.getBoundingClientRect()
						boxStale = false
					}
					// A box without surface is a mark that is not rendered; there is
					// nothing to aim and nothing to paint.
					if (box.width === 0 || box.height === 0) return
					if (pointer === null) {
						// No cursor known: settle to the rest pose and keep the idle
						// drift, rather than freezing on the last point seen.
						wantX = 0
						wantY = 0
					} else {
						// Normalized against the half window, not the mark's own box:
						// the gaze saturates at the screen edge, which is what makes
						// a 24px mark feel like it is watching the whole window.
						wantX = clamp01((pointer.x - (box.left + box.width / 2)) / Math.max(1, window.innerWidth / 2)) * 2 - 1
						wantY = clamp01((pointer.y - (box.top + box.height / 2)) / Math.max(1, window.innerHeight / 2)) * 2 - 1
					}
					const k = 1 - Math.exp(-dt / FOLLOW_TAU)
					aimX += (wantX - aimX) * k
					aimY += (wantY - aimY) * k
					paint(now / 1000, aimX, aimY)
				}

				paint(0, 0, 0)
				raf = requestAnimationFrame(frame)
				window.addEventListener('pointermove', onPointerMove, { passive: true })
				window.addEventListener('resize', measure)
				document.addEventListener('pointerleave', onPointerLeave)
				return () => {
					cancelAnimationFrame(raf)
					window.removeEventListener('pointermove', onPointerMove)
					window.removeEventListener('resize', measure)
					document.removeEventListener('pointerleave', onPointerLeave)
				}
			}, [])

			const mask = jsxs('mask', {
				id: maskId,
				maskUnits: 'userSpaceOnUse',
				x: -VIEWBOX,
				y: -VIEWBOX,
				width: VIEWBOX * 2,
				height: VIEWBOX * 2,
				children: [
					jsx('circle', { key: 'ball', r: BALL, fill: '#fff' }),
					jsx('path', { key: 'near', ref: eyeA, d: EYE_PATH, fill: '#000' }),
					jsx('path', { key: 'far', ref: eyeB, d: EYE_PATH, fill: '#000' }),
				],
			})

			return jsxs('svg', {
				ref: host,
				className: BOT_CLASS,
				width: size,
				height: size,
				viewBox: `${-VIEWBOX} ${-VIEWBOX} ${VIEWBOX * 2} ${VIEWBOX * 2}`,
				'aria-hidden': 'true',
				focusable: 'false',
				children: [
					jsx('defs', { key: 'defs', children: mask }),
					jsx('circle', { key: 'ink', r: BALL, fill: 'currentColor', mask: `url(#${maskId})` }),
				],
			})
		}

		/**
		 * The bot takes the mark's cell, and ranks below the shipped occupant's
		 * default: the official registration stays and yields the cell rather than
		 * being displaced, so the whale comes back the moment this bundle unmounts.
		 */
		feature({
			id: 'bot',
			slots: [{
				name: 'sidebar.brand.mark',
				options: { name: 'sidebar.brand.mark', priority: -1 },
				occupant: BrandBot,
			}],
		})


		/* ----------------------------------------------------------- vim layer */

		/**
		 * Vim control of the whole shell, for a user who would rather not reach
		 * for the pointer.
		 *
		 * What it moves over is the rendered document rather than a model of the
		 * app: every control the browser would let a pointer reach is a *stop*,
		 * ordered the way the document is ordered and grouped by the stop that
		 * contains it — so a session row is one stop, and its action buttons are
		 * the level under it. Nothing here enumerates the shell's components,
		 * which is what keeps it working when they change. The names it does
		 * depend on are the hooks the shell publishes on purpose (`data-*`, and
		 * the `aria-keyshortcuts` its own controls advertise) plus a handful of
		 * CSS Module local names; verify.mjs checks every one of them against the
		 * installed bundles, so a shell rename fails the self-check instead of
		 * quietly turning a command into a no-op.
		 *
		 * The keyboard is taken on `window` in the capture phase, ahead of the
		 * shell's own bubble-phase adapter, and only outside INSERT: a captured
		 * key is prevented, so neither the app nor the page sees it. INSERT passes
		 * everything through — including the Escape that leaves it, because the
		 * shell stops a running turn on two Escape presses, and swallowing the
		 * first would make it three.
		 */

		/** The layer's class prefix; every element it owns is named under it. */
		const VIM_CLASS = 'dsh-purifier-vim'
		/** What the layer is doing. The status line and the key tables read it. */
		const VIM_MODE = {
			normal: 'NORMAL',
			insert: 'INSERT',
			visual: 'VISUAL',
			hint: 'HINT',
			command: 'COMMAND',
			search: 'SEARCH',
			help: 'HELP',
		}
		/**
		 * What counts as a stop. The semantic roles come first because they are
		 * what the shell publishes on purpose; the element names under them catch
		 * the ordinary controls. A stop nested inside another stop is not in the
		 * same list as it — it is the level below it, reached with `l`.
		 */
		const VIM_STOPS = [
			'a[href]', 'button', 'input', 'textarea', 'select', 'summary',
			'[contenteditable="true"]', '[contenteditable=""]', '[data-composer-input]',
			'[role="button"]', '[role="link"]', '[role="tab"]', '[role="menuitem"]',
			'[role="menuitemcheckbox"]', '[role="menuitemradio"]', '[role="option"]',
			'[role="checkbox"]', '[role="switch"]', '[role="radio"]', '[role="combobox"]',
			'[role="treeitem"]', '[role="row"]', '[role="gridcell"]',
			'[data-row-key]', '[data-chat-node-key]', '[data-chat-turn]', '[data-dockkit-tab]',
			'[data-disclosure-row]', '[data-composer-card]',
			'[data-files-row]', '[data-plugin-row]', '[data-sidebar-right-tab]',
			'[data-question-key]', '[data-plan-review-key]', '[data-presented-file]',
			'[tabindex]:not([tabindex="-1"])',
		].join(',')
		/**
		 * The frame's three columns. A stop belongs to the column it is rendered
		 * in, which is how `j`/`k` stay inside one pane until it runs out, and what
		 * `gd`, `gm` and `gr` name.
		 */
		const VIM_PANES = ["[class*='_sidebarCol']", "[class*='_centerCol']", '[data-rightbar-col]']
		/** The composer: `i` puts the caret here, and `l` goes into it. */
		const VIM_COMPOSER = '[data-composer-input]'
		/** Where the shell renders a conversation's live turn. `:stop` targets it. */
		const VIM_CONVERSATION = '[data-conversation-region]'
		/** An editable that is not the composer: focusing one means typing in it. */
		const VIM_EDITABLE = 'input, textarea, select, [contenteditable="true"], [contenteditable=""]'
		/** The shell's own modal marker, the pair its shortcut adapter arbitrates by. */
		const VIM_MODAL = '[role="dialog"][aria-modal="true"], [role="menu"]'
		/** The hint alphabet, home row first: the earliest labels are the easiest. */
		const VIM_HINT_KEYS = 'asdfghjklqwertyuiopzxcvbnm'
		/** Two hint badges within this many pixels of each other share a row. */
		const VIM_HINT_ROW = 14
		/** The most stops one page may offer. Past this the shell is not a UI. */
		const VIM_MAX_STOPS = 1200
		/** How much of a stop's text a name, a search or a yank carries. */
		const VIM_NAME = 120
		const VIM_YANK = 20000
		/** How long a status-line note stays up, in milliseconds. */
		const VIM_FLASH_MS = 2600
		/**
		 * The shell controls the layer may drive, for a control that advertises no
		 * key of its own. The first choice is always the `aria-keyshortcuts` the
		 * shell puts on the control it bound a command to, which follows the user's
		 * own rebinding and needs no name from this bundle; these are the fallback.
		 * verify.mjs checks every selector here against the installed bundles.
		 */
		const VIM_NEW_SESSION = ["[class*='_newSession']"]
		const VIM_SETTINGS = ["[class*='_triggerRow'] button"]
		const VIM_SEARCH = ["[class*='_searchSlot'] input", "[class*='_searchButton']"]
		/**
		 * The `:` commands that drive the shell. A row is either a shell command —
		 * reached through its control — or one of the layer's own, named by `own`
		 * and handled in `runOwn`.
		 */
		const VIM_SHELL_COMMANDS = [
			{ names: ['new', 'enew', 'session'], about: 'Start a new session', id: 'session.new', selectors: VIM_NEW_SESSION },
			{ names: ['search', 'find'], about: 'Search sessions', id: 'session.search', selectors: VIM_SEARCH },
			{ names: ['settings', 'set'], about: 'Open settings', id: 'settings.open', selectors: VIM_SETTINGS },
			{ names: ['shortcuts', 'keys'], about: 'The shell\'s own key reference', id: 'shortcuts.open' },
			{ names: ['sidebar', 'sb'], about: 'Toggle the left sidebar', id: 'sidebar.left.toggle' },
			{ names: ['right', 'rb'], about: 'Toggle the right pane', id: 'sidebar.right.toggle' },
			{ names: ['files', 'file'], about: 'Open the files pane', id: 'workspace.files' },
			{ names: ['browser', 'web'], about: 'Open the browser pane', id: 'browser.new' },
			{ names: ['terminal', 'term'], about: 'Open a terminal pane', id: 'terminal.new' },
			{ names: ['add', 'workspace'], about: 'Add a workspace', id: 'workspace.add' },
			{ names: ['rename'], about: 'Rename the session', id: 'session.rename' },
			{ names: ['fork'], about: 'Fork the session', id: 'session.fork' },
			{ names: ['archive'], about: 'Archive the session', id: 'session.archive' },
			{ names: ['theme', 'colorscheme'], about: 'Theme: light, dark, or system', own: 'theme' },
			{ names: ['stop'], about: 'Stop the running turn', own: 'stop' },
		]
		/**
		 * What the layer answers to on its own. The shell's rows are appended to
		 * these so `:` completion and the help panel read one list.
		 */
		const VIM_OWN_COMMANDS = [
			{ names: ['help', 'h'], about: 'This help', own: 'help' },
			{ names: ['hint'], about: 'Hint every stop', own: 'hint' },
			{ names: ['noh', 'nohlsearch'], about: 'Clear the search', own: 'noh' },
			{ names: ['vim'], about: 'Vim: on, off, or toggle', own: 'vim' },
			{ names: ['q', 'quit'], about: 'Dismiss the open menu or dialog', own: 'q' },
			{ names: ['yank', 'copy'], about: 'Yank the conversation', own: 'yank' },
			{ names: ['top'], about: 'First stop', own: 'top' },
			{ names: ['bottom'], about: 'Last stop', own: 'bottom' },
			{ names: ['pane'], about: 'The sidebar, conversation, or right pane', own: 'pane' },
		]

		/** Collapse whitespace, which is what almost every string here wants. */
		const collapse = (text) => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '')
		/** Escape a string for the help panel's markup. */
		const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (char) => (
			char === '&' ? '&amp;' : char === '<' ? '&lt;' : char === '>' ? '&gt;' : '&quot;'
		))
		/** The keycap for a physical code, as the status line shows it. */
		const keycap = (code) => code.replace(/^Key/, '').toLowerCase()

		/**
		 * Where the status line lives. The shell's composer dock is a list slot
		 * the bundle occupies, and that occupant publishes the box it renders; the
		 * layer moves the status line into it, so the mode reads as one of the
		 * shell's own dock items beside the turn stats rather than as a floating
		 * pill. One status line, so one seat: the occupant sets it on mount and
		 * clears it on unmount, and each watcher moves the line with it.
		 */
		const vimSeat = { node: null, watch: new Set() }

		/**
		 * Set the box the status line should live in.
		 * @param node - the seat's box, or the box that is going away.
		 * @param gone - whether the box is being taken away rather than offered.
		 */
		const setVimSeat = (node, gone = false) => {
			// A seat that leaves after a later one mounted does not take the line
			// with it: only the box the line is actually in can be lost.
			if (gone && vimSeat.node !== node) return
			vimSeat.node = gone ? null : node
			for (const watcher of vimSeat.watch) watcher(vimSeat.node)
		}

		/**
		 * The status line's seat in the shell's composer dock: an empty box the
		 * vim layer adopts, rendered under the composer beside the shell's own
		 * stats. It renders nothing itself — the line is the layer's element, and
		 * only the dock's own row is borrowed. A blank session renders no dock at
		 * all, and then the layer's overlay carries the line instead.
		 * @returns the seat element.
		 */
		function VimStatusSeat() {
			const host = useRef(null)
			useEffect(() => {
				const node = host.current
				if (node === null || node === undefined) return () => {}
				setVimSeat(node)
				return () => setVimSeat(node, true)
			}, [])
			return jsx('div', { className: `${VIM_CLASS}-seat`, ref: host })
		}

		/**
		 * The vim layer itself: one capture-phase keyboard listener, one overlay,
		 * and the state they share. It returns a disposer that puts the document
		 * back the way it found it — the layer owns no shell element and rewrites
		 * none.
		 * @param ctx - client root context, for the settings projection.
		 * @returns disposer removing the listener and every node the layer added.
		 */
		function installVim(ctx) {
			if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}
			const host = document.body
			if (host === null || host === undefined || typeof host.appendChild !== 'function') return () => {}

			/* ------------------------------------------------------- the overlay */

			const layer = document.createElement('div')
			layer.className = VIM_CLASS
			layer.setAttribute('aria-hidden', 'true')
			const cursor = document.createElement('div')
			cursor.className = `${VIM_CLASS}-cursor`
			const marks = document.createElement('div')
			marks.className = `${VIM_CLASS}-marks`
			const badges = document.createElement('div')
			badges.className = `${VIM_CLASS}-hints`
			const statusBox = document.createElement('div')
			statusBox.className = `${VIM_CLASS}-status`
			const modeChip = document.createElement('span')
			modeChip.className = `${VIM_CLASS}-mode`
			const detail = document.createElement('span')
			detail.className = `${VIM_CLASS}-detail`
			const lineBox = document.createElement('div')
			lineBox.className = `${VIM_CLASS}-line`
			const helpBox = document.createElement('div')
			helpBox.className = `${VIM_CLASS}-help`
			// Closed from the first frame: the panel paints as a box even with
			// nothing in it, and `?` is the only thing that opens it. Leaving this
			// to the mode change that closes it again is what left an empty panel
			// on screen for every session that never opened the help.
			helpBox.style.display = 'none'
			statusBox.appendChild(modeChip)
			statusBox.appendChild(detail)
			layer.appendChild(cursor)
			layer.appendChild(marks)
			layer.appendChild(badges)
			layer.appendChild(statusBox)
			layer.appendChild(lineBox)
			layer.appendChild(helpBox)
			host.appendChild(layer)
			// The status line moves into the shell's dock the moment a seat
			// exists, and back into the overlay when that row goes away.
			let seat = layer
			const adoptSeat = (node) => {
				const next = node ?? layer
				if (seat === next) return
				seat = next
				seat.appendChild(statusBox)
			}
			vimSeat.watch.add(adoptSeat)
			adoptSeat(vimSeat.node)
			const markPool = []
			const badgePool = []

			/**
			 * One pooled node, grown on demand: a hint session makes a badge per
			 * stop, and the next one reuses them rather than rebuilding the pool.
			 * @param parent - container the pool lives in.
			 * @param pool - the pool itself, appended to as it grows.
			 * @param index - which member is wanted.
			 * @param className - the class a new member is created with.
			 * @returns the member.
			 */
			const poolAt = (parent, pool, index, className) => {
				while (pool.length <= index) {
					const node = document.createElement('div')
					node.className = className
					parent.appendChild(node)
					pool.push(node)
				}
				return pool[index]
			}

			/**
			 * Show the first `count` members of a pool and hide the rest.
			 * @param pool - the pool.
			 * @param count - how many are in use.
			 */
			const trimPool = (pool, count) => {
				for (let i = 0; i < pool.length; i++) pool[i].style.display = i < count ? '' : 'none'
			}

			/**
			 * Put a box over a rect, in the viewport coordinates the rect is in.
			 * @param node - the box.
			 * @param rect - what it covers.
			 */
			const place = (node, rect) => {
				node.style.transform = `translate(${Math.round(rect.left)}px, ${Math.round(rect.top)}px)`
				node.style.width = `${Math.round(rect.width)}px`
				node.style.height = `${Math.round(rect.height)}px`
			}

			/* --------------------------------------------------------- the state */

			/** Whether the layer answers at all; the knob and `:vim` both write it. */
			let live = TUNING.vimEnabled >= 0.5
			/** How long a `g` or `z` waits for its second key. */
			let sequenceMs = TUNING.vimSequenceMs
			/** Focusing an editable that is not the composer means typing in it. */
			let autoInsert = TUNING.vimAutoInsert >= 0.5
			/** One of VIM_MODE's keys. */
			let mode = 'normal'
			/** The element whose stops are being walked; null is the whole document. */
			let scope = null
			/** The scopes `h` walks back out through. */
			const scopeStack = []
			/** The current level: every stop with no stop between it and `scope`. */
			let stops = []
			/** Where the cursor is in `stops`. */
			let index = 0
			/** Set by any DOM change; the next move re-reads the page. */
			let stale = true
			/** The count prefix being typed, as a string. */
			let count = ''
			/** The open prefix (`g` or `z`), or ''. */
			let pending = ''
			let pendingTimer = 0
			/** What a hint, command or search line has been given so far. */
			let typed = ''
			/** The hint session's stops, each with its label, and what a pick does. */
			let hintTargets = []
			let hintDescend = false
			/** The stops a search matched, in walk order, and where it has walked to. */
			let found = []
			let foundAt = -1
			/** Command history, oldest first, and where the line editor is in it. */
			const history = []
			let historyAt = 0
			/** A note under the mode chip, and when it expires. */
			let note = ''
			let noteUntil = 0
			let noteTimer = 0
			/** Visual mode's anchor, as an index into `stops`. */
			let anchor = 0
			const jumps = []
			let jumpAt = -1

			/* --------------------------------------------------- reading the page */

			/**
			 * Whether a stop can be reached at all: a disabled or inert control is
			 * not a stop, and a box without surface is one the shell has not
			 * rendered. Nothing here consults the computed style, which would force
			 * a style resolution per candidate.
			 * @param el - the candidate.
			 * @returns whether it is worth stopping on.
			 */
			const reachable = (el) => {
				if (el === null || el === undefined) return false
				if (el.disabled === true || el.getAttribute?.('aria-disabled') === 'true') return false
				if (typeof el.closest === 'function' && el.closest('[inert]') !== null) return false
				const rect = el.getBoundingClientRect()
				return rect.width >= 2 && rect.height >= 2
			}

			/**
			 * The first element any of these selectors names, skipping the ones the
			 * shell has not rendered. First match wins, so a selector list is an
			 * order of preference.
			 * @param selectors - candidate selectors.
			 * @returns the element, or null when none is on screen.
			 */
			const pick = (selectors) => {
				for (const selector of selectors) {
					const candidates = document.querySelectorAll(selector)
					for (const el of candidates) if (reachable(el)) return el
				}
				return null
			}

			/**
			 * The stop's box and column, read once and kept: a move re-reads the
			 * page only after the document changed, so a run of `j` measures it once.
			 * @param el - the element a stop is for.
			 * @returns the stop record.
			 */
			const record = (el) => {
				let pane = -1
				if (typeof el.closest === 'function') {
					for (let i = 0; i < VIM_PANES.length; i++) {
						if (el.closest(VIM_PANES[i]) !== null) { pane = i; break }
					}
				}
				return { el, rect: el.getBoundingClientRect(), pane, name: null }
			}

			/**
			 * The first `limit` characters of an element's text, in document order,
			 * without materializing the subtree: the element's own `textContent`
			 * builds the whole string first, and a message node can hold kilobytes.
			 * @param el - the element.
			 * @param limit - how many characters are wanted.
			 * @returns the text, whitespace collapsed.
			 */
			const textOf = (el, limit) => {
				let out = ''
				const stack = [el]
				while (stack.length > 0 && out.length < limit) {
					const node = stack.pop()
					if (node === null || node === undefined) continue
					if (node.nodeType === 3) { out += node.nodeValue ?? ''; continue }
					if (node.nodeType !== 1) continue
					const tag = node.tagName
					if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'SVG') continue
					const kids = node.childNodes
					if (kids === undefined) continue
					for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i])
				}
				return collapse(out).slice(0, limit)
			}

			/**
			 * What a stop is called. The accessible name the shell publishes wins,
			 * because it is the one string written for a reader; the text under it
			 * is the fallback.
			 * @param stop - the stop record.
			 * @returns its name, cached on the record.
			 */
			const nameOf = (stop) => {
				if (stop.name !== null) return stop.name
				const el = stop.el
				const named = el.getAttribute?.('aria-label') ?? el.getAttribute?.('title') ?? el.getAttribute?.('alt')
				stop.name = collapse(typeof named === 'string' ? named : '') || textOf(el, VIM_NAME) || el.tagName.toLowerCase()
				return stop.name
			}

			/**
			 * Every stop at the current level: the candidates inside the scope that
			 * have no other candidate between them and it. That containment rule is
			 * what makes a session row one stop and its buttons the next level,
			 * rather than four stops in a row.
			 * @returns the stops, in document order.
			 */
			const readStops = () => {
				const root = scope ?? document.body
				if (root === null || root === undefined || typeof root.querySelectorAll !== 'function') return []
				const all = root.querySelectorAll(VIM_STOPS)
				const known = new Set(all)
				const out = []
				for (const el of all) {
					if (out.length >= VIM_MAX_STOPS) break
					if (!reachable(el)) continue
					let parent = el.parentElement
					let nested = false
					while (parent !== null && parent !== undefined && parent !== root) {
						if (known.has(parent)) { nested = true; break }
						parent = parent.parentElement
					}
					if (nested) continue
					out.push(record(el))
				}
				return out
			}

			/**
			 * Re-read the page, keeping the cursor on the element it was on. The
			 * rebuild is lazy — a mutation marks the level stale and the next move
			 * pays for it — so a page that changes nothing costs nothing.
			 * @param force - re-read even when nothing said the page changed.
			 */
			const refresh = (force = false) => {
				if (!force && !stale) return
				const was = stops[index]?.el
				stops = readStops()
				stale = false
				const again = was === undefined ? -1 : stops.findIndex((stop) => stop.el === was)
				index = stops.length === 0 ? 0 : again >= 0 ? again : Math.min(index, stops.length - 1)
				if (mode === 'visual') anchor = Math.min(anchor, Math.max(0, stops.length - 1))
			}

			/** Any DOM change invalidates the level; so does a resize, which moves
			 * every rect the cursor was placed from. Only structure is watched —
			 * watching attributes would make the layer's own cursor rewrite the
			 * level on every frame it paints. */
			const observer = typeof MutationObserver === 'function'
				? new MutationObserver(() => { stale = true })
				: null
			observer?.observe(document.documentElement ?? host, { childList: true, subtree: true, characterData: true })

			/* ------------------------------------------------------- the movement */

			/** Where the cursor is, or undefined on an empty level. */
			const here = () => stops[index]

			/**
			 * Walk `delta` stops, staying inside the pane the cursor is in while
			 * that pane still has somewhere to go. A sidebar of forty sessions
			 * should not hand the cursor to the conversation halfway down it.
			 * @param delta - how many stops to move, signed.
			 */
			const moveStops = (delta) => {
				refresh()
				if (stops.length === 0) { flash('nothing to move over'); return }
				const step = delta < 0 ? -1 : 1
				for (let n = 0; n < Math.abs(delta); n++) {
					const pane = here().pane
					let next = index + step
					if (pane >= 0) {
						while (next >= 0 && next < stops.length && stops[next].pane !== pane) next += step
					}
					if (next < 0 || next >= stops.length) {
						// The pane ran out: carry on into the next one rather than
						// refusing to move, which is what document order gives.
						next = index + step
						if (next < 0 || next >= stops.length) break
					}
					index = next
				}
				reveal()
			}

			/**
			 * Put the cursor on one stop, remembering where it came from when this
			 * is a jump rather than a step, so `ctrl-o` can come back.
			 * @param at - the stop index.
			 * @param remember - whether this is a jump worth remembering.
			 */
			const goTo = (at, remember = false) => {
				refresh()
				if (stops.length === 0) { flash('nothing to move over'); return }
				const next = Math.max(0, Math.min(stops.length - 1, at))
				if (remember && next !== index) pushJump()
				index = next
				reveal()
			}

			/**
			 * The same, for a stop that is already known: search hits and hints
			 * point at elements rather than at positions.
			 * @param el - the element to land on.
			 * @param remember - whether to push the jump list.
			 * @returns whether the element is a stop at this level.
			 */
			const goToElement = (el, remember = false) => {
				refresh()
				const at = stops.findIndex((stop) => stop.el === el)
				if (at < 0) return false
				if (remember) pushJump()
				index = at
				reveal()
				return true
			}

			/** Bring the cursor's stop into view, then repaint. */
			const reveal = () => {
				const stop = here()
				if (stop !== undefined && typeof stop.el.scrollIntoView === 'function') {
					stop.el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
				}
				paint()
			}

			/**
			 * The first stop past an edge, walking one way: a screen jump lands on
			 * the first thing that was not already on screen.
			 * @param edge - the vertical line to cross.
			 * @param direction - which way to walk.
			 * @returns the stop index, or the cursor's own when there is none.
			 */
			const stopPast = (edge, direction) => {
				const order = direction < 0 ? index - 1 : index + 1
				if (order < 0 || order >= stops.length) return index
				let at = order
				for (let i = order; i >= 0 && i < stops.length; i += direction < 0 ? -1 : 1) {
					at = i
					if (direction < 0 ? stops[i].rect.top < edge : stops[i].rect.top > edge) break
				}
				return at
			}

			/** Move by half a viewport. */
			const scrollHalf = (direction) => {
				refresh()
				const stop = here()
				if (stop === undefined) return
				goTo(stopPast(stop.rect.top + (window.innerHeight / 2) * (direction < 0 ? -1 : 1), direction))
			}

			/** Move by a whole viewport. */
			const scrollPage = (direction) => {
				refresh()
				const stop = here()
				if (stop === undefined) return
				goTo(stopPast(stop.rect.top + window.innerHeight * (direction < 0 ? -1 : 1), direction))
			}

			/**
			 * The stops the window is actually showing. `H`, `M` and `L` read this, so
			 * "the screen" means what the eye can see rather than what the level holds.
			 * @returns the first and last visible index, or null when none is.
			 */
			const visibleRange = () => {
				refresh()
				const bottom = window.innerHeight
				let from = -1
				let to = -1
				for (let i = 0; i < stops.length; i++) {
					const rect = stops[i].rect
					if (rect.top > bottom || rect.top + rect.height < 0) continue
					if (from < 0) from = i
					to = i
				}
				return from < 0 ? null : { from, to }
			}

			/**
			 * Land on one edge of the screen, or its middle.
			 * @param where - 'first', 'middle' or 'last'.
			 */
			const goToVisible = (where) => {
				const range = visibleRange()
				if (range === null) { flash('nothing on screen'); return }
				const at = where === 'first' ? range.from : where === 'last' ? range.to : Math.floor((range.from + range.to) / 2)
				goTo(at, true)
			}

			/** Put the cursor's stop in the middle of the window, as `zz` does. */
			const centreStop = () => {
				refresh()
				const stop = here()
				if (stop === undefined || typeof stop.el.scrollIntoView !== 'function') return
				stop.el.scrollIntoView({ block: 'center', inline: 'nearest' })
				paint()
			}

			/** Go into the stop under the cursor: its own controls become the level. */
			const descend = () => {
				refresh()
				const stop = here()
				if (stop === undefined) return
				const inner = stop.el.querySelectorAll?.(VIM_STOPS) ?? []
				const usable = [...inner].some((el) => reachable(el))
				if (!usable) {
					// Nothing to go into: the stop is a control, so `l` does what
					// `enter` does rather than nothing at all.
					activate()
					return
				}
				pushJump()
				scopeStack.push({ scope, el: stop.el })
				scope = stop.el
				stale = true
				refresh(true)
				paint()
			}

			/**
			 * Walk back out one level, `h`; at the top there is nowhere to go. The
			 * cursor lands back on the stop it went into, which is where the eye
			 * left the level above.
			 */
			const ascend = () => {
				if (scopeStack.length === 0) { flash('top level'); return }
				pushJump()
				const out = scopeStack.pop()
				scope = out?.scope ?? null
				stale = true
				refresh(true)
				const at = out === undefined ? -1 : stops.findIndex((candidate) => candidate.el === out.el)
				if (at >= 0) index = at
				reveal()
			}

			/** Land on the first stop of one of the frame's columns. */
			const goToPane = (pane) => {
				refresh()
				const at = stops.findIndex((stop) => stop.pane === pane)
				if (at < 0) { flash(`nothing in pane ${pane + 1}`); return }
				goTo(at, true)
			}

			/** Land on the last stop of the cursor's own column, as `$` does. */
			const goToPaneEnd = () => {
				refresh()
				const pane = here()?.pane ?? -1
				let at = -1
				for (let i = stops.length - 1; i >= 0; i--) {
					if (stops[i].pane === pane) { at = i; break }
				}
				if (at < 0) { flash('nothing here'); return }
				goTo(at, true)
			}

			/**
			 * The next column that has stops in it. The frame's columns are fixed,
			 * so one that renders nothing — a collapsed right pane — is skipped
			 * rather than landed on.
			 * @param direction - which way to look.
			 */
			const stepPane = (direction) => {
				refresh()
				const current = here()?.pane ?? -1
				for (let pane = current + direction; pane >= 0 && pane < VIM_PANES.length; pane += direction) {
					const at = stops.findIndex((stop) => stop.pane === pane)
					if (at >= 0) { goTo(at, true); return }
				}
				flash(direction < 0 ? 'first pane' : 'last pane')
			}

			/* ------------------------------------------------------- the actions */

			/**
			 * Do what a pointer would do to the stop: press it, or put the caret in
			 * it. A control is clicked through the same event a pointer sends, so
			 * the app's own handler runs and nothing here has to know what it does.
			 */
			const activate = () => {
				refresh()
				const stop = here()
				if (stop === undefined) { flash('nothing to activate'); return }
				const el = stop.el
				if (el.matches?.(VIM_COMPOSER) === true) { insertAtComposer(); return }
				if (el.matches?.(VIM_EDITABLE) === true) {
					if (typeof el.focus === 'function') el.focus()
					setMode('insert')
					return
				}
				if (typeof el.click === 'function') {
					el.click()
					// A click can replace the whole view; the next move re-reads it.
					stale = true
					paint()
					return
				}
				if (typeof el.focus === 'function') el.focus()
			}

			/** `i` and `a`: the composer, and the mode that types into it. */
			const insertAtComposer = () => {
				const composer = pick([VIM_COMPOSER])
				if (composer === null) { setMode('insert'); flash('no composer on screen'); return }
				if (typeof composer.focus === 'function') composer.focus()
				setMode('insert')
				// The caret belongs at the end of what is already written, which is
				// what a contenteditable does not do on focus.
				const selection = window.getSelection?.()
				if (selection !== undefined && typeof document.createRange === 'function') {
					const range = document.createRange()
					range.selectNodeContents(composer)
					range.collapse(false)
					selection.removeAllRanges()
					selection.addRange(range)
				}
			}

			/** Copy the cursor's stop to the clipboard. */
			const yankStop = () => {
				refresh()
				const stop = here()
				if (stop === undefined) { flash('nothing to yank'); return }
				writeClipboard(textOf(stop.el, VIM_YANK), 'stop')
			}

			/** Copy the whole conversation, which is what `Y` is for. */
			const yankConversation = () => {
				const source = document.querySelector(`[data-conversation-scroll], ${VIM_CONVERSATION}`) ?? document.body
				if (source === null) { flash('nothing to yank'); return }
				writeClipboard(textOf(source, VIM_YANK * 20), 'conversation')
			}

			/**
			 * Put text on the clipboard, and say so. The async clipboard is the
			 * real path; the textarea is the fallback for a document the permission
			 * was not granted to, which is what a plain browser gives an unfocused
			 * page.
			 * @param text - what to copy.
			 * @param what - what to call it in the status line.
			 */
			const writeClipboard = (text, what) => {
				if (text === '') { flash('nothing to yank'); return }
				const done = () => flash(`yanked ${text.length} characters of ${what}`)
				const clipboard = window.navigator?.clipboard
				if (clipboard?.writeText !== undefined) {
					clipboard.writeText(text).then(done, () => { fallbackCopy(text) ? done() : flash('the clipboard refused') })
					return
				}
				fallbackCopy(text) ? done() : flash('the clipboard refused')
			}

			/**
			 * The pre-async copy path: a selection the document makes itself.
			 * @param text - what to copy.
			 * @returns whether the document accepted it.
			 */
			const fallbackCopy = (text) => {
				if (typeof document.execCommand !== 'function') return false
				const area = document.createElement('textarea')
				area.value = text
				area.setAttribute('readonly', '')
				area.style.position = 'fixed'
				area.style.left = '-9999px'
				host.appendChild(area)
				if (typeof area.select === 'function') area.select()
				let ok = false
				try { ok = document.execCommand('copy') === true } catch { ok = false }
				area.remove()
				return ok
			}

			/* -------------------------------------------------------- the jumper */

			/** Remember where the cursor was, for `ctrl-o`. */
			const pushJump = () => {
				jumps.length = jumpAt + 1
				jumps.push({ scope, index })
				if (jumps.length > 100) jumps.shift()
				jumpAt = jumps.length - 1
			}

			/**
			 * Walk the jump list. Stepping back lands where the list says; stepping
			 * forward returns from there, so both directions read the same record
			 * from opposite sides.
			 * @param direction - which way through the list.
			 */
			const stepJump = (direction) => {
				if (jumps.length === 0) { flash('no jumps yet'); return }
				const target = jumpAt + direction
				if (target < 0 || target >= jumps.length) { flash(direction < 0 ? 'oldest jump' : 'newest jump'); return }
				jumpAt = target
				const mark = jumps[target]
				scope = mark.scope
				stale = true
				refresh(true)
				index = Math.max(0, Math.min(stops.length - 1, mark.index))
				reveal()
			}

			/* --------------------------------------------------------- the hints */

			/**
			 * Labels for `count` stops, shortest first. The alphabet is walked
			 * least-significant digit first, so the first character typed narrows
			 * the field as far as one character can.
			 * @param count - how many stops need a label.
			 * @returns one label per stop, in the order given.
			 */
			const hintLabels = (wanted) => {
				const base = VIM_HINT_KEYS.length
				let width = 1
				while (Math.pow(base, width) < wanted) width += 1
				const out = []
				for (let i = 0; i < wanted; i++) {
					let n = i
					let label = ''
					for (let d = 0; d < width; d++) {
						label += VIM_HINT_KEYS[n % base]
						n = Math.floor(n / base)
					}
					out.push(label)
				}
				return out
			}

			/**
			 * Open a hint session: every stop gets a label, and a typed label acts
			 * on its stop. `F` goes into the stop instead of pressing it, which is
			 * how a container is opened without a pointer.
			 * @param descendInto - whether a chosen stop becomes the new level.
			 */
			const openHints = (descendInto) => {
				refresh(true)
				if (stops.length === 0) { flash('no hints here'); return }
				// Reading order, not document order: labels are found by eye, and
				// the eye reads the rows of a column before it reads the markup.
				const order = [...stops].sort((a, b) => {
					const rowA = Math.round(a.rect.top / VIM_HINT_ROW)
					const rowB = Math.round(b.rect.top / VIM_HINT_ROW)
					return rowA === rowB ? a.rect.left - b.rect.left : rowA - rowB
				})
				const labels = hintLabels(order.length)
				hintTargets = order.map((stop, at) => ({ stop, label: labels[at] }))
				hintDescend = descendInto
				typed = ''
				setMode('hint')
				paintHints()
			}

			/** Draw the labels that still match what has been typed. */
			const paintHints = () => {
				const left = hintTargets.filter((hint) => hint.label.startsWith(typed))
				for (let i = 0; i < left.length; i++) {
					const badge = poolAt(badges, badgePool, i, `${VIM_CLASS}-hint`)
					const rect = left[i].stop.rect
					badge.textContent = left[i].label
					badge.style.display = ''
					badge.style.transform = `translate(${Math.round(rect.left)}px, ${Math.round(rect.top)}px)`
				}
				trimPool(badgePool, left.length)
				// With one label left there is nothing to disambiguate — the rest of
				// its own label, if any, is already decided — so the hint fires
				// without waiting for another key.
				if (left.length === 1) takeHint(left[0])
				else paint()
			}

			/** Close the hint session and hand the level back to NORMAL. */
			const closeHints = () => {
				hintTargets = []
				typed = ''
				trimPool(badgePool, 0)
				if (mode === 'hint') mode = 'normal'
			}

			/** Act on one hinted stop. */
			const takeHint = (hint) => {
				const el = hint.stop.el
				const descendInto = hintDescend
				closeHints()
				refresh(true)
				const at = stops.findIndex((candidate) => candidate.el === el)
				if (at >= 0) index = at
				pushJump()
				if (descendInto) descend()
				else activate()
				paint()
			}

			/* -------------------------------------------------------- the search */

			/** Open the `:` or `/` line. */
			const openLine = (kind) => {
				typed = ''
				historyAt = history.length
				setMode(kind)
				paint()
			}

			/** Run what the `:` line holds, or commit what the `/` line found. */
			const commitLine = () => {
				const line = typed
				typed = ''
				if (mode === 'search') {
					setMode('normal')
					runSearch(line)
					return
				}
				setMode('normal')
				if (line.trim() === '') return
				history.push(line)
				if (history.length > 50) history.shift()
				historyAt = history.length
				runCommand(line.trim())
			}

			/**
			 * Mark every stop the query appears in and land on the first one.
			 * @param query - the search text.
			 */
			const runSearch = (query) => {
				found = []
				foundAt = -1
				trimPool(markPool, 0)
				if (query === '') { stale = true; paint(); flash('search cleared'); return }
				refresh(true)
				const needle = query.toLowerCase()
				found = stops.filter((stop) => nameOf(stop).toLowerCase().includes(needle))
				if (found.length === 0) { paint(); flash(`no match for ${query}`); return }
				for (let i = 0; i < found.length; i++) {
					const mark = poolAt(marks, markPool, i, `${VIM_CLASS}-mark`)
					mark.style.display = ''
					place(mark, found[i].rect)
				}
				trimPool(markPool, found.length)
				foundAt = 0
				index = Math.max(0, stops.findIndex((stop) => stop.el === found[0].el))
				reveal()
				flash(`${found.length} match${found.length === 1 ? '' : 'es'} for ${query}`)
			}

			/** Walk the matches `n` and `N` found. */
			const stepMatch = (direction) => {
				if (found.length === 0) { flash('no search yet'); return }
				foundAt = (foundAt + direction + found.length) % found.length
				const mark = found[foundAt]
				if (mark === undefined || !goToElement(mark.el)) { flash('the page moved on'); return }
				flash(`${foundAt + 1}/${found.length}`)
			}

			/* ------------------------------------------------------- the command */

			/**
			 * Every `:` name, the layer's own first and the shell's after, which is
			 * the order the help panel and `tab` completion both read.
			 * @returns the rows.
			 */
			const commandRows = () => [...VIM_OWN_COMMANDS, ...VIM_SHELL_COMMANDS]

			/**
			 * Run one `:` line: a name, then whatever the command takes.
			 * @param line - the trimmed line.
			 */
			const runCommand = (line) => {
				const at = line.search(/\s/)
				const name = (at < 0 ? line : line.slice(0, at)).toLowerCase()
				const argument = at < 0 ? '' : line.slice(at).trim()
				const own = VIM_OWN_COMMANDS.find((row) => row.names.includes(name))
				if (own !== undefined) { runOwn(own.own, argument); return }
				const shell = VIM_SHELL_COMMANDS.find((row) => row.names.includes(name))
				if (shell === undefined) { flash(`not a command: ${name}`); return }
				if (shell.own !== undefined) { runOwn(shell.own, argument); return }
				runShell(shell.id, shell.selectors)
			}

			/** The commands the layer answers itself. */
			const runOwn = (own, argument) => {
				if (own === 'help') { openHelp(); return }
				if (own === 'hint') { openHints(false); return }
				if (own === 'noh') { runSearch(''); return }
				if (own === 'top') { goTo(0, true); return }
				if (own === 'bottom') { goTo(stops.length - 1, true); return }
				if (own === 'yank') { yankConversation(); return }
				if (own === 'q') { dismiss(); return }
				if (own === 'stop') { stopTurn(); return }
				if (own === 'vim') {
					const wanted = argument.toLowerCase()
					live = wanted === 'on' ? true : wanted === 'off' ? false : !live
					if (!live) {
						clearSequence()
						trimPool(badgePool, 0)
						trimPool(markPool, 0)
						helpBox.style.display = 'none'
						mode = 'normal'
					}
					paint()
					flash(live ? 'vim on' : 'vim off — the knob or a reload brings it back')
					return
				}
				if (own === 'theme') {
					const theme = ctx.get('theme')
					if (typeof theme?.setTheme !== 'function') { flash('no theme service here'); return }
					if (argument === '') { flash(`theme is ${theme.getTheme?.()?.preference ?? 'unknown'}`); return }
					try { theme.setTheme(argument.toLowerCase()) } catch { flash(`unknown theme: ${argument}`) }
					return
				}
				if (own === 'pane') {
					const pane = { sidebar: 0, list: 0, sessions: 0, main: 1, conversation: 1, chat: 1, right: 2 }[argument.toLowerCase()]
					if (pane === undefined) { flash('pane: sidebar, conversation, or right'); return }
					goToPane(pane)
				}
			}

			/**
			 * Drive one of the shell's own controls. The first choice is the control
			 * that advertises the command's key: `aria-keyshortcuts` is written by
			 * the component that bound it, so it follows a rebinding and needs no
			 * name from this bundle. The fallback selectors catch a control the
			 * shell never gave a key to.
			 * @param id - the shell's command id.
			 * @param selectors - fallbacks, for a command the shell advertises.
			 */
			const runShell = (id, selectors = []) => {
				const label = invokeCommand(id)
				if (label !== null) { stale = true; flash(label); return }
				// No registry to hand it to: fall back to pressing the control the shell
				// bound it to, which is what a pointer would do.
				const advertised = ariaForCommand(id)
				const el = advertised === null ? null : pick([advertised])
				const target = el ?? (selectors.length === 0 ? null : pick(selectors))
				if (target === null) { flash(`no control for ${id}`); return }
				if (typeof target.click === 'function') target.click()
				stale = true
				paint()
			}

			/**
			 * Hand one of the shell's commands to the shell.
			 *
			 * The shortcut service publishes its catalogue but no dispatch, and several
			 * of these commands — rename, fork, archive — own no control at all: they
			 * live in a menu, behind a pointer. The registry behind the service is the
			 * object the native menu path invokes through, and "run this command
			 * without a key" is exactly what that entry point is for, so it is reached
			 * first. It is an internal field, which is why it is reached defensively and
			 * why the control route below it stays: `verify.mjs` checks the installed
			 * service still carries it, and a shell that drops it loses nothing but the
			 * commands that never had a control.
			 * @param id - the shell's command id.
			 * @returns the command's label, or null when the shell cannot be reached.
			 */
			const invokeCommand = (id) => {
				const service = ctx.get('shortcuts')
				const registry = service?.registry
				if (typeof registry?.invoke !== 'function') return null
				const rows = service.catalog?.getSnapshot?.()
				const row = typeof rows?.find === 'function' ? rows.find((entry) => entry.id === id) : undefined
				if (row === undefined) return null
				const region = activeRegion()
				const modal = topModal()
				registry.invoke(id, { region, modal, target: document.activeElement ?? null })
				return typeof row.label === 'string' && row.label !== '' ? row.label : id
			}

			/** The input owner the shell would resolve for this document right now. */
			const activeRegion = () => {
				const active = document.activeElement
				if (active === null || active === undefined || typeof active.closest !== 'function') return 'page'
				if (active.closest('.xterm') !== null) return 'terminal'
				return active.matches?.(VIM_EDITABLE) === true ? 'editable' : 'page'
			}

			/** The shell's own modal id for the topmost overlay, or null. */
			const topModal = () => {
				const open = [...document.querySelectorAll(VIM_MODAL)].filter(reachable)
				const top = open[open.length - 1]
				if (top === undefined) return null
				return top.dataset?.shortcutModal ?? 'other'
			}

			/**
			 * The selector for the control the shell bound a command to, if any. The
			 * catalog carries the ARIA form of the accepted binding, and every
			 * component that owns a control puts the same string on it — so the two
			 * meet here without either side knowing the other.
			 * @param id - the shell's command id.
			 * @returns a selector, or null when nothing says where the control is.
			 */
			const ariaForCommand = (id) => {
				const shortcuts = ctx.get('shortcuts')
				const rows = shortcuts?.catalog?.getSnapshot?.()
				const row = typeof rows?.find === 'function' ? rows.find((entry) => entry.id === id) : undefined
				const aria = row?.aria
				return typeof aria === 'string' && aria !== '' ? `[aria-keyshortcuts="${aria.replace(/"/g, '\\"')}"]` : null
			}

			/**
			 * `:stop`, and the layer's own way out of a running turn. The shell stops
			 * on two Escape presses inside its own window, addressed to the turn's
			 * region, so the layer presses the key rather than reaching for the
			 * button — the button carries a localized label and a disabled state, and
			 * the key carries neither.
			 */
			const stopTurn = () => {
				const region = document.querySelector(VIM_CONVERSATION)
				if (region === null || typeof region.dispatchEvent !== 'function') { flash('no running turn here'); return }
				for (const delay of [0, 90]) {
					window.setTimeout(() => {
						region.dispatchEvent(new window.KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }))
					}, delay)
				}
				flash('stopping')
			}

			/** Dismiss what is on top: a menu, a dialog, or the search marks. */
			const dismiss = () => {
				const open = [...document.querySelectorAll(VIM_MODAL)].filter(reachable)
				const top = open[open.length - 1]
				if (top !== undefined && typeof top.dispatchEvent === 'function') {
					window.setTimeout(() => {
						top.dispatchEvent(new window.KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }))
					}, 0)
					return
				}
				if (found.length > 0) { runSearch(''); return }
				flash('nothing to dismiss')
			}

			/* ---------------------------------------------------------- the help */

			/** Open the panel that lists every key and every `:` command. */
			const openHelp = () => {
				renderHelp()
				setMode('help')
				paint()
			}

			/** Build the help. The rows are the key table, so it cannot drift. */
			const renderHelp = () => {
				const rows = [['esc', 'leave the line or the panel; the shell keeps its own Escape']]
				for (const binding of VIM_BINDINGS) {
					if (binding.help !== undefined && binding.about !== undefined) rows.push([binding.help, binding.about])
				}
				rows.push(['', ''])
				for (const row of commandRows()) rows.push([`:${row.names[0]}`, row.about])
				helpBox.innerHTML = `<div class="${VIM_CLASS}-title">purifier vim</div>`
					+ rows.map(([key, about]) => `<div class="${VIM_CLASS}-row"><b>${escapeHtml(key)}</b><span>${escapeHtml(about)}</span></div>`).join('')
			}

			/* ------------------------------------------------------- the painting */

			/** Say something in the status line for a moment. */
			const flash = (text) => {
				note = text
				noteUntil = Date.now() + VIM_FLASH_MS
				if (noteTimer !== 0) window.clearTimeout(noteTimer)
				noteTimer = window.setTimeout(() => { note = ''; noteTimer = 0; paint() }, VIM_FLASH_MS + 20)
				paint()
			}

			/**
			 * Retire the last note. A note answers the key that raised it, so the
			 * next key the layer takes drops it — which is what keeps the status
			 * line showing where the cursor is rather than what it just did.
			 */
			const clearNote = () => {
				if (note === '') return false
				note = ''
				if (noteTimer !== 0) { window.clearTimeout(noteTimer); noteTimer = 0 }
				return true
			}

			/** Take a mode, and undo whatever the last one had put on screen. */
			const setMode = (next) => {
				if (mode === next) return
				const previous = mode
				mode = next
				if (previous === 'hint') { hintTargets = []; trimPool(badgePool, 0) }
				if (previous === 'visual' && next !== 'visual') trimPool(markPool, 0)
				if (previous === 'help' && next !== 'help') helpBox.style.display = 'none'
				if (next === 'visual') {
					refresh(true)
					anchor = index
					paintMarks()
				}
				if (next === 'help') helpBox.style.display = ''
				paint()
			}

			/** Mark the stops visual mode has selected. */
			const paintMarks = () => {
				const from = Math.min(anchor, index)
				const to = Math.max(anchor, index)
				const picked = stops.slice(from, to + 1)
				for (let i = 0; i < picked.length; i++) {
					const mark = poolAt(marks, markPool, i, `${VIM_CLASS}-mark`)
					mark.style.display = ''
					place(mark, picked[i].rect)
				}
				trimPool(markPool, picked.length)
			}

			/** What the status line's second half says for the current mode. */
			const statusText = () => {
				if (note !== '' && Date.now() < noteUntil) return note
				if (mode === 'help') return 'j / k scroll · esc closes'
				if (mode === 'hint') return `${hintTargets.filter((hint) => hint.label.startsWith(typed)).length} stops`
				if (mode === 'command') return 'enter runs · tab completes'
				if (mode === 'search') return 'enter commits · n / N walk the matches'
				if (mode === 'insert') return 'esc returns to normal'
				const stop = here()
				return stop === undefined ? '' : `${index + 1}/${stops.length} · ${nameOf(stop).slice(0, 60)}`
			}

			/** Repaint the cursor, the status line and the line editor. */
			const paint = () => {
				if (!live) {
					statusBox.style.display = 'none'
					lineBox.style.display = 'none'
					helpBox.style.display = 'none'
					cursor.style.opacity = '0'
					return
				}
				statusBox.style.display = ''
				modeChip.textContent = VIM_MODE[mode] ?? mode
				modeChip.dataset.mode = mode
				detail.textContent = statusText()
				const stop = mode === 'normal' || mode === 'visual' ? here() : undefined
				// The cursor is for the modes that move over the page; while a line
				// is open, the line is where the eye should be.
				const visible = stop !== undefined
				if (visible) place(cursor, stop.rect)
				cursor.style.opacity = visible ? '1' : '0'
				cursor.dataset.mode = mode
				if (mode === 'command' || mode === 'search') {
					lineBox.style.display = ''
					lineBox.textContent = `${mode === 'command' ? ':' : '/'}${typed}`
				} else if (mode === 'hint') {
					lineBox.style.display = ''
					lineBox.textContent = typed
				} else {
					lineBox.style.display = 'none'
				}
				if (pending !== '' || count !== '') {
					detail.textContent = `${statusText()} · ${count}${pending === '' ? '' : keycap(pending)}`
				}
			}

			/* ------------------------------------------------------ the keyboard */

			/** Reset the count and the open prefix, as every fresh binding does. */
			const clearSequence = () => {
				count = ''
				pending = ''
				if (pendingTimer !== 0) { window.clearTimeout(pendingTimer); pendingTimer = 0 }
			}

			/**
			 * The keys the layer answers to, in one table: the physical codes, the
			 * action, and the line the help panel shows. The dispatcher and the help
			 * are two readers of this list, so a key cannot be bound without being
			 * documented, or documented without being bound. A `prefix` row with no
			 * `key` is a two-key opener (`g`, `z`); the rest fire on their own.
			 */
			const VIM_BINDINGS = [
				{ key: 'KeyJ', alt: 'ArrowDown', help: 'j', about: 'Next stop', run: (n) => moveStops(n) },
				{ key: 'KeyK', alt: 'ArrowUp', help: 'k', about: 'Previous stop', run: (n) => moveStops(-n) },
				{ key: 'KeyH', help: 'h', about: 'Out one level', run: () => ascend() },
				{ key: 'KeyL', help: 'l', about: 'Into the stop', run: () => descend() },
				{ key: 'KeyG', shift: true, help: 'G', about: 'Last stop', run: () => goTo(stops.length - 1, true) },
				{ key: 'KeyH', shift: true, help: 'H', about: 'First stop on screen', run: () => goToVisible('first') },
				{ key: 'KeyM', help: 'M', about: 'Middle stop on screen', run: () => goToVisible('middle') },
				{ key: 'KeyL', shift: true, help: 'L', about: 'Last stop on screen', run: () => goToVisible('last') },
				{ key: 'Digit0', help: '0', about: 'First stop in the pane', run: () => goToPane(here()?.pane ?? 0) },
				{ key: 'Digit4', shift: true, help: '$', about: 'Last stop in the pane', run: () => goToPaneEnd() },
				{ key: 'KeyD', help: 'd', about: 'Half a screen on', run: (n) => scrollHalf(n) },
				{ key: 'KeyU', help: 'u', about: 'Half a screen back', run: (n) => scrollHalf(-n) },
				{ key: 'KeyD', control: true, help: 'ctrl-d', about: 'Half a screen on', run: (n) => scrollHalf(n) },
				{ key: 'KeyU', control: true, help: 'ctrl-u', about: 'Half a screen back', run: (n) => scrollHalf(-n) },
				{ key: 'KeyF', control: true, help: 'ctrl-f', about: 'A screen on', run: (n) => scrollPage(n) },
				{ key: 'KeyB', control: true, help: 'ctrl-b', about: 'A screen back', run: (n) => scrollPage(-n) },
				{ key: 'Space', help: 'space', about: 'A screen on', run: (n) => scrollPage(n) },
				{ key: 'PageDown', help: 'page-down', about: 'A screen on', run: (n) => scrollPage(n) },
				{ key: 'PageUp', help: 'page-up', about: 'A screen back', run: (n) => scrollPage(-n) },
				{ key: 'KeyN', help: 'n', about: 'Next match', run: (n) => stepMatch(n) },
				{ key: 'KeyN', shift: true, help: 'N', about: 'Previous match', run: (n) => stepMatch(-n) },
				{ key: 'Slash', help: '/', about: 'Search the stops', run: () => openLine('search') },
				{ key: 'Semicolon', shift: true, help: ':', about: 'Run a command', run: () => openLine('command') },
				{ key: 'KeyF', help: 'f', about: 'Hint: activate', run: () => openHints(false) },
				{ key: 'KeyF', shift: true, help: 'F', about: 'Hint: go into', run: () => openHints(true) },
				{ key: 'Slash', shift: true, help: '?', about: 'This help', run: () => openHelp() },
				{ key: 'KeyV', help: 'v', about: 'Select stops', run: () => setMode('visual') },
				{ key: 'KeyY', help: 'y', about: 'Yank the stop', run: () => yankStop() },
				{ key: 'KeyY', shift: true, help: 'Y', about: 'Yank the conversation', run: () => yankConversation() },
				{ key: 'KeyI', help: 'i', about: 'Insert at the composer', run: () => insertAtComposer() },
				{ key: 'KeyA', help: 'a', about: 'Insert at the composer', run: () => insertAtComposer() },
				{ key: 'KeyO', help: 'o', about: 'New session, then insert', run: () => { runShell('session.new', VIM_NEW_SESSION); insertAtComposer() } },
				{ key: 'KeyO', shift: true, help: 'O', about: 'New session', run: () => runShell('session.new', VIM_NEW_SESSION) },
				{ key: 'Enter', help: 'enter', about: 'Activate the stop', run: () => activate() },
				{ key: 'KeyX', help: 'x', about: 'Click the stop', run: () => activate() },
				{ key: 'KeyR', help: 'r', about: 'Re-read the page', run: () => { stale = true; refresh(true); paint(); flash('re-read') } },
				{ key: 'BracketLeft', help: '[', about: 'Previous pane', run: () => stepPane(-1) },
				{ key: 'BracketRight', help: ']', about: 'Next pane', run: () => stepPane(1) },
				{ key: 'Tab', help: 'tab', about: 'Next stop', run: (n) => moveStops(n) },
				{ key: 'Tab', shift: true, help: 'shift-tab', about: 'Previous stop', run: (n) => moveStops(-n) },
				{ key: 'KeyO', control: true, help: 'ctrl-o', about: 'Back in the jump list', run: () => stepJump(-1) },
				{ key: 'KeyI', control: true, help: 'ctrl-i', about: 'Forward in the jump list', run: () => stepJump(1) },
				{ prefix: 'KeyG', help: 'g', about: 'Go to…' },
				{ prefix: 'KeyG', key: 'KeyG', help: 'gg', about: 'First stop', run: () => goTo(0, true) },
				{ prefix: 'KeyG', key: 'KeyI', help: 'gi', about: 'Insert at the composer', run: () => insertAtComposer() },
				{ prefix: 'KeyG', key: 'KeyN', help: 'gn', about: 'New session', run: () => runShell('session.new', VIM_NEW_SESSION) },
				{ prefix: 'KeyG', key: 'KeyS', help: 'gs', about: 'Settings', run: () => runShell('settings.open', VIM_SETTINGS) },
				{ prefix: 'KeyG', key: 'KeyB', help: 'gb', about: 'Toggle the sidebar', run: () => runShell('sidebar.left.toggle') },
				{ prefix: 'KeyG', key: 'KeyR', shift: true, help: 'gR', about: 'Toggle the right pane', run: () => runShell('sidebar.right.toggle') },
				{ prefix: 'KeyG', key: 'KeyD', help: 'gd', about: 'The session list', run: () => goToPane(0) },
				{ prefix: 'KeyG', key: 'KeyM', help: 'gm', about: 'The conversation', run: () => goToPane(1) },
				{ prefix: 'KeyG', key: 'KeyR', help: 'gr', about: 'The right pane', run: () => goToPane(2) },
				{ prefix: 'KeyG', key: 'KeyY', help: 'gy', about: 'Yank the conversation', run: () => yankConversation() },
				{ prefix: 'KeyG', key: 'KeyH', help: 'gh', about: 'This help', run: () => openHelp() },
				{ prefix: 'KeyZ', help: 'z', about: 'Zoom…' },
				{ prefix: 'KeyZ', key: 'KeyZ', help: 'zz', about: 'Centre the stop', run: () => centreStop() },
			]

			/**
			 * Whether a binding's modifiers are exactly what the key carries. Exact
			 * rather than a subset: the layer must not take a combination the shell
			 * answers to, so `ctrl-d` and `d` are different rows and neither shadows
			 * the other's key.
			 * @param binding - the table row.
			 * @param event - the keydown.
			 * @returns whether this row is the one.
			 */
			const matchModifiers = (binding, event) => (binding.control === true) === event.ctrlKey
				&& (binding.shift === true) === event.shiftKey
				&& !event.altKey && !event.metaKey

			/**
			 * One key in NORMAL or VISUAL: a count, an opener, or a bound action.
			 * @param event - the keydown.
			 * @returns whether the layer took the key.
			 */
			const keyCommand = (event) => {
				const code = event.code
				// A count is digits; a leading zero is not, which is how `0` keeps
				// its own binding, and a shifted digit is punctuation.
				if (/^Digit[0-9]$/.test(code) && !event.shiftKey && !(code === 'Digit0' && count === '')) {
					count = (count + code.slice(5)).replace(/^0+(?=\d)/, '').slice(0, 4)
					return true
				}
				const amount = count === '' ? 1 : Math.max(1, Number(count))
				if (mode === 'visual' && visualKey(event, amount)) { clearSequence(); paint(); return true }
				if (pending !== '') {
					const row = VIM_BINDINGS.find((binding) => binding.prefix === pending && binding.key === code && matchModifiers(binding, event))
					clearSequence()
					if (row?.run !== undefined && row.run !== null) row.run(amount)
					paint()
					return true
				}
				const opener = VIM_BINDINGS.find((binding) => binding.prefix === code && binding.key === undefined && matchModifiers(binding, event))
				if (opener !== undefined) {
					count = ''
					pending = code
					paint()
					pendingTimer = window.setTimeout(() => { pending = ''; pendingTimer = 0; paint() }, sequenceMs)
					return true
				}
				const row = VIM_BINDINGS.find((binding) => binding.key === code && binding.prefix === undefined && matchModifiers(binding, event))
					?? (event.code === 'ArrowDown' || event.code === 'ArrowUp'
						? VIM_BINDINGS.find((binding) => binding.alt === code)
						: undefined)
				clearSequence()
				if (row?.run === undefined || row.run === null) {
					// A key no row claims. A character would land in whatever field
					// the shell still has focused, so it is swallowed; anything else
					// — Escape, a function key, a browser chord — belongs to the app
					// or to the page.
					paint()
					return printable(event) !== null
				}
				row.run(amount)
				paint()
				return true
			}

			/**
			 * The keys VISUAL adds on top of movement.
			 * @param event - the keydown.
			 * @param amount - the count in force.
			 * @returns whether it was one of them.
			 */
			const visualKey = (event, amount) => {
				if (event.code === 'Escape' && !event.ctrlKey) { setMode('normal'); return true }
				if (event.code === 'KeyV' && !event.ctrlKey && !event.shiftKey) { setMode('normal'); return true }
				if (event.code === 'KeyY' && !event.ctrlKey && !event.shiftKey) {
					const from = Math.min(anchor, index)
					const to = Math.max(anchor, index)
					writeClipboard(stops.slice(from, to + 1).map((stop) => textOf(stop.el, VIM_YANK)).join('\n\n'), 'selection')
					return true
				}
				if (event.code === 'KeyG' && event.shiftKey) { goTo(stops.length - 1); paintMarks(); return true }
				return false
			}

			/**
			 * One key while a line is open: HINT takes a label, `:` and `/` take
			 * text, and the editing keys work in both.
			 * @param event - the keydown.
			 * @returns whether the layer took the key.
			 */
			const keyText = (event) => {
				if (event.code === 'Escape' && !event.ctrlKey) { typed = ''; setMode('normal'); return true }
				if (event.code === 'Backspace' && !event.ctrlKey) {
					typed = typed.slice(0, -1)
					if (mode === 'hint') paintHints()
					else paint()
					return true
				}
				if (mode === 'command') {
					if (event.code === 'Enter') { commitLine(); return true }
					if (event.code === 'Tab') { typed = completeCommand(typed); paint(); return true }
					if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
						if (history.length > 0) {
							historyAt = Math.max(0, Math.min(history.length, historyAt + (event.code === 'ArrowUp' ? -1 : 1)))
							typed = history[historyAt] ?? ''
							paint()
						}
						return true
					}
				}
				if (mode === 'search' && event.code === 'Enter') { commitLine(); return true }
				const char = printable(event)
				if (char === null) return false
				typed += char
				if (mode === 'hint') {
					if (!hintTargets.some((hint) => hint.label.startsWith(typed))) {
						typed = ''
						paintHints()
						flash('no hint starts with that')
						return true
					}
					paintHints()
					return true
				}
				paint()
				return true
			}

			/**
			 * The character a keydown types, or null for a key that types nothing.
			 * `event.key` is the layout's answer, which is what a line editor wants;
			 * a bare modifier or a function key has no length.
			 * @param event - the keydown.
			 * @returns one character, or null.
			 */
			const printable = (event) => {
				if (event.ctrlKey || event.metaKey || event.altKey) return null
				const key = event.key
				return typeof key === 'string' && key.length === 1 ? key : null
			}

			/**
			 * Complete a partial `:` name from the table.
			 * @param line - what has been typed.
			 * @returns the line to show.
			 */
			const completeCommand = (line) => {
				if (line.includes(' ')) return line
				const names = commandRows().flatMap((row) => row.names)
				return names.find((name) => name.startsWith(line)) ?? line
			}

			/**
			 * The one listener. It runs in the capture phase, ahead of the shell's
			 * own adapter and ahead of the app's handlers, and it only consumes a key
			 * when the mode says the layer owns the keyboard.
			 * @param event - the keydown.
			 */
			const onKeyDown = (event) => {
				if (!live) return
				if (event.isTrusted === false) return
				if (event.defaultPrevented) return
				if (event.metaKey) return
				const target = event.composedPath?.()[0] ?? event.target
				const element = target instanceof Element ? target : null
				if (mode === 'insert') {
					// The shell stops a running turn on two Escape presses; the first
					// one both leaves INSERT and still reaches it, so neither is lost.
					if (event.code === 'Escape' && !event.ctrlKey && !event.altKey && !event.shiftKey) { setMode('normal'); return }
					if (event.ctrlKey && !event.altKey && event.code === 'BracketLeft') { event.preventDefault(); setMode('normal') }
					return
				}
				if (event.ctrlKey && event.altKey) return
				// A chord aimed at a field the shell focused is the field's, not the
				// layer's: normal mode owns bare keys, not the editing chords.
				if (event.ctrlKey && element !== null && element.closest?.(VIM_EDITABLE) !== null) return
				// A note belongs to the key that raised it; the next one retires it,
				// so the line falls back to saying where the cursor is.
				const noted = clearNote()
				const consumed = mode === 'command' || mode === 'search' || mode === 'hint'
					? keyText(event)
					: mode === 'help' ? keyHelp(event) : keyCommand(event)
				if (consumed) {
					event.preventDefault()
					event.stopPropagation()
				} else if (noted) paint()
			}

			/**
			 * The help panel scrolls with the movement keys and closes on Escape or
			 * `q`, so reading it needs no pointer either.
			 * @param event - the keydown.
			 * @returns whether the layer took the key.
			 */
			const keyHelp = (event) => {
				if (event.code === 'Escape' || (event.code === 'KeyQ' && !event.ctrlKey)) { setMode('normal'); return true }
				const height = window.innerHeight
				const step = event.code === 'KeyJ' || event.code === 'ArrowDown' ? 40
					: event.code === 'KeyK' || event.code === 'ArrowUp' ? -40
						: event.code === 'PageDown' || (event.ctrlKey && event.code === 'KeyD') ? height * 0.6
							: event.code === 'PageUp' || (event.ctrlKey && event.code === 'KeyU') ? -height * 0.6
								: event.code === 'KeyG' && event.shiftKey ? helpBox.scrollHeight
									: event.code === 'KeyG' ? -helpBox.scrollHeight : 0
				if (step === 0) return false
				if (helpBox.scrollTop !== undefined) helpBox.scrollTop += step
				return true
			}

			/**
			 * A press inside a text field means the user is typing there, with one
			 * exception: the composer is where `i` puts them, and the shell focuses
			 * it on its own whenever a session opens.
			 * @param event - the pointerdown.
			 */
			const onPointerDown = (event) => {
				if (!live) return
				const target = event.composedPath?.()[0] ?? event.target
				const element = target instanceof Element ? target : null
				if (element === null || typeof element.closest !== 'function') return
				if (element.closest('.xterm') !== null) { setMode('insert'); return }
				const field = element.closest(VIM_EDITABLE)
				if (field === null) return
				if (autoInsert && field.matches?.(VIM_COMPOSER) !== true) setMode('insert')
			}

			/**
			 * The shell focuses a field on its own — a rename box, a dialog's first
			 * input, a terminal. Following that is what keeps a modal usable without
			 * a mode change, and it is why the composer is excluded: vim means NORMAL
			 * there until the user says otherwise.
			 * @param event - the focus event.
			 */
			const onFocusIn = (event) => {
				if (!live || !autoInsert || mode === 'insert') return
				const target = event.composedPath?.()[0] ?? event.target
				const element = target instanceof Element ? target : null
				if (element === null || typeof element.closest !== 'function') return
				if (element.matches?.(VIM_COMPOSER) === true) return
				if (element.closest(VIM_EDITABLE) === null) return
				setMode('insert')
			}

			/* ------------------------------------------------------------- wiring */

			/** Keep the runtime flags in step with the knob the moment the
			 * projection moves it. */
			const readKnobs = () => {
				sequenceMs = TUNING.vimSequenceMs
				autoInsert = TUNING.vimAutoInsert >= 0.5
				const wanted = TUNING.vimEnabled >= 0.5
				if (wanted !== live) {
					live = wanted
					if (!live) {
						clearSequence()
						trimPool(badgePool, 0)
						trimPool(markPool, 0)
						helpBox.style.display = 'none'
						mode = 'normal'
					}
				}
				paint()
			}
			// The watch belongs to the injected settings scope, which cordis
			// disposes with this plugin: there is nothing here to release.
			watchTuning(ctx, readKnobs)

			// A scroll moves every rect the cursor was placed from, so the level is
			// re-read once per frame rather than once per scroll event.
			let scrollPending = 0
			const onScroll = () => {
				if (!live || scrollPending !== 0) return
				scrollPending = window.requestAnimationFrame(() => {
					scrollPending = 0
					stale = true
					refresh(true)
					paint()
				})
			}
			const onResize = () => { if (!live) return; stale = true; refresh(true); paint() }
			const onWindowBlur = () => { clearSequence(); paint() }

			window.addEventListener('keydown', onKeyDown, true)
			window.addEventListener('pointerdown', onPointerDown, true)
			window.addEventListener('focusin', onFocusIn, true)
			window.addEventListener('scroll', onScroll, { passive: true, capture: true })
			window.addEventListener('resize', onResize)
			window.addEventListener('blur', onWindowBlur)
			stale = true
			refresh(true)
			paint()

			return () => {
				window.removeEventListener('keydown', onKeyDown, true)
				window.removeEventListener('pointerdown', onPointerDown, true)
				window.removeEventListener('focusin', onFocusIn, true)
				window.removeEventListener('scroll', onScroll, { capture: true })
				window.removeEventListener('resize', onResize)
				window.removeEventListener('blur', onWindowBlur)
				if (scrollPending !== 0) window.cancelAnimationFrame(scrollPending)
				if (pendingTimer !== 0) window.clearTimeout(pendingTimer)
				if (noteTimer !== 0) window.clearTimeout(noteTimer)
				observer?.disconnect()
				vimSeat.watch.delete(adoptSeat)
				layer.remove()
			}
		}

		/**
		 * The layer, and the status line's home in the shell's own chrome: a list
		 * slot in the composer dock, where it renders beside the turn stats under
		 * the composer. Ranked after them, so the row keeps its own order.
		 */
		feature({
			id: 'vim',
			effects: [{ label: 'purifier: vim layer', build: installVim }],
			slots: [{
				name: 'conversation.composer.dock',
				options: { name: 'conversation.composer.dock', id: 'purifier-vim', order: 10 },
				occupant: VimStatusSeat,
			}],
		})


		sheet(() => `
/* Sidebar column: no fill of its own, so whatever the frame paints behind it —
   on macOS the window's vibrancy material — is the surface the sidebar sits on. */
html [class*='_sidebarCol'] {
  background: transparent;
}

/* macOS paints a tint and two blue washes over that material, in a light and a
   dark variant, and again under Reduce Transparency. These outrank all three. */
html[data-platform='darwin'] [class*='_sidebarCol'],
html[data-platform='darwin'] body[data-ds-dark-theme] [class*='_sidebarCol'] {
  background: transparent;
}

/* The sidebar's own column paints the fill everywhere except macOS, where the
   shell already leaves it transparent; it is the frame column's only child, so
   the direct-child step keeps this off nested components that share the local
   name. */
html:not([data-platform='darwin']) [class*='_sidebarCol'] > [class*='_root'] {
  background: transparent;
}

`)

		sheet(() => `
/* Title row: the product wordmark. Its mark keeps its box, because the bot below
   is registered into that slot. */
html [class*='_brandName'] {
  display: none;
}

`)

		sheet(() => `
/* New Session: shipped as a filled 38px bar, it is the first entry of the same
   list as the panel rows under it, so it takes their row — no fill and no
   border, the rows' hover surface, their 8px gutter, 16px glyph and 400 label,
   a left-aligned run instead of a centred one, and the 4px rhythm the list
   keeps between its entries. The label is the expanded bar's own child; the
   rail renders the glyph alone, and the 12px the rail's own list keeps there is
   what its 36px button already has. The column that owns the bar stands in the
   selector because the fill is painted in four shipped rules, the strongest of
   which — macOS, dark, hover — reaches (0,4,0), past what a bare rule can
   answer. */
html [class*='_sidebarCol'] button[class*='_newSession']:has([class*='_newSessionContent'] > [class*='_newSessionLabel']) {
  height: auto;
  min-height: 36px;
  /* The bottom alone: the sides keep the shipped 2px inset, and the top the
     8px margin the Windows titlebar's own rule writes. */
  margin-bottom: 4px;
  padding: 7px 8px;
  border: none;
  background: transparent;
  font-weight: 400;
}

html [class*='_sidebarCol'] button[class*='_newSession']:has([class*='_newSessionContent'] > [class*='_newSessionLabel']):hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

/* The bar's own line, left-aligned as the rows' is. The glyph takes the 16px
   and the 1px stroke every panel glyph is drawn at: the bar ships an
   emphasized 14px one, which is the one part of it the row box cannot size. */
html [class*='_sidebarCol'] [class*='_newSessionContent']:has(> [class*='_newSessionLabel']) {
  justify-content: flex-start;
  gap: 8px;
}

html [class*='_sidebarCol'] [class*='_newSessionContent']:has(> [class*='_newSessionLabel']) > svg {
  width: 16px;
  height: 16px;
  stroke-width: 1;
}

`)

		sheet(() => `
/* The mark's occupant is decoration inside a button or a window-drag surface: it
   never takes the pointer, and it is not a draggable or selectable image. */
.${BOT_CLASS} {
  display: block;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
}

`)

		sheet(() => `
/* Blank-session hero: the whale mark, the product headline, and the Preview
   badge, which the shell groups in one headline row. The row is reached through
   the hero stack rather than by its own local name, because "headline" also
   names rows in the context meter and the approval card. */
html [class*='_stack']:has(> [class*='_headline']) > [class*='_headline'] {
  display: none;
}

/* The same row, part by part: the mark's hitbox and the title group carry local
   names nothing else declares, so the hero still clears without a :has() match. */
html [class*='_fishHitbox'],
html [class*='_titleGroup'] {
  display: none;
}

`)

		sheet(() => `
/* A task that is running: the shell marks its session row with the ongoing state
   dot, which is the only state that renders an svg rather than a dot span, so
   the data-state="ongoing" attribute names exactly the rows with live activity.
   The light rides a pseudo-element, so it takes neither layout space nor the
   pointer. */
html [class*='_sessionRow']:has([data-state='ongoing']) {
  position: relative;
  /* The light sweeps the accent toward white and back, so the gradient stays in
     the accent's own hue. It used to run into the success green, which the app
     reserves for a finished task, and which read as a green wash on a light
     ground. */
  --dsh-purifier-glow: linear-gradient(
    100deg,
    var(--dsw-alias-state-business-primary, #4176e6),
    color-mix(in srgb, var(--dsw-alias-state-business-primary, #4176e6) 60%, #ffffff),
    var(--dsw-alias-state-business-primary, #4176e6)
  );
}

/* The gradient, blurred, just outside the row: a light along the edge rather
   than a line on it. The drag insert markers own both of the row's
   pseudo-elements, so a row wearing one stands the glow down. */
html [class*='_sessionRow']:has([data-state='ongoing']):not([class*='_dropBefore']):not([class*='_dropAfter'])::before {
  content: '';
  position: absolute;
  inset: -2px;
  border-radius: inherit;
  background-image: var(--dsh-purifier-glow);
  background-size: 200% 100%;
  filter: blur(6px);
  /* The still value: the breath's own midpoint, so a viewer who asked for
     reduced motion sees the same light the animation spends its time near. */
  opacity: 0.22;
  pointer-events: none;
}

/* The breath is the light, the drift is the gradient travelling along the edge.
   A viewer who asked for reduced motion keeps the glow, lit and still. */
@media (prefers-reduced-motion: no-preference) {
  html [class*='_sessionRow']:has([data-state='ongoing']):not([class*='_dropBefore']):not([class*='_dropAfter'])::before {
    animation:
      dsh-purifier-breathe ${TUNING.glowBreath}s ease-in-out infinite,
      dsh-purifier-flow ${TUNING.glowDrift}s ease-in-out infinite alternate;
  }
}

/* The swing is deliberately narrow. This light sits beside the row the eye is
   already reading, and a wide one — it opened at 0.18 to 0.62 — announced
   itself as a lamp switching rather than as a light breathing. A peak just over
   half the old one, travelling less than half as far, still says "running"
   without asking to be looked at. */
@keyframes dsh-purifier-breathe {
  0%, 100% { opacity: 0.14; }
  50% { opacity: 0.34; }
}

@keyframes dsh-purifier-flow {
  from { background-position: 0% 50%; }
  to { background-position: 100% 50%; }
}

`)

		sheet(() => `
/* The loader of a task that is running: the shipped ring and its sweeping arc
   are hidden, and the activity orb is painted on a canvas laid over the loader's
   box. The canvas lives in the body rather than in the row, because the row's
   children belong to React. */
html [class*='_sessionRow'] [class*='_spinnerTrack'],
html [class*='_sessionRow'] [class*='_spinnerArc'] {
  display: none;
}

html [class*='_sessionRow'] [class*='_spinnerMotion'] {
  animation: none;
}

`)

		sheet(() => `
/* The mobile-gateway entry in the sidebar footer keeps only its phone glyph, and
   rides the account row's line instead of taking a row of its own above it.
   That button styles itself inline, so overriding its box takes !important; the
   label is a plain span beside the glyph, and it exists only while the sidebar is
   expanded — which is also the hook that keeps these rules off the collapsed
   rail, where the two controls would not fit on one line.

   Everything is scoped under the footer area: the actions container name is also
   declared by another package, and the footer area's own name is not. */
html [class*='_footArea']:has(button[title='移动设备管理'] > span) {
  flex-direction: row;
  align-items: center;

  [class*='_settingsArea'] {
    flex: 1 1 auto;
    width: auto;
  }

  /* After the account row, so the glyph lands on its line, to its right. */
  [class*='_footerActions'] {
    order: 2;
    flex: none;
    width: auto;
  }
}

html [class*='_footArea'] button[title='移动设备管理'] > span {
  display: none;
}

html [class*='_footArea'] button[title='移动设备管理'] {
  width: 28px !important;
  height: 28px !important;
  margin: 0 !important;
  padding: 0 !important;
  justify-content: center !important;
  border-radius: var(--dsw-radius-sm);
}

html [class*='_footArea'] button[title='移动设备管理']:hover {
  background: var(--dsw-alias-interactive-bg-hover) !important;
}

`)

		sheet(() => `
/* One orb canvas per visible loader, positioned over it by transform. */
.dsh-purifier-orb {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 5;
  pointer-events: none;
}

`)

		sheet(() => `
/* The composer card. The shell paints it at the panel radius — 28px, the step
   it otherwise spends on dialogs and floating panels — so in the message column
   the card is the one surface that takes it, while everything it sits among is
   a step down: the message bubble and the attachment cards take xl (20px), the
   code blocks, the menus and the tool rows lg (16px). The capsule is then the
   roundest thing in the column with nothing to answer to, which is what reads
   as too round beside them. It takes xl — the step the conversation's own
   surfaces already share — and the dashed outline that marks the no-workspace
   state takes it too: that outline is a second arc on this same box, drawn at
   inset 0, so without it the trigger state would show two corners on one card. */
html [data-composer-card] {
  border-radius: var(--dsw-radius-xl);
}

html [data-composer-card]::after {
  border-radius: var(--dsw-radius-xl);
}

/* The composer's round action button: the send arrow, and — while a task is
   running — the stop square that takes the same seat. Both ship in the info
   fill, a saturated blue that is the only chromatic control left in an
   otherwise neutral composer; both take the neutral pair instead.

   The button is reached in two steps, and it needs both. "primary" is a local
   name five packages declare, and the composer card holds slots registered by
   others, so the card's own data attribute alone would still catch their
   controls; the controls row is what narrows it to these buttons, which are its
   following siblings in the trailing group. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary'] {
  background: var(--dsw-alias-button-contrast-fill, #f9fafb);
  color: var(--dsw-alias-label-primary-foreground, #0f1115);
}

/* The contrast pair is the shell's own inverse button — near-white on ink in
   the dark theme, a deep neutral on paper in the light one — and its hover is
   the step that belongs to each. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:hover:not(:disabled) {
  background: var(--dsw-alias-button-primary-hover, #ebedf2);
}

/* The stop state is told apart by weight as well as by glyph: a message is sent
   in solid ink, a run is interrupted on a ghosted disc, which is the weight the
   ghost-active pair already gives an engaged control. The hairline keeps the
   disc from dissolving into the card, which is one step darker than it. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:has(> svg > rect) {
  background: var(--dsw-alias-button-ghost-active-fill, #43454a);
  color: var(--dsw-alias-label-primary, #f9fafb);
  box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l4, rgba(255, 255, 255, 0.2));
}

html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:has(> svg > rect):hover:not(:disabled) {
  background: var(--dsw-alias-button-ghost-active-hover, #61666b);
}

/* The stop glyph is redrawn rather than restyled: the shipped rect fills 10 of
   the glyph's 16 units and rounds its corners by 3, which at 34px reads as a
   blob rather than as a square. The replacement is painted in currentColor, so
   it follows the glyph colour set above, and the shipped svg keeps its place in
   the tree for the label that names it. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:has(> svg > rect) > svg {
  display: none;
}

html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:has(> svg > rect)::before {
  content: '';
  display: block;
  width: 9px;
  height: 9px;
  border-radius: 2.5px;
  background: currentColor;
}

`)

		sheet(() => `
/* The bundle's own configuration form on the Plugins page. It borrows the
   shell's tokens rather than a palette of its own, so the fields read as part
   of the page in either theme; the class names are this bundle's, not the
   shell's, because every element here is ours. */
.${CONFIG_CLASS} {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-width: 640px;
}

.${CONFIG_CLASS}-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 10px 16px;
}

.${CONFIG_CLASS}-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.${CONFIG_CLASS}-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}

.${CONFIG_CLASS}-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* The slider is where the value is felt, the box beside it is where the same
   value is typed. The filled part of the track is painted from the value itself:
   the percentage arrives as a custom property, so nothing here knows a range. */
.${CONFIG_CLASS}-range {
  flex: 1 1 auto;
  min-width: 0;
  height: 32px;
  margin: 0;
  appearance: none;
  -webkit-appearance: none;
  background: transparent;
  cursor: pointer;
}

.${CONFIG_CLASS}-range::-webkit-slider-runnable-track {
  height: 6px;
  border-radius: 3px;
  background: linear-gradient(
    to right,
    var(--dsw-alias-state-business-primary) var(--dsh-purifier-fill, 0%),
    var(--dsw-alias-border-l3) var(--dsh-purifier-fill, 0%)
  );
}

.${CONFIG_CLASS}-range::-webkit-slider-thumb {
  appearance: none;
  -webkit-appearance: none;
  box-sizing: border-box;
  width: 14px;
  height: 14px;
  margin-top: -4px;
  border: 0;
  border-radius: 50%;
  /* The handle takes the accent and keeps a ring of the surface it sits on, so
     it reads as a handle in either theme: against the filled part of the track,
     against the unfilled part, and on a page that is light or dark. */
  background: var(--dsw-alias-state-business-primary);
  box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-1, #ffffff), 0 1px 2px rgba(0, 0, 0, 0.3);
}

.${CONFIG_CLASS}-range:focus-visible {
  outline: none;
}

.${CONFIG_CLASS}-range:focus-visible::-webkit-slider-thumb {
  box-shadow:
    0 0 0 2px var(--dsw-alias-bg-layer-1, #ffffff),
    0 0 0 5px color-mix(in srgb, var(--dsw-alias-state-business-primary) 32%, transparent);
}

.${CONFIG_CLASS}-range:disabled {
  opacity: 0.55;
  cursor: default;
}

.${CONFIG_CLASS}-input {
  box-sizing: border-box;
  flex: 0 0 78px;
  width: 78px;
  height: 32px;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  text-align: right;
}

.${CONFIG_CLASS}-input:focus-visible {
  border-color: var(--dsw-alias-state-business-primary);
  outline: none;
}

.${CONFIG_CLASS}-input:disabled {
  opacity: 0.55;
}

`)

		sheet(() => `
/* The vim layer: a cursor over the stop it is on, a status line, hint badges
   and the help panel. All of it is decoration — nothing here takes the
   pointer, and every box is placed from a measured rect rather than by layout,
   so the shell's own flow is never consulted. */
.dsh-purifier-vim,
.dsh-purifier-vim * {
  box-sizing: border-box;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
}

.dsh-purifier-vim {
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  color: var(--dsw-alias-state-business-primary, #4176e6);
  font: 500 11px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace;
}

/* The stop under the cursor, drawn exactly over its box: a large target reads
   as the thing being pointed at rather than as a frame around it. */
.dsh-purifier-vim-cursor {
  position: absolute;
  left: 0;
  top: 0;
  border: 1.5px solid currentColor;
  border-radius: var(--dsw-radius-md, 8px);
  background: color-mix(in srgb, currentColor 10%, transparent);
  box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 12%, transparent);
  opacity: 0;
  transition: transform 90ms ease, width 90ms ease, height 90ms ease, opacity 120ms ease;
}

.dsh-purifier-vim-cursor[data-mode='visual'] {
  border-style: dashed;
}

/* Search hits and the visual range share the marks layer. A mark is a box the
   cursor is not on, so it stays quiet where the cursor is loud. */
.dsh-purifier-vim-mark {
  position: absolute;
  left: 0;
  top: 0;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary, #f5a623) 65%, transparent);
  border-radius: var(--dsw-radius-md, 8px);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #f5a623) 14%, transparent);
}

/* A hint label, anchored at its stop's top-left corner. */
.dsh-purifier-vim-hint {
  position: absolute;
  left: 0;
  top: 0;
  width: auto;
  height: auto;
  min-width: 14px;
  padding: 0 4px;
  border-radius: 3px;
  background: var(--dsw-alias-state-warn-primary, #f5a623);
  color: var(--dsw-static-neutral-1000, #1b1b1b);
  font-weight: 700;
  letter-spacing: 0.06em;
  text-align: center;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.28);
}

/* The status line: the mode, what it is for, and whatever is half-typed. It is
   not a bubble anywhere: it wears the shell's own quiet type, and the only
   surface it ever has is the pill the turn stats beside it wear. Until the
   shell renders a dock to hold it, it reads from the frame's bottom-right
   corner, out of the composer's way. */
.dsh-purifier-vim-status {
  position: absolute;
  right: 14px;
  bottom: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: min(62vw, 760px);
  color: var(--dsw-alias-label-tertiary, #8a8a8a);
  font-family: var(--dsw-font-family, inherit);
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
}

/* The seat the shell's composer dock renders for the line. The row is the
   shell's, and the line is one of its items: same type as the turn stats, same
   pill, no box of its own. */
.dsh-purifier-vim-seat {
  display: flex;
  align-items: center;
  min-width: 0;
}

.dsh-purifier-vim-seat .dsh-purifier-vim-status {
  position: static;
  padding: 1px 8px;
  border-radius: 999px;
}

.dsh-purifier-vim-mode {
  flex: none;
  color: var(--dsw-alias-state-business-primary, #4176e6);
  font-weight: 600;
  letter-spacing: 0.06em;
}

/* The mode is the one thing the layer must not be ambiguous about. */
.dsh-purifier-vim-mode[data-mode='insert'] {
  color: var(--dsw-alias-state-success-primary, #01a241);
}

.dsh-purifier-vim-mode[data-mode='visual'],
.dsh-purifier-vim-mode[data-mode='hint'] {
  color: var(--dsw-alias-state-warn-primary, #f5a623);
}

.dsh-purifier-vim-detail {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* The dot the shell's dock rows separate their items with, and only when there
   is something on the other side of it. */
.dsh-purifier-vim-detail:not(:empty)::before {
  content: '·';
  color: var(--dsw-alias-separator-primary, currentColor);
}

/* The command and search line: the one place the layer is a text field, so it
   reads like one. */
.dsh-purifier-vim-line {
  position: absolute;
  left: 50%;
  bottom: 46px;
  transform: translateX(-50%);
  min-width: 240px;
  max-width: min(70vw, 720px);
  padding: 5px 10px;
  border: 1px solid var(--dsw-alias-state-business-primary, #4176e6);
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-overlay, rgba(250, 250, 250, 0.96));
  color: var(--dsw-alias-label-primary, #1b1b1b);
  font-size: 12px;
  white-space: pre-wrap;
  word-break: break-all;
}

/* The help panel: every key and every command, out of the same table the
   dispatcher reads, so it cannot document a key that does nothing. */
.dsh-purifier-vim-help {
  position: absolute;
  right: 14px;
  bottom: 46px;
  width: min(460px, 92vw);
  max-height: 62vh;
  overflow: auto;
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l3, rgba(0, 0, 0, 0.12));
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-bg-overlay, rgba(250, 250, 250, 0.97));
  color: var(--dsw-alias-label-secondary, #4a4a4a);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.18);
  scrollbar-width: none;
}

.dsh-purifier-vim-help::-webkit-scrollbar {
  display: none;
}

.dsh-purifier-vim-title {
  margin-bottom: 6px;
  color: var(--dsw-alias-label-primary, #1b1b1b);
  font-weight: 700;
}

.dsh-purifier-vim-row {
  display: flex;
  gap: 10px;
  padding: 1px 0;
}

.dsh-purifier-vim-row > b {
  flex: none;
  min-width: 76px;
  color: var(--dsw-alias-label-primary, #1b1b1b);
  font-weight: 600;
}

.dsh-purifier-vim-row > span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* A viewer who asked for reduced motion gets the cursor without the glide. */
@media (prefers-reduced-motion: reduce) {
  .dsh-purifier-vim-cursor {
    transition: none;
  }
}
`)

		/* ------------------------------------------------------ the knob write path */

		/**
		 * One projected knob, clamped to the range its form enforces. A value that
		 * is not a number at all is a different case and is refused outright: the
		 * form could not use it, so the knob keeps what it had.
		 * @param key - knob name.
		 * @param raw - the value the settings projection carries.
		 * @returns the accepted value, or null when there is nothing to accept.
		 */
		function clampKnob(key, raw) {
			if (typeof raw !== 'number' || !Number.isFinite(raw)) return null
			const [min, max] = BOUNDS[key]
			return Math.min(max, Math.max(min, raw))
		}

		/**
		 * Everything that repaints when a knob moves: the stylesheet's rewrite and
		 * the vim layer's flags, each registered by its own `watchTuning`, plus the
		 * configuration form's own re-render. A local edit calls them directly, so
		 * the shell follows a slider in the same frame; the projection's echo,
		 * which can only confirm what was written, arrives afterwards and moves
		 * nothing.
		 */
		const LIVE = new Set()

		/**
		 * What a local edit applied and the projection has not echoed yet. It
		 * exists so a projection still holding the previous value cannot pull a
		 * knob back under the pointer mid-drag: the host is one round trip behind,
		 * not authoritative about a value it has not been told yet.
		 */
		const PENDING = new Map()

		/** How long an edit waits for company before it is written out. */
		const WRITE_DEBOUNCE = 300

		/** This namespace's settings controller, once the provider serves it. */
		let controller = null
		/** The queued write's timer; 0 when none is waiting. */
		let flushTimer = 0
		/**
		 * What the form's status line says: `idle` before anything moved, `saving`
		 * while a write is out, then the host's answer. `refused` is the one state
		 * the Save button exists for — the edit is live either way, it is only not
		 * persisted.
		 */
		let writeState = 'idle'
		/** The form's re-render: the write state is module-level, the status line is not. */
		const writeWatchers = new Set()

		/**
		 * @param next - the new write state.
		 */
		function setWriteState(next) {
			if (writeState === next) return
			writeState = next
			for (const notify of [...writeWatchers]) notify()
		}

		/** Tell every live consumer that the knob table moved. */
		function announce() {
			for (const notify of [...LIVE]) notify()
		}

		/**
		 * The ops the host does not hold yet, in the form's row order. A knob the
		 * projection already carries is dropped from the queue rather than written
		 * again: the echo arrived, so there is nothing left to persist.
		 * @param snapshot - the namespace's form snapshot.
		 * @returns the ordered ops, empty when the host is already current.
		 */
		function pendingPlan(snapshot) {
			const ops = []
			const value = snapshot?.value
			for (const { key } of KNOBS) {
				const held = PENDING.get(key)
				if (held === undefined) continue
				const served = value === null || typeof value !== 'object' ? null : clampKnob(key, value[key])
				if (served === held) { PENDING.delete(key); continue }
				ops.push({ op: 'set', path: [key], value: held })
			}
			return ops
		}

		/**
		 * Write what the edits left behind, now rather than when the debounce runs
		 * out. The revision is read here, not carried in from a render: a drag
		 * writes more than once, and each write has to fence against what the host
		 * holds at that moment.
		 */
		function flushNow() {
			if (flushTimer !== 0) { window.clearTimeout(flushTimer); flushTimer = 0 }
			const scope = controller
			if (scope === null || typeof scope?.mutate !== 'function') return
			const snapshot = scope.getSnapshot()
			if (snapshot?.writable !== true) return
			const ops = pendingPlan(snapshot)
			if (ops.length === 0) { setWriteState('idle'); return }
			setWriteState('saving')
			scope.mutate(ops, snapshot.revision).then((accepted) => {
				setWriteState(accepted ? 'saved' : 'refused')
			}, () => setWriteState('refused'))
		}

		/** Queue the write an edit asks for, collapsing a run of them into one. */
		function queueFlush() {
			if (controller === null) return
			setWriteState('idle')
			if (flushTimer !== 0) window.clearTimeout(flushTimer)
			flushTimer = window.setTimeout(() => { flushTimer = 0; flushNow() }, WRITE_DEBOUNCE)
		}

		/**
		 * Move one knob now, locally, and queue the write that persists it. The
		 * value takes the same clamp the projection's reader applies, so a slider
		 * and a hand-written patch can never disagree about a bound.
		 * @param key - knob name.
		 * @param raw - the value to apply.
		 */
		function applyKnob(key, raw) {
			const next = clampKnob(key, raw)
			if (next === null) return
			PENDING.set(key, next)
			if (TUNING[key] !== next) {
				TUNING[key] = next
				announce()
			}
			queueFlush()
		}

		/**
		 * Follow the knobs the host half declares. The settings service projects
		 * every plugin's volatile config to the browser; a bundle installed without
		 * a settings provider simply keeps the declared defaults.
		 *
		 * The provider is a peer client plugin, not an ancestor, and it can still be
		 * mounting while this bundle applies — on this shell it is. `inject` is what
		 * bridges that: the watch starts when the service appears, whenever that is,
		 * instead of reading a service this plugin would never see.
		 *
		 * The reader doubles as a live consumer: a local edit announces itself
		 * through this same callback, and a projection that is behind the write in
		 * flight is ignored rather than allowed to undo it.
		 * @param ctx - client root context.
		 * @param onChange - called after an accepted change.
		 */
		function watchTuning(ctx, onChange) {
			ctx.inject(['configForms'], (scoped) => {
				const scope = scoped.get('configForms')?.get(NAMESPACE)
				if (scope === undefined) return
				/**
				 * What this reader last accepted. Each reader keeps its own, because
				 * the table is shared: comparing against the live values would let the
				 * first reader's write-back starve every later one, which is exactly
				 * what the stylesheet did to the vim layer's own watch.
				 */
				let seen = { ...TUNING }
				const read = () => {
					const value = scope.getSnapshot().value
					if (value === null || typeof value !== 'object') return
					let changed = false
					for (const key of Object.keys(TUNING)) {
						const next = clampKnob(key, value[key])
						if (next === null) continue
						const held = PENDING.get(key)
						if (held !== undefined) {
							// Behind this edit, or echoing it. Behind: the local value
							// stands, because the pointer is still on it. Echoing: the
							// queue entry is done and the two now agree.
							if (next !== held) continue
							PENDING.delete(key)
						}
						if (next === seen[key]) continue
						seen[key] = next
						TUNING[key] = next
						changed = true
					}
					if (changed) onChange()
				}
				scoped.effect(() => {
					LIVE.add(onChange)
					read()
					const stop = scope.subscribe(read)
					return () => { stop(); LIVE.delete(onChange) }
				}, 'purifier: tuning watch')
			})
		}

		/* --------------------------------------------------- the stylesheet's tag */

		/** Identity of this bundle's one style tag, in the shell's tag convention. */
		const STYLE_KEY = 'dsh-purifier/purifier.css'

		/**
		 * Install the stylesheet, reusing a tag a previous materialization left
		 * behind (HMR remounts the same row). The glow's two durations are written
		 * into the text, so a knob change rewrites this tag rather than reloading
		 * the plugin.
		 * @param ctx - client root context.
		 * @returns disposer removing the tag this call created.
		 */
		function installStylesheet(ctx) {
			if (typeof document === 'undefined') return () => {}
			const selector = 'style[data-plugin-css=' + JSON.stringify(STYLE_KEY) + ']'
			const existing = document.querySelector(selector)
			const tag = existing ?? document.createElement('style')
			if (existing === null) {
				tag.dataset.plugin = 'dsh-purifier'
				tag.dataset.pluginCss = STYLE_KEY
				document.head.appendChild(tag)
			}
			const write = () => { tag.textContent = stylesheet() }
			write()
			watchTuning(ctx, write)
			return () => {
				if (existing === null) tag.remove()
			}
		}

		/** Required service: the UI slot registry. */
		const inject = ['slots']

		/* ------------------------------------------------------------- the form */

		/** The form's root class; its rules and its elements share the prefix. */
		const CONFIG_CLASS = 'dsh-purifier-config'
		/** What the form's status line says, one string per outcome. */
		const SAVING = 'Saving…'
		const SAVED = 'Saved to the profile patch'
		const REFUSED = 'The host refused the write'
		const WAITING = 'Waiting for the host configuration…'
		const READ_ONLY = 'This configuration is read-only here'

		/**
		 * One knob as the host serves it: the projected value when that is a
		 * usable number, the declared default otherwise. A field the projection
		 * dropped — or a page with no settings provider at all — still has to show
		 * something, and the default is what the browser half is drawing with.
		 *
		 * An edit in flight outranks both: the projection is a round trip behind a
		 * slider, and the value under the pointer is the one the user means.
		 * @param state - the namespace's form snapshot.
		 * @param key - knob name.
		 * @returns the value the form shows for that knob.
		 */
		function servedKnob(state, key) {
			const held = PENDING.get(key)
			if (held !== undefined) return held
			const value = state?.value
			if (value === null || typeof value !== 'object') return DEFAULTS[key]
			return clampKnob(key, value[key]) ?? DEFAULTS[key]
		}

		/**
		 * What one input shows: the draft while the user has one, the served value
		 * otherwise, always as the string a number input round-trips.
		 * @param draft - the raw draft, or null while the form follows the host.
		 * @param state - the namespace's form snapshot.
		 * @param key - knob name.
		 * @returns the input's value.
		 */
		function shownKnob(draft, state, key) {
			const raw = draft?.[key]
			return typeof raw === 'string' ? raw : String(servedKnob(state, key))
		}

		/**
		 * What one slider sits on: a number, never the half-typed string a box can
		 * hold. `4.` and an emptied field both leave the slider where the table is.
		 * @param draft - the raw draft, or null while the form follows the host.
		 * @param state - the namespace's form snapshot.
		 * @param key - knob name.
		 * @returns the value the range input shows.
		 */
		function sliderKnob(draft, state, key) {
			const raw = draft?.[key]
			if (typeof raw === 'string' && raw.trim() !== '') {
				const typed = clampKnob(key, Number(raw))
				if (typed !== null) return typed
			}
			return servedKnob(state, key)
		}

		/**
		 * Where a value sits in its own range, as the percentage the filled part of
		 * the slider's track is painted from.
		 * @param key - knob name.
		 * @param value - the value the slider is showing.
		 * @returns the percentage, from 0 to 100.
		 */
		function fillPercent(key, value) {
			const [min, max] = BOUNDS[key]
			return max === min ? 0 : ((value - min) / (max - min)) * 100
		}

		/** Every declared default, applied live: one move of nine knobs, one write. */
		function applyDefaults() {
			for (const { key } of KNOBS) applyKnob(key, DEFAULTS[key])
		}

		/**
		 * What one field says on hover: the host half's sentence for the knob, and
		 * the range it takes unless that range is only off and on, where the label
		 * already says so. The form has room above a control for a label, not for
		 * the sentence a knob like `0.7t` or `gg` needs to explain itself.
		 * @param key - knob name.
		 * @returns the title the field carries.
		 */
		function fieldHint(key) {
			const [min, max] = BOUNDS[key]
			const text = HINTS[key] ?? ''
			return min === 0 && max === 1 ? text : `${text} (${min}–${max})`
		}

		/**
		 * The namespace's live form snapshot. The row's own page re-renders with
		 * the settings mirror and hands a fresh snapshot down, but the bundle's
		 * page mounts its occupant once and keeps it: the form subscribes to the
		 * controller rather than trusting the props it happened to be rendered
		 * with, and a write folds back into both call sites the same way.
		 * @param scope - the settings service's controller for this namespace.
		 * @returns the current snapshot.
		 */
		function useConfigState(scope) {
			const [state, setState] = useState(() => scope?.getSnapshot())
			useEffect(() => scope?.subscribe(() => setState(scope.getSnapshot())), [scope])
			return state
		}

		/**
		 * The bundle's configuration, as the Plugins page renders it: a slider and a
		 * box per knob, both live. Moving either one applies the value to the
		 * browser half's own table at once — the stylesheet, the orb and the gaze
		 * follow in the same frame — while the write that persists it follows on a
		 * short debounce, so a drag is one entry in the profile patch rather than
		 * sixty. Save is what writes without waiting, and what retries a write the
		 * host refused.
		 * @param props - the slot's owner props, plus the injected namespace scope.
		 * @returns the form, or null where the page asks only for a summary line.
		 */
		function PurifierConfig(props) {
			const scope = props.scope
			const state = useConfigState(scope)
			const [draft, setDraft] = useState(null)
			const [, bump] = useState(0)
			// One notifier, two registrations: `LIVE` is what repaints the shell when
			// a knob moves, and the write state is module-level, so the status line
			// needs a render of its own when a write goes out or comes back.
			useEffect(() => {
				const notify = () => bump((count) => count + 1)
				LIVE.add(notify)
				writeWatchers.add(notify)
				return () => { LIVE.delete(notify); writeWatchers.delete(notify) }
			}, [scope])
			// The occupant keeps the description the shell reads from the bundle:
			// the row's summary cell stays empty rather than replacing it.
			if (props.view === 'summary' || scope === undefined) return null
			const ready = state.status === 'ready' || state.status === 'loading'
			const writable = ready && state.writable === true
			// What Save would write. Building it here is also what retires a queue
			// entry the projection has since caught up with.
			const queued = writable ? pendingPlan(state) : []
			const status = !ready ? WAITING : !writable ? READ_ONLY
				: writeState === 'saving' ? SAVING
					: writeState === 'saved' ? SAVED
						: writeState === 'refused' ? REFUSED : ''
			/**
			 * One edit, from either control. The draft keeps the text the user is
			 * typing, the table takes the number it means — applied now, not on a
			 * Save — and the write that persists it waits for the drag to stop. An
			 * emptied box asks for no write at all: empty is not zero.
			 */
			const edit = (key, raw) => {
				setDraft((current) => ({ ...(current ?? {}), [key]: raw }))
				if (String(raw).trim() === '') return
				applyKnob(key, Number(raw))
			}
			/** A control that has let go: its text snaps to the value it applied. */
			const release = (key) => {
				setDraft((current) => {
					if (current === null || current[key] === undefined) return current
					const next = { ...current }
					delete next[key]
					return Object.keys(next).length === 0 ? null : next
				})
				flushNow()
			}
			return jsxs('div', {
				className: CONFIG_CLASS,
				'data-plugin-config': NAMESPACE,
				children: [
					jsx('div', {
						className: `${CONFIG_CLASS}-grid`,
						children: KNOBS.map(({ key, label, step }) => {
							const shown = shownKnob(draft, state, key)
							const live = sliderKnob(draft, state, key)
							const [min, max] = BOUNDS[key]
							return jsxs('label', {
								className: `${CONFIG_CLASS}-field`,
								// The whole field answers the pointer: the label, the
								// handle and the box all sit inside it.
								title: fieldHint(key),
								children: [
									jsx('span', { className: `${CONFIG_CLASS}-label`, children: label }),
									jsxs('span', {
										className: `${CONFIG_CLASS}-row`,
										children: [
											jsx('input', {
												className: `${CONFIG_CLASS}-range`,
												type: 'range',
												min,
												max,
												step,
												value: live,
												disabled: !writable,
												style: { '--dsh-purifier-fill': `${r2(fillPercent(key, live))}%` },
												onChange: (event) => edit(key, event.target.value),
												onPointerUp: () => release(key),
												onKeyUp: () => release(key),
											}),
											jsx('input', {
												className: `${CONFIG_CLASS}-input`,
												type: 'number',
												min,
												max,
												step,
												value: shown,
												disabled: !writable,
												onChange: (event) => edit(key, event.target.value),
												onBlur: () => release(key),
											}),
										],
									}),
								],
							}, key)
						}),
					}),
					jsxs('div', {
						className: `${CONFIG_CLASS}-actions`,
						children: [
							jsx('button', {
								className: `${CONFIG_CLASS}-action ${CONFIG_CLASS}-save`,
								type: 'button',
								disabled: !writable || writeState === 'saving' || queued.length === 0,
								onClick: () => flushNow(),
								children: 'Save',
							}),
							jsx('button', {
								className: `${CONFIG_CLASS}-action`,
								type: 'button',
								disabled: !writable,
								onClick: () => {
									setDraft(null)
									applyDefaults()
								},
								children: 'Use defaults',
							}),
							jsx('span', {
								className: `${CONFIG_CLASS}-note`,
								role: 'status',
								children: status,
							}),
						],
					}),
				],
			})
		}

		/**
		 * Contribute the bundle's configuration to the Plugins page: the bundle's
		 * own page gets the form between its description and its rows, and the
		 * loader row gets a page of its own behind the configure control. Both wait
		 * for the host to serve the namespace, so a deployment that never composed
		 * this row — or one without a settings provider — shows no trace of either.
		 * @param ctx - client root context.
		 */
		function installConfigPage(ctx) {
			ctx.inject(['configForms'], (scoped) => {
				const forms = scoped.get('configForms')
				scoped.effect(() => forms.whileServed([NAMESPACE], () => {
					const scope = forms.get(NAMESPACE)
					// The write path's handle on the namespace: an edit writes through
					// the same controller the form reads its snapshot from.
					controller = scope
					const bound = () => ({ scope })
					const stopBundle = scoped.slots.inject('plugins.bundle.config', () => scoped.slots.register(
						{ name: 'plugins.bundle.config', key: BUNDLE_KEY, inject: bound },
						PurifierConfig,
					))
					const stopRow = scoped.slots.inject('plugins.row.config', () => scoped.slots.register(
						{ name: 'plugins.row.config', key: ROW_KEY, inject: bound },
						PurifierConfig,
					))
					return () => {
						if (controller === scope) controller = null
						stopBundle()
						stopRow()
					}
				}), 'purifier: config page')
			})
		}

		/**
		 * The form owns no effect of its own: it waits for the settings provider
		 * through `ctx.inject`, which is why it registers as a setup rather than as
		 * an effect like the sheet and the layer.
		 */
		feature({ id: 'config-form', setup: installConfigPage })


		/* ------------------------------------------------------------ the orb */

		/** The loaders this painter draws for: a running session's status dot. */
		const ORB_SELECTOR = `[class*='_sessionRow'] [data-state='ongoing']`
		/**
		 * Particles behind this depth are dropped, as purifier drops them for a
		 * small widget: at this size they read as noise around the ball.
		 */
		const ORB_CULL = 0.18
		/**
		 * Depth shading, precomputed: the opacity of a particle is
		 * `0.3 + 0.7 * depth^1.2`, a pure function of its depth, which a frame
		 * would otherwise spend a `Math.pow` per particle on. These many steps put
		 * the error under a thousandth of an alpha unit — nothing an eye can find
		 * on a dot this size.
		 */
		const ORB_SHADE_STEPS = 256
		const ORB_SHADE = new Float64Array(ORB_SHADE_STEPS + 1)
		for (let i = 0; i <= ORB_SHADE_STEPS; i++) {
			ORB_SHADE[i] = 0.3 + 0.7 * Math.pow(i / ORB_SHADE_STEPS, 1.2)
		}
		/** Golden angle: the Fibonacci lattice that spreads points on a sphere. */
		const ORB_GOLDEN = Math.PI * (3 - Math.sqrt(5))
		/**
		 * The ball's radius as a fraction of the box edge — the margin it keeps —
		 * and a front particle's radius as a fraction of the same edge. The
		 * lattice is projected in ball radii and scaled by these, so the loader's
		 * canvas, the brand mark's SVG element and the file in `docs/` all draw
		 * the same particle by scaling alone.
		 */
		const ORB_SCALE = 0.43
		const ORB_DOT = 0.06
		/** A particle's radius at the front of the ball, in ball radii. */
		const ORB_DOT_BALL = ORB_DOT / ORB_SCALE
		/** Under this many device pixels a dot stops reading as a dot. */
		const ORB_MIN_DOT = 0.7

		/**
		 * Geometry of every particle: a golden-angle lattice walked from pole to
		 * pole, so the points spread evenly. A particle's own contribution — its
		 * ring radius, its cosine and sine — is constant, so it is measured once
		 * here; only the rotations depend on time.
		 * @param count - particles on the sphere.
		 * @returns the lattice, tagged with the count it was built for.
		 */
		function buildLattice(count) {
			// Two points is the least that spans a sphere. The form's floor is far
			// above it; this only guards a lattice built outside the knobs.
			const points = Math.max(2, Math.round(count))
			const cos = new Float64Array(points)
			const sin = new Float64Array(points)
			const y = new Float64Array(points)
			const ring = new Float64Array(points)
			for (let i = 0; i < points; i++) {
				const theta = ORB_GOLDEN * i
				cos[i] = Math.cos(theta)
				sin[i] = Math.sin(theta)
				y[i] = 1 - (i / (points - 1)) * 2
				ring[i] = Math.sqrt(Math.max(0, 1 - y[i] * y[i]))
			}
			return { count: points, cos, sin, y, ring }
		}

		/** The lattice in use; rebuilt only when the particle count moves. */
		let lattice = buildLattice(TUNING.orbParticles)

		/**
		 * Project the lattice at one phase, in ball radii.
		 *
		 * The model is purifier's (`../purifier`,
		 * `src/modes/tui/widgets/particles.rs`): a golden-angle lattice, yaw at
		 * `t` and pitch at `0.7t`, and an orthographic projection. Purifier
		 * carries the volume by multiplying each particle toward black; that
		 * leaves a ring of dark specks wherever the sphere curves away, so the
		 * depth is carried by opacity here instead — the far particles fade into
		 * whatever is behind the ball rather than darkening on top of it. Front
		 * particles are opaque and a little larger; the ones behind thin out.
		 * @param source - the lattice to project.
		 * @param t - yaw phase in radians; pitch runs at 0.7 of it.
		 * @param out - scratch arrays to fill, in ball radii: x and y about the
		 * centre, r the particle's own radius, a its opacity.
		 * @returns how many particles are left after the cull.
		 */
		function projectOrb(source, t, out) {
			if (out.x.length < source.count) {
				out.x = new Float64Array(source.count)
				out.y = new Float64Array(source.count)
				out.r = new Float64Array(source.count)
				out.a = new Float64Array(source.count)
			}
			const cosYaw = Math.cos(t)
			const sinYaw = Math.sin(t)
			const cosPitch = Math.cos(t * 0.7)
			const sinPitch = Math.sin(t * 0.7)
			const { count, cos, sin, y, ring } = source
			let drawn = 0
			for (let i = 0; i < count; i++) {
				// Yaw turns the lattice about the vertical axis...
				const x = (cos[i] * cosYaw - sin[i] * sinYaw) * ring[i]
				const z = (cos[i] * sinYaw + sin[i] * cosYaw) * ring[i]
				// ...then pitch tips the result toward the viewer.
				const py = y[i] * cosPitch - z * sinPitch
				const pz = y[i] * sinPitch + z * cosPitch
				const depth = (pz + 1) / 2
				if (depth < ORB_CULL) continue
				out.x[drawn] = x
				out.y[drawn] = py
				out.r[drawn] = ORB_DOT_BALL * (0.55 + 0.65 * depth)
				out.a[drawn] = ORB_SHADE[(depth * ORB_SHADE_STEPS) | 0]
				drawn++
			}
			return drawn
		}

		/** The painter's own projection, held across frames rather than rebuilt. */
		const orbPoints = {
			x: new Float64Array(0),
			y: new Float64Array(0),
			r: new Float64Array(0),
			a: new Float64Array(0),
		}

		/**
		 * Paint one activity orb: the projected lattice, in the accent, on a
		 * canvas of `size` device pixels.
		 * @param ctx2d - canvas context to draw into.
		 * @param size - backing store edge in device pixels.
		 * @param t - yaw phase in radians.
		 * @param accent - the resolved accent colour.
		 */
		function paintOrb(ctx2d, size, t, accent) {
			ctx2d.clearRect(0, 0, size, size)
			const centre = size / 2
			const scale = size * ORB_SCALE
			// A tiny loader would round the front dots away to nothing; this floor
			// keeps it a speckle of a ball rather than a smear.
			const grow = Math.max(1, ORB_MIN_DOT / (size * ORB_DOT))
			const drawn = projectOrb(lattice, t, orbPoints)
			ctx2d.fillStyle = accent
			for (let i = 0; i < drawn; i++) {
				ctx2d.globalAlpha = orbPoints.a[i]
				ctx2d.beginPath()
				ctx2d.arc(orbPoints.x[i] * scale + centre, orbPoints.y[i] * scale + centre, orbPoints.r[i] * scale * grow, 0, Math.PI * 2)
				ctx2d.fill()
			}
			ctx2d.globalAlpha = 1
		}

		/**
		 * Draw an orb for every visible loader, and keep each one over its box.
		 *
		 * The canvases belong to this plugin: they live in the body and are moved
		 * by transform, so the rows React owns are never touched. Boxes are
		 * re-measured on scroll, on resize and on a slow tick rather than per
		 * frame, and the animation stops outright when no loader is on screen.
		 * @returns disposer removing every canvas and listener.
		 */
		function installOrbPainter() {
			if (typeof document === 'undefined' || typeof document.createElement !== 'function') return () => {}
			const orbs = new Map()
			const probe = document.createElement('span')
			probe.setAttribute('aria-hidden', 'true')
			probe.style.cssText = 'position:absolute;left:-9999px;top:0;color:var(--dsw-alias-state-business-primary,#4176e6)'
			document.body.appendChild(probe)
			const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
			let accent = 'rgb(65,118,230)'
			let frame = 0
			let ticker = 0
			let pending = 0
			let started = -1

			/**
			 * Resolve the accent through a probe element: reading the custom
			 * property itself returns its `var()` chain, not a colour.
			 * @returns the accent as an `rgb(...)` string.
			 */
			const readAccent = () => {
				const parts = /(\d+)\D+(\d+)\D+(\d+)/.exec(getComputedStyle(probe).color)
				return parts === null ? accent : `rgb(${parts[1]},${parts[2]},${parts[3]})`
			}

			const draw = (now) => {
				if (started < 0) started = now
				// The knobs are read per frame, so a change lands on the next one.
				const points = Math.round(TUNING.orbParticles)
				if (lattice.count !== points) lattice = buildLattice(points)
				const t = reduced.matches ? 0 : ((now - started) / 1000) * TUNING.orbSpin
				if (!document.hidden) {
					for (const orb of orbs.values()) paintOrb(orb.ctx, orb.size, t, accent)
				}
				frame = requestAnimationFrame(draw)
			}

			const start = () => {
				if (frame !== 0) return
				started = -1
				frame = requestAnimationFrame(draw)
			}

			const stop = () => {
				if (frame === 0) return
				cancelAnimationFrame(frame)
				frame = 0
			}

			/** Measure every loader, create or drop its canvas, and start or stop
			 * the animation to match what is on screen. */
			const sync = () => {
				const live = new Set(document.querySelectorAll(ORB_SELECTOR))
				for (const [element, orb] of orbs) {
					if (live.has(element) && element.isConnected) continue
					orb.canvas.remove()
					orbs.delete(element)
				}
				if (live.size === 0) {
					// Nothing to draw for. The accent read below forces a style
					// resolution, so it waits: a plugin with no orb on screen costs
					// one query per tick and nothing else.
					stop()
					return
				}
				accent = readAccent()
				const dpr = window.devicePixelRatio || 1
				for (const element of live) {
					const box = element.getBoundingClientRect()
					const side = Math.max(6, Math.round(Math.min(box.width, box.height)))
					let orb = orbs.get(element)
					if (orb === undefined) {
						const canvas = document.createElement('canvas')
						canvas.className = 'dsh-purifier-orb'
						canvas.setAttribute('aria-hidden', 'true')
						document.body.appendChild(canvas)
						orb = { canvas, ctx: canvas.getContext('2d'), size: 0 }
						orbs.set(element, orb)
					}
					const backing = Math.max(6, Math.round(side * dpr))
					if (orb.size !== backing) {
						orb.canvas.width = backing
						orb.canvas.height = backing
						orb.canvas.style.width = `${side}px`
						orb.canvas.style.height = `${side}px`
						orb.size = backing
					}
					orb.canvas.style.transform = `translate(${Math.round(box.left + (box.width - side) / 2)}px, ${Math.round(box.top + (box.height - side) / 2)}px)`
				}
				start()
			}

			/** A scroll or a resize moves the boxes; re-measure on the next frame. */
			const requestSync = () => {
				if (pending !== 0) return
				pending = requestAnimationFrame(() => {
					pending = 0
					sync()
				})
			}

			sync()
			ticker = setInterval(sync, 1000)
			window.addEventListener('scroll', requestSync, { passive: true, capture: true })
			window.addEventListener('resize', requestSync)
			return () => {
				stop()
				clearInterval(ticker)
				if (pending !== 0) cancelAnimationFrame(pending)
				window.removeEventListener('scroll', requestSync, { capture: true })
				window.removeEventListener('resize', requestSync)
				for (const orb of orbs.values()) orb.canvas.remove()
				orbs.clear()
				probe.remove()
			}
		}

		/**
		 * The painter is one effect: it starts when the plugin mounts and takes
		 * every canvas and listener it added back out with it.
		 */
		feature({ id: 'loader-orb', effects: [{ label: 'purifier: loader orbs', build: installOrbPainter }] })


		/* ----------------------------------------------------------- the logo */

		/**
		 * The mark's box, in the file's own units. `package.json` declares
		 * `icon.svg`, and the shell's plugin inventory draws whatever that file
		 * holds at 30px inside a 40px tile — in the Installed list, on the bundle's
		 * card, and on its page — without ever mounting this plugin in a page.
		 */
		const LOGO_BOX = 64
		/**
		 * The still frame the mark is drawn at. A lattice stopped at any phase has
		 * a gap somewhere, so the frame is a measurement rather than a taste: this
		 * is the yaw a sweep of the phase found the smallest hole at — 257.6°,
		 * within 0.6% of the optimum, rounded to a tenth of a radian. The worst
		 * frame of this lattice leaves a hole 43% wider, which is the difference
		 * between a ball and a ring.
		 */
		const LOGO_YAW = 4.5
		/**
		 * The mark's particles, projected once. The lattice is the loader's own, at
		 * the count the knobs default to, so the logo and the loader are the same
		 * sphere seen twice; a logo that followed `orbParticles` would be a setting
		 * rather than an identity, and neither file could be compared against it.
		 *
		 * Nothing moves in either file. The orb turns on a running row because a
		 * running task is what it marks; a logo that turned would read as a second
		 * loader, and a still frame is the one drawing a file can carry.
		 */
		const LOGO_DOTS = (() => {
			const points = {
				x: new Float64Array(0),
				y: new Float64Array(0),
				r: new Float64Array(0),
				a: new Float64Array(0),
			}
			const drawn = projectOrb(buildLattice(DEFAULTS.orbParticles), LOGO_YAW, points)
			const centre = LOGO_BOX / 2
			const scale = LOGO_BOX * ORB_SCALE
			const dots = []
			for (let i = 0; i < drawn; i++) {
				dots.push({
					cx: r2(centre + points.x[i] * scale),
					cy: r2(centre + points.y[i] * scale),
					r: r2(points.r[i] * scale),
					a: r2(points.a[i]),
				})
			}
			return dots
		})()
		/**
		 * The two blues the app draws this orb in, and the files' own colours: the
		 * theme resolves `--dsw-alias-state-business-primary` to the first on its
		 * light ground and to the second on its dark one.
		 */
		const LOGO_INK = { light: '#4176e6', dark: '#7aaaff' }

		/** The particles as SVG circles, in the box's own units. */
		function logoCircles() {
			return LOGO_DOTS.map(dot => `  <circle cx="${dot.cx}" cy="${dot.cy}" r="${dot.r}" opacity="${dot.a}"/>`).join('\n')
		}

		/**
		 * This package's logo files, written out of the particles above so neither
		 * can drift from the drawing they came from. Exported for the self-check,
		 * which regenerates both and compares them byte for byte; `verify.mjs
		 * --write-logo` writes them.
		 *
		 * They differ in one thing, the fill. The README's copy carries both accents
		 * through the `prefers-color-scheme` query a markdown viewer applies to an
		 * image, because there the reader's colour scheme is the ground. The icon
		 * carries one, because the tile it lands in follows the app's theme while
		 * that query follows the system's, and the two can disagree: one blue reads
		 * on either ground, where the wrong one of a pair would not.
		 * @returns file name to contents, for the files in the repository root.
		 */
		function logoFiles() {
			const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LOGO_BOX} ${LOGO_BOX}" width="${LOGO_BOX}" height="${LOGO_BOX}" role="img">
<title>dsh-purifier</title>`
			return {
				'icon.svg': `${head}
<g fill="${LOGO_INK.light}">
${logoCircles()}
</g>
</svg>
`,
				'docs/logo.svg': `${head}
<style>g{fill:${LOGO_INK.light}}@media (prefers-color-scheme:dark){g{fill:${LOGO_INK.dark}}}</style>
<g>
${logoCircles()}
</g>
</svg>
`,
			}
		}

		/* --------------------------------------------------------------- apply */

		/**
		 * Contribute every registered feature for as long as this plugin is
		 * mounted, in the order the files under `src/` declare them: the stylesheet,
		 * the bot in the mark's cell, the vim layer with its seat in the shell's
		 * composer dock, the bundle's configuration form, and the loader orbs. Each
		 * feature's own file says what it contributes; this function never learns
		 * their names.
		 * @param ctx - Client root context.
		 */
		function apply(ctx) {
			for (const entry of FEATURES) {
				// The effect callback receives no context of its own, so the builder is
				// handed one from here.
				for (const effect of entry.effects ?? []) ctx.effect(() => effect.build(ctx), effect.label)
				for (const slot of entry.slots ?? []) {
					ctx.slots.inject(slot.name, () => ctx.slots.register(slot.options, slot.occupant))
				}
				entry.setup?.(ctx)
			}
		}

		exports.apply = apply
		exports.inject = inject
		// The self-check's handle on the logo: both files are regenerated from this
		// and compared against what is on disk, so the icon the plugin list draws
		// and the drawing in the README are the same 39 particles. Nothing in the
		// shell reads it — the shell reads the file.
		exports.logoFiles = logoFiles
		return module.exports
	},
})
