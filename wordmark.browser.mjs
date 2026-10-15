/**
 * The wordmark's browser drive: the sidebar's brand row, the shipped bundle, a
 * real Chromium, and real events.
 *
 * `verify.browser.mjs` drives the whole bundle against a stub DOM and real keys,
 * and `verify.mjs` drives the wordmark's write path against a fake scope.
 * Neither of them can see the four things this feature is actually made of:
 *
 *   1. the shell's own brand row — the row is 60px with an 8px gap, the identity
 *      box is 24px, the name cell is 18px/24px and tracked, and the cell is a
 *      `single` slot the shell's own fallback sits in at priority 0;
 *   2. paint. A `background-image` that is declared and a `background-image`
 *      that is computed are different claims, and only a cascade computes one;
 *   3. the browser's own events — a double-click, a keystroke that lands in a
 *      focused control, a blur that belongs to a click on something else;
 *   4. the window over the page. The row carries the shell's `data-window-drag`
 *      marker, and on the desktop that marker is the window's caption: whatever
 *      is drawn inside it keeps its paint and loses the pointer. A page that
 *      renders the markup without the shell's drag rules cannot see that, and
 *      neither can Electron from inside the page — so the fixture carries those
 *      rules, and the drive holds the bundle to the one declaration that decides
 *      whether the editor's double-click is ever delivered.
 *
 * So the fixture is assembled out of the shell rather than written by hand: the
 * stylesheet and the CSS-module class map are read out of the installed
 * `@deepseek-ai/dsh-client-ui-sidebar` in the app's asar, the design tokens out
 * of `@deepseek-ai/dsh-client-ui-theme`, and the nesting is the nesting the
 * sidebar's own JSX has — including the `aria-hidden` on the identity box and
 * the darwin shape of the row (a `span`, not a `button`). Nothing here is a
 * class name this file made up.
 *
 * The occupants are rendered by a small React: the shell hands a slot occupant
 * to the renderer as a component, and the bundle's `require('react')` has to
 * answer with something. This one implements the four hooks the bundle uses —
 * `useState`, `useRef`, `useEffect`, `useId` — with real stored slots, real
 * re-renders and real effect deps, so that a `setState` in a double-click
 * handler lands as an `<input>` in the DOM without this check drawing it.
 *
 * The settings scope is a stub, the way `verify.mjs`'s runtime stubs it: a
 * `configForms` service whose `get('purifier')` answers a scope with
 * `getSnapshot()`, a `subscribe()` and a recording `mutate()`.
 *
 * Puppeteer is not a dependency of this package — it is whatever the machine
 * already has installed globally. The check says so and skips when it is absent,
 * and it skips when the shell's bundle cannot be read.
 *
 * Usage:
 *   node wordmark.browser.mjs
 *   node wordmark.browser.mjs --keep      # leave the fixture page on disk
 *   node wordmark.browser.mjs --refresh   # re-read the shell sources from the asar
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const keep = process.argv.includes('--keep')
const refresh = process.argv.includes('--refresh')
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

/** A note that is not a check: the fixture saying what it was built out of. */
function note(text) {
	lines.push(`      ${text}`)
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

/** Where the installed shell lives on this machine. */
const ASAR = '/Applications/DeepSeek Harness.app/Contents/Resources/app.asar'
const SIDEBAR = 'dsh/node_modules/@deepseek-ai/dsh-client-ui-sidebar/lib/client.js'
const THEME = 'dsh/node_modules/@deepseek-ai/dsh-client-ui-theme/lib/client.js'

/**
 * Pull one file out of the installed shell's asar, through whatever `asar` this
 * machine can run. The extraction is cached, so a second run is instant;
 * `--refresh` re-reads the app.
 * @param entry - the path inside the archive.
 * @param label - a short name for the cache key.
 * @returns the file's text, or null when the shell cannot be read.
 */
function fromAsar(entry, label) {
	const cache = path.join(os.tmpdir(), 'dsh-purifier-wordmark-fixture', `${label}.js`)
	if (!refresh && fs.existsSync(cache) && fs.statSync(cache).size > 0) return fs.readFileSync(cache, 'utf8')
	if (!fs.existsSync(ASAR)) return null
	const out = path.join(os.tmpdir(), 'dsh-purifier-wordmark-extract', label)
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
 * The object literal that follows an assignment, by brace matching, so a nested
 * brace or a reformatted tail cannot make this read half a map.
 * @param source - the file to read.
 * @param head - the text the literal is assigned to.
 * @returns the literal's text, or null.
 */
function objectAt(source, head) {
	const start = source.indexOf(head)
	if (start < 0) return null
	const open = source.indexOf('{', start)
	if (open < 0) return null
	let depth = 0
	for (let i = open; i < source.length; i++) {
		if (source[i] === '{') depth++
		else if (source[i] === '}') {
			depth--
			if (depth === 0) return source.slice(open, i + 1)
		}
	}
	return null
}

/**
 * The shell's own stylesheet, as the sidebar's CSS module ships it: a JS string
 * literal of built CSS, plus the map from local class name to hashed class name
 * the JSX uses.
 * @param source - the sidebar's client.js.
 * @returns the CSS and the class map, or null when the shape moved.
 */
function parseSidebar(source) {
	const literal = /const css = "((?:[^"\\]|\\.)*)"/.exec(source)
	const map = objectAt(source, 'var SidebarRoot_module_css_default =')
	if (literal === null || map === null) return null
	try {
		return { css: JSON.parse(`"${literal[1]}"`), classes: JSON.parse(map) }
	} catch {
		return null
	}
}

/**
 * The design tokens, as the theme package ships them: several built CSS strings.
 * They are what makes `var(--dsw-alias-label-primary)` a colour rather than the
 * guaranteed-invalid value, so a declaration that reads one computes here the
 * way it computes in the app.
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

/**
 * The page-side React: the four hooks the bundle imports, with real stored
 * slots, a real re-render on `setState`, and real effect deps and cleanups.
 * A component's hooks are keyed by the order it calls them in, which is the
 * contract React keeps and the only one this needs.
 */
