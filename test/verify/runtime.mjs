/**
 * Build the runtime the browser half loads into: a ModuleLoader that captures
 * the row, the baseline modules it requires, a DOM that records style tags and
 * SVG nodes, event targets that keep their listeners, and a manual clock.
 * @returns the stubs, plus everything the checks read back.
 */
function createRuntime() {
	const frames = []
	const effects = []
	const eyes = []
	const listeners = { pointermove: 0, pointerleave: 0, resize: 0 }
	const handlers = {}
	/** Timers the layer sets; a manual clock keeps a sequence from outliving the
	 * check that started it. */
	const timers = []
	let timerSeq = 0
	/** What the clipboard was asked to hold, in order. */
	const clipboard = []
	/** A node the vim layer can be pointed at: the DOM surface it actually uses,
	 * and nothing it does not. `closest`/`matches` are seeded per fixture. */
	class StubElement {}
	globalThis.Element = StubElement
	/** Every observer the features install, so a check can fire one by hand the
	 * way the browser fires it: `emit` runs the callback the feature handed in.
	 * The class is NOT published on globalThis here: the vim layer takes a
	 * different path when an observer exists, and it installs before the rail's
	 * check does. The rail's check publishes it around its own effect. */
	const observers = []
	class StubMutationObserver {
		constructor(callback) { this.callback = callback; this.targets = []; observers.push(this) }
		observe(target, options) { this.targets.push({ target, options }) }
		disconnect() { this.targets = [] }
		emit() { this.callback([]) }
	}
	/**
	 * The engine's other observer: a box that changed shape, not attributes. It is
	 * kept out of `observers` on purpose — the checks that look a watcher up by its
	 * target would otherwise be handed a resize observer for the same column — and
	 * is published only around the rail's own effect, like the mutation one above.
	 */
	const resizeObservers = []
	class StubResizeObserver {
		constructor(callback) { this.callback = callback; this.targets = []; resizeObservers.push(this) }
		observe(target) { this.targets.push({ target }) }
		disconnect() { this.targets = [] }
		emit() { this.callback([]) }
	}
	/**
	 * What a browser answers for `textContent`: the text that was written into a
	 * node, or, for a node that holds others, the text of everything under it.
	 * A fixture that models a label — a generic glyph beside a name — has to
	 * answer that the way the browser does, because the pass that marks a mode
	 * reads a name as one string.
	 */
	const computedText = (node) => (node.nodeType === 3
		? String(node.nodeValue ?? '')
		: node.childNodes.map(child => computedText(child)).join(''))
	const makeNode = (tagName = '') => {
		const node = Object.assign(new StubElement(), {
			tagName,
			nodeType: 1,
			className: '',
			style: {},
			attributes: {},
			dataset: {},
			innerHTML: '',
			value: '',
			children: [],
			childNodes: [],
			parent: null,
			parentElement: null,
			isConnected: true,
			/** Counted, not just recorded: how often a frame touches the DOM, and
			 * how often it reads layout, are both things this file asserts. */
			writes: 0,
			rects: 0,
			clicks: 0,
			focuses: 0,
			/** What this node alone listens for, so a check can press one control
			 * without firing every other node's handler for the same event. */
			own: {},
			/** What a check fires by hand, the way the browser fires it: the rail's
			 * own edge drag starts from this node's pointerdown. */
			addEventListener(type, handler) {
				handlers[`node:${type}`] = [...(handlers[`node:${type}`] ?? []), handler]
				node.own[type] = [...(node.own[type] ?? []), handler]
			},
			removeEventListener(type, handler) {
				handlers[`node:${type}`] = (handlers[`node:${type}`] ?? []).filter(held => held !== handler)
				node.own[type] = (node.own[type] ?? []).filter(held => held !== handler)
			},
			pointer(x) { for (const handler of handlers['node:pointerdown'] ?? []) handler({ clientX: x, clientY: 60, button: 0, pointerId: 1, preventDefault() {}, stopPropagation() {} }) },
			press() { for (const handler of node.own.click ?? []) handler({ currentTarget: node }) },
			/** Fire one of this node's own listeners, the way the browser would. */
			fire(type, event = {}) { for (const handler of node.own[type] ?? []) handler({ currentTarget: node, ...event }) },
			setPointerCapture() {},
			releasePointerCapture() {},
			setAttribute(key, value) { node.attributes[key] = value; node.writes += 1 },
			getAttribute(key) { return Object.prototype.hasOwnProperty.call(node.attributes, key) ? node.attributes[key] : null },
			hasAttribute(key) { return Object.prototype.hasOwnProperty.call(node.attributes, key) },
			/**
			 * The document order the vim layer sorts its stops by. A fixture node
			 * mostly stands in no tree at all — it is served through a query rather
			 * than appended — and two such nodes get the answer a browser gives for
			 * nodes in different trees: DISCONNECTED, with IMPLEMENTATION_SPECIFIC,
			 * which leaves the order the query served them in alone. When both do
			 * stand in one tree the flags are the DOM's own: FOLLOWING (4) when the
			 * argument comes after this node, PRECEDING (2) when it comes before,
			 * each with the containment flag that goes with it (16 and 8).
			 */
			compareDocumentPosition(other) {
				if (other === node) return 0
				if (other === null || other === undefined) return 1 | 32
				const chainOf = (element) => {
					const chain = []
					for (let at = element; at !== null && at !== undefined; at = at.parent ?? null) chain.unshift(at)
					return chain
				}
				const mine = chainOf(node)
				const theirs = chainOf(other)
				if (mine[0] !== theirs[0]) return 1 | 32
				const shared = Math.min(mine.length, theirs.length)
				let at = 0
				while (at < shared && mine[at] === theirs[at]) at += 1
				if (at === mine.length) return 4 | 16
				if (at === theirs.length) return 2 | 8
				const order = (element) => (element.parent?.childNodes ?? []).indexOf(element)
				return order(mine[at]) < order(theirs[at]) ? 4 : 2
			},
			removeAttribute(key) { delete node.attributes[key]; node.writes += 1 },
			appendChild(child) {
				// A move, not a copy: the layer relocates its status line between
				// the overlay and the seat the dock renders, and the children a
				// check reads back have to answer for where the node is now. The
				// same is true inside one parent, which is what a list that
				// reorders its rows depends on.
				if (child.parent !== null) {
					const at = child.parent.children.indexOf(child)
					if (at >= 0) child.parent.children.splice(at, 1)
					const seen = child.parent.childNodes.indexOf(child)
					if (seen >= 0) child.parent.childNodes.splice(seen, 1)
				}
				child.parent = node
				child.parentElement = node
				node.children.push(child)
				node.childNodes.push(child)
				return child
			},
			/** Place a child at a position, the way `insertBefore` does: the layer
			 * is mounted ahead of the app root, and the checks read that order
			 * back. A `before` that is not a child appends, as the DOM's does. */
			insertBefore(child, before) {
				if (child.parent !== null) {
					const at = child.parent.children.indexOf(child)
					if (at >= 0) child.parent.children.splice(at, 1)
					const seen = child.parent.childNodes.indexOf(child)
					if (seen >= 0) child.parent.childNodes.splice(seen, 1)
				}
				const wanted = before === null || before === undefined ? -1 : node.childNodes.indexOf(before)
				const at = wanted < 0 ? node.childNodes.length : wanted
				child.parent = node
				child.parentElement = node
				node.children.splice(at, 0, child)
				node.childNodes.splice(at, 0, child)
				return child
			},
			get firstChild() { return this.childNodes[0] ?? null },
			closest() { return null },
			matches() { return false },
			querySelector() { return null },
			querySelectorAll() { return [] },
			click() { node.clicks += 1 },
			focus() { node.focuses += 1 },
			select() {},
			dispatchEvent(event) { node.dispatched = [...(node.dispatched ?? []), event]; return true },
			// A DOMRect carries its edges as well as its origin, and the rail reads
			// them: a right edge of `undefined` makes every band comparison NaN, and
			// a NaN comparison never refuses a press.
			getBoundingClientRect() { node.rects += 1; return { left: 100, top: 40, right: 124, bottom: 64, width: 24, height: 24 } },
			remove() {
				if (node.parent === null) return
				const at = node.parent.children.indexOf(node)
				if (at >= 0) node.parent.children.splice(at, 1)
				// Both lists, or an insert that counts in `childNodes` would land
				// beside a node the checks can no longer see in `children`.
				const seen = node.parent.childNodes?.indexOf(node) ?? -1
				if (seen >= 0) node.parent.childNodes.splice(seen, 1)
				node.parent = null
			},
		})
		Object.defineProperty(node, 'textContent', {
			configurable: true,
			get() { return node.written ?? computedText(node) },
			set(value) { node.written = value },
		})
		/** The element beside this one, the way a browser answers it: text nodes
		 * are not siblings for this question, which is what the chip's own glyph
		 * is found by. */
		Object.defineProperty(node, 'previousElementSibling', {
			configurable: true,
			get() {
				const siblings = node.parent?.children ?? []
				for (let at = siblings.indexOf(node) - 1; at >= 0; at -= 1) if (siblings[at].nodeType === 1) return siblings[at]
				return null
			},
		})
		return node
	}
	const element = (tagName) => ({
		tagName,
		children: [],
		childNodes: [],
		appendChild(el) { el.parent = this; el.parentElement = this; this.children.push(el); this.childNodes.push(el) },
		/** The body the layer mounts into, at the same fidelity: place a child at a
		 * position, and answer for what stands first. */
		insertBefore(el, before) {
			el.parent = this
			el.parentElement = this
			const wanted = before === null || before === undefined ? -1 : this.childNodes.indexOf(before)
			const at = wanted < 0 ? this.childNodes.length : wanted
			this.children.splice(at, 0, el)
			this.childNodes.splice(at, 0, el)
			return el
		},
		get firstChild() { return this.childNodes[0] ?? null },
		closest() { return null },
		matches() { return false },
		querySelector: (selector) => runtime.querySelector(selector),
		querySelectorAll: (selector) => runtime.querySelectorAll(selector),
	})
	const head = element('head')
	/** The document element is a node like any other — the rail writes the stage
	 * attribute on it — but it keeps the stub's own body/head routing out. */
	const root = makeNode('html')
	const body = element('body')
	/** One recorded orb frame: the arcs drawn, and the colour each was drawn in. */
	const orbFrames = []
	/**
	 * The row the loader stands on, which is what the painter asks whether the
	 * shell is moving it: `animations` is what a check puts there. A row mid-glide
	 * carries the shell's own keyframe animation, and the halo this bundle paints
	 * animates the row's `::before` for as long as the Session runs — which is
	 * reported on the row's subtree, not on the row itself, exactly as an engine
	 * reports it.
	 */
	const orbRow = { animations: [], getAnimations: () => orbRow.animations }
	const loader = {
		className: 'R0W1x_sessionRow',
		isConnected: true,
		closest: () => orbRow,
		/** Counted: a glide is followed frame by frame and a still row is not. */
		rects: 0,
		getBoundingClientRect: () => { loader.rects += 1; return { left: 120, top: 60, width: 14, height: 14 } },
	}

	const target = (name, extra = {}) => ({
		...extra,
		// Every handler is held, so a check can fire one by hand the way the browser
		// fires it — the caret's checks do, on `document`. Only the two the bot
		// counts are counted, which is what keeps the old counts meaning what they
		// meant.
		addEventListener: (type, handler) => {
			const key = `${name}:${type}`
			handlers[key] = [...(handlers[key] ?? []), handler]
			if (name === 'window' || type === 'pointerleave') listeners[type] = (listeners[type] ?? 0) + 1
		},
		removeEventListener: (type, handler) => {
			const key = `${name}:${type}`
			handlers[key] = (handlers[key] ?? []).filter(held => held !== handler)
			if (name === 'window' || type === 'pointerleave') listeners[type] = (listeners[type] ?? 0) - 1
		},
		emit: (type, event) => { for (const handler of handlers[`${name}:${type}`] ?? []) handler(event) },
	})

	const document = target('document', {
		head,
		hidden: false,
		body,
		createElement: (tagName) => {
			const node = makeNode(tagName)
			if (tagName !== 'canvas') return node
			// A canvas records what the orb painter draws, so a frame can be read back.
			const record = { tagName, width: 0, height: 0, style: {}, className: '', parent: null, attributes: {}, dots: [], colours: [], alphas: [] }
			record.setAttribute = (key, value) => { record.attributes[key] = value }
			record.remove = () => { if (record.parent !== null) { const at = record.parent.children.indexOf(record); if (at >= 0) record.parent.children.splice(at, 1); record.parent = null } }
			record.getContext = () => ({
				clearRect: () => { record.dots = []; record.colours = []; record.alphas = [] },
				beginPath: () => {},
				fill: () => { record.colours.push(record.fillStyle); record.alphas.push(record.alpha) },
				arc: (x, y, r) => { record.dots.push({ x, y, r }); orbFrames.push(record) },
				set fillStyle(value) { record.fillStyle = value },
				get fillStyle() { return record.fillStyle },
				set globalAlpha(value) { record.alpha = value },
				get globalAlpha() { return record.alpha },
			})
			return record
		},
		querySelector(selector) {
			const match = /^style\[data-plugin-css="(.*)"\]$/.exec(selector)
			if (match !== null) return head.children.find(el => el.tagName === 'style' && el.dataset.pluginCss === match[1]) ?? null
			return runtime.querySelectorAll(selector)[0] ?? null
		},
		querySelectorAll: (selector) => runtime.querySelectorAll(selector),
		documentElement: root,
		createRange: () => ({ selectNodeContents() {}, collapse() {} }),
		/** The caret's mirror writes a text node into itself; nothing here reads one. */
		createTextNode: (text) => ({ nodeType: 3, nodeValue: text }),
		execCommand: () => false,
	})

	// The painter resolves the accent through a probe element's computed colour.
	globalThis.getComputedStyle = () => { runtime.readStyles += 1; return { color: 'rgb(122, 170, 255)' } }
	globalThis.setInterval = () => 0
	globalThis.clearInterval = () => {}
	const window = target('window', {
		innerWidth: 1440,
		innerHeight: 900,
		devicePixelRatio: 2,
		matchMedia: () => ({ matches: false }),
		navigator: { clipboard: { writeText: (text) => { clipboard.push(text); return Promise.resolve() } } },
		KeyboardEvent: class KeyboardEvent {
			constructor(type, init = {}) { this.type = type; Object.assign(this, init) }
		},
		getSelection: () => ({ removeAllRanges() {}, addRange() {} }),
		setTimeout: (callback, ms) => { timers.push({ id: ++timerSeq, callback, due: runtime.clock + (ms ?? 0) }); return timerSeq },
		clearTimeout: (id) => { const at = timers.findIndex(timer => timer.id === id); if (at >= 0) timers.splice(at, 1) },
		requestAnimationFrame: (callback) => runtime.requestAnimationFrame(callback),
		cancelAnimationFrame: () => {},
	})

	// The two eye paths are the third and fourth refs the component takes (after
	// the svg host); recording them here is how the checks read the frame back.
	// State slots persist across renders, the way React keeps them, and
	// `resetHooks` is where a render pass begins.
	const hooks = []
	let hookAt = 0
	const react = {
		useRef: () => {
			const ref = { current: null }
			eyes.push(ref)
			return ref
		},
		useEffect: (callback) => { effects.push(callback) },
		useId: () => ':r0:',
		useState: (initial) => {
			const at = hookAt++
			if (hooks.length <= at) hooks[at] = typeof initial === 'function' ? initial() : initial
			return [hooks[at], (next) => { hooks[at] = typeof next === 'function' ? next(hooks[at]) : next }]
		},
	}
	const assign = (props) => {
		if (props?.ref !== undefined && props.ref.current === null) props.ref.current = makeNode()
	}
	const factory = (type, props) => { assign(props); return { type, props } }
	const jsxRuntime = { jsx: factory, jsxs: factory }

	const runtime = {
		row: undefined,
		require: (specifier) => {
			if (specifier === 'react') return react
			if (specifier === 'react/jsx-runtime') return jsxRuntime
			throw new Error(`unexpected module request: ${specifier}`)
		},
		document,
		window,
		effects,
		listeners,
		eyes: [],
		now: 0,
		frame: () => {},
		/** The loaders the painter's query returns; empty means nothing to draw. */
		loaders: [loader],
		/** How many times the painter resolved the accent through the probe. */
		readStyles: 0,
	}
	// The eye paths are refs 2 and 3; ref 1 is the host svg, checked for its
	// layout reads rather than for what it draws.
	window.__ModuleLoader__ = { load: (candidate) => { runtime.row = candidate } }
	Object.defineProperty(runtime, 'eyes', { get: () => eyes.slice(1).map(ref => ref.current) })
	Object.defineProperty(runtime, 'host', { get: () => eyes[0]?.current })
	runtime.requestAnimationFrame = (callback) => { frames.push(callback); runtime.frame = callback; return frames.length }
	runtime.cancelAnimationFrame = () => { runtime.frame = () => {} }
	/** Drain every queued callback, as one browser frame would. */
	runtime.tick = (now) => { for (const callback of frames.splice(0, frames.length)) callback(now) }
	runtime.loader = loader
	/** The row under that loader, for the checks that move it. */
	runtime.orbRow = orbRow
	/** The observers the features installed, so a check can fire one by hand. */
	runtime.observers = observers
	/** The observer class itself, for the check that publishes it. */
	runtime.mutationObserver = StubMutationObserver
	/** The resize watchers, kept apart from the mutation ones above. */
	runtime.resizeObservers = resizeObservers
	runtime.resizeObserver = StubResizeObserver
	runtime.orbFrames = orbFrames
	/** Begin a render pass: React calls hooks in the same order every time. */
	runtime.resetHooks = () => { hookAt = 0 }
	/** The state slots themselves, so a check can mount a component afresh. */
	runtime.hooks = hooks

	/* ------------------------------------------------------------- the vim DOM */

	/** Selectors the fixtures answer to, beyond the two routed below. */
	const queries = new Map()
	/** The stops the vim layer walks. The layer asks for its own selector, which
	 * is the one naming `data-row-key`; everything else is a shell control the
	 * fixtures either publish or do not. */
	const stops = []
	runtime.querySelectorAll = (selector) => {
		// The orb painter's own query: the running-state dots.
		if (selector.includes("data-state='ongoing'")) return runtime.loaders
		if (selector.includes('[data-row-key]')) return stops
		return queries.get(selector) ?? []
	}
	/** Publish what a selector answers with, the way the shell would render it. */
	runtime.serve = (selector, nodes) => { queries.set(selector, nodes); return nodes }
	/** Build one fixture node, the way the shell would have rendered it. */
	runtime.node = (tagName) => makeNode(tagName)
	runtime.stops = stops
	/** The manual clock the layer's timers run on. */
	runtime.clock = 0
	runtime.advance = (ms) => {
		runtime.clock += ms
		for (const timer of timers.splice(0, timers.length)) {
			if (timer.due <= runtime.clock) timer.callback()
			else timers.push(timer)
		}
	}
	runtime.clipboard = clipboard
	/** Dispatch one key the way the window's capture listener sees it. */
	runtime.key = (code, extra = {}) => {
		const event = {
			code,
			key: extra.key ?? (code.startsWith('Key') ? code.slice(3).toLowerCase() : code),
			ctrlKey: false, altKey: false, shiftKey: false, metaKey: false,
			repeat: false, isTrusted: true, defaultPrevented: false,
			composedPath: () => (extra.target === undefined ? [] : [extra.target]),
			target: extra.target,
			preventDefault() { this.defaultPrevented = true },
			stopPropagation() { this.stopped = true },
			...extra,
		}
		const listeners = handlers['window:keydown'] ?? []
		if (listeners.length === 0) throw new Error('the vim layer installed no key listener')
		// Every listener of the type, as one real keypress would reach: the layer's
		// own capture handler on the window, and whatever else asked for the key —
		// the caret's repaint among them, which only queues a frame.
		for (const handler of listeners) handler(event)
		return event
	}
	/** Dispatch one pointerdown, for the press-a-field path. */
	runtime.pointer = (target) => {
		for (const handler of handlers['window:pointerdown'] ?? []) {
			handler({ composedPath: () => [target], target, preventDefault() {} })
		}
	}
	/** The window listener counts the layer registers on, and releases. */
	runtime.windowListeners = () => ({ ...listeners })
	return runtime
}

export { createRuntime }
