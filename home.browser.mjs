/**
 * Blank-Session drive for this bundle.
 *
 * The rules in `55-sheet/022-blank-session.css` make a claim about a page the
 * shell owns: that the hero's headline is one removable box, that taking it out
 * of the composer stack re-centres what is left, and that the arrival and the
 * light under the card are what the blank page gets instead of a title. Only a
 * browser can say whether the box lands where the sheet says — `verify.mjs`
 * reads the rules as text.
 *
 * So this builds the shell's hero at its own numbers — the CSS Module class
 * names, the stack's 6px gap, the workspace row's 28px controls, the card's
 * radius and the scroller that centres the stack — and reads it before and
 * after this bundle's sheet reaches the page. The motion is read as animation
 * objects rather than snapshots, because an entrance that only exists in the
 * stylesheet's text is not an entrance.
 *
 * Usage:
 *   node home.browser.mjs
 *   node home.browser.mjs --keep    # leave the fixture page on disk
 *   node home.browser.mjs --docs    # write docs/blank-session-*.png from the run
 */

import fs from 'node:fs'
import path from 'node:path'
import { createChecks } from './test/support/check.mjs'
import { loadPuppeteer } from './test/support/dependencies.mjs'
import { BOOT } from './test/browser/boot.mjs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const keep = process.argv.includes('--keep')
const docs = process.argv.includes('--docs')
const { check, lines, failures } = createChecks()

/**
 * The shell's blank Session, at the numbers the installed
 * `dsh-client-ui-conversation` bundle ships. The class names are one CSS
 * Module's output — a hash prefix and the local name — because that is what the
 * shell renders and what the sheet must write past; the sheet itself reaches
 * for none of them.
 * @returns the style element.
 */
