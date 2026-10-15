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
						yaw: TUNING.botRestYaw + nx * TUNING.botYaw + life.dYaw,
						// Screen y grows downward while a positive pitch looks up.
						pitch: TUNING.botRestPitch - ny * TUNING.botPitch + life.dPitch,
						roll: REST_ROLL + life.dRoll,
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


