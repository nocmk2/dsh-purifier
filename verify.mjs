/**
 * Self-check for this bundle.
 *
 * Two questions, both answerable without launching DSH:
 *
 *   1. Does the browser half install the stylesheet the shell expects — the
 *      right row id, one style tag under the shell's tag convention, the four
 *      selectors, and a disposer that removes exactly that tag?
 *   2. Do those selectors still match the installed UI? They key off CSS
 *      Module local names, so a shell rename would silently stop the bundle
 *      from doing anything. The second half scans built client bundles for the
 *      suffixes and reports where each one lives, failing when a suffix is
 *      missing or no longer unique to one package.
 *   3. Do the three places the knobs are declared — the host half's Config, the
 *      bundle patch, the browser half's own fallbacks — still agree, in value
 *      and in range? Nothing at runtime compares them, and a drift is silent.
 *   4. Is `lib/client.js` still what `src/` assembles? The artifact is served,
 *      the fragments are edited, and a session that forgot `node assemble.mjs`
 *      would otherwise be checking the previous bytes.
 *
 * Usage:
 *   node verify.mjs
 *   node verify.mjs --bundles /path/to/app.asar
 *   node verify.mjs --bundles /path/to/deepseek-harness/packages
 */

import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { assemble } from './assemble.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_BUNDLES = '/Applications/DeepSeek Harness.app/Contents/Resources/app.asar'
const DEFAULT_HARNESS = '/Users/example/Downloads/code/deepseek-harness'
/** Profile whose node_modules carries schemastery, for the host-half check. */
const DEFAULT_PROFILE = '/Users/example/.dsh/profiles/desktop'

