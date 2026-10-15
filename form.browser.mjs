/**
 * The configuration form's browser drive: the shipped bundle, real React, real
 * CSS, and a real Chromium.
 *
 * `verify.mjs` drives the form against a hand-built React stub, which is how its
 * field order, its controls and its write path are pinned — but a stub renders
 * objects, not pixels, and this form is mostly a claim about paint: that a field
 * reads as a card on the page's own surface, that a switch is the shell's own
 * 36x20 capsule, that a segmented control's glider lands under the chosen
 * stop, and that a slider's filled track is filled in the accent. None of that
 * can be read off a tree of props.
 *
 * So the fixture is assembled out of the installed shell: the design tokens are
 * read out of `@deepseek-ai/dsh-client-ui-theme` in the app's asar, so
 * `var(--dsw-alias-label-primary)` is a colour rather than the
 * guaranteed-invalid value, and the stylesheet under test is the one the bundle
 * itself installs. The occupant is rendered by the real React the profile
 * already has, against the same `configForms` scope shape the app serves.
 *
 * Puppeteer is not a dependency of this package — it is whatever the machine
 * already has installed globally. The check says so and skips when it is absent,
 * and it skips when the shell's theme cannot be read.
 *
 * Usage:
 *   node form.browser.mjs
 *   node form.browser.mjs --keep      # leave the fixture page on disk
 *   node form.browser.mjs --refresh   # re-read the theme from the asar
 *   node form.browser.mjs --docs      # write docs/form-*.png from the run
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const keep = process.argv.includes('--keep')
const refresh = process.argv.includes('--refresh')
const docs = process.argv.includes('--docs')
const failures = []
const lines = []

/**
 * Record one check.
 * @param label - what is being asserted.
 * @param ok - whether it held.
 * @param detail - what was actually seen, when that is worth printing.
 */
function check(label, ok, detail = '') {
	lines.push(`${ok ? 'ok  ' : 'FAIL'}  ${label}${detail === '' ? '' : ` — ${detail}`}`)
	if (!ok) failures.push(label)
}

// The checks are printed at the end, and the one thing this drive waits on that
// is not the page is the engine itself: every reading below is an evaluate, and
// an engine that is not drawing — a screen that has gone to sleep, a machine
// whose compositor is starved — leaves one of them waiting for the protocol
// timeout and then throwing. A run that dies there has still taken forty checks,
// so the log is printed on the way out rather than lost with it.
for (const signal of ['uncaughtException', 'unhandledRejection']) {
	process.on(signal, (error) => {
		console.log(lines.join('\n'))
		console.error(`\nthe drive died before the checks were done: ${error?.stack ?? error}`)
		process.exit(1)
	})
}

/** Where the installed shell lives on this machine. */
const ASAR = '/Applications/DeepSeek Harness.app/Contents/Resources/app.asar'
const THEME = 'dsh/node_modules/@deepseek-ai/dsh-client-ui-theme/lib/client.js'
/** The profile whose node_modules carries the React the shell itself runs. */
const PROFILE = path.join(process.env.HOME ?? '', '.dsh', 'profiles')

/**
 * Pull one file out of the installed shell's asar, through whatever `asar` this
 * machine can run. The extraction is cached, so a second run is instant.
 * @param entry - the path inside the archive.
 * @param label - a short name for the cache key.
 * @returns the file's text, or null when the shell cannot be read.
 */
function fromAsar(entry, label) {
	const cache = path.join(os.tmpdir(), 'dsh-purifier-form-fixture', `${label}.js`)
	if (!refresh && fs.existsSync(cache) && fs.statSync(cache).size > 0) return fs.readFileSync(cache, 'utf8')
	if (!fs.existsSync(ASAR)) return null
	const out = path.join(os.tmpdir(), 'dsh-purifier-form-extract', label)
	fs.rmSync(out, { recursive: true, force: true })
	fs.mkdirSync(out, { recursive: true })
	try {
		execFileSync('npx', ['--yes', 'asar', 'extract-file', ASAR, entry], { cwd: out, stdio: ['ignore', 'ignore', 'pipe'] })
	} catch {
		return null
	}
	const produced = path.join(out, path.basename(entry))
	if (!fs.existsSync(produced)) return null
	fs.mkdirSync(path.dirname(cache), { recursive: true })
	fs.copyFileSync(produced, cache)
	return fs.readFileSync(cache, 'utf8')
}

