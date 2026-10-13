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


