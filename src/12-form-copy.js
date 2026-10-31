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
			{
				id: 'pet',
				en: { title: 'Pet', note: 'A small transparent character that lives in the corner of the page, idles, and answers a press.' },
				zh: { title: '桌宠', note: '站在页面角落里的一只透明小角色：会呼吸、会晃头发，点一下有反应。' },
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
			{ key: 'petEnabled', group: 'pet', control: 'switch' },
			{ key: 'petSize', group: 'pet', control: 'slider', step: 2 },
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
				petEnabled: { label: 'Show the pet', unit: '', hint: 'On: the character stands in the page’s bottom-right corner, breathing on a loop; a press plays her reaction and hands back to the loop. Off: she is not fetched or drawn at all.' },
				petSize: { label: 'Width', unit: 'px', hint: 'How wide the pet is drawn, 96–384. The height follows the clip’s own 16:9 frame, so this one number sets the whole size.' },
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
				petEnabled: { label: '显示桌宠', unit: '', hint: '开：这只角色站在页面右下角，循环呼吸；点一下播一段反应再回到待机。关：完全不请求、不显示。' },
				petSize: { label: '宽度', unit: '像素', hint: '桌宠画多大，96–384。高度按素材自己的 16:9 比例走，所以这一个数就定了整体尺寸。' },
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
