/**
 * Conversation-head drive for this bundle.
 *
 * The view-rail rules in `55-sheet/112-view-rail.css` are a claim about a shell
 * frame this package does not own: that the head's 76px is a row the switcher
 * holds, that taking the strip out of that row brings the hairline back to the
 * title row's own 50px, and that a rail stood on its end in the column's leading
 * gutter paints the same tab the shell paints, pointing the other way. Only a
 * browser can say whether that lands: `verify.mjs` reads the rules as text.
 *
 * So this drives the shipped client into a real Chromium against a fixture of
 * the conversation column, carrying the shell's own numbers verbatim — the
 * header's 76px floor and its tabless branch, the title row's 30px, the strip's
 * 36px gaps, the content axis the transcript is centred on, the width handles
 * either side of it — and reads the frame back twice: once as the shell draws
 * it, and once with this bundle's sheet installed. The difference between the
 * two reads is the feature.
 *
 * The three states are one page and three mutations: two views, one view (the
 * shell renders no strip at all), and a view that elects its own composer.
 *
 * Usage:
 *   node head.browser.mjs
 *   node head.browser.mjs --keep    # leave the fixture page on disk
 *   node head.browser.mjs --docs    # write docs/conversation-head.png from the run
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
 * The shell's own conversation column, at the numbers the installed
 * `dsh-client-ui-conversation` bundle ships, plus the tokens the new rules
 * resolve. The class names are one CSS Module's output — a hash prefix and the
 * local name — because that is what the shell renders and what the sheet must
 * write past; the sheet itself reaches for none of them.
 * @returns the style element.
 */
