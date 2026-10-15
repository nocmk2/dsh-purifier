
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
		/**
		 * The rest pose's tilt. bloub's rest pose is yaw 28.49°, pitch 28.62°,
		 * roll −13°; its two angles are the `botRestYaw`/`botRestPitch` knobs,
		 * whose defaults are that same measurement — so a reader can leave the
		 * eyes where the reference has them, or pull them to 0 and let the
		 * pointer swing them evenly either way around the mark's own centre.
		 * The tilt has no second value in the reference, so it stays a constant.
		 */
		const REST_ROLL = -13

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

