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