function system() {
	return `<style>
  :root {
    --dsw-alias-bg-base: #1b1b1e;
    --dsw-alias-border-l3: rgba(255, 255, 255, 0.1);
    --dsw-alias-label-primary: #ececf1;
    --dsw-alias-label-tertiary: #8b8b94;
    --dsw-alias-state-business-primary: #4176e6;
    --dsw-alias-interactive-bg-hover: rgba(255, 255, 255, 0.06);
    --dsw-radius-sm: 6px;
    --dsw-frame-leading-clearance: 0px;
  }
  body { margin: 0; background: #111114; color: var(--dsw-alias-label-primary); font: 14px/22px -apple-system, "Helvetica Neue", sans-serif; }
  .CV7X_W_root { position: relative; display: flex; flex-direction: column; height: 100%; min-width: 0; background: var(--dsw-alias-bg-base); }
  .CV7X_W_header { display: grid; grid-template-columns: auto minmax(0, 1fr); flex: none; box-sizing: border-box; min-height: 76px; padding: 10px 28px 0 20px; border-bottom: 0.5px solid var(--dsw-alias-border-l3); }
  .CV7X_W_header:where(:not(:has(.CV7X_W_tabs))) { min-height: 0; padding-bottom: 10px; }
  .CV7X_W_headerBlank { min-height: 0; padding-bottom: 0; border-bottom: none; }
  .CV7X_W_headerLeading { flex: none; grid-area: 1 / 1; display: flex; align-items: center; gap: 8px; }
  .CV7X_W_titleRow { min-height: 30px; grid-column: 2; display: flex; align-items: center; gap: 0; padding-inline-start: max(0px, calc(var(--dsh-frame-leading-clearance, 0px) - 20px)); }
  .CV7X_W_titleCluster { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0; }
  .CV7X_W_crumbCurrent { color: var(--dsw-alias-label-primary); font-size: 14px; line-height: 20px; font-weight: 500; }
  .CV7X_W_headerActions, .CV7X_W_headerUtilities { flex: none; display: flex; align-items: center; gap: 8px; }
  .CV7X_W_headerUtilities:empty { display: none; }
  .CV7X_W_headerCorner { flex: none; display: flex; align-items: center; margin-left: 8px; margin-right: -16px; }
  .CV7X_W_headerCorner:empty { display: none; }
  .CV7X_W_tabs { position: relative; z-index: 1; display: flex; flex-wrap: wrap; align-items: flex-start; grid-column: 1 / -1; gap: 16px 20px; width: 100%; min-width: 0; margin-top: 10px; padding-left: 8px; }
  .CV7X_W_viewTabs { display: flex; flex-wrap: wrap; gap: 36px; min-width: 0; min-height: 25px; }
  .CV7X_W_viewsMoreAnchor { flex: none; }
  .CV7X_W_viewsMore { width: 22px; height: 22px; margin-top: -3px; padding: 0; border: 0; background: 0 0; color: var(--dsw-alias-label-tertiary); }
  .CV7X_W_tab { position: relative; border: 0; padding: 0 0 9px; background: 0 0; color: var(--dsw-alias-label-tertiary); font: inherit; font-size: 13px; line-height: 16px; font-weight: 500; cursor: pointer; }
  .CV7X_W_tab::after { content: ''; position: absolute; right: 0; bottom: -1px; left: 0; height: 2px; border-radius: 2px 2px 0 0; background: transparent; }
  .CV7X_W_tabActive { color: var(--dsw-alias-state-business-primary); }
  .CV7X_W_tabActive::after { background: var(--dsw-alias-state-business-primary); }
  .CV7X_W_body { position: relative; display: flex; flex: 1; flex-direction: column; min-height: 0; --dsh-chat-content-width: var(--dsh-chat-user-width, clamp(680px, calc(var(--dsh-conversation-column-width, 0px) * 0.64), 920px)); }
  .CV7X_W_scrollBody { display: flex; flex: 1; flex-direction: column; min-height: 0; margin-right: 2px; overflow-y: auto; scrollbar-gutter: stable; }
  .CV7X_W_viewArea { display: flex; flex: 1; flex-direction: column; min-height: 0; }
  .CV7X_W_root[data-phase='active'] .CV7X_W_viewArea { flex: 1 0 auto; min-height: auto; }
  .CV7X_W_composerSeat { position: sticky; bottom: 0; z-index: 7; display: flex; flex: none; flex-direction: column; }
  .CV7X_W_widthHandle { position: absolute; top: 0; bottom: 0; z-index: 0; width: min(10px, calc((100% - var(--dsh-chat-content-width)) / 2 - 48px)); cursor: col-resize; }
  .CV7X_W_widthHandle[data-side='left'] { right: calc(50% + var(--dsh-chat-content-width) / 2 + 24px); }
  .CV7X_W_widthHandle[data-side='right'] { left: calc(50% + var(--dsh-chat-content-width) / 2 + 24px); }
  /* The transcript's own axis: what the rail has to stand clear of. */
  .transcript { width: var(--dsh-chat-content-width); margin: 0 auto; padding: 12px 0; }
  .transcript p { margin: 0 0 14px; }
  .composer { height: 96px; margin: 0 16px 12px; border-radius: 14px; background: rgba(255, 255, 255, 0.05); }
</style>`
}

/**
 * One conversation column, as the shell lays it out: the head with its title
 * row and view strip inside the `conversation.session.header` slot anchor, the
 * body with the transcript's centred axis, both width handles, and the composer
 * seat under them.
 * @returns the fixture HTML.
 */