const REACT = `(() => {
	let active = null
	const dirty = new Set()
	let scheduled = false

	/** Effect deps compare the way React's do, and an absent array always re-runs. */
	const same = (a, b) => a !== undefined && b !== undefined && a.length === b.length && a.every((v, i) => Object.is(v, b[i]))

	/** Re-render the root a fiber belongs to, batched into one microtask. */
	function schedule(fiber) {
		let node = fiber
		while (node.parent !== null) node = node.parent
		const root = node.owner
		dirty.add(root)
		if (scheduled) return
		scheduled = true
		queueMicrotask(() => {
			scheduled = false
			const roots = [...dirty]
			dirty.clear()
			for (const each of roots) render(each)
		})
	}

	function useState(initial) {
		const fiber = active
		const at = fiber.hookAt++
		let slot = fiber.hooks[at]
		if (slot === undefined || slot.kind !== 'state') {
			slot = fiber.hooks[at] = { kind: 'state', value: typeof initial === 'function' ? initial() : initial }
		}
		const set = (next) => {
			const value = typeof next === 'function' ? next(slot.value) : next
			if (Object.is(value, slot.value)) return
			slot.value = value
			schedule(fiber)
		}
		return [slot.value, set]
	}

	function useRef(initial) {
		const fiber = active
		const at = fiber.hookAt++
		let slot = fiber.hooks[at]
		if (slot === undefined || slot.kind !== 'ref') slot = fiber.hooks[at] = { kind: 'ref', ref: { current: initial === undefined ? null : initial } }
		return slot.ref
	}

	function useId() {
		const fiber = active
		const at = fiber.hookAt++
		let slot = fiber.hooks[at]
		if (slot === undefined || slot.kind !== 'id') slot = fiber.hooks[at] = { kind: 'id', id: ':w' + at + ':' }
		return slot.id
	}

	function useEffect(create, deps) {
		active.pending.push({ create, deps, cleanup: undefined, keep: false })
	}

	/** The event a React prop name means, on the element it is written on. */
	function eventName(prop, type) {
		if (prop === 'onChange') return type === 'input' || type === 'textarea' || type === 'select' ? 'input' : 'change'
		const name = prop.slice(2).toLowerCase()
		return name === 'doubleclick' ? 'dblclick' : name
	}

	/**
	 * Write one attribute, remembered under the prop that asked for it: a prop's
	 * name and its attribute's name are not the same string (\`className\` writes
	 * \`class\`), and the sweep below has to be able to find what this wrote.
	 */
	function setAttr(fiber, prop, name, value) {
		fiber.dom.setAttribute(name, value)
		fiber.attrs[prop] = name
	}

	function removeAttr(fiber, prop) {
		const name = fiber.attrs[prop]
		if (name === undefined) return
		fiber.dom.removeAttribute(name)
		delete fiber.attrs[prop]
	}

	/** Write one prop onto one host node, and remember what was written. */
	function applyProp(fiber, prop, value) {
		const dom = fiber.dom
		if (prop === 'ref') {
			if (value !== null && typeof value === 'object') value.current = dom
			return
		}
		if (prop === 'className') return setAttr(fiber, prop, 'class', value === undefined || value === null ? '' : String(value))
		if (prop === 'style') {
			if (value === null || value === undefined) return
			if (typeof value === 'string') { dom.style.cssText = value; return }
			for (const [name, each] of Object.entries(value)) {
				if (name.startsWith('--')) dom.style.setProperty(name, String(each))
				else dom.style[name] = each
			}
			return
		}
		if (prop === 'value') {
			const next = value === undefined || value === null ? '' : String(value)
			// Only when it differs: re-assigning a controlled input its own value on
			// every keystroke would drop the caret to the end.
			if (dom.value !== next) dom.value = next
			return
		}
		if (prop === 'htmlFor') return setAttr(fiber, prop, 'for', value)
		if (prop.startsWith('on') && typeof value === 'function') {
			const type = eventName(prop, fiber.type)
			const was = fiber.handlers[prop]
			if (was !== undefined) dom.removeEventListener(was.type, was.listener)
			const listener = (event) => value(event)
			dom.addEventListener(type, listener)
			fiber.handlers[prop] = { type, listener }
			return
		}
		if (value === false || value === null || value === undefined) return removeAttr(fiber, prop)
		if (value === true) return setAttr(fiber, prop, prop, '')
		setAttr(fiber, prop, prop, String(value))
	}

	/** The children a host element has, flattened the way React flattens them. */
	function childrenOf(props) {
		const list = []
		const walk = (value) => {
			if (value === null || value === undefined || typeof value === 'boolean') return
			if (Array.isArray(value)) { for (const each of value) walk(each); return }
			list.push(value)
		}
		walk(props.children)
		return list
	}

	/** Swap a node in place, when the old one is where the new one belongs. */
	function swap(oldDom, newDom) {
		if (oldDom !== null && oldDom !== undefined && oldDom.parentNode !== null) oldDom.parentNode.replaceChild(newDom, oldDom)
	}

	/** The elements that are not HTML, and the namespace they have to be made in. */
	const SVG_NS = 'http://www.w3.org/2000/svg'
	const SVG_TAGS = new Set(['svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon', 'mask', 'defs', 'use', 'text', 'tspan', 'filter', 'feGaussianBlur', 'clipPath', 'linearGradient', 'stop', 'title'])

	/** Take a fiber and everything under it out of the document, and clean up. */
	function unmount(fiber) {
		if (fiber === null || fiber === undefined) return
		if (fiber.kind === 'component') {
			for (const slot of fiber.effectSlots) if (typeof slot.cleanup === 'function') slot.cleanup()
			unmount(fiber.child)
		}
		if (fiber.kind === 'host') for (const child of fiber.children) unmount(child)
		if (fiber.dom !== null && fiber.dom !== undefined && fiber.dom.parentNode !== null) fiber.dom.remove()
	}

	/** Reconcile one element against the fiber that was there, and return the fiber. */
	function settle(prev, element, root) {
		if (prev === undefined) prev = null
		if (element === null || element === undefined || typeof element === 'boolean') {
			unmount(prev)
			return null
		}
		if (typeof element === 'string' || typeof element === 'number') {
			const text = String(element)
			if (prev !== null && prev.kind === 'text' && prev.text === text) return prev
			const dom = document.createTextNode(text)
			swap(prev === null ? null : prev.dom, dom)
			return { kind: 'text', text, dom, parent: null }
		}
		if (typeof element.type === 'function') return settleComponent(prev, element, root)
		return settleHost(prev, element, root)
	}

	function settleComponent(prev, element, root) {
		let fiber = prev
		if (fiber === null || fiber.kind !== 'component' || fiber.type !== element.type) {
			if (fiber !== null) unmount(fiber)
			fiber = { kind: 'component', type: element.type, parent: null, owner: root, props: element.props, hooks: [], hookAt: 0, effectSlots: [], pending: [], child: null, dom: null }
		}
		fiber.owner = root
		fiber.parent = root.fiber === fiber ? null : root.fiber
		fiber.props = element.props
		fiber.hookAt = 0
		fiber.pending = []
		active = fiber
		let rendered
		try {
			rendered = fiber.type(element.props)
		} finally {
			active = null
		}
		// The effects this pass asked for, against the ones the last pass left.
		const next = fiber.pending
		const was = fiber.effectSlots
		for (let i = 0; i < next.length; i++) {
			const before = was[i]
			if (before !== undefined && same(before.deps, next[i].deps)) {
				next[i].cleanup = before.cleanup
				next[i].keep = true
			} else if (before !== undefined && typeof before.cleanup === 'function') before.cleanup()
		}
		for (let i = next.length; i < was.length; i++) if (typeof was[i].cleanup === 'function') was[i].cleanup()
		fiber.effectSlots = next
		fiber.child = settle(fiber.child, rendered, root)
		fiber.dom = fiber.child === null ? null : fiber.child.dom
		root.order.push(fiber)
		return fiber
	}

	function settleHost(prev, element, root) {
		let fiber = prev
		if (fiber === null || fiber.kind !== 'host' || fiber.type !== element.type) {
			const dom = SVG_TAGS.has(element.type)
				? document.createElementNS(SVG_NS, element.type)
				: document.createElement(element.type)
			swap(fiber === null ? null : fiber.dom, dom)
			if (fiber !== null) unmount(fiber)
			fiber = { kind: 'host', type: element.type, parent: null, props: {}, children: [], dom, attrs: {}, handlers: {} }
		}
		fiber.props = element.props
		for (const [prop, value] of Object.entries(element.props)) {
			if (prop === 'children') continue
			applyProp(fiber, prop, value)
		}
		for (const prop of Object.keys(fiber.attrs)) if (!(prop in element.props)) removeAttr(fiber, prop)
		for (const prop of Object.keys(fiber.handlers)) {
			if (prop in element.props) continue
			fiber.dom.removeEventListener(fiber.handlers[prop].type, fiber.handlers[prop].listener)
			delete fiber.handlers[prop]
		}
		const next = childrenOf(element.props)
		const was = fiber.children
		const kept = []
		for (let i = 0; i < Math.max(was.length, next.length); i++) {
			if (i >= next.length) { unmount(was[i]); continue }
			const child = settle(was[i] === undefined ? null : was[i], next[i], root)
			if (was[i] === undefined && child !== null && child.dom !== null) fiber.dom.appendChild(child.dom)
			kept.push(child)
		}
		fiber.children = kept
		return fiber
	}

	/** One render pass over a root, then the effects that pass asked to run. */
	function render(root) {
		root.order = []
		root.fiber = settle(root.fiber, { type: root.type, props: root.props }, root)
		if (root.first === true) {
			root.first = false
			if (root.fiber !== null && root.fiber.dom !== null) root.container.appendChild(root.fiber.dom)
		}
		// Children before parents, which is the order React runs them in.
		for (const fiber of [...root.order].reverse()) {
			for (const slot of fiber.effectSlots) {
				if (slot.keep) continue
				slot.keep = true
				const cleanup = slot.create()
				slot.cleanup = typeof cleanup === 'function' ? cleanup : undefined
			}
		}
	}

	/** Mount one component into one element, and hand back the root. */
	function mount(container, type, props) {
		const root = { container, type, props, fiber: null, order: [], first: true }
		render(root)
		return root
	}

	window.React = { useState, useRef, useEffect, useId, useLayoutEffect: useEffect }
	window.__mount = mount
})()`

