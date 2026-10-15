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
 *      with `inject` for the services it reads). The only imports are baseline
 *      module-table externals: `react`, `react/jsx-runtime`.
 *   3. The bundle is served as a classic script (`document.createElement`,
 *      `src`, appended to the head), not as a module, and the loader evaluates
 *      it again whenever it re-syncs: an HMR rebuild, a second revision, a
 *      reconnect of the events channel. So the file's own top level declares
 *      nothing — the scope below is the IIFE this banner opens and
 *      `src/99-footer.js` closes, and every fragment lives inside it. A
 *      top-level `const` in a classic script is a binding on the *global*
 *      lexical scope, and the second evaluation of the same name is a
 *      SyntaxError before a single statement of the bundle runs: the plugin
 *      dies whole, its factories are gone, and the shell is left with the half
 *      of itself it had already mounted.
 *
 * The bundle contributes several things: a stylesheet, one occupant for the
 * sidebar's brand mark — a bot whose gaze follows the pointer, in the box the
 * shipped whale mark used to fill — the bundle's own configuration form on the
 * Plugins page, which is where the host half's knobs are edited, and the vim
 * layer that drives the whole shell from the keyboard. The logo is not one of
 * them: it is a file (`icon.svg`) the shell's plugin inventory reads out of the
 * manifest without ever mounting the bundle in a page. Each of them is one
 * file under `src/`; see the README's Layout.
 */

/* The bundle's own scope, and the reason the top level is empty: see the third
   contract above. `;` first, because the artifact is a concatenation and the
   fragment before this one is nobody's to predict. */
;(() => {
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

		/* --------------------------------------------------------------- the light */

		/**
		 * The running light, as the sheet asks for it.
		 *
		 * Three rules draw it: the halo along a running Session's row, the halo
		 * behind a running group's glyph, and the fill the collapsed rail lights its
		 * tile with. They are one light, and the one switch stands all three down —
		 * but it stands down two different things. The halo is decoration and goes;
		 * the breath is behaviour and stops. What the switch does not take is state:
		 * the shell's own ongoing dot still sits on the row, the group's glyph keeps
		 * the accent, and the rail's tile keeps its lit fill, because in a column of
		 * characters that fill is the only thing that can say a Session is working.
		 *
		 * Both readings are the sheet's, taken as the fragment is written: a knob that
		 * moves re-reads every fragment, so the text the tag carries is built from the
		 * switch rather than filtered by it at runtime.
		 */

		/**
		 * The halo itself, as the `content` that generates it. A pseudo-element is
		 * generated by its content and by nothing else, so `none` is not an invisible
		 * light: there is no box, no blur, and no animation left to run on it.
		 * @returns the `content` value every halo in the sheet is drawn with.
		 */
		function glowLight() {
			return TUNING.glowEnabled >= 0.5 ? "''" : 'none'
		}

		/**
		 * The breath, as the iteration count every lit rule takes. `0` is a rule the
		 * engine never runs, which leaves the property at the value the rule declares
		 * — so the light stays lit and simply stops moving.
		 * @returns the iteration count every breath in the sheet is drawn with.
		 */
		function glowCycles() {
			return TUNING.glowEnabled >= 0.5 ? 'infinite' : '0'
		}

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
			sideEnabled: 1,
			cmdEnabled: 1,
			cmdTimeoutMs: 20000,
			cmdMaxChars: 8000,
			viewRail: 1,
			notifyEnabled: 1,
			explainEnabled: 1,
			coreBoardEnabled: 1,
			importEnabled: 1,
			importMaxMessages: 60,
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
			sideEnabled: [0, 1],
			cmdEnabled: [0, 1],
			cmdTimeoutMs: [1000, 120000],
			cmdMaxChars: [500, 60000],
			viewRail: [0, 2],
			notifyEnabled: [0, 1],
			explainEnabled: [0, 1],
			coreBoardEnabled: [0, 1],
			importEnabled: [0, 1],
			importMaxMessages: [4, 400],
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
			glowEnabled: 'The light this bundle draws around running work, and the breath it takes; 1 draws it, 0 leaves only still marks: the shell’s state dot, the rail tile’s fill, a group glyph’s accent',
			glowBreath: 'Seconds per breath of the running row glow',
			glowDrift: 'Seconds for the glow gradient to travel its edge, or 0 to hold it still',
			botRestYaw: 'Degrees the bot gaze rests at before the pointer moves it, horizontally',
			botRestPitch: 'Degrees the bot gaze rests at before the pointer moves it, vertically',
			botYaw: 'Degrees the bot gaze turns toward the pointer, horizontally',
			botPitch: 'Degrees the bot gaze turns toward the pointer, vertically',
			railWidth: 'Width of the collapsed sidebar icon rail in pixels; the row box and its glyph grow with it, from the brand mark box at 32 to the shipped rail box at 48',
			railMarks: 'The character under each rail icon: 0 draws none, 1 only names that are one character already (CJK), 2 the initials of every label as well',
			caretEnabled: 'The caret this bundle draws in the composer, in its Plugins-page box and in the wordmark editor; 1 draws it, 0 leaves the caret the browser ships',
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
			sideEnabled: 'The /side command: cut a side conversation from this one, ask a question there under guardrails that keep it to inspection, and press Esc to return and put it away; 1 on, 0 off',
			cmdEnabled: 'The ! command line in the composer: a draft whose first character is ! is run in the Session’s own workspace instead of being sent to the model; 1 on, 0 off',
			cmdTimeoutMs: 'Deadline for one ! command, in milliseconds; the command is stopped when it is reached, and the console says so',
			cmdMaxChars: 'Longest output one ! command may show, in characters per stream; the console says when the knob cut it',
			viewRail: 'Where the session head’s view switcher stands: 0 leaves it in the shell’s own second row, 1 hangs it as a rail on the conversation column’s leading edge, 2 the same rail on its trailing edge',
			notifyEnabled: 'System notifications while this window is not in front: a Session that finished, or one waiting on an approval or a question; click one to open its Session; 1 on, 0 off',
			explainEnabled: 'One sentence under a command waiting for approval, saying what it will do and what it changes, asked of the model the composition already selects; 1 on, 0 off',
			coreBoardEnabled: 'The purifier core board in the session head: the plan a core run is executing, each node’s state, and the verifier’s verdict; 1 shows it, 0 takes it away',
			importEnabled: 'The import panel at the foot of this bundle’s configuration page: read a session another coding agent kept on this machine and open it here as a Session of this harness; 1 shows the panel, 0 takes it away',
			importMaxMessages: 'How many of the newest messages one import carries, oldest first; a long conversation is cut at its own tail rather than refused',
		}
		/* ------------------------------------------------- the form's own words */

		/**
		 * What the configuration form says about the knobs, in the reader's
		 * language, and which control each knob deserves.
		 *
		 * The knob table next door holds the numbers — the default, the range, the
		 * step, and the host's own English description of the field. None of that
		 * says which control a value wants, what it is measured in, or what moving
		 * it does to the screen, and the form is where a reader finds out. So this
		 * file carries three things and no values at all:
		 *
		 *   - `FORM_GROUPS` — the sections the form is read in, in the order the
		 *     host declares its fields, so grouping never reorders a knob;
		 *   - `FORM_FIELDS` — one row per knob: the section it belongs to, the
		 *     control it is edited with, and the step the two numeric controls of
		 *     a slider share;
		 *   - `FORM_COPY` — the words, per language: a short label, the unit the
		 *     value is counted in, one sentence saying what the knob does, and
		 *     for an enumerated knob the name of every choice.
		 *
		 * `verify.mjs` holds the three tables to the host's Config: every knob is
		 * here, in the host's order, with a control its range can actually use,
		 * and every string is checked for the language it claims to be in.
		 */

		/** The sections, in the host's field order. */
		const FORM_GROUPS = [
			{
				id: 'orb',
				en: { title: 'Orb and glow', note: 'The loading orb, and the breath a running session’s row takes.' },
				zh: { title: '光球与光晕', note: '加载时的光球，以及运行中的会话行呼吸的光晕。' },
			},
			{
				id: 'gaze',
				en: { title: 'Bot gaze', note: 'How far the mark’s eyes follow the pointer.' },
				zh: { title: '机器人视线', note: '侧边栏里那双眼睛跟着鼠标转动的幅度。' },
			},
			{
				id: 'rail',
				en: { title: 'Sidebar rail', note: 'The collapsed sidebar: how wide a tile is, and what is written under it.' },
				zh: { title: '侧边栏图标栏', note: '收起后的侧边栏：每格多宽，格子下面写不写字。' },
			},
			{
				id: 'caret',
				en: { title: 'Caret', note: 'The caret this bundle draws in text fields, on the Plugins page included.' },
				zh: { title: '输入光标', note: '本插件在输入框里画的光标，包括这一页的数字框。' },
			},
			{
				id: 'vim',
				en: { title: 'Vim keys', note: 'Keyboard control over the whole shell.' },
				zh: { title: 'Vim 键位', note: '用键盘操作整个界面。' },
			},
			{
				id: 'completion',
				en: { title: 'Completion', note: 'The model continues the composer draft after a pause.' },
				zh: { title: '输入补全', note: '停笔一会儿之后，让模型接着把草稿写下去。' },
			},
			{
				id: 'side',
				en: { title: 'Side conversation', note: 'The /side command: a question asked in a fork of this conversation, without disturbing it.' },
				zh: { title: '侧会话', note: '/side 命令：在本会话的一个分叉里提问，不打扰原来的对话。' },
			},
			{
				id: 'command',
				en: { title: 'Command line', note: 'The composer’s ! mode: a line run in the Session’s own workspace, never sent to the model.' },
				zh: { title: '命令行', note: '输入框里的 ! 模式：这一行在本会话的工作目录里执行，不会发给模型。' },
			},
			{
				id: 'head',
				en: { title: 'Session head', note: 'The conversation head, and the view switcher it carries.' },
				zh: { title: '会话头部', note: '会话顶部这一行，以及它带的视图切换。' },
			},
			{
				id: 'notify',
				en: { title: 'Notifications', note: 'A Session that finishes, or stops to wait for you, while this window is not in front.' },
				zh: { title: '系统通知', note: '窗口不在前台时，会话跑完了、或者停下来等你，就发一条系统通知。' },
			},
			{
				id: 'explain',
				en: { title: 'Approval note', note: 'One sentence under a command that waits for your approval.' },
				zh: { title: '审批说明', note: '等你审批的命令下面，多一句话说明它要做什么。' },
			},
			{
				id: 'core',
				en: { title: 'Core board', note: 'The plan a purifier core run executes, read in the session head.' },
				zh: { title: '编排面板', note: '在会话顶部查看 purifier core 正在执行的计划。' },
			},
			{
				id: 'import',
				en: { title: 'Import', note: 'Other coding agents on this machine, and how much of a conversation an import carries over.' },
				zh: { title: '导入', note: '本机其他编程 agent 的会话，以及一次导入带过来多少内容。' },
			},
		]

		/**
		 * One row per knob: the knob, the section it is read in, the control that
		 * edits it, and — for a slider — the step both of its inputs take.
		 *
		 * The controls are chosen from the range the host declares rather than
		 * from taste: a knob that is only off and on is a switch, a knob with a
		 * handful of named stops is a segmented control, and everything else is a
		 * slider with a box beside it for a typed value.
		 */
		const FORM_FIELDS = [
			{ key: 'orbSpin', group: 'orb', control: 'slider', step: 0.1 },
			{ key: 'orbParticles', group: 'orb', control: 'slider', step: 1 },
			{ key: 'glowEnabled', group: 'orb', control: 'switch' },
			{ key: 'glowBreath', group: 'orb', control: 'slider', step: 0.1 },
			{ key: 'glowDrift', group: 'orb', control: 'slider', step: 0.1 },
			{ key: 'botRestYaw', group: 'gaze', control: 'slider', step: 1 },
			{ key: 'botRestPitch', group: 'gaze', control: 'slider', step: 1 },
			{ key: 'botYaw', group: 'gaze', control: 'slider', step: 1 },
			{ key: 'botPitch', group: 'gaze', control: 'slider', step: 1 },
			{ key: 'railWidth', group: 'rail', control: 'slider', step: 1 },
			{ key: 'railMarks', group: 'rail', control: 'segments', options: ['none', 'single', 'initials'] },
			{ key: 'caretEnabled', group: 'caret', control: 'switch' },
			{ key: 'caretStyle', group: 'caret', control: 'segments', options: ['bar', 'block', 'underscore'], preview: 'caret' },
			{ key: 'caretWidth', group: 'caret', control: 'slider', step: 1 },
			{ key: 'caretBlinkMs', group: 'caret', control: 'slider', step: 10 },
			{ key: 'vimEnabled', group: 'vim', control: 'switch' },
			{ key: 'vimAutoInsert', group: 'vim', control: 'switch' },
			{ key: 'vimSequenceMs', group: 'vim', control: 'slider', step: 50 },
			{ key: 'completeEnabled', group: 'completion', control: 'switch' },
			{ key: 'completeDelayMs', group: 'completion', control: 'slider', step: 10 },
			{ key: 'completeMinChars', group: 'completion', control: 'slider', step: 1 },
			{ key: 'completeMaxChars', group: 'completion', control: 'slider', step: 1 },
			{ key: 'completeMaxTokens', group: 'completion', control: 'slider', step: 1 },
			{ key: 'completeTimeoutMs', group: 'completion', control: 'slider', step: 100 },
			{ key: 'sideEnabled', group: 'side', control: 'switch' },
			{ key: 'cmdEnabled', group: 'command', control: 'switch' },
			{ key: 'cmdTimeoutMs', group: 'command', control: 'slider', step: 1000 },
			{ key: 'cmdMaxChars', group: 'command', control: 'slider', step: 500 },
			{ key: 'viewRail', group: 'head', control: 'segments', options: ['head', 'left', 'right'] },
			{ key: 'notifyEnabled', group: 'notify', control: 'switch' },
			{ key: 'explainEnabled', group: 'explain', control: 'switch' },
			{ key: 'coreBoardEnabled', group: 'core', control: 'switch' },
			{ key: 'importEnabled', group: 'import', control: 'switch' },
			{ key: 'importMaxMessages', group: 'import', control: 'slider', step: 1 },
		]

		/**
		 * The words. One entry per knob and per language: `label` is what the
		 * field is called, `unit` what its value is counted in — the empty string
		 * for a switch, whose two states are named by the label and the hint —
		 * and `hint` the one sentence that says what moving it does and how to
		 * choose. A hint is a sentence about the screen, not a copy of the host's
		 * description: that one stays on the field's own hover text, in the host's
		 * words, where `verify.mjs` compares it character for character.
		 */
		const FORM_COPY = {
			en: {
				orbSpin: { label: 'Spin', unit: 'rad/s', hint: 'Radians per second. One turn takes 2π ÷ this; 4.6 is about 1.4s, and 0 holds it still.' },
				orbParticles: { label: 'Particles', unit: 'dots', hint: 'How many points ride the sphere. More is denser and a little more work; 15 ships.' },
				glowEnabled: { label: 'Draw the glow', unit: '', hint: 'On: the light on running work, breathing. Off: no light, and nothing breathes.' },
				glowBreath: { label: 'Breath', unit: 's', hint: 'Seconds per breath of a running row’s glow. Larger is slower and quieter.' },
				glowDrift: { label: 'Drift', unit: 's', hint: 'Seconds for the glow to travel its edge; 0 holds the gradient where it is.' },
				botRestYaw: { label: 'Face left and right', unit: '°', hint: 'Where the eyes sit with no pointer. 0 faces them forward, so they swing evenly.' },
				botRestPitch: { label: 'Face up and down', unit: '°', hint: 'The same, vertically: the height the eyes rest at. 0 levels them.' },
				botYaw: { label: 'Look left and right', unit: '°', hint: 'The furthest the eyes turn sideways; 0 keeps them facing forward.' },
				botPitch: { label: 'Look up and down', unit: '°', hint: 'The furthest the eyes turn vertically; 0 keeps them level.' },
				railWidth: { label: 'Tile width', unit: 'px', hint: 'How wide a collapsed icon is, 32–56. 40 draws the 32px box; 48 matches the shipped rail row.' },
				railMarks: { label: 'Caption under the icon', unit: '', hint: 'What sits under each rail icon: nothing; only a name that is one character already; or the initials of every name.' },
				caretEnabled: { label: 'Draw the caret', unit: '', hint: 'On: this bundle draws it, in the shape and blink below. Off: the browser’s.' },
				caretStyle: { label: 'Shape', unit: '', hint: 'A bar reads like an editor, a block is boldest, an underscore sits at the foot.' },
				caretWidth: { label: 'Thickness', unit: 'px', hint: 'The bar and the underscore in pixels, 1–8. A block takes the glyph’s own width.' },
				caretBlinkMs: { label: 'Blink', unit: 'ms', hint: 'One blink, half on and half off; 0 holds the caret solid.' },
				vimEnabled: { label: 'Vim keys', unit: '', hint: 'On: the whole shell answers to Vim keys. Off: ordinary keyboard behaviour, everywhere.' },
				vimAutoInsert: { label: 'Type on focus', unit: '', hint: 'On: focusing any text field but the composer starts in insert mode.' },
				vimSequenceMs: { label: 'Two-key wait', unit: 'ms', hint: 'How long a command such as gg or dd waits for its second key before it gives up.' },
				completeEnabled: { label: 'Complete the draft', unit: '', hint: 'On: a pause sends the draft to the model. Off: nothing is sent, ever.' },
				completeDelayMs: { label: 'Pause before asking', unit: 'ms', hint: 'How long the draft stands still first. Short is eager, long is patient; 1000 ships.' },
				completeMinChars: { label: 'Shortest draft', unit: 'chars', hint: 'A draft shorter than this is not worth continuing, so nothing is asked.' },
				completeMaxChars: { label: 'Longest answer', unit: 'chars', hint: 'The most the model may add; a longer answer is cut at its last space.' },
				completeMaxTokens: { label: 'Token ceiling', unit: 'tokens', hint: 'What one completion may spend. Smaller is cheaper and shorter.' },
				completeTimeoutMs: { label: 'Deadline', unit: 'ms', hint: 'Give up on a completion after this long. The draft is untouched either way.' },
				sideEnabled: { label: 'The /side command', unit: '', hint: 'On: /side cuts a side conversation — read-only unless asked otherwise — and Escape returns and puts it away. Off: the command is not offered.' },
				cmdEnabled: { label: 'The ! command line', unit: '', hint: 'On: a draft starting with ! runs as a shell command here; off: plain text.' },
				cmdTimeoutMs: { label: 'Deadline', unit: 'ms', hint: 'How long a command may run before it is stopped; a build wants more.' },
				cmdMaxChars: { label: 'Output kept', unit: 'chars', hint: 'How much of each stream the console keeps; past this it is cut.' },
				viewRail: { label: 'View switcher', unit: '', hint: 'Where the two view tabs stand: in the head’s own second row, or on their end at either edge of the conversation column.' },
				notifyEnabled: { label: 'Notify when away', unit: '', hint: 'On: with this window behind another, a finished task, an approval or a question raises a system notification; click it to go back. Off: nothing is raised.' },
				explainEnabled: { label: 'Explain the command', unit: '', hint: 'On: the model says in one sentence what a command waiting for approval will do. Off: the command alone, and nothing is sent.' },
				coreBoardEnabled: { label: 'Show the core board', unit: '', hint: 'On: a session running a core plan shows its nodes and the verdict in the head. Off: no board.' },
				importEnabled: { label: 'Show the import panel', unit: '', hint: 'On: the panel lists what the other coding agents here kept, and opens one of their sessions as a Session of this harness. Off: no panel.' },
				importMaxMessages: { label: 'Messages carried', unit: 'msg', hint: 'How much of a conversation an import brings over, counted back from its newest message.' },
			},
			zh: {
				orbSpin: { label: '自转速度', unit: '弧度/秒', hint: '每秒转过的弧度，转一圈需要 2π ÷ 该值。4.6 约合 1.4 秒一圈，0 表示停住不转。' },
				orbParticles: { label: '粒子数量', unit: '个', hint: '球面上撒多少个光点。越多越密，也多费一点性能；出厂值 15。' },
				glowEnabled: { label: '绘制光晕', unit: '', hint: '开：运行中的行与分组带一层会呼吸的光晕。关：光晕消失，也不再呼吸。' },
				glowBreath: { label: '呼吸周期', unit: '秒', hint: '运行中的会话行呼吸一次要多久。数值越大，明暗变化越慢、越安静。' },
				glowDrift: { label: '流光周期', unit: '秒', hint: '光晕沿着边缘走一圈要多久；0 让渐变停在原地不动。' },
				botRestYaw: { label: '初始角度（左右）', unit: '°', hint: '眼睛静止时的朝向；设为 0 就正对前方，随鼠标左右对称摆动。' },
				botRestPitch: { label: '初始角度（上下）', unit: '°', hint: '同上，垂直方向：眼睛静止时的高度；设为 0 就水平。' },
				botYaw: { label: '左右转动', unit: '°', hint: '眼睛向左右看的最多角度；0 表示始终朝前。' },
				botPitch: { label: '上下转动', unit: '°', hint: '眼睛向上下看的最多角度；0 表示始终水平。' },
				railWidth: { label: '图标格宽度', unit: 'px', hint: '收起后每格的宽度，32–56。40 画 32px 的格子；48 接近系统默认的图标行。' },
				railMarks: { label: '图标下的文字', unit: '', hint: '每个图标下面写什么：不写；只在名字本身是一个字时写；或者给每个名字都写首字母。' },
				caretEnabled: { label: '绘制光标', unit: '', hint: '开：输入框里的光标由本插件绘制，形状和闪烁都能调。关：用浏览器自带的光标。' },
				caretStyle: { label: '光标形状', unit: '', hint: '竖线最像编辑器；方块占满一个字，最醒目；下划线贴在文字底部。' },
				caretWidth: { label: '笔画粗细', unit: 'px', hint: '竖线和下划线的粗细，1–8px。方块不吃这个值，它占满整个字。' },
				caretBlinkMs: { label: '闪烁周期', unit: '毫秒', hint: '闪一次要多久，明暗各占一半；0 表示常亮不闪。' },
				vimEnabled: { label: '启用 Vim 键位', unit: '', hint: '开：整个界面都响应 Vim 键位。关：所有地方都用普通键盘操作。' },
				vimAutoInsert: { label: '聚焦即输入', unit: '', hint: '开：焦点落在输入框（不是输入条）时直接进入输入状态，不必先按 i。' },
				vimSequenceMs: { label: '组合键等待', unit: '毫秒', hint: '按下 g 或 d 之后等第二个键多久，超时就当它是单独一个键。' },
				completeEnabled: { label: '启用补全', unit: '', hint: '开：停笔之后把草稿交给模型续写。关：什么都不发出去。' },
				completeDelayMs: { label: '停顿多久才问', unit: '毫秒', hint: '草稿停多久才去问模型。太短会频繁打扰，太长会等得着急；出厂值 1000。' },
				completeMinChars: { label: '触发字数', unit: '字', hint: '草稿短于这个长度就不问了——一两个字没什么可接的。' },
				completeMaxChars: { label: '续写上限', unit: '字', hint: '模型最多能接多少字，超出部分会截断到最后一个空格。' },
				completeMaxTokens: { label: 'Token 上限', unit: '个', hint: '一次补全最多花多少 token。调小更省、也更短；调大能接更长的话。' },
				completeTimeoutMs: { label: '超时', unit: '毫秒', hint: '一次补全最多等多久，超时就放弃这次续写；草稿不受影响。' },
				sideEnabled: { label: '启用 /side', unit: '', hint: '开：/side 切出一个侧会话，默认只做查看，按 Esc 返回并把它收起来。关：命令菜单里不再出现它。' },
				cmdEnabled: { label: '启用 ! 命令行', unit: '', hint: '开：草稿以 ! 开头就当命令执行；关：! 是普通文字。' },
				cmdTimeoutMs: { label: '超时', unit: '毫秒', hint: '一条命令最多跑多久，超时就被停掉。跑构建或测试要调大；超时了控制台会说明。' },
				cmdMaxChars: { label: '输出上限', unit: '字', hint: '每一路输出最多留多少字，超出的部分会被截掉，控制台底部会写明。' },
				viewRail: { label: '视图切换', unit: '', hint: '两个视图标签站在哪里：留在 head 自己的第二行，或者竖排到会话列的左缘／右缘。' },
				notifyEnabled: { label: '离开时通知', unit: '', hint: '开：窗口不在前台时，任务完成、等待审批或提问都会弹一条系统通知，点一下回到那个会话。关：什么都不弹。' },
				explainEnabled: { label: '解释待批命令', unit: '', hint: '开：等你审批的命令下面，由模型用一句话说明它要做什么、会改动什么。关：只显示命令，什么都不发出去。' },
				coreBoardEnabled: { label: '显示编排面板', unit: '', hint: '开：执行 core 计划的会话，在顶部显示每个节点的状态和验证结论。关：不显示。' },
				importEnabled: { label: '显示导入面板', unit: '', hint: '开：面板列出本机其他 agent 留下的会话，点一下就在这里打开。关：不显示面板。' },
				importMaxMessages: { label: '带入消息条数', unit: '条', hint: '一次导入带过来多少条消息，从最新的一条往回数。带得多上下文更完整，第一轮回答也更贵。' },
			},
		}

		/**
		 * The name of every enumerated choice, per language, keyed by the option
		 * keys `FORM_FIELDS` lists: the values they stand for run in that order,
		 * starting at zero, which is what `verify.mjs` holds against the range the
		 * host declares.
		 *
		 * A field may also draw its choices instead of only naming them —
		 * `preview: 'caret'` on `caretStyle` — and what it draws is the option key
		 * itself, because the three stops of that knob *are* the three shapes the
		 * caret takes.
		 */
		const FORM_OPTIONS = {
			en: {
				railMarks: { none: 'Nothing', single: 'One character', initials: 'Initials' },
				caretStyle: { bar: 'Bar', block: 'Block', underscore: 'Underscore' },
				viewRail: { head: 'In the head', left: 'Left rail', right: 'Right rail' },
			},
			zh: {
				railMarks: { none: '不写', single: '只写单字', initials: '都写首字母' },
				caretStyle: { bar: '竖线', block: '方块', underscore: '下划线' },
				viewRail: { head: '跟随 shell', left: '左侧竖轨', right: '右侧竖轨' },
			},
		}

		/**
		 * The form's own sentences: the two buttons, the status line's states, the
		 * per-field marks, and the line that says an edit is already live.
		 * @param language - the language the shell is reading.
		 * @returns that language's copy.
		 */
		function formStrings(language) {
			return language === 'zh'
				? {
					save: '保存',
					defaults: '全部恢复默认',
					waiting: '正在等待宿主配置…',
					readOnly: '这里的配置是只读的',
					saving: '正在保存…',
					saved: '已写入 profile patch',
					refused: '宿主拒绝了这次写入',
					changed: '已改',
					reset: '恢复',
					resetTitle: (value) => `恢复出厂值 ${value}`,
					live: '改动立即生效；保存只是把它写进 profile patch。',
				}
				: {
					save: 'Save',
					defaults: 'Use defaults',
					waiting: 'Waiting for the host configuration…',
					readOnly: 'This configuration is read-only here',
					saving: 'Saving…',
					saved: 'Saved to the profile patch',
					refused: 'The host refused the write',
					changed: 'Changed',
					reset: 'Reset',
					resetTitle: (value) => `Back to the shipped value ${value}`,
					live: 'Every edit applies at once; Save is what writes it into the profile patch.',
				}
		}
		/* ------------------------------------------------------------- wordmark */

		/**
		 * Presentation-only hook for the name cell's occupant; the stylesheet
		 * carries the paint, and this is the one name the script and the sheet
		 * share.
		 */
		const WORDS_CLASS = 'dsh-purifier-wordmark'

		/**
		 * The wordmark field, as the host half declares it: the namespace the
		 * settings service keys this bundle's configuration by, the field inside
		 * it, the shipped default, and the length ceiling the host enforces. The
		 * browser half cannot read a Config, so these are copies — and they are
		 * copies of a value the user owns, which is why an ABSENT field is not the
		 * same as an empty one.
		 */
		const WORDS_FIELD = 'logoText'
		const WORDS_DEFAULT = 'PURIFIER'
		const WORDS_LIMIT = 32

		/**
		 * The wordmark as this half stores it: one line, no control characters, no
		 * run of whitespace, at most 32 characters. The host half folds a value
		 * with its own copy of this rule on the way in; the same fold has to
		 * happen here, on the way out, because this is what the user typed and a
		 * newline pasted into the box must not become one.
		 * @param raw - what the field, or the input, carried.
		 * @returns the accepted wordmark.
		 */
		function sanitizeText(raw) {
			return String(raw)
				.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
				.replace(/\s+/g, ' ')
				.trim()
				.slice(0, WORDS_LIMIT)
		}

		/**
		 * The wordmark on screen. It starts at the shipped default and follows the
		 * projection; a local edit moves it first and the projection's echo
		 * confirms it afterwards.
		 */
		let LOGO_TEXT = WORDS_DEFAULT

		/** Everything that repaints when the wordmark moves: the occupant's own re-render. */
		const WORD_WATCHERS = new Set()

		/** This namespace's settings controller, once the provider serves it. */
		let wordsScope = null

		/**
		 * Whether an edit outranks the projection. The host is a round trip behind
		 * a keystroke, so a projection still carrying the previous word must not
		 * pull the text back out from under the user. A REFUSED write clears this
		 * again, which is what lets the next projection read correct the screen.
		 */
		let wordsPending = false

		/** Tell every live consumer that the wordmark moved. */
		function announceText() {
			for (const notify of [...WORD_WATCHERS]) notify()
		}

		/**
		 * What one projection read means for the wordmark. A field that is there
		 * and a string is the value, empty included — empty is how the user clears
		 * the wordmark, and it is stored as an empty string rather than as an
		 * absent field precisely so it survives the round trip. A field that is
		 * absent, or is not a string at all, is not an edit: it is a page with no
		 * settings provider, or a bundle that has never been configured, and the
		 * shipped default stands.
		 * @param value - the namespace's projected value.
		 * @returns the wordmark that value means.
		 */
		function textOf(value) {
			if (value === null || typeof value !== 'object') return WORDS_DEFAULT
			const raw = value[WORDS_FIELD]
			return typeof raw === 'string' ? sanitizeText(raw) : WORDS_DEFAULT
		}

		/**
		 * Persist the wordmark through the shell's own settings controller — the
		 * same scope and the same op shape the knobs are written with, so the
		 * value lands in the profile patch beside them and is editable by hand
		 * there too.
		 *
		 * The scope is read at call time rather than captured: a page can have no
		 * provider at all, and the controller can still be mounting while the
		 * bundle applies. A write that never happens is not a failure — the
		 * wordmark is live either way, it is only not persisted — so nothing here
		 * throws, and a refusal is answered the same way an acceptance is: by
		 * dropping the claim that the projection is behind, so the next read can
		 * settle the screen.
		 * @param text - the accepted wordmark.
		 */
		function writeText(text) {
			const scope = wordsScope
			if (scope === null || typeof scope.mutate !== 'function') { wordsPending = false; return }
			let revision
			try {
				revision = scope.getSnapshot()?.revision
			} catch {
				wordsPending = false
				return
			}
			/**
			 * Give the projection its say again, but only for the edit this write
			 * carried. A second edit landing while the first is still out is a newer
			 * wordmark, and the answer to the older one says nothing about it —
			 * clearing the flag then would let a projection that has not caught up
			 * pull the newer text back off the screen.
			 */
			const settled = () => { if (LOGO_TEXT === text) wordsPending = false }
			try {
				Promise.resolve(scope.mutate([{ op: 'set', path: [WORDS_FIELD], value: text }], revision)).then(settled, settled)
			} catch {
				settled()
			}
		}

		/**
		 * Move the wordmark now, locally, and queue the write that persists it.
		 * The value takes the same fold the projection's reader applies, so an edit
		 * in the sidebar and a hand-written patch can never disagree about what
		 * the field means.
		 * @param raw - the text to apply.
		 */
		function applyText(raw) {
			const next = sanitizeText(raw)
			wordsPending = true
			if (LOGO_TEXT !== next) {
				LOGO_TEXT = next
				announceText()
			}
			writeText(next)
		}

		/**
		 * Follow the wordmark the host half stores. It rides the settings
		 * projection, which is the same road the knobs travel; a bundle installed
		 * without a settings provider simply keeps the shipped default.
		 *
		 * The provider is a peer client plugin, not an ancestor, and it can still
		 * be mounting while this bundle applies — `inject` is what bridges that, so
		 * the watch starts when the service appears instead of reading one this
		 * plugin would never see.
		 * @param ctx - client root context.
		 * @param onChange - called after an accepted change.
		 * @returns the disposer that stops following.
		 */
		function watchText(ctx, onChange) {
			return ctx.inject(['configForms'], (scoped) => {
				const scope = scoped.get('configForms')?.get(NAMESPACE)
				if (scope === undefined) return
				/** What this reader last accepted, so an echo moves nothing. */
				let seen = LOGO_TEXT
				const read = () => {
					const next = textOf(scope.getSnapshot().value)
					// A local edit outranks the projection until the host answers.
					if (wordsPending) return
					if (next === seen) return
					seen = next
					LOGO_TEXT = next
					onChange()
				}
				return scoped.effect(() => {
					wordsScope = scope
					read()
					const stop = typeof scope.subscribe === 'function' ? scope.subscribe(read) : () => {}
					return () => {
						stop()
						if (wordsScope === scope) wordsScope = null
					}
				}, 'purifier: wordmark watch')
			})
		}

		/**
		 * The name cell's occupant: the custom wordmark, and the editor that
		 * changes it.
		 *
		 * The cell the shipped product wordmark used to fill is a button on most
		 * platforms and a window-drag surface on macOS, so this is a text element
		 * rather than a control: a double-click opens the editor, and the editor is
		 * the only thing that takes the keyboard. Nothing it does moves a pixel of
		 * the row — the input takes the box the text had, at the same font metrics
		 * and the same paint — so opening and closing an edit cannot reflow the
		 * sidebar.
		 *
		 * The shell marks the identity cell `aria-hidden`, so this is decoration
		 * the way the mark beside it is, and the editor is reached by pointer
		 * rather than by tab. That is deliberate: a focusable control inside an
		 * `aria-hidden` subtree is the accessibility bug, not the fix.
		 * @returns the wordmark, or the editor while one is open.
		 */
		function BrandWordmark() {
			const [editing, setEditing] = useState(false)
			const [draft, setDraft] = useState(LOGO_TEXT)
			const [text, setText] = useState(LOGO_TEXT)
			const input = useRef(null)
			/**
			 * The editor that is already closing. Enter commits and then the field
			 * blurs, and without this the blur would commit a second time — which
			 * is harmless for the same text and not harmless at all for a draft the
			 * user changed between the two events.
			 */
			const closed = useRef(false)
			useEffect(() => {
				const notify = () => setText(LOGO_TEXT)
				WORD_WATCHERS.add(notify)
				notify()
				return () => { WORD_WATCHERS.delete(notify) }
			}, [])

			useEffect(() => {
				if (!editing) return
				const field = input.current
				if (field === null) return
				field.focus()
				field.select()
			}, [editing])

			/** Open an editor on the wordmark as it stands. */
			const open = () => {
				setDraft(LOGO_TEXT)
				closed.current = false
				setEditing(true)
			}

			/** Take what the editor holds, and put the editor away. */
			const commit = () => {
				if (closed.current) return
				closed.current = true
				applyText(draft)
				setEditing(false)
			}

			/** Put the editor away and leave the wordmark as it was. */
			const abandon = () => {
				closed.current = true
				setEditing(false)
			}

			if (!editing) {
				return jsx('span', {
					className: WORDS_CLASS,
					'data-purifier-wordmark': '',
					title: 'Double-click to edit',
					onDoubleClick: open,
					children: text,
				})
			}

			return jsx('input', {
				ref: input,
				className: WORDS_CLASS + ' ' + WORDS_CLASS + '-editing',
				'data-purifier-wordmark': '',
				type: 'text',
				value: draft,
				// Wide enough for the text it holds rather than a fixed width: the
				// glyphs are tracked, and a box that clipped its own last letter
				// would read as a bug in the text, not in the field.
				size: Math.max(4, draft.length + 2),
				'aria-label': 'Sidebar wordmark',
				onChange: (event) => setDraft(event.target.value),
				onBlur: commit,
				onKeyDown: (event) => {
					// The shell binds keys at the document too, and a keystroke that
					// belongs to this field must not also reach it: Escape would
					// otherwise close a panel on its way to cancelling this edit.
					event.stopPropagation()
					if (event.key === 'Enter') commit()
					else if (event.key === 'Escape') abandon()
				},
			})
		}

		/**
		 * The wordmark takes the name cell. It ranks below the shipped occupant's
		 * default so that registration stays and yields the cell rather than being
		 * displaced: the product wordmark comes back the moment this bundle
		 * unmounts, and a second bundle claiming the same cell still loses to the
		 * shell's own.
		 */
		feature({
			id: 'logo-text',
			effects: [{
				label: 'purifier: wordmark watch',
				build: (ctx) => watchText(ctx, announceText),
			}],
			slots: [{
				name: 'sidebar.brand.name',
				options: { name: 'sidebar.brand.name', priority: -1 },
				occupant: BrandWordmark,
			}],
		})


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

		/* ------------------------------------------------------- the sidebar rail */

		/**
		 * The collapse has two stops, and the shell only knows one. Its layout
		 * holds a boolean — collapsed or not — and on macOS, and behind the
		 * Windows caption, a collapsed column is zero wide: the rail the other
		 * platforms keep is not there to fall back to. So the second stop lives
		 * in this bundle: the column's *first grid track* is written to the
		 * rail's width while the rail stands, and left at the shell's own zero
		 * while the column is hidden. Nothing else about the frame is touched —
		 * the centre's protected minimum and the right column's ceiling stay the
		 * shell's solve.
		 *
		 * The stage rides the layout service rather than a listener on the
		 * button, because `toggleSidebar` is the one door into the collapse:
		 * the rail's own control, the window-chrome control macOS draws once the
		 * column is gone, and the keyboard shortcut all call it. From the rail a
		 * click takes the second stop without asking the shell for anything;
		 * from hidden it is the shell's own expand, and the stage returns to the
		 * rail for the next collapse. It is not persisted anywhere: the shell
		 * boots expanded, so the first collapse of a session is always the rail.
		 *
		 * The rail has no labels — the shell unmounts them with the wide
		 * content — so the stylesheet draws one character under each glyph, from
		 * `data-purifier-mark`, which the pass below writes out of the control's
		 * own accessible name. That name is the localized one the shell already
		 * publishes for the tooltip, so the character follows the locale and
		 * needs no table of its own.
		 */

		/** The stage attribute: read by the stylesheet, written only while collapsed. */
		const RAIL_ATTRIBUTE = 'data-purifier-rail'
		/** The character a rail control draws under its glyph. */
		const RAIL_MARK = 'data-purifier-mark'
		/** Stamped on the frame for the one move between the two stops. */
		const RAIL_EASING = 'data-purifier-easing'
		/** Stamped on the frame while a drag the rail owns is in flight. */
		const RAIL_DRAGGING = 'data-purifier-dragging'
		/** The light such a drag pulls out of the edge, drawn at the two numbers it carries. */
		const RAIL_BEAM_CLASS = 'dsh-purifier-drag-beam'
		/** How far outside the column the rail's own drag still answers. */
		const RAIL_EDGE_OUT = 6
		/** A rail pulled past this has been pulled far enough to become the sidebar. */
		const RAIL_SNAP_OUT = 64
		/** A sidebar pulled in below this has been pulled far enough to become the rail. */
		const SIDEBAR_SNAP_IN = 240
		/** The shell's own floor for a dragged sidebar; below it the drag is the rail's. */
		const SIDEBAR_FLOOR = 264
		/** How long that stamp stays: the shell's own collapse curve, and its tail. */
		const RAIL_EASE_MS = 300
		/** The two stops, by the value the stage attribute carries. */
		const RAIL_MINI = 'mini'
		const RAIL_HIDDEN = 'hidden'
		/** The sidebar column; verify.mjs checks the layout package owns its name. */
		const RAIL_COLUMN = "[class*='_sidebarCol']"
		/** The rail toggle wears the brand mark, and that cell is the bot's — not a row's. */
		const RAIL_BRAND = "[class*='_railMark']"
		/** The sidebar's own collapse control: the head's cell in the rail, chrome's outside it. */
		const RAIL_TOGGLE = "[class*='_toggle']"
		/** Han, kana and Hangul are words in one character; Latin is not. */
		const RAIL_WORD = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff66-\uff9f]/
		/** What separates the words of a label, for the initials a Latin one shortens to. */
		const RAIL_BREAK = /[\s,.;:!?、，。；：！？·|/()[\]]+/

		/** The rail's width: the knob, clamped to the range its form enforces. */
		function railWidth() {
			const [min, max] = BOUNDS.railWidth
			return Math.min(max, Math.max(min, TUNING.railWidth))
		}

		/**
		 * The box one rail row stands in. It is the brand mark's own 24px at the
		 * shipped default — the rail at its narrowest is exactly the mark plus a
		 * 4px side — and it grows with the knob up to the 36px the shell's own
		 * rail draws its controls in, so widening the column makes the icons and
		 * their hit areas larger instead of only adding air around them.
		 * @returns the row box in pixels.
		 */
		function railBox() {
			return Math.max(24, Math.min(36, Math.round(railWidth()) - 8))
		}

		/** The glyph in that box: the shell's 16px wide-row step at the mark's box, its rail's 18px at the widest. */
		function railGlyph() {
			return Math.round(16 + (railBox() - 24) / 6)
		}

		/**
		 * The character under the glyph, and the line it sits on. It is the one
		 * word the reader gets per row, so it is set at the size the shell's own
		 * captions use rather than shrunk to fit: the rail is legible before it is
		 * narrow, which is why the box never goes below 24px in the first place.
		 */
		function railCaption() {
			return Math.round(11 + Math.min(2, (railBox() - 24) / 6))
		}

		function railLine() {
			return railCaption() + 2
		}

		/** The whole row: glyph, gap, and the character's line. */
		function railRow() {
			return railGlyph() + 2 + railLine()
		}

		/**
		 * The character a Session's own tile draws at. A tile holds that character
		 * and nothing else — no glyph rides above it — so it is set larger than a
		 * caption and steps with the box the same way.
		 * @returns the tile's font size in pixels.
		 */
		function railTile() {
			return railGlyph() - 4
		}

		/** Which stop the collapsed column is showing. */
		let railStage = RAIL_MINI
		/**
		 * Whether the rail is still mounted. Its knob watch is the settings
		 * provider's, not this effect's, so it outlives the disposer below and
		 * would otherwise paint a rail back onto a column this bundle has already
		 * given up — the stage attribute, the track, the directory and all.
		 */
		let railInstalled = false
		/** The frame, and the column inside it, once the shell has rendered both. */
		let railFrame = null
		let railColumn = null
		/** The timer the easing stamp is dropped on, so a second move restarts it. */
		let railEaseTimer = 0
		/** The live edge drag: which edge owns it, where it started, and how wide it got. */
		let railDrag = null
		/** The light a drag pulls out of the edge, once one has been taken hold of. */
		let railBeam = null
		/** The layout service, and the toggle it shipped, once the rail patched it. */
		let railLayout = null
		let railToggleOriginal = null
		/** The watchers: the shell's own frame attributes, the rail's rows, the boot. */
		let railFrameWatch = null
		let railRowWatch = null
		let railBootWatch = null

		/**
		 * The shell's own track template with its leading track replaced. Only
		 * the first track moves: what follows it is the shell's solve, and
		 * re-deriving that here would be a second layout engine.
		 * @param template - the frame's `grid-template-columns`.
		 * @param track - the leading track to write, e.g. `32px`.
		 * @returns the template to write, or the empty string when there is none.
		 */
		function railTemplate(template, track) {
			if (typeof template !== 'string' || !/^\s*\S+/.test(template)) return ''
			return `${track}${template.replace(/^\s*\S+/, '')}`
		}

		/**
		 * What a control's accessible name shortens to in the rail. A Han, kana or
		 * Hangul name is a word in one character — 会话 is 会 — and that is the
		 * whole label the reader needs. A Latin one is not: two initials are a
		 * code the reader has to learn, and one letter is worse, so a Latin label
		 * draws nothing unless the knob asks for initials, and nothing at all is
		 * drawn while the knob is off.
		 * @param label - the control's accessible name, or null when it has none.
		 * @returns the character (or two), empty when the rail should draw none.
		 */
		function railMark(label) {
			if (TUNING.railMarks < 1) return ''
			const text = typeof label === 'string' ? label.trim() : ''
			if (text === '') return ''
			const words = text.split(RAIL_BREAK).filter(word => word !== '')
			const [first] = [...(words[0] ?? '')]
			if (first === undefined) return ''
			if (RAIL_WORD.test(first)) return first
			if (TUNING.railMarks < 2) return ''
			return words.slice(0, 2).map(word => [...word][0] ?? '').join('').toUpperCase()
		}

		/**
		 * Write the mark every rail row draws under its glyph, and take back the
		 * one a row no longer earns: the knob can turn the characters off, or down
		 * to the names a single character already says. The accessible name is the
		 * only copy of the label left in the DOM once the shell has unmounted the
		 * wide content, and it is the localized copy, so the character needs no
		 * table. The rail's toggle is skipped: its box is the brand mark's, which
		 * already shows what it is.
		 */
		function markRailRows() {
			for (const row of document.querySelectorAll(`${RAIL_COLUMN} button`)) {
				if (row.querySelector(RAIL_BRAND) !== null) continue
				const mark = railMark(row.getAttribute('aria-label') ?? row.getAttribute('title'))
				if (mark === '') {
					if (row.hasAttribute(RAIL_MARK)) row.removeAttribute(RAIL_MARK)
					continue
				}
				if (row.getAttribute(RAIL_MARK) !== mark) row.setAttribute(RAIL_MARK, mark)
			}
			// A row the shell mounts after the collapse arrives without a mark, and
			// so does a head the shell has re-rendered: both passes ride this one.
			seatRailHead(true)
		}

		/**
		 * Whether the rail's head is a control. Its cell is the mark's — the bot,
		 * which the column does not travel with either — and the button a reader
		 * clicks stands in the window's chrome now, so the head is a picture: the
		 * sheet already sends the pointer past it, and this is the same decision
		 * for the keyboard, which would otherwise be offered a button the mouse
		 * cannot use. The shell's own name and focus ring are left where they are;
		 * what changes is whether the cell is in the tab order at all.
		 * @param inert - whether the head is the mark's alone.
		 */
		function seatRailHead(inert) {
			const head = railColumn?.querySelector?.(RAIL_TOGGLE) ?? null
			if (head === null) return
			if (inert) {
				head.setAttribute('tabindex', '-1')
				head.setAttribute('aria-hidden', 'true')
				return
			}
			head.removeAttribute('tabindex')
			head.removeAttribute('aria-hidden')
		}

		/**
		 * Follow the rail's own rows while it stands: panels and footer seats can
		 * mount after the collapse, and each one arrives without a mark. Off
		 * while the shell is expanded — the rail's rules are scoped to the stage
		 * attribute, so there is nothing to mark and nothing to watch.
		 * @param active - whether the rail is the state on screen.
		 */
		function watchRailRows(active) {
			if (typeof MutationObserver !== 'function' || railColumn === null) return
			if (active && railRowWatch === null) {
				railRowWatch = new MutationObserver(() => { markRailRows() })
				railRowWatch.observe(railColumn, { childList: true, subtree: true })
			} else if (!active && railRowWatch !== null) {
				railRowWatch.disconnect()
				railRowWatch = null
			}
		}

		/**
		 * Put the frame in the stage the operator left it in. Idempotent by
		 * construction — both watchers call it, and it writes only what differs —
		 * so the attribute and track writes it makes never come back as work.
		 */
		function paintRail() {
			if (!railInstalled) return
			if (railFrame === null || railFrame.isConnected !== true) {
				if (!findRail()) return
			}
			const root = document.documentElement
			if (!railFrame.hasAttribute('data-sidebar-collapsed')) {
				// Expanded: the next collapse starts at the rail.
				railStage = RAIL_MINI
				if (root.hasAttribute(RAIL_ATTRIBUTE)) root.removeAttribute(RAIL_ATTRIBUTE)
				seatRailHead(false)
				watchRailRows(false)
				watchRailList(false)
				return
			}
			if (root.getAttribute(RAIL_ATTRIBUTE) !== railStage) root.setAttribute(RAIL_ATTRIBUTE, railStage)
			// A drag the rail owns writes the track itself, and every one of those
			// writes arrives back here through the frame watcher: laying the knob's
			// width over it would tug the column out from under the pointer that is
			// pulling it. The stage standing is the drag's own state and the rows
			// and the directory are already marked and watched from the move that
			// entered it, so there is nothing else here the drag needs.
			if (railDrag !== null) return
			watchRailRows(railStage === RAIL_MINI)
			// The two stops are this bundle's; the shell's template only carries
			// whatever its own solve wrote — a zero on macOS, the 56px rail
			// elsewhere — and both are replaced here.
			const style = railFrame.style
			const next = railTemplate(style.gridTemplateColumns, railStage === RAIL_MINI ? `${railWidth()}px` : '0px')
			if (next !== '' && next !== style.gridTemplateColumns) {
				easeRail()
				style.gridTemplateColumns = next
			}
			if (railStage === RAIL_MINI) {
				markRailRows()
				watchRailList(true)
			} else {
				// Hidden: the column is gone and the shell's own seat carries the
				// control — the same box the expanded toggle stands in.
				seatRailHead(false)
				watchRailList(false)
			}
		}

		/**
		 * Point the rail at the shell's frame, and watch the two attributes the
		 * stage is read from. The column names the frame — it is the frame's own
		 * child in the layout package's markup — and the watcher is re-bound
		 * when either element is replaced.
		 * @returns whether the frame is in hand.
		 */
		function findRail() {
			const column = document.querySelector(RAIL_COLUMN)
			if (column === null || column.parentElement == null) return false
			if (railColumn !== column) {
				watchRailRows(false)
				railColumn?.removeEventListener?.('pointerdown', onRailEdgeDown, true)
				railColumn = column
				railColumn.addEventListener?.('pointerdown', onRailEdgeDown, true)
			}
			if (railFrame === column.parentElement) return true
			railFrameWatch?.disconnect()
			railFrame = column.parentElement
			if (typeof MutationObserver === 'function') {
				railFrameWatch = new MutationObserver(() => { paintRail() })
				railFrameWatch.observe(railFrame, { attributes: true, attributeFilter: ['style', 'data-sidebar-collapsed'] })
			}
			return true
		}

		/**
		 * Wait for the shell's frame. The bundle mounts beside the shell's own
		 * rows rather than under them, so on a cold boot the column can be a
		 * frame or two away from existing; this watcher is dropped the moment it
		 * answers.
		 */
		function watchRailBoot() {
			if (typeof MutationObserver !== 'function') return
			railBootWatch = new MutationObserver(() => {
				if (!findRail()) return
				railBootWatch?.disconnect()
				railBootWatch = null
				paintRail()
			})
			railBootWatch.observe(document.body, { childList: true, subtree: true })
		}

		/**
		 * Let the frame ease the track move that is about to be written. The
		 * stamp has to be on the frame *before* the track changes: a transition
		 * arriving afterwards only holds still the move after it, and leaves the
		 * one that mattered instant. The shell stamps its own animating
		 * attribute around its own toggles; the rail's first stop rides that one,
		 * and both stops carry this one as well, so a collapse is eased whether
		 * the shell asked for it or the rail did.
		 */
		function easeRail() {
			if (railFrame === null) return
			railFrame.setAttribute(RAIL_EASING, '')
			window.clearTimeout(railEaseTimer)
			railEaseTimer = window.setTimeout(() => { railFrame?.removeAttribute(RAIL_EASING) }, RAIL_EASE_MS)
		}

		/**
		 * Move the collapse's stage. The write itself is `paintRail`'s; this only
		 * names the intent for the toggle below.
		 * @param next - the stage to move to.
		 */
		function stepRail(next) {
			if (next === railStage) return
			railStage = next
			paintRail()
		}

		/** Let the frame follow the pointer with no transition at all. */
		function dragOn(on) {
			if (railFrame === null) return
			if (on) railFrame.setAttribute(RAIL_DRAGGING, '')
			else railFrame.removeAttribute(RAIL_DRAGGING)
		}

		/**
		 * The light the edge drag pulls out. Nothing on screen moves under the
		 * hand but the column itself, so the seam lights while the pointer is
		 * down; the sheet draws the whole of it from the frame's own dragging
		 * stamp, and this only ever says which edge to stand on and where the
		 * pointer took hold of it. One node, made on the first drag and kept:
		 * a release puts the light out rather than taking it off the page, so
		 * the fade has something to stand on.
		 * @returns the node, or null before there is a body to put it in.
		 */
		function beamNode() {
			if (railBeam !== null) return railBeam
			if (typeof document === 'undefined' || document.body == null) return null
			const node = document.createElement('div')
			node.className = RAIL_BEAM_CLASS
			node.setAttribute('aria-hidden', 'true')
			// Ahead of the app root, like the vim layer and for the same reason:
			// the desktop shell gives `#root` the window's draggable regions and
			// marks every other child of the body `no-drag`, and Chromium gives
			// the overlap to whichever stands last. This one is a line down the
			// edge of the window, so it crosses the title bar's own band.
			document.body.insertBefore(node, document.body.firstChild ?? null)
			railBeam = node
			return node
		}

		/**
		 * Stand the light on the edge a drag is writing, drawn from the point it
		 * was taken hold of. The grip is the press's own line and it never moves:
		 * the drag is a horizontal one, and a light that followed the pointer down
		 * the edge would be a light the reader is dragging rather than one the
		 * edge is.
		 * @param x - the edge, in viewport pixels.
		 * @param y - the grip, when this is the press; omitted on every move.
		 */
		function aimBeam(x, y) {
			const node = beamNode()
			if (node === null) return
			node.style.transform = `translate3d(${Math.round(x)}px, 0, 0)`
			if (y !== undefined) node.style.top = `${Math.round(y)}px`
		}

		/** Write one width into the lead track, whatever the knob says. */
		function dragTrack(width) {
			if (railFrame === null) return
			const style = railFrame.style
			const next = railTemplate(style.gridTemplateColumns, `${Math.round(width)}px`)
			if (next === '' || next === style.gridTemplateColumns) return
			style.gridTemplateColumns = next
		}

		/** Leave the rail for the sidebar: the shell's own expand, eased from the width on screen. */
		function expandRail() {
			railToggleOriginal?.call(railLayout)
		}

		/**
		 * How much of the column's right side is the rail's own handle. It is the
		 * padding the column keeps beside its rows and nothing more: a row is the
		 * width of the box, so a band wider than the gap would swallow presses meant
		 * for the rows — and the directory is a column of one-character buttons
		 * where every pixel is the tile's.
		 * @returns the band's width inside the column, in pixels.
		 */
		function railEdge() {
			return Math.max(2, Math.round((railWidth() - railBox()) / 2))
		}

		/**
		 * A press inside the rail's right edge starts the rail's own drag. The
		 * shell hides its sidebar handle while the column is collapsed, and the
		 * width a reader drags out to is the knob itself.
		 */
		function onRailEdgeDown(event) {
			if (railDrag !== null || railColumn === null || event.button > 0) return
			if (document.documentElement.getAttribute(RAIL_ATTRIBUTE) !== RAIL_MINI) return
			const rect = railColumn.getBoundingClientRect()
			if (event.clientX < rect.right - railEdge() || event.clientX > rect.right + RAIL_EDGE_OUT) return
			event.preventDefault()
			railColumn.setPointerCapture?.(event.pointerId)
			railDrag = { kind: 'rail', from: rect.width, left: rect.left, startX: event.clientX, width: rect.width }
			// The light is aimed before the stamp that lights it: the frame it is
			// read on has to be the one it is standing on, or the first frame of
			// the drag paints a ray at whatever edge the last drag left behind.
			aimBeam(rect.right, event.clientY)
			dragOn(true)
		}

		/**
		 * A press on the shell's sidebar handle is a drag the rail means to own
		 * once it passes the layout's own floor: the store clamps a dragged
		 * sidebar at 264px, and what a reader is asking for down there is the
		 * rail. The press is taken in the capture phase, so the shell never
		 * starts the drag the rail is about to finish.
		 */
		function onHandleDown(event) {
			if (railDrag !== null || railFrame === null || railColumn === null) return
			if (railFrame.hasAttribute('data-sidebar-collapsed')) return
			const handle = event.target?.closest?.("[class*='_handle'][data-side='sidebar']")
			if (handle == null) return
			const rect = railColumn.getBoundingClientRect()
			event.preventDefault()
			event.stopPropagation()
			handle.setPointerCapture?.(event.pointerId)
			railDrag = { kind: 'sidebar', from: rect.width, left: rect.left, startX: event.clientX, width: rect.width }
			aimBeam(rect.right, event.clientY)
			dragOn(true)
		}

		/** The pointer moving a drag the rail owns. */
		function onDragMove(event) {
			const drag = railDrag
			if (drag === null) return
			const width = drag.kind === 'rail'
				? Math.max(8, Math.min(120, drag.from + (event.clientX - drag.startX)))
				: Math.max(24, Math.min(420, event.clientX - drag.left))
			drag.width = width
			// The light stands where the width does — the column's own left edge,
			// which is the frame's on every platform — rather than under the
			// pointer, because below the shell's floor the drag clamps and the edge
			// stops following it. What the reader is pulling is the edge.
			aimBeam(drag.left + width)
			// Above the shell's floor the shell still owns the width — its own
			// render writes the track — and below it the write is the rail's.
			if (drag.kind === 'sidebar' && width >= SIDEBAR_FLOOR && typeof railLayout?.panels?.setSidebar === 'function') {
				railLayout.panels.setSidebar(width)
				return
			}
			dragTrack(width)
		}

		/**
		 * The pointer letting go: the width it stopped at picks the stop. A rail
		 * dragged out becomes the sidebar, one dragged in below the knob's own
		 * floor hides, and anything between is the knob's new value — so the edge
		 * is a continuous control over how much sidebar there is, and the two
		 * stops are what it snaps to at either end.
		 */
		function onDragUp() {
			const drag = railDrag
			if (drag === null) return
			railDrag = null
			dragOn(false)
			const width = drag.width ?? drag.from
			if (drag.kind === 'rail') {
				if (width > RAIL_SNAP_OUT) { expandRail(); return }
				if (width < BOUNDS.railWidth[0]) { stepRail(RAIL_HIDDEN); return }
				applyKnob('railWidth', Math.round(width))
				paintRail()
				return
			}
			if (width < SIDEBAR_SNAP_IN) {
				// The shell's own toggle, from an expanded column: it collapses, and
				// the rail takes the stage over on the way.
				railToggleOriginal?.call(railLayout)
				return
			}
			easeRail()
			railLayout?.panels?.setSidebar?.(Math.max(SIDEBAR_FLOOR, Math.round(width)))
		}

		/**
		 * Take the collapse's second stop through the shell's own toggle. The
		 * layout service is the one door into it — the sidebar's own control,
		 * wherever the sheet has placed it, the window-chrome control and the
		 * keyboard shortcut all call this method — so one patch covers every
		 * path, with no listener on any button.
		 * @param ctx - client root context.
		 */
		function patchRailToggle(ctx) {
			ctx.inject(['layout'], (scoped) => {
				const layout = scoped.get('layout')
				if (layout == null || typeof layout.toggleSidebar !== 'function' || Object.isFrozen(layout)) return
				const previous = layout.toggleSidebar
				const own = Object.prototype.hasOwnProperty.call(layout, 'toggleSidebar')
				railLayout = layout
				railToggleOriginal = previous
				layout.toggleSidebar = function purifierToggleSidebar() {
					const collapsed = railFrame !== null && railFrame.hasAttribute('data-sidebar-collapsed')
					if (collapsed && railStage === RAIL_MINI) {
						// The rail is the first stop, so this click takes the second:
						// nothing to ask the shell, which already has the column closed.
						stepRail(RAIL_HIDDEN)
						return
					}
					previous.call(layout)
				}
				scoped.effect(() => () => {
					if (own) layout.toggleSidebar = previous
					else delete layout.toggleSidebar
				}, 'purifier: rail toggle')
			})
		}

		/**
		 * Stand the rail up: find the frame, follow it, and take over the toggle.
		 * @param ctx - client root context.
		 * @returns disposer dropping every watcher and restoring the toggle.
		 */
		function installRail(ctx) {
			if (typeof document === 'undefined' || document.body == null) return () => {}
			railInstalled = true
			if (findRail()) paintRail()
			else watchRailBoot()
			patchRailToggle(ctx)
			installRailList(ctx)
			installRailLanguage(ctx)
			installRailOpen(ctx)
			// The pointer that drives both drags: the rail's own edge and the
			// sidebar handle the shell stops owning past its floor.
			document.addEventListener('pointerdown', onHandleDown, true)
			document.addEventListener('pointermove', onDragMove, true)
			document.addEventListener('pointerup', onDragUp, true)
			document.addEventListener('pointercancel', onDragUp, true)
			watchTuning(ctx, paintRail)
			return () => {
				railInstalled = false
				window.clearTimeout(railEaseTimer)
				document.removeEventListener('pointerdown', onHandleDown, true)
				document.removeEventListener('pointermove', onDragMove, true)
				document.removeEventListener('pointerup', onDragUp, true)
				document.removeEventListener('pointercancel', onDragUp, true)
				railColumn?.removeEventListener?.('pointerdown', onRailEdgeDown, true)
				// A drag does not outlive the effect that owns it. Unmounting
				// mid-gesture would otherwise leave the frame carrying the stamp
				// that holds its easing still, and a lit line on the edge with no
				// drag behind it.
				railDrag = null
				dragOn(false)
				railBeam?.remove()
				railBeam = null
				railLayout = null
				railToggleOriginal = null
				watchRailList(false)
				railList?.remove()
				railList = null
				railTiles = []
				railBootWatch?.disconnect()
				railFrameWatch?.disconnect()
				watchRailRows(false)
				railBootWatch = null
				railFrameWatch = null
				railFrame = null
				railColumn = null
				document.documentElement?.removeAttribute?.(RAIL_ATTRIBUTE)
			}
		}

		feature({
			id: 'rail',
			effects: [{ label: 'purifier: sidebar rail', build: installRail }],
		})


		/* ------------------------------------------------ the Sessions in the rail */

		/**
		 * The rail's own directory. Rail state renders the browsing region's two
		 * controls and nothing else — the shell keeps the Session list out of a
		 * collapsed column on purpose — so the rail is a stack of glyphs over a
		 * hole the height of the window, and neither what is running nor what was
		 * being read is on screen. That is the one thing a collapse should not
		 * cost: the list is what a reader collapses *to* reach.
		 *
		 * Everything it needs is already in the Session list snapshot the Client
		 * holds — a title and a `running` flag per row — so the directory is one
		 * subscription over that store, a tile per row in the store's own order,
		 * and the store that names the open Session marks which one that is. The
		 * tiles live in `document.body` and are moved over the region's own list
		 * area with `transform`, the way the loading orbs are: the region's
		 * children are React's, and appending to them would fight reconciliation.
		 */
		const RAIL_LIST_CLASS = 'dsh-purifier-rail-list'
		/** The empty box the shell leaves under the region's two controls, and the region itself. */
		const RAIL_LIST_AREA = `${RAIL_COLUMN} [class*='_regionArea'] [class*='_listArea']`
		const RAIL_LIST_REGION = `${RAIL_COLUMN} [class*='_regionArea']`
		/** One Session's tile, the flag a running one carries, and its Session id. */
		const RAIL_TILE_CLASS = 'dsh-purifier-rail-tile'
		const RAIL_TILE_RUNNING = 'data-purifier-running'
		const RAIL_TILE_SESSION = 'data-purifier-session'
		/** What a tile draws while its Session has no title yet. */
		const RAIL_TILE_IDLE = '·'

		/** The card a tile shows on hover, and the three lines it draws. */
		const RAIL_CARD_CLASS = 'dsh-purifier-rail-card'
		const RAIL_CARD_LINES = ['title', 'meta', 'where']
		/** How long the pointer rests on a tile before the card is worth showing. */
		const RAIL_CARD_DELAY = 140
		/** What the card calls a Session's two states, in the reader's language. */
		const RAIL_CARD_WORDS = {
			zh: { running: '运行中', idle: '空闲' },
			en: { running: 'Running', idle: 'Idle' },
		}
		/** The units a "how long ago" is told in, largest first. */
		const RAIL_CARD_UNITS = [
			['day', 86400000],
			['hour', 3600000],
			['minute', 60000],
		]

		/** The directory, once it is on screen, and the tiles it currently holds. */
		let railList = null
		let railTiles = []
		/** What it reads: the Session list, the archive set behind it, and the open Session. */
		let railListStore = null
		let railListArchive = null
		let railListSelection = null
		/** How it opens one, and the subscriptions it holds while showing. */
		let railOpen = null
		let railListStops = new Map()
		/** The box the directory was last placed in, as the engine measured it. */
		let railListShape = ''
		/** The Session the directory last drew, which a re-measure brings back into view. */
		let railListCurrent = ''
		/** The card on screen, its own three lines, and the tile it belongs to. */
		let railCard = null
		let railCardLines = {}
		let railCardTile = null
		let railCardTimer = 0
		/** The Session whose tile the directory last brought into view. */
		let railListRevealed = ''
		/** The shell's locale, read when a card is drawn rather than followed. */
		let railLocale = null

		/**
		 * The character a Session is known by in the rail: its own first character
		 * when that character is a word, and its first letter when it is not — the
		 * rule the captions above it follow. A tile has no glyph to fall back on,
		 * so unlike a rail row it always draws something.
		 * @param title - the Session's display title.
		 * @returns one character.
		 */
		function railTileMark(title) {
			const text = typeof title === 'string' ? title.trim() : ''
			const [first] = [...text]
			if (first === undefined) return RAIL_TILE_IDLE
			return RAIL_WORD.test(first) ? first : first.toUpperCase()
		}

		/**
		 * Whether a Session is a row of the directory. The shell has a rule for
		 * this and the rail follows that one rather than inventing a second: a
		 * subagent's own Session is not a row (its parent's header carries it), a
		 * blank Session is a row only while it is the one the reader is in, and an
		 * archived Session is a row the reader has put away. Reading the raw list
		 * without them would fill the rail with rows the shell itself never draws.
		 * @param summary - one Session's summary.
		 * @param current - the Session the shell has open, or the empty string.
		 * @param archived - the ids the Workspace registry reports as archived.
		 * @returns whether the Session gets a tile.
		 */
		function railVisible(summary, current, archived) {
			if (summary?.origin === 'subagent') return false
			if (summary?.blank === true && summary.id !== current) return false
			return !archived.has(summary?.id)
		}

		/**
		 * The language the card is drawn in, read at the moment it is drawn: a card
		 * is up for as long as a pointer rests on a tile, so what it needs is the
		 * locale in force then — and a watch nothing else wants would hold a
		 * subscription for the whole life of the rail.
		 * @returns the shell's active locale id, or the empty string.
		 */
		function railLanguage() {
			return String(railLocale?.getSnapshot?.().active ?? '')
		}

		/**
		 * The words the card adds to what the list already knows, in the language
		 * the shell is reading. They are the only strings this bundle writes for
		 * the rail: everything above them is the shell's own copy, which is what
		 * lets the directory follow a locale it never translated for.
		 * @returns the two state words.
		 */
		function railWords() {
			return railLanguage().toLowerCase().startsWith('zh') ? RAIL_CARD_WORDS.zh : RAIL_CARD_WORDS.en
		}

		/**
		 * How long ago a Session last moved, in the reader's own language. Intl
		 * carries the unit names, so the card does not; a runtime without it simply
		 * drops this line rather than showing a number without a unit.
		 * @param stamp - the Session's last update, in milliseconds.
		 * @returns the phrase, or the empty string.
		 */
		function railCardStamp(stamp) {
			if (typeof stamp !== 'number' || !Number.isFinite(stamp)) return ''
			const elapsed = Date.now() - stamp
			const [unit, size] = RAIL_CARD_UNITS.find(([, span]) => elapsed >= span) ?? RAIL_CARD_UNITS[RAIL_CARD_UNITS.length - 1]
			const language = railLanguage()
			try {
				return new Intl.RelativeTimeFormat(language === '' ? undefined : language, { numeric: 'auto' })
					.format(-Math.max(1, Math.round(elapsed / size)), unit)
			} catch (error) {
				return ''
			}
		}

		/**
		 * The folder a Session lives in, which is how the shell's own list groups
		 * it and the one thing a flat rail list loses.
		 * @param cwd - the Session's working directory.
		 * @returns the last segment of the path, or the empty string.
		 */
		function railCardFolder(cwd) {
			const path = typeof cwd === 'string' ? cwd.trim().replace(/[\\/]+$/, '') : ''
			if (path === '') return ''
			return path.split(/[\\/]/).pop() ?? ''
		}

		/**
		 * Stand the card beside the tile it belongs to. Beside rather than over it:
		 * the tile is what the reader is pointing at, and the rail is 40px wide.
		 * @param tile - the tile the pointer is on.
		 */
		function paintRailCard(tile) {
			if (railCard === null) return
			const at = tile.getBoundingClientRect()
			const column = document.querySelector(RAIL_COLUMN)
			const edge = column?.getBoundingClientRect?.().right ?? at.right
			railCard.style.left = `${Math.round(edge + 8)}px`
			railCard.style.top = `${Math.round(at.top)}px`
			// A card on the last tile would hang off the window; the measurement is
			// its own height, so it is read once, while the card is up.
			const box = railCard.getBoundingClientRect()
			const room = (window.innerHeight ?? box.bottom) - box.height - 8
			if (box.bottom > room + box.height) railCard.style.top = `${Math.round(Math.max(8, Math.min(at.top, room)))}px`
		}

		/**
		 * Draw the card for one tile. A tile is a single character — that is what
		 * makes the rail a rail — so everything else the list knows about the
		 * Session has to be reachable somewhere: the whole title, whether it is
		 * running, how long ago it last moved, and the folder it lives in.
		 * @param tile - the tile the pointer came to rest on.
		 */
		function showRailCard(tile) {
			const id = tile.getAttribute(RAIL_TILE_SESSION) ?? ''
			const summary = railListStore?.getSnapshot?.()?.byId?.[id]
			if (summary == null) return
			if (railCard === null) {
				railCard = document.createElement('div')
				railCard.className = RAIL_CARD_CLASS
				railCard.setAttribute('role', 'tooltip')
				for (const line of RAIL_CARD_LINES) {
					const node = document.createElement('p')
					node.className = `${RAIL_CARD_CLASS}-${line}`
					railCardLines[line] = node
					railCard.appendChild(node)
				}
				document.body.appendChild(railCard)
			}
			const title = typeof summary.displayTitle === 'string' && summary.displayTitle.trim() !== '' ? summary.displayTitle : id
			const running = summary.running === true
			const stamp = railCardStamp(summary.updatedAt)
			const words = railWords()
			const where = railCardFolder(summary.cwd)
			const lines = {
				title,
				meta: stamp === '' ? (running ? words.running : '') : `${running ? `${words.running} · ` : ''}${stamp}`,
				where,
			}
			for (const line of RAIL_CARD_LINES) {
				const node = railCardLines[line]
				if (node.textContent !== lines[line]) node.textContent = lines[line]
				node.hidden = lines[line] === ''
			}
			railCard.setAttribute('data-purifier-state', running ? 'running' : 'idle')
			railCardTile = tile
			paintRailCard(tile)
			railCard.style.display = 'flex'
		}

		/** Take the card down: the pointer left, the list moved, or the rail did. */
		function hideRailCard() {
			window.clearTimeout(railCardTimer)
			railCardTimer = 0
			railCardTile = null
			if (railCard !== null) railCard.style.display = 'none'
		}

		/**
		 * Arm the card for a tile. The pointer has to rest there: a rail is a column
		 * of 33px rows, and a card that opened on the way past would flicker over
		 * every one of them.
		 * @param tile - the tile the pointer entered.
		 */
		function armRailCard(tile) {
			window.clearTimeout(railCardTimer)
			railCardTimer = window.setTimeout(() => {
				railCardTimer = 0
				showRailCard(tile)
			}, RAIL_CARD_DELAY)
		}

		/**
		 * Stand the directory over the box the shell leaves for it — the list area
		 * under the region's two controls — so the scrolling region stays the
		 * shell's and nothing here needs a second layout of its own. A shell that
		 * renames that box still gets a directory: the fallback measures under the
		 * two rows the region's controls take.
		 */
		function paintRailList() {
			if (railList === null) return
			const mini = document.documentElement.getAttribute(RAIL_ATTRIBUTE) === RAIL_MINI
			const area = mini ? document.querySelector(RAIL_LIST_AREA) : null
			const region = area === null && mini ? document.querySelector(RAIL_LIST_REGION) : null
			if (area === null && region === null) {
				railList.style.display = 'none'
				return
			}
			const box = (area ?? region).getBoundingClientRect()
			const top = area === null ? Math.round(box.top) + railRow() * 2 + 6 : Math.round(box.top)
			railList.style.transform = `translate(${Math.round(box.left)}px, ${top}px)`
			railList.style.width = `${railBox()}px`
			railList.style.maxHeight = `${Math.max(railRow(), Math.round(box.bottom) - top)}px`
			railList.style.display = railTiles.length === 0 ? 'none' : 'flex'
			// A box that changed shape has moved the rows under whatever the list was
			// scrolled to: the window shrank and the region with it, or the knob
			// widened the rail and every tile grew taller. The open Session's tile is
			// what the directory is for, so a box of a new shape forgets that it has
			// already placed it and the reveal below it puts it back in view — while a
			// box that is only re-placed, which is every other pass, leaves the reader
			// where they are.
			const shape = `${railList.clientHeight}x${railList.clientWidth}`
			if (shape !== railListShape) {
				railListShape = shape
				railListRevealed = ''
			}
			revealRailList(railListCurrent)
			// A card is anchored to a tile that just moved with the rail.
			repaintRailCard()
		}

		/** Repaint the card if it is up, so a knob that moves the rail moves it too. */
		function repaintRailCard() {
			if (railCard !== null && railCardTile !== null && railCard.style.display !== 'none') paintRailCard(railCardTile)
		}

		/** Open the Session a tile stands for, through the Client's own navigation. */
		function onRailTile(event) {
			const id = event.currentTarget?.getAttribute?.(RAIL_TILE_SESSION)
			if (typeof id !== 'string' || id === '') return
			hideRailCard()
			railOpen?.(id)
		}

		/**
		 * Read the Session list and draw it. Every row the Client holds and the
		 * shell would draw is one tile, in the store's own order, so the rail reads
		 * like the list it stands in for; the row a reader has open is filled, and
		 * a running one is lit — both are states the stylesheet draws off the
		 * attributes written here.
		 */
		function drawRailList() {
			const snapshot = railListStore?.getSnapshot?.()
			if (snapshot == null) return
			const current = railListSelection?.getSnapshot?.()?.sessionId ?? ''
			railListCurrent = current
			const archived = new Set(railListArchive?.getSnapshot?.()?.archivedSessionIds ?? [])
			const ids = (snapshot.ids ?? []).filter(id => snapshot.byId?.[id] !== undefined && railVisible(snapshot.byId[id], current, archived))
			if (railList === null) {
				railList = document.createElement('div')
				railList.className = RAIL_LIST_CLASS
				// The list scrolls under a card that is anchored to a tile's box, so
				// the card goes with the scroll rather than pointing at a row that has
				// moved out from under it.
				railList.addEventListener('scroll', hideRailCard)
				document.body.appendChild(railList)
			}
			// Reuse the tiles by position: a Session that keeps its place keeps its
			// node, so a title that lands late only rewrites text. A tile that is
			// taken away with its Session takes a card standing on it down with it:
			// the card is anchored to a box that is about to leave the document.
			while (railTiles.length > ids.length) {
				const dropped = railTiles.pop()
				if (dropped === undefined) continue
				if (railCardTile === dropped) hideRailCard()
				dropped.remove()
			}
			ids.forEach((id, at) => {
				const summary = snapshot.byId[id]
				let tile = railTiles[at]
				if (tile === undefined) {
					tile = document.createElement('button')
					tile.type = 'button'
					tile.className = RAIL_TILE_CLASS
					tile.addEventListener('click', onRailTile)
					tile.addEventListener('pointerenter', () => { armRailCard(tile) })
					tile.addEventListener('pointerleave', hideRailCard)
					railList.appendChild(tile)
					railTiles[at] = tile
				}
				const title = typeof summary.displayTitle === 'string' ? summary.displayTitle : ''
				const mark = railTileMark(title)
				if (tile.textContent !== mark) tile.textContent = mark
				const label = title === '' ? id : title
				if (tile.getAttribute(RAIL_TILE_SESSION) !== id) tile.setAttribute(RAIL_TILE_SESSION, id)
				if (tile.getAttribute('aria-label') !== label) tile.setAttribute('aria-label', label)
				if (tile.getAttribute('title') !== label) tile.setAttribute('title', label)
				const running = summary.running === true
				if (running !== tile.hasAttribute(RAIL_TILE_RUNNING)) {
					if (running) tile.setAttribute(RAIL_TILE_RUNNING, '')
					else tile.removeAttribute(RAIL_TILE_RUNNING)
				}
				if (id === current) tile.setAttribute('aria-current', 'page')
				else tile.removeAttribute('aria-current')
				// A card that is up belongs to the tile that raised it, and this pass
				// may have handed that tile to another Session — the row above it
				// archived, the list reordered, a Session created at the head. The card
				// is what the pointer is reading, so it is redrawn from what the tile
				// now holds, and only once the tile has been told: asked before the
				// writes above, it would describe the Session that just left, which is
				// the one title a reader must not be shown under the pointer.
				if (railCardTile === tile) showRailCard(tile)
			})
			paintRailList()
			revealRailList(current)
		}

		/**
		 * Bring the open Session's tile into the directory's view.
		 *
		 * The list is what the rail is for — the shell keeps it out of a collapsed
		 * column on purpose, and a reader who collapses the column is reaching for
		 * it — while the box the directory is drawn over holds a fraction of the
		 * rows, under a scrollbar this sheet hides. Left alone, a long list shows its
		 * oldest rows and the Session the reader is in is neither on screen nor
		 * reachable by any hint that there is more below. So the row the reader is in
		 * is placed at the head of the box when the directory is first drawn and when
		 * the open Session moves, and a redraw that leaves it where it is moves
		 * nothing: what a reader has scrolled to is theirs, and a title arriving late
		 * is no reason to take it away.
		 * @param current - the Session the shell has open, or the empty string.
		 */
		function revealRailList(current) {
			if (railList === null || current === railListRevealed) return
			railListRevealed = current
			if (current === '') return
			const tile = railTiles.find(node => node.getAttribute(RAIL_TILE_SESSION) === current)
			if (tile === undefined) return
			const top = tile.offsetTop
			if (top >= railList.scrollTop && top + tile.offsetHeight <= railList.scrollTop + railList.clientHeight) return
			railList.scrollTop = top
		}

		/**
		 * Follow the Session list while the rail is the state on screen, and only
		 * then: the snapshot answers the whole question the moment the column
		 * collapses, so an expanded or hidden sidebar subscribes to nothing.
		 * @param active - whether the rail is showing.
		 */
		function watchRailList(active) {
			if (!active) {
				hideRailCard()
				for (const stop of railListStops.values()) stop()
				railListStops.clear()
				if (railList !== null) railList.style.display = 'none'
				return
			}
			if (railListStore === null) return
			drawRailList()
			// The list, the archive set and the open Session are three stores, and
			// any of them can change what the directory shows: a row archived in the
			// shell's own menu is not a row of the rail's list either. They arrive
			// one at a time — the list first, the open Session after it — so what is
			// followed is remembered rather than decided once: a pass that ran before
			// one of them was handed over would otherwise leave the directory deaf to
			// it, and moving between Sessions is the one change a reader makes while
			// looking at the rail.
			for (const store of [railListStore, railListArchive, railListSelection]) {
				if (store == null || typeof store.subscribe !== 'function' || railListStops.has(store)) continue
				const stop = store.subscribe(() => { drawRailList() })
				if (typeof stop === 'function') railListStops.set(store, stop)
			}
			window.addEventListener('resize', paintRailList)
		}

		/**
		 * Take the two stores the directory reads. Both are peer plugins' —
		 * Sessions and the Workspace registry that carries the archive set — so
		 * they arrive through `inject` rather than being read eagerly.
		 * @param ctx - client root context.
		 */
		function installRailList(ctx) {
			ctx.inject(['sessions', 'workspaces'], (scoped) => {
				const store = scoped.get('sessions')?.list
				const archive = scoped.get('workspaces')?.list
				if (store == null || typeof store.subscribe !== 'function' || typeof store.getSnapshot !== 'function') return
				railListStore = store
				railListArchive = typeof archive?.subscribe === 'function' ? archive : null
				// The list is drawn by the rail's pass, and this store is handed over
				// after the pass the mount already made. An app that starts with the
				// column collapsed and every knob already holding the value the host
				// serves gets no second pass from anywhere — a projection that moves
				// nothing is not a change, and the frame's own attributes are still —
				// so a boot into the rail drew a column of icons with no directory in
				// it until the reader expanded and collapsed again. Asking here is the
				// same idempotent pass those two ask for, and it costs a comparison
				// when the rail is already drawn.
				watchRailList(railStage === RAIL_MINI)
				scoped.effect(() => () => {
					watchRailList(false)
					window.removeEventListener('resize', paintRailList)
					railListStore = null
					railListArchive = null
					railList?.remove()
					railList = null
					railTiles = []
					railCard?.remove()
					railCard = null
					railCardLines = {}
					railListRevealed = ''
					railListCurrent = ''
					railListShape = ''
				}, 'purifier: rail directory')
			})
		}

		/**
		 * Take the two things the directory cannot answer for itself: which
		 * Session is open, and how a tile opens one. Both belong to the Workspace
		 * service, which is what the shell's own rows call, so a tile navigates
		 * exactly the way a list row does. It is a second injection rather than a
		 * clause of the first: a directory that cannot open anything is still a
		 * directory, and waiting for both services would leave the rail empty if
		 * the browser's own ever went missing.
		 * @param ctx - client root context.
		 */
		function installRailLanguage(ctx) {
			ctx.inject(['locale'], (scoped) => {
				railLocale = scoped.get('locale') ?? null
				scoped.effect(() => () => { railLocale = null }, 'purifier: rail directory locale')
			})
		}

		function installRailOpen(ctx) {
			ctx.inject(['uiWorkspace'], (scoped) => {
				const workspace = scoped.get('uiWorkspace')
				if (workspace == null) return
				const selection = workspace.selection
				if (selection != null && typeof selection.subscribe === 'function') railListSelection = selection
				if (typeof workspace.openSession === 'function') {
					railOpen = (id) => {
						try {
							workspace.openSession(id)
						} catch (error) {
							console.warn('purifier: the rail could not open a Session', error)
						}
					}
				}
				// Which Session is open is part of which rows the directory draws — a
				// blank one is a row only while it is the reader's — so the list is
				// asked for again once the selection is in hand, for the same reason
				// the store above asks: both arrive after the mount's own pass.
				watchRailList(railStage === RAIL_MINI)
				scoped.effect(() => () => {
					railListSelection = null
					railOpen = null
				}, 'purifier: rail directory navigation')
			})
		}
		/* --------------------------------------------------------- the view rail */

		/**
		 * Where the Session's view switcher stands, which is the one thing about the
		 * rail the stylesheet cannot decide: CSS carries every variant, and this
		 * attribute is what chooses between them. The shell keeps the tabs in a
		 * second row of the conversation header; the rail stands them on their end
		 * at either edge of the column instead, and the stop that names the shell's
		 * own head writes no attribute at all — so the head the shell draws is what
		 * is left when nothing matches, which is also what an unmount leaves
		 * behind.
		 */
		const VIEW_RAIL_ATTRIBUTE = 'data-purifier-view-rail'
		/** The stage each stop writes, in the order the knob declares them. */
		const VIEW_RAILS = ['head', 'left', 'right']

		/**
		 * The stage the knob asks for. The host clamps what it persists, but this is
		 * a number that arrives through the settings projection, so it is clamped
		 * again here: an unknown stop falls back to the shipped one rather than
		 * leaving the sheet without a stage to match.
		 * @returns 'head', 'left' or 'right'.
		 */
		function viewRailStage() {
			const [min, max] = BOUNDS.viewRail
			const at = Math.round(Math.min(max, Math.max(min, TUNING.viewRail)))
			return VIEW_RAILS[at] ?? VIEW_RAILS[1]
		}

		/**
		 * Write the stage, or take it back for the shell's own head. Idempotent:
		 * the mutation observer the sidebar rail keeps does not watch the document
		 * element, and a knob that has not moved writes the same value.
		 */
		function paintViewRail() {
			const stage = viewRailStage()
			if (stage === VIEW_RAILS[0]) document.documentElement.removeAttribute(VIEW_RAIL_ATTRIBUTE)
			else document.documentElement.setAttribute(VIEW_RAIL_ATTRIBUTE, stage)
		}

		/**
		 * Stand the rail up, or hand the head back to the shell. There is no
		 * listener here: the sheet does the work, and this effect owns the one
		 * attribute that tells it which way.
		 * @param ctx - client root context.
		 * @returns disposer dropping the watch and the attribute.
		 */
		function installViewRail(ctx) {
			if (typeof document === 'undefined' || document.body == null) return () => {}
			paintViewRail()
			watchTuning(ctx, paintViewRail)
			return () => { document.documentElement?.removeAttribute?.(VIEW_RAIL_ATTRIBUTE) }
		}

		feature({
			id: 'view-rail',
			effects: [{ label: 'purifier: view rail', build: installViewRail }],
		})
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


		/* --------------------------------------------- the running group's row */

		/**
		 * A Workspace group with live work inside says so on its own row.
		 *
		 * The light the stylesheet draws on a running Session hangs off that row's
		 * ongoing dot, and a folded group renders none of its rows: fold one and
		 * the glow, the orb and the dot leave the document with it, leaving the
		 * group's own row as the only thing on screen that could answer "is it
		 * still going?". That is where the answer goes — one mark on that row, and
		 * `130-group-run.css` lights the glyph inside it.
		 *
		 * The document cannot answer the question either, for the same reason, so
		 * the state comes from the two snapshots the workspace browser itself
		 * derives its rows from: the Session list (`ctx.sessions.list`, where a
		 * Session is running or has a running subagent) and the Workspace registry
		 * (`ctx.workspaces.list`, which accounts Sessions to groups). A Session no
		 * Workspace accounts for is the shell's ungrouped bucket, whose key is the
		 * empty string.
		 *
		 * The tree is the one thing read from the document: which group nests in
		 * which is the shell's own grouping mode, visible only as rendered markup,
		 * and a group whose own child is folded renders no child section at all —
		 * so the relation is remembered from the last time it was on screen. A
		 * Workspace dragged under another Workspace is re-read when it renders.
		 */
		/** The row a Workspace group is named by: the one the shell keys `workspace:`. */
		const GROUP_ROW = "[class*='_projectRow']"
		/** The section one group's row heads; the shell nests one inside another. */
		const GROUP_SECTION = "[class*='_groupSection']"
		/** The mark this pass writes on a group row with live work under it. */
		const GROUP_MARK = 'data-purifier-running'
		/** The prefix a group's row key is spelled with; a Session row spells `session:`. */
		const GROUP_KEY = 'workspace:'
		/** The ungrouped bucket's key, which is the shell's own `UNGROUPED_KEY`. */
		const GROUP_UNGROUPED = ''
		/** The column that renders the rows; the only place a group row mounts. */
		const GROUP_COLUMN = "[class*='_sidebarCol']"

		/**
		 * The group key a row names, or null for a row that names none.
		 * @param row - an element carrying a row key.
		 * @returns the key, which is the empty string for the ungrouped bucket.
		 */
		function groupKey(row) {
			const at = row.getAttribute('data-row-key')
			return typeof at === 'string' && at.startsWith(GROUP_KEY) ? at.slice(GROUP_KEY.length) : null
		}

		/**
		 * The row a group section heads. The shell renders the row as the section's
		 * first child, and it is the element the mark lands on and is read from.
		 * @param section - a group section, or null where there is none.
		 * @returns the row, or null when the section is not one or has not rendered.
		 */
		function sectionRow(section) {
			if (section === null || section === undefined) return null
			const first = (section.children ?? [])[0]
			return first !== undefined && groupKey(first) !== null ? first : null
		}

		/**
		 * The group keys with live work inside, out of the shell's own snapshots.
		 *
		 * "Live" is the ongoing dot's own pair — the Session is running, or one of
		 * its subagents is while the Session itself sits between turns — with one
		 * deliberate difference: a pending interaction outranks that dot, and this
		 * light is not outranked by it. A Session waiting on an approval is still
		 * working, and a folded group has no row left to say so.
		 * @param sessions - the Session service (`ctx.sessions`).
		 * @param workspaces - the Workspace service (`ctx.workspaces`).
		 * @returns the group keys, before the tree above them is walked.
		 */
		function groupSeeds(sessions, workspaces) {
			const list = sessions.list.getSnapshot()
			/** Whether one Session is doing anything the ongoing dot is drawn for. */
			const live = (id) => {
				// The snapshot is the shell's, and the two maps read here are read the
				// way the rail reads its own: a shell that renamed or dropped one of
				// them would otherwise take the whole apply down with it — this runs
				// inside the injection that mounts the row — rather than one light. A
				// map that is not there says what a Session that is not there says:
				// nothing about it is running.
				const summary = list.byId?.[id]
				if (summary === undefined) return false
				if (summary.running === true) return true
				const catalog = list.projectionsBySession?.[id]?.values?.subagentCatalog ?? []
				return catalog.some(child => list.byId?.[child.id]?.running === true)
			}
			const seeds = new Set()
			const accounted = new Set()
			for (const workspace of workspaces.list.getSnapshot().items) {
				for (const id of workspace.sessionIds) {
					accounted.add(id)
					if (live(id)) seeds.add(`${workspace.workspaceId}`)
				}
			}
			for (const id of list.ids) {
				if (accounted.has(id) || !live(id)) continue
				seeds.add(GROUP_UNGROUPED)
				break
			}
			return seeds
		}

		/** The group keys the snapshots last named. */
		let groupSeedsAt = new Set()
		/** Group key to the group it was last seen nested in. */
		const groupParents = new Map()
		/** The frame one pass waits for; a burst of changes costs a single pass. */
		let groupFrame = 0

		/** Ask for one pass on the next frame. */
		function wakeGroups() {
			if (groupFrame !== 0) return
			groupFrame = requestAnimationFrame(() => {
				groupFrame = 0
				paintGroups()
			})
		}

		/**
		 * Write the mark on every group row on screen: a row is lit when its own
		 * group, or any group nested under it, holds live work. Idempotent — it
		 * writes only what differs — so the watcher that calls it never sees its
		 * own writes, and it reads no layout at all.
		 */
		function paintGroups() {
			const rows = [...document.querySelectorAll(GROUP_ROW)]
			for (const row of rows) {
				const key = groupKey(row)
				if (key === null) continue
				// The section's parent is the wrapper the shell nests child groups
				// in, or the list itself; the nearest section above that is the
				// group this one stands under, which is the whole of the tree.
				const outer = row.parentElement?.parentElement?.closest?.(GROUP_SECTION) ?? null
				const parent = sectionRow(outer)
				const parentKey = parent === null ? null : groupKey(parent)
				if (parentKey !== null && parentKey !== key) groupParents.set(key, parentKey)
			}
			const hot = new Set()
			for (const seed of groupSeedsAt) {
				for (let key = seed; key !== undefined && !hot.has(key); key = groupParents.get(key)) hot.add(key)
			}
			for (const row of rows) {
				const key = groupKey(row)
				if (key === null) continue
				const lit = hot.has(key)
				if (lit === row.hasAttribute(GROUP_MARK)) continue
				if (lit) row.setAttribute(GROUP_MARK, '')
				else row.removeAttribute(GROUP_MARK)
			}
		}

		/**
		 * Follow the group rows, and the two snapshots behind them.
		 *
		 * The document is watched only where the rows are — the sidebar column —
		 * so a conversation streaming a message schedules no pass at all; the
		 * column is not rendered on a cold boot, so the body is watched only until
		 * it is. The snapshots are subscribed rather than polled, which is what
		 * makes a task that ends inside a folded group turn its group's light off:
		 * the rows that would have said so are not in the document to be seen.
		 * @param ctx - client root context.
		 * @returns disposer dropping both watchers, the pending frame and the marks.
		 */
		function installGroupRun(ctx) {
			if (typeof document === 'undefined' || document.body == null) return () => {}
			let columnWatch = null
			let bootWatch = null
			const watchColumn = (column) => {
				columnWatch?.disconnect()
				columnWatch = null
				if (typeof MutationObserver !== 'function' || column === null) return
				columnWatch = new MutationObserver(() => { wakeGroups() })
				columnWatch.observe(column, { childList: true, subtree: true })
			}
			const findColumn = () => {
				const column = document.querySelector(GROUP_COLUMN)
				if (column === null) return false
				bootWatch?.disconnect()
				bootWatch = null
				watchColumn(column)
				wakeGroups()
				return true
			}
			if (!findColumn() && typeof MutationObserver === 'function') {
				bootWatch = new MutationObserver(() => { findColumn() })
				bootWatch.observe(document.body, { childList: true, subtree: true })
			}
			// The two services may mount after this row does, so they are waited
			// for rather than read: until they answer, no group is lit, and the
			// first snapshot to arrive lights the screen as it stands.
			ctx.inject(['sessions', 'workspaces'], (scoped) => {
				const sessions = scoped.get('sessions')
				const workspaces = scoped.get('workspaces')
				if (sessions?.list == null || workspaces?.list == null) return
				scoped.effect(() => {
					const pull = () => {
						groupSeedsAt = groupSeeds(sessions, workspaces)
						wakeGroups()
					}
					const stops = [sessions.list.subscribe(pull), workspaces.list.subscribe(pull)]
					pull()
					return () => { for (const stop of stops) stop() }
				}, 'purifier: group snapshots')
			})
			return () => {
				bootWatch?.disconnect()
				columnWatch?.disconnect()
				bootWatch = null
				columnWatch = null
				if (groupFrame !== 0) cancelAnimationFrame(groupFrame)
				groupFrame = 0
				groupSeedsAt = new Set()
				groupParents.clear()
				for (const row of document.querySelectorAll(GROUP_ROW)) row.removeAttribute(GROUP_MARK)
			}
		}

		feature({
			id: 'group-run',
			effects: [{ label: 'purifier: running groups', build: installGroupRun }],
		})

		/* ------------------------------------------------------------ the notices */

		/**
		 * A Session that needs the reader says so outside the window.
		 *
		 * Everything this bundle draws about running work — the row's light, the
		 * group's glyph, the rail's tile — is drawn on the page, and a page is only
		 * read while it is in front. The moment that matters most is the one where
		 * it is not: a task handed to the agent is a task the reader walked away
		 * from, and an agent that stops on an approval or a question is waiting on
		 * someone who is not looking. So two transitions raise a system
		 * notification while the window is not the one in front — a Session that
		 * stops running, and a Session that starts waiting on the reader — and a
		 * click on it brings the window back to that Session.
		 *
		 * The state is the shell's own: `uiSession.sessionStatus`, the same map its
		 * sidebar draws the running dot, the pending badge and the unread mark from.
		 * Nothing here decides what "running" or "waiting" means. Only top-level
		 * Sessions speak — the ids the Session list names — because a subagent or
		 * one of the engine's workers finishing is a step of the task, not the end
		 * of it, and a run that fans out to eight workers is one notice, not nine.
		 *
		 * The first snapshot is a baseline rather than news: a page that opens onto
		 * a Session already waiting for an approval has its reader looking at it.
		 */

		/** The tag a notice carries, per Session, so a newer one replaces the last. */
		const NOTIFY_TAG = 'dsh-purifier'

		/**
		 * The notices, as one record. `seen` is null until the first snapshot has
		 * been read, which is what makes that snapshot a baseline.
		 */
		const notice = {
			/** The Session list, for names and for which Sessions are top-level. */
			sessions: null,
			/** The shell's workspace face: the navigation a click takes. */
			workspace: null,
			/** What each top-level Session was last seen doing, by id. */
			seen: null,
			/** The notices on screen, by Session id, so the window coming back can take them down. */
			shown: new Map(),
		}

		/**
		 * Whether the reader is somewhere else: the page is hidden, or the window
		 * holding it is not the one with the focus. A reader looking at another
		 * Session in this same window is not away — the shell's own unread mark is
		 * on the row beside them, and a notice on top of it would be noise.
		 * @returns whether a notice would reach someone who cannot see the page.
		 */
		function noticeAway() {
			if (document.visibilityState === 'hidden') return true
			return typeof document.hasFocus === 'function' && document.hasFocus() === false
		}

		/**
		 * What a notice says, in the shell's language. The kinds are the pending
		 * interaction domains the shell itself registers — an approval, a question,
		 * a plan put up for review — plus the one this record adds: a Session that
		 * stopped running. A domain this build does not know still gets a sentence.
		 * @param kind - the interaction's kind, or `finished`.
		 * @param interaction - the pending interaction, when there is one.
		 * @returns the notice's body.
		 */
		function noticeBody(kind, interaction) {
			const tool = typeof interaction?.toolName === 'string' && interaction.toolName !== '' ? interaction.toolName : ''
			if (FORM_LANGUAGE === 'zh') {
				if (kind === 'finished') return '已完成，轮到你了'
				if (kind === 'approval') return tool === '' ? '等待你的审批' : `等待你审批 ${tool}`
				if (kind === 'question') return '有个问题在等你回答'
				if (kind === 'plan-review') return '有份计划在等你审阅'
				return '在等你处理'
			}
			if (kind === 'finished') return 'Finished — your turn'
			if (kind === 'approval') return tool === '' ? 'Waiting for your approval' : `Waiting for you to approve ${tool}`
			if (kind === 'question') return 'Has a question for you'
			if (kind === 'plan-review') return 'Has a plan for you to review'
			return 'Waiting for you'
		}

		/**
		 * The name a notice is titled with: the Session's own label in the list,
		 * which is what the reader will look for when the window comes back.
		 * @param id - the Session.
		 * @returns the title.
		 */
		function noticeTitle(id) {
			const row = notice.sessions?.list?.getSnapshot?.()?.byId?.[id]
			const label = typeof row?.displayTitle === 'string' ? row.displayTitle.trim() : ''
			if (label !== '') return label
			return FORM_LANGUAGE === 'zh' ? '会话' : 'Session'
		}

		/**
		 * Take every notice this page raised off the screen. They were for a
		 * reader who was away; one who is back reads the page instead.
		 */
		function noticeClear() {
			for (const shown of notice.shown.values()) {
				try {
					shown.close?.()
				} catch {
					// A notice the platform already took down has nothing to close.
				}
			}
			notice.shown.clear()
		}

		/**
		 * Raise one notice, if the reader is away and the switch is on.
		 *
		 * The platform asks for permission once; a page whose permission is still
		 * undecided asks then, and a refusal is final — nothing here asks twice or
		 * falls back to anything louder. A click brings the window forward and opens
		 * the Session through the shell's own navigation, the call a row makes.
		 * @param id - the Session the notice is about.
		 * @param kind - the interaction's kind, or `finished`.
		 * @param interaction - the pending interaction, when there is one.
		 */
		function noticeRaise(id, kind, interaction) {
			if (TUNING.notifyEnabled !== 1) return
			if (!noticeAway()) return
			const Notice = window.Notification
			if (typeof Notice !== 'function') return
			const post = () => {
				let shown = null
				try {
					shown = new Notice(noticeTitle(id), { body: noticeBody(kind, interaction), tag: `${NOTIFY_TAG}:${id}` })
				} catch (error) {
					// A platform that will not construct a notice — an insecure page, a
					// worker-only API — is a platform without notices, not a failure.
					console.warn('purifier: a notice could not be raised', error)
					return
				}
				notice.shown.set(id, shown)
				shown.onclick = () => {
					try {
						window.focus?.()
					} catch {
						// Focus is the platform's to grant; the navigation still runs.
					}
					try {
						notice.workspace?.openSession?.(id)
					} catch (error) {
						console.warn('purifier: a notice could not open its Session', error)
					}
					shown.close?.()
					if (notice.shown.get(id) === shown) notice.shown.delete(id)
				}
				shown.onclose = () => {
					if (notice.shown.get(id) === shown) notice.shown.delete(id)
				}
			}
			if (Notice.permission === 'granted') {
				post()
				return
			}
			if (Notice.permission !== 'default' || typeof Notice.requestPermission !== 'function') return
			Promise.resolve(Notice.requestPermission()).then((answer) => {
				if (answer === 'granted') post()
			}, () => {})
		}

		/**
		 * Read the shell's Session status and raise what changed.
		 *
		 * A waiting interaction outranks a finished turn, because it is what the
		 * reader has to act on: a Session that stops running *because* it is waiting
		 * on an approval is a Session waiting on an approval. An interaction is news
		 * once — the next one in the same Session is a new object and news again,
		 * which is what a run of approvals is.
		 * @param status - the shell's Session status store.
		 */
		function noticeRead(status) {
			const snapshot = status?.getSnapshot?.()
			const list = notice.sessions?.list?.getSnapshot?.()
			if (!(snapshot instanceof Map) || list === null || list === undefined) return
			const top = new Set(Array.isArray(list.ids) ? list.ids : [])
			const next = new Map()
			for (const [id, entry] of snapshot) {
				if (!top.has(id) || list.byId?.[id]?.origin === 'subagent') continue
				next.set(id, { running: entry?.running === true, pending: entry?.pendingInteraction ?? null })
			}
			const before = notice.seen
			notice.seen = next
			if (before === null) return
			for (const [id, now] of next) {
				const was = before.get(id)
				if (now.pending !== null) {
					if (was === undefined || was.pending !== now.pending) noticeRaise(id, typeof now.pending.kind === 'string' ? now.pending.kind : '', now.pending)
					continue
				}
				if (was !== undefined && was.running && !now.running) noticeRaise(id, 'finished', null)
			}
		}

		/**
		 * Follow the shell's Session status for as long as the bundle is mounted.
		 * The three services are peers that may mount after this bundle does, so
		 * the watch starts when they arrive; until then there is nothing to read
		 * and nothing to say.
		 * @param ctx - client root context.
		 * @returns the disposer dropping the window watch and every notice raised.
		 */
		function installNotices(ctx) {
			if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}
			const onBack = () => { noticeClear() }
			window.addEventListener('focus', onBack)
			ctx.inject(['uiSession', 'sessions', 'uiWorkspace'], (scoped) => {
				const status = scoped.get('uiSession')?.sessionStatus
				notice.sessions = scoped.get('sessions') ?? null
				notice.workspace = scoped.get('uiWorkspace') ?? null
				if (status === null || status === undefined || typeof status.subscribe !== 'function') return
				scoped.effect(() => {
					notice.seen = null
					noticeRead(status)
					const stop = status.subscribe(() => { noticeRead(status) })
					return () => {
						stop()
						notice.seen = null
						notice.sessions = null
						notice.workspace = null
					}
				}, 'purifier: session notices')
			})
			return () => {
				window.removeEventListener('focus', onBack)
				noticeClear()
			}
		}

		feature({
			id: 'notices',
			effects: [{ label: 'purifier: notices', build: installNotices }],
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
		/**
		 * The conversation's own region, which is the one hook that says "this is
		 * the output". `data-conversation-region` is also written on the composer's
		 * seat inside that region, so the chat value is named rather than the
		 * attribute: reading it as a whole would make the composer's own controls
		 * feel like part of the answer.
		 */
		const VIM_CHAT = '[data-conversation-region="chat"]'
		/**
		 * One rendered block of that output: the flow items the shell's reader
		 * measures itself with — a prompt, an answer, a run of tool calls. These
		 * carry no tabindex, so they are not stops the browser would hand a pointer
		 * to; they are stops because the output is what the layer is for. The rule
		 * is deliberately the published hook rather than "any text in the column",
		 * so a message's own buttons stay controls and never become message stops.
		 */
		const VIM_CONTENT = '[data-chat-flow-key]'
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
		/** How much of a stop's text a name or a yank carries. */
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
			if (host === null || host === undefined || typeof host.insertBefore !== 'function') return () => {}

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
			// Ahead of the app root rather than at the end of the body. The desktop
			// shell gives `#root` the window's draggable regions and marks every
			// other child of the body `no-drag`, and Chromium composites those
			// rectangles in document order — the last one over a point decides
			// whether it drags. Appended, this layer covers the whole window and is
			// the last word over every one of them, so the window stops moving from
			// its own title bar; ahead of the root, each region the shell draws
			// after it wins the overlap. Nothing moves on screen: the layer is
			// fixed with its own z-index, so where it paints is not where it stands.
			host.insertBefore(layer, host.firstChild ?? null)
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
			/**
			 * What the cursor walks: `'content'` is the conversation's own output,
			 * `'control'` is every stop the shell answers a pointer with. Content is
			 * the default — the layer exists to read the answer without the pointer —
			 * and a page holding no output at all falls back to the controls rather
			 * than leaving the keyboard with nowhere to go.
			 */
			let focus = 'content'
			/** Set by any DOM change; the next move re-reads the page. */
			let stale = true
			/** The count prefix being typed, as a string. */
			let count = ''
			/** The open prefix (`g` or `z`), or ''. */
			let pending = ''
			let pendingTimer = 0
			/** What a hint or command line has been given so far. */
			let typed = ''
			/** The hint session's stops, each with its label, and what a pick does. */
			let hintTargets = []
			let hintDescend = false
			/** Command history, oldest first, and where the line editor is in it. */
			const history = []
			let historyAt = 0
			/** A note under the mode chip, and when it expires. */
			let note = ''
			let noteUntil = 0
			let noteTimer = 0
			/** Visual mode's anchor, as an index into `stops`. */
			let anchor = 0
			/**
			 * Whether NORMAL has been opened on the output yet. The reading list is
			 * entered once, when the layer first reads the page; after that a jump or
			 * a column move is the user's own decision and is never undone by the
			 * next rebuild.
			 */
			let seeded = false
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
			 * The stop's box, column and kind, read once and kept: a move re-reads
			 * the page only after the document changed, so a run of `j` measures it
			 * once. `content` is what separates the conversation's output from every
			 * control the shell wraps it in, which is the split `j` walks.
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
				const content = el.matches?.(VIM_CONTENT) === true && el.closest(VIM_CHAT) !== null
				return { el, rect: el.getBoundingClientRect(), pane, content, name: null }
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
			 *
			 * The output anchors are read apart from the focusable controls and the
			 * two runs are merged into document order. They are not one query
			 * because they are not one budget: the controls come first in the shell's
			 * markup, and a long conversation would spend the whole stop allowance
			 * before the first message anchor was ever looked at.
			 * @returns the stops, in document order.
			 */
			const readStops = () => {
				const root = scope ?? document.body
				if (root === null || root === undefined || typeof root.querySelectorAll !== 'function') return []
				const controls = root.querySelectorAll(VIM_STOPS)
				const content = root.querySelectorAll(VIM_CONTENT)
				const known = new Set(controls)
				for (const el of content) known.add(el)
				const merged = new Set([...controls, ...content])
				const ordered = [...merged].sort((one, other) => {
					if (one === other) return 0
					const order = one.compareDocumentPosition(other)
					if ((order & 4) !== 0) return -1
					if ((order & 2) !== 0) return 1
					return 0
				})
				const out = []
				for (const el of ordered) {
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
				// The reading list is where NORMAL opens — the first time and only the
				// first time. Settling on every rebuild would undo the jump the reader
				// just made: `[` lands in the sidebar, and the next rebuild would put
				// the cursor back on the first message.
				if (!seeded) {
					seeded = true
					settle()
				}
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

			/** Whether this level holds any of the conversation's output at all. */
			const hasContent = () => stops.some((stop) => stop.content === true)

			/**
			 * What the cursor is actually reading. Content mode is the split the
			 * layer is for: `j` walks messages, and a message's buttons, the
			 * composer, the sidebar and the right pane are not messages. Wanted only
			 * while there is output to walk, so a blank session, a file list or a
			 * settings page keeps the ordinary stop list instead of an empty one.
			 * @returns 'content' or 'control'.
			 */
			const kind = () => (focus === 'content' && hasContent()) ? 'content' : 'control'

			/**
			 * The stops the cursor may stand on, in document order. Indices are
			 * indices into `stops` either way, so a jump, a mark and the jump list
			 * keep their meaning when the list changes underneath them.
			 * @returns the walkable stops.
			 */
			const list = () => {
				if (kind() === 'control') return stops.map((_, at) => at)
				const out = []
				for (let i = 0; i < stops.length; i++) if (stops[i].content === true) out.push(i)
				return out
			}

			/**
			 * Put the cursor on the stop nearest where it already was, once the list
			 * it walks has changed. A change of kind leaves the cursor on the message
			 * it was reading — or on the control it was pressing — rather than at the
			 * top of the other list.
			 */
			const settle = () => {
				const at = list()
				if (at.length === 0) return
				if (at.includes(index)) return
				let best = at[0]
				for (const candidate of at) {
					if (Math.abs(candidate - index) < Math.abs(best - index)) best = candidate
				}
				index = best
			}

			/** Choose what the cursor walks, and bring the cursor with it. */
			const setFocus = (next) => {
				focus = next
				settle()
				reveal()
			}

			/** Where the cursor is, or undefined on an empty level. */
			const here = () => stops[index]

			/**
			 * Walk `delta` stops of the kind the cursor is reading, staying inside
			 * the pane the cursor is in while that pane still has somewhere to go. A
			 * sidebar of forty sessions should not hand the cursor to the
			 * conversation halfway down it, and an answer should not hand it to the
			 * composer's buttons.
			 * @param delta - how many stops to move, signed.
			 * @param want - the kind to walk, when the key names one.
			 */
			const moveStops = (delta, want) => {
				if (want !== undefined && want !== kind()) setFocus(want)
				refresh()
				// The column the cursor is already standing in comes first, and before
				// the settle below: a cursor in the sidebar is in the sidebar, and `j`
				// there means the next control, not the next message next door.
				const column = here()?.pane ?? -1
				let at = list()
				let seat = at.indexOf(index)
				if (seat < 0 && column >= 0) {
					at = stops.map((stop, slot) => (stop.pane === column ? slot : -1)).filter((slot) => slot >= 0)
					seat = at.indexOf(index)
				}
				if (seat < 0) { settle(); seat = at.indexOf(index) }
				if (seat < 0) seat = 0
				if (at.length === 0) { flash('nothing to move over'); return }
				const step = delta < 0 ? -1 : 1
				for (let n = 0; n < Math.abs(delta); n++) {
					const pane = stops[at[seat]].pane
					let next = seat + step
					if (pane >= 0) {
						while (next >= 0 && next < at.length && stops[at[next]].pane !== pane) next += step
					}
					if (next < 0 || next >= at.length) {
						// The pane ran out: carry on into the next one rather than
						// refusing to move, which is what document order gives.
						next = seat + step
						if (next < 0 || next >= at.length) break
					}
					seat = next
				}
				index = at[seat]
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
				const walk = list()
				if (walk.length === 0) { flash('nothing to move over'); return }
				const next = Math.max(walk[0], Math.min(walk[walk.length - 1], at))
				if (remember && next !== index) pushJump()
				index = next
				reveal()
			}

			/** The first or last stop of the kind the cursor is reading. */
			const goToEnd = (where) => {
				refresh()
				const walk = list()
				if (walk.length === 0) { flash('nothing to move over'); return }
				goTo(where === 'first' ? walk[0] : walk[walk.length - 1], true)
			}

			/**
			 * Where the cursor stands in the list it walks, one-based, and how long
			 * that list is. Asking for another stop gives its place in the same list —
			 * the pane-local commands read that — and a stop the list does not hold,
			 * a column the reading list never covered, counts against every stop the
			 * column has instead.
			 * @param at - the stop to place; the cursor's own by default.
			 * @returns the place, and the length it is a place in.
			 */
			const seatOf = (at = index) => {
				const walk = list()
				const seat = walk.indexOf(at)
				if (seat >= 0) return { at: seat + 1, of: walk.length }
				const pane = stops[at]?.pane ?? -1
				if (pane < 0) return { at: 1, of: walk.length }
				const column = stops.filter((stop) => stop.pane === pane)
				return { at: column.findIndex((stop) => stop === stops[at]) + 1, of: column.length }
			}

			/**
			 * Bring a stop into view, and keep the page still while doing it.
			 *
			 * The vertical move — and the inline move for a stop that fits — is the
			 * engine's. What the engine is not allowed to do is walk a port sideways
			 * for a stop it cannot show: Chromium's `inline: 'nearest'` on a message
			 * wider than the transcript (a wide table, a run of long code lines)
			 * scrolls the transcript to that stop's own start edge, and the whole
			 * column reads as having jumped left and stayed there. When the stop is
			 * wider than the port *and* its start edge was in view already there is
			 * no edge left to chase, so the port's inline position is put back. A
			 * stop that does fit keeps the engine's own answer, which is what brings
			 * a control inside a scrolled strip into view.
			 * @param el - the stop to reveal.
			 * @param block - the vertical alignment: 'nearest' for a step, 'center' for `zz`.
			 */
			const revealInto = (el, block) => {
				if (typeof el.scrollIntoView !== 'function') return
				const rect = el.getBoundingClientRect()
				const ports = []
				for (let node = el.parentElement; node !== null && node !== undefined; node = node.parentElement) {
					if (node.scrollWidth > node.clientWidth) {
						const box = node.getBoundingClientRect()
						ports.push({ node, left: node.scrollLeft, start: rect.left >= box.left })
					}
					if (node === document.scrollingElement || node === document.documentElement || node === document.body) break
				}
				el.scrollIntoView({ block, inline: 'nearest' })
				for (const port of ports) {
					if (!port.start || port.node.scrollLeft === port.left) continue
					if (rect.width <= port.node.clientWidth) continue
					port.node.scrollLeft = port.left
				}
			}

			/** Read every stop's box again: a port that scrolled moves all of them. */
			const remeasureStops = () => {
				for (const stop of stops) stop.rect = stop.el.getBoundingClientRect()
			}

			/** Bring the cursor's stop into view, then repaint. */
			const reveal = () => {
				const stop = here()
				if (stop === undefined) { paint(); return }
				const before = stop.el.getBoundingClientRect()
				revealInto(stop.el, 'nearest')
				const after = stop.el.getBoundingClientRect()
				// The boxes were measured when the level was read, and the reveal has just
				// moved the port the stop stands in. Painted from the old boxes, the cursor
				// and the marks of a visual selection stand on whatever rows now occupy
				// those places: walking a list that scrolls under it — the rail's Session
				// directory, a strip one row tall — draws the cursor one control away from
				// the one the status line names, and it only lands again once the list
				// stops moving. So a reveal that moved anything has the boxes read again,
				// while the usual reveal — already in view — costs two reads and no loop.
				if (after.top !== before.top || after.left !== before.left) remeasureStops()
				else stop.rect = after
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
			 * The indices are listed rather than only bracketed, because the span
			 * between the first and the last is not the screen: the stops a column has
			 * scrolled past lie between them, and they are the ones nobody can see.
			 * @returns the visible indices and their ends, or null when none is.
			 */
			const visibleRange = () => {
				refresh()
				const bottom = window.innerHeight
				const shown = []
				for (let i = 0; i < stops.length; i++) {
					const rect = stops[i].rect
					if (rect.top > bottom || rect.top + rect.height < 0) continue
					shown.push(i)
				}
				return shown.length === 0 ? null : { from: shown[0], to: shown[shown.length - 1], shown }
			}

			/**
			 * Land on one edge of the screen, or its middle.
			 *
			 * The middle is the middle of what is *on* the screen, not of the span
			 * between its ends: a conversation scrolled a hundred messages past, with
			 * the session list still at the top, has a span whose middle index is a
			 * message that went by long ago — `M` would scroll the reader back to a
			 * stop they could not see and call it the middle of the screen.
			 * @param where - 'first', 'middle' or 'last'.
			 */
			const goToVisible = (where) => {
				const range = visibleRange()
				if (range === null) { flash('nothing on screen'); return }
				const at = where === 'first' ? range.from
					: where === 'last' ? range.to
						: range.shown[Math.floor(range.shown.length / 2)]
				goTo(at, true)
			}

			/** Put the cursor's stop in the middle of the window, as `zz` does. */
			const centreStop = () => {
				refresh()
				const stop = here()
				if (stop === undefined) return
				revealInto(stop.el, 'center')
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
				settle()
				reveal()
			}

			/**
			 * Walk to one stop without crossing a column on the way, which is what a
			 * column jump means: the cursor lands on the first stop of that column the
			 * walk can reach, not on it while stepping over the controls in between.
			 * @param at - the stop to land on, as a slot in `stops`.
			 * @param remember - whether the jump belongs in the jump list.
			 */
			const walkTo = (at, remember) => {
				refresh()
				if (at < 0 || at >= stops.length) { flash('nothing to move over'); return }
				const pane = stops[at].pane
				let next = at
				if (pane >= 0) {
					// The first stop of that column the walk can reach at or after it.
					// A column the reading list does not cover — the sidebar holds
					// sessions, not answers — has no such seat, and the column the
					// caller named is the fallback: the jump is what reaches it.
					next = -1
					const walk = list()
					for (const seat of walk) {
						if (stops[seat].pane !== pane) continue
						if (seat >= at) { next = seat; break }
					}
					if (next < 0) next = at
				}
				if (remember && next !== index) pushJump()
				index = next
				reveal()
			}

			/**
			 * The nearest stop of a column the cursor may walk to, and the one the
			 * column commands take. Reading finds the column's own output — `gm` lands
			 * on the first message, which is what a reader who says "the conversation"
			 * means, and `0` on the first message of the one they are in — while a
			 * column with no output at all is still somewhere to go: the sidebar is the
			 * sidebar, messages or no messages, and the walk there is its own controls.
			 * @param pane - the column's index in VIM_PANES.
			 * @param fromEnd - whether to land on the column's last stop instead.
			 * @returns an index into `stops`, or -1.
			 */
			const paneSeat = (pane, fromEnd = false) => {
				const walk = list()
				for (let n = fromEnd ? walk.length - 1 : 0; fromEnd ? n >= 0 : n < walk.length; n += fromEnd ? -1 : 1) {
					if (stops[walk[n]].pane === pane) return walk[n]
				}
				for (let n = fromEnd ? stops.length - 1 : 0; fromEnd ? n >= 0 : n < stops.length; n += fromEnd ? -1 : 1) {
					if (stops[n].pane === pane) return n
				}
				return -1
			}

			/** Land on the first stop of one of the frame's columns. */
			const goToPane = (pane) => {
				refresh()
				const at = paneSeat(pane)
				if (at < 0) { flash(`nothing in pane ${pane + 1}`); return }
				walkTo(at, true)
			}

			/** `0`: the first stop the cursor's own column offers to the walk. */
			const goToPaneStart = () => {
				refresh()
				const pane = here()?.pane ?? 0
				const at = paneSeat(pane)
				if (at < 0) { flash('nothing here'); return }
				walkTo(at, true)
			}

			/** `$`: and the last. */
			const goToPaneEnd = () => {
				refresh()
				const pane = here()?.pane ?? 0
				const at = paneSeat(pane, true)
				if (at < 0) { flash('nothing here'); return }
				walkTo(at, true)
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
					const at = paneSeat(pane)
					if (at >= 0) { walkTo(at, true); return }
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
					focusWithoutScroll(el)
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
				focusWithoutScroll(el)
			}

			/**
			 * Put the caret in a field without letting the browser move the page
			 * to it. Revealing is `reveal()`'s job — it knows the ports and the
			 * inline axis, and it only runs when the cursor moves — while a focus
			 * the engine scrolls is a second, unasked-for move: the layer would
			 * draw its cursor on a stop that is on screen and scroll the column
			 * under it at the same time.
			 * @param el - the element to focus.
			 */
			const focusWithoutScroll = (el) => {
				if (typeof el.focus !== 'function') return
				try { el.focus({ preventScroll: true }) } catch { el.focus() }
			}

			/**
			 * Whether the composer is holding a command line — a draft whose first
			 * character is the `!` mark. The line belongs to the shell, and so does the
			 * key that runs it: the completion feature already stands aside for it, and
			 * Enter has to as well. A reader who types `!ls`, leaves INSERT to read the
			 * line back and presses the key the hint above it names would otherwise
			 * activate whatever stop the cursor happens to be on.
			 * @returns whether a command line is waiting in the composer.
			 */
			const commandLineWaiting = () => {
				const composer = pick([VIM_COMPOSER])
				const draft = composer === null ? '' : String(composer.textContent ?? '')
				return draft.trimStart().startsWith('!')
			}

			/** `i` and `a`: the composer, and the mode that types into it. */
			const insertAtComposer = () => {
				const composer = pick([VIM_COMPOSER])
				if (composer === null) { setMode('insert'); flash('no composer on screen'); return }
				focusWithoutScroll(composer)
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
				jumps.length = jumpAt < 0 ? 0 : Math.min(jumpAt, jumps.length)
				jumps.push({ scope, index })
				if (jumps.length > 100) jumps.shift()
				// The reader is about to land on a stop the list does not hold yet, so
				// the list's cursor stands one past its end until they leave it again.
				jumpAt = jumps.length
			}

			/**
			 * Walk the jump list. Stepping back lands where the list says; stepping
			 * forward returns from there, so both directions read the same record
			 * from opposite sides.
			 *
			 * A stop a jump landed on was never a record — the list holds the stop the
			 * reader left, not the one they arrived at — so leaving it is what puts it
			 * on the list. Without that, the first `ctrl-o` after a jump has nothing
			 * behind it to land on and only says "oldest jump", while the stop the
			 * reader actually came from stands one entry further along.
			 * @param direction - which way through the list.
			 */
			const stepJump = (direction) => {
				if (jumps.length === 0) { flash('no jumps yet'); return }
				if (direction < 0 && jumpAt >= jumps.length) {
					jumps.push({ scope, index })
					jumpAt = jumps.length - 1
				}
				const target = jumpAt + direction
				if (target < 0 || target >= jumps.length) { flash(direction < 0 ? 'oldest jump' : 'newest jump'); return }
				jumpAt = target
				const mark = jumps[target]
				scope = mark.scope
				stale = true
				refresh(true)
				index = Math.max(0, Math.min(stops.length - 1, mark.index))
				settle()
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
				hintTargets = order.map((stop, at) => ({ stop, el: stop.el, label: labels[at] }))
				hintDescend = descendInto
				typed = ''
				setMode('hint')
				paintHints()
			}

			/**
			 * Draw the labels that still match what has been typed, and say which they
			 * are. The drawing is its own move because a repaint has to be able to make
			 * it: the boxes the labels stand on are re-read by a scroll, and a label
			 * left at the old box names one control while standing over another — which
			 * is worse than no label, because the reader presses it.
			 * @returns the hints still on offer.
			 */
			const drawHints = () => {
				const left = hintTargets.filter((hint) => hint.label.startsWith(typed))
				// The labels were made from the level as it stood when the hints opened,
				// and a scroll since has read that level again — so the box a label stands
				// on is looked up by the element it names rather than read off the record
				// the label was made with. One map per draw, not one search per label.
				const boxes = new Map(stops.map((stop) => [stop.el, stop.rect]))
				for (let i = 0; i < left.length; i++) {
					const badge = poolAt(badges, badgePool, i, `${VIM_CLASS}-hint`)
					const rect = boxes.get(left[i].el) ?? left[i].stop.rect
					badge.textContent = left[i].label
					badge.style.display = ''
					badge.style.transform = `translate(${Math.round(rect.left)}px, ${Math.round(rect.top)}px)`
				}
				trimPool(badgePool, left.length)
				return left
			}

			/** Draw the labels, and act on the one key they leave. */
			const paintHints = () => {
				const left = drawHints()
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
				settle()
				pushJump()
				if (descendInto) descend()
				else activate()
				paint()
			}

			// There is deliberately no `/` search here. A stop is reached by name
			// through the hint labels (`f`), which lands on what is on screen in
			// one keystroke, where a query answers with a list of matches to walk
			// — and the layer wants one way to a stop, not two that disagree
			// about what "the next one" means.

			/* ------------------------------------------------------- the command */

			/** Open the `:` line. */
			const openLine = () => {
				typed = ''
				historyAt = history.length
				setMode('command')
				paint()
			}

			/** Run what the `:` line holds and put the line away. */
			const commitLine = () => {
				const line = typed
				typed = ''
				setMode('normal')
				if (line.trim() === '') return
				history.push(line)
				if (history.length > 50) history.shift()
				historyAt = history.length
				runCommand(line.trim())
			}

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
				if (own === 'top') { goToEnd('first'); return }
				if (own === 'bottom') { goToEnd('last'); return }
				if (own === 'yank') { yankConversation(); return }
				if (own === 'q') { dismiss(); return }
				if (own === 'stop') { stopTurn(); return }
				if (own === 'vim') {
					const wanted = argument.toLowerCase()
					const next = wanted === 'on' ? true : wanted === 'off' ? false : !live
					// Off is said before the layer stands down, not after: the note is
					// drawn by the same overlay the switch takes away, and `paint` hides
					// every box the moment `live` is false — so the message this command
					// was written to leave was one nobody could see. Said first, the line
					// stands for the note's own moment and the next repaint takes it,
					// which is how the layer says goodbye.
					if (!next) flash('vim off — the knob or a reload brings it back')
					live = next
					if (!live) {
						clearSequence()
						trimPool(badgePool, 0)
						trimPool(markPool, 0)
						helpBox.style.display = 'none'
						mode = 'normal'
						return
					}
					paint()
					flash('vim on')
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

			/** Dismiss what is on top: a menu or a dialog. */
			const dismiss = () => {
				const open = [...document.querySelectorAll(VIM_MODAL)].filter(reachable)
				const top = open[open.length - 1]
				if (top !== undefined && typeof top.dispatchEvent === 'function') {
					window.setTimeout(() => {
						top.dispatchEvent(new window.KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }))
					}, 0)
					return
				}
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

			/**
			 * Hand the keyboard back to the layer. INSERT is the only mode that
			 * types, and the field it typed into is the shell's, not this layer's:
			 * left focused, it keeps every key that arrives next — a control key is
			 * dropped by the browser, a character paints — while the cursor is drawn
			 * over the conversation, so the eye and the keyboard are in two places
			 * at once. The text stays; the selection it held does not, which is what
			 * vim does to a visual selection when it returns to NORMAL.
			 */
			const releaseField = () => {
				const active = document.activeElement
				if (active === null || active === undefined) return
				if (typeof active.closest !== 'function') return
				if (active.closest(VIM_EDITABLE) === null) return
				if (typeof active.blur === 'function') active.blur()
			}

			/** Take a mode, and undo whatever the last one had put on screen. */
			const setMode = (next) => {
				if (mode === next) return
				const previous = mode
				mode = next
				if (previous === 'insert') releaseField()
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

			/**
			 * With the controls in hand, what the status line adds to say so. The
			 * reading list is the default, so it goes unsaid; this is the one state
			 * the reader has to be told about, because `j` behaves differently in it
			 * and the shape it is walking looks the same on screen.
			 */
			const kindNote = () => (focus === 'control' && hasContent() ? ' · controls' : '')

			/**
			 * The stops in the reading list between two of them, controls included:
			 * what the marks cover and what a visual yank copies. It is the run the
			 * reader sees between the two ends rather than the two ends alone, so the
			 * buttons standing among the messages stay part of the selection.
			 * @param from - the earlier end, as a slot in `stops`.
			 * @param to - the later end.
			 * @returns the stops, in document order.
			 */
			const runBetween = (from, to) => {
				const walk = list()
				if (walk.length === 0) return []
				const first = walk[0]
				return stops.slice(first, walk[walk.length - 1] + 1)
					.filter((stop, at) => at + first >= from && at + first <= to)
			}

			/**
			 * Mark what visual mode has selected. One box per stop in the run, which
			 * is what the cursor and the status line were already counting.
			 */
			const paintMarks = () => {
				const cover = runBetween(Math.min(anchor, index), Math.max(anchor, index))
				for (let i = 0; i < cover.length; i++) {
					const mark = poolAt(marks, markPool, i, `${VIM_CLASS}-mark`)
					mark.style.display = ''
					place(mark, cover[i].rect)
				}
				trimPool(markPool, cover.length)
			}

			/** What the status line's second half says for the current mode. */
			const statusText = () => {
				if (note !== '' && Date.now() < noteUntil) return note
				if (mode === 'help') return 'j / k scroll · esc closes'
				if (mode === 'hint') return `${hintTargets.filter((hint) => hint.label.startsWith(typed)).length} stops`
				if (mode === 'command') return 'enter runs · tab completes'
				if (mode === 'insert') return 'esc returns to normal'
				const stop = here()
				if (stop === undefined) return ''
				const seat = seatOf()
				return `${seat.at}/${seat.of} · ${nameOf(stop).slice(0, 60)}${kindNote()}`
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
				if (mode === 'command') {
					lineBox.style.display = ''
					lineBox.textContent = `:${typed}`
				} else if (mode === 'hint') {
					lineBox.style.display = ''
					lineBox.textContent = typed
				} else {
					lineBox.style.display = 'none'
				}
				if (pending !== '' || count !== '') {
					detail.textContent = `${statusText()} · ${count}${pending === '' ? '' : keycap(pending)}`
				}
				// A selection is drawn rather than remembered: every repaint puts the marks
				// on the stops the range holds now, which is what makes `j` extend what the
				// reader sees and not only what the status line counts.
				if (mode === 'visual') paintMarks()
				// The labels are drawn from the same boxes the cursor is, and a scroll
				// re-reads them: a hint that did not come along would stand on the control
				// that moved into its place.
				if (mode === 'hint') drawHints()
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
				{ key: 'KeyJ', alt: 'ArrowDown', help: 'j', about: 'Next message', run: (n) => moveStops(n, 'content') },
				{ key: 'KeyK', alt: 'ArrowUp', help: 'k', about: 'Previous message', run: (n) => moveStops(-n, 'content') },
				{ key: 'KeyH', help: 'h', about: 'Out one level', run: () => ascend() },
				{ key: 'KeyL', help: 'l', about: 'Into the stop', run: () => descend() },
				{ key: 'KeyG', shift: true, help: 'G', about: 'Last stop of what is being read', run: () => goToEnd('last') },
				{ key: 'KeyH', shift: true, help: 'H', about: 'First stop on screen', run: () => goToVisible('first') },
				{ key: 'KeyM', help: 'M', about: 'Middle stop on screen', run: () => goToVisible('middle') },
				{ key: 'KeyL', shift: true, help: 'L', about: 'Last stop on screen', run: () => goToVisible('last') },
				{ key: 'Digit0', help: '0', about: 'First stop in the pane', run: () => goToPaneStart() },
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
				{ key: 'Semicolon', shift: true, help: ':', about: 'Run a command', run: () => openLine() },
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
				{ key: 'Tab', help: 'tab', about: 'Next stop with a control on it', run: (n) => moveStops(n, 'control') },
				{ key: 'Tab', shift: true, help: 'shift-tab', about: 'Previous stop with a control on it', run: (n) => moveStops(-n, 'control') },
				{ key: 'KeyO', control: true, help: 'ctrl-o', about: 'Back in the jump list', run: () => stepJump(-1) },
				{ key: 'KeyI', control: true, help: 'ctrl-i', about: 'Forward in the jump list', run: () => stepJump(1) },
				{ prefix: 'KeyG', help: 'g', about: 'Go to…' },
				{ prefix: 'KeyG', key: 'KeyG', help: 'gg', about: 'First stop of what is being read', run: () => goToEnd('first') },
				{ prefix: 'KeyG', key: 'KeyC', help: 'gc', about: 'Read the messages', run: () => { setFocus('content'); flash('the messages') } },
				{ prefix: 'KeyG', key: 'KeyV', help: 'gv', about: 'Read the shell\'s controls', run: () => { setFocus('control'); flash('the controls') } },
				{ prefix: 'KeyG', key: 'KeyI', help: 'gi', about: 'Insert at the composer', run: () => insertAtComposer() },
				{ prefix: 'KeyG', key: 'KeyN', help: 'gn', about: 'New session', run: () => runShell('session.new', VIM_NEW_SESSION) },
				{ prefix: 'KeyG', key: 'KeyS', help: 'gs', about: 'Settings', run: () => runShell('settings.open', VIM_SETTINGS) },
				{ prefix: 'KeyG', key: 'KeyB', help: 'gb', about: 'Toggle the sidebar', run: () => runShell('sidebar.left.toggle') },
				{ prefix: 'KeyG', key: 'KeyR', shift: true, help: 'gR', about: 'Toggle the right pane', run: () => runShell('sidebar.right.toggle') },
				{ prefix: 'KeyG', key: 'KeyD', help: 'gd', about: 'The sidebar', run: () => goToPane(0) },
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
					// A stop with nothing to say adds nothing — not even the blank line
					// between two others, which is what a stop whose text is empty would
					// otherwise leave in the middle of what was copied.
					const parts = runBetween(Math.min(anchor, index), Math.max(anchor, index))
						.map((stop) => textOf(stop.el, VIM_YANK))
						.filter((text) => text !== '')
					writeClipboard(parts.join('\n\n'), 'selection')
					// The yank is what the selection was for: the mode ends with it, the
					// marks go, and the next key moves again rather than extending a
					// selection that has already been copied. The cursor stays where it is,
					// which is where vim leaves it.
					setMode('normal')
					return true
				}
				if (event.code === 'KeyG' && event.shiftKey) { goToEnd('last'); paintMarks(); return true }
				return false
			}

			/**
			 * One key while a line is open: HINT takes a label and `:` takes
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
			 * The codes of a modifier pressed on its own. A modifier carries no
			 * action and no row in the table, and a hand reaches for one between the
			 * two keys of every sequence that needs it — so it is dropped ahead of
			 * the dispatcher rather than handed to it. Handed over, it matched no
			 * row and took the pending prefix with it, which is why `gR` — the
			 * table's only two-key binding that needs Shift, and a row the help panel
			 * prints — could never fire: `g`, then Shift, then `R` is the one order
			 * in which the sequence was cleared before the second key arrived.
			 */
			const VIM_MODIFIERS = new Set([
				'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
				'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight',
			])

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
				// A modifier's own keydown is not a key: it is read off the keys that
				// carry it, and the ones that arrive alone are the glue between them.
				if (VIM_MODIFIERS.has(event.code)) return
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
				// A command line waiting in the composer keeps the key that runs it. The
				// layer hands Enter back rather than consuming it, which is the only way
				// the shell's own listener gets to see the key at all.
				if (event.code === 'Enter' && commandLineWaiting()) return
				// A note belongs to the key that raised it; the next one retires it,
				// so the line falls back to saying where the cursor is.
				const noted = clearNote()
				const consumed = mode === 'command' || mode === 'hint'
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


		/* --------------------------------------------------------------- caret */

		/**
		 * The caret, drawn rather than left to the browser.
		 *
		 * Three text fields get one: the shell's composer, which ships an
		 * accent-blue caret in an otherwise neutral card, and the two `<input>`s
		 * this bundle owns — its own box on the Plugins page and the sidebar
		 * wordmark's editor — which ship whatever the browser gives an input. All
		 * three are replaced by one overlay the knobs shape — a bar, a block or an
		 * underscore, at a thickness and on a blink this bundle owns — and the
		 * native caret is taken down only while that overlay is actually up.
		 *
		 * It is placed from the live selection rather than from a model of the
		 * field, so a click, a drag, a key, a paste and an autoscroll all move it
		 * the way they move the caret. Two measurements feed it, because the
		 * composer and the two inputs report differently. The composer is a
		 * contenteditable, so its caret is a collapsed range and the browser
		 * measures it — but a caret with no text in front of it reports 0×0, which
		 * is a composer that has just been emptied and every empty line in one, so
		 * the line is measured there with a zero-width character put in it and
		 * taken straight back out. The bundle's boxes are `<input>`s, whose caret
		 * no script can see — the selection APIs stop at their edge, and they are
		 * text fields rather than number boxes for exactly that reason, since a
		 * number box does not even report an index. So the text before the caret
		 * is laid out in a hidden copy of the box and the glyph at the caret is
		 * what the caret's box is read from there.
		 *
		 * Standing down is as much of the job as drawing: a blur, a selection that
		 * is not collapsed, an IME composition in flight and Lexical's own block
		 * cursor beside a chip all hand the field back to the browser. A caret that
		 * cannot be placed is the browser's, never a hole where a caret used to be.
		 */

		/** The overlay's own class; the sheet dresses it and knows its shapes. */
		const CARET_CLASS = 'dsh-purifier-caret'
		/** Written on the field the overlay stands in for; the sheet hides its caret. */
		const CARET_DOWN = 'data-purifier-caret'
		/** The shell's composer: the conversation's contenteditable. */
		const CARET_COMPOSER = '[data-composer-input]'
		/** Lexical's own block cursor, which is the caret it draws beside a chip. */
		const CARET_BLOCK = '[data-lexical-cursor]'
		/** The three shapes, by the value the knob carries. */
		const CARET_SHAPE_BLOCK = 1
		const CARET_SHAPE_UNDERSCORE = 2
		/** Nothing faster than this is a caret rather than a strobe. */
		const CARET_BLINK_FLOOR = 200
		/**
		 * What a block caret falls back to when there is no glyph to measure: six
		 * tenths of an em, which is where a Latin advance lands and is under the
		 * full em a CJK one takes.
		 */
		const CARET_BLOCK_FALLBACK = 0.6
		/**
		 * The displays a line is not. A block box is the paragraph the caret
		 * stands in, and a caret measured as tall as one is a caret as tall as the
		 * field; what carries a line is everything an inline box carries, and the
		 * test is written the way a browser answers it — the outer display, not
		 * the inner one, so an inline-flex chip is still a line.
		 */
		const CARET_BLOCK_LEVEL = /^(block|flow-root|flex|grid|list-item|table|ruby)/
		/**
		 * What a line takes when the block it is in states no line-height of its
		 * own — `normal` — which is the font's own em plus the leading every engine
		 * starts from.
		 */
		const CARET_LINE_FALLBACK = 1.2
		/**
		 * How often a placed caret is re-measured for a move nothing announced: a
		 * panel opening under the composer, a font arriving, a scroll inside a
		 * container that does not bubble. Only while the caret is up.
		 */
		const CARET_TICK = 400
		/**
		 * Every property that decides where a glyph lands, copied from the field
		 * onto the mirror before it is measured: the type, the spacing, the
		 * alignment and the box a glyph is laid out in — padding and border both,
		 * and the border *style* with the width, since a width over a style of
		 * `none` is no width at all and would leave the copy a hair wider than the
		 * field it copies.
		 */
		const CARET_MIRROR_PROPS = [
			'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
			'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
			'borderTopStyle', 'borderRightStyle', 'borderBottomStyle', 'borderLeftStyle',
			'fontFamily', 'fontSize', 'fontStyle', 'fontWeight', 'fontStretch', 'fontVariant',
			'letterSpacing', 'wordSpacing', 'lineHeight', 'textAlign', 'textIndent',
			'textTransform', 'direction', 'wordBreak', 'overflowWrap', 'tabSize',
		]

		/** The overlay, once the document can hold one. */
		let caretOverlay = null
		/** The mirror an input's caret is measured in; built on first use. */
		let caretMirrorNode = null
		/** The 2d context glyphs are measured on; built on first use, null when there is none. */
		let caretScratch = null
		/** The field the overlay is standing in for, or null while it is down. */
		let caretHeld = null
		/** The placement the overlay was last written with, so a repaint that moves nothing writes nothing. */
		let caretPlaced = ''
		/** The frame a requested repaint runs on; 0 while none is pending. */
		let caretPending = 0
		/** Whether an IME composition is in flight, which is the native caret's turn. */
		let caretComposing = false
		/** Whether the slow tick is running. */
		let caretTicking = false
		/** The tick's id, while one is running. */
		let caretTicker = 0

		/**
		 * A length out of a computed style, as a number. A property that does not
		 * resolve — `auto`, or a stub that answers with nothing at all — is zero
		 * rather than a NaN that would poison a transform.
		 * @param value - the computed value.
		 * @returns the length in pixels.
		 */
		function caretPx(value) {
			const number = Number.parseFloat(value)
			return Number.isFinite(number) ? number : 0
		}

		/**
		 * The blink the sheet is written with: the knob, clamped, and never faster
		 * than an eye can follow. Zero is the one value that is not a duration —
		 * it asks for a caret that does not blink, which the script expresses by
		 * leaving the animation off rather than by asking for a zero-length one.
		 * @returns milliseconds per blink, or 0 for a steady caret.
		 */
		function caretBlink() {
			const [min, max] = BOUNDS.caretBlinkMs
			const period = Math.min(max, Math.max(min, TUNING.caretBlinkMs))
			return period === 0 ? 0 : Math.max(CARET_BLINK_FLOOR, Math.round(period))
		}

		/** The bar's and the underscore's thickness, clamped to the range its form enforces. */
		function caretThickness() {
			const [min, max] = BOUNDS.caretWidth
			return Math.min(max, Math.max(min, TUNING.caretWidth))
		}

		/** The shape the knob picks, as the value the sheet's rules read. */
		function caretShape() {
			const shape = Math.round(TUNING.caretStyle)
			return shape === CARET_SHAPE_BLOCK ? 'block' : shape === CARET_SHAPE_UNDERSCORE ? 'underscore' : 'bar'
		}

		/**
		 * The mirror: a hidden copy of an input, in the body, that the caret inside
		 * one is measured in. It is one element for the life of the plugin — a caret
		 * moves far more often than a field is focused — and every property that
		 * places a glyph is copied onto it per measurement, because the fields this
		 * bundle draws for do not share a type.
		 * @returns the mirror element, or null where the document cannot hold one.
		 */
		function caretMirror() {
			if (caretMirrorNode !== null) return caretMirrorNode
			if (typeof document.createElement !== 'function') return null
			const node = document.createElement('div')
			node.className = `${CARET_CLASS}-mirror`
			node.setAttribute('aria-hidden', 'true')
			document.body?.appendChild?.(node)
			caretMirrorNode = node
			return node
		}

		/**
		 * The scratch context a glyph is measured on. The composer belongs to
		 * Lexical, which reverts any foreign node it finds in its own tree, so
		 * nothing may be inserted to measure with: the advance of a glyph is asked
		 * of a canvas carrying the composer's own type instead.
		 * @returns the context, or null where the document cannot make one.
		 */
		function caretCanvas() {
			if (caretScratch !== null) return caretScratch
			if (typeof document.createElement !== 'function') return null
			const context = document.createElement('canvas').getContext?.('2d')
			if (context === null || context === undefined || typeof context.measureText !== 'function') return null
			caretScratch = context
			return caretScratch
		}

		/**
		 * One glyph's advance in a given type. A `font` the canvas refuses leaves
		 * the context on its default and answers with a width that is merely wrong,
		 * which a block caret survives; the letter spacing the composer may carry is
		 * not part of it, and is not worth a second canvas pass on a caret.
		 * @param glyph - the character to measure.
		 * @param style - the computed style to measure it in.
		 * @returns the advance in pixels, 0 when nothing could be measured.
		 */
		function caretGlyphWidth(glyph, style) {
			const context = caretCanvas()
			if (context === null) return 0
			context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
			const width = context.measureText(glyph).width
			return Number.isFinite(width) ? width : 0
		}

		/**
		 * The advance of the glyph the caret stands in front of, in the composer's
		 * own type: the width a block caret takes, so what it covers is what the
		 * sheet's blend inverts. The text either side of the caret is read off the
		 * range — a caret at the end of a line has nothing in front of it and takes
		 * the glyph it follows instead.
		 * @param range - the collapsed caret range.
		 * @param style - the composer's computed style.
		 * @returns the advance in pixels, 0 when neither side has a glyph.
		 */
		function caretAdvance(range, style) {
			const node = range.startContainer
			const text = node.nodeType === 3 ? String(node.nodeValue ?? '') : ''
			const offset = range.startOffset
			const glyph = [...text.slice(offset)][0] ?? [...text.slice(0, offset)].at(-1)
			return glyph === undefined ? 0 : caretGlyphWidth(glyph, style)
		}

		/**
		 * One box as the caret sees it from a side: the edge the caret stands on,
		 * and the height it stands beside. A box the engine reports collapsed is no
		 * line — a 0×0 rect is the answer the line is read around in the first
		 * place — so it is nothing here rather than a caret at the origin.
		 * @param rect - the box, as the engine reports it.
		 * @param side - 1 for a box in front of the caret, -1 for one behind it.
		 * @returns the line's box in viewport coordinates, or null.
		 */
		function caretSideBox(rect, side) {
			if (rect === null || rect === undefined || !(rect.height > 0)) return null
			return { left: side > 0 ? rect.left : rect.right, top: rect.top, height: rect.height }
		}

		/**
		 * Whether a node lays out a line of its own or takes one from a parent: the
		 * outer display, asked the way a browser answers it, so an inline-flex chip
		 * is still a line and a paragraph never is. A block measured as a line
		 * would draw a caret as tall as the paragraph it holds.
		 * @param node - the element to ask about.
		 * @returns true when the node is block-level.
		 */
		function caretBlockLevel(node) {
			if (typeof getComputedStyle !== 'function') return false
			const display = getComputedStyle(node).display
			return typeof display === 'string' && CARET_BLOCK_LEVEL.test(display)
		}

		/**
		 * The box the caret borrows from one side of it: the inline box in front of
		 * the caret, else the one behind it, which on a line with no glyphs in it is
		 * the only thing that knows where the line is.
		 *
		 * The side is read into the box as well as out of it: a caret stands at the
		 * left edge of what is in front of it and at the right edge of what it has
		 * just left, so a chip the caret comes back to is entered from where the
		 * caret is rather than from where the chip started. A text node is read as
		 * the one character on that side rather than as a node, because a newline
		 * carries the line it *ends*: a caret in front of one stands at the start of
		 * the line after it, which is the box wanted here.
		 * @param container - the node the caret's range starts in.
		 * @param offset - where in that node the caret stands.
		 * @param side - 1 for the node in front of the caret, -1 for the one behind.
		 * @returns the line's box in viewport coordinates, or null.
		 */
		function caretLineSide(container, offset, side) {
			if (typeof document === 'undefined' || typeof document.createRange !== 'function') return null
			/** Whether the caret stands between the container's children rather than inside text. */
			const between = container.nodeType !== 3
			const node = between ? container.childNodes?.[side > 0 ? offset : offset - 1] ?? null : container
			if (node === null || node === undefined) return null
			if (node.nodeType === 3) {
				const text = String(node.nodeValue ?? '')
				const at = between ? (side > 0 ? 0 : text.length - 1) : side > 0 ? offset : offset - 1
				if (!(at >= 0) || at >= text.length) return null
				const range = document.createRange()
				range.setStart(node, at)
				range.setEnd(node, at + 1)
				return caretSideBox(range.getBoundingClientRect(), side)
			}
			if (caretBlockLevel(node)) return null
			return caretSideBox(node.getBoundingClientRect?.(), side)
		}

		/**
		 * The block the caret's line is laid out in: the nearest ancestor that lays
		 * out a line of its own — the paragraph a caret stands in, and for a root
		 * the editor has not put a paragraph into, the editable itself.
		 * @param container - the node the caret's range starts in.
		 * @returns the block element, or null.
		 */
		function caretBlockOf(container) {
			let node = container.nodeType === 3 ? container.parentElement : container
			while (node !== null && node !== undefined && node.nodeType === 1 && caretBlockLevel(node) === false) node = node.parentElement
			return node !== null && node !== undefined && node.nodeType === 1 ? node : null
		}

		/**
		 * The line read off the block itself, for a caret with nothing inline to
		 * read: a paragraph the shell has left empty, and the root of a composer
		 * Lexical has not put a paragraph into yet — the state the composer opens
		 * in, and the one a caret drawn at the card's own left edge, below the
		 * line it belongs to, comes from.
		 *
		 * The box is the block's own content edge rather than its border box: a
		 * caret belongs to the text, and the field's padding is the ground the text
		 * starts inside of. The line is the one the block lays its lines out on; a
		 * block that states none — `normal` — takes the font's own em at the
		 * leading every engine starts from.
		 * @param container - the node the caret's range starts in.
		 * @returns the line's box in viewport coordinates, or null.
		 */
		function caretBlockLine(container) {
			if (typeof getComputedStyle !== 'function') return null
			const block = caretBlockOf(container)
			if (block === null) return null
			const style = getComputedStyle(block)
			const height = caretPx(style.lineHeight) || caretPx(style.fontSize) * CARET_LINE_FALLBACK
			if (!(height > 0)) return null
			const rect = block.getBoundingClientRect()
			return {
				left: rect.left + caretPx(style.borderLeftWidth) + caretPx(style.paddingLeft),
				top: rect.top + caretPx(style.borderTopWidth) + caretPx(style.paddingTop),
				height,
			}
		}

		/**
		 * The line box the caret stands on, for the line the engine reports 0×0:
		 * an empty line has no glyphs, so the collapsed range inside it has no box
		 * — the state a composer opens in, and every empty line in one.
		 *
		 * Nothing is put into the line to measure it. The composer belongs to
		 * Lexical, whose reconciler watches its own tree: a node inserted there —
		 * even one taken straight back out, even with no layout read between the
		 * two — is a childList mutation the observer still delivers, and the
		 * editor commits an update for it. The shell turns every update into a
		 * trigger track (the draft editor registers an update listener that feeds
		 * `inputTriggers.track`), and a track over an empty draft closes the menu
		 * the + button has just opened: a caret repaint must not dismiss a menu
		 * nobody dismissed. So the line is read rather than made, and what is read
		 * is the box already standing at the caret — the inline box in front of it,
		 * else the one behind it, else the block the caret stands in, which is the
		 * answer for a line that holds nothing inline at all.
		 *
		 * Every one of the three is inside the field: the caret is placed from the
		 * text's own ground and never from a box the field is a child of, which is
		 * what drew it at the card's left edge. A caret whose line cannot be read
		 * at all is left to the browser, which is the answer this file gives
		 * everywhere else.
		 * @param container - the node the caret's range starts in.
		 * @param offset - where in that node the caret stands.
		 * @returns the line's box in viewport coordinates, or null.
		 */
		function caretLineBox(container, offset) {
			return caretLineSide(container, offset, 1)
				?? caretLineSide(container, offset, -1)
				?? caretBlockLine(container)
		}

		/**
		 * The caret's box inside the composer: the collapsed range the browser keeps
		 * for it. Chromium reports a 0×0 rect for a caret at the start of a block
		 * that holds no text — every composer that has just been emptied, and every
		 * empty line in one — and what that rect stands in front of is not a line
		 * box; the line is read for itself in that case, and the caret takes the
		 * line's own ground rather than the field's: the left edge where a glyph
		 * would start and the height of the line it stands on.
		 * @param composer - the contenteditable.
		 * @param style - its computed style, for the glyph a block caret takes.
		 * @returns the box in viewport coordinates, or null when there is no caret.
		 */
		function caretRangeBox(composer, style) {
			const selection = window.getSelection?.()
			if (selection === null || selection === undefined) return null
			if (selection.rangeCount === 0 || selection.isCollapsed !== true) return null
			const range = selection.getRangeAt(0)
			if (typeof composer.contains !== 'function' || !composer.contains(range.startContainer)) return null
			const rect = range.getBoundingClientRect()
			const box = rect.height > 0 ? rect : caretLineBox(range.startContainer, range.startOffset)
			if (box === null || !(box.height > 0)) return null
			return {
				left: box.left,
				top: box.top,
				height: box.height,
				advance: caretAdvance(range, style),
			}
		}

		/**
		 * The caret's box inside an `<input>`, which no script can read: the text up
		 * to the caret is laid out in the mirror, and the glyph at the caret is what
		 * the box is measured from — the one after it, or, at the end of the text,
		 * the one before it and its advance. A caret with nothing in front of it is
		 * the case a trailing space would otherwise answer for, and a space that
		 * hangs off a right-aligned line is not where the caret is.
		 * @param field - the focused input.
		 * @param style - its computed style.
		 * @returns the box in viewport coordinates, or null when it cannot be read.
		 */
		function caretFieldBox(field, style) {
			const index = field.selectionStart
			if (typeof index !== 'number') return null
			const rect = field.getBoundingClientRect()
			const mirror = caretMirror()
			if (mirror === null) return null
			for (const property of CARET_MIRROR_PROPS) mirror.style[property] = style[property]
			mirror.style.boxSizing = 'border-box'
			mirror.style.width = `${rect.width}px`
			mirror.textContent = ''
			const value = String(field.value ?? '')
			const after = value.slice(index, index + 1)
			const before = after === '' ? value.slice(index - 1, index) : ''
			const marker = document.createElement('span')
			// A caret in an empty box still needs a box to read, and a space has one.
			marker.textContent = after !== '' ? after : before !== '' ? before : ' '
			mirror.appendChild(document.createTextNode(value.slice(0, after === '' ? index - before.length : index)))
			mirror.appendChild(marker)
			const height = marker.offsetHeight
			if (!(height > 0)) return null
			const top = caretPx(style.borderTopWidth)
			const bottom = caretPx(style.borderBottomWidth)
			const scroll = typeof field.scrollLeft === 'number' ? field.scrollLeft : 0
			return {
				left: rect.left + caretPx(style.borderLeftWidth) + marker.offsetLeft + (after === '' ? marker.offsetWidth : 0) - scroll,
				top: rect.top + top + Math.max(0, (rect.height - top - bottom - height) / 2),
				height,
				advance: marker.offsetWidth,
			}
		}

		/**
		 * The field the overlay should be drawn for, or null when the browser's own
		 * caret has the floor: the knob turned off, an IME composition in flight,
		 * nothing focused, focus outside the three fields, or Lexical's own block
		 * cursor — which is already a caret, and a block one at that.
		 * @returns the field and how it reports its caret, or null.
		 */
		function caretTarget() {
			if (TUNING.caretEnabled < 1 || caretComposing) return null
			const active = document.activeElement ?? null
			if (active === null || typeof active.matches !== 'function') return null
			if (active.matches(CARET_COMPOSER)) {
				// The inert composer — a blank session with no workspace — is not
				// editable, and an uneditable box has no caret to stand in for.
				if (active.isContentEditable === false) return null
				if (typeof active.querySelector === 'function' && active.querySelector(CARET_BLOCK) !== null) return null
				return { element: active, editable: true }
			}
			// This bundle's own boxes, and only those: the classes are ours, so
			// the caret never lands in a field whose caret index cannot be read.
			// They report the same way — both are `<input>`s — and the two are
			// the box the form's sliders are typed into and the wordmark's own
			// editor.
			if (active.matches(`.${CONFIG_CLASS}-input`)) return { element: active, editable: false }
			if (active.matches(`.${WORDS_CLASS}-editing`)) return { element: active, editable: false }
			return null
		}

		/**
		 * Take the overlay down and give the field its own caret back. Idempotent,
		 * because every event that cannot place a caret calls it.
		 */
		function standCaretDown() {
			if (caretHeld !== null) {
				if (typeof caretHeld.removeAttribute === 'function') caretHeld.removeAttribute(CARET_DOWN)
				caretHeld = null
			}
			if (caretOverlay !== null) {
				caretOverlay.dataset.shown = '0'
				caretPlaced = ''
			}
			stopCaretTick()
		}

		/**
		 * Start the blink over: a caret that has just moved is solid, and only
		 * starts blinking once it has stood still, which is what every editor this
		 * one is measured against does. A CSS animation cannot be restarted by
		 * rewriting the property that declares it; it takes the declaration, a
		 * style pass, and the declaration again. The read in the middle is what
		 * commits the first write, and it is a style read rather than a layout one:
		 * an animation name is not a length.
		 */
		function restartCaretBlink() {
			const overlay = caretOverlay
			if (overlay === null || caretBlink() === 0) return
			overlay.style.animation = 'none'
			void getComputedStyle(overlay).animationName
			overlay.style.animation = ''
		}

		/**
		 * Place the overlay, or stand it down. Everything a key, a click, a
		 * composition or the knobs report goes through this, and so does the slow
		 * tick; only the scroll waits for a frame. The write is skipped when the
		 * placement has not moved, so a repaint that changes nothing costs one
		 * measurement and no more.
		 */
		function paintCaret() {
			const overlay = caretOverlay
			if (overlay === null) return
			const target = caretTarget()
			if (target === null) { standCaretDown(); return }
			const style = getComputedStyle(target.element)
			const box = target.editable ? caretRangeBox(target.element, style) : caretFieldBox(target.element, style)
			if (box === null) { standCaretDown(); return }
			const shape = caretShape()
			const thickness = caretThickness()
			// A bar and an underscore are the knob's own thickness; a block is as wide
			// as the glyph it stands in front of, so the character stays readable
			// through the blend the sheet paints it with.
			const em = caretPx(style.fontSize)
			const width = shape === 'block' ? (box.advance > 0 ? box.advance : em * CARET_BLOCK_FALLBACK) : thickness
			const height = shape === 'underscore' ? thickness : box.height
			const top = shape === 'underscore' ? box.top + box.height - height : box.top
			const placement = `${Math.round(box.left)}|${Math.round(top)}|${Math.round(width)}|${Math.round(height)}|${shape}`
			if (caretHeld !== target.element) {
				if (caretHeld !== null && typeof caretHeld.removeAttribute === 'function') caretHeld.removeAttribute(CARET_DOWN)
				caretHeld = target.element
				caretHeld.setAttribute(CARET_DOWN, 'on')
			}
			const blink = caretBlink() === 0 ? '0' : '1'
			if (overlay.dataset.blink !== blink) overlay.dataset.blink = blink
			if (placement !== caretPlaced) {
				caretPlaced = placement
				overlay.dataset.shape = shape
				overlay.style.width = `${width}px`
				overlay.style.height = `${height}px`
				overlay.style.transform = `translate(${box.left}px, ${top}px)`
				restartCaretBlink()
			}
			overlay.dataset.shown = '1'
			startCaretTick()
		}

		/**
		 * Ask for a repaint on the next frame. Only the scroll comes through here:
		 * scrolling moves the field under the caret rather than the caret inside
		 * it, so a frame of lag is invisible, and a scroll fires far more often
		 * than anything else that moves a caret. Everything a key or a click does
		 * repaints at once — a caret that waits for a frame is a caret the key has
		 * already outrun, and a frame is not promised to a window in the
		 * background.
		 */
		function requestCaret() {
			if (caretPending !== 0) return
			caretPending = requestAnimationFrame(() => {
				caretPending = 0
				paintCaret()
			})
		}

		/** Start the slow tick, which runs only while a caret is up. */
		function startCaretTick() {
			if (caretTicking) return
			caretTicking = true
			caretTicker = setInterval(paintCaret, CARET_TICK)
		}

		/** Stop the slow tick with the caret. */
		function stopCaretTick() {
			if (!caretTicking) return
			caretTicking = false
			clearInterval(caretTicker)
			caretTicker = 0
		}

		/**
		 * Stand the caret up: one overlay in the body, the listeners that move it,
		 * and the mirror it measures an input's caret in. The overlay carries no
		 * text and takes no pointer; it is decoration over a field the shell owns.
		 * @param ctx - client root context.
		 * @returns disposer taking the overlay, the listeners and the attribute back out.
		 */
		function installCaret(ctx) {
			if (typeof document === 'undefined' || typeof document.createElement !== 'function' || document.body == null) return () => {}
			const overlay = document.createElement('div')
			overlay.className = CARET_CLASS
			overlay.setAttribute('aria-hidden', 'true')
			overlay.dataset.shown = '0'
			overlay.dataset.blink = '1'
			overlay.dataset.shape = 'bar'
			document.body.appendChild(overlay)
			caretOverlay = overlay

			/**
			 * A composition is the native caret's turn: the IME draws over the text it
			 * is composing, and an overlay measured from a selection that has not
			 * settled yet is worse than the caret it replaced — for a keyboard that
			 * composes, that is every keystroke.
			 */
			const composing = () => { caretComposing = true; paintCaret() }
			const composed = () => { caretComposing = false; paintCaret() }
			/** A window in the background keeps no caret: the native one is gone, and
			 * so is this. */
			const blurred = () => { standCaretDown() }
			/**
			 * Everything that reports one interaction, and the one thing that reports
			 * a hundred: a scroll is the frame-coalesced path, the rest are immediate.
			 */
			const watched = [
				[document, 'selectionchange', paintCaret],
				[document, 'focusin', paintCaret],
				[document, 'focusout', paintCaret],
				[document, 'input', paintCaret, true],
				[document, 'keydown', paintCaret, true],
				[document, 'keyup', paintCaret, true],
				[document, 'mouseup', paintCaret, true],
				[document, 'compositionstart', composing, true],
				[document, 'compositionend', composed, true],
				[window, 'resize', paintCaret],
				[window, 'focus', paintCaret],
				[window, 'blur', blurred],
				[window, 'scroll', requestCaret, true],
			]
			for (const [at, type, handler, capture] of watched) {
				at.addEventListener(type, handler, capture === true ? { capture: true, passive: true } : false)
			}

			watchTuning(ctx, () => {
				if (TUNING.caretEnabled < 1) standCaretDown()
				else paintCaret()
			})

			return () => {
				for (const [at, type, handler, capture] of watched) {
					at.removeEventListener(type, handler, capture === true ? { capture: true, passive: true } : false)
				}
				stopCaretTick()
				if (caretPending !== 0) {
					cancelAnimationFrame(caretPending)
					caretPending = 0
				}
				standCaretDown()
				overlay.remove()
				caretMirrorNode?.remove?.()
				caretMirrorNode = null
				caretScratch = null
				caretOverlay = null
			}
		}

		/**
		 * The caret is one effect: it starts when the plugin mounts and takes its
		 * overlay, its listeners and its mirror back out with it.
		 */
		feature({ id: 'caret', effects: [{ label: 'purifier: caret', build: installCaret }] })
		/* -------------------------------------------------------- the completion */

		/** Presentation hooks for the ghost line; see the stylesheet. */
		const COMPLETE_CLASS = 'dsh-purifier-complete'

		/**
		 * Where the ghost asks for a continuation. The host half registers this
		 * route, and asking through it is the whole of what this feature wants
		 * from the host: the page is served from the same origin, so the request
		 * is an ordinary same-origin fetch carrying the shell's own cookie, and the
		 * route's trust fence — not this half — decides who may be answered.
		 */
		const COMPLETE_ROUTE = '/purifier/complete'

		/** The composer's editable, the shell's published hook for it. */
		const COMPLETE_INPUT = '[data-composer-input]'

		/**
		 * The narrowest room a continuation may be drawn in. Below this the ghost
		 * moves to the line below the caret rather than clipping itself to two
		 * characters and an ellipsis, which says less than the line would.
		 */
		const COMPLETE_ROOM = 72

		/**
		 * What the ghost line reads between a render and the timer that render
		 * starts. The seat below is React's; the ghost is not — its debounce, its
		 * request, its placement and its document listeners all live outside the
		 * render, so the seat publishes the handful of values they read here and
		 * the render is driven back from the other direction through `render`.
		 */
		const complete = {
			/** The ghost element itself, rendered by the seat. */
			box: null,
			/** The seat's state setter: what the ghost says. */
			render: null,
			/** The shell's published input actions: how a continuation is accepted. */
			actions: null,
			/** The draft the projection last carried. */
			draft: '',
			/** The submit machine's phase; a claim of its own owns the line. */
			phase: 'plain',
			/** What is on screen, which is what Tab takes. */
			text: '',
			/** The pending debounce, 0 when none is waiting. */
			timer: 0,
			/** The request in flight, or null; a newer keystroke aborts it. */
			call: null,
		}

		/** The composer's editable surface, or null when none is on screen. */
		function completeEditable() {
			const node = document.querySelector(COMPLETE_INPUT)
			return node !== null && typeof node.getBoundingClientRect === 'function' ? node : null
		}

		/** Whether the composer owns the caret right now. */
		function completeFocused(editable) {
			const active = document.activeElement
			return active !== null && active !== undefined && (active === editable || editable.contains(active))
		}

		/**
		 * Whether the caret is a bare insertion point at the end of the draft. A
		 * continuation continues what is written, so a selection, or text after the
		 * caret, is nothing to continue — and the ghost is drawn at the caret, so
		 * it must be the end of the line for the drawing to mean anything.
		 * @param editable - the composer's editable.
		 * @returns whether the caret stands at the end with nothing after it.
		 */
		function completeAtEnd(editable) {
			const selection = window.getSelection?.()
			if (selection === null || selection === undefined || selection.rangeCount !== 1) return false
			const range = selection.getRangeAt(0)
			if (!range.collapsed || !editable.contains(range.startContainer)) return false
			const tail = range.cloneRange()
			// Paragraph breaks are the editor's own layout, not text; only what a
			// reader would call writing after the caret counts.
			tail.setEnd(editable, editable.childNodes.length)
			return tail.toString().replace(/[\n\r]/g, '') === ''
		}

		/**
		 * Put the ghost where the caret is: in the next character's own cell, or at
		 * the start of the line below when the caret's line has no room left. The
		 * ghost is measured against the editable rather than against the card, so
		 * it lands on the text column whatever the shell's padding says.
		 * @param editable - the composer's editable.
		 * @returns whether the ghost was placed.
		 */
		function completePlace(editable) {
			const box = complete.box
			if (box === null) return false
			const frame = box.offsetParent ?? box.parentElement
			if (frame === null || frame === undefined) return false
			const selection = window.getSelection?.()
			if (selection === null || selection === undefined || selection.rangeCount !== 1) return false
			const caret = selection.getRangeAt(0).getBoundingClientRect()
			// A caret with no box is a selection the engine could not measure; there
			// is nowhere to draw, and guessing would draw on the wrong line.
			if (caret.width === 0 && caret.height === 0) return false
			const style = window.getComputedStyle(editable)
			const rect = editable.getBoundingClientRect()
			const left = rect.left + (parseFloat(style.paddingLeft) || 0)
			const right = rect.right - (parseFloat(style.paddingRight) || 0)
			const origin = frame.getBoundingClientRect()
			const room = right - caret.left
			const sameLine = room >= COMPLETE_ROOM
			// The metrics are copied rather than inherited: the ghost is drawn on a
			// card the shell may re-dress at any time, and a continuation that does
			// not sit on the draft's own baseline reads as a different paragraph.
			box.style.fontFamily = style.fontFamily
			box.style.fontSize = style.fontSize
			box.style.fontWeight = style.fontWeight
			box.style.fontStyle = style.fontStyle
			box.style.lineHeight = style.lineHeight
			box.style.letterSpacing = style.letterSpacing
			box.style.left = `${Math.round((sameLine ? caret.left : left) - origin.left)}px`
			box.style.top = `${Math.round((sameLine ? caret.top : caret.bottom) - origin.top)}px`
			box.style.maxWidth = `${Math.max(COMPLETE_ROOM, Math.round(sameLine ? room : right - left))}px`
			return true
		}

		/** Take the ghost off the line. */
		function completeHide() {
			if (complete.text === '') return
			complete.text = ''
			if (complete.render !== null) complete.render('')
		}

		/**
		 * Draw one continuation, if the caret is still where the question was
		 * asked. Both halves of that are re-read here: the ghost is drawn at the
		 * caret, so an unfocused composer or a caret that moved into the middle of
		 * the draft leaves it nowhere true to stand.
		 * @param text - the continuation to draw.
		 */
		function completeShow(text) {
			const editable = completeEditable()
			if (editable === null || complete.box === null) return
			if (!completeFocused(editable) || !completeAtEnd(editable)) return
			complete.text = text
			if (complete.render !== null) complete.render(text)
			completePlace(editable)
		}

		/**
		 * Ask the host for a continuation of the draft the projection last carried,
		 * and draw what comes back while the draft still says the same thing.
		 *
		 * Every gate is re-read here rather than trusted from the schedule: a
		 * second of standing still is also a second in which the caret can leave,
		 * a menu can claim the line, or an IME can open, and none of those want a
		 * completion drawn under them.
		 */
		async function completeAsk() {
			complete.timer = 0
			if (TUNING.completeEnabled !== 1) return
			const editable = completeEditable()
			if (editable === null || complete.actions === null) return
			if (complete.phase !== 'plain') return
			if (!completeFocused(editable)) return
			if (editable.hasAttribute('data-composer-composing')) return
			if (!completeAtEnd(editable)) return
			// The shell draws its own claim hint after the last paragraph, in the
			// same place the ghost would stand. Its hint is about what is being
			// typed at this moment, so it keeps the line.
			if (editable.style.getPropertyValue('--dsh-composer-hint') !== '') return
			const draft = complete.draft
			const call = new AbortController()
			complete.call = call
			let answer = null
			try {
				const response = await window.fetch(COMPLETE_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ draft }),
					signal: call.signal,
				})
				if (response.ok) answer = await response.json()
			} catch {
				// Aborted, offline, or refused. A continuation that does not arrive
				// is the ordinary case — the draft is not waiting on this — so the
				// only thing to do is leave the line as the user typed it.
				answer = null
			}
			if (complete.call === call) complete.call = null
			if (answer === null || call.signal.aborted) return
			// Typed on: the answer describes a draft that no longer exists.
			if (complete.draft !== draft) return
			const text = typeof answer.completion === 'string' ? answer.completion : ''
			if (text === '') return
			completeShow(text)
		}

		/** Drop the debounce and the request it became. */
		function completeCancel() {
			if (complete.timer !== 0) {
				window.clearTimeout(complete.timer)
				complete.timer = 0
			}
			const call = complete.call
			complete.call = null
			if (call !== null) call.abort()
		}

		/**
		 * The draft moved, so nothing on screen describes it any more: the ghost
		 * goes and a new question waits for the typing to stop.
		 * @param draft - the draft the projection now carries.
		 * @param phase - the submit machine's phase.
		 * @param actions - the shell's published input actions.
		 */
		function completeFollow(draft, phase, actions) {
			complete.draft = draft
			complete.phase = phase
			complete.actions = actions ?? null
			completeCancel()
			completeHide()
			if (TUNING.completeEnabled !== 1) return
			if (phase !== 'plain') return
			// A command line is not a sentence, and the model has nothing to add to
			// one: the `!` mode owns the line while it is there (see the command line).
			if (cmdIsLine(draft)) return
			// Whitespace is not something to continue from, and neither is a draft
			// too short to say what the writer is doing.
			if (draft.trim().length < TUNING.completeMinChars) return
			const wait = Math.max(0, TUNING.completeDelayMs)
			complete.timer = window.setTimeout(() => { void completeAsk() }, wait)
		}

		/**
		 * Take the continuation, through the shell's own asynchronous insertion:
		 * it is the shell that decides whether the draft still holds the span the
		 * completion was drawn for, whether the editor is locked, and how the write
		 * joins the undo history. A refusal is not an error — the ghost simply
		 * goes, which it does either way.
		 */
		function completeAccept() {
			const text = complete.text
			const actions = complete.actions
			completeHide()
			if (text === '' || actions === null) return
			if (typeof actions.captureInsertion !== 'function' || typeof actions.insertText !== 'function') return
			actions.insertText(text, actions.captureInsertion())
		}

		/**
		 * Watch the document while the seat is mounted: the two keys that decide
		 * the ghost, and every move that makes it stale.
		 *
		 * The key listener sits on the window in the capture phase, ahead of the
		 * composer's own keymap — that keymap is Lexical commands dispatched from a
		 * listener on the editable, so a capture-phase listener above the editable
		 * is what gets to answer Tab first. It only speaks while a ghost is on
		 * screen: with none, Tab is the shell's focus gesture and stays that way.
		 * @returns the disposer removing every listener.
		 */
		function completeWatch() {
			const onKeyDown = (event) => {
				if (complete.text === '') return
				if (event.isTrusted === false) return
				if (event.code === 'Escape') {
					// Escape is the shell's too — it closes menus and leaves the vim
					// layer's INSERT — so the ghost leaves without taking the key.
					completeHide()
					return
				}
				if (event.code !== 'Tab' || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return
				const editable = completeEditable()
				if (editable === null || !completeFocused(editable)) return
				event.preventDefault()
				event.stopPropagation()
				completeAccept()
			}
			const onMove = () => {
				if (complete.text === '') return
				const editable = completeEditable()
				if (editable === null || !completeFocused(editable) || !completeAtEnd(editable)) {
					completeHide()
					return
				}
				// The caret's own cell has not moved, but the box it was measured
				// against has: a scroll or a resize is what a stale ghost looks like.
				completePlace(editable)
			}
			const onLeave = () => { completeHide() }
			window.addEventListener('keydown', onKeyDown, true)
			document.addEventListener('selectionchange', onMove)
			document.addEventListener('focusin', onMove)
			document.addEventListener('focusout', onLeave)
			window.addEventListener('scroll', onMove, { passive: true, capture: true })
			window.addEventListener('resize', onMove)
			return () => {
				window.removeEventListener('keydown', onKeyDown, true)
				document.removeEventListener('selectionchange', onMove)
				document.removeEventListener('focusin', onMove)
				document.removeEventListener('focusout', onLeave)
				window.removeEventListener('scroll', onMove, { capture: true })
				window.removeEventListener('resize', onMove)
			}
		}

		/**
		 * The ghost's seat: the shell's own floating-entry slot, which renders
		 * inside the composer card above the text column. It publishes the box it
		 * renders and the shell's input actions, follows the draft through the
		 * shell's own selector hook, and draws the two things a completion is — the
		 * continuation, and the key that takes it.
		 * @param props - the slot's standard session share: the input hook and the
		 * shell's input actions.
		 * @returns the ghost element, empty until there is a continuation to draw.
		 */
		function CompletionSeat(props) {
			const box = useRef(null)
			const [text, setText] = useState('')
			const draft = props.useInput((state) => state.draft)
			const phase = props.useInput((state) => state.phase)

			useEffect(() => {
				const node = box.current
				if (node === null || node === undefined || typeof window === 'undefined') return () => {}
				complete.box = node
				complete.render = setText
				const stop = completeWatch()
				return () => {
					stop()
					completeCancel()
					completeHide()
					if (complete.box === node) {
						complete.box = null
						complete.render = null
					}
				}
			}, [])

			useEffect(() => {
				completeFollow(draft, phase, props.inputActions)
			}, [draft, phase, props.inputActions])

			return jsxs('div', {
				ref: box,
				className: COMPLETE_CLASS,
				'aria-hidden': 'true',
				children: [
					jsx('span', { key: 'text', className: `${COMPLETE_CLASS}-text`, children: text }),
					text === '' ? null : jsx('span', {
						key: 'key',
						className: `${COMPLETE_CLASS}-key`,
						// The pointer must not take the caret out of the composer on its
						// way to the key: the click is the gesture, the focus is not.
						onMouseDown: (event) => { event.preventDefault(); completeAccept() },
						children: 'Tab',
					}),
				],
			})
		}

		/**
		 * The completion stands in the composer card's floating-entry slot, which
		 * the shell renders inside the card the caret is measured against. Claimed
		 * for as long as this bundle is mounted; the occupant owns everything else.
		 */
		feature({
			id: 'completion',
			slots: [{
				name: 'conversation.input.overlay',
				options: { name: 'conversation.input.overlay', id: 'purifier-complete', order: 10 },
				occupant: CompletionSeat,
			}],
		})

		/* ------------------------------------------------------- the approval note */

		/**
		 * One sentence under a command that waits for the reader's approval.
		 *
		 * The approval card shows the command and two buttons. A command is the
		 * one thing on that card most likely to be read by someone who did not
		 * write it, at the moment they are asked to let it run — and `git clean
		 * -fdx`, `rm -rf "$DIR"/` and a pipeline of three `sed`s all look the same
		 * size in a code face. So the card's detail cell gets a line under the
		 * command: what it will do and what it changes, the irreversible part
		 * first, from the model the composition already selects.
		 *
		 * The cell is the shell's own: `conversation.approval.detail`, the single
		 * seat the approval card renders under its headline, which the chat
		 * package fills with the bare command. This occupant ranks above that one
		 * and draws the same command — read from the conversation the same way,
		 * off the tool call the approval names — with the note beneath it. A call
		 * that carries no command draws nothing, which is what the shell's draws
		 * too. The buttons are never touched: the note is reading matter, and the
		 * card works the same whether it arrives, fails, or is switched off.
		 */

		/** Presentation hooks for the note; see the sheet. */
		const EXPLAIN_CLASS = 'dsh-purifier-explain'

		/** Where the note is asked for. */
		const EXPLAIN_ROUTE = '/purifier/explain'

		/**
		 * Notes already given, by language and command, so a card that remounts —
		 * the composer re-renders under it, a Session is switched away and back —
		 * does not ask again. Bounded, because a long session approves a lot.
		 */
		const EXPLAIN_CACHE = new Map()

		/** How many notes the cache keeps. */
		const EXPLAIN_CACHE_LIMIT = 32

		/**
		 * The tool call an approval names, read out of the conversation the way
		 * the shell's own detail reads it: the started call with that id, and the
		 * `command` its arguments carry.
		 * @param snapshot - the Session's chat snapshot.
		 * @param callId - the call the approval is for.
		 * @returns the tool's name and the command, joined by a NUL so the
		 * selector answers one comparable value; the empty string for none.
		 */
		function explainCall(snapshot, callId) {
			const nodes = snapshot?.nodes
			if (nodes === null || nodes === undefined || typeof nodes.values !== 'function') return ''
			for (const node of nodes.values()) {
				const root = node?.kind === 'tool-call' ? node.data?.root : undefined
				if (root === undefined || root === null || root.callId !== callId || 'kind' in root || root.phase !== 'start') continue
				try {
					const args = JSON.parse(root.argsRaw)
					return typeof args?.command === 'string' ? `${typeof root.name === 'string' ? root.name : ''}\u0000${args.command}` : ''
				} catch {
					return ''
				}
			}
			return ''
		}

		/**
		 * Ask the host half for one note.
		 * @param tool - the tool that asked for approval.
		 * @param command - the command waiting for it.
		 * @param language - the language the shell is read in.
		 * @param signal - aborted when the card stops waiting.
		 * @returns the note, or the empty string when there is none to draw.
		 */
		async function explainAsk(tool, command, language, signal) {
			try {
				const response = await window.fetch(EXPLAIN_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ tool, command, language }),
					signal,
				})
				if (!response.ok) return ''
				const answer = await response.json()
				return typeof answer?.explanation === 'string' ? answer.explanation : ''
			} catch {
				// Offline, aborted, refused: the card has its command either way.
				return ''
			}
		}

		/**
		 * The detail cell: the command, as the shell draws it, and the note under it.
		 * @param props - the approval's call id and the Session's chat selector hook.
		 * @returns the cell's content, or null when the call carries no command.
		 */
		function ApprovalNote(props) {
			const callId = props?.callId
			const useChat = props?.useChat
			const call = typeof useChat === 'function' ? useChat((snapshot) => explainCall(snapshot, callId)) ?? '' : ''
			const split = call.indexOf('\u0000')
			const tool = split < 0 ? '' : call.slice(0, split)
			const command = split < 0 ? '' : call.slice(split + 1)
			const language = FORM_LANGUAGE
			const key = `${language}\u0000${command}`
			const [note, setNote] = useState({ key: '', text: '', state: 'idle' })

			useEffect(() => {
				if (command === '' || TUNING.explainEnabled !== 1 || typeof window === 'undefined') return () => {}
				const cached = EXPLAIN_CACHE.get(key)
				if (cached !== undefined) {
					setNote({ key, text: cached, state: 'done' })
					return () => {}
				}
				const call = new AbortController()
				setNote({ key, text: '', state: 'asking' })
				void explainAsk(tool, command, language, call.signal).then((text) => {
					if (call.signal.aborted) return
					if (text !== '') {
						EXPLAIN_CACHE.set(key, text)
						while (EXPLAIN_CACHE.size > EXPLAIN_CACHE_LIMIT) EXPLAIN_CACHE.delete(EXPLAIN_CACHE.keys().next().value)
					}
					setNote({ key, text, state: 'done' })
				})
				return () => call.abort()
			}, [key])

			if (command === '') return null
			const current = note.key === key && TUNING.explainEnabled === 1 ? note : { key, text: '', state: 'idle' }
			const line = current.state === 'asking'
				? (language === 'zh' ? '正在说明这条命令…' : 'Explaining this command…')
				: current.text
			return jsxs('span', {
				className: EXPLAIN_CLASS,
				children: [
					jsx('span', { key: 'command', className: `${EXPLAIN_CLASS}-command`, children: command }),
					line === '' ? null : jsx('span', {
						key: 'note',
						className: `${EXPLAIN_CLASS}-note`,
						'data-state': current.state,
						children: line,
					}),
				],
			})
		}

		/**
		 * The note takes the approval card's detail cell, ranked above the shell's
		 * bare command so the cell is this one while the bundle is mounted and the
		 * shell's again when it is not.
		 */
		feature({
			id: 'approval-note',
			slots: [{
				name: 'conversation.approval.detail',
				options: { name: 'conversation.approval.detail', priority: -1 },
				occupant: ApprovalNote,
			}],
		})
		/* -------------------------------------------------- the side conversation */

		/** Presentation hooks for the side line; see the stylesheet. */
		const SIDE_CLASS = 'dsh-purifier-side'

		/**
		 * Where the browser half declares a side conversation to the host half.
		 * The fork itself is the shell's own navigation — the Session controller
		 * cuts it, exactly as the sidebar's own fork does — but what the child is
		 * told is the host's to say, so the browser half names the child here and
		 * the host half starts rendering its guardrails with it. The page is served
		 * from the same origin, so the declaration is an ordinary same-origin fetch
		 * and the route's trust fence decides who is answered.
		 */
		const SIDE_ROUTE = '/purifier/side'

		/** The composer's editable, the shell's published hook for it. */
		const SIDE_INPUT = '[data-composer-input]'

		/**
		 * How long a refusal or a failure stays on the line, in milliseconds. Long
		 * enough to read, short enough that the line goes back to saying what it
		 * was saying — and it always goes: nothing here waits for a click.
		 */
		const SIDE_NOTE_MS = 8000

		/**
		 * The side conversation, as one record. It is not a model of the shell: the
		 * two things it cannot answer for itself — which Session is on screen, and
		 * what the session list calls the Session it was cut from — are read from
		 * the shell's own stores when the line is drawn.
		 */
		const side = {
			/** The Session the open side conversation was cut from, or null. */
			parent: null,
			/** The open side Session itself, or null when none is open. */
			child: null,
			/** The parent's own name, as the line reads it back. */
			name: '',
			/** The Session the conversation area shows, from the shell's selection. */
			here: null,
			/** A refusal or a failure, and the Session it was said in. */
			note: '',
			noteFor: null,
			/** The timer that takes the note away; 0 when none is waiting. */
			timer: 0,
			/** Whether a start is in flight, so one gesture starts one Session. */
			busy: false,
			/** The client root context, for the gestures that arrive later. */
			ctx: null,
			/** The shell's services, while it provides them. */
			sessions: null,
			workspace: null,
			/** The shell's own selection store, which its navigation writes. */
			selection: null,
		}

		/**
		 * The dock seats on screen, each with the setter its render owns. The dock
		 * is the shell's row under the composer, and a Session's dock mounts and
		 * unmounts with that Session, so the line is pushed to whichever seats exist
		 * rather than to a seat this half keeps.
		 */
		const sideSeats = new Set()

		/**
		 * The box the line parks in when the shell renders no dock at all — a blank
		 * Session, whose composer is the whole of the view. It is this bundle's own
		 * element, and it takes no pointer events: it is the same line, not a second
		 * surface.
		 */
		const sideFallback = { node: null }

		/** The Session the conversation area is showing, or null when it shows none. */
		function sideHere() {
			const snapshot = side.selection?.getSnapshot?.()
			return typeof snapshot?.sessionId === 'string' ? snapshot.sessionId : null
		}

		/**
		 * The name a Session is read under: the shell's own label for it, which is
		 * the durable title, the project directory, or the id. The line says where
		 * the side conversation came from, so a Session with no label is named for
		 * what it is rather than left blank.
		 * @param id - the Session to name.
		 * @returns the label.
		 */
		function sideName(id) {
			const row = side.sessions?.list?.getSnapshot?.()?.byId?.[id]
			const label = typeof row?.displayTitle === 'string' ? row.displayTitle.trim() : ''
			return label === '' ? 'the main thread' : label
		}

		/**
		 * What the line says right now: a refusal or a failure while one stands, the
		 * side conversation's own label while it is the Session on screen, and
		 * nothing at all otherwise.
		 * @returns the line.
		 */
		function sideLine() {
			if (side.note !== '' && (side.noteFor === null || side.noteFor === side.here)) return side.note
			if (side.child === null || side.here !== side.child) return ''
			return side.name === ''
				? 'Side conversation · Esc to return'
				: `Side from ${side.name} · Esc to return`
		}

		/** Whether the line on screen is the side conversation's own, so a click leaves it. */
		function sideReturnable() {
			return side.child !== null && side.here === side.child
		}

		/** Draw the line wherever it is being read: the shell's dock, or the corner. */
		function sideDraw() {
			const line = sideLine()
			for (const seat of sideSeats) seat.set(line)
			const node = sideFallback.node
			if (node !== null) node.textContent = sideSeats.size === 0 ? line : ''
		}

		/**
		 * Say one line about a side conversation that did not happen, in the Session
		 * that asked for it. A refusal is not a state: it is said, it is read, and it
		 * goes, so the line the user is left with keeps describing what is true.
		 * @param sessionId - the Session the command was typed in.
		 * @param text - what to say.
		 */
		/** Take back whatever the line was last told, timer and all. */
		function sideForget() {
			if (side.timer !== 0) {
				window.clearTimeout(side.timer)
				side.timer = 0
			}
			side.note = ''
			side.noteFor = null
		}

		/**
		 * Say one line about a side conversation that did not happen, in the Session
		 * that asked for it. A refusal is not a state: it is said, it is read, and it
		 * goes, so the line the user is left with keeps describing what is true.
		 * @param sessionId - the Session the command was typed in.
		 * @param text - what to say.
		 */
		function sideSay(sessionId, text) {
			sideForget()
			side.note = text
			side.noteFor = sessionId ?? null
			sideDraw()
			side.timer = window.setTimeout(() => {
				side.timer = 0
				side.note = ''
				side.noteFor = null
				sideDraw()
			}, SIDE_NOTE_MS)
		}

		/**
		 * Declare or retract one side conversation on the host half. The declaration
		 * is what turns the guardrails on for that Session, so a child is used only
		 * after the host half has answered for it; a declaration that does not arrive
		 * is answered the way one that is refused is.
		 * @param action - `open` or `close`.
		 * @param session - the side Session.
		 * @param parent - the Session it was cut from, on `open`.
		 * @returns whether the host half accepted it.
		 */
		async function sideDeclare(action, session, parent) {
			try {
				const response = await window.fetch(SIDE_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify(action === 'open' ? { action, session, parent } : { action, session }),
				})
				if (!response.ok) return false
				const answer = await response.json()
				return answer !== null && typeof answer === 'object' && answer.ok === true
			} catch {
				// Offline, refused, or an answer that is not JSON. A child without
				// guardrails is worse than no child, so this is a refusal.
				return false
			}
		}

		/**
		 * Why a fork did not happen, in the words the composer's own notice can carry.
		 * The one refusal worth naming is the ordinary one: a Session with no
		 * completed turn has nothing to cut at, which is what a brand-new
		 * conversation is.
		 * @param error - what the fork threw.
		 * @returns the line to say.
		 */
		function sideForkReason(error) {
			const code = error?.rpcError?.code ?? error?.code
			if (code === 'session/fork-unavailable') {
				return 'This conversation has no completed turn to cut a side conversation from — send a message first, then try /side again.'
			}
			const message = error instanceof Error ? error.message : String(error)
			return `The side conversation could not be started: ${message}`
		}

		/**
		 * Show one Session in the conversation area, through the shell's own
		 * navigation — the same call a session row makes, so history, the draft and
		 * the jump list follow it the way they follow a click.
		 * @param sessionId - the Session to show.
		 */
		function sideOpen(sessionId) {
			try {
				side.workspace?.openSession?.(sessionId)
			} catch (error) {
				console.warn('purifier: the side conversation could not open a Session', error)
			}
		}

		/**
		 * Put one side Session away: retract the declaration, then archive it. A fork
		 * is durable — the Host keeps every Session it has ever made — so "discard"
		 * is the archive set, which is where the shell puts a Session the user is
		 * done with and where this one is a step further from being resumed by
		 * accident. Running work is stopped on the way out, which is what the side
		 * conversation's Escape means when it arrives mid-turn.
		 * @param child - the side Session to put away.
		 */
		async function sidePutAway(child) {
			await sideDeclare('close', child, null)
			try {
				await side.workspace?.archiveSession?.(child, { stopActivity: true })
			} catch (error) {
				console.warn('purifier: the side conversation could not be put away', error)
			}
		}

		/** Forget the open side conversation, without touching the Session. */
		function sideClear() {
			side.parent = null
			side.child = null
			side.name = ''
		}

		/**
		 * Ask the question the command line carried, inside the side Session. The
		 * Session is taken through the shell's own retention — the same borrow its
		 * composer makes before it sends — so the message reaches a Session that is
		 * loaded and addressed, and the question is an ordinary queued turn.
		 * @param child - the side Session.
		 * @param question - what to ask.
		 */
		async function sideAsk(child, question) {
			const sessions = side.sessions
			if (sessions === null || question === '') return
			try {
				await sessions.using(child, { source: 'purifierSide' }, async (reference) => {
					const binding = await reference.ready
					const session = binding?.session
					if (session === undefined || typeof session.prompt !== 'function') return
					await session.prompt([{ type: 'text', text: question }], 'queue')
				})
			} catch (error) {
				console.warn('purifier: the side question could not be sent', error)
			}
		}

		/**
		 * Start a side conversation: cut the Session at its last completed turn,
		 * declare the child to the host half, open it, and ask the question there
		 * when the command line carried one.
		 *
		 * Nothing is decided about a child the host half has not answered for. The
		 * fork is durable and stands in the session list from the moment it exists,
		 * so a child whose declaration failed is put away again rather than left
		 * behind as a conversation with no guardrails and no way back.
		 * @param ctx - client root context.
		 * @param sessionId - the Session to cut.
		 * @param question - the inline question, or the empty string.
		 * @returns whether a side conversation was started, and why not when it was not.
		 */
		async function sideStart(ctx, sessionId, question) {
			if (TUNING.sideEnabled !== 1) {
				return { ok: false, reason: 'The side conversation is switched off in this bundle\'s Configure form.' }
			}
			if (typeof sessionId !== 'string' || sessionId === '') {
				return { ok: false, reason: 'No Session is open to cut a side conversation from.' }
			}
			if (side.child !== null) {
				return { ok: false, reason: 'A side conversation is already open — press Esc to return before starting another.' }
			}
			if (side.busy) return { ok: false, reason: 'A side conversation is already starting.' }
			const sessions = side.sessions
			const workspace = side.workspace
			if (sessions === null || workspace === null) {
				return { ok: false, reason: 'The shell provides no Session service to cut a side conversation with.' }
			}
			side.busy = true
			try {
				let child = null
				try {
					child = await sessions.fork({ sessionId, increaseTitle: false })
				} catch (error) {
					return { ok: false, reason: sideForkReason(error) }
				}
				if (typeof child !== 'string' || child === '') {
					return { ok: false, reason: 'The side conversation came back without a Session.' }
				}
				if (!await sideDeclare('open', child, sessionId)) {
					await sidePutAway(child)
					return { ok: false, reason: 'The host half did not answer for the side conversation, so it was put away again.' }
				}
				side.parent = sessionId
				side.child = child
				side.name = sideName(sessionId)
				// A note answers an attempt and this one has just been answered: the
				// refusal that said "already open" — or any other line the last command
				// left — is not what a reader should be told while a new side
				// conversation is opening.
				sideForget()
				sideOpen(child)
				sideDraw()
				if (question !== '') await sideAsk(child, question)
				return { ok: true, reason: '' }
			} finally {
				side.busy = false
			}
		}

		/**
		 * Go back to where the side conversation was cut from, and put it away. The
		 * record is cleared before the navigation, so the shell's own selection
		 * change is read as an ordinary return rather than as leaving a side
		 * conversation behind.
		 * @param ctx - client root context.
		 */
		async function sideReturn(ctx) {
			const child = side.child
			const parent = side.parent
			if (child === null) return
			sideClear()
			sideDraw()
			if (parent !== null) sideOpen(parent)
			await sidePutAway(child)
		}

		/**
		 * Put the open side conversation away without going anywhere: the
		 * conversation area has already moved on by itself, which is what the shell
		 * does when a Session row is clicked or another thread is opened.
		 * @param ctx - client root context.
		 */
		async function sideDiscard(ctx) {
			const child = side.child
			if (child === null) return
			sideClear()
			sideDraw()
			await sidePutAway(child)
		}

		/**
		 * Follow the shell's own selection. The line belongs to whichever Session is
		 * on screen, and a side conversation the user has navigated away from is put
		 * away rather than kept: it was cut for one question, and leaving it behind
		 * would make it a second thread to maintain.
		 */
		function sideWatch() {
			const here = sideHere()
			if (here === side.here) return
			side.here = here
			sideDraw()
			if (side.child !== null && here !== side.child && side.ctx !== null) void sideDiscard(side.ctx)
		}

		/**
		 * Whether the composer holds nothing to send. Escape is the shell's key too
		 * — it closes menus, leaves the vim layer's INSERT and stops a running turn
		 * — so this is what says the shell has nothing of its own to do with it. An
		 * open IME owns the key as well: a composition cancels with it.
		 * @returns whether the composer is empty and not composing.
		 */
		function sideQuiet() {
			const node = document.querySelector(SIDE_INPUT)
			if (node === null || node === undefined) return true
			if (typeof node.hasAttribute === 'function' && node.hasAttribute('data-composer-composing')) return false
			const text = typeof node.textContent === 'string' ? node.textContent : ''
			return text.trim() === ''
		}

		/**
		 * Watch for the gesture that leaves a side conversation — Escape at an empty
		 * composer. The listener sits on the window in the capture phase, ahead of
		 * the shell's own keymap, and speaks only while a side conversation is open
		 * and on screen; with none, Escape is the shell's and stays that way.
		 * @returns the disposer removing the listener.
		 */
		function sideWatchKeys() {
			const onKeyDown = (event) => {
				if (side.child === null || side.ctx === null) return
				if (event.isTrusted === false) return
				if (event.code !== 'Escape' || event.repeat === true) return
				if (event.ctrlKey === true || event.metaKey === true || event.altKey === true || event.shiftKey === true) return
				if (!sideReturnable() || !sideQuiet()) return
				event.preventDefault()
				event.stopPropagation()
				void sideReturn(side.ctx)
			}
			window.addEventListener('keydown', onKeyDown, true)
			return () => window.removeEventListener('keydown', onKeyDown, true)
		}

		/**
		 * The `/side` row in the shell's own slash menu: a client-owned command
		 * whose whole behavior is here, so the menu's row, its label and its
		 * availability follow this bundle and the command never becomes a model
		 * message. The bare invocation is the whole of what a client command may
		 * answer — the command-line source below carries the argument form. The
		 * registry is a peer plugin's, and a profile bundle may mount before it, so
		 * the row is registered when the service arrives rather than read once and
		 * lost.
		 * @param ctx - client root context.
		 */
		function sideCommand(ctx) {
			ctx.inject(['commandUi'], (scoped) => {
				const commands = scoped.get('commandUi')
				if (commands === null || commands === undefined || typeof commands.register !== 'function') return
				scoped.effect(() => commands.register({
					name: 'side',
					label: () => 'Side conversation',
					description: () => 'Ask a quick question without disturbing this conversation',
					// The row is offered where a side conversation may start: switched on,
					// none open, and a Session on screen. The refusals that need a reason
					// are said by the start itself, which is where the reason is known.
					available: (session) => TUNING.sideEnabled === 1 && side.child === null && typeof session?.sessionId === 'string',
					ui: {
						kind: 'action',
						run: (session) => {
							void sideStart(ctx, session.sessionId, '').then((answer) => {
								if (!answer.ok) sideSay(session.sessionId, answer.reason)
							})
						},
					},
				}), 'purifier: side command')
			})
		}

		/**
		 * The argument a `/side` line carries, or null when the line is not one.
		 * `/sidebar` is not `/side`, so the token has to end where the name does.
		 * @param line - the trimmed draft.
		 * @returns the question (the empty string for a bare token), or null.
		 */
		function sideQuestion(line) {
			const text = String(line ?? '').trim()
			if (text === '/side') return ''
			if (!text.startsWith('/side')) return null
			if (!/\s/.test(text.slice(5, 6))) return null
			return text.slice(5).trim()
		}

		/**
		 * The composer's claim over `/side `: the token stays in the draft, the
		 * argument is hinted after it, and the submit that follows is this feature's.
		 * @param ctx - client root context.
		 * @param session - the Session the line was typed in.
		 * @returns the claim outcome.
		 */
		function sideClaim(ctx, session) {
			return {
				claim: {
					name: 'side',
					token: '/side ',
					hint: '[question]',
					submit: async (args) => {
						const answer = await sideStart(ctx, session?.sessionId, String(args ?? '').trim())
						// A refusal returns to the composer as its notice, which is also
						// what leaves the draft in place to be corrected.
						return answer.ok ? { kind: 'success' } : { kind: 'error', text: answer.reason }
					},
				},
			}
		}

		/**
		 * The command line the row cannot carry: `/side <question>`.
		 *
		 * A client-owned command is bare by contract — the shell's own resolver
		 * answers an argued line with nothing, and a slash line nothing claims is
		 * sent as an ordinary prompt — so the argument form is a trigger source of
		 * this bundle's own, on the shell's own `/` trigger. It publishes no
		 * candidates (the row above is the menu's row) and claims the token on
		 * space, which is what leaves the argument hint on the composer and hands
		 * the text back here on submit. Like the registry above, the trigger
		 * pipeline belongs to a peer plugin, so the source joins it on arrival.
		 *
		 * Empty is still an answer, and it has to be a promised one: the pipeline
		 * chains `.then` on what `candidates` returns, so a bare `[]` throws where
		 * it is called. That throw lands inside one menu open, after the roster has
		 * been seeded pending and before any later source has been asked, so every
		 * group on the `/` menu — the shell's own commands, context and skills
		 * included — stays a skeleton row for as long as the menu is up. A source
		 * that is first in the roster and silent is therefore not a source that
		 * shows nothing; it is a source that takes the whole menu down with it.
		 * @param ctx - client root context.
		 */
		function sideSource(ctx) {
			ctx.inject(['inputTriggers'], (scoped) => {
				const triggers = scoped.get('inputTriggers')
				if (triggers === null || triggers === undefined || typeof triggers.registerSource !== 'function') return
				scoped.effect(() => triggers.registerSource({
					trigger: '/',
					name: 'purifier-side',
					showGroupTitle: false,
					candidates: async () => [],
					onPick: () => undefined,
					matchSpace: (session, token) => (token === '/side' ? sideClaim(ctx, session) : undefined),
					matchEnter: (session, line) => {
						const question = sideQuestion(line)
						if (question === null) return undefined
						// A bare token the menu's row did not take — a side conversation is
						// already open, or the command is switched off — is refused here
						// rather than left to become a prompt.
						if (question === '') {
							void sideStart(ctx, session?.sessionId, '').then((answer) => {
								if (!answer.ok) sideSay(session?.sessionId, answer.reason)
							})
							return 'handled'
						}
						return sideClaim(ctx, session)
					},
				}), 'purifier: side command line')
			})
		}

		/**
		 * The line's seat in the shell's own composer dock, beside the turn stats.
		 * It renders nothing until there is something to say, and the line it draws
		 * is pushed in from the record above: a seat that mounts later — the side
		 * Session's own dock, most of all — reads the line on mount, because the
		 * navigation that brought it there happened before React rendered it.
		 * @param props - the slot's session share; the dock is session-scoped.
		 * @returns the line, or null when there is nothing to say.
		 */
		function SideSeat(props) {
			const [line, setLine] = useState('')
			const sessionId = props?.sessionId

			useEffect(() => {
				const seat = { sessionId, set: setLine }
				sideSeats.add(seat)
				setLine(sideLine())
				// A seat arriving or leaving changes where the line lives: the element the
				// line keeps for itself is blanked while a dock holds one, and takes the
				// line back when the dock goes. Without this the line is drawn twice — in
				// the dock and in the corner of the page — for as long as the dock is up.
				sideDraw()
				return () => { sideSeats.delete(seat); sideDraw() }
			}, [sessionId])

			if (line === '') return null
			const returnable = sideReturnable()
			return jsx('div', {
				className: SIDE_CLASS,
				// The stylesheet's cursor is the same fact the handler is: a line with
				// somewhere to go reads as one.
				'data-return': returnable ? 'true' : 'false',
				// The line is a gesture only where it has somewhere to go: a refusal
				// is a sentence, and a click on one means nothing.
				onMouseDown: returnable
					? (event) => {
						event.preventDefault()
						if (side.ctx !== null) void sideReturn(side.ctx)
					}
					: undefined,
				children: jsx('span', { className: `${SIDE_CLASS}-text`, children: line }),
			})
		}

		/**
		 * Hang the corner box on the page: this bundle's own element, ahead of the
		 * shell's root like the other overlays, and taking no pointer events. It is
		 * the line's home until the shell renders a dock to hold it — and a blank
		 * Session, which renders no dock, is exactly where a refusal is worth
		 * reading.
		 */
		function sideMount() {
			const node = sideFallback.node
			const host = document.body
			if (node === null || host === null || host === undefined) return
			const root = document.getElementById?.('root') ?? null
			if (root !== null && typeof host.insertBefore === 'function') host.insertBefore(node, root)
			else host.appendChild(node)
		}

		/**
		 * Take what the side conversation is built from: the two services the fork
		 * and the navigation belong to, the shell's selection, the command surface
		 * and the keyboard. Every one of them is optional — a shell that mounts this
		 * bundle without a command registry is still a shell — so each arrival
		 * installs only what it can carry.
		 * @param ctx - client root context.
		 * @returns the disposer putting back everything this feature installed.
		 */
		function installSide(ctx) {
			if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}
			side.ctx = ctx
			const stopKeys = sideWatchKeys()
			if (typeof document.createElement === 'function') {
				const box = document.createElement('div')
				box.className = `${SIDE_CLASS}-fallback`
				box.setAttribute('aria-hidden', 'true')
				sideFallback.node = box
				sideMount()
			}

			ctx.inject(['sessions', 'uiWorkspace'], (scoped) => {
				side.sessions = scoped.get('sessions') ?? null
				const workspace = scoped.get('uiWorkspace') ?? null
				side.workspace = workspace
				const selection = workspace?.selection
				if (selection !== null && selection !== undefined && typeof selection.subscribe === 'function') {
					side.selection = selection
					side.here = sideHere()
					const stop = selection.subscribe(() => { sideWatch() })
					scoped.effect(() => () => stop(), 'purifier: side selection')
				}
				scoped.effect(() => () => {
					side.sessions = null
					side.workspace = null
					side.selection = null
					side.here = null
				}, 'purifier: side services')
				// The line is read against the selection, so it is drawn now that both
				// the services and that store exist.
				sideDraw()
			})

			sideCommand(ctx)
			sideSource(ctx)
			return () => {
				stopKeys()
				side.ctx = null
				if (side.timer !== 0) {
					window.clearTimeout(side.timer)
					side.timer = 0
				}
				sideClear()
				side.note = ''
				side.noteFor = null
				sideFallback.node?.remove?.()
				sideFallback.node = null
			}
		}

		/**
		 * The side conversation: one command in the slash menu, one source for the
		 * line's argument form, one status line in the composer dock, and the
		 * keyboard gesture that leaves.
		 */
		feature({
			id: 'side',
			effects: [{ label: 'purifier: side conversation', build: installSide }],
			slots: [{
				name: 'conversation.composer.dock',
				options: { name: 'conversation.composer.dock', id: 'purifier-side', order: 11 },
				occupant: SideSeat,
			}],
		})
		/* ------------------------------------------------------- the command line */

		/** Presentation hooks for the command line and its console; see the sheet. */
		const CMD_CLASS = 'dsh-purifier-cmd'

		/**
		 * Where the browser half runs a line. The host half registers this route
		 * behind the composition's trust fence; asking through it is the whole of
		 * what the mode wants from the host half — the page is served from the same
		 * origin, so the request is an ordinary same-origin fetch carrying the
		 * shell's own cookie, and the fence, not this half, decides who is answered.
		 */
		const CMD_ROUTE = '/purifier/exec'

		/** The composer's editable, the shell's published hook for it. */
		const CMD_INPUT = '[data-composer-input]'

		/** The card the mode is drawn on: the shell's own composer surface. */
		const CMD_CARD = '[data-composer-card]'

		/**
		 * The one control the mode takes over: the card's own action button, the
		 * arrow that sends a prompt. A command line is never a prompt, so a pointer
		 * press there runs the line instead — which is also what keeps the send path
		 * from handing the model a draft that starts with the mark.
		 */
		const CMD_RUN = "[data-composer-card] [class*='_standardControls'] ~ [class*='_primary']"

		/** The character that makes a line a command: the draft's own first one. */
		const CMD_MARK = '!'

		/** The attribute the card carries while the line under the caret is a command. */
		const CMD_ATTR = 'data-dsh-purifier-cmd'

		/** How many command lines the ↑ history keeps. */
		const CMD_HISTORY = 50

		/**
		 * What the ghost after the caret says while the line holds the mark and
		 * nothing else. It is the whole of the mode's teaching: one gesture opens
		 * it, and the two keys that end it are the two it names.
		 */
		const CMD_HINT = 'shell command · enter runs it · esc leaves'

		/** What the console says about a line that had nothing to run. */
		const CMD_EMPTY = 'Type a command after the ! — enter runs the line, esc leaves the mode.'

		/** The most of a command the console's header draws. */
		const CMD_LINE_MAX = 160

		/**
		 * How close to the foot of the output the reader has to be for the view to
		 * keep following it, in pixels. A reader who scrolled up to read something
		 * is left where they are; one at the foot watches the command write.
		 */
		const CMD_TAIL_SLACK = 8

		/**
		 * The mode and its console, as one record. It is not a model of the shell:
		 * the draft, the phase and the shell's own insertion actions arrive through
		 * the seat's projection and are kept here because the key listener, the
		 * history and the request all run outside the render.
		 */
		const cmd = {
			/** The draft the projection last carried. */
			draft: '',
			/** The submit machine's phase, as the projection reports it. */
			phase: 'plain',
			/** The shell's published input actions: how a line is written and cleared. */
			actions: null,
			/** The Session the composer on screen belongs to, or null when none does. */
			session: null,
			/** The mounted seat: the two setters and the box the hint is placed in. */
			seat: null,
			/** The ghost after the caret, empty when there is nothing to say. */
			hint: '',
			/** The run the console draws, or null when the console is closed. */
			run: null,
			/** The lines that have been run, oldest first. */
			history: [],
			/** Where ↑/↓ stands: an index into `history`, or −1 for the line being typed. */
			cursor: -1,
			/** The line the history walk started from, put back by walking past the end. */
			editing: '',
			/** The request in flight, or null. One command runs at a time. */
			call: null,
			/** How many runs this page has started: a run's identity, so a late answer finds its own. */
			started: 0,
		}

		/** The composer's editable surface, or null when none is on screen. */
		function cmdEditable() {
			const node = document.querySelector(CMD_INPUT)
			return node !== null && typeof node.getBoundingClientRect === 'function' ? node : null
		}

		/** Whether the composer owns the caret right now. */
		function cmdFocused(editable) {
			const active = document.activeElement
			return active !== null && active !== undefined && (active === editable || editable.contains(active))
		}

		/**
		 * Whether a draft is a command line. The mode is the mark: a line whose
		 * first character is `!` runs in the shell, whether it was typed there or
		 * pasted, and deleting the mark — or leaving the line — gives the composer
		 * back to the shell. Nothing else arms it, so an ordinary message that
		 * happens to carry a `!` further along its length is untouched.
		 * @param draft - the draft, as the projection carries it.
		 * @returns whether the line is a command.
		 */
		function cmdIsLine(draft) {
			return typeof draft === 'string' && draft.startsWith(CMD_MARK)
		}

		/**
		 * What a command line asks the shell to run: the line without its mark.
		 * @param draft - the draft, as the projection carries it.
		 * @returns the command.
		 */
		function cmdCommand(draft) {
			return cmdIsLine(draft) ? draft.slice(CMD_MARK.length) : ''
		}

		/**
		 * Whether the mode is live on this page right now: the knob is on, the
		 * composer holds a command line, and this half has somewhere to send it.
		 * @returns whether the mode answers.
		 */
		function cmdLive() {
			return TUNING.cmdEnabled === 1 && cmdIsLine(cmd.draft)
		}

		/**
		 * Mark the card the mode is drawn on. The attribute is this bundle's rather
		 * than a class on a shell element, so the sheet's rules can key on the one
		 * fact — the line under the caret is a command — and the shell's own
		 * rendering is never given a name it does not own.
		 * @param on - whether the composer currently holds a command line.
		 */
		function cmdCard(on) {
			const card = document.querySelector?.(CMD_CARD) ?? null
			if (card === null || typeof card.setAttribute !== 'function') return
			if (on) card.setAttribute(CMD_ATTR, '')
			else card.removeAttribute(CMD_ATTR)
		}

		/**
		 * Put the hint where the caret is, in the field's own type: the mark is one
		 * character wide, so the line that is left is the field's own remainder, and
		 * the box is capped to it the way the completion ghost is capped to its own
		 * line. Copied metrics rather than inherited ones, because the card is the
		 * shell's to re-dress at any time.
		 */
		function cmdPlaceHint() {
			const seat = cmd.seat
			if (seat === null || seat.hintBox === null || cmd.hint === '') return
			const editable = cmdEditable()
			if (editable === null || !cmdFocused(editable)) return
			const box = seat.hintBox
			const frame = box.offsetParent ?? box.parentElement
			if (frame === null || frame === undefined) return
			const selection = window.getSelection?.()
			if (selection === null || selection === undefined || selection.rangeCount !== 1) return
			const caret = selection.getRangeAt(0).getBoundingClientRect()
			// A caret with no box is a selection the engine could not measure: there
			// is nowhere true to draw, and guessing would draw on the wrong line.
			if (caret.width === 0 && caret.height === 0) return
			const style = window.getComputedStyle(editable)
			const rect = editable.getBoundingClientRect()
			const right = rect.right - (parseFloat(style.paddingRight) || 0)
			const origin = frame.getBoundingClientRect()
			box.style.fontFamily = style.fontFamily
			box.style.fontSize = style.fontSize
			box.style.fontWeight = style.fontWeight
			box.style.fontStyle = style.fontStyle
			box.style.lineHeight = style.lineHeight
			box.style.letterSpacing = style.letterSpacing
			box.style.left = `${Math.round(caret.left - origin.left)}px`
			box.style.top = `${Math.round(caret.top - origin.top)}px`
			box.style.maxWidth = `${Math.max(0, Math.round(right - caret.left))}px`
		}

		/**
		 * Draw what the mode says: the hint after the caret, and the console, in the
		 * Session it belongs to. A run is shown in the Session it was made in and
		 * nowhere else — the working directory and the output are that
		 * conversation's — and a line run with no Session at all, which is the stub
		 * page and no page at all, is shown wherever the composer is.
		 */
		function cmdDraw() {
			const seat = cmd.seat
			if (seat === null) return
			const run = cmd.run
			// The Session compared against is the one the composer carries now rather
			// than the one the seat mounted with: the shell keeps one composer across
			// a Session change, so a seat is not a Session's own for good.
			const mine = cmd.session === null || run === null || run.session === null || run.session === cmd.session
			seat.setHint(cmd.hint)
			seat.setRun(run !== null && mine ? run : null)
			cmdPlaceHint()
		}

		/**
		 * Follow the draft the projection carries. This is the whole of the mode's
		 * state: the mark is read here, the card is marked from it, and the hint and
		 * the console are redrawn for it — so a keystroke, a paste, a history walk
		 * and the shell's own clearing all arrive by the same road.
		 * @param draft - the draft the projection now carries.
		 * @param phase - the submit machine's phase.
		 * @param actions - the shell's published input actions.
		 * @param sessionId - the Session the composer belongs to.
		 */
		function cmdFollow(draft, phase, actions, sessionId) {
			cmd.draft = typeof draft === 'string' ? draft : ''
			cmd.phase = typeof phase === 'string' ? phase : 'plain'
			cmd.actions = actions ?? null
			cmd.session = typeof sessionId === 'string' ? sessionId : null
			const live = cmdLive()
			cmdCard(live)
			cmd.hint = live && cmd.draft === CMD_MARK ? CMD_HINT : ''
			// A line the user is writing is not a history position: the walk is over
			// the moment the draft is edited by hand, which is what leaves ↓ at the
			// end of the history returning the line it started from.
			if (live && cmd.cursor >= 0 && cmd.history[cmd.cursor] !== cmd.draft) cmd.cursor = -1
			cmdDraw()
		}

		/** Write one line into the composer, through the shell's own setter. */
		function cmdWrite(line) {
			const actions = cmd.actions
			if (actions === null || typeof actions.setDraft !== 'function') return
			actions.setDraft(line)
		}

		/**
		 * Close a console whose run has settled. A run still in flight has no close
		 * control at all: the panel is where its answer will be read, the deadline
		 * bounds the wait, and a command that was asked for is not thrown away by a
		 * click on its own frame.
		 */
		function cmdDismiss() {
			if (cmd.run === null) return
			cmd.run = null
			cmdDraw()
		}

		/**
		 * Say one refusal in the console. A refusal is not a run: the line stays in
		 * the composer to be corrected, and the console says why in the place the
		 * output would have been.
		 * @param line - the line that was refused.
		 * @param note - what to say about it.
		 */
		function cmdRefuse(line, note) {
			cmd.run = { session: cmd.session, line, state: 'refused', note }
			cmdDraw()
		}

		/**
		 * Run the line the composer holds.
		 *
		 * Nothing is decided by this half about whether the command may run: the
		 * route answers that, in the Session's own workspace, with the composition's
		 * executor and its budgets. What is decided here is that a command line is
		 * never a prompt — the draft is cleared the moment the request leaves, so no
		 * keystroke, click or shell gesture can send it to the model — and that one
		 * command runs at a time.
		 */
		function cmdRun() {
			if (cmd.run !== null && cmd.run.state === 'running') return
			const line = cmd.draft
			if (!cmdIsLine(line)) return
			const command = cmdCommand(line).trim()
			if (command === '') {
				cmdRefuse(line, CMD_EMPTY)
				return
			}
			if (cmd.history[cmd.history.length - 1] !== line) cmd.history.push(line)
			if (cmd.history.length > CMD_HISTORY) cmd.history.splice(0, cmd.history.length - CMD_HISTORY)
			cmd.cursor = -1
			cmd.editing = ''
			cmdWrite('')
			cmd.started += 1
			cmd.run = { session: cmd.session, line, state: 'running', started: cmd.started, stdout: '', stderr: '' }
			cmdDraw()
			void cmdAsk(command, cmd.session)
		}

		/**
		 * Leave the line without running it: the composer is emptied and the mode
		 * with it. Escape is not taken — it is still the shell's key, so a menu it
		 * owns closes and the two-press stop still reaches the run — which is why
		 * this clears the draft rather than swallowing the gesture.
		 */
		function cmdLeave() {
			cmd.cursor = -1
			cmd.editing = ''
			cmdWrite('')
		}

		/**
		 * Walk the history, with the line being typed as the working buffer: `↑`
		 * from a fresh line steps to the newest command, `↓` past it puts the line
		 * back, which is what every shell's own history does.
		 * @param delta - −1 for `↑`, 1 for `↓`.
		 */
		function cmdWalk(delta) {
			const history = cmd.history
			if (history.length === 0) return
			if (cmd.cursor === -1) {
				cmd.editing = cmd.draft
				if (delta > 0) return
				cmd.cursor = history.length - 1
			} else {
				const at = cmd.cursor + delta
				if (at < 0) return
				cmd.cursor = at > history.length - 1 ? -1 : at
			}
			const line = cmd.cursor === -1 ? cmd.editing : history[cmd.cursor]
			cmdWrite(line === '' ? CMD_MARK : line)
		}

		/**
		 * A fence that no line of the text can close: one backtick longer than the
		 * longest run of backticks the text carries, and never shorter than three.
		 * @param text - what the fence will hold.
		 * @returns the fence.
		 */
		function cmdFence(text) {
			let longest = 0
			for (const run of String(text).match(/`+/g) ?? []) longest = Math.max(longest, run.length)
			return '`'.repeat(Math.max(3, longest + 1))
		}

		/**
		 * One settled run, as the text a message can carry: what was run, how it
		 * ended and where, and both streams fenced apart. This is what the model is
		 * shown when the reader hands the run over, so it says everything the
		 * console says and nothing it does not.
		 * @param run - a settled run.
		 * @returns the block.
		 */
		function cmdBlock(run) {
			const command = cmdCommand(run.line).trim()
			const facts = [cmdStateText(run)]
			if (typeof run.cwd === 'string' && run.cwd !== '') facts.push(`in ${run.cwd}`)
			if (run.truncated === true) facts.push('output cut')
			const parts = [`Output of \`${command}\` (${facts.join(', ')}):`]
			const fenced = (label, text) => {
				const fence = cmdFence(text)
				parts.push(`${label === '' ? '' : `${label}:\n`}${fence}text\n${text.replace(/\n$/, '')}\n${fence}`)
			}
			if (run.stdout !== '') fenced('', run.stdout)
			if (run.stderr !== '') fenced('stderr', run.stderr)
			if (run.stdout === '' && run.stderr === '') parts.push('(no output)')
			return parts.join('\n')
		}

		/**
		 * Whether a run can be handed to the model: it ran and it settled. A
		 * refusal never ran and a run whose answer never arrived has nothing true to
		 * say, so neither offers it.
		 * @param run - the run on screen.
		 * @returns whether the console offers the hand-over.
		 */
		function cmdHandable(run) {
			return run !== null && run.state === 'done' && (run.note ?? '') === ''
		}

		/**
		 * Put the run on screen into the draft, so the reader can ask about it.
		 *
		 * Nothing is sent: the run lands in the composer as text the reader reads,
		 * edits and sends — the command line's promise that the model is never told
		 * anything is kept by handing the reader the words, not by sending them. A
		 * draft the reader was writing keeps its words and takes the block after
		 * them; a command line still being written is not a message, so it gives
		 * way, and it is kept in the history the arrows walk.
		 */
		function cmdHandOver() {
			const run = cmd.run
			if (!cmdHandable(run)) return
			const block = cmdBlock(run)
			const draft = cmd.draft
			if (cmdIsLine(draft) && cmdCommand(draft).trim() !== '' && cmd.history[cmd.history.length - 1] !== draft) {
				cmd.history.push(draft)
				if (cmd.history.length > CMD_HISTORY) cmd.history.splice(0, cmd.history.length - CMD_HISTORY)
			}
			const keep = cmdIsLine(draft) || draft.trim() === '' ? '' : `${draft.replace(/\s+$/, '')}\n\n`
			cmd.cursor = -1
			cmd.editing = ''
			cmdWrite(`${keep}${block}\n\n`)
			cmd.run = null
			cmdDraw()
			cmdEditable()?.focus?.()
		}

		/** Milliseconds, as the console's foot reads them. */
		function cmdDuration(ms) {
			if (!Number.isFinite(ms) || ms < 0) return ''
			if (ms < 950) return `${Math.round(ms)}ms`
			return `${(ms / 1000).toFixed(ms < 9500 ? 2 : 0)}s`
		}

		/** What the console's header says the run is doing, or did. */
		function cmdStateText(run) {
			if (run.state === 'running') return 'running…'
			if (run.state === 'refused') return 'not run'
			if (run.timedOut === true) {
				const seconds = Number.isFinite(run.timeoutMs) ? Math.round(run.timeoutMs / 1000) : 0
				return seconds > 0 ? `timed out after ${seconds}s` : 'timed out'
			}
			if (Number.isFinite(run.exitCode)) return `exit ${run.exitCode}`
			if (typeof run.signal === 'string' && run.signal !== '') return `stopped by ${run.signal}`
			return 'no exit'
		}

		/** What the console's foot says about where and how long. */
		function cmdFootText(run) {
			const parts = []
			if (typeof run.cwd === 'string' && run.cwd !== '') parts.push(`in ${run.cwd}`)
			const took = cmdDuration(run.durationMs)
			if (took !== '') parts.push(took)
			if (run.truncated === true) parts.push('output cut to the knob')
			return parts.join(' · ')
		}

		/**
		 * The sentence a refusal from the host half is read as. The host names its
		 * refusals by code, because the answer is also a log line; this is where a
		 * code becomes something a reader can act on.
		 * @param reason - the code the host half answered with.
		 * @returns the line.
		 */
		function cmdReason(reason) {
			if (reason === 'off') return 'The command line is switched off in this bundle\'s Configure form.'
			if (reason === 'unavailable') return 'This composition has no shell executor, so there is nothing to run a command with.'
			if (reason === 'bad-request') return 'The host half could not read that line.'
			if (reason === 'too-large') return 'That command is too long to send.'
			return `The command could not be run: ${reason}`
		}

		/**
		 * Turn the host half's answer into the console's record, whatever it says —
		 * an answer that never arrived, a refusal, an execution that failed, and an
		 * exit code that is not zero are four different lines, and none of them is
		 * an error on this side of the wire.
		 * @param run - the run that was drawn while the request was out.
		 * @param answer - the parsed body, or null when nothing usable came back.
		 * @returns the record to draw.
		 */
		function cmdSettle(run, answer) {
			if (answer === null || typeof answer !== 'object') {
				return { ...run, state: 'done', note: 'The host half did not answer.' }
			}
			if (answer.ok !== true) {
				const reason = typeof answer.reason === 'string' && answer.reason !== '' ? answer.reason : 'error'
				return { ...run, state: 'done', note: cmdReason(reason) }
			}
			return {
				...run,
				state: 'done',
				note: '',
				cwd: typeof answer.cwd === 'string' ? answer.cwd : '',
				exitCode: Number.isFinite(answer.exitCode) ? answer.exitCode : null,
				signal: typeof answer.signal === 'string' ? answer.signal : '',
				timedOut: answer.timedOut === true,
				timeoutMs: Number.isFinite(answer.timeoutMs) ? answer.timeoutMs : 0,
				durationMs: Number.isFinite(answer.durationMs) ? answer.durationMs : 0,
				truncated: answer.truncated === true,
				stdout: typeof answer.stdout === 'string' ? answer.stdout : '',
				stderr: typeof answer.stderr === 'string' ? answer.stderr : '',
			}
		}

		/**
		 * Keep the output's foot in view while the command writes, if that is where
		 * the reader was. Measured before the redraw and applied on the next frame,
		 * after React has put the new text in: a reader who scrolled up stays put.
		 * @param draw - the redraw that adds the new text.
		 */
		function cmdFollowTail(draw) {
			const out = document.querySelector?.(`.${CMD_CLASS}-out`) ?? null
			const stuck = out === null || typeof out.scrollHeight !== 'number'
				|| out.scrollHeight - out.scrollTop - out.clientHeight <= CMD_TAIL_SLACK
			draw()
			if (!stuck) return
			requestAnimationFrame(() => {
				const next = document.querySelector?.(`.${CMD_CLASS}-out`) ?? null
				if (next !== null && typeof next.scrollHeight === 'number') next.scrollTop = next.scrollHeight
			})
		}

		/**
		 * Add what the command just wrote to the run on screen. Only the run this
		 * request started is written to: a console closed or replaced while the
		 * request was out takes nothing from it.
		 * @param run - the run the request was made for.
		 * @param delta - the new text of each stream.
		 */
		function cmdAppend(run, delta) {
			const current = cmd.run
			if (current === null || current.state !== 'running' || current.started !== run?.started) return
			const stdout = typeof delta?.stdout === 'string' ? delta.stdout : ''
			const stderr = typeof delta?.stderr === 'string' ? delta.stderr : ''
			if (stdout === '' && stderr === '') return
			cmd.run = { ...current, stdout: current.stdout + stdout, stderr: current.stderr + stderr }
			cmdFollowTail(cmdDraw)
		}

		/**
		 * Read a streamed answer: one JSON value per line, the output as the command
		 * writes it and then the answer itself. A line that does not parse is
		 * skipped rather than fatal — the last line is the authority, and it says
		 * everything the lines before it did.
		 * @param body - the response's readable stream.
		 * @param onOutput - receives each output line.
		 * @returns the answer, or null when the stream ended without one.
		 */
		async function cmdReadStream(body, onOutput) {
			const reader = body.getReader()
			const decoder = new TextDecoder()
			let buffered = ''
			let answer = null
			const take = (line) => {
				if (line.trim() === '') return
				let value = null
				try {
					value = JSON.parse(line)
				} catch {
					return
				}
				if (value === null || typeof value !== 'object') return
				if (value.type === 'output') onOutput(value)
				else if (value.type === 'result') {
					const { type: _type, ...rest } = value
					answer = rest
				}
			}
			for (;;) {
				const { done, value } = await reader.read()
				if (done) break
				buffered += decoder.decode(value, { stream: true })
				let at = buffered.indexOf('\n')
				while (at >= 0) {
					take(buffered.slice(0, at))
					buffered = buffered.slice(at + 1)
					at = buffered.indexOf('\n')
				}
			}
			take(buffered + decoder.decode())
			return answer
		}

		/**
		 * Ask the host half to run one command, in the Session it was typed in. The
		 * request is abandoned when the page stops waiting for it — the seat
		 * unmounted, which is the page going away — and that closes the connection,
		 * which is what stops the command on the host. A console closed by hand is
		 * not one of these: a run that is already out is left to finish, and its
		 * answer simply has nowhere to be drawn.
		 * @param command - the command, without the mark.
		 * @param session - the Session the line was typed in, read at dispatch.
		 */
		async function cmdAsk(command, session) {
			const call = new AbortController()
			cmd.call = call
			const asked = cmd.run
			let answer = null
			try {
				// The run is asked for as a stream, and read as one when the host
				// half answers with one: a host half that predates the stream answers
				// the whole run as JSON, and that is read the old way.
				const response = await window.fetch(CMD_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ sessionId: session, command, stream: true }),
					signal: call.signal,
				})
				const type = String(response.headers?.get?.('content-type') ?? '')
				if (!response.ok) answer = null
				else if (type.includes('ndjson') && typeof response.body?.getReader === 'function') {
					answer = await cmdReadStream(response.body, (delta) => cmdAppend(asked, delta))
				} else answer = await response.json()
			} catch {
				// Aborted, offline or refused: the console says so, and the composer
				// is not waiting on this — the line was cleared when it was sent.
				answer = null
			}
			if (cmd.call === call) cmd.call = null
			if (call.signal.aborted) return
			const run = cmd.run
			if (run === null || run.state !== 'running' || run.started !== asked?.started) return
			cmd.run = cmdSettle(run, answer)
			cmdFollowTail(cmdDraw)
		}

		/**
		 * Watch the composer while the seat is mounted: the three keys the mode
		 * owns, and the control it takes over.
		 *
		 * The listener sits on the window in the capture phase, ahead of the
		 * composer's own keymap — that keymap is Lexical commands dispatched from a
		 * listener on the editable, so a capture-phase listener above the editable
		 * is what gets to answer Enter first. Every key here is read against the
		 * draft the projection last carried, so a line that is not a command is
		 * never touched: Enter sends it, Escape is the shell's, and the arrows move
		 * the caret the way they always did.
		 * @returns the disposer removing every listener.
		 */
		function cmdWatch() {
			const owned = (event) => event.ctrlKey !== true && event.altKey !== true && event.metaKey !== true
			const onKeyDown = (event) => {
				if (event.isTrusted === false) return
				if (!cmdLive()) return
				const editable = cmdEditable()
				if (editable === null) return
				// The mark is the contract. A line that starts with `!` is a command line
				// wherever the caret is — the hint above it says Enter runs it, and a
				// reader who leaves the field to read the line back presses exactly that.
				// An ordinary draft keeps the old rule: its Enter belongs to the shell.
				if (!cmdFocused(editable) && !cmdIsLine(cmd.draft)) return
				if (typeof editable.hasAttribute === 'function' && editable.hasAttribute('data-composer-composing')) return
				if (event.isComposing === true) return
				if (event.code === 'Enter' && owned(event) && event.shiftKey !== true) {
					// Repeat is left alone: holding Enter is one command, not a burst.
					if (event.repeat === true) {
						event.preventDefault()
						event.stopPropagation()
						return
					}
					event.preventDefault()
					event.stopPropagation()
					cmdRun()
					return
				}
				if (event.code === 'Escape' && owned(event) && event.shiftKey !== true) {
					// Left to the shell: it closes its menus and counts its stop
					// presses, and the line it was holding is simply gone.
					cmdLeave()
					return
				}
				if ((event.code === 'ArrowUp' || event.code === 'ArrowDown') && owned(event)) {
					// A command that spans lines is a script, and its arrows belong to
					// the caret: the walk is for the one-line command the mode is for.
					if (cmd.draft.includes('\n')) return
					event.preventDefault()
					event.stopPropagation()
					cmdWalk(event.code === 'ArrowUp' ? -1 : 1)
				}
			}
			/**
			 * The send button, in a command line: the click is taken before the
			 * shell's own handler can see it, and the line is run instead of sent.
			 */
			const onPress = (event) => {
				if (event.isTrusted === false) return
				if (!cmdLive()) return
				const target = event.target
				if (target === null || target === undefined || typeof target.closest !== 'function') return
				if (target.closest(CMD_RUN) === null) return
				event.preventDefault()
				event.stopPropagation()
				if (event.type === 'click') cmdRun()
			}
			window.addEventListener('keydown', onKeyDown, true)
			window.addEventListener('mousedown', onPress, true)
			window.addEventListener('click', onPress, true)
			return () => {
				window.removeEventListener('keydown', onKeyDown, true)
				window.removeEventListener('mousedown', onPress, true)
				window.removeEventListener('click', onPress, true)
			}
		}

		/**
		 * The console: what was asked, what is happening to it, and what came back.
		 * It is drawn in the composer card's floating overlay, above the card, in
		 * the shell's own menu material — the one surface a floating panel of this
		 * shell is made of — and it takes the pointer only where it is read.
		 * @param run - the run to draw.
		 * @returns the panel.
		 */
		function cmdConsole(run) {
			const line = run.line.length > CMD_LINE_MAX ? `${run.line.slice(0, CMD_LINE_MAX)}…` : run.line
			const children = [
				jsxs('div', {
					key: 'head',
					className: `${CMD_CLASS}-head`,
					children: [
						jsx('span', { key: 'line', className: `${CMD_CLASS}-line`, children: line }),
						jsx('span', { key: 'state', className: `${CMD_CLASS}-state`, children: cmdStateText(run) }),
						!cmdHandable(run) ? null : jsx('span', {
							key: 'hand',
							className: `${CMD_CLASS}-hand`,
							role: 'button',
							title: 'Put this run into the draft, to ask the model about it',
							// Same as the close: the pointer must not take the caret out of
							// the composer on its way here, and the draft is where it goes.
							onMouseDown: (event) => { event.preventDefault(); cmdHandOver() },
							children: 'to draft',
						}),
						run.state === 'running' ? null : jsx('span', {
							key: 'close',
							className: `${CMD_CLASS}-close`,
							role: 'button',
							title: 'Close',
							// The pointer must not take the caret out of the composer on
							// its way to the console, which is what the click is for.
							onMouseDown: (event) => { event.preventDefault(); cmdDismiss() },
							children: '×',
						}),
					],
				}),
			]
			if (typeof run.note === 'string' && run.note !== '') {
				children.push(jsx('div', { key: 'note', className: `${CMD_CLASS}-note`, children: run.note }))
			}
			if (typeof run.stdout === 'string' && run.stdout !== '') {
				children.push(jsx('pre', { key: 'out', className: `${CMD_CLASS}-out`, children: run.stdout }))
			}
			if (typeof run.stderr === 'string' && run.stderr !== '') {
				children.push(jsx('div', { key: 'err-label', className: `${CMD_CLASS}-label`, children: 'stderr' }))
				children.push(jsx('pre', { key: 'err', className: `${CMD_CLASS}-err`, children: run.stderr }))
			}
			if (run.state === 'done' && run.stdout === '' && run.stderr === '' && (run.note ?? '') === '') {
				children.push(jsx('div', { key: 'quiet', className: `${CMD_CLASS}-note`, children: 'No output.' }))
			}
			const foot = cmdFootText(run)
			if (foot !== '') children.push(jsx('div', { key: 'foot', className: `${CMD_CLASS}-foot`, children: foot }))
			// The one thing a reader wants off this panel without reading it: did
			// the command work. A refusal is not a failure — it never ran — so it
			// carries no exit state at all.
			const exit = run.state !== 'done' || !Number.isFinite(run.exitCode)
				? undefined
				: run.exitCode === 0 ? 'ok' : 'fail'
			return jsxs('div', {
				className: CMD_CLASS,
				'data-state': run.state,
				'data-exit': exit,
				children,
			})
		}

		/**
		 * The mode's seat in the composer card: the hint that stands after the caret
		 * while the line holds nothing but its mark, and the console that carries the
		 * last command this page ran. Both are placed by script inside the card's
		 * own floating overlay — the slot the shell declares for entries that belong
		 * to the card without being part of its flow — so the editable is never
		 * written into and nothing about the shell's layout moves.
		 * @param props - the slot's standard session share: the input hook and the
		 * shell's input actions.
		 * @returns the layer the hint and the console are drawn in.
		 */
		function CommandSeat(props) {
			const hintBox = useRef(null)
			const [hint, setHint] = useState('')
			const [run, setRun] = useState(null)
			const draft = props.useInput((state) => state.draft)
			const phase = props.useInput((state) => state.phase)
			const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : null

			useEffect(() => {
				const node = hintBox.current
				if (node === null || node === undefined || typeof window === 'undefined') return () => {}
				const seat = { hintBox: node, setHint, setRun }
				cmd.seat = seat
				cmdFollow(draft, phase, props.inputActions, sessionId)
				return () => {
					if (cmd.seat === seat) cmd.seat = null
					// The seat is the composer's own: with it gone there is no line for
					// the mode to read, so the listeners above it stand down rather than
					// answering for a draft nobody can see.
					cmd.draft = ''
					cmd.actions = null
					cmd.hint = ''
					cmdCard(false)
				}
			}, [])

			useEffect(() => {
				cmdFollow(draft, phase, props.inputActions, sessionId)
			}, [draft, phase, props.inputActions, sessionId])

			return jsxs('div', {
				className: `${CMD_CLASS}-layer`,
				children: [
					// The hint is dress, not content: it names two keys and stands where
					// the caret is, so it is hidden from anything reading the page.
					jsx('div', {
						key: 'hint',
						ref: hintBox,
						className: `${CMD_CLASS}-hint`,
						'aria-hidden': 'true',
						children: hint,
					}),
					run === null ? null : jsx('div', { key: 'console', className: `${CMD_CLASS}-holder`, children: cmdConsole(run) }),
				],
			})
		}

		/**
		 * Take the keyboard and the one control the mode drives. Every listener is
		 * installed once for the page and reads the record the seat keeps current,
		 * which is what lets the mode follow the composer across Sessions without
		 * reinstalling anything.
		 * @returns the disposer putting back everything this feature installed.
		 */
		function installCommand() {
			if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}
			const stopKeys = cmdWatch()
			return () => {
				stopKeys()
				const call = cmd.call
				cmd.call = null
				if (call !== null) call.abort()
				cmdCard(false)
				cmd.hint = ''
				cmd.seat = null
				cmd.run = null
				cmd.cursor = -1
				cmd.editing = ''
			}
		}

		/**
		 * The command line: the `!` mode of the composer, the hint that opens it,
		 * the console that answers it, and the history its arrows walk. Nothing here
		 * reaches the model — the whole of the mode is a shell of the reader's own,
		 * in the Session's workspace.
		 */
		feature({
			id: 'command',
			effects: [{ label: 'purifier: command line', build: () => installCommand() }],
			slots: [{
				name: 'conversation.input.overlay',
				options: { name: 'conversation.input.overlay', id: 'purifier-cmd', order: 11 },
				occupant: CommandSeat,
			}],
		})
		/* --------------------------------------------------------- the core board */

		/**
		 * What a purifier core run is doing, in the session head.
		 *
		 * `core_run` blocks until its run settles, and a run is minutes of child
		 * agents: while it is out, the conversation shows one tool call that says
		 * nothing, and when it comes back the answer is a report written for the
		 * model. The board is the reader's view of the same run — the objective, one
		 * row per node with its state as the engine moves it, the attempts a repair
		 * took, and the verifier's verdict — as a control in the head beside the
		 * shell's own background-jobs list, which is the shape a "what is running in
		 * this Session" control already has here.
		 *
		 * The plan is the host's: the engine posts every move of it to a board the
		 * bundle's host row reads back on `/purifier/core`. A Session that never
		 * declared a plan answers null and draws nothing. The board is read once
		 * when it mounts, again whenever the Session starts or stops running, and
		 * every `CORE_POLL_MS` while either the Session or the plan says it is still
		 * going — so a page whose Sessions are idle asks nothing at all.
		 */

		/** Presentation hooks for the board; see the sheet. */
		const CORE_CLASS = 'dsh-purifier-core'

		/** Where the board is read. */
		const CORE_ROUTE = '/purifier/core'

		/** How often a live run is read again, in milliseconds. */
		const CORE_POLL_MS = 1500

		/** The node states that are settled — what the trigger's count counts. */
		const CORE_SETTLED = new Set(['success', 'partial', 'unverified', 'failure', 'blocked', 'skipped'])

		/**
		 * The boards on screen, as one record: the Session list a running flag is
		 * read from, and every mounted seat, so a Session that starts or stops
		 * running wakes the seat drawing it.
		 */
		const coreBoard = {
			sessions: null,
			seats: new Set(),
		}

		/**
		 * Whether a Session is running, from the shell's own Session list.
		 * @param sessionId - the Session.
		 * @returns whether the list says it is running.
		 */
		function coreRunning(sessionId) {
			return coreBoard.sessions?.list?.getSnapshot?.()?.byId?.[sessionId]?.running === true
		}

		/**
		 * Whether a plan is still going, by its own account.
		 * @param board - the plan as the host posted it.
		 * @returns whether its phase is one with work out.
		 */
		function coreLive(board) {
			return board !== null && (board.phase === 'running' || board.phase === 'verifying')
		}

		/**
		 * Read one Session's plan from the host half.
		 * @param sessionId - the Session.
		 * @param signal - aborted when the seat stops waiting.
		 * @returns the plan, or null when there is none to draw — including when
		 * the host half refused, failed, or never answered.
		 */
		async function coreRead(sessionId, signal) {
			try {
				const response = await window.fetch(CORE_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ session: sessionId }),
					signal,
				})
				if (!response.ok) return null
				const answer = await response.json()
				if (answer === null || typeof answer !== 'object' || answer.ok !== true) return null
				const board = answer.board
				return board !== null && typeof board === 'object' && Array.isArray(board.nodes) ? board : null
			} catch {
				// Offline, aborted, or not JSON: a board that cannot be read is a
				// board that is not drawn, and the next wake asks again.
				return null
			}
		}

		/**
		 * Read a seat's plan now, and keep reading while it is live. One read is out
		 * per seat at a time; a wake that lands while one is out is answered by it.
		 * @param seat - the mounted seat.
		 */
		function corePull(seat) {
			if (!seat.alive) return
			if (seat.timer !== 0) {
				window.clearTimeout(seat.timer)
				seat.timer = 0
			}
			if (TUNING.coreBoardEnabled !== 1) {
				seat.set(null)
				return
			}
			if (seat.call !== null) return
			const call = new AbortController()
			seat.call = call
			void coreRead(seat.sessionId, call.signal).then((board) => {
				if (seat.call === call) seat.call = null
				if (!seat.alive || call.signal.aborted) return
				seat.set(board)
				if (coreRunning(seat.sessionId) || coreLive(board)) {
					seat.timer = window.setTimeout(() => { seat.timer = 0; corePull(seat) }, CORE_POLL_MS)
				}
			})
		}

		/**
		 * Wake every seat whose Session started or stopped running: the start is
		 * when a run may begin, and the stop is when the last of it has to be read.
		 */
		function coreWake() {
			for (const seat of coreBoard.seats) {
				const running = coreRunning(seat.sessionId)
				if (running === seat.running) continue
				seat.running = running
				corePull(seat)
			}
		}

		/**
		 * What the trigger and the head say the run is doing.
		 * @param board - the plan.
		 * @returns the words.
		 */
		function corePhaseText(board) {
			if (board.phase === 'running') return 'running…'
			if (board.phase === 'verifying') return 'verifying…'
			if (board.phase === 'planned') return 'planned'
			const verdict = board.verdict?.verdict
			if (verdict === 'keep') return 'verified'
			if (verdict === 'reject') return 'rejected'
			return 'settled'
		}

		/**
		 * One node's row: its state, its id, what it found or what it was for, how
		 * many attempts it took, and what it waited on.
		 * @param node - one node as the plan carries it.
		 * @returns the row.
		 */
		function coreNodeRow(node) {
			const summary = typeof node.summary === 'string' && node.summary !== '' ? node.summary : node.goal
			const after = Array.isArray(node.dependsOn) && node.dependsOn.length > 0 ? `after ${node.dependsOn.join(', ')}` : ''
			const attempts = Number.isFinite(node.attempts) && node.attempts > 1 ? `×${node.attempts}` : ''
			return jsxs('li', {
				key: node.id,
				className: `${CORE_CLASS}-node`,
				'data-state': node.state,
				children: [
					jsx('span', { key: 'dot', className: `${CORE_CLASS}-dot`, 'aria-hidden': 'true' }),
					jsxs('span', {
						key: 'main',
						className: `${CORE_CLASS}-main`,
						children: [
							jsxs('span', {
								key: 'primary',
								className: `${CORE_CLASS}-primary`,
								children: [
									jsx('span', { key: 'id', className: `${CORE_CLASS}-id`, children: node.id }),
									jsx('span', { key: 'state', className: `${CORE_CLASS}-state`, children: node.state }),
									attempts === '' ? null : jsx('span', { key: 'attempts', className: `${CORE_CLASS}-attempts`, children: attempts }),
								],
							}),
							jsx('span', { key: 'summary', className: `${CORE_CLASS}-summary`, title: summary, children: summary }),
							after === '' ? null : jsx('span', { key: 'after', className: `${CORE_CLASS}-after`, children: after }),
						],
					}),
				],
			})
		}

		/**
		 * The open board: the run's mode, where it is, what it is for, a row per
		 * node in the order the plan declares them, and the verdict when there is
		 * one.
		 * @param board - the plan.
		 * @returns the menu.
		 */
		function coreMenu(board) {
			const verdict = board.verdict
			const reasons = Array.isArray(verdict?.reasons) ? verdict.reasons.filter(item => typeof item === 'string' && item !== '') : []
			const missing = Array.isArray(verdict?.missing) ? verdict.missing.filter(item => typeof item === 'string' && item !== '') : []
			return jsxs('div', {
				className: `${CORE_CLASS}-menu`,
				role: 'dialog',
				'aria-label': 'Purifier core run',
				children: [
					jsxs('div', {
						key: 'head',
						className: `${CORE_CLASS}-head`,
						children: [
							jsx('span', { key: 'mode', className: `${CORE_CLASS}-mode`, children: String(board.mode ?? '') }),
							jsx('span', { key: 'phase', className: `${CORE_CLASS}-phase`, 'data-phase': board.phase, children: corePhaseText(board) }),
						],
					}),
					jsx('div', { key: 'objective', className: `${CORE_CLASS}-objective`, children: String(board.objective ?? '') }),
					jsx('ul', { key: 'nodes', className: `${CORE_CLASS}-nodes`, children: board.nodes.map(coreNodeRow) }),
					verdict === undefined || verdict === null ? null : jsxs('div', {
						key: 'verdict',
						className: `${CORE_CLASS}-verdict`,
						'data-verdict': verdict.verdict,
						children: [
							jsx('span', { key: 'word', className: `${CORE_CLASS}-verdictWord`, children: `verifier: ${verdict.verdict}` }),
							reasons.length === 0 ? null : jsx('span', { key: 'reasons', className: `${CORE_CLASS}-reasons`, children: reasons.join('; ') }),
							missing.length === 0 ? null : jsx('span', { key: 'missing', className: `${CORE_CLASS}-reasons`, children: `missing: ${missing.join('; ')}` }),
						],
					}),
				],
			})
		}

		/**
		 * The board's seat in the session head: a trigger that says how far the run
		 * has got, and the board it opens. It draws nothing for a Session with no
		 * plan, so every other Session's head is exactly the shell's.
		 * @param props - the slot's session share.
		 * @returns the control, or null when there is no plan to show.
		 */
		function CoreBoardSeat(props) {
			const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : null
			const [board, setBoard] = useState(null)
			const [open, setOpen] = useState(false)
			const root = useRef(null)

			useEffect(() => {
				if (sessionId === null || typeof window === 'undefined') return () => {}
				const seat = { sessionId, set: setBoard, timer: 0, call: null, alive: true, running: coreRunning(sessionId) }
				coreBoard.seats.add(seat)
				corePull(seat)
				return () => {
					seat.alive = false
					coreBoard.seats.delete(seat)
					if (seat.timer !== 0) window.clearTimeout(seat.timer)
					seat.call?.abort()
				}
			}, [sessionId])

			useEffect(() => {
				if (!open || typeof window === 'undefined') return () => {}
				// A press anywhere else closes the board, the way the shell's own
				// popovers close; Escape closes it and is taken, because an open
				// board is the thing the key is for until it is gone.
				const onPress = (event) => {
					const node = root.current
					if (node !== null && typeof node.contains === 'function' && node.contains(event.target)) return
					setOpen(false)
				}
				const onKey = (event) => {
					if (event.key !== 'Escape') return
					event.preventDefault()
					event.stopPropagation()
					setOpen(false)
				}
				window.addEventListener('pointerdown', onPress, true)
				window.addEventListener('keydown', onKey, true)
				return () => {
					window.removeEventListener('pointerdown', onPress, true)
					window.removeEventListener('keydown', onKey, true)
				}
			}, [open])

			if (TUNING.coreBoardEnabled !== 1 || board === null || board.nodes.length === 0) return null
			const settled = board.nodes.filter(node => CORE_SETTLED.has(node.state)).length
			return jsxs('div', {
				ref: root,
				className: CORE_CLASS,
				'data-phase': board.phase,
				children: [
					jsxs('button', {
						key: 'trigger',
						type: 'button',
						className: `${CORE_CLASS}-trigger`,
						'aria-expanded': open ? 'true' : 'false',
						title: String(board.objective ?? ''),
						onClick: () => setOpen(!open),
						children: [
							jsx('span', { key: 'dot', className: `${CORE_CLASS}-triggerDot`, 'aria-hidden': 'true' }),
							jsx('span', { key: 'label', className: `${CORE_CLASS}-label`, children: 'core' }),
							jsx('span', { key: 'count', className: `${CORE_CLASS}-count`, children: `${settled}/${board.nodes.length}` }),
							jsx('span', { key: 'chevron', className: `${CORE_CLASS}-chevron`, 'aria-hidden': 'true' }),
						],
					}),
					open ? coreMenu(board) : null,
				],
			})
		}

		/**
		 * Follow what wakes the boards: the Session list, whose running flags start
		 * and end a run, and the knob, which draws the boards or takes them away.
		 * @param ctx - client root context.
		 * @returns the disposer dropping every seat's timer and read.
		 */
		function installCoreBoard(ctx) {
			if (typeof window === 'undefined') return () => {}
			ctx.inject(['sessions'], (scoped) => {
				const sessions = scoped.get('sessions')
				if (sessions?.list == null || typeof sessions.list.subscribe !== 'function') return
				coreBoard.sessions = sessions
				scoped.effect(() => {
					const stop = sessions.list.subscribe(coreWake)
					coreWake()
					return () => {
						stop()
						coreBoard.sessions = null
					}
				}, 'purifier: core board sessions')
			})
			watchTuning(ctx, () => { for (const seat of coreBoard.seats) corePull(seat) })
			return () => {
				for (const seat of coreBoard.seats) {
					seat.alive = false
					if (seat.timer !== 0) window.clearTimeout(seat.timer)
					seat.call?.abort()
				}
				coreBoard.seats.clear()
			}
		}

		/**
		 * The core board: one control in the session head's action row, after the
		 * shell's own background-jobs list, and the effect that keeps it current.
		 */
		feature({
			id: 'core-board',
			effects: [{ label: 'purifier: core board', build: installCoreBoard }],
			slots: [{
				name: 'conversation.session.header.actions',
				options: { name: 'conversation.session.header.actions', id: 'purifier-core-board', order: 30 },
				occupant: CoreBoardSeat,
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
/* Title row: the shipped product wordmark, hidden. Its mark keeps its box,
   because the bot is registered into that slot.

   This rule is no longer what makes the wordmark disappear: the occupant this
   bundle puts in the name cell outranks the shipped one by slot priority, so
   the product wordmark is never rendered in the first place. The rule is the
   second line of defence — a shell that ever renders the name cell without
   consulting the slot, or a priority the registry stops honouring, still shows
   no product wordmark under a custom one. */
html [class*='_brandName'] {
  display: none;
}
`)

		sheet(() => `
/* The wordmark: the custom text that stands in the brand row's name cell, to the
   right of the mark. Two things are pinned here and neither is a knob.

   The first is the face. Avenir Next carries the geometric skeleton the sidebar
   is drawn in; the fallbacks are the ones every macOS and every other desktop
   has, so the wordmark degrades to a grotesque rather than to a serif. The
   metrics are the shell's own name cell's — 18px on a 24px line — so the text
   keeps the row's rhythm, and the tracking is opened a little past it (.06em
   against the cell's .04em) because a tracked mark reads as a mark.

   The second is the carbon weave, and it is a FILL rather than an overlay. The
   glyphs are painted with an ink gradient; over it run two opposing 45-degree
   hairlines on a 3px period, which is what a fine weave looks like at text
   size. Both layers are the text's own background, clipped to the glyphs
   (background-clip set to text), so the sidebar's ground never sees them: an
   overlay would wash the column's fill out and would sit on top of whatever
   the shell paints behind the row. The dark theme takes its own ink — near-white
   with a darker mid-band, and hairline shadows instead of hairline lights —
   because a weave of white lines on white ink is invisible.

   Nothing here paints a box, a shadow or a border on the row: the occupant is
   text in the cell the shipped wordmark used to fill, and the row keeps its own
   shape.

   The cell itself is lifted first. This bundle's own brand-title fragment hides
   the name cell — that is the rule which took the shipped product wordmark down —
   and it takes this occupant down with it, because the occupant is a child of the
   cell being hidden. No priority gets around a display none on the parent, so
   the cell is shown again here, with the shell's own declaration for it: an
   inline flex box of the identity row, 24px tall, beside the mark at the row's
   8px gap. This file sits after the brand-title fragment in the sheet, so an
   equal specificity would already win; the html element in front makes it win outright,
   the way every other rule in this sheet outranks what it cannot name. */
html [class*='_brandName'] {
  display: inline-flex;
}

/* The row hands the pointer to what it holds. The shell marks the brand row
   'data-window-drag', and on the desktop that marker is the window's caption:
   a drag region keeps the mouse for the window itself, so the hover inside it is
   never taken and a click never lands — which is the whole of what a wordmark
   edited in place needs, since its only door is a double-click. Nothing declared
   this before, because nothing in the row was interactive: the shipped wordmark
   is a picture, and the mark beside it takes no pointer.

   The band that has to keep the drag is the strip above this row, the window
   chrome the traffic lights stand in, and the shell marks that one on its own:
   this rule is written against the row, so the strip is left exactly as it was.
   The marker is in the selector rather than assumed, so a shell that stops
   marking the row leaves the geometry alone instead of silently carving a
   non-draggable band out of the window, and the row is named by its own class
   rather than through the column around it — the column is the layout's shape,
   and the row is the thing holding the pointer. */
html[data-platform='darwin'] [class*='_logoRow'][data-window-drag] {
  -webkit-app-region: no-drag;
}

.dsh-purifier-wordmark {
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  height: 24px;
  max-width: 100%;
  /* The floor under the hit target, and the one thing an empty wordmark needs.
     An inline-flex box with no text collapses to zero width, and the paint is
     the text's own fill, so there is nothing left to aim at: a cleared wordmark
     could be emptied but never reopened, since the cell is inside the shell's
     aria-hidden identity box and offers no keyboard route either. One em of
     advance holds a target the width of a character, which the double-click
     hint below makes visible on hover. */
  min-width: 1em;
  font-family: 'Avenir Next', Avenir, 'Helvetica Neue', Helvetica, sans-serif;
  font-weight: 600;
  font-size: 18px;
  line-height: 24px;
  letter-spacing: 0.06em;
  white-space: nowrap;
  overflow: hidden;
  cursor: text;
  user-select: none;
  -webkit-user-drag: none;
  /* And the occupant takes itself out of the window's caption as well, in both
     of its states: the row's own rule above is the shell's marker answered, and
     this is the wordmark answered, so a shell that ever put the marker on
     another box around this cell still leaves the text clickable. */
  -webkit-app-region: no-drag;
  color: transparent;
  background-image:
    linear-gradient(180deg, rgba(0, 0, 0, 0.94), rgba(0, 0, 0, 0.62) 52%, rgba(0, 0, 0, 0.92)),
    repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.5) 0 0.6px, rgba(0, 0, 0, 0.42) 0.6px 1.2px, rgba(255, 255, 255, 0) 1.2px 3px),
    repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.34) 0 0.6px, rgba(0, 0, 0, 0.3) 0.6px 1.2px, rgba(255, 255, 255, 0) 1.2px 3px);
  background-repeat: no-repeat, repeat, repeat;
  -webkit-background-clip: text;
  background-clip: text;
}

/* The dark theme. The shell marks it on the BODY element, not on the document
   element — the sidebar fragment earlier in this sheet keys its own dark rule the
   same way — so a rule written against the html element never matches, and a dark
   sidebar is left showing the light ink: a near-black word on a near-black
   ground.

   The theme's attribute decides it rather than the surface's colour, because
   this bundle cannot read the surface it lands on: on macOS the sidebar is the
   window's vibrancy material with the column cleared, and elsewhere the fill
   token paints it, so there is no one element whose background could be
   measured. The attribute is the shell's own statement about which ink belongs
   there, and the ink is the whole of what this rule chooses.

   Both steps carry the choice: the darwin-qualified one outranks the shipped
   rules that paint over the vibrancy material, and the plain body step is what
   reaches a platform that is not macOS. */
html body[data-ds-dark-theme] .dsh-purifier-wordmark,
html[data-platform='darwin'] body[data-ds-dark-theme] .dsh-purifier-wordmark {
  background-image:
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(255, 255, 255, 0.66) 52%, rgba(255, 255, 255, 0.95)),
    repeating-linear-gradient(45deg, rgba(0, 0, 0, 0.5) 0 0.6px, rgba(255, 255, 255, 0.3) 0.6px 1.2px, rgba(0, 0, 0, 0) 1.2px 3px),
    repeating-linear-gradient(-45deg, rgba(0, 0, 0, 0.34) 0 0.6px, rgba(255, 255, 255, 0.2) 0.6px 1.2px, rgba(0, 0, 0, 0) 1.2px 3px);
}

/* What says the text can be changed. A dotted rule under the glyphs is drawn as
   a border on the occupant, which is inline-flex and border-box 24px tall, so
   the rule sits inside the box the text already had and hovering moves nothing.
   Its colour is the row's own label ink rather than currentColor, which is
   transparent here — the glyphs are painted by the weave, not by the colour.
   It is drawn on hover only: a wordmark that always wore an underline would
   read as a link. */
.dsh-purifier-wordmark:hover {
  border-bottom: 1px dotted var(--dsw-alias-label-primary);
}

/* The editor takes the box the text had: the same face, the same metrics, the
   same weave, and no padding of its own, so opening an edit is a change of
   state rather than a change of layout. The field carries the occupant's own
   class, so its exit from the row's drag region is already declared above; what
   it adds here is what a field needs and a span did not — a caret, a selection,
   and an outline that stays inside the box. */
.dsh-purifier-wordmark-editing {
  padding: 0;
  border: 0;
  border-bottom: 1px dotted var(--dsw-alias-label-primary);
  outline: none;
  background-color: transparent;
  cursor: text;
  user-select: text;
}

/* The focus ring, drawn inside the box for the same reason: an outline with a
   negative offset costs no pixel of the row's height. */
.dsh-purifier-wordmark-editing:focus {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -1px;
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
   pointer, and the glowEnabled switch is read as that element's own existence:
   with the switch off there is no box here to blur or to animate, and the dot
   the shell draws is the row's whole answer. */
html [class*='_sessionRow']:has([data-state='ongoing']) {
  position: relative;
  /* The light sweeps the accent toward white and back, so the gradient stays in
     the accent's own hue. It used to run into the success green, which the app
     reserves for a finished task, and which read as a green wash on a light
     ground. The rail's own running tile is lit in the shell's ink instead, and
     says why: a row this wide has room for a colour, a column of characters
     does not. */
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
  content: ${glowLight()};
  position: absolute;
  inset: -2px;
  border-radius: inherit;
  background-image: var(--dsh-purifier-glow);
  background-size: 200% 100%;
  filter: blur(6px);
  /* The still value: just under the breath's own midpoint — the two ends are
     0.14 and 0.34, which would put the middle at 0.24 — so a viewer who asked
     for reduced motion sees the light the animation spends its time near, held
     a touch below the middle. The group's halo and the rail's tile read the
     same sentence: theirs is the exact midpoint of their own two ends. */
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

/* The composer's action button, drawn into the field instead of dropped beside
   it. It ships as a 34px disc in the info fill — a saturated blue, and the only
   chromatic control left on an otherwise neutral card — sitting in the controls
   row next to 28px controls that it outgrew and outranked, which is what read
   as a button from somewhere else pasted onto the card.

   It keeps its place in the tree — the slot order, the shell's own handler, the
   label that names it and the focus it takes are all still the shell's — and
   gives up its geometry: the button is lifted out of the row's flow and set
   against the card's own corner, at the 28px the row's other controls take, with
   no surface of its own until the pointer is on it.

   The row then has to stop short of it, which is the 40px it takes on its right
   — the button's 8px inset, its 28px box, and the 4px of clear ground left over
   between them. Without it the model's label runs under the glyph.

   The foot takes 6px rather than 8, and that is the row's own line rather than
   the card's inset. The row is 36px tall around its 28px controls — 2px above
   them and 6px below — so the line they keep is 2px below the centre of the row
   box, and 2px below the centre of a button pinned 8px above the card's foot.
   Six puts the button's centre on the controls' line instead, which is the 2px
   the shipped button spent its own lift getting wrong the other way.

   "primary" is a local name five packages declare, and the composer card holds
   slots registered by others, so the card's own data attribute alone would
   still catch their controls; the controls row that precedes this button in
   the trailing group is what narrows the rules to it. */
html [data-composer-card] [class*='_row'] {
  padding-right: 40px;
}

/* The mark is printed on the card rather than set in a button. There is no
   ring, no surface under the pointer, no change of size on any state: the corner
   carries a small stroke of the card's own ink, at 15px inside the 28px the
   shell still gives it, so the hit box is comfortably larger than the mark and
   nothing about the mark says "control". What the pointer gets instead of a
   surface is ink: the stroke warms to the label's primary, which is a change of
   value rather than the appearance of a shape. An empty composer, which cannot
   send, holds the caption grey and keeps its place.

   The button is still the shell's: its slot order, its handler, its label and
   its focus are untouched. Only its dress is. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary'] {
  /* The mark this bundle draws in place of the shell's filled arrow: a stroked
     arrow over a short line, in an SVG mask so it takes currentColor. The shell
     already draws its own marks this way — the composer's chevron is the same
     kind of data URI in its stylesheet. */
  --dsh-purifier-send-mark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.25' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M8 9.4V3.6M5.5 6.1 8 3.6l2.5 2.5'/%3E%3Cpath d='M3.8 12.4h8.4'/%3E%3C/svg%3E");
  position: absolute;
  inset: auto 8px 6px auto;
  margin: 0;
  width: 28px;
  height: 28px;
  transform: none;
  background: transparent;
  color: color-mix(in srgb, var(--dsw-alias-label-primary, #f9fafb) 68%, transparent);
  transition: color 0.12s;
}

/* The pointer's answer: the same mark in the label's own ink. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:hover:not(:disabled) {
  background: transparent;
  color: var(--dsw-alias-label-primary, #f9fafb);
}

/* An empty composer is not a control that has gone missing: the mark stands
   down to the caption grey and keeps its place. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:disabled {
  opacity: 1;
  color: var(--dsw-alias-label-caption, #adb2b8);
}

/* The mark itself is redrawn, for the same reason the stop's square is: the
   shell's arrow is one filled path — a stem and a chevron welded together at a
   solid glyph's weight — and printed on the card in its own ink, that fill reads
   heavier than everything beside it. The replacement is drawn rather than
   restyled, in a 1.25px stroke with round caps, over a short line: the arrow
   rises off it the way the completion ghost rises off the caret, and the line is
   what makes the mark this bundle's. It takes currentColor through a mask, so
   the state rules above are what colour it, and the shipped svg keeps its place
   in the tree for the label that names it. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:not(:has(> svg > rect)) > svg {
  display: none;
}

html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:not(:has(> svg > rect))::before {
  content: '';
  display: block;
  width: 15px;
  height: 15px;
  background: currentColor;
  -webkit-mask: var(--dsh-purifier-send-mark) center / 15px 15px no-repeat;
  mask: var(--dsh-purifier-send-mark) center / 15px 15px no-repeat;
}

/* The stop is the one state allowed a surface. A printed mark would be the
   wrong signal while a run is going: interrupting has to be findable, so the
   disc comes back at the ghost-active weight the shell gives an engaged
   control, with the square in the label's ink. The local name is carried twice
   so that these rules outrank the pointer's own — :has() takes no specificity
   from what it matches, so without it the hover rule above would win and the
   disc would never appear. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary'][class*='_primary']:has(> svg > rect) {
  background: var(--dsw-alias-button-ghost-active-fill, #43454a);
  color: var(--dsw-alias-label-primary, #f9fafb);
}

html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary'][class*='_primary']:has(> svg > rect):hover:not(:disabled) {
  background: var(--dsw-alias-button-ghost-active-hover, #61666b);
}

/* The stop glyph is redrawn rather than restyled: the shipped rect fills 10 of
   the glyph's 16 units and rounds its corners by 3, which reads as a blob
   rather than as a square. The replacement is a 2.5px-radius square in
   currentColor, so it follows the glyph colour set above, and the shipped svg
   keeps its place in the tree for the label that names it. The square the
   button draws is 9px: against the 28px button that lands where the shipped
   10/16 landed against its 34px disc. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary'][class*='_primary']:has(> svg > rect) > svg {
  display: none;
}

html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary'][class*='_primary']:has(> svg > rect)::before {
  content: '';
  display: block;
  width: 9px;
  height: 9px;
  border-radius: 2.5px;
  background: currentColor;
}
`)

		sheet(() => `
/* The bundle's own configuration form on the Plugins page.
 *
 * It borrows the shell's tokens rather than a palette of its own, so the form
 * reads as part of the page in either theme, and it borrows the shell's own
 * settings idiom for the parts a reader compares against Settings: a card per
 * group of fields, a label over its control, one quiet sentence under it, and
 * the same switch, the same segmented track and the same hairline focus ring
 * the shipped controls draw. Every class name here is this bundle's, because
 * every element here is ours.
 *
 * The form is one column of sections; inside a section the fields flow into as
 * many columns as the page has room for, which is what keeps twenty-one knobs
 * readable on a wide page without turning into three hundred pixels of scroll
 * on a narrow one. */
.${CONFIG_CLASS} {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 880px;
  font-family: var(--dsw-font-family);
  color: var(--dsw-alias-label-primary);
}

/* ------------------------------------------------------------- a section */

.${CONFIG_CLASS}-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.${CONFIG_CLASS}-groupHead {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
}

.${CONFIG_CLASS}-groupTitle {
  margin: 0;
  flex: 0 0 auto;
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
}

.${CONFIG_CLASS}-groupNote {
  margin: 0;
  min-width: 0;
  font-size: 12px;
  line-height: 20px;
  color: var(--dsw-alias-label-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.${CONFIG_CLASS}-fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(248px, 1fr));
  gap: 10px;
}

/* --------------------------------------------------------------- a field */

/* One knob: what it is called, the control it is set with, and what moving it
   does. The card is the shell's own settings card, down to the half-pixel
   stroke, so a field sits on the page the way a Settings card does. */
.${CONFIG_CLASS}-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-sizing: border-box;
  min-width: 0;
  padding: 10px 12px 11px;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke);
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-settings-card-fill);
}

.${CONFIG_CLASS}-head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.${CONFIG_CLASS}-label {
  flex: 0 1 auto;
  min-width: 0;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* What the value is counted in, beside the name: "弧度/秒" is shorter than the
   sentence it saves, and it is read at the same glance as the label. */
.${CONFIG_CLASS}-unit {
  flex: 0 0 auto;
  padding: 0 6px;
  border-radius: var(--dsw-radius-xs);
  background: var(--dsw-alias-interactive-bg-hover);
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
}

/* The right-hand marks: the value has left the shipped default, and the one
   control that puts it back. Nothing is drawn while the value is the shipped
   one, so the row is quiet until it has something to say. */
.${CONFIG_CLASS}-marks {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  flex: 0 0 auto;
}

.${CONFIG_CLASS}-changed {
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-state-business-primary);
}

.${CONFIG_CLASS}-changed::before {
  content: '';
  display: inline-block;
  width: 5px;
  height: 5px;
  margin-right: 4px;
  border-radius: 50%;
  corner-shape: round;
  background: currentColor;
  vertical-align: 1px;
}

.${CONFIG_CLASS}-reset {
  appearance: none;
  border: 0;
  padding: 0 2px;
  background: none;
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

.${CONFIG_CLASS}-reset:hover:not(:disabled) {
  color: var(--dsw-alias-label-primary);
  text-decoration: underline;
}

.${CONFIG_CLASS}-reset:disabled {
  cursor: default;
  opacity: 0.5;
}

.${CONFIG_CLASS}-reset:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
  border-radius: var(--dsw-radius-xs);
}

/* The sentence: one line about the screen, never about the schema. It clamps
   to two lines so twenty-one of them stay a form rather than an essay. */
.${CONFIG_CLASS}-hint {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
}

/* -------------------------------------------------------------- a slider */

.${CONFIG_CLASS}-control {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

/* The slider is where the value is felt, the box beside it is where the same
   value is typed. The filled part of the track is painted from the value
   itself: the percentage arrives as a custom property, so nothing here knows a
   range. */
.${CONFIG_CLASS}-range {
  flex: 1 1 auto;
  min-width: 0;
  height: 20px;
  margin: 0;
  appearance: none;
  -webkit-appearance: none;
  background: transparent;
  cursor: pointer;
}

.${CONFIG_CLASS}-range::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 2px;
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
  margin-top: -5px;
  border: 0;
  border-radius: 50%;
  corner-shape: round;
  /* The handle takes the accent and keeps a ring of the surface it sits on, so
     it reads as a handle in either theme: against the filled part of the track,
     against the unfilled part, and on a page that is light or dark. */
  background: var(--dsw-alias-state-business-primary);
  box-shadow: 0 0 0 2px var(--dsw-alias-settings-card-fill, #ffffff), 0 1px 2px rgba(0, 0, 0, 0.3);
  transition: transform 120ms var(--ds-ease-in-out, ease);
}

.${CONFIG_CLASS}-range:hover:not(:disabled)::-webkit-slider-thumb {
  transform: scale(1.12);
}

.${CONFIG_CLASS}-range:focus-visible {
  outline: none;
}

.${CONFIG_CLASS}-range:focus-visible::-webkit-slider-thumb {
  box-shadow:
    0 0 0 2px var(--dsw-alias-settings-card-fill, #ffffff),
    0 0 0 5px color-mix(in srgb, var(--dsw-alias-state-business-primary) 32%, transparent);
}

.${CONFIG_CLASS}-range:disabled {
  opacity: 0.55;
  cursor: default;
}

/* The value box and the unit it is counted in, as one object: a box with a
   suffix reads as a measurement, a box alone reads as a number. */
.${CONFIG_CLASS}-box {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;
}

.${CONFIG_CLASS}-input {
  box-sizing: border-box;
  width: 58px;
  height: 26px;
  padding: 0 8px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-3);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.${CONFIG_CLASS}-input:focus-visible {
  border-color: var(--dsw-alias-state-business-primary);
  outline: none;
}

.${CONFIG_CLASS}-input:disabled {
  opacity: 0.55;
}

.${CONFIG_CLASS}-suffix {
  min-width: 0;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
  white-space: nowrap;
}

/* -------------------------------------------------------------- a switch */

/* The shell's own switch, to the pixel: a 36x20 capsule, a 16px thumb that
   slides, and the state read off the checked attribute so the shape and the
   state assistive technology hears can never disagree. */
.${CONFIG_CLASS}-switch {
  box-sizing: border-box;
  position: relative;
  flex: 0 0 auto;
  margin-left: auto;
  width: 36px;
  height: 20px;
  padding: 2px;
  border: 0;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-border-l3);
  cursor: pointer;
  transition: background 120ms var(--ds-ease-in-out, ease);
}

.${CONFIG_CLASS}-switch[aria-checked='true'] {
  background: var(--dsw-alias-brand-primary);
}

.${CONFIG_CLASS}-switch:disabled {
  cursor: default;
  opacity: 0.5;
}

.${CONFIG_CLASS}-switch:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.${CONFIG_CLASS}-thumb {
  display: block;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--dsw-alias-switch-thumb);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
  transition: transform 120ms var(--ds-ease-in-out, ease);
}

.${CONFIG_CLASS}-switch[aria-checked='true'] .${CONFIG_CLASS}-thumb {
  transform: translateX(16px);
}

/* ------------------------------------------------------------ a segmented */

/* A value with named stops. The track is the same translucent fill a hover
   state uses, and the one raised part is the glider under the chosen segment:
   it is placed arithmetically from the segment count and index, so nothing here
   measures the DOM. */
.${CONFIG_CLASS}-segments {
  position: relative;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  gap: 2px;
  padding: 3px;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-interactive-bg-hover);
}

.${CONFIG_CLASS}-glider {
  position: absolute;
  top: 3px;
  left: 3px;
  width: calc((100% - 6px - 2px * (var(--dsh-purifier-segments) - 1)) / var(--dsh-purifier-segments));
  height: calc(100% - 6px);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-elevation-soft);
  transform: translateX(calc(var(--dsh-purifier-segment) * (100% + 2px)));
  transition: transform 160ms var(--ds-ease-in-out, ease);
  pointer-events: none;
}

.${CONFIG_CLASS}-segment {
  box-sizing: border-box;
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 26px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  cursor: pointer;
  transition: color 120ms var(--ds-ease-in-out, ease);
}

.${CONFIG_CLASS}-segment:hover:not(:disabled),
.${CONFIG_CLASS}-segment[aria-checked='true'] {
  color: var(--dsw-alias-label-primary);
}

.${CONFIG_CLASS}-segment:disabled {
  cursor: default;
  opacity: 0.4;
}

.${CONFIG_CLASS}-segment:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

/* The option drawn rather than described: the bar, the block and the
   underscore are the three shapes the knob picks between, at the size the knob
   itself sets. */
.${CONFIG_CLASS}-glyph {
  flex: 0 0 auto;
  display: block;
  width: 7px;
  height: 14px;
  background: var(--dsw-alias-label-primary);
}

.${CONFIG_CLASS}-glyph[data-shape='bar'] {
  width: 2px;
  border-radius: 1px;
}

.${CONFIG_CLASS}-glyph[data-shape='block'] {
  width: 7px;
  border-radius: 1px;
  opacity: 0.85;
}

.${CONFIG_CLASS}-glyph[data-shape='underscore'] {
  height: 2px;
  margin-top: 10px;
  border-radius: 1px;
}

/* --------------------------------------------------------------- actions */

.${CONFIG_CLASS}-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 2px;
}

.${CONFIG_CLASS}-button {
  appearance: none;
  border: 1px solid transparent;
  border-radius: var(--dsw-radius-md);
  padding: 5px 14px;
  font: inherit;
  font-size: 13px;
  line-height: 1.5;
  cursor: pointer;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
  transition: background 120ms var(--ds-ease-in-out, ease);
}

.${CONFIG_CLASS}-button:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-active);
}

.${CONFIG_CLASS}-save {
  background: var(--dsw-alias-label-primary);
  color: var(--dsw-alias-bg-layer-3);
}

.${CONFIG_CLASS}-save:hover:not(:disabled) {
  background: var(--dsw-alias-label-primary);
  opacity: 0.88;
}

.${CONFIG_CLASS}-button:disabled {
  opacity: 0.4;
  cursor: default;
}

.${CONFIG_CLASS}-button:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}

.${CONFIG_CLASS}-note {
  min-width: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-tertiary);
}

/* The one sentence about the form itself: every edit is already on screen, and
   Save writes rather than applies. It is the question the button raises. */
.${CONFIG_CLASS}-live {
  margin: -8px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-tertiary);
}

@media (prefers-reduced-motion: reduce) {
  .${CONFIG_CLASS}-range::-webkit-slider-thumb,
  .${CONFIG_CLASS}-switch,
  .${CONFIG_CLASS}-thumb,
  .${CONFIG_CLASS}-glider,
  .${CONFIG_CLASS}-segment,
  .${CONFIG_CLASS}-button {
    transition: none;
  }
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
  /* The layer's ink, and the cursor box is its only reader: the box's border,
     its fill and its halo are all currentColor. It is the label's grey-white
     rather than the accent, so the box frames the row it is on instead of
     standing beside the composer's accent as a second blue. The mode chip and
     the command line name the accent themselves and keep theirs. */
  color: var(--dsw-alias-label-secondary, #cfd3d6);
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
   pill, no box of its own.

   The row is centred on its own content — the shell's own rule —
   so the whole group is re-centred whenever one of its items changes width, and
   this line's width used to follow its text: the detail reads N/57 and a stop name,
   two moves are never the same length twice, and a single G moved the shell's
   own stats and its context ring 51px sideways. The slot is therefore fixed:
   the line ellipsizes inside it, and the width the row is centred on no longer
   depends on what the line says. It is also exactly the shell's own dock line
   box tall — one line, no vertical padding — so docking the line leaves the
   composer stack where it was instead of growing the row by the 2px a pill's
   padding used to add. */
.dsh-purifier-vim-seat {
  display: flex;
  align-items: center;
  flex: 0 1 auto;
  width: var(--dsh-purifier-vim-slot, 34ch);
  min-width: 0;
}

.dsh-purifier-vim-seat .dsh-purifier-vim-status {
  position: static;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 0 8px;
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

/* min-width: 0 is what lets the detail ellipsize at all: a flex item's
   automatic minimum is its content, so without it the text pushes the box wider
   instead of being cut, and the fixed slot above would be a fixed slot in name
   only. */
.dsh-purifier-vim-detail {
  flex: 0 1 auto;
  min-width: 0;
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

/* The command line: the one place the layer is a text field, so it reads like
   one. */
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

		sheet(() => `
/* The session's views, out of the head and onto the side.

   The shell keeps the view switcher as a second row of the conversation header:
   the strip is 'grid-column: 1 / -1' under the title row, so the header is an
   even 76px tall and its hairline stands that far down the column. The tabs are
   not chrome the head needs — they switch between two readings of the same
   Session — so the 'viewRail' knob can stand them on their end instead, in the
   gutter the transcript's own axis leaves at either edge of the column: the same
   gutter, and the same 28px box, the shell's own turn rail already stands in on
   the right. The head then drops back to the single row the shell draws for a
   Session with one view — 10px of padding, the 30px title row, 10px under it —
   and its hairline comes up with it, from 76px to 50px.

   Which edge is the stage attribute's business, and the stage is the script's
   (src/28-view-rail.js): every rule below is inert unless the document carries
   'data-purifier-view-rail', and the knob's stop that names the shell's own head
   writes none — so the shipped head is what is left, with nothing to undo. The
   two edges differ in two declarations, and in which side of a full-bleed view
   the band is reserved on.

   Nothing moves in the DOM. The strip stays the header's own child, so React
   still owns it: the click, the arrow keys a tablist answers, 'aria-selected'
   and the browser's focus ring are all untouched. What changes is paint — the
   strip is taken out of the head's flow and stood on its end — which is why this
   is one sheet, and the attribute above the only thing the script writes.

   The head's 76px is a floor the shell sets for the row the tabs hold
   ('min-height: 76px', plus the 10px 'padding-bottom' the tabless branch adds),
   so the rule that raises the hairline has to pin both, and it is scoped by
   ':has()' exactly the way the shell's own two branches are: a head carrying no
   switcher — a blank Session, the hero — is left as the shell draws it, and so
   is the whole of the sessionless frame.

   The rail stands in the gutter, not in the text: the transcript's content axis
   is centred and capped ('--dsh-chat-content-width', at most 920px), which
   leaves the column's edges empty at every width a reader works at. A view that
   elects its own composer owns a full-bleed scroller instead — today the
   trajectory ledger, whose rows start 20px in — and there the band is taken out
   of the view itself, below, so the rail and the ledger never share a pixel. */

/* The head, with a switcher in it: one row again, and the containing block the
   rail hangs from. '100%' on the rail is then this box's own bottom edge — the
   hairline — and not a number this sheet would otherwise have to keep in step
   with the shell's padding and title row. */
html[data-purifier-view-rail] header[data-window-drag]:has([data-conversation-tabs]) {
  position: relative;
  min-height: 0;
  padding-bottom: 10px;
}

/* The rail. The shell's strip is a row of 13/16 tabs 36px apart with 8px of
   lead-in; stood on its end it keeps the type and loses the row: the 36px
   between two labels across becomes the 12px between two cells down, the
   lead-in belongs to the head's own padding, and the 'z-index' is the one the
   shell already gives the strip — above a code block's sticking banner (6) and
   level with the turn rail (7).

   The placement is dropped with the row. An absolutely positioned child of a
   grid container is measured against its grid area, which is the head's content
   box for the strip's own 'grid-column: 1 / -1' — a rail hung there would sit
   inside the head's padding rather than on the column's edge, and would move if
   the shell ever restated that column. With no placement of its own the rail is
   measured against the head's padding box instead: 'top: 100%' is the hairline,
   and the horizontal inset is the column's own edge, whichever edge that is.

   The box takes no pointer events of its own: the cells do, and the air around
   them hands the pointer back to the transcript and to the width handle's strip
   underneath, which is the split the turn rail's own slot makes. */
html[data-purifier-view-rail] [data-conversation-tabs] {
  position: absolute;
  top: 100%;
  grid-area: auto;
  z-index: 7;
  flex-direction: column;
  align-items: center;
  gap: 0;
  margin: 8px 0 0;
  padding: 0;
  pointer-events: none;
}

html[data-purifier-view-rail='left'] [data-conversation-tabs] {
  left: 0;
  right: auto;
}

html[data-purifier-view-rail='right'] [data-conversation-tabs] {
  left: auto;
  right: 0;
}

/* One view. The label is written down the cell the way the characters of a Han
   label are read — 对话 over itself — and a Latin one turns with it, which is
   how the shell's tab reads on a spine; the cell is the turn rail's own 28px,
   its height is the label's own length, and the trailing edge is where the
   shell's 2px underline goes. Two labels stacked as one column of characters
   would read as one word, so the cells are parted by 12px. */
html[data-purifier-view-rail] [data-conversation-tabs] > button {
  pointer-events: auto;
  box-sizing: border-box;
  width: 28px;
  padding: 6px 0;
  writing-mode: vertical-rl;
  border-radius: var(--dsw-radius-sm);
  line-height: 16px;
}

html[data-purifier-view-rail] [data-conversation-tabs] > button + button {
  margin-top: 12px;
}

html[data-purifier-view-rail] [data-conversation-tabs] > button:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

/* The shell's underline, stood on its end: 2px down the cell's trailing edge
   instead of 2px under its baseline, reaching 1px past the cell the way the
   shipped one reaches past the tab's box. The two colours are the shell's own
   ('.tab::after' is transparent until 'aria-selected' paints it), so only the
   geometry is answered here. */
html[data-purifier-view-rail] [data-conversation-tabs] > button::after {
  top: 0;
  right: -1px;
  bottom: 0;
  left: auto;
  width: 2px;
  height: auto;
  border-radius: 2px;
}

/* A view that elects a composer overlay owns a full-bleed scroller, so the
   rail's band is reserved in the view itself: the rail's 28px and 8px between
   it and the view's first pixel, on the side the rail stands. The padding is the
   view's own, so its ground still runs to the column's edge — what moves is the
   ledger, not the sheet it is drawn on. */
html[data-purifier-view-rail='left'] [data-conversation-composer-overlay] {
  padding-left: 36px;
}

html[data-purifier-view-rail='right'] [data-conversation-composer-overlay] {
  padding-right: 36px;
}
`)

		sheet(() => `
/* The collapse toggle's seat: the window's chrome rather than the sidebar.

   The column narrows to the rail and widens again under this control, and a
   control drawn *on* the column travels with every one of those moves: a reader
   clicks a button, and the button is no longer under the pointer — it has gone
   from the sidebar's right end to the rail's head, a couple of hundred pixels
   away. So the toggle is taken off the column and given the one box in the
   window that does not move: the spot the shell itself mounts its own sidebar
   control on once the column is gone — beside the window's buttons, 88px in and
   11px down, which is the shell's own leading seat, and 12px in on fullscreen,
   where there are no buttons to clear. Every state keeps that box: expanded,
   the sidebar's own toggle is drawn there; while the rail stands, the shell's
   seat draws its own control on the same two numbers; with the column gone the
   seat alone stands, and the sidebar's copy of the button steps out of the way
   rather than doubling it. The pointer therefore never has to chase the
   control: what it clicked is where it was.

   The rule is scoped by the window strip, which the darwin shell renders — the
   platform whose collapsed column has no rail of its own, and the platform
   whose seat for a sidebar control sits beside the window's buttons, whether
   that shell is the desktop window or the same platform in a browser. Every
   other platform already has its toggle somewhere it does not travel: behind
   the Windows caption the shell pins it at the window's left edge itself, and a
   platform that renders no strip has no seat to stand in.

   The rail's head keeps the mark and gives up the control. That cell is the
   bot's — the brand identity does not travel with the column either — and the
   button the reader clicked is the one standing in the chrome, so the head's
   own cell is inert: the pointer passes through it, the script takes it out of
   the tab order, and the bubble the shell mounts beside it stays hidden, which
   the rail's own sheet already asks for on the same grounds. */
html [class*='_sidebarCol'] [class*='_topStrip'] [class*='_toggle'] {
  position: fixed;
  top: 11px;
  left: 88px;
  z-index: 30;
  -webkit-app-region: no-drag;
}

html[data-fullscreen] [class*='_sidebarCol'] [class*='_topStrip'] [class*='_toggle'] {
  left: 12px;
}

/* The rail's head is the mark's cell, not the control's: back into the strip's
   own flow, where the rail's box, its centring and its seam are already
   measured for it — and back into the strip's own drag region, which the fixed
   copy had to leave to be clickable. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_topStrip'] [class*='_toggle'] {
  position: relative;
  top: auto;
  left: auto;
  z-index: auto;
  pointer-events: none;
  -webkit-app-region: initial;
}

/* The column is gone and the shell's seat carries the control — the same box
   three lines up — so this copy stands down rather than doubling it. The
   keyboard is not left without one: the shell's own shortcut reaches the
   patched toggle whether or not a button is on screen. */
html[data-purifier-rail='hidden'] [class*='_sidebarCol'] [class*='_topStrip'] [class*='_toggle'] {
  display: none;
}

/* And the seat's own bubble is the shell's copy for a column it believes is
   gone: from the rail the control takes the collapse's second stop, so the
   words it would show — the ones an expanded column opens with — are not what
   the click does. The head's bubble is hidden for the same reason, in the
   rail's own sheet. */
html[data-purifier-rail='mini'] [data-shell-leading] [role='tooltip'] {
  display: none;
}
`)

		sheet(() => `
/* The mini rail: the collapsed sidebar narrowed to the brand mark's own box,
   with one character under each glyph where the shell unmounts the label.

   Everything here is scoped by the data-purifier-rail stage attribute the rail's
   own script writes (src/25-rail.js) and only while the column is collapsed:
   mini is the state these rules dress, and the shell's other two — the expanded
   sidebar, the fully hidden column — never carry it, so every rule below is
   inert outside the rail. The width is the knob, and the row box stays the
   brand mark's own 24px at the default and grows with the knob up to the 36px
   the shell's own rail draws, so the column keeps its icons centred and its
   glyphs stepping with the box.

   The character is the shell's own accessible name, shortened by that same
   script and written onto the control as the data-purifier-mark attribute;
   attr() draws it, and the attribute is also what scopes the rule, so a control
   the shell gives no name to carries no empty caption box. */

/* The rail's own box. The shipped rail spends 10px a side around 36px controls;
   this one spends what the knob leaves around the mark's 24px, which is 4px a
   side at the default. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_root'][class*='_collapsed'] {
  padding: 18px calc((${railWidth()}px - ${railBox()}px) / 2) 6px;
}

/* Brand row: the mark is the widest control the rail keeps, so it is what the
   row is measured by, and the row no longer needs the shipped 36px. Its own
   8px a side belong to a 60px row that no longer exists: left in place they
   would clip the toggle's box and hand it a hit area half a row tall. Off
   macOS this row is the rail's first: it is where the shell puts the toggle. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_logoRow'] {
  height: ${railRow()}px;
  padding: 0;
  margin-bottom: 4px;
}

html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_logoRow'] button {
  width: ${railBox()}px;
  height: ${railBox()}px;
  border-radius: var(--dsw-radius-sm);
}

/* macOS keeps that toggle in the window strip instead, and the strip is measured
   for the 56px rail: it cancels the column's inline padding with its own
   negative margins, keeps a 12px inset and holds a 36px box, which in a 32px
   column lands the brand mark on the window's own buttons — the traffic lights
   sit at (16, 18). So the strip becomes the rail's first row here, centred on
   the row grid like every other control, and the column starts below the
   window-chrome band. The 58px is exactly where the expanded brand mark sits
   (52px strip − 12px tuck + 8px row padding, the 24px identity centred in the
   60px row), so collapsing never shifts the mark vertically. The empty logo row
   that follows gives up the row it keeps for the expanded brand. */
html[data-platform='darwin'][data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_root'][class*='_collapsed'] {
  padding-top: 58px;
}

html[data-platform='darwin'][data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_topStrip'] {
  height: ${railBox()}px;
  margin: 0 0 12px;
  padding: 0;
  position: relative;
  justify-content: center;
}

html[data-platform='darwin'][data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_topStrip'] button {
  width: ${railBox()}px;
  height: ${railBox()}px;
  border-radius: var(--dsw-radius-sm);
}

html[data-platform='darwin'][data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_logoRow'] {
  height: 0;
  margin: 0;
}

/* The window buttons macOS keeps in that band are wider than the rail: they sit
   at (16, 18), 20px apart and 12px across, so the third one ends at 68px, which
   the rail reaches only past its widest setting. The panel's ground — the edge
   the column's transparent band gives up — therefore runs between them: the red
   and the yellow light on the material, the green entirely on the panel, with
   the seam the window's own buttons sit across. So the head of the rail wears
   that ground itself: the same bg-base token the centre column paints, on the
   column's own background, from the frame's corner down over the row the
   window's controls stand in — the lights' 12px circles open at 18px and the
   seat the frame mounts them beside is 28px from 11px down, so 40px is that
   row — and then handed back to the material over the 18px under it, so the
   ground is whole again on the line the rail's head opens at. Nothing else is
   under it: the panel to its right paints the same token from its own edge, so
   what the buttons stand on is one surface across the seam, and the ground
   below the buttons is drawn rather than cut — a band that simply stopped on
   that line is what this replaces, and a rail sawn off at the top is what it
   looked like. */
html[data-platform='darwin'][data-purifier-rail='mini'] body [class*='_sidebarCol'],
html[data-platform='darwin'][data-purifier-rail='mini'] body[data-ds-dark-theme] [class*='_sidebarCol'] {
  background: linear-gradient(to bottom, var(--dsw-alias-bg-base) 0, var(--dsw-alias-bg-base) 40px, transparent 58px);
}

/* The rail's head is the bot's box, and the rows under it are the shell's
   chrome: a column of glyphs running from the mark down reads as one list, and
   the mark is not one of its entries. So the two are parted here the way the
   directory is parted from the rows above it — a hairline standing in the air
   between them — and that air is the head's own bottom margin, half of it above
   the line and half below, so the icons open on a gap the head writes and no
   row under it has to move for one. The head is the window strip on macOS,
   which is where that platform keeps the collapse toggle, and the logo row
   everywhere else, where the toggle is a row of its own; the empty brand row
   macOS leaves under the strip is measured to nothing by the rule above, so one
   margin carries the seam either way. The shell's own rail leaves its empty
   brand row standing here — 36px and a 12px margin, all of it between the strip
   and the first control — and the rules above take that away; this is the part
   of it worth keeping. */
html:not([data-platform='darwin']):not([data-windows-titlebar])[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_logoRow'] {
  position: relative;
  margin-bottom: 12px;
}

html[data-platform='darwin'][data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_topStrip']::before,
html:not([data-platform='darwin']):not([data-windows-titlebar])[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_logoRow']::before {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -6px;
  width: 12px;
  height: 1px;
  border-radius: 1px;
  background: var(--dsw-alias-border-l3);
  transform: translate(-50%, 50%);
}

/* The head is the mark, and hovering it does not turn it into a button. The
   shipped rail swaps the mark for the panel glyph on hover and hands the cell
   the icon button's own hover face, which in a 32px column is a button drawn on
   the bot's face; the tooltip the same toggle carries comes with it, and its
   label is written for a column the shell believes is gone. The cell is the
   mark's here and nothing else — the button a reader clicks stands in the
   window's chrome, on the seat the frame mounts once the column is gone, which
   is the same box the expanded toggle is drawn in (the seat's own sheet) — so
   hover takes neither the glyph, nor the face, nor the bubble that would stand
   beside them. The cell takes no pointer at all while the rail stands, and the
   script takes it out of the tab order with the same reasoning; the shell's
   accessible name and focus ring are left where they are. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_toggle']:hover {
  background: 0 0;
}

html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_toggle']:hover [class*='_panelIcon'] {
  display: none;
}

html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_toggle']:hover [class*='_railMark'] {
  display: inline-flex;
}

/* The bubble is the tooltip's, and it mounts beside its anchor rather than
   inside it — the shell's Tooltip clones the control and renders the bubble as
   the next node — so it is reached as the head's own sibling, by the role it
   publishes, which is the one name of it that is not a CSS module hash. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_toggle'] ~ [role='tooltip'] {
  display: none;
}

/* Every other row is the same stack: the shell's glyph over one character.
   Nothing here holds a label any more, so the box is a caption's height rather
   than a button's. Margins stay out of this rule on purpose: it names five
   different rows, so anything written here would outrank the rhythm each one
   writes for itself. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] :is(
  button[class*='_panelRow'],
  button[class*='_newSession'],
  [class*='_regionArea'] button,
  [class*='_triggerRow'] button,
  [class*='_footArea'] button
) {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  width: ${railBox()}px;
  height: ${railRow()}px;
  min-height: 0;
  padding: 0;
  border-radius: var(--dsw-radius-sm);
}

/* The glyphs keep the shell's own 16px step — the size every wide row draws —
   so the character under them is the only thing the rail adds. A panel row
   nests its glyph in its own span (the slot's cell), so the span's child is
   named too: the shell sizes that svg 18 for the rail, and 16 is what the row
   box above it is measured for. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] :is(
  button[class*='_panelRow'],
  button[class*='_newSession'],
  [class*='_regionArea'] button,
  [class*='_triggerRow'] button,
  [class*='_footArea'] button
) > svg,
html[data-purifier-rail='mini'] [class*='_sidebarCol'] :is(
  button[class*='_panelRow'],
  [class*='_regionArea'] button,
  [class*='_triggerRow'] button,
  [class*='_footArea'] button
) > span > svg,
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_newSessionContent'] > svg {
  width: ${railGlyph()}px;
  height: ${railGlyph()}px;
}

/* Panel rows: the shipped rail keeps 12px between them, which a box one caption
   tall does not need. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_panelList'] {
  gap: 4px;
  margin-bottom: 8px;
}

/* New Session: the bar's own content column, on the stack's rhythm. The mask
   the glyph rides is a flex item that grows in the row's direction — in a
   column that is a zero height — so it is pinned to its content here. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] button[class*='_newSession'] {
  margin: 0 0 6px;
}

html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_newSessionContent'] {
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  width: ${railBox()}px;
}

html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_newSessionLabelMask'] {
  flex: none;
  width: ${railBox()}px;
}

/* The browsing region's two rail rows: the add control and the search control,
   inside rows the shell measured for its own 36px rail. The header gives up its
   inset so the row is centred on the same column as the rows above it. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_regionArea'] [class*='_sectionHeader'] {
  height: ${railRow()}px;
  padding-left: 0;
  margin-bottom: 4px;
  justify-content: center;
  gap: 0;
  overflow: visible;
}

/* The rail's own search row is a 36px box with a 12px tail in the shipped
   rail; here it is the same row as everything above it, and the region's own
   rhythm is the only space under it. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_regionArea'] [class*='_search']:has(> [class*='_searchButton']) {
  width: ${railBox()}px;
  height: ${railRow()}px;
  margin: 0 0 6px;
  overflow: visible;
}

html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_regionArea'] [class*='_headerActions'] {
  max-width: none;
  overflow: visible;
}

/* The foot: whatever has been seated there, stacked. The shell seats the account
   alone, but the footer-action slot is where they sit and every seat is a control the
   column has to hold: seats have been written that pin the row's direction and
   the action wrappers to contents with an important weight, which spreads them across
   one line and leaves the outermost hanging off the column's edge. A 32px column
   has room for one control per line, so the direction is asserted at the same
   weight and each seat is measured like every other row. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_footArea'] {
  flex-direction: column !important;
  align-items: center !important;
  gap: 2px !important;
  overflow: visible;
}

html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_footerActions'],
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_settingsArea'] {
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_footArea'] button {
  margin: 0 !important;
  padding: 0 !important;
  width: ${railBox()}px !important;
  height: ${railRow()}px !important;
  min-height: 0 !important;
  overflow: visible;
  /* A rail row is not a button: a seat that brings no chrome of its own would
     otherwise draw the platform's, which is a filled, bordered box the width of
     a rail row. The seat's own mark keeps its own fill — only the control does
     not — and the hover below is the rail's, so every seat answers the pointer
     the way every other row does. */
  background: 0 0 !important;
  border: 0 !important;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  cursor: pointer;
}

html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_footArea'] button:hover {
  background: var(--dsw-alias-interactive-bg-hover) !important;
}

/* A seat's own glyph, wherever it nests it — the shell's 18px rail step, the
   inline size a seat gives its own mark, and the box that mark rides. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_footArea'] button svg {
  width: ${railGlyph()}px !important;
  height: ${railGlyph()}px !important;
}

html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_footArea'] button [class*='mark'] {
  width: ${railGlyph()}px !important;
  height: ${railGlyph()}px !important;
}

/* And whatever boxes that mark rides. A seat draws its mark in a circle of its
   own — 36px, which is the size of a row the rail does not have — and a wrapper
   taller than its row pushes the character below the mark out of the stack. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_footArea'] button :is(span, div):has(svg) {
  width: ${railGlyph()}px !important;
  height: ${railGlyph()}px !important;
}

/* The foot's own account seat keeps the row box, and its avatar comes down from
   the 24px the wide row draws to the step every other glyph uses. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_triggerRow'] {
  width: ${railBox()}px;
  margin: 0;
}

html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_triggerRow'] button > span,
html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_triggerRow'] button > svg {
  width: ${railGlyph()}px;
  height: ${railGlyph()}px;
}

/* The character itself: the shell's own ink for a caption, under a glyph that
   rides the primary one. Every control the mark pass named is here, a footer
   seat included whatever it names itself with — an aria-label is a name too, and
   requiring a title as well is how a seat that carries one but not the other
   keeps its glyph and loses its word. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] :is(
  button[class*='_panelRow'],
  button[class*='_newSession'],
  [class*='_regionArea'] button,
  [class*='_triggerRow'] button,
  [class*='_footArea'] button
)[data-purifier-mark]::after {
  content: attr(data-purifier-mark);
  flex: none;
  font-size: ${railCaption()}px;
  font-weight: 500;
  line-height: ${railLine()}px;
  letter-spacing: 0;
  color: var(--dsw-alias-label-tertiary);
}

/* The track the rail and the hidden column share moves between two widths, and
   so does the shell's own collapse — but the shell stamps its animating
   attribute for its own toggles only, and the second stop is not one of them.
   This is that stamp: the same curve, for the length of the move. The frame is
   reached through the column it carries, because its own local name is declared
   by seven other packages too. */
html[data-purifier-rail] [class*='_frame']:has(> [class*='_sidebarCol'])[data-purifier-easing]:not([data-dragging]) {
  transition: grid-template-columns var(--ds-transition-duration-slow, 200ms) var(--ds-ease-in-out, ease-in-out);
}

/* The shipped rail entry slides in from the frozen wide content's right edge —
   49px, most of which is outside a 32px column. The same fade, from the rail's
   own edge. */
@keyframes purifier-rail-in {
  from {
    opacity: 0;
    transform: translateX(8px);
  }
}

html[data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_railIn'] :is(
  [class*='_iconButton'],
  button[class*='_newSession'],
  [class*='_panelList'],
  [class*='_regionArea']
) {
  animation-name: purifier-rail-in;
}

/* The rail's own directory: the Session list the shell keeps out of the rail.
    Rail state renders the browsing region's two controls and nothing else, so
    the column collapses to a column of glyphs over a hole the height of the
    window. The list belongs in that hole — it is what a reader collapses the
    sidebar *to* reach — and it is drawn here rather than composed into the
    region because the region's children are React's.

    A tile is one Session: the character its title starts with, in the box the
    rail's own rows use — the open one filled, and the one with live work lit
    from within (below). The list is placed over the region's own list
    area and scrolls inside it (src/25-rail.js), so the placement is a translate
    and never a reflow of the shell's own column. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-list {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 12;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  box-sizing: border-box;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-list::-webkit-scrollbar {
  width: 0;
  height: 0;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-tile {
  position: relative;
  /* A tile is a stacking context of its own, so the light a running one is lit
     by can take a layer under the character and over the tile's own fills: the
     pointer's, the open Session's. Without this a negative layer would fall
     behind whatever the sidebar is drawn on — and the sidebar's ground is the
     window. */
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  box-sizing: border-box;
  width: ${railBox()}px;
  height: ${railBox()}px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: 0 0;
  color: var(--dsw-alias-label-tertiary);
  font-family: inherit;
  font-size: ${railTile()}px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-tile:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

/* The seam the directory opens on. The rows above it are the shell's own
   chrome and these are Sessions: without a hairline between them a column of
   characters reads as one list, and the reader cannot tell where the controls
   stop. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-list::before {
  content: '';
  flex: none;
  width: 12px;
  height: 1px;
  margin: 4px 0 2px;
  border-radius: 1px;
  background: var(--dsw-alias-border-l3);
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-tile[aria-current] {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover));
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
}

/* A running Session is a tile that is lit, and it is lit in the shell's own ink
   rather than in the accent. The accent is what a *row* says running in, and a
   row has a title, a folder and a width to say it across; the rail is a column
   of characters in one ink, and a hue arriving in the middle of it reads as a
   second colour in a list that has only one. So the light here is
   label-primary — the ink the character beside it is drawn in — filled under
   the glyph at a low alpha and brightest along the tile's top edge, the way a
   lit key is. It is light without being a colour.

   What it replaces was a ring measured off the glyph: at a Han character's own
   width the two nearly met, so the mark read as a letter hemmed in by a circle
   rather than as a state, and a circle turning in a column of still characters
   is the loudest thing in the rail — the one spinner this bundle had left, in
   the panel whose whole point is that nothing here is a control panel. A fill
   has no edge to collide with, and the tile is the one box in the rail that is
   carrying nothing else.

   The light takes the layer the tile's isolation opens for it, so it settles
   over the tile's fills and under the character, and it takes neither layout
   space nor the pointer. The character stays in the shell's primary ink, which
   is what the light is made of: the tile says the Session is working, and the
   ink says the same thing at full strength. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-tile[data-purifier-running] {
  color: var(--dsw-alias-label-primary);
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-tile[data-purifier-running]::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background-image: linear-gradient(
    180deg,
    var(--dsw-alias-label-primary),
    color-mix(in srgb, var(--dsw-alias-label-primary) 64%, transparent)
  );
  /* The still value: the breath's own midpoint, so a viewer who asked for
     reduced motion sees the same light the animation spends its time near. */
  opacity: 0.28;
  pointer-events: none;
}

/* The tile breathes on the running glow's own cycle, but not across its whole
   swing. A fill that opened down to the glow's 0.14 would pass through the very
   light the *open* Session wears — interactive-bg-active is 0.14 of white on
   the dark ground and 0.10 of ink on the light one — so the tile would read as
   the wrong state for a third of every breath. The light holds one stop higher,
   0.22 to 0.34, and the two states never meet.

   The glowEnabled switch is read as the breath's own count, so what it takes
   from this tile is the movement and not the light: with the switch off the fill
   holds at the still value above — the state a collapsed rail can say in no
   other way. */
@media (prefers-reduced-motion: no-preference) {
  html[data-purifier-rail='mini'] .dsh-purifier-rail-tile[data-purifier-running]::after {
    animation: dsh-purifier-rail-breathe ${TUNING.glowBreath}s ease-in-out ${glowCycles()};
  }
}

@keyframes dsh-purifier-rail-breathe {
  0%, 100% { opacity: 0.22; }
  50% { opacity: 0.34; }
}

/* The card a tile shows when the pointer rests on it: everything one character
   cannot say — the whole title, whether the Session is running, how long ago it
   last moved and the folder it lives in. It stands beside the rail rather than
   over it, and it never takes the pointer: the card is shown while the pointer
   is on the tile, so a card the pointer could enter would take that hover off
   the tile that raised it. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-card {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 13;
  box-sizing: border-box;
  display: none;
  flex-direction: column;
  gap: 1px;
  width: max-content;
  max-width: 264px;
  padding: 7px 10px 8px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family);
  pointer-events: none;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-card > p {
  margin: 0;
}

/* The title is the one line that can be long, so it wraps to three and then
   stops rather than growing a card the height of the window. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-card-title {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  font-size: 13px;
  font-weight: 500;
  line-height: 18px;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-card-meta,
html[data-purifier-rail='mini'] .dsh-purifier-rail-card-where {
  overflow: hidden;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* The state dot is the shell's own running cue, the one the expanded list hangs
   off a running row — so a card that carries it says what the ring around the
   character says, in words and in colour both. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-card[data-purifier-state='running'] .dsh-purifier-rail-card-meta::before {
  content: '';
  display: inline-block;
  width: 5px;
  height: 5px;
  margin-right: 5px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--dsw-alias-state-business-primary);
  vertical-align: 1px;
}

/* The rail's right edge is its own handle: the shell hides the sidebar's while
   the column is collapsed, and the width a reader drags out to is the knob. The
   column carries the cursor and its controls keep theirs. */
html[data-purifier-rail='mini'] [class*='_sidebarCol'] {
  cursor: col-resize;
}

html[data-purifier-rail='mini'] [class*='_sidebarCol'] button {
  cursor: pointer;
}

/* While the rail owns a drag the track follows the pointer with no transition
   at all: the easing stamp is for the moves *between* stops. */
html[data-purifier-rail] [class*='_frame']:has(> [class*='_sidebarCol'])[data-purifier-dragging] {
  transition: none;
}
`)

		sheet(() => `
/* The caret this bundle draws, in the composer and in the two inputs it owns —
   the box the form's sliders are typed into, on the Plugins page, and the
   wordmark's own editor in the sidebar. It is decoration over a field the shell
   owns: fixed, placed from a measured box rather than by layout, and out of the
   pointer's path.

   The field's own caret is taken down only while the overlay is up — the
   attribute is written by the script, and removed the moment the overlay stands
   down — so a caret that cannot be placed is the browser's rather than none. */
html [data-composer-input][data-purifier-caret='on'],
html .${CONFIG_CLASS}-input[data-purifier-caret='on'],
html .dsh-purifier-wordmark-editing[data-purifier-caret='on'] {
  caret-color: transparent;
}

.dsh-purifier-caret {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 30;
  border-radius: 1px;
  background: var(--dsw-alias-label-primary, #1b1b1b);
  opacity: 0;
  pointer-events: none;
}

/* The ink is the text's own rather than the accent the shell spends on its
   caret: this is the composer's neutral card, and a caret belongs to the text it
   stands in. */
.dsh-purifier-caret[data-shown='1'] {
  opacity: 1;
}

/* A caret that has just moved is solid — the script starts the animation over on
   every move — and blinks only once it stands still. A steady caret is the same
   rule with the knob at 0, which the script expresses by never asking for it. */
.dsh-purifier-caret[data-shown='1'][data-blink='1'] {
  animation: dsh-purifier-caret-blink ${caretBlink()}ms step-end infinite;
}

/* A block caret covers the glyph it stands in front of, and the character has to
   stay readable under it. In the text's own ink a difference blend turns what it
   covers into its opposite — dark on light, light on dark — the way a terminal's
   block cursor does, instead of hiding it. */
.dsh-purifier-caret[data-shape='block'] {
  border-radius: 2px;
  mix-blend-mode: difference;
}

/* The underscore is the bar again, at the foot of the line, where a rounded
   corner would read as a smudge rather than as a line. The script places it and
   the knob sets its thickness; all the sheet owes it is the corner. */
.dsh-purifier-caret[data-shape='underscore'] {
  border-radius: 0;
}

/* The mirror: a hidden copy of an input, kept in the body, that the caret inside
   one is measured in. It never paints and never takes the pointer. */
.dsh-purifier-caret-mirror {
  position: fixed;
  left: 0;
  top: 0;
  visibility: hidden;
  pointer-events: none;
  white-space: pre;
  overflow: hidden;
}

@keyframes dsh-purifier-caret-blink {
  0%,
  49.9% {
    opacity: 1;
  }

  50%,
  100% {
    opacity: 0;
  }
}

/* A viewer who asked for reduced motion gets a caret, not a blinking one. */
@media (prefers-reduced-motion: reduce) {
  .dsh-purifier-caret[data-shown='1'][data-blink='1'] {
    animation: none;
  }
}
`)

		sheet(() => `
/* The approval note: one sentence under the command an approval card waits
   on. The cell it stands in is the card's own detail row, which sets the code
   face, the tertiary ink and a break anywhere — right for a command, wrong for
   a sentence. So the command keeps the cell's dress, and the note takes the
   shell's own UI face, in the secondary ink one step brighter than the
   command's, because it is the line written to be read. */

.dsh-purifier-explain {
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.dsh-purifier-explain-command {
	white-space: pre-wrap;
}

.dsh-purifier-explain-note {
	font-family: var(--dsw-font-family);
	font-size: 13px;
	line-height: 20px;
	color: var(--dsw-alias-label-secondary);
	word-break: normal;
	overflow-wrap: anywhere;
}

/* While the model is asked, the line says so in the caption grey, and steps
   up to the secondary ink once there is a sentence to read. */
.dsh-purifier-explain-note[data-state='asking'] {
	color: var(--dsw-alias-label-caption);
}
`)

		sheet(() => `
/* The light a drag pulls out of the sidebar's edge. The edge is a continuous
   control — the rail's own handle while the column is collapsed, the shell's own
   while it is not — and nothing on screen says so while the pointer is down: the
   column follows, and the only thing that moves under the hand is the seam. So
   the seam lights. A ray stands on the width the drag is writing, brightest
   where the pointer took hold of it and gone by the time the window runs out
   above and below, and it is drawn out of the grip rather than switched on.

   The node is the script's (src/25-rail.js). It carries the two numbers the
   drawing is placed by and nothing else — the grip, the line the pointer took
   hold of it on, and the edge the drag is writing — because where the edge *is*
   is a fact about the drag, not about the sheet. */
.dsh-purifier-drag-beam {
  position: fixed;
  left: 0;
  top: 0;
  /* The box is a window above and below the grip rather than the height of the
     screen: the falloff needs room to die out whatever the window's height is,
     and half the box is exactly the grip, which is what the ray is centred on.
     It is wide for the same reason it is tall — a mask is clipped to the box it
     stands on, so a one-pixel box would take the light's own halo away with the
     falloff. Nothing of the box paints: the ray inside it does. */
  margin-top: -100vh;
  margin-left: -36px;
  width: 72px;
  height: 200vh;
  z-index: 14;
  pointer-events: none;
  transform: translate3d(0, 0, 0);
  opacity: 0;
  transition: opacity 170ms var(--ds-ease-in-out, ease);
  /* The falloff: full at the grip and gone half a window away, across the whole
     of the box so the halo leaves with the line rather than being cut off with
     it. */
  -webkit-mask-image: radial-gradient(300px 55vh at 50% 50%, #000 0%, #000 7%, transparent 100%);
  mask-image: radial-gradient(300px 55vh at 50% 50%, #000 0%, #000 7%, transparent 100%);
  /* The lamp is the shell's own accent: it is the one ink this app lights
     anything in, and the one that reads as light on both themes. */
  --dsh-purifier-beam-ink: var(--dsw-alias-state-business-primary, #4176e6);
}

/* The ray itself: a line down the middle of the box, haloing into the columns on
   either side of the seam it stands on. It is drawn out of the grip when the
   drag starts, and the draw rides the pseudo-element and never the box: the
   box's own transform is the edge, and an animation there would overwrite it. */
.dsh-purifier-drag-beam::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  /* Straddling the seam rather than standing beside it: the seam is the column's
     own half-pixel border on every platform but macOS, where the centre column
     draws it a half pixel the other way. */
  left: 50%;
  width: 1px;
  margin-left: -0.5px;
  border-radius: 1px;
  background: var(--dsh-purifier-beam-ink);
  box-shadow:
    0 0 3px color-mix(in srgb, var(--dsh-purifier-beam-ink) 65%, transparent),
    0 0 12px color-mix(in srgb, var(--dsh-purifier-beam-ink) 50%, transparent),
    0 0 30px color-mix(in srgb, var(--dsh-purifier-beam-ink) 30%, transparent);
  transform-origin: 50% 50%;
}

/* A drag the rail owns is in flight — the same stamp that holds the track still
   — and that is the whole of the light's state: the press lights it and the
   release takes it away wherever the pointer let go. Nothing here moves it. */
html:has([class*='_frame'][data-purifier-dragging]) .dsh-purifier-drag-beam {
  opacity: 1;
  /* Lit at once: the draw below is the entrance, and a fade under it would only
     soften the first frame of a light that is already being pulled out. The
     fade is the exit, and it is the base rule's. */
  transition: none;
}

/* The light leaves the grip and arrives along the edge behind it. The ray is the
   only thing that scales, so the falloff travels with it and the seam it stands
   on never moves. */
@media (prefers-reduced-motion: no-preference) {
  html:has([class*='_frame'][data-purifier-dragging]) .dsh-purifier-drag-beam::before {
    animation: dsh-purifier-beam-draw 220ms var(--ds-ease-in-out, ease) both;
  }
}

@keyframes dsh-purifier-beam-draw {
  from { transform: scaleY(0); }
}
`)

		sheet(() => `
/* The completion ghost: the model's continuation of the draft, drawn after the
   caret in the shell's own caption token, with the key that takes it after that.
   The occupant places it by script — the line the caret ends on, or the start of
   the line below when that line has no room — so the box carries no flow of its
   own and never takes a line of the card's layout. */

.dsh-purifier-complete {
	position: absolute;
	display: flex;
	align-items: baseline;
	gap: 6px;
	/* Above the editable, which is static and paints its own text first, and
	   below the shell's menus, which claim z-index 100 inside this same slot. */
	z-index: 1;
	max-width: 100%;
	white-space: pre;
	/* A ghost is a promise, not a selection: it takes no pointer and no drag. */
	pointer-events: none;
	user-select: none;
	color: var(--dsw-alias-label-caption);
}

/* One line, clipped by the room the caret's line has left. The ellipsis is the
   browser's: the script sets the cap, and a flex item with its own overflow is
   what lets the key stay at the end of what is drawn rather than of what was
   sent. */
.dsh-purifier-complete-text {
	min-width: 0;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: pre;
	/* The caret keeps its own pixel: the ghost starts in the next cell. */
	padding-left: 1px;
}

/* The key that takes the continuation, in the composer's own small-chip dress. */
.dsh-purifier-complete-key {
	flex: none;
	padding: 0 4px;
	border-radius: var(--dsw-radius-xs);
	background: var(--dsw-alias-interactive-bg-hover);
	color: var(--dsw-alias-label-secondary);
	font-family: var(--dsw-font-family);
	font-size: 11px;
	line-height: 16px;
	cursor: pointer;
	/* The one part of the ghost the pointer may reach. */
	pointer-events: auto;
}

.dsh-purifier-complete-key:hover {
	background: var(--dsw-alias-interactive-bg-active);
}
`)

		sheet(() => `
/* A Workspace group with live work inside: the glyph on its own row goes lit
   and breathes, which is the one place that state can stand — a folded group
   renders none of its Session rows, so the running glow, the orb and the dot
   are all unmounted with them.

   The mark is written by the group-run script (src/35-group-run.js), which is
   the only thing that can know: it reads the shell's own Session list rather
   than this document, because a folded group has no rows left to read. Every
   rule below is scoped to that mark, so a group without live work is untouched
   and the row keeps the shell's own glyph, chevron and hover behaviour.

   The light is the running glow's, one level up and smaller: the same accent,
   the same breath, a soft halo behind the glyph. It rides the slot's ::before,
   which is generated before the glyph, so the halo sits under the icon instead
   of washing over it. The _folder local name is declared by three packages, so
   it is only ever named behind the row that owns it here.

   The glowEnabled switch takes the halo and the swing, and keeps the colour:
   a running group is still a glyph in the activity accent, which says the state
   on its own, where the halo was only ever how it moved. */

html [class*='_projectRow'][data-purifier-running] :is(
  [class*='_folder'],
  [class*='_chevron']
) {
  position: relative;
  /* The lit value, and the one a viewer who asked for reduced motion keeps: a
     glyph in the activity accent, which still says "running" on its own. */
  color: var(--dsw-alias-state-business-primary, #4176e6);
}

html [class*='_projectRow'][data-purifier-running] :is(
  [class*='_folder'],
  [class*='_chevron']
)::before {
  content: ${glowLight()};
  position: absolute;
  inset: -6px;
  border-radius: 50%;
  /* A circle inscribed in the box, dying out before its edge: the light is
     round around a glyph the slot centres, and a stop at the edge would read as
     a soft square behind it. */
  background: radial-gradient(
    circle closest-side,
    color-mix(in srgb, var(--dsw-alias-state-business-primary, #4176e6) 80%, transparent),
    transparent 74%
  );
  filter: blur(4px);
  /* The still value is the row glow's own resting value — 0.22, which that sheet
     holds just under its midpoint of 0.24 — so the two lights read as the same
     light at their resting opacity. This halo's own ends are 0.14 and 0.34, so
     0.22 is its midpoint too, and the number is written out rather than mixed so
     the three lights can be read against each other at a glance. */
  opacity: 0.22;
  pointer-events: none;
}

/* The halo borrows the running row's keyframes outright — one light, drawn at
   two sizes — while the glyph itself only leans with them: a 16px icon that
   swings as far as a whole row does reads as a flicker, not as a pulse. */
@media (prefers-reduced-motion: no-preference) {
  html [class*='_projectRow'][data-purifier-running] :is(
    [class*='_folder'],
    [class*='_chevron']
  ) {
    animation: dsh-purifier-group-breathe ${TUNING.glowBreath}s ease-in-out ${glowCycles()};
  }

  html [class*='_projectRow'][data-purifier-running] :is(
    [class*='_folder'],
    [class*='_chevron']
  )::before {
    animation: dsh-purifier-breathe ${TUNING.glowBreath}s ease-in-out infinite;
  }
}

/* The glyph's own swing, narrow on purpose: the halo carries the pulse, and the
   icon is what the eye lands on — it stays legible at every point of the cycle. */
@keyframes dsh-purifier-group-breathe {
  0%, 100% { opacity: 0.72; }
  50% { opacity: 1; }
}
`)

		sheet(() => `
/* The command line: a composer draft whose first character is an exclamation
   mark is a shell
   command, run in the Session's own workspace instead of being sent to the
   model. The mode is the mark itself — nothing else arms it — so every rule
   here keys on the one attribute the script writes on the card while the line
   under the caret starts with it.

   Two surfaces are dressed. The line in the field: the draft takes the shell's
   code face, because a command is read as code and the change of face at the
   first character is what says the mode has opened. And the console above the
   card, which is a floating panel of this shell and therefore wears the same
   material every other floating panel of it wears — the menu fill, the panel
   elevation and the menu's own backdrop filter. */

html [data-composer-card][data-dsh-purifier-cmd] [data-composer-input] {
	font-family: var(--ds-font-family-code);
}

/* The hint that stands after the caret while the line holds the mark and
   nothing else. It is placed by script — the mark is one character wide, so the
   line left over is the field's own — and it carries no flow of its own, the
   way the completion ghost does not: fixed position inside the card's floating
   overlay, capped to the room the line has left, and never in the pointer's
   way. */
.dsh-purifier-cmd-hint {
	position: absolute;
	z-index: 1;
	max-width: 100%;
	white-space: pre;
	overflow: hidden;
	text-overflow: ellipsis;
	pointer-events: none;
	user-select: none;
	color: var(--dsw-alias-label-caption);
	/* The caret keeps its own pixel: the hint starts in the next cell. */
	padding-left: 1px;
}

/* The layer the seat draws in: the card's own floating overlay box, which is a
   zero-height strip pinned to the card's top edge. It takes no pointer of its
   own — the hint is not a control — and the console hands it back where it is
   read. */
.dsh-purifier-cmd-layer {
	position: absolute;
	inset: 0;
	pointer-events: none;
}

/* The console grows upward from the card's top edge, with a step of clear
   ground between the two surfaces: the box is anchored by its foot, so a long
   output grows into the conversation rather than pushing the card down. */
.dsh-purifier-cmd-holder {
	position: absolute;
	left: 0;
	right: 0;
	bottom: 0;
	margin-bottom: 8px;
	pointer-events: auto;
}

/* The console itself. The cap is a share of the window rather than a fixed
   height, so the panel and the conversation both stay readable on a short
   screen; inside it, the output scrolls and the head and foot stand still. */
.dsh-purifier-cmd {
	box-sizing: border-box;
	display: flex;
	flex-direction: column;
	max-height: min(42vh, 360px);
	overflow: hidden;
	border-radius: var(--dsw-radius-lg);
	background: var(--dsw-specific-menu);
	backdrop-filter: var(--dsw-menu-backdrop-filter);
	box-shadow: var(--dsw-elevation-panel);
	color: var(--dsw-alias-label-primary);
	font-family: var(--ds-font-family-code);
	font-size: 12px;
	line-height: 18px;
}

.dsh-purifier-cmd-head {
	flex: none;
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 8px 10px;
	border-bottom: 0.5px solid var(--dsw-alias-border-l2);
}

/* The line as it was typed, mark and all: the console says what was asked
   before it says what came back, and a command too long for the row is cut
   rather than wrapped — the field above still holds the whole of it while it is
   being written. */
.dsh-purifier-cmd-line {
	flex: 1;
	min-width: 0;
	overflow: hidden;
	white-space: nowrap;
	text-overflow: ellipsis;
	font-weight: 500;
}

/* What the run is doing, or did. A run in flight and a run that failed take an
   ink of their own, because the one thing a reader wants off this line is
   whether the command is still going and whether it worked. */
.dsh-purifier-cmd-state {
	flex: none;
	color: var(--dsw-alias-label-caption);
	font-size: 11px;
}

.dsh-purifier-cmd[data-state='running'] .dsh-purifier-cmd-state {
	color: var(--dsw-alias-state-business-primary);
}

.dsh-purifier-cmd[data-exit='fail'] .dsh-purifier-cmd-state {
	color: var(--dsw-alias-state-error-primary);
}

.dsh-purifier-cmd-close {
	flex: none;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 16px;
	height: 16px;
	border-radius: var(--dsw-radius-xs);
	color: var(--dsw-alias-label-caption);
	font-size: 13px;
	line-height: 1;
	cursor: pointer;
}

.dsh-purifier-cmd-close:hover {
	background: var(--dsw-alias-interactive-bg-hover);
	color: var(--dsw-alias-label-primary);
}

/* The hand-over: the one control that moves a settled run into the draft, so
   the reader can ask about it. It is a word rather than a glyph — nothing in
   the shell's icon set says "this, to the model" — set in the head's own small
   type and the caption ink, and it only darkens under the pointer, like the
   close beside it. */
.dsh-purifier-cmd-hand {
	flex: none;
	padding: 0 6px;
	border-radius: var(--dsw-radius-xs);
	color: var(--dsw-alias-label-caption);
	font-size: 11px;
	line-height: 16px;
	cursor: pointer;
	white-space: nowrap;
}

.dsh-purifier-cmd-hand:hover {
	background: var(--dsw-alias-interactive-bg-hover);
	color: var(--dsw-alias-label-primary);
}

/* The output: the shell's own text, wrapped rather than clipped, in the code
   face the panel already sets. It is the one part of the panel that scrolls. */
.dsh-purifier-cmd-out,
.dsh-purifier-cmd-err {
	flex: 1 1 auto;
	margin: 0;
	padding: 8px 10px;
	overflow: auto;
	white-space: pre-wrap;
	overflow-wrap: anywhere;
	font-family: inherit;
	font-size: inherit;
	line-height: inherit;
}

/* What a command wrote to stderr is kept apart from what it wrote to stdout —
   the two are not one stream and the panel does not pretend they are — and
   wears the error ink, which is how a warning or a refusal is found without
   reading the whole output. */
.dsh-purifier-cmd-err {
	flex: none;
	border-top: 0.5px solid var(--dsw-alias-border-l2);
	color: var(--dsw-alias-state-error-primary);
}

.dsh-purifier-cmd-label {
	flex: none;
	padding: 6px 10px 0;
	color: var(--dsw-alias-label-caption);
	font-size: 11px;
}

/* A refusal, a failure, or a silence: the panel's own sentence, where the
   output would have been. */
.dsh-purifier-cmd-note {
	flex: none;
	padding: 8px 10px;
	color: var(--dsw-alias-label-secondary);
}

.dsh-purifier-cmd-foot {
	flex: none;
	padding: 6px 10px;
	border-top: 0.5px solid var(--dsw-alias-border-l2);
	color: var(--dsw-alias-label-caption);
	font-size: 11px;
}

/* The corner control, in a command line. It is the card's own action button —
   the arrow that sends a prompt — and a command line is never a prompt, so the
   mark is redrawn as the shell's prompt instead: a chevron with the cursor
   under it, at the same 15px inside the 28px box the send mark takes. The
   press is taken by script and runs the line; this is only what it looks
   like. */
html [data-composer-card][data-dsh-purifier-cmd] [class*='_standardControls'] ~ [class*='_primary'] {
	--dsh-purifier-run-mark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.25' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6.1 4.8 9.4 8l-3.3 3.2'/%3E%3Cpath d='M10.6 11.2h2.3'/%3E%3C/svg%3E");
}

html [data-composer-card][data-dsh-purifier-cmd] [class*='_standardControls'] ~ [class*='_primary']::before {
	-webkit-mask: var(--dsh-purifier-run-mark) center / 15px 15px no-repeat;
	mask: var(--dsh-purifier-run-mark) center / 15px 15px no-repeat;
}

/* A command line to run is something to run even when it is one character
   long, so the corner keeps the reader's ink rather than standing down to the
   caption grey the shell gives a composer with nothing to send. */
html [data-composer-card][data-dsh-purifier-cmd] [class*='_standardControls'] ~ [class*='_primary']:disabled {
	color: var(--dsw-alias-label-primary);
}
`)

		sheet(() => `
/* The side conversation's line: where /side says that this Session is a side
   conversation and how to leave it, and where a /side that did not happen says
   why. It is not a bubble: it wears the shell's own quiet type, and the only
   surface it ever has is the row it stands in — the composer dock, beside the
   turn stats, exactly like the vim layer's status line. A blank Session renders
   no dock, and there the line parks in the frame's bottom-right corner as the
   same quiet text. */
.dsh-purifier-side,
.dsh-purifier-side * {
  box-sizing: border-box;
}

/* The seat the shell's composer dock renders: one item of that row, and nothing
   of its own. It is a gesture while it is the side conversation's own line, and
   a sentence while it is a refusal. */
.dsh-purifier-side {
  display: flex;
  align-items: center;
  min-width: 0;
  max-width: min(64vw, 720px);
  color: var(--dsw-alias-label-tertiary, #8a8a8a);
  font-family: var(--dsw-font-family, inherit);
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
  cursor: default;
}

/* Leaving is a gesture, so it reads as one — and only the line that has
   somewhere to go does. */
.dsh-purifier-side[data-return='true'] {
  cursor: pointer;
}

.dsh-purifier-side[data-return='true']:hover {
  color: var(--dsw-alias-label-secondary, #cfd3d6);
}

/* A refusal is said, read, and gone: it is the one thing here that is ever
   wider than the row, so it clips rather than pushing the stats aside. */
.dsh-purifier-side-text {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* The line's home until the shell renders a dock to hold it. This bundle's own
   element, ahead of the shell's root like the other overlays, taking no pointer
   events and painting nothing when it has nothing to say. */
.dsh-purifier-side-fallback {
  position: fixed;
  right: 14px;
  bottom: 12px;
  z-index: 2147482000;
  max-width: min(62vw, 760px);
  overflow: hidden;
  color: var(--dsw-alias-label-tertiary, #8a8a8a);
  font-family: var(--dsw-font-family, inherit);
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
  white-space: nowrap;
  text-overflow: ellipsis;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
}

.dsh-purifier-side-fallback:empty {
  display: none;
}
`)

		sheet(() => `
/* The mode mark: the drawing a preset wears where the shell renders its name.

   A mark is an img whose source is one of the files under lib/presets/, inlined
   as a data URL by the pass that draws it. Two sizes, and nothing else here
   decides anything:

     - the tile class is a list row's badge: the whole drawing, on the text's
       baseline, because a picker row and a roster card have room for one.
     - the glyph class fills the box the shell's own 14px preset glyph occupied.
       That glyph is stood aside rather than removed, because React owns it and
       renders it again on the next pass: it wears the off attribute, and one
       rule keeps it out of the way. The label it sits in is a flex row with a
       4px gap, so the mark needs no margin of its own. */

html img[${MARK_ATTRIBUTE}] {
  flex: none;
}

html img.${MARK_CLASS}-tile {
  width: 18px;
  height: 18px;
  vertical-align: -4px;
  margin-right: 6px;
  border-radius: 5px;
}

html img.${MARK_CLASS}-glyph {
  width: 14px;
  height: 14px;
  vertical-align: -2px;
}

html svg[${MARK_OFF_ATTRIBUTE}] {
  display: none;
}
`)

		sheet(() => `
/* The import panel at the foot of this bundle's configuration page.
 *
 * It is the one part of the page that is not a knob, so it is drawn as the
 * thing it is: a card holding a list. The card is the same settings card the
 * knob fields above it are drawn on — the same half-pixel stroke, the same
 * fill, the same radius — which is what keeps a list of other agents'
 * conversations reading as part of the configuration page rather than as a
 * second application embedded in it.
 *
 * Everything here borrows a shell token. An import panel is a table of remote
 * history, and a palette of its own would be the only place in the bundle where
 * a colour is invented rather than taken. */
.${IMPORT_CLASS} {
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-sizing: border-box;
  min-width: 0;
  padding: 12px 14px 13px;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke);
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-settings-card-fill);
  color: var(--dsw-alias-label-primary);
}

/* ----------------------------------------------------------------- the head */

.${IMPORT_CLASS}-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
}

.${IMPORT_CLASS}-title {
  margin: 0;
  flex: 0 0 auto;
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
}

.${IMPORT_CLASS}-note {
  margin: 0;
  min-width: 0;
  font-size: 12px;
  line-height: 20px;
  color: var(--dsw-alias-label-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ------------------------------------------------------------- the sources */

/* One button per agent that has something, and the scan at the far end. The
   chosen one is the raised segment of a segmented control; the rest are the
   quiet fill a hover state uses, so the row reads as one control even though
   the number of agents is not known until the host answers. */
.${IMPORT_CLASS}-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

.${IMPORT_CLASS}-source,
.${IMPORT_CLASS}-scan,
.${IMPORT_CLASS}-go,
.${IMPORT_CLASS}-batch,
.${IMPORT_CLASS}-open {
  appearance: none;
  border: 1px solid transparent;
  font: inherit;
  cursor: pointer;
  transition: background 120ms var(--ds-ease-in-out, ease), color 120ms var(--ds-ease-in-out, ease);
}

.${IMPORT_CLASS}-source {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  padding: 3px 10px;
  border-radius: var(--dsw-radius-md);
  font-size: 12px;
  line-height: 1.6;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
}

.${IMPORT_CLASS}-source:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-active);
  color: var(--dsw-alias-label-primary);
}

.${IMPORT_CLASS}-source[aria-pressed='true'] {
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-elevation-soft);
}

/* The count is the one number in the row, and it is quieter than the name: it
   says how much of that agent's history is here, not which agent it is. */
.${IMPORT_CLASS}-count {
  font-size: 11px;
  color: var(--dsw-alias-label-caption);
}

.${IMPORT_CLASS}-scan {
  margin-left: auto;
  padding: 3px 8px;
  border-radius: var(--dsw-radius-sm);
  font-size: 12px;
  line-height: 1.6;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
}

.${IMPORT_CLASS}-scan:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

/* ------------------------------------------------------------- the target */

.${IMPORT_CLASS}-target {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.${IMPORT_CLASS}-targetLabel {
  flex: 0 0 auto;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}

.${IMPORT_CLASS}-select {
  appearance: none;
  box-sizing: border-box;
  min-width: 0;
  max-width: 100%;
  padding: 3px 8px;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke);
  border-radius: var(--dsw-radius-sm);
  font: inherit;
  font-size: 12px;
  line-height: 1.6;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
  cursor: pointer;
}

.${IMPORT_CLASS}-select:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}

/* --------------------------------------------------------------- the list */

.${IMPORT_CLASS}-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin: 0;
  padding: 0;
  list-style: none;
  max-height: 320px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

/* One session: what it is called over how much of it there is, and the button
   that brings it over. The row takes the pointer surface the panel rows above
   take, so a list of twenty-five reads as a list rather than as twenty-five
   cards. */
.${IMPORT_CLASS}-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 5px 8px;
  border-radius: var(--dsw-radius-sm);
}

.${IMPORT_CLASS}-row:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

.${IMPORT_CLASS}-row > .${IMPORT_CLASS}-row {
  display: flex;
  flex-direction: column;
  gap: 1px;
  flex: 1 1 auto;
  min-width: 0;
  padding: 0;
}

/* The tick that puts a session in a batch: the platform's own checkbox, in the
   accent, at the left of the row where a list's selection is looked for. */
.${IMPORT_CLASS}-pick {
  flex: none;
  margin: 0;
  accent-color: var(--dsw-alias-state-business-primary);
  cursor: pointer;
}

.${IMPORT_CLASS}-pick:disabled {
  cursor: default;
}

.${IMPORT_CLASS}-rowTitle {
  font-size: 12.5px;
  line-height: 18px;
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.${IMPORT_CLASS}-rowMeta {
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-caption);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.${IMPORT_CLASS}-go {
  flex: 0 0 auto;
  padding: 2px 10px;
  border-radius: var(--dsw-radius-sm);
  font-size: 12px;
  line-height: 1.7;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

/* The batch is the foot's one filled control while anything is ticked: it is
   the next thing to press, and a row's own Import still stands for one. */
.${IMPORT_CLASS}-batch {
  flex: 0 0 auto;
  padding: 3px 12px;
  border-radius: var(--dsw-radius-md);
  font-size: 12px;
  line-height: 1.6;
  background: var(--dsw-alias-state-business-primary);
  color: var(--dsw-alias-label-on-color, #fff);
}

.${IMPORT_CLASS}-go:hover:not(:disabled),
.${IMPORT_CLASS}-open:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-active);
}

.${IMPORT_CLASS}-go:disabled,
.${IMPORT_CLASS}-batch:disabled,
.${IMPORT_CLASS}-open:disabled,
.${IMPORT_CLASS}-source:disabled,
.${IMPORT_CLASS}-scan:disabled {
  cursor: default;
  opacity: 0.5;
}

/* ----------------------------------------------------------------- the foot */

.${IMPORT_CLASS}-foot {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.${IMPORT_CLASS}-status {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* The two states a reader has to be able to tell apart at a glance: a note
   that something did not happen, and a note that it did. */
.${IMPORT_CLASS}-status[data-state='failed'] {
  color: var(--dsw-alias-state-error-primary);
}

.${IMPORT_CLASS}-status[data-state='done'] {
  color: var(--dsw-alias-state-business-primary);
}

.${IMPORT_CLASS}-open {
  flex: 0 0 auto;
  padding: 3px 12px;
  border-radius: var(--dsw-radius-md);
  font-size: 12px;
  line-height: 1.6;
  background: transparent;
  border-color: var(--dsw-alias-settings-card-stroke);
  color: var(--dsw-alias-label-primary);
}

.${IMPORT_CLASS}-source:focus-visible,
.${IMPORT_CLASS}-scan:focus-visible,
.${IMPORT_CLASS}-go:focus-visible,
.${IMPORT_CLASS}-batch:focus-visible,
.${IMPORT_CLASS}-open:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
`)

		sheet(() => `
/* The core board: a control in the session head's action row, beside the
   shell's own background-jobs list, and the board it opens. It is dressed as
   that list is — the same 12px trigger in the tertiary ink, the same floating
   menu material, the same row rhythm — because the two answer the same
   question about a Session ("what is running in here?") and a reader should not
   have to learn a second shape for it. */

.dsh-purifier-core {
	position: relative;
}

.dsh-purifier-core-trigger {
	display: inline-flex;
	align-items: center;
	gap: 5px;
	min-height: 28px;
	padding: 3px 2px;
	border: 0;
	border-radius: var(--dsw-radius-sm);
	background: none;
	color: var(--dsw-alias-label-tertiary);
	font: inherit;
	font-size: 12px;
	line-height: 18px;
	cursor: pointer;
}

.dsh-purifier-core-trigger:hover,
.dsh-purifier-core-trigger:focus-visible {
	color: var(--dsw-alias-label-secondary);
}

/* The run's state, as one dot: the accent while work is out, still once it has
   settled. The breath is the running row's own, so a run reads the same in the
   head as it does in the sidebar, and the glow switch stands it down the same
   way. */
.dsh-purifier-core-triggerDot {
	flex: none;
	width: 6px;
	height: 6px;
	border-radius: 50%;
	background: var(--dsw-alias-label-caption);
}

.dsh-purifier-core[data-phase='running'] .dsh-purifier-core-triggerDot,
.dsh-purifier-core[data-phase='verifying'] .dsh-purifier-core-triggerDot {
	background: var(--dsw-alias-state-business-primary);
	animation: dsh-purifier-core-breath 1.6s ease-in-out ${glowCycles()};
}

@keyframes dsh-purifier-core-breath {
	0%, 100% { opacity: 1; }
	50% { opacity: 0.35; }
}

@media (prefers-reduced-motion: reduce) {
	.dsh-purifier-core[data-phase] .dsh-purifier-core-triggerDot {
		animation: none;
	}
}

.dsh-purifier-core-count {
	font-variant-numeric: tabular-nums;
}

/* The chevron is drawn rather than borrowed: the shell's own is an icon
   component this bundle cannot import, and two strokes are all it is. */
.dsh-purifier-core-chevron {
	flex: none;
	width: 5px;
	height: 5px;
	margin: 0 2px 2px;
	border-right: 1.25px solid currentColor;
	border-bottom: 1.25px solid currentColor;
	transform: rotate(45deg);
	transition: transform 0.12s;
}

.dsh-purifier-core-trigger[aria-expanded='true'] .dsh-purifier-core-chevron {
	margin: 2px 2px 0;
	transform: rotate(-135deg);
}

.dsh-purifier-core-menu {
	position: absolute;
	top: calc(100% + 5px);
	right: 0;
	z-index: 100;
	box-sizing: border-box;
	display: flex;
	flex-direction: column;
	gap: 2px;
	width: 420px;
	max-width: min(480px, 100vw - 32px);
	max-height: min(480px, 100vh - 140px);
	padding: 6px;
	overflow: auto;
	border-radius: var(--dsw-radius-lg);
	background: var(--dsw-specific-menu);
	backdrop-filter: var(--dsw-menu-backdrop-filter);
	box-shadow: var(--dsw-elevation-prominent);
	color: var(--dsw-alias-label-primary);
	font-size: 12px;
	line-height: 17px;
	text-align: left;
}

.dsh-purifier-core-head {
	display: flex;
	align-items: center;
	gap: 6px;
	padding: 2px 4px;
}

.dsh-purifier-core-mode {
	flex: none;
	padding: 0 5px;
	border-radius: var(--dsw-radius-xs);
	background: var(--dsw-alias-interactive-bg-hover);
	color: var(--dsw-alias-label-secondary);
	font-size: 10px;
	line-height: 16px;
}

.dsh-purifier-core-phase {
	color: var(--dsw-alias-label-tertiary);
	font-size: 11px;
}

.dsh-purifier-core-phase[data-phase='running'],
.dsh-purifier-core-phase[data-phase='verifying'] {
	color: var(--dsw-alias-state-business-primary);
}

.dsh-purifier-core-objective {
	padding: 0 4px 4px;
	border-bottom: 0.5px solid var(--dsw-alias-border-l1);
	color: var(--dsw-alias-label-secondary);
	display: -webkit-box;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
	overflow: hidden;
}

.dsh-purifier-core-nodes {
	display: flex;
	flex-direction: column;
	gap: 1px;
	margin: 0;
	padding: 0;
	list-style: none;
}

.dsh-purifier-core-node {
	display: flex;
	align-items: flex-start;
	gap: 8px;
	padding: 5px 6px;
	border-radius: var(--dsw-radius-sm);
}

.dsh-purifier-core-node:hover {
	background: var(--dsw-alias-interactive-bg-hover);
}

/* One dot per node, inked by its state: work out in the accent, done in the
   success ink, a shortfall in the warning ink, a failure in the error ink, and
   anything that never ran in the caption grey. */
.dsh-purifier-core-dot {
	flex: none;
	width: 6px;
	height: 6px;
	margin-top: 6px;
	border-radius: 50%;
	background: var(--dsw-alias-label-caption);
}

.dsh-purifier-core-node[data-state='running'] .dsh-purifier-core-dot {
	background: var(--dsw-alias-state-business-primary);
}

.dsh-purifier-core-node[data-state='success'] .dsh-purifier-core-dot {
	background: var(--dsw-alias-state-success-primary);
}

.dsh-purifier-core-node[data-state='partial'] .dsh-purifier-core-dot,
.dsh-purifier-core-node[data-state='unverified'] .dsh-purifier-core-dot {
	background: var(--dsw-alias-state-warn-primary);
}

.dsh-purifier-core-node[data-state='failure'] .dsh-purifier-core-dot {
	background: var(--dsw-alias-state-error-primary);
}

.dsh-purifier-core-main {
	display: flex;
	flex: 1;
	flex-direction: column;
	gap: 1px;
	min-width: 0;
}

.dsh-purifier-core-primary {
	display: flex;
	align-items: baseline;
	gap: 8px;
	min-width: 0;
}

.dsh-purifier-core-id {
	min-width: 0;
	overflow: hidden;
	font-family: var(--ds-font-family-code);
	white-space: nowrap;
	text-overflow: ellipsis;
}

.dsh-purifier-core-state,
.dsh-purifier-core-attempts {
	flex: none;
	color: var(--dsw-alias-label-tertiary);
	font-size: 10px;
	line-height: 16px;
}

.dsh-purifier-core-summary {
	color: var(--dsw-alias-label-secondary);
	display: -webkit-box;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
	overflow: hidden;
	overflow-wrap: anywhere;
}

.dsh-purifier-core-after {
	color: var(--dsw-alias-label-caption);
	font-size: 11px;
}

.dsh-purifier-core-verdict {
	display: flex;
	flex-direction: column;
	gap: 2px;
	margin-top: 2px;
	padding: 6px 4px 2px;
	border-top: 0.5px solid var(--dsw-alias-border-l1);
}

.dsh-purifier-core-verdictWord {
	font-weight: 500;
}

.dsh-purifier-core-verdict[data-verdict='keep'] .dsh-purifier-core-verdictWord {
	color: var(--dsw-alias-state-success-primary);
}

.dsh-purifier-core-verdict[data-verdict='reject'] .dsh-purifier-core-verdictWord {
	color: var(--dsw-alias-state-error-primary);
}

.dsh-purifier-core-reasons {
	color: var(--dsw-alias-label-secondary);
	overflow-wrap: anywhere;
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
			for (const { key } of FORM_FIELDS) {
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

		/* -------------------------------------------------- the modes, translated */

		/**
		 * The picker's copy for the three modes, in the reader's language.
		 *
		 * The roster publishes a custom preset's name and description verbatim:
		 * `presetDisplayText` consults the shell's dictionaries only for the four
		 * shipped ids, because user-authored metadata is deliberately never
		 * translated. That default leaves exactly one owner for a translation of
		 * this bundle's own copy — this bundle — and a small, known set of surfaces
		 * to put it on: the spans the shell renders a preset's name and description
		 * in, wherever the picker shows them.
		 *
		 * So the overlay rewrites those spans in place and keeps watching while the
		 * shell reads Chinese, because the chip mounts late, the menu is created on
		 * demand and the roster in Settings renders after its read arrives. On a
		 * switch back to English it restores the shell's own copy in one pass and
		 * stands down: the strings the shell renders are the truth, and this overlay
		 * only ever holds a translation of them.
		 *
		 * The English side of the table is a copy of `modes.patch.yml`, which is the
		 * one thing here that can drift: `verify.mjs` fails when a description stops
		 * matching the declaration it translates.
		 */

		/** What `modes.patch.yml` declares, and what the picker shows in Chinese. */
		const MODE_COPY = [
			{
				id: 'protoss',
				name: 'Protoss mode',
				description: 'The line: one agent, one loop, no delegation and no orchestration. Cheapest of the three, and the right choice for work that is small, truly serial, or wants tight supervision.',
				zh: {
					name: 'Protoss 模式',
					description: '直线：单 agent、单循环，不委派、不编排。三种模式里最省的一种，适合小任务、真正串行的工作，或需要紧密盯着的活儿。',
				},
			},
			{
				id: 'zerg',
				name: 'Zerg mode',
				description: 'The swarm: independent shards run at the same time, each in a fresh worker context that returns evidence and nothing else. The engine merges and deduplicates what comes back, repairs what fell short, and has an independent verifier judge it.',
				zh: {
					name: 'Zerg 模式',
					description: '集群：彼此独立的分片同时开跑，每片一个全新的 worker 上下文，只带证据回来。引擎合并去重、补做没达标的分片，最后交给独立验证者裁决。',
				},
			},
			{
				id: 'terran',
				name: 'Terran mode',
				description: 'The graph: a contract-aware DAG with explicit dependency edges, readiness scheduling, blocked propagation, policy-based repair, and an independent verifier. Use it when the steps have real order and the run must be able to say what it proved.',
				zh: {
					name: 'Terran 模式',
					description: '图：带契约的 DAG，显式依赖边、就绪即跑、失败向下阻塞、按策略补做，外加一次独立验证。步骤之间确有先后、而且这次执行需要说清自己证明了什么时用它。',
				},
			},
		]

		/** The language this overlay translates into. */
		const COPY_LANGUAGE = 'zh'

		/**
		 * Where preset copy is rendered, by the stable half of each class name: the
		 * hash in front of the underscore is per build, the local name after it is
		 * not. `_label` is the session header's read-only label, whose text sits
		 * beside its icon; the others are the new-task chip, the picker's menu rows
		 * and the roster cards in Settings.
		 */
		const COPY_SURFACES = [
			'[class*="_seatLabel"]',
			'[class*="_itemName"]',
			'[class*="_itemDesc"]',
			'[class*="_label"]',
			'[class*="_cardName"]',
			'[class*="_cardDesc"]',
		]

		/**
		 * Quiet time before a pass. A streamed answer mutates the document
		 * constantly, and none of those mutations can change a preset label, so the
		 * overlay waits for the DOM to settle rather than sweeping per frame.
		 */
		const COPY_SETTLE_MS = 120

		/**
		 * The two directions of the table, so a locale switch can be undone as
		 * exactly as it was applied.
		 * @returns the English-to-Chinese and Chinese-to-English tables.
		 */
		function copyTables() {
			const toChinese = new Map()
			const toEnglish = new Map()
			for (const mode of MODE_COPY) {
				toChinese.set(mode.name, mode.zh.name)
				toChinese.set(mode.description, mode.zh.description)
				toEnglish.set(mode.zh.name, mode.name)
				toEnglish.set(mode.zh.description, mode.description)
			}
			return { toChinese, toEnglish }
		}

		/**
		 * Rewrite one labelled element, or restore it.
		 *
		 * An element that owns nothing but text is replaced whole. One that carries
		 * an icon beside its text — the session header's label, and the picker's
		 * chip once its reveal animation has finished — has only its text nodes
		 * touched, because replacing the content would take the icon out with it.
		 * The `title` is the same copy in a hover, so it moves with it.
		 * @param element - a node from one of the surfaces.
		 * @param table - the direction to translate in.
		 */
		function rewriteCopy(element, table) {
			if (element.children.length === 0) {
				if (typeof element.textContent === 'string') {
					const next = table.get(element.textContent.trim())
					if (next !== undefined && next !== element.textContent) element.textContent = next
				}
			} else {
				for (const child of element.childNodes) {
					if (child.nodeType !== 3) continue
					const next = table.get(String(child.nodeValue ?? '').trim())
					if (next !== undefined) child.nodeValue = next
				}
			}
			const title = typeof element.getAttribute === 'function' ? element.getAttribute('title') : null
			const nextTitle = title === null ? undefined : table.get(title.trim())
			if (nextTitle !== undefined) element.setAttribute('title', nextTitle)
		}

		/**
		 * Install the overlay: one pass now, one on every locale change, and a
		 * debounced pass on every document mutation while Chinese is active.
		 *
		 * The locale service is a peer that may mount after this bundle, so the
		 * overlay waits for it instead of reading it once: a first pass with no
		 * locale to read would be a pass that never comes again.
		 * @param ctx - client root context.
		 */
		function installModeCopy(ctx) {
			ctx.inject(['locale'], (scoped) => {
				scoped.effect(() => {
					const locale = scoped.get('locale')
					if (locale == null || typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return () => {}
					const tables = copyTables()
					const root = document.documentElement ?? document.body ?? null
					let observer = null
					let settle = null

					/** Whether the shell is reading the language this overlay translates into. */
					const active = () => locale.getSnapshot?.().active === COPY_LANGUAGE

					/**
					 * One pass over every surface.
					 * @param table - the direction to translate in.
					 */
					const sweep = (table) => {
						for (const selector of COPY_SURFACES) {
							for (const element of document.querySelectorAll(selector)) rewriteCopy(element, table)
						}
					}

					/** Stop watching; a pass already scheduled is cancelled. */
					const standDown = () => {
						if (observer !== null) {
							observer.disconnect()
							observer = null
						}
						if (settle !== null) {
							window.clearTimeout(settle)
							settle = null
						}
					}

					/** Watch the document for the surfaces the shell mounts later. */
					const watch = () => {
						if (observer !== null || root === null || typeof MutationObserver !== 'function') return
						observer = new MutationObserver(() => {
							if (settle !== null) return
							settle = window.setTimeout(() => {
								settle = null
								sweep(active() ? tables.toChinese : tables.toEnglish)
							}, COPY_SETTLE_MS)
						})
						observer.observe(root, { childList: true, subtree: true, characterData: true })
					}

					/** Apply the reading's direction once, then keep up with what mounts. */
					const apply = () => {
						const chinese = active()
						standDown()
						sweep(chinese ? tables.toChinese : tables.toEnglish)
						if (chinese) watch()
					}

					apply()
					const unsubscribe = locale.subscribe?.(apply)
					return () => {
						standDown()
						unsubscribe?.()
					}
				}, 'purifier: mode copy')
			})
		}

		feature({ id: 'mode-copy', setup: installModeCopy })

		/* ---------------------------------------------------- the modes, marked */

		/**
		 * The class the drawn mark wears, and the attribute that names the drawing
		 * inside it — `<mode>:<kind>`, so a pass can tell a badge from a glyph and a
		 * mark that is already right from one whose mode moved under it.
		 *
		 * `MARK_OFF_ATTRIBUTE` is the other half: the shell's own generic glyph is
		 * stood aside, never removed, because React owns it and renders it again on
		 * the next pass. It wears its own attribute rather than a value of the
		 * mark's, so a pass looking for its own drawing can never find the shell's
		 * glyph and take it out of the tree.
		 */
		const MARK_CLASS = 'dsh-purifier-mode'
		const MARK_ATTRIBUTE = 'data-purifier-mark'
		const MARK_OFF_ATTRIBUTE = 'data-purifier-glyph-off'

		/**
		 * Every preset the shell shows a name for, with the drawing that stands
		 * beside it.
		 *
		 * A Loader row's icon reaches the Plugins page through its module's
		 * manifest — the manifest at `<specifier>/package.json` and the `icon` path
		 * inside it — so a row wears a mark of its own only by naming a module of
		 * its own. That is how this bundle's three rows do it. It cannot be how the
		 * shell's four do it: their rows name `@deepseek-ai/dsh-agent-preset` in
		 * the web-app layer, and a loader patch may not rename a row, so nothing
		 * outside the shell can hand `preset-standard` a different specifier.
		 *
		 * So the four are drawn here instead. The roster publishes every preset the
		 * shell can start a task under, and every surface that shows one renders
		 * its name: the marks ride those names, in both readings, and the shell's
		 * own four wear their mark for the same reason this bundle's three do.
		 *
		 * The four the shell ships wear the purifier core's brackets around their
		 * own ink, because they speak for the core this bundle is built on. The
		 * three this bundle declares do not. A mode *is* a row in the picker's
		 * menu, and the brand mark on all three of them said less about which one
		 * was chosen than three drawings of their own say, so each mode draws the
		 * menu it appears in: protoss one row, zerg three rows joined by nothing,
		 * terran three rows hanging off one rail — on the tile every mark of this
		 * bundle stands on.
		 *
		 * What separates a drawing's furniture from its ink is a comment,
		 * `<!-- ink -->`, and not a shape: the ink is everything below it.
		 * `mark-table.mjs`, `preset-icons.browser.mjs` and `verify.mjs` all read a
		 * file at that seam, which is what lets one rule serve both families —
		 * the three put their rows directly under the tile, the shell's four put
		 * theirs under the brackets, and neither has to be guessed from geometry.
		 *
		 * `tile` is the whole file — the family tile, the brackets or the rows, and
		 * the ink — and `mark` is the ink alone. A list row has room for a badge;
		 * the chip and the session header have the box the shell's own generic
		 * glyph was drawn in, and the tile at 14px would be mud. `verify.mjs` holds
		 * both strings to `lib/presets/<mode>/icon.svg`, which is the drawing's one
		 * home.
		 *
		 * The three this bundle declares take their names from the copy table
		 * above, so a translation moves in one place. The shell's four are
		 * translated by the shell, from its own dictionary, so both readings are
		 * pinned here — a shell that renames one of them stops showing its mark
		 * rather than showing the wrong one.
		 */
		const MODE_MARKS = [
			{
				id: 'standard',
				names: ['Standard mode', '标准模式'],
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Standard mode</title>
  <desc id="desc">The purifier core brackets around one green hexagon: the whole kit, in its plainest form.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <path d="M112 40 52 76v88l60 44v-40l-32-24v-52l32-20Z" fill="#F1F5F2"/>
  <path d="m144 40 60 36v88l-60 44v-40l32-24v-52l-32-20Z" fill="#C8D0CD"/>
  <!-- ink -->
  <path d="M128 90 160 108v36l-32 18-32-18v-36Z" fill="#4FCF95"/>
  <path d="M128 108 144 117v18l-16 9-16-9v-18Z" fill="#CFF6E4"/>
</svg>`,
				mark: `<path d="M128 90 160 108v36l-32 18-32-18v-36Z" fill="#4FCF95"/>
  <path d="M128 108 144 117v18l-16 9-16-9v-18Z" fill="#CFF6E4"/>`,
			},
			{
				id: 'ptc',
				names: ['PTC mode', 'PTC 模式'],
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">PTC mode</title>
  <desc id="desc">The purifier core brackets around three cyan bars, each shorter than the last: many calls in, one result out.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <path d="M112 40 52 76v88l60 44v-40l-32-24v-52l32-20Z" fill="#F1F5F2"/>
  <path d="m144 40 60 36v88l-60 44v-40l32-24v-52l-32-20Z" fill="#C8D0CD"/>
  <!-- ink -->
  <rect x="90" y="96" width="76" height="15" rx="7.5" fill="#2FB6CC"/>
  <rect x="104" y="121" width="48" height="15" rx="7.5" fill="#5FD8E8"/>
  <rect x="118" y="146" width="20" height="15" rx="7.5" fill="#C6F4FB"/>
</svg>`,
				mark: `<rect x="90" y="96" width="76" height="15" rx="7.5" fill="#2FB6CC"/>
  <rect x="104" y="121" width="48" height="15" rx="7.5" fill="#5FD8E8"/>
  <rect x="118" y="146" width="20" height="15" rx="7.5" fill="#C6F4FB"/>`,
			},
			{
				id: 'minimal',
				names: ['Minimal mode', '极简模式'],
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Minimal mode</title>
  <desc id="desc">The purifier core brackets around a single small grey shard: the fewest moving parts the core will run with.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <path d="M112 40 52 76v88l60 44v-40l-32-24v-52l32-20Z" fill="#F1F5F2"/>
  <path d="m144 40 60 36v88l-60 44v-40l32-24v-52l-32-20Z" fill="#C8D0CD"/>
  <!-- ink -->
  <path d="m128 110 18 16-18 16-18-16Z" fill="#9AA8B2"/>
</svg>`,
				mark: `<path d="m128 110 18 16-18 16-18-16Z" fill="#9AA8B2"/>`,
			},
			{
				id: 'cordis',
				names: ['Creator mode', '创造模式'],
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Creator mode</title>
  <desc id="desc">The purifier core brackets around a rose plus: one more thing added to the shell, written for it.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <path d="M112 40 52 76v88l60 44v-40l-32-24v-52l32-20Z" fill="#F1F5F2"/>
  <path d="m144 40 60 36v88l-60 44v-40l32-24v-52l-32-20Z" fill="#C8D0CD"/>
  <!-- ink -->
  <path d="M120 96h16v24h24v16h-24v24h-16v-24h-24v-16h24Z" fill="#E469A8"/>
  <rect x="120" y="120" width="16" height="16" rx="3" fill="#FFD9EE"/>
</svg>`,
				mark: `<path d="M120 96h16v24h24v16h-24v24h-16v-24h-24v-16h24Z" fill="#E469A8"/>
  <rect x="120" y="120" width="16" height="16" rx="3" fill="#FFD9EE"/>`,
			},
			{
				id: 'protoss',
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Protoss mode</title>
  <desc id="desc">A single amber menu row: the line, one agent and one loop.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <!-- ink -->
  <rect x="52" y="110" width="152" height="36" rx="18" fill="#DE9E36"/>
</svg>`,
				mark: `<rect x="52" y="110" width="152" height="36" rx="18" fill="#DE9E36"/>`,
			},
			{
				id: 'zerg',
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Zerg mode</title>
  <desc id="desc">Three equal violet menu rows joined by nothing: independent workers, fanned out at once.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <!-- ink -->
  <rect x="52" y="52" width="152" height="30" rx="15" fill="#A97DF0"/>
  <rect x="52" y="113" width="152" height="30" rx="15" fill="#A97DF0"/>
  <rect x="52" y="174" width="152" height="30" rx="15" fill="#A97DF0"/>
</svg>`,
				mark: `<rect x="52" y="52" width="152" height="30" rx="15" fill="#A97DF0"/>
  <rect x="52" y="113" width="152" height="30" rx="15" fill="#A97DF0"/>
  <rect x="52" y="174" width="152" height="30" rx="15" fill="#A97DF0"/>`,
			},
			{
				id: 'terran',
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Terran mode</title>
  <desc id="desc">Three blue menu rows hanging off one darker rail: ordered steps, joined by explicit edges.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <!-- ink -->
  <rect x="66" y="52" width="138" height="30" rx="15" fill="#6FA8F5"/>
  <rect x="66" y="113" width="138" height="30" rx="15" fill="#6FA8F5"/>
  <rect x="66" y="174" width="138" height="30" rx="15" fill="#6FA8F5"/>
  <rect x="52" y="52" width="26" height="152" rx="13" fill="#4E7FBF"/>
</svg>`,
				mark: `<rect x="66" y="52" width="138" height="30" rx="15" fill="#6FA8F5"/>
  <rect x="66" y="113" width="138" height="30" rx="15" fill="#6FA8F5"/>
  <rect x="66" y="174" width="138" height="30" rx="15" fill="#6FA8F5"/>
  <rect x="52" y="52" width="26" height="152" rx="13" fill="#4E7FBF"/>`,
			},
		]

		/**
		 * Where the shell renders a preset's name, and what the mark is there.
		 *
		 * A list row's name is a line of text, so its mark is a badge: the whole
		 * tile, on the text's baseline. The chip and the session header have a box
		 * the shell already fills with one generic glyph, so there the mark takes
		 * that box: the ink alone, and the shell's glyph is stood aside rather than
		 * removed, because React owns it and renders it again on the next pass.
		 * `aside` says where that glyph is — before the chip's label, inside the
		 * header's.
		 */
		const MARK_SURFACES = [
			{ selector: '[class*="_itemName"]', kind: 'tile' },
			{ selector: '[class*="_cardName"]', kind: 'tile' },
			{ selector: '[class*="_seatLabel"]', kind: 'glyph', aside: 'before' },
			{ selector: '[class*="_label"]', kind: 'glyph', aside: 'inside' },
		]

		/**
		 * Quiet time before a pass, for the same reason the copy overlay waits: a
		 * streamed answer mutates the document constantly and none of it can change
		 * which preset a name belongs to. A picker row is created on demand, the
		 * roster renders after its read arrives, and the chip is remounted when a
		 * task starts — all of which this catches, one quiet moment later.
		 */
		const MARK_SETTLE_MS = 120

		/**
		 * The marks, keyed by the name the shell renders them under: both readings
		 * of the three this bundle translates, and the pinned pair of the shell's
		 * four.
		 * @returns name to mark, for the lookup a pass makes per element.
		 */
		function markIndex() {
			const index = new Map()
			for (const mode of MODE_MARKS) {
				const copy = MODE_COPY.find(entry => entry.id === mode.id)
				for (const name of copy === undefined ? mode.names : [copy.name, copy.zh.name]) index.set(name, mode)
			}
			return index
		}

		/**
		 * Each mode's drawing as the two sources an `img` takes: the file itself
		 * for a badge, and an SVG holding only its ink for the box the shell's
		 * glyph was drawn in.
		 * @returns mode id to `{ tile, glyph }` data URLs.
		 */
		function markSources() {
			const sources = new Map()
			for (const mode of MODE_MARKS) {
				sources.set(mode.id, {
					tile: svgSource(mode.tile),
					glyph: svgSource(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">${mode.mark}</svg>`),
				})
			}
			return sources
		}

		/**
		 * One drawing as a data URL. The file travels as text rather than as base64
		 * because a drawing is read here, not uploaded: percent-encoding is what an
		 * `img` takes, and it keeps a mark a legible string in a bug report.
		 * @param svg - the drawing's markup.
		 * @returns the URL.
		 */
		function svgSource(svg) {
			return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
		}

		/** The mark this overlay drew into an element, if it is still there. */
		function drawnMark(element) {
			for (const child of element.children) {
				if (String(child.tagName).toLowerCase() !== 'img') continue
				if (typeof child.hasAttribute === 'function' && child.hasAttribute(MARK_ATTRIBUTE)) return child
			}
			return null
		}

		/** The shell's own generic glyph for a surface, if the shell rendered it. */
		function shellGlyph(element, aside) {
			if (aside === 'before') {
				const before = element.previousElementSibling
				return before != null && String(before.tagName).toLowerCase() === 'svg' ? before : null
			}
			for (const child of element.children) {
				if (String(child.tagName).toLowerCase() === 'svg') return child
			}
			return null
		}

		/** Stand the shell's glyph aside, so the mark takes its box. */
		function hideGlyph(element, aside) {
			const glyph = shellGlyph(element, aside)
			if (glyph !== null) glyph.setAttribute(MARK_OFF_ATTRIBUTE, '')
		}

		/** Give the shell's glyph its box back. */
		function showGlyph(element, aside) {
			const glyph = shellGlyph(element, aside)
			if (glyph !== null) glyph.removeAttribute(MARK_OFF_ATTRIBUTE)
		}

		/**
		 * Give one named element its mode's mark, or take a stale one back out.
		 *
		 * The element is asked what it says rather than what it is: the roster's
		 * ids reach the picker's store and stop there, while the name is what every
		 * surface renders — which also means a preset this bundle has no drawing
		 * for, a reader's own, is left exactly as the shell drew it.
		 * @param element - a node from one of the mark surfaces.
		 * @param surface - the surface it answered to, which is what the box is.
		 * @param marks - the table, keyed by name.
		 * @param sources - the table, keyed by mode id.
		 */
		function paintMark(element, surface, marks, sources) {
			const said = typeof element.textContent === 'string' ? element.textContent.trim() : ''
			const mode = marks.get(said)
			const drawn = drawnMark(element)
			if (mode === undefined) {
				if (drawn === null) return
				drawn.remove()
				if (surface.kind === 'glyph') showGlyph(element, surface.aside)
				return
			}
			// A mode that moved under a mark — a picker row reused for another
			// preset, or the chip after a switch — swaps the drawing in place.
			const wanted = `${mode.id}:${surface.kind}`
			if (drawn !== null && drawn.getAttribute(MARK_ATTRIBUTE) === wanted) return
			if (drawn !== null) drawn.remove()
			const image = document.createElement('img')
			image.setAttribute(MARK_ATTRIBUTE, wanted)
			image.className = `${MARK_CLASS}-${surface.kind}`
			image.src = sources.get(mode.id)[surface.kind]
			image.alt = ''
			image.setAttribute('aria-hidden', 'true')
			element.insertBefore(image, element.firstChild)
			if (surface.kind === 'glyph') hideGlyph(element, surface.aside)
		}

		/**
		 * Install the marks: one pass now, then a debounced pass whenever the
		 * document moves.
		 *
		 * The copy overlay watches the same document, but only while the shell
		 * reads Chinese, because that is when it has copy to restore. A mark
		 * belongs to a mode in either language, so this pass keeps its own watcher
		 * in both, and the two never touch the same node: copy lives in text, a
		 * mark is an element beside it.
		 * @param ctx - client root context.
		 */
		function installModeMark(ctx) {
			ctx.effect(() => {
				if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return () => {}
				const root = document.documentElement ?? document.body ?? null
				const marks = markIndex()
				const sources = markSources()
				let observer = null
				let settle = null

				/** One pass over every surface. */
				const sweep = () => {
					for (const surface of MARK_SURFACES) {
						for (const element of document.querySelectorAll(surface.selector)) paintMark(element, surface, marks, sources)
					}
				}

				/** Stop watching; a pass already scheduled is cancelled. */
				const standDown = () => {
					if (observer !== null) {
						observer.disconnect()
						observer = null
					}
					if (settle !== null) {
						window.clearTimeout(settle)
						settle = null
					}
				}

				/** Take every mark back out and give the shell its glyphs. */
				const withdraw = () => {
					for (const surface of MARK_SURFACES) {
						for (const element of document.querySelectorAll(surface.selector)) {
							const drawn = drawnMark(element)
							if (drawn !== null) drawn.remove()
							if (surface.kind === 'glyph') showGlyph(element, surface.aside)
						}
					}
				}

				/** Watch the document for the surfaces the shell mounts later. */
				const watch = () => {
					if (observer !== null || root === null || typeof MutationObserver !== 'function') return
					observer = new MutationObserver(() => {
						if (settle !== null) return
						settle = window.setTimeout(() => {
							settle = null
							sweep()
						}, MARK_SETTLE_MS)
					})
					observer.observe(root, { childList: true, subtree: true, characterData: true })
				}

				sweep()
				watch()
				return () => {
					standDown()
					withdraw()
				}
			}, 'purifier: mode marks')
		}

		feature({ id: 'mode-mark', setup: installModeMark })
		/* ------------------------------------------------------------- the form */

		/** The form's root class; its rules and its elements share the prefix. */
		const CONFIG_CLASS = 'dsh-purifier-config'

		/**
		 * The language the form is drawn in. The shell's locale service is a peer
		 * that can mount after this bundle, and a deployment may have none at all,
		 * so the form starts in English and follows the service when it arrives —
		 * the same road the mode copy next door takes.
		 */
		let FORM_LANGUAGE = 'en'

		/** The mounted forms, each a re-render waiting for the language to move. */
		const FORM_WATCHERS = new Set()

		/**
		 * One group's or one field's copy in the reader's language, falling back to
		 * English: a translation that has not caught up with a new knob shows the
		 * English sentence rather than an empty one.
		 * @param entry - an object carrying one sub-object per language.
		 * @param language - the language the form is being drawn in.
		 * @returns the entry's copy for that language.
		 */
		function pick(entry, language) {
			return entry[language] ?? entry.en
		}

		/**
		 * Follow the shell's reading language, and re-render every mounted form
		 * when it changes. A page with no locale service keeps English, which is
		 * what the copy tables fall back to anyway.
		 * @param ctx - client root context.
		 */
		function installFormLanguage(ctx) {
			ctx.inject(['locale'], (scoped) => {
				const store = scoped.get('locale')
				if (store == null) return
				const read = () => {
					const next = store.getSnapshot?.().active === 'zh' ? 'zh' : 'en'
					if (next === FORM_LANGUAGE) return
					FORM_LANGUAGE = next
					for (const notify of [...FORM_WATCHERS]) notify()
				}
				read()
				return store.subscribe?.(read)
			})
		}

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

		/** Every declared default, applied live: one move of every knob, one write. */
		function applyDefaults() {
			for (const { key } of FORM_FIELDS) applyKnob(key, DEFAULTS[key])
		}

		/**
		 * What one field says on hover: the host half's sentence for the knob, and
		 * the range it takes unless that range is only off and on, where the label
		 * and the switch already say so. The visible hint under the control is this
		 * bundle's own sentence; this is the host's, kept in the host's words.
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
		 * The language the form is drawn in, re-read whenever the shell's locale
		 * moves. It is a module-level cell rather than a prop because the locale
		 * service is watched by a feature of its own, which is what a deployment
		 * without one still needs.
		 * @returns the current language.
		 */
		function useFormLanguage() {
			const [language, setLanguage] = useState(FORM_LANGUAGE)
			useEffect(() => {
				const notify = () => setLanguage(FORM_LANGUAGE)
				FORM_WATCHERS.add(notify)
				notify()
				return () => { FORM_WATCHERS.delete(notify) }
			}, [])
			return language
		}

		/**
		 * One field's head: what the knob is called, what its value is counted in,
		 * and — once the value has left the value this bundle ships — the mark that
		 * says so and the control that puts it back. The reset is the whole point
		 * of the mark: a form of twenty-one knobs is one where "which of these did
		 * I move?" is a question worth answering without a reload.
		 * @param spec - the field's row in `FORM_FIELDS`.
		 * @param copy - the field's copy in the reader's language.
		 * @param id - the id of the control the label belongs to.
		 * @param view - the live form state and the callbacks one edit goes through.
		 * @returns the head element.
		 */
		function fieldHead(spec, copy, id, view) {
			const changed = view.value(spec.key) !== DEFAULTS[spec.key]
			return jsxs('div', {
				className: `${CONFIG_CLASS}-head`,
				children: [
					jsx('label', {
						id: `${id}-label`,
						className: `${CONFIG_CLASS}-label`,
						htmlFor: spec.control === 'segments' ? undefined : id,
						children: copy.label,
					}),
					copy.unit === '' ? null : jsx('span', { className: `${CONFIG_CLASS}-unit`, children: copy.unit }),
					jsxs('span', {
						className: `${CONFIG_CLASS}-marks`,
						children: [
							changed ? jsx('span', { className: `${CONFIG_CLASS}-changed`, children: view.strings.changed }) : null,
							changed
								? jsx('button', {
									type: 'button',
									className: `${CONFIG_CLASS}-reset`,
									disabled: !view.writable,
									title: view.strings.resetTitle(String(DEFAULTS[spec.key])),
									onClick: () => view.onReset(spec.key),
									children: view.strings.reset,
								})
								: null,
						],
					}, 'marks'),
				],
			}, 'head')
		}

		/**
		 * The two controls of one numeric knob: the slider that feels the value and
		 * the box that types it. They share a field, not a value — the box keeps
		 * the text being typed while the slider keeps the number it means.
		 * @param spec - the field's row in `FORM_FIELDS`.
		 * @param id - the field's id prefix.
		 * @param view - the live form state and the callbacks one edit goes through.
		 * @returns the control row.
		 */
		function sliderControl(spec, id, view) {
			const { key } = spec
			const [min, max] = BOUNDS[key]
			const shown = shownKnob(view.draft, view.state, key)
			const live = sliderKnob(view.draft, view.state, key)
			return jsxs('div', {
				className: `${CONFIG_CLASS}-control`,
				children: [
					jsx('input', {
						id,
						className: `${CONFIG_CLASS}-range`,
						type: 'range',
						min,
						max,
						step: spec.step,
						value: live,
						disabled: !view.writable,
						'aria-describedby': `${id}-hint`,
						style: { '--dsh-purifier-fill': `${r2(fillPercent(key, live))}%` },
						onChange: (event) => view.onEdit(key, event.target.value),
						onPointerUp: () => view.onRelease(key),
						onKeyUp: () => view.onRelease(key),
					}),
					jsxs('span', {
						className: `${CONFIG_CLASS}-box`,
						children: [
							jsx('input', {
								// A text box rather than a number box, and a decimal keypad
								// rather than a keyboard: the caret this bundle draws can only
								// be placed where a script can read the caret's index, and a
								// number box reports none.
								className: `${CONFIG_CLASS}-input`,
								type: 'text',
								inputMode: 'decimal',
								value: shown,
								disabled: !view.writable,
								'aria-label': view.copy(key).label,
								onChange: (event) => view.onEdit(key, event.target.value),
								// The arrows a number box would have stepped with are stepped
								// here, by the same step its slider takes, and held at the bound
								// the field declares.
								onKeyDown: (event) => {
									const direction = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0
									if (direction === 0) return
									event.preventDefault()
									const next = clampKnob(key, sliderKnob(view.draft, view.state, key) + direction * spec.step)
									if (next !== null) view.onEdit(key, String(r2(next)))
								},
								onBlur: () => view.onRelease(key),
							}),
							jsx('span', { className: `${CONFIG_CLASS}-suffix`, children: view.copy(key).unit }),
						],
					}, 'box'),
				],
			}, 'control')
		}

		/**
		 * One off-and-on knob as the shell's own switch: a two-state control that
		 * says which state it is in by its own shape, rather than a slider the user
		 * has to read a number off.
		 * @param spec - the field's row in `FORM_FIELDS`.
		 * @param id - the field's id prefix.
		 * @param view - the live form state and the callbacks one edit goes through.
		 * @returns the switch element.
		 */
		function switchControl(spec, id, view) {
			const on = sliderKnob(view.draft, view.state, spec.key) === 1
			return jsx('button', {
				id,
				type: 'button',
				role: 'switch',
				'aria-checked': on,
				'aria-label': view.copy(spec.key).label,
				'aria-describedby': `${id}-hint`,
				className: `${CONFIG_CLASS}-switch`,
				disabled: !view.writable,
				onClick: () => view.onPick(spec.key, on ? 0 : 1),
				children: jsx('span', { className: `${CONFIG_CLASS}-thumb` }),
			}, 'switch')
		}

		/**
		 * One enumerated knob as a segmented control: every value it can take is on
		 * screen with its own name, so a shape or a caption mode is chosen by
		 * reading three words rather than by decoding a number.
		 *
		 * It is a radiogroup, not a tablist: the segments are one value with
		 * several choices, and the arrow keys walk them the way a radio group
		 * does. The knob's own values are still 0, 1, 2 — what the patch, the
		 * projection and the browser half read — and only the control knows the
		 * names.
		 * @param spec - the field's row in `FORM_FIELDS`.
		 * @param id - the field's id prefix.
		 * @param view - the live form state and the callbacks one edit goes through.
		 * @returns the segmented control.
		 */
		function segmentsControl(spec, id, view) {
			const options = FORM_OPTIONS[view.language]?.[spec.key] ?? FORM_OPTIONS.en[spec.key]
			const current = Math.round(sliderKnob(view.draft, view.state, spec.key))
			/** Step to the next enabled segment, wrapping, the way a radiogroup walks. */
			const walk = (event, at) => {
				const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1
					: event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
				if (step === 0) return
				event.preventDefault()
				const next = (at + step + spec.options.length) % spec.options.length
				view.onPick(spec.key, next)
			}
			return jsxs('div', {
				role: 'radiogroup',
				'aria-labelledby': `${id}-label`,
				className: `${CONFIG_CLASS}-segments`,
				style: {
					'--dsh-purifier-segments': String(spec.options.length),
					'--dsh-purifier-segment': String(Math.max(0, current)),
				},
				children: [
					jsx('span', { className: `${CONFIG_CLASS}-glider`, 'aria-hidden': 'true' }, 'glider'),
					spec.options.map((option, at) => jsxs('button', {
						type: 'button',
						role: 'radio',
						'aria-checked': at === current,
						tabIndex: at === current ? 0 : -1,
						className: `${CONFIG_CLASS}-segment`,
						disabled: !view.writable,
						onClick: () => view.onPick(spec.key, at),
						onKeyDown: (event) => walk(event, at),
						children: [
							spec.preview === undefined ? null : jsx('span', {
								className: `${CONFIG_CLASS}-glyph`,
								'data-shape': option,
								'aria-hidden': 'true',
							}, 'glyph'),
							jsx('span', { children: options[option] }, 'name'),
						],
					}, option)),
				],
			}, 'segments')
		}

		/**
		 * One field of the form: its head, the control its range deserves, and the
		 * sentence that says what moving it does. The control is chosen from the
		 * knob rather than from taste — see `FORM_FIELDS`.
		 * @param spec - the field's row in `FORM_FIELDS`.
		 * @param view - the live form state and the callbacks one edit goes through.
		 * @returns the field element.
		 */
		function configField(spec, view) {
			const id = `${view.formId}-${spec.key}`
			const copy = view.copy(spec.key)
			return jsxs('div', {
				className: `${CONFIG_CLASS}-field`,
				'data-field': spec.key,
				'data-control': spec.control,
				title: fieldHint(spec.key),
				children: [
					fieldHead(spec, copy, id, view),
					spec.control === 'slider' ? sliderControl(spec, id, view) : null,
					spec.control === 'switch' ? switchControl(spec, id, view) : null,
					spec.control === 'segments' ? segmentsControl(spec, id, view) : null,
					jsx('p', { id: `${id}-hint`, className: `${CONFIG_CLASS}-hint`, children: copy.hint }),
				],
			}, spec.key)
		}

		/**
		 * The bundle's configuration, as the Plugins page renders it: one section
		 * per group of knobs, one field per knob, and every edit live — the
		 * stylesheet, the orb and the gaze follow in the same frame — while the
		 * write that persists it follows on a short debounce, so a drag is one
		 * entry in the profile patch rather than sixty. Save is what writes without
		 * waiting, and what retries a write the host refused.
		 * @param props - the slot's owner props, plus the injected namespace scope.
		 * @returns the form, or null where the page asks only for a summary line.
		 */
		function PurifierConfig(props) {
			const scope = props.scope
			const state = useConfigState(scope)
			const language = useFormLanguage()
			const [draft, setDraft] = useState(null)
			const [, bump] = useState(0)
			const formId = useId().replace(/[^A-Za-z0-9_-]/g, '')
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
			const strings = formStrings(language)
			const ready = state.status === 'ready' || state.status === 'loading'
			const writable = ready && state.writable === true
			// What Save would write. Building it here is also what retires a queue
			// entry the projection has since caught up with.
			const queued = writable ? pendingPlan(state) : []
			const status = !ready ? strings.waiting : !writable ? strings.readOnly
				: writeState === 'saving' ? strings.saving
					: writeState === 'saved' ? strings.saved
						: writeState === 'refused' ? strings.refused : ''
			const view = {
				draft,
				state,
				writable,
				strings,
				language,
				formId: `purifier-${formId}`,
				copy: (key) => (FORM_COPY[language] ?? FORM_COPY.en)[key] ?? FORM_COPY.en[key],
				value: (key) => servedKnob(state, key),
				onPick: (key, value) => { edit(key, String(value)); release(key) },
				onEdit: edit,
				onRelease: release,
				onReset: (key) => {
					setDraft((current) => {
						if (current === null || current[key] === undefined) return current
						const next = { ...current }
						delete next[key]
						return Object.keys(next).length === 0 ? null : next
					})
					applyKnob(key, DEFAULTS[key])
					flushNow()
				},
			}
			/**
			 * One edit, from either control of a slider. The draft keeps the text the
			 * user is typing, the table takes the number it means — applied now, not
			 * on a Save — and the write that persists it waits for the drag to stop.
			 * An emptied box asks for no write at all: empty is not zero.
			 */
			function edit(key, raw) {
				setDraft((current) => ({ ...(current ?? {}), [key]: raw }))
				if (String(raw).trim() === '') return
				applyKnob(key, Number(raw))
			}
			/** A control that has let go: its text snaps to the value it applied. */
			function release(key) {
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
				'data-language': language,
				children: [
					FORM_GROUPS.map((group) => {
						const copy = pick(group, language)
						return jsxs('section', {
							className: `${CONFIG_CLASS}-group`,
							'data-group': group.id,
							children: [
								jsxs('div', {
									className: `${CONFIG_CLASS}-groupHead`,
									children: [
										jsx('h4', { className: `${CONFIG_CLASS}-groupTitle`, children: copy.title }),
										jsx('p', { className: `${CONFIG_CLASS}-groupNote`, children: copy.note }),
									],
								}, 'head'),
								jsx('div', {
									className: `${CONFIG_CLASS}-fields`,
									children: FORM_FIELDS.filter((field) => field.group === group.id)
										.map((field) => configField(field, view)),
								}, 'fields'),
							],
						}, group.id)
					}),
					jsxs('div', {
						className: `${CONFIG_CLASS}-actions`,
						children: [
							jsx('button', {
								className: `${CONFIG_CLASS}-button ${CONFIG_CLASS}-save`,
								type: 'button',
								disabled: !writable || writeState === 'saving' || queued.length === 0,
								onClick: () => flushNow(),
								children: strings.save,
							}),
							jsx('button', {
								className: `${CONFIG_CLASS}-button`,
								type: 'button',
								disabled: !writable,
								onClick: () => {
									setDraft(null)
									applyDefaults()
								},
								children: strings.defaults,
							}),
							jsx('span', {
								className: `${CONFIG_CLASS}-note`,
								role: 'status',
								children: status,
							}),
						],
					}),
					// The import panel stands below the knobs and above the buttons:
					// it is the one part of this page that is not a value, and it is
					// drawn from its own fragment next door.
					jsx(ImportPanel, { view, language }, 'import'),
					jsx('p', { className: `${CONFIG_CLASS}-live`, children: strings.live }),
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

		/**
		 * The language watch is its own feature: a deployment without a locale
		 * service still gets the form, in the copy tables' English, rather than no
		 * form at all.
		 */
		feature({ id: 'form-language', setup: installFormLanguage })
		/* --------------------------------------------------------- the import */

		/**
		 * The import panel: the foot of this bundle's configuration page, and
		 * the only place in the shell where a conversation that happened in
		 * *another* coding agent becomes a Session of this one.
		 *
		 * It is a page and not a command because an import is a choice made by
		 * reading: which agent, which conversation, and — for a session whose
		 * project has moved or is gone — which of this profile's projects to
		 * file it under. Each of those is a list to look at, and the browser
		 * half draws it.
		 *
		 * What the browser half does *not* do is read anything. The transcript
		 * trees belong to the host, the Session log is written by the host's
		 * persistence seam, and this half sends one request and draws what comes
		 * back. The one thing it owns is what happens after a write lands: the
		 * shell's session list is refreshed, so the session the user just
		 * imported is in the sidebar rather than only in this panel.
		 */

		/** The route the host registers the import surface under. */
		const IMPORT_ROUTE = '/purifier/import'

		/** The panel's own class prefix; its elements and rules share it. */
		const IMPORT_CLASS = 'dsh-purifier-import'

		/**
		 * The two services the panel leans on after an import, as the shell
		 * exposes them: the Session list, which knows how to re-read itself, and
		 * the workspace navigation, which knows how to open a session by id.
		 * Both are peers that may mount after this bundle, so they arrive through
		 * `inject` and are read at the moment they are used.
		 */
		const IMPORT_SHELL = { sessions: null, workspace: null }

		/**
		 * One request, and the JSON it answers with, or null. A page whose host
		 * has no such route, or a fetch that fails, is answered as "nothing" —
		 * the panel says it could not read, which is the truth, rather than
		 * throwing a rejection nobody is waiting for.
		 * @param body - the request body, serialized as JSON.
		 * @returns the answer, or null.
		 */
		async function importAsk(body) {
			if (typeof window === 'undefined' || typeof window.fetch !== 'function') return null
			try {
				const response = await window.fetch(IMPORT_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify(body),
				})
				if (response.ok !== true) return null
				return await response.json()
			} catch {
				return null
			}
		}

		/**
		 * The panel's words, in the reader's language. They are this fragment's
		 * own rather than the knob table's: the panel names the other agents on
		 * this machine, and an agent's name is a proper noun that does not
		 * translate.
		 */
		const IMPORT_COPY = {
			en: {
				title: 'Import a session',
				note: 'Read a conversation another coding agent kept on this machine, and open it here as a Session of this harness — its turns become the context the next reply is written against.',
				rescan: 'Scan again',
				scanning: 'Reading what the other agents on this machine have…',
				unavailable: 'Nothing to read: this page could not reach the host’s importer.',
				empty: 'No sessions found.',
				target: 'File the import under',
				ownDir: 'the directory the session ran in',
				pick: 'a project of this profile…',
				import: 'Import',
				importing: 'Importing…',
				open: 'Open',
				imported: (title, count) => `Imported “${title}” — ${count} messages, and it is in the session list now.`,
				refused: (reason) => `The import did not happen: ${reason}.`,
				ready: (agent, count) => `${agent} has ${count} sessions; showing the newest.`,
				pickRow: (title) => `Select “${title}”`,
				importPicked: (count) => `Import ${count} selected`,
				batching: (at, count) => `Importing ${at} of ${count}…`,
				batched: (ok, count, reason) => (ok === count
					? `Imported all ${count} sessions, and they are in the session list now.`
					: `Imported ${ok} of ${count} sessions; the first that did not happen said: ${reason}.`),
				count: (n) => `${n} msg`,
				ago: (text) => text,
			},
			zh: {
				title: '导入会话',
				note: '把本机其他编程 agent 的会话读进来，在这里开成一个 DSH 会话——它原本的对话会成为下一轮回答所依据的上下文。',
				rescan: '重新扫描',
				scanning: '正在读取本机其他 agent 的会话…',
				unavailable: '读不到内容：这个页面联系不上宿主机的导入接口。',
				empty: '没有找到会话。',
				target: '导入到',
				ownDir: '会话原来所在的目录',
				pick: '选一个本配置里的项目…',
				import: '导入',
				importing: '导入中…',
				open: '打开',
				imported: (title, count) => `已导入「${title}」——${count} 条消息，已经出现在会话列表里。`,
				refused: (reason) => `没有导入成功：${reason}。`,
				ready: (agent, count) => `${agent} 共 ${count} 个会话，这里显示最新的。`,
				pickRow: (title) => `选中「${title}」`,
				importPicked: (count) => `导入所选的 ${count} 个`,
				batching: (at, count) => `正在导入第 ${at} 个，共 ${count} 个…`,
				batched: (ok, count, reason) => (ok === count
					? `已导入全部 ${count} 个会话，已经出现在会话列表里。`
					: `导入了 ${ok} 个，共 ${count} 个；第一个没成功的原因：${reason}。`),
				count: (n) => `${n} 条`,
				ago: (text) => text,
			},
		}

		/**
		 * How long ago, in the reader's language and at a glance: minutes, hours,
		 * days. The panel is a list of other agents' history, where the exact
		 * minute a session was last used is noise.
		 * @param at - the time in epoch milliseconds, or 0 when unknown.
		 * @param language - the language the panel is drawn in.
		 * @returns the phrase, or the empty string when there is no time.
		 */
		function importAgo(at, language) {
			if (!Number.isFinite(at) || at <= 0) return ''
			const minutes = Math.max(0, Math.round((Date.now() - at) / 60000))
			if (minutes < 1) return language === 'zh' ? '刚刚' : 'just now'
			if (minutes < 60) return language === 'zh' ? `${minutes} 分钟前` : `${minutes}m ago`
			const hours = Math.round(minutes / 60)
			if (hours < 24) return language === 'zh' ? `${hours} 小时前` : `${hours}h ago`
			const days = Math.round(hours / 24)
			if (days < 30) return language === 'zh' ? `${days} 天前` : `${days}d ago`
			return new Date(at).toISOString().slice(0, 10)
		}

		/**
		 * One session row's second line: where it ran, when it was last used, and
		 * how much of it there is. Every part is optional, because the agents
		 * differ in what they record — Cursor's CLI writes no time at all, Codex's
		 * index no message count — and a missing part is left out rather than
		 * filled with a zero.
		 * @param session - the row as the host listed it.
		 * @param language - the language the panel is drawn in.
		 * @returns the line.
		 */
		function importMeta(session, language) {
			const strings = IMPORT_COPY[language] ?? IMPORT_COPY.en
			const parts = []
			if (typeof session.cwd === 'string' && session.cwd !== '') parts.push(session.cwd)
			const ago = importAgo(session.updatedAt, language)
			if (ago !== '') parts.push(ago)
			if (Number.isFinite(session.messages) && session.messages > 0) parts.push(strings.count(session.messages))
			return parts.join(' · ')
		}

		/**
		 * The panel itself.
		 *
		 * It reads once when it appears — a scan is the host's work, and the page
		 * has just been opened by someone who wants to see the list — and again
		 * whenever the user asks. Everything else is local: choosing an agent is
		 * a filter over what the scan already returned, and an import is one
		 * request.
		 * @param props - the form's own view, which carries the knobs and the
		 *   language the panel is drawn in.
		 * @returns the panel, or null when the knob has it off.
		 */
		function ImportPanel(props) {
			const language = props.language
			const strings = IMPORT_COPY[language] ?? IMPORT_COPY.en
			const enabled = props.view.value('importEnabled') === 1
			const [sources, setSources] = useState(null)
			const [agent, setAgent] = useState('')
			const [busy, setBusy] = useState('')
			const [note, setNote] = useState('')
			const [failed, setFailed] = useState(false)
			const [done, setDone] = useState(null)
			const [target, setTarget] = useState('')
			const [scanning, setScanning] = useState(false)
			// The sessions ticked for a batch, by id, in the agent the list shows.
			const [picked, setPicked] = useState([])
			const targetId = `${props.view.formId}-import-target`
			/**
			 * Read what the other agents have. The panel keeps the last answer
			 * while a new one is in flight, so pressing "scan again" does not blank
			 * the list the user is reading.
			 */
			const scan = async () => {
				setScanning(true)
				const answer = await importAsk({ action: 'list' })
				setScanning(false)
				if (answer === null || answer.ok !== true || !Array.isArray(answer.agents)) {
					setSources([])
					setFailed(true)
					setNote(strings.unavailable)
					return
				}
				const available = answer.agents.filter((entry) => entry.available && entry.sessions.length > 0)
				setSources(available)
				setPicked([])
				setFailed(false)
				setNote(available.length === 0 ? strings.empty : '')
				setAgent((current) => (available.some((entry) => entry.id === current) ? current : available[0]?.id ?? ''))
			}
			useEffect(() => {
				if (!enabled) return undefined
				scan()
				return undefined
				// The scan is the page's own act, and it is re-run only when the
				// panel is switched on or the reader's language moves under it.
			}, [enabled, language])
			if (!enabled) return null
			const current = (sources ?? []).find((entry) => entry.id === agent) ?? null
			const workspaces = IMPORT_SHELL.workspaces?.() ?? []
			/**
			 * The one request an import is, for one session.
			 * @param session - the row to import.
			 * @returns the host's answer, or null.
			 */
			const ask = (session) => importAsk({
				action: 'import',
				agent: session.agent,
				id: session.id,
				...(target === '' ? {} : { project: target }),
			})
			/**
			 * Import one session, then put it where the user can see it: the
			 * shell's own list is re-read, because a Session written by this bundle
			 * is not one the shell watched being created.
			 */
			const run = async (session) => {
				setBusy(session.id)
				setDone(null)
				const answer = await ask(session)
				setBusy('')
				if (answer === null || answer.ok !== true) {
					setFailed(true)
					setNote(strings.refused(answer?.reason ?? 'unreachable'))
					return
				}
				setFailed(false)
				setDone({ id: answer.sessionId, title: answer.title || session.title })
				setNote(strings.imported(answer.title || session.title, answer.messages ?? session.messages))
				try {
					await IMPORT_SHELL.sessions?.refresh?.()
				} catch {
					// A list that cannot re-read itself is a list that shows up on
					// the next load; the import itself has already happened.
				}
			}
			/**
			 * Import every ticked session, one request at a time and in the order
			 * the list shows them — the route writes one Session per request, and a
			 * batch is that route asked again rather than a second surface. A
			 * refusal does not stop the batch: the rest are still worth bringing
			 * over, and the note at the end says how many landed and why the first
			 * that did not, did not. The shell's list is re-read once, at the end.
			 */
			const runPicked = async () => {
				const queue = (current?.sessions ?? []).filter((session) => picked.includes(session.id))
				if (queue.length === 0) return
				setBusy('batch')
				setDone(null)
				setFailed(false)
				let landed = 0
				let refusal = ''
				let last = null
				for (const [index, session] of queue.entries()) {
					setNote(strings.batching(index + 1, queue.length))
					const answer = await ask(session)
					if (answer === null || answer.ok !== true) {
						if (refusal === '') refusal = answer?.reason ?? 'unreachable'
						continue
					}
					landed += 1
					last = { id: answer.sessionId, title: answer.title || session.title }
				}
				setBusy('')
				setPicked([])
				setDone(last)
				setFailed(landed < queue.length)
				setNote(strings.batched(landed, queue.length, refusal))
				if (landed === 0) return
				try {
					await IMPORT_SHELL.sessions?.refresh?.()
				} catch {
					// As for one import: the Sessions are written either way.
				}
			}
			/** Tick or untick one session for the batch. */
			const toggle = (id) => setPicked((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]))
			return jsxs('section', {
				className: IMPORT_CLASS,
				'data-import': 'panel',
				children: [
					jsxs('div', {
						className: `${IMPORT_CLASS}-head`,
						children: [
							jsx('h4', { className: `${IMPORT_CLASS}-title`, children: strings.title }),
							jsx('p', { className: `${IMPORT_CLASS}-note`, children: strings.note }),
						],
					}, 'head'),
					jsxs('div', {
						className: `${IMPORT_CLASS}-bar`,
						children: [
							(sources ?? []).map((entry) => jsxs('button', {
								type: 'button',
								className: `${IMPORT_CLASS}-source`,
								'data-source': entry.id,
								'aria-pressed': entry.id === agent,
								disabled: scanning,
								onClick: () => { setAgent(entry.id); setDone(null); setPicked([]) },
								children: [
									jsx('span', { children: entry.label }, 'label'),
									jsx('span', { className: `${IMPORT_CLASS}-count`, children: String(entry.found) }, 'count'),
								],
							}, entry.id)),
							jsx('button', {
								type: 'button',
								className: `${IMPORT_CLASS}-scan`,
								disabled: scanning,
								onClick: () => { scan() },
								children: scanning ? strings.scanning : strings.rescan,
							}, 'scan'),
						],
					}, 'bar'),
					current === null ? null : jsxs('div', {
						className: `${IMPORT_CLASS}-target`,
						children: [
							jsx('label', { htmlFor: targetId, className: `${IMPORT_CLASS}-targetLabel`, children: strings.target }),
							jsxs('select', {
								id: targetId,
								className: `${IMPORT_CLASS}-select`,
								value: target,
								onChange: (event) => setTarget(event.target.value),
								children: [
									jsx('option', { value: '', children: strings.ownDir }, 'own'),
									workspaces.length === 0 ? null : jsx('option', { value: '', disabled: true, children: strings.pick }, 'pick'),
									workspaces.map((workspace) => jsx('option', {
										value: workspace.path,
										children: workspace.path,
									}, workspace.workspaceId)),
								],
							}, 'select'),
						],
					}, 'target'),
					jsx('ul', {
						className: `${IMPORT_CLASS}-list`,
						children: (current?.sessions ?? []).map((session) => jsxs('li', {
							className: `${IMPORT_CLASS}-row`,
							'data-agent': current.id,
							'data-session': session.id,
							children: [
								jsx('input', {
									type: 'checkbox',
									className: `${IMPORT_CLASS}-pick`,
									checked: picked.includes(session.id),
									disabled: busy !== '',
									'aria-label': strings.pickRow(session.title),
									onChange: () => toggle(session.id),
								}, 'pick'),
								jsxs('span', {
									className: `${IMPORT_CLASS}-row`,
									children: [
										jsx('span', {
											className: `${IMPORT_CLASS}-rowTitle`,
											title: session.cwd ?? '',
											children: session.title,
										}, 'title'),
										jsx('span', {
											className: `${IMPORT_CLASS}-rowMeta`,
											children: importMeta(session, language),
										}, 'meta'),
									],
								}, 'text'),
								jsx('button', {
									type: 'button',
									className: `${IMPORT_CLASS}-go`,
									disabled: busy !== '',
									onClick: () => { run(session) },
									children: busy === session.id ? strings.importing : strings.import,
								}, 'go'),
							],
						}, `${current.id}:${session.id}`)),
					}, 'list'),
					jsxs('div', {
						className: `${IMPORT_CLASS}-foot`,
						children: [
							jsx('span', {
								className: `${IMPORT_CLASS}-status`,
								'data-state': failed ? 'failed' : done === null ? 'idle' : 'done',
								role: 'status',
								children: note === '' && current !== null ? strings.ready(current.label, current.found) : note,
							}, 'status'),
							picked.length === 0 ? null : jsx('button', {
								type: 'button',
								className: `${IMPORT_CLASS}-batch`,
								disabled: busy !== '',
								onClick: () => { runPicked() },
								children: strings.importPicked(picked.length),
							}, 'batch'),
							done === null ? null : jsx('button', {
								type: 'button',
								className: `${IMPORT_CLASS}-open`,
								onClick: () => {
									try {
										IMPORT_SHELL.workspace?.openSession?.(done.id)
									} catch {
										// A shell that will not open it still has it in the
										// list, which is where the user found it.
									}
								},
								children: strings.open,
							}, 'open'),
						],
					}, 'foot'),
				],
			})
		}

		/**
		 * The two services the panel uses after an import, taken apart from each
		 * other: a shell whose session list can be re-read is still worth having
		 * when nothing can be opened, and the other way round. The workspaces
		 * reader answers with the profile's projects, which is what the target
		 * menu offers.
		 * @param ctx - client root context.
		 */
		function installImportServices(ctx) {
			ctx.inject(['sessions'], (scoped) => {
				IMPORT_SHELL.sessions = scoped.get('sessions') ?? null
				scoped.effect(() => () => { IMPORT_SHELL.sessions = null }, 'purifier: import session list')
			})
			ctx.inject(['workspaces'], (scoped) => {
				const store = scoped.get('workspaces')?.list
				IMPORT_SHELL.workspaces = typeof store?.getSnapshot === 'function'
					? () => {
						const snapshot = store.getSnapshot()
						const items = Array.isArray(snapshot?.items) ? snapshot.items : []
						return items
							.filter((item) => typeof item?.path === 'string' && item.path !== '')
							.map((item) => ({ workspaceId: item.workspaceId, path: item.path }))
					}
					: null
				scoped.effect(() => () => { IMPORT_SHELL.workspaces = null }, 'purifier: import projects')
			})
			ctx.inject(['uiWorkspace'], (scoped) => {
				const workspace = scoped.get('uiWorkspace')
				IMPORT_SHELL.workspace = typeof workspace?.openSession === 'function' ? workspace : null
				scoped.effect(() => () => { IMPORT_SHELL.workspace = null }, 'purifier: import navigation')
			})
		}

		/**
		 * The panel is a setup rather than an effect, for the same reason the form
		 * is: it waits for services the shell may mount later.
		 */
		feature({ id: 'import-panel', setup: installImportServices })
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


		/* --------------------------------------------------------------- apply */

		/**
		 * Contribute every registered feature for as long as this plugin is
		 * mounted, in the order the files under `src/` declare them: the stylesheet,
		 * the bot in the mark's cell, the sidebar rail, the vim layer with its seat
		 * in the shell's composer dock, the caret, the bundle's configuration form,
		 * and the loader orbs. Each feature's own file says what it contributes;
		 * this function never learns their names.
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
		return module.exports
	},
})
})()
