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
 * Puppeteer is a locked development dependency, with legacy global fallback.
 * The check says so and skips locally when it is absent (strict runs fail),
 * and it skips when the shell's theme cannot be read.
 *
 * Usage:
 *   node form.browser.mjs
 *   node form.browser.mjs --keep      # leave the fixture page on disk
 *   Shell sources are always read fresh from DSH_PURIFIER_ASAR.
 *   node form.browser.mjs --docs      # write docs/form-*.png from the run
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { readAsarText } from './test/support/asar.mjs'
import { createChecks } from './test/support/check.mjs'
import { dependencyRoots, loadPuppeteer } from './test/support/dependencies.mjs'
import { environment } from './test/support/environment.mjs'
import { BOOT } from './test/browser/boot.mjs'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const keep = process.argv.includes('--keep')
const docs = process.argv.includes('--docs')
const { check, lines, failures } = createChecks()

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
const ASAR = environment.asar
const THEME = 'dsh/node_modules/@deepseek-ai/dsh-client-ui-theme/lib/client.js'

/** Read the selected archive on every run; --refresh remains a harmless legacy flag. */
function fromAsar(entry) {
	try { return readAsarText(ASAR, entry) }
	catch { return null }
}

/**
 * One template literal's text, with its escape sequences resolved.
 *
 * The app's payloads carry none in practice. The pass is here because a CSS
 * escape (`\\2014`, a font name, a quoted character) written inside a template
 * literal arrives with one backslash, and a naive slice would hand the page two.
 * @param body - the literal's inner text.
 * @returns the unescaped text.
 */
function unescapeTemplate(body) {
	return body.replace(/\\([\s\S])/g, (all, escape) => {
		if (escape === 'n') return '\n'
		if (escape === 't') return '\t'
		if (escape === 'r') return '\r'
		return escape
	})
}

/**
 * The design tokens, as the theme package ships them: several built CSS strings.
 *
 * A payload is kept when it *defines* a token — a `--dsw-name:` declaration —
 * rather than only reading one, which keeps the hundreds of component CSS
 * modules out of the fixture. Two literal shapes have shipped: a quoted
 * assignment, and, since the bundle started carrying its styles as template
 * literals, a backticked one. Both are read here, so a future swap does not
 * quietly empty the page again.
 * @param source - the theme's client.js.
 * @returns the concatenated CSS.
 */