function system() {
	return `<style>
  :root {
    --dsw-alias-bg-base: #171719;
    --dsw-alias-bg-layer-2: #2b2b2e;
    --dsw-alias-border-l3: rgba(255, 255, 255, 0.1);
    --dsw-alias-label-primary: #f2f2f4;
    --dsw-alias-label-secondary: #b9b9c0;
    --dsw-alias-label-tertiary: #8b8b92;
    --dsw-alias-label-caption: #77777e;
    --dsw-alias-label-primary-bluish: #b7c8f5;
    --dsw-alias-interactive-bg-hover: rgba(255, 255, 255, 0.06);
    --dsw-alias-state-business-primary: #4176e6;
    --dsw-alias-state-business-tertiary: rgba(77, 107, 180, 0.28);
    --dsw-radius-sm: 8px;
    --dsw-radius-xl: 20px;
    --ds-ease-in-out: cubic-bezier(.4, 0, .2, 1);
    --dsh-conversation-column-width: 1520px;
  }
  * { box-sizing: border-box; }
  html, body { height: 100%; }
  body { margin: 0; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font: 14px/22px -apple-system, "Helvetica Neue", sans-serif; }
  .kiGsTW_body { position: relative; display: flex; flex: 1; flex-direction: column; height: 100vh; min-height: 0;
    --dsh-chat-content-width: clamp(680px, calc(var(--dsh-conversation-column-width) * .64), 920px);
    --dsh-composer-card-max-width: calc(var(--dsh-chat-content-width) + 32px);
    --dsh-composer-side-clearance: 16px;
  }
  .kiGsTW_scrollBody { display: flex; flex: 1; flex-direction: column; min-height: 0; justify-content: center; overflow-y: auto; scrollbar-gutter: stable; margin-right: 2px; }
  .kiGsTW_composerSeat { display: flex; flex-direction: column; flex: none; }
  .kiGsTW_composerStack { display: flex; flex-direction: column; gap: 6px; width: min(calc(var(--dsh-composer-card-max-width) + 2 * var(--dsh-composer-side-clearance)), 100%); align-self: center; padding-bottom: 32px; }
  .kiGsTW_composerHero { z-index: 1; }
  ._8tPydW_root { display: flex; height: 100%; justify-content: center; align-items: center; min-width: 0; padding: 0 24px; }
  ._8tPydW_stack { display: flex; width: 100%; max-width: var(--dsh-composer-card-max-width); flex-direction: column; align-items: stretch; gap: 12px; overflow: visible; }
  ._8tPydW_headline { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 12px 10px; font-size: 26px; line-height: 32px; font-weight: 500; }
  ._8tPydW_titleGroup { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 4px 7px; min-width: 0; }
  ._8tPydW_previewBadge { border: .5px solid var(--dsw-alias-interactive-bg-hover); background: var(--dsw-alias-state-business-tertiary); color: var(--dsw-alias-label-primary-bluish); font-family: ui-monospace, Menlo, monospace; white-space: nowrap; border-radius: 999px; align-self: flex-start; margin-top: 2px; padding: 1px 7px 0; font-size: 12px; font-weight: 500; line-height: 18px; }
  ._8tPydW_fishHitbox { flex: none; justify-content: center; align-items: center; display: inline-flex; }
  ._8tPydW_fish { transform-origin: 50% 60%; color: var(--dsw-alias-label-primary); display: block; overflow: visible; }
  ._8tPydW_body { flex-direction: column; gap: 12px; min-width: 0; display: flex; position: relative; overflow: visible; }
  .kiGsTW_heroWorkspaceRow { align-items: center; gap: 2px; min-width: 0; margin-top: 4px; padding: 0 16px 0 20px; display: flex; }
  ._8tPydW_workspace { border-radius: var(--dsw-radius-sm); max-width: min(100%, 360px); min-height: 28px; color: var(--dsw-alias-label-primary); cursor: pointer; background: 0 0; border: none; align-items: center; gap: 4px; padding: 0 8px; font-size: 13px; font-weight: 500; line-height: 20px; display: inline-flex; }
  ._8tPydW_workspace:hover { background: var(--dsw-alias-interactive-bg-hover); }
  ._8tPydW_workspaceLabel { text-overflow: ellipsis; white-space: nowrap; min-width: 0; overflow: hidden; }
  ._8tPydW_chevron { color: var(--dsw-alias-label-caption); flex: none; }
  .kiGsTW_heroOptions { flex: none; align-items: center; gap: 2px; min-width: 0; margin-left: auto; display: flex; }
  .kiGsTW_heroOptions button { border: none; border-radius: var(--dsw-radius-sm); background: 0 0; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; font-weight: 500; line-height: 20px; min-height: 28px; padding: 0 8px; display: inline-flex; align-items: center; gap: 6px; }
  .kiGsTW_heroOptions button:hover { background: var(--dsw-alias-interactive-bg-hover); }
  .modeDot { width: 6px; height: 6px; border-radius: 50%; background: #58c47a; }
  .composerBar { width: 100%; }
  [data-composer-card] { position: relative; display: flex; flex-direction: column; gap: 12px; width: 100%; min-height: 140px; padding: 14px 14px 8px; border-radius: var(--dsw-radius-xl); background: var(--dsw-alias-bg-layer-2); box-shadow: 0 0 0 .5px rgba(255, 255, 255, 0.05); }
  [data-composer-input] { padding: 4px 8px 0 14px; font-size: 20px; line-height: 28px; min-height: 36px; color: var(--dsw-alias-label-tertiary); outline: none; }
  .placeholder { color: var(--dsw-alias-label-caption); font-size: 20px; line-height: 28px; }
  .cardRow { display: flex; align-items: center; justify-content: space-between; margin-top: auto; padding: 2px 40px 6px 8px; color: var(--dsw-alias-label-caption); font-size: 13px; }
  .cardTools, .cardTrailing { display: flex; align-items: center; gap: 10px; }
  .plus { width: 28px; height: 28px; border-radius: 50%; background: rgba(255, 255, 255, 0.06); display: grid; place-items: center; }
  .send { position: absolute; right: 8px; bottom: 6px; width: 28px; height: 28px; display: grid; place-items: center; opacity: .5; }
</style>`
}

