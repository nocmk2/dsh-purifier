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
		const { useCallback, useEffect, useId, useRef, useState } = require('react')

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
		 * Three places draw it: the halo along a running Session's row, the fill the
		 * collapsed rail lights its tile with, and the glyph on the row of a group
		 * with live work under it. They are one light, and the one switch stands all
		 * three down — but it stands down two different things at once. The halo is
		 * decoration and goes; the breath is behaviour and stops. What it never takes
		 * is state: the shell's own ongoing dot still sits on the row, the rail's
		 * tile keeps its lit fill, because in a column of characters that fill is the
		 * only thing that can say a Session is working, and the group's glyph takes
		 * the accent, which says the same thing in the one ink the shell reserves for
		 * work in progress.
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

		/**
		 * The still mark a group's glyph falls back to, as the rule that draws it: the
		 * accent, held.
		 *
		 * Two viewers are left without a breath, and they arrive by different routes.
		 * The switch is read here, so its copy of the rule stands at the top level of
		 * the sheet; the platform's own request for less motion is a media query no
		 * fragment can evaluate, so its copy stands behind the reduce query — and
		 * exactly one of the two is in the sheet, because a breath is the only rival
		 * this rule has. Nothing else in the sheet colours that glyph: where a breath
		 * runs, the glyph keeps the ink the shell gave it and the movement is the
		 * whole of the state.
		 * @param selector - the glyphs the mark is drawn on, named by the run's own script.
		 * @returns the rule, standing at whichever of the two gates asked for it.
		 */
		function glowStill(selector) {
			const rule = `${selector} {\n  color: var(--dsw-alias-state-business-primary, #4176e6);\n}`
			// The copy that stands inside the query is indented into it, the way every
			// other rule in the sheet stands at the column of the block it is in.
			return TUNING.glowEnabled >= 0.5
				? `@media (prefers-reduced-motion: reduce) {\n${rule.replace(/^/gm, '  ')}\n}`
				: rule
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
		 * The words are also what the settings page's search box matches a query
		 * against — `formSearchHits` below turns them into the index it reads —
		 * so the index can never describe a form the tables no longer draw.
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
				id: 'next',
				en: { title: 'Next prompts', note: 'Three things to say next, offered on a tab at the composer’s edge once a turn has ended.' },
				zh: { title: '下一步提示', note: '一轮结束后，在输入框上沿的标签里给出三条可以接着说的话。' },
			},
			{
				id: 'side',
				en: { title: 'Side conversation', note: 'The /side command: a question asked in a fork of this conversation, opened in a pane of the right column beside it.' },
				zh: { title: '侧会话', note: '/side 命令：在本会话的一个分叉里提问，结果开在右侧栏的一格里，与原对话并排。' },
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
				id: 'yolo',
				en: { title: 'Yolo', note: 'The agent answers its own questions and keeps going, instead of stopping to ask you.' },
				zh: { title: '不打扰模式', note: 'agent 自己把问题答掉继续往下跑，不再停下来问你。' },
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
			{
				id: 'flow',
				en: { title: 'Flow edge', note: 'While a turn runs, the composer’s right-hand edge lights up and is the button that stops it. An idle composer keeps its own send button.' },
				zh: { title: '流光条', note: '运行时输入框右侧整条竖边亮起流光，点它即停止；没在运行时不显示，用原来的发送按钮。' },
			},
			{
				id: 'fleet',
				en: { title: 'Fleet door', note: 'The agent family in the right sidebar: the Fleet view dsh-context draws, opened as a panel beside the chat.' },
				zh: { title: '编队入口', note: '右栏里的 Agent 家族：把 dsh-context 画的编队视图开在对话旁边。' },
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
			{ key: 'railCardNote', group: 'rail', control: 'switch' },
			{ key: 'railCardNoteMs', group: 'rail', control: 'slider', step: 500 },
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
			{ key: 'nextEnabled', group: 'next', control: 'switch' },
			{ key: 'sideEnabled', group: 'side', control: 'switch' },
			{ key: 'cmdEnabled', group: 'command', control: 'switch' },
			{ key: 'cmdTimeoutMs', group: 'command', control: 'slider', step: 1000 },
			{ key: 'cmdMaxChars', group: 'command', control: 'slider', step: 500 },
			{ key: 'viewRail', group: 'head', control: 'segments', options: ['head', 'left', 'right'] },
			{ key: 'notifyEnabled', group: 'notify', control: 'switch' },
			{ key: 'explainEnabled', group: 'explain', control: 'switch' },
			{ key: 'yoloEnabled', group: 'yolo', control: 'switch' },
			{ key: 'coreBoardEnabled', group: 'core', control: 'switch' },
			{ key: 'importEnabled', group: 'import', control: 'switch' },
			{ key: 'importMaxMessages', group: 'import', control: 'slider', step: 1 },
			{ key: 'flowEnabled', group: 'flow', control: 'switch' },
			{ key: 'flowDrift', group: 'flow', control: 'slider', step: 0.1 },
			{ key: 'fleetEnabled', group: 'fleet', control: 'switch' },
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
				glowEnabled: { label: 'Draw the glow', unit: '', hint: 'On: running rows and the group icon breathe in light. Off: no glow or breath.' },
				glowBreath: { label: 'Breath', unit: 's', hint: 'Seconds per breath of a running row’s glow. Larger is slower and quieter.' },
				glowDrift: { label: 'Drift', unit: 's', hint: 'Seconds for the glow to travel its edge; 0 holds the gradient where it is.' },
				botRestYaw: { label: 'Face left and right', unit: '°', hint: 'Where the eyes sit with no pointer. 0 faces them forward, so they swing evenly.' },
				botRestPitch: { label: 'Face up and down', unit: '°', hint: 'The same, vertically: the height the eyes rest at. 0 levels them.' },
				botYaw: { label: 'Look left and right', unit: '°', hint: 'The furthest the eyes turn sideways; 0 keeps them facing forward.' },
				botPitch: { label: 'Look up and down', unit: '°', hint: 'The furthest the eyes turn vertically; 0 keeps them level.' },
				railWidth: { label: 'Tile width', unit: 'px', hint: 'How wide a collapsed icon is, 32–56: 40 draws the 32px box, 48 the shipped row.' },
				railMarks: { label: 'Caption under the icon', unit: '', hint: 'What sits under each rail icon: nothing, a one-character name, or initials.' },
				railCardNote: { label: 'Say what the Session is doing', unit: '', hint: 'On: the hover card gains a model-written line on the Session. Off: nothing sent.' },
				railCardNoteMs: { label: 'Summary deadline', unit: 'ms', hint: 'How long the card waits for that line; reached, it draws without it.' },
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
				nextEnabled: { label: 'Offer what to say next', unit: '', hint: 'On: a turn that ends — or a Session opened after one — leaves a tab on the composer’s top edge; Tab opens three things you could send, and picking one puts it in the draft — nothing is sent for you. Off: no tab, and nothing is asked of the model.' },
				sideEnabled: { label: 'The /side command', unit: '', hint: 'On: /side cuts a side conversation — read-only unless asked otherwise — and opens it in a pane of the right column, beside the conversation it came from; closing that tab puts the fork away. Off: the command is not offered.' },
				cmdEnabled: { label: 'The ! command line', unit: '', hint: 'On: a draft starting with ! runs as a shell command here; off: plain text.' },
				cmdTimeoutMs: { label: 'Deadline', unit: 'ms', hint: 'How long a command may run before it is stopped; a build wants more.' },
				cmdMaxChars: { label: 'Output kept', unit: 'chars', hint: 'How much of each stream the console keeps; past this it is cut.' },
				viewRail: { label: 'View switcher', unit: '', hint: 'Where the two view tabs stand: in the head’s own second row, or on their end at either edge of the conversation column.' },
				notifyEnabled: { label: 'Notify when away', unit: '', hint: 'On: with this window behind another, a finished task, an approval or a question raises a system notification; click it to go back. Off: nothing is raised.' },
				explainEnabled: { label: 'Explain the command', unit: '', hint: 'On: the model says in one sentence what a command waiting for approval will do. Off: the command alone, and nothing is sent.' },
				yoloEnabled: { label: 'Answer questions for me', unit: '', hint: 'On: a question the agent would stop and ask is answered here instead — its recommended option, or the first it offered — and the run continues. Off: you are asked. Best for unattended runs; the log says what was chosen.' },
				coreBoardEnabled: { label: 'Show the core board', unit: '', hint: 'On: a session running a core plan shows its nodes and the verdict in the head. Off: no board.' },
				importEnabled: { label: 'Show the import panel', unit: '', hint: 'On: the panel lists what the other coding agents here kept, and opens one of their sessions as a Session of this harness. Off: no panel.' },
				importMaxMessages: { label: 'Messages carried', unit: 'msg', hint: 'How much of a conversation an import brings over, counted back from its newest message.' },
				flowEnabled: { label: 'Composer flow edge', unit: '', hint: 'On: a lit right edge on the composer stops a running turn when pressed. Off: the shell’s own send and stop buttons.' },
				flowDrift: { label: 'Light travel', unit: 's', hint: 'Seconds for the gradient to sweep the edge once; 0 holds the light still while a turn runs.' },
				fleetEnabled: { label: 'Show the Fleet door', unit: '', hint: 'On: the right sidebar’s start page lists Fleet beside Context, and picking it opens dsh-context’s own Fleet view as a panel of that column. Off: the column keeps the doors the shell ships. The door needs that plugin: with no Fleet tab of its own to mount, there is nothing to list.' },
			},
			zh: {
				orbSpin: { label: '自转速度', unit: '弧度/秒', hint: '每秒转过的弧度，转一圈需要 2π ÷ 该值。4.6 约合 1.4 秒一圈，0 表示停住不转。' },
				orbParticles: { label: '粒子数量', unit: '个', hint: '球面上撒多少个光点。越多越密，也多费一点性能；出厂值 15。' },
				glowEnabled: { label: '绘制光晕', unit: '', hint: '开：运行中的会话行会呼吸，分组图标跟着。关：光晕消失，颜色不变。' },
				glowBreath: { label: '呼吸周期', unit: '秒', hint: '运行中的会话行呼吸一次要多久。数值越大，明暗变化越慢、越安静。' },
				glowDrift: { label: '流光周期', unit: '秒', hint: '光晕沿着边缘走一圈要多久；0 让渐变停在原地不动。' },
				botRestYaw: { label: '初始角度（左右）', unit: '°', hint: '眼睛静止时的朝向；设为 0 就正对前方，随鼠标左右对称摆动。' },
				botRestPitch: { label: '初始角度（上下）', unit: '°', hint: '同上，垂直方向：眼睛静止时的高度；设为 0 就水平。' },
				botYaw: { label: '左右转动', unit: '°', hint: '眼睛向左右看的最多角度；0 表示始终朝前。' },
				botPitch: { label: '上下转动', unit: '°', hint: '眼睛向上下看的最多角度；0 表示始终水平。' },
				railWidth: { label: '图标格宽度', unit: 'px', hint: '收起后每格的宽度，32–56。40 画 32px 的格子；48 接近系统默认的图标行。' },
				railMarks: { label: '图标下的文字', unit: '', hint: '每个图标下面写什么：不写；只在名字本身是一个字时写；或者给每个名字都写首字母。' },
				railCardNote: { label: '说出会话在做什么', unit: '', hint: '开：卡片多一句模型按最近对话写的话。关：只留标题、状态与目录。' },
				railCardNoteMs: { label: '总结等待上限', unit: '毫秒', hint: '卡片等这句话最多多久。超时就先画出其余内容，这句话不再补上。' },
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
				nextEnabled: { label: '给出下一步', unit: '', hint: '开：一轮回答结束后，或打开一个刚结束的会话时，输入框上沿会多出一个标签；按 Tab 展开三条可以接着发的话，选一条放进输入框——不会替你发出去。关：没有标签，也不会去问模型。' },
				sideEnabled: { label: '启用 /side', unit: '', hint: '开：/side 切出一个侧会话（默认只做查看），开在右侧栏的一格里，与原对话并排；关掉那一格就会把分叉收起来。关：命令菜单里不再出现它。' },
				cmdEnabled: { label: '启用 ! 命令行', unit: '', hint: '开：草稿以 ! 开头就当命令执行；关：! 是普通文字。' },
				cmdTimeoutMs: { label: '超时', unit: '毫秒', hint: '一条命令最多跑多久，超时就被停掉。跑构建或测试要调大；超时了控制台会说明。' },
				cmdMaxChars: { label: '输出上限', unit: '字', hint: '每一路输出最多留多少字，超出的部分会被截掉，控制台底部会写明。' },
				viewRail: { label: '视图切换', unit: '', hint: '两个视图标签站在哪里：留在 head 自己的第二行，或者竖排到会话列的左缘／右缘。' },
				notifyEnabled: { label: '离开时通知', unit: '', hint: '开：窗口不在前台时，任务完成、等待审批或提问都会弹一条系统通知，点一下回到那个会话。关：什么都不弹。' },
				explainEnabled: { label: '解释待批命令', unit: '', hint: '开：等你审批的命令下面，由模型用一句话说明它要做什么、会改动什么。关：只显示命令，什么都不发出去。' },
				yoloEnabled: { label: '替我把问题答掉', unit: '', hint: '开：本该停下来问你的问题，由这里直接作答——优先选它推荐的选项，没有推荐就选第一个——然后继续往下跑；日志里会写明选了什么。关：照常问你。适合无人值守的长任务。' },
				coreBoardEnabled: { label: '显示编排面板', unit: '', hint: '开：执行 core 计划的会话，在顶部显示每个节点的状态和验证结论。关：不显示。' },
				importEnabled: { label: '显示导入面板', unit: '', hint: '开：面板列出本机其他 agent 留下的会话，点一下就在这里打开。关：不显示面板。' },
				importMaxMessages: { label: '带入消息条数', unit: '条', hint: '一次导入带过来多少条消息，从最新的一条往回数。带得多上下文更完整，第一轮回答也更贵。' },
				flowEnabled: { label: '输入框流光条', unit: '', hint: '开：运行时输入框右缘亮起流光，点它停止。关：恢复自带的发送/停止按钮与运行提示。' },
				flowDrift: { label: '流光速度', unit: '秒', hint: '光沿竖边扫过一次所需秒数。0 表示运行时常亮不动。' },
				fleetEnabled: { label: '显示编队入口', unit: '', hint: '开：右栏起始页在“上下文”旁列出“编队”，点开就是 dsh-context 自己的编队视图，作为这一栏的一个面板。关：右栏只保留系统自带的入口。这个入口依赖那个插件：它自己没有编队标签页时，这里就没有可挂的视图，也就不会列出。' },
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
		 * The search index, one haystack per knob and language, built the first
		 * time a query is asked about that language and kept: the tables it is
		 * built from are literals, so a second build could only ever produce what
		 * the first one did.
		 */
		const FORM_SEARCH_INDEX = new Map()

		/**
		 * Everything one knob is found by, in the reader's language: its own key,
		 * what it is called, the unit its value is counted in, the sentence under
		 * it, the name of every stop an enumerated one has, and the title of the
		 * section it stands in.
		 *
		 * The key is in there because it is what the host half, the profile patch
		 * and this page's own hover text call the field: a reader who has read
		 * one of those types `caretBlinkMs` rather than the label beside it. The
		 * section title is in there because naming a section is a way of asking
		 * for what stands under it — `导入` should find the import's two knobs.
		 * The section's *note* is not: it is a sentence, and matching sentences is
		 * the hints' job.
		 *
		 * The reading language only. The other language's words are not on
		 * screen, and a hit whose reason cannot be read looks like a bug.
		 * @param language - the language the form is being drawn in.
		 * @returns knob key to the text it is found by, all of it lower-cased.
		 */
		function formSearchIndex(language) {
			const held = FORM_SEARCH_INDEX.get(language)
			if (held !== undefined) return held
			const copy = FORM_COPY[language] ?? FORM_COPY.en
			const options = FORM_OPTIONS[language] ?? FORM_OPTIONS.en
			const index = new Map()
			for (const field of FORM_FIELDS) {
				const words = copy[field.key] ?? {}
				const group = FORM_GROUPS.find((entry) => entry.id === field.group)
				index.set(field.key, [
					field.key,
					words.label,
					words.unit,
					words.hint,
					group === undefined ? '' : pick(group, language).title,
					...Object.values(options[field.key] ?? {}),
				].filter((word) => typeof word === 'string' && word !== '').join(' ').toLowerCase())
			}
			FORM_SEARCH_INDEX.set(language, index)
			return index
		}

		/**
		 * The knobs a query finds. Whitespace splits it into terms and every term
		 * has to be somewhere in the knob's text, so a second word narrows the
		 * answer rather than widening it, and the order the terms are typed in
		 * does not matter — `光标 闪烁` and `闪烁 光标` find the same knob.
		 *
		 * The two empty answers are not the same thing: an empty query is no
		 * filter at all, which is the form as it ships, while a query that
		 * matched nothing is an empty set, which is what the page says so.
		 * @param query - what stands in the search box.
		 * @param language - the language the form is being drawn in.
		 * @returns the matching keys, or null when there is no query to match.
		 */
		function formSearchHits(query, language) {
			const terms = String(query ?? '').toLowerCase().split(/\s+/).filter((term) => term !== '')
			if (terms.length === 0) return null
			const hits = new Set()
			for (const [key, text] of formSearchIndex(language)) {
				if (terms.every((term) => text.includes(term))) hits.add(key)
			}
			return hits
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
					search: '搜索这些开关…',
					searchLabel: '搜索设置项',
					searchClear: '清空搜索',
					matches: (count) => `匹配 ${count} 个开关`,
					noMatch: '没有匹配的开关，换个词试试。',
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
					search: 'Search these knobs…',
					searchLabel: 'Search the settings',
					searchClear: 'Clear the search',
					matches: (count) => (count === 1 ? '1 knob matches' : `${count} knobs match`),
					noMatch: 'Nothing matches that. Try a shorter word.',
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
		/** The track move's own length: the shell unmounts the wide sidebar then. */
		const RAIL_MOVE_MS = 150
		/** How long that stamp stays: the move and enough tail for its last frame. */
		const RAIL_EASE_MS = RAIL_MOVE_MS + 50
		/** The two stops, by the value the stage attribute carries. */
		const RAIL_MINI = 'mini'
		const RAIL_HIDDEN = 'hidden'
		/** The sidebar column; verify.mjs checks the layout package owns its name. */
		const RAIL_COLUMN = "[class*='_sidebarCol']"
		/** The rail toggle wears the brand mark, and that cell is the bot's — not a row's. */
		const RAIL_BRAND = "[class*='_railMark']"
		/** The sidebar's own collapse control: the head's cell in the rail, chrome's outside it. */
		const RAIL_TOGGLE = "[class*='_toggle']"
		/** The sidebar's root; the shell marks the narrow copy with a `_collapsed` class. */
		const RAIL_ROOT = "[class*='_root']"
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
		/** The pass that places the directory once the column has landed. */
		let railSettleTimer = 0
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
		/** The root whose class says the shell has swapped wide content for the rail. */
		let railRootWatch = null
		let railRootTarget = null
		/**
		 * The box the directory stands over, watched while the rail stands. The
		 * stage arrives when the shell swaps in the narrow root, which can be a
		 * frame before the track has finished settling, so the first placement can
		 * measure a box that shifts a few pixels as the column lands. Nothing under
		 * the folder list moves by itself after that: only a store pass or a window
		 * resize asks for a second placement, so the folders could keep that early
		 * left edge and top until one arrives. That is the row of folders standing
		 * a few pixels off the rail's own axis under the search row, sometimes,
		 * depending on whether a Session happened to update in the meantime.
		 */
		let railListBoxWatch = null
		/** What that watcher is bound to, so a box React replaced is bound again. */
		let railListBoxTarget = null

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
		 * The sidebar root, found through the toggle it owns rather than by the
		 * first `_root` in the column: the column also holds nested roots for the
		 * panel list and its rows, and only the outer one carries the shell's
		 * `_collapsed` state. The fallback keeps a shell that has not mounted its
		 * toggle yet from leaving the rail with no root to watch.
		 * @returns the sidebar root, or null before the shell has drawn it.
		 */
		function railRoot() {
			if (railColumn === null) return null
			const toggle = railColumn.querySelector?.(RAIL_TOGGLE) ?? null
			return toggle?.closest?.(RAIL_ROOT) ?? railColumn.querySelector?.(RAIL_ROOT) ?? null
		}

		/**
		 * Whether the shell has replaced its wide sidebar with the narrow one. A
		 * collapse keeps the wide content mounted at its frozen width for the
		 * length of its fade, and only then swaps in the root the rail's own rules
		 * dress. Applying the stage before that swap restyles the wide content
		 * under the reader — labels jump left, rows shrink, the directory appears
		 * over a column that is still 260px wide — so the stage waits for this
		 * class and the track keeps moving without it.
		 * @returns whether the narrow root is the sidebar's current rendering.
		 */
		function railSettled() {
			const root = railRoot()
			if (root === null || typeof root.className !== 'string') return false
			return root.className.split(/\s+/).some(name => name.includes('_collapsed'))
		}

		/**
		 * Follow the sidebar root's class while it is in hand. React reuses that
		 * node across a collapse, so the class change is the moment the wide
		 * content is unmounted; a shell that replaces the node is picked up again
		 * by the next paint, and the frame's own attribute watch asks for one.
		 */
		function watchRailRoot() {
			const root = railRoot()
			if (root === railRootTarget) return
			railRootWatch?.disconnect()
			railRootWatch = null
			railRootTarget = root
			if (root === null || typeof MutationObserver !== 'function') return
			railRootWatch = new MutationObserver(() => { paintRail() })
			railRootWatch.observe(root, { attributes: true, attributeFilter: ['class'] })
		}

		/** Write the track for the current stage, without touching the stage itself. */
		function moveRailTrack() {
			if (railFrame === null || railDrag !== null) return
			const style = railFrame.style
			const next = railTemplate(style.gridTemplateColumns, railStage === RAIL_MINI ? `${railWidth()}px` : '0px')
			if (next === '' || next === style.gridTemplateColumns) return
			easeRail()
			style.gridTemplateColumns = next
		}

		/**
		 * Place the directory again once the column has landed.
		 *
		 * The box the folder column is drawn over can move without changing size:
		 * a collapse swaps the wide content for the rail, and the region's list
		 * area drops a row under the two controls. A ResizeObserver does not fire
		 * for a move, and nothing else asks the directory for a fresh measurement,
		 * so the folders keep the box they were first placed against until a store
		 * pass happens to redraw them — in practice, until the reader sends a
		 * message. One pass on the move's own length puts them on the box they are
		 * actually standing over.
		 */
		function settleRailDirectory() {
			window.clearTimeout(railSettleTimer)
			railSettleTimer = window.setTimeout(() => {
				railSettleTimer = 0
				paintRailList()
			}, RAIL_MOVE_MS + 50)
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
			watchRailRoot()
			if (!railFrame.hasAttribute('data-sidebar-collapsed')) {
				// Expanded: the next collapse starts at the rail.
				railStage = RAIL_MINI
				window.clearTimeout(railSettleTimer)
				if (root.hasAttribute(RAIL_ATTRIBUTE)) root.removeAttribute(RAIL_ATTRIBUTE)
				seatRailHead(false)
				watchRailRows(false)
				watchRailList(false)
				return
			}
			// The shell keeps the wide content on screen for the length of its
			// fade and swaps the narrow root in at settle. Move the track now; hold
			// the stage back until that root exists, or the rail's rules would be
			// laid over the wide content that is still fading out.
			if (!railSettled()) {
				window.clearTimeout(railSettleTimer)
				if (root.hasAttribute(RAIL_ATTRIBUTE)) root.removeAttribute(RAIL_ATTRIBUTE)
				seatRailHead(false)
				watchRailRows(false)
				watchRailList(false)
				moveRailTrack()
				return
			}
			if (root.getAttribute(RAIL_ATTRIBUTE) !== railStage) root.setAttribute(RAIL_ATTRIBUTE, railStage)
			// A drag the rail owns writes the track itself, and every one of those
			// writes arrives back here through the frame watcher: laying the knob's
			// width over it would tug the column out from under the pointer that is
			// pulling it. The stage standing is the drag's own state and the rows
			// and the directory are already marked and watched from the move that
			// entered it, so there is nothing else here the drag needs.
			const mini = railStage === RAIL_MINI
			watchRailRows(mini)
			if (mini) {
				markRailRows()
				watchRailList(true)
				settleRailDirectory()
			} else {
				// Hidden: the column is gone and the shell's own seat carries the
				// control — the same box the expanded toggle stands in.
				window.clearTimeout(railSettleTimer)
				seatRailHead(false)
				watchRailList(false)
			}
			if (railDrag !== null) return
			// The two stops are this bundle's; the shell's template only carries
			// whatever its own solve wrote — a zero on macOS, the 56px rail
			// elsewhere — and both are replaced here.
			moveRailTrack()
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
				railRootWatch?.disconnect?.()
				railRootWatch = null
				railRootTarget = null
				// The directory's watcher is bound to the column it was placed
				// against; a column the shell replaced is not that column, so drop
				// the binding and let the next placement take the new one.
				railListBoxWatch?.disconnect?.()
				railListBoxWatch = null
				railListBoxTarget = null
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
		 * one that mattered instant. It carries the rail's own 150ms curve — the
		 * shell swaps its wide content for the rail at that same 150ms — rather
		 * than the shell's slower track token, so the rail arrives on the pixel it
		 * was measured at instead of while the column is still collapsing under
		 * it. The shell's own data-animating stamp is set later, by its layout
		 * effect; this one is already in place for the first style resolution.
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
					// The shell writes the track from a layout effect after the
					// call returns. Stamp the curve now, while there is still a
					// transition property to resolve with the first new style.
					easeRail()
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
				window.clearTimeout(railSettleTimer)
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
				railFolderNodes.clear()
				railGroups = []
				railFlyout?.remove()
				railFlyout = null
				railFlyoutTitle = null
				railFlyoutRows = null
				railFlyoutRowsById.clear()
				railFlyoutGroup = null
				railFlyoutAnchor = null
				railCard?.remove()
				railCard = null
				railCardLines = {}
				railBootWatch?.disconnect()
				railFrameWatch?.disconnect()
				railRootWatch?.disconnect()
				watchRailRows(false)
				railBootWatch = null
				railFrameWatch = null
				railRootWatch = null
				railRootTarget = null
				railFrame = null
				railColumn = null
				document.documentElement?.removeAttribute?.(RAIL_ATTRIBUTE)
			}
		}

		feature({
			id: 'rail',
			effects: [{ label: 'purifier: sidebar rail', build: installRail }],
		})


		/* ------------------------------------------- the folders in the rail */

		/**
		 * The rail's own directory. Rail state renders the browsing region's two
		 * controls and nothing else — the shell keeps the Session list out of a
		 * collapsed column on purpose — so the rail is a stack of glyphs over a
		 * hole the height of the window, and neither what is running nor what was
		 * being read is on screen. That is the one thing a collapse should not
		 * cost: the list is what a reader collapses *to* reach.
		 *
		 * The list the shell groups by folder is drawn as folders: one Workspace
		 * per row, carrying only the shell's own folder glyph and the two states
		 * a folder can be in — it contains the open Session, or it contains work
		 * that is running. The Sessions themselves are one hover to the right, in
		 * a panel dressed from the same numbers as the shell's expanded rows: the
		 * leading 16px status cell, the 14px title, the 10px time, the same 32px
		 * row and the same 12px radius. A reader who collapsed the column to get
		 * the list is handed the list, not a second way of reading it.
		 *
		 * Everything comes from stores the Client already holds: the Session list
		 * gives titles, running flags and times; the Workspace registry gives the
		 * folders and their membership, plus the archive set and the pin order the
		 * shell's own list uses. The folders live in `document.body` and are moved
		 * over the region's own list area with `transform`, the way the loading
		 * orbs are: the region's children are React's, and appending to them would
		 * fight reconciliation.
		 */
		const RAIL_LIST_CLASS = 'dsh-purifier-rail-list'
		/** The empty box the shell leaves under the region's two controls, and the region itself. */
		const RAIL_LIST_AREA = `${RAIL_COLUMN} [class*='_regionArea'] [class*='_listArea']`
		const RAIL_LIST_REGION = `${RAIL_COLUMN} [class*='_regionArea']`

		/** One folder: the Workspace key, and the three states a folder can wear. */
		const RAIL_FOLDER_CLASS = 'dsh-purifier-rail-folder'
		const RAIL_FOLDER_KEY = 'data-purifier-folder'
		const RAIL_FOLDER_RUNNING = 'data-purifier-running'
		const RAIL_FOLDER_CURRENT = 'data-purifier-current'
		const RAIL_FOLDER_OPENED = 'data-purifier-open'
		/**
		 * The shell's own two folder glyphs. The closed one is its 16px stroked
		 * folder; the open one is the filled folder-open the expanded list swaps
		 * in, inner tab and all. Copying the paths is what keeps the rail's icon
		 * the same picture as the sidebar's rather than a second drawing of a
		 * folder that nearly matches.
		 */
		const RAIL_GLYPH_CLOSED = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true" stroke-width="1"><path d="M1.50439 3.11059C1.50439 2.55831 1.95211 2.1106 2.50439 2.1106H5.43389C5.67773 2.1106 5.91318 2.19969 6.09593 2.36113L7.71649 3.79265C7.89924 3.95409 8.1347 4.04319 8.3785 4.04319H13.4958C14.0481 4.04319 14.4958 4.4909 14.4958 5.04319V12.8894C14.4958 13.4417 14.0481 13.8894 13.4958 13.8894H2.50439C1.95211 13.8894 1.50439 13.4417 1.50439 12.8894V4.04319V3.11059Z" stroke="currentColor"></path><path d="M3.63501 7.66614H12.3647" stroke="currentColor"></path></svg>'
		const RAIL_GLYPH_OPEN = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.55912 7.93683C2.67584 7.49906 3.0723 7.19446 3.52536 7.19446H13.6491C14.3061 7.19446 14.7846 7.81725 14.6153 8.45209L13.4411 12.856C13.3244 13.2938 12.9279 13.5984 12.4748 13.5984H2.35113C1.69411 13.5984 1.21562 12.9756 1.38489 12.3407L2.55912 7.93683Z" fill="currentColor" opacity="0.16"></path><path d="M13.6491 6.69446C14.6346 6.69453 15.3522 7.62895 15.0983 8.58118L13.9245 12.9845C13.7494 13.6412 13.1539 14.0988 12.4743 14.0988H2.35126C1.36574 14.0988 0.648153 13.1643 0.902044 12.212L2.07587 7.80774C2.25102 7.15128 2.84567 6.69455 3.52509 6.69446H13.6491ZM3.52509 7.69446C3.29865 7.69455 3.10004 7.84674 3.04169 8.06555L1.86786 12.4698C1.78345 12.7872 2.02285 13.0988 2.35126 13.0988H12.4743C12.7007 13.0988 12.8992 12.9463 12.9577 12.7277L14.1325 8.32336C14.2171 8.00598 13.9776 7.69453 13.6491 7.69446H3.52509Z" fill="currentColor"></path><path d="M4.7666 1.90137C5.13227 1.90144 5.48571 2.03525 5.75977 2.27734L7.27246 3.61328C7.36379 3.69382 7.48174 3.73828 7.60352 3.73828H12.3994C13.2276 3.73841 13.8993 4.41005 13.8994 5.23828V6.7168C13.8183 6.70327 13.735 6.69436 13.6494 6.69434H12.8994V5.23828C12.8993 4.96233 12.6754 4.73841 12.3994 4.73828H7.60352C7.23781 4.73828 6.88446 4.60438 6.61035 4.3623L5.09766 3.02637C5.00636 2.94576 4.88838 2.90144 4.7666 2.90137H2.0498C1.77366 2.90137 1.5498 3.12523 1.5498 3.40137V9.78223L0.902344 12.2119C0.648452 13.1642 1.36604 14.0986 2.35156 14.0986H2.0498C1.2214 14.0986 0.549838 13.427 0.549805 12.5986V3.40137C0.549805 2.57294 1.22138 1.90137 2.0498 1.90137H4.7666Z" fill="currentColor"></path></svg>'

		/** The panel a folder opens, and the rows it draws under its own title. */
		const RAIL_FLYOUT_CLASS = 'dsh-purifier-rail-flyout'
		const RAIL_FLYOUT_ID = 'dsh-purifier-rail-flyout'
		const RAIL_FLYOUT_HEAD_CLASS = 'dsh-purifier-rail-flyout-head'
		const RAIL_FLYOUT_ICON_CLASS = 'dsh-purifier-rail-flyout-icon'
		const RAIL_FLYOUT_TITLE_CLASS = 'dsh-purifier-rail-flyout-title'
		const RAIL_ROWS_CLASS = 'dsh-purifier-rail-rows'
		const RAIL_ROW_CLASS = 'dsh-purifier-rail-row'
		const RAIL_ROW_SESSION = 'data-purifier-session'
		const RAIL_ROW_RUNNING = 'data-purifier-running'
		const RAIL_ROW_LEAD_CLASS = 'dsh-purifier-rail-row-lead'
		const RAIL_ROW_BODY_CLASS = 'dsh-purifier-rail-row-body'
		const RAIL_ROW_HEAD_CLASS = 'dsh-purifier-rail-row-head'
		const RAIL_ROW_TITLE_CLASS = 'dsh-purifier-rail-row-title'
		const RAIL_ROW_TIME_CLASS = 'dsh-purifier-rail-row-time'
		const RAIL_ROW_LAST_CLASS = 'dsh-purifier-rail-row-last'
		/** What the last line is: ok, empty, missing, error, timeout, or waiting. */
		const RAIL_ROW_LAST_STATE = 'data-purifier-last-state'
		/** Where the last assistant line is asked for, and how many rows one call may name. */
		const RAIL_LAST_ROUTE = '/purifier/last'
		const RAIL_LAST_BATCH = 24
		/** How far past the panel's box the prefetch reaches, in pixels. */
		const RAIL_LAST_PREFETCH = 140
		/** The client's ceiling for one batch, a little above the host's own. */
		const RAIL_LAST_TIMEOUT = 6000
		/** The shell's running mark, at the size its expanded rows draw it. */
		const RAIL_SPINNER_CLASS = 'dsh-purifier-rail-spinner'
		const RAIL_SPINNER_HTML = `<svg class="${RAIL_SPINNER_CLASS}" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><g class="${RAIL_SPINNER_CLASS}-motion"><circle class="${RAIL_SPINNER_CLASS}-track" cx="12" cy="12" r="9.5"></circle><circle class="${RAIL_SPINNER_CLASS}-arc" cx="12" cy="12" r="9.5"></circle></g></svg>`

		/**
		 * How long the pointer has to settle on a folder before the panel opens, and
		 * how much room it gets to cross the gap into the panel before it closes.
		 * The first number is the rail's own: a column of 32px folders is a target a
		 * pointer crosses on the way to another row, and a panel that opened on the
		 * way past would flash over every one of them — but the wait is short enough
		 * that a pointer which stops on a folder sees the panel arrive in the same
		 * gesture. Once the panel is standing, another folder needs no wait at all:
		 * the panel is already the reader's surface, and following the pointer there
		 * is what makes it feel like one surface rather than a popup per folder.
		 * The grace is the other half of the first number: the panel stands 8px to
		 * the right of the column, so the pointer has to be allowed to leave the
		 * folder before it arrives at the panel.
		 */
		const RAIL_FLYOUT_DELAY = 80
		const RAIL_FLYOUT_GRACE = 180
		/** Stamped once the panel has been placed, so later moves can be eased. */
		const RAIL_FLYOUT_SHOWN = 'data-purifier-shown'

		/** The card a row shows on hover, and the lines it draws. */
		const RAIL_CARD_CLASS = 'dsh-purifier-rail-card'
		const RAIL_CARD_LINES = ['title', 'meta', 'where', 'note']
		/** How long the pointer rests on a row before the card is worth showing. */
		const RAIL_CARD_DELAY = 600
		/** Where the card's summary is asked for. */
		const RAIL_CARD_ROUTE = '/purifier/brief'
		/**
		 * Summaries already given, by Session, in the language they were written
		 * in. A card is raised and dropped dozens of times over one rail — every
		 * pass over a row, every scroll, every knob — and each one is a model
		 * call over a conversation, so the answer is kept rather than asked for
		 * again. Bounded, because a long-lived page hovers a lot of Sessions.
		 */
		const RAIL_CARD_NOTES = new Map()
		/** How many summaries the cache keeps. */
		const RAIL_CARD_NOTE_LIMIT = 32
		/**
		 * The words the rail writes for itself, in the reader's language: the two
		 * card states, the three labels the shell would have localized for us,
		 * and the compact relative-time units its own rows use. Everything else on
		 * screen is the shell's own copy, which is what lets the directory follow
		 * a locale it never translated for.
		 */
		const RAIL_CARD_WORDS = {
			en: {
				running: 'Running',
				idle: 'Idle',
				now: 'now',
				newSession: 'New Session',
				untitled: 'Untitled',
				ungrouped: 'Ungrouped',
				noReply: 'No reply yet',
				logUnavailable: 'Log unavailable',
				readFailed: 'Could not read the log',
				minutes: (n) => `${n}min`,
				hours: (n) => `${n}h`,
				days: (n) => `${n}d`,
				months: (n) => `${n}mo`,
				years: (n) => `${n}y`,
			},
			zh: {
				running: '运行中',
				idle: '空闲',
				now: '刚刚',
				newSession: '新会话',
				untitled: '未命名',
				ungrouped: '未分组',
				noReply: '尚无回复',
				logUnavailable: '日志不可用',
				readFailed: '读取失败',
				minutes: (n) => `${n}分钟`,
				hours: (n) => `${n}小时`,
				days: (n) => `${n}天`,
				months: (n) => `${n}个月`,
				years: (n) => `${n}年`,
			},
		}
		/** The units a "how long ago" is told in, in the shell's own buckets. */
		const RAIL_CARD_UNITS = [
			['day', 86400000],
			['hour', 3600000],
			['minute', 60000],
		]

		/** The directory, once it is on screen, and the folders it currently holds. */
		let railList = null
		const railFolderNodes = new Map()
		/** The groups the last pass derived, which is what a folder node stands for. */
		let railGroups = []
		/** What it reads: the Session list, the Workspace registry, and the open Session. */
		let railListStore = null
		let railWorkspaceStore = null
		let railListSelection = null
		/** How it opens one, and the subscriptions it holds while showing. */
		let railOpen = null
		const railListStops = new Map()
		/** The box the directory was last placed in, as the engine measured it. */
		let railListShape = ''
		/** The Session the directory last drew, which a re-measure brings back into view. */
		let railListCurrent = ''
		/** The Session whose folder the directory last brought into view. */
		let railListRevealed = ''
		/** Whether the global dismissal listeners are already on. */
		let railListWatching = false

		/** The panel, its three fixed parts, and the rows it is currently holding. */
		let railFlyout = null
		let railFlyoutTitle = null
		let railFlyoutRows = null
		const railFlyoutRowsById = new Map()
		let railFlyoutGroup = null
		let railFlyoutAnchor = null
		let railFlyoutPinned = false
		/** The swap animation on screen, so a second turn replaces it instead of stacking. */
		let railFlyoutSwap = null
		let railFlyoutTimer = 0
		let railFlyoutCloseTimer = 0

		/**
		 * The last assistant line, by Session: `{stamp, state, text, at}`. The stamp
		 * is the summary `updatedAt` that asked for it, so a Session that moved is a
		 * miss without a second invalidation channel. The line is a read-through
		 * cache; the route is the source.
		 */
		const railLastCache = new Map()
		let railLastTimer = 0
		let railLastCall = null
		let railLastQueued = false
		/** The ids and stamps one in-flight request is for, so a close can drop them. */
		let railLastRequest = null

		/** The card on screen, its own lines, and the row it belongs to. */
		let railCard = null
		let railCardLines = {}
		let railCardRow = null
		let railCardTimer = 0
		/** The summary call in flight, the Session it is being asked about, and its line. */
		let railCardCall = null
		let railCardAsk = ''
		let railCardNote = ''
		/** The shell's locale, read when a row or a card is drawn rather than followed. */
		let railLocale = null

		/**
		 * The key one group is held under. The ungrouped bucket has no Workspace
		 * id, so it would collide with the empty string in a Map; the attribute
		 * keeps the empty key, and the map uses a character no id can contain.
		 * @param key - the Workspace id, or the empty string.
		 * @returns the map key.
		 */
		function railGroupKey(key) {
			return key === '' ? '\u0000ungrouped' : key
		}

		/**
		 * The language the rail's own labels are drawn in, read at the moment they
		 * are drawn: a row can be up for as long as a pointer rests, so what it
		 * needs is the locale in force then — and a watch nothing else wants would
		 * hold a subscription for the whole life of the rail.
		 * @returns the shell's active locale id, or the empty string.
		 */
		function railLanguage() {
			return String(railLocale?.getSnapshot?.().active ?? '')
		}

		/**
		 * The words the rail adds to what the stores already know, in the language
		 * the shell is reading.
		 * @returns the rail's own dictionary for that language.
		 */
		function railWords() {
			return railLanguage().toLowerCase().startsWith('zh') ? RAIL_CARD_WORDS.zh : RAIL_CARD_WORDS.en
		}

		/** What the ungrouped bucket is called. */
		function railUngroupedLabel() {
			return railWords().ungrouped
		}

		/**
		 * Whether a Session is a row of the directory. The shell has a rule for
		 * this and the rail follows that one rather than inventing a second: a
		 * subagent's own Session is not a row (its parent's header carries it), a
		 * blank Session is a row only while it is the one the reader is in, and an
		 * archived Session is a row the reader has put away. Reading the raw list
		 * without them would fill the folders with rows the shell itself never draws.
		 * @param summary - one Session's summary.
		 * @param current - the Session the shell has open, or the empty string.
		 * @param archived - the ids the Workspace registry reports as archived.
		 * @returns whether the Session gets a row.
		 */
		function railVisible(summary, current, archived) {
			if (summary?.origin === 'subagent') return false
			if (summary?.blank === true && summary.id !== current) return false
			return !archived.has(summary?.id)
		}

		/**
		 * The label a Workspace is drawn under. Its own title wins, because that is
		 * what the shell's expanded list draws; a title the host has not given yet
		 * falls back to the last segment of its path, which is the same word the
		 * hover card would have shown.
		 * @param workspace - one Workspace record.
		 * @returns its label, never empty.
		 */
		function railWorkspaceLabel(workspace) {
			const title = typeof workspace?.title === 'string' ? workspace.title.trim() : ''
			if (title !== '') return title
			const path = typeof workspace?.path === 'string' ? workspace.path : ''
			const base = railCardFolder(path)
			return base === '' ? railUngroupedLabel() : base
		}

		/**
		 * Turn one folder's members into the row order the shell's expanded list
		 * uses: the visible New Session placeholder first, then pinned Sessions,
		 * then the Workspace's own order. Running is a property of the folder, not
		 * of a row, so it is read once here rather than scanned by every pass.
		 * @param key - the Workspace id, or the empty string for Ungrouped.
		 * @param label - what the folder is called.
		 * @param path - the Workspace's own directory, when it has one.
		 * @param members - the visible Sessions in the folder.
		 * @param pinned - the ids the registry reports as pinned.
		 * @returns the group.
		 */
		function railGroupOfMembers(key, label, path, members, pinned) {
			const placeholders = []
			const leading = []
			const rest = []
			for (const summary of members) {
				if (summary.blank === true) placeholders.push(summary)
				else if (pinned.has(summary.id)) leading.push(summary)
				else rest.push(summary)
			}
			const sessions = [...placeholders, ...leading, ...rest]
			return {
				key,
				mapKey: railGroupKey(key),
				label,
				path,
				sessions,
				running: sessions.some(summary => summary.running === true),
			}
		}

		/**
		 * Running folders first, everything else after it in the order it came in.
		 * A folder holds work that is still out, so it is the one a reader is most
		 * likely to reach for; lifting it is a partition rather than a sort, which
		 * keeps the registry's order inside each half. The list is read top to
		 * bottom and the eye starts there, so the moving folders are the ones that
		 * start the column.
		 * @param groups - the groups in registry order.
		 * @returns the groups, running first.
		 */
		function railRunningFirst(groups) {
			const running = []
			const resting = []
			for (const group of groups) (group.running ? running : resting).push(group)
			return [...running, ...resting]
		}

		/**
		 * The folders drawn from the stores: the ones with work still out first,
		 * then the registry's own order. A Workspace with no visible Session is
		 * left out: the rail is a directory of what a reader can open, and a
		 * folder that opens onto nothing is a row with no Session behind it. The
		 * ungrouped bucket is built after the real Workspaces and takes the same
		 * partition as any other folder, so a stray running Session lifts it too.
		 * @returns the groups, in draw order.
		 */
		function railGroupsNow() {
			const snapshot = railListStore?.getSnapshot?.()
			if (snapshot == null) return []
			const current = railListSelection?.getSnapshot?.()?.sessionId ?? ''
			railListCurrent = current
			const registry = railWorkspaceStore?.getSnapshot?.() ?? {}
			const archived = new Set(registry.archivedSessionIds ?? [])
			const pinned = new Set(registry.pinnedSessionIds ?? [])
			const byId = snapshot.byId ?? {}
			const known = new Set(snapshot.ids ?? [])
			const items = Array.isArray(registry.items) ? registry.items : []
			const groups = []
			const accounted = new Set()
			if (items.length === 0) return railRunningFirst(railCwdGroups(snapshot, current, archived, pinned))
			for (const workspace of items) {
				const members = []
				for (const id of workspace.sessionIds ?? []) {
					if (!known.has(id)) continue
					const summary = byId[id]
					if (summary === undefined) continue
					accounted.add(id)
					if (railVisible(summary, current, archived)) members.push(summary)
				}
				if (members.length === 0) continue
				const key = String(workspace.workspaceId ?? '')
				groups.push(railGroupOfMembers(key, railWorkspaceLabel(workspace), String(workspace.path ?? ''), members, pinned))
			}
			const stray = (snapshot.ids ?? [])
				.map(id => byId[id])
				.filter(summary => summary !== undefined && !accounted.has(summary.id) && railVisible(summary, current, archived))
			if (stray.length > 0) groups.push(railGroupOfMembers('', railUngroupedLabel(), '', stray, pinned))
			return railRunningFirst(groups)
		}

		/**
		 * The fallback directory, for a composition that hands over Sessions but
		 * no Workspace registry: folders read from each Session's own working
		 * directory, in the order their first row appears. It is not the shell's
		 * grouping — it is the only grouping left — and it keeps the rail usable
		 * where the browser plugin is absent.
		 * @param snapshot - the Session list snapshot.
		 * @param current - the Session the shell has open.
		 * @param archived - the ids the registry reports as archived.
		 * @param pinned - the ids the registry reports as pinned.
		 * @returns the groups, in draw order.
		 */
		function railCwdGroups(snapshot, current, archived, pinned) {
			const buckets = new Map()
			for (const id of snapshot.ids ?? []) {
				const summary = snapshot.byId?.[id]
				if (summary === undefined || !railVisible(summary, current, archived)) continue
				const cwd = typeof summary.cwd === 'string' ? summary.cwd.trim() : ''
				const key = `cwd:${cwd}`
				let bucket = buckets.get(key)
				if (bucket === undefined) {
					bucket = { key, label: cwd === '' ? railUngroupedLabel() : railCardFolder(cwd), members: [] }
					buckets.set(key, bucket)
				}
				bucket.members.push(summary)
			}
			return [...buckets.values()].map(bucket => railGroupOfMembers(bucket.key, bucket.label, '', bucket.members, pinned))
		}

		/**
		 * What a Session is called on a row. A blank Session is the shell's own
		 * "New Session" placeholder rather than its stored title, and a Session
		 * whose title never arrived is "Untitled" — the same two words the
		 * expanded list swaps in, so the flyout and the sidebar name a row alike.
		 * @param summary - one Session's summary.
		 * @returns the row's title.
		 */
		function railRowTitle(summary) {
			if (summary?.blank === true) return railWords().newSession
			const title = typeof summary?.displayTitle === 'string' ? summary.displayTitle.trim() : ''
			return title === '' ? railWords().untitled : title
		}

		/**
		 * How long ago a Session last moved, in the shell's own compact buckets:
		 * "now", "5min", "3h", "2d", "4mo", "1y", localized. The thresholds are
		 * the ones the shell's expanded rows use, so a row here and a row there
		 * age into the same word at the same moment.
		 * @param stamp - the Session's last update, in milliseconds.
		 * @returns the label, or the empty string when there is no usable stamp.
		 */
		function railRowTime(stamp) {
			if (typeof stamp !== 'number' || !Number.isFinite(stamp)) return ''
			const elapsed = Math.max(0, Date.now() - stamp)
			const words = railWords()
			if (elapsed < 60000) return words.now
			if (elapsed < 3600000) return words.minutes(Math.floor(elapsed / 60000))
			if (elapsed < 86400000) return words.hours(Math.floor(elapsed / 3600000))
			if (elapsed < 30 * 86400000) return words.days(Math.floor(elapsed / 86400000))
			if (elapsed < 365 * 86400000) return words.months(Math.floor(elapsed / (30 * 86400000)))
			return words.years(Math.floor(elapsed / (365 * 86400000)))
		}

		/**
		 * What one row's last line should say, from the cache alone. A blank
		 * Session has no reply by definition; a missing or failed read has its own
		 * word so the row cannot be mistaken for an assistant that said nothing; a
		 * stamp that has moved is unknown until the next batch answers.
		 * @param summary - the Session the row stands for.
		 * @returns the state and the text to draw, or null while it is unknown.
		 */
		function railLastView(summary) {
			const words = railWords()
			if (summary?.blank === true) return { state: 'empty', text: words.noReply }
			if (typeof summary?.updatedAt !== 'number') return null
			const entry = railLastCache.get(summary.id)
			if (entry === undefined || entry.stamp !== summary.updatedAt) return null
			if (entry.state === 'pending') return null
			if (entry.state === 'ok') return { state: 'ok', text: entry.text }
			if (entry.state === 'empty') return { state: 'empty', text: words.noReply }
			if (entry.state === 'missing') {
				return Date.now() - entry.at < 30000 ? { state: 'missing', text: words.logUnavailable } : null
			}
			if (entry.state === 'error' || entry.state === 'timeout') {
				return Date.now() - entry.at < 5000 ? { state: entry.state, text: words.readFailed } : null
			}
			if (entry.state === 'unavailable') {
				return Date.now() - entry.at < 30000 ? { state: 'unavailable', text: '' } : null
			}
			return null
		}

		/**
		 * Whether a row still needs its last line read: no cache, a new stamp, or a
		 * negative answer old enough to try again. Successful and empty answers are
		 * good until the stamp moves.
		 * @param summary - the Session the row stands for.
		 * @returns whether to include it in the next batch.
		 */
		function railLastNeeds(summary) {
			if (summary?.blank === true) return false
			if (typeof summary?.updatedAt !== 'number') return false
			const entry = railLastCache.get(summary.id)
			if (entry === undefined || entry.stamp !== summary.updatedAt) return true
			if (entry.state === 'pending' || entry.state === 'ok' || entry.state === 'empty') return false
			if (entry.state === 'missing' || entry.state === 'unavailable') return Date.now() - entry.at >= 30000
			return Date.now() - entry.at >= 5000
		}

		/**
		 * Write the last line onto one row. The cache is the only input, so a row
		 * that is reused by another Session is written from that Session's own
		 * entry rather than from whatever stood on the node before it.
		 * @param row - the row.
		 * @param summary - the Session it now stands for.
		 */
		function paintRailLast(row, summary) {
			const body = row.children[1]
			const last = body?.children?.[1]
			if (last === undefined) return
			const view = railLastView(summary)
			const text = view === null ? '' : view.text
			if (last.textContent !== text) last.textContent = text
			last.hidden = text === ''
			const state = view === null ? 'waiting' : view.state
			if (row.getAttribute(RAIL_ROW_LAST_STATE) !== state) row.setAttribute(RAIL_ROW_LAST_STATE, state)
		}

		/** Repaint one row's last line after its cache entry changed. */
		function refreshRailLast(id) {
			const row = railFlyoutRowsById.get(id)
			if (row === undefined) return
			const summary = railListStore?.getSnapshot?.()?.byId?.[id]
			if (summary !== undefined) paintRailLast(row, summary)
		}

		/**
		 * The rows the panel is showing, plus one screen of margin: a batch is for
		 * what the reader can see next, not for the whole folder. Capped like the
		 * batch itself, so a very tall window still sends one route-sized request.
		 * @returns the visible rows, top to bottom.
		 */
		function railLastVisible() {
			if (railFlyoutRows === null || railFlyout === null || railFlyout.style.display === 'none') return []
			const box = railFlyoutRows.getBoundingClientRect()
			const top = box.top - RAIL_LAST_PREFETCH
			const bottom = box.bottom + RAIL_LAST_PREFETCH
			const rows = []
			for (const row of railFlyoutRows.children) {
				const at = row.getBoundingClientRect()
				if (at.bottom < top || at.top > bottom) continue
				rows.push(row)
				if (rows.length >= RAIL_LAST_BATCH) break
			}
			return rows
		}

		/**
		 * Ask the host for the visible rows' last lines. One request at a time; a
		 * scroll that arrives during one queues a second pass, which is what makes a
		 * fast flick fill the rows it lands on without starting a request per frame.
		 */
		function requestRailLast() {
			if (railFlyout === null || railFlyout.style.display === 'none' || railFlyoutRows === null) return
			if (typeof window.fetch !== 'function') return
			if (railLastCall !== null) {
				railLastQueued = true
				return
			}
			const items = []
			const seen = new Set()
			for (const row of railLastVisible()) {
				const id = row.getAttribute(RAIL_ROW_SESSION)
				if (typeof id !== 'string' || id === '' || seen.has(id)) continue
				seen.add(id)
				const summary = railListStore?.getSnapshot?.()?.byId?.[id]
				if (summary === undefined || !railLastNeeds(summary)) continue
				items.push({ id, updatedAt: summary.updatedAt })
			}
			if (items.length === 0) return
			const controller = new AbortController()
			railLastCall = controller
			railLastRequest = { controller, stamps: new Map(items.map(item => [item.id, item.updatedAt])) }
			for (const item of items) {
				railLastCache.set(item.id, { stamp: item.updatedAt, state: 'pending', text: '', at: Date.now() })
				refreshRailLast(item.id)
			}
			const timer = window.setTimeout(() => controller.abort(), RAIL_LAST_TIMEOUT)
			void (async () => {
				try {
					const response = await window.fetch(RAIL_LAST_ROUTE, {
						method: 'POST',
						headers: { 'content-type': 'application/json' },
						body: JSON.stringify({ items }),
						signal: controller.signal,
					})
					// A host that predates the route answers 404; that is a missing feature,
					// not a broken log, and the row should stay quiet until the host catches up.
					if (response.status === 404 || response.status === 405) {
						for (const [id, stamp] of railLastRequest?.stamps ?? []) {
							railLastCache.set(id, { stamp, state: 'unavailable', text: '', at: Date.now() })
							refreshRailLast(id)
						}
						return
					}
					if (!response.ok) throw new Error(`last lines answered ${response.status}`)
					const answer = await response.json()
					const rows = Array.isArray(answer?.items) ? answer.items : []
					const byId = new Map(rows.map(entry => [String(entry?.id ?? ''), entry]))
					for (const [id, stamp] of railLastRequest?.stamps ?? []) {
						const entry = byId.get(id)
						if (entry === undefined || typeof entry.state !== 'string') {
							railLastCache.set(id, { stamp, state: 'error', text: '', at: Date.now() })
						} else {
							railLastCache.set(id, {
								stamp,
								state: entry.state,
								text: typeof entry.text === 'string' ? entry.text : '',
								at: Date.now(),
							})
						}
						refreshRailLast(id)
					}
				} catch (error) {
					if (!controller.signal.aborted) {
						for (const [id, stamp] of railLastRequest?.stamps ?? []) {
							railLastCache.set(id, { stamp, state: 'error', text: '', at: Date.now() })
							refreshRailLast(id)
						}
					}
				} finally {
					window.clearTimeout(timer)
					if (railLastCall === controller) railLastCall = null
					if (railLastRequest?.controller === controller) railLastRequest = null
					if (railLastQueued) {
						railLastQueued = false
						scheduleRailLast(0)
					}
				}
			})()
		}

		/** Ask for the visible rows after the pointer, a scroll, or a store pass settles. */
		function scheduleRailLast(delay = 40) {
			window.clearTimeout(railLastTimer)
			railLastTimer = window.setTimeout(() => {
				railLastTimer = 0
				requestRailLast()
			}, delay)
		}

		/**
		 * Drop the work of a panel that is going away. Successful entries stay in the
		 * cache; the pending ones are forgotten so the next open asks again.
		 */
		function cancelRailLast() {
			window.clearTimeout(railLastTimer)
			railLastTimer = 0
			railLastQueued = false
			if (railLastCall !== null) {
				railLastCall.abort()
				railLastCall = null
			}
			if (railLastRequest !== null) {
				for (const id of railLastRequest.stamps.keys()) {
					const entry = railLastCache.get(id)
					if (entry?.state === 'pending') railLastCache.delete(id)
				}
				railLastRequest = null
			}
		}

		/**
		 * How long ago a Session last moved, in the long form a hover card uses.
		 * Intl carries the unit names and the grammar, so the card does not; a
		 * runtime without it simply drops this line rather than showing a number
		 * without a unit.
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
		 * it and the one thing a flat list loses.
		 * @param cwd - the Session's working directory.
		 * @returns the last segment of the path, or the empty string.
		 */
		function railCardFolder(cwd) {
			const path = typeof cwd === 'string' ? cwd.trim().replace(/[\\/]+$/, '') : ''
			if (path === '') return ''
			return path.split(/[\\/]/).pop() ?? ''
		}

		/**
		 * Stand the card beside the row it belongs to. Beside rather than over it:
		 * the row is what the reader is pointing at, and the panel it sits in is
		 * already the wider surface. A card on the last row would hang off the
		 * window, so its own height is measured and the box is pulled back inside.
		 * @param row - the row the pointer is on.
		 */
		function paintRailCard(row) {
			if (railCard === null) return
			const at = row.getBoundingClientRect()
			const panel = railFlyout !== null && railFlyout.style.display !== 'none' && railFlyout.contains?.(row) === true
				? railFlyout.getBoundingClientRect()
				: null
			const edge = panel?.right ?? document.querySelector(RAIL_COLUMN)?.getBoundingClientRect?.().right ?? at.right
			railCard.style.left = `${Math.round(edge + 8)}px`
			railCard.style.top = `${Math.round(at.top)}px`
			const box = railCard.getBoundingClientRect()
			const room = (window.innerHeight ?? box.bottom) - box.height - 8
			if (box.bottom > room + box.height) railCard.style.top = `${Math.round(Math.max(8, Math.min(at.top, room)))}px`
			const width = window.innerWidth ?? box.right
			if (box.right > width - 8) railCard.style.left = `${Math.round(Math.max(8, width - box.width - 8))}px`
		}

		/**
		 * Write one line of the card, or hide it when it has nothing to say. One
		 * place, so a line that arrives late — the summary — is written by the
		 * same rule as the three that are already known.
		 * @param line - which of the card's lines.
		 * @param text - what it says; the empty string hides it.
		 */
		function railCardLine(line, text) {
			const node = railCardLines[line]
			if (node === undefined) return
			if (node.textContent !== text) node.textContent = text
			node.hidden = text === ''
		}

		/**
		 * What the card says about a row, from the stores alone: the whole title,
		 * whether it is running and how long ago it moved, and the folder it lives
		 * in. The summary is not here — it arrives from the host, and it is written
		 * when it does.
		 * @param summary - one Session's summary.
		 * @param id - the Session's id, drawn when the list has no title for it.
		 * @returns the three lines the list can answer for itself.
		 */
		function railCardKnown(summary, id) {
			const title = railRowTitle(summary) || id
			const running = summary.running === true
			const stamp = railCardStamp(summary.updatedAt)
			const words = railWords()
			return {
				title,
				meta: stamp === '' ? (running ? words.running : '') : `${running ? `${words.running} · ` : ''}${stamp}`,
				where: railCardFolder(summary.cwd),
			}
		}

		/**
		 * Take the summary call down. A card that leaves while its line is being
		 * written is a conversation the host has no reader for: the fetch is
		 * aborted, which closes that connection, and the answer is dropped rather
		 * than written onto whatever card stands there next.
		 */
		function cancelRailCardNote() {
			railCardAsk = ''
			if (railCardCall !== null) {
				railCardCall.abort()
				railCardCall = null
			}
		}

		/**
		 * Ask the host what this Session is working on, and write the answer onto
		 * the card if it is still the card that asked.
		 *
		 * The line is the one thing on the card that is not in the Session list,
		 * so it is asked for rather than read, and the card is drawn without it
		 * meanwhile: the pointer is already resting on the row, and three lines
		 * that are true now beat four in a second. The answer is cached per
		 * Session and language, because a pointer crossing a panel raises the
		 * same card over and over and each raise is a model call over a conversation.
		 * @param id - the Session the card is drawn for.
		 * @param language - the language the shell is read in.
		 */
		function askRailCardNote(id, language) {
			const key = `${language}\u0000${id}`
			// A card is redrawn on every pass over the list — a title landing late,
			// the open Session moving — and each of those passes is the same
			// question about the same Session. Only one is asked: a call already in
			// flight for this key is left to finish rather than aborted and started
			// again, which would restart the model call on every store change.
			if (railCardAsk === key) return
			cancelRailCardNote()
			const cached = RAIL_CARD_NOTES.get(key)
			if (cached !== undefined) {
				railCardNote = cached
				railCardLine('note', cached)
				if (railCardRow !== null) paintRailCard(railCardRow)
				return
			}
			if (TUNING.railCardNote !== 1) return
			const call = new AbortController()
			railCardCall = call
			railCardAsk = key
			void (async () => {
				let text = ''
				try {
					const response = await window.fetch(RAIL_CARD_ROUTE, {
						method: 'POST',
						headers: { 'content-type': 'application/json' },
						body: JSON.stringify({ session: id, language }),
						signal: call.signal,
					})
					if (response.ok) {
						const answer = await response.json()
						if (typeof answer?.brief === 'string') text = answer.brief
					}
				} catch (error) {
					// Offline, aborted, refused: the card is complete without this
					// line, and a card is not a place to report a failed model call.
					text = ''
				}
				if (railCardCall === call) railCardCall = null
				if (railCardAsk === key) railCardAsk = ''
				if (call.signal.aborted || text === '') return
				RAIL_CARD_NOTES.set(key, text)
				while (RAIL_CARD_NOTES.size > RAIL_CARD_NOTE_LIMIT) {
					RAIL_CARD_NOTES.delete(RAIL_CARD_NOTES.keys().next().value)
				}
				// The pointer may have moved on while the line was being written,
				// and the row it moved to is a different Session: the line belongs
				// to the card that asked, so it is written only onto that one.
				if (railCardRow === null || railCardRow.getAttribute(RAIL_ROW_SESSION) !== id) return
				if (railCard.getAttribute('data-purifier-note') !== key) return
				railCardNote = text
				railCardLine('note', text)
				paintRailCard(railCardRow)
			})()
		}

		/**
		 * Draw the card for one row. A row is a title, a state and a time, which
		 * is what the expanded list also says; the card is where the full title,
		 * the folder and the model-written line can breathe.
		 * @param row - the row the pointer came to rest on.
		 */
		function showRailCard(row) {
			const id = row.getAttribute(RAIL_ROW_SESSION) ?? ''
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
			const lines = railCardKnown(summary, id)
			for (const line of ['title', 'meta', 'where']) railCardLine(line, lines[line])
			railCard.setAttribute('data-purifier-state', summary.running === true ? 'running' : 'idle')
			railCardRow = row
			// A card that is raised again for the Session it was already describing
			// keeps the line it has: the summary is about the Session, not about this
			// raise of the card, and a pointer that leaves and comes back has not
			// made the conversation different.
			const language = railLanguage().toLowerCase().startsWith('zh') ? 'zh' : 'en'
			if (railCardNote !== '' && railCard.getAttribute('data-purifier-note') === `${language}\u0000${id}`) {
				railCardLine('note', railCardNote)
			} else {
				railCardNote = ''
				railCardLine('note', '')
				railCard.setAttribute('data-purifier-note', `${language}\u0000${id}`)
				askRailCardNote(id, language)
			}
			// The card has to be laid out before it is measured: a box read while
			// `display: none` is a zero, and a card at the foot of the panel would
			// be placed as if it had no height and then hang off the window.
			railCard.style.display = 'flex'
			paintRailCard(row)
		}

		/** Take the card down: the pointer left, the list moved, or the panel did. */
		function hideRailCard() {
			window.clearTimeout(railCardTimer)
			railCardTimer = 0
			railCardRow = null
			railCardNote = ''
			cancelRailCardNote()
			if (railCard !== null) railCard.style.display = 'none'
		}

		/**
		 * Arm the card for a row. The pointer has to rest there: a panel is a
		 * column of 32px rows, and a card that opened on the way past would
		 * flicker over every one of them.
		 * @param row - the row the pointer entered.
		 */
		function armRailCard(row) {
			window.clearTimeout(railCardTimer)
			railCardTimer = window.setTimeout(() => {
				railCardTimer = 0
				showRailCard(row)
			}, RAIL_CARD_DELAY)
		}

		/**
		 * Repaint the card if it is up, so a knob that moves the rail moves it too.
		 */
		function repaintRailCard() {
			if (railCard !== null && railCardRow !== null && railCard.style.display !== 'none') paintRailCard(railCardRow)
		}

		/**
		 * Put one folder's icon in the state the directory is showing: closed
		 * while nothing is open, the shell's folder-open while its panel stands.
		 * The glyph is only rewritten when the state changes, so a redraw that
		 * moves nothing does not touch the SVG.
		 * @param node - the folder button.
		 * @param open - whether its panel is the one on screen.
		 */
		function setRailFolderOpen(node, open) {
			if (node.hasAttribute(RAIL_FOLDER_OPENED) !== open) {
				node.innerHTML = open ? RAIL_GLYPH_OPEN : RAIL_GLYPH_CLOSED
				if (open) node.setAttribute(RAIL_FOLDER_OPENED, '')
				else node.removeAttribute(RAIL_FOLDER_OPENED)
			}
			node.setAttribute('aria-expanded', open ? 'true' : 'false')
		}

		/** Set a flag attribute only when it differs, so a redraw is not a mutation. */
		function setRailFlag(node, name, on) {
			if (on) {
				if (!node.hasAttribute(name)) node.setAttribute(name, '')
			} else if (node.hasAttribute(name)) {
				node.removeAttribute(name)
			}
		}

		/**
		 * One folder in the list. It carries the Workspace's whole key rather than
		 * a position, so a folder that stays put keeps its node; the panel it
		 * stands for is named by `aria-controls`, and its expanded state is the
		 * shell's own.
		 * @param key - the Workspace id, or the empty string for Ungrouped.
		 * @returns the button.
		 */
		function railFolderNode(key) {
			const node = document.createElement('button')
			node.type = 'button'
			node.className = RAIL_FOLDER_CLASS
			node.setAttribute(RAIL_FOLDER_KEY, key)
			node.setAttribute('aria-haspopup', 'true')
			node.setAttribute('aria-expanded', 'false')
			node.setAttribute('aria-controls', RAIL_FLYOUT_ID)
			node.innerHTML = RAIL_GLYPH_CLOSED
			node.addEventListener('pointerenter', () => { armRailFlyout(node) })
			node.addEventListener('pointerleave', () => { disarmRailFlyout() })
			node.addEventListener('click', (event) => {
				event.preventDefault?.()
				toggleRailFlyout(node)
			})
			node.addEventListener('keydown', (event) => {
				if (event.key !== 'ArrowRight') return
				const group = railGroupOf(node)
				if (group === undefined) return
				event.preventDefault?.()
				if (railFlyoutGroup?.mapKey !== group.mapKey || railFlyout?.style.display === 'none') showRailFlyout(group, node, true)
				focusFirstRailRow()
			})
			return node
		}

		/**
		 * The group a folder button stands for, read from the pass that drew it
		 * rather than from the DOM.
		 * @param node - the folder button.
		 * @returns its group, or undefined after the folder has left.
		 */
		function railGroupOf(node) {
			const key = node?.getAttribute?.(RAIL_FOLDER_KEY)
			if (typeof key !== 'string') return undefined
			const mapKey = railGroupKey(key)
			return railGroups.find(group => group.mapKey === mapKey)
		}

		/**
		 * Write one folder's state onto its button. The icon's own open state is
		 * the panel's, not the group's: a folder that opens onto a panel is open,
		 * and the one that was open before it is closed again.
		 * @param node - the folder button.
		 * @param group - the group it now stands for.
		 */
		function updateRailFolder(node, group) {
			if (node.getAttribute(RAIL_FOLDER_KEY) !== group.key) node.setAttribute(RAIL_FOLDER_KEY, group.key)
			if (node.getAttribute('aria-label') !== group.label) node.setAttribute('aria-label', group.label)
			// No `title`: the panel header is the folder's name, and a native
			// tooltip hovering beside the glyph is a second, smaller label that
			// arrives a second later. The accessible name above is what a screen
			// reader needs; the panel is what a pointer gets.
			if (node.hasAttribute('title')) node.removeAttribute('title')
			setRailFlag(node, RAIL_FOLDER_RUNNING, group.running)
			setRailFlag(node, RAIL_FOLDER_CURRENT, group.sessions.some(summary => summary.id === railListCurrent))
			const open = railFlyout !== null && railFlyout.style.display !== 'none' && railFlyoutGroup?.mapKey === group.mapKey
			setRailFolderOpen(node, open)
		}

		/**
		 * The panel: a header that names the folder and a column of rows under it,
		 * dressed from the expanded list's own numbers. It is built once, moved
		 * with the folder it belongs to, and kept between opens so the rows it
		 * already has keep their focus and their scroll.
		 * @returns the panel, or null before there is a body to put it in.
		 */
		function buildRailFlyout() {
			if (railFlyout !== null) return railFlyout
			if (typeof document === 'undefined' || document.body == null) return null
			const panel = document.createElement('div')
			panel.id = RAIL_FLYOUT_ID
			panel.className = RAIL_FLYOUT_CLASS
			panel.setAttribute('role', 'group')
			panel.setAttribute('aria-hidden', 'true')
			panel.style.display = 'none'
			const head = document.createElement('div')
			head.className = RAIL_FLYOUT_HEAD_CLASS
			const icon = document.createElement('span')
			icon.className = RAIL_FLYOUT_ICON_CLASS
			icon.innerHTML = RAIL_GLYPH_OPEN
			const title = document.createElement('span')
			title.className = RAIL_FLYOUT_TITLE_CLASS
			head.appendChild(icon)
			head.appendChild(title)
			const rows = document.createElement('div')
			rows.className = RAIL_ROWS_CLASS
			rows.addEventListener('scroll', () => {
				hideRailCard()
				scheduleRailLast(80)
			})
			panel.appendChild(head)
			panel.appendChild(rows)
			panel.addEventListener('pointerenter', cancelRailFlyoutClose)
			panel.addEventListener('pointerleave', () => { disarmRailFlyout() })
			document.body.appendChild(panel)
			railFlyout = panel
			railFlyoutTitle = title
			railFlyoutRows = rows
			return panel
		}

		/**
		 * One Session row, in the shell's expanded row: a 16px leading cell for
		 * the running mark, the title, and the compact time. The row opens its
		 * Session through the Client's own navigation, which is the call the
		 * shell's own rows make.
		 * @param id - the Session the row stands for.
		 * @returns the row button.
		 */
		function railRowNode(id) {
			const row = document.createElement('button')
			row.type = 'button'
			row.className = RAIL_ROW_CLASS
			row.setAttribute(RAIL_ROW_SESSION, id)
			const lead = document.createElement('span')
			lead.className = RAIL_ROW_LEAD_CLASS
			const body = document.createElement('span')
			body.className = RAIL_ROW_BODY_CLASS
			const head = document.createElement('span')
			head.className = RAIL_ROW_HEAD_CLASS
			const title = document.createElement('span')
			title.className = RAIL_ROW_TITLE_CLASS
			const time = document.createElement('span')
			time.className = RAIL_ROW_TIME_CLASS
			const last = document.createElement('span')
			last.className = RAIL_ROW_LAST_CLASS
			head.appendChild(title)
			head.appendChild(time)
			body.appendChild(head)
			body.appendChild(last)
			row.appendChild(lead)
			row.appendChild(body)
			row.addEventListener('click', () => { onRailRow(row) })
			row.addEventListener('pointerenter', () => {
				cancelRailFlyoutClose()
				armRailCard(row)
			})
			row.addEventListener('pointerleave', hideRailCard)
			row.addEventListener('keydown', onRailRowKey)
			return row
		}

		/**
		 * Write one row's state. The leading cell is the shell's own running
		 * mark: a 14px spinner in the tertiary ink, which is the one place this
		 * panel may spend an animation, because it is saying the same thing the
		 * expanded row says with the same glyph. The title and the compact time
		 * are the shell's row too, down to the bucket the time is told in.
		 * @param row - the row button.
		 * @param summary - the Session it now stands for.
		 */
		function updateRailRow(row, summary) {
			const id = summary.id
			if (row.getAttribute(RAIL_ROW_SESSION) !== id) row.setAttribute(RAIL_ROW_SESSION, id)
			const title = railRowTitle(summary)
			if (row.getAttribute('aria-label') !== title) row.setAttribute('aria-label', title)
			// The row's title is drawn in the panel and, in full, on the card; a
			// native tooltip would be a third copy, after the platform's own delay.
			if (row.hasAttribute('title')) row.removeAttribute('title')
			const [lead, body] = row.children
			const [head, last] = body?.children ?? []
			const [titleNode, timeNode] = head?.children ?? []
			if (titleNode !== undefined && titleNode.textContent !== title) titleNode.textContent = title
			const running = summary.running === true
			if (running !== row.hasAttribute(RAIL_ROW_RUNNING)) {
				setRailFlag(row, RAIL_ROW_RUNNING, running)
				if (lead !== undefined) lead.innerHTML = running ? RAIL_SPINNER_HTML : ''
			}
			const stamp = summary.blank === true ? '' : railRowTime(summary.updatedAt)
			if (timeNode !== undefined && timeNode.textContent !== stamp) timeNode.textContent = stamp
			if (last !== undefined) paintRailLast(row, summary)
			if (id === railListCurrent) row.setAttribute('aria-current', 'page')
			else row.removeAttribute('aria-current')
		}

		/**
		 * Redraw the panel's content from one group, reusing the rows it already
		 * has by Session. A Session that keeps its place keeps its node, so a
		 * title landing late only rewrites text; a Session that leaves takes its
		 * row with it.
		 * @param group - the group the panel is showing.
		 */
		function renderRailFlyout(group) {
			if (railFlyout === null || railFlyoutRows === null) return
			railFlyout.setAttribute('aria-label', group.label)
			setRailFlag(railFlyout, RAIL_FOLDER_CURRENT, group.sessions.some(summary => summary.id === railListCurrent))
			if (railFlyoutTitle !== null) {
				if (railFlyoutTitle.textContent !== group.label) railFlyoutTitle.textContent = group.label
				railFlyoutTitle.title = group.label
			}
			const wanted = new Set(group.sessions.map(summary => summary.id))
			for (const [id, row] of railFlyoutRowsById) {
				if (wanted.has(id)) continue
				row.remove()
				railFlyoutRowsById.delete(id)
			}
			for (const [at, summary] of group.sessions.entries()) {
				let row = railFlyoutRowsById.get(summary.id)
				if (row === undefined) {
					row = railRowNode(summary.id)
					railFlyoutRowsById.set(summary.id, row)
				}
				updateRailRow(row, summary)
				// Appending an existing child moves it to the end, which is what makes
				// the store's order the panel's order without a second list of keys. A
				// row already in its place is left where it is.
				if (railFlyoutRows.children[at] !== row) railFlyoutRows.appendChild(row)
			}
		}

		/**
		 * Stand the panel beside the column and against the folder it belongs to,
		 * keeping the whole of it inside the window. Its rows scroll inside the
		 * box rather than growing it: a folder of forty Sessions is a panel the
		 * height of the window, not one that starts above it.
		 */
		function paintRailFlyout() {
			if (railFlyout === null || railFlyout.style.display === 'none') return
			const anchor = railFlyoutAnchor
			if (anchor === null || anchor.isConnected !== true) {
				hideRailFlyout()
				return
			}
			const at = anchor.getBoundingClientRect()
			const column = document.querySelector(RAIL_COLUMN)?.getBoundingClientRect?.()
			const left = Math.round((column?.right ?? at.right) + 8)
			railFlyout.style.left = `${left}px`
			const viewport = window.innerHeight ?? 800
			railFlyout.style.maxHeight = `${Math.max(160, Math.min(480, Math.round(viewport - 16)))}px`
			// Measure the panel at the width it will stand in, then choose the side
			// of the folder it opens on: below it when the window has room, and
			// above it — bottom edge to the folder's own — when it does not. A
			// panel clamped to the viewport instead would stand hundreds of pixels
			// away from the folder that raised it.
			const box = railFlyout.getBoundingClientRect()
			const below = at.top + box.height <= viewport - 8
			const top = below ? at.top : Math.max(8, at.bottom - box.height)
			railFlyout.style.top = `${Math.round(top)}px`
		}

		/**
		 * A folder-to-folder turn, eased: the panel stays where it is, so the eye
		 * would otherwise see the header and the rows replace themselves in one
		 * frame. A short fade and a two-pixel lift give the new content a moment to
		 * arrive without turning a pointer crossing the column into an animation
		 * show. The browser's reduced-motion preference takes it away entirely.
		 */
		function swapRailFlyout() {
			if (railFlyout === null || typeof railFlyout.animate !== 'function') return
			try {
				if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true) return
				if (railFlyoutSwap !== null) railFlyoutSwap.cancel()
				railFlyoutSwap = railFlyout.animate([
					{ opacity: 0.55, transform: 'translateY(-2px)' },
					{ opacity: 1, transform: 'translateY(0)' },
				], { duration: 110, easing: 'cubic-bezier(.2, .8, .2, 1)' })
			} catch {
				// A panel that cannot animate is still the panel that changed folders.
			}
		}

		/** Move focus to the first row of the open panel, if it has one. */
		function focusFirstRailRow() {
			const first = railFlyoutRows?.querySelector?.(`.${RAIL_ROW_CLASS}`)
			first?.focus?.({ preventScroll: true })
		}

		/**
		 * Hand the pointer's folder to the panel. The delay depends on whether a
		 * panel is already standing: the first one waits for the pointer to settle,
		 * and a move between folders — a reader reading the list — is shown at once
		 * enough to feel like one surface following the pointer rather than two.
		 * @param node - the folder the pointer entered.
		 */
		function armRailFlyout(node) {
			const group = railGroupOf(node)
			if (group === undefined) return
			cancelRailFlyoutClose()
			window.clearTimeout(railFlyoutTimer)
			const open = railFlyout !== null && railFlyout.style.display !== 'none'
			if (open && railFlyoutGroup?.mapKey === group.mapKey) return
			// Already standing: turn to the new folder now. The panel is one surface
			// the pointer is moving across, not a fresh popup per folder, and a timer
			// here only makes the list feel behind the hand.
			if (open) {
				showRailFlyout(group, node, railFlyoutPinned)
				return
			}
			railFlyoutTimer = window.setTimeout(() => {
				railFlyoutTimer = 0
				showRailFlyout(group, node, railFlyoutPinned)
			}, RAIL_FLYOUT_DELAY)
		}

		/**
		 * Give the pointer its room to cross the gap. A pinned panel is not on the
		 * pointer's clock — it was asked for with a click — so leaving the folder
		 * cannot take it down.
		 */
		function disarmRailFlyout() {
			if (railFlyoutPinned) return
			window.clearTimeout(railFlyoutTimer)
			window.clearTimeout(railFlyoutCloseTimer)
			railFlyoutCloseTimer = window.setTimeout(() => {
				railFlyoutCloseTimer = 0
				hideRailFlyout()
			}, RAIL_FLYOUT_GRACE)
		}

		/** The pointer came back, or arrived on the panel: call the close off. */
		function cancelRailFlyoutClose() {
			window.clearTimeout(railFlyoutCloseTimer)
			railFlyoutCloseTimer = 0
		}

		/**
		 * Open the panel on one folder. The panel is built once and then reused;
		 * a folder that opens has the shell's open-folder glyph, and every other
		 * folder puts its closed one back.
		 * @param group - the group to show.
		 * @param node - the folder the panel stands beside.
		 * @param pinned - whether the panel stays after the pointer leaves.
		 */
		function showRailFlyout(group, node, pinned) {
			if (railList === null || buildRailFlyout() === null) return
			window.clearTimeout(railFlyoutTimer)
			window.clearTimeout(railFlyoutCloseTimer)
			railFlyoutTimer = 0
			railFlyoutCloseTimer = 0
			const wasOpen = railFlyout !== null && railFlyout.style.display !== 'none'
			const switched = railFlyoutGroup === null || railFlyoutGroup.mapKey !== group.mapKey
			railFlyoutPinned = pinned === true
			railFlyoutGroup = group
			railFlyoutAnchor = node
			if (switched && railFlyoutRows !== null) railFlyoutRows.scrollTop = 0
			renderRailFlyout(group)
			for (const other of railFolderNodes.values()) setRailFolderOpen(other, other === node)
			node.setAttribute('aria-expanded', 'true')
			railFlyout.style.display = 'flex'
			railFlyout.removeAttribute('aria-hidden')
			paintRailFlyout()
			// The first placement is a jump to a box that may be anywhere against the
			// window; only the moves after it are worth easing. The attribute is set
			// after that first placement so the opening frame cannot animate from the
			// top-left corner.
			railFlyout.setAttribute(RAIL_FLYOUT_SHOWN, '')
			if (wasOpen && switched) swapRailFlyout()
			scheduleRailLast(0)
		}

		/**
		 * Take the panel down. The folder's glyph closes again, and the card —
		 * which is anchored to a row in it — goes with it.
		 * @param options - `restoreFocus` hands the keyboard back to the folder
		 * that opened the panel, for the Escape and Left that close it.
		 */
		function hideRailFlyout(options) {
			const anchor = railFlyoutAnchor
			window.clearTimeout(railFlyoutTimer)
			window.clearTimeout(railFlyoutCloseTimer)
			railFlyoutTimer = 0
			railFlyoutCloseTimer = 0
			railFlyoutPinned = false
			railFlyoutGroup = null
			railFlyoutAnchor = null
			cancelRailLast()
			if (railFlyoutSwap !== null) {
				railFlyoutSwap.cancel()
				railFlyoutSwap = null
			}
			if (railFlyout !== null) {
				railFlyout.style.display = 'none'
				railFlyout.setAttribute('aria-hidden', 'true')
				railFlyout.removeAttribute(RAIL_FLYOUT_SHOWN)
			}
			for (const node of railFolderNodes.values()) setRailFolderOpen(node, false)
			hideRailCard()
			if (options?.restoreFocus === true) anchor?.focus?.({ preventScroll: true })
		}

		/**
		 * A click on a folder: the first one opens and pins it, a second one on
		 * the pinned folder closes it. Pinning is what makes the panel usable by
		 * keyboard and by a pointer that wants to travel into it: a hover-only
		 * panel is a panel whose rows a reader can never reach.
		 * @param node - the folder that was clicked.
		 */
		function toggleRailFlyout(node) {
			const group = railGroupOf(node)
			if (group === undefined) return
			const open = railFlyout !== null && railFlyout.style.display !== 'none' && railFlyoutGroup?.mapKey === group.mapKey
			if (open && railFlyoutPinned) {
				hideRailFlyout({ restoreFocus: true })
				return
			}
			showRailFlyout(group, node, true)
			focusFirstRailRow()
		}

		/** Open one Session from its row, through the Client's own navigation. */
		function onRailRow(row) {
			const id = row?.getAttribute?.(RAIL_ROW_SESSION)
			if (typeof id !== 'string' || id === '') return
			hideRailFlyout()
			railOpen?.(id)
		}

		/**
		 * The keyboard's way along the panel: Up and Down walk its rows, and Left
		 * or Escape closes it and hands focus back to the folder. The panel is a
		 * second surface beside the rail, so its own keys are its own; the layer
		 * above it still gets every key it does not claim.
		 * @param event - the row's keydown.
		 */
		function onRailRowKey(event) {
			const rows = railFlyoutRows === null ? [] : [...railFlyoutRows.querySelectorAll(`.${RAIL_ROW_CLASS}`)]
			const at = rows.indexOf(event.currentTarget)
			if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
				if (rows.length < 2 || at < 0) return
				event.preventDefault?.()
				const next = rows[Math.max(0, Math.min(rows.length - 1, at + (event.key === 'ArrowDown' ? 1 : -1)))]
				next?.focus?.({ preventScroll: false })
				return
			}
			if (event.key !== 'Escape' && event.key !== 'ArrowLeft') return
			event.preventDefault?.()
			event.stopPropagation?.()
			hideRailFlyout({ restoreFocus: true })
		}

		/**
		 * A press outside both surfaces is a reader leaving the panel. The rail's
		 * own folder buttons count as inside: their click is what pins the panel,
		 * and it arrives after the press.
		 * @param event - the document's pointerdown.
		 */
		function onRailOutsidePointer(event) {
			if (railFlyout === null || railFlyout.style.display === 'none') return
			const target = event.target
			if (railFlyout.contains?.(target) === true || railList?.contains?.(target) === true) return
			hideRailFlyout()
		}

		/**
		 * Escape is the shell's own key for a running turn, and the rail's panel is
		 * nearer than the turn while it stands: the panel closes first, and only a
		 * second Escape reaches the shell. The listener is in the capture phase for
		 * that reason, so the layer below never sees the key that closed the panel.
		 * @param event - the document's keydown.
		 */
		function onRailFlyoutKey(event) {
			if (event.key !== 'Escape' || railFlyout === null || railFlyout.style.display === 'none') return
			event.preventDefault?.()
			event.stopPropagation?.()
			hideRailFlyout({ restoreFocus: true })
		}

		/** A scroll under the panel is a scroll under the row the card describes. */
		function onRailListScroll() {
			hideRailCard()
			if (railFlyout !== null && railFlyout.style.display !== 'none') hideRailFlyout()
		}

		/**
		 * Follow the box the directory stands over while the rail stands. The
		 * stage turns to the rail the moment the column is asked to collapse, but
		 * the shell eases its track and keeps the wide content mounted until the
		 * move is over: the first placement is therefore measured on the expanded
		 * box, and nothing asks for a second one when that box finally shrinks to
		 * the rail's. A ResizeObserver is the engine's own answer to "the layout
		 * moved" — not a store pass, not a window resize — so it is bound to the
		 * box being measured, and rebound when React replaces it. Three targets are
		 * watched: the column that is animating, the region that owns the box, and
		 * the box itself. The region is the one that survives the shell swapping
		 * the wide content for the rail's — the box inside it is React's, and a
		 * swap that lands after the last frame of the track would otherwise leave
		 * the watcher holding a node that is no longer on the page.
		 * @param box - the element the directory is being placed over.
		 */
		function watchRailListBox(box) {
			if (typeof ResizeObserver !== 'function' || box == null) return
			if (railListBoxWatch === null) railListBoxWatch = new ResizeObserver(() => { paintRailList() })
			if (railListBoxTarget === box) return
			railListBoxWatch.disconnect()
			if (railColumn !== null) railListBoxWatch.observe(railColumn)
			const region = document.querySelector(RAIL_LIST_REGION)
			if (region !== null && region !== box) railListBoxWatch.observe(region)
			railListBoxWatch.observe(box)
			railListBoxTarget = box
		}

		/**
		 * The horizontal centre of the rail's own rows. The brand cell is the one
		 * control the rail always keeps, and it stands on that axis with whatever
		 * padding the sheet gives the column; the two rows under it are the next
		 * best answer for a shell that has not mounted the cell yet. Read rather
		 * than computed from the knob: the column's axis is the sheet's business,
		 * and a shell that moves its controls takes the folders with it.
		 * @returns the centre in pixels, or null before the column has a control.
		 */
		function railAxis() {
			if (railColumn === null) return null
			for (const selector of [RAIL_TOGGLE, "[class*='_newSession']", "[class*='_panelRow']", 'button']) {
				const rect = railColumn.querySelector?.(selector)?.getBoundingClientRect?.()
				// A cell the shell has hidden for this stage answers a zero-width box;
				// the next row is the same axis, one control down.
				if (rect != null && rect.width > 0) return rect.left + rect.width / 2
			}
			return null
		}

		/**
		 * Where the directory's left edge stands: its own box centred on that axis,
		 * so a folder's glyph hangs under the row above it however the shell has
		 * inset the list area. The area's own left is the fallback for a shell whose
		 * rows have not been measured yet, which is also the box a stub that models
		 * the DOM loosely answers.
		 * @param fallback - the box's own left edge, in pixels.
		 * @returns the translate's x, in whole pixels.
		 */
		function railListLeft(fallback) {
			const axis = railAxis()
			return Math.round(axis === null ? fallback : axis - railBox() / 2)
		}

		/**
		 * Stand the directory over the box the shell leaves for it — the list area
		 * under the region's two controls — so the scrolling region stays the
		 * shell's and nothing here needs a second layout of its own. A shell that
		 * renames that box still gets a directory: the fallback measures under the
		 * two rows the region's controls take.
		 *
		 * The box gives the column its top and its height, and only those: the
		 * shell lays that box out for the wide sidebar's rows, and its left edge is
		 * a few pixels inside the column — an inset the region gives up when the
		 * column collapses and the list area inside it does not, so a directory
		 * placed flush with it stands those pixels to the right of the glyphs above
		 * it. What the reader sees as the rail's axis is the rows, so the folders
		 * are centred on a row instead.
		 */
		function paintRailList() {
			if (railList === null) return
			const mini = document.documentElement.getAttribute(RAIL_ATTRIBUTE) === RAIL_MINI
			const area = mini ? document.querySelector(RAIL_LIST_AREA) : null
			const region = area === null && mini ? document.querySelector(RAIL_LIST_REGION) : null
			if (area === null && region === null) {
				railList.style.display = 'none'
				hideRailFlyout()
				return
			}
			const box = area ?? region
			watchRailListBox(box)
			const rect = box.getBoundingClientRect()
			const top = area === null ? Math.round(rect.top) + railRow() * 2 + 6 : Math.round(rect.top)
			railList.style.transform = `translate(${railListLeft(rect.left)}px, ${top}px)`
			railList.style.width = `${railBox()}px`
			railList.style.maxHeight = `${Math.max(railRow(), Math.round(rect.bottom) - top)}px`
			railList.style.display = railFolderNodes.size === 0 ? 'none' : 'flex'
			if (railFolderNodes.size === 0) {
				hideRailFlyout()
				return
			}
			// A box that changed shape has moved the folders under whatever the list
			// was scrolled to: the window shrank and the region with it, or the knob
			// widened the rail and every folder grew taller. The folder holding the
			// open Session is what the directory is for, so a box of a new shape
			// forgets that it has already placed it and the reveal below puts it back
			// in view — while a box that is only re-placed, which is every other
			// pass, leaves the reader where they are.
			const shape = `${railList.clientHeight}x${railList.clientWidth}`
			if (shape !== railListShape) {
				railListShape = shape
				railListRevealed = ''
			}
			revealRailList(railListCurrent)
			paintRailFlyout()
			repaintRailCard()
		}

		/**
		 * Bring the folder holding the open Session into the directory's view. The
		 * list is what the rail is for — the shell keeps it out of a collapsed
		 * column on purpose, and a reader who collapses the column is reaching for
		 * it — while the box the directory is drawn over holds a fraction of the
		 * rows, under a scrollbar this sheet hides. Left alone, a long list shows
		 * its oldest folders and the one the reader is in is neither on screen nor
		 * reachable by any hint that there is more below. So that folder is placed
		 * at the head of the box when the directory is first drawn and when the
		 * open Session moves, and a redraw that leaves it where it is moves
		 * nothing: what a reader has scrolled to is theirs.
		 * @param current - the Session the shell has open, or the empty string.
		 */
		function revealRailList(current) {
			if (railList === null || current === railListRevealed) return
			if (current === '') {
				railListRevealed = current
				return
			}
			const group = railGroups.find(candidate => candidate.sessions.some(summary => summary.id === current))
			if (group === undefined) return
			const node = railFolderNodes.get(group.mapKey)
			if (node === undefined) return
			railListRevealed = current
			const top = node.offsetTop
			if (top >= railList.scrollTop && top + node.offsetHeight <= railList.scrollTop + railList.clientHeight) return
			railList.scrollTop = top
		}

		/**
		 * Read the stores and draw the folders. A folder that keeps its Workspace
		 * keeps its node; the panel, if it is up, is redrawn from the group the
		 * pass now holds so a title landing late or a Session starting to run is
		 * written without reopening it.
		 */
		function drawRailList() {
			const groups = railGroupsNow()
			railGroups = groups
			if (railList === null) {
				railList = document.createElement('div')
				railList.className = RAIL_LIST_CLASS
				// A card is anchored to a row's box, so the card goes with a scroll
				// rather than pointing at a row that has moved out from under it.
				railList.addEventListener('scroll', onRailListScroll)
				document.body.appendChild(railList)
			}
			const wanted = new Set(groups.map(group => group.mapKey))
			for (const [key, node] of railFolderNodes) {
				if (wanted.has(key)) continue
				if (railFlyoutGroup?.mapKey === key) hideRailFlyout()
				node.remove()
				railFolderNodes.delete(key)
			}
			for (const [at, group] of groups.entries()) {
				let node = railFolderNodes.get(group.mapKey)
				if (node === undefined) {
					node = railFolderNode(group.key)
					railFolderNodes.set(group.mapKey, node)
				}
				updateRailFolder(node, group)
				// Appending an existing child moves it to the end, which is what makes
				// the registry's order the column's order without a second key list. A
				// folder already standing in its place is not moved at all: the write
				// is a mutation and, in a stub that models the DOM loosely, a copy.
				if (railList.children[at] !== node) railList.appendChild(node)
			}
			paintRailList()
			revealRailList(railListCurrent)
			if (railFlyout !== null && railFlyout.style.display !== 'none') {
				const next = groups.find(group => group.mapKey === railFlyoutGroup?.mapKey)
				if (next === undefined) hideRailFlyout()
				else {
					railFlyoutGroup = next
					renderRailFlyout(next)
					paintRailFlyout()
					scheduleRailLast(0)
				}
			}
		}

		/**
		 * Follow the Session list and the Workspace registry while the rail is the
		 * state on screen, and only then: both snapshots answer the whole question
		 * the moment the column collapses, so an expanded or hidden sidebar
		 * subscribes to nothing.
		 * @param active - whether the rail is showing.
		 */
		function watchRailList(active) {
			if (!active) {
				hideRailFlyout()
				hideRailCard()
				for (const stop of railListStops.values()) stop()
				railListStops.clear()
				railListBoxWatch?.disconnect?.()
				railListBoxWatch = null
				railListBoxTarget = null
				if (railList !== null) railList.style.display = 'none'
				if (railListWatching) {
					window.removeEventListener('resize', paintRailList)
					document.removeEventListener('pointerdown', onRailOutsidePointer, true)
					document.removeEventListener('keydown', onRailFlyoutKey, true)
					railListWatching = false
				}
				return
			}
			if (railListStore === null) return
			drawRailList()
			// The list, the Workspace registry and the open Session are three stores,
			// and any of them can change what the directory shows: a row archived in
			// the shell's own menu is not a row of a folder either, and a folder can
			// arrive, be renamed or lose its last Session. They arrive one at a time
			// — the list first, the open Session after it — so what is followed is
			// remembered rather than decided once: a pass that ran before one of them
			// was handed over would otherwise leave the directory deaf to it.
			for (const store of [railListStore, railWorkspaceStore, railListSelection]) {
				if (store == null || typeof store.subscribe !== 'function' || railListStops.has(store)) continue
				const stop = store.subscribe(() => { drawRailList() })
				if (typeof stop === 'function') railListStops.set(store, stop)
			}
			if (!railListWatching) {
				window.addEventListener('resize', paintRailList)
				document.addEventListener('pointerdown', onRailOutsidePointer, true)
				document.addEventListener('keydown', onRailFlyoutKey, true)
				railListWatching = true
			}
		}

		/**
		 * Take the stores the directory reads. Both are peer plugins' — Sessions
		 * and the Workspace registry that carries the folders, the archive set and
		 * the pin order — so they arrive through `inject` rather than being read
		 * eagerly. The registry is optional: a composition without the Workspace
		 * browser still gets folders, read from each Session's working directory.
		 * @param ctx - client root context.
		 */
		function installRailList(ctx) {
			ctx.inject(['sessions', 'workspaces'], (scoped) => {
				const store = scoped.get('sessions')?.list
				const registry = scoped.get('workspaces')?.list
				if (store == null || typeof store.subscribe !== 'function' || typeof store.getSnapshot !== 'function') return
				railListStore = store
				railWorkspaceStore = registry != null && typeof registry.getSnapshot === 'function' ? registry : null
				// The list is drawn by the rail's pass, and this store is handed over
				// after the pass the mount already made. An app that starts with the
				// column collapsed and every knob already holding the value the host
				// serves gets no second pass from anywhere — a projection that moves
				// nothing is not a change, and the frame's own attributes are still —
				// so a boot into the rail drew a column of folders with no directory in
				// it until the reader expanded and collapsed again. Asking here is the
				// same idempotent pass those two ask for, and it costs a comparison
				// when the rail is already drawn.
				watchRailList(railStage === RAIL_MINI)
				scoped.effect(() => () => {
					watchRailList(false)
					window.removeEventListener('resize', paintRailList)
					railListStore = null
					railWorkspaceStore = null
					railList?.remove()
					railList = null
					railFolderNodes.clear()
					railGroups = []
					if (railFlyoutSwap !== null) {
						railFlyoutSwap.cancel()
						railFlyoutSwap = null
					}
					cancelRailLast()
					railLastCache.clear()
					railFlyout?.remove()
					railFlyout = null
					railFlyoutTitle = null
					railFlyoutRows = null
					railFlyoutRowsById.clear()
					railFlyoutGroup = null
					railFlyoutAnchor = null
					railCard?.remove()
					railCard = null
					railCardLines = {}
					cancelRailCardNote()
					railCardNote = ''
					RAIL_CARD_NOTES.clear()
					railListRevealed = ''
					railListCurrent = ''
					railListShape = ''
				}, 'purifier: rail directory')
			})
		}

		/**
		 * Take the locale the rail's own labels are written in. It is read when a
		 * row or a card is drawn rather than followed: a panel can be up for as
		 * long as a pointer rests, so what it needs is the locale in force then,
		 * and a watch nothing else wants would hold a subscription for the whole
		 * life of the rail.
		 * @param ctx - client root context.
		 */
		function installRailLanguage(ctx) {
			ctx.inject(['locale'], (scoped) => {
				railLocale = scoped.get('locale') ?? null
				scoped.effect(() => () => { railLocale = null }, 'purifier: rail directory locale')
			})
		}

		/**
		 * Take the two things the directory cannot answer for itself: which
		 * Session is open, and how a row opens one. Both belong to the Workspace
		 * service, which is what the shell's own rows call, so a row navigates
		 * exactly the way a list row does. It is a second injection rather than a
		 * clause of the first: a directory that cannot open anything is still a
		 * directory, and waiting for both services would leave the rail empty if
		 * the browser's own ever went missing.
		 * @param ctx - client root context.
		 */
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
				// Which Session is open is part of which folder the directory brings
				// into view and which row it fills — a blank one is a row only while
				// it is the reader's — so the list is asked for again once the
				// selection is in hand, for the same reason the store above asks:
				// both arrive after the mount's own pass.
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
		 * `130-group-run.css` says it on the glyph inside it: the breath where one
		 * can run, the accent held where none can.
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
		/**
		 * The glyphs the marked row is dressed by, as the stylesheet names them: the
		 * folder the row leads with, and the chevron that stands in its place under
		 * the pointer. The two local names are shared — a conversation's folder chip
		 * and every disclosure chevron in the shell declare them too — so the pair
		 * stands behind the row this pass owns and nowhere else. The sheet reads the
		 * pair from here rather than spelling it twice, since both of the shapes it
		 * draws on them are drawn on the same two slots.
		 */
		const GROUP_GLYPH = `html [class*='_projectRow'][data-purifier-running] :is([class*='_folder'], [class*='_chevron'])`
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
		/**
		 * The draft's own scrollport inside that card, which is what a mode change
		 * puts back to the top of the draft: the card folds to one line outside
		 * INSERT, and a field left scrolled to the caret at the end would show the
		 * last line it holds rather than the first.
		 */
		const VIM_SCROLL = '[data-input-scroll]'
		/** The composer's card, the surface its own action disc is drawn on. */
		const VIM_CARD = '[data-composer-card]'
		/**
		 * The card's own action disc — the arrow while there is something to send,
		 * the square while a turn is out. Narrowed the way the composer's sheet
		 * narrows it: `primary` is a local name several packages declare, and only a
		 * button that follows the controls row in the trailing group is this one.
		 */
		const VIM_DISC = "[class*='_standardControls'] ~ [class*='_primary']"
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
		/**
		 * The most stops one page may offer. Past this the shell is not a UI — but
		 * the cut lands on the document's tail, which in a conversation is where the
		 * newest answers and the composer are, so the allowance is generous and the
		 * status line marks a level that was cut (`1200/1200+`).
		 */
		const VIM_MAX_STOPS = 4000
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
			/**
			 * Whether an input method is composing. Composing keystrokes arrive as
			 * ordinary keydowns, and they are the IME's, not the layer's.
			 */
			let composing = false
			/**
			 * Whether the shell has something modal on top. Read off the DOM when it
			 * changes rather than on every key: a modal owns the keyboard, and the
			 * layer has to know that before it reads the next key.
			 */
			let modalUp = false
			/** Whether the level was cut at `VIM_MAX_STOPS`, which the status line says. */
			let capped = false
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
				return { el, rect: null, pane, content, name: null }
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
			 * The output anchors and the focusable controls are one query, because
			 * they are one list: `querySelectorAll` answers in document order, which
			 * is the order the walk wants, and the two queries this used to be were
			 * merged by sorting the union — a `compareDocumentPosition` per pair,
			 * which at a long conversation's size cost more than everything else in
			 * the read put together. The two runs were read apart so that the
			 * controls, which come first in the shell's markup, could not spend the
			 * level's whole allowance before the first message was looked at — but
			 * the union was cut by one budget in document order either way, so the
			 * second query bought the sort and nothing else.
			 * @returns the stops, in document order.
			 */
			const readStops = () => {
				const root = scope ?? document.body
				if (root === null || root === undefined || typeof root.querySelectorAll !== 'function') return []
				const controls = root.querySelectorAll(`${VIM_STOPS},${VIM_CONTENT}`)
				const known = new Set(controls)
				const out = []
				capped = false
				for (const el of controls) {
					if (out.length >= VIM_MAX_STOPS) { capped = true; break }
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
				// A level is only re-read when the page changed, so this is the other
				// place the modal question is worth asking: a menu revealed by a rule
				// rather than by a node moving is a change the observer is not watching
				// for, and it is asked before the next key rather than during it.
				readModal()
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

			/**
			 * Whether a mutation came out of the layer's own overlay. Everything the
			 * layer draws lives inside the tree the observer watches, and `paint`
			 * rewrites the mode chip and the detail line every time it runs — so a
			 * record from those says nothing about the page and must not invalidate
			 * the level they were drawn from. Reading them as page changes is what
			 * made every key re-read the whole document.
			 * @param node - the record's target.
			 * @returns whether the layer drew it.
			 */
			const ownNode = (node) => {
				for (let at = node; at !== null && at !== undefined; at = at.parentNode) {
					if (at === layer || at === statusBox) return true
				}
				return false
			}

			/** Read whether the shell has a modal on top. Cheap, and only on a change. */
			const readModal = () => { modalUp = document.querySelector(VIM_MODAL) !== null }

			/**
			 * Whether a key opens the command line. The line is kept while a modal is
			 * up, because it is how a menu or a dialog is dismissed.
			 * @param event - the keydown.
			 * @returns whether the key is `:`.
			 */
			const colonKey = (event) => event.code === 'Semicolon' && event.shiftKey === true
				&& !event.ctrlKey && !event.altKey

			/**
			 * Whether the layer stands down for something modal. The flag is read off
			 * the DOM when the page changes, which costs nothing between keys; a menu
			 * that closes without a node moving is caught here and the flag is put
			 * back in step rather than leaving the keyboard with the modal.
			 * @returns whether a modal holds the keyboard.
			 */
			const modalHolds = () => {
				if (!modalUp) return false
				modalUp = document.querySelector(VIM_MODAL) !== null
				return modalUp
			}

			/** Any DOM change invalidates the level; so does a resize, which moves
			 * every rect the cursor was placed from. Only structure is watched —
			 * watching attributes would make the layer's own cursor rewrite the
			 * level on every frame it paints — and the layer's own records are read
			 * out of the batch as well, because the status line is rewritten by every
			 * paint and a modal can open between two keys. */
			const observer = typeof MutationObserver === 'function'
				? new MutationObserver((records) => {
					// An empty batch is not a browser's: it is a hand-fired "something
					// changed", and it is read as one rather than as the layer's own.
					if (records.length !== 0 && records.every((record) => ownNode(record.target))) return
					stale = true
					readModal()
				})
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

			/**
			 * A stop's box, measured the first time it is asked for. Nothing is
			 * measured when the level is read: a conversation of two thousand
			 * messages would pay four thousand layout reads to move the cursor over
			 * one of them, and the boxes are wanted one at a time — the cursor's own
			 * for a step, the whole level only for a screen (`H`, `M`, `L`, a half
			 * page) or a hint session.
			 * @param stop - the stop record.
			 * @returns its box, in viewport coordinates.
			 */
			const boxOf = (stop) => {
				if (stop.rect === null) stop.rect = stop.el.getBoundingClientRect()
				return stop.rect
			}

			/**
			 * Forget every box: something moved them. Only the ones asked for after
			 * this are read again, so a scroll costs the cursor's own box rather than
			 * one per stop — the whole level is measured again only when a screen is
			 * asked for. A forgetting pass touches no layout, which is the point: it
			 * can run on every scroll frame.
			 */
			const forgetBoxes = () => {
				for (const stop of stops) stop.rect = null
			}

			/**
			 * Bring the cursor's stop into view, then repaint.
			 * @param block - the alignment the engine is asked for. The walk keeps the
			 * stop near, which is what a step wants; `zz` centres it.
			 */
			const reveal = (block = 'nearest') => {
				const stop = here()
				if (stop === undefined) { paint(); return }
				const before = stop.el.getBoundingClientRect()
				revealInto(stop.el, block)
				const after = stop.el.getBoundingClientRect()
				// The boxes were read before the reveal moved the port the stop stands
				// in, so a reveal that moved anything forgets them; the paint below
				// reads the cursor's own back, and a screen asked for later reads the
				// level afresh. A reveal that moved nothing has the stop's box in hand
				// and leaves the rest alone.
				if (after.top !== before.top || after.left !== before.left) forgetBoxes()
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
					if (direction < 0 ? boxOf(stops[i]).top < edge : boxOf(stops[i]).top > edge) break
				}
				return at
			}

			/** Move by half a viewport, `count` times. */
			const scrollHalf = (direction, times = 1) => {
				refresh()
				const stop = here()
				if (stop === undefined) return
				const step = (window.innerHeight / 2) * times
				goTo(stopPast(boxOf(stop).top + step * (direction < 0 ? -1 : 1), direction))
			}

			/** Move by a whole viewport, `count` times. */
			const scrollPage = (direction, times = 1) => {
				refresh()
				const stop = here()
				if (stop === undefined) return
				const step = window.innerHeight * times
				goTo(stopPast(boxOf(stop).top + step * (direction < 0 ? -1 : 1), direction))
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
					const rect = boxOf(stops[i])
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
				// Through the same door as every other scroll: `zz` moves the port, and
				// the boxes the cursor and the window are read from have to be read
				// again afterwards. Scrolls here used to paint from the boxes measured
				// before the move, which put the cursor on whatever row had taken that
				// place — and left `H`/`M`/`L` answering from the window as it was
				// before the scroll. It only showed once the level stopped being
				// re-read on every key.
				reveal('center')
			}

			/**
			 * Go into the stop under the cursor: its own controls become the level.
			 * A stop with nothing inside it is where the level ends, and `l` stops
			 * there rather than pressing it. Pressing is `enter`'s, and only
			 * `enter`'s: a movement key that presses what it cannot walk into makes
			 * the walk a button — a hand reading the page with `l` clicks every leaf
			 * it lands on, which is a click the reader never asked for and cannot
			 * tell from the walk.
			 */
			const descend = () => {
				refresh()
				const stop = here()
				if (stop === undefined) return
				const inner = stop.el.querySelectorAll?.(VIM_STOPS) ?? []
				const usable = [...inner].some((el) => reachable(el))
				if (!usable) {
					flash('nothing to go into')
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
				// what a contenteditable does not do on focus. A composition in flight
				// is left alone: the range would be collapsed out of the pre-edit the
				// input method is still building.
				if (composing) return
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
					const rowA = Math.round(boxOf(a).top / VIM_HINT_ROW)
					const rowB = Math.round(boxOf(b).top / VIM_HINT_ROW)
					return rowA === rowB ? boxOf(a).left - boxOf(b).left : rowA - rowB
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
				const boxes = new Map(stops.map((stop) => [stop.el, boxOf(stop)]))
				for (let i = 0; i < left.length; i++) {
					const badge = poolAt(badges, badgePool, i, `${VIM_CLASS}-hint`)
					const rect = boxes.get(left[i].el) ?? boxOf(left[i].stop)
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
						// The composer comes back with the keys, and now rather than on
						// the repaint that retires the note: the card has nothing to do
						// with the note, and a field left folded while its keys are the
						// shell's again would be the fold outliving its reason. `paint`
						// is still not called — the line has to stand for the note.
						syncTyping()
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
			 * Whether a turn is out on the composer on screen, read from the shell's
			 * own action disc: while a turn runs, that disc holds the stop glyph —
			 * the square the shell draws inside it — and nothing else the card holds
			 * does. It is the same read the run edge makes of the same button, kept
			 * here because the release below has to make its decision inside the key
			 * that raised it, where no subscription can answer.
			 * @returns whether the shell's disc says a turn is running.
			 */
			const composerRunning = () => {
				const card = document.querySelector?.(VIM_CARD)
				if (card === null || card === undefined || typeof card.querySelectorAll !== 'function') return false
				return [...card.querySelectorAll(VIM_DISC)].some((disc) => disc.querySelector(':scope > svg > rect') !== null)
			}

			/**
			 * Hand the keyboard back to the layer. INSERT is the only mode that
			 * types, and the field it typed into is the shell's, not this layer's:
			 * left focused, it keeps every key that arrives next — a control key is
			 * dropped by the browser, a character paints — while the cursor is drawn
			 * over the conversation, so the eye and the keyboard are in two places
			 * at once. The text stays; the selection it held does not, which is what
			 * vim does to a visual selection when it returns to NORMAL.
			 *
			 * A turn that is out is the one time the field is *kept*. The shell stops
			 * a running turn on two Escape presses, and it reads each press against
			 * the key's own target — the first element in the composed path, which is
			 * the field the key was delivered to. Released here, while the first of
			 * the two is still travelling, the field stops being that target before
			 * the shell's own listener runs: the composer counts once, the body
			 * counts never, the two presses are not the same press, and the stop is
			 * dropped with nothing on screen saying so. Held, both presses resolve to
			 * the field, and the release happens on the next Escape — by which time
			 * there is no run left to protect.
			 */
			const releaseField = (held) => {
				if (held === true && composerRunning()) return true
				const active = document.activeElement
				if (active === null || active === undefined) return false
				if (typeof active.closest !== 'function') return false
				if (active.closest(VIM_EDITABLE) === null) return false
				if (typeof active.blur === 'function') active.blur()
				return false
			}

			/**
			 * A field the release has kept for a turn that is out. The mode has
			 * already moved on — the layer is in NORMAL and the reader is reading —
			 * so what this holds is only the promise to hand the field back, which
			 * the next key that leaves it alone keeps.
			 */
			let heldField = false

			/**
			 * Say, on the layer's own overlay, whether a key that arrives now would
			 * be written into the composer. The stylesheet folds the card on that
			 * attribute; the layer still owns no shell element, and the card is never
			 * written — only the layer's own node says what the mode means.
			 *
			 * It is written when it changes rather than on every repaint: a repaint
			 * is not a state change, and how often a frame touches the DOM is part
			 * of what the drive holds. A layer that is turned off says nothing at
			 * all, so the card comes back the moment its keys do.
			 */
			const syncTyping = () => {
				const want = live ? (mode === 'insert' ? 'on' : 'off') : null
				const had = layer.getAttribute('data-typing')
				if (want === null) { if (had !== null) layer.removeAttribute('data-typing'); return }
				if (had !== want) layer.setAttribute('data-typing', want)
			}

			/**
			 * Put the draft's own scrollport back at its first line. The shelf shows
			 * the beginning of what is written; a field left scrolled to the caret at
			 * the end would show the last line of the draft instead, which is the one
			 * line a reader least wants to be shown.
			 */
			const topOfDraft = () => {
				const scroller = document.querySelector?.(VIM_SCROLL)
				if (scroller === null || scroller === undefined || typeof scroller.scrollTop !== 'number') return
				scroller.scrollTop = 0
			}

			/** Take a mode, and undo whatever the last one had put on screen. */
			const setMode = (next) => {
				if (mode === next) return
				const previous = mode
				mode = next
				if (previous === 'insert') heldField = releaseField(true)
				if (previous === 'hint') { hintTargets = []; trimPool(badgePool, 0) }
				if (previous === 'visual' && next !== 'visual') trimPool(markPool, 0)
				if (previous === 'help' && next !== 'help') helpBox.style.display = 'none'
				// The composer changes shape on the way in and out of INSERT, and that
				// is a change the page's own observer is never told about: the card is
				// folded by a rule, not by a node. So the level is stale, its boxes are
				// forgotten, and a cursor standing in the card — where the row's own
				// buttons disappear with the fold — re-reads the page at once rather
				// than painting a box that is no longer there.
				if ((previous === 'insert') !== (next === 'insert')) {
					syncTyping()
					stale = true
					forgetBoxes()
					const stop = stops[index]
					if (stop !== undefined && typeof stop.el.closest === 'function' && stop.el.closest(VIM_CARD) !== null) refresh(true)
					if (next !== 'insert') topOfDraft()
				}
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
					place(mark, boxOf(cover[i]))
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
				// A level the cap cut says so: the count is the number of stops the
				// layer reads, not the number the page holds, and a reader who is not
				// told would take the last stop for the last message.
				return `${seat.at}/${seat.of}${capped ? '+' : ''} · ${nameOf(stop).slice(0, 60)}${kindNote()}`
			}

			/** Repaint the cursor, the status line and the line editor. */
			const paint = () => {
				syncTyping()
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
				if (visible) place(cursor, boxOf(stop))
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
				{ key: 'KeyG', shift: true, help: 'G', about: 'Last stop, or the Nth with a count', run: (n, counted) => { if (counted) goTo(n - 1, true); else goToEnd('last') } },
				{ key: 'KeyH', shift: true, help: 'H', about: 'First stop on screen', run: () => goToVisible('first') },
				{ key: 'KeyM', help: 'M', about: 'Middle stop on screen', run: () => goToVisible('middle') },
				{ key: 'KeyL', shift: true, help: 'L', about: 'Last stop on screen', run: () => goToVisible('last') },
				{ key: 'Digit0', help: '0', about: 'First stop in the pane', run: () => goToPaneStart() },
				{ key: 'Digit4', shift: true, help: '$', about: 'Last stop in the pane', run: () => goToPaneEnd() },
				{ key: 'KeyD', help: 'd', about: 'Half a screen on', run: (n) => scrollHalf(1, n) },
				{ key: 'KeyU', help: 'u', about: 'Half a screen back', run: (n) => scrollHalf(-1, n) },
				{ key: 'KeyD', control: true, help: 'ctrl-d', about: 'Half a screen on', run: (n) => scrollHalf(1, n) },
				{ key: 'KeyU', control: true, help: 'ctrl-u', about: 'Half a screen back', run: (n) => scrollHalf(-1, n) },
				{ key: 'KeyF', control: true, help: 'ctrl-f', about: 'A screen on', run: (n) => scrollPage(1, n) },
				{ key: 'KeyB', control: true, help: 'ctrl-b', about: 'A screen back', run: (n) => scrollPage(-1, n) },
				{ key: 'Space', help: 'space', about: 'A screen on', run: (n) => scrollPage(1, n) },
				{ key: 'PageDown', help: 'page-down', about: 'A screen on', run: (n) => scrollPage(1, n) },
				{ key: 'PageUp', help: 'page-up', about: 'A screen back', run: (n) => scrollPage(-1, n) },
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
				{ key: 'Enter', help: 'enter', about: 'Press the stop', run: () => activate() },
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
				{ prefix: 'KeyZ', key: 'KeyT', help: 'zt', about: 'Put the stop at the top', run: () => reveal('start') },
				{ prefix: 'KeyZ', key: 'KeyB', help: 'zb', about: 'Put the stop at the bottom', run: () => reveal('end') },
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
				// The rebuild is lazy — a change marks the level stale and the next key
				// pays for it — and that only holds if every key that reads the level
				// pays. It is done here rather than inside each movement, because the
				// ones that read before they move (`H`, `M`, `L` ask the window what it
				// is showing, then walk) were reading a level one key out of date: the
				// layer's own paint used to mark it stale on every frame, which hid
				// them until the observer stopped believing its own records.
				refresh()
				const code = event.code
				// A count is digits; a leading zero is not, which is how `0` keeps
				// its own binding, and a shifted digit is punctuation.
				if (/^Digit[0-9]$/.test(code) && !event.shiftKey && !(code === 'Digit0' && count === '')) {
					count = (count + code.slice(5)).replace(/^0+(?=\d)/, '').slice(0, 4)
					return true
				}
				const counted = count !== ''
				const amount = counted ? Math.max(1, Number(count)) : 1
				if (mode === 'visual' && visualKey(event, amount)) { clearSequence(); paint(); return true }
				if (pending !== '') {
					// Escape belongs to the shell — the layer does not take it in
					// NORMAL — and a prefix waiting for its second key is no reason to
					// start: a `g` that was never going anywhere would eat the first of
					// the two presses that stop a running turn.
					if (code === 'Escape') { clearSequence(); paint(); return false }
					const row = VIM_BINDINGS.find((binding) => binding.prefix === pending && binding.key === code && matchModifiers(binding, event))
					clearSequence()
					if (row?.run !== undefined && row.run !== null) row.run(amount, counted)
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
				row.run(amount, counted)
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
			 * Whether a key would write into the field that still holds the focus.
			 * The layer's own text keys are read before this — a bare character is
			 * swallowed in NORMAL either way — so this is the pair that deletes and
			 * the chords that paste or cut, which are the ones that change a draft
			 * under a cursor the reader is not looking at.
			 * @param event - the keydown.
			 * @returns whether the key edits the field's text.
			 */
			const writesIntoField = (event) => event.code === 'Backspace' || event.code === 'Delete'
				|| (event.ctrlKey && (event.code === 'KeyV' || event.code === 'KeyX'))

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
				// A composition in flight is the input method's, not the layer's. The
				// keystrokes that build a candidate arrive as ordinary keydowns, and
				// read as commands they both move a cursor the reader is not looking at
				// and take the keys the candidate window is waiting for. `isComposing`
				// is the event's own answer; the flag and the legacy 229 cover the
				// engines that report the key as `Process`.
				if (composing || event.isComposing === true || event.keyCode === 229) return
				// A modifier's own keydown is not a key: it is read off the keys that
				// carry it, and the ones that arrive alone are the glue between them.
				if (VIM_MODIFIERS.has(event.code)) return
				if (event.metaKey) return
				// A field the release kept for a turn that was out is handed back on
				// the first key that reaches the layer after it — Escape included, so
				// long as the shell's disc no longer holds a stop for it, because then
				// the press is a stop again and the target has to stay where it is.
				// That is one rule rather than two: the field is released when nothing
				// is running, and kept while something is, which is exactly what the
				// shell's own count is made of.
				if (heldField && (event.code !== 'Escape' || !composerRunning())) {
					heldField = false
					releaseField(false)
				}
				const target = event.composedPath?.()[0] ?? event.target
				const element = target instanceof Element ? target : null
				if (mode === 'insert') {
					// The shell stops a running turn on two Escape presses; the first
					// one both leaves INSERT and still reaches it, so neither is lost.
					if (event.code === 'Escape' && !event.ctrlKey && !event.altKey && !event.shiftKey) { setMode('normal'); return }
					if (event.ctrlKey && !event.altKey && event.code === 'BracketLeft') { event.preventDefault(); setMode('normal') }
					return
				}
				// A modal on top owns the keyboard: `enter` would otherwise press the
				// control the dialog is covering, and `j` would take the arrow key the
				// menu itself is waiting for. `:` is kept, because the line is how a
				// menu or a dialog is dismissed.
				if ((mode === 'normal' || mode === 'visual') && modalHolds() && !colonKey(event)) return
				if (event.ctrlKey && event.altKey) return
				// NORMAL owns the keys, and the field the shell left focused — the
				// composer, which a click deliberately does not turn into INSERT — does
				// not get the ones that would write into it. A draft changing under a
				// cursor drawn on a message is the two-places hazard the blur on leaving
				// INSERT exists to prevent; `i` is how the field is meant to be reached.
				if (element !== null && element.closest?.('.xterm') === null
					&& element.closest?.(VIM_EDITABLE) !== null && writesIntoField(event)) {
					event.preventDefault()
					event.stopPropagation()
					flash('press i to type')
					return
				}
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

			// A scroll moves every rect the cursor was placed from, so the boxes are
			// forgotten once per frame rather than once per scroll event.
			let scrollPending = 0
			const onScroll = () => {
				if (!live || scrollPending !== 0) return
				scrollPending = window.requestAnimationFrame(() => {
					scrollPending = 0
					// A scroll moves every box the cursor was placed from but does not
					// change what the page holds: the boxes are forgotten rather than
					// read again, so the frame costs the cursor's own box and nothing
					// else. A mutation leaves the level stale for the next key, which
					// re-reads it through `refresh`; a scroll must not read it here.
					// A sidebar collapse fires scrolls out of the reflowing frame, and
					// a full read in this frame forces layout for every candidate
					// while the track is already moving — on a long conversation that
					// is a second of frozen main thread for a cursor that did not
					// move. The stop already in hand is painted from its own box; a
					// stop the shell has unmounted is left for the next key rather
					// than measured at 0,0.
					forgetBoxes()
					if (stale && stops[index]?.el?.isConnected === false) return
					paint()
				})
			}
			const onResize = () => { if (!live) return; stale = true; refresh(true); paint() }
			// A window that loses the focus has no composition in flight any more, and
			// a flag left set would leave the keyboard with an input method that is not
			// there. The composition's own end arrives too; this is the floor under it.
			const onWindowBlur = () => { clearSequence(); composing = false; paint() }

			/**
			 * The input method has the keyboard while it composes. Tracked on the
			 * document rather than read off one field, because the composition can be
			 * in any field the shell focused — and because a keydown is not obliged to
			 * carry `isComposing`.
			 */
			const onCompositionStart = () => { composing = true }
			const onCompositionEnd = () => { composing = false }

			window.addEventListener('keydown', onKeyDown, true)
			window.addEventListener('pointerdown', onPointerDown, true)
			window.addEventListener('focusin', onFocusIn, true)
			window.addEventListener('scroll', onScroll, { passive: true, capture: true })
			window.addEventListener('resize', onResize)
			window.addEventListener('blur', onWindowBlur)
			document.addEventListener('compositionstart', onCompositionStart, true)
			document.addEventListener('compositionend', onCompositionEnd, true)
			stale = true
			refresh(true)
			readModal()
			paint()

			return () => {
				window.removeEventListener('keydown', onKeyDown, true)
				window.removeEventListener('pointerdown', onPointerDown, true)
				window.removeEventListener('focusin', onFocusIn, true)
				window.removeEventListener('scroll', onScroll, { capture: true })
				window.removeEventListener('resize', onResize)
				window.removeEventListener('blur', onWindowBlur)
				document.removeEventListener('compositionstart', onCompositionStart, true)
				document.removeEventListener('compositionend', onCompositionEnd, true)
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
			// They report the same way — all three are `<input>`s — and they are
			// the box the form's sliders are typed into, the wordmark's own editor,
			// and the search box the settings page draws over the form: a page whose
			// one text field kept the browser's caret would read as a seam.
			if (active.matches(`.${CONFIG_CLASS}-input`)) return { element: active, editable: false }
			if (active.matches(`.${CONFIG_CLASS}-searchBox`)) return { element: active, editable: false }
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
			// Which field the caret is standing in. The vim layer folds the composer
			// outside INSERT — a card that looks ready to type while its keys go to
			// the page is the one thing a reader gets wrong about NORMAL — and a
			// caret blinking in that shelf would be the box making the same claim.
			// The stylesheet hides the overlay on this attribute, and the layers stay
			// independent: the caret says where it is, the vim sheet decides when a
			// caret in the composer means what it says.
			const field = target.element.matches?.(CARET_COMPOSER) === true ? 'composer' : 'field'
			if (overlay.dataset.field !== field) overlay.dataset.field = field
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

		/* -------------------------------------------------------- the next prompts */

		/**
		 * Three things to say next, on a tab at the composer's own edge.
		 *
		 * A turn ends and the composer is empty. That is the moment the reader is
		 * deciding what to ask for, and the deciding is the expensive part — more
		 * expensive than the typing, which the completion already helps with once
		 * there is a draft to continue. So when a turn that was out in this Session
		 * stops being out, the host is asked for three things the reader could send,
		 * and the answer is drawn as a tab sitting on the composer card's top edge,
		 * directly above the first character of the draft it would become. A Session
		 * the page did not watch run — a reload, a fork, one opened from the sidebar
		 * after its turn ended — is asked about on first sight instead, because the
		 * transition this feature listens for happened before the seat existed. It is
		 * one ask per Session per page, and the host answers nothing when the log's
		 * last word is the user's rather than the assistant's.
		 *
		 * Tab opens it. The panel that unfolds is the same three as three rows, each
		 * with the move it makes and the message itself, and the reader picks one by
		 * pointer, by arrow and Enter, or by the row's own digit. What a pick does is
		 * put the message in the draft through the shell's own insertion and nothing
		 * else: it is never sent. A message a model wrote is a message the reader
		 * should get to read once more before it leaves, and the one key that sends
		 * belongs to the shell.
		 *
		 * The tab is only ever drawn over an empty draft, which is what keeps it out
		 * of the completion's way: the ghost is a continuation of what is written, and
		 * this is a question about what to write. The two are the same key's business
		 * at different moments, and neither ever has something to offer at the other's.
		 */

		/** Presentation hooks for the tab and the panel; see the stylesheet. */
		const NEXT_CLASS = 'dsh-purifier-next'

		/** Where the three are asked for. Same fence as the completion's route. */
		const NEXT_ROUTE = '/purifier/next'

		/**
		 * The composer's editable, read through the completion's own pair rather than
		 * again here: there is one field, and one definition of where it is and
		 * whether it holds the caret. See the completion above.
		 */
		const NEXT_INPUT = COMPLETE_INPUT

		/**
		 * How long the composer waits after a turn ends — or after it first sees a
		 * Session whose turn is already over — before asking. The running flag drops
		 * before the transcript it belongs to is committed, so a question asked on the
		 * same tick races the write it is about; this is the small patience that loses
		 * the race rarely enough that the retry below stays rare.
		 */
		const NEXT_SETTLE_MS = 400

		/** How long the one retry waits, when the log said the turn was not over yet. */
		const NEXT_RETRY_MS = 1400

		/**
		 * How many times one turn's ending may be asked about: the ask, and the one
		 * retry. A third would be a button the reader did not press.
		 */
		const NEXT_ASKS = 2

		/** How many Sessions' answers are kept, so a Session switched back to has its tab. */
		const NEXT_KEEP = 16

		/**
		 * What each Session's tab has to draw, by Session id.
		 *
		 * It lives outside the render because it outlives the seat: the answer belongs
		 * to the turn that ended, not to the element showing it, so a reader who
		 * switches to another Session and back finds the tab they left. It is bounded
		 * because a page open all week visits a lot of Sessions, and the oldest answer
		 * is the one nobody is coming back for.
		 */
		const NEXT_HELD = new Map()

		/** Every mounted seat, so an answer that lands wakes the one waiting for it. */
		const NEXT_SEATS = new Set()

		/** The two lines this feature writes, in the language the shell is read in. */
		function nextCopy(language) {
			return language === 'zh'
				? {
						label: '下一步',
						asking: '正在想下一步…',
						move: '移动',
						take: '填入',
						close: '关闭',
						again: '换一批',
						list: '接着可以这样说',
						open: '展开三条下一步建议',
						kinds: { carry: '继续', check: '核对', open: '补完' },
					}
				: {
						label: 'Next steps',
						asking: 'Thinking of what comes next…',
						move: 'move',
						take: 'insert',
						close: 'close',
						again: 'More',
						list: 'What you could say next',
						open: 'Show three suggested next messages',
						kinds: { carry: 'Continue', check: 'Check', open: 'Follow up' },
					}
		}

		/**
		 * The kinds the host answers with, which are the three directions this
		 * feature is a choice between: carry the work on, check it, open what was
		 * left unfinished. They are drawn rather than inferred from the order, so an
		 * answer that only names them for two of the three shows a chip on two.
		 * Anything the host sends that is not one of these is not drawn.
		 */
		const NEXT_KINDS = new Set(['carry', 'check', 'open'])

		/** Whether the tab is drawn at all. */
		function nextOn() {
			return TUNING.nextEnabled === 1
		}

		/**
		 * One Session's held answer, made on first sight.
		 *
		 * Everything that has to outlive a render lives here rather than in a ref:
		 * the answer, the wait, and the handful of values the document listeners read
		 * — what is open, which row is picked, the draft, the shell's actions and the
		 * node they are drawn in. A listener is installed once and answers keys for as
		 * long as the seat is up, so what it reads has to be current at the key rather
		 * than at the render that installed it, and a record keyed by Session is the
		 * one place both ends can reach. Three flags belong to the record rather than to a
		 * turn: `opened` is the one look this page takes at a Session on first sight, so
		 * opening it again asks nothing more; `retry` is whether an `unfinished` answer is
		 * worth waiting out — a turn's ending is, an opened Session is not; and `quiet`
		 * keeps an open ask from drawing a thinking tab over a conversation it may have
		 * nothing to say about.
		 * @param sessionId - the Session the composer is in.
		 * @param running - whether a turn was out when the record was made; the flag
		 * every later read is compared against, so a turn that ends is a transition
		 * rather than a state.
		 * @returns the record every read and write of this Session's tab goes through.
		 */
		function nextHeld(sessionId, running = false) {
			let held = NEXT_HELD.get(sessionId)
			if (held === undefined) {
				held = {
					state: 'idle', prompts: [], avoid: [], asks: 0, timer: 0, call: null, retry: true, quiet: false,
					opened: false, running, box: null, open: false, sel: 0, draft: '', actions: null, setOpen: null, setSel: null,
				}
				NEXT_HELD.set(sessionId, held)
				while (NEXT_HELD.size > NEXT_KEEP) NEXT_HELD.delete(NEXT_HELD.keys().next().value)
			}
			return held
		}

		/**
		 * Tell every seat showing this Session that its answer moved. A seat reads the
		 * held record at render, so this is the whole of how a fetch that lands becomes
		 * a tab on screen.
		 * @param sessionId - the Session whose answer changed.
		 */
		function nextWake(sessionId) {
			for (const seat of NEXT_SEATS) {
				if (seat.alive && seat.sessionId === sessionId) seat.wake((count) => count + 1)
			}
		}

		/** Drop the wait, and the request the wait became. */
		function nextCancel(held) {
			if (held.timer !== 0) {
				window.clearTimeout(held.timer)
				held.timer = 0
			}
			const call = held.call
			held.call = null
			if (call !== null) call.abort()
		}

		/**
		 * The answer as the tab and the panel draw it: at most three, each with a
		 * message in it, no two the same, and the kind of move it makes when the
		 * host named one of the three this draws chips for. Everything else the host
		 * may have sent is dropped here rather than drawn and guarded at every use.
		 * @param answer - the route's JSON answer, or null when there was none.
		 * @returns the prompts, in the order they were offered.
		 */
		function nextKept(answer) {
			const list = Array.isArray(answer?.prompts) ? answer.prompts : []
			const kept = []
			for (const one of list) {
				if (one === null || typeof one !== 'object') continue
				const text = typeof one.text === 'string' ? one.text.trim() : ''
				if (text === '') continue
				if (kept.some((held) => held.text === text)) continue
				const kind = typeof one.kind === 'string' && NEXT_KINDS.has(one.kind) ? one.kind : ''
				kept.push({ kind, title: typeof one.title === 'string' ? one.title.trim() : '', text })
				if (kept.length === 3) break
			}
			return kept
		}

		/**
		 * Ask the host for three things to say next, and hand them to the tab.
		 *
		 * Every gate is read at the answer rather than trusted from the schedule: a
		 * request takes seconds, which is also seconds in which the reader can send
		 * something, and a tab drawn for a turn that has been superseded is worse than
		 * no tab — it would be answering a question nobody asked any more.
		 * @param sessionId - the Session the composer is in.
		 * @param held - that Session's held record.
		 */
		async function nextAsk(sessionId, held) {
			held.timer = 0
			if (!nextOn()) return
			held.asks += 1
			// A quiet ask is the one made on first sight of a Session. There is no turn
			// the reader just watched end, and a tab saying "thinking" over a
			// conversation that may have nothing to say is a thing that appears and
			// goes; this ask draws when it has something to draw, and not before.
			if (!held.quiet) {
				held.state = 'asking'
				nextWake(sessionId)
			}
			const call = new AbortController()
			held.call = call
			let answer = null
			try {
				const response = await window.fetch(NEXT_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ session: sessionId, language: FORM_LANGUAGE, avoid: held.avoid }),
					signal: call.signal,
				})
				if (response.ok) answer = await response.json()
			} catch {
				// Aborted, offline, refused, or a body that is not JSON. Three
				// suggestions that do not arrive are the ordinary case — nothing is
				// waiting on this — so the only thing to do is draw no tab.
				answer = null
			}
			// Superseded while it was out: a newer ask owns the record now, and this
			// answer describes a turn that is already two turns old.
			if (held.call !== call) return
			held.call = null
			if (call.signal.aborted) return
			const prompts = nextKept(answer)
			if (prompts.length === 0) {
				// `unfinished` is the one reason worth asking again, and only when the
				// ask came from a turn that had just ended: the log had not yet
				// committed the answer the reader just watched arrive, so the question
				// was asked of a turn that is not over. An ask made because a Session
				// was opened is not raced that way — the log is already written — so a
				// user's last word there is the answer, not a wait.
				if (answer?.reason === 'unfinished' && held.retry && held.asks < NEXT_ASKS) {
					// Still the truth while it waits: the tab keeps its thinking face
					// rather than going out and coming back, which would read as a
					// failure and a second try rather than as one slow answer.
					held.timer = window.setTimeout(() => { void nextAsk(sessionId, held) }, NEXT_RETRY_MS)
					return
				}
				held.state = 'idle'
				nextWake(sessionId)
				return
			}
			held.state = 'ready'
			held.prompts = prompts
			// What was offered is what the next ask must not offer again, so the one
			// control the panel carries — ask for three others — has something to say.
			held.avoid = prompts.map((one) => one.text)
			nextWake(sessionId)
		}

		/**
		 * A turn has ended, or a Session has been opened after one: wait out the
		 * settle, then ask.
		 * @param sessionId - the Session the composer is in.
		 * @param held - that Session's held record.
		 * @param retry - whether an `unfinished` answer is worth asking about again.
		 * A turn that has just ended can be racing the log's write; a Session opened
		 * after the fact cannot, so its ask is answered once and no more.
		 * @param quiet - whether the ask draws its thinking tab. An opened Session does
		 * not: there is no turn the reader just watched end, and the ask may have
		 * nothing at all to say.
		 */
		function nextSchedule(sessionId, held, retry = true, quiet = false) {
			nextCancel(held)
			held.asks = 0
			held.retry = retry
			held.quiet = quiet
			held.timer = window.setTimeout(() => { void nextAsk(sessionId, held) }, Math.max(0, NEXT_SETTLE_MS))
		}

		/**
		 * A turn has started: the answer the tab is holding was about the work as it
		 * stood before it, so it goes — and so does the ask still out for it, because
		 * nobody is waiting for it any more.
		 * @param sessionId - the Session the composer is in.
		 * @param held - that Session's held record.
		 */
		function nextReset(sessionId, held) {
			nextCancel(held)
			held.asks = 0
			held.avoid = []
			if (held.state === 'idle' && held.prompts.length === 0) return
			held.state = 'idle'
			held.prompts = []
			nextWake(sessionId)
		}

		/**
		 * Ask again, for three others. The avoid list is what makes it that rather
		 * than the same three: the host is told what has already been offered.
		 * @param sessionId - the Session the composer is in.
		 * @param held - that Session's held record.
		 */
		function nextAgain(sessionId, held) {
			nextCancel(held)
			held.asks = 1
			held.retry = true
			held.quiet = false
			void nextAsk(sessionId, held)
		}

		/**
		 * Open the panel and put it away.
		 *
		 * Both write the record before the render: a listener reads the record at the
		 * key, and a key that arrives in the same tick as the one that opened the panel
		 * — Tab then Enter, the way the pair is actually pressed — has to see the panel
		 * already open rather than wait a render to be told.
		 * @param held - the Session's record.
		 */
		function nextOpen(held) {
			held.open = true
			if (typeof held.setOpen === 'function') held.setOpen(true)
		}

		/**
		 * Put the panel away. The pick is left where it was, so a panel opened again
		 * opens on the row the reader was last looking at.
		 * @param held - the Session's record.
		 */
		function nextClose(held) {
			held.open = false
			if (typeof held.setOpen === 'function') held.setOpen(false)
		}

		/**
		 * Move the pick to one row.
		 * @param held - the Session's record.
		 * @param index - the row to pick, already wrapped into range.
		 */
		function nextPick(held, index) {
			held.sel = index
			if (typeof held.setSel === 'function') held.setSel(index)
		}

		/**
		 * Put one of the three in the draft, through the shell's own asynchronous
		 * insertion — the same call the completion takes, for the same reasons: the
		 * shell decides whether the draft still holds the span the text was drawn for,
		 * whether the editor is locked, and how the write joins the undo history.
		 *
		 * Nothing is sent. The reader has the message in front of them, in the field
		 * they type in, with the caret after it: the send is theirs, as it is for
		 * anything else in that field.
		 * @param held - the Session's record: what is open, and the shell's actions.
		 * @param prompt - the one taken, or undefined when the row is not there.
		 */
		function nextTake(held, prompt) {
			nextClose(held)
			const actions = held.actions
			if (actions === null || prompt === undefined) return
			if (typeof actions.captureInsertion !== 'function' || typeof actions.insertText !== 'function') return
			actions.insertText(prompt.text, actions.captureInsertion())
		}

		/**
		 * Watch the document while the seat is mounted: the one key that opens the
		 * panel, and every key that walks it.
		 *
		 * The listener sits on the window in the capture phase, ahead of the composer's
		 * own keymap — that keymap is Lexical commands dispatched from a listener on
		 * the editable, so a capture-phase listener above the editable is what gets to
		 * answer Tab first. It claims Tab only while it has something to open, and only
		 * over an empty draft: with a draft in the field, or a completion ghost on the
		 * line, Tab is the shell's and the completion's, and this lets it pass.
		 *
		 * It runs after the completion's own listener, which is mounted first — this
		 * seat's `order` is the larger — and that is what `defaultPrevented` is read
		 * for: a key another listener has already answered is not this one's to answer
		 * again. The one case it exists for is Tab taken by a ghost in the same tick,
		 * where the draft this seat read is one keystroke out of date.
		 * @param sessionId - the Session the seat was mounted for.
		 * @returns the disposer removing every listener.
		 */
		function nextWatch(sessionId) {
			const onKeyDown = (event) => {
				if (event.isTrusted === false) return
				// A key another listener has already answered is not this one's to answer
				// again, and that is the whole rule: the completion taking a ghost with
				// Tab, the vim layer taking it for a stop in NORMAL, or the shell taking
				// Escape. This listener is installed after those, which is what makes the
				// flag worth reading and the order worth relying on.
				if (event.defaultPrevented) return
				// Read at the key rather than closed over at the install: the record is
				// what the render writes the draft and the open flag into, and a listener
				// holding a copy of those would answer the key before last.
				const held = nextHeld(sessionId)
				if (held.open) {
					// The panel is open: the three are the only thing on screen that is
					// being chosen between, so the keys that walk them are claimed. Every
					// other key passes through — typing closes the panel by emptying the
					// draft's emptiness, which is a state this does not have to police.
					if (held.state !== 'ready' || held.prompts.length === 0) return
					const count = held.prompts.length
					const take = (index) => {
						event.preventDefault()
						event.stopPropagation()
						nextTake(held, held.prompts[index])
					}
					if (event.code === 'Escape') {
						event.preventDefault()
						event.stopPropagation()
						nextClose(held)
						return
					}
					if (event.code === 'Tab' || event.code === 'ArrowDown' || event.code === 'ArrowUp') {
						event.preventDefault()
						event.stopPropagation()
						const step = event.code === 'ArrowUp' || (event.code === 'Tab' && event.shiftKey) ? count - 1 : 1
						nextPick(held, (held.sel + step) % count)
						return
					}
					if (event.code === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
						take(held.sel)
						return
					}
					const digit = /^Digit([1-9])$/.exec(event.code)
					if (digit !== null && Number(digit[1]) <= count) take(Number(digit[1]) - 1)
					return
				}
				if (event.code !== 'Tab' || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return
				if (held.state !== 'ready' || held.prompts.length === 0) return
				// A ghost on the line keeps Tab: it is mid-sentence, and this is not.
				if (complete.text !== '') return
				if (held.draft.trim() !== '') return
				const editable = completeEditable()
				if (editable === null || !completeFocused(editable)) return
				event.preventDefault()
				event.stopPropagation()
				nextPick(held, 0)
				nextOpen(held)
			}
			// A focus that has left the card closes the panel, because a menu standing
			// over a field nobody is in is a menu the next key would walk instead of the
			// page's. A focus the seat cannot place — a node it does not have, a target
			// the page never named — is left alone: closing on a guess would take the
			// panel away under a pointer that never left it.
			const onFocusOut = (event) => {
				const held = nextHeld(sessionId)
				if (!held.open) return
				const node = held.box
				const to = event.relatedTarget
				if (node === null || node === undefined || typeof node.contains !== 'function') return
				if (to !== null && to !== undefined && node.contains(to)) return
				const card = typeof node.closest === 'function' ? node.closest('[data-composer-card]') : null
				if (card !== null && to !== null && to !== undefined && card.contains(to)) return
				nextClose(held)
			}
			window.addEventListener('keydown', onKeyDown, true)
			document.addEventListener('focusout', onFocusOut)
			return () => {
				window.removeEventListener('keydown', onKeyDown, true)
				document.removeEventListener('focusout', onFocusOut)
			}
		}

		/**
		 * The tab's seat: the shell's floating-entry slot, which renders inside the
		 * composer card above the field.
		 *
		 * It reads the turn from the shell's own session snapshot — `running` — rather
		 * than subscribing to the Session list the way the run edge does: the seat is
		 * session-scoped, so the flag is already published to it, and the transition
		 * that matters is this Session's own. The answer it draws is read from the
		 * module's held record, which is what lets a fetch that lands while the reader
		 * is elsewhere still be there when they come back. A seat that mounts on a
		 * Session whose turn has already ended has no transition to read, so its first
		 * sight of the record is what asks — see the effect below.
		 * @param props - the slot's session share: the Session id, the input and session
		 * hooks, and the shell's input actions.
		 * @returns the tab and its panel, or null when there is nothing to draw.
		 */
		function NextSeat(props) {
			const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : null
			const useInput = typeof props?.useInput === 'function' ? props.useInput : nextNoHook
			const useSession = typeof props?.useSession === 'function' ? props.useSession : nextNoHook
			const draft = useInput((state) => state.draft) ?? ''
			const phase = useInput((state) => state.phase) ?? 'inert'
			const running = useSession((state) => state.running) === true
			const box = useRef(null)
			const [, wake] = useState(0)
			const [open, setOpen] = useState(false)
			const [sel, setSel] = useState(0)
			// The record is the seat's outside-the-render half: the answer, the wait,
			// and what the document listeners read. It is made once per Session — with
			// the turn's own flag, so a turn that ends is a transition and a seat that
			// mounted mid-turn is not one — and republished from this render below.
			const held = sessionId === null ? null : nextHeld(sessionId, running)

			if (held !== null) {
				held.draft = draft
				held.sel = sel
				held.open = open
				held.actions = props?.inputActions ?? null
				held.setOpen = setOpen
				held.setSel = setSel
			}

			const ready = held !== null && held.state === 'ready' && held.prompts.length > 0
			const asking = held !== null && held.state === 'asking'
			// The one shape the tab is drawn in: the switch is on, a turn is not out,
			// the composer's line is the plain one, and the draft is empty — a tab over
			// a draft would be offering to replace what the reader is already writing.
			const drawn = nextOn() && sessionId !== null && !running && phase === 'plain' && draft.trim() === '' && (ready || asking)

			useEffect(() => {
				if (typeof window === 'undefined') return () => {}
				const seat = { sessionId, wake, alive: true }
				NEXT_SEATS.add(seat)
				return () => {
					seat.alive = false
					NEXT_SEATS.delete(seat)
				}
			}, [sessionId])

			useEffect(() => {
				if (sessionId === null || held === null) return
				const before = held.running
				held.running = running
				// The first sight of a Session in this page is the composer that was
				// already standing when the page got here — a reload, a fork, a Session
				// opened from the sidebar. The turn it belongs to may have ended before
				// this seat existed, so the transition below never fires; ask once, and
				// let the host read the log and answer nothing when the last word is the
				// user's. A Session the page watched run has its flag already true, and
				// the transition is what asks for it.
				if (!held.opened) {
					held.opened = true
					if (nextOn() && !running && held.state === 'idle' && held.prompts.length === 0) nextSchedule(sessionId, held, false, true)
				}
				if (running) {
					// A turn that started makes the answer stale. A seat that mounted
					// mid-turn has nothing to make stale: the record was made with the
					// flag already true, so there is no transition to read.
					if (before !== true) nextReset(sessionId, held)
					return
				}
				if (before === true) nextSchedule(sessionId, held)
			}, [running, sessionId])

			// A tab is drawn over an empty draft and withdrawn when the draft is no
			// longer empty, so the panel goes with it: a panel open above a draft the
			// reader has started typing is a menu over the thing it is offering to say.
			useEffect(() => {
				if (!open || drawn) return
				if (held !== null) held.open = false
				setOpen(false)
			}, [open, drawn])

			useEffect(() => {
				if (sessionId === null || typeof window === 'undefined') return () => {}
				const record = nextHeld(sessionId)
				record.box = box.current
				const stop = nextWatch(sessionId)
				return () => {
					stop()
					record.box = null
				}
			}, [sessionId])

			// The tab lands on the composer's text column rather than on a number this
			// sheet would have to guess: the field's own left edge plus its own padding
			// is where the first character of a draft stands, and the tab is drawn
			// directly above that character.
			useEffect(() => {
				const node = box.current
				if (node === null || node === undefined || typeof window === 'undefined') return () => {}
				const card = typeof node.closest === 'function' ? node.closest('[data-composer-card]') : null
				if (card === null) return () => {}
				const measure = () => {
					const editable = card.querySelector(NEXT_INPUT)
					if (editable === null) return
					const style = window.getComputedStyle(editable)
					const inset = editable.getBoundingClientRect().left + (parseFloat(style.paddingLeft) || 0) - card.getBoundingClientRect().left
					node.style.setProperty('--dsh-purifier-next-inset', `${Math.max(0, Math.round(inset))}px`)
				}
				measure()
				window.addEventListener('resize', measure)
				return () => window.removeEventListener('resize', measure)
			}, [])

			if (!drawn) return null

			const copy = nextCopy(FORM_LANGUAGE)
			const prompts = ready ? held.prompts : []
			const at = Math.min(sel, Math.max(0, prompts.length - 1))
			const panelOpen = ready && open
			return jsxs('div', {
				ref: box,
				className: NEXT_CLASS,
				'data-open': panelOpen ? 'true' : 'false',
				'data-state': asking ? 'asking' : 'ready',
				children: [
					jsxs('div', {
						key: 'panel',
						className: `${NEXT_CLASS}-panel`,
						role: 'listbox',
						'aria-label': copy.list,
						'aria-hidden': panelOpen ? 'false' : 'true',
						children: [
							jsx('div', {
								key: 'rows',
								className: `${NEXT_CLASS}-rows`,
								children: prompts.map((prompt, index) => jsxs('div', {
									key: `row${index}`,
									className: `${NEXT_CLASS}-row`,
									role: 'option',
									'aria-selected': index === at ? 'true' : 'false',
									'data-active': index === at ? 'true' : 'false',
									// Which of the three directions this row is, as the host named
									// it: the drawn chip is the reader's version, and this is the
									// same fact before translation.
									'data-kind': prompt.kind,
									// The pointer must not take the caret out of the composer on
									// its way to a row: the click is the gesture, the focus is not.
									onMouseDown: (event) => { event.preventDefault() },
									onMouseEnter: () => setSel(index),
									onClick: () => nextTake(held, prompt),
									children: [										jsxs('span', {
											key: 'body',
											className: `${NEXT_CLASS}-body`,
											children: [
												// The head: the kind of move this row is, and the model's
												// own two to four words for it. A row whose answer named no
												// kind draws the title alone — a guessed chip beside a
												// message would be this feature asserting a direction the
												// suggestion may not have.
												prompt.kind === '' && prompt.title === '' ? null : jsxs('span', {
													key: 'head',
													className: `${NEXT_CLASS}-head`,
													children: [
														prompt.kind === '' ? null : jsx('span', {
															key: 'kind',
															className: `${NEXT_CLASS}-kind`,
															children: copy.kinds[prompt.kind],
														}),
														prompt.title === '' ? null : jsx('span', {
															key: 'title',
															className: `${NEXT_CLASS}-title`,
															children: prompt.title,
														}),
													],
												}),
												jsx('span', { key: 'text', className: `${NEXT_CLASS}-text`, children: prompt.text }),
											],
										}),
										jsx('span', { key: 'index', className: `${NEXT_CLASS}-index`, children: String(index + 1) }),
									],
								})),
							}),
							jsxs('div', {
								key: 'foot',
								className: `${NEXT_CLASS}-foot`,
								children: [
									jsxs('span', {
										key: 'hints',
										className: `${NEXT_CLASS}-hints`,
										children: [
											jsx('span', { key: 'keys', className: `${NEXT_CLASS}-kbd`, children: '↑↓' }),
											jsx('span', { key: 'move', children: copy.move }),
											jsx('span', { key: 'enter', className: `${NEXT_CLASS}-kbd`, children: '↵' }),
											jsx('span', { key: 'take', children: copy.take }),
											jsx('span', { key: 'esc', className: `${NEXT_CLASS}-kbd`, children: 'esc' }),
											jsx('span', { key: 'close', children: copy.close }),
										],
									}),
									jsx('button', {
										key: 'again',
										type: 'button',
										className: `${NEXT_CLASS}-again`,
										onMouseDown: (event) => { event.preventDefault() },
										onClick: () => nextAgain(sessionId, held),
										children: copy.again,
									}),
								],
							}),
						],
					}),
					jsxs('button', {
						key: 'tab',
						type: 'button',
						className: `${NEXT_CLASS}-tab`,
						'data-busy': asking ? 'true' : 'false',
						'aria-haspopup': 'listbox',
						'aria-expanded': panelOpen ? 'true' : 'false',
						'aria-label': copy.open,
						title: copy.open,
						onMouseDown: (event) => { event.preventDefault() },
						onClick: () => {
							if (!ready) return
							nextPick(held, 0)
							if (open) nextClose(held)
							else nextOpen(held)
						},
						children: [
							asking ? null : jsx('span', { key: 'key', className: `${NEXT_CLASS}-key`, children: panelOpen ? 'Esc' : 'Tab' }),
							jsx('span', { key: 'label', className: `${NEXT_CLASS}-label`, children: asking ? copy.asking : copy.label }),
							asking ? jsx('span', { key: 'light', className: `${NEXT_CLASS}-light`, 'aria-hidden': 'true' }) : null,
						],
					}),
				],
			})
		}

		/**
		 * The hook a seat reads through when a host published none: it answers
		 * undefined and never changes, so a shell that mounts this seat with a partial
		 * share draws nothing rather than throwing on a missing hook. It is a real hook
		 * — the count has to stay the same across every render of the seat — which is
		 * why it is one and not a plain function.
		 * @returns undefined, always.
		 */
		function nextNoHook() {
			const [held] = useState(undefined)
			return held
		}

		/**
		 * Follow what wakes the seat: the settings projection, which turns the tab on
		 * and off and is read at render.
		 * @param ctx - client root context.
		 * @returns the disposer dropping every seat and every wait.
		 */
		function installNext(ctx) {
			if (typeof window === 'undefined') return () => {}
			watchTuning(ctx, () => {
				for (const seat of NEXT_SEATS) if (seat.alive) seat.wake((count) => count + 1)
			})
			return () => {
				for (const seat of NEXT_SEATS) seat.alive = false
				NEXT_SEATS.clear()
				for (const held of NEXT_HELD.values()) nextCancel(held)
			}
		}

		/**
		 * The tab claims the composer card's floating-entry slot — the box the shell
		 * renders inside the card and above the field — because what it is is part of
		 * the card rather than an item of the row: it is drawn on the card's own top
		 * edge, above the character the draft would start at, and it takes no room from
		 * the field. Its `order` puts it after the completion's seat, which is what
		 * makes that seat's Tab run first and this one read `defaultPrevented`.
		 */
		feature({
			id: 'next',
			effects: [{ label: 'purifier: next prompts', build: installNext }],
			slots: [{
				name: 'conversation.input.overlay',
				options: { name: 'conversation.input.overlay', id: 'purifier-next', order: 15 },
				occupant: NextSeat,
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

		/**
		 * The resource protocol a side conversation is addressed by, and the shape
		 * of one address: the child Session in the path, the Session it was cut
		 * from in the query.
		 *
		 * The address is how the conversation survives everything the page does to
		 * it. A tab record keeps its `contentId` — the address it was opened at —
		 * across a reload and a main-Session switch, while the navigation
		 * parameters a page type would carry do not survive either; so the child is
		 * named in the address, the shell's own resource model holds the reference
		 * that address resolves to, and the pane has a conversation to draw the
		 * moment it is restored. This is the shape `ui-subagent` addresses its own
		 * embedded conversations with, for the same two reasons.
		 */
		const SIDE_PROTOCOL = 'purifierside'
		const SIDE_ADDRESS = `dsh-resource://${SIDE_PROTOCOL}/session/`

		/**
		 * This bundle's page type in the right column: the id is the identity the
		 * tab system keys the body by — the shell's own ids are package names — and
		 * the kind is what `openResource` names and what the close handler is
		 * registered against.
		 */
		const SIDE_TYPE = 'dsh-purifier/side'
		const SIDE_KIND = 'purifier-side'

		/**
		 * The slot the pane's body declares for the conversation it shows. The
		 * child Session is bound by a provider around that slot, and a slot
		 * occupant is where the framework hands the *bound* Session's own standard
		 * props — the conversation factory among them — so this seat is what turns
		 * "a reference" into "a conversation": the same two-step `ui-subagent`
		 * uses, with a name no other bundle declares.
		 */
		const SIDE_SLOT = 'purifier.side.conversation'

		/**
		 * How long a refusal or a failure stays on the line, in milliseconds. Long
		 * enough to read, short enough that the line goes back to saying what it
		 * was saying — and it always goes: nothing here waits for a click.
		 */
		const SIDE_NOTE_MS = 8000

		/**
		 * The side conversation, as one record. It is not a model of the shell: the
		 * child Session, the Session it was cut from and the name that Session is
		 * read under are the whole of what this half remembers, and every one of
		 * them is a fact about a fork that is now an ordinary Session in the list.
		 */
		const side = {
			/** The Session the open side conversation was cut from, or null. */
			parent: null,
			/** The open side Session itself, or null when none is open. */
			child: null,
			/** The parent's own name, as the pane's tab reads it back. */
			name: '',
			/** A refusal or a failure, and the Session it was said in. */
			note: '',
			noteFor: null,
			/** The timer that takes the note away; 0 when none is waiting. */
			timer: 0,
			/** Whether a start is in flight, so one gesture starts one Session. */
			busy: false,
			/** The shell's services, while it provides them. */
			sessions: null,
			workspace: null,
		}

		/**
		 * The right column, as the side conversation needs it: the slot registry the
		 * pane's two seats are claimed through, the resource model the conversation
		 * is addressed by, the tab-type registry the pane dispatches the type with,
		 * and the navigation face that opens and closes it. All four arrive
		 * together and are answered for together, because a shell that has one of
		 * them and not the others has no column to open a side conversation in.
		 */
		const sidePane = {
			services: null,
			/** The disposer taking back every registration the pane stands on. */
			standing: null,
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

		/**
		 * The address one side conversation is opened at, and read back from.
		 * @param child - the side Session.
		 * @param parent - the Session it was cut from, or null.
		 * @returns the resource address.
		 */
		function sideAddress(child, parent) {
			const query = typeof parent === 'string' && parent !== '' ? `?parent=${encodeURIComponent(parent)}` : ''
			return `${SIDE_ADDRESS}${encodeURIComponent(child)}${query}`
		}

		/**
		 * One address, as this feature reads it, or null when it is another address
		 * or a malformed one. The query is optional: an address restored from a
		 * layout the parent was never recorded in still names its child, and the
		 * tab's title falls back to the second person rather than failing.
		 * @param address - a possible side-conversation address.
		 * @returns the child and the parent, or null.
		 */
		function sideAddressParse(address) {
			let url
			try {
				url = new URL(address)
			} catch {
				return null
			}
			if (url.protocol !== 'dsh-resource:' || url.hostname.toLowerCase() !== SIDE_PROTOCOL) return null
			const parts = url.pathname.split('/').filter(Boolean)
			if (parts.length !== 2 || parts[0] !== 'session') return null
			try {
				const child = decodeURIComponent(parts[1])
				const parent = url.searchParams.get('parent')
				return { child, parent: parent === null || parent === '' ? null : parent }
			} catch {
				return null
			}
		}

		/**
		 * The name a Session is read under: the shell's own label for it, which is
		 * the durable title, the project directory, or the id. The pane says where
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
		 * What the tab is called: the fork is named after the thread it was cut
		 * from, which is the one thing a reader needs to know about it. The title is
		 * captured by the tab system when the tab opens, so the name is read once,
		 * there, rather than kept in step afterwards.
		 * @param address - the open address.
		 * @returns the title.
		 */
		function sideTitle(address) {
			const parsed = sideAddressParse(address)
			if (parsed === null || parsed.parent === null) return 'Side conversation'
			const name = sideName(parsed.parent)
			return name === '' ? 'Side conversation' : `Side from ${name}`
		}

		/**
		 * What the line says right now: the refusal or failure standing against the
		 * Session reading it, and nothing at all otherwise. The side conversation
		 * itself is not announced here any more — it is a tab in the right column
		 * with its own chip and its own close control, and the line's whole job is
		 * to say the things that did not happen.
		 * @param sessionId - the Session the seat reading it belongs to.
		 * @returns the line.
		 */
		function sideLine(sessionId) {
			if (side.note === '') return ''
			if (side.noteFor !== null && sessionId !== undefined && side.noteFor !== sessionId) return ''
			return side.note
		}

		/** Draw the line wherever it is being read: the shell's dock, or the corner. */
		function sideDraw() {
			for (const seat of sideSeats) seat.set(sideLine(seat.sessionId))
			const node = sideFallback.node
			if (node !== null) {
				const held = sideSeats.size > 0
				node.textContent = held ? '' : sideLine(side.noteFor ?? undefined)
			}
		}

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
		 * Why the pane did not take the conversation. The column's own refusals are
		 * the write paths': a frame with no adopted surface for the Session on
		 * screen, or a tab type the column never registered.
		 * @param error - what the open threw.
		 * @returns the line to say.
		 */
		function sidePaneReason(error) {
			const message = error instanceof Error ? error.message : String(error)
			return `The side conversation could not be opened beside this one: ${message}`
		}

		/**
		 * The side tab standing in the column for one Session, or null. The layout is
		 * the authority — it outlives a reload, and this half does not — so the
		 * question "is one already open?" is asked of the column rather than of the
		 * record above.
		 * @param right - the column's navigation face, or null.
		 * @param sessionId - the Session whose column is asked.
		 * @returns the standing tab, or null.
		 */
		function sideStandingTab(right, sessionId) {
			const open = right?.openTabs?.getSnapshot?.()
			if (!Array.isArray(open)) return null
			for (const tab of open) {
				if (tab?.kind !== SIDE_KIND) continue
				if (typeof sessionId === 'string' && tab.sessionId !== sessionId) continue
				if (typeof tab.contentId !== 'string' || tab.contentId === '') continue
				return tab
			}
			return null
		}

		/**
		 * Wait until a resource stream is no longer wanted. A stream that has already
		 * been aborted resolves at once, so a provider that is opened and released in
		 * the same tick still ends.
		 * @param signal - the stream's abort signal, when the shell hands one.
		 * @returns a promise that settles with the signal.
		 */
		function sideUntilAborted(signal) {
			if (signal === undefined || signal === null || signal.aborted === true) return Promise.resolve()
			return new Promise((resolve) => {
				signal.addEventListener('abort', () => { resolve() }, { once: true })
			})
		}

		/**
		 * The resource a side conversation is read through: one address in, the child
		 * Session's retained reference out, held for exactly as long as the pane
		 * holds the address.
		 *
		 * The reference is the shell's own — `retain` is what the column's shipped
		 * chat tab borrows a Session with — and it is released when the tab record
		 * goes away or the plugin unloads, which is what the abort signal marks. The
		 * Session itself is untouched by any of it: a fork is durable, and letting go
		 * of a reference is not closing a conversation.
		 * @param sessions - the shell's Session service.
		 * @returns the protocol's provider.
		 */
		function sideResource(sessions) {
			return {
				protocol: SIDE_PROTOCOL,
				async *open(address, context) {
					const parsed = sideAddressParse(address)
					if (parsed === null) throw new Error(`purifier: not a side conversation address: ${address}`)
					const signal = context?.signal
					if (signal?.aborted === true) return
					const reference = sessions.retain(parsed.child, { source: 'purifierSide', signal })
					try {
						yield { ok: true, value: { address, parent: parsed.parent, reference } }
						await sideUntilAborted(signal)
					} finally {
						reference.release()
					}
				},
			}
		}

		/**
		 * The pane's body: the conversation behind the tab's own address, in the tab.
		 *
		 * The address is read from the tab record rather than remembered here,
		 * because the record is what survives a reload: a restored tab re-opens the
		 * same resource, the provider retains the same child Session again, and the
		 * pane draws the conversation it was showing. Everything below the provider
		 * belongs to the child — its transcript, its composer, its running turn —
		 * and nothing about the Session on screen changes to show it.
		 *
		 * The five shares this component reads are the framework's, handed to every
		 * occupant: a shell that provides fewer of them has no conversation to draw
		 * here, and says so by drawing nothing. The two reads are hooks, so the
		 * refusal above them is a property of the registration rather than of a
		 * render — the shell hands the same shares to every render of one seat.
		 * @param props - the tab body's own share, plus the framework's.
		 * @returns the bound conversation, or nothing.
		 */
		function SideTabBody(props) {
			const useTabInfo = props?.useTabInfo
			const useResource = props?.useResource
			const SessionProvider = props?.SessionProvider
			const renderSlot = props?.renderSlot
			if (typeof useTabInfo !== 'function' || typeof useResource !== 'function'
				|| typeof SessionProvider !== 'function' || typeof renderSlot !== 'function') return null
			const info = useTabInfo()
			const address = info?.tab?.contentId
			const resource = useResource(typeof address === 'string' ? address : '')
			const reference = resource?.value?.reference
			if (reference === undefined || reference === null) return sidePaneHeld(resource)
			return jsx(SessionProvider, { session: reference, children: renderSlot(SIDE_SLOT, {}) })
		}

		/**
		 * What a pane shows while its conversation is not there to draw: nothing at
		 * all while the reference is on its way, and the resource's own words when
		 * the stream reported a failure. A tab that is still loading is a tab that is
		 * about to be a conversation, and a spinner of this bundle's own would be a
		 * second surface over the shell's.
		 * @param resource - the snapshot the address resolved to.
		 * @returns the notice, or null.
		 */
		function sidePaneHeld(resource) {
			if (resource?.status !== 'failed') return null
			const failure = resource.failure
			const text = typeof failure?.message === 'string' && failure.message !== ''
				? failure.message
				: 'The side conversation could not be read.'
			return jsx('div', { className: `${SIDE_CLASS}-pane`, children: text })
		}

		/**
		 * The conversation itself, in the seat under the provider — the one place the
		 * framework hands the *child's* standard props rather than the column's.
		 *
		 * The assembly is the shell's own, through the same Component Factory the
		 * main conversation's body and the shipped chat tab both render, with the two
		 * choices an embedded occurrence makes: the embedded variant, which is the
		 * shell's own name for a conversation that is not the main one, and a fixed
		 * Chat view in place of the View tabs the main occurrence draws. The phase is
		 * read off the child Session exactly as the shipped embedded occurrence reads
		 * it, because a fork opens with its parent's history already in it and must
		 * not be drawn as a blank Session while that history loads.
		 * @param props - the seat's own share, plus the framework's.
		 * @returns the conversation, or nothing.
		 */
		function SidePanel(props) {
			const useSession = props?.useSession
			const useConversation = props?.useConversation
			const useSessions = props?.useSessions
			const renderFactorySlot = props?.renderFactorySlot
			if (typeof useSession !== 'function' || typeof useConversation !== 'function'
				|| typeof useSessions !== 'function' || typeof renderFactorySlot !== 'function') return null
			const sessionId = props?.sessionId
			const session = useSession(value => value)
			const conversation = useConversation(value => value)
			const active = (conversation?.activeTargets?.size ?? 0) > 0
				|| (session?.blank !== true && session?.awaitingFirstTurn !== true)
				|| session?.running === true
			const shellPhase = active ? 'active' : session?.promptAttempted === true ? 'engaging' : 'blank'
			const summaryBlank = useSessions(state => state?.byId?.[sessionId]?.blank)
			const settling = shellPhase === 'blank' && session?.openState === 'loading' && summaryBlank !== true
			const hero = shellPhase === 'blank' && (session?.openState === 'open' || summaryBlank === true)
			const phase = settling ? 'settling' : hero ? 'hero' : 'active'
			return renderFactorySlot('conversation.content', { variant: 'embedded', phase, hero }, {
				slots: { views: SideFixedChat },
			})
		}

		/**
		 * The one local component the factory takes from this feature: Chat, fixed,
		 * because a pane beside the main conversation is not where a reader switches
		 * targets. The factory hands a local component its own props — the child
		 * declarations among them — so the view is rendered the way the factory's
		 * default would render it, at the id the shipped chat tab fixes too.
		 * @param props - the factory's local share.
		 * @returns the Chat view.
		 */
		function SideFixedChat(props) {
			return typeof props?.renderSlot === 'function' ? props.renderSlot('conversation.session', { view: 'chat' }) : null
		}

		/**
		 * The one seat the pane's body declares under itself: where the child
		 * Session's conversation is rendered. It is built rather than written in
		 * place because the declaration is keyed by a constant — a slot name no
		 * other bundle declares — and a literal here would be the only part of the
		 * registration that could drift from the name the body renders.
		 * @returns the body's child declarations.
		 */
		function sideChildren() {
			const children = {}
			children[SIDE_SLOT] = { kind: 'single', scope: 'session' }
			return children
		}

		/**
		 * Stand the pane's four registrations up, and take them all back together.
		 *
		 * The resource comes first, so an address is resolvable by the time anything
		 * can open one; the type comes second, because the title it carries is
		 * captured when a tab opens; the two seats follow, each claimed through the
		 * declaration's own lifetime — the pane seat is declared by another package
		 * and may arrive after this bundle applies, and a registration into an
		 * undeclared slot is refused; and the close handler last, which is where the
		 * fork is put away when its tab is.
		 *
		 * A column that refuses any of them — an id another bundle already holds, a
		 * protocol already served — gets no pane at all rather than half of one, and
		 * `/side` refuses in words from there.
		 * @param services - the column's faces.
		 * @returns the disposer taking the registrations back.
		 */
		function sidePaneDoor(services) {
			const standing = []
			try {
				standing.push(services.resources.register(sideResource(services.sessions)))
			} catch {
				return () => {}
			}
			try {
				standing.push(services.tabs.register({
					id: SIDE_TYPE,
					kind: SIDE_KIND,
					patterns: [`${SIDE_ADDRESS}**`],
					canOpen: address => sideAddressParse(address) !== null,
					title: address => sideTitle(address),
				}))
			} catch {
				for (const undo of standing.splice(0)) undo?.()
				return () => {}
			}
			standing.push(services.slots.inject?.('sidebar.right.pane.tab', () => services.slots.register(
				{ name: 'sidebar.right.pane.tab', key: SIDE_TYPE, children: sideChildren() },
				SideTabBody,
			)))
			standing.push(services.slots.inject?.(SIDE_SLOT, () => services.slots.register(
				{ name: SIDE_SLOT },
				SidePanel,
			)))
			standing.push(services.right?.registerCloseHandler?.(SIDE_KIND, sideClosed))
			return () => { for (const undo of standing.splice(0)) undo?.() }
		}

		/**
		 * One side tab closing: the fork behind it goes with it.
		 *
		 * A fork is durable and stands in the Session list from the moment it exists,
		 * so "discard" is the archive set, which is where the shell puts a Session the
		 * user is done with and where this one is a step further from being resumed by
		 * accident. Running work is stopped on the way out, which is what closing the
		 * tab of a side conversation mid-turn means. Nothing here waits for the
		 * archive to land: the close is the user's, and the handler's contract is to
		 * retain the cleanup, not to hold up the gesture.
		 * @param sessionId - the Session whose column held the tab.
		 * @param tab - the record being closed.
		 */
		function sideClosed(sessionId, tab) {
			const parsed = sideAddressParse(typeof tab?.contentId === 'string' ? tab.contentId : '')
			if (parsed === null) return
			if (side.child === parsed.child) sideClear()
			void sidePutAway(parsed.child)
		}

		/**
		 * Put one side Session away: retract the declaration, then archive it. A fork
		 * is durable — the Host keeps every Session it has ever made — so "discard"
		 * is the archive set, where this one is a step further from being resumed by
		 * accident. Running work is stopped on the way out.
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
		 * declare the child to the host half, open it in the right column beside the
		 * conversation it came from, and ask the question there when the command line
		 * carried one.
		 *
		 * Nothing is decided about a child the host half has not answered for, and
		 * nothing is left behind by a column that will not take it: the fork is put
		 * away again in both cases rather than left as a conversation with no
		 * guardrails, or with guardrails and nowhere to be read.
		 * @param sessionId - the Session to cut.
		 * @param question - the inline question, or the empty string.
		 * @returns whether a side conversation was started, and why not when it was not.
		 */
		async function sideStart(sessionId, question) {
			if (TUNING.sideEnabled !== 1) {
				return { ok: false, reason: 'The side conversation is switched off in this bundle\'s Configure form.' }
			}
			if (typeof sessionId !== 'string' || sessionId === '') {
				return { ok: false, reason: 'No Session is open to cut a side conversation from.' }
			}
			const pane = sidePane.services
			if (pane === null) {
				return { ok: false, reason: 'This shell has no right column to open a side conversation in.' }
			}
			// The column is the authority on what is already open, because the layout
			// outlives this half: a restored tab is a side conversation this page never
			// started, and starting a second one beside it is not what the gesture asked
			// for. Revealing the standing tab is the whole answer — it expands the
			// column it is in — and the line says why nothing new was cut.
			const standing = sideStandingTab(pane.right, sessionId)
			if (standing !== null) {
				try {
					pane.right.openResource(standing.contentId, { kind: SIDE_KIND })
				} catch (error) {
					console.warn('purifier: the standing side conversation could not be revealed', error)
				}
				return { ok: false, reason: 'A side conversation is already open beside this one — close its tab in the right column to start another.' }
			}
			// A record with no tab behind it is what a page that never saw the tab close
			// leaves — another window's column, a layout restored without this half. The
			// column is the authority on what is open, so the record is dropped rather
			// than kept as a conversation nothing is showing.
			if (side.child !== null) sideClear()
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
				try {
					// A pane of its own when the column has the room, which is what puts
					// the side conversation *beside* whatever else is in the column rather
					// than in front of it; the column falls back to the pane it has.
					pane.right.openResource(sideAddress(child, sessionId), { kind: SIDE_KIND, preferNewPane: true })
				} catch (error) {
					sideClear()
					await sidePutAway(child)
					return { ok: false, reason: sidePaneReason(error) }
				}
				sideDraw()
				if (question !== '') await sideAsk(child, question)
				return { ok: true, reason: '' }
			} finally {
				side.busy = false
			}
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
					description: () => 'Ask a quick question in a pane beside this conversation',
					// The row is offered where a side conversation may start: switched on, a
					// column to open it in, and a Session on screen. The refusals that need a
					// reason are said by the start itself, which is where the reason is known.
					available: (session) => TUNING.sideEnabled === 1 && sidePane.services !== null
						&& typeof session?.sessionId === 'string',
					ui: {
						kind: 'action',
						run: (session) => {
							void sideStart(session.sessionId, '').then((answer) => {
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
		function sideClaim(session) {
			return {
				claim: {
					name: 'side',
					token: '/side ',
					hint: '[question]',
					submit: async (args) => {
						const answer = await sideStart(session?.sessionId, String(args ?? '').trim())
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
					matchSpace: (session, token) => (token === '/side' ? sideClaim(session) : undefined),
					matchEnter: (session, line) => {
						const question = sideQuestion(line)
						if (question === null) return undefined
						// A bare token the menu's row did not take — a side conversation is
						// already open, or the command is switched off — is refused here
						// rather than left to become a prompt.
						if (question === '') {
							void sideStart(session?.sessionId, '').then((answer) => {
								if (!answer.ok) sideSay(session?.sessionId, answer.reason)
							})
							return 'handled'
						}
						return sideClaim(session)
					},
				}), 'purifier: side command line')
			})
		}

		/**
		 * The line's seat in the shell's own composer dock, beside the turn stats.
		 * It renders nothing until there is something to say, and the only thing it
		 * ever has to say now is a refusal or a failure: an open side conversation
		 * announces itself in the right column, where it can be read, closed and
		 * typed into. A seat that mounts later reads the line on mount, because the
		 * command that said it may have run before this dock existed.
		 * @param props - the slot's session share; the dock is session-scoped.
		 * @returns the line, or null when there is nothing to say.
		 */
		function SideSeat(props) {
			const [line, setLine] = useState('')
			const sessionId = props?.sessionId

			useEffect(() => {
				const seat = { sessionId, set: setLine }
				sideSeats.add(seat)
				setLine(sideLine(sessionId))
				// A seat arriving or leaving changes where the line lives: the element the
				// line keeps for itself is blanked while a dock holds one, and takes the
				// line back when the dock goes. Without this the line is drawn twice — in
				// the dock and in the corner of the page — for as long as the dock is up.
				sideDraw()
				return () => { sideSeats.delete(seat); sideDraw() }
			}, [sessionId])

			if (line === '') return null
			return jsx('div', {
				className: SIDE_CLASS,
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
		 * Stand the pane up for as long as the shell provides the column it needs.
		 *
		 * The five services arrive as one question rather than five, because the
		 * pane is one feature: a column without a resource model behind it cannot
		 * hold a conversation, and a resource model without a column has nowhere to
		 * draw one. The Session service is read here as well as in the effect below,
		 * because the provider hands it to the resource and the resource outlives any
		 * one command.
		 * @param ctx - client root context.
		 */
		function installSidePane(ctx) {
			ctx.inject(['slots', 'resources', 'sessions', 'sidebarRightTabs', 'sidebarRight'], (scoped) => {
				const slots = scoped.get('slots')
				const resources = scoped.get('resources')
				const tabs = scoped.get('sidebarRightTabs')
				if (slots == null || typeof slots.register !== 'function') return
				if (resources == null || typeof resources.register !== 'function') return
				if (tabs == null || typeof tabs.register !== 'function') return
				const sessions = scoped.get('sessions') ?? side.sessions
				if (sessions == null || typeof sessions.retain !== 'function') return
				sidePane.services = { slots, resources, tabs, sessions, right: scoped.get('sidebarRight') ?? null }
				sidePane.standing = sidePaneDoor(sidePane.services)
				return () => {
					sidePane.standing?.()
					sidePane.standing = null
					sidePane.services = null
				}
			})
		}

		/**
		 * Take what the side conversation is built from: the two services the fork
		 * and the putting-away belong to, the column the pane lives in, and the
		 * keyboard. Every one of them is optional — a shell that mounts this bundle
		 * without a right column is still a shell, and `/side` says so — so each
		 * arrival installs only what it can carry.
		 * @param ctx - client root context.
		 * @returns the disposer putting back everything this feature installed.
		 */
		function installSide(ctx) {
			if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}
			if (typeof document.createElement === 'function') {
				const box = document.createElement('div')
				box.className = `${SIDE_CLASS}-fallback`
				box.setAttribute('aria-hidden', 'true')
				sideFallback.node = box
				sideMount()
			}

			ctx.inject(['sessions', 'uiWorkspace'], (scoped) => {
				side.sessions = scoped.get('sessions') ?? null
				side.workspace = scoped.get('uiWorkspace') ?? null
				scoped.effect(() => () => {
					side.sessions = null
					side.workspace = null
				}, 'purifier: side services')
			})

			installSidePane(ctx)
			sideCommand(ctx)
			sideSource(ctx)
			return () => {
				if (side.timer !== 0) {
					window.clearTimeout(side.timer)
					side.timer = 0
				}
				sideClear()
				side.note = ''
				side.noteFor = null
				sidePane.standing?.()
				sidePane.standing = null
				sidePane.services = null
				sideFallback.node?.remove?.()
				sideFallback.node = null
			}
		}

		/**
		 * The side conversation: one command in the slash menu, one source for the
		 * line's argument form, one tab in the right column holding a fork of the
		 * conversation it was asked from, and the line the composer dock shows when
		 * one did not happen.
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
		 *
		 * A seat may carry its own `enabled` predicate. The core board reads the
		 * knob, because that switch is its own; the Fleet panel's graph is part of
		 * the door and has no second switch, so it reads whatever the panel's life
		 * asks of it and stays live while it is mounted. A seat without the
		 * predicate is the board's, which is what keeps this call site the only
		 * place the knob is consulted.
		 * @param seat - the mounted seat.
		 */
		function corePull(seat) {
			if (!seat.alive) return
			if (seat.timer !== 0) {
				window.clearTimeout(seat.timer)
				seat.timer = 0
			}
			const enabled = typeof seat.enabled === 'function' ? seat.enabled() : TUNING.coreBoardEnabled === 1
			if (!enabled) {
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
		/* ---------------------------------------------------------- the run edge */

		/**
		 * The run edge: the composer card's own right-hand margin as the card's action
		 * control while a turn is out — lit, and pressed to stop the turn.
		 *
		 * The shell draws that control as a single disc in the trailing corner: the
		 * arrow while there is something to send, the square while a turn is out. It
		 * also reports a running turn a second time, in a line of blue text after the
		 * last message — `深度求索中，用时 2 分 57 秒 ···` — a screen away from the
		 * card where the reader's hand is. While a turn is out the edge is both: the
		 * disc's one job, at the full height of the card, with the run's light on it.
		 *
		 * It exists only while a turn does. An idle composer has nothing running to
		 * report and nothing to stop, and a lit or tinted margin on it would say
		 * otherwise; it keeps the shell's own send disc in the corner where it always
		 * was, and the edge comes in with the run and goes with it.
		 *
		 * It carries no clock. A duration set down a 34px edge is a column of glyphs
		 * the reader has to stop and read, on the one control whose job is to be found
		 * and pressed; the light already says the turn is still going, and that is
		 * the whole of what the edge has to say about it. The length of the turn is
		 * the shell's own line after the last message, which stays where the shell
		 * writes it — the edge was never the place for a clock.
		 *
		 * It is a strip rather than a pill because that margin is the one part of the
		 * card that is already dead space — the field, the controls row and the dock
		 * all stop short of it — so the control takes no room the composer was using
		 * and reads as part of the card's own shape. The whole strip is the button.
		 *
		 * What a press does is never decided here. The shell's own disc stays in the
		 * tree, hidden by ink, and the edge reads it and presses it: its label, its
		 * disabled state and which glyph it holds are what the edge draws, and its
		 * handler is what runs. That one rule is what makes the edge the disc rather
		 * than a second control beside it — an empty draft cannot be sent, a turn
		 * with a draft waiting queues it, a turn with none stops — because every one
		 * of those is the shell's decision, made where the shell makes it. The press
		 * a run can take is a stop, or — with a draft typed while it runs — a queue.
		 */

		/** The strip's element, in the shell's own naming convention. */
		const FLOW_CLASS = 'dsh-purifier-flow'

		/**
		 * The shell's own action discs in a composer card, narrowed the way the
		 * composer sheet narrows them: `primary` is a local name several packages
		 * declare, and only the buttons that follow the controls row in the trailing
		 * group are the card's. There are two of them while a continuable subagent
		 * runs — the interrupt, then the primary — and one otherwise.
		 */
		const FLOW_DISCS = "[class*='_standardControls'] ~ [class*='_primary']"

		/**
		 * The Session list the running flag is read from, and every mounted edge, so
		 * a Session that starts or stops running wakes the one drawing it.
		 */
		const flow = { sessions: null }
		const flowSeats = new Set()

		/**
		 * Whether a Session is running, from the shell's own Session list — the one
		 * place the flag is published, and the same read the composer's own stop
		 * button is drawn from.
		 * @param sessionId - the Session, or null when the seat has none.
		 * @returns whether the list says it is running.
		 */
		function flowRunning(sessionId) {
			if (sessionId === null) return false
			return flow.sessions?.list?.getSnapshot?.()?.byId?.[sessionId]?.running === true
		}

		/**
		 * Stop the turn a Session is running, through the same face the shell's own
		 * stop disc uses.
		 *
		 * That face is not a prop of this slot. The shell's composer publishes `stop`
		 * to the entry it renders the bar from — the `conversation.composer.bar` slot's
		 * own inject — and a slot nested inside that bar, which is what this seat is,
		 * does not inherit it. What is reachable is what the shell's `stop` is made of:
		 * the Session's scope, the Conversation socket on it, and `cancel()`. That is
		 * the same call the shipped button makes, one indirection shallower, so an
		 * interrupted turn ends exactly the way the shell ends one.
		 *
		 * `props.stop` is still honoured when a host hands one down — a shell that
		 * publishes it into this slot is a shell this seat should not argue with — but
		 * it is the fallback rather than the plan.
		 * @param sessionId - the Session whose turn is out.
		 * @param props - the seat's own share, for a host that published a stop there.
		 * @returns whether a stop was actually asked for.
		 */
		function flowStop(sessionId, props) {
			if (typeof props?.stop === 'function') {
				props.stop()
				return true
			}
			if (sessionId === null) return false
			const scoped = typeof flow.sessions?.scope === 'function' ? flow.sessions.scope(sessionId) : undefined
			const conversation = scoped?.get?.('conversation')
			if (conversation === null || conversation === undefined || typeof conversation.cancel !== 'function') return false
			const answer = conversation.cancel()
			// `cancel` answers a promise; a rejection is the shell's business, not this
			// control's, and must not surface as an unhandled one.
			if (answer !== null && answer !== undefined && typeof answer.catch === 'function') void answer.catch(() => {})
			return true
		}

		/**
		 * What the shell's own disc would do if it were pressed now, read off the
		 * card it is drawn in.
		 *
		 * The disc is the shell's whole decision about the composer's action, and it
		 * publishes all of it in the tree: `disabled` while there is nothing it can do
		 * (an empty draft, an upload still going), the shipped square glyph while a
		 * press stops the turn, the arrow while it sends — and while a turn is out
		 * with a draft waiting, the arrow again, because the shell queues that draft
		 * rather than stopping the turn. The label names it in the reader's language.
		 *
		 * The disc the edge stands in for is the last one; the interrupt a continuable
		 * subagent adds before it is the press of last resort, taken only while the
		 * primary itself can do nothing.
		 * @param card - the composer card, or null before the seat has one.
		 * @returns the disc a press would reach (null when none can act), whether
		 * that press stops rather than sends, and the label naming it.
		 */
		function flowDisc(card) {
			const discs = card === null || typeof card.querySelectorAll !== 'function' ? [] : [...card.querySelectorAll(FLOW_DISCS)]
			const primary = discs.length > 0 ? discs[discs.length - 1] : null
			const halt = discs.length > 1 ? discs[0] : null
			const stops = (disc) => disc !== null && disc.querySelector(':scope > svg > rect') !== null
			const label = (disc) => (disc === null ? '' : disc.getAttribute('aria-label') ?? '')
			if (primary !== null && !primary.disabled) return { press: primary, stop: stops(primary), label: label(primary) }
			if (halt !== null && !halt.disabled) return { press: halt, stop: true, label: label(halt) }
			return { press: null, stop: stops(primary), label: label(primary) }
		}

		/**
		 * Read one seat's Session and tell it what the list says.
		 * @param seat - the mounted edge.
		 */
		function flowRead(seat) {
			if (!seat.alive) return
			seat.set(flowRunning(seat.sessionId))
		}

		/**
		 * Wake every edge whose Session started or stopped running, and tell the
		 * rest nothing: the list carries other Sessions' news too.
		 */
		function flowWake() {
			for (const seat of flowSeats) {
				const running = flowRunning(seat.sessionId)
				if (running === seat.running) continue
				seat.running = running
				flowRead(seat)
			}
		}

		/**
		 * The run edge: drawn while the composer's Session has a turn out, and at no
		 * other time.
		 *
		 * It is the composer card's own right-hand margin, brought to life: a strip as
		 * tall as the card, fused to its rounded edge rather than sitting in the
		 * controls row below the field.
		 *
		 * Two things are read, from two places, and neither is guessed. Whether a turn
		 * is out comes from the shell's Session list — that is what lights the edge.
		 * What a press does comes from the shell's own disc,
		 * through `flowDisc`, watched for as long as the seat is mounted: the arrow
		 * or the square, ready or not, and the label in the reader's language.
		 *
		 * `data-kind` says which glyph the edge draws: `stop`, or `send` while a
		 * draft typed during the run would be queued by the press.
		 * @param props - the slot's session share: the Session id, and a stop a host
		 * may publish for it.
		 * @returns the edge, or null while no turn is out or the knob turns it off.
		 */
		function FlowSeat(props) {
			const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : null
			const box = useRef(null)
			const enabled = TUNING.flowEnabled === 1
			// The list is read at render as well as written by the subscription below,
			// so the edge is right on the very first paint: a Session switched back to
			// mid-turn renders with the run already out, rather than after a second pass
			// the reader would see as a flash of nothing.
			const [running, setRunning] = useState(() => flowRunning(sessionId))
			const [disc, setDisc] = useState(() => ({ ready: false, stop: false, label: '' }))
			const [, setKnobs] = useState(0)
			const live = running || flowRunning(sessionId)
			// Whether the edge is in the card at all: the knob, a Session to act for, and
			// a turn out on it. The effects below are keyed to it, because the element
			// they reach for exists only while it holds.
			const drawn = enabled && sessionId !== null && live

			useEffect(() => {
				if (typeof window === 'undefined') return () => {}
				const seat = { sessionId, set: setRunning, knobs: setKnobs, alive: true, running: flowRunning(sessionId) }
				flowSeats.add(seat)
				flowRead(seat)
				return () => {
					seat.alive = false
					flowSeats.delete(seat)
				}
			}, [sessionId])

			// The shell's disc, followed for as long as the edge stands in for it. Its
			// state is all attributes and children — `disabled`, the label, which glyph
			// it holds — so a mutation watch on the card is the whole subscription, and
			// it costs one read of two buttons per change. The read is kept only when it
			// differs, so a keystroke that changes nothing about the disc re-renders
			// nothing.
			useEffect(() => {
				const node = box.current
				const card = node === null || node === undefined || typeof node.closest !== 'function' ? null : node.closest('[data-composer-card]')
				if (card === null || typeof window === 'undefined' || typeof window.MutationObserver !== 'function') return () => {}
				const read = () => {
					const next = flowDisc(card)
					const ready = next.press !== null
					setDisc((held) => (held.ready === ready && held.stop === next.stop && held.label === next.label ? held : { ready, stop: next.stop, label: next.label }))
				}
				const watch = new window.MutationObserver(read)
				watch.observe(card, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled', 'aria-label'] })
				read()
				return () => { watch.disconnect() }
			}, [drawn])

			if (!drawn) return null

			// A turn whose disc can do nothing — the shell drew no stop it could press —
			// is still a turn the edge can stop: the Session's own cancel is the same
			// call the shell's stop is made of. So a drawn edge always has a press.
			const stop = disc.stop || !disc.ready
			const label = disc.label !== '' ? disc.label : (stop ? '停止' : '发送')

			// The press is the shell's disc, pressed: its handler decides between send,
			// queue and stop, exactly as it would for the pointer it was drawn for. The
			// disc is read again at the press rather than taken from the last render,
			// because a draft typed a moment ago is what turns a stop into a send.
			const press = () => {
				const node = box.current
				const card = node === null || node === undefined || typeof node.closest !== 'function' ? null : node.closest('[data-composer-card]')
				const current = flowDisc(card)
				if (current.press !== null) {
					current.press.click()
					return
				}
				if (flowRunning(sessionId)) flowStop(sessionId, props)
			}

			return jsxs('button', {
				ref: box,
				type: 'button',
				className: FLOW_CLASS,
				'data-kind': stop ? 'stop' : 'send',
				'aria-label': label,
				title: label,
				// The pointer must not take the caret out of the composer on its way
				// to the control, which is the same bargain the shell's own buttons
				// make.
				onMouseDown: (event) => { event.preventDefault() },
				onClick: press,
				children: [
					jsx('span', { key: 'light', className: `${FLOW_CLASS}-light`, 'aria-hidden': 'true' }),
					jsx('span', { key: 'glyph', className: `${FLOW_CLASS}-${stop ? 'stop' : 'send'}`, 'aria-hidden': 'true' }),
				],
			})
		}

		/**
		 * Follow what wakes the edge: the Session list, whose running flags start and
		 * end a turn. A seat reads the flag on mount as well, because the run may have
		 * started before React rendered it — a Session switched back to mid-turn is
		 * exactly that case.
		 * @param ctx - client root context.
		 * @returns the disposer dropping the watch and every seat.
		 */
		function installFlow(ctx) {
			if (typeof window === 'undefined') return () => {}
			ctx.inject(['sessions'], (scoped) => {
				const sessions = scoped.get('sessions')
				if (sessions?.list == null || typeof sessions.list.subscribe !== 'function') return
				flow.sessions = sessions
				scoped.effect(() => {
					const stop = sessions.list.subscribe(flowWake)
					flowWake()
					return () => {
						stop()
						flow.sessions = null
					}
				}, 'purifier: flow sessions')
			})
			// A knob that moves re-renders every edge — the switch draws or removes it —
			// and then wakes the ones whose run changed meanwhile.
			watchTuning(ctx, () => {
				for (const seat of flowSeats) if (seat.alive) seat.knobs((count) => count + 1)
				flowWake()
			})
			return () => {
				for (const seat of flowSeats) seat.alive = false
				flowSeats.clear()
			}
		}

		/**
		 * The run edge: the composer card's own right-hand margin as the card's action
		 * control while a turn is out, and nothing while one is not. It claims the card's
		 * floating-entry slot — the box the shell renders inside the card and above
		 * the field — because what it is is part of the card rather than an item of
		 * the row: the sheet hangs it the full height of that box, against the edge,
		 * so it needs no measuring of the card and takes no room from the field.
		 */
		feature({
			id: 'flow',
			effects: [{ label: 'purifier: run edge', build: installFlow }],
			slots: [{
				name: 'conversation.input.overlay',
				options: { name: 'conversation.input.overlay', id: 'purifier-flow', order: 5 },
				occupant: FlowSeat,
			}],
		})
		/* -------------------------------------------------------- the yolo toggle */

		/**
		 * The yolo switch, where the reader already is.
		 *
		 * The knob itself is answered on the host half — the agent answers its own
		 * `ask_user_question` instead of stopping — and the only place it could be
		 * flipped was the bundle's configuration page, three clicks deep on the
		 * Plugins page. That is the wrong distance for this particular switch: it
		 * is the one knob whose whole subject is *a question about to be asked*, so
		 * the moment a reader wants it is the moment they are standing in the
		 * composer, and a switch they have to go and find is a switch they will not
		 * find in time.
		 *
		 * So it also stands in the composer dock, beside the turn stats: one small
		 * capsule that says what it is and whether it is on, and flips on a click.
		 * It is the same knob, not a second one — a click goes through `applyKnob`,
		 * the same call the configuration form makes, so the two controls are the
		 * same value seen twice and cannot drift. The write it queues is the same
		 * debounced write, so flipping it persists into the profile patch exactly
		 * as moving the form's switch does.
		 *
		 * It is deliberately quiet. The dock is the shell's own row — a status
		 * line, a turn timer — and a control that shouted there would be worse than
		 * the trip to the Plugins page. It reads as a caption until the pointer is
		 * on it, and only its "on" state carries an accent, because off is the
		 * default and the safe state and does not need to be announced.
		 */

		/** Presentation hooks for the toggle. */
		const YOLO_CLASS = 'dsh-purifier-yolo'

		/**
		 * What the capsule says, in the shell's language. Two words rather than a
		 * sentence: this is a status line's neighbour, and the paragraph that
		 * explains the knob belongs in the form's hint, where there is room for it.
		 * The title carries the rest.
		 */
		const YOLO_COPY = {
			en: { label: 'YOLO', on: 'On', off: 'Off', title: 'Answer the agent’s questions for me — its recommended option, or the first it offered — instead of stopping to ask. Click to switch.' },
			zh: { label: '免打扰', on: '开', off: '关', title: '本该停下来问你的问题，由它自己作答——优先选推荐的、否则选第一个——然后继续跑。点一下切换。' },
		}

		/**
		 * The words for the language the shell is being read in. The form next door
		 * follows the locale service the same way; this reads the same setting and
		 * falls back to English, which is what a deployment with no locale service
		 * gets.
		 * @returns the copy for the current language.
		 */
		function yoloCopy() {
			return FORM_LANGUAGE === 'zh' ? YOLO_COPY.zh : YOLO_COPY.en
		}

		/**
		 * The switch as the composer dock renders it: one item of that row, holding
		 * the knob's current value and flipping it on a click.
		 *
		 * The value is read from `TUNING` and re-read whenever the knob table
		 * announces a move, so the form's switch and this one always agree — a
		 * change made in either place repaints both. A read-only namespace renders
		 * the state but cannot flip it, the same rule the form's controls follow.
		 * @returns the capsule.
		 */
		function YoloToggle() {
			const [, bump] = useState(0)
			// One subscription per mounted capsule, following `LIVE`: the knob's own
			// announcement is what a flip in the form sends, and what a flip here
			// sends to the form.
			useEffect(() => {
				const notify = () => bump((count) => count + 1)
				LIVE.add(notify)
				return () => { LIVE.delete(notify) }
			}, [])
			const copy = yoloCopy()
			const on = TUNING.yoloEnabled === 1
			return jsx('button', {
				type: 'button',
				className: YOLO_CLASS,
				'data-on': on ? 'true' : 'false',
				role: 'switch',
				'aria-checked': on,
				title: copy.title,
				'aria-label': `${copy.label} — ${on ? copy.on : copy.off}`,
				onClick: () => applyKnob('yoloEnabled', on ? 0 : 1),
				children: [
					jsx('span', { className: `${YOLO_CLASS}-label`, children: copy.label }, 'label'),
					jsx('span', { className: `${YOLO_CLASS}-state`, children: on ? copy.on : copy.off }, 'state'),
				],
			})
		}

		/**
		 * The toggle, and its home in the shell's own composer dock: the same list
		 * slot the vim status line and the side conversation's line take, ranked so
		 * it stands after them and keeps the row's own order.
		 */
		feature({
			id: 'yolo',
			slots: [{
				name: 'conversation.composer.dock',
				options: { name: 'conversation.composer.dock', id: 'purifier-yolo', order: 12 },
				occupant: YoloToggle,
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

/* The seam between the columns. On macOS the shell draws it twice — a half-pixel
   right border on the sidebar column and a half-pixel left border on the centre
   column, both in the frame's own border ink — and with the sidebar left
   transparent above, the two stand edge to edge as one line over the window's
   material: a mark with nothing under it, drawn where the two surfaces already
   part.

   Everywhere else the sidebar is a fill the frame paints, and that hairline is
   what says where one column stops, so it stays. This is the frame the shell
   itself leaves transparent, and the one frame that does not need the line: the
   material and the document's fill differ by more than a hairline's worth. */

html[data-platform='darwin'] [class*='_sidebarCol'] {
  border-right: 0;
}

html[data-platform='darwin'] [class*='_centerCol'] {
  border-left: 0;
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

   The cell itself is the shell's. The occupant is a child of the brand row's
   name cell, and the cell's own inline-flex box — the shell's declaration — is
   what stands it beside the mark at the row's 8px gap. No rule here touches
   that cell: an empty wordmark is an empty box in the shell's own layout, not a
   hidden one, and the product wordmark the shell would fall back to stays the
   occupant's to replace for as long as this bundle is mounted. */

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
/* A blank Session, without its title.

   The shell opens a new Session on a hero: a headline — the whale, "Into the
   Unknown" and a Preview badge — standing over the two choices that start the
   Session and the card that takes the first prompt. On the front page that
   headline is the one thing that is not a control. It names a page the reader is
   already on, it takes the optical centre the card should have, and it leaves
   the two choices floating between two centres: a title's, and the composer's.

   So it goes, whole. display: none takes the hero root out of the composer
   stack rather than hiding the text inside it: the root carries a
   height: 100% of its own, and a root left in the flex column would keep the
   space the title no longer needs, plus the stack's own 6px gap above the
   workspace row. Removing the root is also what re-centres what is left — the
   scroller centres the stack, so with one fewer item the row and the card settle
   around the card's own middle instead of hanging below a title.

   The match is the stack's direct child that contains a headline, which is the
   shell's HeroShell whatever hash its CSS Module assigns. Side panes are left
   alone: their hero is the name of a narrow column the reader has already opened
   from elsewhere, not the front page, and a titleless pane would read as a pane
   that failed to name itself.

   Nothing else moves in the DOM. The row, its two pickers and the composer keep
   their places, handlers, focus and labels; this is one rule about one box. */

html [data-conversation-content][data-content-phase='hero']:not([class*='_embeddedBody']) [class*='_composerStack'] > :has([class*='_headline']) {
  display: none;
}

/* The arrival.

   Removing the title leaves the page to appear from nothing the first time a
   blank Session is drawn, so the two surfaces that remain are given one quiet
   entrance rather than being switched on. The row of choices rises 14px and
   fades in; the card does not travel at all, it grows by six tenths of one
   percent into its box.

   The card is kept still on purpose. The caret this bundle draws is a fixed
   overlay measured from the field, not a child of the field, so a card that
   slides 14px carries its text away from the caret and leaves the caret to
   catch up on its own 400ms tick — a new Session would open with the caret
   hanging below the line it belongs to. A scale about the card's own centre
   moves the field's glyphs by a few pixels at the card's far edge and by a
   fraction of one where a new Session's caret stands, which is below what an
   overlay measured to whole pixels can show. The card still has an entrance; it
   is just one the caret can follow.

   The curve leaves quickly, spends most of its 560ms settling, and has no
   overshoot, because a composer that bounces is a composer that looks unsure it
   is allowed to stay.

   A reader who asked for less motion is handed the same page without the move:
   the title is still gone and the layout is the same; the page simply arrives
   whole. The rule is gated on the preference rather than the animation being
   shortened, so no delayed invisible box is left behind. */
@keyframes dsh-purifier-blank-arrive {
  from {
    opacity: 0;
    transform: translateY(14px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes dsh-purifier-blank-settle {
  from {
    transform: scale(0.994);
  }

  to {
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: no-preference) {
  html [data-conversation-content][data-content-phase='hero']:not([class*='_embeddedBody']) [class*='_composerStack'] > [class*='_heroWorkspaceRow'] {
    animation: dsh-purifier-blank-arrive 560ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  html [data-conversation-content][data-content-phase='hero']:not([class*='_embeddedBody']) [class*='_composerStack'] > :has([data-composer-card]) {
    transform-origin: 50% 50%;
    animation: dsh-purifier-blank-settle 560ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }
}

/* The light under the card.

   The blank page is otherwise the card and its two choices on a field of
   nothing. A soft light is laid behind the card — not on it — in the shell's
   accent at the weight of a reflection: an ellipse a little narrower than the
   card, blurred well past its edges, and at an alpha low enough that a reader
   reads the page as lit rather than as tinted. It is one pseudo-element on the composer
   stack, so it costs no box and takes no pointer, and the stack is isolated so
   the light sits under its children rather than under the page.

   It arrives after the card has. The card's entrance ends 560ms after the stack
   arrives, and a light already standing under a card that is still growing would
   be a light under a moving edge; so the light waits 650ms and then comes up
   over 700ms, by which time the card has settled and the light is only the rim
   around it. Once it is there it breathes: the breath is nine seconds
   long and moves the ellipse's scale alone, so the light gains and loses a
   little of itself where it stands instead of travelling. A sweep across a page
   with nothing on it would be the page's loudest motion, and this is the
   quietest.

   The light is held at that opacity when no breath runs: a reader who asked for
   less motion gets it standing there, with neither the fade nor the breath to
   sit through. The light is decoration, not state: nothing it does says anything
   a control does not. */
@keyframes dsh-purifier-blank-glow {
  0%,
  100% {
    transform: translate(-50%, -50%) scale(0.95);
  }

  50% {
    transform: translate(-50%, -50%) scale(1.04);
  }
}

@keyframes dsh-purifier-blank-glow-in {
  from {
    opacity: 0;
  }

  to {
    opacity: 0.52;
  }
}

html [data-conversation-content][data-content-phase='hero']:not([class*='_embeddedBody']) [class*='_composerHero'] {
  position: relative;
  isolation: isolate;
}

html [data-conversation-content][data-content-phase='hero']:not([class*='_embeddedBody']) [class*='_composerHero']::before {
  content: '';
  position: absolute;
  z-index: -1;
  top: 62%;
  left: 50%;
  width: min(880px, calc(100% - 96px));
  height: 280px;
  border-radius: 50%;
  background: radial-gradient(
    ellipse at center,
    color-mix(in srgb, var(--dsw-alias-state-business-primary, #4176e6) 22%, transparent),
    transparent 68%
  );
  filter: blur(30px);
  opacity: 0.52;
  transform: translate(-50%, -50%) scale(1);
  pointer-events: none;
}

@media (prefers-reduced-motion: no-preference) {
  html [data-conversation-content][data-content-phase='hero']:not([class*='_embeddedBody']) [class*='_composerHero']::before {
    animation:
      dsh-purifier-blank-glow-in 700ms ease-out 650ms both,
      dsh-purifier-blank-glow 9s ease-in-out infinite;
  }
}

/* The two choices.

   Both are ghost buttons already — a surface under the pointer and nothing at
   rest — so the only thing they are missing is the handover. The fill, the ink
   and the chevron all cross over instead of cutting, and a press closes the
   button by 3%: enough to feel the press, not enough to move the label out from
   under the pointer. The chevron turns over when its menu is open, which is the
   one state the button already publishes on aria-expanded; the rule reads that
   attribute rather than a second copy of the state, and applies to both the
   workspace picker and the agent preset. The last child is the chevron on both,
   so the folder glyph is not turned with it.

   A reader who asked for less motion keeps the states and loses the handovers;
   nothing here is the only sign that a button is hovered or open. */
html [data-conversation-content][data-content-phase='hero']:not([class*='_embeddedBody']) [class*='_heroWorkspaceRow'] button {
  transition:
    background-color 160ms var(--ds-ease-in-out, ease),
    color 160ms var(--ds-ease-in-out, ease),
    transform 160ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

html [data-conversation-content][data-content-phase='hero']:not([class*='_embeddedBody']) [class*='_heroWorkspaceRow'] button:active {
  transform: scale(0.97);
}

html [data-conversation-content][data-content-phase='hero']:not([class*='_embeddedBody']) [class*='_heroWorkspaceRow'] button > svg:last-child {
  transition: transform 240ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

html [data-conversation-content][data-content-phase='hero']:not([class*='_embeddedBody']) [class*='_heroWorkspaceRow'] button[aria-expanded='true'] > svg:last-child {
  transform: rotate(180deg);
}

@media (prefers-reduced-motion: reduce) {
  html [data-conversation-content][data-content-phase='hero']:not([class*='_embeddedBody']) [class*='_heroWorkspaceRow'] button,
  html [data-conversation-content][data-content-phase='hero']:not([class*='_embeddedBody']) [class*='_heroWorkspaceRow'] button > svg:last-child {
    transition: none;
  }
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
     a touch below the middle. The rail's tile reads the same sentence: its still
     value is the exact midpoint of its own two ends. */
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

/* The light on the card's top edge while the field is focused.

   Nothing on the box says the box has focus. The caret this bundle draws stands
   in the draft, and every ring around it belongs to a control; a reader looking
   up from the keyboard has a card the width of the column and no way to tell,
   from the card, whether the next key lands in the draft or nowhere. So the box is marked, once, on the
   edge the eye meets first — and marked in light rather than in a ring, because
   a ring around the roundest surface in the column would be a second outline
   beside the card's own, while a light on the edge is the card changing what it
   is made of.

   The top edge is the one this bundle has free. The run edge owns the right-hand
   margin and is drawn only while a turn is out; the next-prompts tab stands on
   the top edge above the first character of the draft, and covers the hairline
   where the two meet; the command console hangs above the top edge with a step
   of clear ground. None of them is a line along the edge, so the light takes
   that line — the card's top 1px, set 22px in at each end: the 20px corner plus
   the 2px that keeps the line off both arcs. Both ends fade to nothing over the
   first sixth of the width, so the line has nowhere to stop.

   The tab is where the line stops being a straight one. It stands on the edge,
   and the light does not pass under it or through it: it climbs the tab, runs
   along its top and comes down the other side. This rule draws the card's part
   of that line; the tab's own sheet draws the raised part, in the same accent and
   at the same 1px, and the two meet at the tab's feet. The line is one line with
   a step in it, which is why the tab may cover the hairline and still not cut
   the light.

   It is drawn on '::before', and has to be: '::after' on this card is the dashed
   outline the no-workspace state draws at inset 0, and the outline's hover
   already spends that pseudo's colour. The light is the accent, which is the ink
   the shell gives focus everywhere else; the line takes it at 72% so it reads as
   light on an edge and not as a border the card has grown, and the halo it
   throws — 18px above, 16px below — is the same colour at 40% and 24%. The
   below half is what makes it light rather than a lid: it spills onto the card's
   own ground, under the draft, at an alpha the ink above it is not asked to
   compete with.

   The gate is the field's own focus, not ':focus-within': the shell's controls
   in this card keep their own rings and a light that came on for the send button
   would be the card claiming a focus it does not have.

   It arrives from the middle. The line is drawn at scaleX(0) and opens out to
   its full width over 200ms while it fades in over the same count, so the light
   is switched on at the point the eye is already looking — the caret's end of
   the field — rather than appearing across the card at once. The halo is scaled
   with it, which is what makes the move read as light spreading rather than as a
   bar sliding out from under something: there is no edge travelling, only a
   light with more of itself. On the way out it closes back on the same curve.
   The move is a transform and an opacity, so it is composed rather than laid
   out, and nothing about the card's geometry is touched by it.

   A reader who asked for less motion is handed the same light without the
   move: the state still says what it says, it just arrives whole. */
html [data-composer-card]::before {
  content: '';
  position: absolute;
  top: 0;
  left: 22px;
  right: 22px;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    color-mix(in srgb, var(--dsw-alias-state-business-primary, #4176e6) 72%, transparent) 17%,
    color-mix(in srgb, var(--dsw-alias-state-business-primary, #4176e6) 72%, transparent) 83%,
    transparent
  );
  box-shadow:
    0 -6px 18px -2px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4176e6) 40%, transparent),
    0 6px 16px -4px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4176e6) 24%, transparent);
  transform: scaleX(0);
  opacity: 0;
  transition:
    opacity 0.2s var(--ds-ease-in-out, ease),
    transform 0.2s var(--ds-ease-in-out, ease);
  pointer-events: none;
}

html [data-composer-card]:has([data-composer-input]:focus)::before {
  transform: scaleX(1);
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  html [data-composer-card]::before {
    transition: none;
  }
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

/* The send is dressed as the control beside it is. The shell's voice input seats
   its microphone in the same trailing group, one step to the left: a 28px ghost
   button from the shell's own Button, an 18px glyph from the shell's icon set at
   its regular one-unit stroke, the label's primary ink, and a surface only under
   the pointer. The send takes every one of those numbers. A mark printed at 15px
   with an 8px arrow in it, thinned to 68% and answered in ink alone, read beside
   that microphone as a glyph from another set — and, with a line under its
   arrow, as an upload rather than a send.

   An empty composer cannot send, and says so the way the shell's controls do:
   the same mark at 40%, which is what the shell's Button does to the microphone
   when it is locked, rather than a grey of its own.

   The button is still the shell's: its slot order, its handler, its label and
   its focus are untouched. Only its dress is. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary'] {
  /* The shell's own outline send arrow — the artwork its icon set draws for a
     send on the queue's rows — on its 16-unit grid at the regular stroke, in an
     SVG mask so it takes currentColor. The shell already draws its own marks
     this way — the composer's chevron is the same kind of data URI in its
     stylesheet. */
  --dsh-purifier-send-mark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke-width='1'%3E%3Cpath d='M6.97211 1.94476C7.55785 1.35914 8.50767 1.35919 9.09343 1.94476L13.921 6.77228L13.2138 7.47939L8.38632 2.65187C8.19108 2.45682 7.87443 2.45677 7.67922 2.65187L2.74397 7.58711L2.03687 6.88L6.97211 1.94476Z' fill='%23000'/%3E%3Cpath d='M7.97571 14.5732L8.02421 2.34139' stroke='%23000'/%3E%3C/svg%3E");
  position: absolute;
  inset: auto 8px 6px auto;
  margin: 0;
  width: 28px;
  height: 28px;
  transform: none;
  background: transparent;
  color: var(--dsw-alias-label-primary, #f9fafb);
}

/* The send's corners are the Button's compact ones, so the surface the pointer
   raises under it is the microphone's shape. The stop keeps the shell's disc. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:not(:has(> svg > rect)) {
  border-radius: var(--dsw-radius-sm);
}

/* The pointer's answer is the ghost Button's: the hover surface, and the
   pressed one a step heavier. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:not(:has(> svg > rect)):hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
}

html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:not(:has(> svg > rect)):active:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-active);
}

/* An empty composer is not a control that has gone missing: the mark keeps its
   ink and its place, at the Button's disabled 40%. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:disabled {
  opacity: 0.4;
}

/* The mark itself is redrawn, for the same reason the stop's square is: the
   shell's arrow on this button is one filled path — a stem and a chevron welded
   together at a solid glyph's weight, drawn for a white arrow on a blue disc —
   and printed on the card in its own ink, that fill reads heavier than the
   microphone's stroke beside it. The replacement is the outline arrow above at
   the microphone's 18px. It takes currentColor through a mask, so the state rules
   above are what colour it, and the shipped svg keeps its place in the tree for
   the label that names it. */
html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:not(:has(> svg > rect)) > svg {
  display: none;
}

html [data-composer-card] [class*='_standardControls'] ~ [class*='_primary']:not(:has(> svg > rect))::before {
  content: '';
  display: block;
  width: 18px;
  height: 18px;
  background: currentColor;
  -webkit-mask: var(--dsh-purifier-send-mark) center / 18px 18px no-repeat;
  mask: var(--dsh-purifier-send-mark) center / 18px 18px no-repeat;
}

/* The stop is the one state that keeps a surface at rest. A bare mark would be
   the wrong signal while a run is going: interrupting has to be findable, so the
   disc comes back at the ghost-active weight the shell gives an engaged
   control, with the square in the label's ink. The local name is carried twice
   so that these rules outrank every rule written on the button's own selector,
   whatever state the send's rules come to match. */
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
/* The run edge: the composer card's own right-hand margin as the card's action
   control while a turn is out — lit, and pressed to stop the turn. It is drawn
   only while a turn is out: an idle composer keeps the shell's own send disc in
   its corner, with nothing of the edge on the card. It carries no clock: the light
   already says the turn is still going, and a duration set down a 34px edge is a
   column of glyphs to stop and read on the one control whose job is to be found
   and pressed.

   The card the shell draws is a column — the field, the controls row, the dock —
   inside a rounded surface, and its right-hand margin is dead space: the
   controls row stops 40px short of the edge, and the dock is inset again. This
   strip takes that margin and nothing else. It is hung the full height of the
   card and fused to its rounded edge rather than laid on top of it, so it reads
   as part of the composer's own shape rather than as one more thing inside it.

   The vehicle is the shell's own floating-entry box — the overlay anchor, which
   is 'position: absolute; inset: 0 0 auto; height: 0' — so the strip is already a
   child of the card and already pinned to its top edge.

   Two states, and 'data-kind' says which: 'stop', and 'send' while a draft typed
   during the run would be queued by the press, as the shell's own disc would. */

/* The shell's floating-entry anchor, stood down as a box while the strip is in it.
   The anchor ships as 'position: absolute; inset: 0 0 auto; height: 0' — the box
   for entries that float *over* the field — so an absolutely positioned child of it
   has no height to span, and the strip would be as tall as its own padding.

   The anchor is named here through ':has()' rather than marked by the script,
   because the strip is not its child: the shell renders every entry of the slot
   inside a wrapper of its own — '<div data-slot style="display: contents">' — so
   the strip's parent is that wrapper, and a script that marked its parent stood
   down a box that was never there while the anchor kept its zero height. That is
   the strip the app drew at 24px.

   'display: contents' is what gives the strip the card: an element that generates
   no box of its own is neither a containing block for its positioned children nor a
   flex item of the card's column, so the strip's 'inset: 0' measures against the
   nearest positioned ancestor — the card — while the card's own layout is left
   exactly as it was drawn.

   Making the anchor 'position: static' instead would also hand the strip the card,
   and is the obvious move; it is wrong because the card is a flex column with a
   12px gap, so a static anchor becomes one more item of it and the composer grows a
   gap taller the moment the strip is drawn. That is measured in 'verify.browser.mjs',
   which holds the card's height and the field's own top to what they were before
   the strip was drawn.

   The anchor's other tenants are unmoved by it. The completion ghost is placed by
   script off its own offset parent, which is the anchor under one rule and the
   card under the other, with the same top-left corner; the slash menu and the
   popup select hang from 'bottom: calc(100% + 4px); left: 0; right: 0', which
   lands on the card's top edge whether the 100% is the zero-height anchor's or the
   card's own; and the command line's layer draws its own zero-height line at the
   card's top rather than borrowing the anchor's (see the command sheet). */
html [data-composer-card] [class*='_overlayAnchor']:has(.dsh-purifier-flow) {
  display: contents;
}

/* The strip. It is the full height of the card and a fixed 34px wide, against the
   trailing edge, with the card's own radius on that side so the two arcs are one
   shape rather than two corners meeting.

   The margin is not a grey step of the card's own surface any more — it is a
   piece of the shell's neutral ink laid down the card's edge and given up into
   the field, with the run's white light moving over it. A neutral margin with a
   hairline on it was tried first and taken off: at 4% of the label ink it was so
   quiet that the only thing saying a turn was out sat in the transcript, which is
   exactly where the reader is not. The edge is the composer's own, and while a
   turn is out it should look like one.

   It is graphite rather than the accent. The accent on this card is the action —
   the send arrow, the focus light — and an edge that shares it competes with the
   one control the reader is writing into; a neutral edge is a material, and the
   light moving over it is the state. The stop mark keeps the label's ink, which
   is the ink the shell's own disc draws it in: dark on the grey of a light
   reading, light on the grey of a dark one, and legible on both. */
html [data-composer-card] .dsh-purifier-flow {
  /* The arrow this bundle draws for 'send', the same mark the composer sheet
     prints on the shell's own disc: the shell's outline send arrow at its regular
     stroke, in a mask so it takes currentColor. */
  --dsh-purifier-flow-send-mark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke-width='1'%3E%3Cpath d='M6.97211 1.94476C7.55785 1.35914 8.50767 1.35919 9.09343 1.94476L13.921 6.77228L13.2138 7.47939L8.38632 2.65187C8.19108 2.45682 7.87443 2.45677 7.67922 2.65187L2.74397 7.58711L2.03687 6.88L6.97211 1.94476Z' fill='%23000'/%3E%3Cpath d='M7.97571 14.5732L8.02421 2.34139' stroke='%23000'/%3E%3C/svg%3E");
  position: absolute;
  z-index: 2;
  /* Hung from the card's own box, which the rule above is what makes available:
     the anchor generates no box, so the nearest positioned ancestor here is the
     card, and 'inset: 0' is that card's full height and width. */
  inset: 0 0 0 auto;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 34px;
  margin: 0;
  padding: 12px 0;
  border: 0;
  /* The card's own radius on the trailing side only: the strip's outer edge is the
     card's outer edge, so its two corners are the card's two arcs. */
  border-radius: 0 var(--dsw-radius-xl) var(--dsw-radius-xl) 0;
  /* The margin's material, as one name: the three gradients below are the same
     graphite at three weights, and the dark reading steps the graphite itself (see
     the rule under this one), so the name is what they all paint from. */
  --dsh-purifier-flow-margin: var(--dsw-static-neutral-bluish-700, #61666b);
  /* The UA's own button face is stood down first: the margin is a gradient, and a
     gradient only paints what it covers. */
  background-color: transparent;
  /* The material: the shell's own graphite held to the card's outline and given up
     across the margin. The stops are read from the outline inward — the first is
     the edge the light slides down, the last the ground the field sits on. */
  background-image: linear-gradient(
    270deg,
    color-mix(in srgb, var(--dsh-purifier-flow-margin) 94%, transparent) 0%,
    color-mix(in srgb, var(--dsh-purifier-flow-margin) 72%, transparent) 34%,
    color-mix(in srgb, var(--dsh-purifier-flow-margin) 46%, transparent) 70%,
    color-mix(in srgb, var(--dsh-purifier-flow-margin) 16%, transparent) 100%
  );
  /* The mark is the label's ink, the same ink the shell's own disc draws it in. */
  color: var(--dsw-alias-label-primary, #f9fafb);
  font: inherit;
  cursor: pointer;
  appearance: none;
  /* The light on the edge runs to the card's own outline, so it has to stop at the
     card's own corners rather than crossing them: the strip clips what it draws,
     and the wire's 3px ends on the arc instead of squaring off over it. */
  overflow: hidden;
  /* The one transition this control needs: the answer to the pointer. The margin's
     gradient is stepped rather than swapped on hover, and engines that interpolate
     gradients take it over this count; one that does not still gets the answer, a
     frame earlier. */
  transition: background-color 0.16s, color 0.16s, background-image 0.16s;
}

/* The pointer's answer is the light turning up: the same gradient with every stop
   raised, rather than a surface appearing under the pointer. The strip does not
   move or change shape under the hand about to press it. */
html [data-composer-card] .dsh-purifier-flow:hover {
  background-image: linear-gradient(
    270deg,
    color-mix(in srgb, var(--dsh-purifier-flow-margin) 100%, transparent) 0%,
    color-mix(in srgb, var(--dsh-purifier-flow-margin) 82%, transparent) 34%,
    color-mix(in srgb, var(--dsh-purifier-flow-margin) 56%, transparent) 70%,
    color-mix(in srgb, var(--dsh-purifier-flow-margin) 22%, transparent) 100%
  );
}

html [data-composer-card] .dsh-purifier-flow:active {
  background-image: linear-gradient(
    270deg,
    color-mix(in srgb, var(--dsh-purifier-flow-margin) 100%, transparent) 0%,
    color-mix(in srgb, var(--dsh-purifier-flow-margin) 90%, transparent) 34%,
    color-mix(in srgb, var(--dsh-purifier-flow-margin) 66%, transparent) 70%,
    color-mix(in srgb, var(--dsh-purifier-flow-margin) 28%, transparent) 100%
  );
}

/* The focus ring is the shell's own, kept: this is a real button, and a reader who
   reached it with the keyboard has to see where they are. It is drawn inside the
   strip, because the strip's outer edge is the card's own. */
/* The sweep under the pointer. The ribbon has already stepped; the light in it
   steps too — the sheen's white goes from 10/30 to 18/46, and the wire's band
   from a 30% shoulder to 46% — so the whole edge turns up rather than only the
   ground under the glyph. The two layers stay on their one clock: nothing about
   where the light is changes, only how bright it is when it passes. */
html [data-composer-card] .dsh-purifier-flow:hover .dsh-purifier-flow-light {
  background-image: linear-gradient(
    180deg,
    transparent 0%,
    color-mix(in srgb, white 18%, transparent) 26%,
    color-mix(in srgb, white 46%, transparent) 50%,
    color-mix(in srgb, white 18%, transparent) 74%,
    transparent 100%
  );
}

html [data-composer-card] .dsh-purifier-flow:hover::after {
  background-image: linear-gradient(
    180deg,
    transparent 0%,
    color-mix(in srgb, white 34%, transparent) 22%,
    white 40%,
    white 60%,
    color-mix(in srgb, white 34%, transparent) 78%,
    transparent 100%
  );
}

/* The press. The wire answers the hand before the turn does: for a quarter of a
   second it goes fully lit down the whole edge — a solid white line with its own
   bloom — and decays back into the travelling band. It is the one
   thing on this control that says "pressed" while the stop is still on its way to
   the server, and it is drawn on a layer of its own ('::after' on the sheen, whose
   both pseudos are free) so the band underneath is never interrupted: the wire is
   lit in two places for a moment, and then the band is all that is left.

   A fade, not a movement, so a viewer who asked for reduced motion keeps it — it
   is the press's answer, not an ornament, and nothing on the card travels. */
html [data-composer-card] .dsh-purifier-flow-light::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;
  width: 3px;
  background: white;
  box-shadow:
    0 0 16px 1px color-mix(in srgb, white 45%, transparent),
    0 0 5px color-mix(in srgb, var(--dsw-static-neutral-bluish-700, #61666b) 60%, transparent);
  opacity: 0;
  pointer-events: none;
}

html [data-composer-card] .dsh-purifier-flow:active .dsh-purifier-flow-light::after {
  /* Linear, and a quarter of a second rather than a third. Two measurements are
     behind those two numbers. An ease-out curve spent most of its light in the
     first hundred milliseconds — the previous one was under 1% by 140ms while its
     own clock still said 300. And an ':active' animation does not start on the
     press: the engine lands the style on a later frame, measured at fifty
     milliseconds in the browser this sheet is checked in. A 300ms fade therefore
     still stood at a quarter when the reader's 300ms were up, so the clock is
     240ms and the wire is back on its band inside 300ms of the hand landing. */
  animation: dsh-purifier-flow-press 240ms linear both;
}

@keyframes dsh-purifier-flow-press {
  0% { opacity: 1; }
  60% { opacity: 0.6; }
  100% { opacity: 0; }
}

/* The mark gives under the press as well: ninety percent of itself, on the same
   count the shell's own buttons use, so the hand gets an answer from the glyph and
   the wire at once. It is the mark, not the box: the strip never moves. */
html [data-composer-card] .dsh-purifier-flow-stop,
html [data-composer-card] .dsh-purifier-flow-send {
  transition: transform 120ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

html [data-composer-card] .dsh-purifier-flow:active .dsh-purifier-flow-stop,
html [data-composer-card] .dsh-purifier-flow:active .dsh-purifier-flow-send {
  transform: scale(0.9);
}

html [data-composer-card] .dsh-purifier-flow:focus-visible {
  outline-offset: -3px;
}

/* The dark reading steps the margin one graphite step lighter.

   The card under it is #2c2c2e there, and graphite-700 composited on that lands at
   #5e6367 — 2.28:1 against the card, under the 3:1 a non-text boundary is held to
   (WCAG 2.1 SC 1.4.11). Graphite-600 puts the same edge at 3.50:1, and it is the
   one step that keeps everything else above 3:1 as well: the white wire on that
   edge 3.65:1, the white mark on the margin behind it 5.03:1 at its outer side and
   7.15:1 at its centre. Graphite-500 was measured too — a better boundary
   (4.69:1) but it drags the wire under the line (2.76:1), so the step stops at
   -600. The light reading needs no step: graphite-700 on white is 5.06:1 at the
   edge.

   These numbers are the sheet's audit, repeated in the README; a token that moves
   changes them, so the note is a claim the audit has to keep true. */
html body[data-ds-dark-theme] [data-composer-card] .dsh-purifier-flow {
  --dsh-purifier-flow-margin: var(--dsw-static-neutral-bluish-600, #81858c);
}

/* The seam: the hairline that parts the lit margin from the field, so the strip
   reads as the card's own edge come alight rather than as a panel laid over it.
   It is drawn inside the strip's leading edge, in the card's own border ink, and
   faded at both ends — a 1px line that starts and stops on a pixel reads as a
   rule, and this is the light arriving at the card's own ground. */
html [data-composer-card] .dsh-purifier-flow::before {
  content: '';
  position: absolute;
  top: 12px;
  bottom: 12px;
  left: 0;
  width: 1px;
  background: linear-gradient(
    180deg,
    transparent,
    var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.1)) 18%,
    var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.1)) 82%,
    transparent
  );
  pointer-events: none;
}

/* The wire and the sheen.

   The margin is already graphite. What is animated is the light *in* it: a band
   of white that travels down the margin, and the card's own outline lit white
   where the band passes — the source of the light and its wash moving together.
   Two layers, one clock, one set of numbers.

   Both are drawn as a band whose length is its own, not a share of the card's
   height: 160px, or 65% of a card too short to hold that many. A percentage band
   was tried and taken off — a draft of four lines stretched it into a streak a
   third of a screen long. The light is the same size on every card, and the edge
   it travels is however tall the card happens to be. */
html [data-composer-card] .dsh-purifier-flow-light {
  position: absolute;
  inset: 0 0 0 auto;
  width: 34px;
  pointer-events: none;
  /* The sheen is white, so it is a light on the margin instead of a second
     gradient inside the first. */
  background-image: linear-gradient(
    180deg,
    transparent 0%,
    color-mix(in srgb, white 10%, transparent) 26%,
    color-mix(in srgb, white 30%, transparent) 50%,
    color-mix(in srgb, white 10%, transparent) 74%,
    transparent 100%
  );
  background-size: 100% min(160px, 65%);
  background-repeat: no-repeat;
  /* Held in the middle when it does not travel, so a viewer who asked for less
     motion sees the light on the edge rather than a lit corner. */
  background-position: 50% 50%;
}

/* The wire: 3px on the pixel the card is outlined in, white where the sheen is
   brightest and nothing above or below the band. It is the light's own edge — the
   part of the margin the eye reads as lit rather than tinted — and it is clipped
   by the strip's own radius, so it ends on the card's two arcs. */
html [data-composer-card] .dsh-purifier-flow::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;
  width: 3px;
  pointer-events: none;
  background-image: linear-gradient(
    180deg,
    transparent 0%,
    color-mix(in srgb, white 22%, transparent) 22%,
    color-mix(in srgb, white 92%, transparent) 40%,
    color-mix(in srgb, white 92%, transparent) 60%,
    color-mix(in srgb, white 22%, transparent) 78%,
    transparent 100%
  );
  background-size: 100% min(160px, 65%);
  background-repeat: no-repeat;
  background-position: 50% 50%;
}

/* The travel, down the edge rather than across it, on one clock for both layers:
   the sheen and the wire are one light, so two durations would draw two lights.
   A viewer who asked for reduced motion keeps the light, held still in the middle
   of the edge — it is what says the turn is out, not an ornament on it. */
@media (prefers-reduced-motion: no-preference) {
  html [data-composer-card] .dsh-purifier-flow-light {
    animation: dsh-purifier-flow-edge ${TUNING.flowDrift}s ease-in-out infinite alternate;
  }

  html [data-composer-card] .dsh-purifier-flow::after {
    animation: dsh-purifier-flow-edge ${TUNING.flowDrift}s ease-in-out infinite alternate;
  }
}

@keyframes dsh-purifier-flow-edge {
  from { background-position: 50% 0%; }
  to { background-position: 50% 100%; }
}

/* The arrow: 'send', and while a turn is out with a draft waiting, 'queue' — the
   shell's own disc draws the same arrow for both. 18px of mark across a 34px edge,
   the size the composer sheet prints the same arrow at in the card's corner and
   the size the shell gives the icons of the row beside it. It is painted in
   currentColor through the mask, so the state rules above are the only thing that
   colours it. */
html [data-composer-card] .dsh-purifier-flow-send {
  position: relative;
  flex: none;
  width: 18px;
  height: 18px;
  background: currentColor;
  -webkit-mask: var(--dsh-purifier-flow-send-mark) center / 18px 18px no-repeat;
  mask: var(--dsh-purifier-flow-send-mark) center / 18px 18px no-repeat;
}

/* The square that says what the press does: the one glyph on the card that means
   "stop", drawn rather than shipped — a 14px square at a 3.5px radius, in the
   label's ink, which is the shell's own stop glyph's shape at the size this edge
   needs. The shell's glyph rounds 3 of its 10 units and reads as a blob; the mark
   on a lit margin has to be a square. */
html [data-composer-card] .dsh-purifier-flow-stop {
  position: relative;
  flex: none;
  width: 14px;
  height: 14px;
  border-radius: 3.5px;
  background: currentColor;
}

/* The strip takes the card's own trailing inset, so the field, the controls row
   and the dock all stop short of it instead of running under it. It is the card's
   padding rather than the row's, because every line of the card has to clear the
   same edge, and it is the strip's own 34px, so the margin it reserves is exactly
   the box it draws. The ':has()' is what keeps a card without the strip — an idle
   composer, the switch turned off, or a composer with no Session to act for —
   exactly the shell's own. */
html [data-composer-card]:has(.dsh-purifier-flow) {
  padding-right: 34px;
}

/* The controls row is the one line of the card that already reserved room on this
   edge — the composer sheet gives it 40px for a button that is no longer drawn —
   so its own inset comes back to the card's edge and the row's right end stands
   against the strip rather than 40px short of it. The attribute pair carries the
   specificity, so this outranks the composer sheet's rule with no '!important'. */
html [data-composer-card]:has(.dsh-purifier-flow) [class*='_row'] {
  padding-right: 8px;
}

/* The shell's own disc, stood down while the strip stands in for it. Hidden by ink
   rather than removed: the strip reads it and presses it, so it has to stay in the
   tree with its handler, its label and its disabled state — and the 28px box the
   composer sheet seats in the card's corner is left exactly where it stands, so the
   two sheets never disagree about a button that is not drawn.

   'While the strip stands in for it' is the whole of the guard, and it is ':has()'
   that makes it one: a card the strip is not drawn on — an idle composer above
   all, and the switch off, or no Session behind the composer — keeps the shell's
   own send and stop where the shell put them.

   The selector is the composer card's own, narrowed to the primary the way the
   composer sheet narrows it: 'primary' is a local name several packages declare,
   and only the controls row that precedes this button in the trailing group is the
   shell's disc. */
html [data-composer-card]:has(.dsh-purifier-flow) [class*='_standardControls'] ~ [class*='_primary'] {
  visibility: hidden;
  pointer-events: none;
}

/* The interrupt control the trailing group renders beside the primary, for a
   continuable subagent: the strip presses it when the primary itself can do
   nothing, so it stands down with the primary rather than being left as the only
   disc on a card whose action is now the edge. Gated the same way, and for the
   same reason. */
html [data-composer-card]:has(.dsh-purifier-flow) [class*='_trailing'] > [class*='_primary'] {
  visibility: hidden;
  pointer-events: none;
}

/* The line of blue text after the last message — 深度求索中，用时 2 分 57 秒,
   with the whale's tail and its shimmer — is left exactly as the shell draws it.

   An earlier build hid it with the shell's own disc, on the argument that the
   strip's light already says the turn is out. The light does say that, and it
   says nothing else: this line is the one place the shell writes how long the
   turn has been going. A reader waiting on a long turn could no longer tell a
   minute from ten — the clock was the whole of what they were reading the line
   for — so the hide is gone.

   The two say different things and both are wanted: the strip says *still going*
   at the hand that can stop it, and the line says *for how long* in the
   transcript where the answer is being written. The strip still carries no clock
   of its own. A duration set down a 34px edge is a column of digits to stop and
   read, on the one control whose job is to be found and pressed, and that call
   has not changed. */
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

/* ------------------------------------------------------------- the search */

/* The box over the sections, drawn only where a seat asks for it — the settings
   page is the one that does. It wears the shell's own text field rather than
   the 26px box a slider's value is typed into: this one is the page's
   instrument and not a knob's, and 32px on its own row is what the shell's own
   search fields are. The magnifier and the × are this bundle's, so the box is
   the same in either theme. */
.${CONFIG_CLASS}-search {
  display: flex;
  flex-direction: column;
}

.${CONFIG_CLASS}-searchField {
  display: flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  height: 32px;
  padding: 0 8px;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  transition: border-color 120ms var(--ds-ease-in-out, ease);
}

.${CONFIG_CLASS}-searchField:focus-within {
  border-color: var(--dsw-alias-state-business-primary);
}

.${CONFIG_CLASS}-searchIcon {
  flex: 0 0 auto;
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linecap: round;
  color: var(--dsw-alias-label-tertiary);
}

.${CONFIG_CLASS}-searchBox {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  outline: none;
  background: none;
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
}

.${CONFIG_CLASS}-searchBox::placeholder {
  color: var(--dsw-alias-label-dimmed);
}

/* The browser's own clear control is neither themed nor drawn in the shell's
   idiom: the × beside it is this bundle's, and it is the only one on the row. */
.${CONFIG_CLASS}-searchBox::-webkit-search-cancel-button,
.${CONFIG_CLASS}-searchBox::-webkit-search-decoration {
  appearance: none;
  -webkit-appearance: none;
}

.${CONFIG_CLASS}-searchClear {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  corner-shape: round;
  background: none;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  transition: background 120ms var(--ds-ease-in-out, ease);
}

.${CONFIG_CLASS}-searchClear:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.${CONFIG_CLASS}-searchClear:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}

/* What the query found. The paragraph stands in the page with no query in it
   too, because a live region has to be there before its text is; empty, it
   takes no room at all and the box carries the row alone. */
.${CONFIG_CLASS}-searchNote {
  margin: 6px 0 0;
  font-size: 12px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
}

.${CONFIG_CLASS}-searchNote:empty {
  margin: 0;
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
  .${CONFIG_CLASS}-searchField,
  .${CONFIG_CLASS}-searchClear,
  .${CONFIG_CLASS}-button {
    transition: none;
  }
}
`)

		sheet(() => `
/* The bundle's own page in the shell's Settings panel.
 *
 * The panel supplies the frame — the navigation of sections, the header with
 * its close control, and the scrolling content column — while a section draws
 * its own heading, which is the only reason these two rules exist at all. They
 * are written to the measurements the shipped Plugins section uses, so one page
 * of the panel reads like the next: a semibold heading, and one quiet sentence
 * under it before the content starts.
 *
 * The form below the note is the occupant the Plugins page mounts, unchanged,
 * card idiom included. The content column is narrower than the Plugins card the
 * form is used to — the panel is 800px wide with a 188px navigation and 24px of
 * padding either side — which is what the form's own auto-fit field grid is
 * for: it lands on two columns here and reflows by itself below that. */
.${SETTINGS_PAGE_CLASS} {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.${SETTINGS_PAGE_CLASS}-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 26px;
  color: var(--dsw-alias-label-primary);
}

.${SETTINGS_PAGE_CLASS}-note {
  margin: 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-tertiary);
}

/* The mark the page opens on: the reference glyph as a field of light, drawn by
   src/76-flower.js. It is decoration in a page of words, so it takes the column
   a heading takes and stands between the note and the form rather than beside
   anything — and it is sized by its own box, which is why the canvas carries a
   fixed square: the field is measured from the box's short side, so the mark
   scales with the reader's zoom and keeps its proportions whatever the column
   does.

   The width is clamped to the column as well as set: a 148px box is the mark's
   own size on a page, and the column it stands in is narrower than that on a
   phone. */
.dsh-purifier-mark {
  display: block;
  width: min(148px, 100%);
  aspect-ratio: 1;
  margin: 14px 0 2px;
}
`)

		sheet(() => `
/* The mark this bundle's own row wears in the Settings panel's navigation.
 *
 * The panel draws a gear for every section id its own table does not know, and
 * this bundle's seat is one of those. The script finds the row by what it says
 * and puts the package's own drawing where that glyph stood; what is left for
 * the sheet is the box, the ink, and the hiding.
 *
 * The drawing is a mask, not the package's app tile: six petals and a ringed
 * core in the shell's line weight, with no filled square around them. The script
 * supplies the alpha-only data URL; painting it with currentColor is what makes
 * this row follow the same ink as the account, gear and plugin glyphs in either
 * theme. The box is the shell's own: every glyph in that navigation is 16px. The
 * shell's glyph is stood aside rather than removed, because React owns it and
 * renders it again on the next pass; one rule keeps it out of the row, whether
 * the shell drew the svg as the cell's own child or wrapped it in the _navIcon
 * box the 0.2.2 navigation introduced. The html prefix is the mode mark's, for
 * the same reason: the shell's own rules for these cells are class selectors of
 * the same weight, and this sheet is not promised the later position. */
html span.${SETTINGS_MARK_CLASS} {
  flex: 0 0 auto;
  display: block;
  width: 16px;
  height: 16px;
  background-color: currentColor;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-position: center;
  mask-position: center;
  -webkit-mask-size: 16px 16px;
  mask-size: 16px 16px;
}

html [${SETTINGS_MARK_OFF}] {
  display: none;
}

/* A section that claims its row with a mark of its own — the market plugin
   writes one into the row's '::before' and stands the shell's glyph aside —
   depends on that glyph being the cell's own '<svg>'. Since 0.2.2 the cell
   wraps the fallback in '_navIcon', so the plugin's sheet hides nothing and
   the row wears two marks: the one the claim draws, and the gear the shell
   still paints beside it. The box belongs to the fallback, so a row a
   registrant has claimed through the marker the market uses gives the box up;
   the claim's own drawing is the row's only icon. Written against the cell's
   direct child, the shape both this bundle's mark and the shell's fallback
   answer to, so a shell that draws the glyph inline again simply stops
   matching and the claim is the plugin's to keep. */
html [data-dsh-market-nav-icon] > [class*='_navIcon'] {
  display: none;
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

/* The composer in the modes that do not type.

   NORMAL owns the keys, which is the whole of the mode, and the one thing the
   card never said was that it was not listening. It stood exactly as INSERT left
   it: the same height, the same placeholder inviting a sentence, the same
   controls row, and a caret this bundle draws for any focused field. A reader
   who came back to the composer with a question typed a key and watched it move
   the cursor over a message, with nothing on the card to explain why — the field
   looked open and was not. The mode chip in the dock said NORMAL, but it was a
   word under the card rather than a property of it, read after the mistake
   rather than before it. The shelf now carries that word itself, and stands the
   focus light down: the two rules after the fold are that word and that light.

   So the card is folded to a shelf outside INSERT. One line of the draft is left
   — the beginning of it, which is what the field's own scrollport is put back to
   — and the controls row stands down: those are the pointer's controls, and the
   mode is the keyboard's. What is left is 36px of card under the conversation
   with the draft's first line on it, and when the draft is empty the line says
   the one thing a reader needs at that moment: how to get back. The fold is
   keyed on the layer's own attribute rather than on a class written into the
   shell's card, so the layer still owns no shell element and a mode change costs
   one rule and no render. There is no transition: the fold changes the very
   boxes the layer measures its stops from, and a height still moving when the
   next key arrives is a cursor drawn from a box that has already gone.

   The one card left alone is the workspace trigger — a composer with no
   workspace is a picker, and the picker is what its own row is for. The same
   rule is why a locked field keeps the shell's placeholder: "Press i to type"
   would be a promise the editor cannot keep. */
html:has(.dsh-purifier-vim[data-typing='off']) [data-composer-card]:not(:has([data-composer-input][aria-haspopup='menu'])) {
  gap: 0;
  padding-top: 4px;
  padding-bottom: 4px;
  cursor: default;
}

html:has(.dsh-purifier-vim[data-typing='off']) [data-composer-card]:not(:has([data-composer-input][aria-haspopup='menu'])) [data-composer-input] {
  box-sizing: border-box;
  /* All three, because the field is a contenteditable whose height is its
     content's everywhere else: the cap is what makes the fold survive the shell's
     own inline height, and the min-height is what keeps the shelf a shelf when
     the draft is empty. A paragraph wider than the bar stays one line. */
  height: 28px;
  min-height: 28px;
  max-height: 28px;
  padding: 0 8px 0 14px;
  overflow: hidden;
  white-space: nowrap;
  word-break: normal;
  overflow-wrap: normal;
  cursor: default;
}

/* The row is the pointer's. Hidden rather than moved, so nothing about it is
   laid out: the card's own gap is zero above, and the only thing left in the
   card after this is the line the reader is looking at. The local name is the
   one the composer sheet already binds the row's padding to. */
html:has(.dsh-purifier-vim[data-typing='off']) [data-composer-card]:not(:has([data-composer-input][aria-haspopup='menu'])) [class*='_row'] {
  display: none;
}

/* The empty shelf says how to get back, in the shell's own placeholder dress:
   its grey, its line box, its left edge. The shell's own placeholder is hidden
   because it is a node this bundle does not own and cannot rewrite — and because
   it is the invitation that was read as "type here" in the first place. */
html:has(.dsh-purifier-vim[data-typing='off']) [data-composer-card]:not(:has([data-composer-input][aria-haspopup='menu'])):has([data-composer-placeholder]):not(:has([data-composer-input][aria-disabled='true'])) [data-composer-placeholder] {
  visibility: hidden;
}

html:has(.dsh-purifier-vim[data-typing='off']) [data-composer-card]:not(:has([data-composer-input][aria-haspopup='menu'])):has([data-composer-placeholder]):not(:has([data-composer-input][aria-disabled='true'])) [data-composer-input]::before {
  content: 'Press i to type';
  color: var(--dsw-alias-label-caption, #81858c);
}

/* The light on the card's top edge is the draft's, so it goes with the draft.
   That light answers one question — would a key arriving now land in the field?
   — and the fold answers it a second way: outside INSERT this field is a shelf,
   and the next key belongs to the layer. The shell still hands the composer the
   focus when a session opens, and a click on the shelf still leaves it there, so
   the field's focus alone kept the edge lit over a card that would not take a
   character: the strongest thing on the card said "type here" while the letter
   keys walked the conversation. The rule below is keyed on the attribute the
   fold is keyed on and stands after the composer sheet's own light, so the two
   states are one condition rather than two. A shell without this layer never
   carries the attribute, and the light is still the shell's there; in INSERT it
   is the field's again. It leaves as the fold lands rather than staying lit over
   a card that has just changed shape. */
html:has(.dsh-purifier-vim[data-typing='off']) [data-composer-card]::before {
  opacity: 0;
  transform: scaleX(0);
}

/* The tab's edge is that same light turned up over the tab (see the next sheet),
   so it goes with the light: a shelf that will not take a character should not
   wear the line that says it will. The extra ancestor class outranks the next
   sheet's focus rule, which is assembled after this one; the fold has to win on
   specificity rather than on order. */
html:has(.dsh-purifier-vim[data-typing='off']) [data-composer-card] .dsh-purifier-next .dsh-purifier-next-tab::after {
  opacity: 0;
}

/* The shelf says which mode it is in. The dock says it too, but the dock is
   under the card and is read after the mistake; the card is what a reader looks
   at when they are about to type. So the folded card carries the word at its
   leading edge, in the mode's own ink — the blue the dock's chip takes — and the
   draft begins after it. The word hangs on '::after', the pseudo the light does
   not use; the no-workspace picker, which draws its dashed outline there, is
   excluded, as is a locked field that cannot keep the promise the mode makes.
   It is gated on the status line's own data-mode as well as the typing
   attribute: VISUAL, HINT, HELP and the : line are not NORMAL and do not wear
   its name. The padding is what keeps the word a gutter rather than a label
   lying over the draft: the first character of a written line and the first
   character of Press i to type begin in the same column. The word takes no
   pointer events — a click on it is a click on the shelf. */
html:has(.dsh-purifier-vim[data-typing='off'] .dsh-purifier-vim-mode[data-mode='normal'])
  [data-composer-card]:not(:has([data-composer-input][aria-haspopup='menu'])):not(:has([data-composer-input][aria-disabled='true']))::after {
  content: 'NORMAL';
  position: absolute;
  left: 16px;
  top: 50%;
  z-index: 2;
  transform: translateY(-50%);
  color: var(--dsw-alias-state-business-primary, #4176e6);
  font-family: var(--dsw-font-family, inherit);
  font-size: 10px;
  font-weight: 600;
  line-height: 12px;
  letter-spacing: 0.09em;
  pointer-events: none;
  white-space: nowrap;
}

html:has(.dsh-purifier-vim[data-typing='off'] .dsh-purifier-vim-mode[data-mode='normal'])
  [data-composer-card]:not(:has([data-composer-input][aria-haspopup='menu'])):not(:has([data-composer-input][aria-disabled='true'])) [data-composer-input] {
  padding-left: 78px;
}

/* The run edge is still the stop while a turn is out, and still has to be
   findable from the shelf: the strip's 12px of vertical padding was cut for a
   card four times this tall, and in the bar it would push its own mark out of
   the box. */
html:has(.dsh-purifier-vim[data-typing='off']) [data-composer-card] .dsh-purifier-flow {
  padding: 0;
}

/* The next-prompts tab keeps its place on the shelf — the suggestions are for the
   reading state — but its keycap is the one thing there that is not true: Tab
   walks the shell's controls in NORMAL, and only INSERT hands it back to the
   draft. The label and the pointer's press stay; the promise goes. */
html:has(.dsh-purifier-vim[data-typing='off']) .dsh-purifier-next-key {
  display: none;
}

/* And the caret is not seen in a field that will not take a character. The
   caret knows which field it is standing in; this is the sheet deciding that a
   composer in NORMAL is not one of the places it means what it says. Hidden
   rather than taken out: the overlay is still where the layout put it, which is
   what keeps a repaint from moving it, and the field's own caret is already
   transparent behind the attribute the caret writes — so the shelf has neither
   caret, and the one it would have had is still measurable to anything that
   asks where it stands. */
html:has(.dsh-purifier-vim[data-typing='off']) .dsh-purifier-caret[data-field='composer'] {
  visibility: hidden;
}
`)

		sheet(() => `
/* The session's views, out of the head and onto the side.

   The shell keeps the view switcher as a second row of the conversation header:
   the box around the strip is 'grid-column: 1 / -1' under the title row, so the
   header is an even 76px tall and its hairline stands that far down the column.
   The tabs are not chrome the head needs — they switch between two readings of
   the same Session — so the 'viewRail' knob can stand them on their end instead,
   in the gutter the transcript's own axis leaves at either edge of the column:
   the same gutter, and the same 28px box, the shell's own turn rail already
   stands in on the right. The head then drops back to the single row the shell
   draws for a Session with one view — 10px of padding, the 30px title row, 10px
   under it — and its hairline comes up with it, from 76px to 50px.

   Which edge is the stage attribute's business, and the stage is the script's
   (src/28-view-rail.js): every rule below is inert unless the document carries
   'data-purifier-view-rail', and the knob's stop that names the shell's own head
   writes none — so the shipped head is what is left, with nothing to undo. The
   two edges differ in two declarations, and in which side of a full-bleed view
   the band is reserved on.

   Nothing moves in the DOM. The strip stays where the shell put it, so React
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

/* Since 0.2.1-rc.3 the strip is not the head's own child: the row under the
   title is a box of its own, and the strip is one of its children. The other is
   the entry menu's '...' button — the shell's 'More conversation views' control
   — which comes with the row and stays in its flow. Left alone the row is a
   third line the head never had: its 10px lead-in plus the 20.5px the menu's box
   adds push the hairline from 50px to 81px, the rail down with it, and the
   button lands in the head's leading gutter, where the rail begins.

   That row is only the strip's wrapper, so it keeps none of the space it took:
   no lead-in, no height, and the menu goes with it. The row keeps its width —
   the shell measures that to decide how many views fit beside the menu — so
   which tab stands where does not move, and 'position: static' hands the strip
   the head's own padding box as its containing block, which is what
   'top: 100%' below is written against. On a shell with no such row the two
   rules match nothing.

   The row must be found by the strip being its direct child, not by any
   ancestor that happens to contain one. Since 0.2.2-rc.1 the session header is
   rendered through a slot outlet, which adds a 'display: contents' anchor
   between the header and the title row + strip. A descendant match reaches
   that anchor first, and hiding its non-strip children takes the title row and
   the strip's own wrapper with it: the whole head collapses and no tab is left
   to stand on the rail. The direct-child match skips the anchor and lands only
   on the row that carries the strip. */
html[data-purifier-view-rail] header[data-window-drag] *:has(> [data-conversation-tabs]) {
  position: static;
  min-height: 0;
  margin: 0;
  padding: 0;
}

html[data-purifier-view-rail] header[data-window-drag] [data-conversation-tabs] ~ * {
  display: none;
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
/* One glyph per sidebar row.

   A panel row's icon is a slot outlet: the shell paints every registration the
   slot holds for that panel's id. A client that mounted the same plugin twice —
   a reload that did not dispose the old registration, two copies of one market
   installed into one profile — therefore paints two marks inside the same glyph
   cell, and the label starts a whole glyph further right. The row means one;
   the first registration is the one the row was measured for, so the cell keeps
   it and stands the rest down. The outlet's own children are the drawings
   ('display: contents' flattens the outlet), and a second outlet is the same
   duplicate one level up. Scoped to the glyph cell, so titles, hover paint and
   the row's hit area are untouched, and written as ':not(:first-child)' rather
   than 'svg + svg', so a drawing that arrives wrapped still counts. */

html [class*='_panelGlyph'] > [data-slot] > :not(:first-child) {
  display: none;
}

html [class*='_panelGlyph'] > [data-slot] ~ [data-slot] {
  display: none;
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
   This is that stamp, and it carries the move in 150ms rather than the shell's
   slower track token: 150ms is also when the shell drops its wide sidebar and
   mounts the narrow one, so the track lands on the rail's own width in the same
   frame as the stage and the rail never enters over a column still collapsing
   under it. The stage attribute is deliberately not in the selector: the stamp
   has to ease the expand too, when the document no longer carries the stage.
   The frame is reached through the column it carries, because its own local
   name is declared by seven other packages too. */
html [class*='_frame']:has(> [class*='_sidebarCol'])[data-purifier-easing]:not([data-dragging]) {
  transition: grid-template-columns 150ms var(--ds-ease-in-out, ease-in-out);
}

/* A viewer who asked for less motion gets the track on its number rather than a
   slide, including the second stop the shell does not stamp itself. */
@media (prefers-reduced-motion: reduce) {
  html [class*='_frame']:has(> [class*='_sidebarCol'])[data-purifier-easing]:not([data-dragging]) {
    transition: none;
  }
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

/* The rail's own directory: the Session list the shell keeps out of the rail,
   folded back into the folders the expanded list already groups by.

   Rail state renders the browsing region's two controls and nothing else, so
   the column collapses to a column of glyphs over a hole the height of the
   window. The list belongs in that hole — it is what a reader collapses the
   sidebar *to* reach — and it is drawn here rather than composed into the
   region because the region's children are React's.

   A folder is one Workspace: the shell's own closed-folder glyph in the box the
   rail's rows use, the open-folder glyph while its panel stands, the accent on
   the folder that contains the open Session, and a breath on the folder that
   contains work that is running. The list is placed over the region's own list
   area and scrolls inside it (src/25-rail.js), so the placement is a translate
   and never a reflow of the shell's own column.

   The Sessions are not in the column. They stand one hover to the right, in a
   panel with the shell's menu surface and a column of rows copied from the
   expanded list: the same 32px row, 12px radius, 16px leading cell, 14px title
   and 10px time. A reader who collapsed the column to get the list is handed the
   list, not a second way of reading it. */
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

/* A folder is a glyph and nothing else — no title, no count — because the rail
   is the width of the mark and the name is one hover away. The box is the same
   one the Session rows of the old directory used, so the column keeps the rail's
   own rhythm and the icon grows with the knob rather than only gaining air. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-folder {
  position: relative;
  /* A folder is a stacking context of its own, so the light a running one is lit
     by can take a layer under the glyph and over the folder's own fills: the
     pointer's, the open folder's. Without this a negative layer would fall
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
  cursor: pointer;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-folder:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-folder svg {
  position: relative;
  z-index: 0;
  display: block;
  width: ${railGlyph()}px;
  height: ${railGlyph()}px;
  pointer-events: none;
}

/* The folder the reader is in wears the shell's own accent, exactly as the
   expanded list's folder does while it contains the open Session. A folder
   whose panel is standing wears primary ink and the pointer's own fill: the
   panel is the folder, opened, and the open glyph says the same thing a second
   time for anyone reading the icon rather than the colour. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-folder[data-purifier-open] {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

/* A folder with work running in it breathes, and it is lit in the shell's own
   ink rather than in the accent. The accent is what a *row* says running in, and
   a row has a title, a status cell and a width to say it across; the rail is a
   column of one ink, and a hue arriving in the middle of it reads as a second
   colour in a list that has only one. So the light here is label-primary — the
   ink the glyph beside it is drawn in — filled under the glyph at a low alpha
   and brightest along the folder's top edge, the way a lit key is. It is light
   without being a colour, and the folder itself breathes a little with it so the
   one folder a reader is looking for is the one moving.

   What it replaces is the same light the old Session tile wore: the rail is not
   a control panel, and a spinner turning in a column of still glyphs is the
   loudest thing in it. The running Sessions say what they are inside the panel,
   with the shell's own running mark, where there is room to say it. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-folder[data-purifier-running] {
  color: var(--dsw-alias-label-primary);
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-folder[data-purifier-running]::after {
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
  opacity: 0.21;
  pointer-events: none;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-folder[data-purifier-running] svg {
  opacity: 0.78;
}

/* The folder breathes on the running glow's own cycle, but not across its whole
   swing: a fill that opened down to the glow's 0.14 would pass through the very
   light the *open* folder wears, and the folder would read as the wrong state
   for a third of every breath. The light holds 0.16 to 0.26, and the glyph holds
   0.78 to 1, so the two states never meet.

   This breath is state, not decoration, which is why it has a clock of its own
   instead of the glow switch's: a folder with work running in it is the one
   thing the rail must still say when every decorative light is off, and a
   state that stops moving on a settings page is a state a reader has to
   remember to look for. The rhythm is 2.4s — slower than a spinner, faster
   than the ambient glow — so the column reads as breathing rather than
   blinking. */
@media (prefers-reduced-motion: no-preference) {
  html[data-purifier-rail='mini'] .dsh-purifier-rail-folder[data-purifier-running]::after {
    animation: dsh-purifier-rail-folder-breathe 2.4s ease-in-out infinite;
  }

  html[data-purifier-rail='mini'] .dsh-purifier-rail-folder[data-purifier-running] svg {
    animation: dsh-purifier-rail-folder-ink 2.4s ease-in-out infinite;
  }
}

@keyframes dsh-purifier-rail-folder-breathe {
  0%, 100% { opacity: 0.16; }
  50% { opacity: 0.26; }
}

@keyframes dsh-purifier-rail-folder-ink {
  0%, 100% { opacity: 0.78; }
  50% { opacity: 1; }
}

/* A viewer who asked for less motion keeps the light and loses the swing: the
   fill holds at the breath's midpoint and the glyph at full ink, so the folder
   is as readable as the moving one at its brightest rather than dimmed by a
   breath that never runs. */
@media (prefers-reduced-motion: reduce) {
  html[data-purifier-rail='mini'] .dsh-purifier-rail-folder[data-purifier-running] svg {
    opacity: 1;
  }
}

/* The folder the reader is in is the one state that outranks the light: the
   expanded list paints that folder in the accent whether its group is open or
   not, and the rail does the same. Its breath stays under the glyph, so the
   accent and the light are not competing for the same declaration. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-folder[data-purifier-current] {
  color: var(--dsw-alias-state-business-primary);
}

/* The seam the directory opens on. The rows above it are the shell's own
   chrome and these are folders: without a hairline between them a column of
   glyphs reads as one list, and the reader cannot tell where the controls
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

/* The panel a folder opens: the shell's menu surface, its radius and its
   elevation, standing beside the rail rather than over it. It is a fixed box
   placed by src/25-rail.js against the folder it belongs to, so the panel
   follows the folder through a knob move or a resize without a second layout of
   the column. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-flyout {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 13;
  box-sizing: border-box;
  display: none;
  flex-direction: column;
  gap: 4px;
  width: min(288px, calc(100vw - 56px));
  max-height: min(480px, calc(100vh - 16px));
  padding: 6px;
  border: 0;
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base));
  box-shadow: var(--dsw-elevation-prominent, 0 12px 32px rgba(0, 0, 0, 0.3));
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family);
  overflow: hidden;
  animation: dsh-purifier-rail-flyout-in 0.14s cubic-bezier(.2, .8, .2, 1);
  transform-origin: left center;
}

/* The panel opens from the edge it lives on, the way the shell's own wide
   content does; it does not slide out from under the rail. Under reduced motion
   the panel simply stands. */
@keyframes dsh-purifier-rail-flyout-in {
  from {
    opacity: 0;
    transform: translateX(-6px) scale(0.985);
  }
}

/* Once the panel has been placed, a move to another folder — or the column
   following a knob or a resize — eases its own box rather than jumping. The
   rule is scoped by the stamp src/25-rail.js writes after the first placement,
   so the opening frame still appears where it belongs instead of sliding in
   from the top-left corner. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-flyout[data-purifier-shown] {
  transition: top 0.12s cubic-bezier(.2, .8, .2, 1), left 0.12s cubic-bezier(.2, .8, .2, 1);
}

@media (prefers-reduced-motion: reduce) {
  html[data-purifier-rail='mini'] .dsh-purifier-rail-flyout,
  html[data-purifier-rail='mini'] .dsh-purifier-rail-flyout[data-purifier-shown] {
    animation: none;
    transition: none;
  }
}

/* The folder's own header: the open glyph and the name the rail could not fit.
   It is the expanded list's project row in its own words — 34px, the glyph in
   the 16px slot, a 14px title — so the panel and the sidebar name a folder the
   same way. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-flyout-head {
  display: flex;
  align-items: center;
  flex: none;
  gap: 6px;
  box-sizing: border-box;
  height: 34px;
  padding: 0 8px;
  color: var(--dsw-alias-label-primary);
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-flyout-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 16px;
  height: 20px;
  color: var(--dsw-alias-label-tertiary);
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-flyout-icon svg {
  width: 16px;
  height: 16px;
}

/* A panel opened on the folder the reader is in wears the same accent on its
   glyph that the expanded list paints on that folder's row. The panel is that
   folder, opened, so the two surfaces should agree about where the reader is. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-flyout[data-purifier-current] .dsh-purifier-rail-flyout-icon {
  color: var(--dsw-alias-state-business-primary);
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-flyout-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* The rows under it are the scrolling part: a folder of forty Sessions is a
   panel the height of the window, not one that starts above it. The scrollbar
   is the rail's own — hidden — because the panel is a flyout, not a page. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-rows {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-rows::-webkit-scrollbar {
  width: 0;
  height: 0;
}

/* One Session: the expanded row's title and time on the first line, and the
   last thing the assistant said on the second. 48px is the height that buys a
   second line without turning the panel into a transcript; the title and time
   keep the expanded row's own 14/20 and 10/16, so the first line still reads as
   the shell's row. The row is a button because it opens a Session, and its
   focus ring is the shell's own inset ring rather than a browser outline the
   panel would crop. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-row {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  flex: none;
  gap: 6px;
  width: 100%;
  height: 48px;
  margin: 0;
  padding: 4px 8px;
  border: 0;
  border-radius: var(--dsw-radius-md);
  background: 0 0;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  text-align: left;
  cursor: pointer;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-row:hover,
html[data-purifier-rail='mini'] .dsh-purifier-rail-row[aria-current='page'] {
  background: var(--dsw-alias-interactive-bg-hover);
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-row:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-row-lead {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 16px;
  height: 20px;
  color: var(--dsw-alias-label-tertiary);
}

/* The title and the time are one line; the last answer is the other. Both sit
   in a column so the title can keep the whole width of the row when the time is
   absent — a blank New Session has no time — and the last line can ellipsize
   without a second flex context. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-row-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 1px;
  min-width: 0;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-row-head {
  display: flex;
  align-items: center;
  min-width: 0;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-row-title {
  flex: 1;
  min-width: 0;
  margin: 0 6px 0 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-row-time {
  flex: none;
  color: var(--dsw-alias-label-tertiary);
  font-size: 10px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}

/* The last assistant line is a reading line, not a second title: one size down
   from the time's own row, in the tertiary ink, and one line clipped at the
   panel's edge. The state attribute is what a missing log or a failed read
   hangs its colour on; a waiting row draws nothing and keeps the row's height
   so the list does not jump when the answer arrives. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-row-last {
  overflow: hidden;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-row[data-purifier-last-state='missing'] .dsh-purifier-rail-row-last,
html[data-purifier-rail='mini'] .dsh-purifier-rail-row[data-purifier-last-state='error'] .dsh-purifier-rail-row-last,
html[data-purifier-rail='mini'] .dsh-purifier-rail-row[data-purifier-last-state='timeout'] .dsh-purifier-rail-row-last {
  color: var(--dsw-alias-label-caption);
  font-style: italic;
}

/* The running mark is the shell's own spinner, at the size its expanded rows
   draw it and in the same tertiary ink. The panel is the one place this bundle
   spends a spinner, because the panel is the expanded list: the same glyph says
   the same thing in both, and a row that replaced it with a second dot would be
   a second language for the one state a reader scans for. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-spinner {
  flex: none;
  color: var(--dsw-alias-label-tertiary);
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-spinner-track,
html[data-purifier-rail='mini'] .dsh-purifier-rail-spinner-arc {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-spinner-track {
  opacity: 0.25;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-spinner-arc {
  stroke-dasharray: 12 150;
  animation: dsh-purifier-rail-spin-dash 1.5s ease-in-out infinite;
}

html[data-purifier-rail='mini'] .dsh-purifier-rail-spinner-motion {
  transform-origin: center;
  animation: dsh-purifier-rail-spin 1.5s linear infinite;
}

@keyframes dsh-purifier-rail-spin {
  to { transform: rotate(360deg); }
}

@keyframes dsh-purifier-rail-spin-dash {
  0% {
    stroke-dasharray: 12 150;
    stroke-dashoffset: 0;
  }
  50% {
    stroke-dasharray: 24 150;
    stroke-dashoffset: -6;
  }
  100% {
    stroke-dasharray: 12 150;
    stroke-dashoffset: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  html[data-purifier-rail='mini'] .dsh-purifier-rail-spinner-motion,
  html[data-purifier-rail='mini'] .dsh-purifier-rail-spinner-arc {
    animation: none;
  }

  html[data-purifier-rail='mini'] .dsh-purifier-rail-spinner-arc {
    stroke-dasharray: 18 150;
    stroke-dashoffset: -3;
  }
}

/* The card a row shows when the pointer rests on it: everything one row cannot
   say — the whole title, whether the Session is running, how long ago it last
   moved, the folder it lives in, and a line on what the Session is actually
   working on. It stands beside the panel rather than over it, and it never takes
   the pointer: the card is shown while the pointer is on the row, so a card the
   pointer could enter would take that hover off the row that raised it. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-card {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 14;
  box-sizing: border-box;
  display: none;
  flex-direction: column;
  gap: 1px;
  width: max-content;
  /* Wide enough for the summary to be a paragraph rather than a column of two
     words a line. It is a card beside the panel, not a second panel: past this
     the pointer's own row is far enough away that the card stops reading as
     attached to it. */
  max-width: 300px;
  padding: 7px 10px 8px;
  /* No stroke of its own. The card already carries the surface to stand on and
     the shadow to sit above it, and a hairline on a box this small is read as a
     rule drawn down its edge rather than as the edge of a card: the shadow says
     where the card ends, and the surface says what it is standing on. */
  border: 0;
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

/* The summary the model writes: the one line on the card that is not a fact
   from the Session list, so it is set apart from them — a hairline above, the
   card's own gutter, and body ink rather than the tertiary the metadata takes,
   because it is what the card is for. It wraps to four lines and stops there:
   the card stands beside a row, and a paragraph the height of the window is
   no longer a hover card. The hairline is drawn on the line itself rather than
   as a separator element, so a card whose summary never arrives — switched off,
   offline, a Session too new to read — carries no rule with nothing under it. */
html[data-purifier-rail='mini'] .dsh-purifier-rail-card-note {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  margin-top: 6px;
  padding-top: 6px;
  border-top: 0.5px solid var(--dsw-alias-border-l3);
  color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary));
  font-size: 12px;
  line-height: 17px;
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
/* The caret this bundle draws, in the composer and in the three inputs it owns —
   the box the form's sliders are typed into, the search box the settings page
   draws over that form, and the wordmark's own editor in the sidebar. It is
   decoration over a field the shell owns: fixed, placed from a measured box
   rather than by layout, and out of the pointer's path.

   The field's own caret is taken down only while the overlay is up — the
   attribute is written by the script, and removed the moment the overlay stands
   down — so a caret that cannot be placed is the browser's rather than none. */
html [data-composer-input][data-purifier-caret='on'],
html .${CONFIG_CLASS}-input[data-purifier-caret='on'],
html .${CONFIG_CLASS}-searchBox[data-purifier-caret='on'],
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
/* A Workspace group with live work inside: the glyph on its own row says so, and
   that row is the one place the state can stand — a folded group renders none of
   its Session rows, so the running glow, the orb and the dot are all unmounted
   with them.

   The mark is written by the group-run script (src/35-group-run.js), which is the
   only thing that can know: it reads the shell's own Session list rather than this
   document, because a folded group has no rows left to read. Every rule below is
   scoped to that mark, so a group without live work is untouched and the row keeps
   the shell's own glyph, chevron and hover behaviour.

   The state is said once, in one of two shapes, and never twice. Where a breath can
   run — the glow switch on, the platform not asking for less motion — the glyph
   keeps the ink the shell gave it and only its opacity moves, so a lit group is the
   same folder in the same colour, breathing. Where no breath can run, the glyph
   takes the accent and holds it: that is the ink the shell reserves for work in
   progress, and it is what a reader who turned the light off, or who asked their
   system for less motion, is left with.

   Two gates choose between the two shapes, and the sheet is built rather than
   filtered at runtime, so exactly one of them is ever in it: the switch is read as
   the breath's iteration count and as the still rule's presence (src/07-glow.js,
   glowStill), and the platform's own request is the reduce query that rule stands
   behind. The accent is named for the viewer who gets no breath and for no one
   else — where the breath runs, this sheet names no colour at all, which is what
   leaves the shell's ink its own.

   The glyphs themselves are named once, in the script that marks the row, because
   both shapes are drawn on the same two slots. */

/* The breath. It declares no opacity of its own: the trough belongs to the
   keyframes below, and the switch is read as this rule's iteration count — a light
   that is off runs no frame at all, which leaves the glyph at full ink for the
   still rule to colour. */
@media (prefers-reduced-motion: no-preference) {
  ${GROUP_GLYPH} {
    animation: dsh-purifier-group-breathe ${TUNING.glowBreath}s ease-in-out ${glowCycles()};
  }
}

/* The still mark: the accent, held, for whichever of the two gates this viewer
   arrived by. */
${glowStill(GROUP_GLYPH)}

/* The glyph's own swing, narrow on purpose: the icon is what the eye lands on, and
   it stays legible at every point of the cycle. The breath is the whole of the
   state here, which is why it is the animation and not a decoration on one. */
@keyframes dsh-purifier-group-breathe {
  0%, 100% { opacity: 0.72; }
  50% { opacity: 1; }
}
`)

		sheet(() => `
/* The next prompts: a tab sitting on the composer card's top edge, and the panel
   it unfolds.

   The tab is the whole of the collapsed feature, and it is drawn as what it is: a
   tab, the shape a folder wears when something is filed behind it, standing on the
   card's own edge directly above the first character of the draft. It takes the
   card's fill and the card's hairline, drawn on the three sides that are not the
   card — the fourth side is where the two surfaces meet, and a line there would be
   the one thing that made two boxes of one card. It is hung one pixel over the
   card's own top edge so its fill covers that hairline where the two meet, which is
   what makes the silhouette continuous across the seam.

   The tab is also where the card's focus light turns upward. The card's part of
   that line stops at the tab's feet — the tab's fill covers it — and the tab's
   own three free sides carry it up one side, across the top and down the other:
   the same accent at the same 1px, so the line reads as one line with a step in it
   rather than as a line the tab cut.

   The panel is the shell's own menu dress — the surface, the blur, the elevation —
   because what it is is a list of choices, and the composer already has one of
   those hanging above it in the same dress. It hangs above the tab rather than
   replacing it: the tab stays where the reader last saw it, keeps the count of
   what is behind it, and is the control that puts the panel away. Each row leads
   with the kind of move it makes — carry on, check, open — because the three are
   a choice of direction and not three ways of saying one.

   Both are children of a zero-height box pinned to the card's top-left corner.
   'top: 0' is the same line whether the shell's zero-height overlay anchor is the
   containing block or the card itself is, which is what keeps the pair in place
   when the run edge stands the anchor down to 'display: contents' (see the flow
   sheet). */

html [data-composer-card] .dsh-purifier-next {
  /* Where the card's text column starts: the seat measures the field's own left
     edge and padding and writes it here, and the fallback is the composer sheet's
     own 14px, so the tab is on the column even before the first measurement. */
  --dsh-purifier-next-inset: 14px;
  /* The tab's own height, named once: the panel is hung clear of it by this much
     plus a breath, and a height that moved without the panel moving would put the
     two in each other's way. */
  --dsh-purifier-next-tab: 20px;
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 0;
  /* Above the field and the shell's own popups that sit in this slot, below the
     shell's menus, which claim 100 in the same stack. */
  z-index: 3;
}

/* The tab. */
html [data-composer-card] .dsh-purifier-next-tab {
  position: absolute;
  box-sizing: border-box;
  /* The one pixel the tab puts over the card's own top edge: the fill covers the
     hairline the card draws there, so the two surfaces read as one silhouette with
     a tab standing on it rather than as a chip laid against a line. It is also
     where the card's focus light goes out: the tab's own edge carries the light
     up from this foot, so the line is not cut, only stepped. */
  bottom: -1px;
  left: var(--dsh-purifier-next-inset);
  display: flex;
  align-items: center;
  gap: 6px;
  height: var(--dsh-purifier-next-tab);
  max-width: calc(100% - var(--dsh-purifier-next-inset) - 12px);
  margin: 0;
  padding: 0 8px 0 5px;
  border: 0;
  border-top: 0.5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.1));
  border-right: 0.5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.1));
  border-left: 0.5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.1));
  border-radius: 8px 8px 0 0;
  background: var(--dsw-specific-input-major, #fff);
  color: var(--dsw-alias-label-secondary, #61666b);
  font-family: var(--dsw-font-family);
  font-size: 11px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  appearance: none;
  /* The pointer's answer, and the whole of what says this is a control: the fill
     steps toward the label ink, so the tab does not move under the hand. */
  transition: background-color 0.14s ease;
}

/* The raised segment of the card's focus light. The card's line stops at the
   tab's feet, and this is what carries it up and over: the tab's own three free
   sides lit at the same 1px as the card's edge, with the bottom left open where
   the two meet.

   It is drawn on the tab rather than on the card because the tab is what has the
   shape: a pseudo here can wear the tab's radius and its half-pixel hairline and
   meet the card's line at both feet without either sheet copying the other's
   numbers. The box is grown by that half pixel so the light sits on the tab's
   outer edge, and its foot is the border box's own foot, where the card's line
   runs in.

   The ink is the card's accent at 52 rather than the line's full 72: the tab
   stands at the card's leading end, where that line is still fading in, and this
   is the local strength of it. A full-strength arc here would read as a focus
   ring around a control rather than as the card's own light turning a corner.
   The glow is the card's halo at the one scale this 20px shape has room for. */
html [data-composer-card] .dsh-purifier-next-tab::after {
  content: '';
  position: absolute;
  /* The tab's border box: its hairline is 0.5px on the three free sides, and the
     light stands on the outside of that hairline. The foot stays at the border
     box's own bottom, where the card's line runs in. */
  inset: -0.5px -0.5px 0 -0.5px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 52%, transparent);
  border-bottom: 0;
  border-radius: 8px 8px 0 0;
  opacity: 0;
  filter: drop-shadow(0 -3px 8px color-mix(in srgb, var(--dsw-alias-state-business-primary) 28%, transparent));
  pointer-events: none;
  transition: opacity 0.2s var(--ds-ease-in-out, ease);
}

/* The gate is the card's own: the line is the field's focus, so the raised
   segment arrives and leaves with it. */
html [data-composer-card]:has([data-composer-input]:focus) .dsh-purifier-next-tab::after {
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  html [data-composer-card] .dsh-purifier-next-tab::after {
    transition: none;
  }
}

/* Open, the tab takes the panel's own surface: the two stand five pixels apart, and
   a tab that kept the card's fill while the list above it wore the menu's would
   read as two things that happen to be near each other. The keycap says what the
   press does; the fill says which surface the press belongs to. */
html [data-composer-card] .dsh-purifier-next[data-open='true'] .dsh-purifier-next-tab {
  background: var(--dsw-alias-menu-group-header-fill, #f8f9faf0);
}

html [data-composer-card] .dsh-purifier-next-tab:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary, #1b1b1b) 5%, var(--dsw-specific-input-major, #fff));
}

html [data-composer-card] .dsh-purifier-next[data-open='true'] .dsh-purifier-next-tab:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary, #1b1b1b) 6%, var(--dsw-alias-menu-group-header-fill, #f8f9faf0));
}

html [data-composer-card] .dsh-purifier-next-tab:active {
  background: color-mix(in srgb, var(--dsw-alias-label-primary, #1b1b1b) 9%, var(--dsw-specific-input-major, #fff));
}

html [data-composer-card] .dsh-purifier-next-tab:focus-visible {
  outline-offset: -2px;
}

/* While the three are being written. The tab cannot be pressed — there is nothing
   behind it yet — so the pointer is told that, and the label says what is
   happening. */
html [data-composer-card] .dsh-purifier-next-tab[data-busy='true'] {
  cursor: default;
}

html [data-composer-card] .dsh-purifier-next-tab[data-busy='true']:hover {
  background: var(--dsw-specific-input-major, #fff);
}

/* The key that opens the tab, in the composer's own small-chip dress — the same
   chip the completion's ghost ends with, because it is the same key doing the same
   kind of thing one state earlier. */
html [data-composer-card] .dsh-purifier-next-key {
  flex: none;
  min-width: 22px;
  padding: 0 4px;
  border-radius: var(--dsw-radius-xs, 6px);
  background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06));
  color: var(--dsw-alias-label-tertiary, #979da6);
  font-size: 10px;
  line-height: 15px;
  text-align: center;
}

html [data-composer-card] .dsh-purifier-next-label {
  overflow: hidden;
  text-overflow: ellipsis;
}

/* The light: the tab's own band of accent while the answer is out, the same light
   the run edge and the running row carry, at the one angle this shape has room
   for. The accent is the shell's own token and is not named again here — a literal
   beside it would be a second place the colour is decided, which the group's own
   sheet is read for and this one has no reason to spend. It is drawn inside the tab's own radius by an inset overlay rather than as
   a border, so the label stays legible over it in both themes. */
html [data-composer-card] .dsh-purifier-next-light {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background-image: linear-gradient(
    90deg,
    transparent 0%,
    transparent 32%,
    color-mix(in srgb, var(--dsw-alias-state-business-primary) 38%, transparent) 44%,
    var(--dsw-alias-state-business-primary) 50%,
    color-mix(in srgb, var(--dsw-alias-state-business-primary) 38%, transparent) 56%,
    transparent 68%,
    transparent 100%
  );
  background-size: 200% 100%;
  background-position: 0% 50%;
  opacity: 0.4;
  pointer-events: none;
}

@media (prefers-reduced-motion: no-preference) {
  html [data-composer-card] .dsh-purifier-next-light {
    animation: dsh-purifier-next-think 1.8s ease-in-out infinite alternate;
  }
}

/* A reader who asked for less motion keeps the sentence and loses the band: an
   ellipsis already says "not yet", and a gradient held still on a 20px tab is a
   stripe rather than a light. */
@media (prefers-reduced-motion: reduce) {
  html [data-composer-card] .dsh-purifier-next-light {
    display: none;
  }
}

@keyframes dsh-purifier-next-think {
  from { background-position: 0% 50%; }
  to { background-position: 100% 50%; }
}

/* The panel: the shell's menu dress, hung clear of the tab's own top edge. */
html [data-composer-card] .dsh-purifier-next-panel {
  position: absolute;
  box-sizing: border-box;
  bottom: calc(var(--dsh-purifier-next-tab) + 4px);
  left: var(--dsh-purifier-next-inset);
  /* A menu, not a page: wide enough for a message and a title beside it, and never
     wider than the card it hangs from. */
  width: min(520px, calc(100% - var(--dsh-purifier-next-inset) - var(--dsh-purifier-next-inset)));
  padding: 6px;
  border-radius: var(--dsw-radius-lg, 16px);
  background: var(--dsw-specific-menu, #f8f9faf0);
  backdrop-filter: var(--dsw-menu-backdrop-filter, blur(40px) saturate(150%));
  box-shadow: var(--dsw-elevation-panel);
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.1));
  color: var(--dsw-alias-label-primary, #1b1b1b);
  font-family: var(--dsw-font-family);
  font-size: 12px;
  /* Closed, the panel is out of the way in every sense: no pointer, no keys, and
     nothing inside it on the tab order. Visibility is what does the last of
     those — the rows are not focusable but the control in the foot is, and a button
     a Tab can reach inside a panel nobody can see is a focus the reader loses. It
     is stepped rather than faded: the fade is given its own duration to finish in,
     and only then does the panel go. */
  visibility: hidden;
  opacity: 0;
  transform: translateY(6px) scale(0.995);
  transform-origin: bottom left;
  pointer-events: none;
  transition: opacity 0.14s ease, transform 0.18s cubic-bezier(0.2, 0, 0, 1), visibility 0s linear 0.18s;
}

html [data-composer-card] .dsh-purifier-next[data-open='true'] .dsh-purifier-next-panel {
  visibility: visible;
  opacity: 1;
  transform: none;
  pointer-events: auto;
  /* Open, the panel is visible from the first frame: only the closing transition
     waits for the fade it is leaving behind. */
  transition: opacity 0.14s ease, transform 0.18s cubic-bezier(0.2, 0, 0, 1), visibility 0s;
}

/* A reader who asked for less motion gets the panel without the rise: the fade is
   what says something arrived, and the movement is the part that is not needed. */
@media (prefers-reduced-motion: reduce) {
  html [data-composer-card] .dsh-purifier-next-panel {
    transform: none;
    transition: opacity 0.12s linear;
  }
}

html [data-composer-card] .dsh-purifier-next-rows {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

/* One of the three. The row is the target, the whole of it, including the space
   the keycap sits in: the pointer aims at a sentence, not at a line of it. */
html [data-composer-card] .dsh-purifier-next-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  box-sizing: border-box;
  padding: 7px 8px 8px 10px;
  border-radius: var(--dsw-radius-md, 12px);
  cursor: pointer;
  transition: background-color 0.1s ease;
}

html [data-composer-card] .dsh-purifier-next-row[data-active='true'] {
  background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06));
}

/* The head of a row: which of the three directions the message is, and the two to
   four words the model gave it. The kind is the reason a reader is choosing
   rather than rereading — three paraphrases of "carry on" have no head to tell
   apart — so it is drawn on the line the eye scans first, ahead of the title. */
html [data-composer-card] .dsh-purifier-next-head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

/* The kind, as a caption chip: the shell's smallest chip dress, because it is
   metadata about the row rather than the row's own sentence. It is quiet on
   purpose — it says which box the message came out of, and the message is what
   the reader is deciding on. */
html [data-composer-card] .dsh-purifier-next-kind {
  flex: none;
  padding: 0 4px;
  border-radius: var(--dsw-radius-xs, 6px);
  background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06));
  color: var(--dsw-alias-label-tertiary, #979da6);
  font-size: 10px;
  font-weight: 400;
  line-height: 15px;
  white-space: nowrap;
}

/* The move the message makes, in the shell's own title weight — the line a reader
   scans to choose, with the message itself under it to read once chosen. */
html [data-composer-card] .dsh-purifier-next-title {
  display: block;
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary, #1b1b1b);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* The message, at two lines and never more: a suggestion that has to be scrolled
   to be read is longer than a suggestion, and the reader can open the whole of it
   by taking it into the draft. */
html [data-composer-card] .dsh-purifier-next-text {
  display: -webkit-box;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary, #61666b);
  font-size: 12px;
  line-height: 18px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

html [data-composer-card] .dsh-purifier-next-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

/* The digit that takes the row, at the trailing edge the way the shell's own menus
   put a shortcut there. */
html [data-composer-card] .dsh-purifier-next-index {
  flex: none;
  box-sizing: border-box;
  min-width: 16px;
  height: 16px;
  margin-top: 1px;
  padding: 0 4px;
  border-radius: var(--dsw-radius-xs, 6px);
  background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06));
  color: var(--dsw-alias-label-caption, #adb2b8);
  font-size: 10px;
  line-height: 16px;
  text-align: center;
}

html [data-composer-card] .dsh-purifier-next-row[data-active='true'] .dsh-purifier-next-index {
  background: var(--dsw-alias-interactive-bg-active, rgba(38, 49, 72, 0.1));
  color: var(--dsw-alias-label-secondary, #61666b);
}

/* The foot: what the keys do, and the one control that asks for three others. It
   is a hairline under the rows rather than a second surface, because it belongs to
   the list rather than sitting beside it. */
html [data-composer-card] .dsh-purifier-next-foot {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 4px;
  padding: 7px 8px 2px;
  border-top: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.04));
  color: var(--dsw-alias-label-caption, #adb2b8);
  font-size: 11px;
  line-height: 16px;
}

html [data-composer-card] .dsh-purifier-next-hints {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
}

html [data-composer-card] .dsh-purifier-next-kbd {
  padding: 0 4px;
  border-radius: var(--dsw-radius-xs, 6px);
  background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06));
  color: var(--dsw-alias-label-tertiary, #979da6);
  font-size: 10px;
  line-height: 15px;
}

/* Ask for three others: a text control rather than a disc, because what it does is
   named better than it is drawn, and it is the one thing in the panel that is not
   one of the three. */
html [data-composer-card] .dsh-purifier-next-again {
  flex: none;
  margin-left: auto;
  padding: 2px 7px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary, #61666b);
  font-family: inherit;
  font-size: 11px;
  line-height: 16px;
  cursor: pointer;
  appearance: none;
  transition: background-color 0.1s ease, color 0.1s ease;
}

html [data-composer-card] .dsh-purifier-next-again:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06));
  color: var(--dsw-alias-label-primary, #1b1b1b);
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

/* The layer the seat draws in: a zero-height line pinned to the card's top edge,
   full width. It draws that line itself rather than filling the floating overlay
   box it is rendered in, because that box is not always the line: the run edge
   stands the overlay box down so it can span the card, and a layer at 'inset: 0'
   would then fill the whole card and drop the console's foot to the card's
   bottom. Pinned to the top with no height, it is the same line in either box. It
   takes no pointer of its own — the hint is not a control — and the console hands
   it back where it is read. */
.dsh-purifier-cmd-layer {
	position: absolute;
	inset: 0 0 auto;
	height: 0;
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
   under it, at the same 18px inside the 28px box the send mark takes, and in
   the same hand — the shell's own chevron, on its 16-unit grid at the regular
   one-unit stroke, drawn tall enough to stand as large as the send arrow. The
   press is taken by script and runs the line; this is only what it looks
   like. */
html [data-composer-card][data-dsh-purifier-cmd] [class*='_standardControls'] ~ [class*='_primary'] {
	--dsh-purifier-run-mark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1'%3E%3Cpath d='M3 13.5 7.79289 8.70711C8.18342 8.31658 8.18342 7.68342 7.79289 7.29289L3 2.5'/%3E%3Cpath d='M10 13.5h3.5'/%3E%3C/svg%3E");
}

html [data-composer-card][data-dsh-purifier-cmd] [class*='_standardControls'] ~ [class*='_primary']::before {
	-webkit-mask: var(--dsh-purifier-run-mark) center / 18px 18px no-repeat;
	mask: var(--dsh-purifier-run-mark) center / 18px 18px no-repeat;
}

/* A command line to run is something to run even when it is one character
   long, so the corner keeps the reader's full ink rather than standing down to
   the 40% the shell gives a composer with nothing to send. */
html [data-composer-card][data-dsh-purifier-cmd] [class*='_standardControls'] ~ [class*='_primary']:disabled {
	opacity: 1;
}
`)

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

/* The side conversation's two lines: where /side says that a side conversation
   did not happen, and where the pane says that the conversation it holds could
   not be read. The conversation itself is not drawn here — it is the shell's own
   conversation, in a tab of the right column — so the only surface this bundle
   paints is text.
   
   The refusal wears the shell's own quiet type in the row it stands in: the
   composer dock, beside the turn stats, exactly like the vim layer's status
   line. A blank Session renders no dock, and there the line parks in the frame's
   bottom-right corner as the same quiet text. */
.dsh-purifier-side,
.dsh-purifier-side * {
  box-sizing: border-box;
}

/* The seat the shell's composer dock renders: one item of that row, and nothing
   of its own. A refusal is a sentence and never a gesture: there is nothing to
   click, because the thing that did not happen left nothing behind to click. */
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

/* The pane's own notice, when the address behind the tab has no conversation to
   resolve to. It is the tab body's whole content in that case, so it centres in
   the pane the way the shell's own empty-pane notices do, in the column's type. */
.dsh-purifier-side-pane {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 0 20px;
  color: var(--dsw-alias-label-tertiary, #8a8a8a);
  font-family: var(--dsw-font-family, inherit);
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  line-height: 1.5;
  text-align: center;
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
  display: inline-flex;
  align-items: center;
  gap: 6px;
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

/* The scan's waiting face: the control keeps its place and its ink, and says
   the two things a pressed control can honestly say — it is still holding the
   work, and the work has a name. Disabled, it would have faded to half ink and
   read as unavailable, which is the opposite of what a scan in flight is. */
.${IMPORT_CLASS}-scan[data-busy='true']:disabled {
  opacity: 1;
  cursor: progress;
  color: var(--dsw-alias-label-secondary);
}

/* The ring is the shell's spinner at 12px: a track at a quarter ink under an
   arc that both turns and lengthens. It is the same glyph the rail draws for a
   running session, so "this is working" is one language across the bundle. */
.${IMPORT_CLASS}-spin {
  display: inline-flex;
  flex: none;
  color: var(--dsw-alias-label-tertiary);
}

.${IMPORT_CLASS}-scan[data-busy='true'] .${IMPORT_CLASS}-spin {
  color: var(--dsw-alias-label-secondary);
}

.${IMPORT_CLASS}-spinRing {
  display: block;
  width: 12px;
  height: 12px;
}

.${IMPORT_CLASS}-spinTrack,
.${IMPORT_CLASS}-spinArc {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.5;
  stroke-linecap: round;
}

.${IMPORT_CLASS}-spinTrack {
  opacity: 0.22;
}

.${IMPORT_CLASS}-spinArc {
  stroke-dasharray: 12 52;
  transform-box: view-box;
  transform-origin: 50% 50%;
  animation:
    dsh-purifier-import-turn 0.9s linear infinite,
    dsh-purifier-import-dash 1.4s ease-in-out infinite;
}

@keyframes dsh-purifier-import-turn {
  to { transform: rotate(360deg); }
}

@keyframes dsh-purifier-import-dash {
  0%, 100% { stroke-dasharray: 12 52; }
  50% { stroke-dasharray: 32 52; }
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

/* ------------------------------------------------------- the first scan */

/* The list has not been answered yet, and these three rows hold its shape so
   the panel does not open at the height of its head and then grow. They are
   bars rather than sentences on purpose: the sentence is the status line's,
   and a placeholder that spoke would say the same thing twice. */
.${IMPORT_CLASS}-skeleton {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.${IMPORT_CLASS}-bone {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 5px 8px;
}

.${IMPORT_CLASS}-boneTick,
.${IMPORT_CLASS}-boneLine,
.${IMPORT_CLASS}-boneGo {
  display: block;
  background: var(--dsw-alias-interactive-bg-hover);
}

.${IMPORT_CLASS}-boneTick {
  flex: none;
  width: 13px;
  height: 13px;
  border-radius: 3px;
}

.${IMPORT_CLASS}-boneText {
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex: 1 1 auto;
  min-width: 0;
}

.${IMPORT_CLASS}-boneLine {
  height: 8px;
  border-radius: 3px;
}

.${IMPORT_CLASS}-boneLine[data-line='title'] {
  width: 46%;
}

.${IMPORT_CLASS}-boneLine[data-line='meta'] {
  width: 68%;
  height: 6px;
  opacity: 0.72;
}

.${IMPORT_CLASS}-boneGo {
  flex: none;
  width: 46px;
  height: 16px;
  border-radius: var(--dsw-radius-sm);
}

/* The three rows breathe in step, a sixteenth of a second apart: enough to
   read as a list being filled rather than three bars flickering together,
   slow enough that it does not compete with the ring above it. */
@media (prefers-reduced-motion: no-preference) {
  .${IMPORT_CLASS}-bone {
    animation: dsh-purifier-import-breathe 1.6s ease-in-out infinite;
  }

  .${IMPORT_CLASS}-bone:nth-child(2) {
    animation-delay: 0.16s;
  }

  .${IMPORT_CLASS}-bone:nth-child(3) {
    animation-delay: 0.32s;
  }
}

@keyframes dsh-purifier-import-breathe {
  0%, 100% { opacity: 0.55; }
  50% { opacity: 1; }
}

/* ------------------------------------------------------ the master tick */

/* The row above the rows: one box for the whole list.

   A batch is one gesture repeated, and the list holds up to twenty-five
   sessions — twenty-five clicks before the foot offers a batch at all. The
   master stands exactly where the rows' own ticks stand: the same 8px inset,
   the same 12px gap, the same platform checkbox, so the column of boxes it
   heads reads as one column and the words after it start on the rows' own
   title edge.

   It stands outside the list's scroller rather than as its first row. A reader
   who has scrolled to the twenty-fifth session is still deciding about all of
   them, and a tick that scrolls away is a tick they have to hunt for. The
   hairline under it is the panel's one divider rather than the edge of a
   control, and it answers one question at a glance: this box is not a row's.
   Above it the list is one thing; below it the list is the rows. */
.${IMPORT_CLASS}-all {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 5px 0;
  border-bottom: 0.5px solid var(--dsw-alias-settings-card-stroke);
  transition: opacity 120ms var(--ds-ease-in-out, ease);
}

/* A rescan dims it with the rows it speaks for: one answer old, not absent. */
.${IMPORT_CLASS}-all[data-busy='true'] {
  opacity: 0.5;
}

.${IMPORT_CLASS}-pickAll {
  flex: none;
  margin: 0 0 0 8px;
  accent-color: var(--dsw-alias-state-business-primary);
  cursor: pointer;
}

.${IMPORT_CLASS}-pickAll:disabled {
  cursor: default;
}

/* The words are the state: unticked the control offers the whole list, ticked
   it offers to undo it. Quieter than a row's title, because it is a statement
   about the list rather than an entry in it. */
.${IMPORT_CLASS}-allLabel {
  min-width: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
  user-select: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.${IMPORT_CLASS}-allLabel:hover {
  color: var(--dsw-alias-label-primary);
}

.${IMPORT_CLASS}-pickAll:disabled + .${IMPORT_CLASS}-allLabel {
  cursor: default;
  color: var(--dsw-alias-label-caption);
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
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  transition: opacity 120ms var(--ds-ease-in-out, ease);
}

/* A rescan keeps the rows the reader is looking at — they are still the rows
   the buttons under them act on — and dims them instead of replacing them with
   the bones: the list is one answer old, not absent. */
.${IMPORT_CLASS}-list[data-busy='true'] {
  opacity: 0.5;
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

/* The row's text needs a class of its own. Sharing the row class with the li
   meant the li's align-items: center reached this column as well, and a centred
   column shrinks each line to its content: a long path then starts under the
   checkbox and runs off both ends of the list, and a short title floats to the
   middle of the row. Stretching is what keeps both lines on the same left edge,
   each one ending in an ellipsis when it is too long. */
.${IMPORT_CLASS}-rowText {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 1px;
  flex: 1 1 auto;
  min-width: 0;
  text-align: start;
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

/* The status line is the panel's one sentence at a time: while a scan is out
   it is the long one — what is being read, and that it takes a moment — and
   once the answer is here it is the count or the refusal. The ring sits before
   the words rather than inside them, so the line keeps the single text node a
   screen reader announces. */
.${IMPORT_CLASS}-status {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1 1 auto;
  min-width: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}

.${IMPORT_CLASS}-statusText {
  min-width: 0;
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

.${IMPORT_CLASS}-status[data-state='busy'] {
  color: var(--dsw-alias-label-secondary);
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

/* A reader who asked for less motion keeps a still arc: a gap in a track still
   says "not finished", and the status line says it in words as well. */
@media (prefers-reduced-motion: reduce) {
  .${IMPORT_CLASS}-spinArc {
    animation: none;
    stroke-dasharray: 20 52;
  }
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

		sheet(() => `
/* The yolo switch in the composer dock: one item of the shell's own row, beside
   the turn stats and the vim status line. It is the same knob the configuration
   form draws, put where the reader already is, because the moment this switch is
   wanted is the moment a question is about to be asked.

   It stays quiet on purpose. The dock is a status row, not a toolbar: the
   capsule reads as a caption, takes the shell's own quiet type, and only lifts
   its colour when the pointer is on it. Two states, one accent — an "on" switch
   tints and an "off" one does not, because off is the default and needs no
   announcing. */
.dsh-purifier-yolo,
.dsh-purifier-yolo * {
  box-sizing: border-box;
}

.dsh-purifier-yolo {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
  margin: 0;
  padding: 1px 8px;
  border: 1px solid var(--dsw-alias-border-secondary, rgba(128, 128, 128, 0.28));
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #8a8a8a);
  font-family: var(--dsw-font-family, inherit);
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 2px);
  line-height: calc(18px + var(--dsh-content-font-delta-secondary, 0px));
  letter-spacing: 0.02em;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  transition: color 120ms ease, border-color 120ms ease, background-color 120ms ease;
}

.dsh-purifier-yolo:hover {
  color: var(--dsw-alias-label-secondary, #cfd3d6);
  border-color: var(--dsw-alias-border-primary, rgba(128, 128, 128, 0.45));
}

.dsh-purifier-yolo:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe);
  outline-offset: 1px;
}

/* The name is the quiet half: it says which switch this is and never changes. */
.dsh-purifier-yolo-label {
  opacity: 0.85;
}

/* The state is the half that carries the fact, so it is the half that is tinted
   when the switch is on. Off keeps the capsule's own quiet grey. */
.dsh-purifier-yolo-state {
  font-variant-numeric: tabular-nums;
}

.dsh-purifier-yolo[data-on='true'] {
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 45%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 10%, transparent);
}

.dsh-purifier-yolo[data-on='true']:hover {
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 65%, transparent);
}

/* A reader who asked for less motion gets none of the transition. */
@media (prefers-reduced-motion: reduce) {
  .dsh-purifier-yolo {
    transition: none;
  }
}
`)

		sheet(() => `
/* The Fleet panel's graph: the plan a purifier core run executes, in the band
   above dsh-context's agent family. The band is part of the panel rather than a
   page of its own, so it takes the panel's material — a layer under the page's
   base, one hairline below — and the view keeps its own background and padding.
   The chips are small on purpose: the panel is a column, and a graph that needs
   a horizontal scroll to read is still better than a list that has no edges. */

.dsh-purifier-fleet {
	display: flex;
	flex-direction: column;
	width: 100%;
	height: 100%;
	min-height: 0;
}

.dsh-purifier-fleet-body {
	display: flex;
	flex: 1 1 auto;
	flex-direction: column;
	min-height: 0;
}

.dsh-purifier-fleet-body > * {
	flex: 1 1 auto;
	min-height: 0;
}

.dsh-purifier-graph {
	flex: none;
	box-sizing: border-box;
	padding: 9px 12px 11px;
	border-bottom: 0.5px solid var(--dsw-alias-border-l1);
	background: var(--dsw-alias-bg-layer-1);
}

.dsh-purifier-graph-head {
	display: flex;
	align-items: center;
	gap: 6px;
	min-width: 0;
}

.dsh-purifier-graph-title {
	flex: none;
	color: var(--dsw-alias-label-secondary);
	font-size: 11px;
	font-weight: 600;
	line-height: 18px;
}

.dsh-purifier-graph-mode {
	flex: none;
	padding: 0 5px;
	border-radius: var(--dsw-radius-xs);
	background: var(--dsw-alias-interactive-bg-hover);
	color: var(--dsw-alias-label-secondary);
	font-size: 10px;
	line-height: 16px;
}

.dsh-purifier-graph-count {
	margin-left: auto;
	color: var(--dsw-alias-label-secondary);
	font-variant-numeric: tabular-nums;
	font-size: 10.5px;
	line-height: 18px;
}

.dsh-purifier-graph-phase {
	flex: none;
	color: var(--dsw-alias-label-tertiary);
	font-size: 10.5px;
	line-height: 18px;
}

.dsh-purifier-graph-phase[data-phase='running'],
.dsh-purifier-graph-phase[data-phase='verifying'] {
	color: var(--dsw-alias-state-business-primary);
}

.dsh-purifier-graph-toggle {
	display: grid;
	flex: none;
	place-items: center;
	width: 20px;
	height: 20px;
	margin-right: -4px;
	padding: 0;
	border: 0;
	border-radius: var(--dsw-radius-xs);
	background: none;
	color: var(--dsw-alias-label-tertiary);
	cursor: pointer;
}

.dsh-purifier-graph-toggle:hover,
.dsh-purifier-graph-toggle:focus-visible {
	background: var(--dsw-alias-interactive-bg-hover);
	color: var(--dsw-alias-label-secondary);
}

.dsh-purifier-graph-chevron {
	width: 5px;
	height: 5px;
	margin-bottom: 2px;
	border-right: 1.25px solid currentColor;
	border-bottom: 1.25px solid currentColor;
	transform: rotate(45deg);
	transition: transform 0.12s;
}

.dsh-purifier-graph-toggle[aria-expanded='true'] .dsh-purifier-graph-chevron {
	margin-bottom: 0;
	margin-top: 2px;
	transform: rotate(-135deg);
}

.dsh-purifier-graph-objective {
	display: -webkit-box;
	overflow: hidden;
	margin-top: 2px;
	color: var(--dsw-alias-label-secondary);
	font-size: 11px;
	line-height: 15px;
	overflow-wrap: anywhere;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
}

.dsh-purifier-graph-viewport {
	max-height: min(300px, 42vh);
	margin-top: 8px;
	overflow: auto;
	overscroll-behavior: contain;
	scrollbar-width: thin;
}

.dsh-purifier-graph-stage {
	position: relative;
	margin: 0;
}

.dsh-purifier-graph-links {
	position: absolute;
	inset: 0;
	pointer-events: none;
	overflow: visible;
}

/* One edge, drawn in the structural ink; a settled parent leaves a trace in the
   success ink, and an edge into a node that is out is the accent and dashed. */
.dsh-purifier-graph-link {
	fill: none;
	stroke: var(--dsw-alias-border-l3);
	stroke-width: 1;
	stroke-opacity: 0.75;
	stroke-linejoin: round;
	stroke-linecap: round;
}

.dsh-purifier-graph-link[data-state='success'] {
	stroke: color-mix(in srgb, var(--dsw-alias-state-success-primary) 42%, var(--dsw-alias-border-l3));
}

.dsh-purifier-graph-link[data-live='true'] {
	stroke: var(--dsw-alias-state-business-primary);
	stroke-opacity: 0.85;
	stroke-dasharray: 2 4;
}

.dsh-purifier-graph-node {
	position: absolute;
	display: flex;
	box-sizing: border-box;
	align-items: center;
	gap: 4px;
	padding: 0 6px;
	overflow: hidden;
	border: 0.5px solid var(--dsw-alias-border-l2);
	border-radius: 7px;
	background: var(--dsw-alias-bg-layer-2);
	color: var(--dsw-alias-label-primary);
	font-size: 10.5px;
	line-height: 1;
	cursor: default;
	transition: border-color 0.12s, background-color 0.12s;
}

.dsh-purifier-graph-node:hover {
	border-color: var(--dsw-alias-label-tertiary);
	background: var(--dsw-alias-bg-layer-3);
}

.dsh-purifier-graph-dot {
	flex: none;
	width: 6px;
	height: 6px;
	border-radius: 50%;
	background: var(--dsw-alias-label-caption);
}

.dsh-purifier-graph-node[data-state='running'] .dsh-purifier-graph-dot {
	background: var(--dsw-alias-state-business-primary);
	animation: dsh-purifier-graph-breath 1.6s ease-in-out ${glowCycles()};
}

.dsh-purifier-graph-node[data-state='success'] .dsh-purifier-graph-dot {
	background: var(--dsw-alias-state-success-primary);
}

.dsh-purifier-graph-node[data-state='partial'] .dsh-purifier-graph-dot,
.dsh-purifier-graph-node[data-state='unverified'] .dsh-purifier-graph-dot {
	background: var(--dsw-alias-state-warn-primary);
}

.dsh-purifier-graph-node[data-state='failure'] .dsh-purifier-graph-dot,
.dsh-purifier-graph-node[data-state='blocked'] .dsh-purifier-graph-dot {
	background: var(--dsw-alias-state-error-primary);
}

.dsh-purifier-graph-node[data-state='blocked'] .dsh-purifier-graph-dot {
	opacity: 0.55;
}

.dsh-purifier-graph-node[data-state='running'] {
	border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 55%, var(--dsw-alias-border-l2));
}

.dsh-purifier-graph-node[data-state='success'] {
	border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 30%, var(--dsw-alias-border-l2));
}

.dsh-purifier-graph-node[data-state='failure'] {
	border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 48%, var(--dsw-alias-border-l2));
}

.dsh-purifier-graph-node[data-state='skipped'],
.dsh-purifier-graph-node[data-state='blocked'] {
	color: var(--dsw-alias-label-secondary);
}

.dsh-purifier-graph-id {
	min-width: 0;
	overflow: hidden;
	font-family: var(--ds-font-family-code);
	letter-spacing: -0.01em;
	white-space: nowrap;
	text-overflow: ellipsis;
}

.dsh-purifier-graph-attempts {
	flex: none;
	color: var(--dsw-alias-label-tertiary);
	font-size: 9px;
}

@keyframes dsh-purifier-graph-breath {
	0%, 100% { opacity: 1; }
	50% { opacity: 0.35; }
}

@media (prefers-reduced-motion: reduce) {
	.dsh-purifier-graph-node[data-state='running'] .dsh-purifier-graph-dot {
		animation: none;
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
  <path d="M97 55 67 73 67 183 97 201" fill="none" stroke="#F1F5F2" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M159 55 189 73 189 183 159 201" fill="none" stroke="#C8D0CD" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <!-- ink -->
  <path d="M128 96 156 112 156 144 128 160 100 144 100 112Z" fill="none" stroke="#4FCF95" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M128 116 142 124 142 140 128 148 114 140 114 124Z" fill="#CFF6E4"/>
</svg>`,
				mark: `<path d="M128 96 156 112 156 144 128 160 100 144 100 112Z" fill="none" stroke="#4FCF95" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M128 116 142 124 142 140 128 148 114 140 114 124Z" fill="#CFF6E4"/>`,
			},
			{
				id: 'ptc',
				names: ['PTC mode', 'PTC 模式'],
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">PTC mode</title>
  <desc id="desc">The purifier core brackets around three cyan bars, each shorter than the last: many calls in, one result out.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <path d="M97 55 67 73 67 183 97 201" fill="none" stroke="#F1F5F2" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M159 55 189 73 189 183 159 201" fill="none" stroke="#C8D0CD" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <!-- ink -->
  <path d="M98 108 158 108" fill="none" stroke="#2FB6CC" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M108 128 148 128" fill="none" stroke="#5FD8E8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M118 148 138 148" fill="none" stroke="#C6F4FB" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
</svg>`,
				mark: `<path d="M98 108 158 108" fill="none" stroke="#2FB6CC" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M108 128 148 128" fill="none" stroke="#5FD8E8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M118 148 138 148" fill="none" stroke="#C6F4FB" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>`,
			},
			{
				id: 'minimal',
				names: ['Minimal mode', '极简模式'],
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Minimal mode</title>
  <desc id="desc">The purifier core brackets around a single small grey shard: the fewest moving parts the core will run with.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <path d="M97 55 67 73 67 183 97 201" fill="none" stroke="#F1F5F2" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M159 55 189 73 189 183 159 201" fill="none" stroke="#C8D0CD" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <!-- ink -->
  <path d="M128 102 150 128 128 154 106 128Z" fill="none" stroke="#9AA8B2" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M128 118 139 128 128 138 117 128Z" fill="#E7EDF2"/>
</svg>`,
				mark: `<path d="M128 102 150 128 128 154 106 128Z" fill="none" stroke="#9AA8B2" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M128 118 139 128 128 138 117 128Z" fill="#E7EDF2"/>`,
			},
			{
				id: 'cordis',
				names: ['Creator mode', '创造模式'],
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Creator mode</title>
  <desc id="desc">The purifier core brackets around a rose plus: one more thing added to the shell, written for it.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <path d="M97 55 67 73 67 183 97 201" fill="none" stroke="#F1F5F2" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M159 55 189 73 189 183 159 201" fill="none" stroke="#C8D0CD" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <!-- ink -->
  <path d="M108 128 148 128" fill="none" stroke="#E469A8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M128 108 128 148" fill="none" stroke="#F3A9CE" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
</svg>`,
				mark: `<path d="M108 128 148 128" fill="none" stroke="#E469A8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M128 108 128 148" fill="none" stroke="#F3A9CE" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>`,
			},
			{
				id: 'protoss',
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Protoss mode</title>
  <desc id="desc">A single amber menu row: the line, one agent and one loop.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <!-- ink -->
  <rect x="58" y="118" width="140" height="20" rx="10" fill="none" stroke="#E0A33C" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="122" width="34" height="12" rx="6" fill="#F6D79A"/>
</svg>`,
				mark: `<rect x="58" y="118" width="140" height="20" rx="10" fill="none" stroke="#E0A33C" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="122" width="34" height="12" rx="6" fill="#F6D79A"/>`,
			},
			{
				id: 'zerg',
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Zerg mode</title>
  <desc id="desc">Three equal violet menu rows joined by nothing: independent workers, fanned out at once.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <!-- ink -->
  <rect x="58" y="62" width="140" height="20" rx="10" fill="none" stroke="#9A7BE0" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="66" width="34" height="12" rx="6" fill="#D7C8F7"/>
  <rect x="58" y="118" width="140" height="20" rx="10" fill="none" stroke="#9A7BE0" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="122" width="34" height="12" rx="6" fill="#D7C8F7"/>
  <rect x="58" y="174" width="140" height="20" rx="10" fill="none" stroke="#9A7BE0" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="178" width="34" height="12" rx="6" fill="#D7C8F7"/>
</svg>`,
				mark: `<rect x="58" y="62" width="140" height="20" rx="10" fill="none" stroke="#9A7BE0" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="66" width="34" height="12" rx="6" fill="#D7C8F7"/>
  <rect x="58" y="118" width="140" height="20" rx="10" fill="none" stroke="#9A7BE0" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="122" width="34" height="12" rx="6" fill="#D7C8F7"/>
  <rect x="58" y="174" width="140" height="20" rx="10" fill="none" stroke="#9A7BE0" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="81" y="178" width="34" height="12" rx="6" fill="#D7C8F7"/>`,
			},
			{
				id: 'terran',
				tile: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">
  <title id="title">Terran mode</title>
  <desc id="desc">Three blue menu rows hanging off one darker rail: ordered steps, joined by explicit edges.</desc>

  <rect width="256" height="256" rx="56" fill="#111516"/>
  <!-- ink -->
  <rect x="52" y="56" width="22" height="144" rx="11" fill="#2B3138"/>
  <rect x="84" y="62" width="112" height="20" rx="10" fill="none" stroke="#4E86D8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="107" y="66" width="27" height="12" rx="6" fill="#A8C6F2"/>
  <rect x="84" y="118" width="112" height="20" rx="10" fill="none" stroke="#4E86D8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="107" y="122" width="27" height="12" rx="6" fill="#A8C6F2"/>
  <rect x="84" y="174" width="112" height="20" rx="10" fill="none" stroke="#4E86D8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="107" y="178" width="27" height="12" rx="6" fill="#A8C6F2"/>
</svg>`,
				mark: `<rect x="52" y="56" width="22" height="144" rx="11" fill="#2B3138"/>
  <rect x="84" y="62" width="112" height="20" rx="10" fill="none" stroke="#4E86D8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="107" y="66" width="27" height="12" rx="6" fill="#A8C6F2"/>
  <rect x="84" y="118" width="112" height="20" rx="10" fill="none" stroke="#4E86D8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="107" y="122" width="27" height="12" rx="6" fill="#A8C6F2"/>
  <rect x="84" y="174" width="112" height="20" rx="10" fill="none" stroke="#4E86D8" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
  <rect x="107" y="178" width="27" height="12" rx="6" fill="#A8C6F2"/>`,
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
		 * The search box the settings page draws over the sections, the count of
		 * what it found, and the control that empties it again.
		 *
		 * It is one row above the form rather than a filter somewhere else,
		 * because the thing a reader is looking for when they arrive at a page
		 * this long is one knob, and the fastest way to it is to type what it is
		 * called. The count under the box is what tells them the query landed at
		 * all: a section that vanished without a word looks like a page that
		 * broke.
		 *
		 * The magnifier is drawn here rather than imported — the bundle's only
		 * externals are React and its jsx runtime, so the shell's own icon set is
		 * not reachable from this file.
		 * @param query - what stands in the box.
		 * @param hits - the knobs the query found, or null when there is no query.
		 * @param strings - the form's words in the reader's language.
		 * @param onQuery - what a keystroke, the clear control and Escape call.
		 * @returns the row.
		 */
		function searchRow(query, hits, strings, onQuery) {
			return jsxs('div', {
				className: `${CONFIG_CLASS}-search`,
				children: [
					jsxs('div', {
						className: `${CONFIG_CLASS}-searchField`,
						children: [
							jsxs('svg', {
								className: `${CONFIG_CLASS}-searchIcon`,
								viewBox: '0 0 16 16',
								'aria-hidden': 'true',
								children: [
									jsx('circle', { cx: 7, cy: 7, r: 4.5 }, 'glass'),
									jsx('path', { d: 'M10.6 10.6 14 14' }, 'handle'),
								],
							}, 'icon'),
							jsx('input', {
								className: `${CONFIG_CLASS}-searchBox`,
								type: 'search',
								value: query,
								placeholder: strings.search,
								'aria-label': strings.searchLabel,
								onChange: (event) => onQuery(event.target.value),
								onKeyDown: (event) => {
									if (event.key !== 'Escape' || query === '') return
									// Escape empties a box that has something in it, and leaves
									// the panel standing: the shell's own modal layer reads
									// Escape only when nothing has claimed it, so the empty
									// box below is what a second Escape closes the panel with.
									event.preventDefault()
									onQuery('')
								},
							}, 'box'),
							query === '' ? null : jsx('button', {
								type: 'button',
								className: `${CONFIG_CLASS}-searchClear`,
								title: strings.searchClear,
								'aria-label': strings.searchClear,
								onClick: () => onQuery(''),
								children: '×',
							}, 'clear'),
						],
					}, 'field'),
					// The count is a live region and stands in the page whether or not
					// there is a query, because a region that arrives with its text
					// already in it is a region assistive technology says nothing about.
					jsx('p', {
						className: `${CONFIG_CLASS}-searchNote`,
						role: 'status',
						children: hits === null ? '' : hits.size === 0 ? strings.noMatch : strings.matches(hits.size),
					}, 'note'),
				],
			}, 'search')
		}

		/**
		 * The bundle's configuration, as the Plugins page renders it: one section
		 * per group of knobs, one field per knob, and every edit live — the
		 * stylesheet, the orb and the gaze follow in the same frame — while the
		 * write that persists it follows on a short debounce, so a drag is one
		 * entry in the profile patch rather than sixty. Save is what writes without
		 * waiting, and what retries a write the host refused.
		 *
		 * A seat that asks for it with `search` also gets the box over the
		 * sections: what it types narrows the form to the knobs it finds, and
		 * empty query being the form as it ships. Only the sections are filtered —
		 * the actions row, the import panel and the live line are not knobs, and a
		 * page that hid its Save button while a query stood would be hiding what a
		 * refused write has to say.
		 * @param props - the slot's owner props, plus the injected namespace scope.
		 * @returns the form, or null where the page asks only for a summary line.
		 */
		function PurifierConfig(props) {
			const scope = props.scope
			const state = useConfigState(scope)
			const language = useFormLanguage()
			const [draft, setDraft] = useState(null)
			const [, bump] = useState(0)
			// What stands in the search box. The state is taken whether or not this
			// seat draws the box, because hooks are unconditional: the box is what
			// the seat asks for, and a seat that does not ask for one has no way to
			// put anything in it.
			const [query, setQuery] = useState('')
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
			// The search: this seat draws the box, and what stands in it is the one
			// thing that can narrow the form. `hits` is null while there is no
			// query — no filter at all — and the empty set is a query that found
			// nothing, which the row says in words.
			const searching = props.search === true
			const hits = searching ? formSearchHits(query, language) : null
			const stands = (key) => hits === null || hits.has(key)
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
					searching ? searchRow(query, hits, strings, setQuery) : null,
					FORM_GROUPS.map((group) => {
						const copy = pick(group, language)
						const fields = FORM_FIELDS.filter((field) => field.group === group.id && stands(field.key))
						// A section left with nothing to show goes with it: the query
						// is what the page is about while one stands, and thirteen
						// headings over no fields are not an answer to anything.
						if (fields.length === 0) return null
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
									children: fields.map((field) => configField(field, view)),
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
				scanning: 'Scanning…',
				scanHint: 'Reading the sessions the other agents kept on this machine — this can take a moment…',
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
				selectAll: (count) => `Select all (${count})`,
				clearAll: 'Clear all',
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
				scanning: '扫描中…',
				scanHint: '正在读取本机其他 agent 的会话，可能要等一会儿…',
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
				selectAll: (count) => `全选（${count}）`,
				clearAll: '取消全选',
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
		 * The ring that turns while the panel is waiting on the host.
		 *
		 * A scan walks every other agent's transcript tree, so it is the one
		 * thing this panel does that is not over by the next frame. The ring is
		 * the shell's own spinner — a track at a quarter ink under an arc that
		 * both turns and lengthens — drawn at the 12px the scan's line box can
		 * hold, so the wait reads the same in the bar, in the foot's status
		 * line, and in the rail's running rows above.
		 * @returns the ring, hidden from a reader that cannot see it.
		 */
		function importSpin() {
			return jsx('span', {
				className: `${IMPORT_CLASS}-spin`,
				'aria-hidden': 'true',
				children: jsx('svg', {
					className: `${IMPORT_CLASS}-spinRing`,
					viewBox: '0 0 24 24',
					width: 12,
					height: 12,
					focusable: 'false',
					children: [
						jsx('circle', { className: `${IMPORT_CLASS}-spinTrack`, cx: 12, cy: 12, r: 9 }, 'track'),
						jsx('circle', { className: `${IMPORT_CLASS}-spinArc`, cx: 12, cy: 12, r: 9 }, 'arc'),
					],
				}, 'ring'),
			}, 'spin')
		}

		/**
		 * Three rows of the list's own shape, for the first scan.
		 *
		 * A scan that has not answered yet has nothing to draw, and an empty
		 * list under a spinner is a panel that appears to have finished with
		 * nothing. The bones hold the lines the rows will take — a tick, a
		 * title, a place-and-age line, a button — so the panel opens at close
		 * to the height it will keep, and they say nothing at all, because a
		 * reader who cannot see them already has the status line's sentence.
		 * @returns the placeholder rows.
		 */
		function importBones() {
			return jsx('div', {
				className: `${IMPORT_CLASS}-skeleton`,
				'data-import': 'skeleton',
				'aria-hidden': 'true',
				children: [0, 1, 2].map((at) => jsxs('div', {
					className: `${IMPORT_CLASS}-bone`,
					children: [
						jsx('span', { className: `${IMPORT_CLASS}-boneTick` }, 'tick'),
						jsxs('span', {
							className: `${IMPORT_CLASS}-boneText`,
							children: [
								jsx('span', { className: `${IMPORT_CLASS}-boneLine`, 'data-line': 'title' }, 'title'),
								jsx('span', { className: `${IMPORT_CLASS}-boneLine`, 'data-line': 'meta' }, 'meta'),
							],
						}, 'text'),
						jsx('span', { className: `${IMPORT_CLASS}-boneGo` }, 'go'),
					],
				}, `bone-${at}`)),
			}, 'skeleton')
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
			const allId = `${props.view.formId}-import-all`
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
			// Waiting is wider than `scanning`: on the panel's first pass the
			// effect has not asked yet, and a list with nothing in it and no word
			// about why is the state this loading face exists to replace. Once the
			// host has answered, `sources` is an array even when it is empty, so
			// "nothing found" and "still reading" stay two different faces.
			const waiting = sources === null || scanning
			// The rows the master tick speaks for: the ones on screen, which is the
			// set the foot's batch acts on. The agent's history is longer than the
			// list — the listing carries its newest twenty-five — so a tick that
			// meant "all twelve" would promise rows nothing here can name.
			const rowIds = (current?.sessions ?? []).map((session) => session.id)
			const allTicked = rowIds.length > 0 && rowIds.every((id) => picked.includes(id))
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
			/**
			 * The master tick above the rows: every row the list is showing, or —
			 * when it already holds them all — none of them. It is the batch, made
			 * with one gesture: what it writes is the same `picked` the rows' own
			 * ticks write, so the foot's button and the route behind it never learn
			 * where the batch came from. Half a batch is not "all": a list with two
			 * of seven ticked draws the master unticked, and pressing it finishes the
			 * batch rather than clearing it.
			 */
			const toggleAll = () => setPicked((held) => (rowIds.every((id) => held.includes(id)) ? [] : [...rowIds]))
			return jsxs('section', {
				className: IMPORT_CLASS,
				'data-import': 'panel',
				'aria-busy': waiting ? 'true' : 'false',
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
							jsxs('button', {
								type: 'button',
								className: `${IMPORT_CLASS}-scan`,
								'data-busy': waiting ? 'true' : 'false',
								disabled: waiting,
								onClick: () => { scan() },
								children: [
									waiting ? importSpin() : null,
									jsx('span', { children: waiting ? strings.scanning : strings.rescan }, 'label'),
								],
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
					current === null ? null : jsxs('div', {
						className: `${IMPORT_CLASS}-all`,
						'data-import': 'all',
						'data-busy': scanning ? 'true' : 'false',
						children: [
							jsx('input', {
								type: 'checkbox',
								id: allId,
								className: `${IMPORT_CLASS}-pickAll`,
								checked: allTicked,
								disabled: busy !== '',
								onChange: () => { toggleAll() },
							}, 'pickAll'),
							jsx('label', {
								htmlFor: allId,
								className: `${IMPORT_CLASS}-allLabel`,
								children: allTicked ? strings.clearAll : strings.selectAll(rowIds.length),
							}, 'label'),
						],
					}, 'all'),
					sources === null ? importBones() : jsx('ul', {
						className: `${IMPORT_CLASS}-list`,
						'data-busy': scanning ? 'true' : 'false',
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
									className: `${IMPORT_CLASS}-rowText`,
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
							jsxs('span', {
								className: `${IMPORT_CLASS}-status`,
								'data-state': waiting ? 'busy' : failed ? 'failed' : done === null ? 'idle' : 'done',
								role: 'status',
								children: [
									waiting ? importSpin() : null,
									jsx('span', {
										className: `${IMPORT_CLASS}-statusText`,
										children: waiting
											? strings.scanHint
											: note === '' && current !== null ? strings.ready(current.label, current.found) : note,
									}, 'text'),
								],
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
		/* ------------------------------------------------- the settings page */

		/**
		 * The bundle's configuration as a page of the shell's own Settings panel.
		 *
		 * The panel's navigation is a projection of the `settings.section` list
		 * slot — one entry per package that declares one — and the shell mounts
		 * the selected entry in its content column, so one registration is one page
		 * beside General, Models, Plugins and the agent presets. This bundle is
		 * already editable from the Plugins page, twice over, and this is the same
		 * form a third time: the place a reader looks for a preference before they
		 * look for a plugin.
		 *
		 * The seat waits for the host to serve the namespace the form edits, so a
		 * deployment that never composed this bundle — or one with no settings
		 * provider — shows no trace of the page, and the registration goes when the
		 * namespace does. Nothing here writes: the form carries the write path, and
		 * the occupant is the very component the Plugins page mounts.
		 */

		/** The page's root class; its rules and its elements share the prefix. */
		const SETTINGS_PAGE_CLASS = 'dsh-purifier-settings'

		/**
		 * The seat in the shell's navigation: the id the section is keyed by, and
		 * the order that stands the page directly after the shipped Plugins page
		 * (15) and before the agent presets (20).
		 */
		const SETTINGS_PAGE_ID = 'purifier'
		const SETTINGS_PAGE_ORDER = 16

		/**
		 * The page's own words: the navigation entry, the heading, and the one
		 * sentence under it. A section draws its own heading — the panel supplies
		 * the frame, not the title — and the navigation label is read through the
		 * same language mirror the form follows.
		 */
		const SETTINGS_PAGE_COPY = {
			en: {
				nav: 'Purifier',
				title: 'Purifier',
				note: 'Every knob this bundle has, on one page: the orb, the rail, the caret, the keyboard, the completion, the commands, the notices, the core board and the import.',
			},
			zh: {
				nav: '净化器',
				title: '净化器',
				note: '本插件的全部开关都在这一页：光球、图标栏、光标、键盘、补全、命令、通知、编排面板与导入。',
			},
		}

		/**
		 * The page: the heading and its note, then the occupant the Plugins page
		 * mounts, on the same namespace scope. The panel hands a section its
		 * `close` too, which this page has no use for — the shell's own close
		 * control and Escape are the ways out.
		 *
		 * It is the one seat that asks the form for its search box: a page of its
		 * own is where a reader arrives looking for one knob by name, while the
		 * Plugins page's card and the loader row's page are read as the form they
		 * already are.
		 * @param props - the section's owner props, plus the injected namespace scope.
		 * @returns the page.
		 */
		function PurifierSettingsPage(props) {
			const language = useFormLanguage()
			const copy = pick(SETTINGS_PAGE_COPY, language)
			return jsxs('div', {
				className: SETTINGS_PAGE_CLASS,
				'data-plugin-settings': NAMESPACE,
				children: [
					jsx('h2', { className: `${SETTINGS_PAGE_CLASS}-title`, children: copy.title }),
					jsx('p', { className: `${SETTINGS_PAGE_CLASS}-note`, children: copy.note }),
					// The page's mark, between its words and its controls: the one
					// thing on this page that is not a knob.
					jsx(PurifierFlower, {}, 'mark'),
					jsx(PurifierConfig, { scope: props.scope, search: true }, 'form'),
				],
			})
		}

		/**
		 * Register the page once the host serves the namespace, and take it back
		 * when the namespace goes. The label is a thunk: the shell re-resolves
		 * every navigation label when the locale revision moves, which is the same
		 * signal the form's own language mirror follows.
		 * @param ctx - client root context.
		 */
		function installSettingsPage(ctx) {
			ctx.inject(['configForms'], (scoped) => {
				const forms = scoped.get('configForms')
				scoped.effect(() => forms.whileServed([NAMESPACE], () => {
					const scope = forms.get(NAMESPACE)
					return scoped.slots.inject('settings.section', () => scoped.slots.register(
						{
							name: 'settings.section',
							id: SETTINGS_PAGE_ID,
							order: SETTINGS_PAGE_ORDER,
							label: () => pick(SETTINGS_PAGE_COPY, FORM_LANGUAGE).nav,
							inject: () => ({ scope }),
						},
						PurifierSettingsPage,
					))
				}), 'purifier: settings page')
			})
		}

		/**
		 * The page owns no effect of its own — it waits for the settings provider
		 * through `ctx.inject`, the way the configuration page next door does, and
		 * the watch it registers belongs to the service that opened it.
		 */
		feature({ id: 'settings-page', setup: installSettingsPage })
		/* ------------------------------------------------------ the fleet graph */

		/**
		 * The plan a purifier core run executes, as a graph, at the top of the
		 * Fleet panel.
		 *
		 * The Fleet view is `dsh-context`'s: it draws the agent family — this
		 * agent and its subagent Sessions — and a terran run's work is not in that
		 * family. The engine starts each node as a fresh child of the workflow
		 * seam, not as a subagent Session, so the family a terran Session can see
		 * is one agent while the run itself is a graph of five. The panel reads
		 * the same board the head's core control reads (`lib/core/board.js`), and
		 * draws what that family cannot: the nodes, their dependency edges, and
		 * where each one stands.
		 *
		 * It is a band above the plugin's view rather than a second page, so the
		 * two structures sit in one panel: the run's graph on top, the agent
		 * family below. A Session that never declared a plan draws nothing here,
		 * which is every Session that never asked the core for one.
		 */

		/** Presentation hooks for the graph; see the sheet. */
		const FLEET_GRAPH_CLASS = 'dsh-purifier-graph'

		/** The width the graph is laid out in, in pixels; the panel scrolls it when narrower. */
		const FLEET_GRAPH_WIDTH = 400

		/** The side gutter an edge spanning more than one row runs down, out of the chips' way. */
		const FLEET_GRAPH_GUTTER = 20

		/** How far an edge leaves a chip before it turns, and the gap between two lanes. */
		const FLEET_GRAPH_LEAD = 8
		const FLEET_GRAPH_LANE = 5

		/** One node chip's height, and the gap between two waves. */
		const FLEET_GRAPH_NODE_H = 26
		const FLEET_GRAPH_ROW_GAP = 26

		/** The gap between two chips of one wave. */
		const FLEET_GRAPH_GAP_X = 8

		/** The narrowest and widest a chip may be, so an id stays readable. */
		const FLEET_GRAPH_NODE_MIN = 52
		const FLEET_GRAPH_NODE_MAX = 96

		/** What the band calls itself, in the reader's language. */
		const FLEET_GRAPH_COPY = {
			en: {
				title: 'core graph',
				open: 'Collapse the graph',
				closed: 'Expand the graph',
			},
			zh: {
				title: '核心图',
				open: '收起图',
				closed: '展开图',
			},
		}

		/**
		 * Lay a plan out as waves: one row per dependency depth, each chip over the
		 * mean of its parents, and an edge from a parent's foot to its child's
		 * head. Positions are in the stage's own pixels, because the stage is what
		 * the edges are drawn against and a percentage would make the stroke width
		 * depend on the panel.
		 * @param board - the plan as the host posted it.
		 * @returns the chips, the edges, and the stage they fit in.
		 */
		function fleetGraphLayout(board) {
			const nodes = (Array.isArray(board.nodes) ? board.nodes : []).filter(node =>
				node !== null && typeof node === 'object' && typeof node.id === 'string' && node.id !== '')
			// A plan's waves are the depths its nodes report. Bundle them by depth
			// rather than by array index: a malformed wave is never allowed to turn
			// into a sparse array the filter then walks, and a depth with no nodes
			// (which a plan should never publish) simply has no row.
			const levels = new Map()
			for (const node of nodes) {
				const depth = Number.isFinite(node.wave) && node.wave >= 0 ? Math.trunc(node.wave) : 0
				const row = levels.get(depth)
				if (row === undefined) levels.set(depth, [node])
				else row.push(node)
			}
			const rows = [...levels.entries()].sort((left, right) => left[0] - right[0]).map(entry => entry[1])
			const columns = Math.max(1, ...rows.map(row => row.length))
			const chipWidth = Math.max(
				FLEET_GRAPH_NODE_MIN,
				Math.min(FLEET_GRAPH_NODE_MAX, Math.floor((FLEET_GRAPH_WIDTH - (columns - 1) * FLEET_GRAPH_GAP_X) / columns)),
			)
			const contentWidth = Math.max(FLEET_GRAPH_WIDTH, columns * chipWidth + (columns - 1) * FLEET_GRAPH_GAP_X)
			const width = contentWidth + FLEET_GRAPH_GUTTER * 2
			const height = rows.length === 0
				? 0
				: rows.length * FLEET_GRAPH_NODE_H + (rows.length - 1) * FLEET_GRAPH_ROW_GAP
			const placed = new Map()
			const chips = []
			const minCenter = FLEET_GRAPH_GUTTER + chipWidth / 2
			const maxCenter = width - FLEET_GRAPH_GUTTER - chipWidth / 2
			rows.forEach((row, level) => {
				const rowWidth = row.length * chipWidth + (row.length - 1) * FLEET_GRAPH_GAP_X
				const rowLeft = FLEET_GRAPH_GUTTER + (contentWidth - rowWidth) / 2
				const top = level * (FLEET_GRAPH_NODE_H + FLEET_GRAPH_ROW_GAP)
				// A node sits over what it depends on, not at whatever index its row
				// happens to give it: a bar of three roots and a join of two of them
				// reads as a bar and a join only if the join is under the two. The
				// desired centre is the mean of the parents' centres; a node with no
				// parents keeps the row's own even spacing.
				const centers = row.map((node, at) => {
					const parents = (Array.isArray(node.dependsOn) ? node.dependsOn : [])
						.map(id => placed.get(id))
						.filter(parent => parent !== undefined)
					if (parents.length === 0) return rowLeft + at * (chipWidth + FLEET_GRAPH_GAP_X) + chipWidth / 2
					let sum = 0
					for (const parent of parents) sum += parent.x + parent.width / 2
					return sum / parents.length
				})
				// Keep the plan's order and the chips apart: a forward pass enforces the
				// minimum pitch, an overflow is taken off the whole row, and a backward
				// pass keeps the last chip from being pushed back out of the stage.
				for (let at = 1; at < centers.length; at++) {
					centers[at] = Math.max(centers[at], centers[at - 1] + chipWidth + FLEET_GRAPH_GAP_X)
				}
				const overflow = centers.length === 0 ? 0 : centers[centers.length - 1] - maxCenter
				if (overflow > 0) for (let at = 0; at < centers.length; at++) centers[at] -= overflow
				for (let at = centers.length - 2; at >= 0; at--) {
					centers[at] = Math.min(centers[at], centers[at + 1] - chipWidth - FLEET_GRAPH_GAP_X)
				}
				if (centers.length > 0 && centers[0] < minCenter) {
					const push = minCenter - centers[0]
					for (let at = 0; at < centers.length; at++) centers[at] += push
				}
				row.forEach((node, at) => {
					const chip = { node, x: centers[at] - chipWidth / 2, y: top, width: chipWidth, height: FLEET_GRAPH_NODE_H }
					placed.set(node.id, chip)
					chips.push(chip)
				})
			})
			const edges = []
			// A direct bezier between two rows is the shape an adjacency deserves. An
			// edge that spans a row in between would run under that row's chips and
			// disappear behind them, so it leaves the row, runs down a lane in the side
			// gutter, and comes back in above its child: visible at any depth, at the
			// cost of a right angle. Three lanes a side; a fourth edge reuses one.
			const lanes = { left: 0, right: 0 }
			for (const chip of chips) {
				const dependsOn = Array.isArray(chip.node.dependsOn) ? chip.node.dependsOn : []
				for (const id of dependsOn) {
					const parent = placed.get(id)
					if (parent === undefined) continue
					const x1 = parent.x + parent.width / 2
					const y1 = parent.y + parent.height
					const x2 = chip.x + chip.width / 2
					const y2 = chip.y
					// A direct bezier is the shape an adjacency deserves. It is only
					// wrong when it would pass through a chip in a row between the two,
					// where the chip's own fill hides it; then the edge leaves the row,
					// runs down a lane in the side gutter, and comes back in above its
					// child. Three lanes a side; a fourth edge reuses one.
					const bend = Math.max(10, (y2 - y1) / 2)
					const blocked = chips.some((other) => {
						if (other === parent || other === chip) return false
						if (other.y <= y1 || other.y + other.height >= y2) return false
						for (let step = 1; step < 20; step++) {
							const t = step / 20
							const it = 1 - t
							const x = it * it * it * x1 + 3 * it * it * t * x1 + 3 * it * t * t * x2 + t * t * t * x2
							const y = it * it * it * y1 + 3 * it * it * t * (y1 + bend) + 3 * it * t * t * (y2 - bend) + t * t * t * y2
							if (x >= other.x - 2 && x <= other.x + other.width + 2 && y >= other.y && y <= other.y + other.height) return true
						}
						return false
					})
					let path
					if (blocked) {
						const side = x2 < width / 2 ? 'left' : 'right'
						const lane = lanes[side]++
						const offset = FLEET_GRAPH_LANE + (lane % 3) * FLEET_GRAPH_LANE
						const x = side === 'left' ? offset : width - offset
						path = `M ${x1} ${y1} L ${x1} ${y1 + FLEET_GRAPH_LEAD} L ${x} ${y1 + FLEET_GRAPH_LEAD} L ${x} ${y2 - FLEET_GRAPH_LEAD} L ${x2} ${y2 - FLEET_GRAPH_LEAD} L ${x2} ${y2}`
					} else {
						path = `M ${x1} ${y1} C ${x1} ${y1 + bend}, ${x2} ${y2 - bend}, ${x2} ${y2}`
					}
					edges.push({
						from: id,
						to: chip.node.id,
						state: parent.node.state,
						live: chip.node.state === 'running',
						d: path,
					})
				}
			}
			return { chips, edges, width, height }
		}

		/**
		 * One node chip: its state dot, its id, and the attempts a repair took.
		 * The whole goal and any finding ride in the native title, because a chip
		 * is one word wide in a narrow column and the reader can still ask.
		 * @param chip - the placed node.
		 * @returns the chip.
		 */
		function fleetGraphNode(chip) {
			const node = chip.node
			const summary = typeof node.summary === 'string' && node.summary !== '' ? node.summary : ''
			const goal = typeof node.goal === 'string' ? node.goal : ''
			const detail = summary !== '' ? summary : goal
			const attempts = Number.isFinite(node.attempts) && node.attempts > 1 ? `×${node.attempts}` : null
			return jsxs('div', {
				key: node.id,
				className: `${FLEET_GRAPH_CLASS}-node`,
				'data-state': node.state,
				title: detail === '' ? `${node.id} · ${node.state}` : `${node.id} · ${node.state} — ${detail}`,
				style: {
					left: `${chip.x}px`,
					top: `${chip.y}px`,
					width: `${chip.width}px`,
					height: `${chip.height}px`,
				},
				children: [
					jsx('span', { key: 'dot', className: `${FLEET_GRAPH_CLASS}-dot`, 'aria-hidden': 'true' }),
					jsx('span', { key: 'id', className: `${FLEET_GRAPH_CLASS}-id`, children: node.id }),
					attempts === null ? null : jsx('span', { key: 'attempts', className: `${FLEET_GRAPH_CLASS}-attempts`, children: attempts }),
				],
			})
		}

		/**
		 * The one edge shape in the graph: down from the parent's foot, into the
		 * child's head, with the curvature growing with the drop and clamped so a
		 * short edge is still a curve rather than a diagonal.
		 * @param edge - one placed edge.
		 * @returns the path.
		 */
		function fleetGraphEdge(edge) {
			return jsx('path', {
				key: `${edge.from}->${edge.to}`,
				className: `${FLEET_GRAPH_CLASS}-link`,
				d: edge.d,
				'data-state': edge.state,
				'data-live': edge.live ? 'true' : 'false',
			})
		}

		/**
		 * The band: the run's mode, where it is and how far, the objective, and the
		 * graph itself. It asks the host for its own Session's plan and follows it
		 * the way the head's core control does — once when it mounts, again when
		 * the Session starts or stops running, and every poll while work is out —
		 * through the same seat ledger, so the two surfaces cannot disagree about
		 * when to ask.
		 * @param props - the panel's session share.
		 * @returns the band, or null when the Session has no plan.
		 */
		function FleetGraph(props) {
			const sessionId = typeof props?.sessionId === 'string' && props.sessionId !== '' ? props.sessionId : null
			const [board, setBoard] = useState(null)
			const [open, setOpen] = useState(true)

			useEffect(() => {
				// A panel that moves to another Session must not paint the last one's
				// plan while the new read is out; an empty board is the honest state
				// until the host answers.
				setBoard(null)
				if (sessionId === null || typeof window === 'undefined') return () => {}
				const seat = {
					sessionId,
					set: setBoard,
					timer: 0,
					call: null,
					alive: true,
					running: coreRunning(sessionId),
					// The door is the switch here: the band mounts with the panel and
					// goes with it, so it stays live for exactly as long as it is seen.
					enabled: () => true,
				}
				coreBoard.seats.add(seat)
				corePull(seat)
				return () => {
					seat.alive = false
					coreBoard.seats.delete(seat)
					if (seat.timer !== 0) window.clearTimeout(seat.timer)
					seat.call?.abort()
				}
			}, [sessionId])

			if (board === null || !Array.isArray(board.nodes) || board.nodes.length === 0) return null
			const layout = fleetGraphLayout(board)
			if (layout.chips.length === 0) return null
			const copy = pick(FLEET_GRAPH_COPY, FORM_LANGUAGE)
			const settled = board.nodes.filter(node => CORE_SETTLED.has(node.state)).length
			const objective = typeof board.objective === 'string' ? board.objective.trim() : ''
			const mode = typeof board.mode === 'string' ? board.mode : ''
			return jsxs('section', {
				className: FLEET_GRAPH_CLASS,
				'data-phase': board.phase,
				'data-mode': mode,
				'aria-label': copy.title,
				children: [
					jsxs('div', {
						key: 'head',
						className: `${FLEET_GRAPH_CLASS}-head`,
						children: [
							jsx('span', { key: 'title', className: `${FLEET_GRAPH_CLASS}-title`, children: copy.title }),
							mode === '' ? null : jsx('span', { key: 'mode', className: `${FLEET_GRAPH_CLASS}-mode`, children: mode }),
							jsx('span', {
								key: 'count',
								className: `${FLEET_GRAPH_CLASS}-count`,
								title: `${settled} of ${board.nodes.length} nodes settled`,
								children: `${settled}/${board.nodes.length}`,
							}),
							jsx('span', { key: 'phase', className: `${FLEET_GRAPH_CLASS}-phase`, 'data-phase': board.phase, children: corePhaseText(board) }),
							jsx('button', {
								key: 'toggle',
								type: 'button',
								className: `${FLEET_GRAPH_CLASS}-toggle`,
								'aria-expanded': open ? 'true' : 'false',
								'aria-label': open ? copy.open : copy.closed,
								title: open ? copy.open : copy.closed,
								onClick: () => setOpen(!open),
								children: jsx('span', { className: `${FLEET_GRAPH_CLASS}-chevron`, 'aria-hidden': 'true' }),
							}),
						],
					}),
					objective === '' ? null : jsx('div', {
						key: 'objective',
						className: `${FLEET_GRAPH_CLASS}-objective`,
						title: objective,
						children: objective,
					}),
					open ? jsx('div', {
						key: 'viewport',
						className: `${FLEET_GRAPH_CLASS}-viewport`,
						children: jsxs('div', {
							className: `${FLEET_GRAPH_CLASS}-stage`,
							style: { width: `${layout.width}px`, height: `${layout.height}px` },
							children: [
								layout.edges.length === 0 ? null : jsx('svg', {
									key: 'links',
									className: `${FLEET_GRAPH_CLASS}-links`,
									width: layout.width,
									height: layout.height,
									viewBox: `0 0 ${layout.width} ${layout.height}`,
									'aria-hidden': 'true',
									children: layout.edges.map(edge => fleetGraphEdge(edge)),
								}),
								...layout.chips.map(chip => fleetGraphNode(chip)),
							],
						}),
					}) : null,
				],
			})
		}
		/* ---------------------------------- the settings page's own row mark */

		/**
		 * The Settings panel draws one glyph per section of its navigation out of
		 * a table of ids of its own — account, models, plugins, the agent presets,
		 * the archive — and one gear for every id that table has never heard of.
		 * This bundle's seat is one of those: a page beside the shipped ones, in a
		 * row that says "Purifier" under the same gear the General page wears.
		 *
		 * The 0.2.2 shell grew a `settings.section.icon` seat, but the shells this
		 * bundle still supports do not all have it. So the row keeps the pass that
		 * finds it by what it says: the shell's own glyph is stood aside with an
		 * attribute rather than removed — React owns it and renders it again on the
		 * next pass — and the mark takes the box that glyph had.
		 *
		 * The mark is the package's six petals and ringed core, redrawn for the
		 * navigation rather than copied from `icon.svg` whole. The package file
		 * is an app tile: a filled square that reads at 16px as a different kind of
		 * object beside the shell's line glyphs. The navigation version is a mask
		 * painted in `currentColor`, with the same 16px box and the shell's stroke
		 * weight, so it follows both themes and sits in the same visual row as the
		 * account, gear and plugin glyphs. `settings-nav.svg` is the drawing's home;
		 * `mark-table.mjs` writes the literal from it, and `verify.mjs` holds it to
		 * it character for character.
		 */

		/** The class the drawn mark wears; its rules live in the sheet. */
		const SETTINGS_MARK_CLASS = `${SETTINGS_PAGE_CLASS}-mark`

		/**
		 * The attribute that names the drawing, and the one that stands the shell's
		 * glyph aside — two rather than one, for the reason the mode marks keep
		 * two: a pass looking for its own drawing must never find the shell's glyph
		 * and take it out of the tree.
		 */
		const SETTINGS_MARK_ATTRIBUTE = 'data-purifier-settings-mark'
		const SETTINGS_MARK_OFF = 'data-purifier-settings-glyph-off'

		/**
		 * One row of the panel's navigation, whichever section it stands for. The
		 * local name is `settings-general`'s alone among the installed bundles,
		 * which `verify.mjs` checks — a page that reached for a shared name would
		 * be a page marking some other list's rows.
		 */
		const SETTINGS_NAV_CELL = "[class*='_navCell']"

		/** How long a pass waits for a document that is merely busy. */
		const SETTINGS_MARK_SETTLE_MS = 120

		/**
		 * The navigation glyph, as `mark-table.mjs` writes it from
		 * `settings-nav.svg`. It is a mask: transparent ground, white strokes, and
		 * the geometry the sheet paints with `currentColor`.
		 */
		const SETTINGS_NAV_ICON = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <g fill="none" stroke="#FFFFFF" stroke-width="18" stroke-linejoin="round" stroke-linecap="round" transform="translate(128 128) scale(1.12) translate(-128 -128)">

  <path d="M89.16 53.20A63.75 63.75 0 0 1 166.84 53.20A63.75 63.75 0 0 1 89.16 53.20Z"/>
  <path d="M173.36 56.96A63.75 63.75 0 0 1 212.20 124.24A63.75 63.75 0 0 1 173.36 56.96Z"/>
  <path d="M212.20 131.76A63.75 63.75 0 0 1 173.36 199.04A63.75 63.75 0 0 1 212.20 131.76Z"/>
  <path d="M166.84 202.80A63.75 63.75 0 0 1 89.16 202.80A63.75 63.75 0 0 1 166.84 202.80Z"/>
  <path d="M82.64 199.04A63.75 63.75 0 0 1 43.80 131.76A63.75 63.75 0 0 1 82.64 199.04Z"/>
  <path d="M43.80 124.24A63.75 63.75 0 0 1 82.64 56.96A63.75 63.75 0 0 1 43.80 124.24Z"/>
  <circle cx="128" cy="128" r="20"/>
  </g>
</svg>`


		/** The mark this pass drew into a cell, if it is still there. */
		function settingsDrawnMark(cell) {
			for (const child of cell.children) {
				if (typeof child.hasAttribute === 'function' && child.hasAttribute(SETTINGS_MARK_ATTRIBUTE)) return child
			}
			return null
		}

		/**
		 * The box the shell put its glyph in, if it rendered one.
		 *
		 * The shell this bundle first drew against put the `<svg>` directly in the
		 * cell. The 0.2.2 shell added a `settings.section.icon` seat and wrapped the
		 * fallback in a `<span class="..._navIcon">`; looking only for a direct
		 * `<svg>` therefore missed the wrapper every time and left the gear standing
		 * beside the mark. Both shapes answer here, and the same attribute stands
		 * either one aside.
		 * @param cell - one cell of the panel's navigation.
		 * @returns the direct child that owns the glyph's box.
		 */
		function settingsShellGlyph(cell) {
			for (const child of cell.children) {
				const tag = String(child.tagName).toLowerCase()
				if (tag === 'svg') return child
				if (tag === 'span' && String(child.className).includes('_navIcon')) return child
			}
			return null
		}

		/**
		 * Give one navigation cell this bundle's mark, or take a stale one back out
		 * and hand the cell its glyph again.
		 *
		 * The cell is asked what it says rather than what it is: the label is the
		 * only thing this bundle's seat carries into that list, and it is read in
		 * both of the readings the seat answers to, so a language the row was drawn
		 * in is not a language the mark falls off in.
		 * @param cell - one cell of the panel's navigation.
		 * @param names - the labels this bundle's row answers to.
		 * @param source - the mask, as a data URL.
		 */
		function paintSettingsMark(cell, names, source) {
			const said = typeof cell.textContent === 'string' ? cell.textContent.trim() : ''
			const drawn = settingsDrawnMark(cell)
			const glyph = settingsShellGlyph(cell)
			if (!names.has(said)) {
				if (drawn !== null) drawn.remove()
				if (glyph !== null) glyph.removeAttribute(SETTINGS_MARK_OFF)
				return
			}
			// React may replace the glyph (or the span around it) on a later pass while
			// leaving this pass's mark in place. The mark is still right, but the new
			// box has to be stood aside again; returning on the mark alone would leave
			// the shell's gear visible beside it.
			if (drawn !== null) {
				if (glyph !== null) glyph.setAttribute(SETTINGS_MARK_OFF, '')
				return
			}
			const mark = document.createElement('span')
			mark.setAttribute(SETTINGS_MARK_ATTRIBUTE, SETTINGS_PAGE_ID)
			mark.className = SETTINGS_MARK_CLASS
			mark.setAttribute('aria-hidden', 'true')
			mark.setAttribute('role', 'presentation')
			// The drawing is alpha-only, so it is painted with the row's own ink
			// rather than a colour of its own — the same `currentColor` every other
			// glyph in this navigation uses, in either theme.
			mark.style.backgroundColor = 'currentColor'
			mark.style.webkitMaskImage = `url("${source}")`
			mark.style.maskImage = `url("${source}")`
			// Before the shell's own glyph box rather than after it, so the mark takes
			// the leading slot the navigation's icons stand in and the name follows
			// it; a cell drawn without a glyph falls back to its own front.
			cell.insertBefore(mark, glyph ?? cell.firstChild)
			if (glyph !== null) glyph.setAttribute(SETTINGS_MARK_OFF, '')
		}

		/**
		 * Install the mark: one pass now, then a pass whenever the document moves —
		 * at once when what arrived holds a navigation cell, because the panel is
		 * built in one commit and a row that wore the gear for a tenth of a second
		 * before its own mark landed would be a flash on every open.
		 *
		 * The watcher reads child lists only. A mark belongs to a row for as long
		 * as the row is ours, so a label that React rewrites in place is not a
		 * reason to look again — and the pages this bundle lives beside stream
		 * characters into their own text nodes by the thousand.
		 * @param ctx - client root context.
		 */
		function installSettingsMark(ctx) {
			ctx.effect(() => {
				if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return () => {}
				const root = document.documentElement ?? document.body ?? null
				const names = new Set([SETTINGS_PAGE_COPY.en.nav, SETTINGS_PAGE_COPY.zh.nav])
				// The same helper the mode marks build their drawings with: the file
				// travels as text rather than as base64, so it stays legible.
				const source = svgSource(SETTINGS_NAV_ICON)
				let observer = null
				let settle = null

				/** One pass over every navigation row the panel has drawn. */
				const sweep = () => {
					for (const cell of document.querySelectorAll(SETTINGS_NAV_CELL)) paintSettingsMark(cell, names, source)
				}

				/** Whether a node that just arrived is, or holds, a navigation row. */
				const carriesRow = (node) => {
					if (node === null || typeof node !== 'object') return false
					if (typeof node.matches === 'function' && node.matches(SETTINGS_NAV_CELL)) return true
					return typeof node.querySelector === 'function' && node.querySelector(SETTINGS_NAV_CELL) !== null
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

				/** Take every mark back out and give the rows their glyphs. */
				const withdraw = () => {
					for (const cell of document.querySelectorAll(SETTINGS_NAV_CELL)) {
						const drawn = settingsDrawnMark(cell)
						if (drawn !== null) drawn.remove()
						const glyph = settingsShellGlyph(cell)
						if (glyph !== null) glyph.removeAttribute(SETTINGS_MARK_OFF)
					}
				}

				/** Watch the document for the panel the shell mounts later. */
				const watch = () => {
					if (observer !== null || root === null || typeof MutationObserver !== 'function') return
					observer = new MutationObserver((records) => {
						for (const record of records) {
							for (const node of record.addedNodes ?? []) {
								if (!carriesRow(node)) continue
								sweep()
								return
							}
						}
						if (settle !== null) return
						settle = window.setTimeout(() => {
							settle = null
							sweep()
						}, SETTINGS_MARK_SETTLE_MS)
					})
					observer.observe(root, { childList: true, subtree: true })
				}

				sweep()
				watch()
				return () => {
					standDown()
					withdraw()
				}
			}, 'purifier: settings mark')
		}

		/**
		 * The mark owns no service of its own: the panel is the shell's, drawn when
		 * a reader opens it, which is why this is a watcher rather than a slot.
		 */
		feature({ id: 'settings-mark', setup: installSettingsMark })
		/* --------------------------------------------------------- the fleet door */

		/**
		 * The Fleet view in the right sidebar.
		 *
		 * `dsh-context` draws the agent family — this agent, its parents, and every
		 * subagent as one card each — as a *Fleet* tab of the conversation, and in
		 * the right column it offers its context dashboard alone. That view is not
		 * private to the plugin, though: it is an entry in the shell's
		 * `conversation.view` slot, and the column's page types are a registry any
		 * bundle may contribute to. So this feature reads the entry out of the slot
		 * registry and stands the same view behind a door of its own — a page type
		 * whose body mounts that very component with the sidebar's own props, and
		 * the guide entry that opens it, beside the doors the shell ships for Files,
		 * Context, the terminal and the browser.
		 *
		 * The family is not re-drawn. The panel under the door is the component
		 * `dsh-context` registered, mounted where the conversation would have mounted
		 * it, so a release that changes the Fleet tab changes this panel with it —
		 * and a column whose plugin is gone simply has no door. What the door does
		 * add above it is the run's graph (`73-fleet-graph.js`), because a terran
		 * plan's nodes are not subagent Sessions and the family alone cannot show
		 * them. The door is also the one thing the shell counts: the guide drops
		 * every entry's description once more than four entries are listed, so a
		 * column with this door shows five titles and no subtitles. `fleetEnabled`
		 * is how a reader takes it back, graph and all.
		 */

		/** The slot the plugin registers its Fleet view in. */
		const FLEET_SLOT = 'conversation.view'
		/** The id that entry carries there. */
		const FLEET_VIEW = 'fleet'

		/**
		 * This bundle's page type in the right column. The id is the identity the
		 * tab system keys by — the shell's own are package names — and the kind is
		 * what `openTab` and the guide entry name.
		 */
		const FLEET_TYPE = 'dsh-purifier/fleet'
		const FLEET_KIND = 'purifier-fleet'

		/** The panel's own box: the graph band and the plugin's view under it. */
		const FLEET_PANEL_CLASS = 'dsh-purifier-fleet'

		/**
		 * Where the guide stands it: after Context (20) and the terminal (20), which
		 * are the two doors whose order it must not disturb, and before the browser
		 * (30).
		 */
		const FLEET_GUIDE_ORDER = 25

		/**
		 * What the door is called, in the reader's language: the guide entry and the
		 * tab chip read the same word, which is the word the plugin's own tab wears.
		 */
		const FLEET_COPY = {
			en: {
				title: 'Fleet',
				description: 'This agent, its parents and every subagent, live — with a core run’s plan above them.',
			},
			zh: {
				title: '编队',
				description: '本代理、它的上级与每个子代理，实时；核心运行的图在其上。',
			},
		}

		/**
		 * The guide's glyph: one node over two, joined by a fork — the family the
		 * panel draws, at the size a guide card hands its entries.
		 *
		 * It is drawn here rather than imported, because this bundle's only externals
		 * are React and its jsx runtime. A guide entry supplies its own ink anyway —
		 * the card hands a class to the entries that have no icon, not to the ones
		 * that do — so the stroke is `currentColor` and the card's icon cell is what
		 * colours it.
		 * @param props - the size the guide card asks an entry's icon for.
		 * @returns the glyph.
		 */
		function FleetGlyph(props) {
			const size = typeof props?.size === 'number' ? props.size : 22
			return jsxs('svg', {
				width: size,
				height: size,
				viewBox: '0 0 24 24',
				fill: 'none',
				stroke: 'currentColor',
				strokeWidth: 1.5,
				strokeLinecap: 'round',
				strokeLinejoin: 'round',
				'aria-hidden': 'true',
				focusable: 'false',
				children: [
					jsx('circle', { key: 'self', cx: 12, cy: 5, r: 3 }),
					jsx('path', { key: 'stem', d: 'M12 8v3' }),
					jsx('path', { key: 'fork', d: 'M5.5 14v-1.2a1.8 1.8 0 0 1 1.8-1.8h9.4a1.8 1.8 0 0 1 1.8 1.8V14' }),
					jsx('circle', { key: 'left', cx: 5.5, cy: 17, r: 3 }),
					jsx('circle', { key: 'right', cx: 18.5, cy: 17, r: 3 }),
				],
			})
		}

		/**
		 * The Fleet view as the registry holds it right now, or null when nothing
		 * currently registers one.
		 *
		 * The winners view is asked for first — it drops the entries a crash retired
		 * and keeps one entry per cell — and the raw ledger is the fallback for a
		 * shell that predates it.
		 * @param slots - the shell's slot service.
		 * @returns the component the conversation would have rendered, or null.
		 */
		function fleetView(slots) {
			const read = typeof slots?.entriesOfSlot === 'function' ? slots.entriesOfSlot.bind(slots)
				: typeof slots?.entries === 'function' ? slots.entries.bind(slots) : null
			if (read === null) return null
			let entries
			try {
				entries = read(FLEET_SLOT)
			} catch {
				// A registry that refuses the read holds no view this bundle can mount.
				return null
			}
			if (!Array.isArray(entries)) return null
			for (const entry of entries) {
				if (entry?.options?.id === FLEET_VIEW && typeof entry.component === 'function') return entry.component
			}
			return null
		}

		/**
		 * The panel: whatever the Fleet view is at this render, mounted with the props
		 * this seat was handed — the column's own session share, which is the same one
		 * the context dashboard beside it reads — under the run's graph.
		 *
		 * The graph sits above the view rather than inside it because the Fleet view
		 * is the plugin's and is not edited here: the view knows the agent family,
		 * and the plan a terran Session runs is not in that family. The band asks the
		 * same board the head's core control does, so the two cannot disagree, and a
		 * Session with no plan adds no band at all — the view is the whole panel then.
		 *
		 * The view is looked up per render rather than captured when the door was
		 * registered, because the registration behind it can be replaced under a live
		 * page (a plugin update). A render that finds none is the frame before the
		 * door comes down, so it draws nothing rather than a panel of its own.
		 * @param slots - the shell's slot service.
		 * @returns the occupant.
		 */
		function fleetPanel(slots) {
			return function FleetPanel(props) {
				const view = fleetView(slots)
				if (view === null) return null
				const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined
				return jsxs('div', {
					className: FLEET_PANEL_CLASS,
					children: [
						jsx(FleetGraph, { key: 'graph', sessionId }),
						jsx('div', {
							key: 'view',
							className: `${FLEET_PANEL_CLASS}-body`,
							children: jsx(view, props),
						}),
					],
				})
			}
		}

		/**
		 * Close every Fleet panel standing open.
		 *
		 * A door taken away while its panel is on screen would leave the shell a tab
		 * with no type to dispatch to — the pane keeps its chip and loses its body —
		 * so the panel goes when the door does, through the same navigation face the
		 * column's own controls use.
		 * @param sidebarRight - the navigation controller, when the column has one.
		 */
		function fleetCloseTabs(sidebarRight) {
			const open = sidebarRight?.openTabs?.getSnapshot?.()
			if (!Array.isArray(open)) return
			for (const tab of open) {
				if (tab?.kind !== FLEET_KIND || typeof tab.tabId !== 'string') continue
				try {
					sidebarRight.close?.(tab.tabId)
				} catch {
					// The tab was already gone; there is nothing left to close.
				}
			}
		}

		/**
		 * The door as it stands: the services the column answered with, and the
		 * registrations the shell is holding while the door is open.
		 */
		const fleet = {
			services: null,
			standing: null,
		}

		/**
		 * Stand the door up, or take it down, whichever the column and the knob ask
		 * for now. Idempotent, because it runs on every change of the slot's
		 * registrations and of the knobs, and the answer is usually the one already
		 * standing.
		 */
		function fleetReconcile() {
			const services = fleet.services
			if (services === null) return
			const wanted = TUNING.fleetEnabled === 1 && fleetView(services.slots) !== null
			if (!wanted) {
				fleet.standing?.()
				fleet.standing = null
				fleetCloseTabs(services.sidebarRight)
				return
			}
			if (fleet.standing === null) fleet.standing = fleetDoor(services.slots, services.tabs)
		}

		/**
		 * Register the door: the page type with its guide entry, and the body the
		 * pane dispatches that type to.
		 *
		 * The type is what the guide is built from, so a column that cannot take it —
		 * an id another bundle already holds — gets no door at all rather than half of
		 * one. The body is claimed through the declaration's own lifetime, because
		 * the pane seat may be declared after this bundle applies and a registration
		 * into an undeclared slot is refused.
		 * @param slots - the shell's slot service.
		 * @param tabs - the right column's tab-type registry.
		 * @returns the disposer that takes both back.
		 */
		function fleetDoor(slots, tabs) {
			const copy = () => pick(FLEET_COPY, FORM_LANGUAGE)
			const standing = []
			try {
				standing.push(tabs.register({
					id: FLEET_TYPE,
					kind: FLEET_KIND,
					title: () => copy().title,
					guide: [{
						id: 'fleet',
						order: FLEET_GUIDE_ORDER,
						title: () => copy().title,
						description: () => copy().description,
						icon: FleetGlyph,
					}],
				}))
			} catch {
				return () => {}
			}
			standing.push(slots.inject?.('sidebar.right.pane.tab', () => slots.register(
				{ name: 'sidebar.right.pane.tab', key: FLEET_TYPE },
				fleetPanel(slots),
			)))
			return () => { for (const undo of standing.splice(0)) undo?.() }
		}

		/**
		 * Hold the door open for exactly as long as the column can fill it.
		 *
		 * The Fleet view comes and goes with the plugin's own settings and life, so
		 * the door follows the slot's registrations rather than being decided once at
		 * load; the knob is watched the same way, and read again on every
		 * reconciliation so a value that arrives with the settings projection is the
		 * one the door stands on.
		 * @param ctx - client root context.
		 * @returns the disposer dropping the watch and whatever is standing.
		 */
		function installFleetDoor(ctx) {
			ctx.inject(['slots', 'sidebarRightTabs', 'sidebarRight'], (scoped) => {
				const slots = scoped.get('slots')
				const tabs = scoped.get('sidebarRightTabs')
				if (slots == null || tabs == null || typeof tabs.register !== 'function') return
				fleet.services = { slots, tabs, sidebarRight: scoped.get('sidebarRight') }
				const stop = slots.subscribe?.(FLEET_SLOT, fleetReconcile)
				fleetReconcile()
				return () => {
					stop?.()
					fleet.standing?.()
					fleet.standing = null
					fleet.services = null
				}
			})
			watchTuning(ctx, fleetReconcile)
			return () => {
				fleet.standing?.()
				fleet.standing = null
				fleet.services = null
			}
		}

		/**
		 * The Fleet door: the plugin's own Fleet view, standing in the right column
		 * beside the context dashboard, opened from the guide as Files, Context, the
		 * terminal and the browser are.
		 */
		feature({
			id: 'fleet-door',
			effects: [{ label: 'purifier: fleet door', build: installFleetDoor }],
		})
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