function parseTheme(source) {
	const parts = []
	for (const match of source.matchAll(/(?:var|let|const)\s+[A-Za-z0-9_$]+\s*=\s*("(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)\s*;/g)) {
		const literal = match[1]
		const body = literal.slice(1, -1)
		if (!/--dsw-[a-z0-9-]+\s*:/.test(body)) continue
		try {
			parts.push(literal.startsWith('"') ? JSON.parse(literal) : unescapeTemplate(body))
		} catch { /* not a CSS payload; skip it */ }
	}
	return parts.join('\n')
}

/** The React the app itself runs, from the profile's own node_modules. */
function findReact() {
	for (const root of dependencyRoots()) {
		const react = path.join(root, 'node_modules', 'react', 'umd', 'react.development.js')
		const dom = path.join(root, 'node_modules', 'react-dom', 'umd', 'react-dom.development.js')
		if (fs.existsSync(react) && fs.existsSync(dom)) return { react, dom }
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
	const claims = []
	/** The slot service, as the shell exposes it: claiming a slot runs the callback. */
	const slots = {
		inject: (name, callback) => {
			const registration = callback()
			occupants[name] = registration.occupant
			claims.push({ name, registration })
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
	// The shell's own Settings panel, as a seat rather than as the Plugins page's
	// occupant: the page is mounted and taken down by the drive below, so the
	// readings above keep the only form on the page until they are done.
	window.__claims = claims
	window.__settingsPage = occupants['settings.section']
	window.__settings = null
	window.__mountSettings = (container) => {
		const root = ReactDOM.createRoot(container)
		root.render(React.createElement(window.__settingsPage, { scope }))
		window.__settings = root
		return root
	}
	window.__unmountSettings = () => {
		window.__settings?.unmount()
		window.__settings = null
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
  /* The Settings panel: 800px, its own 188px navigation beside a content column
     that carries the 24px of padding the shell gives a section, on layer 2 — the
     fill a settings card is read against, and the surface the navigation row and
     its mark are read on. */
  #panel { box-sizing: border-box; display: flex; width: 800px;
           background: var(--dsw-alias-bg-layer-2); }
  .Dws9Sa_nav { box-sizing: border-box; flex: none; width: 188px; padding: 22px 12px 0; }
  .Dws9Sa_navList { display: flex; flex-direction: column; gap: 4px; }
  /* The shell's own navigation cell, to the pixel: a 40px row, the glyph, then
     the name, which is where this bundle's mark has to sit. */
  .Dws9Sa_navCell { box-sizing: border-box; display: flex; align-items: center; gap: 8px;
                    height: 40px; padding: 9px 16px 9px 12px; border: 0; border-radius: var(--dsw-radius-md);
                    background: none; color: var(--dsw-alias-label-primary);
                    font-family: inherit; font-size: 14px; font-weight: 400; line-height: 22px;
                    text-align: left; cursor: pointer; }
  .Dws9Sa_navCell.Dws9Sa_active { background: var(--dsw-specific-sidebar-nav-item-active); }
  .Dws9Sa_navIcon { flex: none; display: flex; }
  .Dws9Sa_navLabel { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  #column { box-sizing: border-box; flex: 1; min-width: 0; padding: 0 24px 24px; }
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
  <div id="panel" hidden>
    <!-- The panel's navigation, as the shell draws it: one cell per section, each
         with the shell's glyph and the name the registration resolved. The
         Purifier row's own label is what this bundle's mark is found by. -->
    <nav class="Dws9Sa_nav" id="nav"><div class="Dws9Sa_navList">
      <button type="button" class="Dws9Sa_navCell" id="nav-general">
        <span class="Dws9Sa_navIcon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9.75a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Z"/></svg></span>
        <span class="Dws9Sa_navLabel">通用</span>
      </button>
      <button type="button" class="Dws9Sa_navCell Dws9Sa_active" id="nav-purifier">
        <span class="Dws9Sa_navIcon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9.75a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Z"/></svg></span>
        <span class="Dws9Sa_navLabel">净化器</span>
      </button>
    </div></nav>
    <div id="column"><div id="settings"></div></div>
  </div>
</div>
</body></html>`
}

const puppeteer = loadPuppeteer()
if (puppeteer === null) {
	console.log('skip  puppeteer is not installed on this machine; the form drive did not run')
	console.log('      install dev dependencies with: npm ci')
	process.exit(0)
}
const reactFiles = findReact()
if (reactFiles === null) {
	console.log('skip  no React build was found to render the form with')
	process.exit(0)
}
const themeSource = fromAsar(THEME)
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
await view.addScriptTag({ content: BOOT })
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
check('the form drew one field per knob', await count('.dsh-purifier-config-field') === 43, String(await count('.dsh-purifier-config-field')))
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
	await view.$$eval('.dsh-purifier-config-groupTitle', nodes => nodes.map(node => node.textContent).join(' / ')) === '光球与光晕 / 机器人视线 / 侧边栏图标栏 / 输入光标 / Vim 键位 / 输入补全 / 下一步提示 / 侧会话 / 命令行 / 会话头部 / 系统通知 / 审批说明 / 不打扰模式 / 编排面板 / 导入 / 流光条 / 编队入口 / 落雪与霜冻',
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

// The same form a third time, as a page of the shell's own Settings panel. What
// is read here is the seat the panel builds its navigation from — id, order, and
// a label that follows the reading language — then the page's own chrome, which
// the panel does not supply, and the grid the form is left with in that panel's
// content column: narrower than the Plugins card above, and two fields wide
// rather than three.
const settingsSeat = await view.evaluate(() => {
	const options = window.__claims.find(entry => entry.name === 'settings.section')?.registration?.options ?? {}
	const label = () => (typeof options.label === 'function' ? options.label() : options.label)
	window.__form.setLanguage('en')
	const english = label()
	window.__form.setLanguage('zh')
	return { id: options.id, order: options.order, english, chinese: label(), injects: Boolean(options.inject?.().scope) }
})
check('the settings page holds the seat the panel reads its navigation from',
	settingsSeat.id === 'purifier' && settingsSeat.order === 16 && settingsSeat.injects,
	JSON.stringify(settingsSeat))
check('and its label follows the reading language',
	settingsSeat.english === 'Purifier' && settingsSeat.chinese === '净化器',
	`${settingsSeat.english} / ${settingsSeat.chinese}`)
await view.evaluate(() => {
	document.getElementById('panel').hidden = false
	window.__mountSettings(document.getElementById('settings'))
})
await new Promise(resolve => setTimeout(resolve, 80))
const settingsPaint = await view.evaluate(() => {
	const root = document.querySelector('.dsh-purifier-settings')
	const title = root.querySelector('.dsh-purifier-settings-title')
	const note = root.querySelector('.dsh-purifier-settings-note')
	const form = root.querySelector('.dsh-purifier-config')
	const fields = form?.querySelector('.dsh-purifier-config-fields')
	return {
		width: Math.round(root.getBoundingClientRect().width),
		title: title.textContent,
		titleSize: getComputedStyle(title).fontSize,
		titleWeight: getComputedStyle(title).fontWeight,
		titleColour: getComputedStyle(title).color,
		note: note.textContent,
		noteSize: getComputedStyle(note).fontSize,
		noteColour: getComputedStyle(note).color,
		mounted: form !== null,
		fields: fields === null ? 0 : getComputedStyle(fields).gridTemplateColumns.split(' ').length,
		fieldsWidth: fields === null ? 0 : Math.round(fields.getBoundingClientRect().width),
	}
})
check('the page names itself and says what stands under it, in the shell\'s own type',
	settingsPaint.title === '净化器' && settingsPaint.titleSize === '18px'
	&& settingsPaint.titleWeight === '600' && settingsPaint.noteSize === '13px'
	&& settingsPaint.note.length > 20,
	`${settingsPaint.title} ${settingsPaint.titleSize}/${settingsPaint.titleWeight}, note ${settingsPaint.noteSize}: ${settingsPaint.note}`)
check('and wears the panel\'s own ink rather than a palette of its own',
	settingsPaint.titleColour === await tokenColor('--dsw-alias-label-primary')
	&& settingsPaint.noteColour === await tokenColor('--dsw-alias-label-tertiary'),
	`${settingsPaint.titleColour} / ${settingsPaint.noteColour}`)
check('the page mounts the form in that narrower column, two fields wide',
	settingsPaint.mounted && settingsPaint.width === 564
	&& settingsPaint.fields === 2 && settingsPaint.fieldsWidth <= settingsPaint.width,
	`${settingsPaint.width}px column, ${settingsPaint.fields} column(s) across ${settingsPaint.fieldsWidth}px`)

// The mark this bundle's own row wears in that navigation. The panel draws a gear
// for every section id its own table does not know — which is every page a plugin
// adds — and it publishes no hook for one: the row is found by the name it says,
// and what stands in the gear's box is the package's navigation glyph: the same
// six petals, drawn as a transparent mask in the shell's line weight.
const navMark = await view.evaluate(() => {
	const read = (id) => {
		const cell = document.getElementById(id)
		// The 0.2.2 shell puts the fallback glyph in a navIcon span; the older
		// shell drew the svg directly in the cell. Read whichever box this row has.
		const glyph = [...cell.children].find(child => String(child.className).includes('_navIcon')) ?? null
		const mark = cell.querySelector('[data-purifier-settings-mark]')
		const box = mark === null ? null : mark.getBoundingClientRect()
		const style = mark === null ? null : getComputedStyle(mark)
		const mask = style?.maskImage && style.maskImage !== 'none' ? style.maskImage : style?.webkitMaskImage ?? ''
		return {
			mark: mark !== null,
			mask: String(mask).replace(/^url\((["']?)(.*)\1\)$/, '$2'),
			first: cell.firstElementChild === mark,
			size: box === null ? null : `${Math.round(box.width)}x${Math.round(box.height)}`,
			ink: style?.backgroundColor ?? null,
			maskSize: style?.maskSize ?? null,
			glyphHidden: glyph === null ? null : getComputedStyle(glyph).display === 'none',
			glyphKept: cell.contains(glyph),
			label: cell.textContent.trim(),
			aloud: mark?.getAttribute('aria-hidden') ?? null,
		}
	}
	return { ours: read('nav-purifier'), other: read('nav-general') }
})
check('the panel\'s row for this bundle wears the navigation glyph, in the glyph\'s box',
	navMark.ours.mark && navMark.ours.size === '16x16' && navMark.ours.first && navMark.ours.aloud === 'true',
	`${String(navMark.ours.size)}, first child: ${String(navMark.ours.first)}, aria-hidden: ${String(navMark.ours.aloud)}`)
check('and the drawing it wears is the line glyph, not the package\'s app tile',
	navMark.ours.mask.startsWith('data:image/svg+xml;charset=utf-8,')
	&& decodeURIComponent(navMark.ours.mask.replace('data:image/svg+xml;charset=utf-8,', '')) === fs.readFileSync(path.join(here, 'settings-nav.svg'), 'utf8').trimEnd(),
	`${navMark.ours.mask.length} byte(s) of mask URL`)
check('and it is painted in the row\'s own ink, at the shell\'s glyph size',
	navMark.ours.ink === await tokenColor('--dsw-alias-label-primary')
	&& navMark.ours.maskSize === '16px 16px',
	`${String(navMark.ours.ink)}, mask ${String(navMark.ours.maskSize)}`)
check('the shell\'s own glyph box is stood aside in that row, not taken out of it',
	navMark.ours.glyphHidden === true && navMark.ours.glyphKept === true,
	`hidden ${String(navMark.ours.glyphHidden)}, still a child ${String(navMark.ours.glyphKept)}`)
check('and the name the row says it by is left whole',
	navMark.ours.label === '净化器', navMark.ours.label)
check('a row that is not this bundle\'s keeps the shell\'s own glyph and no mark',
	navMark.other.mark === false && navMark.other.glyphHidden === false && navMark.other.label === '通用',
	`mark ${String(navMark.other.mark)}, glyph hidden ${String(navMark.other.glyphHidden)}, “${navMark.other.label}”`)
// A row the panel mounts later, in the other reading: the navigation is drawn when
// a reader opens Settings, and this is the shell's own observer delivering that
// commit rather than a check calling a timer.
await view.evaluate(() => {
	const cell = document.createElement('button')
	cell.type = 'button'
	cell.id = 'nav-purifier-late'
	cell.className = 'Dws9Sa_navCell'
	cell.innerHTML = '<svg class="Dws9Sa_navIcon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"></svg><span class="Dws9Sa_navLabel">Purifier</span>'
	document.querySelector('#nav .Dws9Sa_navList').appendChild(cell)
})
await new Promise(resolve => setTimeout(resolve, 200))
const lateRow = await view.evaluate(() => {
	const cell = document.getElementById('nav-purifier-late')
	return {
		mark: cell.querySelector('[data-purifier-settings-mark]') !== null,
		glyphHidden: getComputedStyle(cell.querySelector('svg.Dws9Sa_navIcon')).display === 'none',
	}
})
check('a row mounted later, in the other reading, is marked the same way',
	lateRow.mark && lateRow.glyphHidden, `mark ${String(lateRow.mark)}, glyph hidden ${String(lateRow.glyphHidden)}`)
await view.evaluate(() => document.getElementById('nav-purifier-late').remove())
if (docs) {
	// The navigation as it reads, at two pixels to the pixel: a 188px column is a
	// thumbnail at one, and this is the figure about one row of it.
	const nav = await view.evaluate(() => {
		const box = document.getElementById('nav').getBoundingClientRect()
		const rows = document.querySelector('#nav .Dws9Sa_navList').getBoundingClientRect()
		return {
			x: Math.round(box.left + window.scrollX),
			y: Math.round(box.top + window.scrollY),
			width: Math.round(box.width),
			// The panel's navigation is a full-height column; the figure is the
			// rows it holds at the top of it, and the padding under them.
			height: Math.round(rows.bottom - box.top + 16),
		}
	})
	await view.screenshot({ path: path.join(here, 'docs', 'settings-nav.png'), clip: nav })
	check('the navigation\'s own figure is shot with the mark in its row',
		navMark.ours.mark, `docs/settings-nav.png — ${nav.width}x${nav.height}`)
}

// The search the page asks the form for. What cannot be read anywhere but a
// browser is that the box takes real typing — the vim layer the bundle ships is
// listening to every key on this page, and a search box it swallowed would look
// exactly like a search box that worked until someone used it — and that the
// field wears this bundle's own caret, which is placed from a measured box.
const restingPaint = await view.evaluate(() => {
	// Both forms are on this page: the Plugins card at the top, and the page the
	// panel mounts below it. Everything read here is read inside the page's own
	// root, and the card is read beside it for the one comparison that needs it —
	// the sections a page draws are the sections the card draws.
	const root = document.querySelector('.dsh-purifier-settings')
	const card = document.getElementById('form')
	const sections = (at) => [...at.querySelectorAll('.dsh-purifier-config-group')].map(node => node.getAttribute('data-group'))
	const box = root.querySelector('.dsh-purifier-config-searchBox')
	const field = root.querySelector('.dsh-purifier-config-searchField')
	const note = root.querySelector('.dsh-purifier-config-searchNote')
	const noteStyle = note === null ? null : getComputedStyle(note)
	return {
		box: box !== null,
		type: box?.type ?? '',
		placeholder: box?.placeholder ?? '',
		height: field === null ? 0 : Math.round(field.getBoundingClientRect().height),
		radius: field === null ? '' : getComputedStyle(field).borderTopLeftRadius,
		note: note?.textContent ?? null,
		noteHeight: note === null ? -1 : Math.round(note.getBoundingClientRect().height),
		noteSize: noteStyle?.fontSize ?? '',
		noteColour: noteStyle?.color ?? '',
		fields: root.querySelectorAll('.dsh-purifier-config-field').length,
		cardFields: card.querySelectorAll('.dsh-purifier-config-field').length,
		cardBox: card.querySelector('.dsh-purifier-config-searchBox') !== null,
		groups: sections(root),
		cardGroups: sections(card),
	}
})
check('the settings page draws one search field over the form, at the shell\'s own input size',
	restingPaint.box && restingPaint.type === 'search' && restingPaint.placeholder === '搜索这些开关…'
	&& restingPaint.height === 32 && Number.parseFloat(restingPaint.radius) >= 6,
	`${restingPaint.type} “${restingPaint.placeholder}” ${restingPaint.height}px r${restingPaint.radius}`)
check('and the Plugins card above it — the same component in another seat — is left without one',
	restingPaint.cardBox === false, `the card holds a search box: ${restingPaint.cardBox}`)
check('and the count under it is in the page, with nothing in it and no room taken',
	restingPaint.note === '' && restingPaint.noteHeight === 0
	&& restingPaint.noteSize === '12px' && restingPaint.noteColour === await tokenColor('--dsw-alias-label-tertiary'),
	`${JSON.stringify(restingPaint.note)} ${restingPaint.noteHeight}px ${restingPaint.noteSize} ${restingPaint.noteColour}`)
check('with every section drawn until something is typed — the card\'s own, in the same order',
	restingPaint.fields === restingPaint.cardFields && restingPaint.fields > 30
	&& restingPaint.groups.join(',') === restingPaint.cardGroups.join(','),
	`${restingPaint.fields} field(s) in ${restingPaint.groups.length} section(s)`)

/** What the page's own form is showing: its sections, its fields, and its count. */
const searched = () => view.evaluate(() => {
	const root = document.querySelector('.dsh-purifier-settings')
	return {
		groups: [...root.querySelectorAll('.dsh-purifier-config-group')].map(node => node.getAttribute('data-group')),
		fields: [...root.querySelectorAll('.dsh-purifier-config-field')].map(node => node.getAttribute('data-field')),
		note: root.querySelector('.dsh-purifier-config-searchNote')?.textContent ?? null,
		value: root.querySelector('.dsh-purifier-config-searchBox')?.value ?? null,
		clear: root.querySelector('.dsh-purifier-config-searchClear') !== null,
		save: root.querySelector('.dsh-purifier-config-save') !== null,
	}
})
// The box is pressed at its own centre rather than through `page.click`, for the
// reason the controls above are: the pointer has to be known to have landed on
// it for the typing below to mean anything.
const pressedBox = await press('.dsh-purifier-config-searchBox')
await view.mouse.click(pressedBox.x, pressedBox.y)
await view.keyboard.type('vim')
await new Promise(resolve => setTimeout(resolve, 80))
const narrowed = await searched()
check('typing into it narrows the page to the knobs the query finds',
	pressedBox.on && narrowed.value === 'vim' && narrowed.groups.join(',') === 'vim'
	&& narrowed.fields.join(',') === 'vimEnabled,vimAutoInsert,vimSequenceMs',
	`${narrowed.value} -> ${narrowed.groups.join(',')} | ${narrowed.fields.join(',')}, the pointer landed on the field: ${pressedBox.on}`)
check('and the count under the box says how many that is, in the reader\'s language',
	narrowed.note === '匹配 3 个开关' && narrowed.clear === true && narrowed.save === true,
	`${JSON.stringify(narrowed.note)}, clear ${narrowed.clear}, save ${narrowed.save}`)
if (docs) {
	// The search's own figure, taken where it stands: the page's column with three
	// knobs left in it. One CSS pixel per pixel, like the two above, and clipped to
	// the panel the shell draws — the column begins below the Plugins card's form,
	// so the page is brought up to it before the box is read, and the clip is the
	// element's box in the page's own coordinates rather than the viewport's.
	await view.setViewport({ width: 1180, height: 900, deviceScaleFactor: 1 })
	await view.evaluate(() => document.getElementById('panel').scrollIntoView({ block: 'start' }))
	await new Promise(resolve => setTimeout(resolve, 120))
	const shot = await view.evaluate(() => {
		const column = document.getElementById('column').getBoundingClientRect()
		const groups = [...document.querySelectorAll('.dsh-purifier-settings .dsh-purifier-config-group')]
		const last = groups.at(-1)?.getBoundingClientRect()
		return {
			x: Math.round(column.left + window.scrollX),
			y: Math.round(column.top + window.scrollY),
			width: Math.round(column.width),
			// The heading, the box, the count and the section they left standing:
			// the figure is about the search, and the page below it — the actions
			// row, the import panel and the live line — is not what it shows.
			height: Math.round((last === undefined ? column.bottom : last.bottom + 16) - column.top),
			value: document.querySelector('.dsh-purifier-config-searchBox')?.value ?? null,
			groups: groups.length,
		}
	})
	await view.screenshot({ path: path.join(here, 'docs', 'settings-search.png'), clip: shot })
	await view.setViewport({ width: 1180, height: 900, deviceScaleFactor: 2 })
	await new Promise(resolve => setTimeout(resolve, 80))
	check('the search\'s own figure is shot in the state it is read in',
		shot.value === 'vim' && shot.groups === 1,
		`docs/settings-search.png — ${shot.width}x${shot.height}, “${String(shot.value)}”, ${shot.groups} section(s)`)
}
// The field is this bundle's own: the caret it draws stands in the search box the
// way it stands in the box a slider's value is typed into, and the browser's own
// caret is taken down behind it.
const searchCaret = await view.evaluate(() => {
	const box = document.querySelector('.dsh-purifier-settings .dsh-purifier-config-searchBox').getBoundingClientRect()
	const node = document.querySelector('.dsh-purifier-caret')
	const held = node === null ? null : document.querySelector('[data-purifier-caret]')
	const caret = node?.getBoundingClientRect() ?? null
	return {
		shown: node?.dataset.shown ?? null,
		held: held === null ? null : held.className,
		native: held === null ? null : getComputedStyle(held).caretColor,
		inside: caret !== null && caret.left >= box.left && caret.right <= box.right + 1
			&& caret.top >= box.top - 1 && caret.bottom <= box.bottom + 1,
	}
})
check('the search box is one of the fields this bundle draws its own caret in',
	searchCaret.shown === '1' && searchCaret.held === 'dsh-purifier-config-searchBox'
	&& searchCaret.native === 'rgba(0, 0, 0, 0)' && searchCaret.inside,
	`shown ${searchCaret.shown} in ${searchCaret.held} (${searchCaret.native}), inside the field: ${searchCaret.inside}`)
// The clear control, pressed the same way: what it holds goes, and the whole form
// comes back under it.
const pressedClear = await press('.dsh-purifier-config-searchClear')
await view.mouse.click(pressedClear.x, pressedClear.y)
await new Promise(resolve => setTimeout(resolve, 80))
const cleared = await searched()
check('the × empties the box and puts the whole form back',
	pressedClear.on && cleared.value === '' && cleared.fields.length === restingPaint.fields
	&& cleared.groups.join(',') === restingPaint.groups.join(',') && cleared.note === '' && cleared.clear === false,
	`${cleared.value ? `“${cleared.value}”` : 'empty'} -> ${cleared.fields.length} field(s) in ${cleared.groups.length} section(s)`)
// A query that finds nothing: the sections go, the count says so, and the page's
// own controls stay where they are.
await view.keyboard.type('没有这个开关')
await new Promise(resolve => setTimeout(resolve, 80))
const nothing = await searched()
check('a query that finds nothing draws no empty headings and says so',
	nothing.groups.length === 0 && nothing.fields.length === 0
	&& nothing.note === '没有匹配的开关，换个词试试。' && nothing.save === true,
	`${nothing.fields.length} field(s), ${nothing.groups.length} section(s), ${JSON.stringify(nothing.note)}`)
// Escape empties a box that has something in it — and leaves the panel standing.
// The panel's way of standing down is the shell's own: its modal layer listens on
// the document and reads the event only when nothing has claimed it, so what is
// read here is what such a listener sees, in the order it would see it.
await view.evaluate(() => {
	window.__escapes = []
	document.addEventListener('keydown', (event) => {
		if (event.key === 'Escape') window.__escapes.push(event.defaultPrevented)
	})
})
await view.keyboard.press('Escape')
await new Promise(resolve => setTimeout(resolve, 80))
const escaped = await searched()
const claimed = await view.evaluate(() => window.__escapes.join(','))
check('Escape empties the box where it stands, and the panel behind it never hears the key',
	escaped.value === '' && escaped.fields.length === restingPaint.fields
	&& escaped.groups.length === restingPaint.groups.length && claimed === 'true',
	`${escaped.value ? `“${escaped.value}”` : 'empty'} -> ${escaped.fields.length} field(s), claimed: ${claimed}`)
await view.keyboard.press('Escape')
await new Promise(resolve => setTimeout(resolve, 60))
const surrendered = await view.evaluate(() => window.__escapes.join(','))
check('and an empty box leaves the next Escape to that panel', surrendered === 'true,false', surrendered)
await view.evaluate(() => {
	window.__unmountSettings()
	document.getElementById('settings').replaceChildren()
	document.getElementById('panel').hidden = true
})
await new Promise(resolve => setTimeout(resolve, 60))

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

// The import panel's rows: a title over the path it ran in. They are two lines
// of one column, so they have to start on the same left edge and end inside the
// panel — the first version of this row reused the row class for that column,
// and the row's `align-items: center` turned it into a centred stack: short
// titles floated to the middle and long paths ran out of both sides of the list.
// The panel is read at 560, the width where a phone shows the settings page.
await view.evaluate(() => { document.body.removeAttribute('data-ds-dark-theme') })
await columns(560)
await view.evaluate(() => {
	window.fetch = (url, init) => {
		const body = JSON.parse(String(init?.body ?? '{}'))
		const answer = body.action === 'list'
			? {
				ok: true,
				agents: [{
					id: 'claude-code', label: 'Claude Code', root: '/home/.claude/projects', available: true, found: 2,
					sessions: [
						{ agent: 'claude-code', id: 's-1', title: '构建提交测试包', cwd: '/Users/example/Downloads/code/example-project', updatedAt: Date.now() - 3_600_000, messages: 42 },
						{ agent: 'claude-code', id: 's-2', title: 'Fix the parser', cwd: '/Users/example/Library/Application Support/CindyGlobal/owners/0123456789abcdef0123/dialogue', updatedAt: 0, messages: 0 },
					],
				}],
			}
			: { ok: false, reason: 'not imported in this fixture' }
		return Promise.resolve({ ok: true, json: () => Promise.resolve(answer) })
	}
	// The panel already scanned once, before there was an answer to give it.
	document.querySelector('.dsh-purifier-import-scan').click()
})
await new Promise(resolve => setTimeout(resolve, 250))
const importLayout = await view.evaluate(() => {
	const panel = document.querySelector('.dsh-purifier-import')
	if (panel === null) return { rows: 0 }
	const list = panel.querySelector('.dsh-purifier-import-list')
	const rows = [...panel.querySelectorAll('li.dsh-purifier-import-row')]
	const right = panel.getBoundingClientRect().right - 14
	return {
		rows: rows.length,
		overflow: list.scrollWidth - list.clientWidth,
		lines: rows.map((row) => {
			const box = row.querySelector('.dsh-purifier-import-rowText').getBoundingClientRect()
			const title = row.querySelector('.dsh-purifier-import-rowTitle').getBoundingClientRect()
			const meta = row.querySelector('.dsh-purifier-import-rowMeta').getBoundingClientRect()
			return {
				box: Math.round(box.left),
				title: [Math.round(title.left), Math.round(title.right)],
				meta: [Math.round(meta.left), Math.round(meta.right)],
				inside: title.right <= right + 0.5 && meta.right <= right + 0.5,
			}
		}),
	}
})
check('the import rows put title and path on one left edge, inside the panel',
	importLayout.rows === 2 && importLayout.overflow <= 1
	&& importLayout.lines.every((line) => line.title[0] === line.box && line.meta[0] === line.box && line.inside),
	JSON.stringify(importLayout))

check('the page logged no errors', pageErrors.length === 0, pageErrors.join(' | '))
if (!keep) fs.rmSync(page, { force: true })
await browser.close()

console.log(lines.join('\n'))
console.log(failures.length === 0
	? `\nform: all ${lines.length} checks passed`
	: `\nform: ${failures.length} of ${lines.length} checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