/**
 * One blank Session, as the shell lays it out: the hero's headline above the
 * workspace row and the composer card, in the scroller that centres the stack.
 * @returns the fixture HTML.
 */
function fixture() {
	return `<!doctype html>
<html data-platform="darwin"><head><meta charset="utf-8"><title>blank session</title>${system()}</head>
<body>
<div class="kiGsTW_body" data-conversation-content="" data-conversation-region="chat" data-content-phase="hero">
  <div class="kiGsTW_scrollBody" data-conversation-scroll="">
    <div class="kiGsTW_composerSeat" data-composer-seat="">
      <div class="kiGsTW_composerStack kiGsTW_composerHero">
        <div class="_8tPydW_root">
          <div class="_8tPydW_stack">
            <div class="_8tPydW_headline">
              <span class="_8tPydW_fishHitbox"><svg class="_8tPydW_fish" width="34" height="22" viewBox="0 0 24 18" aria-hidden="true"><path d="M23 2c-1 5-4 6-7 6 2 4 6 6 6 6-6 1-10-1-12-4-1 2-3 4-6 4 2-2 2-4 1-6C3 5 6 2 9 2c1-2 3-3 5-3-1 2-1 4 0 5 2 0 6-1 9-2z" fill="currentColor"/></svg></span>
              <span class="_8tPydW_titleGroup"><span>Into the Unknown</span><span class="_8tPydW_previewBadge">Preview</span></span>
            </div>
            <div class="_8tPydW_body"></div>
          </div>
        </div>
        <div class="kiGsTW_heroWorkspaceRow">
          <button type="button" class="_8tPydW_workspace" aria-haspopup="menu" aria-expanded="false" aria-label="Choose workspace">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1"><path d="M2 4.5h4l1.5 2H14v6.5H2z"/></svg>
            <span class="_8tPydW_workspaceLabel">dsh-purifier</span>
            <svg class="_8tPydW_chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="M3 4.5 6 7.5 9 4.5"/></svg>
          </button>
          <div class="kiGsTW_heroOptions">
            <button type="button" aria-haspopup="menu" aria-expanded="false"><span class="modeDot"></span>Standard mode<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="M3 4.5 6 7.5 9 4.5"/></svg></button>
          </div>
        </div>
        <div class="composerBar">
          <div data-composer-card="">
            <div data-composer-input contenteditable="true" role="textbox" aria-multiline="true"><p class="placeholder">Describe what you want to build, / commands, @ files or sessions</p></div>
            <div class="cardRow">
              <div class="cardTools"><span class="plus">+</span><span>&#9673; Full access</span></div>
              <div class="cardTrailing"><span>Example Model Max</span><span>&#9673;</span><span>&#8593;</span></div>
            </div>
            <span class="send">&#8593;</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
</body></html>`
}

/**
 * The plugin context this page mounts with: enough of the shell to install the
 * stylesheet, and nothing that would make a feature reach for a service the
 * fixture does not serve.
 * @returns the page-side setup expression.
 */
const MOUNT = `(() => {
	const react = { useRef: () => ({ current: null }), useEffect: () => {}, useLayoutEffect: () => {}, useState: (value) => [typeof value === 'function' ? value() : value, () => {}], useId: () => ':r0:', useCallback: (value) => value, createElement: () => null, Fragment: {} }
	const api = window.__row.factory((name) => {
		if (name === 'react') return react
		if (name === 'react/jsx-runtime') return { jsx: () => null, jsxs: () => null }
		throw new Error('unexpected require: ' + name)
	})
	const ctx = {
		effect: (callback) => { callback(ctx); return () => {} },
		inject: () => () => {},
		get: () => undefined,
		slots: { inject: () => () => {}, register: (options, occupant) => ({ options, occupant }) },
	}
	api.apply(ctx)
	return true
})()`

/**
 * The page-side read. The boxes are compared against the fixture's declared
 * tokens, not against guesses; the motion is read as animation objects.
 * @returns the blank Session as the page currently draws it.
 */
