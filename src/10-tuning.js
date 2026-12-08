		/* -------------------------------------------------------------- the knobs */

		/**
		 * The knobs, with the defaults the host half declares. The settings
		 * projection replaces them in place, so every use site below reads the
		 * current value rather than a constant.
		 */
		const TUNING = {
			orbSpin: 4.6,
			orbParticles: 15,
			glowEnabled: 1,
			glowBreath: 4.6,
			glowDrift: 29.8,
			botRestYaw: 28.49,
			botRestPitch: 28.62,
			botYaw: 26,
			botPitch: 32,
			railWidth: 40,
			railMarks: 1,
			caretEnabled: 1,
			caretStyle: 0,
			caretWidth: 2,
			caretBlinkMs: 1060,
			vimEnabled: 0,
			vimAutoInsert: 1,
			vimSequenceMs: 900,
			completeEnabled: 1,
			completeDelayMs: 1000,
			completeMinChars: 4,
			completeMaxChars: 80,
			completeMaxTokens: 48,
			completeTimeoutMs: 5000,
			nextEnabled: 1,
			sideEnabled: 1,
			cmdEnabled: 1,
			cmdTimeoutMs: 20000,
			cmdMaxChars: 8000,
			viewRail: 1,
			notifyEnabled: 1,
			explainEnabled: 1,
			yoloEnabled: 0,
			coreBoardEnabled: 1,
			importEnabled: 1,
			importMaxMessages: 60,
			flowEnabled: 1,
			flowDrift: 2.4,
			railCardNote: 1,
			railCardNoteMs: 8000,
			fleetEnabled: 1,
			snowEnabled: 1,
			snowFrost: 100,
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
			glowEnabled: [0, 1],
			glowBreath: [0.4, 12],
			glowDrift: [0, 60],
			botRestYaw: [-60, 60],
			botRestPitch: [-60, 60],
			botYaw: [0, 60],
			botPitch: [0, 60],
			railWidth: [32, 56],
			railMarks: [0, 2],
			caretEnabled: [0, 1],
			caretStyle: [0, 2],
			caretWidth: [1, 8],
			caretBlinkMs: [0, 3000],
			vimEnabled: [0, 1],
			vimAutoInsert: [0, 1],
			vimSequenceMs: [200, 3000],
			completeEnabled: [0, 1],
			completeDelayMs: [200, 5000],
			completeMinChars: [1, 40],
			completeMaxChars: [16, 240],
			completeMaxTokens: [8, 256],
			completeTimeoutMs: [500, 20000],
			nextEnabled: [0, 1],
			sideEnabled: [0, 1],
			cmdEnabled: [0, 1],
			cmdTimeoutMs: [1000, 120000],
			cmdMaxChars: [500, 60000],
			viewRail: [0, 2],
			notifyEnabled: [0, 1],
			explainEnabled: [0, 1],
			yoloEnabled: [0, 1],
			coreBoardEnabled: [0, 1],
			importEnabled: [0, 1],
			importMaxMessages: [4, 400],
			flowEnabled: [0, 1],
			flowDrift: [0, 12],
			railCardNote: [0, 1],
			railCardNoteMs: [1000, 20000],
			fleetEnabled: [0, 1],
			snowEnabled: [0, 1],
			snowFrost: [0, 100],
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
			glowEnabled: 'The decorative light this bundle draws around running work, and the breath it takes; 1 draws it, 0 leaves only state: the shell’s state dot, a group glyph’s accent, and the rail folder’s own breath',
			glowBreath: 'Seconds per breath of the running row glow',
			glowDrift: 'Seconds for the glow gradient to travel its edge, or 0 to hold it still',
			botRestYaw: 'Degrees the bot gaze rests at before the pointer moves it, horizontally',
			botRestPitch: 'Degrees the bot gaze rests at before the pointer moves it, vertically',
			botYaw: 'Degrees the bot gaze turns toward the pointer, horizontally',
			botPitch: 'Degrees the bot gaze turns toward the pointer, vertically',
			railWidth: 'Width of the collapsed sidebar icon rail in pixels; the row box and its glyph grow with it, from the brand mark box at 32 to the shipped rail box at 48',
			railMarks: 'The character under each rail icon: 0 draws none, 1 only names that are one character already (CJK), 2 the initials of every label as well',
			caretEnabled: 'The caret this bundle draws in the composer, in the form’s boxes and in the wordmark editor; 1 draws it, 0 leaves the caret the browser ships',
			caretStyle: 'Caret shape: 0 a bar, 1 a block as wide as the glyph it stands in front of, 2 an underscore at the foot of the line',
			caretWidth: 'Thickness of the bar and the underscore in pixels; a block takes the width of the glyph itself',
			caretBlinkMs: 'Milliseconds per blink of the caret, half on and half off; 0 holds it solid',
			vimEnabled: 'Vim keys over the whole shell; 1 on, 0 off',
			vimAutoInsert: 'Typing mode when the shell focuses a text field other than the composer',
			vimSequenceMs: 'Milliseconds a two-key command such as gg waits for its second key',
			completeEnabled: 'Complete the composer draft with the model after a pause; 1 on, 0 off',
			completeDelayMs: 'Milliseconds the draft must stand still before the model is asked',
			completeMinChars: 'Shortest draft the completion asks about, in characters',
			completeMaxChars: 'Longest continuation the model may contribute, in characters',
			completeMaxTokens: 'Token ceiling for one completion call',
			completeTimeoutMs: 'Deadline for one completion call, in milliseconds',
			nextEnabled: 'Three things to say next, on a tab at the composer’s edge when a turn ends or a Session is opened after one: press Tab to open them, Enter to put one in the draft; 1 offers them, 0 takes the tab away',
			sideEnabled: 'The /side command: cut a side conversation from this one, ask a question there under guardrails that keep it to inspection, and open it in a pane of the right column beside the conversation it came from — closing that tab puts the fork away; 1 on, 0 off',
			cmdEnabled: 'The ! command line in the composer: a draft whose first character is ! is run in the Session’s own workspace instead of being sent to the model; 1 on, 0 off',
			cmdTimeoutMs: 'Deadline for one ! command, in milliseconds; the command is stopped when it is reached, and the console says so',
			cmdMaxChars: 'Longest output one ! command may show, in characters per stream; the console says when the knob cut it',
			viewRail: 'Where the session head’s view switcher stands: 0 leaves it in the shell’s own second row, 1 hangs it as a rail on the conversation column’s leading edge, 2 the same rail on its trailing edge',
			notifyEnabled: 'System notifications while this window is not in front: a Session that finished, or one waiting on an approval or a question; click one to open its Session; 1 on, 0 off',
			explainEnabled: 'One sentence under a command waiting for approval, saying what it will do and what it changes, asked of the model the composition already selects; 1 on, 0 off',
			yoloEnabled: 'Answer ask_user_question without asking: the option the tool recommended, or the first it offered, is chosen for the reader and the agent continues; 1 on, 0 off, and the reader is asked as usual',
			coreBoardEnabled: 'The purifier core board in the session head: the plan a core run is executing, each node’s state, and the verifier’s verdict; 1 shows it, 0 takes it away',
			importEnabled: 'The import panel at the foot of this bundle’s configuration page: read a session another coding agent kept on this machine and open it here as a Session of this harness; 1 shows the panel, 0 takes it away',
			importMaxMessages: 'How many of the newest messages one import carries, oldest first; a long conversation is cut at its own tail rather than refused',
			flowEnabled: 'The strip down the right-hand edge of the composer while a turn runs: the run’s light is drawn on it and a press on it stops the turn; an idle composer keeps the shell’s own send button. 1 draws it and stands the shell’s stop button down while it is up, 0 leaves the shell’s controls and the running line after the transcript',
			flowDrift: 'Seconds for the composer’s flow light to sweep the edge once, or 0 to hold the light still while a turn runs',
			railCardNote: 'A line on the rail’s hover card saying what that Session is working on, read from its own recent conversation by the model the composition already selects; 1 asks for it, 0 leaves the card to the title, the state and the folder',
			railCardNoteMs: 'Deadline for one hover-card summary, in milliseconds; the card draws without it when it is reached',
			fleetEnabled: 'The Fleet door in the right sidebar’s start page: the Fleet view dsh-context registers in the conversation, mounted as a panel of that column and opened beside the chat; 1 lists it and opens it, 0 leaves the column the doors the shell ships',
			snowEnabled: 'Snowfall across the window with a thin snow cap on every card and button and frost crystals in every card’s corners; 1 draws it, 0 leaves the shell clear',
			snowFrost: 'Intensity of the frozen frost crystals and rime in every card’s corners, as a percentage; 0 leaves only falling snow and the snow caps',
		}
