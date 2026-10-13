/**
 * Browser drive for this bundle.
 *
 * `verify.mjs` runs the browser half against a hand-built stub DOM, which is how
 * its geometry, its key table and its budget for layout reads are pinned — but a
 * stub cannot fail the way a browser does. This loads the *shipped* file into a
 * real Chromium, against a fixture of the shell's own hooks, and presses real
 * keys: the loader row, the factory, `apply`, the capture-phase listener, the
 * overlay, and whatever the DOM does with all of it.
 *
 * It has already earned its place once: the effect callback the vim layer was
 * registered under takes no context, and the stub handed it one, so only a real
 * `apply` found that the layer was reading `undefined.inject` on mount.
 *
 * Puppeteer is not a dependency of this package — it is whatever the machine
 * already has installed globally. The check says so and skips when it is absent.
 *
 * Usage:
 *   node verify.browser.mjs
 *   node verify.browser.mjs --keep   # leave the fixture page on disk and open
 */

import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const keep = process.argv.includes('--keep')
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

/**
 * Find a puppeteer this machine already has. The package does not depend on one,
 * and shipping a browser with a cosmetic profile bundle would be absurd, so the
 * check borrows the global install and skips itself when there is none.
 * @returns the module, or null.
 */
function loadPuppeteer() {
	const roots = []
	try {
		roots.push(execFileSync('npm', ['root', '-g'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim())
	} catch { /* npm is not on PATH; the other roots may still answer. */ }
	roots.push(path.join(process.env.HOME ?? '', '.dsh/profiles/desktop/node_modules'))
	for (const root of roots) {
		if (root === '' || !fs.existsSync(path.join(root, 'puppeteer', 'package.json'))) continue
		try {
			const require = createRequire(path.join(root, 'anchor.cjs'))
			return require('puppeteer')
		} catch { /* try the next root */ }
	}
	return null
}

/**
 * The fixture shell: one frame with the three columns the layer groups stops by,
 * a session tree with two rows, a conversation with one message, the composer,
 * and one control that advertises a shortcut the way the shell's own do.
 * @returns the HTML.
 */
function fixture() {
	return `<!doctype html>
<html data-platform="darwin"><head><meta charset="utf-8"><title>shell</title></head>
<body>
<div class="L_frame__a" style="display:flex;height:100vh">
  <div class="L_sidebarCol__b" style="width:280px">
    <div role="tree" aria-label="sessions">
      <div class="W_sessionRow__c" role="treeitem" data-row-key="session:1" tabindex="0" style="height:32px">Session one</div>
      <div class="W_sessionRow__c" role="treeitem" data-row-key="session:2" tabindex="0" style="height:32px">Session two</div>
    </div>
    <button class="S_newSession__d" aria-label="New session" aria-keyshortcuts="Meta+N" style="height:32px">New session</button>
    <!-- The brand row: the shell's two cells, and a third wearing the name's class
         with nothing in it. It stands below the tree rather than above it because
         the hint checks read the stops in screen order, and a row at the top of
         the column would push the tree under the conversation and reorder them. -->
    <span class="S_brandIdentity" style="display:inline-flex;align-items:center;gap:8px;height:24px">
      <span class="S_brandMark" data-slot="mark"></span>
      <span class="S_brandName" data-slot="name"></span>
      <span class="S_brandName" data-role="untaken">deepseek HARNESS</span>
    </span>
  </div>
  <div class="L_centerCol__e" style="flex:1">
    <div data-conversation-region="chat"><div data-chat-node-key="m1" tabindex="0">Hello there</div></div>
    <div data-composer-card><div data-composer-input contenteditable="true" role="textbox" aria-multiline="true" style="height:40px"></div></div>
  <div data-composer-dock class="W_inputDock__g" style="display:flex;justify-content:center;height:20px"></div>
  </div>
  <div class="L_rightbarCol__f" data-rightbar-col style="width:200px"></div>
</div>
<script>
window.__clicks = []
for (const node of document.querySelectorAll('[data-row-key], .S_newSession__d')) {
  node.addEventListener('click', () => window.__clicks.push(node.dataset.rowKey ?? 'newSession'))
}
</script>
</body></html>`
}

/** The page-side boot: the loader contract, the two module stubs, and `apply`. */
const BOOT = `window.__row = undefined
window.__ModuleLoader__ = { load: (row) => { window.__row = row } }`

/**
 * Build the plugin context the page mounts with. Cordis hands an effect callback
 * no context of its own, so neither does this.
 * @returns the page-side setup expression.
 */
const MOUNT = `(() => {
	const react = {
		useRef: () => ({ current: null }),
		// React runs an effect after mount and keeps what it returns; the dock
		// check below renders the seat occupant itself and runs that effect.
		useEffect: (callback) => { (window.__effects ??= []).push(callback) },
		useId: () => ':r0:',
		useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
	}
	const passthrough = (type, props) => ({ type, props })
	const api = window.__row.factory((name) => {
		if (name === 'react') return react
		if (name === 'react/jsx-runtime') return { jsx: passthrough, jsxs: passthrough }
		throw new Error('unexpected require: ' + name)
	})
	window.__disposers = []
	window.__invoked = []
	const ctx = {
		effect: (callback) => {
			const dispose = callback(ctx)
			if (typeof dispose === 'function') window.__disposers.push(dispose)
			return dispose
		},
		inject: () => () => {},
		// The shortcut service as the shell exposes it to a client plugin: a
		// catalogue for reading, and the registry behind it for running. Only
		// session.rename is in the catalogue, so the rename command has to take
		// the registry route and the new-session command has to fall through to
		// the control that advertises its key.
		get: (name) => name !== 'shortcuts' ? undefined : {
			catalog: { getSnapshot: () => [{ id: 'session.rename', label: 'Rename session', aria: 'Meta+Alt+G' }] },
			registry: { invoke: (id, context) => { window.__invoked.push({ id, context }) } },
		},
		// The slot service as the shell exposes it: claiming a declared slot runs
		// the callback, whose registration the checks read back.
		slots: {
			inject: (key, callback) => { (window.__claims ??= []).push({ key, ...callback() }); return () => {} },
			register: (options, occupant) => ({ options, occupant }),
		},
	}
	api.apply(ctx)
	window.__remount = () => {
		for (const dispose of window.__disposers.splice(0)) dispose()
		api.apply(ctx)
	}
	return true
})()`

const puppeteer = loadPuppeteer()
if (puppeteer === null) {
	console.log('skip  puppeteer is not installed on this machine; the browser drive did not run')
	console.log('      install it with: npm install -g puppeteer')
	process.exit(0)
}

const page = fs.existsSync('/tmp') ? path.join('/tmp', 'dsh-purifier-vim-shell.html') : 'dsh-purifier-vim-shell.html'
fs.writeFileSync(page, fixture())

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
try {
	const tab = await browser.newPage()
	await tab.setViewport({ width: 1280, height: 800 })
	const errors = []
	tab.on('pageerror', (error) => errors.push(String(error)))
	tab.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })

	await tab.goto(pathToFileURL(page).href)
	await tab.addScriptTag({ content: BOOT })
	await tab.addScriptTag({ path: path.join(here, 'lib/client.js') })
	await tab.evaluate(MOUNT)
	await new Promise((resolve) => setTimeout(resolve, 250))

	/** Everything the checks read back, in one round trip. */
	const state = () => tab.evaluate(() => {
		const cursor = document.querySelector('.dsh-purifier-vim-cursor')
		const line = document.querySelector('.dsh-purifier-vim-line')
		const shown = (selector) => [...document.querySelectorAll(selector)].filter(node => node.style.display !== 'none')
		return {
			overlays: document.querySelectorAll('.dsh-purifier-vim').length,
			styles: document.querySelectorAll('style[data-plugin-css]').length,
			mode: document.querySelector('.dsh-purifier-vim-mode')?.textContent ?? null,
			detail: document.querySelector('.dsh-purifier-vim-detail')?.textContent ?? null,
			cursor: cursor?.style.transform ?? null,
			opacity: cursor?.style.opacity ?? null,
			badges: shown('.dsh-purifier-vim-hint').map(node => node.textContent),
			line: line?.style.display === 'none' ? null : line?.textContent,
			focus: document.activeElement?.hasAttribute('data-composer-input') === true
				? 'composer' : document.activeElement?.tagName ?? null,
			clicks: window.__clicks.slice(),
			composer: document.querySelector('[data-composer-input]').textContent,
		}
	})
	/** The viewport box of a fixture element, in the form the cursor writes. */
	const box = (selector) => tab.evaluate((at) => {
		const rect = document.querySelector(at).getBoundingClientRect()
		return `translate(${Math.round(rect.left)}px, ${Math.round(rect.top)}px)`
	}, selector)

	let seen = await state()
	check('the bundle installs its stylesheet', seen.styles === 1, String(seen.styles))
	check('apply adds one overlay and no more', seen.overlays === 1, String(seen.overlays))
	check('the layer starts in NORMAL', seen.mode === 'NORMAL', String(seen.mode))

	const rowOne = await box('[data-row-key="session:1"]')
	const rowTwo = await box('[data-row-key="session:2"]')
	const newSession = await box('.S_newSession__d')
	check('the cursor sits exactly on the first stop', seen.cursor === rowOne, `${seen.cursor} vs ${rowOne}`)

	await tab.keyboard.press('j')
	seen = await state()
	check('j moves to the next stop', seen.cursor === rowTwo, String(seen.cursor))
	check('the status line tracks the position', String(seen.detail).includes('Session two'), String(seen.detail))

	await tab.keyboard.press('Enter')
	seen = await state()
	check('enter presses the stop through the app\'s own handler', seen.clicks.includes('session:2'), JSON.stringify(seen.clicks))

	await tab.keyboard.press('g')
	await tab.keyboard.press('g')
	seen = await state()
	check('gg returns to the first stop', seen.cursor === rowOne, String(seen.cursor))

	await tab.keyboard.down('Shift')
	await tab.keyboard.press('Digit4')
	await tab.keyboard.up('Shift')
	seen = await state()
	check('$ lands on the last stop of the column', seen.cursor === newSession, `${seen.cursor} vs ${newSession}`)

	await tab.keyboard.press('f')
	seen = await state()
	check('f labels the stops', seen.badges.length >= 4, String(seen.badges.length))
	check('the labels are the hint alphabet', seen.badges.every(label => /^[a-z]+$/.test(label)), seen.badges.join(','))
	const before = seen.clicks.length
	await tab.keyboard.press(seen.badges[0])
	seen = await state()
	check('one label keystroke presses its stop', seen.clicks.length === before + 1, JSON.stringify(seen.clicks))
	check('the badges go away with the hint session', seen.badges.length === 0, String(seen.badges.length))

	await tab.keyboard.press('i')
	seen = await state()
	check('i focuses the composer', seen.focus === 'composer', String(seen.focus))
	check('the mode chip says INSERT', seen.mode === 'INSERT', String(seen.mode))
	await tab.keyboard.type('hello')
	seen = await state()
	check('INSERT types into the composer', seen.composer === 'hello', JSON.stringify(seen.composer))
	await tab.keyboard.press('Escape')
	seen = await state()
	check('Escape leaves INSERT', seen.mode === 'NORMAL', String(seen.mode))

	await tab.keyboard.press('j')
	seen = await state()
	check('NORMAL takes the keys back from the composer', seen.composer === 'hello', JSON.stringify(seen.composer))

	await tab.keyboard.down('Shift')
	await tab.keyboard.press('Semicolon')
	await tab.keyboard.up('Shift')
	seen = await state()
	check('the command line opens on the colon', seen.mode === 'COMMAND' && seen.line === ':', `${seen.mode} / ${seen.line}`)
	await tab.keyboard.type('new')
	await tab.keyboard.press('Enter')
	seen = await state()
	check('a command with no catalogue row presses the control that advertises its key',
		seen.clicks.includes('newSession'), JSON.stringify(seen.clicks))

	// A command that owns no control at all goes to the shell's own registry.
	await tab.keyboard.down('Shift')
	await tab.keyboard.press('Semicolon')
	await tab.keyboard.up('Shift')
	await tab.keyboard.type('rename')
	await tab.keyboard.press('Enter')
	const invoked = await tab.evaluate(() => window.__invoked)
	check('a command the shell owns goes to the shell own registry',
		invoked.length === 1 && invoked[0].id === 'session.rename', JSON.stringify(invoked.map(entry => entry.id)))
	// The composer still holds the caret, so the shell's own input owner for this
	// document is `editable`, and that is what the registry has to be told.
	check('it carries the input owner the shell would resolve',
		invoked[0]?.context?.region === 'editable' && invoked[0]?.context?.modal === null, JSON.stringify(invoked[0]?.context ?? null))

	// With nothing focused it is an ordinary page keypress, which is what most of
	// these commands are registered for.
	await tab.evaluate(() => document.activeElement.blur())
	await tab.keyboard.down('Shift')
	await tab.keyboard.press('Semicolon')
	await tab.keyboard.up('Shift')
	await tab.keyboard.type('rename')
	await tab.keyboard.press('Enter')
	const second = await tab.evaluate(() => window.__invoked.at(-1))
	check('and it follows the focus', second?.context?.region === 'page', JSON.stringify(second?.context ?? null))

	// The composer dock is a list slot the bundle occupies. The fixture plays the
	// shell: it renders the occupant's box into a dock row, hands it the ref
	// React would, and runs the effect — in a real browser, against the real
	// stylesheet, so what is read back is the cascade the app computes.
	const dock = await tab.evaluate(() => {
		const claim = window.__claims.find(entry => entry.key === 'conversation.composer.dock')
		const status = document.querySelector('.dsh-purifier-vim-status')
		// A computed style object is live, so every read is a snapshot taken
		// before the next move rather than a handle kept across it.
		const read = (node) => {
			const style = getComputedStyle(node)
			return { position: style.position, radius: style.borderRadius, background: style.backgroundColor, border: style.borderTopWidth }
		}
		const parked = read(status)
		const tree = claim.occupant({})
		const node = document.createElement(tree.type)
		node.className = tree.props.className
		document.querySelector('[data-composer-dock]').appendChild(node)
		tree.props.ref.current = node
		const drop = window.__effects.at(-1)()
		const moved = { parent: status.parentElement === node, parked, docked: read(status) }
		drop()
		const back = read(status)
		return {
			...moved,
			className: tree.props.className,
			help: getComputedStyle(document.querySelector('.dsh-purifier-vim-help')).display,
			back,
			backParent: String(status.parentElement?.className ?? ''),
		}
	})
	check('the dock renders the seat the bundle registers', dock.className === 'dsh-purifier-vim-seat', String(dock.className))
	check('the parked status line is quiet text, not a bubble',
		dock.parked.position === 'absolute' && dock.parked.background === 'rgba(0, 0, 0, 0)' && dock.parked.border === '0px' && dock.parked.radius === '0px',
		JSON.stringify(dock.parked))
	check('the status line moves into the dock', dock.parent === true)
	check('the docked line takes the dock row\'s pill, and no surface of its own',
		dock.docked.position === 'static' && dock.docked.radius === '999px' && dock.docked.background === 'rgba(0, 0, 0, 0)',
		JSON.stringify(dock.docked))
	check('the help panel paints nothing until it is opened', dock.help === 'none', String(dock.help))
	check('losing the dock returns the line to the overlay',
		dock.back.position === 'absolute' && dock.backParent.includes('dsh-purifier-vim'), `${dock.back.position} / ${dock.backParent}`)

	// The brand row, in the same way: the shell's two cells, the mark this bundle
	// registers into the second one, and a third cell wearing the same class with
	// nothing in it. Only a real browser answers what the cascade then does — the
	// `:has()` that scopes the wordmark's rule, the box the 20px mark takes, and
	// the accent the fill resolves through.
	const brand = await tab.evaluate(() => {
		const SVG = 'http://www.w3.org/2000/svg'
		const build = (tree) => {
			if (tree === null || typeof tree !== 'object') return null
			const node = document.createElementNS(SVG, tree.type)
			for (const [key, value] of Object.entries(tree.props ?? {})) {
				if (key === 'children' || key === 'ref' || key === 'key') continue
				node.setAttribute(key === 'className' ? 'class' : key, String(value))
			}
			for (const child of [].concat(tree.props?.children ?? [])) {
				const built = build(child)
				if (built !== null) node.appendChild(built)
			}
			if (tree.props?.ref !== undefined) tree.props.ref.current = node
			return node
		}
		const occupant = (key) => window.__claims.find(claim => claim.key === key).occupant
		const mark = document.querySelector('[data-slot="mark"]')
		const name = document.querySelector('[data-slot="name"]')
		mark.appendChild(build(occupant('sidebar.brand.mark')({ size: 24 })))
		name.appendChild(build(occupant('sidebar.brand.name')({})))
		const logo = name.querySelector('.dsh-purifier-logo')
		const circle = logo.querySelector('circle')
		const box = logo.getBoundingClientRect()
		return {
			taken: getComputedStyle(name).display,
			untaken: getComputedStyle(document.querySelector('[data-role="untaken"]')).display,
			size: `${box.width}x${box.height}`,
			viewBox: logo.getAttribute('viewBox'),
			hidden: logo.getAttribute('aria-hidden'),
			circles: logo.querySelectorAll('circle').length,
			fill: getComputedStyle(circle).fill,
			opacity: circle.getAttribute('opacity'),
			pointer: getComputedStyle(logo).pointerEvents,
			bot: mark.querySelector('.dsh-purifier-bot') !== null,
		}
	})
	check('the bot still takes the mark\'s cell', brand.bot === true)
	check('the mark\'s cell keeps its box, because the mark has taken it', brand.taken !== 'none', String(brand.taken))
	check('a wordmark cell the mark has not taken is dropped', brand.untaken === 'none', String(brand.untaken))
	check('the mark lays out in the row\'s own box', brand.size === '20x20' && brand.viewBox === '0 0 64 64', `${brand.size} in ${brand.viewBox}`)
	check('the mark draws the culled lattice', brand.circles > 30 && brand.circles < 48, `${brand.circles} particles`)
	check('the fill resolves to the accent, and it is decoration',
		brand.fill === 'rgb(65, 118, 230)' && brand.pointer === 'none' && brand.hidden === 'true' && brand.opacity !== null,
		`${brand.fill} / ${brand.pointer}`)

	await tab.evaluate(() => window.__remount())
	seen = await state()
	check('a remount leaves one overlay, not two', seen.overlays === 1, String(seen.overlays))
	check('the page logged no errors', errors.length === 0, errors.slice(0, 3).join(' | '))
} finally {
	await browser.close()
	if (!keep) fs.rmSync(page, { force: true })
}

console.log(lines.join('\n'))
console.log(`\n${lines.length - failures.length} of ${lines.length} browser checks passed`)
if (failures.length > 0) {
	console.error(failures.map(label => `  ${label}`).join('\n'))
	process.exit(1)
}
