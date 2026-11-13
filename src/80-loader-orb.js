		/* ------------------------------------------------------------ the orb */

		/** The row a loader is drawn on: the element the shell glides on a reorder. */
		const ORB_ROW = "[class*='_sessionRow']"
		/** The loaders this painter draws for: a running session's status dot. */
		const ORB_SELECTOR = `${ORB_ROW} [data-state='ongoing']`
		/**
		 * The column the rows are rendered in, and the only place a loader mounts.
		 * A reorder is a mutation inside it and little else is, which is what makes
		 * it the one subtree worth watching: a conversation streaming a message is
		 * the column next door.
		 */
		const ORB_COLUMN = "[class*='_sidebarCol']"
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
		 * Whether the row under a loader is on its way somewhere.
		 *
		 * A row that changes place does not jump: the shell measures its box before
		 * the commit and glides it from there over 200ms (`AnimatedRows`), and a box
		 * an animation is moving is read where the animation has it. A canvas
		 * measured once after a reorder would therefore sit where the row used to
		 * be, for the whole of the glide — which is what the animation on the row
		 * itself answers. The halo this bundle paints breathes on the row's
		 * `::before`, and that is not motion, so the animations are asked of the row
		 * alone and a pseudo-element's is passed over: one that targeted the row
		 * would keep the painter measuring for as long as the Session ran.
		 * @param element - a loader the painter is drawing for.
		 * @returns whether the row above it is gliding.
		 */
		function rowGliding(element) {
			const row = typeof element.closest === 'function' ? element.closest(ORB_ROW) : null
			if (row === null || typeof row.getAnimations !== 'function') return false
			for (const animation of row.getAnimations()) {
				if ((animation.effect?.pseudoElement ?? null) === null) return true
			}
			return false
		}

		/**
		 * Whether the whole orb is drawn over its own row rather than over an
		 * ancestor's clip or a surface in front of it.
		 *
		 * The canvas lives in the body, outside the scroller that owns the row. A
		 * row scrolled under the list's edge still has a viewport box — above the
		 * list, over the navigation — and moving the canvas there paints the loader
		 * over whatever covers the row. Hit-test the canvas' corners and centre to
		 * ask the browser's own paint order and clipping instead: when any point
		 * resolves to something outside the row, the orb is not visible as part of
		 * the row and is hidden.
		 * @param element - the loader the canvas is for.
		 * @param box - the square viewport box the canvas will stand in.
		 * @returns whether every corner of the orb is on top of its row.
		 */
		function orbExposed(element, box) {
			if (box.width <= 0 || box.height <= 0) return false
			if (typeof document.elementFromPoint !== 'function') return true
			const row = typeof element.closest === 'function' ? element.closest(ORB_ROW) : null
			if (row === null) return false
			const left = box.left
			const top = box.top
			const right = box.left + box.width
			const bottom = box.top + box.height
			const inset = 0.5
			const points = [
				[left + inset, top + inset],
				[right - inset, top + inset],
				[left + inset, bottom - inset],
				[right - inset, bottom - inset],
				[(left + right) / 2, (top + bottom) / 2],
			]
			for (const [x, y] of points) {
				if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) return false
				const hit = document.elementFromPoint(x, y)
				if (hit === null || (hit !== row && row.contains?.(hit) !== true)) return false
			}
			return true
		}

		/**
		 * Draw an orb for every visible loader, and keep each one over its box.
		 *
		 * The canvases belong to this plugin: they live in the body and are moved
		 * by transform, so the rows React owns are never touched. Boxes are
		 * re-measured on scroll, on resize, on a slow tick and on the frame after
		 * the rows change — and, for as long as a row is gliding to the place a
		 * reorder gave it, on every frame, which is the one motion the slow paths
		 * cannot land on.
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
					for (const orb of orbs.values()) if (orb.visible) paintOrb(orb.ctx, orb.size, t, accent)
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
				let gliding = false
				for (const element of live) {
					if (rowGliding(element)) gliding = true
					const box = element.getBoundingClientRect()
					const side = Math.max(6, Math.round(Math.min(box.width, box.height)))
					let orb = orbs.get(element)
					if (orb === undefined) {
						const canvas = document.createElement('canvas')
						canvas.className = 'dsh-purifier-orb'
						canvas.setAttribute('aria-hidden', 'true')
						canvas.style.visibility = 'hidden'
						document.body.appendChild(canvas)
						orb = { canvas, ctx: canvas.getContext('2d'), size: 0, visible: false }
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
					const left = box.left + (box.width - side) / 2
					const top = box.top + (box.height - side) / 2
					orb.canvas.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
					const visible = orbExposed(element, { left, top, width: side, height: side })
					if (orb.visible !== visible) {
						orb.visible = visible
						orb.canvas.style.visibility = visible ? '' : 'hidden'
					}
				}
				start()
				// The row that asked for this pass is still moving: a reorder glides
				// it from the box it held before the commit, so the frames after this
				// one follow it to the place the shell is taking it. The chain ends by
				// itself — the last frame of a glide leaves the row with nothing
				// animating — and a still screen never enters it.
				if (gliding) requestSync()
			}

			/** A scroll, a resize or a row that moved: re-measure on the next frame. */
			const requestSync = () => {
				if (pending !== 0) return
				pending = requestAnimationFrame(() => {
					pending = 0
					sync()
				})
			}

			/**
			 * Watch where the rows are, so one that moves is measured on the next
			 * frame rather than on the next tick.
			 *
			 * The state this answers is the shell's own: a row that changes place is
			 * a mutation first and a glide after it — React moves the row's own
			 * element, and the animation starts from the box the row held before the
			 * commit — so the frame a mutation wakes is the frame the glide begins
			 * on, and the follow above takes it the rest of the way. The column the
			 * rows are rendered in is what is watched, for the reason the running
			 * groups watch it: a conversation streaming a message is not a row
			 * moving, and a pass per token would measure the sidebar for nothing.
			 * That column is not in the document on a cold boot, so the body is
			 * watched only until it is.
			 */
			let columnWatch = null
			let bootWatch = null
			const watchColumn = (column) => {
				columnWatch?.disconnect()
				columnWatch = null
				if (typeof MutationObserver !== 'function' || column === null) return
				columnWatch = new MutationObserver(requestSync)
				columnWatch.observe(column, { childList: true, subtree: true })
			}
			const findColumn = () => {
				const column = document.querySelector(ORB_COLUMN)
				if (column === null) return false
				bootWatch?.disconnect()
				bootWatch = null
				watchColumn(column)
				return true
			}
			if (!findColumn() && typeof MutationObserver === 'function') {
				bootWatch = new MutationObserver(() => { findColumn() })
				bootWatch.observe(document.body, { childList: true, subtree: true })
			}

			sync()
			ticker = setInterval(sync, 1000)
			window.addEventListener('scroll', requestSync, { passive: true, capture: true })
			window.addEventListener('resize', requestSync)
			return () => {
				stop()
				clearInterval(ticker)
				if (pending !== 0) cancelAnimationFrame(pending)
				bootWatch?.disconnect()
				columnWatch?.disconnect()
				bootWatch = null
				columnWatch = null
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