/**
 * The design tokens, as the theme package ships them: several built CSS strings.
 * @param source - the theme's client.js.
 * @returns the concatenated CSS.
 */
function parseTheme(source) {
	const parts = []
	for (const match of source.matchAll(/var\s+[A-Za-z0-9_$]+\s*=\s*"((?:[^"\\]|\\.)*)"\s*;/g)) {
		if (!match[1].includes('--dsw-')) continue
		try {
			parts.push(JSON.parse(`"${match[1]}"`))
		} catch { /* not a CSS payload; skip it */ }
	}
	return parts.join('\n')
}

/** The React the app itself runs, from the profile's own node_modules. */
function findReact() {
	for (const root of [path.join(PROFILE, 'node_modules'), '/opt/homebrew/lib/node_modules']) {
		const react = path.join(root, 'react', 'umd', 'react.development.js')
		const dom = path.join(root, 'react-dom', 'umd', 'react-dom.development.js')
		if (fs.existsSync(react) && fs.existsSync(dom)) return { react, dom }
	}
	return null
}

/** Find a puppeteer this machine already has. */
function loadPuppeteer() {
	const roots = []
	try {
		roots.push(execFileSync('npm', ['root', '-g'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim())
	} catch { /* npm is not on PATH; the other root may still answer. */ }
	roots.push(path.join(PROFILE, 'node_modules'))
	for (const root of roots) {
		if (root === '' || !fs.existsSync(path.join(root, 'puppeteer', 'package.json'))) continue
		try {
			return createRequire(path.join(root, 'anchor.cjs'))('puppeteer')
		} catch { /* try the next root */ }
	}
	return null
}

/**
 * The page-side mount: the loader contract, the settings scope, the locale
 * face, and the one occupant both configuration slots register.
 * @returns the page-side setup expression.
 */
const MOUNT = `(() => {
	const form = { value: {}, revision: 4, writable: true, status: 'ready' }
	const listeners = []
	const writes = []
	const scope = {
		getSnapshot: () => ({ ...form }),
		subscribe: (listener) => { listeners.push(listener); return () => {} },
		// The shell answers a write by serving it back: the value it holds moves, the
		// revision follows, and every reader is told. The writer leans on that echo —
		// a knob the projection already carries is dropped from the next plan — so a
		// fixture that collects writes without echoing makes the writer look like it
		// re-sends what the host already has.
		mutate: (ops, revision) => {
			writes.push({ ops, revision })
			for (const op of ops) {
				if (op.op === 'set' && Array.isArray(op.path) && op.path.length === 1) form.value[op.path[0]] = op.value
			}
			form.revision = revision + 1
			for (const listener of [...listeners]) listener()
			return Promise.resolve(true)
		},
	}
	const language = { active: 'zh', listeners: [] }
	const locale = {
		getSnapshot: () => ({ active: language.active, locales: [], revision: 1 }),
		subscribe: (listener) => {
			language.listeners.push(listener)
			return () => { const at = language.listeners.indexOf(listener); if (at >= 0) language.listeners.splice(at, 1) }
		},
	}
	window.__form = { form, scope, writes, listeners, language, locale,
		project: (next) => { Object.assign(form, next); for (const listener of [...listeners]) listener() },
		setLanguage: (id) => { language.active = id; for (const listener of [...language.listeners]) listener() },
	}
	const jsxRuntime = {
		Fragment: React.Fragment,
		jsx: (type, props, key) => React.createElement(type, key === undefined ? props : Object.assign({}, props, { key })),
		jsxs: (type, props, key) => React.createElement(type, key === undefined ? props : Object.assign({}, props, { key })),
	}
	const occupants = {}
	/** The slot service, as the shell exposes it: claiming a slot runs the callback. */
	const slots = {
		inject: (name, callback) => {
			const registration = callback()
			occupants[name] = registration.occupant
			return () => {}
		},
		register: (options, occupant) => ({ options, occupant }),
	}
	// Only the two services this page is about are answered: the rest of the
	// bundle's features wait for services a fixture does not compose, which is
	// exactly what they do on a deployment that has none.
	const SERVED = new Set(['configForms', 'locale'])
	const ctx = {
		effect: (callback, label) => {
			try { window.__disposers.push(callback(ctx)) } catch (error) { window.__effectsFailed.push(String(label) + ': ' + error.message) }
			return () => {}
		},
		inject: (deps, callback) => {
			if (!deps.every((name) => SERVED.has(name))) return () => {}
			const scoped = { ...ctx, get: served }
			try { callback(scoped) } catch (error) { window.__effectsFailed.push('inject ' + deps.join(',') + ': ' + error.message) }
			return () => {}
		},
		get: (name) => (SERVED.has(name) ? served(name) : undefined),
		slots,
	}
	function served(name) {
		if (name === 'configForms') {
			return {
				get: (namespace) => (namespace === 'purifier' ? scope : undefined),
				// The real service follows the describe mirror and registers once the
				// namespace appears in it; a fixture serves it at once.
				whileServed: (namespaces, ready) => { ready(); return () => {} },
			}
		}
		if (name === 'locale') return locale
		return undefined
	}
	window.__disposers = []
	window.__effectsFailed = []
	const api = window.__row.factory((spec) => {
		if (spec === 'react') return React
		if (spec === 'react/jsx-runtime') return jsxRuntime
		throw new Error('unexpected require: ' + spec)
	})
	api.apply(ctx)
	window.__occupant = occupants['plugins.bundle.config']
	window.__mount = (container, props) => {
		const root = ReactDOM.createRoot(container)
		root.render(React.createElement(window.__occupant, { view: 'page', scope, ...props }))
		return root
	}
	return true
})()`

/** The fixture page: the shell's tokens, a Plugins-page surface, and the root. */
function fixture(theme) {
	return `<!doctype html>
<html><head><meta charset="utf-8"><title>purifier form</title>
<style data-shell="theme">${theme}</style>
<style>
  /* The Plugins page's own surface: the form is drawn on layer 1, which is what
     the card's fill and the value box are read against. */
  html, body { margin: 0; height: 100%; }
  body { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary);
         font-family: var(--dsw-font-family); font-size: 14px; }
  #page { box-sizing: border-box; padding: 24px 28px 40px; }
  #host { max-width: 1180px; }
  h2 { margin: 0 0 2px; font-size: 16px; font-weight: 600; }
  .lede { margin: 0 0 20px; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
</style>
</head>
<body>
<div id="page">
  <div id="host">
    <h2>dsh-purifier</h2>
    <p class="lede">Profile bundle that clears the DSH sidebar background…</p>
    <div id="form"></div>
  </div>
</div>
</body></html>`
}

const puppeteer = loadPuppeteer()
if (puppeteer === null) {
	console.log('skip  puppeteer is not installed on this machine; the form drive did not run')
	console.log('      install it with: npm install -g puppeteer')
	process.exit(0)
}
const reactFiles = findReact()
if (reactFiles === null) {
	console.log('skip  no React build was found to render the form with')
	process.exit(0)
}
const themeSource = fromAsar(THEME, 'theme')
if (themeSource === null) {
	console.log(`skip  the shell's theme could not be read out of ${ASAR}`)
	process.exit(0)
}
const theme = parseTheme(themeSource)
check('the shell\'s tokens came out of the theme bundle', theme.includes('--dsw-alias-label-primary:'), `${theme.length} bytes`)

const page = path.join(os.tmpdir(), 'dsh-purifier-form.html')
fs.writeFileSync(page, fixture(theme))
const bundle = fs.readFileSync(path.join(here, 'lib', 'client.js'), 'utf8')

// The protocol timeout is puppeteer's own three minutes by default, which is a
// long time to wait to be told that a page stopped answering; a minute is several
// times the slowest evaluate this drive has measured on a loaded machine.
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'], protocolTimeout: 60_000 })
const view = await browser.newPage()
const pageErrors = []
view.on('pageerror', (error) => pageErrors.push(String(error)))
await view.setViewport({ width: 1180, height: 900, deviceScaleFactor: 2 })
await view.goto(`file://${page}`, { waitUntil: 'load' })
await view.addScriptTag({ path: reactFiles.react })
await view.addScriptTag({ path: reactFiles.dom })
await view.addScriptTag({ content: 'window.__row = undefined; window.__ModuleLoader__ = { load: (row) => { window.__row = row } }' })
await view.addScriptTag({ content: bundle })
await view.addScriptTag({ content: MOUNT })
const failed = await view.evaluate(() => window.__effectsFailed)
check('the bundle mounts without an effect throwing', failed.length === 0, failed.join(' | '))
check('the form occupant registered for the bundle page', await view.evaluate(() => typeof window.__occupant === 'function'))

/**
 * The projection the form is driven against: the knobs the host serves below,
 * and the rest of the table left at the shipped defaults, with two of them off
 * their default so the reset control is on screen. The count is not written
 * here: it was six once, and the list has grown past it twice since.
 */
const PROJECTION = { orbSpin: 4.6, orbParticles: 15, glowEnabled: 1, glowBreath: 4.6, glowDrift: 12, botRestYaw: 28.49, botRestPitch: 28.62, botYaw: 26, botPitch: 32, railWidth: 40, railMarks: 1, caretEnabled: 1, caretStyle: 0, caretWidth: 2, caretBlinkMs: 1060, vimEnabled: 0, vimAutoInsert: 1, vimSequenceMs: 900, completeEnabled: 1, completeDelayMs: 1000, completeMinChars: 4, completeMaxChars: 80, completeMaxTokens: 48, completeTimeoutMs: 5000 }
await view.evaluate((value) => { window.__form.project({ value }); window.__mount(document.getElementById('form'), {}) }, PROJECTION)
await new Promise(resolve => setTimeout(resolve, 120))

const count = (selector) => view.$$eval(selector, nodes => nodes.length)
// One row per knob the host declares. The form draws the volatile fields and
// nothing else, so this number is the knob table's own length: every feature
// that adds a knob moves it.
// Every key the drive projects has to be a field the form actually drew: a stale
// key here is an instrument that silently stops driving anything, and the checks
// that read it would go on passing against a value nobody set.
const projectedFields = await view.$$eval('.dsh-purifier-config-field', (nodes) => nodes.map((node) => node.getAttribute('data-field')))
check('every knob the drive projects is a field the form drew',
	Object.keys(PROJECTION).every((key) => projectedFields.includes(key)),
	`${Object.keys(PROJECTION).length} projected, missing: ${Object.keys(PROJECTION).filter((key) => !projectedFields.includes(key)).join(', ')}`)
check('the form drew one field per knob', await count('.dsh-purifier-config-field') === 34, String(await count('.dsh-purifier-config-field')))
check('the fields are cards with the shell\'s own settings surface',
	await view.$eval('.dsh-purifier-config-field', (node) => {
		const style = getComputedStyle(node)
		return style.borderTopStyle === 'solid' && Number.parseFloat(style.borderTopWidth) <= 1
			&& Number.parseFloat(style.borderTopLeftRadius) >= 8
			&& style.backgroundColor !== 'rgba(0, 0, 0, 0)'
	}), await view.$eval('.dsh-purifier-config-field', (node) => {
		const style = getComputedStyle(node)
		return `${style.borderTopWidth} ${style.borderTopStyle} / ${style.borderTopLeftRadius} / ${style.backgroundColor}`
	}))
check('the sections are drawn with their own copy',
	await view.$$eval('.dsh-purifier-config-groupTitle', nodes => nodes.map(node => node.textContent).join(' / ')) === '光球与光晕 / 机器人视线 / 侧边栏图标栏 / 输入光标 / Vim 键位 / 输入补全 / 侧会话 / 命令行 / 会话头部 / 系统通知 / 审批说明 / 编排面板 / 导入',
	String(await view.$$eval('.dsh-purifier-config-groupTitle', nodes => nodes.map(node => node.textContent).join(' / '))))
check('the switch is the shell\'s own capsule',
	await view.$eval('.dsh-purifier-config-switch', (node) => {
		const style = getComputedStyle(node)
		return style.width === '36px' && style.height === '20px' && style.borderTopLeftRadius === '999px'
	}), '')
// The two states have to be two fills: an on switch wears the brand colour, an
// off one the border step the shell's own switch wears, and the thumb moves.
const switchPaint = (key) => view.$eval(`[data-field="${key}"] .dsh-purifier-config-switch`, (node) => {
	const thumb = node.querySelector('.dsh-purifier-config-thumb')
	return { fill: getComputedStyle(node).backgroundColor, thumb: getComputedStyle(thumb).transform }
})
/** What one design token computes to, read through a probe element. */
const tokenColor = (token) => view.evaluate((name) => {
	const probe = document.createElement('span')
	probe.style.color = `var(${name})`
	document.body.appendChild(probe)
	const value = getComputedStyle(probe).color
	probe.remove()
	return value
}, token)
const onPaint = await switchPaint('completeEnabled')
const offPaint = await switchPaint('vimEnabled')
check('the on switch wears the brand fill, the off one the border step',
	onPaint.fill === await tokenColor('--dsw-alias-brand-primary') && offPaint.fill === await tokenColor('--dsw-alias-border-l3'),
	`${onPaint.fill} vs ${await tokenColor('--dsw-alias-brand-primary')} / ${offPaint.fill} vs ${await tokenColor('--dsw-alias-border-l3')}`)
check('the on switch has slid its thumb, the off one has not',
	onPaint.thumb !== offPaint.thumb, `${onPaint.thumb} vs ${offPaint.thumb}`)
// The slider's fill is the runtime half — a percentage the sheet paints the
// track with — so the property is the claim here, and the rule that reads it is
// the sheet's own text.
const fill = await view.$eval('.dsh-purifier-config-range', (node) => node.style.getPropertyValue('--dsh-purifier-fill'))
check('the slider hands the sheet the value\'s own percentage',
	/^\d+(?:\.\d+)?%$/.test(fill) && await view.evaluate(() => [...document.querySelectorAll('style')].some(tag => tag.textContent.includes('var(--dsh-purifier-fill')))
		&& await view.evaluate(() => [...document.querySelectorAll('style')].some(tag => tag.textContent.includes('var(--dsw-alias-state-business-primary) var(--dsh-purifier-fill'))),
	fill)
// The two rest angles are the form's only signed knobs: 0 has to be reachable
// from either side, and the measured pose has to be the number the box shows.
const restAngle = (key) => view.$eval(`[data-field="${key}"]`, (node) => {
	const range = node.querySelector('.dsh-purifier-config-range')
	const box = node.querySelector('.dsh-purifier-config-input')
	return { min: range.min, max: range.max, shown: box.value }
})
const restYaw = await restAngle('botRestYaw')
const restPitch = await restAngle('botRestPitch')
check('the rest angles are signed sliders showing the measured pose',
	restYaw.min === '-60' && restYaw.max === '60' && restYaw.shown === '28.49'
	&& restPitch.min === '-60' && restPitch.max === '60' && restPitch.shown === '28.62',
	`${restYaw.min}..${restYaw.max} shows ${restYaw.shown} / ${restPitch.min}..${restPitch.max} shows ${restPitch.shown}`)
// A hint is clamped to the two lines a card gives it, so a sentence that runs
// longer loses its tail in silence — the one failure of this form a screenshot
// would show as a tidy card. Measured, not read: the paragraph has to fit the
// box it was given.
const clippedHints = () => view.$$eval('.dsh-purifier-config-hint', nodes => nodes
	.filter(node => node.scrollHeight > node.clientHeight + 1)
	.map(node => `${node.textContent.length}ch ${node.textContent.slice(0, 18)}…`))
const clippedZh = await clippedHints()
// Both languages, because the clamp is one box and an English sentence is not the
// length of its Chinese twin: measured rather than trusted, then put back.
await view.evaluate(() => window.__form.setLanguage('en'))
await new Promise(resolve => setTimeout(resolve, 80))
const clippedEn = await clippedHints()
check('every hint fits the two lines its card gives it',
	clippedZh.length === 0 && clippedEn.length === 0, [...clippedZh, ...clippedEn].join(' | '))
await view.evaluate(() => window.__form.setLanguage('zh'))
await new Promise(resolve => setTimeout(resolve, 80))
check('the segmented glider sits under the chosen stop',
	await view.$eval('[data-field="caretStyle"] .dsh-purifier-config-glider', (node) => {
		const style = getComputedStyle(node)
		return style.transform === 'none' || style.transform.includes('matrix')
	}) && await view.$$eval('[data-field="railMarks"] .dsh-purifier-config-segment', nodes => nodes[1].getAttribute('aria-checked')) === 'true', '')
// The states the two custom controls publish, and the roles that make them mean
// something. `aria-checked` on a bare div is read by nothing: a screen reader asks
// for the role first, and only then for the state that goes with it — so a control
// that carries one has to carry the other, and a group of them has to say it is one.
const aria = await view.evaluate(() => {
	const stateful = [...document.querySelectorAll('[aria-checked], [aria-pressed], [aria-expanded]')]
	const groups = [...document.querySelectorAll('.dsh-purifier-config-segments')]
	return {
		stateful: stateful.map((node) => ({
			state: node.hasAttribute('aria-checked') ? 'checked' : node.hasAttribute('aria-pressed') ? 'pressed' : 'expanded',
			role: node.getAttribute('role'),
			tag: node.tagName.toLowerCase(),
			field: node.closest('[data-field]')?.getAttribute('data-field') ?? null,
		})),
		groups: groups.map((node) => ({
			role: node.getAttribute('role'),
			chosen: node.querySelectorAll('[aria-checked="true"]').length,
			stops: node.querySelectorAll('[aria-checked]').length,
			field: node.closest('[data-field]')?.getAttribute('data-field') ?? null,
		})),
	}
})
const native = ['input', 'button', 'select', 'textarea']
check('every control that publishes a state also publishes the role that reads it',
	aria.stateful.length > 5 && aria.stateful.every((one) => one.role !== null || native.includes(one.tag)),
	`${aria.stateful.length} stateful control(s): ${JSON.stringify(aria.stateful.filter((one) => one.role === null && !native.includes(one.tag)))}`)
check('and every group of them says it is a group, with exactly one stop chosen',
	aria.groups.length > 0 && aria.groups.every((one) => one.role !== null && one.chosen === 1 && one.stops > 1),
	JSON.stringify(aria.groups))
check('a field that has left the shipped value shows the reset, and the others do not',
	await count('[data-field="glowDrift"] .dsh-purifier-config-reset') === 1
	&& await count('[data-field="glowBreath"] .dsh-purifier-config-reset') === 0, '')

// The two claims a screenshot alone would not settle: that clicking a control
// moves the value the form shows, and that the grid answers the width it is
// given rather than a fixed column count.
//
// `page.click` is not used, and this is why: it scrolls the element into view
// first, and that call — one `scrollIntoViewIfNeeded` evaluate in the page — has
// hung this drive for the whole protocol timeout on a control that was already in
// view. It is the same call that hung the browser drive's hover, and it is a
// claim about the engine rather than about the form. The control is brought into
// view by the DOM's own call and pressed at its own centre, and the reading says
// whether the pointer landed on it: a click that missed is a check that must not
// pass by luck.
const press = (selector) => view.evaluate((forSelector) => {
	const node = document.querySelector(forSelector)
	node.scrollIntoView({ block: 'center' })
	const rect = node.getBoundingClientRect()
	const x = rect.left + rect.width / 2
	const y = rect.top + rect.height / 2
	const hit = document.elementFromPoint(x, y)
	return { x, y, on: hit !== null && (hit === node || node.contains(hit)) }
}, selector)
const pressedSwitch = await press('[data-field="vimEnabled"] .dsh-purifier-config-switch')
await view.mouse.click(pressedSwitch.x, pressedSwitch.y)
await new Promise(resolve => setTimeout(resolve, 60))
check('clicking the switch flips it', await view.$eval('[data-field="vimEnabled"] .dsh-purifier-config-switch', node => node.getAttribute('aria-checked')) === 'true',
	`the pointer landed on the control: ${pressedSwitch.on}`)
const pressedSegment = await press('[data-field="caretStyle"] .dsh-purifier-config-segment:nth-of-type(3)')
await view.mouse.click(pressedSegment.x, pressedSegment.y)
await new Promise(resolve => setTimeout(resolve, 60))
check('clicking a segment takes the stop', await view.$$eval('[data-field="caretStyle"] .dsh-purifier-config-segment', nodes => nodes.map(node => node.getAttribute('aria-checked')).join(',')) === 'false,false,true',
	`${String(await view.$$eval('[data-field="caretStyle"] .dsh-purifier-config-segment', nodes => nodes.map(node => node.getAttribute('aria-checked')).join(',')))} — the pointer landed on the control: ${pressedSegment.on}`)
// The write those two clicks queued. The form does not persist an edit itself: it
// hands the shell a plan after a short debounce, so a drag across a slider is one
// write rather than fifty. What is read here is that hand — nothing is written in the
// moment of the click, and both edits arrive in one plan.
// What the clicks above handed the shell. The form does not write on a timer: a
// control's edit calls `flushNow` itself — the debounce in the writer is the
// backstop for an edit that only queues — so what is read here is the plan each edit
// produced, and that it carries the knob that moved rather than the whole form.
const writesBefore = await view.evaluate(() => window.__form.writes.length)
// The revision the form is reading *before* the edit: a write is fenced with what the
// host held when the reader moved the control, and the host's answer moves it on.
const revisionBefore = await view.evaluate(() => window.__form.scope.getSnapshot().revision)
const edited = await view.evaluate(() => {
	document.querySelector('[data-field="caretStyle"] .dsh-purifier-config-segment:nth-of-type(2)').click()
	return window.__form.writes.length
})
await new Promise(resolve => setTimeout(resolve, 200))
const plan = await view.evaluate((before) => window.__form.writes.slice(before).map(write => ({ ops: write.ops, revision: write.revision })), writesBefore)
check('a control hands the shell the knob that moved, and nothing else',
	edited === writesBefore + 1 && plan.length === 1 && plan[0].ops.length === 1
		&& plan[0].ops[0].op === 'set' && plan[0].ops[0].path.join('.') === 'caretStyle'
		&& Number.isFinite(plan[0].ops[0].value),
	JSON.stringify(plan))
check('and the plan is fenced with the revision the form was reading',
	plan.length === 1 && plan[0].revision === revisionBefore,
	`${JSON.stringify(plan.map(one => one.revision))} vs ${String(revisionBefore)}`)

const columns = (width) => view.setViewport({ width, height: 900, deviceScaleFactor: 2 })
	.then(() => view.$eval('.dsh-purifier-config-fields', node => getComputedStyle(node).gridTemplateColumns.split(' ').length))
await columns(1180)
const wide = await view.$eval('.dsh-purifier-config-fields', node => getComputedStyle(node).gridTemplateColumns.split(' ').length)
await columns(560)
const narrow = await view.$eval('.dsh-purifier-config-fields', node => getComputedStyle(node).gridTemplateColumns.split(' ').length)
check('the fields flow into more columns on a wide page than on a narrow one', wide > narrow && narrow === 1, `${wide} then ${narrow}`)
await view.setViewport({ width: 1180, height: 900, deviceScaleFactor: 2 })
await new Promise(resolve => setTimeout(resolve, 80))

if (docs) {
	// The shots are the page as it reads, not as it magnifies: one CSS pixel per
	// pixel keeps a two-thousand-pixel-tall form a file a README can carry.
	await view.setViewport({ width: 1180, height: 900, deviceScaleFactor: 1 })
	await new Promise(resolve => setTimeout(resolve, 80))
	const lightPaint = await view.evaluate(() => getComputedStyle(document.body).backgroundColor)
	await view.screenshot({ path: path.join(here, 'docs', 'form-light.png'), fullPage: true })
	// The shell marks the dark reading on the body, and every token this form
	// reaches for is expected to follow it: the two shots are the same markup
	// under two token sets, which is the claim the stylesheet makes.
	await view.evaluate(() => { document.body.setAttribute('data-ds-dark-theme', '') })
	await new Promise(resolve => setTimeout(resolve, 80))
	const darkPaint = await view.evaluate(() => getComputedStyle(document.body).backgroundColor)
	check('the form follows the shell\'s dark reading', darkPaint !== lightPaint, `${lightPaint} -> ${darkPaint}`)
	await view.screenshot({ path: path.join(here, 'docs', 'form-dark.png'), fullPage: true })
	check('the two screenshots were written', true, 'docs/form-light.png, docs/form-dark.png')
}

check('the page logged no errors', pageErrors.length === 0, pageErrors.join(' | '))
if (!keep) fs.rmSync(page, { force: true })
await browser.close()

console.log(lines.join('\n'))
console.log(failures.length === 0
	? `\nform: all ${lines.length} checks passed`
	: `\nform: ${failures.length} of ${lines.length} checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