function fixture() {
	return `<!doctype html>
<html data-platform="darwin"><head><meta charset="utf-8"><title>conversation head</title>${system()}</head>
<body>
<div class="frame" style="display:flex;height:100vh">
  <div class="sidebar" style="flex:none;width:240px"></div>
  <div class="center" style="flex:1;min-width:0;display:flex;flex-direction:column">
    <div class="CV7X_W_root" data-phase="active" style="--dsh-conversation-column-width:1100px">
      <header class="CV7X_W_header" data-window-drag="true">
        <div class="CV7X_W_headerLeading" data-conversation-header-leading=""></div>
        <div data-slot="conversation.session.header" style="display: contents">
          <div class="CV7X_W_titleRow">
            <div class="CV7X_W_titleCluster">
              <nav class="CV7X_W_crumbs"><span class="CV7X_W_crumbCurrent">整理 sidebar 的折叠与展开</span></nav>
              <div class="CV7X_W_headerActions"></div>
            </div>
            <div class="CV7X_W_headerUtilities"></div>
            <div class="CV7X_W_headerCorner" data-conversation-header-corner=""></div>
          </div>
          <div class="CV7X_W_tabs">
            <div class="CV7X_W_viewTabs" role="tablist" data-conversation-tabs="">
              <button type="button" role="tab" aria-selected="true" class="CV7X_W_tab CV7X_W_tabActive">对话</button>
              <button type="button" role="tab" aria-selected="false" class="CV7X_W_tab">轨迹</button>
            </div>
            <div class="CV7X_W_viewsMoreAnchor"><button type="button" class="CV7X_W_viewsMore" aria-label="More conversation views">···</button></div>
          </div>
        </div>
      </header>
      <div class="CV7X_W_body" data-conversation-content="" data-conversation-region="chat" data-content-phase="active">
        <div class="CV7X_W_scrollBody" data-conversation-scroll="">
          <div data-slot="conversation.session">
            <div class="CV7X_W_viewArea">
              <div class="transcript" data-view-root>
                <p>上方这个 tab 切换能不能换个方式实现。</p>
                <p>把它放在会话列的侧边：head 只剩标题行，分割线也就跟着上来了。</p>
              </div>
            </div>
          </div>
          <div class="CV7X_W_composerSeat" data-composer-seat=""><div class="composer"></div></div>
        </div>
        <div class="CV7X_W_widthHandle" data-side="left" data-width-handle="left"></div>
        <div class="CV7X_W_widthHandle" data-side="right" data-width-handle="right"></div>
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
	const react = { useRef: () => ({ current: null }), useEffect: () => {}, useLayoutEffect: () => {}, useState: (value) => [typeof value === 'function' ? value() : value, () => {}], useId: () => ':r0:', createElement: () => null, Fragment: {} }
	const api = window.__row.factory((name) => {
		if (name === 'react') return react
		if (name === 'react/jsx-runtime') return { jsx: () => null, jsxs: () => null }
		throw new Error('unexpected require: ' + name)
	})
	// The settings projection the knobs are served through, as the shell serves it:
	// one scope per row id, a snapshot to read and a subscription to follow. The
	// drive moves a knob by pushing a new value through it, which is the same path
	// the form's own writes take.
	const held = { value: window.__knobs ?? {} }
	const listeners = new Set()
	const scope = {
		getSnapshot: () => ({ value: held.value }),
		subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener) } },
	}
	const ctx = {
		effect: (callback) => { callback(ctx); return () => {} },
		inject: (deps, callback) => {
			if (!deps.includes('configForms')) return () => {}
			// The settings service as the shell exposes it: one scope to read, and
			// the wait the Configure page takes before it renders.
			const forms = { get: () => scope, whileServed: (namespaces, ready) => { ready(); return () => {} } }
			callback({ ...ctx, get: (name) => name === 'configForms' ? forms : ctx.get(name) })
			return () => {}
		},
		get: () => undefined,
		slots: { inject: () => () => {}, register: (options, occupant) => ({ options, occupant }) },
	}
	api.apply(ctx)
	window.__serve = (value) => { held.value = value; for (const listener of listeners) listener() }
	return true
})()`

/**
 * The page-side read. Everything here is a box or a computed name; the rail's
 * own numbers are compared against the fixture's declared tokens, not against
 * guesses.
 * @returns the frame as the page currently draws it.
 */
const READ = `(() => {
	const header = document.querySelector("[class*='_header'][data-window-drag]")
	const tabs = document.querySelector('[data-conversation-tabs]')
	const root = header.parentElement
	const view = document.querySelector('[data-view-root]')
	const handle = document.querySelector("[class*='_widthHandle'][data-side='left']")
	const more = document.querySelector("[class*='_viewsMoreAnchor']")
	const box = (element) => {
		if (element === null || element === undefined) return null
		const rect = element.getBoundingClientRect()
		const round = (value) => Math.round(value * 10) / 10
		return { x: round(rect.left), y: round(rect.top), w: round(rect.width), h: round(rect.height), right: round(rect.right), bottom: round(rect.bottom) }
	}
	/** A colour the shell's own token resolves to, read off a probe rather than named here. */
	const probe = document.createElement('span')
	probe.style.color = 'var(--dsw-alias-state-business-primary)'
	document.body.append(probe)
	const business = getComputedStyle(probe).color.split(' ').join('')
	probe.remove()
	const cells = tabs === null ? [] : [...tabs.querySelectorAll('button')]
	const cell = (index) => {
		const element = cells[index]
		if (element === undefined) return null
		const style = getComputedStyle(element)
		const bar = getComputedStyle(element, '::after')
		return {
			text: element.textContent.trim(),
			selected: element.getAttribute('aria-selected') === 'true',
			box: box(element),
			writingMode: style.writingMode,
			fontSize: style.fontSize,
			lineHeight: style.lineHeight,
			color: style.color,
			paddingTop: style.paddingTop,
			pointerEvents: style.pointerEvents,
			bar: { width: bar.width, height: bar.height, background: bar.backgroundColor, top: bar.top, right: bar.right, bottom: bar.bottom },
		}
	}
	return {
		style: document.querySelector("style[data-plugin-css='dsh-purifier/purifier.css']") !== null,
		business,
		stage: document.documentElement.getAttribute('data-purifier-view-rail'),
		header: box(header),
		headerBorder: header === null ? null : getComputedStyle(header).borderBottomWidth,
		headerPaddingBottom: header === null ? null : getComputedStyle(header).paddingBottom,
		headerMinHeight: header === null ? null : getComputedStyle(header).minHeight,
		root: box(root),
		view: box(view),
		handle: box(handle),
		tabsPresent: tabs !== null,
		tabs: box(tabs),
		tabsDirection: tabs === null ? null : getComputedStyle(tabs).flexDirection,
		tabsPointerEvents: tabs === null ? null : getComputedStyle(tabs).pointerEvents,
		tabsPosition: tabs === null ? null : getComputedStyle(tabs).position,
		tabsGap: tabs === null ? null : getComputedStyle(tabs).rowGap,
		moreDisplay: more === null ? null : getComputedStyle(more).display,
		first: cell(0),
		second: cell(1),
	}
})()`

const puppeteer = loadPuppeteer()
if (puppeteer === null) {
	console.log('skip  puppeteer is not installed on this machine; the head drive did not run')
	console.log('      install dev dependencies with: npm ci')
	process.exit(0)
}

const page = path.join('/tmp', 'dsh-purifier-head.html')
fs.writeFileSync(page, fixture())

/**
 * Shoot the conversation column's head, as the page currently draws it.
 * @param tab - the page to shoot.
 * @param name - the file to write under `docs/`.
 */
async function shoot(tab, name) {
	fs.mkdirSync(path.join(here, 'docs'), { recursive: true })
	await new Promise((resolve) => setTimeout(resolve, 120))
	const clip = await tab.evaluate(`(() => {
		const rect = document.querySelector("[class*='_root'][data-phase]").getBoundingClientRect()
		return { x: rect.left, y: rect.top, width: rect.width, height: 240 }
	})()`)
	const file = path.join(here, 'docs', name)
	await tab.screenshot({ path: file, clip })
	check(`docs/${name} was written`, fs.existsSync(file) && fs.statSync(file).size > 0,
		fs.existsSync(file) ? `${fs.statSync(file).size} bytes` : 'missing')
}

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'], protocolTimeout: 20000 })
try {
	const tab = await browser.newPage()
	tab.__errors = []
	tab.on('pageerror', (error) => { tab.__errors.push(String(error)) })
	tab.on('console', (message) => { if (message.type() === 'error') tab.__errors.push(message.text()) })
	await tab.setViewport({ width: 1180, height: 720, deviceScaleFactor: 1 })

	await tab.goto(pathToFileURL(page).href)
	await new Promise((resolve) => setTimeout(resolve, 60))

	// The shell's own frame, before this bundle's sheet reaches the page: the
	// head the reader complained about, which is also the knob's own `head` stop
	// — the stage attribute is absent there, so what the sheet does is what is
	// missing rather than something undone.
	const shell = await tab.evaluate(READ)
	check('the fixture is the shell frame alone', shell.style === false && shell.stage === null)
	check('the shell holds the switcher in a second head row',
		shell.header.h === 76 && shell.headerMinHeight === '76px', `${shell.header.h}px — min-height ${shell.headerMinHeight}`)
	check('the shell keeps the strip in that row', shell.tabsPresent && shell.tabsGap === '36px' && shell.tabsDirection === 'row',
		`${shell.tabsDirection}, gap ${shell.tabsGap}`)
	check('the shell keeps the entry menu in that row', shell.moreDisplay !== null && shell.moreDisplay !== 'none', String(shell.moreDisplay))
	if (docs) await shoot(tab, 'conversation-head-before.png')

	await tab.evaluate(() => { window.__knobs = { viewRail: 1 } })
	await tab.addScriptTag({ content: BOOT })
	await tab.addScriptTag({ path: path.join(here, 'lib', 'client.js') })
	await tab.evaluate(MOUNT)
	await new Promise((resolve) => setTimeout(resolve, 200))

	const head = await tab.evaluate(READ)
	check('the shipped stylesheet reaches the page', head.style)
	check('nothing threw while mounting', tab.__errors.length === 0, tab.__errors.slice(0, 2).join(' | '))
	check('the shipped stop is the rail the knob asks for', head.stage === 'left', String(head.stage))

	// A tenth of a pixel is rounding; the frame is set in whole ones. The head's
	// hairline is a 0.5px rule, which this engine lays down as one pixel — so the
	// head's own 50px and the rule are told apart rather than added up by hand.
	const near = (seen, wanted) => Math.abs(seen - wanted) <= 0.3
	const hairline = Number.parseFloat(head.headerBorder)

	// The head. 10px of padding, the 30px title row, 10px under it: the box a
	// Session with one view gets from the shell itself, plus its rule.
	check('the head gives the switcher its row back', near(head.header.h, 50 + hairline), `${head.header.h}px with the ${head.headerBorder} hairline`)
	check('and the hairline comes up with it', near(head.header.bottom, 50 + hairline), `hairline at ${head.header.bottom}px, against ${shell.header.bottom}px before`)
	check('the head keeps its hairline', head.headerBorder !== '0px', head.headerBorder)
	check('the title row is what is left in the head', head.headerPaddingBottom === '10px' && head.headerMinHeight === '0px',
		`${head.headerPaddingBottom} / ${head.headerMinHeight}`)
	// The row the shell grows around the strip in 0.2.1-rc.3: the entry menu that
	// rides in it is chrome of that row, not of the rail, and it is what would put
	// the third line back.
	check('the entry menu gives the head its row back', head.moreDisplay === 'none', String(head.moreDisplay))

	// The rail: hung from the head's own padding box, at the column's leading
	// edge, in the shell's 28px. `top: 100%` measures that box, so the rule's own
	// width comes off the air between the hairline and the strip.
	check('the switcher is out of the head', head.tabs.y >= head.header.bottom, `strip at ${head.tabs.y}, hairline at ${head.header.bottom}`)
	check('it hangs just under the hairline', near(head.tabs.y - head.header.bottom, 8 - hairline), `${head.tabs.y - head.header.bottom}px of air`)
	check('it stands at the column\'s leading edge', head.tabs.x === head.root.x, `strip ${head.tabs.x}, column ${head.root.x}`)
	check('it is a rail, not a row', head.tabsDirection === 'column', head.tabsDirection)
	check('it is the turn rail\'s own box', head.tabs.w === 28, `${head.tabs.w}px`)
	check('the strip itself takes no pointer', head.tabsPointerEvents === 'none', head.tabsPointerEvents)

	// The cells: the shell's tab, stood on its end.
	check('both views are on the rail', head.first !== null && head.second !== null,
		`${head.first === null ? 'none' : head.first.text} / ${head.second === null ? 'none' : head.second.text}`)
	check('the labels are written down the cell', head.first.writingMode === 'vertical-rl' && head.second.writingMode === 'vertical-rl',
		`${head.first.writingMode} / ${head.second.writingMode}`)
	check('a cell is taller than it is wide', head.first.box.h > head.first.box.w, JSON.stringify(head.first.box))
	check('a cell is the width of the rail', head.first.box.w === head.tabs.w, `${head.first.box.w} of ${head.tabs.w}`)
	check('the cells are told apart', head.tabsGap === '0px' && near(head.second.box.y - head.first.box.bottom, 12),
		`${head.second.box.y - head.first.box.bottom}px between them`)
	check('the cells take the pointer', head.first.pointerEvents === 'auto' && head.second.pointerEvents === 'auto',
		`${head.first.pointerEvents} / ${head.second.pointerEvents}`)

	// The bar: the shell's 2px underline, turned down the trailing edge. Its
	// colour is the shell's own token, read off a probe in the page rather than
	// named here, so a theme change moves both ends of the comparison.
	const ink = (value) => value.replace(/\s/g, '')
	check('the chosen view wears the shell\'s tab ink', ink(head.first.color) === head.business, `${head.first.text}: ${head.first.color}`)
	check('the chosen view\'s bar is the shell\'s blue', ink(head.first.bar.background) === head.business, `${ink(head.first.bar.background)} against ${head.business}`)
	check('the other view\'s bar is not painted', ink(head.second.bar.background) === 'rgba(0,0,0,0)', ink(head.second.bar.background))
	check('the bar is a spine, not an underline',
		head.first.bar.width === '2px' && head.first.bar.height === `${head.first.box.h}px`,
		`${head.first.bar.width} x ${head.first.bar.height} on a ${head.first.box.h}px cell`)

	// What the rail has to live beside: the transcript's own axis and the drag
	// strip that resizes it.
	check('the rail stands clear of the transcript', head.tabs.right <= head.view.x, `rail ends at ${head.tabs.right}, transcript starts at ${head.view.x}`)
	check('the rail stands clear of the width handle',
		head.handle === null || head.handle.w === 0 || head.tabs.right <= head.handle.x,
		head.handle === null ? 'no handle' : `rail ends at ${head.tabs.right}, handle starts at ${head.handle.x}`)
	if (docs) await shoot(tab, 'conversation-head-after.png')

	// The knob's first stop: the shell's own head, which the script expresses by
	// writing no stage at all.
	await tab.evaluate(() => { window.__serve({ viewRail: 0 }) })
	await new Promise((resolve) => setTimeout(resolve, 80))
	const off = await tab.evaluate(READ)
	check('the stop that names the shell\'s head writes no stage', off.stage === null, String(off.stage))
	check('and the head is the shell\'s own again', near(off.header.h, 76), `${off.header.h}px`)
	check('with the switch laid back into its row',
		off.tabsDirection === 'row' && off.tabsGap === '36px' && off.tabs.y < off.header.bottom,
		`${off.tabsDirection}, gap ${off.tabsGap}, strip at ${off.tabs.y} inside a head to ${off.header.bottom}`)
	check('and the entry menu comes back with the shell\'s row', off.moreDisplay !== 'none', String(off.moreDisplay))

	// The third stop: the same rail on the column's trailing edge, which is the
	// only thing the two stops disagree about.
	await tab.evaluate(() => { window.__serve({ viewRail: 2 }) })
	await new Promise((resolve) => setTimeout(resolve, 80))
	const right = await tab.evaluate(READ)
	check('the other stop stands the same rail on the trailing edge',
		right.stage === 'right' && right.tabs.right === right.root.right,
		`stage ${right.stage}, rail ends at ${right.tabs.right}, column ends at ${right.root.right}`)
	check('and the head is the one-row head there too', near(right.header.h, 50 + hairline), `${right.header.h}px`)
	check('the cells turn the same way on both edges',
		right.first.writingMode === 'vertical-rl' && right.first.box.w === 28, `${right.first.writingMode}, ${right.first.box.w}px`)
	if (docs) await shoot(tab, 'conversation-head-right.png')

	// A view that owns its composer owns a full-bleed scroller: the rail's band is
	// reserved inside it, on whichever side the rail stands.
	const band = await tab.evaluate(`(() => {
		const view = document.querySelector('[data-view-root]')
		const read = () => {
			const style = getComputedStyle(view)
			return { left: style.paddingLeft, right: style.paddingRight }
		}
		const chat = read()
		view.setAttribute('data-conversation-composer-overlay', '')
		const right = read()
		window.__serve({ viewRail: 1 })
		const left = read()
		view.removeAttribute('data-conversation-composer-overlay')
		const off = read()
		return { chat, right, left, off }
	})()`)
	check('a chat view keeps the shell\'s own axis, stage or no stage',
		band.chat.left === '0px' && band.chat.right === '0px' && band.off.left === '0px' && band.off.right === '0px',
		`${band.chat.left} / ${band.chat.right}, and ${band.off.left} / ${band.off.right} after the band came off`)
	check('a full-bleed view gives the rail its band on the rail\'s own side',
		band.right.left === '0px' && band.right.right === '36px' && band.left.left === '36px' && band.left.right === '0px',
		`right rail: ${band.right.left} / ${band.right.right}; left rail: ${band.left.left} / ${band.left.right}`)

	// The rail's stage is the rail's, and the head is the conversation's: a shell whose column
	// is collapsed still draws the same head, and one whose column is gone draws it too. Read
	// as the head's own geometry on both sides of the attribute, because a rule scoped by the
	// stage that reached into the header would move the transcript's first line with it.
	const headGeometry = () => tab.evaluate(`(() => {
		const header = document.querySelector("[class*='_header'][data-window-drag]")
		const strip = document.querySelector('[data-conversation-tabs]')
		const round = (value) => Math.round(value * 10) / 10
		const box = (node) => node === null ? null : (() => {
			const rect = node.getBoundingClientRect()
			return { l: round(rect.left), t: round(rect.top), w: round(rect.width), h: round(rect.height) }
		})()
		return {
			h: round(header.getBoundingClientRect().height),
			hairline: round(header.getBoundingClientRect().bottom),
			paddingBottom: getComputedStyle(header).paddingBottom,
			strip: box(strip),
		}
	})()`)
	const headAtPage = await headGeometry()
	await tab.evaluate(`document.documentElement.setAttribute('data-purifier-rail', 'mini')`)
	await new Promise((resolve) => setTimeout(resolve, 140))
	const headAtRail = await headGeometry()
	await tab.evaluate(`document.documentElement.removeAttribute('data-purifier-rail')`)
	await new Promise((resolve) => setTimeout(resolve, 140))
	const headAtNone = await headGeometry()
	check('the rail\'s stage does not move the head, whichever state the column is in',
		headAtPage.h > 0 && JSON.stringify(headAtRail) === JSON.stringify(headAtPage)
			&& JSON.stringify(headAtNone) === JSON.stringify(headAtPage),
		`${JSON.stringify(headAtPage)} / ${JSON.stringify(headAtRail)} / ${JSON.stringify(headAtNone)}`)

	// A Session with one view: the shell renders no strip at all — since 0.2.1-rc.3
	// the row that carries it is not rendered either — and the head must be exactly
	// what the shell drew, stage or no stage.
	const blank = await tab.evaluate(`(() => {
		const strip = document.querySelector('[data-conversation-tabs]')
		const row = strip === null ? null : strip.closest("[class*='_tabs']")
		strip?.remove()
		row?.remove()
		const header = document.querySelector("[class*='_header'][data-window-drag]")
		const rect = header.getBoundingClientRect()
		const round = (value) => Math.round(value * 10) / 10
		return {
			tabs: document.querySelector('[data-conversation-tabs]') === null,
			h: round(rect.height),
			hairline: round(rect.bottom),
			paddingBottom: getComputedStyle(header).paddingBottom,
			border: getComputedStyle(header).borderBottomWidth,
		}
	})()`)
	check('a head with one view carries no strip', blank.tabs)
	check('and is left exactly as the shell draws it',
		near(blank.h, 50 + Number.parseFloat(blank.border)) && near(blank.hairline, 50 + Number.parseFloat(blank.border))
		&& blank.paddingBottom === '10px' && blank.border === head.headerBorder,
		`${blank.h}px, hairline ${blank.hairline}px, padding ${blank.paddingBottom}, border ${blank.border}`)

	if (keep) console.log(`kept fixture: ${page}`)
} finally {
	await browser.close()
}

for (const line of lines) console.log(line)
console.log(failures.length === 0 ? `\nall ${lines.length} head checks passed` : `\n${failures.length} of ${lines.length} head checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