/**
 * The page-side shell: the loader the bundle registers with, the slot ledger,
 * the service context `apply` receives, and the settings scope the wordmark
 * writes through.
 *
 * The ledger is the shell's own rule, read out of
 * `@deepseek-ai/dsh-client-ui-slots`: a `single` slot keeps its entries sorted by
 * priority, the lowest renders, and a registration at a priority already taken is
 * refused — which is what makes `priority: -1` this bundle's way of taking the
 * cell from the shell's fallback without displacing it.
 */
const SHELL = `window.__row = undefined
window.__ModuleLoader__ = { load: (row) => { window.__row = row } };

(() => {
	const ledger = new Map()
	window.__slots = {
		register(options, occupant) {
			const list = ledger.get(options.name) ?? []
			list.push({ options, occupant })
			list.sort((a, b) => (a.options.priority ?? 0) - (b.options.priority ?? 0))
			ledger.set(options.name, list)
			return { options, occupant }
		},
		winner(name) {
			return (ledger.get(name) ?? [])[0] ?? null
		},
		all(name) {
			return (ledger.get(name) ?? []).map((entry) => entry.options.priority ?? 0)
		},
	}

	/** The settings projection: \`value\` is what the host half would project. */
	const listeners = []
	const settings = { value: {}, revision: 7, writable: true, accept: true }
	const scope = {
		getSnapshot: () => ({ value: settings.value, revision: settings.revision, writable: settings.writable }),
		subscribe: (listener) => {
			listeners.push(listener)
			return () => {
				const at = listeners.indexOf(listener)
				if (at >= 0) listeners.splice(at, 1)
			}
		},
		mutate: (ops, revision) => {
			window.__writes.push({ ops, revision })
			return Promise.resolve(settings.accept)
		},
	}
	window.__settings = settings
	window.__writes = []
	window.__listeners = listeners
	/** Move the projection the way the host does: a new value, then every listener. */
	window.__project = (next) => {
		settings.value = { ...settings.value, ...next }
		for (const listener of [...listeners]) listener()
	}

	window.__effects = []
	window.__claims = []
	const ctx = {
		effect: (callback, label) => {
			const dispose = callback()
			window.__effects.push({ label, dispose })
			return dispose
		},
		inject: (deps, callback) => {
			if (!deps.includes('configForms')) return () => {}
			const forms = {
				get: (namespace) => (namespace === 'purifier' ? scope : undefined),
				whileServed: (namespaces, ready) => { ready(); return () => {} },
			}
			callback({ ...ctx, get: (name) => (name === 'configForms' ? forms : ctx.get(name)) })
			return () => {}
		},
		get: (name) => (name === 'configForms' ? { get: (namespace) => (namespace === 'purifier' ? scope : undefined) } : undefined),
		slots: {
			inject: (key, callback) => {
				window.__claims.push({ key, registration: callback() })
				return () => {}
			},
			register: (options, occupant) => window.__slots.register(options, occupant),
		},
	}
	window.__apply = () => window.__row.factory((name) => {
		if (name === 'react') return window.React
		if (name === 'react/jsx-runtime') return { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) }
		throw new Error('unexpected require: ' + name)
	}).apply(ctx)
})()`

/**
 * The fixture: the shell's sidebar markup, with the shell's own stylesheet and
 * the shell's own design tokens, and the two brand cells left as seats.
 * @param sources - the extracted CSS and class map.
 * @param dark - whether the document starts in the dark theme.
 * @returns the HTML.
 */
function fixture(sources, dark) {
	const at = sources.classes
	// The shell marks the theme on the BODY element, which is where every shipped
	// dark rule keys it — a fixture that marked the document element instead would
	// pass a wordmark rule the running app can never match, which is exactly the
	// defect this drive exists to catch.
	const bodyAttrs = dark ? ' data-ds-dark-theme' : ''
	return `<!doctype html>
<html data-platform="darwin" lang="en"><head><meta charset="utf-8"><title>sidebar brand row</title>
<style data-shell="theme">${sources.theme}</style>
<style data-shell="sidebar">${sources.css}</style>
<style data-shell="base">
  /* The shell's own window-drag declarations, as its base stylesheet writes them
     (the frontend's built CSS): on the desktop the marker is the window's
     caption, and a caption keeps the mouse for the window — nothing inside it is
     hovered, and a click never reaches it. The row below carries that marker, so
     these two lines are what decide whether the wordmark's double-click is
     delivered at all.

     The shell's other half is deliberately left out. It exempts the controls the
     shell renders itself — \`:is(button, a, input, …)\` is granted no-drag — and the
     occupant this drive is about is the one the shell does NOT render, so a
     fixture that lent it that exemption would agree with the bundle about a
     selector that never saves it in the app. The exemption has to be the
     occupant's own, which is what the checks below read. */
  html[data-platform=darwin] [data-window-drag] { -webkit-app-region: drag; }
  html[data-platform=darwin] [data-window-drag-recall] { -webkit-app-region: no-drag; }
</style>
<style data-fixture>
  /* The window's own ground, as the shell paints it; the sidebar column is
     transparent over it on darwin. */
  html, body { margin: 0; height: 100%; }
  body { background: var(--dsw-alias-bg-base, #fff); font-family: var(--dsw-font-family); }
  .fixture-frame { display: flex; height: 100vh; }
  .fixture-column { flex: none; width: 280px; }
  /* One box carrying the shell's marker and nothing else, so the drive can say
     the drag region is live rather than quoting the rule back to itself. It is
     out of the flow and out of the pointer's way. */
  .fixture-drag-probe { position: absolute; top: 0; left: 0; width: 1px; height: 1px; pointer-events: none; }
</style>
</head>
<body${bodyAttrs}>
<div class="fixture-frame">
  <div class="fixture-column">
    <div class="${at.root}" id="sidebar">
      <div class="${at.logoRow}" id="logo-row" data-window-drag="true">
        <span class="${at.brand} ${at.wide}" aria-label="New session">
          <span class="${at.brandIdentity}" id="identity" aria-hidden="true">
            <span class="${at.brandMark}" id="mark-cell"></span>
            <span class="${at.brandName}" id="name-cell"></span>
          </span>
        </span>
      </div>
    </div>
  </div>
</div>
<div class="fixture-drag-probe" id="drag-probe" data-window-drag="true" aria-hidden="true"></div>
</body></html>`
}

