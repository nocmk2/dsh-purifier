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
