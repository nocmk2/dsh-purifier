import fs from 'node:fs'
import path from 'node:path'

/** Stylesheet contracts share only the assertion recorder and repository root. */
export function createStyleChecks({ check, here }) {
/**
 * Assert the running-task glow: it must hang off exactly the rows the shell
 * marks as ongoing, leave the drag markers their own pseudo-elements, and keep
 * a still version for a viewer who asked for reduced motion.
 * @param css - the stylesheet text the browser receives.
 */
function checkRunningEdge(css) {
	const edge = `[class*='_sessionRow']:has([data-state='ongoing'])`
	check('the running glow hangs off the ongoing state dot', css.includes(edge))
	check('the running glow stands down for the drag markers', css.includes(`:not([class*='_dropBefore']):not([class*='_dropAfter'])::before`))
	check('the running row glows instead of wearing a border', css.includes('filter: blur(') && css.includes('background-image: var(--dsh-purifier-glow)') && !css.includes('mask-composite: exclude'))
	check('the running glow breathes and drifts', css.includes('@keyframes dsh-purifier-breathe') && css.includes('@keyframes dsh-purifier-flow'))
	check('the animation is opt-in for motion', css.includes('@media (prefers-reduced-motion: no-preference)'))
}

/**
 * Assert the wordmark's two containment promises.
 *
 * The brand row is the shell's, not this fragment's: it only ever names the row
 * to hand the pointer inside it back to the occupant, so every rule that reaches
 * a shell local carries the `html` element in front and wins nothing but the
 * marker it answers. The other promise is negative — nothing the fragment writes
 * paints a box, a shadow or a border on the row. Both are read here.
 * @param css - the stylesheet text the browser receives.
 */
function checkWordmarkSheet(css) {
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
	// Every rule that reaches a shell local carries the element in front. Only the
	// shell local this fragment names is judged — the bundle's own classes are exempt,
	// because nothing else paints them — and the sheet's other fragments are left alone.
	const shellRules = [...bare.matchAll(/(^|\})\s*([^{}@]*\[class\*='_logoRow'\][^{}]*)\{/g)]
		.map((match) => match[2].replace(/\s+/g, ' ').trim())
	const unprefixed = shellRules.filter((selector) => selector.startsWith('html') === false)
	check('and every rule of its own that reaches a shell local carries the html element in front',
		shellRules.length > 0 && unprefixed.length === 0,
		`${shellRules.length} rule(s), ${unprefixed.length} unprefixed${unprefixed.length === 0 ? '' : ': ' + unprefixed[0]}`)
	// And the fragment's other negative promise: nothing it writes paints a box, a shadow
	// or a border on the row. The row is the thing holding the pointer, so the rules that
	// name it are read for paint and for nothing else.
	// The fragment this promise belongs to runs from its own first rule to the sheet that
	// follows it — the bot's mark — and no further: the rail names the same row local, and
	// its rules are not this fragment's to answer for.
	const fragmentStart = bare.indexOf("[class*='_logoRow']")
	const fragmentEnd = bare.indexOf('.dsh-purifier-bot')
	const fragment = fragmentStart === -1 ? '' : bare.slice(fragmentStart, fragmentEnd === -1 ? bare.length : fragmentEnd)
	const rowBodies = []
	for (const match of fragment.matchAll(/[^{}]*\[class\*='_logoRow'\][^{}]*\{/g)) {
		const open = match.index + match[0].length
		const close = fragment.indexOf('}', open)
		rowBodies.push(fragment.slice(open, close < 0 ? fragment.length : close))
	}
	const painted = rowBodies.filter((body) => /(^|[;{\s])(background|box-shadow|border|outline)[-:]/.test(body))
	check('and none of its rules paints a box, a shadow or a border on the row itself',
		rowBodies.length > 0 && painted.length === 0,
		`${rowBodies.length} rule(s) naming the row, ${painted.length} of them painting${painted.length === 0 ? '' : ': ' + painted[0].trim().slice(0, 60)}`)
}

/**
 * Assert the footer fragment stays inside the footer area.
 *
 * The mobile entry dresses the sidebar's foot, and writes its rules as
 * `html [class*='_footArea'] …`, because the actions container it reaches for
 * (`_footerActions`) shares its name with another package. The scoping is the
 * whole reason those rules are safe, so it is read here rather than assumed:
 * every rule between the fragment's first and the sheet that follows it has to
 * carry the footer area.
 * @param css - the stylesheet text the browser receives.
 */
function checkFooterScope(css) {
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const from = bare.indexOf("[class*='_footArea']")
	// The fragment after the footer's is the loader canvas — whose orb rules belong to a
	// different promise, so the slice ends at its first selector rather than at the
	// composer further down.
	const to = bare.indexOf('.dsh-purifier-orb')
	const slice = from === -1 || to === -1 || to < from ? '' : bare.slice(from, to)
	check('the footer fragment could be read out of the sheet', slice.length > 200, `${slice.length} byte(s)`)
	if (slice === '') return
	// The sheets nest, so a rule's scope is its own selector plus every block it stands
	// in: a nested rule under the footer area is scoped by its parent, and one under a
	// media query by the block below that. The stack is what makes both read the same.
	const loose = []
	const stack = []
	let start = 0
	for (let at = 0; at < slice.length; at += 1) {
		const character = slice[at]
		if (character === '{') {
			const selector = slice.slice(start, at).replace(/\s+/g, ' ').trim()
			const enclosing = stack.slice()
			if (selector !== '' && selector.startsWith('@') === false
				&& selector.includes('_footArea') === false
				&& enclosing.some((one) => one.includes('_footArea')) === false) {
				loose.push(selector)
			}
			stack.push(selector)
			start = at + 1
		} else if (character === '}') {
			stack.pop()
			start = at + 1
		}
	}
	check('and every rule the footer fragment writes stays inside the footer area',
		loose.length === 0, loose.slice(0, 3).join(' | '))
}

/**
 * Assert the group's state mark: the header row of a Workspace group with live
 * work inside it says so on its leading glyph, in one of two shapes and never
 * both. Where a breath can run it is the movement — the glyph keeps the ink the
 * shell gave it and only its opacity moves — and where none can, it is the accent,
 * held. It is the running row's own light, one level up, which is what a folded
 * group has left to show.
 *
 * The sheet read here is the one the browser receives under the declared defaults,
 * so the switch is on: the shape in it is the breath's, and the still mark stands
 * behind the query the platform answers. What the switch does to that arrangement
 * is read in `checkTuning`, where the switch is the thing being moved.
 * @param css - the stylesheet text the browser receives.
 */
function checkGroupRunSheet(css) {
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const mark = "[class*='_projectRow'][data-purifier-running]"
	/** The glyphs of a marked row, which every rule in the fragment is scoped by. */
	const glyphs = `${mark} :is([class*='_folder'], [class*='_chevron'])`
	/** The accent's own declaration, which is the still mark's whole body. */
	const accent = 'color: var(--dsw-alias-state-business-primary, #4176e6);'
	// Everything the fragment contributes stands after its first marked selector,
	// which is how the gates below are read without depending on the sheet's order.
	const at = bare.indexOf(mark)
	const group = at === -1 ? '' : bare.slice(at)
	check('the group light hangs off the mark the script writes', at !== -1 && group.includes("[class*='_folder']"))
	check('the mark dresses the row\'s glyph and never the row itself',
		group.includes(`${mark} :is(`) && group.includes('[data-purifier-running]::') === false, group.slice(0, 72))
	// Hover swaps the folder for the chevron, so the state is drawn on both: a
	// state that left with the pointer would flicker off under the hand.
	check('and both glyphs are dressed, because hover swaps one for the other',
		group.includes(`${glyphs} {`), group.slice(0, 72))
	// The breath: the glyph's own opacity, on the running glow's own cycle, behind
	// the one gate a viewer who asked for less motion never opens.
	check('the breath is drawn on the glow\'s own cycle, behind the motion gate',
		/@media \(prefers-reduced-motion: no-preference\) \{\s*html \[class\*='_projectRow'\]\[data-purifier-running\] :is\(\[class\*='_folder'\], \[class\*='_chevron'\]\) \{\s*animation: dsh-purifier-group-breathe 4\.6s ease-in-out infinite;/.test(bare),
		String(/@media \(prefers-reduced-motion: no-preference\)/.test(bare)))
	// And the rule it runs under names no colour: while the movement is the state,
	// the ink stays the shell's, which is what makes the two shapes one state said
	// once rather than a colour and a breath saying it twice.
	const breathRule = /@media \(prefers-reduced-motion: no-preference\) \{\s*html \[class\*='_projectRow'\][^{]*\{([^}]*)\}/.exec(bare)
	check('and the rule the breath runs under names no colour of its own',
		breathRule !== null && /animation:/.test(breathRule[1]) && /color/.test(breathRule[1]) === false,
		breathRule === null ? 'no rule' : breathRule[1].trim())
	check('the glyph leans with the breath instead of swinging like a whole row',
		/@keyframes dsh-purifier-group-breathe\s*\{\s*0%, 100% \{ opacity: 0\.72; \}\s*50% \{ opacity: 1; \}/.test(bare))
	// The still mark, for the viewer the breath does not reach. Under the declared
	// defaults the switch is on and the only copy in the sheet stands behind the
	// platform's own query — where the indentation is what tells the two placements
	// apart, one column of the sheet being the gate's and the other the block's.
	check('the still mark is the accent the running glow is drawn in, and it stands behind the reduce gate',
		bare.includes(`  html ${glyphs} {\n    ${accent}\n  }`)
		&& bare.includes(`html ${glyphs} {\n  ${accent}`) === false,
		String(bare.includes(`  html ${glyphs} {\n    ${accent}\n  }`)))
	check('and the accent is named once and nowhere else',
		group.split('var(--dsw-alias-state-business-primary, #4176e6)').length - 1 === 1,
		String(group.split('var(--dsw-alias-state-business-primary, #4176e6)').length - 1))
	// The scoping the sheet's own prose promises: `_folder` is a local name other
	// packages declare, so every rule here that names it has to stand behind the row
	// this sheet owns. An unscoped one would reach the other packages' folders.
	const sharedSelectors = [...bare.matchAll(/([^{}]+)\{/g)]
		.map((match) => match[1].replace(/\s+/g, ' ').trim())
		.filter((selector) => /_folder|_chevron/.test(selector))
	const looseSelectors = sharedSelectors.filter((selector) => !/_projectRow/.test(selector))
	// Both halves are asserted: that nothing loose exists, and that there is something
	// scoped for nothing loose to be measured against. An empty `loose` over an empty
	// `shared` would be the sheet having stopped naming the glyphs at all.
	check('and every rule naming the shared folder or chevron is scoped to the row that owns it',
		sharedSelectors.length > looseSelectors.length && looseSelectors.length === 0,
		`${looseSelectors.length} loose of ${sharedSelectors.length}: ${looseSelectors.join(' | ')}`)
}

/**
 * Assert the mini rail's stylesheet: the collapsed column narrowed to the brand
 * mark's box, and one character under each glyph where the shell unmounts the
 * label.
 *
 * The rules are read back by their preludes rather than by searching the whole
 * sheet, so a string that happens to appear somewhere else cannot satisfy one of
 * these. Every one of them must be scoped to the stage attribute the rail's
 * script writes — the rail is a state, not a permanent restyle of the sidebar —
 * and the caption must be scoped to the mark attribute as well, or a control the
 * shell gives no accessible name to would draw an empty line under its glyph.
 * @param css - the stylesheet text the browser receives.
 */
function checkMiniRail(css) {
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const stage = "data-purifier-rail='mini'"
	const column = "[class*='_sidebarCol']"
	// Every rule the rail contributes, as prelude + block. The fragment is flat,
	// so the pair matcher below reads it whole; the sheet's other fragments nest,
	// and none of them carries the stage attribute anyway.
	const all = [...bare.matchAll(/[^{}]+\{[^{}]*\}/g)].map(match => match[0])
	const rules = all.filter(text => text.includes(stage))
	/** The one rail rule whose prelude carries `needle`. */
	const rule = (needle) => rules.find(text => text.slice(0, text.indexOf('{')).includes(needle)) ?? ''
	/** Its declarations, whitespace flattened for the read-back below. */
	const body = (needle) => rule(needle).slice(rule(needle).indexOf('{')).replace(/\s+/g, ' ')
	/** The same, for a rule that was found by prelude rather than by needle. */
	const body2 = (text) => text.slice(text.indexOf('{')).replace(/\s+/g, ' ')
	/** The rule that both names `needle` and declares `declaration` — the mobile
	 * entry's box shares its prelude with the row stack, and only one of them
	 * carries the `!important` pair that beats the plugin's own inline styles.
	 * The move between the two stops is scoped by the attribute alone rather than
	 * by a stage value, so it is looked up outside the stage-scoped set. */
	const declaring = (needle, declaration) => rules
		.filter(text => text.slice(0, text.indexOf('{')).includes(needle))
		.map(text => text.slice(text.indexOf('{')).replace(/\s+/g, ' '))
		.find(text => text.includes(declaration)) ?? ''
	const easing = all.find(text => text.slice(0, text.indexOf('{')).includes('[data-purifier-easing]')) ?? ''
	/** The one rail rule whose prelude also carries the macOS platform gate. */
	const darwin = (needle) => rules.find(text => {
		const prelude = text.slice(0, text.indexOf('{'))
		return prelude.includes(needle) && prelude.includes("data-platform='darwin'")
	}) ?? ''

	const padding = body("[class*='_root'][class*='_collapsed']")
	const stack = body("[class*='_panelRow']")
	const glyphs = body('> svg')
	const caption = body('[data-purifier-mark]::after')
	/** The one rule whose prelude ends at `needle`: the foot's own rules are the
	 * rows' shared prelude plus one seat, and only one of them names it alone. */
	const own = (needle) => rules.find(text => text.slice(0, text.indexOf('{')).trimEnd().endsWith(needle)) ?? ''
	/** The foot's own rules: the row direction a seat pins, the box every seat
	 * takes, and the glyph it brings with it. */
	const footStack = body2(own("[class*='_footArea']"))
	const seat = declaring("[class*='_footArea'] button", '!important')
	const footGlyph = own("[class*='_footArea'] button svg")

	check('the stylesheet dresses the collapsed rail', rules.length >= 15, `${rules.length} rule(s)`)
	// The rail's rules reach the column, and the running strip's reach the strip:
	// it lives in the document body, moved over the region by the script, because
	// the region's own children are React's. The one rule with no column in its
	// prelude is the seat's own bubble — the window chrome's control, which the
	// frame mounts as its child and the sidebar never carries.
	check('every rail rule is scoped to what it dresses',
		rules.every(text => {
			const prelude = text.slice(0, text.indexOf('{'))
			return prelude.includes(column) || prelude.includes('[data-shell-leading]') || prelude.includes('.dsh-purifier-rail-')
		}), rules.filter(text => {
			const prelude = text.slice(0, text.indexOf('{'))
			return !prelude.includes(column) && !prelude.includes('[data-shell-leading]') && !prelude.includes('.dsh-purifier-rail-')
		}).length + ' without')
	check('the rail\'s width is the knob, and the row box steps with it',
		padding.includes('calc((40px - 32px) / 2)') && padding.includes('padding: 18px'), padding.slice(0, 72))
	check('a rail row is a stack: the glyph over the character',
		stack.includes('flex-direction: column') && stack.includes('width: 32px') && stack.includes('height: 33px') && stack.includes('min-height: 0'),
		stack.slice(0, 96))
	check('the rail\'s glyphs step with the box, not the shell\'s wide-row 16px',
		glyphs.includes('width: 17px') && glyphs.includes('height: 17px'))
	// The bare suffix also matches the mask, the label and the content spans the
	// button nests — a row box written that way lands on three elements. The
	// shipped sheet qualifies it with `button` for the same reason.
	check('the rail reaches the new-session button, not the spans inside it',
		rules.every(text => !text.includes("[class*='_newSession']") || text.includes("button[class*='_newSession']")))
	check('the rail\'s search row is the one that carries the button',
		rule(':has(> ' + "[class*='_searchButton']") !== '')
	// A panel row nests its glyph in the slot's own span, so that is the child
	// the rule has to name as well — the shell sizes it 18 for the rail.
	check('the rule reaches the glyph a panel row nests in its own span',
		rule('> span > svg').includes("[class*='_panelRow']") && rule('> span > svg').includes("[class*='_sidebarCol']"),
		rule('> span > svg').slice(0, 96))
	check('the character is the control\'s own mark', caption.includes('content: attr(data-purifier-mark)'), caption.slice(0, 72))
	check('the character rides the shell\'s caption ink, under a primary glyph',
		caption.includes('font-size: 12px') && caption.includes('line-height: 14px') && caption.includes('var(--dsw-alias-label-tertiary)'))
	// The directory's own light is the one other pseudo-element in the rail: it is
	// a state on a tile this bundle drew, not a caption on a control, so it is
	// scoped by the running flag instead of by the mark.
	check('only a control that carries a mark draws a caption',
		rules.every(text => !text.includes('::after') || text.slice(0, text.indexOf('{')).includes('[data-purifier-mark]')
			|| text.slice(0, text.indexOf('{')).includes('[data-purifier-running]')))
	check('the foot holds one control per line, whatever seat rendered it',
		footStack.includes('flex-direction: column !important') && footStack.includes('align-items: center !important'),
		footStack.slice(0, 96))
	check('every seat in the foot is measured like a rail row',
		seat.includes('width: 32px !important') && seat.includes('height: 33px !important') && seat.includes('margin: 0 !important'),
		seat.slice(0, 80))
	check('a seat\'s own glyph comes down to the rail\'s step',
		body2(footGlyph).includes('width: 17px !important') && body2(footGlyph).includes('height: 17px !important'),
		footGlyph.slice(0, 96))
	// The directory is the rail's own list: it lives outside the column, so it is
	// scoped by the stage attribute and its own class rather than by the column.
	// The column is folders now, and the Sessions stand one hover to the right in
	// a panel dressed from the expanded list's own numbers.
	const folder = body2(own('.dsh-purifier-rail-folder'))
	const panel = body2(own('.dsh-purifier-rail-flyout'))
	const panelRows = body2(own('.dsh-purifier-rail-rows'))
	const sessionRow = body2(own('.dsh-purifier-rail-row'))
	const light = body2(own('.dsh-purifier-rail-folder[data-purifier-running]::after'))
	const folderInk = declaring('.dsh-purifier-rail-folder[data-purifier-running] svg', 'animation')
	check('the rail draws its own directory over the browsing region',
		own('.dsh-purifier-rail-list') !== '' && body2(own('.dsh-purifier-rail-list')).includes('position: fixed'))
	check('a folder is one Workspace, in the box the rail\'s rows use',
		folder.includes('width: 32px') && folder.includes('height: 32px')
			&& folder.includes('isolation: isolate') && folder.includes('border-radius: var(--dsw-radius-sm)'),
		folder.slice(0, 110))
	// The light a running folder is lit by is a fill, not a stroke: it takes the
	// folder's whole box, seats itself under the glyph in the stacking context the
	// folder opens, and is made of the shell's own ink rather than the accent — the
	// rail is a column of one colour, and a hue in the middle of it would be a
	// second one.
	check('the open folder is filled and a running one is lit',
		folder.includes('isolation: isolate') && light.includes('var(--dsw-alias-label-primary)')
			&& light.includes('inset: 0') && light.includes('z-index: -1') && light.includes('border-radius: inherit'),
		light.slice(0, 110))
	check('the rail is lit in its own ink, not in the accent',
		!light.includes('state-business-primary') && light.includes('color-mix('), light.slice(0, 110))
	// A running folder breathes on a clock of its own, because that breath is
	// state rather than decoration: the decorative glow switch cannot take the one
	// thing the rail must still say off the screen.
	check('a running folder breathes on its own clock, clear of the open fill',
		folderInk.includes('2.4s') && folderInk.includes('infinite')
			&& /@keyframes dsh-purifier-rail-folder-breathe\s*\{\s*0%, 100% \{ opacity: 0\.16; \}\s*50% \{ opacity: 0\.26; \}/.test(bare)
			&& /@keyframes dsh-purifier-rail-folder-ink\s*\{\s*0%, 100% \{ opacity: 0\.78; \}\s*50% \{ opacity: 1; \}/.test(bare),
		folderInk.slice(0, 110))
	check('the panel stands beside the folder on the shell\'s menu surface',
		panel.includes('position: fixed') && panel.includes('width: min(288px, calc(100vw - 56px))')
			&& panel.includes('var(--dsw-alias-bg-layer-1') && panel.includes('var(--dsw-elevation-prominent'),
		panel.slice(0, 130))
	check('a Session row is two lines: the expanded title and time, then the last answer',
		sessionRow.includes('height: 48px') && sessionRow.includes('padding: 4px 8px')
			&& sessionRow.includes('border-radius: var(--dsw-radius-md)') && sessionRow.includes('font-size: 14px')
			&& body2(own('.dsh-purifier-rail-row-time')).includes('font-size: 10px')
			&& body2(own('.dsh-purifier-rail-row-last')).includes('font-size: 11px'),
		sessionRow.slice(0, 130))
	check('the panel\'s rows scroll inside the panel',
		panelRows.includes('overflow-y: auto') && panelRows.includes('min-height: 0'), panelRows.slice(0, 96))
	check('the panel is the one place the shell\'s running mark turns',
		bare.includes('dsh-purifier-rail-spinner') && bare.includes('rotate(360deg)')
			&& !light.includes('rotate'),
		String(bare.includes('dsh-purifier-rail-spinner')))

	// The shipped rail sizes its search row 36px with a 12px tail; the mini rail
	// is narrower than that box, so both have to be answered here.
	check('the rail\'s search row is its own row box, not the shipped 36px one',
		body("[class*='_search']").includes('width: 32px') && body("[class*='_search']").includes('margin: 0'),
		body("[class*='_search']").slice(0, 72))
	check('the rail enters from its own edge, not from the wide content\'s',
		bare.includes('@keyframes purifier-rail-in') && bare.includes('animation-name: purifier-rail-in') && rule("[class*='_railIn']") !== '')
	check('the move between the two stops lands when the shell swaps its stage',
		easing.includes('data-purifier-easing') && easing.includes('transition: grid-template-columns 150ms')
			&& !easing.slice(0, easing.indexOf('{')).includes('data-purifier-rail'), easing.slice(0, 128))
	check('and a viewer who asked for less motion gets the track on its number',
		/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\[data-purifier-easing\][\s\S]*?transition: none/.test(bare),
		bare.slice(bare.lastIndexOf('@media (prefers-reduced-motion: reduce)')))
	// macOS is the one platform whose rail shares its top band with the window's
	// own buttons: the shell keeps the collapse toggle in the window strip there,
	// and that strip is measured for a 56px column.
	// Read by prelude and the block that follows it: the strip's rules sit behind
	// a comment block and a platform gate, and the rule matcher above reads the
	// flat fragments by pairs.
	const block = (needle) => {
		const at = bare.indexOf(needle)
		return at === -1 ? '' : bare.slice(at, bare.indexOf('}', at)).replace(/\s+/g, ' ')
	}
	const stripRule = `[data-platform='darwin'][data-purifier-rail='mini'] [class*='_sidebarCol'] [class*='_topStrip'] {`
	check('macOS takes the window strip into the rail\'s own row',
		block(stripRule).includes('height: 32px') && block(stripRule).includes('justify-content: center'), block(stripRule).slice(0, 96))
	check('macOS starts the column below the window-chrome band',
		declaring("[class*='_root'][class*='_collapsed']", 'padding-top: 58px') !== '')
	// The window's own buttons are wider than the rail — (16, 18), 20px apart and
	// 12px across, so the third one ends at 68px, past the knob's widest column —
	// so the panel's ground would run between them. What macOS gets instead is
	// that ground on the rail's own head: the column wears the panel's token over
	// the row the window's controls stand in — the frame's seat is 28px from 11px
	// down, and the lights' own 12px circles open at 18, so 40px is that row — and
	// hands the material back over the 18px under it, so the ground is whole again
	// on the line the rail's head opens at, which is the 58px the column starts at
	// above. It is the column's own background rather than a band of the frame's:
	// the panel to its right paints the same token from its own edge, so the two
	// meet on one surface, and a ground that simply stopped on that line — which
	// is what a band over the frame was — read as a rail sawn off at the top.
	const chromeGround = body2(rules.find(text => text.includes('linear-gradient')
		&& text.slice(0, text.indexOf('{')).includes(column)
		&& text.slice(0, text.indexOf('{')).includes("data-platform='darwin'")) ?? '')
	check('macOS grounds the window-chrome band the rail is too narrow for',
		chromeGround.includes('background: linear-gradient(')
			&& chromeGround.includes('var(--dsw-alias-bg-base) 0')
			&& chromeGround.includes('var(--dsw-alias-bg-base) 40px'),
		chromeGround.slice(0, 140))
	check('and the ground is drawn out rather than cut, by the line the head opens on',
		chromeGround.includes('transparent 58px')
			&& declaring("[class*='_root'][class*='_collapsed']", 'padding-top: 58px') !== '',
		chromeGround.slice(0, 160))
	check('and it is the rail\'s own surface, not a band left over the frame',
		rules.every(text => !(text.slice(0, text.indexOf('{')).includes("[class*='_frame']")
			&& text.includes("content: ''"))))
	check('macOS gives up the empty brand row the strip replaced',
		body2(darwin("[class*='_logoRow']")).includes('height: 0'))
	// The head is the mark and stays the mark: the shipped rail swaps it for the
	// panel glyph on hover, hands the cell the icon button's own face, and mounts
	// its tooltip — labelled for the expanded column — beside it. Three boxes and
	// a bubble, all of them the mark's cell, and the sheet answers each one.
	const headGlyph = declaring("[class*='_toggle']:hover [class*='_panelIcon']", 'display: none')
	const headMark = declaring("[class*='_toggle']:hover [class*='_railMark']", 'display: inline-flex')
	const headFace = declaring("[class*='_toggle']:hover", 'background: 0 0')
	const headBubble = declaring("[class*='_toggle'] ~ [role='tooltip']", 'display: none')
	check('the head keeps the mark when the pointer rests on it',
		headMark !== '' && headGlyph !== '', `${headMark.slice(0, 40)} / ${headGlyph.slice(0, 40)}`)
	check('and hovering the head paints no button face under it',
		headFace.includes('background: 0 0'), headFace.slice(0, 96))
	check('and the label the shipped toggle carries does not stand over the mark',
		headBubble.includes('display: none'), headBubble.slice(0, 96))
	// The mark's own row and the chrome under it are parted here the way the
	// directory is parted from the rows above it: a gap the head writes as its
	// own bottom margin, and a hairline standing in the middle of it. The head is
	// the window strip on macOS and the logo row everywhere else, so both carry
	// the margin and both carry the seam — and the empty brand row macOS leaves
	// under the strip is why the gap has to be one margin rather than a row: it
	// is that row, measured to nothing, that the strip's margin reaches across.
	const seam = rules.find(text => text.slice(0, text.indexOf('{')).includes('::before')
		&& text.slice(0, text.indexOf('{')).includes("[class*='_topStrip']")) ?? ''
	const seamPrelude = seam.slice(0, seam.indexOf('{'))
	const headRow = declaring("[class*='_logoRow']", 'margin-bottom: 12px')
	check('the mark\'s own row opens the gap the controls start under',
		block(stripRule).includes('margin: 0 0 12px') && block(stripRule).includes('position: relative')
			&& headRow.includes('position: relative'),
		block(stripRule).slice(0, 96))
	check('the seam is the directory\'s own hairline, in the middle of that gap',
		body2(seam).includes('width: 12px') && body2(seam).includes('height: 1px')
			&& body2(seam).includes('bottom: -6px') && body2(seam).includes('transform: translate(-50%, 50%)')
			&& body2(seam).includes('var(--dsw-alias-border-l3)'),
		body2(seam).slice(0, 120))
	check('both heads wear the seam, each gated to its own platform',
		seamPrelude.includes("html[data-platform='darwin']") && seamPrelude.includes(":not([data-platform='darwin'])")
			&& seamPrelude.includes("[class*='_topStrip']::before") && seamPrelude.includes("[class*='_logoRow']::before"),
		seamPrelude.replace(/\s+/g, ' ').slice(0, 120))
}

/**
 * Assert the seat the collapse toggle stands in. The button is taken off the
 * column — a control on the column travels with every collapse, which is what
 * the reader's pointer is left chasing — and given the box the shell's own
 * window-chrome control occupies once the column is gone: the same two numbers,
 * in all three states, so the pointer never has to look for it. The rail's head
 * keeps the mark and gives up the control, and the sidebar's copy of the button
 * steps out of the way once the shell's own seat stands there.
 * @param css - the stylesheet text the browser receives.
 */
function checkChromeSeat(css) {
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const all = [...bare.matchAll(/[^{}]+\{[^{}]*\}/g)].map(match => match[0])
	/** The one rule naming every needle, and (when asked) carrying `gate`. */
	const rule = (needles, gate = '') => all.find(text => {
		const prelude = text.slice(0, text.indexOf('{'))
		return needles.every(needle => prelude.includes(needle)) && prelude.includes(gate)
	}) ?? ''
	/** Its declarations, whitespace flattened for the read-back below. */
	const body = (needles, gate = '') => {
		const text = rule(needles, gate)
		return text.slice(text.indexOf('{')).replace(/\s+/g, ' ')
	}
	/** The strip's own toggle, which is what every rule here dresses. */
	const toggle = ["[class*='_sidebarCol']", "[class*='_topStrip']", "[class*='_toggle']"]
	const seat = body(toggle)
	const fullscreen = body(toggle, '[data-fullscreen]')
	const head = body(toggle, "data-purifier-rail='mini'")
	const gone = body(toggle, "data-purifier-rail='hidden'")
	const bubble = body(['[data-shell-leading]', "[role='tooltip']"], "data-purifier-rail='mini'")

	check('the toggle stands in the window\'s chrome, off the column',
		seat.includes('position: fixed') && seat.includes('top: 11px') && seat.includes('left: 88px'),
		seat.slice(0, 96))
	check('and in fullscreen it moves in with the window\'s buttons, as the shell\'s own seat does',
		fullscreen.includes('left: 12px'), fullscreen.slice(0, 48))
	check('the rail\'s head keeps the mark and gives the cell up',
		head.includes('position: relative') && head.includes('left: auto') && head.includes('pointer-events: none')
			&& head.includes('-webkit-app-region: initial'),
		head.slice(0, 144))
	check('and the column gone, the shell\'s own seat carries the button alone',
		gone.includes('display: none'), gone.slice(0, 48))
	// The seat's control takes the collapse's second stop from the rail, so the
	// copy the shell mounts beside it — written for a column it believes is gone —
	// is not what the click does.
	check('the seat\'s own bubble stands down where its copy would be wrong',
		bubble.includes('display: none'), bubble.slice(0, 64))
	// The strip is the darwin shell's own window band — the desktop window and a
	// browser served by a macOS host both wear it. Scoping by it is what keeps
	// the seat off the Windows caption, where the shell already pins its own
	// toggle at the window's left edge.
	// The set is read once and counted: an `every` over nothing passes, and the rule
	// it filters for is the same one the seat's own check above needs — so the count
	// is stated here rather than borrowed from that check's subject.
	const pinned = all.filter(text => text.includes("[class*='_toggle']") && text.includes('position: fixed'))
	check('the toggle is only ever taken out of the column behind the window strip',
		pinned.length > 0
		&& pinned.every(text => text.slice(0, text.indexOf('{')).includes("[class*='_topStrip']")),
		`${pinned.length} pinned rule(s)` + (pinned
			.filter(text => !text.slice(0, text.indexOf('{')).includes("[class*='_topStrip']"))
			.map(text => text.slice(0, text.indexOf('{')).replace(/\s+/g, ' ')).join(' | ') || ''))
}

/**
 * Assert the light a drag pulls out of the sidebar's edge. The rules are read by
 * prelude, the way the rail's are, because every claim here is about a selector:
 * the light is lit by the frame's own dragging stamp and by nothing else, it
 * stands out of the pointer's way above the columns, it fades along the edge
 * rather than ending in a cut, and the draw-out is the one thing a viewer who
 * asked for reduced motion gives up.
 * @param css - the stylesheet text the browser receives.
 */
/**
 * The session head's view rail: the switcher out of the head's second row and
 * stood on its end at the column's leading edge, in the gutter the transcript's
 * own axis leaves there. The rules are read as text here; whether the frame
 * they describe lands is `head.browser.mjs`.
 * @param css - the assembled stylesheet.
 */
function checkViewRail(css) {
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const rules = [...bare.matchAll(/[^{}]+\{[^{}]*\}/g)].map(match => match[0])
	const rail = rules.filter(text => /data-purifier-view-rail|data-conversation-tabs|data-conversation-composer-overlay/.test(text))
	const prelude = (text) => text.slice(0, text.indexOf('{')).replace(/\s+/g, ' ').trim()
	const block = (text) => text.slice(text.indexOf('{')).replace(/\s+/g, ' ')
	const at = (exact) => rail.find(text => prelude(text) === exact) ?? ''
	// The two edges are the same rule twice, with its two edges swapped: that is the whole
	// of what the sheet says separates them, and a third difference would mean the rail is
	// drawn differently on one side than the other rather than hung on the other side.
	// Read by property, not by line: the two rules both set `left` and `right`, and it is
	// the values that are swapped between them.
	const declared = (text) => Object.fromEntries([...block(text).matchAll(/([a-z-]+)\s*:\s*([^;]+);/g)]
		.map((match) => [match[1], match[2].trim()]))
	const edgeLeft = declared(at("html[data-purifier-view-rail='left'] [data-conversation-tabs]"))
	const edgeRight = declared(at("html[data-purifier-view-rail='right'] [data-conversation-tabs]"))
	const names = [...new Set([...Object.keys(edgeLeft), ...Object.keys(edgeRight)])]
	const differing = names.filter((name) => edgeLeft[name] !== edgeRight[name])
	check('the two edges of the view rail differ in their own two edges and nothing else',
		names.length > 0 && Object.keys(edgeLeft).length === Object.keys(edgeRight).length
			&& differing.length === 2 && differing.every((name) => name === 'left' || name === 'right'),
		`${names.length} propert(ies) each, differing: ${differing.join(', ') || 'none'} of ${names.join('/')}`)
	const stage = 'html[data-purifier-view-rail]'
	const head = at(`${stage} header[data-window-drag]:has([data-conversation-tabs])`)
	const strip = at(`${stage} [data-conversation-tabs]`)
	const left = at("html[data-purifier-view-rail='left'] [data-conversation-tabs]")
	const right = at("html[data-purifier-view-rail='right'] [data-conversation-tabs]")
	const cell = at(`${stage} [data-conversation-tabs] > button`)
	const bar = at(`${stage} [data-conversation-tabs] > button::after`)
	const bandLeft = at("html[data-purifier-view-rail='left'] [data-conversation-composer-overlay]")
	const bandRight = at("html[data-purifier-view-rail='right'] [data-conversation-composer-overlay]")

	check('the view rail is dressed', rail.length >= 8, `${rail.length} rule(s)`)
	// Every rule stands behind the attribute the script writes, so the stop that
	// asks for the shell's own head — which writes none — leaves nothing to undo.
	check('every rule the rail adds stands behind the script\'s stage attribute',
		rail.length >= 8 && rail.every(text => prelude(text).startsWith('html[data-purifier-view-rail')),
		rail.map(prelude).join(' | '))
	// The head's own 76px floor and the 10px the tabless branch adds are what
	// hold the switcher's row open; the row comes back only where a switcher is.
	check('the head gives the switcher\'s row back, and only where one stands',
		head !== '' && block(head).includes('min-height: 0') && block(head).includes('padding-bottom: 10px'), block(head).slice(0, 96))
	// `grid-area: auto` is what makes the head's padding box the rail's
	// containing block rather than the grid area the strip's own column names, and
	// the edge is the one declaration the two stops disagree about.
	check('the rail hangs from the head\'s own box',
		strip !== '' && block(strip).includes('position: absolute') && block(strip).includes('top: 100%')
		&& block(strip).includes('grid-area: auto') && !block(strip).includes('left:') && !block(strip).includes('right:'),
		block(strip).slice(0, 150))
	check('the stops choose the edge and nothing else',
		block(left).includes('left: 0') && block(left).includes('right: auto')
		&& block(right).includes('left: auto') && block(right).includes('right: 0'),
		`${block(left)} | ${block(right)}`)
	check('the strip is out of the pointer\'s way and above the transcript',
		block(strip).includes('pointer-events: none') && block(strip).includes('z-index: 7'), block(strip).slice(0, 150))
	check('a cell is the shell\'s tab stood on its end',
		cell !== '' && block(cell).includes('writing-mode: vertical-rl') && block(cell).includes('width: 28px'), block(cell).slice(0, 120))
	// The bar keeps the shell's own two colours (transparent, then the state
	// colour under aria-selected) and answers only its geometry.
	check('the bar is the shell\'s own, turned down the cell',
		bar !== '' && block(bar).includes('width: 2px') && block(bar).includes('height: auto') && !block(bar).includes('background:'), block(bar).slice(0, 140))
	check('a full-bleed view reserves the rail\'s band on the rail\'s own side',
		block(bandLeft).includes('padding-left: 36px') && block(bandRight).includes('padding-right: 36px'),
		`${block(bandLeft)} | ${block(bandRight)}`)

	// The stops the form offers and the stages the script writes live in two
	// fragments and are read by two different machines; a stop with no stage would
	// leave the knob writing an attribute the sheet has no rules for.
	const client = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
	const list = (text) => (text ?? '').split(',').map(value => value.trim().replace(/^'|'$/g, '')).filter(value => value !== '')
	const offered = list(/key: 'viewRail'[^\]]*options: \[([^\]]*)\]/.exec(client)?.[1])
	const staged = list(/const VIEW_RAILS = \[([^\]]*)\]/.exec(client)?.[1])
	check('every stop the form offers names a stage the script writes',
		offered.length === 3 && offered.join(',') === staged.join(','), `${offered.join(',')} vs ${staged.join(',')}`)
}

function checkDragBeam(css) {
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const rules = [...bare.matchAll(/[^{}]+\{[^{}]*\}/g)].map(match => match[0])
	const beam = '.dsh-purifier-drag-beam'
	const block = (text) => text.slice(text.indexOf('{')).replace(/\s+/g, ' ')
	/** The one rule whose prelude carries `needle`, among those that do. */
	const rule = (needle) => rules.find(text => text.slice(0, text.indexOf('{')).includes(needle)) ?? ''
	const light = rules.filter(text => text.includes(beam))
	// The lit state is the dragging stamp and the stamp alone: the sheet owns no
	// second switch for it, so a drag that ends anywhere takes the light with it.
	const lit = light.filter(text => block(text).includes('opacity: 1'))
	const box = block(rule(beam))
	const ray = block(rule(`${beam}::before`))
	const drag = "[data-purifier-dragging]"

	check('the edge drag is dressed', light.length >= 2, `${light.length} rule(s)`)
	check('the light is drawn over the columns and never in the pointer\'s way',
		box.includes('position: fixed') && box.includes('pointer-events: none') && box.includes('z-index: 14'), box.slice(0, 96))
	// The box is centred on the grip vertically and on the edge horizontally, so
	// its two halves are the two margins the script's numbers are read through:
	// the script writes the press's own line into `top` and the edge into the
	// box's transform, and neither number has to be named here.
	check('the box is the falloff around the grip the script writes',
		box.includes('margin-top: -100vh') && box.includes('height: 200vh')
			&& box.includes('width: 72px') && box.includes('margin-left: -36px'), box.slice(0, 120))
	check('the falloff is a mask, so the halo leaves with the line',
		box.includes('mask-image: radial-gradient(') && box.includes('#000 0%, #000 7%, transparent 100%'))
	// The ray straddles the seam rather than standing beside it: the seam is the
	// column's own half-pixel border off macOS and the centre column's on it.
	check('the ray stands on the seam, not beside it',
		ray.includes('left: 50%') && ray.includes('margin-left: -0.5px') && ray.includes('width: 1px'), ray.slice(0, 96))
	check('the ray is the shell\'s own accent, with a halo rather than a stroke',
		box.includes('--dsh-purifier-beam-ink: var(--dsw-alias-state-business-primary, #4176e6)')
			&& ray.includes('var(--dsh-purifier-beam-ink)') && ray.includes('color-mix(') && ray.includes('box-shadow:'),
		box.slice(box.indexOf('--dsh-purifier-beam-ink'), box.indexOf('--dsh-purifier-beam-ink') + 74))
	check('only a drag the rail owns lights it',
		lit.length === 1 && lit[0].slice(0, lit[0].indexOf('{')).includes(drag)
			&& lit[0].slice(0, lit[0].indexOf('{')).includes("[class*='_frame']")
			&& block(lit[0]).includes('opacity: 1'),
		lit.map(text => text.slice(0, text.indexOf('{')).trim()).join(' | '))
	// The draw-out is the entrance and the fade is the exit: a light that faded
	// in would soften the first frame of a light that is already being pulled.
	check('the light arrives at once, on the press',
		block(lit[0]).includes('transition: none'))
	// The draw is the one thing behind the motion gate, and the still light is on
	// the near side of it: a viewer who asked for reduced motion gets the ray
	// whole, standing still, and nothing else about it changes.
	const gate = bare.indexOf('@media (prefers-reduced-motion: no-preference)')
	check('the ray is drawn out of the grip',
		/@keyframes dsh-purifier-beam-draw\s*\{\s*from \{ transform: scaleY\(0\); \}/.test(bare)
			&& bare.includes(`.dsh-purifier-drag-beam::before {`)
			&& bare.slice(bare.indexOf('.dsh-purifier-drag-beam::before')).includes('transform-origin: 50% 50%'),
		String(gate))
	check('and only for a viewer who asked for motion',
		gate !== -1 && bare.slice(0, gate).includes('animation: dsh-purifier-beam-draw') === false
			&& bare.slice(gate).includes('animation: dsh-purifier-beam-draw 220ms'),
		bare.slice(gate, gate + 96).replace(/\s+/g, ' '))
	// Nothing else about the light moves: inside the fragment's own rules the one
	// animation declaration is the draw, and it stands inside the gate.
	const drawn = bare.slice(bare.indexOf(beam), bare.indexOf('@keyframes dsh-purifier-beam-draw'))
	check('the still light is not behind the motion gate',
		drawn.indexOf('animation:') > drawn.indexOf('@media (prefers-reduced-motion: no-preference)')
			&& drawn.slice(0, drawn.indexOf('animation:')).includes('opacity: 1'),
		drawn.slice(Math.max(0, drawn.indexOf('animation:') - 24), drawn.indexOf('animation:') + 40).replace(/\s+/g, ' '))
}

/**
 * Assert the mobile-gateway footer entry: its label goes away, its glyph rides
 * the account row's line, and the collapsed rail keeps its own layout.
 * @param css - the stylesheet text the browser receives.
 */
function checkMobileEntry(css) {
	check('the mobile entry hides its label', css.includes(`button[title='移动设备管理'] > span`) && css.includes('display: none'))
	check('the mobile entry rides the account row', css.includes(`[class*='_footArea']:has(button[title='移动设备管理'] > span)`) && css.includes('flex-direction: row'))
	check('the account row keeps the width it needs', css.includes(`[class*='_settingsArea']`) && css.includes('flex: 1 1 auto'))
	check('the glyph lands after the account row', css.includes(`[class*='_footerActions']`) && css.includes('order: 2'))
	// The plugin styles its button inline, so a bare rule would lose to it.
	check('the mobile entry overrides the inline button box',
		css.includes(`[class*='_footArea'] button[title='移动设备管理']`)
			&& css.includes('width: 28px !important') && css.includes('height: 28px !important')
			&& css.includes('padding: 0 !important') && css.includes('margin: 0 !important'))
	// The rail renders no label, which is what keeps the row layout off it.
	check('the row layout is inert in the collapsed rail', css.includes(`:has(button[title='移动设备管理'] > span)`))
}

/**
 * Assert the New Session row: the shipped bar gives up its fill, its border and
 * its label weight for the panel rows' box, gutter and glyph — and only while
 * it is expanded, since the label those rules are scoped by is what the rail
 * does not render.
 *
 * Every check reads the rules that name the bar rather than the whole
 * stylesheet, so a string that happens to appear in another rule cannot satisfy
 * one of them.
 * @param css - the stylesheet text the browser receives.
 */
function checkNewSessionRow(css) {
	// One rule, prelude and declarations, for every rule that names the bar.
	const rules = [...css.matchAll(/[^{}]*_newSession[^{}]*\{[^}]*\}/g)].map(match => match[0])
	const bar = rules.filter(rule => rule.includes(`[class*='_newSession']`)).join('\n')
	const content = rules.filter(rule => rule.includes(`[class*='_newSessionContent']`)).join('\n')
	check('the stylesheet reaches the bar', bar !== '')
	// The column stands in the selector so the row outranks the macOS washes,
	// and the label qualifies it so the rail keeps the shipped control. The rail
	// rules that name the same button are the other scope: they dress the
	// narrowed column, and they carry the stage attribute instead.
	check('the bar is reached through the column that owns it', bar.includes(`[class*='_sidebarCol']`))
	check('every rule on the bar is scoped to the expanded label or the rail',
		rules.length > 0 && rules.every(rule => rule.includes(':has(') || rule.includes("data-purifier-rail='mini'")),
		`${rules.length} rule(s)`)
	check('the bar drops its fill and its border', bar.includes('background: transparent') && bar.includes('border: none'))
	check('the bar takes the panel rows\' box', bar.includes('height: auto') && bar.includes('min-height: 36px') && bar.includes('padding: 7px 8px'))
	// The list keeps 4px between its entries, and the bar is the first of them,
	// so the gap under it is that same 4px. The bottom alone: the sides keep the
	// shipped 2px inset and the top the Windows titlebar's 8px.
	check('the bar sits on the list\'s own rhythm', bar.includes('margin-bottom: 4px') && !bar.includes('margin: 0 2px'))
	check('the bar takes the rows\' label weight', bar.includes('font-weight: 400'))
	check('the bar hovers on the rows\' surface', bar.includes(':hover') && bar.includes('var(--dsw-alias-interactive-bg-hover)'))
	check('the bar\'s line is left-aligned with the rows\' gutter', content.includes('justify-content: flex-start') && content.includes('gap: 8px'))
	check('the bar\'s glyph is the panel glyph\'s box and stroke', content.includes('width: 16px') && content.includes('height: 16px') && content.includes('stroke-width: 1'))
}

/**
 * Assert the composer card's radius. The shell paints the card at the panel
 * step — 28px, the tier it otherwise keeps for dialogs — while every surface the
 * card sits among is a step down. The card carries two arcs that have to move
 * together: its own corner, and the dashed outline the no-workspace state draws
 * on it at inset 0. Both take the conversation's own xl step, and the panel step
 * is left to the dialogs it belongs to.
 * @param css - the stylesheet text the browser receives.
 */
function checkComposerCard(css) {
	// The two rules whose prelude is the card itself, comments stripped so a
	// mention of the step in prose cannot be read as a declaration.
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const rules = [...bare.matchAll(/([^{}]*)\{([^}]*)\}/g)]
		.map(([, prelude, body]) => [prelude.trim(), body])
		.filter(([prelude]) => /^html \[data-composer-card\](::after)?$/.test(prelude))
	check('the stylesheet re-rounds the composer card', rules.length === 2, `${rules.length} rule(s)`)
	check('both of the card\'s arcs take the conversation\'s step', rules.every(([, body]) => body.includes('border-radius: var(--dsw-radius-xl)')))
	check('one rule is the card, the other the outline drawn on it', rules.some(([prelude]) => prelude.endsWith('::after')) && rules.some(([prelude]) => !prelude.endsWith('::after')))
	check('the composer card leaves the panel step to the dialogs that own it', rules.every(([, body]) => body.includes('--dsw-radius-panel') === false))
}

/**
 * Assert the light on the composer card's top edge, and that the field's own
 * focus is what lights it. The card is the width of the column and the one box
 * a reader types into: the caret says where the next character lands, but
 * nothing on the card says the card has the keyboard. The light hangs on the
 * card's '::before' rather than on '::after', because the no-workspace state
 * draws its dashed outline on '::after' at inset 0 — one pseudo, one thing — and
 * it is gated on the field rather than on ':focus-within', because the controls
 * this card holds keep their own rings and are not the draft.
 * @param css - the stylesheet text the browser receives.
 */
function checkComposerFocus(css) {
	// The card's own two rules, told apart from every other '::before' on the
	// card: the button's mark and the run edge's light are their own features'
	// and hang off children, so only a prelude that is the card — with the gate
	// on it or without — is read here. Comments are blanked by the reader, so a
	// colour named in prose is not read as a declaration either.
	const own = readRules(css).filter(rule => /^html \[data-composer-card\](?::has\(\[data-composer-input\]:focus\))?::before\s*\{/.test(rule.text))
	const still = own.filter(rule => !rule.text.includes(':has(')).map(rule => rule.text)
	const lit = own.filter(rule => rule.text.includes(':has(')).map(rule => rule.text)
	const edge = still[0] ?? ''
	const gate = lit[0] ?? ''
	check('the card carries a light of its own, one rule for the light and one for the state',
		still.length === 1 && lit.length === 1, `${still.length} + ${lit.length} rule(s)`)
	// The outline's pseudo is left to the outline: the light must not be drawn on
	// it, or the no-workspace state would be lit by a second hand.
	const outline = readRules(css).filter(rule => rule.text.includes('[data-composer-card]::after'))
	check('the light does not land on the pseudo the dashed outline owns',
		outline.length === 1 && !outline[0].text.includes('box-shadow'))
	check('the light rides the card\'s top pixel, clear of both of its 20px corners',
		edge.includes('top: 0;') && edge.includes('height: 1px') && edge.includes('left: 22px') && edge.includes('right: 22px'))
	check('the edge is lit from the middle out, with both ends given back',
		edge.includes('linear-gradient(') && edge.includes('color-mix(') && (edge.match(/17%/g) ?? []).length === 1 && (edge.match(/83%/g) ?? []).length === 1)
	check('the light spills off the edge both ways instead of sitting on it as a rule',
		edge.includes('0 -6px 18px -2px') && edge.includes('0 6px 16px -4px'))
	check('the light is the shell\'s focus ink, at a weight that reads as light rather than as a border',
		(edge.match(/var\(--dsw-alias-state-business-primary, #4176e6\)/g) ?? []).length === 4 && edge.includes('72%'))
	check('an unfocused card holds the light closed and dark',
		edge.includes('opacity: 0') && edge.includes('transform: scaleX(0)'))
	// The light opens out of the middle rather than appearing across the card:
	// both properties are on the same 200ms curve, so the fade is the expansion's
	// company rather than a second, slower move.
	check('and it arrives by opening out, on a transition rather than a cut',
		edge.includes('transform: scaleX(0)') && edge.includes('transition:') &&
		edge.includes('opacity 0.2s') && edge.includes('transform 0.2s'),
		(edge.match(/transition:[^;]*/) ?? [''])[0].replace(/\s+/g, ' '))
	check('the field itself is the gate, not every control the card holds',
		gate.includes(':has([data-composer-input]:focus)') && gate.includes('opacity: 1') &&
		gate.includes('transform: scaleX(1)') && !gate.includes('focus-within'))
	// A reader who asked for less motion keeps the state and loses the move.
	const calm = readRules(css).find(rule => rule.text.startsWith('@media (prefers-reduced-motion: reduce)') && rule.text.includes('[data-composer-input]') === false && rule.text.includes('[data-composer-card]::before'))?.text ?? ''
	check('a reader who asked for less motion gets the light without the move',
		calm.includes('transition: none'), calm.replace(/\s+/g, ' ').slice(0, 90))
}

/**
 * Assert the vim status line reads as part of the shell rather than as a bubble
 * over it: the line wears the shell's own dock type, carries no surface of its
 * own anywhere — no fill, no border, no shadow — and takes the pill only from
 * the seat the shell's dock row renders around it. The mode keeps its meaning
 * through its ink, which is what the stylesheet may spend.
 * @param css - the stylesheet text the browser receives.
 */
function checkVimStatus(css) {
	const parked = /\.dsh-purifier-vim-status\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
	const docked = /\.dsh-purifier-vim-seat \.dsh-purifier-vim-status\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
	const seat = /\.dsh-purifier-vim-seat\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
	const detail = /\.dsh-purifier-vim-detail\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
	const mode = /\.dsh-purifier-vim-mode\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
	const surface = /\b(background|border|box-shadow)\s*:/
	check('the status line borrows the shell\'s dock type',
		parked.includes('var(--dsh-content-font-size-secondary') && parked.includes('var(--dsw-font-family'),
		parked.replace(/\s+/g, ' ').slice(0, 80))
	check('the parked line carries no bubble of its own', surface.test(parked) === false, parked.replace(/\s+/g, ' '))
	check('the status line keeps the shell\'s quiet ink', parked.includes('var(--dsw-alias-label-tertiary'))
	check('the seat draws no row of its own', seat.includes('display: flex') && surface.test(seat) === false, seat.replace(/\s+/g, ' '))
	check('the docked line takes the dock\'s pill',
		docked.includes('position: static') && docked.includes('border-radius: 999px') && surface.test(docked) === false,
		docked.replace(/\s+/g, ' '))
	// The shell centres its dock row on the row's own width, so a line that sized
	// itself from its text moved every item beside it — 51px on one key, measured
	// in the browser. The slot is fixed and the line is one line box tall, which
	// is what the geometry check in verify.browser.mjs then holds to zero.
	check('the docked line sits in a fixed slot rather than one its text sizes',
		seat.includes('flex: 0 1 auto') && /width:\s*var\(--dsh-purifier-vim-slot/.test(seat),
		seat.replace(/\s+/g, ' '))
	check('and takes the shell\'s own line box, so docking it moves nothing',
		/padding:\s*0 8px/.test(docked) && docked.includes('width: 100%'), docked.replace(/\s+/g, ' '))
	check('the cut the slot makes is a real one, not a pushed-out box',
		detail.includes('min-width: 0') && detail.includes('text-overflow: ellipsis'), detail.replace(/\s+/g, ' '))
	check('the mode is marked by its ink, not by a chip', surface.test(mode) === false && mode.includes('letter-spacing'), mode.replace(/\s+/g, ' '))
	check('the stop name is separated the way the shell separates its items',
		css.includes('.dsh-purifier-vim-detail:not(:empty)::before') && css.includes('var(--dsw-alias-separator-primary'))
}

/**
 * Assert the cursor's own mark on a message: the caret is a position in the text,
 * and the box it draws is the size of one character. The stop cursor frames a
 * whole block, which is no help at all inside one — an answer is many lines — so
 * the layer draws a character-sized frame at the character's own rect instead, in
 * the layer's ink and with the stroke inside the glyph's cell. Its selection
 * borrows the stop layer's mark rather than inventing a second surface, and the
 * mode that selects wears the warning ink the stop layer's visual mode already
 * wears.
 * @param css - the stylesheet text the browser receives.
 */
function checkVimText(css) {
	const caret = /\.dsh-purifier-vim-text\s*\{([^}]*)\}/.exec(css)?.[1]?.replace(/\s+/g, ' ') ?? ''
	check('the text caret is a character-sized frame the layer places itself',
		caret.includes('position: absolute') && caret.includes('box-sizing: border-box')
			&& caret.includes('border: 1.5px solid currentColor') && caret.includes('border-radius: 2px')
			&& caret.includes('background: color-mix') && caret.includes('width: 2px') === false,
		caret.slice(0, 200))
	// Two marks, and the difference is what they mean: a stop is a box the cursor
	// frames, and a character selection is a highlight over the text itself — no
	// frame, because a frame around a line of text reads as a block that was picked.
	const select = /\.dsh-purifier-vim-select\s*\{([^}]*)\}/.exec(css)?.[1]?.replace(/\s+/g, ' ') ?? ''
	const stopMark = /\.dsh-purifier-vim-mark\s*\{([^}]*)\}/.exec(css)?.[1]?.replace(/\s+/g, ' ') ?? ''
	check('a character selection is a highlight rather than a frame',
		select.includes('background: color-mix') && select.includes('border-radius: 2px')
			&& select.includes('border:') === false,
		select.slice(0, 160))
	check('and a selection of stops is still the box it always was',
		stopMark.includes('border: 1px solid') && stopMark.includes('background:'), stopMark.slice(0, 160))
	check('the selecting mode wears the warning ink',
		/\.dsh-purifier-vim-mode\[data-mode='textVisual'\]/.test(css)
			&& /\.dsh-purifier-vim-mode\[data-mode='visual'\][\s\S]{0,120}textVisual/.test(css),
		String(css.match(/\.dsh-purifier-vim-mode\[data-mode='textVisual'\]/) !== null))
}

/**
 * Assert the composer folded outside INSERT: the one thing in the frame that
 * looks like it takes text must stop looking like it when it does not. The fold
 * is a rule keyed on the layer's own `data-typing` attribute — the layer writes
 * its own node and never the shell's card — so what the sheet must carry is the
 * attribute in the prelude, a one-line cap on the field, the controls row stood
 * down, and the shelf's own line for an empty draft. The shelf also carries the
 * mode word the dock used to be alone in saying, and the focus light — which
 * says a key would land in the field — stands down with the fold: the shell
 * focuses the composer itself, so a lit edge over a shelf is the card claiming a
 * typing state the mode does not have. The two cards that keep their shape are
 * named here too: the workspace trigger is a picker, and a locked field cannot
 * keep a promise printed on it.
 * @param css - the stylesheet text the browser receives.
 */
function checkVimTyping(css) {
	const rules = readRules(css).map(rule => rule.text.replace(/\s+/g, ' '))
	const folded = rules.filter(text => text.includes("[data-typing='off']"))
	const of = (mark) => folded.find(text => text.includes(mark)) ?? ''
	const card = of('[data-composer-card]:not(')
	const field = of('[data-composer-input] {')
	const row = of("[class*='_row']")
	const placeholder = of('[data-composer-placeholder]')
	const hint = folded.find(text => text.includes('[data-composer-input]::before')) ?? ''
	const caret = of('.dsh-purifier-caret')
	const flow = of('.dsh-purifier-flow')
	const nextKey = of('.dsh-purifier-next-key')
	check('the fold is keyed on the layer\'s own attribute rather than on the card',
		folded.length >= 5 && card.includes('html:has(.dsh-purifier-vim') && card.includes("data-typing='off'"),
		String(folded.length))
	check('the shelf drops the card\'s own rhythm', /gap: 0/.test(card) && /padding-top: 4px/.test(card), card.slice(0, 120))
	check('one line is all the field keeps',
		/height: 28px/.test(field) && /min-height: 28px/.test(field) && /max-height: 28px/.test(field)
			&& /overflow: hidden/.test(field) && /white-space: nowrap/.test(field),
		field.slice(0, 160))
	check('the controls row stands down rather than moving', /display: none/.test(row), row.slice(0, 120))
	// The empty shelf holds nothing where the draft would be. The sentence that used
	// to stand there was painted inside the field's own one-line scrollport — a root
	// whose content is that line plus the draft's paragraph — so the box scrolled to
	// the caret and the sentence came out as the top half of its letters. The
	// shell's placeholder is the invitation the fold exists to take back, and
	// nothing is printed in its place.
	check('an empty shelf prints nothing in the draft\'s place',
		hint === '' && placeholder.includes('visibility: hidden'),
		`${hint} / ${placeholder.slice(0, 100)}`)
	// The light on the card's top edge answers "would a key land in the field?".
	// Outside INSERT it would not, and the shell focuses the composer on its own,
	// so the light has to stand down with the fold rather than stay lit over a
	// shelf the layer is driving.
	const dim = folded.find(text => text.includes('[data-composer-card]::before') && text.includes('opacity: 0')) ?? ''
	check('the typing light stands down with the fold',
		dim.includes("data-typing='off'") && dim.includes('transform: scaleX(0)'), dim.slice(0, 160))
	// The word the dock says is put on the card itself, where the reader looks
	// before typing, and the draft begins after it rather than under it.
	const word = folded.find(text => text.includes("content: 'NORMAL'")) ?? ''
	// The gate is the layer's own attribute rather than the status line's chip: the
	// composer dock adopts the status line the moment a seat exists, and the chip
	// then lives outside this layer for good — a rule that asked for it as a
	// descendant kept the fold and lost the word on every real session.
	check('the shelf names its mode where the reader is looking',
		word.includes("[data-typing='off'][data-mode='normal']") && word.includes('::after')
			&& word.includes('pointer-events: none') && !word.includes('dsh-purifier-vim-mode'), word.slice(0, 200))
	const gutter = folded.find(text => text.includes('[data-composer-input]') && text.includes('padding-left: 78px')) ?? ''
	check('and the draft starts after the word, not under it',
		gutter.includes('aria-haspopup') && gutter.includes('aria-disabled'), gutter.slice(0, 160))
	check('the shell\'s placeholder is hidden rather than rewritten',
		placeholder.includes('visibility: hidden'), placeholder.slice(0, 120))
	const folding = folded.filter(text => text.includes('[data-composer-card]') && text.includes('[data-composer-input]'))
	check('a workspace picker keeps its own shape',
		folding.length >= 4 && folding.every(text => text.includes("aria-haspopup='menu'")),
		String(folding.length))
	// A locked field cannot keep the promise a shelf makes — that a character would
	// land in it — so the fold leaves its own placeholder alone and the mode word
	// does not stand on it either.
	check('a locked field keeps the placeholder it cannot stand behind',
		placeholder.includes("aria-disabled='true'") && word.includes("aria-disabled='true'"),
		`${placeholder.slice(0, 100)} / ${word.slice(0, 60)}`)
	check('the drawn caret stands down in the composer', caret.includes('visibility: hidden'), caret.slice(0, 140))
	check('the run edge keeps its place in the bar', /padding: 0/.test(flow), flow.slice(0, 120))
	check('the next tab loses the key it cannot keep and keeps its label',
		nextKey.includes('display: none') && nextKey.includes('.dsh-purifier-next-key'), nextKey.slice(0, 140))
	check('the fold is a state, not a move',
		folded.every(text => text.includes('transition') === false), folded.filter(text => text.includes('transition')).length)
}

/**
 * A stylesheet's top-level rules, in order, each with the blocks it stands in.
 *
 * The sheet is a list of rules at column zero, but not all of them are top
 * level: the reduced-motion answer is a rule inside an at-block. Reading the
 * text with balanced braces is what keeps those apart without a regular
 * expression that has to know how deep a block nests.
 * A rule's own text is what it declares, not the comment that introduces it:
 * prose beside a rule mentions names the rule does not use, and a check that
 * reads them would be checking the comment.
 * @param css - the stylesheet text the browser receives.
 * @returns one entry per rule: its text, and the number of blocks it stands in.
 */
function readRules(css) {
	// Comments first, and replaced by spaces rather than cut: what is left is
	// the same length, so a rule's text is a slice of the sheet and a block's
	// opening still stands where it did.
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '))
	const found = []
	let depth = 0
	let wrapped = 0
	let start = 0
	for (let at = 0; at < bare.length; at += 1) {
		const char = bare[at]
		if (char === '{') {
			if (depth === 0 && bare.slice(start, at).trim().startsWith('@')) wrapped = 1
			depth += 1
			continue
		}
		if (char !== '}') continue
		depth -= 1
		if (depth > 0) continue
		found.push({ text: bare.slice(start, at + 1).trim(), wrapped: wrapped > 0 })
		wrapped = 0
		start = at + 1
	}
	return found
}

/**
 * Assert the composer's action button. The shell paints the send arrow and the
 * stop square in the info fill — the one chromatic control left in an otherwise
 * neutral composer — on a 34px disc that outgrew the 28px controls beside it and
 * sat 2px below their line, and draws the stop glyph as a squat rounded rect.
 * The stylesheet takes the button out of the row and into the card's own corner,
 * dresses the send as the shell's ghost Button the microphone beside it is, and
 * redraws the stop glyph — all of which has to be done without touching the
 * controls the card's other slots register.
 * @param css - the stylesheet text the browser receives.
 */
function checkComposerButton(css) {
	// Every rule that names the action button, read at the top level of the
	// sheet's own brace depth: a comment above a rule, a mention of the name
	// inside one, and the rules nested in a block (the reduced-motion answer)
	// are each counted where they stand rather than read as preludes. The
	// command line's own rules on the same control are its check's, not this
	// one's: they are scoped by the attribute the script writes, and they are
	// read back in `checkCommandSheet`.
	const read = readRules(css).filter(rule => rule.text.includes(`[class*='_primary']`) && !rule.text.includes('data-dsh-purifier-cmd'))
	const rules = read.filter(rule => !rule.wrapped).map(rule => rule.text)
	// The run edge stands both discs down, so this check reads the rules that
	// *dress* them: the flow sheet's own two rules hide the ink and take the
	// pointer away, and they are its own check's (`checkFlowSheet`). They are told
	// apart by the property that is the whole of them.
	const hides = rules.filter(rule => !rule.slice(0, rule.indexOf('{')).includes('> svg') && rule.includes('visibility: hidden'))
	const dresses = rules.filter(rule => !hides.includes(rule))
	// The two states are told apart by the shipped stop glyph the button holds.
	// The send's own mark rule names that glyph too — in a :not(), where it says
	// which state the rule is for — so a state rule is one that matches on the
	// glyph without excluding it. The stop's rules carry the local name twice,
	// which narrows nothing and outranks the ring's own rules; that duplication
	// is what the checks below hold in place.
	const matches = (rule) => rule.includes(':has(> svg > rect)') && !rule.includes(':not(:has(> svg > rect))')
	const send = dresses.filter(rule => !matches(rule)).join('\n')
	const stop = dresses.filter(matches).join('\n')
	check('the stylesheet reaches the composer button', dresses.length === 12, `${dresses.length} rule(s)`)
	check('the run edge stands both discs down, in the card and in the trailing group',
		hides.length === 2 && hides.every(rule => rule.includes('[data-composer-card]') && rule.includes(`[class*='_primary']`)),
		`${hides.length} rule(s)`)
	// Two steps, and both are needed: "primary" is declared by five packages, and
	// the composer card holds slots registered by others still.
	check('every rule on the button is scoped to the card', rules.every(rule => rule.includes('[data-composer-card]')))
	check('every rule on the button is scoped to the controls row', dresses.every(rule => rule.includes(`[class*='_standardControls'] ~`)))
	// The button hangs from the trailing group rather than the card: that group
	// is the row's controls line, which moved from 20px to 24px above the card's
	// foot when the 0.3 shell grew the row's controls and padding. The 32px right
	// offset reaches from the row's reserved 40px edge to the card's 8px inset.
	const trailing = /html \[data-composer-card\] \[class\*='_trailing'\]\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
	check('the button hangs from the trailing group that holds the row\'s controls',
		trailing.includes('position: relative'), trailing.replace(/\s+/g, ' ').slice(0, 80))
	check('the button leaves the row\'s flow for the card\'s own corner',
		send.includes('position: absolute') && send.includes('top: calc(50% - 14px)')
			&& send.includes('right: -32px') && send.includes('bottom: auto'),
		send.replace(/\s+/g, ' ').slice(0, 180))
	check('the button takes the size the row\'s other controls take',
		send.includes('width: 28px') && send.includes('height: 28px'))
	// The shipped disc carries a 2px lift to sit in the row it is taller than;
	// a button placed against the card has no row to be lifted inside.
	check('the button drops the shipped lift', send.includes('transform: none'))
	// The button is out of the flow, so nothing stops the model's label running
	// under it: the row the button left has to make room for its box.
	const row = /html \[data-composer-card\] \[class\*='_row'\]\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
	check('the controls row stops short of the button it no longer holds',
		row.includes('padding-right: 40px'), row.replace(/\s+/g, ' '))
	// The send is dressed as the microphone the shell's voice input seats beside
	// it: the shell's ghost Button, sm. Its ink is the Button's — the label's
	// primary at full strength — and not a thinned print of it.
	const base = dresses[0] ?? ''
	check('the send button leaves the info fill for the card\'s own ground',
		base.includes('background: transparent') && base.includes('color: var(--dsw-alias-label-primary, #f9fafb);'),
		base.replace(/\s+/g, ' ').slice(-120))
	check('and its ink is the label\'s own at full strength, as the microphone\'s is',
		send.includes('color-mix(') === false && send.includes('var(--dsw-alias-label-caption') === false)
	// An empty composer cannot send, and says so the way the shell's Button says
	// a microphone is locked: the same ink, at 40%, in place.
	const disabled = dresses.find(rule => rule.slice(0, rule.indexOf('{')).trim().endsWith(':disabled')) ?? ''
	check('an empty composer stands the mark down to the Button\'s 40%, in its own ink',
		disabled.includes('opacity: 0.4') && disabled.includes('color:') === false,
		disabled.replace(/\s+/g, ' ').slice(-80))

	// The mark. The shell's arrow on this button is one filled path, drawn for a
	// white arrow on a blue disc, which is heavier than the microphone's stroke
	// beside it, so it is hidden and a hollow right-pointing triangle is masked in
	// behind it — in the shape's own alpha, so the ink still comes from the theme.
	check('the shipped arrow is hidden, not restyled',
		send.includes(`:not(:has(> svg > rect)) > svg`) && send.includes('display: none'))
	const mark = dresses.find(rule => rule.includes('--dsh-purifier-send-mark')) ?? ''
	check('the mark is drawn as a mask, so it takes the theme\'s ink',
		mark.includes('--dsh-purifier-send-mark: url("data:image/svg+xml,') && mark.includes('stroke-width='),
		mark.replace(/\s+/g, ' ').slice(0, 90))
	// A hollow triangle rather than the shell's arrow: both send marks agree on the
	// 16-unit grid, the right-pointing path, and the round joins that keep its three
	// points from reading as a media glyph's hard corners.
	check('the mark is a hollow right-pointing triangle with rounded points',
		mark.includes("fill='none'") && mark.includes("d='M3.6 3.4L12.4 8L3.6 12.6Z'")
			&& mark.includes("stroke-width='1.4'") && mark.includes("stroke-linejoin='round'")
			&& mark.includes("stroke-linecap='round'"),
		mark.replace(/\s+/g, ' ').slice(0, 180))
	check('the mark is painted in currentColor through the mask',
		send.includes('background: currentColor') && send.includes('mask: var(--dsh-purifier-send-mark)'))

	// No ring and no surface at rest; the pointer raises the ghost Button's own
	// surface, at the Button's compact corners, and the stop is the one state
	// that keeps a disc at rest.
	check('the button carries no ring and no surface of its own at rest',
		base.includes('background: transparent') && send.includes('box-shadow:') === false,
		base.replace(/\s+/g, ' ').slice(0, 90))
	const head = (rule) => rule.slice(0, rule.indexOf('{'))
	const hover = dresses.find(rule => head(rule).includes(':hover') && !matches(rule)) ?? ''
	const active = dresses.find(rule => head(rule).includes(':active') && !matches(rule)) ?? ''
	check('the pointer is answered with the ghost Button\'s surface, as the microphone\'s is',
		hover.includes('background: var(--dsw-alias-interactive-bg-hover)') && hover.includes('color:') === false,
		hover.replace(/\s+/g, ' ').slice(-100))
	check('and a press with the pressed surface a step heavier',
		active.includes('background: var(--dsw-alias-interactive-bg-active)'), active.replace(/\s+/g, ' ').slice(-100))
	// The send's pair is scoped to the send; the stop has a pair of its own, and
	// both take their answer from the same two tokens.
	check('both states answer the pointer on the shell\'s own two steps',
		[hover, active].every(rule => head(rule).includes(':not(:has(> svg > rect))'))
			&& hover.includes('var(--dsw-alias-interactive-bg-hover)')
			&& active.includes('var(--dsw-alias-interactive-bg-active)'))
	const corners = dresses.find(rule => /border-radius: var\(--dsw-radius-sm\)/.test(rule)) ?? ''
	check('the send takes the Button\'s compact corners, and the stop keeps the shell\'s disc',
		head(corners).includes(':not(:has(> svg > rect))') && stop.includes('border-radius: var(--dsw-radius-sm)') === false,
		head(corners).trim().slice(-60))
	// One width, one height, and both only in the rule that places the button:
	// a state that resized it would be a control changing shape under the
	// pointer.
	const boxed = dresses.filter(rule => !rule.includes('::before')).join('\n')
	check('and no state resizes the button',
		[...boxed.matchAll(/width: 28px/g)].length === 1 && [...boxed.matchAll(/height: 28px/g)].length === 1,
		`${[...boxed.matchAll(/width: /g)].length} width declaration(s) outside the mark`)
	check('the mark is printed at the microphone\'s 18px',
		send.includes('width: 18px') && send.includes('height: 18px') && send.includes('center / 18px 18px'), '18px in 28px')
	// Five rules, one per job: the flat mark, its hover, its press, the hidden
	// shipped glyph, and the square drawn in its place.
	check('the stop button is the one carrying the stop glyph', [...stop.matchAll(/:has\(> svg > rect\)/g)].length === 5, `${[...stop.matchAll(/:has\(> svg > rect\)/g)].length} rule(s)`)
	check('the stop is flat like the send: a bare mark, no surface at rest',
		stop.includes('background: transparent') && stop.includes('ghost-active-fill') === false)
	check('the stop button draws its glyph in the label ink', stop.includes('var(--dsw-alias-label-primary,'))
	check('the stop answers the pointer on the same two steps the send does',
		stop.includes('var(--dsw-alias-interactive-bg-hover)') && stop.includes('var(--dsw-alias-interactive-bg-active)'))
	check('the shipped stop glyph is hidden, not restyled', stop.includes('> svg') && stop.includes('display: none'))
	// The mark is the shell's own square at the arrow's own stroke: an outline, not a
	// filled blob, so the two states of one button share one weight.
	check('the stop glyph is redrawn as an outlined square in the glyph colour',
		stop.includes('width: 10px') && stop.includes('height: 10px')
		&& stop.includes('border: 1.2px solid currentColor') && stop.includes('border-radius: 3px')
		&& stop.includes('background: transparent'))
	check('the composer button borrows the shell\'s tokens', dresses.every(rule => !/(background|color|box-shadow):\s*(#|rgb|rgba)/.test(rule)))
	check('no rule names the info fill it replaces', css.includes('--dsw-alias-button-info-fill') === false)
}

/**
 * Assert the run edge: the composer card's own right-hand margin as the card's
 * action control while a turn is out, and nothing while one is not. The sheet
 * hangs it the card's full height against the rounded trailing edge, fuses it to
 * that edge by taking the card's own inset, draws its two glyphs — the stop, and
 * the arrow a draft typed during the run is queued with — and stands the shell's
 * own discs down by ink rather than by layout while it is up, because the strip
 * presses them. The checks below hold both what the strip is and what it
 * must not disturb.
 * @param css - the stylesheet text the browser receives.
 */
function checkFlowSheet(css) {
	const rules = readRules(css).filter(rule => rule.text.includes('.dsh-purifier-flow')).map(rule => rule.text)
	check('the stylesheet dresses the run edge', rules.length >= 10, `${rules.length} rule(s)`)
	// The strip is a child of the composer card — the shell's own overlay anchor —
	// so every rule that draws it is scoped to that card.
	check('every rule on the run edge is scoped to the card',
		rules.every(rule => rule.includes('[data-composer-card]')), `${rules.length} rule(s)`)
	// It is the card's own margin rather than an item of the controls row: pinned to
	// the trailing edge, the card's full height, and out of the card's flow.
	const strip = rules.find(rule => /\]\s*\.dsh-purifier-flow\s*\{/.test(rule)) ?? ''
	// The anchor the strip is rendered in is zero-height, and the strip is not its
	// child — the shell wraps every entry in a slot wrapper — so the anchor is named
	// by what it holds rather than marked by a script reaching for "the parent".
	check('the anchor the strip is rendered in is stood down by name, through what it holds',
		/\[data-composer-card\] \[class\*='_overlayAnchor'\]:has\(\.dsh-purifier-flow\)\s*\{\s*display: contents;\s*\}/.test(css)
		&& css.includes('dsh-purifier-flow-host') === false)
	check('the strip is hung on the card\'s own trailing edge',
		strip.includes('position: absolute') && strip.includes('inset: 0 0 0 auto'),
		strip.replace(/\s+/g, ' ').slice(0, 110))
	check('the strip spans the card rather than sitting in the row',
		strip.includes('width: 34px') && strip.includes('flex-direction: column') && strip.includes('cursor: pointer'))
	// The card's own radius on the trailing side only: the strip's outer edge is the
	// card's outer edge, so its corners are the card's arcs rather than two more.
	check('the strip takes the card\'s own radius on the edge it shares',
		/border-radius:\s*0 var\(--dsw-radius-xl\) var\(--dsw-radius-xl\) 0/.test(strip),
		(strip.match(/border-radius:[^;]*/) ?? ['none'])[0])
	// No material any more: the margin had a graphite ribbon laid down from the
	// card's own edge, and in the light reading that ribbon read as a slab standing
	// where the action button belongs. The strip keeps its box — a hit area and a
	// place for the corner mark — and paints nothing.
	check('the strip paints no material of its own',
		strip.includes('background-image: none')
		&& strip.includes('background-color: transparent')
		&& strip.includes('linear-gradient(') === false,
		(strip.match(/background[^;]*;/) ?? ['none'])[0])
	// The card parts for the strip while it is up, and is left exactly the shell's
	// own when it is not: the ':has()' is what makes that a fact about the DOM
	// rather than about the render.
	check('the card parts for the strip only while the strip is drawn',
		/\[data-composer-card\]:has\(\.dsh-purifier-flow\)\s*\{[^}]*padding-right: 34px/.test(css))
	check('and the controls row stands against it rather than short of it',
		/\[data-composer-card\]:has\(\.dsh-purifier-flow\)\s*\[class\*='_row'\]\s*\{[^}]*padding-right: 8px/.test(css))
	// The pointer's answer, which is the whole of what says "this is the button":
	// the corner box raises the same ghost fill the microphone's button does, on
	// the same 28px compact-cornered surface, rather than painting a ribbon or a
	// gradient across the edge behind it.
	const ghostHover = rules.filter(rule => rule.includes('.dsh-purifier-flow:hover::after'))
	const ghostActive = rules.filter(rule => rule.includes('.dsh-purifier-flow:active::after'))
	check('the pointer raises the microphone\'s ghost surface on the corner box, not a gradient',
		ghostHover.length > 0
		&& ghostHover.some(rule => rule.includes('background: var(--dsw-alias-interactive-bg-hover)'))
		&& ghostHover.every(rule => rule.includes('gradient') === false)
		&& ghostActive.some(rule => rule.includes('background: var(--dsw-alias-interactive-bg-active)'))
		&& ghostActive.every(rule => rule.includes('gradient') === false),
		ghostHover.map(rule => rule.replace(/\s+/g, ' ')).join(' | ').slice(0, 180))
	// The edge is drawn only while a turn is out, so it has no idle state to dress:
	// a rule for one would be the idle edge coming back.
	check('the sheet dresses no idle edge',
		rules.every(rule => !rule.includes('aria-disabled') && !rule.includes('data-running')),
		rules.filter(rule => rule.includes('aria-disabled') || rule.includes('data-running')).map(rule => rule.slice(0, rule.indexOf('{')).trim()).join(' | '))
	check('the strip keeps the shell\'s own focus ring',
		/\.dsh-purifier-flow:focus-visible\s*\{/.test(css))
	// Neither reading paints: no ribbon, no rim, no sheen. The corner mark is the
	// whole of what a running turn draws, and the card is the ground it stands on.
	check('the strip paints no material in either reading',
		rules.every(rule => !rule.includes('data-ds-dark-theme'))
		&& rules.every(rule => !rule.includes('--dsh-purifier-flow-margin')),
		rules.filter(rule => rule.includes('data-ds-dark-theme') || rule.includes('--dsh-purifier-flow-margin'))
			.map(rule => rule.slice(0, rule.indexOf('{')).trim()).join(' | ') || 'none')
	const light = rules.filter(rule => rule.includes('-light')).join('\n')
	check('the light that ran on the margin is stood down',
		/display: none/.test(light) && /animation:[^;]*dsh-purifier-flow-edge/.test(css) === false,
		(light.match(/display:[^;]*/) ?? ['none'])[0])
	// The corner holds the mark: the shell's own button box, so the two states stand
	// in the same place on the card.
	// Both marks on one point: the corner box's own centre, 22 from the right and 20
	// from the bottom (8 + 28/2, 6 + 28/2). Read off the two rules' insets and sizes,
	// so a later nudge to one mark cannot leave the same button standing in two
	// places between its two states.
	// The vertical seat is the row's measured controls line, not a literal foot
	// inset: 0.2 put that line 20px above the card's foot, 0.3's 32px controls
	// put it 24px. The `--purifier-action-center` variable carries the measured
	// value; the 20px fallback is the 0.2 line, so all three boxes agree on one
	// point in either build and the send/stop glyphs do not move between states.
	const bottomOf = (rule) => {
		const literal = /bottom:\s*(\d+)px/.exec(rule)
		if (literal !== null) return Number(literal[1])
		const measured = /bottom:\s*calc\(var\(--purifier-action-center,\s*(\d+)px\)\s*-\s*(\d+)px\)/.exec(rule)
		return measured === null ? NaN : Number(measured[1]) - Number(measured[2])
	}
	const markCentre = (selector) => {
		// The box rule, not the press state: a state rule scopes to the same class
		// without placing it, so the one that declares a width is the one to read.
		const rule = rules.find((one) => {
			const head = one.slice(0, one.indexOf('{')).trim()
			return head.endsWith(selector) && /width:\s*\d+px/.test(one)
		}) ?? ''
		const right = Number((/right:\s*(\d+)px/.exec(rule) ?? [])[1])
		const bottom = bottomOf(rule)
		const size = Number((/width:\s*(\d+)px/.exec(rule) ?? [])[1])
		return { x: right + size / 2, y: bottom + size / 2 }
	}
	check('the send and the stop stand on the corner box\'s one point',
		JSON.stringify(markCentre('.dsh-purifier-flow-send')) === JSON.stringify(markCentre('.dsh-purifier-flow-stop'))
		&& markCentre('.dsh-purifier-flow-stop').x === 22 && markCentre('.dsh-purifier-flow-stop').y === 20,
		`send ${JSON.stringify(markCentre('.dsh-purifier-flow-send'))} stop ${JSON.stringify(markCentre('.dsh-purifier-flow-stop'))}`)
	const corner = rules.find(rule => /\]\s*\.dsh-purifier-flow::after\s*\{/.test(rule)) ?? ''
	check('the corner the mark stands in is the shell button\'s own box',
		corner.includes('inset: auto 8px calc(var(--purifier-action-center, 20px) - 14px) auto')
		&& corner.includes('width: 28px') && corner.includes('height: 28px')
		&& corner.includes('border-radius: var(--dsw-radius-sm)'),
		corner.replace(/\s+/g, ' ').slice(0, 160))
	check('and the mark gives under the same press',
		/:active \.dsh-purifier-flow-stop,/.test(css.replace(/\s+/g, ' '))
		&& /transform: scale\(0\.9\)/.test(css))
	// The glyph that says what the press does — the triangle that sends, or the
	// square that stops. It is in the strip and is not a control of its own.
	const stop = rules.filter(rule => rule.includes('-stop')).join('\n')
	// The strip itself declares the mark the triangle paints, so the triangle's own
	// rule is told apart by its selector rather than by a mention.
	const send = rules.filter(rule => rule.slice(0, rule.indexOf('{')).includes('-send')).join('\n')
	check('the corner box and both marks read the row\'s measured controls line',
		corner.includes('calc(var(--purifier-action-center, 20px) - 14px)')
		&& stop.includes('bottom: calc(var(--purifier-action-center, 20px) - 8px)')
		&& send.includes('bottom: calc(var(--purifier-action-center, 20px) - 9px)'),
		`${corner.match(/inset:[^;]*/)?.[0]} / ${stop.match(/bottom:[^;]*/)?.[0]} / ${send.match(/bottom:[^;]*/)?.[0]}`)
	check('the triangle that sends is the composer\'s own mark, painted in currentColor',
		/--dsh-purifier-flow-send-mark:\s*url/.test(send) === false
		&& send.includes('mask: var(--dsh-purifier-flow-send-mark)')
		&& send.includes('background: currentColor')
		&& strip.includes('--dsh-purifier-flow-send-mark: url("data:image/svg+xml,'),
		send.replace(/\s+/g, ' ').slice(0, 120))
	check('and it is printed at the edge\'s scale rather than the disc\'s',
		send.includes('width: 18px') && send.includes('height: 18px'))
	// "The composer's own mark" is a claim about two declarations in two files, and
	// it is only true while their artwork is the same bytes: an arrow redrawn in
	// one sheet would otherwise leave the edge drawing the old one.
	const artwork = (name) => new RegExp(`${name}:\\s*(url\\("[^"]*"\\))`).exec(css)?.[1] ?? null
	check('and the edge\'s triangle is the very artwork the composer\'s corner prints',
		artwork('--dsh-purifier-flow-send-mark') !== null
			&& artwork('--dsh-purifier-flow-send-mark') === artwork('--dsh-purifier-send-mark'))
	// No clock: the light says the turn is still going, and nothing on the edge is
	// text to stop and read. A rule that set a duration down the strip would be the
	// clock coming back.
	check('the edge carries no clock',
		rules.every(rule => !rule.includes('-text') && !rule.includes('writing-mode')),
		rules.filter(rule => rule.includes('-text') || rule.includes('writing-mode')).map(rule => rule.slice(0, rule.indexOf('{')).trim()).join(' | '))
	// The mark on a lit margin is the label's ink — the ink the shell's own disc
	// draws it in — so it reads at full contrast over both readings of the accent.
	check('the square that says "stop" is the label\'s ink, drawn rather than shipped',
		stop.includes('mask: var(--dsh-purifier-flow-stop-mark)') && stop.includes('width: 16px')
		&& /--dsh-purifier-flow-stop-mark: url\("data:image\/svg\+xml,/.test(strip)
		&& /stroke-width='1\.2'/.test(strip))
	// The shell's own disc, stood down. Hidden by ink rather than removed: the 28px
	// box the composer sheet seats in the card's corner is left where it stands, so
	// the two sheets never disagree about a button that is not drawn.
	const hidden = readRules(css)
		.filter(rule => rule.text.includes(`[class*='_primary']`))
		.map(rule => rule.text)
		.filter(rule => !rule.slice(0, rule.indexOf('{')).includes('> svg') && /visibility:\s*hidden/.test(rule.slice(rule.indexOf('{'))))
	check('the shell\'s own disc is hidden rather than unmounted',
		hidden.length === 2 && hidden.every(rule => rule.includes('[data-composer-card]')),
		`${hidden.length} rule(s)`)
	check('and the hidden disc is given no pointer to answer',
		hidden.every(rule => rule.includes('pointer-events: none')))
	// The strip is drawn on every composer that has a Session, but not on one that
	// has none, and not at all with the switch off: hiding the shell's disc for as
	// long as this sheet is loaded would leave those cards with no way to send. Both
	// rules are therefore gated on the strip, which is what ':has()' is for.
	check('and the disc is stood down only while the strip is there to replace it',
		hidden.every(rule => rule.includes(':has(.dsh-purifier-flow)')),
		hidden.map(rule => rule.slice(0, rule.indexOf('{')).trim()).join(' | ').slice(0, 120))
	// The line of blue text after the transcript is the shell's own clock — `深度求索中，
	// 用时 2 分 57 秒` — and the one place the run's length is written: the strip
	// carries no clock, on purpose. An earlier build hid the line with the disc and
	// took the only clock off the screen, so the sheet is held to leaving it alone.
	check('the running line after the transcript keeps the shell\'s clock',
		/\[data-chat-running\]/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')) === false)
	// Every colour is the shell's but one: the light itself is white, which is not a
	// theme colour — it is what a light is in either reading — and it is written as
	// the keyword so a hard-coded colour cannot hide behind it.
	check('the run edge borrows the shell\'s tokens, and paints its light in white',
		rules.every(rule => !/(background|background-image|color|box-shadow):\s*(#|rgb|rgba)/.test(rule)))
}

/**
 * Assert the effort pane's slider: the menu is found from the radio rows it
 * contains rather than from a CSS Module hash, the rows lie on their side as
 * one monochrome rail, the selected fraction fills the line, the thumb is a
 * flat square on the selected stop, and only the slide is gated on the reader
 * welcoming motion. The buttons, their roles and their names stay the shell's.
 * @param css - the stylesheet text the browser receives.
 */
function checkEffortSlider(css) {
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const pane = "html [role='menu']:has(> div > button[role='menuitemradio'])"
	check('the effort pane is found from its own radio rows', bare.includes(pane))
	check('the pane is a solid flat ground with no shipped elevation',
		/\[role='menu'\]:has\(> div > button\[role='menuitemradio'\]\)\s*\{[\s\S]*?background: var\(--dsh-purifier-effort-surface\)[\s\S]*?box-shadow: none;/.test(bare))
	check('the flat ground stands the menu primitive\'s material down',
		/\[role='menu'\]\[data-menu-material\]:has\(> div > button\[role='menuitemradio'\]\) > \[aria-hidden='true'\]\s*\{[^}]*background: transparent/.test(bare))
	check('the radio rows lie on their side as one horizontal track',
		/\[role='menu'\]:has\(> div > button\[role='menuitemradio'\]\) > div:has\(> button\[role='menuitemradio'\]\)\s*\{[\s\S]*?flex-direction: row;[\s\S]*?height: 66px;/.test(bare)
		&& /padding: 0 14px;/.test(bare))
	check('the rail is a flat two-colour line filled to the thumb',
		/div:has\(> button\[role='menuitemradio'\]\)::before\s*\{[\s\S]*?background: linear-gradient\([\s\S]*?var\(--dsh-purifier-effort-position\)/.test(bare))
	check('the thumb is a square monochrome mark on that rail',
		/div:has\(> button\[role='menuitemradio'\]\)::after\s*\{[\s\S]*?left: calc\(14px \+ \(100% - 28px\) \* var\(--dsh-purifier-effort-position\)\)[\s\S]*?border-radius: 3px;[\s\S]*?background: var\(--dsh-purifier-effort-ink\)/.test(bare))
	check('the selected row is bold and the shipped check glyph stands down',
		bare.includes("button[role='menuitemradio'][aria-checked='true']")
		&& /font-weight: 700;/.test(bare)
		&& /span:last-child > svg:not\(\[data-state='ongoing'\]\)\s*\{\s*display: none;/.test(bare))
	check('the thumb only slides when the reader welcomes motion',
		/@media \(prefers-reduced-motion: no-preference\)[\s\S]*?::after\s*\{[\s\S]*?left 180ms/.test(bare)
		&& /@keyframes dsh-purifier-effort-slider-in/.test(bare))
	check('the vertical rheostat is gone rather than left behind',
		bare.includes('VARIABLE EFFORT') === false
		&& bare.includes('dsh-purifier-rheostat-current') === false
		&& bare.includes('repeating-linear-gradient(180deg') === false)
}


function checkCommandSheet(css) {
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const hint = /\.dsh-purifier-cmd-hint\s*\{([^}]*)\}/.exec(bare)?.[1] ?? ''
	const panel = /\.dsh-purifier-cmd\s*\{([^}]*)\}/.exec(bare)?.[1] ?? ''
	const holder = /\.dsh-purifier-cmd-holder\s*\{([^}]*)\}/.exec(bare)?.[1] ?? ''
	const stream = /\.dsh-purifier-cmd-out,\s*\.dsh-purifier-cmd-err\s*\{([^}]*)\}/.exec(bare)?.[1] ?? ''
	// One attribute, written only while the line under the caret is a command, is
	// the whole of the mode's scope: nothing else on the card changes.
	check('the command line is drawn behind the attribute the script writes on the card',
		bare.includes('html [data-composer-card][data-dsh-purifier-cmd] [data-composer-input]'),
		'[data-composer-card][data-dsh-purifier-cmd] [data-composer-input]')
	check('a command is set in the shell\'s own code face',
		bare.includes('font-family: var(--ds-font-family-code)'))
	check('the hint after the caret takes no pointer and no selection',
		hint.includes('pointer-events: none') && hint.includes('user-select: none'), hint.replace(/\s+/g, ' ').slice(0, 90))
	check('the hint is clipped to the room the line has left',
		hint.includes('text-overflow: ellipsis') && hint.includes('position: absolute'))
	// The console is a floating panel: the shell's menu fill, its panel elevation
	// and its backdrop filter are the three declarations every one of them
	// carries, and a console painted any other way is a second material.
	check('the console wears the shell\'s own floating-panel material',
		panel.includes('var(--dsw-specific-menu)') && panel.includes('var(--dsw-menu-backdrop-filter)') && panel.includes('var(--dsw-elevation-panel)'),
		panel.replace(/\s+/g, ' ').slice(0, 120))
	check('the console grows upward from the card\'s top edge, with clear ground',
		holder.includes('bottom: 0') && holder.includes('margin-bottom: 8px'), holder.replace(/\s+/g, ' '))
	check('the console is capped rather than allowed to fill the window',
		panel.includes('max-height: min(42vh, 360px)'), panel.replace(/\s+/g, ' ').slice(0, 80))
	check('the output wraps and scrolls inside the console',
		stream.includes('white-space: pre-wrap') && stream.includes('overflow: auto'))
	// The two facts a reader takes off the console without reading it: whether
	// the command is still going, and whether it worked.
	check('a run in flight and a run that failed are told apart by ink',
		bare.includes(".dsh-purifier-cmd[data-state='running']") && bare.includes(".dsh-purifier-cmd[data-exit='fail']"))
	check('the sheet keeps what a command wrote to stderr apart from its stdout',
		bare.includes('.dsh-purifier-cmd-err') && bare.includes('var(--dsw-alias-state-error-primary)'))
	// The corner control keeps its place in the tree and gives up its mark: the
	// chevron and the cursor under it are drawn as a mask, in currentColor, so
	// the state rules that colour the button still own the ink.
	check('the corner control is redrawn as a prompt in a command line',
		bare.includes('--dsh-purifier-run-mark') && bare.includes('mask: var(--dsh-purifier-run-mark) center / 18px 18px no-repeat'))
	// The prompt takes the send's seat, so it is drawn in the send's hand: the
	// shell's 16-unit grid at the regular stroke, at the same 18px, so the corner
	// does not change size when the line under the caret becomes a command.
	const run = /--dsh-purifier-run-mark:\s*url\("([^"]*)"\)/.exec(bare)?.[1] ?? ''
	check('the prompt mark is drawn in the shell\'s units, at the send\'s weight',
		run.includes("viewBox='0 0 16 16'") && run.includes("stroke-width='1'") && bare.includes('width: 18px') && bare.includes('height: 18px'),
		run.slice(0, 120))
	const held = /\[data-dsh-purifier-cmd\][^{]*\[class\*='_primary'\]:disabled\s*\{([^}]*)\}/.exec(bare)?.[1] ?? ''
	check('a command to run keeps the reader\'s full ink even when the shell disables the button',
		held.includes('opacity: 1'), held.replace(/\s+/g, ' ').trim())
}


return { checkRunningEdge, checkWordmarkSheet, checkFooterScope, checkGroupRunSheet, checkMiniRail, checkChromeSeat, checkViewRail, checkDragBeam, checkMobileEntry, checkNewSessionRow, checkComposerCard, checkComposerFocus, checkVimStatus, checkVimTyping, checkVimText, readRules, checkComposerButton, checkFlowSheet, checkCommandSheet, checkEffortSlider }
}