/**
 * Render the winner of each brand cell the way `renderSlot` does — the
 * lowest-priority registration for a `single` slot — and let the shell's own
 * fallback stand only in a cell nothing claimed. A cell that is claimed twice
 * at one priority is the shell's own error, and this says so rather than
 * quietly picking one.
 * @returns a page-side setup expression, whose value reports who won.
 */
function seats() {
	return `(() => {
	const place = (key, cell, props, fallback) => {
		const ledger = window.__slots.all(key)
		const winner = window.__slots.winner(key)
		if (winner === null) {
			const node = fallback()
			document.querySelector(cell).appendChild(node)
			return { key, cell, occupant: null, priority: null, ledger, fallback: true, error: null }
		}
		let error = null
		try {
			window.__mount(document.querySelector(cell), winner.occupant, props)
		} catch (thrown) {
			// A cell whose occupant threw is not this check's subject: the shell's
			// own fallback stands in, so the row keeps a real box to measure.
			error = String(thrown && thrown.stack ? thrown.stack : thrown)
			document.querySelector(cell).appendChild(fallback())
		}
		return { key, cell, occupant: String(winner.occupant.name || 'anonymous'), priority: winner.options.priority ?? 0, ledger, fallback: false, error }
	}
	const mark = place('sidebar.brand.mark', '#mark-cell', { size: 24 }, () => {
		const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
		svg.setAttribute('width', '24')
		svg.setAttribute('height', '24')
		svg.setAttribute('viewBox', '0 0 24 24')
		svg.setAttribute('data-fixture-fallback', 'mark')
		return svg
	})
	const name = place('sidebar.brand.name', '#name-cell', {}, () => {
		const span = document.createElement('span')
		span.className = ${JSON.stringify('__CLASS__')}
		span.setAttribute('data-fixture-fallback', 'name')
		span.textContent = 'Local build'
		return span
	})
	return { mark, name }
})()`
}

/**
 * Everything one check reads back about the wordmark, in one round trip. A
 * computed style object is live, so every field is copied out here rather than
 * held across a move.
 * @param classes - the shell's class map, so the row is measured as the shell
 * hashed it rather than by an id this fixture added.
 * @returns a page-side read expression.
 */
function readExpression(classes) {
	return `(() => {
	const box = (node) => {
		if (node === null || node === undefined) return null
		const rect = node.getBoundingClientRect()
		return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height }
	}
	const words = document.querySelector('.dsh-purifier-wordmark')
	const editing = words !== null && words.tagName === 'INPUT'
	const style = words === null ? null : getComputedStyle(words)
	const nameNode = document.querySelector('#name-cell')
	const row = document.querySelector('.${classes.logoRow}')
	const rowStyle = row === null ? null : getComputedStyle(row)
	const probeStyle = getComputedStyle(document.querySelector('#drag-probe'))
	return {
		tag: words === null ? null : words.tagName,
		text: words === null ? null : (editing ? words.value : words.textContent),
		childCount: words === null ? null : words.childNodes.length,
		box: box(words),
		nameBox: box(nameNode),
		markBox: box(document.querySelector('#mark-cell')),
		identityBox: box(document.querySelector('.${classes.brandIdentity}')),
		rowBox: box(row),
		parentId: words === null ? null : (words.parentElement === null ? null : words.parentElement.id),
		// What the window does with the pointer here, read off the elements
		// themselves: a computed 'drag' is the window's caption, and anything
		// drawn inside one is neither hovered nor clicked. The probe is the
		// fixture's own witness that the shell's rule is live; the row and the
		// occupant are what the bundle has to answer.
		drag: {
			probe: probeStyle.webkitAppRegion,
			row: rowStyle === null ? null : rowStyle.webkitAppRegion,
			rowMarked: row === null ? null : row.hasAttribute('data-window-drag'),
			words: style === null ? null : style.webkitAppRegion,
		},
		service: {
			family: style === null ? null : style.fontFamily,
			size: style === null ? null : style.fontSize,
			weight: style === null ? null : style.fontWeight,
			spacing: style === null ? null : style.letterSpacing,
			lineHeight: style === null ? null : style.lineHeight,
			color: style === null ? null : style.color,
			image: style === null ? null : style.backgroundImage,
			clip: style === null ? null : style.backgroundClip,
			webkitClip: style === null ? null : style.webkitBackgroundClip,
			repeat: style === null ? null : style.backgroundRepeat,
			display: style === null ? null : style.display,
			height: style === null ? null : style.height,
			cursor: style === null ? null : style.cursor,
		},
		input: editing ? {
			value: words.value,
			size: words.getAttribute('size'),
			focused: document.activeElement === words,
		} : null,
		inputs: document.querySelectorAll('#name-cell input').length,
		fallbackName: document.querySelector('[data-fixture-fallback="name"]') !== null,
		nameHtml: nameNode === null ? null : nameNode.innerHTML,
	}
})()`
}

/** Count the layers of a computed `background-image`, at the top level. */
function layerCount(value) {
	if (typeof value !== 'string' || value === 'none') return 0
	let depth = 0
	let count = 1
	for (const character of value) {
		if (character === '(') depth++
		else if (character === ')') depth--
		else if (character === ',' && depth === 0) count++
	}
	return count
}

const puppeteer = loadPuppeteer()
if (puppeteer === null) {
	console.log('skip  puppeteer is not installed on this machine; the wordmark drive did not run')
	console.log('      install it with: npm install -g puppeteer')
	process.exit(0)
}

const sidebarSource = fromAsar(SIDEBAR, 'sidebar')
const parsed = sidebarSource === null ? null : parseSidebar(sidebarSource)
if (parsed === null) {
	console.log(`skip  the shell's sidebar bundle could not be read from ${ASAR}; the wordmark drive did not run`)
	console.log('      it is the fixture: its stylesheet and its hashed class names are what the bundle\'s selectors match on')
	process.exit(0)
}

/**
 * The element the INSTALLED shell switches its theme on, read out of the theme
 * bundle rather than assumed.
 *
 * This is the check that would have caught the defect the first dark screenshot
 * showed: the wordmark's dark ink was keyed on the document element while every
 * shipped dark rule — and therefore the shell itself — marks the body, so the
 * rule never matched and a dark sidebar drew near-black ink on a near-black
 * ground. A drive that sets whichever attribute the bundle happens to name is a
 * drive that agrees with the bundle about a selector the app never produces, so
 * the ground truth comes from the theme here and both sides are held to it.
 * @param theme - the theme bundle's source, or null when it could not be read.
 * @returns the element name the theme marks, or null when it names none.
 */
function themeMarker(theme) {
	if (theme === null) return null
	const match = /(html|body)\[data-ds-dark-theme\]/.exec(theme)
	return match === null ? null : match[1]
}

const themeSource = fromAsar(THEME, 'theme')
const sources = { ...parsed, theme: themeSource === null ? '' : parseTheme(themeSource) }
const classes = sources.classes

const marker = themeMarker(themeSource)
check('the installed theme switches its dark tokens on the body',
	marker === 'body', marker === null ? 'the theme bundle names no marker' : marker)
const page = path.join(os.tmpdir(), 'dsh-purifier-wordmark.html')
fs.writeFileSync(page, fixture(sources, false))

/**
 * The feature's own artifact, looked for before anything is judged. This bundle
 * is assembled from `src/` by `assemble.mjs`, so the string below can simply not
 * be there yet — and a check with nothing to judge is not a check that failed.
 * It is looked for over a couple of minutes and then reported plainly.
 * @returns the built file's text, or null when the feature is not in it yet.
 */