const READ = `(() => {
	const content = document.querySelector('[data-conversation-content]')
	const stack = content.querySelector("[class*='_composerStack']")
	const title = content.querySelector("[class*='_headline']")
	const titleRoot = title === null ? null : title.closest("[class*='_composerStack'] > *")
	const row = content.querySelector("[class*='_heroWorkspaceRow']")
	const card = content.querySelector('[data-composer-card]')
	const chip = row === null ? null : row.querySelector("[class*='_workspace']")
	const chevron = chip === null ? null : chip.querySelector('svg:last-child')
	const cardShell = card === null ? null : card.closest("[class*='_composerStack'] > *")
	const round = (value) => Math.round(value * 10) / 10
	const box = (element) => {
		if (element === null) return null
		const rect = element.getBoundingClientRect()
		return { x: round(rect.left), y: round(rect.top), w: round(rect.width), h: round(rect.height), right: round(rect.right), bottom: round(rect.bottom) }
	}
	const style = (element) => element === null ? null : getComputedStyle(element)
	const animation = (element) => {
		if (element === null) return null
		const running = element.getAnimations().filter((one) => one instanceof CSSTransition === false)
		if (running.length === 0) return null
		const timing = running[0].effect.getTiming()
		const keyframes = running[0].effect.getKeyframes().map(({ opacity, transform }) => ({ opacity, transform }))
		return { name: style(element).animationName, duration: timing.duration, delay: timing.delay, easing: style(element).animationTimingFunction, count: running.length, keyframes }
	}
	const hero = content.querySelector("[class*='_composerHero']")
	const glow = hero === null ? null : getComputedStyle(hero, '::before')
	return {
		style: document.querySelector("style[data-plugin-css='dsh-purifier/purifier.css']") !== null,
		title: { display: titleRoot === null ? 'missing' : getComputedStyle(titleRoot).display, box: box(titleRoot) },
		stack: box(stack),
		row: box(row),
		card: box(card),
		cardShell: box(cardShell),
		content: box(content),
		chip: chip === null ? null : {
			transition: getComputedStyle(chip).transition,
			expanded: chip.getAttribute('aria-expanded'),
		},
		chevron: chevron === null ? null : {
			transition: getComputedStyle(chevron).transition,
			transform: getComputedStyle(chevron).transform,
		},
		rowAnimation: animation(row),
		cardAnimation: animation(cardShell),
		glow: glow === null ? null : {
			content: glow.content,
			image: glow.backgroundImage,
			filter: glow.filter,
			opacity: glow.opacity,
			animationName: glow.animationName,
			animationDuration: glow.animationDuration,
			animationDelay: glow.animationDelay,
		},
		hero: hero === null ? null : { position: getComputedStyle(hero).position, isolation: getComputedStyle(hero).isolation },
	}
})()`

const puppeteer = loadPuppeteer()
if (puppeteer === null) {
	console.log('skip  puppeteer is not installed on this machine; the blank-Session drive did not run')
	console.log('      install dev dependencies with: npm ci')
	process.exit(0)
}

const page = path.join('/tmp', 'dsh-purifier-blank-session.html')
fs.writeFileSync(page, fixture())

/**
 * Shoot the blank Session as the page currently draws it.
 * @param tab - the page to shoot.
 * @param name - the file to write under docs/.
 */
