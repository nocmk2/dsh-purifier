		/* ------------------------------------------------------------- the flower */

		/**
		 * The mark this bundle's settings page opens on, drawn as a signed
		 * distance field in a fragment shader.
		 *
		 * The glyph is the reference mark three layers over: six petals, a ring at
		 * the centre, and the light both of them throw. All of it is one field —
		 * `sdFlower` returns the distance to the nearest petal outline, `ring` the
		 * distance to the centre's, and the two are `min`ed, so "the outline" is one
		 * number the shader never has to know the shape of. Two arithmetics then
		 * read that number: `mark` is the stroke, a narrow band around zero, and
		 * `glow` is the falloff, three exponentials of the same distance —
		 * their sum is the bloom, and it is the *field* that is blurred rather
		 * than a rendered image of it, so the light costs three `exp` calls
		 * instead of a framebuffer, a separable blur and a second pass.
		 *
		 * A petal is a lens rather than a circle: two equal arcs meeting in points
		 * at both ends, which is the one shape whose outline reads as a petal at
		 * any size. Its two axes are asked for in the units that matter to the
		 * drawing — the length along the petal and the width across it — and the
		 * arcs' own radius and centre offset follow from them in closed form, so
		 * the field's constants are the numbers a reader can see.
		 *
		 * Sizing is the canvas's own: the field is measured in a space whose short
		 * side is 2, so the mark keeps its proportions in a box of any shape, and
		 * one uniform carries the aspect. The device pixel ratio is read from the
		 * uniform that is redrawn on a resize rather than from the field, so no
		 * draw is ever written into a stale buffer.
		 *
		 * What it costs is one canvas, one program and one triangle: no library,
		 * no second pass, and nothing written per frame but a uniform and a draw.
		 * A composition with no WebGL2 leaves the box empty — the mark is
		 * decoration, and the page's own words are the page.
		 */

		/** The mark's class; its rules are the settings sheet's. */
		const SETTINGS_PAGE_MARK_CLASS = 'dsh-purifier-mark'

		/**
		 * The glyph, in the field's units: the petal's own two axes, the distance
		 * of its inner point from the centre, and the centre ring. The numbers are
		 * measured off the reference mark, not chosen: `PETAL_INNER + PETAL_LENGTH`
		 * is the mark's radius, 0.55 of the field's half-height, which is what the
		 * six petals together fill.
		 */
		const FLOWER_PETALS = 6
		const FLOWER_PETAL_INNER = 0.300
		const FLOWER_PETAL_LENGTH = 0.250
		const FLOWER_PETAL_WIDTH = 0.100
		const FLOWER_RING_RADIUS = 0.105

		/**
		 * A radian per second, which is one turn in five minutes: the mark is
		 * ambient and the page is read, so a movement fast enough to notice would
		 * be a movement asking to be watched. It is read as an angle, never as a
		 * position, so a page that was hidden and comes back draws the angle the
		 * clock is at rather than replaying the turn.
		 */
		const FLOWER_TURN_PER_SECOND = 0.0209

		/** The corner of every frame: one triangle large enough to cover the box. */
		const FLOWER_VERT = `#version 300 es
in vec2 aPos;
void main() {
	gl_Position = vec4(aPos, 0.0, 1.0);
}`

		/**
		 * The field, and what is drawn out of it. `mark` is the stroke: a band
		 * around the outline, half a pixel wide plus a hair more, which is what
		 * keeps an outline that is one field unit wide from aliasing when the box
		 * is small. `glow` is the light: three exponentials, tight to wide, summed
		 * — their share of the sum is what decides whether the mark reads as ink
		 * with a halo or as light with a shape.
		 *
		 * The dither is not grain for its own sake: the glow is continuous, and an
		 * 8-bit target shows the falloff's last stop as a step. A hash of the pixel
		 * (the two constants are the irrational steps of a low-discrepancy pair, so
		 * neighbouring pixels do not share a value) of half a level, weighted by
		 * how much light is on the pixel, turns the step into noise.
		 */
		const FLOWER_FRAG = `#version 300 es
precision highp float;

uniform vec2  uRes;
uniform float uTime;
uniform float uInner;
uniform float uLength;
uniform float uWidth;
uniform float uRing;

out vec4 fragColor;

const float PI = 3.14159265359;

/* One petal, as a lens: the intersection of two equal circles whose centres
   stand +/-p apart. R and p follow from the two axes the shape is asked for, so
   a longer or wider petal is the same two arcs at another radius rather than
   another shape. */
float sdPetal(vec2 q, float len, float wid) {
	float R = (len * len + wid * wid) / (2.0 * wid);
	float p = (len * len - wid * wid) / (2.0 * wid) - wid;
	return max(length(q - vec2(0.0, -p)) - R, length(q - vec2(0.0, len + p)) - R);
}

/* The nearest petal outline from p, the petal turned to its own angle and
   pushed out along its own axis first. */
float sdFlower(vec2 p, float turn) {
	float d = 1e9;
	for (int i = 0; i < ${FLOWER_PETALS}; i++) {
		float a = float(i) * (2.0 * PI / float(${FLOWER_PETALS})) + turn;
		float c = cos(a);
		float s = sin(a);
		d = min(d, sdPetal(vec2(c * p.x + s * p.y, -s * p.x + c * p.y) - vec2(0.0, uInner), uLength, uWidth));
	}
	return d;
}

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
	vec2 p = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
	float outline = min(sdFlower(p, uTime), abs(length(p) - uRing) - 0.024);
	float mark = smoothstep(0.011, 0.0, abs(outline));
	float glow = exp(-abs(outline) * 26.0) * 0.55
	           + exp(-abs(outline) * 9.0) * 0.16
	           + exp(-abs(outline) * 3.0) * 0.05;
	float seed = dot(floor(gl_FragCoord.xy), vec2(0.7548776662, 0.5698402910));
	float air = (hash(vec2(seed, seed * 1.7)) - 0.5) * 0.02;
	vec3 ink = (mark * 1.05 + glow * 0.85) * vec3(1.0, 0.975, 0.97);
	fragColor = vec4(ink + air * (0.5 + glow), clamp(mark + glow, 0.0, 1.0));
}`

		/**
		 * Compile one shader, or answer null.
		 * @param gl - the context.
		 * @param type - `gl.VERTEX_SHADER` or `gl.FRAGMENT_SHADER`.
		 * @param source - the shader's text.
		 * @returns the shader, or null when the driver refused it.
		 */
		function flowerShader(gl, type, source) {
			const shader = gl.createShader(type)
			if (shader === null) return null
			gl.shaderSource(shader, source)
			gl.compileShader(shader)
			if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) === true) return shader
			gl.deleteShader(shader)
			return null
		}

		/**
		 * The program, or null when this context cannot draw the mark. A context
		 * that refuses the field is left exactly as it was found: the box stays
		 * empty rather than half-drawn, and the page keeps its words.
		 * @param gl - the context.
		 * @returns the program and its uniform locations, or null.
		 */
		function flowerProgram(gl) {
			const vert = flowerShader(gl, gl.VERTEX_SHADER, FLOWER_VERT)
			const frag = vert === null ? null : flowerShader(gl, gl.FRAGMENT_SHADER, FLOWER_FRAG)
			if (frag === null) {
				if (vert !== null) gl.deleteShader(vert)
				return null
			}
			const program = gl.createProgram()
			if (program === null) return null
			gl.attachShader(program, vert)
			gl.attachShader(program, frag)
			gl.linkProgram(program)
			// The shaders are the program's now; the program is what is kept.
			gl.deleteShader(vert)
			gl.deleteShader(frag)
			if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) {
				gl.deleteProgram(program)
				return null
			}
			return {
				program,
				res: gl.getUniformLocation(program, 'uRes'),
				time: gl.getUniformLocation(program, 'uTime'),
				inner: gl.getUniformLocation(program, 'uInner'),
				length: gl.getUniformLocation(program, 'uLength'),
				width: gl.getUniformLocation(program, 'uWidth'),
				ring: gl.getUniformLocation(program, 'uRing'),
				corner: gl.getAttribLocation(program, 'aPos'),
			}
		}

		/**
		 * Put the mark in a box and keep it drawn there.
		 *
		 * Everything the loop needs is closed over rather than read back off the
		 * DOM: the context, the program, the buffer, and the two numbers the
		 * drawing is placed by. The frame writes its uniforms, draws one triangle,
		 * and returns — no per-frame measurement, no allocation, and nothing
		 * written to React.
		 *
		 * The clock is the frame's own timestamp, so a page that was hidden, a
		 * window that was occluded and a machine that was asleep all resume on the
		 * angle the clock is at. Under `prefers-reduced-motion` the same frame is
		 * drawn once with the turn held at zero: the mark is lit and still, and no
		 * loop is registered at all.
		 *
		 * @param canvas - the box to draw in.
		 * @returns a disposer that takes the drawing, the listeners and the context down.
		 */
		function paintFlower(canvas) {
			const gl = canvas.getContext('webgl2', {
				alpha: true,
				antialias: false,
				depth: false,
				stencil: false,
				premultipliedAlpha: false,
			})
			// No WebGL2, and nothing to say about it: the box is the page's own.
			if (gl === null) return () => {}
			const built = flowerProgram(gl)
			if (built === null) return () => {}

			const buffer = gl.createBuffer()
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
			gl.useProgram(built.program)
			gl.enableVertexAttribArray(built.corner)
			gl.vertexAttribPointer(built.corner, 2, gl.FLOAT, false, 0, 0)
			gl.enable(gl.BLEND)
			// The field is written as light over what is behind the box: the colour
			// is premultiplied by the same alpha the source carries.
			gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

			let cssWidth = 0
			let cssHeight = 0
			let ratio = 0
			let frame = 0
			let onScreen = true

			/** The box, in device pixels, re-read only when it has moved. */
			const fit = () => {
				const width = canvas.clientWidth
				const height = canvas.clientHeight
				const device = Math.min(window.devicePixelRatio || 1, 2)
				if (width === cssWidth && height === cssHeight && device === ratio) return false
				cssWidth = width
				cssHeight = height
				ratio = device
				canvas.width = Math.max(1, Math.round(width * device))
				canvas.height = Math.max(1, Math.round(height * device))
				return true
			}

			/** One frame: the mark at `seconds`, in the box as it stands. */
			const paint = (seconds) => {
				fit()
				gl.viewport(0, 0, canvas.width, canvas.height)
				gl.clearColor(0, 0, 0, 0)
				gl.clear(gl.COLOR_BUFFER_BIT)
				gl.uniform2f(built.res, canvas.width, canvas.height)
				gl.uniform1f(built.time, seconds)
				gl.uniform1f(built.inner, FLOWER_PETAL_INNER)
				gl.uniform1f(built.length, FLOWER_PETAL_LENGTH)
				gl.uniform1f(built.width, FLOWER_PETAL_WIDTH)
				gl.uniform1f(built.ring, FLOWER_RING_RADIUS)
				gl.drawArrays(gl.TRIANGLES, 0, 3)
			}

			const still = window.matchMedia('(prefers-reduced-motion: reduce)')
			const step = (stamp) => {
				paint((stamp / 1000) * FLOWER_TURN_PER_SECOND)
				frame = requestAnimationFrame(step)
			}
			/** Draw the frame the state asks for: the loop, or one still mark. */
			const draw = () => {
				cancelAnimationFrame(frame)
				frame = 0
				if (still.matches) {
					paint(0)
					return
				}
				frame = requestAnimationFrame(step)
			}

			// A box that is not on screen is not drawn: the settings panel keeps its
			// sections mounted, and a canvas the reader scrolled past would
			// otherwise hold a frame of the machine for as long as the panel is open.
			const seen = typeof IntersectionObserver === 'function'
				? new IntersectionObserver((entries) => {
					onScreen = entries.some((entry) => entry.isIntersecting)
					if (onScreen) draw()
					else {
						cancelAnimationFrame(frame)
						frame = 0
					}
				})
				: null
			seen?.observe(canvas)
			window.addEventListener('resize', draw)
			still.addEventListener?.('change', draw)
			draw()

			return () => {
				cancelAnimationFrame(frame)
				seen?.disconnect()
				window.removeEventListener('resize', draw)
				still.removeEventListener?.('change', draw)
				gl.deleteBuffer(buffer)
				gl.deleteProgram(built.program)
				// The context is one of a browser's small, fixed set, and a page that
				// is opened and closed leaves one behind for every visit.
				gl.getExtension('WEBGL_lose_context')?.loseContext()
			}
		}

		/**
		 * The mark, as the settings page mounts it.
		 *
		 * The drawing lives outside React for the reason the brand bot's does: a
		 * frame writes uniforms, not elements, and a reconciliation per frame on a
		 * box that never moves is work with nothing to show for it. React owns the
		 * box; the effect owns what is painted in it.
		 *
		 * The ref is a callback rather than a slot: the element is painted in the
		 * commit that binds it, and the disposer React keeps is the one the paint
		 * returned — so the frame, the listeners, the context and the element all
		 * arrive and leave together, with no pass in which a box exists and nothing
		 * has looked at it.
		 * @returns the canvas the mark is drawn in.
		 */
		function PurifierFlower() {
			const bind = useCallback((canvas) => {
				if (canvas === null || typeof window === 'undefined') return undefined
				return paintFlower(canvas)
			}, [])
			// Decoration, and named as such: the page's heading is what a reader is
			// here for, and a screen reader has nothing to add from a flower.
			return jsx('canvas', { ref: bind, className: SETTINGS_PAGE_MARK_CLASS, 'aria-hidden': 'true' })
		}