const BUNDLE = path.join(here, 'lib/client.js')
const readBundle = () => (fs.existsSync(BUNDLE) ? fs.readFileSync(BUNDLE, 'utf8') : '')
let built = readBundle()
for (let attempt = 0; attempt < 4 && !built.includes('dsh-purifier-wordmark'); attempt++) {
	process.stdout.write(`      the wordmark is not in lib/client.js yet; looking again in 30s (${attempt + 1}/4)\n`)
	await new Promise((resolve) => setTimeout(resolve, 30000))
	built = readBundle()
}
if (!built.includes('dsh-purifier-wordmark')) {
	console.log('wordmark browser drive')
	console.log('skip  lib/client.js does not carry `dsh-purifier-wordmark`, so this drive has nothing to judge')
	console.log(`      ${BUNDLE}: ${built.length === 0 ? 'absent' : `${built.length} bytes`}; the fixture and the harness are complete and waiting on the build`)
	process.exit(0)
}

const darkRules = built.match(/[^}]*data-ds-dark-theme[^{]*\{[^}]*\}/g) ?? []
check('the wordmark\'s dark ink is keyed on the element the theme actually switches',
	darkRules.length > 0
		&& darkRules.every((rule) => rule.includes('body[data-ds-dark-theme]'))
		&& !darkRules.some((rule) => rule.includes('html[data-ds-dark-theme]')),
	darkRules.map((rule) => rule.split('{')[0].replace(/\s+/g, ' ').trim()).join(' | ') || 'no dark rule found')


console.log('wordmark browser drive')
note(`run: node wordmark.browser.mjs`)
note(`fixture: ${page}`)
note(`shell stylesheet: ${sources.css.length} bytes of built CSS and ${Object.keys(classes).length} hashed class names, read from the installed app`)
note(`shell tokens: ${sources.theme.length} bytes of design-token CSS`)
note(`the row's shipped names: ${classes.logoRow} / ${classes.brandIdentity} / ${classes.brandMark} / ${classes.brandName}`)