/** CSS Module local names the stylesheet keys off, and the package owning each. */
const SELECTOR_SUFFIXES = [
	['_sidebarCol', '@deepseek-ai/dsh-client-ui-layout'],
	['_brandName', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_fishHitbox', '@deepseek-ai/dsh-client-ui-conversation'],
	['_titleGroup', '@deepseek-ai/dsh-client-ui-conversation'],
	['_sessionRow', '@deepseek-ai/dsh-client-ui-workspace'],
	['_dropBefore', '@deepseek-ai/dsh-client-ui-workspace'],
	['_dropAfter', '@deepseek-ai/dsh-client-ui-workspace'],
	['_spinnerTrack', '@deepseek-ai/dsh-web-frontend'],
	['_spinnerArc', '@deepseek-ai/dsh-web-frontend'],
	['_spinnerMotion', '@deepseek-ai/dsh-web-frontend'],
	['_footArea', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_settingsArea', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_newSession', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_newSessionContent', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_newSessionLabel', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_standardControls', '@deepseek-ai/dsh-client-ui-conversation'],
]

/**
 * Data attributes the stylesheet scopes on rather than class names, and the
 * package that must still render each. A local name is checked for uniqueness;
 * a hook like `data-composer-card` is deliberately shared — four plugins attach
 * to the composer card — so all this asks is that the composer still carries
 * it, which is what makes the scope mean "inside this card".
 */
const HOOK_ATTRIBUTES = [
	['data-composer-card', '@deepseek-ai/dsh-client-ui-conversation'],
]

/**
 * Names the stylesheet may only use behind a qualifier, because more than one
 * package declares them: the hero's `headline` row shares its local name with
 * the context meter and the approval card, so it is reached through the hero
 * stack instead of on its own.
 */
const AMBIGUOUS_SUFFIXES = ['_headline']

/**
 * The frame's three columns, as the vim layer groups stops by. The layer reads
 * them off the shell's CSS Module local names and its one published column
 * attribute, so verify.mjs carries the same list to build its fixtures and to
 * check each name still belongs to one installed package.
 */
const VIM_PANES = ["[class*='_sidebarCol']", "[class*='_centerCol']", '[data-rightbar-col]']

/**
 * CSS Module local names the vim layer's `:` commands reach for, and the package
 * owning each. These are fallbacks — the layer's first choice is the control the
 * shell itself put an `aria-keyshortcuts` on — but a fallback that names nothing
 * is a command that silently does nothing, so each is checked here.
 */
const VIM_SELECTOR_SUFFIXES = [
	['_newSession', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_triggerRow', '@deepseek-ai/dsh-client-ui-settings-general'],
	['_searchSlot', '@deepseek-ai/dsh-client-ui-workspace'],
	['_searchButton', '@deepseek-ai/dsh-client-ui-workspace'],
]

/**
 * Data attributes the vim layer drives the shell through, and the package that
 * must still render each. These are the shell's published hooks rather than its
 * class names, which is what makes them the layer's first choice.
 */
const VIM_HOOKS = [
	['data-composer-input', '@deepseek-ai/dsh-client-ui-conversation'],
	['data-conversation-region', '@deepseek-ai/dsh-client-ui-conversation'],
	['data-composer-card', '@deepseek-ai/dsh-client-ui-conversation'],
	['data-sidebar-right-tab', '@deepseek-ai/dsh-client-ui-sidebar-right'],
]

/**
 * The browser half's knob table, as its own source declares it. The half runs in
 * the page and cannot be imported here, so the table is read out of the file —
 * which is also why the three tables need comparing at all.
 * @returns the defaults, the range each knob is clamped to, the knobs the
 * configuration form offers, in the order it offers them, and the hover text it
 * carries for each.
 */
function readClientKnobs() {
	const source = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
	const defaults = {}
	const bounds = {}
	const hints = {}
	const tuning = /const TUNING = \{([^}]*)\}/.exec(source)
	const ranges = /const BOUNDS = \{([\s\S]*?)\n\t\t\}/.exec(source)
	const descriptions = /const HINTS = \{([\s\S]*?)\n\t\t\}/.exec(source)
	if (tuning !== null) for (const [, key, value] of tuning[1].matchAll(/(\w+):\s*([\d.]+)/g)) defaults[key] = Number(value)
	if (ranges !== null) for (const [, key, min, max] of ranges[1].matchAll(/(\w+):\s*\[([\d.]+),\s*([\d.]+)\]/g)) bounds[key] = [Number(min), Number(max)]
	if (descriptions !== null) for (const [, key, text] of descriptions[1].matchAll(/(\w+): '([^']*)'/g)) hints[key] = text
	const form = [...source.matchAll(/\{ key: '(\w+)', label: '[^']+', step: [\d.]+ \}/g)].map(match => match[1])
	return { defaults, bounds, form, hints }
}

/**
 * The defaults this bundle's own patch writes into a profile.
 * @returns knob name to value, comments skipped.
 */
function readPatchKnobs() {
	const text = fs.readFileSync(path.join(here, 'cordis.patch.yml'), 'utf8')
	const values = {}
	for (const line of text.split('\n')) {
		if (line.trimStart().startsWith('#')) continue
		const match = /^\s*(\w+):\s*([\d.]+)\s*$/.exec(line)
		if (match !== null) values[match[1]] = Number(match[2])
	}
	return values
}

/**
 * Compare the knob tables. The defaults live in three files — the host half's
 * Config, which the Loader and the form read; the bundle patch, which is what a
 * profile actually starts from; and the browser half, which carries them for a
 * page with no settings provider. The ranges live in two, because the browser
 * half clamps what the projection hands it. Nothing compares them at runtime, so
 * a drift would show up as a form that offers a value the browser half ignores.
 * @param descriptor - `Config.toJSON()`, the host half's own field table.
 */
function checkKnobTables(descriptor) {
	const client = readClientKnobs()
	const patch = readPatchKnobs()
	const refs = descriptor.refs
	const dict = refs[String(descriptor.uid)].dict
	const host = Object.fromEntries(Object.entries(dict).map(([key, ref]) => [key, refs[String(ref)].meta]))
	const knobs = Object.keys(host)
	const missing = (table) => knobs.filter(key => table[key] === undefined).join(', ')
	check('every knob is declared in the browser half too', knobs.every(key => client.defaults[key] !== undefined && client.bounds[key] !== undefined), missing(client.defaults))
	check('every knob is declared in the bundle patch too', knobs.every(key => patch[key] !== undefined), missing(patch))

	const defaults = knobs.filter(key => host[key].default !== client.defaults[key] || client.defaults[key] !== patch[key])
	check('the three tables declare the same defaults', defaults.length === 0, defaults.map(key => `${key}: host ${host[key].default}, browser ${client.defaults[key]}, patch ${patch[key]}`).join('; '))
	const ranges = knobs.filter(key => client.bounds[key] !== undefined && (client.bounds[key][0] !== host[key].min || client.bounds[key][1] !== host[key].max))
	check('the browser half clamps to the ranges the host declares', ranges.length === 0, ranges.map(key => `${key}: host ${host[key].min}..${host[key].max}, browser ${client.bounds[key]?.join('..')}`).join('; '))
	// The form is a fourth reader of the same six names, and the one a user
	// actually types into: a knob the form never draws is a knob only a patch can
	// reach, and a knob it draws twice would save one field from two inputs.
	check('the configuration form offers every knob, in the host\'s order', client.form.join(',') === knobs.join(','), `${client.form.join(',')} vs ${knobs.join(',')}`)
	const unbounded = client.form.filter(key => client.bounds[key] === undefined)
	check('every form row carries the range its input enforces', unbounded.length === 0, unbounded.join(', '))
	// The hover text is the host's own `description`, copied: the browser half
	// cannot read a Config, and nothing at runtime compares the two — a knob
	// re-explained in one place and not the other would show the stale sentence
	// on hover for as long as it took someone to notice.
	const unhinted = knobs.filter(key => client.hints[key] === undefined)
	check('every knob carries hover text', unhinted.length === 0, unhinted.join(', '))
	const drifted = knobs.filter(key => client.hints[key] !== host[key].description)
	check('the hover text is the description the host declares', drifted.length === 0, drifted.map(key => `${key}: ${JSON.stringify(client.hints[key])} vs ${JSON.stringify(host[key].description)}`).join('; '))
}

const failures = []
const lines = []

/**
 * Record one assertion.
 * @param label - what was asserted.
 * @param ok - the outcome.
 * @param detail - extra context printed with the outcome.
 */
function check(label, ok, detail = '') {
	lines.push(`${ok ? 'ok  ' : 'FAIL'}  ${label}${detail === '' ? '' : ` — ${detail}`}`)
	if (!ok) failures.push(label)
}

/**
 * Parse the stylesheet with the client build's own CSS parser, when a checkout
 * is reachable. A selector the parser rejects takes its whole rule down in the
 * browser without any other check here noticing, so this is the only guard
 * against a silently dropped rule.
 * @param css - the stylesheet body as the browser receives it.
 * @param harnessPath - checkout holding the parser, or a path that lacks it.
 */
function checkStylesheetParses(css, harnessPath) {
	let transform
	try {
		transform = createRequire(path.join(harnessPath, 'package.json'))('lightningcss').transform
	} catch {
		lines.push(`skip  stylesheet parses — no lightningcss under ${harnessPath}`)
		return
	}
	let parsed
	try {
		parsed = transform({ filename: 'purifier.css', code: Buffer.from(css), minify: true }).code.toString()
	} catch (error) {
		check('stylesheet parses', false, error.message)
		return
	}
	check('stylesheet parses', true)
	for (const [suffix] of SELECTOR_SUFFIXES) check(`parsed stylesheet keeps ${suffix}`, parsed.includes(suffix))
	check('parsed stylesheet keeps the hero stack qualifier', parsed.includes(':has('))
}

/**
 * Assert the browser half against a stubbed ModuleLoader, React, DOM and rAF:
 * the module face, the stylesheet it installs, the slot it claims, and one
 * driven animation frame of the bot's real geometry.
 */
async function checkBrowserHalf() {
	const pkg = JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8'))
	const source = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
	// The sheet is one contribution per file under `src/55-sheet/`, so the artifact
	// carries a run of `sheet(() => `...`)` literals rather than one big one.
	// Reading them in order and joining them is the document the style tag ends up
	// with; a backtick inside a CSS comment would close a fragment early, and the
	// tail check below then fails because the join no longer ends at a rule.
	const fragments = [...source.matchAll(/sheet\(\(\) => `([\s\S]*?)`\)/g)].map(match => match[1])
	check('the sheet arrives as fragments', fragments.length > 1, `${fragments.length} fragment(s)`)
	check('no sheet fragment is empty', fragments.every(fragment => fragment.trim() !== ''), `${fragments.filter(fragment => fragment.trim() === '').length} empty`)
	const body = fragments.join('')
	check('stylesheet body ends at its last rule', body.trimEnd().endsWith('}'), JSON.stringify(body.trimEnd().slice(-24)))
	const interpolations = [...body.matchAll(/\$\{([^}]+)\}/g)].map(match => match[1])
	const allowed = ['BOT_CLASS', 'CONFIG_CLASS', 'TUNING.glowBreath', 'TUNING.glowDrift']
	check('stylesheet body interpolates only known names', interpolations.every(name => allowed.includes(name)), interpolations.join(', '))

	const runtime = createRuntime()
	globalThis.window = runtime.window
	globalThis.document = runtime.document
	globalThis.requestAnimationFrame = runtime.requestAnimationFrame
	globalThis.cancelAnimationFrame = runtime.cancelAnimationFrame
	globalThis.performance = { now: () => runtime.now }

	await import(pathToFileURL(path.join(here, 'lib/client.js')).href)
	const row = runtime.row
	check('browser half registers one row', row !== undefined)
	check('row id is the package name', row?.id === pkg.name, String(row?.id))
	check('package declares the client face', pkg.dsh?.client?.platform === 'web')
	check('package declares the bundle patch', pkg.dsh?.bundle?.patch === './cordis.patch.yml')

	const api = row.factory(runtime.require)
	check('exports apply', typeof api.apply === 'function')
	check('exports the logo files are written from', typeof api.logoFiles === 'function')
	check('declares the slot service it reads', Array.isArray(api.inject) && api.inject.includes('slots'), JSON.stringify(api.inject))

	const installed = []
	const claimed = []
	const released = []
	const watches = []
	const waits = []
	// A settings projection the checks can drive: `value` is what the host half
	// would project, and subscribers are called when it moves. `mutate` is the
	// write path both the stylesheet's reader and the form go through.
	const projected = { value: undefined, revision: 0, writable: true, status: 'ready' }
	const subscribers = []
	const writes = []
	const scope = {
		getSnapshot: () => ({ ...projected }),
		subscribe: (listener) => { subscribers.push(listener); return () => { subscribers.splice(subscribers.indexOf(listener), 1) } },
		mutate: (ops, revision) => { writes.push({ ops, revision }); return Promise.resolve(true) },
	}
	const ctx = {
		effect: (callback, label) => { installed.push({ label, callback }) },
		// The settings provider is a peer plugin that may mount after this bundle,
		// so the bundle waits for it; `serve` below is that arrival.
		inject: (deps, callback) => { waits.push({ deps, callback }); return () => released.push(`wait:${deps.join(',')}`) },
		get: (name) => (name === 'configForms' ? {
			get: (ns) => (ns === 'purifier' ? scope : undefined),
			// The real service follows the describe mirror and registers once the
			// namespace appears in it; the checks call that callback themselves.
			whileServed: (namespaces, register) => { watches.push({ namespaces, register }); return () => released.push('watch') },
		} : undefined),
		slots: {
			inject: (key, callback) => { claimed.push({ key, registration: callback() }); return () => { released.push(key) } },
			register: (options, occupant) => ({ options, occupant }),
		},
	}
	/** Run one installed effect, the way cordis runs it at registration. */
	const run = (entry) => {
		entry.ran = true
		entry.dispose = entry.callback()
		return entry.dispose
	}
	/** Mount the settings provider: cordis runs every waiting inject, and every
	 * effect those callbacks install, the moment the service is available. */
	const serve = () => {
		for (const wait of waits.splice(0, waits.length)) {
			const from = installed.length
			wait.callback(ctx)
			for (const entry of installed.slice(from)) run(entry)
		}
	}
	api.apply(ctx)
	check('apply installs the stylesheet, the orb painter and the vim layer', installed.length === 3, installed.map(e => e.label).join(', '))
	check('apply claims the brand mark slot and the composer dock seat',
		claimed.length === 2 && claimed.map(claim => claim.key).join(',') === 'sidebar.brand.mark,conversation.composer.dock',
		claimed.map(claim => claim.key).join(', '))
	check('the claim is registered below the shipped mark', claimed[0]?.registration?.options?.priority === -1, String(claimed[0]?.registration?.options?.priority))
	check('the dock seat ranks after the shell\'s own stats',
		claimed[1]?.registration?.options?.id === 'purifier-vim' && claimed[1]?.registration?.options?.order === 10,
		JSON.stringify(claimed[1]?.registration?.options))
	check('apply waits for the settings provider', waits.length === 1 && waits[0].deps.join(',') === 'configForms', JSON.stringify(waits.map(wait => wait.deps)))

	// Effects are found by the label they install under rather than by position:
	// the order is the order the files under `src/` declare their features in, and
	// a feature added by another session must not be able to shift these.
	const noop = () => () => {}
	const stylesheetEffect = installed.find(entry => entry.label === 'purifier: stylesheet') ?? { label: 'purifier: stylesheet (missing)', callback: noop }
	const orbEffect = installed.find(entry => entry.label === 'purifier: loader orbs') ?? { label: 'purifier: loader orbs (missing)', callback: noop }
	check('the sheet and the orb painter install as effects',
		stylesheetEffect.callback !== noop && orbEffect.callback !== noop, installed.map(entry => entry.label).join(', '))

	const disposeStylesheet = run(stylesheetEffect)
	const head = runtime.document.head
	const tag = head.children[0]
	check('stylesheet is one style tag', head.children.length === 1, String(head.children.length))
	check('tag carries the bundle identity', tag?.dataset.plugin === pkg.name, String(tag?.dataset.plugin))
	check('tag key follows the shell convention', tag?.dataset.pluginCss === `${pkg.name}/purifier.css`, String(tag?.dataset.pluginCss))
	for (const [suffix] of SELECTOR_SUFFIXES) {
		check(`stylesheet selects ${suffix}`, tag?.textContent.includes(`[class*='${suffix}']`) === true)
	}
	for (const suffix of AMBIGUOUS_SUFFIXES) {
		check(`stylesheet qualifies ${suffix} behind :has()`, tag?.textContent.includes(`:has(> [class*='${suffix}'])`) === true)
	}
	check('stylesheet leaves the sidebar fill token to the shell', tag?.textContent.includes('--dsw-specific-sidebar-fill') === false)
	check('stylesheet keeps the bot out of the pointer path', tag?.textContent.includes('.dsh-purifier-bot') === true && tag?.textContent.includes('pointer-events: none') === true)
	check('the stylesheet installs before the provider arrives', subscribers.length === 0, `${subscribers.length} listener(s)`)
	serve()
	checkRunningEdge(tag?.textContent ?? '')
	checkTuning(tag, runtime, projected, subscribers)
	checkOrb(tag?.textContent ?? '', orbEffect.callback, runtime, projected, subscribers)
	checkMobileEntry(tag?.textContent ?? '')
	checkNewSessionRow(tag?.textContent ?? '')
	checkComposerCard(tag?.textContent ?? '')
	checkComposerButton(tag?.textContent ?? '')
	checkVimStatus(tag?.textContent ?? '')

	disposeStylesheet()
	check('disposing removes the tag', head.children.length === 0)

	disposeStylesheet()
	run(stylesheetEffect)
	serve()
	const mounted = head.children.length
	run(stylesheetEffect)
	serve()
	check('a remount reuses the existing tag', head.children.length === mounted && mounted === 1, `${mounted} -> ${head.children.length}`)

	checkBot(runtime, claimed[0].registration.occupant)
	checkLogoFiles(api.logoFiles())
	checkVim(runtime, installed.find(entry => entry.label === 'purifier: vim layer').callback, ctx, { projected, subscribers, serve }, claimed[1].registration.occupant)

	// The configuration page watches the namespace before it registers anything:
	// a host that never serves `purifier` shows no configure control at all.
	check('the settings watch follows the namespace the host half declares', watches[0]?.namespaces?.join(',') === 'purifier', JSON.stringify(watches[0]?.namespaces))
	check('nothing further is registered before the namespace is served', claimed.length === 2, claimed.map(c => c.key).join(', '))
	const stopWatch = watches[0].register(new Set(['purifier']))
	const bundleClaim = claimed.find(claim => claim.key === 'plugins.bundle.config')
	const rowClaim = claimed.find(claim => claim.key === 'plugins.row.config')
	check('the bundle page gets the form under the package name', bundleClaim?.registration?.options?.key === pkg.name, String(bundleClaim?.registration?.options?.key))
	check('the row page gets the form under package#row id', rowClaim?.registration?.options?.key === `${pkg.name}#purifier`, String(rowClaim?.registration?.options?.key))
	check('both pages mount one occupant, with the namespace scope injected', bundleClaim?.registration?.occupant === rowClaim?.registration?.occupant && rowClaim?.registration?.options?.inject?.().scope === scope)
	await checkConfigForm(runtime, rowClaim?.registration?.occupant, { scope, projected, writes, subscribers })
	stopWatch()
	check('dropping the watch drops both registrations', released.join(',') === 'plugins.bundle.config,plugins.row.config', released.join(','))

	// The runtime text, not the source slice: the stylesheet interpolates the
	// bot's class name, and the browser only ever sees the result.
	return tag.textContent
}

/**
 * Assert the configuration form the Plugins page mounts: the summary cell stays
 * empty, the page shows a bounded slider and a bounded box per knob holding the
 * value the host serves, and an edit is live — the stylesheet tag carries the new
 * value before the host has been told anything at all. The write that persists it
 * follows on the form's own debounce, as one mutation carrying the revision the
 * host holds at that moment.
 *
 * A refusal has to say so and stay retryable, an emptied field has to ask for no
 * write at all, and a namespace the host serves read-only has to take none.
 * @param runtime - the stubbed React, whose state slots and effects are driven here.
 * @param occupant - the component both configuration slots registered.
 * @param settings - the stubbed settings controller, its projection and write log.
 */
async function checkConfigForm(runtime, occupant, settings) {
	const { scope, projected, writes, subscribers } = settings
	projected.value = { orbSpin: 3, orbParticles: 64, glowBreath: 2.6, glowDrift: 7, botYaw: 16, botPitch: 13 }
	projected.revision = 7
	projected.writable = true
	projected.status = 'ready'
	writes.length = 0
	// The stylesheet the edits have to repaint: the tag the checks above left
	// mounted, which `watchTuning` is what connects to the knob table.
	const tag = runtime.document.head.children[0]
	const knobs = readClientKnobs()
	const knobCount = knobs.form.length
	const at = (key) => knobs.form.indexOf(key)
	const values = (pick) => knobs.form.map(key => pick(key)).join(',')
	const servedValues = values(key => projected.value[key] ?? knobs.defaults[key])
	const defaultValues = values(key => knobs.defaults[key])

	/** Render one pass the way the slot owner does, running what the commit left. */
	const cleanups = []
	const render = (props = {}) => {
		runtime.resetHooks()
		const from = runtime.effects.length
		const tree = occupant({ view: 'page', scope, ...props })
		for (const callback of runtime.effects.splice(from)) cleanups.push(callback?.())
		return tree
	}
	/** Mount afresh: an empty hook table is the page opening on this projection. */
	const mount = (props) => { runtime.hooks.length = 0; return render(props) }
	/** Move the projection the way the host's mirror does, then let the form hear it. */
	const project = (next) => {
		Object.assign(projected, next)
		for (const listener of [...subscribers]) listener()
	}
	const settle = () => new Promise(resolve => setTimeout(resolve, 0))
	const nodes = (tree, match) => {
		const found = []
		const walk = (node) => {
			if (node === null || typeof node !== 'object') return
			if (Array.isArray(node)) { for (const child of node) walk(child); return }
			if (match(node)) found.push(node)
			walk(node.props?.children)
		}
		walk(tree)
		return found
	}
	const inputs = (tree) => nodes(tree, node => node.type === 'input')
	/** The two controls of one value, told apart by type rather than by order. */
	const sliders = (tree) => inputs(tree).filter(input => input.props.type === 'range')
	const boxes = (tree) => inputs(tree).filter(input => input.props.type === 'number')
	const buttons = (tree) => nodes(tree, node => node.type === 'button')
	const saveButton = (tree) => buttons(tree).find(node => String(node.props?.className).endsWith('-save'))
	const defaultsButton = (tree) => buttons(tree).find(node => !String(node.props?.className).endsWith('-save'))
	const status = (tree) => nodes(tree, node => node.props?.role === 'status')[0]?.props?.children ?? ''
	const shown = (tree) => boxes(tree).map(input => input.props.value).join(',')
	const sat = (tree) => sliders(tree).map(input => input.props.value).join(',')
	/** The value one control of one knob carries, by knob name. */
	const valueOf = (tree, list, key) => list(tree)[at(key)]?.props.value

	runtime.resetHooks()
	check('the summary cell renders nothing', occupant({ view: 'summary', scope }) === null)
	let tree = render()
	check('the form shows a slider and a box for every knob', sliders(tree).length === knobCount && boxes(tree).length === knobCount, `${sliders(tree).length} / ${boxes(tree).length}`)
	check('every field is labelled', nodes(tree, node => node.type === 'label').length === knobCount, String(inputs(tree).length))
	// Hovering a field has to say what the knob does, in the host's own words, and
	// say the range it takes — except for the two knobs whose range is off and on,
	// where the label already says so.
	const fields = nodes(tree, node => node.type === 'label')
	check('every field explains itself on hover', fields.every((node, index) => {
		const key = knobs.form[index]
		const [min, max] = knobs.bounds[key]
		const text = node.props?.title
		if (typeof text !== 'string' || !text.startsWith(knobs.hints[key] ?? '\u0000')) return false
		return min === 0 && max === 1 ? text === knobs.hints[key] : text.endsWith(` (${min}–${max})`)
	}), fields.map(node => String(node.props?.title)).join(' | '))
	check('the controls show the values the host serves', shown(tree) === servedValues && sat(tree) === servedValues, sat(tree))
	check('every control carries the range the host declares', knobs.form.every((key, index) => {
		const [min, max] = knobs.bounds[key]
		return sliders(tree)[index].props.min === min && sliders(tree)[index].props.max === max
			&& boxes(tree)[index].props.min === min && boxes(tree)[index].props.max === max
	}))
	check('Save is disabled while nothing has moved', saveButton(tree)?.props.disabled === true)

	// An edit is live: the stylesheet the shell is wearing takes the new duration
	// before the host is told anything. Two knobs move — one inside its range, one
	// past it — and both take the clamp the projection's own reader would apply.
	sliders(tree)[at('glowBreath')].props.onChange({ target: { value: '4.4' } })
	sliders(tree)[at('orbParticles')].props.onChange({ target: { value: '999' } })
	check('a slider repaints the shell before the host hears it',
		writes.length === 0 && tag?.textContent.includes('dsh-purifier-breathe 4.4s') === true,
		`${writes.length} write(s)`)
	tree = render()
	check('a slider past its range is held at the bound', valueOf(tree, sliders, 'orbParticles') === knobs.bounds.orbParticles[1], String(valueOf(tree, sliders, 'orbParticles')))
	check('Save wakes up once a value moves', saveButton(tree)?.props.disabled === false)

	// The projection is one round trip behind during a drag: the value it still
	// holds must not pull the knob back out from under the pointer.
	project({ value: { ...projected.value, orbParticles: 64 } })
	tree = render()
	check('a stale projection does not undo an edit in flight', valueOf(tree, sliders, 'orbParticles') === 200 && valueOf(tree, sliders, 'glowBreath') === 4.4, sat(tree))

	// The write follows on the debounce, as one mutation for both knobs, in the
	// form's row order, fenced with the revision the host holds now.
	runtime.advance(400)
	await settle()
	tree = render()
	check('the edits land as one write, clamped, in field order', JSON.stringify(writes.at(-1)) === JSON.stringify({
		ops: [{ op: 'set', path: ['orbParticles'], value: 200 }, { op: 'set', path: ['glowBreath'], value: 4.4 }],
		revision: 7,
	}), JSON.stringify(writes.at(-1)))
	check('an accepted write reports itself', status(tree) === 'Saved to the profile patch', status(tree))
	check('a write in flight keeps Save busy', saveButton(tree)?.props.disabled === false)

	// The echo is the host's copy of what was written: the queue retires, Save
	// goes quiet, and the form keeps showing it.
	project({ value: { ...projected.value, orbParticles: 200, glowBreath: 4.4 } })
	tree = render()
	check('the echo is the value the form shows', sat(tree) === values(key => projected.value[key] ?? knobs.defaults[key]), sat(tree))
	check('the echo leaves Save with nothing to do', saveButton(tree)?.props.disabled === true)

	// A refusal is not a lost edit — the value is already live — so it has to say
	// so and leave Save holding the retry.
	scope.mutate = (ops, revision) => { writes.push({ ops, revision }); return Promise.resolve(false) }
	sliders(tree)[at('glowDrift')].props.onChange({ target: { value: '9' } })
	tree = render()
	runtime.advance(400)
	await settle()
	tree = render()
	check('a refused write says so', status(tree) === 'The host refused the write', status(tree))
	check('a refused write stays live, and Save carries the retry',
		valueOf(tree, sliders, 'glowDrift') === 9 && saveButton(tree)?.props.disabled === false,
		`${sat(tree)} / ${saveButton(tree)?.props.disabled}`)
	const refused = writes.length
	saveButton(tree).props.onClick()
	check('Save writes what is queued without waiting for the debounce', writes.length === refused + 1, `${writes.length} writes`)

	// Clearing a field is not a request to write a zero.
	scope.mutate = (ops, revision) => { writes.push({ ops, revision }); return Promise.resolve(true) }
	const queued = writes.length
	boxes(tree)[at('orbSpin')].props.onChange({ target: { value: '' } })
	tree = render()
	runtime.advance(400)
	await settle()
	tree = render()
	check('an emptied field asks for no write', writes.length === queued && valueOf(tree, boxes, 'orbSpin') === '', `${writes.length} writes`)

	// The declared defaults are one press away, and they are applied the way any
	// other edit is: live, then written.
	defaultsButton(tree).props.onClick()
	tree = render()
	check('the defaults button applies the declared defaults', sat(tree) === defaultValues, sat(tree))
	runtime.advance(400)
	await settle()
	check('the defaults land as one write', writes.length === queued + 1, `${writes.length} writes`)

	// A namespace the host has not served yet, and one it serves read-only: both
	// open with the form dead, and each says which it is.
	project({ status: 'unavailable' })
	tree = mount()
	check('a namespace the host has not served yet waits', status(tree) === 'Waiting for the host configuration…' && saveButton(tree)?.props.disabled === true, status(tree))
	project({ status: 'ready', writable: false })
	tree = mount()
	check('a read-only namespace opens with the whole form disabled', inputs(tree).every(input => input.props.disabled === true) && buttons(tree).every(node => node.props.disabled === true))
	check('a read-only namespace says so', status(tree) === 'This configuration is read-only here', status(tree))

	project({ writable: true })
	tree = mount({ view: 'summary' })
	check('mounting for a summary reads nothing back', tree === null)
	for (const cleanup of cleanups) cleanup?.()
}

/**
 * Assert the host half against the two consumers that read its Config. The
 * Loader calls `Config['~standard'].validate`; the settings service takes any
 * Config with a `toJSON`, then duck-types it — `meta.volatile`, `type`, `dict` —
 * and rehydrates each live field with `new z(field.toJSON())`. A Config that
 * fails either one silently loses its form, or throws inside `describe()` and
 * takes the whole settings document with it, so both are driven here through the
 * app's own schemastery.
 * @param profile - profile directory whose node_modules carries schemastery.
 */
async function checkHostConfig(profile) {
	const host = await import(pathToFileURL(path.join(here, 'lib/index.js')).href)
	const { Config } = host
	check('the host half declares a Config', Config !== undefined && typeof Config.toJSON === 'function')
	check('the Loader gate passes', 'toJSON' in Config && typeof Config['~standard']?.validate === 'function')

	const empty = Config['~standard'].validate(undefined).value
	const knobs = readClientKnobs()
	check('an unconfigured plugin gets every default', Object.keys(empty).length === knobs.form.length
		&& knobs.form.every(key => empty[key] === knobs.defaults[key]), JSON.stringify(empty))
	const clamped = Config['~standard'].validate({ orbSpin: 99, orbParticles: 1, glowBreath: 'nope', botYaw: 4.2 }).value
	check('out-of-range values are clamped, unusable ones fall back', clamped.orbSpin === 8 && clamped.orbParticles === 12 && clamped.glowBreath === 2.6 && clamped.botYaw === 4.2, JSON.stringify(clamped))
	checkKnobTables(Config.toJSON())

	let z
	try {
		z = createRequire(path.join(profile, 'node_modules', 'package.json'))('@deepseek-ai/schemastery')
	} catch {
		lines.push(`skip  host Config form — no schemastery under ${profile}`)
		return
	}
	/** The settings service's own filter, copied from its `volatileForm`. */
	const volatileForm = (schema) => {
		if (schema.meta.volatile) return new z(schema.toJSON())
		if (schema.type !== 'object') return undefined
		const dict = Object.fromEntries(Object.entries(schema.dict ?? {}).flatMap(([key, child]) => {
			const field = volatileForm(child)
			return field === undefined ? [] : [[key, field]]
		}))
		return Object.keys(dict).length === 0 ? undefined : z.object(dict)
	}
	let form
	try {
		form = volatileForm(Config)
	} catch (error) {
		check('the settings projection can read the Config', false, error.message)
		return
	}
	const json = form?.toJSON()
	const dict = json === undefined ? {} : json.refs[String(json.uid)].dict
	check('the settings projection builds a form', Object.keys(dict).length === readClientKnobs().form.length, Object.keys(dict).join(', '))
	const spin = json === undefined ? undefined : json.refs[String(dict.orbSpin)].meta
	check('every field is live-editable and labelled', spin?.volatile === true && spin?.min === 0 && spin?.max === 8 && typeof spin?.description === 'string', JSON.stringify(spin))

	// The service rehydrates every field with its own schemastery copy and then
	// walks the result deleting `meta.volatile`. A field whose descriptor hands
	// out the declaration's own meta object therefore loses the flag the first
	// time anything describes it, and the namespace disappears from every later
	// projection — with no error anywhere, because nothing else reads the flag.
	// This is the one failure that only shows up in a running app, on the second
	// describe, so the walk is reproduced here.
	const rehydrated = new z(Config.dict.orbSpin.toJSON())
	delete rehydrated.meta.volatile
	check('a rehydrated field leaves the declaration alone', Config.dict.orbSpin.meta.volatile === true)
	check('the form still builds after a describe', volatileForm(Config) !== undefined)
}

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
 * Assert that the knobs come from the settings projection: the stylesheet carries
 * the projected durations, a change rewrites the tag in place, and the declared
 * defaults stand when there is no settings provider.
 * @param tag - the installed style tag.
 * @param runtime - the stubbed window and document.
 * @param projected - the projected settings value the checks move.
 * @param subscribers - the scope's listeners.
 */
function checkTuning(tag, runtime, projected, subscribers) {
	const body = tag?.textContent ?? ''
	check('the stylesheet carries the declared defaults', body.includes('2.6s ease-in-out infinite') && body.includes('7s ease-in-out infinite alternate'))
	check('the bundle follows the projected settings', subscribers.length > 0, `${subscribers.length} listener(s)`)
	projected.value = { glowBreath: 4.5, glowDrift: 0.9 }
	for (const listener of subscribers) listener()
	const updated = runtime.document.head.children[0]?.textContent ?? ''
	check('a projected change rewrites the stylesheet in place', updated.includes('4.5s ease-in-out infinite') && updated.includes('0.9s ease-in-out infinite alternate'), updated.slice(updated.indexOf('animation:'), updated.indexOf('animation:') + 60).replace(/\s+/g, ' '))
	check('rewriting keeps one tag', runtime.document.head.children.length === 1, String(runtime.document.head.children.length))
	projected.value = { glowBreath: 'nonsense', glowDrift: null }
	for (const listener of subscribers) listener()
	check('a value the projection cannot use is ignored', (runtime.document.head.children[0]?.textContent ?? '').includes('4.5s ease-in-out infinite'))
	// Out of range is not the same as unusable: the form's own bounds are applied
	// here too, so a hand-written patch cannot write an `animation` declaration
	// the CSS parser drops, which would silently stop the glow animating.
	projected.value = { glowBreath: 99, glowDrift: -5 }
	for (const listener of subscribers) listener()
	const held = runtime.document.head.children[0]?.textContent ?? ''
	check('an out-of-range duration is held at the form bound', held.includes('12s ease-in-out infinite') && held.includes('0s ease-in-out infinite alternate'), held.slice(held.indexOf('animation:'), held.indexOf('animation:') + 70).replace(/\s+/g, ' '))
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
	check('the mobile entry overrides the inline button box', css.includes('width: 28px !important') && css.includes('height: 28px !important'))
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
	// and the label qualifies it so the rail keeps the shipped control.
	check('the bar is reached through the column that owns it', bar.includes(`[class*='_sidebarCol']`))
	check('every rule on the bar is scoped to the expanded label', rules.every(rule => rule.includes(':has(')), `${rules.length} rule(s)`)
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
	check('the panel step is left to the dialogs that own it', bare.includes('--dsw-radius-panel') === false)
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
	check('the mode is marked by its ink, not by a chip', surface.test(mode) === false && mode.includes('letter-spacing'), mode.replace(/\s+/g, ' '))
	check('the stop name is separated the way the shell separates its items',
		css.includes('.dsh-purifier-vim-detail:not(:empty)::before') && css.includes('var(--dsw-alias-separator-primary'))
}

/**
 * Assert the composer's round action button. The shell paints the send arrow and
 * the stop square in the info fill — the one chromatic control left in an
 * otherwise neutral composer — and draws the stop glyph as a squat rounded rect.
 * The stylesheet takes away both, and has to do it without touching the controls
 * the card's other slots register.
 * @param css - the stylesheet text the browser receives.
 */
function checkComposerButton(css) {
	// Every rule that names the action button, prelude and declarations.
	const rules = [...css.matchAll(/[^{}]*\[class\*='_primary'\][^{}]*\{[^}]*\}/g)].map(match => match[0])
	const send = rules.filter(rule => !rule.includes(':has(')).join('\n')
	const stop = rules.filter(rule => rule.includes(':has(')).join('\n')
	check('the stylesheet reaches the composer button', rules.length === 6, `${rules.length} rule(s)`)
	// Two steps, and both are needed: "primary" is declared by five packages, and
	// the composer card holds slots registered by others still.
	check('every rule on the button is scoped to the card', rules.every(rule => rule.includes('[data-composer-card]')))
	check('every rule on the button is scoped to the controls row', rules.every(rule => rule.includes(`[class*='_standardControls'] ~`)))
	check('the send button leaves the info fill for the contrast pair', send.includes('var(--dsw-alias-button-contrast-fill') && send.includes('var(--dsw-alias-label-primary-foreground'))
	check('the send button hovers on the pair\'s own step', send.includes('var(--dsw-alias-button-primary-hover'))
	// Four rules, one per job: the disc, its hover, the hidden glyph, the square.
	check('the stop button is the one carrying the stop glyph', [...stop.matchAll(/:has\(> svg > rect\)/g)].length === 4, `${[...stop.matchAll(/:has\(> svg > rect\)/g)].length} rule(s)`)
	check('the stop button takes the ghosted disc', stop.includes('var(--dsw-alias-button-ghost-active-fill'))
	check('the stop button keeps its edge on a hairline', stop.includes('box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l4'))
	check('the stop button draws its glyph in the label ink', stop.includes('var(--dsw-alias-label-primary,'))
	check('the stop button hovers on the ghost pair\'s own step', stop.includes('var(--dsw-alias-button-ghost-active-hover'))
	check('the shipped stop glyph is hidden, not restyled', stop.includes('> svg') && stop.includes('display: none'))
	check('the stop glyph is redrawn as a square in the glyph colour', stop.includes('width: 9px') && stop.includes('height: 9px') && stop.includes('border-radius: 2.5px') && stop.includes('background: currentColor'))
	check('the composer button borrows the shell\'s tokens', rules.every(rule => !/(background|color|box-shadow):\s*(#|rgb|rgba)/.test(rule)))
	check('no rule names the info fill it replaces', css.includes('--dsw-alias-button-info-fill') === false)
}

/**
 * Assert the activity orb: the shipped ring must be hidden, and the painter must
 * actually draw a depth-shaded sphere that turns.
 *
 * The canvas stub records every arc, so a frame is read back as geometry: where
 * the particles landed, how large they were, and how bright each one was drawn.
 * @param css - the stylesheet text the browser receives.
 * @param effect - the orb painter's effect callback, as `apply` registered it.
 * @param runtime - the stubbed window, document, canvas and clock.
 * @param projected - the settings value the checks move.
 * @param subscribers - the scope's listeners, called after `projected` moves.
 */
function checkOrb(css, effect, runtime, projected, subscribers) {
	check('the shipped ring gives way to the orb', css.includes(`[class*='_spinnerTrack']`) && css.includes(`[class*='_spinnerArc']`) && css.includes('display: none'))
	check('the orb canvas is decoration, fixed over the loader', css.includes('.dsh-purifier-orb') && css.includes('pointer-events: none'))
	const cleanup = effect()
	runtime.tick(0)
	const canvas = runtime.document.body.children.find(el => el.tagName === 'canvas')
	check('one canvas per visible loader', runtime.document.body.children.filter(el => el.tagName === 'canvas').length === 1, String(runtime.document.body.children.length))
	check('the canvas is aria-hidden', canvas?.attributes['aria-hidden'] === 'true')
	check('the canvas backs the loader box at device resolution', canvas?.width === 28 && canvas?.height === 28, `${canvas?.width}x${canvas?.height}`)
	check('the canvas sits over the loader', String(canvas?.style.transform).startsWith('translate('), String(canvas?.style.transform))

	const frame = () => { canvas.dots = []; canvas.colours = []; canvas.alphas = []; runtime.tick(runtime.now) }

	// A knob the form would refuse must not be able to break the drawing: the
	// count floors at the form's own minimum instead of building a lattice from
	// whatever the projection carried (one particle is a division by zero).
	projected.value = { orbParticles: 1 }
	subscribers.forEach(listener => listener())
	frame()
	check('an out-of-range particle count falls back to the form floor', canvas.dots.length > 4 && canvas.dots.length <= 12, `${canvas.dots.length} dots`)
	projected.value = { orbParticles: 48 }
	subscribers.forEach(listener => listener())
	frame()

	runtime.now = 1000
	frame()
	const dots = canvas.dots.slice()
	const colours = canvas.colours.slice()
	const alphas = canvas.alphas.slice()
	check('a frame draws a sphere of particles', dots.length > 20 && dots.length < 48, String(dots.length))
	check('every particle lands inside the box', dots.every(d => d.x >= 0 && d.x <= 28 && d.y >= 0 && d.y <= 28), `${Math.min(...dots.map(d => d.x))}..${Math.max(...dots.map(d => d.x))}`)
	check('particles vary in size with depth', Math.max(...dots.map(d => d.r)) > Math.min(...dots.map(d => d.r)) * 1.5, `${Math.min(...dots.map(d => d.r)).toFixed(2)}..${Math.max(...dots.map(d => d.r)).toFixed(2)}`)
	// The depth cue is opacity, not darkening: every particle keeps the accent,
	// so nothing on the rim reads as a dark speck against the sidebar.
	check('the far side fades instead of darkening', new Set(colours).size === 1 && Math.max(...alphas) > Math.min(...alphas) * 2, `${Math.min(...alphas).toFixed(2)}..${Math.max(...alphas).toFixed(2)}`)
	check('the accent is the resolved theme colour', colours[0] === 'rgb(122,170,255)', String(colours[0]))

	const before = dots.map(d => d.x)
	runtime.now = 1900
	frame()
	check('the sphere turns', canvas.dots.some((d, i) => Math.abs(d.x - before[i]) > 0.5), 'particles moved between frames')

	// How fast it turns is the one thing a still frame cannot show. Over 0.1s a
	// particle travels less than the lattice spacing, so the nearest-neighbour
	// distance between two frames is that travel: measured 0.86px at the old
	// un-scaled rate and 1.44px at the current one, which is what this floor
	// separates.
	runtime.now = 2000
	frame()
	const atTwo = canvas.dots.map(d => ({ x: d.x, y: d.y }))
	runtime.now = 2100
	frame()
	const travel = atTwo.map(p => Math.min(...canvas.dots.map(q => Math.hypot(p.x - q.x, p.y - q.y))))
	const meanTravel = travel.reduce((sum, v) => sum + v, 0) / travel.length
	const spin = readClientKnobs().defaults.orbSpin
	check('the orb spins at its configured rate', meanTravel > 1.15, `${meanTravel.toFixed(2)}px per 0.1s at orbSpin ${spin}, one turn per ${(2 * Math.PI / spin).toFixed(1)}s`)

	// The tick that keeps the canvases over their loaders also runs when there is
	// no loader at all. Nothing is drawn then, so nothing should be read either:
	// resolving the accent forces a style resolution and must wait for an orb.
	const reads = runtime.readStyles
	runtime.loaders = []
	runtime.window.emit('scroll', {})
	runtime.tick(runtime.now)
	check('a loader that goes away takes its canvas with it', runtime.document.body.children.filter(el => el.tagName === 'canvas').length === 0, String(runtime.document.body.children.length))
	check('nothing on screen means no accent read', runtime.readStyles === reads, `${reads} -> ${runtime.readStyles}`)
	runtime.loaders = [runtime.loader]
	runtime.window.emit('scroll', {})
	runtime.tick(runtime.now)
	check('a loader that comes back gets its canvas back', runtime.document.body.children.filter(el => el.tagName === 'canvas').length === 1, String(runtime.document.body.children.length))

	cleanup()
	check('unmounting removes the canvases and the animation', runtime.document.body.children.length === 0, String(runtime.document.body.children.length))
}

/**
 * Drive the bot and read back what it drew.
 *
 * React is not rendered here: the stubs hand each ref its node (as React does
 * before effects), collect the effects for this check to run, and let the
 * animation clock advance by hand, so the geometry under test is the geometry
 * the module computes.
 * @param runtime - the stubbed window, document, React and animation clock.
 * @param BrandBot - the occupant the plugin registered.
 */
function checkBot(runtime, BrandBot) {
	const tree = BrandBot({ size: 24 })
	check('the occupant renders an svg mark', tree?.type === 'svg', String(tree?.type))
	check('the mark hides itself from assistive technology', tree?.props?.['aria-hidden'] === 'true')
	const [defs, ball] = tree?.props?.children ?? []
	const mask = defs?.props?.children
	const [maskBall, eyeA, eyeB] = mask?.props?.children ?? []
	check('the ball is a circle in the theme ink', ball?.type === 'circle' && ball?.props?.fill === 'currentColor')
	check('the eyes are holes punched by a mask', typeof ball?.props?.mask === 'string' && ball.props.mask.includes(mask?.props?.id) === true)
	check('the mask fills the ball and clears the eyes', maskBall?.props?.fill === '#fff' && eyeA?.props?.fill === '#000' && eyeB?.props?.fill === '#000')
	check('both eyes carry the same outline', typeof eyeA?.props?.d === 'string' && eyeA.props.d === eyeB?.props?.d && eyeA.props.d.startsWith('M'))
	check('the mask id is safe for a url() reference', /^purifier-bot-[A-Za-z0-9_-]+$/.test(String(mask?.props?.id)), String(mask?.props?.id))

	// React runs effects after mounting and keeps what they return.
	const cleanup = runtime.effects.at(-1)?.()
	check('mounting starts the pointer listeners', runtime.listeners.pointermove === 1 && runtime.listeners.pointerleave === 1, JSON.stringify(runtime.listeners))

	/** Aim at a client point (or lose the pointer), then run exactly one frame. */
	const at = (pointer, now) => {
		// The idle drift, the blink schedule and the pointer follow are all
		// functions of a clock that only moves forward; a check that rewinds it
		// would compare two frames the module never draws.
		if (now <= runtime.now) throw new Error(`the animation clock went backwards: ${runtime.now} -> ${now}`)
		if (pointer === null) runtime.document.emit('pointerleave', {})
		else runtime.window.emit('pointermove', { pointerType: 'mouse', clientX: pointer.x, clientY: pointer.y })
		runtime.now = now
		runtime.frame(now)
		const read = (attrs) => {
			const parts = /matrix\(([^)]*)\)/.exec(attrs.transform ?? '')?.[1].split(',').map(Number)
			const [a, b, c, d, tx, ty] = parts ?? []
			return { a, b, c, d, tx, ty, opacity: attrs.opacity, placed: parts !== undefined }
		}
		const [first, second] = runtime.eyes.map(node => node.attributes)
		return { near: read(first), far: read(second) }
	}

	// Each check owns its timeline: the orb check left the clock where its own
	// frames ended, and the gaze guard below only moves forward.
	runtime.now = 0
	const centre = { x: runtime.window.innerWidth / 2, y: runtime.window.innerHeight / 2 }
	// 1.0s is outside the schedule's first blink (1.40s), so this frame is the
	// open-eyed reference the others are compared against.
	const middle = at(centre, 1000)
	check('a centered pointer places both eyes', middle.near.placed && middle.far.placed, String(middle.near.tx))
	check('eyes are opaque well inside the limb', middle.near.opacity === '1', middle.near.opacity)
	check('the eyes are separated across the face', middle.near.tx < middle.far.tx, `${middle.near.tx} / ${middle.far.tx}`)
	check('the tangent frame leans, as the reference pose does', Math.abs(middle.near.b) > 0.05 && Math.abs(middle.near.b) < 1, String(middle.near.b))

	const right = at({ x: runtime.window.innerWidth, y: centre.y }, 2000)
	check('looking right moves the eyes right', right.near.tx > middle.near.tx, `${middle.near.tx} -> ${right.near.tx}`)

	const lost = at(null, 2100)
	check('a lost pointer settles back toward the rest pose', lost.near.tx < right.near.tx, `${right.near.tx} -> ${lost.near.tx}`)

	const down = at({ x: centre.x, y: runtime.window.innerHeight }, 3000)
	check('looking down moves the eyes down', down.near.ty > middle.near.ty, `${middle.near.ty} -> ${down.near.ty}`)

	// Settle the follow on one pointer: twelve frames is past the exponential's
	// tail, so the two blink samples differ by the lid alone.
	for (let i = 0; i < 12; i++) at(centre, 3100 + i * 100)
	// The schedule's second blink runs 5.217s to 5.397s; 5.200 is just before it
	// and 5.307 is halfway through, where the lid is at its narrowest.
	const open = at(centre, 5200)
	const shut = at(centre, 5307)
	check('a blink squashes the tangent frame vertically', Math.abs(shut.near.d) < Math.abs(open.near.d) * 0.5, `${open.near.d} -> ${shut.near.d}`)
	check('a blink leaves the tangent frame width alone', Math.abs(shut.near.a - open.near.a) < 0.05 && Math.abs(shut.near.c - open.near.c) < 0.05, `${open.near.a},${open.near.c} -> ${shut.near.a},${shut.near.c}`)
	// Tolerance in user units of a 224-unit canvas: the idle drift still moves
	// the gaze slightly between any two frames, and a blink moves it not at all.
	check('a blink does not move the eye', Math.abs(shut.near.tx - open.near.tx) < 3 && Math.abs(shut.near.ty - open.near.ty) < 3, `${open.near.tx},${open.near.ty} -> ${shut.near.tx},${shut.near.ty}`)

	// The mark's box is read once as the effect installs, and then only at the top
	// of a frame that follows a move. A pointer event must not read layout: they
	// arrive far more often than frames, and each read forces a reflow.
	const host = runtime.host
	const rects = host.rects
	runtime.now = 6000
	runtime.frame(6000)
	check('a frame with nothing to re-measure reads no layout', host.rects === rects, `${rects} -> ${host.rects}`)
	for (let i = 0; i < 5; i++) runtime.window.emit('pointermove', { pointerType: 'mouse', clientX: 300 + i, clientY: 300 })
	check('a burst of pointer events reads no layout', host.rects === rects, `${rects} -> ${host.rects}`)
	runtime.now = 6100
	runtime.frame(6100)
	check('the frame after a move re-measures exactly once', host.rects === rects + 1, `${rects} -> ${host.rects}`)

	// A frame that changes nothing writes nothing. The clock is the pose: the same
	// instant twice is the same draw, so the second frame must not touch the DOM.
	const writes = runtime.eyes.map(node => node.writes)
	runtime.frame(6100)
	check('a repeated pose writes no attributes', runtime.eyes.every((node, i) => node.writes === writes[i]), runtime.eyes.map((node, i) => `${writes[i]} -> ${node.writes}`).join(', '))

	cleanup()
	check('unmounting drops the pointer listeners', runtime.listeners.pointermove === 0 && runtime.listeners.pointerleave === 0, JSON.stringify(runtime.listeners))
}

/**
 * Assert the logo: the activity orb stopped at its still frame, in the two files
 * this package ships it as.
 *
 * The particles are read back out of the files rather than off a rendered
 * element, because a file is all there is — `package.json` hands `icon.svg` to
 * the shell's plugin inventory, which draws it in the Installed list, on the
 * bundle's card and on its page without ever mounting this bundle in a page.
 * @param files - the module's own `logoFiles()`.
 */
function checkLogoFiles(files) {
	const names = Object.keys(files)
	check('the package ships two logo files', names.join(',') === 'icon.svg,docs/logo.svg', names.join(', '))
	const icon = files['icon.svg'] ?? ''
	const page = files['docs/logo.svg'] ?? ''
	// The tile the icon lands in follows the app's theme while the media query
	// follows the system's, and the two can disagree: the icon carries one blue
	// that reads on either ground, and only the page's copy carries the pair.
	check('the icon carries one ink, and the page both',
		icon.includes('<g fill="#4176e6">') && icon.includes('prefers-color-scheme') === false
		&& page.includes('g{fill:#4176e6}') && page.includes('@media (prefers-color-scheme:dark){g{fill:#7aaaff}}'))

	const circles = /<circle cx="([-\d.]+)" cy="([-\d.]+)" r="([-\d.]+)" opacity="([\d.]+)"\/>/g
	const read = (text) => [...text.matchAll(circles)].map(match => ({
		cx: Number(match[1]), cy: Number(match[2]), r: Number(match[3]), a: Number(match[4]), raw: match.slice(1).join(','),
	}))
	const dots = read(icon)
	const inPage = read(page)
	check('the page\'s copy is the icon\'s particles, in the same order',
		dots.length > 0 && inPage.map(dot => dot.raw).join(' ') === dots.map(dot => dot.raw).join(' '),
		`${dots.length} in the icon, ${inPage.length} in the page`)

	// The cull is the orb's own: the far side of the lattice is dropped, so a
	// 48-particle sphere draws fewer than 48 of them.
	check('the logo draws the near side of the lattice', dots.length > 30 && dots.length < 48, `${dots.length} particles`)
	check('every particle is a circle inside the box',
		dots.every(dot => dot.cx - dot.r > 0 && dot.cx + dot.r < 64 && dot.cy - dot.r > 0 && dot.cy + dot.r < 64),
		`${Math.min(...dots.map(d => d.cx - d.r)).toFixed(2)}..${Math.max(...dots.map(d => d.cx + d.r)).toFixed(2)}`)
	// Depth is carried by size and opacity together, which is what makes the flat
	// circles read as a ball: the small ones are the faint ones, and both bands
	// are the cull's own.
	const byDepth = [...dots].sort((a, b) => a.r - b.r)
	check('the far particles are the small, faint ones',
		byDepth.every((dot, i) => i === 0 || dot.a >= byDepth[i - 1].a)
		&& byDepth[0].r > 2.4 && byDepth.at(-1).r < 4.8
		&& byDepth[0].a > 0.37 && byDepth.at(-1).a <= 1,
		`r ${byDepth[0].r}..${byDepth.at(-1).r}, opacity ${byDepth[0].a}..${byDepth.at(-1).a}`)

	// The frame is a measurement: the still phase is the one a sweep found the
	// smallest hole in the ball at, and the hole is recomputed here from the
	// particles the files carry. Its worst distance from a point of the silhouette
	// to the nearest particle edge measures 0.153 of the ball's radius; the
	// lattice's worst frames reach 0.219, so the bar sits between.
	const hole = (steps) => {
		const ball = 64 * 0.43
		let worst = 0
		for (let iy = 0; iy <= steps; iy++) {
			for (let ix = 0; ix <= steps; ix++) {
				const x = -1 + (2 * ix) / steps
				const y = -1 + (2 * iy) / steps
				if (x * x + y * y > 1) continue
				let nearest = Infinity
				for (const dot of dots) {
					const dx = (dot.cx - 32) / ball - x
					const dy = (dot.cy - 32) / ball - y
					nearest = Math.min(nearest, Math.hypot(dx, dy) - dot.r / ball)
				}
				worst = Math.max(worst, nearest)
			}
		}
		return worst
	}
	const measured = hole(80)
	check('the still frame is one of the low-hole ones', measured < 0.17,
		`${measured.toFixed(3)} of the ball's radius at the worst point, against 0.219 for the lattice's worst frames`)

	// And the files on disk are those files. `--write-logo` writes them instead of
	// comparing, which is how they are produced: neither is edited by hand.
	if (process.argv.includes('--write-logo')) {
		for (const [name, contents] of Object.entries(files)) fs.writeFileSync(path.join(here, name), contents)
		check('both logo files written from the module', true, names.join(', '))
		return
	}
	for (const [name, contents] of Object.entries(files)) {
		const at = path.join(here, name)
		const onDisk = fs.existsSync(at) ? fs.readFileSync(at, 'utf8') : ''
		check(`${name} is the file the module writes`, onDisk === contents,
			onDisk === '' ? 'the file is missing' : `${onDisk.length} bytes on disk vs ${contents.length} generated; rerun with --write-logo`)
	}
}

/**
 * Drive the vim layer against a fixture page.
 *
 * React is not rendered here either — the layer is plain DOM code, so what these
 * checks drive is its real capture-phase listener, its real dispatcher, and the
 * rects it puts its cursor over. The page is five stops across two of the
 * frame's three columns, the composer the shell keeps focused, and one row that
 * has a control of its own to go into.
 * @param runtime - the stubbed DOM, with the vim fixture API on it.
 * @param install - the effect the browser half installed for the layer.
 * @param ctx - the stubbed client context the effect is mounted with.
 * @param settings - the settings projection, so a knob can be moved under it.
 * @param seat - the occupant the bundle registers in the composer dock.
 */
function checkVim(runtime, install, ctx, settings, seat) {
	const { projected, subscribers, serve } = settings
	const document = runtime.document

	/** One fixture stop: a button at a rect, in one of the frame's columns. */
	const stop = (left, top, pane, label) => {
		const node = document.createElement('button')
		const rect = { left, top, width: 80, height: 20 }
		node.rect = rect
		node.getBoundingClientRect = () => rect
		node.closest = (selector) => (selector === VIM_PANES[pane] ? { pane } : null)
		node.matches = (selector) => selector === 'button'
		node.setAttribute('aria-label', label)
		return node
	}

	const composer = document.createElement('div')
	composer.matches = (selector) => selector === '[data-composer-input]'
	runtime.serve('[data-composer-input]', [composer])

	const stops = runtime.stops
	stops.push(
		stop(40, 100, 0, 'Session A'),
		stop(40, 140, 0, 'Session B'),
		stop(40, 180, 0, 'Session C'),
		stop(400, 100, 1, 'Message one'),
		stop(400, 300, 1, 'Message two'),
	)

	const dispose = install(ctx)
	// The knob watch arrives through the settings provider, the way it does in
	// the app: the bundle injects the service rather than reading it eagerly, so
	// the watch exists only once the service has been served.
	serve()
	const overlays = () => document.body.children.filter(child => child.className === 'dsh-purifier-vim')
	check('the layer adds one overlay to the body', overlays().length === 1, String(overlays().length))
	const layer = overlays()[0]
	const part = (name) => layer?.children.find(child => child.className === `dsh-purifier-vim-${name}`)
	const cursor = part('cursor')
	const statusBox = part('status')
	const modeChip = statusBox?.children[0]
	const detail = statusBox?.children[1]
	const badges = () => (part('hints')?.children ?? []).filter(badge => badge.style.display !== 'none')
	check('the overlay carries a cursor, a status line and a help panel',
		cursor !== undefined && statusBox !== undefined && part('help') !== undefined)
	check('the help panel starts closed', part('help')?.style.display === 'none', String(part('help')?.style.display))

	// The shell's composer dock renders a list slot and the bundle occupies it:
	// the occupant publishes the box it renders, and the layer moves the status
	// line into it, so the mode reads in the shell's own row instead of in a
	// pill over the page. A blank session renders no dock, and the line stays
	// where it was.
	const seatTree = seat({})
	check('the dock seat renders one box for the line',
		seatTree?.type === 'div' && String(seatTree?.props?.className).endsWith('-seat'), String(seatTree?.props?.className))
	const seatBox = seatTree?.props?.ref?.current
	const dropSeat = runtime.effects.at(-1)?.()
	check('the status line moves into the seat', statusBox?.parent === seatBox)
	check('the line leaves the overlay with it', part('status') === undefined)
	dropSeat()
	check('losing the dock puts the line back in the overlay', statusBox?.parent === layer && part('status') === statusBox)

	// Two seats can be mounted across a shell transition, and the older one may
	// unmount last: only the seat the line is in can take it back out.
	const firstSeat = seat({})?.props?.ref?.current
	const firstDrop = runtime.effects.at(-1)?.()
	const secondSeat = seat({})?.props?.ref?.current
	const secondDrop = runtime.effects.at(-1)?.()
	check('a second seat takes the line', statusBox?.parent === secondSeat)
	firstDrop()
	check('an older seat leaving does not take the line with it', statusBox?.parent === secondSeat)
	secondDrop()
	check('the last seat leaving parks the line again', statusBox?.parent === layer)

	// The help is a panel the mode owns: `?` opens it, Escape closes it, and
	// nothing else paints it.
	runtime.key('Slash', { shiftKey: true, key: '?' })
	check('? opens the help panel', part('help')?.style.display === '' && modeChip?.textContent === 'HELP', `${part('help')?.style.display} / ${modeChip?.textContent}`)
	runtime.key('Escape')
	check('leaving the help closes the panel again',
		part('help')?.style.display === 'none' && modeChip?.textContent === 'NORMAL', `${part('help')?.style.display} / ${modeChip?.textContent}`)
	check('the layer listens for keys before the shell does', runtime.windowListeners().keydown === 1, JSON.stringify(runtime.windowListeners()))

	// The fixture page arrives after the mount, and the stub has no
	// MutationObserver to notice, so the layer is told to re-read — which is the
	// binding a real user has for exactly this.
	runtime.key('KeyR')
	check('the layer starts in NORMAL', modeChip?.textContent === 'NORMAL', String(modeChip?.textContent))
	check('the cursor starts on the first stop', cursor?.style.transform === 'translate(40px, 100px)', String(cursor?.style.transform))

	runtime.key('KeyJ')
	check('j moves to the next stop', cursor?.style.transform === 'translate(40px, 140px)', String(cursor?.style.transform))
	// The line falls back to the position as soon as the next key arrives: the
	// note `r` raised is the key before this one.
	check('the status line names the stop it is on',
		String(detail?.textContent).includes('2/5') && String(detail?.textContent).includes('Session B'), String(detail?.textContent))
	check('j stays inside the column it started in', String(detail?.textContent).includes('2/5'), String(detail?.textContent))
	runtime.key('KeyK')
	check('k moves back', cursor?.style.transform === 'translate(40px, 100px)', String(cursor?.style.transform))

	runtime.key('Digit3')
	runtime.key('KeyJ')
	check('a count multiplies the move, and the column hands over at its end',
		cursor?.style.transform === 'translate(400px, 100px)', String(cursor?.style.transform))

	runtime.key('KeyG', { shiftKey: true })
	check('G lands on the last stop', cursor?.style.transform === 'translate(400px, 300px)', String(cursor?.style.transform))
	runtime.key('KeyG')
	runtime.key('KeyG')
	check('gg lands on the first stop', cursor?.style.transform === 'translate(40px, 100px)', String(cursor?.style.transform))

	// Hints are assigned in reading order, so the labels follow the eye rather
	// than the markup: A and Message one share a row, and A is the leftward one.
	runtime.key('KeyF')
	check('f labels every stop', badges().length === 5, String(badges().length))
	check('the labels run in reading order, from the home row out',
		badges().map(badge => badge.textContent).join('') === 'asdfg', badges().map(badge => badge.textContent).join(''))
	runtime.key('KeyD')
	check('typing a label presses its stop, without a second key', stops[1].clicks === 1, String(stops[1].clicks))
	check('the labels go away with the hint session', badges().length === 0, String(badges().length))

	runtime.key('KeyI')
	check('i puts the caret in the composer', composer.focuses === 1, String(composer.focuses))
	check('the status line says INSERT', modeChip?.textContent === 'INSERT', String(modeChip?.textContent))
	const typing = runtime.key('KeyJ')
	check('INSERT hands the key to the app', typing.defaultPrevented === false && typing.stopped !== true)
	const leaving = runtime.key('Escape')
	check('Escape leaves INSERT and still reaches the shell', modeChip?.textContent === 'NORMAL' && leaving.defaultPrevented === false)

	// A pointer on a field the shell focused is the shell asking for text.
	const field = document.createElement('input')
	field.matches = (selector) => selector === '[data-composer-input]' ? false : selector.includes('input')
	field.closest = (selector) => (selector.includes('input') ? field : null)
	runtime.pointer(field)
	check('a press inside a text field takes INSERT', modeChip?.textContent === 'INSERT', String(modeChip?.textContent))
	runtime.key('Escape')

	// A row is one stop; the controls it holds are the level under it.
	const row = stop(40, 400, 0, 'Project')
	const inner = stop(60, 420, 0, 'Project action')
	row.querySelectorAll = () => [inner]
	stops.push(row)
	runtime.key('KeyR')
	runtime.key('KeyG', { shiftKey: true })
	check('a container is one stop of its own', cursor?.style.transform === 'translate(40px, 400px)', String(cursor?.style.transform))
	runtime.key('KeyL')
	check('l goes into the stop', cursor?.style.transform === 'translate(60px, 420px)', String(cursor?.style.transform))
	runtime.key('KeyH')
	check('h comes back out', cursor?.style.transform === 'translate(40px, 400px)', String(cursor?.style.transform))

	// The knob is the other writer of `live`: a projection that turns the layer
	// off has to stop it taking keys at once, not on the next mount.
	projected.value = { ...(projected.value ?? {}), vimEnabled: 0 }
	for (const listener of [...subscribers]) listener()
	check('the knob turns the layer off', statusBox?.style.display === 'none', String(statusBox?.style.display))
	check('a turned-off layer takes no keys', runtime.key('KeyJ').defaultPrevented === false)
	projected.value = { ...(projected.value ?? {}), vimEnabled: 1 }
	for (const listener of [...subscribers]) listener()
	check('and back on', statusBox?.style.display === '', String(statusBox?.style.display))

	dispose()
	check('disposing removes the overlay', overlays().length === 0, String(overlays().length))
	check('disposing releases the key listener', runtime.windowListeners().keydown === 0, JSON.stringify(runtime.windowListeners()))
}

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
	const makeNode = (tagName = '') => {
		const node = Object.assign(new StubElement(), {
			tagName,
			nodeType: 1,
			className: '',
			style: {},
			attributes: {},
			dataset: {},
			textContent: '',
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
			setAttribute(key, value) { node.attributes[key] = value; node.writes += 1 },
			getAttribute(key) { return Object.prototype.hasOwnProperty.call(node.attributes, key) ? node.attributes[key] : null },
			appendChild(child) {
				// A move, not a copy: the layer relocates its status line between
				// the overlay and the seat the dock renders, and the children a
				// check reads back have to answer for where the node is now.
				if (child.parent !== null && child.parent !== node) {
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
			closest() { return null },
			matches() { return false },
			querySelector() { return null },
			querySelectorAll() { return [] },
			click() { node.clicks += 1 },
			focus() { node.focuses += 1 },
			select() {},
			dispatchEvent(event) { node.dispatched = [...(node.dispatched ?? []), event]; return true },
			getBoundingClientRect() { node.rects += 1; return { left: 100, top: 40, width: 24, height: 24 } },
			remove() {
				if (node.parent === null) return
				const at = node.parent.children.indexOf(node)
				if (at >= 0) node.parent.children.splice(at, 1)
				node.parent = null
			},
		})
		return node
	}
	const element = (tagName) => ({
		tagName,
		children: [],
		childNodes: [],
		appendChild(el) { el.parent = this; el.parentElement = this; this.children.push(el); this.childNodes.push(el) },
		closest() { return null },
		matches() { return false },
		querySelector: (selector) => runtime.querySelector(selector),
		querySelectorAll: (selector) => runtime.querySelectorAll(selector),
	})
	const head = element('head')
	const body = element('body')
	/** One recorded orb frame: the arcs drawn, and the colour each was drawn in. */
	const orbFrames = []
	const loader = {
		className: 'R0W1x_sessionRow',
		isConnected: true,
		getBoundingClientRect: () => ({ left: 120, top: 60, width: 14, height: 14 }),
	}

	const target = (name, extra = {}) => ({
		...extra,
		addEventListener: (type, handler) => { if (name === 'window' || type === 'pointerleave') { listeners[type] = (listeners[type] ?? 0) + 1; handlers[`${name}:${type}`] = handler } },
		removeEventListener: (type) => { if (name === 'window' || type === 'pointerleave') listeners[type] = (listeners[type] ?? 0) - 1 },
		emit: (type, event) => { handlers[`${name}:${type}`]?.(event) },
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
		documentElement: { tagName: 'html' },
		createRange: () => ({ selectNodeContents() {}, collapse() {} }),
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
		const handler = handlers['window:keydown']
		if (handler === undefined) throw new Error('the vim layer installed no key listener')
		handler(event)
		return event
	}
	/** Dispatch one pointerdown, for the press-a-field path. */
	runtime.pointer = (target) => {
		const handler = handlers['window:pointerdown']
		if (handler === undefined) return
		handler({ composedPath: () => [target], target, preventDefault() {} })
	}
	/** The window listener counts the layer registers on, and releases. */
	runtime.windowListeners = () => ({ ...listeners })
	return runtime
}

/**
 * Whether a built artifact can declare a CSS Module local name. Dynamic rows
 * ship theirs in `lib/client.js`; the packages linked into the shell ship theirs
 * in the frontend's own bundle, which is where the primitives live. Only
 * scripts are read: a stylesheet repeats the same names without declaring them.
 * @param at - artifact path.
 * @returns true when the file is worth scanning.
 */
function isScannedBundle(at) {
	return at.endsWith('lib/client.js') || /dsh-web-frontend\/dist\/assets\/[^/]+\.js$/.test(at)
}

/**
 * Read every built client bundle under a path.
 * @param root - an .asar archive or a directory to walk.
 * @returns bundle path to source text.
 */
function readBundles(root) {
	if (!fs.existsSync(root)) throw new Error(`bundle path not found: ${root}`)
	const bundles = new Map()
	if (root.endsWith('.asar')) {
		const fd = fs.openSync(root, 'r')
		const head = Buffer.alloc(16)
		fs.readSync(fd, head, 0, 16, 0)
		const headerSize = head.readUInt32LE(4)
		const jsonLength = head.readUInt32LE(12)
		const header = Buffer.alloc(headerSize)
		fs.readSync(fd, header, 0, headerSize, 8)
		const tree = JSON.parse(header.toString('utf8', 8, 8 + jsonLength))
		const base = 8 + headerSize
		const walk = (node, prefix) => {
			for (const [name, entry] of Object.entries(node.files ?? {})) {
				const at = `${prefix}/${name}`
				if (entry.files) { walk(entry, at); continue }
				if (!isScannedBundle(at)) continue
				const buf = Buffer.alloc(entry.size)
				fs.readSync(fd, buf, 0, entry.size, base + Number(entry.offset))
				bundles.set(at, buf.toString('utf8'))
			}
		}
		walk(tree, '')
		fs.closeSync(fd)
		return bundles
	}
	for (const entry of fs.readdirSync(root, { withFileTypes: true, recursive: true })) {
		if (!entry.isFile() || !isScannedBundle(entry.name)) continue
		const at = path.join(entry.parentPath ?? entry.path, entry.name)
		bundles.set(at, fs.readFileSync(at, 'utf8'))
	}
	return bundles
}

/** Assert every selector suffix still names exactly one installed package. */
function checkSelectors(bundlesPath) {
	const bundles = readBundles(bundlesPath)
	check('scanned built client bundles', bundles.size > 0, `${bundles.size} bundles in ${bundlesPath}`)
	for (const [suffix, owner] of SELECTOR_SUFFIXES) {
		const holders = [...bundles.entries()].filter(([, text]) => text.includes(suffix)).map(([at]) => at)
		check(`${suffix} is declared by exactly one bundle`, holders.length === 1, holders.map(at => at.replace(/^.*node_modules\//, '')).join(', ') || 'none')
		check(`${suffix} is still owned by ${owner.replace('@deepseek-ai/', '')}`, holders.length === 0 || holders[0].includes(owner), holders[0] ?? 'none')
	}
	for (const suffix of AMBIGUOUS_SUFFIXES) {
		const holders = [...bundles.entries()].filter(([, text]) => text.includes(suffix)).map(([at]) => at)
		check(`${suffix} is still shared, so the qualifier stays required`, holders.length > 1, `${holders.length} bundles`)
	}
	for (const [hook, owner] of HOOK_ATTRIBUTES) {
		const holders = [...bundles.entries()].filter(([, text]) => text.includes(hook)).map(([at]) => at)
		check(`${hook} is still rendered by ${owner.replace('@deepseek-ai/', '')}`, holders.some(at => at.includes(owner)), holders.map(at => at.replace(/^.*node_modules\//, '')).join(', ') || 'none')
	}
	// The vim layer's own names. The stylesheet checks above ask what a rule
	// selects; these ask what the layer's `:` commands reach for, which lives in
	// the script rather than in a rule — so a shell rename there is silent too.
	const client = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
	for (const [suffix, owner] of VIM_SELECTOR_SUFFIXES) {
		check(`the vim layer reaches ${suffix}`, client.includes(`[class*='${suffix}']`))
		const holders = [...bundles.entries()].filter(([, text]) => text.includes(suffix)).map(([at]) => at)
		check(`${suffix} still names one package for the vim layer`, holders.length === 1, holders.map(at => at.replace(/^.*node_modules\//, '')).join(', ') || 'none')
		check(`the vim layer's ${suffix} is still owned by ${owner.replace('@deepseek-ai/', '')}`, holders.length === 0 || holders[0].includes(owner), holders[0] ?? 'none')
	}
	for (const [hook, owner] of VIM_HOOKS) {
		check(`the vim layer uses ${hook}`, client.includes(hook))
		const holders = [...bundles.entries()].filter(([, text]) => text.includes(hook)).map(([at]) => at)
		check(`${hook} is still rendered by ${owner.replace('@deepseek-ai/', '')}`, holders.some(at => at.includes(owner)), holders.map(at => at.replace(/^.*node_modules\//, '')).join(', ') || 'none')
	}
	// The layer hands the shell's commands to the shell's own command registry —
	// an internal field of the shortcut service, and the only way to reach the
	// commands that own no control at all (rename, fork, archive). A rename there
	// would be silent except for this check and the layer's own fallback.
	const service = [...bundles.entries()].find(([at]) => at.includes('dsh-client-shortcuts') && at.endsWith('lib/client.js'))
	check('the shortcut service still carries the registry the vim layer invokes through',
		service !== undefined && service[1].includes('this.registry') && service[1].includes('invoke('), service === undefined ? 'no bundle' : 'found')
	check('the vim layer still reaches for that registry', client.includes('registry?.invoke'))
}

const at = process.argv.indexOf('--bundles')
const bundlesPath = at === -1 ? DEFAULT_BUNDLES : (process.argv[at + 1] ?? DEFAULT_BUNDLES)
const harnessAt = process.argv.indexOf('--harness')
const harnessPath = harnessAt === -1 ? DEFAULT_HARNESS : (process.argv[harnessAt + 1] ?? DEFAULT_HARNESS)
const profileAt = process.argv.indexOf('--profile')
const profilePath = profileAt === -1 ? DEFAULT_PROFILE : (process.argv[profileAt + 1] ?? DEFAULT_PROFILE)

// The artifact first: everything below reads it, so a stale one would have the
// checks pass on bytes `src/` no longer produces.
const shipped = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
const assembled = assemble()
check('lib/client.js is what src/ assembles', assembled === shipped,
	assembled === shipped ? `${shipped.length} bytes` : 'stale — run `node assemble.mjs`')

const css = await checkBrowserHalf()
checkStylesheetParses(css, harnessPath)
await checkHostConfig(profilePath)
try {
	checkSelectors(bundlesPath)
} catch (error) {
	check('bundle scan', false, error.message)
}

console.log(lines.join('\n'))
console.log(failures.length === 0
	? `\nall ${lines.length} checks passed`
	: `\n${failures.length} of ${lines.length} checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