async function shoot(tab, name) {
	fs.mkdirSync(path.join(here, 'docs'), { recursive: true })
	await new Promise((resolve) => setTimeout(resolve, 120))
	const file = path.join(here, 'docs', name)
	await tab.screenshot({ path: file })
	check(`docs/${name} was written`, fs.existsSync(file) && fs.statSync(file).size > 0,
		fs.existsSync(file) ? `${fs.statSync(file).size} bytes` : 'missing')
}

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'], protocolTimeout: 20000 })
try {
	const tab = await browser.newPage()
	tab.__errors = []
	tab.on('pageerror', (error) => { tab.__errors.push(String(error)) })
	tab.on('console', (message) => { if (message.type() === 'error') tab.__errors.push(message.text()) })
	await tab.setViewport({ width: 1480, height: 720, deviceScaleFactor: 1 })

	await tab.goto(pathToFileURL(page).href)
	await new Promise((resolve) => setTimeout(resolve, 60))

	// The shell's own frame, before this bundle's sheet reaches the page: the
	// headline standing over the choices, which is where the reader starts.
	const shell = await tab.evaluate(READ)
	check('the fixture is the shell frame alone', shell.style === false)
	check('the shell draws the title above the composer', shell.title.display !== 'none' && shell.title.box.h > 0,
		`${shell.title.display}, ${shell.title.box.h}px`)
	check('and hands it the optical centre', shell.title.box.y < shell.row.y && shell.row.y < shell.card.y,
		`title ${shell.title.box.y}, row ${shell.row.y}, card ${shell.card.y}`)
	if (docs) await shoot(tab, 'blank-session-before.png')

	await tab.addScriptTag({ content: BOOT })
	await tab.addScriptTag({ path: path.join(here, 'lib', 'client.js') })
	await tab.evaluate(MOUNT)
	await new Promise((resolve) => setTimeout(resolve, 700))

	const blank = await tab.evaluate(READ)
	check('the shipped stylesheet reaches the page', blank.style)
	check('nothing threw while mounting', tab.__errors.length === 0, tab.__errors.slice(0, 2).join(' | '))

	// The title is gone, and gone as a box rather than as transparent text.
	check('the title is taken out of the page', blank.title.display === 'none', blank.title.display)
	check('and keeps no box of its own', blank.title.box.h === 0, `${blank.title.box.h}px`)
	check('while the choices and the composer stay', blank.row !== null && blank.card !== null && blank.card.w > 0,
		`${blank.row.w}px row, ${blank.card.w}px card`)

	// With the title out, the stack is the row and the card, centred as one group.
	const near = (seen, wanted) => Math.abs(seen - wanted) <= 0.3
	check('the stack is what the scroller centres', near((blank.stack.y + blank.stack.bottom) / 2, 360),
		`stack centre ${(blank.stack.y + blank.stack.bottom) / 2}`)
	check('the row is centred with the card', near((blank.row.x + blank.row.right) / 2, (blank.card.x + blank.card.right) / 2),
		`${(blank.row.x + blank.row.right) / 2} / ${(blank.card.x + blank.card.right) / 2}`)
	check('the row stands one gap above the card', near(blank.card.y - blank.row.bottom, 6),
		`${blank.card.y - blank.row.bottom}px`)
	check('and the composer is the widest thing in the stack', near(blank.card.w, blank.stack.w),
		`${blank.card.w} of ${blank.stack.w}`)

	// The arrival: the row rises and fades, the card grows into its own box
	// without ever being transparent or leaving its place — a card that faded
	// would let the light under it show through, and a card that slid would carry
	// its text out from under the fixed caret.
	const rowTiming = blank.rowAnimation
	const cardTiming = blank.cardAnimation
	check('the row arrives with an animation', rowTiming !== null && rowTiming.name === 'dsh-purifier-blank-arrive',
		rowTiming === null ? 'none' : `${rowTiming.name}, ${rowTiming.duration}ms`)
	check('the card settles with an animation of its own', cardTiming !== null && cardTiming.name === 'dsh-purifier-blank-settle',
		cardTiming === null ? 'none' : `${cardTiming.name}, ${cardTiming.duration}ms`)
	check('both take 560ms', rowTiming !== null && cardTiming !== null && rowTiming.duration === 560 && cardTiming.duration === 560,
		`${rowTiming?.duration} / ${cardTiming?.duration}`)
	check('and start together', rowTiming !== null && cardTiming !== null && rowTiming.delay === 0 && cardTiming.delay === 0,
		`${rowTiming?.delay} / ${cardTiming?.delay}`)
	check('the curve has no overshoot',
		rowTiming !== null && rowTiming.easing === 'cubic-bezier(0.16, 1, 0.3, 1)', String(rowTiming?.easing))
	const rowFrames = rowTiming?.keyframes ?? []
	const cardFrames = cardTiming?.keyframes ?? []
	check('the row rises and fades in its keyframes',
		rowFrames.some((frame) => frame.opacity === '0')
			&& rowFrames.some((frame) => frame.transform?.includes('translateY(14px)')),
		JSON.stringify(rowFrames))
	check('the card grows by six tenths of a percent and never fades',
		cardFrames.some((frame) => frame.transform?.includes('scale(0.994)'))
			&& cardFrames.every((frame) => frame.opacity === undefined),
		JSON.stringify(cardFrames))

	// The light under the card: one pseudo-element, blurred and radial, breathing
	// on its own cycle.
	check('the stack is a containing block for its light', blank.hero !== null && blank.hero.position === 'relative' && blank.hero.isolation === 'isolate',
		`${blank.hero?.position} / ${blank.hero?.isolation}`)
	check('the light is a radial gradient', blank.glow !== null && blank.glow.image.includes('radial-gradient'),
		blank.glow?.image)
	check('softened past the card', blank.glow !== null && blank.glow.filter === 'blur(30px)', blank.glow?.filter)
	check('and breathing on a nine-second cycle',
		blank.glow !== null && blank.glow.animationName.includes('dsh-purifier-blank-glow') && blank.glow.animationDuration.includes('9s'),
		`${blank.glow?.animationName}, ${blank.glow?.animationDuration}`)
	check('after the card has finished arriving',
		blank.glow !== null && blank.glow.animationDelay.includes('0.65s'), String(blank.glow?.animationDelay))

	// The two choices: their surfaces and their chevrons cross over rather than
	// cutting, and the chevron turns over when the menu is open.
	check('the workspace chip eases its surface and its press',
		blank.chip !== null && blank.chip.transition.includes('background-color') && blank.chip.transition.includes('transform'),
		blank.chip?.transition)
	check('the chevron eases its turn', blank.chevron !== null && blank.chevron.transition.includes('transform'),
		blank.chevron?.transition)
	await tab.evaluate(() => { document.querySelector("[class*='_workspace']").setAttribute('aria-expanded', 'true') })
	await new Promise((resolve) => setTimeout(resolve, 300))
	const open = await tab.evaluate(READ)
	check('an open menu turns the chevron over',
		open.chevron !== null && open.chevron.transform === 'matrix(-1, 0, 0, -1, 0, 0)', String(open.chevron?.transform))
	await tab.evaluate(() => { document.querySelector("[class*='_workspace']").setAttribute('aria-expanded', 'false') })

	// Reduced motion: the title still goes, the layout still stands, the motion
	// does not. This is read on the same page, because the preference is a live
	// media query rather than a second page.
	await tab.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
	await new Promise((resolve) => setTimeout(resolve, 120))
	const still = await tab.evaluate(READ)
	check('the title is gone for a reduced-motion reader too', still.title.display === 'none', still.title.display)
	check('and the page keeps the same boxes', near(still.card.y, blank.card.y) && near(still.card.w, blank.card.w),
		`${still.card.y} / ${still.card.w}`)
	check('the arrival is not played', still.rowAnimation === null && still.cardAnimation === null,
		`${still.rowAnimation === null ? 'none' : 'running'} / ${still.cardAnimation === null ? 'none' : 'running'}`)
	check('and the light stands still', still.glow !== null && still.glow.animationName === 'none',
		String(still.glow?.animationName))
	check('while the chips keep their states without the handovers',
		still.chip !== null && (still.chip.transition === 'none' || still.chip.transition.startsWith('all 0s')), String(still.chip?.transition))

	await tab.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
	await new Promise((resolve) => setTimeout(resolve, 1500))
	if (docs) await shoot(tab, 'blank-session-after.png')

	if (keep) console.log(`kept fixture: ${page}`)
} finally {
	await browser.close()
}

for (const line of lines) console.log(line)
console.log(failures.length === 0 ? `\nall ${lines.length} blank-Session checks passed` : `\n${failures.length} of ${lines.length} blank-Session checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