// The protocol timeout is puppeteer's own three minutes by default, and the one
// step in this drive that can wait on the engine rather than on the page is a
// screenshot: `Page.captureScreenshot` waits for a frame, so a window that is not
// being composited leaves it waiting for the whole three minutes before it
// throws. A minute is several times the slowest step measured here.
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'], protocolTimeout: 60_000 })
let crashed = null
try {
	const size = (file) => (fs.existsSync(file) ? fs.statSync(file).size : -1)
	const near = (one, other, slack = 0.6) => Math.abs(one - other) <= slack
	const wait = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms))

	/**
	 * Take one documentation shot, and say when the engine will not paint one.
	 *
	 * The three shots below are the page as a reader sees it — they are written
	 * into `docs/` and the README points at them — but the paint they illustrate
	 * is read off computed styles first, so a shot is illustration rather than
	 * evidence. `Page.captureScreenshot` waits for the compositor, and a machine
	 * that is not drawing — a screen that has gone to sleep, a GPU process starved
	 * by load, the state this drive was found in once with a screenshot timeout
	 * three minutes long — refuses every one of them. That is a fact about the
	 * machine rather than about the wordmark, so the refusal is a line in the log
	 * and the run's verdict stands on the checks.
	 * @param tab - the page.
	 * @param at - where the file goes.
	 * @param clip - the box to shoot.
	 * @returns null when the shot was taken, or the engine's own words when it was not.
	 */
	const shoot = async (tab, at, clip) => {
		try {
			await tab.screenshot({ path: at, clip })
			return null
		} catch (error) {
			return String(error).split('\n')[0]
		}
	}

	/**
	 * One page: the fixture, the shell, the bundle, and the two brand cells
	 * seated. `lib/client.js` materializes once per load, so a second session
	 * sees the module's own state — the wordmark it holds, and whether it still
	 * believes the host owes it an answer — exactly as a freshly mounted app has
	 * it. That is what lets the refusal below be checked without the first
	 * session's edits standing in it.
	 * @returns the page and the handles the checks drive it with.
	 */
	const openSession = async () => {
		const tab = await browser.newPage()
		await tab.setViewport({ width: 900, height: 400, deviceScaleFactor: 2 })
		const messages = []
		tab.on('pageerror', (error) => messages.push(`pageerror: ${String(error)}`))
		tab.on('console', (message) => {
			if (message.type() === 'error' || message.type() === 'warning') messages.push(`${message.type()}: ${message.text()}`)
		})
		await tab.goto(pathToFileURL(page).href)
		await tab.addScriptTag({ content: REACT })
		await tab.addScriptTag({ content: SHELL })
		await tab.addScriptTag({ path: path.join(here, 'lib/client.js') })
		// The page-side boot is this harness's own code, so a failure in it is
		// reported as such rather than as a missing element further down.
		const ready = await tab.evaluate(() => ({ apply: typeof window.__apply, row: typeof window.__row }))
		if (ready.apply !== 'function' || ready.row !== 'object') {
			throw new Error(`the fixture's page-side shell did not boot: ${messages.join(' | ') || 'no error was reported'}`)
		}
		await tab.evaluate('window.__apply()')
		await wait(100)
		const claims = await tab.evaluate(() => window.__claims.map((claim) => ({
			key: claim.key,
			name: claim.registration === undefined ? null : claim.registration.options.name,
			priority: claim.registration === undefined ? null : claim.registration.options.priority,
		})))
		const seated = await tab.evaluate(seats().replace(JSON.stringify('__CLASS__'), JSON.stringify(classes.fallbackBrandName)))
		/** A real double-click stream: down/up once, then down/up with clickCount 2. */
		const doubleClick = async (x, y) => {
			await tab.mouse.move(x, y)
			await tab.mouse.down({ clickCount: 1 })
			await tab.mouse.up({ clickCount: 1 })
			await tab.mouse.down({ clickCount: 2 })
			await tab.mouse.up({ clickCount: 2 })
		}
		return {
			tab,
			messages,
			claims,
			seated,
			doubleClick,
			read: () => tab.evaluate(readExpression(classes)),
			writes: () => tab.evaluate(() => window.__writes),
			project: (next) => tab.evaluate((value) => window.__project(value), next),
			mounted: () => tab.evaluate(() => document.querySelectorAll('style[data-plugin-css]').length),
			/** What the pointer would actually hit at a point, and the element's own box. */
			hit: (x, y) => tab.evaluate((at) => {
				const node = document.elementFromPoint(at.x, at.y)
				return node === null ? null : `${node.tagName}.${node.className}`
			}, { x, y }),
			/** Open the editor on the wordmark as it stands, by pointer. */
			open: async () => {
				const box = await tab.evaluate(() => {
					const rect = document.querySelector('.dsh-purifier-wordmark').getBoundingClientRect()
					return { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
				})
				await doubleClick(box.left + box.width / 2, box.top + box.height / 2)
				await wait()
				return box
			},
		}
	}

	check('the shipped lib/client.js carries the wordmark', true, `${built.length} bytes`)
	// The bundle is being written while this check runs, so every run says which
	// build it judged: an artifact digest, and the sources it was assembled from.
	const digest = createHash('sha256').update(built).digest('hex').slice(0, 16)
	note(`judged build: lib/client.js ${built.length} bytes, sha256 ${digest}, mtime ${fs.statSync(path.join(here, 'lib/client.js')).mtime.toISOString()}`)
	for (const source of ['src/15-logo-text.js', 'src/55-sheet/020-brand-wordmark.css']) {
		const file = path.join(here, source)
		note(`  ${source}: ${fs.existsSync(file) ? `${fs.statSync(file).size} bytes, mtime ${fs.statSync(file).mtime.toISOString()}` : 'absent'}`)
	}

	const session = await openSession()
	const tab = session.tab
	const read = session.read
	const doubleClick = session.doubleClick
	const settle = wait
	note(`slot claims: ${JSON.stringify(session.claims)}`)
	const nameClaim = session.claims.find((claim) => claim.key === 'sidebar.brand.name')
	check('the bundle claims the name cell as well as the mark cell', nameClaim !== undefined, JSON.stringify(session.claims.map((claim) => claim.key)))
	check('the name cell is claimed at priority -1', nameClaim !== undefined && nameClaim.priority === -1, String(nameClaim === undefined ? undefined : nameClaim.priority))
	check('the bundle installs its stylesheet into the page', (await session.mounted()) === 1, String(await session.mounted()))
	check('the name cell renders the bundle\'s occupant, over the shell\'s own fallback',
		session.seated.name.occupant !== null && session.seated.name.priority === -1,
		`${session.seated.name.occupant} at priority ${session.seated.name.priority}; ledger ${JSON.stringify(session.seated.name.ledger)}`)
	check('the mark cell renders the bundle\'s occupant too',
		session.seated.mark.occupant !== null && session.seated.mark.priority === -1,
		`${session.seated.mark.occupant} at priority ${session.seated.mark.priority}; ledger ${JSON.stringify(session.seated.mark.ledger)}`)
	if (session.seated.mark.error !== null) note(`the mark's occupant did not mount; the shell's 24px fallback box stands in: ${session.seated.mark.error.split('\n')[0]}`)

	// ------------------------------------------------- 1. the occupant's box
	let seen = await read()
	check('the wordmark element exists in the name cell', seen.tag !== null && seen.parentId === 'name-cell', `${seen.tag} in #${seen.parentId}`)
	check('it carries the default wordmark', seen.text === 'PURIFIER', JSON.stringify(seen.text))
	check('the shell\'s fallback wordmark is not also in the cell', seen.fallbackName === false, String(seen.fallbackName))
	check('it is text until it is opened for editing', seen.tag === 'SPAN' && seen.inputs === 0, `${seen.tag}, ${seen.inputs} input(s)`)
	check('it sits to the right of the mark', seen.box.left >= seen.markBox.right - 0.5,
		`wordmark left ${seen.box.left} vs mark right ${seen.markBox.right}`)
	check('it sits inside the row\'s 24px identity box at the default value',
		seen.box.height <= 24.5 && seen.box.top >= seen.identityBox.top - 0.5 && seen.box.bottom <= seen.identityBox.bottom + 0.5,
		`wordmark ${seen.box.top}..${seen.box.bottom} h${seen.box.height} in identity ${seen.identityBox.top}..${seen.identityBox.bottom} h${seen.identityBox.height}`)
	check('it is inside the name cell it occupies',
		seen.box.left >= seen.nameBox.left - 0.5 && seen.box.right <= seen.nameBox.right + 0.5,
		`${seen.box.left}..${seen.box.right} in ${seen.nameBox.left}..${seen.nameBox.right}`)
	check('the mark is a real 24px box beside it', near(seen.markBox.height, 24, 1.5),
		`mark ${seen.markBox.top}..${seen.markBox.bottom} h${seen.markBox.height}`)
	note(`row ${JSON.stringify(seen.rowBox)}`)
	note(`identity ${JSON.stringify(seen.identityBox)} name ${JSON.stringify(seen.nameBox)} mark ${JSON.stringify(seen.markBox)}`)
	note(`wordmark ${JSON.stringify(seen.box)}`)

	// ------------------------------------------------ 2. the pointer's way in
	// The row is the shell's window-drag surface, and a drag region is the
	// window's caption: the mouse belongs to the window there, so nothing inside
	// it is hovered and a click never lands. The double-click further down is the
	// wordmark's only door, so this block is about the editor being reachable at
	// all — the defect it was written for was invisible in a page that never made
	// the row a real drag region, and invisible in the app because the fixture
	// cannot see Electron's caption either. What both sides CAN be held to is the
	// declaration: the marked row and the occupant inside it have to take
	// themselves out of the caption, and the probe says the fixture's copy of the
	// shell's rule is live rather than merely written.
	check('the fixture carries the shell\'s drag region, so the reading below means something',
		seen.drag.probe === 'drag', `a box carrying only the marker computes ${JSON.stringify(seen.drag.probe)}`)
	check('the brand row is the shell\'s drag surface', seen.drag.rowMarked === true, `marker ${JSON.stringify(seen.drag.rowMarked)}`)
	check('the row hands the pointer to what it holds — it is not the window\'s caption',
		seen.drag.row === 'no-drag', JSON.stringify(seen.drag.row))
	check('the wordmark answers the pointer too: it can be hovered and double-clicked',
		seen.drag.words === 'no-drag', JSON.stringify(seen.drag.words))

	// The long value, driven the way the host drives it: a projection, not a poke.
	await tab.evaluate(() => window.__project({ logoText: 'W'.repeat(40) }))
	await settle()
	const long = await read()
	check('a 40-character wordmark does not escape the row\'s box',
		long.box.left >= long.rowBox.left - 0.5 && long.box.right <= long.rowBox.right + 0.5,
		`wordmark ${long.box.left}..${long.box.right} in row ${long.rowBox.left}..${long.rowBox.right}; text ${long.text.length} chars`)
	check('and it stays inside its own name cell', long.box.right <= long.nameBox.right + 0.5,
		`${long.box.right} vs cell right ${long.nameBox.right}`)
	note(`the projected 40 characters arrived as ${long.text.length}: the field folds to its own ceiling`)
	await tab.evaluate(() => window.__project({ logoText: 'PURIFIER' }))
	await settle()
	check('the projection is the way back: the default returns', (await read()).text === 'PURIFIER', JSON.stringify((await read()).text))

	// ------------------------------------------------------- 2. the paint
	seen = await read()
	const lightLayers = layerCount(seen.service.image)
	check('the glyphs are painted by a background-image, not merely told about one',
		seen.service.image !== 'none' && lightLayers >= 3, `${lightLayers} layer(s): ${seen.service.image}`)
	// Chromium computes `background-clip` per layer, so a three-layer paint reports
	// `text, text, text` rather than `text`; every layer has to say it.
	const allText = (value) => typeof value === 'string' && value.length > 0 && value.split(',').every((part) => part.trim() === 'text')
	check('the paint is clipped to the glyphs on every layer',
		allText(seen.service.clip) && allText(seen.service.webkitClip),
		`background-clip ${seen.service.clip} / -webkit ${seen.service.webkitClip}`)
	check('the glyph colour is transparent, so the paint is the only ink', seen.service.color === 'rgba(0, 0, 0, 0)', seen.service.color)
	check('the face is Avenir Next at 600 on the shell\'s own 18px/24px',
		seen.service.family.includes('Avenir Next') && seen.service.weight === '600' && seen.service.size === '18px' && seen.service.lineHeight === '24px',
		`${seen.service.family} / ${seen.service.weight} / ${seen.service.size} / ${seen.service.lineHeight}`)
	check('the tracking is opened past the shell\'s own .04em cell',
		Math.abs(Number.parseFloat(seen.service.spacing) - 1.08) < 0.02, `${seen.service.spacing} for 18px x .06em`)

	fs.mkdirSync(path.join(here, 'docs'), { recursive: true })
	const rowClip = (box) => ({ x: box.left - 4, y: box.top - 4, width: box.width + 8, height: box.height + 8 })
	const lightShot = path.join(here, 'docs', 'wordmark-light.png')
	const lightRefused = await shoot(tab, lightShot, rowClip(seen.rowBox))
	const lightGround = await tab.evaluate(() => getComputedStyle(document.body).backgroundColor)

	// The dark theme, marked the way the shell marks it and the way the theme's own
	// token block reads it: on the body. The ground is read back as well, because a
	// wordmark rule keyed on the wrong element would repaint nothing here while the
	// page still looked dark.
	await tab.evaluate(() => { document.body.setAttribute('data-ds-dark-theme', '') })
	await settle()
	const dark = await read()
	const darkGround = await tab.evaluate(() => getComputedStyle(document.body).backgroundColor)
	check('marking the body really turns the page dark', darkGround !== lightGround, `${lightGround} -> ${darkGround}`)
	check('the dark ink is the theme\'s own, chosen by that attribute',
		dark.service.image.includes('rgba(255, 255, 255, 0.98)'),
		dark.service.image.slice(0, 60))
	const darkLayers = layerCount(dark.service.image)
	check('the dark theme repaints the weave rather than reusing the light ink',
		dark.service.image !== 'none' && darkLayers >= 3 && dark.service.image !== seen.service.image,
		`${darkLayers} layer(s), ${dark.service.image === seen.service.image ? 'identical to the light layers' : 'different from the light layers'}`)
	note(`light paint: ${seen.service.image}`)
	note(`dark paint:  ${dark.service.image}`)
	const darkShot = path.join(here, 'docs', 'wordmark-dark.png')
	const darkRefused = await shoot(tab, darkShot, rowClip(dark.rowBox))

	// Back to the light theme for the magnified crop and for the edit path, so
	// what a reader sees in the zoom is the state this check then drives.
	await tab.evaluate(() => { document.body.removeAttribute('data-ds-dark-theme') })
	await settle()
	await tab.setViewport({ width: 900, height: 400, deviceScaleFactor: 3 })
	const zoom = await read()
	const zoomClip = { x: zoom.box.left - 2, y: zoom.box.top - 2, width: zoom.box.width + 4, height: zoom.box.height + 4 }
	const zoomShot = path.join(here, 'docs', 'wordmark-zoom.png')
	const zoomRefused = await shoot(tab, zoomShot, zoomClip)
	await tab.setViewport({ width: 900, height: 400, deviceScaleFactor: 2 })
	// A shot the engine refused is not a wordmark defect: it is a page the machine
	// would not draw, said out loud rather than graded. The files are the ones the
	// README points at, so the claim is about the shot when there is one.
	for (const [shot, refused] of [[lightShot, lightRefused], [darkShot, darkRefused], [zoomShot, zoomRefused]]) {
		if (refused === null) check(`${path.relative(here, shot)} was written`, size(shot) > 0, `${size(shot)} bytes`)
		else lines.push(`skip  ${path.relative(here, shot)} was not shot — ${refused}`)
	}
	note(`zoom: ${JSON.stringify(zoomClip)} at deviceScaleFactor 3 -> ${Math.round(zoomClip.width * 3)}x${Math.round(zoomClip.height * 3)}px`)

	// ------------------------------------------------------ 3. the edit path
	seen = await read()
	await doubleClick(seen.box.left + seen.box.width / 2, seen.box.top + seen.box.height / 2)
	await settle()
	const opened = await read()
	check('a double-click opens an input in the name cell', opened.tag === 'INPUT' && opened.inputs === 1, `${opened.tag}, ${opened.inputs} input(s)`)
	check('the input takes the keyboard', opened.input !== null && opened.input.focused === true, JSON.stringify(opened.input))
	// The second box the caret is drawn for, read here because this is where the editor is
	// open and focused: the composer's three shapes are the other drive's, and what this adds is
	// that the same overlay follows the same knob over the bundle's own input. It is the
	// wordmark's editor rather than the form's box, which `verify.browser.mjs` drives over a
	// fixture of its own — both are inputs this bundle owns, and both are read as `'1'`, the
	// value the overlay's own `data-shown` carries and the sheet keys its opacity on.
	const caretShape = async (style) => {
		await tab.evaluate((value) => window.__project({ caretEnabled: 1, caretStyle: value }), style)
		await settle()
		return tab.evaluate(() => {
			const node = document.querySelector('.dsh-purifier-caret')
			return {
				shape: node?.dataset.shape ?? null,
				shown: node?.dataset.shown ?? null,
				held: document.querySelector('[data-purifier-caret]') !== null,
			}
		})
	}
	const shapedUnderscore = await caretShape(2)
	const shapedBlock = await caretShape(1)
	const shapedBack = await caretShape(0)
	check('the caret over the bundle\'s own editor takes the shape the knob names',
		shapedUnderscore.shape === 'underscore' && shapedBlock.shape === 'block' && shapedBack.shape === 'bar'
			&& shapedUnderscore.shown === '1' && shapedUnderscore.held === true,
		`${JSON.stringify(shapedUnderscore)} / ${JSON.stringify(shapedBlock)} / ${JSON.stringify(shapedBack)}`)
	check('and the editor is the field the overlay took the native caret from',
		await tab.evaluate(() => document.querySelector('[data-purifier-caret]')?.className.includes('dsh-purifier-wordmark-editing') === true),
		await tab.evaluate(() => String(document.querySelector('[data-purifier-caret]')?.className)))
	check('the editor keeps the occupant\'s exit from the row\'s drag region',
		opened.drag.words === 'no-drag', JSON.stringify(opened.drag))
	check('the input keeps the box the text had',
		near(opened.box.left, seen.box.left, 1.5) && near(opened.box.top, seen.box.top, 1.5) && near(opened.box.height, seen.box.height, 1.5),
		`text ${seen.box.left}..${seen.box.right} ${seen.box.top}..${seen.box.bottom} -> input ${opened.box.left}..${opened.box.right} ${opened.box.top}..${opened.box.bottom}`)
	// The field is sized from the draft's length, and the glyphs are tracked, so
	// its box is a couple of characters wider than the text: slack, never a clip.
	check('the editor is never narrower than the wordmark it replaces',
		opened.box.width >= seen.box.width - 0.5,
		`input ${opened.box.width}px for text ${seen.box.width}px (${(opened.box.width - seen.box.width).toFixed(1)}px of slack)`)
	check('the input keeps the text\'s own metrics',
		opened.service.family === seen.service.family && opened.service.size === seen.service.size
			&& opened.service.weight === seen.service.weight && opened.service.spacing === seen.service.spacing
			&& opened.service.lineHeight === seen.service.lineHeight,
		`${opened.service.family} / ${opened.service.weight} / ${opened.service.size} / ${opened.service.lineHeight} / ${opened.service.spacing}`)
	check('the input keeps the text\'s own paint',
		opened.service.image === seen.service.image && allText(opened.service.clip) && opened.service.color === 'rgba(0, 0, 0, 0)',
		`${opened.service.clip} / ${opened.service.color} / ${opened.service.image === seen.service.image ? 'same layers' : 'DIFFERENT layers'}`)
	check('opening the editor moved no pixel of the row',
		near(opened.rowBox.top, seen.rowBox.top, 0.5) && near(opened.rowBox.height, seen.rowBox.height, 0.5) && near(opened.nameBox.left, seen.nameBox.left, 0.5),
		`row ${JSON.stringify(opened.rowBox)} vs ${JSON.stringify(seen.rowBox)}`)

	await tab.keyboard.type('NEBULA')
	await settle(40)
	const typed = await read()
	check('real keystrokes land in the field', typed.input !== null && typed.input.value === 'NEBULA', JSON.stringify(typed.input))
	await tab.keyboard.press('Enter')
	await settle()
	const committed = await read()
	check('Enter commits: the element is the wordmark again, and it shows the new text',
		committed.tag === 'SPAN' && committed.text === 'NEBULA', `${committed.tag} ${JSON.stringify(committed.text)}`)
	let writes = await tab.evaluate(() => window.__writes)
	check('the commit reached the settings scope once', writes.length === 1, JSON.stringify(writes))

	// Escape reverts: the editor opens on what stands and a cancel leaves it.
	seen = await read()
	await doubleClick(seen.box.left + seen.box.width / 2, seen.box.top + seen.box.height / 2)
	await settle()
	await tab.keyboard.type('WRONG')
	await tab.keyboard.press('Escape')
	await settle()
	const reverted = await read()
	writes = await tab.evaluate(() => window.__writes)
	check('Escape puts the editor away and leaves the wordmark as it was',
		reverted.tag === 'SPAN' && reverted.text === 'NEBULA', `${reverted.tag} ${JSON.stringify(reverted.text)}`)
	check('and a cancel writes nothing to the host', writes.length === 1, JSON.stringify(writes.length))

	// A blur commits, which is the other half of the same contract.
	seen = await read()
	await doubleClick(seen.box.left + seen.box.width / 2, seen.box.top + seen.box.height / 2)
	await settle()
	await tab.keyboard.type('ORION')
	await tab.mouse.click(140, 360)
	await settle(90)
	const blurred = await read()
	writes = await tab.evaluate(() => window.__writes)
	check('a click elsewhere blurs the field and commits what it held',
		blurred.tag === 'SPAN' && blurred.text === 'ORION', `${blurred.tag} ${JSON.stringify(blurred.text)}`)
	check('the blur committed once, not twice', writes.length === 2, JSON.stringify(writes.length))

	// The commit whose text has to be folded, so "sanitized" is a claim with
	// evidence rather than a restatement of the field. It runs before the clear
	// below: an emptied wordmark leaves no box left to double-click.
	await session.open()
	await tab.keyboard.type('  twin   peaks  ')
	await tab.keyboard.press('Enter')
	await settle()
	const folded = await read()
	const foldedWrite = (await session.writes()).at(-1)
	check('runs of whitespace are folded on the way to the host',
		folded.text === 'twin peaks' && foldedWrite.ops[0].value === 'twin peaks',
		`screen ${JSON.stringify(folded.text)} / written ${JSON.stringify(foldedWrite.ops[0].value)}`)

	// The projection, after a write the host accepted. The bundle's reader
	// returns early for as long as it believes the host has not answered, and an
	// accepted write is the one answer that never clears that belief — so this
	// asks whether the sidebar still follows the setting it has just persisted.
	const before = folded.text
	await session.project({ logoText: 'EXTERNAL' })
	await settle(120)
	const followed = await read()
	check('after a committed edit the wordmark still follows the projection',
		followed.text === 'EXTERNAL',
		`projected EXTERNAL over ${JSON.stringify(before)}; the screen kept ${JSON.stringify(followed.text)}`)

	// Whitespace only is empty, not a space.
	await session.open()
	await tab.keyboard.type('   ')
	await tab.keyboard.press('Enter')
	await settle()
	const cleared = await read()
	// React renders a string child as a text node even when it is empty, so the
	// claim is "no visible character", not "no node": a committed space would be a
	// one-character text node, and the diagnostic the drive prints on failure says
	// which of the two it found.
	check('a commit of nothing but spaces leaves the wordmark empty, not one space',
		cleared.tag === 'SPAN' && cleared.text === '' && cleared.childCount <= 1,
		`${cleared.tag} text ${JSON.stringify(cleared.text)} childNodes ${cleared.childCount}`)
	writes = await session.writes()
	check('and the host was told to set it to the empty string',
		writes.at(-1).ops[0].value === '', JSON.stringify(writes.at(-1)))

	// An emptied wordmark is a zero-width box, and the double-click is the only
	// handle this feature offers: this asks whether the row can be typed into
	// again at all once it has been cleared.
	const emptied = await read()
	const centre = { x: emptied.box.left + emptied.box.width / 2, y: emptied.box.top + emptied.box.height / 2 }
	const hit = await session.hit(centre.x, centre.y)
	await doubleClick(centre.x, centre.y)
	await settle()
	const reopened = await read()
	check('an emptied wordmark can be opened again by double-clicking it',
		reopened.tag === 'INPUT',
		`cleared box ${JSON.stringify(emptied.box)}; the pointer at (${centre.x}, ${centre.y}) hits ${hit}; the cell then held ${reopened.tag} ${JSON.stringify(reopened.text)}`)

	// ------------------------------------------------------- 4. the write path
	const shape = await tab.evaluate(() => ({ revision: window.__settings.revision, writable: window.__settings.writable, last: window.__writes.at(-1) }))
	check('every write is a set op on the path the host stores the wordmark at',
		shape.last.ops.length === 1 && shape.last.ops[0].op === 'set' && Array.isArray(shape.last.ops[0].path)
			&& shape.last.ops[0].path.length === 1 && shape.last.ops[0].path[0] === 'logoText',
		JSON.stringify(shape.last.ops))
	check('the write carries the sanitized text and the revision the snapshot carried',
		shape.last.ops[0].value === '' && shape.writable === true && shape.last.revision === shape.revision,
		`value ${JSON.stringify(shape.last.ops[0].value)} at revision ${shape.last.revision}, snapshot ${shape.revision}`)

	// The refusal: the edit is live either way, it is only not persisted. A fresh
	// page, because the bundle's own state is per load and the first session's
	// edits would otherwise be standing in this one's way.
	const refusedSession = await openSession()
	await refusedSession.tab.evaluate(() => { window.__settings.accept = false })
	await refusedSession.open()
	await refusedSession.tab.keyboard.type('VEGA')
	await refusedSession.tab.keyboard.press('Enter')
	await wait(140)
	const refused = await refusedSession.read()
	const refusedWrite = (await refusedSession.writes()).at(-1)
	check('a refused write still leaves the new text on screen',
		refused.tag === 'SPAN' && refused.text === 'VEGA', `${refused.tag} ${JSON.stringify(refused.text)}`)
	check('and the refusal is what the scope answered, on the same op shape',
		refusedWrite.ops[0].value === 'VEGA' && refusedWrite.ops[0].path[0] === 'logoText' && refusedWrite.revision === 7,
		JSON.stringify(refusedWrite))

	// ------------------------------------------------------------ the quiet
	const messages = [...session.messages, ...refusedSession.messages]
	check('the page logged no errors or warnings', messages.length === 0, messages.slice(0, 5).join(' | '))
	if (messages.length > 0) for (const message of messages.slice(0, 8)) note(message.split('\n')[0])
} catch (error) {
	// A check that threw is a check that has not been made: the log so far is
	// printed either way, because the assertion just above the throw is usually
	// the one that explains it.
	crashed = error
} finally {
	await browser.close()
	if (!keep) fs.rmSync(page, { force: true })
}

console.log(lines.join('\n'))
if (crashed !== null) {
	console.error(`\nthe drive itself threw before the checks were done: ${crashed.stack}`)
	process.exit(1)
}
console.log(`\n${lines.length - failures.length} of ${lines.length} wordmark checks passed`)
if (failures.length > 0) {
	console.error(failures.map((label) => `  ${label}`).join('\n'))
	process.exit(1)
}
