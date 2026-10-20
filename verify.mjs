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
 *   5. Is `logoText` — the one string field beside the knobs, the sidebar's
 *      wordmark — declared the same way in those same three places, and still
 *      volatile, without which the settings projection never carries it and the
 *      in-place edit has nowhere to persist through?
 *
 * Usage:
 *   node verify.mjs
 *   node verify.mjs --bundles /path/to/app.asar
 *   node verify.mjs --bundles /path/to/deepseek-harness/packages
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { assemble } from './assemble.mjs'
import { CORE, HAND } from './lib/presets/marks.mjs'
import { writeFixtures } from './test/import-fixtures.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_BUNDLES = '/Applications/DeepSeek Harness.app/Contents/Resources/app.asar'
const DEFAULT_HARNESS = '/Users/example/Downloads/code/deepseek-harness'
/** Profile whose node_modules carries schemastery, for the host-half check. */
const DEFAULT_PROFILE = '/Users/example/.dsh/profiles/desktop'
/** Checkout the logo is drawn in, for the provenance check. */
const DEFAULT_PURIFIER = path.join(here, '..', 'purifier', 'assets')

/** CSS Module local names the stylesheet keys off, and the package owning each. */
const SELECTOR_SUFFIXES = [
	['_sidebarCol', '@deepseek-ai/dsh-client-ui-layout'],
	['_brandName', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_fishHitbox', '@deepseek-ai/dsh-client-ui-conversation'],
	['_titleGroup', '@deepseek-ai/dsh-client-ui-conversation'],
	['_sessionRow', '@deepseek-ai/dsh-client-ui-workspace'],
	['_dropBefore', '@deepseek-ai/dsh-client-ui-workspace'],
	['_dropAfter', '@deepseek-ai/dsh-client-ui-workspace'],
	['_projectRow', '@deepseek-ai/dsh-client-ui-workspace'],
	['_spinnerTrack', '@deepseek-ai/dsh-web-frontend'],
	['_spinnerArc', '@deepseek-ai/dsh-web-frontend'],
	['_spinnerMotion', '@deepseek-ai/dsh-web-frontend'],
	['_footArea', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_settingsArea', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_newSession', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_newSessionContent', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_newSessionLabel', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_newSessionContent', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_newSessionLabelMask', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_logoRow', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_panelList', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_panelRow', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_regionArea', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_railIn', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_topStrip', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_triggerRow', '@deepseek-ai/dsh-client-ui-settings-general'],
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
	// The running-group script reads the workspace key off the row it marks,
	// which is the only thing naming a group in the markup.
	['data-row-key', '@deepseek-ai/dsh-client-ui-workspace'],
	// The window-chrome seat the frame mounts once the column is gone, and the
	// box the sidebar's own toggle is drawn in while the column is there: the
	// rail's bubble rule reads the seat, and the seat's coordinates are the ones
	// the toggle's own rule writes.
	['data-shell-leading', '@deepseek-ai/dsh-client-ui-layout'],
	// The conversation head's view switcher. The sheet stands the strip on its
	// end, so this hook is what names the thing the rail is made of; the head
	// that carries it is also the one whose window-drag marker scopes the rule
	// giving the switcher's row back to the title row.
	['data-conversation-tabs', '@deepseek-ai/dsh-client-ui-conversation'],
	['data-window-drag', '@deepseek-ai/dsh-client-ui-conversation'],
	// A view that elects its own composer owns a full-bleed scroller — today the
	// trajectory ledger — and the rail's band is reserved inside it, so this is
	// the hook that has to keep naming such a view.
	['data-conversation-composer-overlay', '@deepseek-ai/dsh-client-ui-trajectory'],
]

/**
 * The design tokens the bundle's own rules resolve. A class name has a qualifier
 * table above; a custom property has only the shell's theme, and a renamed one
 * is not an error anywhere — the declaration is dropped and the rule reads as
 * whatever it would have inherited, which for the completion ghost is the
 * draft's own ink.
 */
const COMPLETION_TOKENS = [
	'--dsw-alias-label-caption',
	'--dsw-alias-interactive-bg-hover',
	'--dsw-alias-interactive-bg-active',
	'--dsw-radius-xs',
	'--dsw-font-family',
]

/**
 * The tokens the command line's own rules resolve, read the same way and for the
 * same reason: a console is a floating panel of this shell, so it is made of the
 * material every other floating panel is made of, and a command is read in the
 * face the shell reads code in. A renamed token is not an error anywhere — the
 * declaration is simply dropped and the console inherits the card's own type,
 * which is exactly what happens today.
 */
const COMMAND_TOKENS = [
	'--dsw-specific-menu',
	'--dsw-menu-backdrop-filter',
	'--dsw-elevation-panel',
	'--ds-font-family-code',
	'--dsw-alias-border-l2',
	'--dsw-alias-label-primary',
	'--dsw-alias-state-business-primary',
	'--dsw-alias-state-error-primary',
	'--dsw-radius-lg',
]

/**
 * Names the stylesheet may only use behind a qualifier, because more than one
 * package declares them: the hero's `headline` row shares its local name with
 * the context meter and the approval card, so it is reached through the hero
 * stack instead of on its own. The rail's names are the sidebar's own package
 * answering with a name other packages also use — a workspace header, a
 * settings trigger, a sidebar column root — so each is reached through the
 * unique element that owns it. The qualifier is the exact text the stylesheet
 * must carry wherever the name appears.
 */
const AMBIGUOUS_SUFFIXES = [
	['_headline', ":has(> [class*='_headline'])"],
	['_root', "[class*='_sidebarCol'] [class*='_root']"],
	['_collapsed', "[class*='_root'][class*='_collapsed']"],
	['_sectionHeader', "[class*='_regionArea'] [class*='_sectionHeader']"],
	['_search', "[class*='_regionArea'] [class*='_search']"],
	['_headerActions', "[class*='_regionArea'] [class*='_headerActions']"],
	['_iconButton', "[class*='_railIn'] :is(\n  [class*='_iconButton']"],
	// Eight packages ship a control with this local name, so the sidebar's own is
	// only ever reached through the column that carries it — the cell the rail
	// takes over, the button the chrome seat holds, and the toggle itself.
	['_toggle', "[class*='_sidebarCol'] [class*='_toggle']"],
	['_frame', "[class*='_frame']:has(> [class*='_sidebarCol'])"],
	// The running-group light dresses the group row's leading glyph. Both local
	// names are declared by other packages too — a conversation's folder chip and
	// every disclosure chevron in the shell — so each is named only inside the
	// marked row, which is what makes it that row's glyph. The pair is one
	// selector, owned by the run's own script and read by both of the sheet's
	// shapes, so one spelling of it is what the sheet must carry.
	['_folder', "[class*='_projectRow'][data-purifier-running] :is([class*='_folder']"],
	['_chevron', "[class*='_projectRow'][data-purifier-running] :is([class*='_folder'], [class*='_chevron']"],
]

/**
 * The frame's three columns, as the vim layer groups stops by. The layer reads
 * them off the shell's CSS Module local names and its one published column
 * attribute, so verify.mjs carries the same list to build its fixtures and to
 * check each name still belongs to one installed package.
 */
const VIM_PANES = ["[class*='_sidebarCol']", "[class*='_centerCol']", '[data-rightbar-col]']

/**
 * The CSS Module local names the rail's own script reaches for rather than the
 * stylesheet: the collapsed toggle's brand-mark cell, which is the cell the rail
 * must not write a character into, and the empty box the shell leaves under the
 * browsing region's two controls, which is where the Session directory stands.
 * They are checked the way the vim layer's names are — the script has to carry
 * each, and its package has to still own it — because a rename of the first
 * would silently caption the bot and one of the second would drop the directory
 * onto a fallback that measures the region instead.
 */
const RAIL_SCRIPT_SUFFIXES = [
	['_railMark', '@deepseek-ai/dsh-client-ui-sidebar'],
	['_listArea', '@deepseek-ai/dsh-client-ui-workspace'],
]

/**
 * The one CSS Module local name the settings mark reaches for on its own: a row
 * of the Settings panel's navigation, which is where this bundle's page is
 * listed. Checked like the rail's names — the script has to carry it, and the
 * package has to still own it, because a rename there would leave the row
 * wearing the shell's gear with nothing on screen to say why.
 */
const SETTINGS_SCRIPT_SUFFIXES = [
	['_navCell', '@deepseek-ai/dsh-client-ui-settings-general'],
]

/**
 * The one CSS Module local name the running-group pass reaches for on its own:
 * the section a group row heads, which is how the pass reads the tree the shell
 * rendered — a child group's section nests inside its parent's, and that nesting
 * is what lights a folded parent. Checked like the rail's name: the script has
 * to carry it, and the workspace package has to still own it, because a rename
 * would silently unhook the tree.
 */
const GROUP_SCRIPT_SUFFIXES = [
	['_groupSection', '@deepseek-ai/dsh-client-ui-workspace'],
]

/**
 * The one constant the browser half's wordmark reader falls back to when the
 * settings projection carries no value — a page with no settings provider, or a
 * bundle that has never been configured. The half runs in the page and cannot be
 * imported here, so the constant is read out of the artifact by name, which is
 * also why the three declarations need comparing at all.
 */
const WORDMARK_FALLBACK = 'WORDS_DEFAULT'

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
	// A number in either table can carry a sign: the two rest angles are the first
	// knobs whose range is not a count up from zero. A parser that read only the
	// digits would drop them from the table rather than read them wrong, and the
	// knobs would go missing from every comparison below without a word.
	if (tuning !== null) for (const [, key, value] of tuning[1].matchAll(/(\w+):\s*(-?[\d.]+)/g)) defaults[key] = Number(value)
	if (ranges !== null) for (const [, key, min, max] of ranges[1].matchAll(/(\w+):\s*\[(-?[\d.]+),\s*(-?[\d.]+)\]/g)) bounds[key] = [Number(min), Number(max)]
	if (descriptions !== null) for (const [, key, text] of descriptions[1].matchAll(/(\w+): '([^']*)'/g)) hints[key] = text
	// The rows of the form's own table, whatever else a row carries: the list this
	// reads is the knobs the form offers, in the order it offers them.
	const table = /const (?:FORM_FIELDS|KNOBS) = \[([\s\S]*?)\n\t\t\]/.exec(source)
	const form = table === null ? [] : [...table[1].matchAll(/key: '(\w+)'/g)].map(match => match[1])
	return { defaults, bounds, form, hints }
}

/**
 * The form's own model, as `src/12-form-copy.js` declares it: the sections the
 * fields are read in, and one row per knob holding the section it belongs to,
 * the control that edits it, the step a numeric input takes and the names of an
 * enumerated knob's stops. The values themselves are not here — they are the
 * host's, and `readClientKnobs` is what reads those.
 * @returns the sections, and the field rows under them.
 */
function readFormModel() {
	const source = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
	/** One `const NAME = [ ... ]` table's body, by its own closing bracket. */
	const tableOf = (name) => {
		const at = source.indexOf(`const ${name} = [`)
		if (at < 0) return ''
		const end = source.indexOf('\n\t\t]', at)
		return end < 0 ? '' : source.slice(at, end)
	}
	const groups = [...tableOf('FORM_GROUPS').matchAll(/id: '(\w+)'/g)].map(match => match[1])
	const row = /\{ key: '(\w+)', group: '(\w+)', control: '(\w+)'(?:, options: \[([^\]]*)\])?(?:, step: ([\d.]+))?(?:, preview: '(\w+)')? \}/g
	const fields = [...tableOf('FORM_FIELDS').matchAll(row)].map(([, key, group, control, options, step, preview]) => ({
		key,
		group,
		control,
		step: step === undefined ? undefined : Number(step),
		preview,
		options: options === undefined ? [] : [...options.matchAll(/'([^']*)'/g)].map(match => match[1]),
	}))
	return { groups, fields }
}

/** The class prefix every element of the bundle's configuration form carries. */
const FORM_CLASS = 'dsh-purifier-config'

/** The class prefix the settings page and the mark its row wears carry. */
const SETTINGS_CLASS = 'dsh-purifier-settings'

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
 * The text fields this bundle's own patch writes into a profile — the sibling of
 * `readPatchKnobs`, whose pattern and comparison are number-specific. A line
 * whose value is a number belongs to that reader; anything else is a string, so
 * the two tables stay disjoint. Quotes are taken off and a trailing comment is
 * skipped, because a value typed by hand is still the value the declaration
 * carries.
 * @returns field name to value, comments and numbers skipped.
 */
function readPatchStrings() {
	const text = fs.readFileSync(path.join(here, 'cordis.patch.yml'), 'utf8')
	const values = {}
	for (const line of text.split('\n')) {
		if (line.trimStart().startsWith('#')) continue
		const match = /^\s*(\w+):\s*(\S.*?)\s*$/.exec(line)
		if (match === null || /^-?[\d.]+$/.test(match[2])) continue
		const value = match[2].replace(/\s+#.*$/, '').trim()
		if (value === '') continue
		values[match[1]] = value.replace(/^(['"])([\s\S]*)\1$/, '$2')
	}
	return values
}

/**
 * The wordmark the browser half falls back to when no settings provider is
 * mounted, read out of the artifact the way the knob tables are read: the half
 * runs in the page, so the constant is a literal in `lib/client.js` and nothing
 * at runtime compares it with the host half's declaration.
 * @returns the fallback, or undefined when the artifact does not carry it.
 */
function readClientWordmark() {
	const source = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
	const match = new RegExp(`const ${WORDMARK_FALLBACK} = '([^']*)'`).exec(source)
	return match === null ? undefined : match[1]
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
	// The descriptor carries the wordmark beside the knobs, and these checks are
	// the numbers': it has no range and no form row, so enumerated as a knob it
	// would be reported missing from both other tables at once. It is compared to
	// those two in `checkWordmark` instead.
	const host = Object.fromEntries(Object.entries(dict)
		.filter(([, ref]) => refs[String(ref)].type === 'number')
		.map(([key, ref]) => [key, refs[String(ref)].meta]))
	const knobs = Object.keys(host)
	const missing = (table) => knobs.filter(key => table[key] === undefined).join(', ')
	check('every knob is declared in the browser half too', knobs.every(key => client.defaults[key] !== undefined && client.bounds[key] !== undefined), missing(client.defaults))
	check('every knob is declared in the bundle patch too', knobs.every(key => patch[key] !== undefined), missing(patch))

	const defaults = knobs.filter(key => host[key].default !== client.defaults[key] || client.defaults[key] !== patch[key])
	check('the three tables declare the same defaults', defaults.length === 0, defaults.map(key => `${key}: host ${host[key].default}, browser ${client.defaults[key]}, patch ${patch[key]}`).join('; '))
	const ranges = knobs.filter(key => client.bounds[key] !== undefined && (client.bounds[key][0] !== host[key].min || client.bounds[key][1] !== host[key].max))
	check('the browser half clamps to the ranges the host declares', ranges.length === 0, ranges.map(key => `${key}: host ${host[key].min}..${host[key].max}, browser ${client.bounds[key]?.join('..')}`).join('; '))
	// The rest angles are the pair a reader pulls to 0 to face the eyes forward,
	// and the only knobs whose range is signed. Both facts are pinned by value
	// rather than only compared, because the comparison above reads a table whose
	// negatives a parser can drop in silence: 28.49 and 28.62 are bloub's measured
	// rest pose (`../bloub`, `src/bot/face.ts`), so a default that drifts from them
	// is a different look, not a tuning choice.
	check('the rest angles default to the measured rest pose and take negative values',
		client.defaults.botRestYaw === 28.49 && client.defaults.botRestPitch === 28.62
			&& String(client.bounds.botRestYaw) === '-60,60' && String(client.bounds.botRestPitch) === '-60,60',
		`${client.defaults.botRestYaw} / ${client.defaults.botRestPitch} in ${client.bounds.botRestYaw} / ${client.bounds.botRestPitch}`)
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


/**
 * Assert the import route: the host half of the panel on this bundle's
 * configuration page.
 *
 * The route is driven directly, with a stubbed web server, a stubbed fence and
 * a recording persistence seam, against a *fixture* home rather than this
 * machine's — a check that read the real `~/.claude` would pass or fail on
 * whose laptop it ran on. What is asserted here is the framing the panel
 * depends on: the fence comes first, every refusal is a 200 the panel can read,
 * a listing carries counts rather than conversations, and a successful import
 * writes a current-format session through the persistence seam and files it
 * under the project the source recorded.
 *
 * The end-to-end half — that the harness can *resume* what this route wrote —
 * is `import.probe.mjs`, which boots a real host to ask.
 */
async function checkImportRoute() {
	const host = await import(pathToFileURL(path.join(here, 'lib/index.js')).href)
	const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-purifier-route-'))
	const previousHome = process.env.HOME
	try {
		const manifest = writeFixtures(fixtureRoot)
		/** What the recording persistence seam collected. */
		const written = { header: null, events: null, flushed: 0, closed: 0, attached: false }
		const registered = new Map()
		const warnings = []
		const services = {
			agentDefaultModel: { currentSelection: () => ({ provider: 'fixture-provider', model: 'fixture-model' }) },
			sessionPersistence: {
				create: async (header) => {
					written.header = header
					return {
						append: async (events) => { written.events = events },
						flush: async () => { written.flushed += 1 },
						close: async () => { written.closed += 1 },
					}
				},
			},
			workspaceRegistry: {
				create: async () => ({ path: manifest.project, attachSession: async () => { written.attached = true } }),
			},
		}
		const scoped = {
			get: (name) => services[name],
			logger: { warn: (message) => warnings.push(message) },
			// The registration runs at effect time, the way cordis runs it.
			effect: (run) => { run(); return () => {} },
			webServer: { register: (entry) => { registered.set(entry.path, entry); return () => {} } },
			connection: { requestRejection: (request) => (request.headers['x-purifier-reject'] === 'yes' ? 403 : undefined) },
		}
		host.apply({ ...scoped, inject: (deps, callback) => { if (deps.includes('webServer')) callback(scoped); return () => {} } }, { importEnabled: 1, importMaxMessages: 20 })

		check('the host registers the import route', registered.get('/purifier/import')?.kind === 'exact', String(registered.get('/purifier/import')?.kind))
		if (registered.get('/purifier/import') === undefined) return
		/** One request, as the panel sends it. The route is looked up per call so
		 * that a re-registration under a different configuration is the one that
		 * answers — which is what the last check below drives. */
		const ask = async (body, options = {}) => {
			const text = typeof body === 'string' ? body : JSON.stringify(body)
			const request = {
				method: options.method ?? 'POST',
				headers: { 'content-type': options.type ?? 'application/json', ...(options.reject === true ? { 'x-purifier-reject': 'yes' } : {}) },
				resume: () => {},
				async *[Symbol.asyncIterator]() { yield Buffer.from(text, 'utf8') },
			}
			const response = {
				statusCode: 0,
				headers: {},
				body: '',
				writableEnded: false,
				setHeader: (name, value) => { response.headers[name.toLowerCase()] = value },
				once: () => {},
				end: (body) => { response.writableEnded = true; if (body !== undefined) response.body = String(body) },
			}
			await registered.get('/purifier/import').handler(request, response)
			return { status: response.statusCode, body: response.body === '' ? null : JSON.parse(response.body) }
		}

		const rejected = await ask({ action: 'list' }, { reject: true })
		check('the fence comes first and answers with nothing else', rejected.status === 403 && rejected.body === null, `${rejected.status} ${JSON.stringify(rejected.body)}`)
		check('a non-POST is refused as a method', (await ask({ action: 'list' }, { method: 'GET' })).body?.reason === 'method')
		check('a body that is not JSON is refused as a media type', (await ask({ action: 'list' }, { type: 'text/plain' })).body?.reason === 'media-type')
		check('a body that does not parse is a bad request', (await ask('{oh no')).body?.reason === 'bad-request')
		check('an unknown action is refused', (await ask({ action: 'delete' })).body?.reason === 'bad-action')
		check('an agent this build does not have is refused', (await ask({ action: 'import', agent: 'iflow', id: 'x' })).body?.reason === 'bad-agent')
		check('an id that is not one is refused', (await ask({ action: 'import', agent: 'codex', id: '../../etc/passwd' })).body?.reason === 'bad-id')

		// Both halves read the fixture home rather than the machine's own: the
		// readers resolve `~` from the environment, so `~` points at the fixture
		// for the length of this block and is put back in the `finally` below.
		process.env.HOME = fixtureRoot
		const listed = await ask({ action: 'list' })
		const agents = listed.body?.agents ?? []
		check('a listing answers for every agent this build reads', agents.length === 11, agents.map((agent) => agent.id).join(', '))
		check('every agent that has sessions is marked available',
			agents.filter((agent) => agent.available).length === 11, agents.map((agent) => `${agent.id}:${agent.available}`).join(', '))
		check('the listing counts what is there',
			agents.find((agent) => agent.id === 'codex')?.found === 2 && agents.find((agent) => agent.id === 'claude-code')?.found === 1,
			agents.map((agent) => `${agent.id}:${agent.found}`).join(', '))
		check('the listing carries no conversation',
			agents.every((agent) => agent.sessions.every((session) => typeof session.title === 'string' && session.text === undefined)))

		const imported = await ask({ action: 'import', agent: 'claude-code', id: 'claude-session-1' })
		check('an import answers with the session it wrote',
			imported.body?.ok === true && String(imported.body.sessionId).startsWith('session-'),
			JSON.stringify(imported.body))
		check('the written header is the current format, with the source directory and no preset of its own',
			written.header?.version === 4 && written.header.cwd === manifest.project && written.header.agentPreset === undefined,
			JSON.stringify(written.header))
		check('the log the route wrote is the conversation the reader found',
			Array.isArray(written.events) && written.events[0]?.type === 'turn/start'
			&& written.events.some((event) => event.type === 'user/message')
			&& written.events.some((event) => event.type === 'assistant/message'),
			String(written.events?.length))
		check('the import flushed and closed the handle it opened',
			written.flushed === 1 && written.closed === 1, `${written.flushed}/${written.closed}`)
		check('the import filed the session under the project the source recorded', written.attached === true)

		const refused = await ask({ action: 'import', agent: 'codex', id: 'no-such-session' })
		check('an id that names nothing is refused as an unknown session', refused.body?.reason === 'unknown-session' && warnings.length > 0)

		host.apply({ ...scoped, inject: (deps, callback) => { if (deps.includes('webServer')) callback(scoped); return () => {} } }, { importEnabled: 0, importMaxMessages: 20 })
		const off = await ask({ action: 'list' })
		check('the knob takes the whole surface away', off.body?.reason === 'off', JSON.stringify(off.body))
	} finally {
		process.env.HOME = previousHome
		fs.rmSync(fixtureRoot, { recursive: true, force: true })
	}
}

/**
 * Assert the wordmark is declared consistently in the three places the numeric
 * knobs are. It is the one string field: no form row draws it and no range
 * clamps it, so it is read out of the settings projection rather than out of
 * `TUNING`, and nothing at runtime compares the three declarations — a drift is
 * silent, and a wordmark the sidebar cannot persist is a wordmark that comes
 * back as the wrong word on the next load. `meta.volatile` is part of the same
 * contract: the projection is built from the volatile fields alone, so a field
 * that loses the flag is one the in-place editor can never write through, while
 * the browser half keeps drawing its own copy of the default.
 */
async function checkWordmark() {
	const host = await import(pathToFileURL(path.join(here, 'lib/index.js')).href)
	const descriptor = host.Config.toJSON()
	const refs = descriptor.refs
	const dict = refs[String(descriptor.uid)].dict
	const ref = dict.logoText === undefined ? undefined : refs[String(dict.logoText)]
	const meta = ref?.meta ?? {}
	const patch = readPatchStrings().logoText
	const browser = readClientWordmark()

	check('the host half declares the wordmark as a string field',
		ref !== undefined && ref.type === 'string',
		ref === undefined ? `no logoText among ${Object.keys(dict).length} fields` : `type ${JSON.stringify(ref.type)}`)
	check('the wordmark starts at the shipped word', meta.default === 'PURIFIER', `default ${JSON.stringify(meta.default)}`)
	check('the wordmark keeps its 32-character ceiling', meta.max === 32, `max ${JSON.stringify(meta.max)}`)
	check('the wordmark is live-editable, so the settings projection carries it',
		meta.volatile === true, `volatile ${JSON.stringify(meta.volatile)}`)

	const agree = typeof meta.default === 'string' && patch === meta.default && browser === meta.default
	check('the three tables declare the same wordmark', agree,
		agree ? '' : `host ${JSON.stringify(meta.default)}, patch ${JSON.stringify(patch)}, browser ${JSON.stringify(browser)}`)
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
	const allowed = ['BOT_CLASS', 'CONFIG_CLASS', 'IMPORT_CLASS', 'SETTINGS_PAGE_CLASS', 'SETTINGS_MARK_ATTRIBUTE', 'SETTINGS_MARK_CLASS', 'SETTINGS_MARK_OFF', 'TUNING.glowBreath', 'TUNING.glowDrift', 'TUNING.flowDrift', 'glowLight()', 'glowCycles()', 'glowStill(GROUP_GLYPH)', 'GROUP_GLYPH', 'MARK_ATTRIBUTE', 'MARK_CLASS', 'MARK_OFF_ATTRIBUTE', 'railWidth()', 'railBox()', 'railGlyph()', 'railCaption()', 'railLine()', 'railRow()', 'railTile()', 'caretBlink()']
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
	// The bundle carries two layers: the cosmetic row, and the mode presets.
	// Both are declared here and both must exist, because a patch path that
	// names nothing is a bundle that silently contributes less than it claims.
	const patches = typeof pkg.dsh?.bundle?.patch === 'string' ? [pkg.dsh.bundle.patch] : pkg.dsh?.bundle?.patch
	check('package declares the bundle patches', Array.isArray(patches) && patches.includes('./cordis.patch.yml') && patches.includes('./modes.patch.yml'), JSON.stringify(patches))
	check('every declared patch file exists', (patches ?? []).every(file => fs.existsSync(path.join(here, file))), (patches ?? []).filter(file => !fs.existsSync(path.join(here, file))).join(', '))

	const api = row.factory(runtime.require)
	check('exports apply', typeof api.apply === 'function')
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
	/** The layout service the rail takes the collapse's second stop through,
	 * shaped like the shipped one: a class instance, so its toggle is a prototype
	 * method rather than an own property. That is what makes "unmounting gives
	 * the shell its toggle back" mean the own property is gone and not merely
	 * reassigned. `calls` records every time the shell's own method ran, which is
	 * how a check tells "the rail hid the column itself" from "the shell toggled". */
	const calls = []
	class StubLayout {
		constructor() { this.calls = calls }
		toggleSidebar() { calls.push('shell') }
	}
	const layout = new StubLayout()
	/** The two snapshots the running-group pass reads — the Session list and the
	 * Workspace registry — as the services that serve them, each with the
	 * listeners the pass's own subscriptions collected. The checks move a snapshot
	 * the way the host does: replace the reference, then call every listener. */
	const sources = {
		sessions: { snapshot: { ids: [], byId: {}, projectionsBySession: {} }, listeners: [] },
		workspaces: { snapshot: { items: [] }, listeners: [] },
	}
	for (const source of [sources.sessions, sources.workspaces]) {
		source.service = {
			list: {
				getSnapshot: () => source.snapshot,
				subscribe: (listener) => {
					source.listeners.push(listener)
					return () => {
						const at = source.listeners.indexOf(listener)
						if (at >= 0) source.listeners.splice(at, 1)
					}
				},
			},
		}
	}
	/** The Workspace service the rail's directory reads: the store naming the
	 * open Session, and the one call that opens another. It is what the shell's
	 * own Session rows call, so a tile navigates the way a row does. */
	const opened = []
	const archived = []
	const selection = { snapshot: { sessionId: '' }, listeners: [] }
	const workspaceFace = {
		selection: {
			getSnapshot: () => selection.snapshot,
			subscribe: (listener) => {
				selection.listeners.push(listener)
				return () => {
					const at = selection.listeners.indexOf(listener)
					if (at >= 0) selection.listeners.splice(at, 1)
				}
			},
		},
		openSession: (id) => { opened.push(id) },
		archiveSession: (id, options) => { archived.push({ id, options }); return Promise.resolve() },
	}
	/** The fork the side conversation cuts, the borrow its question is sent
	 * through, and what each was asked for. The Session service is the shell's
	 * own — the side conversation adds no call the sidebar's fork does not make —
	 * so these are the two verbs its checks read back. */
	const forks = []
	const asks = []
	/** What the next fork does: cut a child, or refuse the way the Host refuses a
	 * Session with no completed turn. The checks set it; the stub reads it. */
	const nextFork = { error: null }
	sources.sessions.service.fork = (options) => {
		forks.push(options)
		if (nextFork.error !== null) return Promise.reject(nextFork.error)
		return Promise.resolve(`session-side-${forks.length}`)
	}
	sources.sessions.service.using = (sessionId, options, operation) => {
		asks.push({ sessionId, options })
		return operation({
			sessionId,
			ready: Promise.resolve({
				session: {
					prompt: (content, mode) => {
						asks[asks.length - 1].content = content
						asks[asks.length - 1].mode = mode
						return Promise.resolve({ ok: true, value: { accepted: true } })
					},
				},
			}),
		})
	}
	/** The references the pane's resource provider retains: what each asked for,
	 * and whether it was let go. The column's own chat tab borrows a Session the
	 * same way, so the two verbs the checks read back are `retain` and `release` —
	 * the reference is a borrow, and nothing here ever closes a Session. */
	const retained = []
	sources.sessions.service.retain = (target, options) => {
		const reference = {
			sessionId: target,
			options,
			releases: 0,
			ready: Promise.resolve({ session: {} }),
			release: () => { reference.releases += 1 },
		}
		retained.push(reference)
		return reference
	}
	/** The two command surfaces the side conversation contributes to: the
	 * client-owned row the shell's slash menu lists, and this bundle's own trigger
	 * source for the argument form. Each records what was registered, so the
	 * checks read the contribution the way the shell's own resolver would. */
	const commands = []
	const commandUi = {
		register: (contribution) => {
			commands.push(contribution)
			return () => {
				const at = commands.indexOf(contribution)
				if (at >= 0) commands.splice(at, 1)
			}
		},
	}
	const triggers = []
	const inputTriggers = {
		registerSource: (source) => {
			triggers.push(source)
			return () => {
				const at = triggers.indexOf(source)
				if (at >= 0) triggers.splice(at, 1)
			}
		},
	}
	/** The right column, as the side conversation registers with it: the resource
	 * model its addresses are resolved by, the tab-type registry the pane
	 * dispatches through, and the navigation face that opens, reveals and closes
	 * its tabs. Each records what it was handed, so the checks read the
	 * contribution the way the shell would — and `sideOpen` is the layout the
	 * "is one already open?" question is asked of, which a check moves the way a
	 * layout restored from a previous page arrives. */
	const sideResources = []
	const resourcesFace = {
		register: (provider) => {
			sideResources.push(provider)
			return () => {
				const at = sideResources.indexOf(provider)
				if (at >= 0) sideResources.splice(at, 1)
			}
		},
	}
	const sideTypes = []
	const tabsFace = {
		register: (definition) => {
			sideTypes.push(definition)
			return () => {
				const at = sideTypes.indexOf(definition)
				if (at >= 0) sideTypes.splice(at, 1)
			}
		},
	}
	const panes = []
	const sideOpen = []
	const sideHandlers = new Map()
	const rightFace = {
		openTabs: { getSnapshot: () => sideOpen },
		// The column's own contract, kept here so the fixture cannot be kinder than the
		// shell: a kind nothing registered throws where it is opened, which is what an
		// id passed where a kind belongs does.
		openResource: (address, options) => {
			if (options?.kind !== undefined && sideTypes.every(definition => definition.kind !== options.kind)) {
				throw new Error(`sidebarRight: no tab type is registered as "${options.kind}"`)
			}
			panes.push({ address, options })
		},
		registerCloseHandler: (kind, handler) => {
			sideHandlers.set(kind, handler)
			return () => { sideHandlers.delete(kind) }
		},
	}
	const scope = {
		getSnapshot: () => ({ ...projected }),
		subscribe: (listener) => { subscribers.push(listener); return () => { subscribers.splice(subscribers.indexOf(listener), 1) } },
		mutate: (ops, revision) => { writes.push({ ops, revision }); return Promise.resolve(true) },
	}
	/** The shell's Session status — `uiSession.sessionStatus`, the map its
	 * sidebar draws the running dot and the pending badge from — as a store the
	 * notice checks move: replace the map, then call every listener. */
	const status = { snapshot: new Map(), listeners: [] }
	const uiSessionFace = {
		sessionStatus: {
			getSnapshot: () => status.snapshot,
			subscribe: (listener) => {
				status.listeners.push(listener)
				return () => {
					const at = status.listeners.indexOf(listener)
					if (at >= 0) status.listeners.splice(at, 1)
				}
			},
		},
	}
	/** The shell's locale face: the overlay waits for it and follows its snapshot. */
	const localeListeners = []
	const localeFace = {
		active: 'en',
		/** The overlay's subscription, so a check can watch it come and go. */
		listeners: localeListeners,
		getSnapshot: () => ({ active: localeFace.active, locales: [], revision: 1 }),
		subscribe: (listener) => {
			localeListeners.push(listener)
			return () => {
				const at = localeListeners.indexOf(listener)
				if (at >= 0) localeListeners.splice(at, 1)
			}
		},
		/** Switch the language the way the shell's own control does. */
		set: (id) => {
			localeFace.active = id
			for (const listener of [...localeListeners]) listener()
		},
	}
	const ctx = {
		effect: (callback, label) => { installed.push({ label, callback }) },
		// The settings provider is a peer plugin that may mount after this bundle,
		// so the bundle waits for it; `serve` below is that arrival. The rail waits
		// for the layout service the same way, and the checks drive that service.
		inject: (deps, callback) => { waits.push({ deps, callback }); return () => released.push(`wait:${deps.join(',')}`) },
		get: (name) => (name === 'configForms' ? {
			get: (ns) => (ns === 'purifier' ? scope : undefined),
			// The real service follows the describe mirror and registers once the
			// namespace appears in it; the checks call that callback themselves.
			whileServed: (namespaces, register) => { watches.push({ namespaces, register }); return () => released.push('watch') },
		} : name === 'layout' ? layout
			: name === 'sessions' ? sources.sessions.service
				: name === 'workspaces' ? sources.workspaces.service
					: name === 'uiWorkspace' ? workspaceFace
						: name === 'commandUi' ? commandUi
							: name === 'inputTriggers' ? inputTriggers
								: name === 'uiSession' ? uiSessionFace
									: name === 'locale' ? localeFace
										: name === 'slots' ? ctx.slots
											: name === 'resources' ? resourcesFace
												: name === 'sidebarRightTabs' ? tabsFace
													: name === 'sidebarRight' ? rightFace : undefined),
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
	check('apply installs the stylesheet, the wordmark watch, the sidebar rail, the view rail, the running groups, the notices, the vim layer, the caret, the next prompts, the side conversation, the command line, the core board, the run edge, the mode marks, the settings mark, the fleet door and the orb painter', installed.length === 17, installed.map(e => e.label).join(', '))
	// The claimed keys are compared for the seats this bundle owns by name, and
	// for the rest as a shape: another session's feature claims its own slot in
	// this same list, and a count-only check would go stale every time one lands.
	// What matters here is that the six this bundle declares are all present, in
	// the order the files declare them, with nothing lost between.
	const claimedKeys = claimed.map(claim => claim.key).join(',')
	check('apply claims the wordmark cell, the brand mark slot, the composer dock seats, the composer overlays, the approval card\'s detail and a seat in the session head',
		claimed.length === 11
			&& claimedKeys.startsWith('sidebar.brand.name,sidebar.brand.mark,conversation.composer.dock,conversation.input.overlay,conversation.input.overlay,conversation.approval.detail,conversation.composer.dock,conversation.input.overlay,conversation.session.header.actions,')
			&& claimedKeys.endsWith(',conversation.composer.dock'),
		claimedKeys)
	check('the wordmark is registered below the shipped name', claimed[0]?.registration?.options?.priority === -1, String(claimed[0]?.registration?.options?.priority))
	check('the claim is registered below the shipped mark', claimed[1]?.registration?.options?.priority === -1, String(claimed[1]?.registration?.options?.priority))
	check('the dock seat ranks after the shell\'s own stats',
		claimed[2]?.registration?.options?.id === 'purifier-vim' && claimed[2]?.registration?.options?.order === 10,
		JSON.stringify(claimed[2]?.registration?.options))
	check('the ghost seats itself in the composer card\'s floating overlay',
		claimed[3]?.registration?.options?.id === 'purifier-complete' && claimed[3]?.registration?.options?.order === 10,
		JSON.stringify(claimed[3]?.registration?.options))
	const sideSeat = claimed.find(claim => claim.registration?.options?.id === 'purifier-side')
	check('the side line seats itself in the same dock, after the vim layer\'s status',
		sideSeat?.registration?.options?.order === 11 && sideSeat?.registration?.options?.name === 'conversation.composer.dock',
		JSON.stringify(sideSeat?.registration?.options))
	const commandSeat = claimed.find(claim => claim.registration?.options?.id === 'purifier-cmd')
	check('the command line seats itself in the card\'s overlay, after the completion ghost',
		commandSeat?.registration?.options?.order === 11 && commandSeat?.registration?.options?.name === 'conversation.input.overlay',
		JSON.stringify(commandSeat?.registration?.options))
	const nextSeat = claimed.find(claim => claim.registration?.options?.id === 'purifier-next')
	check('the next-prompts tab seats itself in the card\'s overlay, after the completion ghost',
		nextSeat?.registration?.options?.order === 15 && nextSeat?.registration?.options?.name === 'conversation.input.overlay',
		JSON.stringify(nextSeat?.registration?.options))
	const yoloSeat = claimed.find(claim => claim.registration?.options?.id === 'purifier-yolo')
	check('the yolo switch seats itself in the composer dock, after the side conversation\'s line',
		yoloSeat?.registration?.options?.order === 12 && yoloSeat?.registration?.options?.name === 'conversation.composer.dock',
		JSON.stringify(yoloSeat?.registration?.options))
	check('apply waits for the settings provider, again for the page that mounts the form, twice for the locale it reads, and three for the import panel',
		waits.length === 7 && waits.map(wait => wait.deps.join(',')).sort().join(' ') === 'configForms configForms locale locale sessions uiWorkspace workspaces',
		JSON.stringify(waits.map(wait => wait.deps)))

	// Effects are found by the label they install under rather than by position:
	// the order is the order the files under `src/` declare their features in, and
	// a feature added by another session must not be able to shift these.
	const noop = () => () => {}
	const stylesheetEffect = installed.find(entry => entry.label === 'purifier: stylesheet') ?? { label: 'purifier: stylesheet (missing)', callback: noop }
	const orbEffect = installed.find(entry => entry.label === 'purifier: loader orbs') ?? { label: 'purifier: loader orbs (missing)', callback: noop }
	// The caret's own effect is driven last, after the form: it points the stub's
	// focus and its selection at a field of its own.
	const caretEffect = installed.find(entry => entry.label === 'purifier: caret') ?? { label: 'purifier: caret (missing)', callback: noop }
	check('the sheet, the orb painter and the caret install as effects',
		stylesheetEffect.callback !== noop && orbEffect.callback !== noop && caretEffect.callback !== noop, installed.map(entry => entry.label).join(', '))

	const disposeStylesheet = run(stylesheetEffect)
	const head = runtime.document.head
	const tag = head.children[0]
	check('stylesheet is one style tag', head.children.length === 1, String(head.children.length))
	check('tag carries the bundle identity', tag?.dataset.plugin === pkg.name, String(tag?.dataset.plugin))
	check('tag key follows the shell convention', tag?.dataset.pluginCss === `${pkg.name}/purifier.css`, String(tag?.dataset.pluginCss))
	for (const [suffix] of SELECTOR_SUFFIXES) {
		check(`stylesheet selects ${suffix}`, tag?.textContent.includes(`[class*='${suffix}']`) === true)
	}
	for (const [suffix, qualifier] of AMBIGUOUS_SUFFIXES) {
		check(`stylesheet qualifies ${suffix} behind its owner`, tag?.textContent.includes(qualifier) === true, qualifier)
	}
	check('stylesheet leaves the sidebar fill token to the shell', tag?.textContent.includes('--dsw-specific-sidebar-fill') === false)
	check('stylesheet keeps the bot out of the pointer path', tag?.textContent.includes('.dsh-purifier-bot') === true && tag?.textContent.includes('pointer-events: none') === true)
	check('the stylesheet installs before the provider arrives', subscribers.length === 0, `${subscribers.length} listener(s)`)
	serve()
	checkModeCopy(runtime, localeFace, installed)
	checkModeMark(runtime, run, installed)
	checkSettingsMark(tag?.textContent ?? '', runtime, run, installed)
	checkRunningEdge(tag?.textContent ?? '')
	checkGroupRunSheet(tag?.textContent ?? '')
	checkFooterScope(tag?.textContent ?? '')
	checkWordmarkSheet(tag?.textContent ?? '')
	checkTuning(tag, runtime, projected, subscribers)
	checkOrb(tag?.textContent ?? '', orbEffect.callback, runtime, projected, subscribers)
	checkMobileEntry(tag?.textContent ?? '')
	checkViewRail(tag?.textContent ?? '')
	checkMiniRail(tag?.textContent ?? '')
	checkChromeSeat(tag?.textContent ?? '')
	checkDragBeam(tag?.textContent ?? '')
	checkNewSessionRow(tag?.textContent ?? '')
	checkComposerCard(tag?.textContent ?? '')
	checkComposerFocus(tag?.textContent ?? '')
	checkComposerButton(tag?.textContent ?? '')
	checkFlowSheet(tag?.textContent ?? '')
	checkCommandSheet(tag?.textContent ?? '')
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

	checkBot(runtime, claimed[1].registration.occupant, projected, subscribers)
	checkVim(runtime, installed.find(entry => entry.label === 'purifier: vim layer').callback, ctx, { projected, subscribers, serve }, claimed[2].registration.occupant)
	checkRail(runtime, run, installed.find(entry => entry.label === 'purifier: sidebar rail'),
		{ projected, subscribers, serve, tasks: sources.sessions, registry: sources.workspaces, workspace: { selection, opened } }, installed, layout)
	checkGroupRun(runtime, run, installed.find(entry => entry.label === 'purifier: running groups'), installed, serve, sources)
	checkNotices(runtime, { run, serve, installed, status, sources, opened, projected, subscribers, locale: localeFace })
	await checkCompletion(runtime, claimed[3].registration.occupant, { projected, subscribers })
	await checkNext(runtime, nextSeat.registration.occupant, { projected, subscribers })
	await checkCommand(runtime, run, installed, commandSeat?.registration?.occupant, { projected, subscribers })
	await checkApprovalNote(runtime, claimed.find(claim => claim.key === 'conversation.approval.detail'), { projected, subscribers, locale: localeFace })
	const boardSeat = claimed.find(claim => claim.registration?.options?.id === 'purifier-core-board')
	await checkCoreBoard(runtime, boardSeat, { run, serve, installed, sources, projected, subscribers })
	await checkSide(runtime, installed.find(entry => entry.label === 'purifier: side conversation').callback, sideSeat.registration.occupant,
		{ run, serve, installed, waits, claimed, commands, triggers, archived, forks, asks, nextFork,
			sideResources, sideTypes, panes, sideOpen, sideHandlers, retained, projected, subscribers })

	// The configuration page watches the namespace before it registers anything:
	// a host that never serves `purifier` shows no configure control at all.
	check('the settings watch follows the namespace the host half declares', watches[0]?.namespaces?.join(',') === 'purifier', JSON.stringify(watches[0]?.namespaces))
	check('nothing further is registered before the namespace is served',
		claimed.length === 13
		&& claimed.slice(11).map(claim => claim.key).join(',') === 'sidebar.right.pane.tab,purifier.side.conversation',
		claimed.map(c => c.key).join(', '))
	const releasedAt = released.length
	const stopWatch = watches[0].register(new Set(['purifier']))
	const bundleClaim = claimed.find(claim => claim.key === 'plugins.bundle.config')
	const rowClaim = claimed.find(claim => claim.key === 'plugins.row.config')
	check('the bundle page gets the form under the package name', bundleClaim?.registration?.options?.key === pkg.name, String(bundleClaim?.registration?.options?.key))
	check('the row page gets the form under package#row id', rowClaim?.registration?.options?.key === `${pkg.name}#purifier`, String(rowClaim?.registration?.options?.key))
	check('both pages mount one occupant, with the namespace scope injected', bundleClaim?.registration?.occupant === rowClaim?.registration?.occupant && rowClaim?.registration?.options?.inject?.().scope === scope)
	await checkConfigForm(runtime, rowClaim?.registration?.occupant, { scope, projected, writes, subscribers, locale: localeFace })
	stopWatch()
	check('dropping the watch drops both registrations',
		released.slice(releasedAt).join(',') === 'plugins.bundle.config,plugins.row.config', released.join(','))

	// The runtime text, not the source slice: the stylesheet interpolates the
	// bot's class name, and the browser only ever sees the result.
	checkCaret(tag.textContent, caretEffect, runtime, run)
	return tag.textContent
}

/**
 * Assert the configuration form the Plugins page mounts: the summary cell stays
 * empty, the page draws one field per knob in the host's order — a switch for a
 * knob that is only off and on, a segmented control for one with named stops,
 * and a bounded slider with a box beside it for the rest — and an edit is live
 * whichever control it came from: the stylesheet tag carries the new value
 * before the host has been told anything at all. The write that persists it
 * follows on the form's own debounce, as one mutation carrying the revision the
 * host holds at that moment.
 *
 * A refusal has to say so and stay retryable, an emptied box has to ask for no
 * write at all, a field that has left the shipped value has to offer the reset
 * that puts it back, and a namespace the host serves read-only has to take none.
 * The form's own sentences are its own, so they are read in both languages.
 * @param runtime - the stubbed React, whose state slots and effects are driven here.
 * @param occupant - the component both configuration slots registered.
 * @param settings - the stubbed settings controller, its projection and write log.
 */
async function checkConfigForm(runtime, occupant, settings) {
	const { scope, projected, writes, subscribers, locale } = settings
	projected.value = { orbSpin: 3, orbParticles: 64, glowBreath: 2.6, glowDrift: 7, botYaw: 16, botPitch: 13 }
	projected.revision = 7
	projected.writable = true
	projected.status = 'ready'
	writes.length = 0
	// The stylesheet the edits have to repaint: the tag the checks above left
	// mounted, which `watchTuning` is what connects to the knob table.
	const tag = runtime.document.head.children[0]
	const knobs = readClientKnobs()
	const model = readFormModel()
	const order = knobs.form
	const knobCount = order.length
	const spec = (key) => model.fields.find((field) => field.key === key)
	const sliders = order.filter((key) => spec(key).control === 'slider')
	const switches = order.filter((key) => spec(key).control === 'switch')
	const segmented = order.filter((key) => spec(key).control === 'segments')
	const served = (key) => projected.value[key] ?? knobs.defaults[key]
	const values = (keys) => keys.map((key) => served(key)).join(',')
	const defaultValues = (keys) => keys.map((key) => knobs.defaults[key]).join(',')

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
	/** The fields, in the order the form drew them: the host's own field order. */
	const fields = (tree) => nodes(tree, node => node.props?.['data-field'] !== undefined)
	const fieldOf = (tree, key) => fields(tree).find(node => node.props['data-field'] === key)
	/** One field's own subtree, so a control is read from the field that owns it. */
	const inField = (tree, key, match) => nodes(fieldOf(tree, key), match)
	const sliderOf = (tree, key) => inField(tree, key, node => node.type === 'input' && node.props.type === 'range')[0]
	const boxOf = (tree, key) => inField(tree, key, node => node.type === 'input' && node.props.type === 'text')[0]
	const switchOf = (tree, key) => inField(tree, key, node => node.props?.role === 'switch')[0]
	const segmentsOf = (tree, key) => inField(tree, key, node => node.props?.role === 'radiogroup')[0]
	const radiosOf = (tree, key) => inField(tree, key, node => node.props?.role === 'radio')
	const labelOf = (tree, key) => inField(tree, key, node => node.type === 'label')[0]
	const hintOf = (tree, key) => inField(tree, key, node => node.type === 'p')[0]
	const resetOf = (tree, key) => inField(tree, key, node => node.type === 'button' && String(node.props?.className).endsWith('-reset'))[0]
	const changedOf = (tree, key) => inField(tree, key, node => String(node.props?.className).endsWith('-changed'))[0]
	/** The name under a segment's glyph, which is one span or two. */
	const choiceNames = (tree, key) => radiosOf(tree, key).map((node) => {
		const parts = (Array.isArray(node.props.children) ? node.props.children : [node.props.children]).filter(Boolean)
		const name = parts[parts.length - 1]
		return typeof name?.props?.children === 'string' ? name.props.children : ''
	})
	const buttons = (tree) => nodes(tree, node => node.type === 'button')
	const saveButton = (tree) => buttons(tree).find(node => String(node.props?.className).endsWith('-save'))
	const defaultsButton = (tree) => buttons(tree).find(node => String(node.props?.className) === `${FORM_CLASS}-button`)
	const status = (tree) => nodes(tree, node => node.props?.role === 'status')[0]?.props?.children ?? ''

	runtime.resetHooks()
	check('the summary cell renders nothing', occupant({ view: 'summary', scope }) === null)
	let tree = render()
	// The host's own field order, drawn once: a knob the form never draws is a
	// knob only a patch can reach, and a knob it draws twice would save one field
	// from two inputs.
	check('the form draws one field per knob, in the host\'s order',
		fields(tree).map(node => node.props['data-field']).join(',') === order.join(','),
		fields(tree).map(node => node.props['data-field']).join(', '))
	check('the form draws every field exactly once', fields(tree).length === knobCount, String(fields(tree).length))
	// The sections come from the form's own model and reorder nothing: each one
	// holds its own fields, in the host's order, and every knob is in one.
	const sections = nodes(tree, node => node.props?.['data-group'] !== undefined)
	check('the form reads in the sections its model declares',
		sections.map(node => node.props['data-group']).join(',') === model.groups.join(','),
		sections.map(node => node.props['data-group']).join(', '))
	check('every section holds exactly the fields the model gives it', sections.every((section, at) => {
		const held = nodes(section, node => node.props?.['data-field'] !== undefined).map(node => node.props['data-field'])
		const want = model.fields.filter(field => field.group === model.groups[at]).map(field => field.key)
		return held.length > 0 && held.join(',') === want.join(',')
	}), sections.map((section, at) => `${model.groups[at]}:${nodes(section, n => n.props?.['data-field'] !== undefined).length}`).join(', '))
	// The control each knob deserves, read off the range the host declares rather
	// than off taste: off-and-on is a switch, one named stop per value is a
	// segmented control, and everything else is a slider with a box for a value
	// that is typed rather than dragged.
	// And the table in the README that says which control each range gets: its three rows are
	// read against the host's own bounds, so a knob that turns up with an off-and-on range is
	// a switch the table has to name, and the count of what is left has to be the count.
	const readmeTable = fs.readFileSync(path.join(here, 'README.md'), 'utf8')
	const switchRow = (/\| off and on \|[^\n]*\|([^\n]*)\|/.exec(readmeTable) ?? [])[1] ?? ''
	const segmentRow = (/\| a few named stops \|[^\n]*\|([^\n]*)\|/.exec(readmeTable) ?? [])[1] ?? ''
	const restRow = (/\| anything else \|[^\n]*\|([^\n]*)\|/.exec(readmeTable) ?? [])[1] ?? ''
	const said = (row) => [...row.matchAll(/`([A-Za-z][A-Za-z0-9]*)`/g)].map((match) => match[1])
	const isSwitch = (key) => knobs.bounds[key][0] === 0 && knobs.bounds[key][1] === 1
	const isSegments = (key) => spec(key).control === 'segments'
	const switchKnobs = order.filter(isSwitch)
	const segmentKnobs = order.filter(isSegments)
	const restKnobs = order.filter((key) => isSwitch(key) === false && isSegments(key) === false)
	const words = { nineteen: 19, twenty: 20, 'twenty-one': 21, 'twenty-two': 22 }
	const restSaid = /the other ([a-z-]+)/.exec(restRow)
	check('the README\'s control table names every switch and segment, and counts the rest right',
		switchKnobs.every((key) => said(switchRow).includes(key))
			&& segmentKnobs.every((key) => said(segmentRow).includes(key))
			&& words[restSaid?.[1]] === restKnobs.length,
		`${switchKnobs.length} switch(es), ${segmentKnobs.length} segment(s), ${restKnobs.length} other(s); the table says ${restSaid?.[1]} and misses ${JSON.stringify(switchKnobs.filter((key) => !said(switchRow).includes(key)))}`)
	// And the knob table itself: each row's default and range against the two tables the bundle
	// declares. Both sides are machine-readable, so this pair is held too — the same shape as
	// the control table above, and the same kind of drift, one table over.
	// Bounded to the knobs' own section: the README has other tables of the same shape — the
	// profile's own keys among them — and a scan that read them all would name rows this file
	// has no business judging.
	const knobSection = (() => {
		const from = readmeTable.indexOf('\n## Knobs')
		const to = readmeTable.indexOf('\n## ', from + 1)
		return from === -1 ? '' : readmeTable.slice(from, to === -1 ? undefined : to)
	})()
	const knobRows = [...knobSection.matchAll(/^\| `([A-Za-z][A-Za-z0-9]*)` \| ([^|]+) \| ([^|]+) \|/gm)]
		.map((match) => ({ key: match[1], said: match[2].trim(), range: match[3].trim() }))
	const wrongRows = []
	const notNumeric = []
	for (const row of knobRows) {
		const bounds = knobs.bounds[row.key] ?? []
		const said = row.range.split('–').map((one) => Number(one.trim()))
		if (said.length !== 2 || said.some((one) => Number.isFinite(one) === false)) {
			// The wordmark's row states a length in words rather than a range. It is named in
			// the detail rather than judged, so a numeric row cannot hide behind it.
			notNumeric.push(`${row.key} (${row.range})`)
			continue
		}
		const declared = knobs.defaults[row.key]
		if (declared === undefined || said[0] !== bounds[0] || said[1] !== bounds[1] || Number(row.said) !== declared) {
			wrongRows.push(`${row.key}: says ${row.said} in ${row.range}, declares ${declared} in ${bounds[0]}–${bounds[1]}`)
		}
	}
	check('the README\'s knob table carries the default and the range the bundle declares',
		knobRows.length > 25 && wrongRows.length === 0,
		`${knobRows.length} row(s), ${notNumeric.length} not a range: ${notNumeric.join(', ')}${wrongRows.length === 0 ? '' : ' — ' + wrongRows.slice(0, 4).join(' | ')}`)
	check('every field is edited by the control its range deserves', order.every((key) => {
		const field = spec(key)
		const [min, max] = knobs.bounds[key]
		if (field.control === 'switch') return min === 0 && max === 1 && switchOf(tree, key) !== undefined
		if (field.control === 'segments') {
			return min === 0 && max === field.options.length - 1
				&& segmentsOf(tree, key) !== undefined && radiosOf(tree, key).length === field.options.length
		}
		return field.control === 'slider' && field.step !== undefined
			&& sliderOf(tree, key) !== undefined && boxOf(tree, key) !== undefined
	}), model.fields.map(field => `${field.key}:${field.control}`).join(', '))
	// Every field is named, and the name is wired to the control it names: a
	// label that points at nothing reads as decoration to a screen reader.
	check('every field is labelled, and the label points at its control', order.every((key) => {
		const label = labelOf(tree, key)
		if (label === undefined || typeof label.props.children !== 'string' || label.props.children.trim() === '') return false
		const control = switchOf(tree, key) ?? sliderOf(tree, key)
		return control === undefined
			? segmentsOf(tree, key)?.props['aria-labelledby'] === label.props.id
			: label.props.htmlFor === control.props.id
	}), order.map(key => `${key}:${String(labelOf(tree, key)?.props.htmlFor ?? labelOf(tree, key)?.props.id)}`).join(', '))
	// Hovering a field has to say what the knob does, in the host's own words, and
	// say the range it takes — except for the knobs whose range is off and on,
	// where the switch and the label already say so.
	check('every field explains itself on hover', order.every((key) => {
		const [min, max] = knobs.bounds[key]
		const text = fieldOf(tree, key)?.props?.title
		if (typeof text !== 'string' || !text.startsWith(knobs.hints[key] ?? '\u0000')) return false
		return min === 0 && max === 1 ? text === knobs.hints[key] : text.endsWith(` (${min}–${max})`)
	}), order.map(key => String(fieldOf(tree, key)?.props?.title)).join(' | '))

	check('the sliders and their boxes show the values the host serves',
		sliders.every(key => sliderOf(tree, key).props.value === served(key) && boxOf(tree, key).props.value === String(served(key))),
		sliders.map(key => `${key}:${sliderOf(tree, key).props.value}/${boxOf(tree, key).props.value}`).join(', '))
	check('every switch reads the state the host serves',
		switches.every(key => switchOf(tree, key).props['aria-checked'] === (served(key) === 1)),
		switches.map(key => `${key}:${String(switchOf(tree, key).props['aria-checked'])}`).join(', '))
	check('every segmented control selects the stop the host serves',
		segmented.every(key => radiosOf(tree, key).findIndex(node => node.props['aria-checked'] === true) === Math.round(served(key))),
		segmented.map(key => `${key}:${radiosOf(tree, key).findIndex(node => node.props['aria-checked'] === true)}`).join(', '))
	check('every slider carries the range the host declares', sliders.every(key =>
		sliderOf(tree, key).props.min === knobs.bounds[key][0] && sliderOf(tree, key).props.max === knobs.bounds[key][1]
		&& boxOf(tree, key).props.inputMode === 'decimal'))
	// A field that has left the value this bundle ships says so, and the control
	// that puts it back is right there — that is the whole point of the mark.
	const moved = order.filter(key => served(key) !== knobs.defaults[key])
	check('a field that has left the shipped value says so, and offers the way back',
		moved.length > 0
		&& moved.every(key => changedOf(tree, key) !== undefined && resetOf(tree, key) !== undefined)
		&& order.filter(key => !moved.includes(key)).every(key => changedOf(tree, key) === undefined && resetOf(tree, key) === undefined),
		`${moved.length} of ${knobCount} moved`)
	check('Save is disabled while nothing has moved', saveButton(tree)?.props.disabled === true)

	// An edit is live: the stylesheet the shell is wearing takes the new duration
	// before the host is told anything. Two knobs move — one inside its range, one
	// past it — and both take the clamp the projection's own reader would apply.
	sliderOf(tree, 'glowBreath').props.onChange({ target: { value: '4.4' } })
	sliderOf(tree, 'orbParticles').props.onChange({ target: { value: '999' } })
	check('a slider repaints the shell before the host hears it',
		writes.length === 0 && tag?.textContent.includes('dsh-purifier-breathe 4.4s') === true,
		`${writes.length} write(s)`)
	tree = render()
	check('a slider past its range is held at the bound', sliderOf(tree, 'orbParticles').props.value === knobs.bounds.orbParticles[1], String(sliderOf(tree, 'orbParticles').props.value))
	check('Save wakes up once a value moves', saveButton(tree)?.props.disabled === false)

	// The projection is one round trip behind during a drag: the value it still
	// holds must not pull the knob back out from under the pointer.
	project({ value: { ...projected.value, orbParticles: 64 } })
	tree = render()
	check('a stale projection does not undo an edit in flight',
		sliderOf(tree, 'orbParticles').props.value === 200 && sliderOf(tree, 'glowBreath').props.value === 4.4,
		`${sliderOf(tree, 'orbParticles').props.value} / ${sliderOf(tree, 'glowBreath').props.value}`)

	// A switch and a segmented control are edits like any other: the same table,
	// the same debounce, the same one write for all of them together.
	switchOf(tree, 'vimEnabled').props.onClick()
	radiosOf(tree, 'railMarks')[2].props.onClick()
	tree = render()
	check('a switch flips the knob the host will be told about',
		switchOf(tree, 'vimEnabled').props['aria-checked'] === true, String(switchOf(tree, 'vimEnabled').props['aria-checked']))
	check('a segmented control takes the stop that was clicked',
		radiosOf(tree, 'railMarks')[2].props['aria-checked'] === true, String(radiosOf(tree, 'railMarks')[2].props['aria-checked']))

	// The write follows on the debounce, as one mutation for every knob that
	// moved, in the form's row order, fenced with the revision the host holds now.
	runtime.advance(400)
	await settle()
	tree = render()
	check('the edits land as one write, clamped, in field order', JSON.stringify(writes.at(-1)) === JSON.stringify({
		ops: [
			{ op: 'set', path: ['orbParticles'], value: 200 },
			{ op: 'set', path: ['glowBreath'], value: 4.4 },
			{ op: 'set', path: ['railMarks'], value: 2 },
			{ op: 'set', path: ['vimEnabled'], value: 1 },
		],
		revision: 7,
	}), JSON.stringify(writes.at(-1)))
	check('an accepted write reports itself', status(tree) === 'Saved to the profile patch', status(tree))
	check('a write in flight keeps Save busy', saveButton(tree)?.props.disabled === false)

	// The echo is the host's copy of what was written: the queue retires, Save
	// goes quiet, and the form keeps showing it.
	project({ value: { ...projected.value, orbParticles: 200, glowBreath: 4.4, railMarks: 2, vimEnabled: 1 } })
	tree = render()
	check('the echo is the value the form shows',
		sliderOf(tree, 'orbParticles').props.value === 200 && switchOf(tree, 'vimEnabled').props['aria-checked'] === true
		&& radiosOf(tree, 'railMarks')[2].props['aria-checked'] === true)
	check('the echo leaves Save with nothing to do', saveButton(tree)?.props.disabled === true)

	// A refusal is not a lost edit — the value is already live — so it has to say
	// so and leave Save holding the retry.
	scope.mutate = (ops, revision) => { writes.push({ ops, revision }); return Promise.resolve(false) }
	sliderOf(tree, 'glowDrift').props.onChange({ target: { value: '9' } })
	tree = render()
	runtime.advance(400)
	await settle()
	tree = render()
	check('a refused write says so', status(tree) === 'The host refused the write', status(tree))
	check('a refused write stays live, and Save carries the retry',
		sliderOf(tree, 'glowDrift').props.value === 9 && saveButton(tree)?.props.disabled === false,
		`${sliderOf(tree, 'glowDrift').props.value} / ${saveButton(tree)?.props.disabled}`)
	const refused = writes.length
	saveButton(tree).props.onClick()
	check('Save writes what is queued without waiting for the debounce', writes.length === refused + 1, `${writes.length} writes`)

	// Clearing a field is not a request to write a zero.
	scope.mutate = (ops, revision) => { writes.push({ ops, revision }); return Promise.resolve(true) }
	const queued = writes.length
	boxOf(tree, 'orbSpin').props.onChange({ target: { value: '' } })
	tree = render()
	runtime.advance(400)
	await settle()
	tree = render()
	check('an emptied field asks for no write', writes.length === queued && boxOf(tree, 'orbSpin').props.value === '', `${writes.length} writes`)

	// The declared defaults are one press away, and they are applied the way any
	// other edit is: live, then written.
	defaultsButton(tree).props.onClick()
	tree = render()
	check('the defaults button applies the declared defaults',
		sliders.every(key => sliderOf(tree, key).props.value === knobs.defaults[key])
		&& switches.every(key => switchOf(tree, key).props['aria-checked'] === (knobs.defaults[key] === 1))
		&& segmented.every(key => radiosOf(tree, key).findIndex(node => node.props['aria-checked'] === true) === knobs.defaults[key]),
		`${values(sliders)} vs ${defaultValues(sliders)}`)
	check('the defaults leave nothing marked as moved',
		order.every(key => changedOf(tree, key) === undefined), String(fields(tree).length))
	runtime.advance(400)
	await settle()
	check('the defaults land as one write', writes.length === queued + 1, `${writes.length} writes`)

	// One field's own way back: the reset moves that knob and leaves the others
	// where they are. The projection echoes the defaults first, so the queue the
	// last press left behind retires and the two fields below are the host's own
	// values again.
	project({ value: { ...projected.value, ...knobs.defaults } })
	tree = render()
	tree = render()
	project({ value: { ...projected.value, glowBreath: 9, glowDrift: 3 } })
	tree = render()
	const held = writes.length
	resetOf(tree, 'glowBreath').props.onClick()
	tree = render()
	check('a field\'s reset puts that field back, and only that field',
		sliderOf(tree, 'glowBreath').props.value === knobs.defaults.glowBreath
		&& sliderOf(tree, 'glowDrift').props.value === 3
		&& changedOf(tree, 'glowBreath') === undefined && changedOf(tree, 'glowDrift') !== undefined,
		`${sliderOf(tree, 'glowBreath').props.value} / ${sliderOf(tree, 'glowDrift').props.value}`)
	await settle()
	check('the reset writes what it put back', writes.length > held && writes.at(-1).ops.some(op => op.path[0] === 'glowBreath'), JSON.stringify(writes.at(-1)))

	// A namespace the host has not served yet, and one it serves read-only: both
	// open with the form dead, and each says which it is.
	project({ status: 'unavailable' })
	tree = mount()
	check('a namespace the host has not served yet waits', status(tree) === 'Waiting for the host configuration…' && saveButton(tree)?.props.disabled === true, status(tree))
	project({ status: 'ready', writable: false })
	tree = mount()
	check('a read-only namespace opens with the whole form disabled',
		inputs(tree).every(input => input.props.disabled === true) && buttons(tree).every(node => node.props.disabled === true))
	check('a read-only namespace says so', status(tree) === 'This configuration is read-only here', status(tree))

	project({ writable: true })
	tree = mount({ view: 'summary' })
	check('mounting for a summary reads nothing back', tree === null)

	// The box is a text field, so the arrows a number box would have stepped with
	// are the form's own: one step of the knob's own size, held at the bound the
	// field declares, and applied live like any other edit. The two knobs are the
	// spin and the gaze rather than the caret's own: the caret is checked next,
	// against the shipped widths, and a form that left one of them stepped would
	// be the check failing on itself.
	project({ value: { ...projected.value, orbSpin: 3, botYaw: 0 } })
	tree = mount()
	boxOf(tree, 'orbSpin').props.onKeyDown({ key: 'ArrowUp', preventDefault: () => {} })
	tree = render()
	// The step is the knob's own — a tenth for the spin — and the form rounds what
	// it writes the way the slider's fill is rounded, so the two are compared as the
	// value the box carries rather than as floats.
	check('the box steps by its own step from the keyboard',
		Number(boxOf(tree, 'orbSpin').props.value) === 3.1, String(boxOf(tree, 'orbSpin').props.value))
	runtime.advance(400)
	await settle()
	tree = render()
	boxOf(tree, 'botYaw').props.onKeyDown({ key: 'ArrowDown', preventDefault: () => {} })
	tree = render()
	check('a step past the bound is held at it', Number(boxOf(tree, 'botYaw').props.value) === 0, String(boxOf(tree, 'botYaw').props.value))

	// The form's own sentences are the reader's: the shell's language is what the
	// labels, the sentences and the two buttons are drawn in.
	const english = { save: saveButton(tree).props.children, label: labelOf(tree, 'orbSpin').props.children, hint: hintOf(tree, 'orbSpin').props.children, choice: choiceNames(tree, 'caretStyle')[0] }
	locale.set('zh')
	tree = render()
	const chinese = { save: saveButton(tree).props.children, label: labelOf(tree, 'orbSpin').props.children, hint: hintOf(tree, 'orbSpin').props.children, choice: choiceNames(tree, 'caretStyle')[0] }
	check('the form reads in the shell\'s language',
		chinese.save === '保存' && chinese.save !== english.save
		&& chinese.label !== english.label && chinese.hint !== english.hint && chinese.choice !== english.choice,
		`${english.label} -> ${chinese.label}`)
	check('every field is named and explained in Chinese', order.every((key) => {
		const hint = hintOf(tree, key)?.props?.children
		return typeof labelOf(tree, key)?.props?.children === 'string' && typeof hint === 'string' && hint.length > 8
	}), order.map(key => `${key}:${String(hintOf(tree, key)?.props?.children).length}`).join(', '))
	check('every enumerated choice is named in Chinese',
		segmented.every(key => choiceNames(tree, key).every(name => name !== '')), segmented.map(key => choiceNames(tree, key).join('/')).join(', '))
	project({ status: 'ready' })
	tree = mount()
	check('a form mounted while the shell reads Chinese opens in Chinese', labelOf(tree, 'orbSpin').props.children !== english.label, String(labelOf(tree, 'orbSpin').props.children))
	locale.set('en')
	tree = render()
	check('switching back restores the English copy', labelOf(tree, 'orbSpin').props.children === english.label, String(labelOf(tree, 'orbSpin').props.children))

	// The search box, and the one seat that asks for it. It narrows the form to
	// the knobs a query finds — the sections go with the fields that did not
	// match, and an empty query is the form as it ships — and a query that finds
	// nothing says so rather than drawing thirteen headings over no fields. What
	// a query is matched against is the words of the language the form is reading
	// plus the knob's own key, which is what the host half, the profile patch and
	// the field's hover text call it.
	const searchBoxOf = (tree) => nodes(tree, node => String(node.props?.className).endsWith('-searchBox'))[0]
	const searchClearOf = (tree) => nodes(tree, node => String(node.props?.className).endsWith('-searchClear'))[0]
	const searchNoteOf = (tree) => nodes(tree, node => String(node.props?.className).endsWith('-searchNote'))[0]
	const drawnFields = (tree) => fields(tree).map(node => node.props['data-field'])
	const sectionIds = (tree) => nodes(tree, node => node.props?.['data-group'] !== undefined).map(node => node.props['data-group'])
	const drawn = (tree) => `${sectionIds(tree).join(',') || '(none)'} | ${drawnFields(tree).join(',') || '(none)'}`
	/** One keystroke in the box, the way React hands the form its value. */
	const typeIn = (value) => {
		searchBoxOf(tree).props.onChange({ target: { value } })
		tree = render({ search: true })
	}

	tree = mount()
	check('a seat that does not ask for the search draws no box', searchBoxOf(tree) === undefined)
	locale.set('zh')
	tree = mount({ search: true })
	check('the seat that asks for it gets one search field, named and placed',
		searchBoxOf(tree)?.props.type === 'search' && searchBoxOf(tree)?.props.placeholder === '搜索这些开关…'
			&& searchBoxOf(tree)?.props['aria-label'] === '搜索设置项' && searchBoxOf(tree)?.props.value === '',
		`${String(searchBoxOf(tree)?.props.type)} ${String(searchBoxOf(tree)?.props.placeholder)}`)
	check('the count that goes with it is a live region, in the page before it has anything to say',
		searchNoteOf(tree)?.props.role === 'status' && searchNoteOf(tree)?.props.children === '',
		`${String(searchNoteOf(tree)?.props.role)} ${JSON.stringify(searchNoteOf(tree)?.props.children)}`)
	check('and the form under it is the whole form',
		drawnFields(tree).length === knobCount && sectionIds(tree).join(',') === model.groups.join(','), drawn(tree))
	typeIn('vim')
	check('a query narrows the sections to the knobs it finds',
		drawn(tree) === 'vim | vimEnabled,vimAutoInsert,vimSequenceMs', drawn(tree))
	check('and the count says how many that is', searchNoteOf(tree)?.props.children === '匹配 3 个开关', String(searchNoteOf(tree)?.props.children))
	typeIn('光标 闪烁')
	check('a second term narrows the answer rather than widening it',
		drawnFields(tree).join(',') === 'caretEnabled,caretBlinkMs', drawn(tree))
	typeIn('闪烁 光标')
	check('and the order the terms are typed in does not matter',
		drawnFields(tree).join(',') === 'caretEnabled,caretBlinkMs', drawn(tree))
	typeIn('导入')
	check('naming a section finds what stands under it', drawn(tree) === 'import | importEnabled,importMaxMessages', drawn(tree))
	typeIn('caretBlinkMs')
	check('and the knob\'s own key finds it', drawnFields(tree).join(',') === 'caretBlinkMs', drawn(tree))
	typeIn('thickness')
	check('a query is read in the language the form is drawn in, not in the other one',
		drawnFields(tree).length === 0 && sectionIds(tree).length === 0
			&& searchNoteOf(tree)?.props.children === '没有匹配的开关，换个词试试。',
		`${drawn(tree)} / ${String(searchNoteOf(tree)?.props.children)}`)
	check('a page with nothing to show keeps its Save and its own live line',
		saveButton(tree) !== undefined && nodes(tree, node => String(node.props?.className).endsWith('-live')).length === 1,
		drawn(tree))
	locale.set('en')
	tree = render({ search: true })
	check('and the same word finds the knob in the language it belongs to',
		drawnFields(tree).join(',') === 'caretWidth', drawn(tree))
	check('the count is the reader\'s language too', searchNoteOf(tree)?.props.children === '1 knob matches', String(searchNoteOf(tree)?.props.children))
	searchClearOf(tree)?.props.onClick()
	tree = render({ search: true })
	check('the clear control empties the box and puts the whole form back',
		searchBoxOf(tree)?.props.value === '' && drawnFields(tree).length === knobCount && sectionIds(tree).length === model.groups.length,
		drawn(tree).slice(0, 80))
	typeIn('vim')
	let claimed = false
	searchBoxOf(tree).props.onKeyDown({ key: 'Escape', preventDefault: () => { claimed = true } })
	tree = render({ search: true })
	check('Escape empties the box and claims the key from the panel it stands in',
		claimed && searchBoxOf(tree)?.props.value === '' && drawnFields(tree).length === knobCount, `${String(claimed)} ${drawn(tree).slice(0, 40)}`)
	let surrendered = false
	searchBoxOf(tree).props.onKeyDown({ key: 'Escape', preventDefault: () => { surrendered = true } })
	check('and an empty box leaves Escape to that panel', surrendered === false)
	tree = mount()

	// The form leaves the shell where it found it: the checks below draw with the
	// knobs this one moved, and a form that outlived its own edits would be the
	// page still wearing them.
	defaultsButton(tree).props.onClick()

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
	check('out-of-range values are clamped, unusable ones fall back', clamped.orbSpin === 8 && clamped.orbParticles === 12 && clamped.glowBreath === 4.6 && clamped.botYaw === 4.2, JSON.stringify(clamped))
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
	// Every knob the form draws, plus the wordmark it does not: the field rides the
	// same projection and the sidebar writes it back through the same controller,
	// so a namespace that lost it would take the in-place edit with it.
	check('the settings projection builds a form', Object.keys(dict).length === readClientKnobs().form.length + 1, Object.keys(dict).join(', '))
	const spin = json === undefined ? undefined : json.refs[String(dict.orbSpin)].meta
	check('every field is live-editable and labelled', spin?.volatile === true && spin?.min === 0 && spin?.max === 8 && typeof spin?.description === 'string', JSON.stringify(spin))
	const word = json === undefined ? undefined : json.refs[String(dict.logoText)]?.meta
	check('the projection carries the wordmark as a live string field', word?.volatile === true && word?.max === 32 && word?.default === 'PURIFIER', JSON.stringify(word))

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
 * Assert the wordmark's two ordering promises.
 *
 * The sheet says it twice in one paragraph: this fragment sits after the
 * brand-title one, so an equal specificity would already win, and the `html`
 * element in front is what makes each rule that reaches a shell local win
 * outright. Both are read here — the order out of the assembled sheet, and the
 * prefix off every rule that names a shell local rather than a class of this
 * bundle's own.
 * @param css - the stylesheet text the browser receives.
 */
function checkWordmarkSheet(css) {
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
	// The brand-title fragment writes the same selector this one does, so "after it" is
	// read as the second occurrence: both have to be there, and the later one is this
	// fragment's. A missing marker fails rather than passing on `-1`.
	const first = bare.indexOf("[class*='_brandName']")
	const last = bare.lastIndexOf("[class*='_brandName']")
	check('the wordmark fragment sits after the brand-title rules it has to outrank',
		first !== -1 && last > first, `${first} -> ${last}`)
	// Every rule that reaches a shell local carries the element in front. Only the two
	// shell locals this fragment names are judged — the bundle's own classes are exempt,
	// because nothing else paints them — and the sheet's other fragments are left alone.
	const shellRules = [...bare.matchAll(/(^|\})\s*([^{}@]*\[class\*='_(?:brandName|logoRow)'\][^{}]*)\{/g)]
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
	const fragmentStart = bare.lastIndexOf("[class*='_brandName']")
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
	const looseSelectors = [...bare.matchAll(/([^{}]+)\{/g)]
		.map((match) => match[1].replace(/\s+/g, ' ').trim())
		.filter((selector) => /_folder|_chevron/.test(selector) && !/_projectRow/.test(selector))
	check('and every rule naming the shared folder or chevron is scoped to the row that owns it',
		looseSelectors.length === 0, looseSelectors.join(' | '))
}

/**
 * Drive the running group's mark against a stubbed tree.
 *
 * React is not rendered here either: the pass is plain DOM code over the two
 * snapshots the workspace browser itself reads, so what these checks drive is
 * the real pass, the real watcher and the real subscriptions. The fixture is the
 * shell's own markup for a grouped list — a section per group, the row it heads,
 * and a child group nested inside its parent — with the Session rows under the
 * child, which is what folding the group takes away.
 * @param runtime - the stubbed DOM, with its node and observer fixtures on it.
 * @param run - the harness's effect runner, which returns the effect's disposer.
 * @param effect - the effect the browser half installed for the running groups.
 * @param installed - every effect the stub context holds, for the subscriptions'.
 * @param serve - the harness's service arrival, which delivers the two snapshots.
 * @param sources - the Session and Workspace stubs, each with the snapshot it
 *   serves and the listeners its own `subscribe` collected.
 */
function checkGroupRun(runtime, run, effect, installed, serve, sources) {
	const sessions = sources.sessions
	const workspaces = sources.workspaces
	const document = runtime.document
	const ROW = "[class*='_projectRow']"
	const COLUMN = "[class*='_sidebarCol']"
	const MARK = 'data-purifier-running'
	const KEY = 'workspace:'
	/** Move both snapshots the way the host does: a new one, then its listeners. */
	const settle = () => {
		for (const listener of [...sessions.listeners, ...workspaces.listeners]) listener()
		runtime.tick(runtime.now)
	}
	/** The keys of the group rows carrying the mark right now. */
	const lit = () => rows
		.filter(row => row.hasAttribute(MARK))
		.map(row => String(row.getAttribute('data-row-key')).slice(KEY.length))

	const column = runtime.node('div')
	column.className = 'L_sidebarCol__a'
	const list = runtime.node('div')
	list.className = 'W_list__a'
	column.appendChild(list)
	const rows = []
	/** One group: its section, the row it heads, and the group it nests in. */
	const group = (key, parent) => {
		const section = runtime.node('div')
		section.className = 'W_groupSection__a'
		const row = runtime.node('div')
		row.className = 'W_projectRow__a'
		row.attributes['data-row-key'] = `${KEY}${key}`
		section.appendChild(row)
		rows.push(row)
		if (parent === undefined) list.appendChild(section)
		else {
			// The shell's own nesting for tree grouping: the child's section stands
			// inside the parent's, under the wrapper the tree renders.
			const wrapper = runtime.node('div')
			wrapper.closest = () => parent
			wrapper.appendChild(section)
			parent.appendChild(wrapper)
		}
		return section
	}
	const parentSection = group('wParent')
	const childSection = group('wChild', parentSection)
	group('wIdle')
	group('')
	const runningRow = runtime.node('div')
	runningRow.className = 'W_sessionRow__a'
	runningRow.attributes['data-row-key'] = 'session:s1'
	childSection.appendChild(runningRow)

	// What the snapshots say: a Session of the child group is running; one of the
	// parent sits idle but runs a subagent, which is the dot's own second case;
	// one no Workspace accounts for is running, which is the ungrouped bucket; and
	// the third group has nothing live under it at all.
	sessions.snapshot.ids = ['s1', 's2', 's3', 's4']
	sessions.snapshot.byId = {
		s1: { id: 's1', running: true },
		s2: { id: 's2', running: false },
		s3: { id: 's3', running: false },
		s4: { id: 's4', running: true },
		s3a: { id: 's3a', running: true },
	}
	sessions.snapshot.projectionsBySession = { s3: { values: { subagentCatalog: [{ id: 's3a' }] } } }
	workspaces.snapshot.items = [
		{ workspaceId: 'wParent', sessionIds: ['s2', 's3'] },
		{ workspaceId: 'wChild', sessionIds: ['s1'] },
		{ workspaceId: 'wIdle', sessionIds: [] },
	]

	// The feature installs before the column is rendered — the harness serves the
	// selectors a check published, so the column is first served as absent, which
	// is the state a cold boot is in — and then the page is watched until the
	// sidebar is there, and the rows are watched from then on.
	const before = runtime.observers.length
	globalThis.MutationObserver = runtime.mutationObserver
	runtime.serve(COLUMN, [])
	const dispose = run(effect)
	const boot = runtime.observers.slice(before).find(observer => observer.targets[0]?.target === document.body)
	check('the running groups watch the page until the column renders', boot !== undefined)
	runtime.serve(COLUMN, [column])
	runtime.serve(ROW, rows)
	boot?.emit()
	const columnWatch = runtime.observers.slice(before).find(observer => observer.targets[0]?.target === column)
	check('the rows are watched where they mount, and the page is let go',
		columnWatch !== undefined && boot?.targets.length === 0 && columnWatch.targets[0]?.options?.subtree === true,
		JSON.stringify(columnWatch?.targets[0]?.options))
	runtime.tick(runtime.now)
	check('nothing is lit until the shell answers with its snapshots', lit().length === 0, lit().join(','))

	// The two services arrive after the row does, and the first snapshot to land
	// lights the screen as it stands.
	serve()
	settle()
	check('a group with a running Session on it is lit', lit().includes('wChild'), lit().join(','))
	check('a group whose Session only runs a subagent is lit too, as the dot is',
		lit().includes('wParent'), lit().join(','))
	check('a group with nothing live under it is not lit', lit().includes('wIdle') === false, lit().join(','))
	check('Sessions no Workspace accounts for light the ungrouped row', lit().includes(''), lit().join(','))
	// The pass is idempotent by construction — it writes only what differs — and
	// it measures nothing: the glyph is dressed, the layout is not asked.
	const writes = rows.map(row => row.writes)
	const rects = rows.map(row => row.rects)
	settle()
	settle()
	check('a pass writes only what differs', rows.every((row, index) => row.writes === writes[index]), rows.map(row => row.writes).join(','))
	check('a pass measures nothing', rows.every((row, index) => row.rects === rects[index]), rows.map(row => row.rects).join(','))

	// The fold: a collapsed group renders no Session rows at all, so the running
	// row — and the glow hanging off its dot — leaves the document with them.
	runningRow.remove()
	columnWatch?.emit()
	runtime.tick(runtime.now)
	check('a folded group keeps the light its unmounted rows could no longer give',
		childSection.children[0].hasAttribute(MARK), String(childSection.children[0].getAttribute(MARK)))
	check('and so does the group above the folded one', parentSection.children[0].hasAttribute(MARK))

	// The work ends while the group is folded, where no row is left to observe it:
	// the light follows the shell's own state, not the document. The parent stays
	// lit on its own account — a Session of its own still runs a subagent — and
	// only goes out when that ends too.
	sessions.snapshot.byId.s1 = { id: 's1', running: false }
	settle()
	check('the light goes out when the work ends inside a folded group',
		childSection.children[0].hasAttribute(MARK) === false, lit().join(','))
	check('a group above it stays lit on its own live Session',
		parentSection.children[0].hasAttribute(MARK), lit().join(','))
	sessions.snapshot.byId.s3a = { id: 's3a', running: false }
	settle()
	check('the group above it goes out once nothing under it is live',
		parentSection.children[0].hasAttribute(MARK) === false, lit().join(','))

	// Unmounting takes the marks, the row watcher and the subscriptions back out.
	const snapshots = installed.find(entry => entry.label === 'purifier: group snapshots')
	dispose()
	check('unmounting takes every running-group mark back out', lit().length === 0, lit().join(','))
	check('unmounting drops the row watcher', columnWatch?.targets.length === 0)
	snapshots?.dispose()
	check('unmounting drops the snapshot subscriptions',
		sessions.listeners.length === 0 && workspaces.listeners.length === 0,
		`${sessions.listeners.length} / ${workspaces.listeners.length}`)
	delete globalThis.MutationObserver
}

/**
 * The mode copy the browser half carries, read out of the artifact the way the
 * knob tables are read: the table is a literal in the shipped file, and nothing
 * at runtime compares it with the declaration it translates.
 * @returns one entry per mode: the id, the English pair and the Chinese pair.
 */
/**
 * Assert the notices: a top-level Session that stops running, or starts
 * waiting on the reader, raises one system notification while the window is
 * not in front, and a click on it opens that Session through the shell's own
 * navigation.
 *
 * The state is the shell's — the Session status map its sidebar reads — so the
 * checks move that map the way the shell does and read back what the platform
 * was asked to show. What is pinned beside the two transitions is everything
 * that must stay quiet: the first snapshot, a reader who is looking, a
 * subagent finishing, an interaction already announced, and the switch.
 * @param runtime - the stubbed page.
 * @param deps - the effect runner, the services' stores and the knob projection.
 */
function checkNotices(runtime, deps) {
	const { run, serve, installed, status, sources, opened, projected, subscribers, locale } = deps
	const effect = installed.find(entry => entry.label === 'purifier: notices')
	check('the notices install as an effect of their own', effect !== undefined, installed.map(entry => entry.label).join(', '))
	if (effect === undefined) return
	const window = runtime.window
	const document = runtime.document
	/** What the platform was asked to show, and what became of each. */
	const raised = []
	let permission = 'granted'
	const asked = []
	class StubNotice {
		constructor(title, options) {
			this.title = title
			this.options = options
			this.closed = false
			raised.push(this)
		}
		close() { this.closed = true; this.onclose?.() }
		static get permission() { return permission }
		static requestPermission() { asked.push(permission); return Promise.resolve('granted') }
	}
	window.Notification = StubNotice
	let focused = true
	document.hasFocus = () => focused
	const focuses = []
	window.focus = () => { focuses.push('focus') }

	const list = (rows, ids = Object.keys(rows).filter(id => rows[id].origin !== 'subagent')) => {
		sources.sessions.snapshot = { ids, byId: rows, projectionsBySession: {} }
	}
	const move = (entries) => {
		status.snapshot = new Map(entries)
		for (const listener of [...status.listeners]) listener()
	}
	list({
		s1: { id: 's1', displayTitle: 'Refactor the parser', running: true },
		s2: { id: 's2', displayTitle: 'Fix the flaky test', running: false },
		c1: { id: 'c1', displayTitle: 'worker', running: true, origin: 'subagent', parentId: 's1' },
	})
	const before = status.listeners.length
	const dispose = run(effect)
	serve()
	check('the notices follow the shell\'s Session status once it is served', status.listeners.length === before + 1, `${before} -> ${status.listeners.length}`)

	const approval = { kind: 'approval', toolName: 'bash', key: 'approval:1' }
	move([['s1', { running: true }], ['s2', { running: false }], ['c1', { running: true }]])
	check('the first snapshot is a baseline, not news', raised.length === 0, `${raised.length} raised`)

	move([['s1', { running: false }], ['s2', { running: false }], ['c1', { running: true }]])
	check('a reader who is looking is not interrupted', raised.length === 0, `${raised.length} raised`)

	focused = false
	move([['s1', { running: true }], ['s2', { running: false }], ['c1', { running: true }]])
	move([['s1', { running: false }], ['s2', { running: false }], ['c1', { running: true }]])
	check('a Session that stops running while the window is behind raises one notice, titled with its name',
		raised.length === 1 && raised[0].title === 'Refactor the parser' && raised[0].options.body === 'Finished — your turn',
		JSON.stringify(raised.map(notice => [notice.title, notice.options.body])))
	check('each Session\'s notice carries its own tag, so a newer one replaces the last', raised[0]?.options.tag === 'dsh-purifier:s1', String(raised[0]?.options.tag))

	move([['s1', { running: false }], ['s2', { running: true, pendingInteraction: approval }], ['c1', { running: false }]])
	check('a Session that starts waiting on an approval says so, and names the tool',
		raised.length === 2 && raised[1].title === 'Fix the flaky test' && raised[1].options.body === 'Waiting for you to approve bash',
		JSON.stringify(raised.map(notice => [notice.title, notice.options.body])))
	check('a subagent finishing is a step of the task, not news', raised.every(notice => notice.title !== 'worker'), raised.map(notice => notice.title).join(', '))

	move([['s1', { running: false }], ['s2', { running: true, pendingInteraction: approval }], ['c1', { running: false }]])
	check('an interaction already announced is not announced again', raised.length === 2, `${raised.length} raised`)
	move([['s1', { running: false }], ['s2', { running: false, pendingInteraction: approval }], ['c1', { running: false }]])
	check('a Session that stops because it is waiting is the wait, not a finish', raised.length === 2, `${raised.length} raised`)

	move([['s1', { running: false }], ['s2', { running: true, pendingInteraction: { kind: 'question', key: 'q:1' } }], ['c1', { running: false }]])
	check('the next interaction in the same Session is news again, in its own words',
		raised.length === 3 && raised[2].options.body === 'Has a question for you', String(raised[2]?.options.body))

	const clicked = raised[1]
	const openedBefore = opened.length
	clicked.onclick?.()
	check('a click brings the window forward and opens the Session through the shell\'s navigation',
		focuses.length === 1 && opened.length === openedBefore + 1 && opened.at(-1) === 's2' && clicked.closed === true,
		`${focuses.length} focus / ${JSON.stringify(opened.slice(openedBefore))} / closed ${clicked.closed}`)

	window.emit('focus', {})
	check('the window coming back takes every notice it raised down', raised.every(notice => notice.closed), raised.map(notice => notice.closed).join(', '))

	locale.set('zh')
	move([['s1', { running: true }], ['s2', { running: false }], ['c1', { running: false }]])
	move([['s1', { running: false }], ['s2', { running: false }], ['c1', { running: false }]])
	check('a notice is said in the shell\'s language', raised.at(-1)?.options.body === '已完成，轮到你了', String(raised.at(-1)?.options.body))
	locale.set('en')

	const project = (values) => {
		projected.value = { ...(projected.value ?? {}), ...values }
		for (const listener of [...subscribers]) listener()
	}
	project({ notifyEnabled: 0 })
	const offAt = raised.length
	move([['s1', { running: true }], ['s2', { running: false }], ['c1', { running: false }]])
	move([['s1', { running: false }], ['s2', { running: false }], ['c1', { running: false }]])
	check('the switch off raises nothing', raised.length === offAt, `${raised.length - offAt} raised`)
	project({ notifyEnabled: 1 })

	permission = 'default'
	move([['s1', { running: true }], ['s2', { running: false }], ['c1', { running: false }]])
	move([['s1', { running: false }], ['s2', { running: false }], ['c1', { running: false }]])
	check('an undecided permission is asked for once, at the moment a notice is due', asked.length === 1, `${asked.length} ask(s)`)
	permission = 'denied'
	const deniedAt = raised.length
	move([['s1', { running: true }], ['s2', { running: false }], ['c1', { running: false }]])
	move([['s1', { running: false }], ['s2', { running: false }], ['c1', { running: false }]])
	check('a refused permission is final: nothing is shown and nothing is asked again', raised.length === deniedAt && asked.length === 1, `${raised.length - deniedAt} raised / ${asked.length} ask(s)`)
	permission = 'granted'

	dispose()
	check('unmounting drops the window watch', (runtime.windowListeners().focus ?? 0) === 0, JSON.stringify(runtime.windowListeners()))
	focused = true
	delete window.Notification
	delete document.hasFocus
}

function readModeCopy() {
	const source = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
	const table = /const MODE_COPY = \[([\s\S]*?)\n\t\t\]/.exec(source)
	if (table === null) return []
	return [...table[1].matchAll(/id: '([^']+)',\n\t\t\t\tname: '([^']+)',\n\t\t\t\tdescription: '([^']+)',\n\t\t\t\tzh: \{\n\t\t\t\t\tname: '([^']+)',\n\t\t\t\t\tdescription: '([^']+)',\n\t\t\t\t\},/g)]
		.map(match => ({ id: match[1], name: match[2], description: match[3], zh: { name: match[4], description: match[5] } }))
}

/**
 * Assert the three modes' Chinese copy is complete and still translates what
 * `modes.patch.yml` declares. The table is a copy, and a copy that drifts is
 * silently wrong: the picker keeps showing English, or translates a description
 * the declaration no longer carries.
 * @param patchPath - the modes patch the copy belongs to.
 */
function checkModeCopyTable(patchPath) {
	const copy = readModeCopy()
	check('the browser half carries one copy entry per mode', copy.length === 3, `${copy.length} entr(ies)`)
	const declared = fs.readFileSync(patchPath, 'utf8').replace(/\s+/g, ' ')
	const modes = declared.split('- id: preset-').length - 1
	check('every declared mode has a copy entry', modes === copy.length, `${modes} declared vs ${copy.length} translated`)
	for (const mode of copy) {
		check(`the copy for ${mode.name} matches the declaration`, declared.includes(`name: ${mode.name} `), mode.name)
		check(`the description for ${mode.name} matches the declaration`, declared.includes(mode.description.replace(/\s+/g, ' ')), mode.description.slice(0, 48))
		check(`the Chinese copy for ${mode.name} is its own`,
			mode.zh.name !== mode.name && mode.zh.description !== mode.description && mode.zh.description.length > 20, mode.zh.name)
	}
}

/**
 * The mode marks the browser half carries: for every preset it can draw, the
 * whole drawing and the ink the small surfaces take from it, read out of the
 * artifact the same way the copy table is.
 *
 * The records are written by `.tmp/mark-table.mjs` from the files themselves, so
 * the parse asserts the shape a reader can rely on: an id, an optional pinned
 * pair of names, then the tile and the ink.
 * @returns one entry per mark, or the ids that did not parse.
 */
function readModeMarks() {
	const source = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
	const ids = ['standard', 'ptc', 'minimal', 'cordis', 'protoss', 'zerg', 'terran']
	const unread = []
	const marks = ids.map((id) => {
		const record = new RegExp(`id: '${id}',\\n(?:\\t*names: (\\[[^\\]]*\\]),\\n)?\\t*tile: \`([\\s\\S]*?)\`,\\n\\t*mark: \`([\\s\\S]*?)\`,`).exec(source)
		if (record === null) {
			unread.push(id)
			return { id, names: undefined, tile: '', mark: '' }
		}
		return { id, names: record[1], tile: record[2], mark: record[3] }
	})
	return { marks, unread, source }
}

/**
 * The package's own mark, as the client carries it: the literal
 * `src/73-settings-mark.js` stands on, which is what the Settings panel's
 * navigation draws in this bundle's row.
 * @returns the drawing's text, or the empty string when the literal is gone.
 */
function readSettingsMark() {
	const source = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
	const open = 'const SETTINGS_MARK_ICON = `'
	const at = source.indexOf(open)
	if (at < 0) return ''
	const to = source.indexOf('`', at + open.length)
	return to < 0 ? '' : source.slice(at + open.length, to)
}

/**
 * Assert the drawings and the table that carries them: every preset the bundle
 * can mark has a file, the client holds that file's own text, the ink it draws
 * at 14px is the ink of that file and nothing else, and the names a mark answers
 * to are complete and belong to exactly one mode.
 *
 * The four the shell owns have no row, no module and no locale of this bundle's
 * — a patch may not rename a row — so what is asserted for them is the drawing,
 * which is what the client draws; the three this bundle declares are held to
 * their manifests in `checkModePresets`.
 */
function checkModeMarkTable() {
	const { marks, unread, source } = readModeMarks()
	check('every mode has a mark record in the browser half', unread.length === 0, unread.join(', ') || 'seven records')
	const copy = readModeCopy()
	const ids = new Set(marks.map(mark => mark.id))
	for (const mode of copy) check(`the mode ${mode.id} keeps a mark of its own`, ids.has(mode.id), mode.id)
	check('the table names the three it translates and pins the four it does not',
		marks.every(mark => (copy.some(mode => mode.id === mark.id) ? mark.names === undefined : typeof mark.names === 'string')),
		marks.map(mark => `${mark.id}:${mark.names === undefined ? 'copy' : 'pinned'}`).join(', '))

	// The family ground every drawing of this bundle stands on, and the seam that
	// says where its ink begins. What stands *on* that ground differs on purpose:
	// the four the shell ships wear the purifier core's brackets, and the three
	// this bundle declares put menu rows straight on the tile, because a mode is a
	// row in the picker's menu rather than the brand the menu belongs to.
	// `checkModePresets` holds a row's icon to the same split.
	const tile = '<rect width="256" height="256" rx="56" fill="#111516"/>'
	const seam = '<!-- ink -->'
	// The core's brackets, as the four shipped marks wear them: the spec's own
	// folds, drawn in the hand everything else is drawn with. They are held as
	// geometry rather than as a literal of the file, because what makes a drawing
	// the core's is that these two folds stand between its tile and its ink — not
	// that the bytes match a copy kept here.
	const brackets = CORE.map(fold => `<path d="M${fold.points.map(([x, y]) => `${x} ${y}`).join(' ')}"`
		+ ` fill="none" stroke="${fold.ink}" stroke-width="${HAND}" stroke-linejoin="round" stroke-linecap="round"/>`)
	// Only the shell's four carry a pinned name — the split the check above
	// asserts — so a pinned name is what tells the two families apart here.
	const shipped = new Set(marks.filter(mark => typeof mark.names === 'string').map(mark => mark.id))
	for (const mark of marks) {
		const file = path.join(here, 'lib', 'presets', mark.id, 'icon.svg')
		const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trimEnd() : ''
		check(`${mark.id} has a drawing on disk`, text !== '', path.relative(here, file))
		check(`the mark for ${mark.id} is that file, whole`,
			text !== '' && mark.tile === text,
			`${mark.tile.length} vs ${text.length} byte(s)`)
		check(`the drawing for ${mark.id} stands on the family tile and names its ink`,
			mark.tile.includes(tile) && mark.tile.includes(seam) && /<title id="title">[^<]+<\/title>/.test(mark.tile),
			String(/<title id="title">([^<]*)<\/title>/.exec(mark.tile)?.[1]))
		check(shipped.has(mark.id)
			? `the shipped mark for ${mark.id} wears the purifier core brackets`
			: `the mode ${mark.id} draws menu rows and not the purifier core brackets`,
			shipped.has(mark.id) === brackets.every(part => mark.tile.includes(part)),
			shipped.has(mark.id) ? 'the core' : 'its own menu')
		// The ink: what the file draws below its seam, which is what the chip and
		// the session header have room for. It has to be the file's own text below
		// that seam — a glyph drawn from a second, private copy of the shape would
		// be a drawing with two homes — and it has to leave the tile and the
		// brackets behind.
		const ink = mark.tile.slice(mark.tile.indexOf(seam) + seam.length, mark.tile.lastIndexOf('</svg>')).trim()
		check(`the glyph for ${mark.id} is the ink of that drawing`,
			mark.mark !== '' && mark.mark === ink && !mark.mark.includes(tile) && !brackets.some(part => mark.mark.includes(part)),
			`${mark.mark.length} byte(s)`)
		check(`the glyph for ${mark.id} carries shapes of its own and no document`,
			/<(?:path|rect|circle|ellipse|polygon|line)\b/.test(mark.mark)
				&& /(?:fill|stroke)="#[0-9A-F]{6}"/.test(mark.mark)
				&& !/<(?:svg|title|desc|xml)\b/.test(mark.mark),
			mark.mark.slice(0, 48))
		// The family's hand. Seven drawings are a set because of the pen they were
		// drawn with rather than because of the shape each one happens to be: every
		// mark is outlined in one weight of stroke, turned and capped round, and the
		// only fills in the ink are the marks that are *meant* to be solid — the
		// lighter tone laid on the shape the accent drew. A drawing that mixed a
		// round cap with a butt one, or spent a hairline outline beside a solid
		// block, would read as furniture from another family standing on this tile.
		const shapes = [...mark.mark.matchAll(/<(?:path|rect|circle|ellipse|polygon|line)\b[^>]*\/?>/g)].map(match => match[0])
		const stroked = shapes.filter(shape => /stroke="#[0-9A-F]{6}"/.test(shape))
		check(`the glyph for ${mark.id} is drawn in the family's hand`,
			stroked.length > 0 && stroked.every((shape) => {
				const weight = /stroke-width="([0-9.]+)"/.exec(shape)
				return weight !== null && Number(weight[1]) === HAND
					&& shape.includes('stroke-linejoin="round"') && shape.includes('stroke-linecap="round"')
			}) && shapes.every(shape => /stroke="#[0-9A-F]{6}"/.test(shape) || /fill="#[0-9A-F]{6}"/.test(shape)),
			`${stroked.length}/${shapes.length} stroked: ${shapes.map(shape => shape.slice(0, 34)).join(' | ').slice(0, 120)}`)
		if (shipped.has(mark.id)) continue
		// A mode's drawing is its menu and nothing else: every shape in the three
		// this bundle declares is a row, which is what makes them read as the menu
		// a preset is picked from rather than as three more cores.
		const rows = (mark.mark.match(/<rect\b/g) ?? []).length
		check(`the mark for ${mark.id} is drawn as menu rows`,
			rows >= 1 && !/<(?:path|circle|ellipse|polygon|line)\b/.test(mark.mark),
			`${rows} row(s)`)
	}
	check('no two marks are the same drawing', new Set(marks.map(mark => mark.tile)).size === marks.length)

	// The names are the lookup a pass makes: an element says a preset's name and
	// the mark follows. A name that belongs to two modes, or a mode whose two
	// readings are the same string, would draw the wrong mark or the same one in
	// both languages.
	const pinned = marks.flatMap((mark) => {
		if (typeof mark.names !== 'string') return []
		const names = [...mark.names.matchAll(/'([^']*)'/g)].map(match => match[1])
		check(`the pinned names for ${mark.id} are a pair`, names.length === 2 && names.every(name => name.trim() !== '') && names[0] !== names[1], names.join(' / '))
		return names
	})
	const translated = copy.flatMap(mode => [mode.name, mode.zh.name])
	const every = [...pinned, ...translated]
	check('every mark answers to two names', every.length === marks.length * 2, `${every.length} name(s)`)
	check('no name belongs to two modes', new Set(every).size === every.length,
		every.filter((name, at) => every.indexOf(name) !== at).join(', ') || 'all distinct')
	check('the client carries the pins as it carries its copy', source.includes("names: ['Standard mode', '标准模式'],"), 'standard')
}

/**
 * Assert the settings mark against the stubbed DOM and the sheet that dresses it.
 *
 * The panel's navigation is the shell's, drawn when a reader opens Settings, so
 * what a mark can be held to here is what the pass does to the rows it finds:
 * the row this bundle registered wears the package's own drawing in the box the
 * shell's gear stood in, the gear itself is stood aside rather than removed, a
 * row that is not this bundle's is left exactly as the shell drew it, a row
 * mounted later is marked on the spot rather than on the next quiet moment, and
 * unmounting puts every row back the way it was.
 * @param css - the assembled stylesheet, as the browser receives it.
 * @param runtime - the stubbed window and document.
 * @param run - the harness's effect runner, which returns the effect's disposer.
 * @param installed - the effects installed so far.
 */
function checkSettingsMark(css, runtime, run, installed) {
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const ruleFor = (selector) => new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(bare)?.[1] ?? ''
	const markRule = ruleFor(`html img.${SETTINGS_CLASS}-mark`)
	check('the mark takes the box the shell\'s own navigation glyphs stand in',
		markRule.includes('width: 16px') && markRule.includes('height: 16px') && markRule.includes('flex: 0 0 auto'),
		markRule.replace(/\s+/g, ' ').trim())
	const offRule = ruleFor('html svg[data-purifier-settings-glyph-off]')
	check('the shell\'s glyph is taken out of the row by the sheet rather than removed from it',
		offRule.includes('display: none'), offRule.replace(/\s+/g, ' ').trim())

	/** One navigation cell, as the panel draws it: the shell's glyph, then the name. */
	const cell = (said) => {
		const row = runtime.node('button')
		row.className = 'Dws9Sa_navCell'
		const glyph = runtime.node('svg')
		glyph.className = 'Dws9Sa_navIcon'
		const label = runtime.node('span')
		label.className = 'Dws9Sa_navLabel'
		// A text node rather than a written `textContent`: what the pass reads is
		// the cell's own text, which a browser computes from the nodes under it.
		const name = runtime.node('')
		name.nodeType = 3
		name.nodeValue = said
		label.appendChild(name)
		row.appendChild(glyph)
		row.appendChild(label)
		return { row, glyph, label, name }
	}
	const ours = cell('净化器')
	const english = cell('Purifier')
	const other = cell('通用')
	const served = [ours.row, other.row]
	runtime.serve("[class*='_navCell']", served)

	const effect = installed.find(entry => entry.label === 'purifier: settings mark')
	check('the settings mark installs as an effect', effect !== undefined, installed.map(entry => entry.label).join(', '))
	if (effect === undefined) return
	// The stub publishes MutationObserver only where a check needs it, the way
	// the copy and mode-mark checks do: the pass installs its watcher on this
	// switch, because a panel mounted later is a panel it has to find.
	globalThis.MutationObserver = runtime.mutationObserver
	const dispose = run(effect)
	const watcher = runtime.observers.find(observer => observer.targets.length > 0)
	check('the mark watches the document for a panel mounted later', watcher !== undefined)
	if (watcher === undefined) return
	const drawn = (row) => row.children.find(child => String(child.tagName).toLowerCase() === 'img' && typeof child.hasAttribute === 'function' && child.hasAttribute('data-purifier-settings-mark')) ?? null
	/** What an img is actually showing: the drawing inside its data URL. */
	const drawing = (row) => decodeURIComponent(String(drawn(row)?.src ?? '').replace('data:image/svg+xml;charset=utf-8,', ''))
	const icon = fs.readFileSync(path.join(here, 'icon.svg'), 'utf8').trimEnd()

	check('the row this bundle registered wears the package\'s own mark',
		drawing(ours.row) === icon && drawn(ours.row)?.className === `${SETTINGS_CLASS}-mark`,
		`${drawing(ours.row).length} byte(s) as ${String(drawn(ours.row)?.className)}`)
	check('the mark stands in front of the name, in the slot the shell\'s glyph had',
		ours.row.children[0] === drawn(ours.row) && ours.row.children[2] === ours.label, ours.row.children.map(child => child.tagName).join(','))
	check('the shell\'s own glyph is stood aside, not taken out of the tree',
		ours.glyph.hasAttribute('data-purifier-settings-glyph-off') && ours.row.children.includes(ours.glyph),
		String(ours.glyph.getAttribute('data-purifier-settings-glyph-off')))
	check('the mark is not read aloud, and the label still says what the row is',
		drawn(ours.row)?.getAttribute('aria-hidden') === 'true' && ours.row.textContent.includes('净化器'),
		`${String(drawn(ours.row)?.getAttribute('aria-hidden'))} / ${ours.row.textContent}`)
	check('a row that is not this bundle\'s is left exactly as the shell drew it',
		drawn(other.row) === null && other.row.children.length === 2 && other.glyph.hasAttribute('data-purifier-settings-glyph-off') === false,
		other.row.children.map(child => child.tagName).join(','))

	// The other reading: the panel re-renders the same row's label in place when
	// the shell's language moves, and a mark that answered only to the language it
	// was drawn in would fall off the row it belongs to.
	ours.name.nodeValue = 'Purifier'
	watcher.emit()
	runtime.advance(200)
	check('the row is still this bundle\'s in the other reading, and keeps the one mark',
		drawing(ours.row) === icon && ours.row.children.filter(child => child.tagName.toLowerCase() === 'img').length === 1,
		`${drawing(ours.row).length} byte(s), ${ours.row.children.length} child(ren)`)

	// A panel opened after the pass: the cell arrives in a commit of its own, and
	// a row that wore the shell's gear until the next quiet moment would be a
	// flash on every open. The record is handed to the watcher the way a browser
	// hands one over, and nothing is advanced before the reading.
	const late = cell('净化器')
	late.row.matches = (selector) => String(selector).includes('_navCell')
	served.push(late.row)
	watcher.callback([{ addedNodes: [late.row] }])
	check('a row that arrives in a commit of its own is marked on the spot, not on a timer',
		drawing(late.row) === icon && late.glyph.hasAttribute('data-purifier-settings-glyph-off'),
		`${drawing(late.row).length} byte(s)`)

	// A cell the panel has put another section's name in — the row reused, or this
	// bundle's registration gone — takes the mark back out and gets its glyph back.
	late.name.nodeValue = '归档'
	watcher.emit()
	runtime.advance(200)
	check('a row that stops being this bundle\'s gives the shell its glyph back',
		drawn(late.row) === null && late.glyph.hasAttribute('data-purifier-settings-glyph-off') === false,
		`mark ${String(drawn(late.row) !== null)}, glyph still aside: ${String(late.glyph.hasAttribute('data-purifier-settings-glyph-off'))}`)
	late.name.nodeValue = '净化器'
	watcher.emit()
	runtime.advance(200)

	dispose?.()
	check('unmounting takes the mark back out of every row',
		[ours.row, late.row].every(row => drawn(row) === null) && drawn(other.row) === null,
		[ours.row, late.row].map(row => String(drawn(row) !== null)).join(', '))
	check('and gives the shell\'s own glyphs their boxes back',
		ours.glyph.hasAttribute('data-purifier-settings-glyph-off') === false
			&& late.glyph.hasAttribute('data-purifier-settings-glyph-off') === false,
		`${String(ours.glyph.getAttribute('data-purifier-settings-glyph-off'))} / ${String(late.glyph.getAttribute('data-purifier-settings-glyph-off'))}`)
	check('unmounting drops the mark\'s own watcher', watcher.targets.length === 0, String(watcher.targets.length))
	delete globalThis.MutationObserver
}

/**
 * Assert the mode-mark overlay against the stubbed DOM: a chip, a picker row, a
 * roster card and a session header each get their mode's drawing, a name the
 * bundle has no mark for is left alone, a row whose mode moved under it swaps
 * the drawing rather than keeping a stale one, a surface mounted later is picked
 * up on the next quiet moment, and unmounting takes every mark back out and
 * gives the shell its own glyphs again.
 * @param runtime - the stubbed window and document.
 * @param run - the harness's effect runner, which returns the effect's disposer.
 * @param installed - the effects installed so far.
 */
function checkModeMark(runtime, run, installed) {
	const { marks } = readModeMarks()
	const copy = readModeCopy()
	const protoss = marks.find(mark => mark.id === 'protoss')
	const zerg = marks.find(mark => mark.id === 'zerg')
	const standard = marks.find(mark => mark.id === 'standard')
	const modeOf = (mark) => copy.find(mode => mode.id === mark?.id)
	check('the mark table is readable', protoss !== undefined && zerg !== undefined && standard !== undefined,
		marks.map(mark => mark.id).join(', '))
	if (protoss === undefined || zerg === undefined || standard === undefined) return
	const names = modeOf(protoss)
	check('the three this bundle translates take their names from the copy table',
		names !== undefined && standard.names !== undefined, `${names?.name} / ${standard.names}`)
	if (names === undefined) return

	const SVG_URL = 'data:image/svg+xml;charset=utf-8,'
	const node = (className, text) => {
		const element = runtime.node('span')
		element.className = className
		element.textContent = text
		return element
	}
	/** The shell's own generic glyph: before the chip's label, inside the header's. */
	const glyph = () => runtime.node('svg')
	const chip = node('m0vb0q_seatLabel', names.name)
	const chipBox = runtime.node('button')
	chipBox.className = 'm0vb0q_seat'
	const chipIcon = glyph()
	chipBox.appendChild(chipIcon)
	chipBox.appendChild(chip)
	const header = node('_3li69W_label', names.name)
	const headerIcon = glyph()
	header.insertBefore(headerIcon, header.firstChild)
	const headerText = runtime.node('')
	headerText.nodeType = 3
	headerText.nodeValue = names.name
	header.appendChild(headerText)
	const item = node('m0vb0q_itemName', names.name)
	const card = node('FfBBxq_cardName', names.name)
	const mine = node('FfBBxq_cardName', 'My own mode')
	const served = {
		'[class*="_seatLabel"]': [chip],
		'[class*="_label"]': [header],
		'[class*="_itemName"]': [item],
		'[class*="_cardName"]': [card, mine],
	}
	for (const [selector, nodes] of Object.entries(served)) runtime.serve(selector, nodes)

	const effect = installed.find(entry => entry.label === 'purifier: mode marks')
	check('the marks install as an effect', effect !== undefined, installed.map(entry => entry.label).join(', '))
	if (effect === undefined) return
	// The stub publishes MutationObserver only where a check needs it, the way
	// the copy check does: the overlay installs its watcher on this switch, and a
	// mark has to keep up with the shell in either language.
	globalThis.MutationObserver = runtime.mutationObserver
	const dispose = run(effect)
	/** The watcher this pass installed: the copy overlay's own is stood down. */
	const watcher = runtime.observers.find(observer => observer.targets.length > 0)
	check('the marks watch the document', watcher !== undefined)
	const drawn = (element) => element.children.find(child => String(child.tagName).toLowerCase() === 'img' && typeof child.hasAttribute === 'function' && child.hasAttribute('data-purifier-mark')) ?? null
	const source = (element) => String(drawn(element)?.src ?? '')
	/** What an img is actually showing: the drawing inside its data URL. */
	const drawing = (element) => decodeURIComponent(source(element).replace(SVG_URL, ''))

	// The badge and the glyph are the same drawing at two sizes: the list rows
	// carry the file, the two glyph boxes carry its ink with the tile left behind.
	check('the picker row wears its mode\'s tile', drawing(item) === protoss.tile, `${drawing(item).length} vs ${protoss.tile.length} byte(s)`)
	check('the roster card wears its mode\'s tile', drawing(card) === protoss.tile, `${drawing(card).length} vs ${protoss.tile.length} byte(s)`)
	check('the chip wears the ink, not the tile',
		drawing(chip).includes(protoss.mark) && drawing(chip).includes('<rect width="256" height="256"') === false,
		drawing(chip).slice(0, 64))
	check('the session header wears the ink too', drawing(header).includes(protoss.mark), drawing(header).slice(0, 64))
	check('the chip\'s own glyph is stood aside, not removed',
		chipIcon.hasAttribute('data-purifier-glyph-off') && chipBox.children.includes(chipIcon), String(chipIcon.getAttribute('data-purifier-glyph-off')))
	check('the header\'s own glyph is stood aside and its text is left whole',
		headerIcon.hasAttribute('data-purifier-glyph-off') && header.children.includes(headerIcon)
			&& header.textContent.includes(names.name), `${String(headerIcon.getAttribute('data-purifier-glyph-off'))} / ${header.textContent}`)
	check('a preset this bundle has no drawing for is left exactly as the shell drew it',
		drawn(mine) === null && mine.children.length === 0, String(mine.children.length))
	check('the mark is not read aloud', drawn(item)?.getAttribute('aria-hidden') === 'true', String(drawn(item)?.getAttribute('aria-hidden')))
	check('a mark is an element beside the text, never a rewrite of it',
		item.textContent === names.name && header.textContent.includes(names.name), `${item.textContent} / ${header.textContent}`)

	// A row reused for another mode swaps the drawing in place rather than
	// leaving the first mode's badge beside the second mode's name.
	item.textContent = modeOf(zerg).name
	watcher?.emit()
	runtime.advance(200)
	check('a row that changes mode swaps its drawing',
		drawing(item) === zerg.tile, `${drawing(item).length} vs ${zerg.tile.length} byte(s)`)

	// A surface mounted after the pass is drawn on the next quiet moment: the
	// picker's rows are created on demand and the roster renders late.
	const late = node('m0vb0q_itemName', JSON.parse(String(standard.names).replace(/'/g, '"'))[0])
	served['[class*="_itemName"]'].push(late)
	watcher?.emit()
	runtime.advance(200)
	check('a row mounted later wears its mark too',
		drawing(late) === standard.tile, `${drawing(late).length} vs ${standard.tile.length} byte(s)`)

	dispose?.()
	check('unmounting takes every glyph mark back out',
		[chip, header, item, card, late].every(element => drawn(element) === null),
		[chip, header, item, card, late].map(element => String(drawn(element) !== null)).join(', '))
	check('unmounting gives the shell\'s own glyphs their boxes back',
		chipIcon.hasAttribute('data-purifier-glyph-off') === false && headerIcon.hasAttribute('data-purifier-glyph-off') === false,
		`${String(chipIcon.getAttribute('data-purifier-glyph-off'))} / ${String(headerIcon.getAttribute('data-purifier-glyph-off'))}`)
	check('unmounting drops the glyph pass\'s own watcher', watcher?.targets.length === 0, String(watcher?.targets.length))
	delete globalThis.MutationObserver
}

/**
 * Assert the mode copy overlay: while the shell reads Chinese the published copy
 * of the three modes is replaced in place — the chip, the picker's rows, the
 * session header with its icon kept, and the roster cards in Settings — later
 * mounts are picked up by the watcher, and a switch back to English restores
 * what the shell rendered and stands the watcher down.
 * @param runtime - the stubbed window and document.
 * @param locale - the locale face the overlay follows.
 * @param installed - the effects installed so far.
 */
function checkModeCopy(runtime, locale, installed) {
	const copy = readModeCopy()
	const mode = copy[0]
	check('the mode copy table is readable', mode !== undefined, `${copy.length} entr(ies)`)
	if (mode === undefined) return
	const node = (className, text) => {
		const element = runtime.node('span')
		element.className = className
		element.textContent = text
		return element
	}
	const chip = node('m0vb0q_seatLabel', mode.name)
	const item = node('m0vb0q_itemName', mode.name)
	const itemDesc = node('m0vb0q_itemDesc', mode.description)
	const card = node('FfBBxq_cardName', mode.name)
	card.setAttribute('title', mode.name)
	const cardDesc = node('FfBBxq_cardDesc', mode.description)
	// The session header carries its icon beside the text, so this surface proves
	// the rewrite takes the text node and leaves the icon standing.
	const header = runtime.node('span')
	header.className = '_3li69W_label'
	header.setAttribute('title', mode.description)
	const headerText = runtime.node('')
	headerText.nodeType = 3
	headerText.nodeValue = mode.name
	const headerIcon = runtime.node('svg')
	header.appendChild(headerText)
	header.appendChild(headerIcon)

	const served = {
		'[class*="_seatLabel"]': [chip],
		'[class*="_itemName"]': [item],
		'[class*="_itemDesc"]': [itemDesc],
		'[class*="_label"]': [header],
		'[class*="_cardName"]': [card],
		'[class*="_cardDesc"]': [cardDesc],
	}
	for (const [selector, nodes] of Object.entries(served)) runtime.serve(selector, nodes)

	const effect = installed.find(entry => entry.label === 'purifier: mode copy')
	check('the mode copy installs when the locale arrives', effect !== undefined, installed.map(entry => entry.label).join(', '))
	if (effect === undefined) return
	// The stub publishes MutationObserver only where a check needs it, the way the
	// rail and group checks do; the overlay installs its watcher on this switch.
	globalThis.MutationObserver = runtime.mutationObserver
	locale.set('zh')
	check('the picker chip reads Chinese', chip.textContent === mode.zh.name, chip.textContent)
	check('the picker row reads Chinese', item.textContent === mode.zh.name, item.textContent)
	check('the picker description reads Chinese', itemDesc.textContent === mode.zh.description, itemDesc.textContent.slice(0, 24))
	check('the session header translates its text and keeps its icon',
		headerText.nodeValue === mode.zh.name && header.children.includes(headerIcon), `${headerText.nodeValue} / ${header.children.length} child(ren)`)
	check('the header hover follows the copy', header.getAttribute('title') === mode.zh.description)
	check('the roster card reads Chinese', card.textContent === mode.zh.name && card.getAttribute('title') === mode.zh.name, String(card.textContent))
	check('the roster description reads Chinese', cardDesc.textContent === mode.zh.description, cardDesc.textContent.slice(0, 24))

	// A surface mounted after the switch is picked up on the next quiet moment.
	const late = node('m0vb0q_itemName', mode.name)
	served['[class*="_itemName"]'].push(late)
	const watcher = runtime.observers.find(observer => observer.targets[0]?.target === runtime.document.documentElement)
	check('the overlay watches the document while Chinese is active', watcher !== undefined)
	watcher?.emit()
	runtime.advance(200)
	check('a surface mounted later is translated too', late.textContent === mode.zh.name, late.textContent)

	locale.set('en')
	check('switching back restores the shell\'s own copy',
		chip.textContent === mode.name && itemDesc.textContent === mode.description
		&& headerText.nodeValue === mode.name && cardDesc.textContent === mode.description,
		`${chip.textContent} / ${headerText.nodeValue}`)
	check('switching back stands the watcher down', watcher?.targets.length === 0, String(watcher?.targets.length))
	// The subscription stays: the shell may switch back, and the overlay follows it.
	// The locale has more than one follower on this page — the form's own copy
	// reads it too — so what is asserted is that this overlay keeps its own and
	// gives it back, rather than a count no other feature may move.
	const following = locale.listeners.length
	check('switching back keeps following the language', following >= 1, String(following))
	effect.dispose?.()
	check('unmounting drops the overlay\'s locale subscription', locale.listeners.length === following - 1, `${following} -> ${locale.listeners.length}`)
	delete globalThis.MutationObserver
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
	check('the stylesheet carries the declared defaults', body.includes('4.6s ease-in-out infinite') && body.includes('29.8s ease-in-out infinite alternate'))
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

	// The glow switch, driven the same way. Both of its readings land in the text
	// rather than being applied behind it: a halo is drawn by the one declaration
	// that decides whether a pseudo-element exists at all, and a breath is the
	// iteration count its rule is given. The counts are pinned because the sheet
	// draws one halo and three breaths that outlive a halo — the rail's lit tile,
	// the group's glyph and the core board's run dot, all of which are state and
	// none of which goes dark — and one more of either would be a light this switch
	// no longer reaches.
	//
	// The group's glyph is the one place where the switch moves a shape rather than
	// an animation: it takes the breath and hands the glyph the accent, held, which
	// is what a folded group has left to say it is running. So the same two readings
	// are taken here of the still rule's placement — at the top level of the sheet
	// when the switch is off, and behind the platform's query when it is on, one
	// column of the sheet being the gate's and the other the block's.
	const count = (text, needle) => text.split(needle).length - 1
	const glyphs = "html [class*='_projectRow'][data-purifier-running] :is([class*='_folder'], [class*='_chevron'])"
	const accent = 'color: var(--dsw-alias-state-business-primary, #4176e6);'
	projected.value = { glowEnabled: 0 }
	for (const listener of subscribers) listener()
	const dark = runtime.document.head.children[0]?.textContent ?? ''
	check('the switch stands the halo down and stops every breath',
		count(dark, 'content: none;') === 1 && count(dark, 'ease-in-out 0;') === 3,
		`${count(dark, 'content: none;')} halo(s), ${count(dark, 'ease-in-out 0;')} stopped breath(s)`)
	check('and the group\'s glyph takes the accent in the breath\'s place, held',
		dark.includes(`${glyphs} {\n  ${accent}\n}`) && dark.includes(`  ${glyphs} {\n    ${accent}\n  }`) === false,
		String(dark.includes(accent)))
	check('and the lights that are also state keep the sheet they had',
		/dsh-purifier-rail-tile\[data-purifier-running\]::after \{[\s\S]*?content: '';[\s\S]*?opacity: 0\.28;/.test(dark),
		String(/dsh-purifier-rail-tile\[data-purifier-running\]::after/.test(dark)))
	projected.value = { glowEnabled: 1 }
	for (const listener of subscribers) listener()
	const relit = runtime.document.head.children[0]?.textContent ?? ''
	check('the lights come back when the switch does',
		count(relit, 'content: none;') === 0 && !relit.includes('ease-in-out 0;') && relit.includes('ease-in-out infinite;'),
		`${count(relit, 'content: none;')} dark halo(s), ${count(relit, 'ease-in-out 0;')} stopped breath(s)`)
	check('and the still mark goes back behind the platform\'s own query',
		relit.includes(`  ${glyphs} {\n    ${accent}\n  }`) && relit.includes(`${glyphs} {\n  ${accent}\n}`) === false,
		String(relit.includes(accent)))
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
	check('the rail draws its own directory over the browsing region',
		own('.dsh-purifier-rail-list') !== '' && body2(own('.dsh-purifier-rail-list')).includes('position: fixed'))
	check('a tile is one Session, in the box the rows use',
		body2(own('.dsh-purifier-rail-tile')).includes('width: 32px') && body2(own('.dsh-purifier-rail-tile')).includes('height: 32px')
			&& body2(own('.dsh-purifier-rail-tile')).includes('font-size: 13px'),
		body2(own('.dsh-purifier-rail-tile')).slice(0, 96))
	// The light a running tile is lit by is a fill, not a stroke: it takes the
	// tile's whole box, seats itself under the character in the stacking context
	// the tile opens, and is made of the shell's own ink rather than the accent —
	// the rail is a column of one colour, and a hue in the middle of it would be a
	// second one. The ring it replaced is gone, keyframes and all: a spinner is
	// the one thing this bundle takes out of the shell wherever it finds one.
	const light = body2(own('.dsh-purifier-rail-tile[data-purifier-running]::after'))
	const lit = declaring("[data-purifier-running]::after", 'animation')
	check('the open Session is filled and a running one is lit',
		body2(own('.dsh-purifier-rail-tile[aria-current]')).includes('var(--dsw-alias-interactive-bg-active')
			&& light.includes('var(--dsw-alias-label-primary)') && light.includes('inset: 0'),
		light.slice(0, 96))
	check('the light sits inside the tile and under the character',
		light.includes('z-index: -1') && light.includes('border-radius: inherit')
			&& body2(own('.dsh-purifier-rail-tile')).includes('isolation: isolate'),
		light.slice(0, 96))
	check('the rail is lit in its own ink, not in the accent',
		!light.includes('state-business-primary') && light.includes('color-mix('), light.slice(0, 96))
	// The tile's own breath, one stop above the glow's: what it must never reach
	// is the fill the open Session wears.
	check('a running tile breathes on the glow\'s own cycle, clear of the open fill',
		lit.includes('dsh-purifier-rail-breathe')
		&& /@keyframes dsh-purifier-rail-breathe\s*\{\s*0%, 100% \{ opacity: 0\.22; \}\s*50% \{ opacity: 0\.34; \}/.test(bare),
		lit.slice(0, 96))
	check('no spinner is left in the rail',
		!bare.includes('purifier-rail-turn') && !bare.includes('rotate(360deg)'))
	// The shipped rail sizes its search row 36px with a 12px tail; the mini rail
	// is narrower than that box, so both have to be answered here.
	check('the rail\'s search row is its own row box, not the shipped 36px one',
		body("[class*='_search']").includes('width: 32px') && body("[class*='_search']").includes('margin: 0'),
		body("[class*='_search']").slice(0, 72))
	check('the rail enters from its own edge, not from the wide content\'s',
		bare.includes('@keyframes purifier-rail-in') && bare.includes('animation-name: purifier-rail-in') && rule("[class*='_railIn']") !== '')
	check('the move between the two stops eases like the shell\'s own collapse',
		easing.includes("data-purifier-rail]") && easing.includes('transition: grid-template-columns'), easing.slice(0, 96))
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
	check('the toggle is only ever taken out of the column behind the window strip',
		all.filter(text => text.includes("[class*='_toggle']") && text.includes('position: fixed'))
			.every(text => text.slice(0, text.indexOf('{')).includes("[class*='_topStrip']")),
		all.filter(text => text.includes("[class*='_toggle']") && text.includes('position: fixed'))
			.filter(text => !text.slice(0, text.indexOf('{')).includes("[class*='_topStrip']"))
			.map(text => text.slice(0, text.indexOf('{')).replace(/\s+/g, ' ')).join(' | '))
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
	const rail = rules.filter(text => /data-purifier-view-rail|data-conversation-/.test(text))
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
		rules.every(rule => rule.includes(':has(') || rule.includes("data-purifier-rail='mini'")), `${rules.length} rule(s)`)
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
	check('an unfocused card holds the light dark, and the state is a fade rather than a cut',
		edge.includes('opacity: 0') && edge.includes('transition: opacity 0.18s'))
	check('the field itself is the gate, not every control the card holds',
		gate.includes(':has([data-composer-input]:focus)') && gate.includes('opacity: 1') && !gate.includes('focus-within'))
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
 * gives it a ring and a light that travels it, and redraws the stop glyph — all
 * of which has to be done without touching the controls the card's other slots
 * register.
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
	check('the stylesheet reaches the composer button', dresses.length === 9, `${dresses.length} rule(s)`)
	check('the run edge stands both discs down, in the card and in the trailing group',
		hides.length === 2 && hides.every(rule => rule.includes('[data-composer-card]') && rule.includes(`[class*='_primary']`)),
		`${hides.length} rule(s)`)
	// Two steps, and both are needed: "primary" is declared by five packages, and
	// the composer card holds slots registered by others still.
	check('every rule on the button is scoped to the card', rules.every(rule => rule.includes('[data-composer-card]')))
	check('every rule on the button is scoped to the controls row', dresses.every(rule => rule.includes(`[class*='_standardControls'] ~`)))
	check('the button leaves the row\'s flow for the card\'s own corner',
		send.includes('position: absolute') && send.includes('inset: auto 8px 6px auto'), send.replace(/\s+/g, ' ').slice(0, 120))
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
	check('the send button leaves the info fill for the card\'s own ground',
		send.includes('background: transparent') && send.includes('var(--dsw-alias-label-primary,'))
	check('an empty composer stands down to the caption ink, in its place',
		send.includes(':disabled') && send.includes('var(--dsw-alias-label-caption,'))

	// The mark. The shell's arrow is one filled path, which is heavier than a
	// button drawn in the card's own ink wants to be beside 28px controls, so it
	// is hidden and a stroked one is masked in behind it — in the shape's own
	// alpha, so the ink still comes from the theme.
	check('the shipped arrow is hidden, not restyled',
		send.includes(`:not(:has(> svg > rect)) > svg`) && send.includes('display: none'))
	const mark = dresses.find(rule => rule.includes('--dsh-purifier-send-mark')) ?? ''
	check('the mark is drawn as a mask, so it takes the theme\'s ink',
		mark.includes('--dsh-purifier-send-mark: url("data:image/svg+xml,') && mark.includes('stroke-width='),
		mark.replace(/\s+/g, ' ').slice(0, 90))
	check('the mark is painted in currentColor through the mask',
		send.includes('background: currentColor') && send.includes('mask: var(--dsh-purifier-send-mark)'))

	// Nothing about the button is drawn as a control: no ring, no surface under
	// the pointer, no change of size. What the states change is the ink, and the
	// stop is the one state allowed a disc.
	const base = dresses[0] ?? ''
	check('the button carries no ring and no surface of its own',
		base.includes('background: transparent') && send.includes('box-shadow:') === false,
		base.replace(/\s+/g, ' ').slice(0, 90))
	const hover = dresses.find(rule => rule.includes(':hover') && !rule.includes(':has(')) ?? ''
	check('the pointer is answered with ink, not with a shape',
		hover.includes('background: transparent') && hover.includes('color: var(--dsw-alias-label-primary'),
		hover.replace(/\s+/g, ' ').slice(0, 100))
	// One width, one height, and both only in the rule that places the button:
	// a state that resized it would be a control changing shape under the
	// pointer, which is the button this stopped being.
	const boxed = dresses.filter(rule => !rule.includes('::before')).join('\n')
	check('and no state resizes the button',
		[...boxed.matchAll(/width: 28px/g)].length === 1 && [...boxed.matchAll(/height: 28px/g)].length === 1,
		`${[...boxed.matchAll(/width: /g)].length} width declaration(s) outside the mark`)
	check('an empty composer stands the mark down to the caption ink',
		send.includes(':disabled') && send.includes('var(--dsw-alias-label-caption,'))
	check('the mark is printed smaller than the box that holds it',
		send.includes('width: 15px') && send.includes('height: 15px'), '15px in 28px')
	// Four rules, one per job: the disc, its hover, the hidden shipped glyph, and
	// the square drawn in its place.
	check('the stop button is the one carrying the stop glyph', [...stop.matchAll(/:has\(> svg > rect\)/g)].length === 4, `${[...stop.matchAll(/:has\(> svg > rect\)/g)].length} rule(s)`)
	check('the stop button takes the ghosted disc', stop.includes('var(--dsw-alias-button-ghost-active-fill'))
	check('the stop button draws its glyph in the label ink', stop.includes('var(--dsw-alias-label-primary,'))
	check('the stop button hovers on the ghost pair\'s own step', stop.includes('var(--dsw-alias-button-ghost-active-hover'))
	check('the shipped stop glyph is hidden, not restyled', stop.includes('> svg') && stop.includes('display: none'))
	check('the stop glyph is redrawn as a square in the glyph colour', stop.includes('width: 9px') && stop.includes('height: 9px') && stop.includes('border-radius: 2.5px') && stop.includes('background: currentColor'))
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
	// The material is the card's, not the accent's: the fill is mixed from the label
	// ink over the card's own surface, so the strip reads as that card's margin.
	check('the strip borrows the card\'s material rather than the accent',
		strip.includes('color-mix(') && !/background:\s*var\(--dsw-alias-state-business-primary/.test(strip),
		(strip.match(/background:[^;]*/) ?? ['none'])[0])
	// The card parts for the strip while it is up, and is left exactly the shell's
	// own when it is not: the ':has()' is what makes that a fact about the DOM
	// rather than about the render.
	check('the card parts for the strip only while the strip is drawn',
		/\[data-composer-card\]:has\(\.dsh-purifier-flow\)\s*\{[^}]*padding-right: 34px/.test(css))
	check('and the controls row stands against it rather than short of it',
		/\[data-composer-card\]:has\(\.dsh-purifier-flow\)\s*\[class\*='_row'\]\s*\{[^}]*padding-right: 8px/.test(css))
	// The pointer's answer, which is the whole of what says "this is the button":
	// the ground steps, on the same box rather than on a new shape.
	check('the pointer is answered on the strip itself',
		/\.dsh-purifier-flow:hover\s*\{/.test(css) && /\.dsh-purifier-flow:active\s*\{/.test(css))
	// The edge is drawn only while a turn is out, so it has no idle state to dress:
	// a rule for one would be the idle edge coming back.
	check('the sheet dresses no idle edge',
		rules.every(rule => !rule.includes('aria-disabled') && !rule.includes('data-running')),
		rules.filter(rule => rule.includes('aria-disabled') || rule.includes('data-running')).map(rule => rule.slice(0, rule.indexOf('{')).trim()).join(' | '))
	check('the strip keeps the shell\'s own focus ring',
		/\.dsh-purifier-flow:focus-visible\s*\{/.test(css))
	// The light runs down the edge, on keyframes of its own: the running glow's sweep
	// travels a gradient across a row, and a shape this tall needs its own direction.
	const light = rules.filter(rule => rule.includes('-light')).join('\n')
	check('the light is the accent the running glow is drawn in',
		light.includes('var(--dsw-alias-state-business-primary, #4176e6)') && light.includes('background-image: linear-gradient('))
	check('the light travels down the edge on the knob\'s clock',
		/animation:\s*dsh-purifier-flow-edge\s+2\.4s/.test(light), (light.match(/animation:[^;]*/) ?? ['none'])[0])
	check('and the travel is the vertical one, not the row glow\'s',
		/@keyframes dsh-purifier-flow-edge\s*\{\s*from \{ background-position: 50% 0%; \}\s*to \{ background-position: 50% 100%; \}/.test(css.replace(/\s+/g, ' ').replace(/\} /g, '}\n')))
	check('the travel is offered only where motion is welcome',
		/@media \(prefers-reduced-motion: no-preference\)[\s\S]{0,400}dsh-purifier-flow-edge/.test(css))
	// The glyph that says what the press does — the arrow that sends, or the square
	// that stops. It is in the strip and is not a control of its own.
	const stop = rules.filter(rule => rule.includes('-stop')).join('\n')
	// The strip itself declares the mark the arrow paints, so the arrow's own rule is
	// told apart by its selector rather than by a mention.
	const send = rules.filter(rule => rule.slice(0, rule.indexOf('{')).includes('-send')).join('\n')
	check('the arrow that sends is the composer\'s own mark, painted in currentColor',
		/--dsh-purifier-flow-send-mark:\s*url/.test(send) === false
		&& send.includes('mask: var(--dsh-purifier-flow-send-mark)')
		&& send.includes('background: currentColor')
		&& strip.includes('--dsh-purifier-flow-send-mark: url("data:image/svg+xml,'),
		send.replace(/\s+/g, ' ').slice(0, 120))
	check('and it is printed at the edge\'s scale rather than the disc\'s',
		send.includes('width: 18px') && send.includes('height: 18px'))
	// No clock: the light says the turn is still going, and nothing on the edge is
	// text to stop and read. A rule that set a duration down the strip would be the
	// clock coming back.
	check('the edge carries no clock',
		rules.every(rule => !rule.includes('-text') && !rule.includes('writing-mode')),
		rules.filter(rule => rule.includes('-text') || rule.includes('writing-mode')).map(rule => rule.slice(0, rule.indexOf('{')).trim()).join(' | '))
	check('the square that says "stop" is the accent, drawn rather than shipped',
		stop.includes('border-radius: 3px') && stop.includes('var(--dsw-alias-state-business-primary, #4176e6)'))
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
	// The line of blue text after the transcript. Its time is the strip's now, and
	// what it keeps is the shell's own live-region contract — and it comes back with
	// the shell's discs when the strip is switched off, so it is gated the same way.
	check('the running line after the transcript is hidden while the strip is up, not dropped',
		/html:has\(\[data-composer-card\] \.dsh-purifier-flow\) \[data-chat-running\]\s*\{[^}]*display: none/.test(css))
	check('and no rule hides it for as long as the sheet is loaded',
		/(^|\n)html \[data-chat-running\]\s*\{/.test(css) === false)
	check('the run edge borrows the shell\'s tokens',
		rules.every(rule => !/(background|background-image|color|box-shadow):\s*(#|rgb|rgba)/.test(rule)))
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
		bare.includes('--dsh-purifier-run-mark') && bare.includes('mask: var(--dsh-purifier-run-mark) center / 15px 15px no-repeat'))
	check('the prompt mark is drawn in the bundle\'s own units',
		bare.includes("viewBox='0 0 16 16'") && bare.includes('width: 15px') && bare.includes('height: 15px'))
	check('a command to run keeps the reader\'s ink even when the shell disables the button',
		bare.includes("[class*='_primary']:disabled") && bare.includes('color: var(--dsw-alias-label-primary)'))
}

/**
 * Assert the drawn caret: the sheet's half of it — the native caret taken down
 * only behind the attribute the script writes, the three shapes, the blink and
 * the answer to a viewer who asked for reduced motion — and the script's half,
 * driven through the stub: one overlay, placed from the box the field reports,
 * handed back the moment there is no caret to draw.
 *
 * What the stub cannot do is measure: it has no layout, so the input's mirror
 * and the composer's own range are the browser drive's checks. Here the range is
 * a fixture with a box in it.
 * @param css - the stylesheet text the browser receives.
 * @param effect - the caret's effect, as `apply` registered it.
 * @param runtime - the stubbed window, document, frame queue and clock.
 * @param run - runs one installed effect the way cordis runs it.
 */
function checkCaret(css, effect, runtime, run) {
	const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
	const knobs = readClientKnobs()
	// One rule, all three fields, and only behind the attribute the script writes:
	// a caret that cannot be placed is the browser's rather than none at all.
	const down = /html \[data-composer-input\]\[data-purifier-caret='on'\],\s*html \.dsh-purifier-config-input\[data-purifier-caret='on'\],\s*html \.dsh-purifier-config-searchBox\[data-purifier-caret='on'\],\s*html \.dsh-purifier-wordmark-editing\[data-purifier-caret='on'\]\s*\{([^}]*)\}/.exec(bare)?.[1] ?? ''
	check('the field\'s own caret stands down behind the script\'s attribute', down.includes('caret-color: transparent'), down.replace(/\s+/g, ' '))
	check('the caret is decoration over the field',
		/\.dsh-purifier-caret\s*\{([^}]*)\}/.exec(bare)?.[1].includes('pointer-events: none') === true)
	check('the caret is in the text\'s ink, not the accent the shell spends',
		bare.includes('var(--dsw-alias-label-primary,'))
	check('the three shapes are told apart by the sheet',
		bare.includes(".dsh-purifier-caret[data-shape='block']") && bare.includes(".dsh-purifier-caret[data-shape='underscore']"))
	check('a block caret inverts what it covers rather than hiding it', bare.includes('mix-blend-mode: difference'))
	check('the blink is the knob\'s own duration',
		bare.includes(`animation: dsh-purifier-caret-blink ${knobs.defaults.caretBlinkMs}ms step-end infinite`))
	check('the keyframes are half on and half off',
		bare.includes('@keyframes dsh-purifier-caret-blink') && bare.includes('49.9%'))
	check('a viewer who asked for reduced motion gets a caret, not a blink',
		/prefers-reduced-motion: reduce[\s\S]*?\.dsh-purifier-caret\[data-shown='1'\]\[data-blink='1'\]\s*\{\s*animation: none/.test(bare))
	check('the mirror never paints and never takes the pointer',
		/\.dsh-purifier-caret-mirror\s*\{([^}]*)\}/.exec(bare)?.[1].includes('visibility: hidden') === true
			&& bare.includes('.dsh-purifier-caret-mirror') && /\.dsh-purifier-caret-mirror\s*\{([^}]*)\}/.exec(bare)?.[1].includes('pointer-events: none') === true)

	run(effect)
	const overlay = runtime.document.body.children.find(node => node.className === 'dsh-purifier-caret')
	check('the caret is one overlay in the body, hidden until it is placed',
		overlay !== undefined && overlay.dataset.shown === '0' && overlay.attributes['aria-hidden'] === 'true',
		String(overlay?.dataset.shown))

	// The composer, as the stub can present one: the two hooks the script reads,
	// and a collapsed range with a box in it. The frame queue is what the paint
	// rides, so nothing is placed until the frame runs.
	const composer = runtime.document.createElement('div')
	composer.matches = (selector) => selector === '[data-composer-input]'
	composer.contains = () => true
	composer.isContentEditable = true
	composer.querySelector = () => null
	const range = {
		startContainer: { nodeType: 3, nodeValue: 'hello', parentElement: runtime.document.createElement('p') },
		startOffset: 5,
		getBoundingClientRect: () => ({ left: 240, top: 300, width: 0, height: 18 }),
	}
	runtime.window.getSelection = () => ({ rangeCount: 1, isCollapsed: true, getRangeAt: () => range })
	runtime.document.activeElement = composer
	runtime.document.emit('selectionchange')
	check('the field\'s own caret is taken down on the field the overlay stands in for',
		composer.getAttribute('data-purifier-caret') === 'on', String(composer.getAttribute('data-purifier-caret')))
	check('the caret is placed at once, from the box the field reports, in the knobs\' shape',
		overlay?.style.transform === 'translate(240px, 300px)' && overlay?.style.height === '18px'
			&& overlay?.style.width === `${knobs.defaults.caretWidth}px`
			&& overlay?.dataset.shape === 'bar' && overlay?.dataset.blink === '1' && overlay?.dataset.shown === '1',
		`${overlay?.style.transform} ${overlay?.style.width}x${overlay?.style.height} / ${overlay?.dataset.shape}`)

	// A scroll is the one path that waits for a frame — it asks a hundred times a
	// second for the same caret — so the placement it would make lands on the
	// frame, not on the event.
	range.getBoundingClientRect = () => ({ left: 260, top: 300, width: 0, height: 18 })
	runtime.window.emit('scroll', {})
	check('a scroll waits for its frame', overlay?.style.transform === 'translate(240px, 300px)', String(overlay?.style.transform))
	runtime.tick(runtime.now)
	check('and lands the placement the frame carried', overlay?.style.transform === 'translate(260px, 300px)', String(overlay?.style.transform))

	// A selection is not a caret, and neither is a field that is no longer
	// focused: both hand the field back rather than leaving it without one.
	runtime.window.getSelection = () => ({ rangeCount: 1, isCollapsed: false, getRangeAt: () => range })
	runtime.document.emit('selectionchange')
	runtime.tick(runtime.now)
	check('a selection that is not a caret hands the field its own back',
		composer.hasAttribute('data-purifier-caret') === false && overlay?.dataset.shown === '0')
	runtime.window.getSelection = () => ({ rangeCount: 1, isCollapsed: true, getRangeAt: () => range })
	runtime.document.emit('selectionchange')
	runtime.tick(runtime.now)
	runtime.document.activeElement = runtime.document.createElement('button')
	runtime.document.emit('focusout')
	runtime.tick(runtime.now)
	check('leaving the field takes the caret down with the focus',
		composer.hasAttribute('data-purifier-caret') === false && overlay?.dataset.shown === '0')

	effect.dispose()
	check('disposing takes the overlay out of the body', runtime.document.body.children.includes(overlay) === false)
}

/**
 * Assert the activity orb: the shipped ring must be hidden, the painter must
 * actually draw a depth-shaded sphere that turns, and the canvas must stay over
 * its loader when the list moves it — the mutation a reorder is, the glide the
 * shell answers it with, and the still screen that costs one measure and no more.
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
	// The painter watches the column the rows are rendered in, so the observer
	// class and a column to watch are published around this effect the way the
	// rail's and the running groups' checks publish them: the stub hands
	// MutationObserver to a check that reads one, and to no other.
	const column = runtime.node('div')
	runtime.serve("[class*='_sidebarCol']", [column])
	const watched = runtime.observers.length
	globalThis.MutationObserver = runtime.mutationObserver
	const cleanup = effect()
	const orbWatches = runtime.observers.slice(watched)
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

	// The list moves under the orb, and the painter's own second is far too slow
	// for it. A row that changed place is a mutation in the column the rows are
	// rendered in, and the row the shell then glides carries an animation of its
	// own — so the box is read on every frame of that glide and on no other. The
	// loader counts its own box reads, which is where the budget is read from.
	check('the painter watches the column the rows are rendered in',
		orbWatches.length === 1 && orbWatches[0].targets[0]?.target === column
			&& orbWatches[0].targets[0]?.options?.subtree === true,
		`${orbWatches.length} watch(es), ${JSON.stringify(orbWatches[0]?.targets?.[0]?.options)}`)

	runtime.window.emit('scroll', {})
	const stillReads = runtime.loader.rects
	runtime.tick(runtime.now)
	runtime.tick(runtime.now)
	check('a screen where nothing moves is measured once, not per frame',
		runtime.loader.rects - stillReads === 1, `${runtime.loader.rects - stillReads} measures over two frames`)

	// The halo this bundle paints animates the row's `::before`, and it runs for as
	// long as the Session does: a painter that counted it as motion would measure
	// for ever.
	runtime.orbRow.animations = [{ effect: { pseudoElement: '::before' } }]
	runtime.window.emit('scroll', {})
	const haloReads = runtime.loader.rects
	runtime.tick(runtime.now)
	runtime.tick(runtime.now)
	check('and the halo\'s own breath is not motion',
		runtime.loader.rects - haloReads === 1, `${runtime.loader.rects - haloReads} measures over two frames`)

	runtime.orbRow.animations = [{ effect: { pseudoElement: null } }]
	runtime.window.emit('scroll', {})
	const glideReads = runtime.loader.rects
	runtime.tick(runtime.now)
	runtime.tick(runtime.now)
	check('a row the shell is gliding is followed frame by frame',
		runtime.loader.rects - glideReads === 2, `${runtime.loader.rects - glideReads} measures over two frames`)

	// The glide ends, the follow ends with it, and the reorder itself is what wakes
	// the next pass: a mutation in that column measures on the frame after it.
	runtime.orbRow.animations = []
	runtime.tick(runtime.now)
	runtime.tick(runtime.now)
	const settled = runtime.loader.rects
	orbWatches[0]?.emit()
	runtime.tick(runtime.now)
	check('a mutation in that column measures on the next frame',
		runtime.loader.rects - settled === 1, `${runtime.loader.rects - settled} measures after the mutation`)

	cleanup()
	check('unmounting removes the canvases and the animation', runtime.document.body.children.length === 0, String(runtime.document.body.children.length))
	check('and drops the watch it took on the rows', orbWatches[0]?.targets.length === 0, String(orbWatches[0]?.targets.length))
	delete globalThis.MutationObserver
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
 * @param projected - the stubbed settings projection, so the rest angles can be
 * moved the way the host's mirror moves them.
 * @param subscribers - the settings controller's listeners.
 */
function checkBot(runtime, BrandBot, projected, subscribers) {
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

	// The two rest knobs are the whole of the ask: pulled to 0 the eyes hang on
	// the mark's own centre line and swing either way around the pointer, which is
	// what aligning them with the cursor takes; left at the measured pose they sit
	// up and to the right of it. The aim reads the pointer against the half window
	// rather than the mark's box, so the point that leaves the gaze level is a
	// quarter window past the mark's centre — the stub's mark box is at (100, 40).
	const aimed = (value) => {
		projected.value = { ...projected.value, ...value }
		for (const listener of subscribers) listener()
	}
	const ahead = { x: 112 + runtime.window.innerWidth / 4, y: 52 + runtime.window.innerHeight / 4 }
	let clock = 7000
	/** Settle the follow on one pointer, then read the pose it reaches. */
	const settled = (pointer) => {
		for (let i = 0; i < 12; i++) at(pointer, clock += 100)
		return at(pointer, clock += 100)
	}

	aimed({ botRestYaw: 0, botRestPitch: 0 })
	const flat = settled(ahead)
	check('a zero rest angle hangs the eyes either side of the mark\'s own centre line',
		flat.near.tx < 0 && flat.far.tx > 0, `${flat.near.tx} / ${flat.far.tx}`)
	const farLeft = settled({ x: 0, y: ahead.y })
	check('and a pointer on the left takes both eyes past it',
		farLeft.near.tx < -1 && farLeft.far.tx < -1, `${farLeft.near.tx} / ${farLeft.far.tx}`)
	const below = settled({ x: ahead.x, y: runtime.window.innerHeight })
	check('a pointer below takes both eyes under it',
		below.near.ty > 20 && below.far.ty > 20, `${below.near.ty} / ${below.far.ty}`)

	// Back to the measured pose, and the same left-hand pointer: this is the look
	// the shipped defaults have always had, and it is kept on purpose.
	aimed({ botRestYaw: 28.49, botRestPitch: 28.62 })
	const biased = settled({ x: 0, y: ahead.y })
	check('the measured rest pose keeps the outer eye right of that line',
		biased.far.tx > 5, `${biased.near.tx} / ${biased.far.tx}`)

	cleanup()
	check('unmounting drops the pointer listeners', runtime.listeners.pointermove === 0 && runtime.listeners.pointerleave === 0, JSON.stringify(runtime.listeners))
}

/**
 * Assert the package mark, which is this package's own drawing.
 *
 * The project this bundle is named after — and whose particle model the orb
 * loader borrows — keeps a mark of its own under `assets/`: a two-shell core
 * clamped around a mint crystal, which its own site serves as the favicon. This
 * package shipped a byte-for-byte copy of it as `icon.svg`, the file the
 * manifest names and the shell's plugin inventory draws at 30px in a 40px tile.
 *
 * That copy is now a **redraw**. The old mark was two heavy shells around a
 * small crystal: at 30px the shells dominated and the charge between them read
 * as a dark speck, and two shells is a shape about *containment* — the opposite
 * of what a purifier does. The mark here is one vertical channel broken around
 * a single mint rhombus, which is the charge and the line the purified air
 * travels in the same stroke.
 *
 * A redraw is what the provenance check has to be told about, so it changed
 * with the drawing. What replaced the byte comparison is the drawing's own
 * contract: it stands on the family tile that all seven preset marks share, it
 * is one channel broken around one charge, and it says in its `<desc>` what it
 * reads as. The upstream checkout is still read when it is reachable, but only
 * to *report* the divergence rather than to fail on it — and the two files here
 * are held to each other, because a mark and its lockup drifting apart is the
 * one thing this package can still get wrong on its own. `--sync-logo` is gone
 * with the copies: there is nothing left to re-copy.
 * @param source - the purifier checkout's `assets/` directory.
 */
function checkLogoAssets(source) {
	const manifest = JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8'))
	const at = (name) => path.join(here, name)

	// What the shell does with the manifest field, in its own order of refusals:
	// `iconOf` in dsh-app-boot reads it relative to the manifest, refuses anything
	// that leaves the directory, and inlines at most 256 KiB as a data URL.
	const types = new Map([['.svg', 'image/svg+xml'], ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'], ['.webp', 'image/webp']])
	const icon = manifest.icon
	check('the manifest names an icon',
		typeof icon === 'string' && icon !== '' && !path.isAbsolute(icon) && types.has(path.extname(icon).toLowerCase()),
		String(icon))
	const iconAt = at(icon ?? '')
	const inside = path.relative(here, path.resolve(here, icon ?? ''))
	check('the icon stays inside the package, as the host requires',
		inside !== '..' && !inside.startsWith(`..${path.sep}`) && !path.isAbsolute(inside), inside)
	check('the icon is a file the host would inline',
		fs.existsSync(iconAt) && fs.statSync(iconAt).isFile() && fs.statSync(iconAt).size <= 256 * 1024,
		fs.existsSync(iconAt) ? `${fs.statSync(iconAt).size} bytes of ${256 * 1024}` : 'missing')
	check('the README shows a logo file too', fs.existsSync(at('docs/logo.svg')))

	// The drawing's own contract. The tile is the one all seven preset marks
	// stand on, so the package mark sits in that family rather than beside it;
	// the channel is two bars on one x, the charge is a rhombus between them, and
	// the seam is the gap the rhombus is given. Those four are what the mark *is*,
	// and a redraw that loses one of them is a different drawing, not a new one.
	const mark = fs.readFileSync(iconAt, 'utf8')
	const TILE = '<rect width="256" height="256" rx="56" fill="#111516"/>'
	/** The bars and the rhombus, in the order the file draws them. */
	const bars = [...mark.matchAll(/<path d="M(\d+) (\d+)h(\d+)v(\d+)h-\3z" fill="#(?:F1F5F2|C8D0CD)"\/>/g)]
		.map(([, x, y, w, h]) => ({ x: Number(x), y: Number(y), w: Number(w), h: Number(h) }))
	const charge = /<path d="m128 82 32 46-32 46-32-46Z" fill="#5EEAA0"\/>/.test(mark)
	check('the package mark stands on the family tile', mark.includes(TILE), TILE)
	check('the package mark is one channel: two bars of one width on one x',
		bars.length === 2 && bars[0].w === bars[1].w && bars[0].x === bars[1].x && bars[0].w >= 10,
		bars.map(bar => `${bar.w}px at x${bar.x}`).join(' / ') || 'no channel')
	check('the channel is broken around the charge rather than run through it',
		bars.length === 2 && bars[1].y > bars[0].y + bars[0].h && bars[0].y + bars[0].h < 128 && bars[1].y > 128,
		bars.length === 2 ? `gap ${bars[0].y + bars[0].h}–${bars[1].y}` : 'no channel')
	check('the charge is a mint rhombus centred in that gap',
		charge && bars.length === 2 && bars[0].x + bars[0].w / 2 === 128,
		charge ? 'the rhombus, on the channel' : 'no rhombus')
	check('the package mark says what it reads as',
		/<title id="title">Purifier icon<\/title>/.test(mark) && /<desc id="desc">[^<]{20,}<\/desc>/.test(mark),
		String(/<desc id="desc">([^<]*)<\/desc>/.exec(mark)?.[1]))
	// And the one other home the drawing has: the literal the browser half draws
	// in this bundle's row of the Settings navigation. It is written from this
	// file by `mark-table.mjs`, so a redraw reaches the row with the file and a
	// hand edit here is a red check rather than a second drawing.
	const carried = readSettingsMark()
	check('the browser half carries the package mark, whole',
		carried !== '' && carried === mark.trimEnd(),
		`${carried.length} vs ${mark.trimEnd().length} byte(s)`)

	// The lockup, held to the same channel and charge at its own scale: the two
	// files are one drawing at two sizes, and nothing else in this package would
	// notice them drifting apart.
	const lockup = fs.readFileSync(at('docs/logo.svg'), 'utf8')
	const lockBars = [...lockup.matchAll(/<path d="M(\d+) (\d+)h(\d+)v(\d+)h-\3z" fill="#(?:F1F5F2|C8D0CD)"\/>/g)].map(([, , , w]) => Number(w))
	const lockCharge = /<path d="m64 44 20 26-20 26-20-26Z" fill="#5EEAA0"\/>/.test(lockup)
	const lockTile = /<rect width="400" height="128" rx="16" fill="#111516"\/>/.test(lockup)
	// The channel narrows with the lockup — the mark there is drawn around a
	// quarter of the height rather than the square's full 256 — but the *shape*
	// is the same drawing, so the proportions are what is held, not the numbers.
	check('the lockup is the same channel and charge as the mark',
		lockTile && lockBars.length === 2 && lockBars[0] === lockBars[1] && lockCharge,
		lockBars.join(' / ') || 'no channel')
	check('the lockup names the same drawing',
		String(/<desc id="desc">([^<]*)<\/desc>/.exec(lockup)?.[1]) === String(/<desc id="desc">([^<]*)<\/desc>/.exec(mark)?.[1]),
		String(/<desc id="desc">([^<]*)<\/desc>/.exec(lockup)?.[1]))

	// The upstream checkout, read only to say so. Its mark is the two-shell core
	// this one replaced; if that project redraws again, this line is where the
	// reader finds out — and the decision to follow it is a redraw here, not a
	// copy, so there is no `--sync-logo` to reach for.
	if (!fs.existsSync(source)) {
		lines.push(`skip  the package mark is this package's own redraw — no checkout at ${source}`)
		return
	}
	const upstream = fs.readFileSync(path.join(source, 'icon.svg'))
	check('the package mark is this package\'s own redraw, not a copy of the checkout\'s',
		!fs.readFileSync(iconAt).equals(upstream),
		`the checkout's mark is ${upstream.length} bytes; this one is ${fs.statSync(iconAt).size}`)
}

/**
 * Assert the README's key table and the layer's own table still name the same
 * keys.
 *
 * The layer's help panel cannot drift: `?` is built out of the binding table at
 * run time, which is why "a key cannot be bound without being documented" holds
 * there. The README's table is the copy written by hand beside it, and it did
 * drift — `tab`, `shift-tab`, `gs`, `gb`, `gR` and `gy` were bound and printed
 * by `?` for as long as nobody read the two side by side. So both directions are
 * checked, against the shipped artifact rather than `src/`, since the artifact is
 * what the layer runs. A prefix row (`g`, `z`) is an opener rather than a key:
 * the README names the sequences it opens, never the opener alone.
 */
function checkKeyDocs() {
	const artifact = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
	const at = artifact.indexOf('const VIM_BINDINGS = [')
	const end = artifact.indexOf('\n\t\t\t]', at)
	/** Every backticked token in a piece of the README. */
	const ticks = (text) => [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1])
	const rows = at === -1 || end === -1 ? [] : artifact.slice(at, end).split('\n')
	const bound = rows.filter((row) => row.includes("help: '")).map((row) => ({
		help: /help: '([^']+)'/.exec(row)[1],
		opener: /\bkey: '/.test(row) === false,
	}))
	const readme = fs.readFileSync(path.join(here, 'README.md'), 'utf8')
	const head = readme.indexOf('### The keys')
	const stop = readme.indexOf('\n###', head + 1)
	const block = head === -1 ? '' : readme.slice(head, stop === -1 ? undefined : stop)
	// Named anywhere in the block — the back keys are spelled out in the row's own
	// sentence rather than in its key column — and listed in that key column
	// itself, which is what the reverse direction reads.
	// The one number the key table states about the layer itself: how many records the jump
	// list keeps. Both sides are machine-readable, so the pair is held together here — a
	// count in prose is the kind that has drifted three times in this repository.
	const capSaid = /to an? (\w+) of them/.exec(block)
	const capInCode = Number((/jumps\.length > (\d+)/.exec(artifact) ?? [])[1] ?? 0)
	const capWords = { ten: 10, twenty: 20, fifty: 50, hundred: 100 }
	check('the jump list keeps the number of records the key table says it keeps',
		capSaid !== null && capWords[capSaid[1]] === capInCode,
		`the table says ${capSaid === null ? 'nothing' : capSaid[1]}, the layer keeps ${capInCode}`)
	const anywhere = new Set(ticks(block))
	const listed = new Set(block.split('\n').filter((line) => line.startsWith('|'))
		.flatMap((line) => ticks(line.split('|')[1] ?? '')))
	// `count` is a rule rather than a binding, and its examples carry their digit.
	const rules = new Set(['count', 'esc'])
	const missing = bound.filter((row) => !row.opener && !anywhere.has(row.help)).map((row) => row.help)
	const stale = [...listed].filter((key) => !/^\d/.test(key) && !rules.has(key) && !bound.some((row) => row.help === key))
	check('every key the layer binds is named in the README\'s key table', missing.length === 0, missing.join(' '))
	check('and every key that table names is still bound', stale.length === 0, stale.join(' '))
}

/**
 * Assert the three mode rows wear this bundle's own identity.
 *
 * A Loader row's icon and its one-line description are its module specifier's,
 * not its id's: the host reads `<specifier>/icon` and `<specifier>/locale/
 * <language>.json` for a subpath and the owning package's manifest for a bare
 * package name. Three rows naming the shipped `@deepseek-ai/dsh-agent-preset`
 * therefore draw one icon and one sentence between them, which is what the
 * Plugins page showed before this bundle named its own subpaths — so what is
 * checked here is that every mode names one of those subpaths, that the
 * subpath resolves through the exports map to the three files the host will
 * read, and that the icon and the two dictionaries are the shape the host
 * accepts. The mount itself is the probe's business.
 */
function checkPresetRows() {
	const manifest = JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8'))
	const require = createRequire(path.join(here, 'package.json'))
	/** Resolve one specifier the way the Loader's own resolver does. */
	const resolveOrNull = (specifier) => {
		try {
			return require.resolve(specifier)
		} catch {
			return null
		}
	}
	const declared = fs.readFileSync(path.join(here, 'modes.patch.yml'), 'utf8').replace(/\s+/g, ' ')
	// The patch is where these three are declared for the profile, so the list this function
	// walks is read against it rather than trusted: a fourth mode added to the patch and not
	// here would be one nothing resolves, and a mode dropped from the patch would be one the
	// rows below go looking for in a profile that no longer offers it.
	const patchIds = [...fs.readFileSync(path.join(here, 'modes.patch.yml'), 'utf8')
		.matchAll(/- id: preset-([a-z][a-z0-9-]*)/g)].map((match) => match[1])
	const ids = ['protoss', 'zerg', 'terran']
	const modes = ids.map((id) => {
		const specifier = `${manifest.name}/preset-${id}`
		const module = resolveOrNull(specifier)
		// The icon the shell actually reads is the `icon` field of the manifest at
		// `<specifier>/package.json`: resolved through the exports map, read, and
		// inlined as a data URL. A `<specifier>/icon` route is not one the host
		// has, and a bundle publishing only that route wears no icon anywhere.
		const manifestPath = resolveOrNull(`${specifier}/package.json`)
		const declaredIcon = manifestPath === null ? undefined : JSON.parse(fs.readFileSync(manifestPath, 'utf8')).icon
		const icon = typeof declaredIcon === 'string' ? resolveOrNull(path.join(path.dirname(manifestPath), declaredIcon)) : null
		return {
			id,
			specifier,
			module,
			manifestPath,
			declaredIcon,
			icon,
			en: resolveOrNull(`${specifier}/locale/en.json`),
			zh: resolveOrNull(`${specifier}/locale/zh.json`),
		}
	})
	check('the patch declares the same three modes this function walks',
		patchIds.length > 0 && patchIds.slice().sort().join() === ids.slice().sort().join(),
		`the patch has ${JSON.stringify(patchIds)}, this file walks ${JSON.stringify(ids)}`)
	check('every mode row names this bundle\'s own module rather than the shipped preset package',
		modes.every(mode => declared.includes(`name: ${mode.specifier} `))
			&& declared.includes('@deepseek-ai/dsh-agent-preset') === false,
		modes.map(mode => mode.specifier).join(', '))
	check('the three modules resolve through the package\'s own exports map',
		modes.every(mode => mode.module !== null), modes.map(mode => String(mode.module)).join(', '))
	check('no two modes are the same module', new Set(modes.map(mode => mode.module)).size === 3)
	// The module is the shipped plugin, re-exported: a second implementation of
	// the preset contract would be a second thing to keep in step with the
	// registry, and the row would mount a subtly different plugin.
	const reexport = /export \{ default \} from '@deepseek-ai\/dsh-agent-preset'/
	check('each module re-exports the shipped agent-preset plugin',
		modes.every(mode => mode.module !== null && reexport.test(fs.readFileSync(mode.module, 'utf8'))))
	check('the peer the re-export resolves through is declared',
		manifest.peerDependencies?.['@deepseek-ai/dsh-agent-preset'] !== undefined,
		String(manifest.peerDependencies?.['@deepseek-ai/dsh-agent-preset']))

	// The icon: one file per mode, reached the way the host reaches it — the row's
	// manifest, and the path inside it. The host inlines SVG, PNG, JPEG and WebP
	// up to 256 KiB, refuses a path that climbs out of the manifest's directory,
	// and refuses anything else, so the same rules are applied here.
	check('every mode resolves the manifest its icon is declared in',
		modes.every(mode => mode.manifestPath !== null), modes.map(mode => String(mode.manifestPath)).join(', '))
	check('every manifest points at an icon of its own',
		modes.every(mode => mode.icon !== null) && new Set(modes.map(mode => mode.icon)).size === 3,
		modes.map(mode => `${mode.declaredIcon} -> ${String(mode.icon)}`).join(', '))
	// And the names the shell keys these by: the three the bundle declares have to be three
	// different names. Whether any of them collides with one the shell itself ships is the
	// icons suite's to say — it is the one holding the shell's own four.
	const ownNames = modes.map((mode) => {
		if (mode.manifestPath === null) return null
		const text = JSON.parse(fs.readFileSync(mode.manifestPath, 'utf8'))
		return { name: text.name ?? null, displayName: text.displayName ?? null }
	})
	check('the three modes the bundle declares carry three names of its own',
		ownNames.every((one) => one !== null && typeof one.name === 'string' && one.name !== '')
			&& new Set(ownNames.map((one) => one.name)).size === ownNames.length,
		JSON.stringify(ownNames.map((one) => one?.name)))
	check('every manifest keeps its icon inside its own directory',
		modes.every(mode => mode.icon !== null && path.dirname(mode.icon) === path.dirname(mode.manifestPath)),
		modes.map(mode => String(mode.icon)).join(', '))
	const icons = modes.map(mode => mode.icon === null ? Buffer.alloc(0) : fs.readFileSync(mode.icon))
	check('every icon is a file the host would inline',
		icons.every(bytes => bytes.length > 0 && bytes.length <= 256 * 1024 && bytes.toString('utf8').startsWith('<?xml')),
		icons.map(bytes => `${bytes.length} bytes`).join(', '))
	check('the three icons are three different drawings', new Set(icons.map(bytes => bytes.toString('base64'))).size === 3)
	// The family ground: the tile every mode of this bundle stands on, and the
	// seam that says where its ink begins. The purifier core's brackets are
	// deliberately not here — the three modes wear menu rows instead, because the
	// brand mark on all three said less about which one was chosen than three
	// drawings of their own say.
	const shared = [
		'<rect width="256" height="256" rx="56" fill="#111516"/>',
		'<!-- ink -->',
	]
	const brackets = [
		'<path d="M112 40 52 76v88l60 44v-40l-32-24v-52l32-20Z" fill="#F1F5F2"/>',
		'<path d="m144 40 60 36v88l-60 44v-40l32-24v-52l-32-20Z" fill="#C8D0CD"/>',
	]
	const text = icons.map(bytes => bytes.toString('utf8'))
	check('every icon carries the purifier tile and names its ink',
		text.every(svg => shared.every(part => svg.includes(part))
			&& /<title id="title">[^<]+<\/title>/.test(svg) && /<desc id="desc">[^<]+<\/desc>/.test(svg)),
		text.map(svg => String(/<title id="title">([^<]*)<\/title>/.exec(svg)?.[1])).join(', '))
	check('no icon of this bundle wears the purifier core brackets',
		text.every(svg => !brackets.some(part => svg.includes(part))),
		text.map(svg => String(/<title id="title">([^<]*)<\/title>/.exec(svg)?.[1])).join(', '))
	check('the icons are told apart by their own ink',
		new Set(text.map(svg => svg.slice(svg.indexOf('<!-- ink -->')))).size === 3)

	// The dictionaries: the shell resolves `title` and `description` per language,
	// and a mode whose copy is missing falls back to the module specifier — which
	// is exactly the technical string this bundle stopped showing.
	for (const mode of modes) {
		let en
		let zh
		try {
			en = JSON.parse(fs.readFileSync(String(mode.en), 'utf8')).meta
			zh = JSON.parse(fs.readFileSync(String(mode.zh), 'utf8')).meta
		} catch (error) {
			check(`the copy for ${mode.id} is readable JSON`, false, String(error))
			continue
		}
		check(`the copy for ${mode.id} names the mode and says what it is`,
			typeof en.title === 'string' && en.title !== '' && typeof en.description === 'string' && en.description.length > 20
			&& typeof zh.title === 'string' && zh.title !== '' && typeof zh.description === 'string' && zh.description.length > 10,
			`${en.title} / ${zh.title}`)
		check(`the Chinese copy for ${mode.id} is its own`,
			zh.title !== en.title && zh.description !== en.description, zh.title)
	}
}

/**
 * Drive the rail against a fixture frame.
 *
 * React is not rendered here either: the rail is plain DOM code over the two
 * attributes the shell publishes and the one inline track it writes, so what
 * these checks drive is the real watchers, the real stage machine and the real
 * mark pass. The fixture is an expanded frame whose first track is the shell's
 * own zero, the column inside it, and the three controls the rail has to tell
 * apart: a named row, the collapse toggle that wears the brand mark, and a
 * control the shell gave no name at all.
 * @param runtime - the stubbed DOM, with its node and observer fixtures on it.
 * @param run - the harness's effect runner, which returns the effect's disposer.
 * @param effect - the effect entry the browser half installed for the rail.
 * @param settings - the settings projection and its `serve`, so the layout
 *   service can arrive and a knob can be moved under the rail.
 * @param installed - every effect the stub context holds, for the toggle's own.
 * @param layout - the stubbed layout service the rail patches.
 */
function checkRail(runtime, run, effect, settings, installed, layout) {
	const { projected, subscribers, serve, tasks, registry, workspace } = settings
	const projectedBefore = { ...projected.value }
	const TUNING_RAIL_WIDTH = 36
	const { opened, selection } = workspace
	const sessionSnapshot = tasks.snapshot
	const workspaceSnapshot = registry.snapshot
	const sessionListeners = tasks.listeners
	const document = runtime.document
	const SHELL_TRACK = '0px minmax(400px, 1fr) minmax(0px, 300px)'
	const calls = layout.calls
	const frame = runtime.node('div')
	frame.className = 'L_frame__a'
	frame.style.gridTemplateColumns = SHELL_TRACK
	const column = runtime.node('div')
	column.className = 'L_sidebarCol__b'
	frame.appendChild(column)
	runtime.serve("[class*='_sidebarCol']", [column])

	const row = runtime.node('button')
	row.className = 'S_panelRow__c'
	row.attributes['aria-label'] = '会话'
	const brand = runtime.node('span')
	brand.className = 'S_railMark__c'
	const toggle = runtime.node('button')
	toggle.className = 'S_iconButton__c'
	toggle.attributes['aria-label'] = '收起侧边栏'
	toggle.querySelector = selector => (selector.includes('_railMark') ? brand : null)
	// The rail's head is the one toggle the column holds, and the script reaches
	// it by the column: the sheet has already sent the pointer past the cell, so
	// this is what the keyboard is told about it.
	column.querySelector = selector => (selector.includes('_toggle') ? toggle : null)
	const nameless = runtime.node('button')
	nameless.className = 'S_iconButton__c'
	runtime.serve("[class*='_sidebarCol'] button", [row, toggle, nameless])

	// The browser has had MutationObserver all along; the stub publishes it only
	// here, because the vim layer — which installs earlier — takes a different
	// path when one exists.
	globalThis.MutationObserver = runtime.mutationObserver
	const dispose = run(effect)
	serve()
	const frameWatch = runtime.observers.find(observer => observer.targets[0]?.target === frame)
	check('the rail follows the frame the column names', frameWatch !== undefined)
	check('the rail watches the two attributes the stage is read from',
		frameWatch?.targets[0]?.options?.attributeFilter?.join(',') === 'style,data-sidebar-collapsed',
		JSON.stringify(frameWatch?.targets[0]?.options))
	check('an expanded shell carries no stage at all',
		document.documentElement.getAttribute('data-purifier-rail') === null && frame.style.gridTemplateColumns === SHELL_TRACK,
		String(document.documentElement.getAttribute('data-purifier-rail')))

	// The shell collapses: the column's first track is its own zero, and the
	// rail is what the reader sees in its place.
	frame.setAttribute('data-sidebar-collapsed', '')
	frameWatch.emit()
	check('the collapsed column carries the rail stage', document.documentElement.getAttribute('data-purifier-rail') === 'mini', String(document.documentElement.getAttribute('data-purifier-rail')))
	check('the rail stands in the shell\'s own zero track', frame.style.gridTemplateColumns === `40px${SHELL_TRACK.slice(3)}`, frame.style.gridTemplateColumns)
	check('the rest of the template is still the shell\'s solve', frame.style.gridTemplateColumns.endsWith(SHELL_TRACK.slice(3)))
	check('a named row carries the character its label shortens to', row.getAttribute('data-purifier-mark') === '会', String(row.getAttribute('data-purifier-mark')))
	check('the toggle keeps its box: the brand mark is not captioned', toggle.getAttribute('data-purifier-mark') === null)
	check('a control with no accessible name carries no character', nameless.getAttribute('data-purifier-mark') === null)
	// The head is the mark's cell while the rail stands: the button a reader
	// clicks is the one in the window's chrome, so the cell is out of the tab
	// order rather than a second control behind the pointer.
	check('the rail\'s head is a mark, not a stop on the keyboard',
		toggle.getAttribute('tabindex') === '-1' && toggle.getAttribute('aria-hidden') === 'true',
		`${toggle.getAttribute('tabindex')} / ${toggle.getAttribute('aria-hidden')}`)

	// The first click from the rail is the second stop, and it asks the shell
	// for nothing: the column was already closed.
	layout.toggleSidebar()
	check('a click from the rail takes the second stop itself', calls.length === 0, calls.join(','))
	check('the hidden column says so', document.documentElement.getAttribute('data-purifier-rail') === 'hidden', String(document.documentElement.getAttribute('data-purifier-rail')))
	check('the hidden column gives the track back', frame.style.gridTemplateColumns === SHELL_TRACK, frame.style.gridTemplateColumns)
	// The shell eases its own toggles; this second stop is not one of them, so
	// the rail stamps the frame for the length of the move itself.
	check('the second stop carries the easing stamp', frame.hasAttribute('data-purifier-easing'))
	runtime.advance(400)
	check('the stamp comes off with the move', frame.hasAttribute('data-purifier-easing') === false)

	// From hidden it is the shell's own expand, and the stage returns to the
	// rail for the next collapse.
	layout.toggleSidebar()
	check('a click from hidden is the shell\'s own toggle', calls.join(',') === 'shell', calls.join(','))
	frame.removeAttribute('data-sidebar-collapsed')
	frameWatch.emit()
	check('an expanded shell drops the stage again', document.documentElement.getAttribute('data-purifier-rail') === null)
	// The cell is a control again the moment it is the control: an expanded
	// column's toggle is the button the reader clicks, keyboard included.
	check('and hands the head back with the stage',
		toggle.getAttribute('tabindex') === null && toggle.getAttribute('aria-hidden') === null,
		`${toggle.getAttribute('tabindex')} / ${toggle.getAttribute('aria-hidden')}`)
	frame.setAttribute('data-sidebar-collapsed', '')
	frameWatch.emit()
	check('the next collapse starts at the rail', document.documentElement.getAttribute('data-purifier-rail') === 'mini')

	// The knob is live: the track and the stylesheet follow it in one turn.
	projected.value = { ...projected.value, railWidth: 48 }
	for (const listener of subscribers) listener()
	const sheet = document.head.children[0]?.textContent ?? ''
	check('the track follows the knob', frame.style.gridTemplateColumns.startsWith('48px '), frame.style.gridTemplateColumns)
	// The knob is one number that scales the whole rail: the box, the glyph in it
	// and the character's line all move with it, so a wider column is a bigger
	// rail and not the same rail with more air around it.
	check('the stylesheet follows the knob too', sheet.includes('calc((48px - 36px) / 2)'),
		sheet.slice(sheet.indexOf('padding: 18px'), sheet.indexOf('padding: 18px') + 44).replace(/\s+/g, ' '))
	check('a wider rail scales its rows, not just its padding',
		sheet.includes('width: 36px') && sheet.includes('height: 35px') && sheet.includes('width: 18px'),
		`box 36 / row 35 / glyph 18: ${sheet.includes('width: 36px')} ${sheet.includes('height: 35px')} ${sheet.includes('width: 18px')}`)

	// The mark pass follows the rail's rows, not just the collapse: a panel that
	// mounts late is captioned the moment it lands.
	const rowWatch = runtime.observers.find(observer => observer.targets[0]?.target === column)
	check('the rail watches its own rows while it stands', rowWatch !== undefined)
	const late = runtime.node('button')
	late.className = 'S_panelRow__c'
	late.attributes['aria-label'] = '插件'
	runtime.serve("[class*='_sidebarCol'] button", [row, toggle, nameless, late])
	rowWatch.emit()
	check('a row that mounts late is captioned too', late.getAttribute('data-purifier-mark') === '插', String(late.getAttribute('data-purifier-mark')))

	// The character is the name when one character is the name. A Latin label is
	// a code at two initials and worse at one, so it draws none until the knob
	// asks for them — and the knob can take the drawn ones back.
	const latin = runtime.node('button')
	latin.className = 'S_panelRow__c'
	latin.attributes['aria-label'] = 'Plugins'
	runtime.serve("[class*='_sidebarCol'] button", [row, toggle, nameless, late, latin])
	rowWatch.emit()
	check('a Latin name draws nothing under its glyph', latin.getAttribute('data-purifier-mark') === null, String(latin.getAttribute('data-purifier-mark')))
	projected.value = { ...projected.value, railWidth: 48, railMarks: 2 }
	for (const listener of subscribers) listener()
	check('the knob can ask for initials', latin.getAttribute('data-purifier-mark') === 'P', String(latin.getAttribute('data-purifier-mark')))
	projected.value = { ...projected.value, railWidth: 48, railMarks: 0 }
	for (const listener of subscribers) listener()
	check('the knob can turn the characters off, and takes the drawn ones back',
		latin.getAttribute('data-purifier-mark') === null && row.getAttribute('data-purifier-mark') === null,
		`${latin.getAttribute('data-purifier-mark')} / ${row.getAttribute('data-purifier-mark')}`)

	// The rail's own directory: the Session list answers it — one tile per row the
	// Client holds, not only the running ones — and it stands over the region's
	// own list area, the box the shell leaves empty in rail state.
	const area = runtime.node('div')
	area.className = 'W_listArea__c'
	area.getBoundingClientRect = () => ({ left: 8, top: 320, right: 40, bottom: 900, width: 32, height: 580 })
	runtime.serve("[class*='_sidebarCol'] [class*='_regionArea'] [class*='_listArea']", [area])
	const directory = () => document.body.children.find(child => child.className === 'dsh-purifier-rail-list')
	const tiles = () => directory()?.children ?? []
	check('the rail stands a directory of its own', directory() !== undefined, String(directory()))
	check('a rail with no Sessions shows no directory at all', directory()?.style.display === 'none', String(directory()?.style.display))
	sessionSnapshot.ids = ['s1', 's2', 's3']
	sessionSnapshot.byId = {
		s1: { id: 's1', running: true, displayTitle: '重构 rail' },
		s2: { id: 's2', running: false, displayTitle: 'Plugins' },
		s3: { id: 's3', running: false, displayTitle: '' },
	}
	for (const listener of sessionListeners) listener()
	check('every Session the list holds gets a tile', tiles().length === 3, `${tiles().length} tile(s)`)
	check('the tile order is the list\'s own order',
		tiles().map(tile => tile.getAttribute('data-purifier-session')).join(',') === 's1,s2,s3',
		tiles().map(tile => tile.getAttribute('data-purifier-session')).join(','))
	check('a tile is known by its Session\'s own character', tiles()[0]?.textContent === '重', String(tiles()[0]?.textContent))
	check('a tile whose title is not a word still gets a letter', tiles()[1]?.textContent === 'P', String(tiles()[1]?.textContent))
	check('a Session with no title yet still gets a tile', tiles()[2]?.textContent === '·', String(tiles()[2]?.textContent))
	check('a tile names the Session it stands for', tiles()[0]?.getAttribute('title') === '重构 rail', String(tiles()[0]?.getAttribute('title')))
	check('only the running Session carries the running flag',
		tiles()[0]?.hasAttribute('data-purifier-running') === true && tiles()[1]?.hasAttribute('data-purifier-running') === false)
	check('the directory stands over the box the shell leaves for it',
		directory()?.style.transform === 'translate(8px, 320px)' && directory()?.style.maxHeight === '580px',
		`${String(directory()?.style.transform)} / ${String(directory()?.style.maxHeight)}`)
	// The knob is at 48 by now, so the box the directory takes is its 36px.
	check('the directory is as wide as a rail row', directory()?.style.width === '36px', String(directory()?.style.width))

	// The open Session is the shell's own selection store, so the directory is
	// marked from it rather than guessed; a tile opens one through the very call
	// the shell's own Session rows make.
	selection.snapshot = { sessionId: 's2' }
	for (const listener of selection.listeners) listener()
	check('the open Session is the one filled',
		tiles()[1]?.getAttribute('aria-current') === 'page' && tiles()[0]?.getAttribute('aria-current') === null,
		`${String(tiles()[0]?.getAttribute('aria-current'))} / ${String(tiles()[1]?.getAttribute('aria-current'))}`)
	tiles()[0]?.press()
	check('a tile opens the Session it stands for', opened.join(',') === 's1', opened.join(','))

	// The shell's own visibility rule, followed rather than re-invented: the raw
	// list holds rows the shell never draws — a subagent's own Session, a blank
	// row that is not the one in view, an archived one — and a rail that drew them
	// would fill its hole with rows the sidebar itself hides.
	const shown = () => tiles().map(tile => tile.getAttribute('data-purifier-session')).join(',')
	sessionSnapshot.ids = ['s1', 's2', 's3', 's4', 's5', 's6']
	sessionSnapshot.byId.s4 = { id: 's4', origin: 'subagent', displayTitle: '子任务' }
	sessionSnapshot.byId.s5 = { id: 's5', blank: true, displayTitle: '' }
	sessionSnapshot.byId.s6 = { id: 's6', blank: true, displayTitle: '' }
	workspaceSnapshot.archivedSessionIds = ['s3']
	selection.snapshot = { sessionId: 's5' }
	for (const listener of sessionListeners) listener()
	check('the directory draws the rows the shell would draw, and only those',
		shown() === 's1,s2,s5', shown())
	workspaceSnapshot.archivedSessionIds = []
	for (const listener of registry.listeners) listener()
	check('unarchiving a Session puts its row back', shown() === 's1,s2,s3,s5', shown())
	delete sessionSnapshot.byId.s4
	delete sessionSnapshot.byId.s5
	delete sessionSnapshot.byId.s6
	sessionSnapshot.ids = ['s1', 's2', 's3']
	selection.snapshot = { sessionId: 's2' }
	for (const listener of sessionListeners) listener()

	// The card a tile raises on hover: a tile is one character, so the rest of what
	// the list knows about the Session has to be reachable — the whole title,
	// whether it is running, how long ago it moved and the folder it lives in.
	const card = () => document.body.children.find(child => child.className === 'dsh-purifier-rail-card')
	const line = (at) => card()?.children[at]
	sessionSnapshot.byId.s1.updatedAt = Date.now() - 3 * 60000
	sessionSnapshot.byId.s1.cwd = '/Users/example/Downloads/code/dsh-purifier'
	for (const listener of sessionListeners) listener()
	tiles()[0]?.fire('pointerenter')
	check('a card waits for the pointer to rest on the tile', card() === undefined, String(card()))
	runtime.advance(400)
	check('a rested pointer gets the card', card() !== undefined && card().style.display === 'flex', String(card()?.style.display))
	check('the card leads with the whole title', line(0)?.textContent === '重构 rail', String(line(0)?.textContent))
	check('the card says the Session is running, and how long ago it moved',
		line(1)?.textContent === 'Running · 3 minutes ago', String(line(1)?.textContent))
	check('the card says which folder the Session lives in', line(2)?.textContent === 'dsh-purifier', String(line(2)?.textContent))
	check('the card is marked as the running one it describes', card()?.getAttribute('data-purifier-state') === 'running')
	check('the card stands beside the column rather than over it',
		card()?.style.left === '132px' && card()?.style.top === '40px', `${String(card()?.style.left)} / ${String(card()?.style.top)}`)
	tiles()[0]?.fire('pointerleave')
	check('the card goes when the pointer does', card()?.style.display === 'none', String(card()?.style.display))
	// A tile that is not running says so by saying nothing: the line is there for
	// the stamp, and disappears with it.
	tiles()[1]?.fire('pointerenter')
	runtime.advance(400)
	check('an idle Session with no stamp adds no second line',
		card()?.getAttribute('data-purifier-state') === 'idle' && line(1)?.hidden === true, `${String(card()?.getAttribute('data-purifier-state'))} / ${String(line(1)?.hidden)}`)
	check('and the card is still the tile\'s own', line(0)?.textContent === 'Plugins', String(line(0)?.textContent))
	directory()?.fire('scroll')
	check('scrolling the directory takes the card with it', card()?.style.display === 'none')

	// The work ends: the tile stays, the light goes.
	sessionSnapshot.byId.s1 = { id: 's1', running: false, displayTitle: '重构 rail' }
	for (const listener of sessionListeners) listener()
	check('a tile stays when the work ends, without its light',
		tiles().length === 3 && tiles()[0]?.hasAttribute('data-purifier-running') === false, `${tiles().length} tile(s)`)
	frame.removeAttribute('data-sidebar-collapsed')
	frameWatch.emit()
	check('an expanded sidebar keeps no subscription to the list', sessionListeners.length === 0, `${sessionListeners.length} listener(s)`)
	check('and hides the directory with it', directory()?.style.display === 'none', String(directory()?.style.display))
	frame.setAttribute('data-sidebar-collapsed', '')
	frameWatch.emit()
	check('the rail picks the list back up', sessionListeners.length === 1 && tiles().length === 3, `${sessionListeners.length} / ${tiles().length}`)

	// The edge is a continuous control: the rail's own right edge resizes it, and
	// what it snaps to at either end is one of the two stops.
	const at = (x) => ({ clientX: x, clientY: 60, button: 0, pointerId: 1, preventDefault() {}, stopPropagation() {} })
	const move = (x) => document.emit('pointermove', at(x))
	const release = () => document.emit('pointerup', at(0))
	const track = () => frame.style.gridTemplateColumns.split(' ')[0]
	const sheetNow = () => document.head.children[0]?.textContent ?? ''

	// The band is the column's own padding, so a press anywhere on a tile is the
	// tile's: the directory is a column of one-character buttons.
	column.pointer(116)
	check('a press on a tile is not the rail\'s drag',
		frame.hasAttribute('data-purifier-dragging') === false && track() === frame.style.gridTemplateColumns.split(' ')[0], track())

	// The light the drag pulls out of the edge. The sheet lights it off the
	// frame's own dragging stamp — that half is `checkDragBeam`'s — so what is
	// driven here is where the script aims it: the edge the drag is writing, and
	// the grip the press took hold of it on, both of which are the drag's own
	// numbers rather than the pointer's.
	const beam = () => document.body.children.find(child => child.className === 'dsh-purifier-drag-beam')
	const aim = () => `${String(beam()?.style.transform)} at ${String(beam()?.style.top)}`

	column.pointer(122)
	check('a press on the rail\'s edge starts a drag', frame.hasAttribute('data-purifier-dragging'))
	check('and the press pulls the light out of that edge, drawn from the grip',
		beam() !== undefined && aim() === 'translate3d(124px, 0, 0) at 60px', aim())
	move(134)
	check('the rail follows the pointer', track() === '36px', track())
	check('the light follows the edge the drag is writing rather than the pointer',
		aim() === 'translate3d(136px, 0, 0) at 60px', aim())
	release()
	check('letting go hands the width to the knob',
		!frame.hasAttribute('data-purifier-dragging') && sheetNow().includes('calc((36px - 28px) / 2)'),
		sheetNow().slice(sheetNow().indexOf('padding: 18px'), sheetNow().indexOf('padding: 18px') + 42).replace(/\s+/g, ' '))
	// The light is put out by the stamp coming off, not by being taken off the
	// page: the fade out of a release needs the node it fades.
	check('the release puts the light out where it was let go',
		aim() === 'translate3d(136px, 0, 0) at 60px' && beam() !== undefined, aim())

	column.pointer(122)
	move(112)
	release()
	check('pulled in past the knob\'s floor, the rail hides',
		document.documentElement.getAttribute('data-purifier-rail') === 'hidden' && track() === '0px',
		`${document.documentElement.getAttribute('data-purifier-rail')} / ${track()}`)
	frame.removeAttribute('data-sidebar-collapsed')
	frameWatch.emit()
	frame.setAttribute('data-sidebar-collapsed', '')
	frameWatch.emit()
	check('and comes back as the rail', document.documentElement.getAttribute('data-purifier-rail') === 'mini')

	column.pointer(122)
	move(200)
	check('pulling it out keeps the drag live', frame.hasAttribute('data-purifier-dragging'))
	const before = calls.length
	release()
	check('past the snap-out width the rail becomes the sidebar', calls.length === before + 1, calls.join(','))

	// The shell's own handle: past its 264px floor the drag belongs to the rail.
	frame.removeAttribute('data-sidebar-collapsed')
	frameWatch.emit()
	const handle = runtime.node('div')
	handle.closest = selector => (selector.includes('_handle') ? handle : null)
	document.emit('pointerdown', { ...at(300), target: handle })
	check('a press on the shell\'s handle is taken over', frame.hasAttribute('data-purifier-dragging'))
	check('and takes the light to the edge the column already stands on',
		aim() === 'translate3d(124px, 0, 0) at 60px', aim())
	move(160)
	check('below the shell\'s floor the rail writes the track itself', track() === '60px', track())
	check('and the light stands on the width the rail writes',
		aim() === 'translate3d(160px, 0, 0) at 60px', aim())
	release()
	frame.setAttribute('data-sidebar-collapsed', '')
	frameWatch.emit()
	check('and letting go down there collapses into the rail',
		document.documentElement.getAttribute('data-purifier-rail') === 'mini', String(document.documentElement.getAttribute('data-purifier-rail')))

	// Left alone, both watchers go quiet and the stage attribute comes off.
	dispose()
	check('unmounting drops the stage attribute', document.documentElement.getAttribute('data-purifier-rail') === null)
	// A drag does not outlive the effect that owns it: the stamp that holds the
	// frame's easing still comes off with the light.
	check('unmounting takes the light and its drag with it',
		beam() === undefined && frame.hasAttribute('data-purifier-dragging') === false,
		`${String(beam())} / ${frame.hasAttribute('data-purifier-dragging')}`)
	check('unmounting drops the directory and its subscription',
		sessionListeners.length === 0 && directory() === undefined, `${sessionListeners.length} / ${String(directory())}`)
	// This pass moved the shared projection and Session snapshot. The drag's last
	// act was a knob write, so the projection is brought level with it and the
	// debounced flush is drained here: the checks that drive the form start from
	// an idle queue rather than one of this pass's edits.
	projected.value = { ...projectedBefore, railWidth: TUNING_RAIL_WIDTH }
	for (const listener of subscribers) listener()
	runtime.advance(400)
	sessionSnapshot.ids = []
	sessionSnapshot.byId = {}
	check('unmounting drops the watchers', frameWatch.targets.length === 0 && rowWatch.targets.length === 0)
	// The knob watch outlives this effect — it belongs to the settings provider —
	// so the pass above leaves it one more turn of the crank: a disposed rail that
	// painted itself back would take the stage, the track and the directory with it.
	projected.value = { ...projected.value, railWidth: 44 }
	for (const listener of subscribers) listener()
	check('a knob change after unmount does not bring the rail back',
		document.documentElement.getAttribute('data-purifier-rail') === null && sessionListeners.length === 0 && directory() === undefined,
		`${String(document.documentElement.getAttribute('data-purifier-rail'))} / ${sessionListeners.length} / ${String(directory())}`)
	const patch = installed.find(entry => entry.label === 'purifier: rail toggle')
	check('the toggle was patched while the rail was mounted', patch !== undefined)
	patch?.dispose()
	const handed = calls.length
	layout.toggleSidebar()
	check('unmounting gives the shell its own toggle back',
		calls.length === handed + 1 && Object.prototype.hasOwnProperty.call(layout, 'toggleSidebar') === false,
		`${calls.length - handed} call(s) reached the shell / own: ${Object.prototype.hasOwnProperty.call(layout, 'toggleSidebar')}`)
	// Put the stub back the way the layer before this one found it.
	delete globalThis.MutationObserver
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

	// The shipped default leaves the layer off, so the knob is turned on here the
	// way the form turns it on: through the projection, before the layer reads
	// it. Everything below is about what the layer does once it answers, and the
	// off-and-on-again path has its own check at the end.
	projected.value = { ...(projected.value ?? {}), vimEnabled: 1 }

	// The served page's body is one element: the app root, which is where the
	// desktop shell draws the window's draggable regions. The layer has to stand
	// ahead of it — Chromium composites those rectangles in document order and
	// the last one over a point decides whether it drags, so a full-window layer
	// left after the root is the last word over every one of them and the window
	// stops moving from its own title bar.
	const appRoot = document.createElement('div')
	appRoot.setAttribute('id', 'root')
	document.body.appendChild(appRoot)

	const dispose = install(ctx)
	// The knob watch arrives through the settings provider, the way it does in
	// the app: the bundle injects the service rather than reading it eagerly, so
	// the watch exists only once the service has been served.
	serve()
	const overlays = () => document.body.children.filter(child => child.className === 'dsh-purifier-vim')
	check('the layer adds one overlay to the body', overlays().length === 1, String(overlays().length))
	const layer = overlays()[0]
	check('the overlay stands ahead of the app root rather than after it',
		document.body.children[0] === layer && document.body.children.indexOf(appRoot) === 1,
		document.body.children.map(child => child.id || child.className || child.tagName).join(' > '))
	appRoot.remove()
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

	// The hint labels are the way to a stop by name, so there is no `/` search
	// to open: the character is swallowed the way every other unbound one is,
	// and no line is drawn.
	const slash = runtime.key('Slash', { key: '/' })
	check('a bare / opens no search line',
		slash.defaultPrevented === true && modeChip?.textContent === 'NORMAL' && part('line')?.style.display === 'none',
		`${slash.defaultPrevented} / ${modeChip?.textContent} / ${part('line')?.style.display}`)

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

	// And the walk never presses. `l` on a control with nothing inside it used to
	// do what `enter` does, which made a movement key a button: the level ends
	// there, the line says so, and the click stays the one `enter` makes.
	runtime.key('KeyL')
	const atLeaf = runtime.key('KeyL')
	check('l on a stop with nothing inside it says where the level ends',
		atLeaf.defaultPrevented === true && inner.clicks === 0
			&& String(detail?.textContent).includes('nothing to go into'),
		`${inner.clicks} click(s) / ${String(detail?.textContent)}`)
	check('and it leaves the cursor on the stop it could not go into',
		cursor?.style.transform === 'translate(60px, 420px)', String(cursor?.style.transform))
	runtime.key('Enter')
	check('the press is enter\'s: it clicks the control under the cursor',
		inner.clicks === 1, String(inner.clicks))
	runtime.key('KeyH')
	check('and the walk comes back out with the level where it was',
		cursor?.style.transform === 'translate(40px, 400px)', String(cursor?.style.transform))

	// An input method composing owns the keyboard. The keystrokes that build a
	// candidate arrive as ordinary keydowns, so the layer reads the event's own
	// answer — and a prefix already open must not be spent on one either.
	runtime.key('KeyG')
	const composing = runtime.key('KeyJ', { isComposing: true })
	check('a composing key is left to the input method, prefix and all',
		composing.defaultPrevented === false && cursor?.style.transform === 'translate(40px, 400px)',
		`${composing.defaultPrevented} / ${cursor?.style.transform}`)

	// Escape belongs to the shell — the two presses that stop a running turn —
	// so a prefix waiting for its second key hands it back rather than eating it.
	const escapePending = runtime.key('Escape')
	check('a pending prefix does not swallow Escape',
		escapePending.defaultPrevented === false && modeChip?.textContent === 'NORMAL',
		`${escapePending.defaultPrevented} / ${modeChip?.textContent}`)

	// A modal on top takes the keyboard: the layer stands down, and keeps only
	// the command line, which is how the menu is dismissed. The layer reads the
	// modal off the DOM at every level read — this page installs no observer for
	// it — so `r` is what puts the served menu in front of the next key.
	const menu = stop(200, 200, 1, 'A menu')
	menu.setAttribute('role', 'menu')
	runtime.serve('[role="dialog"][aria-modal="true"], [role="menu"]', [menu])
	runtime.key('KeyR')
	const behindModal = runtime.key('KeyJ')
	check('a modal on top takes the keys the layer would spend behind it',
		behindModal.defaultPrevented === false && cursor?.style.transform === 'translate(40px, 400px)',
		`${behindModal.defaultPrevented} / ${cursor?.style.transform}`)
	const colon = runtime.key('Semicolon', { shiftKey: true, key: ':' })
	check('the command line still opens while a modal is up',
		colon.defaultPrevented === true && modeChip?.textContent === 'COMMAND',
		`${colon.defaultPrevented} / ${modeChip?.textContent}`)
	runtime.key('Escape')
	runtime.serve('[role="dialog"][aria-modal="true"], [role="menu"]', [])
	runtime.key('KeyR')
	check('the keyboard comes back when the modal goes', runtime.key('KeyJ').defaultPrevented === true)

	// NORMAL owns the keys, and the field the shell left focused does not get
	// the ones that would write into it: a draft changing under a cursor drawn
	// somewhere else is the hazard the blur on leaving INSERT exists to prevent.
	const focused = document.createElement('div')
	focused.closest = (selector) => (selector === '.xterm' ? null : focused)
	const erased = runtime.key('Backspace', { target: focused })
	check('NORMAL answers Backspace rather than editing the field behind it',
		erased.defaultPrevented === true, String(erased.defaultPrevented))
	check('and says how the field is meant to be reached',
		String(detail?.textContent ?? '').includes('press i to type'), String(detail?.textContent))

	// A count on a movement, and the one jump that takes one: `3G` is the third
	// stop of what is being read, which is the number the status line counts.
	const seatNow = () => {
		const match = /^(\d+)\/(\d+) · /.exec(String(detail?.textContent ?? ''))
		return match === null ? null : { at: Number(match[1]), of: Number(match[2]) }
	}
	runtime.key('KeyG', { shiftKey: true })
	const lastSeat = seatNow()
	check('a bare G goes to the last stop of what is being read',
		lastSeat !== null && lastSeat.at === lastSeat.of, JSON.stringify(lastSeat))
	runtime.key('Digit3')
	runtime.key('KeyG', { shiftKey: true })
	const thirdSeat = seatNow()
	check('and a count on G names the stop by number', thirdSeat !== null && thirdSeat.at === 3, JSON.stringify(thirdSeat))

	// `zt` and `zb` are the window's own alignment — the layer asks for it rather
	// than computing a scroll of its own, and until now only `zz` asked.
	const aligned = []
	const alignStop = stop(400, 500, 1, 'Aligned')
	alignStop.scrollIntoView = (options) => aligned.push(options?.block ?? 'none')
	const far = []
	for (let i = 1; i <= 8; i += 1) far.push(stop(800, 500 + i * 450, 1, `Far ${i}`))
	// The aligned stop goes last, because `G` is how the check lands on it.
	stops.push(...far, alignStop)
	runtime.key('KeyR')
	runtime.key('KeyG', { shiftKey: true })
	runtime.key('KeyZ')
	runtime.key('KeyT')
	check('zt asks the window to put the stop at the top', aligned.at(-1) === 'start', JSON.stringify(aligned))
	runtime.key('KeyZ')
	runtime.key('KeyB')
	check('and zb asks for the foot of it', aligned.at(-1) === 'end', JSON.stringify(aligned))

	// A count on the screen jumps: `3d` is three half screens, not one.
	runtime.key('KeyG')
	runtime.key('KeyG')
	runtime.key('KeyD')
	const oneStep = seatNow()
	runtime.key('KeyG')
	runtime.key('KeyG')
	runtime.key('Digit3')
	runtime.key('KeyD')
	const threeSteps = seatNow()
	check('a count on a half page moves that many of them',
		oneStep !== null && threeSteps !== null && threeSteps.at > oneStep.at,
		`1d to ${JSON.stringify(oneStep)}, 3d to ${JSON.stringify(threeSteps)}`)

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
 * Drive the completion ghost against the stub page.
 *
 * React is not rendered here either, but the seat's two effects are real, and
 * so are the debounce, the request and the key listener they start. The host
 * half is stubbed at `window.fetch`: what the checks read back is what the
 * browser half asks for, what it draws when the answer arrives, and what Tab
 * does with it — the shell's own insertion, at the span the shell captured.
 * @param runtime - the stubbed DOM.
 * @param seat - the occupant the bundle registers in the composer's overlay slot.
 * @param settings - the settings projection, so the knobs can be moved under it.
 */
async function checkCompletion(runtime, seat, settings) {
	const { projected, subscribers } = settings
	const document = runtime.document
	/** Let the response's own promises run; nothing here waits on a real clock. */
	const settle = () => new Promise((resolve) => { setImmediate(resolve) })

	/** The composer's editable, with the DOM surface the ghost actually reads. */
	const editable = runtime.node('div')
	editable.matches = (selector) => selector === '[data-composer-input]'
	editable.contains = (node) => node === editable
	editable.style = { getPropertyValue: () => '' }
	runtime.serve('[data-composer-input]', [editable])
	document.activeElement = editable

	/** The caret the engine would report: a collapsed range at the end of the draft. */
	const caretRect = { left: 320, top: 48, width: 0, height: 24, right: 320, bottom: 72 }
	runtime.window.getSelection = () => ({
		rangeCount: 1,
		getRangeAt: () => ({
			collapsed: true,
			startContainer: editable,
			getBoundingClientRect: () => caretRect,
			cloneRange: () => ({ setEnd() {}, toString: () => '' }),
		}),
	})

	const asked = []
	runtime.window.fetch = (url, init) => {
		asked.push({ url, init })
		return Promise.resolve({ ok: true, json: () => Promise.resolve({ completion: ' the ghost' }) })
	}
	const inserted = []
	const inputActions = {
		captureInsertion: () => ({ draftRev: 7 }),
		insertText: (text, span) => { inserted.push({ text, span }); return true },
	}

	/** One render pass: the occupant's hooks run in the order React runs them. */
	const render = (draft, phase = 'plain') => {
		runtime.resetHooks()
		return seat({ useInput: (selector) => selector({ draft, phase }), inputActions })
	}
	/** Schedule one draft the way a keystroke does: render, then follow. */
	const schedule = (draft, phase) => {
		const tree = render(draft, phase)
		runtime.effects.at(-1)()
		return tree
	}
	/** Move the knobs the way the Configure form moves them. */
	const project = (values) => {
		projected.value = { ...(projected.value ?? {}), ...values }
		for (const listener of subscribers) listener()
	}

	const tree = render('hello there')
	check('the ghost seat renders one box in the composer card',
		String(tree?.props?.className).endsWith('dsh-purifier-complete'), String(tree?.props?.className))
	const mount = runtime.effects.at(-2)
	const stop = mount()
	schedule('hello there')
	check('the ghost waits out the pause before it asks', asked.length === 0, `${asked.length} request(s)`)
	runtime.advance(999)
	check('a draft that has not stood still long enough asks nothing', asked.length === 0, `${asked.length} request(s)`)
	runtime.advance(1)
	await settle()
	check('the pause asks the host half for a continuation',
		asked.length === 1 && asked[0].url === '/purifier/complete', `${asked.length} request(s) at ${asked[0]?.url}`)
	check('the request carries the draft and nothing else',
		asked[0]?.init?.body === JSON.stringify({ draft: 'hello there' }), String(asked[0]?.init?.body))

	const drawn = render('hello there')
	const parts = drawn?.props?.children ?? []
	check('the continuation is drawn where the caret is',
		parts[0]?.props?.children === ' the ghost', JSON.stringify(parts[0]?.props?.children))
	check('the key that takes it is drawn after the continuation',
		parts[1]?.props?.children === 'Tab', String(parts[1]?.props?.children))

	const key = runtime.key('Tab', { target: editable })
	check('Tab takes the continuation through the shell\'s own insertion',
		inserted.length === 1 && inserted[0].text === ' the ghost' && inserted[0].span?.draftRev === 7,
		JSON.stringify(inserted))
	check('Tab is consumed, so the shell\'s focus gesture never sees it',
		key.defaultPrevented === true && key.stopped === true, `${key.defaultPrevented} / ${key.stopped}`)
	check('the ghost is gone once it has been taken',
		render('hello there')?.props?.children?.[1] === null)

	// The gates, each driven through the same follow effect a keystroke drives:
	// the switch, the shortest draft, and the phases the shell owns.
	runtime.advance(2000)
	project({ completeEnabled: 0 })
	schedule('hello there')
	runtime.advance(2000)
	await settle()
	check('the switch off asks nothing at all', asked.length === 1, `${asked.length} request(s)`)
	project({ completeEnabled: 1, completeMinChars: 20 })
	schedule('hello there')
	runtime.advance(2000)
	await settle()
	check('a draft under the shortest-draft floor is not completed', asked.length === 1, `${asked.length} request(s)`)
	project({ completeMinChars: 4 })
	schedule('hello there', 'submitting')
	runtime.advance(2000)
	await settle()
	check('a phase the shell owns keeps the line', asked.length === 1, `${asked.length} request(s)`)
	schedule('hello there')
	runtime.advance(2000)
	await settle()
	check('and the same draft asks again once the line is free', asked.length === 2, `${asked.length} request(s)`)
	check('the second answer is drawn as the first was',
		render('hello there')?.props?.children?.[0]?.props?.children === ' the ghost')

	const dismissed = runtime.key('Escape', { target: editable })
	check('Escape puts the ghost away without taking the key',
		dismissed.defaultPrevented === false && render('hello there')?.props?.children?.[1] === null)
	stop()
	// The stub keeps one hook table for every component it renders, so the seat's
	// state slots are the next occupant's unless they are dropped here. The checks
	// that follow mount their own components from an empty table, the way a fresh
	// page does.
	runtime.hooks.length = 0
}

/**
 * Drive the next-prompts tab against the stub page.
 *
 * React is not rendered here either, but the seat's five effects are real, and so
 * are the key listener, the settle it schedules and the request that follows.
 * The host half is stubbed at `window.fetch`, the shell at `inputActions`, and the
 * turn at the Session hook: what the checks read back is when the question is
 * asked, what it carries, what the panel draws, and what a key does to it — Tab
 * taken by someone else above all, which is the one way this feature could take a
 * keystroke that belongs to the completion.
 * @param runtime - the stubbed DOM.
 * @param seat - the occupant the bundle registers in the composer's overlay slot.
 * @param settings - the settings projection, so the knobs can be moved under it.
 */
async function checkNext(runtime, seat, settings) {
	const { projected, subscribers } = settings
	const document = runtime.document
	/** Let the answer's own promises run; nothing here waits on a real clock. */
	const settle = () => new Promise((resolve) => { setImmediate(resolve) })

	/** The composer's editable, which is where the tab's Tab is read from. */
	const editable = runtime.node('div')
	editable.matches = (selector) => selector === '[data-composer-input]'
	editable.contains = (node) => node === editable
	runtime.serve('[data-composer-input]', [editable])
	document.activeElement = editable

	const answers = []
	const asked = []
	runtime.window.fetch = (url, init) => {
		asked.push({ url, init })
		const answer = answers.shift() ?? { prompts: [{ title: 'First', text: 'one' }] }
		return Promise.resolve({ ok: true, json: () => Promise.resolve(answer) })
	}
	const inserted = []
	const inputActions = {
		captureInsertion: () => ({ draftRev: 3 }),
		insertText: (text, span) => { inserted.push({ text, span }); return true },
	}
	const THREE = [
		{ title: 'First', text: 'run the tests that failed' },
		{ title: 'Second', text: 'fix the fixture path' },
		{ title: 'Third', text: 'show me what changed' },
	]

	/**
	 * One render pass, and the effects it pushed in the order the seat declares
	 * them: the seat's registration, the turn it follows, the panel it closes, the
	 * listener it installs, and the measurement it takes.
	 */
	const draw = (draft, running, phase = 'plain') => {
		runtime.resetHooks()
		const tree = seat({
			sessionId: 'sess-1',
			useInput: (select) => select({ draft, phase }),
			useSession: (select) => select({ running }),
			inputActions,
		})
		return { tree, effects: runtime.effects.splice(0, runtime.effects.length) }
	}
	/** Move the knobs the way the Configure form moves them. */
	const project = (values) => {
		projected.value = { ...(projected.value ?? {}), ...values }
		for (const listener of subscribers) listener()
	}

	// The effects of every drive before this one are still in the stub's list —
	// nothing splices them but a drive that reads its own — so the ones this seat
	// pushes are counted from an empty list rather than found at the end of a full one.
	runtime.effects.length = 0
	const mounted = draw('', false)
	check('the tab seat draws nothing over an idle Session with no answer yet',
		mounted.tree === null, JSON.stringify(mounted.tree))
	// A canary rather than a claim about the feature: the drive below reads the
	// effects by position, so one added to the seat has to be read here first.
	check('the seat declares the five effects this drive reads by position',
		mounted.effects.length === 5, String(mounted.effects.length))
	const stop = mounted.effects[3]()
	mounted.effects[1]()

	// The turn goes out, and then it ends: the flag dropping is the whole of what
	// this feature is about, so it is what the effects are driven with.
	draw('', true).effects[1]()
	const ended = draw('', false)
	ended.effects[1]()
	check('a turn that has just ended waits out the settle before asking',
		asked.length === 0, `${asked.length} request(s)`)
	runtime.advance(399)
	check('a settle that has not passed asks nothing', asked.length === 0, `${asked.length} request(s)`)
	answers.push({ prompts: [], reason: 'unfinished' }, { prompts: THREE })
	runtime.advance(1)
	await settle()
	check('the settle asks the host for three things to say next',
		asked.length === 1 && asked[0].url === '/purifier/next', `${asked.length} request(s) at ${asked[0]?.url}`)
	const first = JSON.parse(String(asked[0]?.init?.body))
	check('the request names the Session, the language and nothing already offered',
		first.session === 'sess-1' && (first.language === 'en' || first.language === 'zh')
		&& Array.isArray(first.avoid) && first.avoid.length === 0,
		JSON.stringify(first))
	check('a log that has not committed the answer yet is asked about once more',
		asked.length === 1 && asked[0].init?.body !== undefined && String(asked[0].init.body).includes('sess-1'))
	runtime.advance(1400)
	await settle()
	check('and the retry is what draws the three', asked.length === 2, `${asked.length} request(s)`)

	const ready = draw('', false).tree
	check('the tab is drawn on the composer card once the three have arrived',
		ready !== null && String(ready.props.className).endsWith('dsh-purifier-next')
		&& ready.props['data-state'] === 'ready' && ready.props['data-open'] === 'false',
		`${ready?.props?.className} ${ready?.props?.['data-state']} ${ready?.props?.['data-open']}`)
	const panel = ready?.props?.children?.[0]
	const rows = panel?.props?.children?.[0]?.props?.children ?? []
	check('the panel carries one row per message, in the order they were offered',
		rows.length === 3 && rows[0]?.props?.children?.[0]?.props?.children?.[1]?.props?.children === THREE[0].text,
		JSON.stringify(rows.map(row => row?.props?.['data-active'])))
	check('the first row is the one picked, and the tab names the key that opens it',
		rows[0]?.props?.['data-active'] === 'true' && rows[0]?.props?.['aria-selected'] === 'true'
		&& ready?.props?.children?.[1]?.props?.children?.[0]?.props?.children === 'Tab',
		JSON.stringify(ready?.props?.children?.[1]?.props?.children?.map(child => child?.props?.children)))

	// Tab, which is the whole of the gesture — and the first thing checked is what
	// happens when another listener has already answered it, because the completion
	// takes the same key for the same reason one state earlier.
	const claimed = runtime.key('Tab', { target: editable, defaultPrevented: true })
	check('a Tab another listener has already answered is left to it',
		draw('', false).tree?.props?.['data-open'] === 'false', String(claimed.defaultPrevented))
	const opened = runtime.key('Tab', { target: editable })
	check('Tab is consumed, so the shell\'s focus gesture never sees it',
		opened.defaultPrevented === true && opened.stopped === true, `${opened.defaultPrevented} / ${opened.stopped}`)
	const shown = draw('', false).tree
	check('and the panel opens on the first of the three',
		shown?.props?.['data-open'] === 'true' && shown?.props?.children?.[0]?.props?.['aria-hidden'] === 'false',
		String(shown?.props?.['data-open']))

	runtime.key('ArrowDown', { target: editable })
	const moved = draw('', false).tree?.props?.children?.[0]?.props?.children?.[0]?.props?.children ?? []
	check('the arrow walks the three, and the walk wraps',
		moved[1]?.props?.['data-active'] === 'true' && moved[0]?.props?.['data-active'] === 'false',
		JSON.stringify(moved.map(row => row?.props?.['data-active'])))
	const digit = runtime.key('Digit3', { target: editable })
	check('a row\'s own digit takes it, through the shell\'s own insertion',
		digit.defaultPrevented === true && inserted.length === 1
		&& inserted[0].text === THREE[2].text && inserted[0].span?.draftRev === 3,
		JSON.stringify(inserted))
	check('and taking one puts the panel away',
		draw('', false).tree?.props?.['data-open'] === 'false')

	// The other control: three others, asked for by naming what was offered.
	runtime.key('Tab', { target: editable })
	const foot = draw('', false).tree?.props?.children?.[0]?.props?.children?.[1]
	foot?.props?.children?.[1]?.props?.onClick()
	await settle()
	check('asking again names the three already offered',
		asked.length === 3 && JSON.parse(String(asked[2].init.body)).avoid.join(' ') === THREE.map(one => one.text).join(' '),
		String(asked[2]?.init?.body))

	// A draft in the field is the completion's moment, and the tab goes with it.
	check('a draft typed in the field takes the tab away',
		draw('run the tests', false).tree === null)
	check('and a turn that is out takes it away too', draw('', true).tree === null)

	project({ nextEnabled: 0 })
	check('the switch off draws nothing over the same three',
		draw('', false).tree === null)
	const quiet = asked.length
	project({ nextEnabled: 1 })
	runtime.advance(4000)
	await settle()
	check('and the switch off asks the host nothing more', asked.length === quiet, `${asked.length} request(s)`)

	stop()
	// The stub keeps one hook table for every component it renders, so the seat's
	// state slots are the next occupant's unless they are dropped here.
	runtime.hooks.length = 0
}

/**
 * Drive the command line against the stub page.
 *
 * React is not rendered here either, but the seat's two effects are real, and so
 * are the key listener, the history and the request they start. The host half is
 * stubbed at `window.fetch` and the shell at `inputActions.setDraft`: what the
 * checks read back is what a marked line asks for, what the console draws for
 * it, and that neither Enter nor the card's own action button can hand the line
 * to the model. The knob, the session the console belongs to, and the removal of
 * every listener on unmount are driven the same way.
 * @param runtime - the stubbed DOM.
 * @param run - runs one installed effect the way cordis runs it.
 * @param installed - the effects `apply` registered.
 * @param seat - the occupant the bundle registers in the composer's overlay slot.
 * @param settings - the settings projection, so the knobs can be moved under it.
 */
async function checkCommand(runtime, run, installed, seat, settings) {
	const { projected, subscribers } = settings
	const document = runtime.document
	/** Let the answer's own promises run; nothing here waits on a real clock. */
	const settle = () => new Promise((resolve) => { setImmediate(resolve) })

	/** The composer's editable, with the DOM surface the mode actually reads. */
	const editable = runtime.node('div')
	editable.matches = (selector) => selector === '[data-composer-input]'
	editable.contains = (node) => node === editable
	editable.getBoundingClientRect = () => ({ left: 280, top: 40, right: 900, bottom: 76, width: 620, height: 36 })
	runtime.serve('[data-composer-input]', [editable])
	document.activeElement = editable

	/** The card the mode is marked on, and the one attribute it carries. */
	const card = runtime.node('div')
	runtime.serve('[data-composer-card]', [card])
	const marked = () => card.attributes['data-dsh-purifier-cmd'] !== undefined

	/** The caret the engine would report: a collapsed range at the end of the line. */
	const caretRect = { left: 320, top: 48, width: 0, height: 24, right: 320, bottom: 72 }
	runtime.window.getSelection = () => ({
		rangeCount: 1,
		getRangeAt: () => ({ collapsed: true, startContainer: editable, getBoundingClientRect: () => caretRect }),
	})
	// The hint is placed from the metrics the field reports, so the stub answers
	// the one question placement asks of the window as well as the field's own.
	const metrics = () => ({
		fontFamily: 'system-ui', fontSize: '14px', fontWeight: '400', fontStyle: 'normal',
		lineHeight: '24px', letterSpacing: 'normal', paddingLeft: '14px', paddingRight: '8px',
	})
	globalThis.getComputedStyle = metrics
	runtime.window.getComputedStyle = metrics

	const asked = []
	const answers = []
	/**
	 * A streamed answer the checks feed by hand: `push` delivers one chunk of the
	 * response body the way the network does — a line may arrive split across
	 * two — and `end` closes it. While `streams` holds one, the next request is
	 * answered with it, as NDJSON; otherwise the answer is the whole run as JSON,
	 * which is what a host half that predates the stream sends.
	 */
	const streams = []
	const streamOf = () => {
		const queue = []
		const waiting = []
		const deliver = (item) => { if (waiting.length > 0) waiting.shift()(item); else queue.push(item) }
		return {
			body: { getReader: () => ({ read: () => (queue.length > 0 ? Promise.resolve(queue.shift()) : new Promise((resolve) => { waiting.push(resolve) })) }) },
			push: (text) => deliver({ done: false, value: new TextEncoder().encode(text) }),
			end: () => deliver({ done: true, value: undefined }),
		}
	}
	runtime.window.fetch = (url, init) => {
		asked.push({ url, init })
		const stream = streams.shift()
		if (stream !== undefined) {
			return Promise.resolve({ ok: true, headers: { get: () => 'application/x-ndjson; charset=utf-8' }, body: stream.body })
		}
		const answer = answers.shift() ?? {
			ok: true, cwd: '/tmp/ws', exitCode: 0, durationMs: 12, stdout: 'ok\n', stderr: '', truncated: false,
		}
		return Promise.resolve({ ok: true, json: () => Promise.resolve(answer) })
	}
	const written = []
	const inputActions = { setDraft: (text) => { written.push(text) } }
	/** What the window is listening for before this feature installs anything. */
	const before = runtime.windowListeners()

	const stop = run(installed.find(entry => entry.label === 'purifier: command line'))

	/** One render pass: the occupant's hooks run in the order React runs them. */
	const render = (draft, phase = 'plain', sessionId = 'session-1') => {
		runtime.resetHooks()
		return seat({ useInput: (selector) => selector({ draft, phase }), inputActions, sessionId })
	}
	/** Schedule one draft the way a keystroke does: render, then follow. */
	const schedule = (draft, phase, sessionId) => {
		const tree = render(draft, phase, sessionId)
		runtime.effects.at(-1)()
		return tree
	}
	/** Move the knobs the way the Configure form moves them. */
	const project = (values) => {
		projected.value = { ...(projected.value ?? {}), ...values }
		for (const listener of subscribers) listener()
	}
	const hintOf = (tree) => tree?.props?.children?.[0]?.props?.children ?? null
	const panelOf = (tree) => tree?.props?.children?.[1]?.props?.children ?? null
	const stateOf = (panel) => panel?.props?.children?.[0]?.props?.children?.[1]?.props?.children ?? null
	const partOf = (panel, suffix) => (panel?.props?.children ?? [])
		.find(part => String(part?.props?.className ?? '').endsWith(suffix))?.props?.children ?? null
	/** One press on the card's own action button. */
	const press = () => {
		const event = {
			type: 'click',
			isTrusted: true,
			target: { closest: (selector) => (selector.includes('_primary') ? {} : null) },
			defaultPrevented: false,
			stopped: false,
			preventDefault() { this.defaultPrevented = true },
			stopPropagation() { this.stopped = true },
		}
		runtime.window.emit('click', event)
		return event
	}

	const first = render('hello there')
	check('the command layer renders one box in the composer card',
		String(first?.props?.className).endsWith('dsh-purifier-cmd-layer'), String(first?.props?.className))
	// The hint's own node, before the mount effect captures it: the stub's refs do
	// not survive a render pass, so this is where the box the script places is.
	const hintBox = first?.props?.children?.[0]?.props?.ref?.current ?? null
	check('the seat renders the box the hint is placed in', hintBox !== null)
	if (hintBox !== null) hintBox.offsetParent = { getBoundingClientRect: () => ({ left: 0, top: 0 }) }
	const unmount = runtime.effects.at(-2)()
	schedule('hello there')
	check('an ordinary draft is left to the shell: the card is not marked', marked() === false)
	check('and nothing is drawn after the caret', hintOf(render('hello there')) === '')

	// The mark is the mode: the line's own first character, and nothing else.
	schedule('!git status')
	check('a line whose first character is the mark marks the card', marked() === true)
	schedule('!')
	check('a bare mark says what the two keys do',
		hintOf(render('!')) === 'shell command · enter runs it · esc leaves', String(hintOf(render('!'))))
	check('the mark is read as the line\'s first character, wherever it was typed',
		(() => { schedule('git !status'); return marked() === false })())
	check('the hint is placed at the caret, in the field\'s own type',
		hintBox.style.left === '320px' && hintBox.style.top === '48px' && hintBox.style.maxWidth === '572px',
		`${hintBox.style.left} / ${hintBox.style.top} / ${hintBox.style.maxWidth}`)
	check('the hint is dress, and says so', render('!')?.props?.children?.[0]?.props?.['aria-hidden'] === 'true')

	// Enter runs the line: the request, the cleared composer, and the key taken
	// before the shell's own keymap can send what was written.
	schedule('!git status')
	const enter = runtime.key('Enter', { target: editable })
	check('Enter asks the host half to run the line',
		asked.length === 1 && asked[0].url === '/purifier/exec', `${asked.length} request(s) at ${asked[0]?.url}`)
	check('the request carries the Session and the command, without the mark, and asks for the output as it is written',
		asked[0]?.init?.body === JSON.stringify({ sessionId: 'session-1', command: 'git status', stream: true }), String(asked[0]?.init?.body))
	check('the draft is cleared the moment the command leaves', written.at(-1) === '', JSON.stringify(written))
	check('Enter is consumed, so the shell never sends the line',
		enter.defaultPrevented === true && enter.stopped === true, `${enter.defaultPrevented} / ${enter.stopped}`)
	check('the console opens on the run', stateOf(panelOf(render(''))) === 'running…', String(stateOf(panelOf(render('')))))
	// A run in flight has no close control: the panel is where its answer will be
	// read, and the deadline — not a click — is what ends the wait.
	const runningHead = panelOf(render(''))?.props?.children?.[0]?.props?.children ?? []
	check('and carries no close control until it settles',
		runningHead.filter(child => child !== null).length === 2,
		String(runningHead.map(child => child === null ? 'null' : child?.props?.className).join(', ')))

	await settle()
	const done = render('')
	check('the answer is drawn under the command',
		panelOf(done)?.props?.['data-state'] === 'done' && stateOf(panelOf(done)) === 'exit 0',
		`${panelOf(done)?.props?.['data-state']} / ${stateOf(panelOf(done))}`)
	check('what the command wrote is the console\'s output', partOf(panelOf(done), '-out') === 'ok\n', String(partOf(panelOf(done), '-out')))
	check('the console says where it ran and how long it took',
		String(partOf(panelOf(done), '-foot')).includes('/tmp/ws') && String(partOf(panelOf(done), '-foot')).includes('12ms'),
		String(partOf(panelOf(done), '-foot')))
	check('a command that worked is not marked as a failure', panelOf(done)?.props?.['data-exit'] === 'ok')

	// stderr is a second stream, not more of the first.
	answers.push({ ok: true, cwd: '/tmp/ws', exitCode: 1, durationMs: 30, stdout: 'partial\n', stderr: 'boom\n', truncated: true })
	schedule('!make')
	runtime.key('Enter', { target: editable })
	await settle()
	const failed = render('')
	check('a nonzero exit is drawn as the exit code it was',
		stateOf(panelOf(failed)) === 'exit 1' && panelOf(failed)?.props?.['data-exit'] === 'fail', String(stateOf(panelOf(failed))))
	check('stderr is kept apart from stdout',
		partOf(panelOf(failed), '-err') === 'boom\n' && partOf(panelOf(failed), '-out') === 'partial\n')
	check('a cut output says so in the console\'s foot', String(partOf(panelOf(failed), '-foot')).includes('output cut'))

	// The hand-over: a settled run, put into the draft as text the reader sends.
	/** One control in the console's head, by the class it is drawn with. */
	const controlOf = (panel, suffix) => (panel?.props?.children?.[0]?.props?.children ?? [])
		.find(child => String(child?.props?.className ?? '').endsWith(suffix)) ?? null
	check('a settled run offers to go into the draft', controlOf(panelOf(failed), '-hand')?.props?.children === 'to draft',
		String(controlOf(panelOf(failed), '-hand')?.props?.children))
	schedule('what went wrong here?')
	const handWrites = written.length
	const runsBefore = asked.length
	controlOf(panelOf(render('what went wrong here?')), '-hand')?.props?.onMouseDown?.({ preventDefault() {} })
	check('the run lands after the reader\'s own words, both streams fenced apart and the ending named',
		written.length === handWrites + 1 && written.at(-1) === 'what went wrong here?\n\nOutput of `make` (exit 1, in /tmp/ws, output cut):\n```text\npartial\n```\nstderr:\n```text\nboom\n```\n\n',
		JSON.stringify(written.at(-1)))
	check('and nothing is sent: the draft is the reader\'s to send', asked.length === runsBefore, `${asked.length - runsBefore} request(s)`)
	check('the console makes way once its run is in the draft', panelOf(render('')) === null)

	answers.push({ ok: true, cwd: '', exitCode: 0, durationMs: 5, stdout: 'a ``` fence\n', stderr: '', truncated: false })
	schedule('!cat notes.md')
	runtime.key('Enter', { target: editable })
	await settle()
	schedule('!half-typed')
	controlOf(panelOf(render('!half-typed')), '-hand')?.props?.onMouseDown?.({ preventDefault() {} })
	check('a fence is longer than any run of backticks the output carries',
		written.at(-1) === 'Output of `cat notes.md` (exit 0):\n````text\na ``` fence\n````\n\n', JSON.stringify(written.at(-1)))
	runtime.key('ArrowUp', { target: editable })
	check('a command line still being written gives way, and is kept in the history', written.at(-1) === '!half-typed', JSON.stringify(written.at(-1)))
	schedule('')

	// The stream: what the command writes is drawn while it runs.
	const live = streamOf()
	streams.push(live)
	schedule('!npm test')
	runtime.key('Enter', { target: editable })
	await settle()
	live.push('{"type":"output","stdout":"one\\n","stderr":""}\n{"type":"out')
	await settle()
	const streaming = render('')
	check('output the command has written is drawn while it still runs',
		stateOf(panelOf(streaming)) === 'running…' && partOf(panelOf(streaming), '-out') === 'one\n',
		`${stateOf(panelOf(streaming))} / ${JSON.stringify(partOf(panelOf(streaming), '-out'))}`)
	check('and a running run offers nothing to hand over yet', controlOf(panelOf(streaming), '-hand') === null)
	live.push('put","stdout":"two\\n","stderr":"warn\\n"}\n')
	await settle()
	check('a line that arrived in two pieces is read as one',
		partOf(panelOf(render('')), '-out') === 'one\ntwo\n' && partOf(panelOf(render('')), '-err') === 'warn\n',
		`${JSON.stringify(partOf(panelOf(render('')), '-out'))} / ${JSON.stringify(partOf(panelOf(render('')), '-err'))}`)
	live.push('not json\n{"type":"result","ok":true,"cwd":"/tmp/ws","exitCode":0,"durationMs":40,"stdout":"one\\ntwo\\n","stderr":"warn\\n","truncated":false}\n')
	live.end()
	await settle()
	await settle()
	const streamed = render('')
	check('the last line settles the run, and a line that does not parse is skipped',
		stateOf(panelOf(streamed)) === 'exit 0' && partOf(panelOf(streamed), '-out') === 'one\ntwo\n' && String(partOf(panelOf(streamed), '-foot')).includes('40ms'),
		`${stateOf(panelOf(streamed))} / ${String(partOf(panelOf(streamed), '-foot'))}`)

	const cut = streamOf()
	streams.push(cut)
	schedule('!sleep 5')
	runtime.key('Enter', { target: editable })
	await settle()
	cut.push('{"type":"output","stdout":"before\\n","stderr":""}\n')
	cut.end()
	await settle()
	await settle()
	check('a stream that ends without its answer says the host half did not answer',
		String(partOf(panelOf(render('')), '-note')) === 'The host half did not answer.' && controlOf(panelOf(render('')), '-hand') === null,
		String(partOf(panelOf(render('')), '-note')))

	// A refusal from the host half is a sentence, not a status.
	answers.push({ ok: false, reason: 'unavailable' })
	schedule('!ls')
	runtime.key('Enter', { target: editable })
	await settle()
	const refused = render('')
	check('a host half with no executor says so where the output would be',
		String(partOf(panelOf(refused), '-note')).includes('no shell executor'), String(partOf(panelOf(refused), '-note')))
	check('a refusal never ran, so it offers nothing to hand over', controlOf(panelOf(refused), '-hand') === null)

	// A bare mark is refused here, and the line stays to be corrected.
	const runs = asked.length
	schedule('!')
	const writes = written.length
	const bare = runtime.key('Enter', { target: editable })
	check('a line with nothing after the mark is refused rather than run',
		asked.length === runs && bare.defaultPrevented === true, `${asked.length - runs} request(s)`)
	check('and the console says what to type',
		String(partOf(panelOf(render('!')), '-note')).startsWith('Type a command after the !'),
		String(partOf(panelOf(render('!')), '-note')))
	check('the refused line is left in the composer', written.length === writes, JSON.stringify(written.slice(-2)))

	// The history: the lines that were run come back with their mark, and walking
	// past the end puts back the line being typed.
	schedule('!')
	runtime.key('ArrowUp', { target: editable })
	check('the up arrow walks back to the last line that was run',
		written.at(-1) === '!ls', JSON.stringify(written.slice(-3)))
	runtime.key('ArrowDown', { target: editable })
	check('and walking past the end puts back the line being typed', written.at(-1) === '!', JSON.stringify(written.slice(-2)))
	// A command written across lines is a script: its arrows belong to the caret.
	schedule('!one\ntwo')
	const spreadKey = runtime.key('ArrowUp', { target: editable })
	check('a command that spans lines keeps its arrows', spreadKey.defaultPrevented === false)

	// Escape leaves the line and still reaches the shell, which is what keeps the
	// two-press stop working.
	schedule('!git diff')
	const escape = runtime.key('Escape', { target: editable })
	check('Escape clears the line', written.at(-1) === '', JSON.stringify(written.slice(-2)))
	check('and is left to the shell', escape.defaultPrevented === false && escape.stopped !== true)

	// The card's own action button: a command line is never a prompt, so the
	// press runs it instead of sending it.
	schedule('!ls -la')
	const runs2 = asked.length
	const click = press()
	check('the card\'s action button runs the line instead of sending it',
		asked.length === runs2 + 1 && click.defaultPrevented === true && click.stopped === true,
		`${asked.length - runs2} request(s)`)
	await settle()

	// An ordinary draft is the shell's again, button and all.
	schedule('hello there')
	const runs3 = asked.length
	const plainClick = press()
	check('an ordinary draft leaves the button to the shell',
		asked.length === runs3 && plainClick.defaultPrevented === false)

	// The console belongs to the Session the line was run in.
	check('the console is drawn in the Session that ran the command', panelOf(render('', 'plain', 'session-1')) !== null)
	schedule('', 'plain', 'session-2')
	check('and not in another one', panelOf(render('', 'plain', 'session-2')) === null)

	// The knob takes the whole mode away, keys and mark together.
	project({ cmdEnabled: 0 })
	const off = schedule('!ls')
	check('the switch takes the mark off the card', marked() === false, String(marked()))
	check('and the hint with it', hintOf(off) === '')
	const offKey = runtime.key('Enter', { target: editable })
	check('Enter is the shell\'s again', offKey.defaultPrevented === false && asked.length === runs3)
	project({ cmdEnabled: 1 })
	check('and the mode comes back with the knob', schedule('!ls') !== null && marked() === true)

	// Dismissing the console, and the disposal that puts everything back.
	schedule('')
	const dismissable = panelOf(render(''))
	const close = (dismissable?.props?.children?.[0]?.props?.children ?? []).find(child => String(child?.props?.className ?? '').endsWith('-close'))
	close?.props?.onMouseDown?.({ preventDefault() {} })
	check('the console closes on its own control', close !== undefined && panelOf(render('')) === null)
	unmount()
	// The seat is gone, so the line is too: a composer that stands without one —
	// the hero state, or a Session change mid-frame — is the shell's whole.
	const orphan = runtime.key('Enter', { target: editable })
	check('a composer with no seat of its own keeps its Enter',
		orphan.defaultPrevented === false && asked.length === runs3, `${orphan.defaultPrevented} / ${asked.length}`)
	stop()
	const after = runtime.windowListeners()
	check('disposing releases the keys and the press it installed',
		(after.keydown ?? 0) === (before.keydown ?? 0) && (after.click ?? 0) === 0 && (after.mousedown ?? 0) === 0,
		JSON.stringify(after))
	check('and takes the mark off the card', marked() === false)
	runtime.hooks.length = 0
}

/**
 * The approval note: the approval card's detail cell, taken above the shell's
 * bare command, drawing the same command and one sentence under it.
 *
 * The conversation is stubbed at the chat selector hook the cell is handed, the
 * host half at `window.fetch`: what the checks read back is which call the cell
 * reads, what it asks for and in which language, what it draws while it waits
 * and once it is told, that it asks once per command, and that every way of not
 * being told leaves the command standing alone.
 * @param runtime - the stubbed React.
 * @param claim - the cell's slot claim.
 * @param deps - the knob projection and the locale face.
 */
async function checkApprovalNote(runtime, claim, deps) {
	const { projected, subscribers, locale } = deps
	const settle = () => new Promise((resolve) => { setImmediate(resolve) })
	check('the note takes the approval card\'s detail cell, above the shell\'s own command',
		claim?.registration?.options?.name === 'conversation.approval.detail' && claim.registration.options.priority === -1,
		JSON.stringify(claim?.registration?.options))
	const cell = claim?.registration?.occupant
	if (typeof cell !== 'function') return
	const asked = []
	let answer = { explanation: 'Deletes every untracked file, ignored ones too; this cannot be undone.', reason: 'ok' }
	runtime.window.fetch = (url, init) => {
		asked.push({ url, body: JSON.parse(init.body), signal: init.signal })
		const sent = answer
		return Promise.resolve({ ok: true, json: () => Promise.resolve(sent) })
	}
	/** One conversation holding one started tool call, the way the chat snapshot carries it. */
	const chatOf = (callId, args, name = 'bash', phase = 'start') => {
		const nodes = new Map([
			['m1', { kind: 'assistant-step', data: {} }],
			['t1', { kind: 'tool-call', data: { root: { callId, name, phase, argsRaw: JSON.stringify(args) } } }],
		])
		return (selector) => selector({ nodes })
	}
	const render = (props) => {
		runtime.resetHooks()
		return cell(props)
	}
	const parts = (tree) => (tree?.props?.children ?? []).filter(child => child !== null)
	const lineOf = (tree) => parts(tree).find(child => String(child?.props?.className).endsWith('-note')) ?? null
	runtime.hooks.length = 0

	const props = { callId: 'call-1', useChat: chatOf('call-1', { command: 'git clean -fdx' }) }
	const first = render(props)
	check('the cell draws the command the approval\'s call carries, as the shell does',
		parts(first)[0]?.props?.children === 'git clean -fdx' && lineOf(first) === null, JSON.stringify(parts(first).map(child => child?.props?.children)))
	const stop = runtime.effects.at(-1)()
	check('the note is asked for once, with the tool, the command and the reader\'s language',
		asked.length === 1 && asked[0].url === '/purifier/explain' && JSON.stringify(asked[0].body) === JSON.stringify({ tool: 'bash', command: 'git clean -fdx', language: 'en' }),
		JSON.stringify(asked.map(entry => entry.body)))
	const waiting = render(props)
	check('while the model is asked, the line says so', lineOf(waiting)?.props?.children === 'Explaining this command…' && lineOf(waiting)?.props?.['data-state'] === 'asking',
		JSON.stringify(lineOf(waiting)?.props))
	await settle()
	const told = render(props)
	check('the sentence lands under the command', lineOf(told)?.props?.children === answer.explanation && lineOf(told)?.props?.['data-state'] === 'done',
		JSON.stringify(lineOf(told)?.props))
	stop?.()
	runtime.hooks.length = 0
	render(props)
	runtime.effects.at(-1)()
	check('a card that comes back for the same command is not asked about it again', asked.length === 1 && lineOf(render(props))?.props?.children === answer.explanation, `${asked.length} request(s)`)

	runtime.hooks.length = 0
	const none = render({ callId: 'call-2', useChat: chatOf('call-2', { file_path: '/tmp/x', content: 'y' }, 'write') })
	check('a call that carries no command draws nothing, as the shell\'s cell does', none === null, JSON.stringify(none))
	const other = render({ callId: 'call-9', useChat: chatOf('call-1', { command: 'ls' }) })
	check('a call the approval does not name is not read', other === null, JSON.stringify(other))
	const prepared = render({ callId: 'call-3', useChat: chatOf('call-3', { command: 'ls' }, 'bash', 'preparing') })
	check('a call still being prepared is not read, the shell\'s own rule', prepared === null, JSON.stringify(prepared))

	runtime.hooks.length = 0
	answer = { explanation: '', reason: 'error' }
	const failing = { callId: 'call-4', useChat: chatOf('call-4', { command: 'make deploy' }) }
	render(failing)
	runtime.effects.at(-1)()
	await settle()
	const bare = render(failing)
	check('a note that did not come leaves the command standing alone', parts(bare).length === 1 && parts(bare)[0]?.props?.children === 'make deploy', JSON.stringify(parts(bare).map(child => child?.props?.children)))

	runtime.hooks.length = 0
	answer = { explanation: 'too late', reason: 'ok' }
	const leaving = { callId: 'call-5', useChat: chatOf('call-5', { command: 'sleep 1' }) }
	render(leaving)
	const leave = runtime.effects.at(-1)()
	leave?.()
	check('a card that goes away stops waiting for its note', asked.at(-1)?.signal?.aborted === true)
	await settle()
	check('and an answer that arrives after it is not drawn', lineOf(render(leaving))?.props?.children !== 'too late', JSON.stringify(lineOf(render(leaving))?.props?.children))

	locale.set('zh')
	runtime.hooks.length = 0
	answer = { explanation: '删除所有未跟踪的文件，无法恢复。', reason: 'ok' }
	const zh = { callId: 'call-6', useChat: chatOf('call-6', { command: 'git clean -fdx' }) }
	render(zh)
	runtime.effects.at(-1)()
	check('a reader in Chinese is asked about in Chinese, and told so while waiting',
		asked.at(-1)?.body.language === 'zh' && lineOf(render(zh))?.props?.children === '正在说明这条命令…', `${asked.at(-1)?.body.language} / ${lineOf(render(zh))?.props?.children}`)
	await settle()
	locale.set('en')

	const project = (values) => {
		projected.value = { ...(projected.value ?? {}), ...values }
		for (const listener of [...subscribers]) listener()
	}
	project({ explainEnabled: 0 })
	runtime.hooks.length = 0
	const before = asked.length
	const off = { callId: 'call-7', useChat: chatOf('call-7', { command: 'rm -rf dist' }) }
	render(off)
	runtime.effects.at(-1)()
	const plain = render(off)
	check('the switch off sends nothing, and the cell is the command alone',
		asked.length === before && parts(plain).length === 1 && parts(plain)[0]?.props?.children === 'rm -rf dist', `${asked.length - before} request(s)`)
	project({ explainEnabled: 1 })
	runtime.hooks.length = 0
}

/**
 * The core board: the seat in the session head, the reads it makes, and the
 * board it draws.
 *
 * The host half is stubbed at `window.fetch` with one posted plan per Session,
 * and the Session list at the source the running groups read: what the checks
 * read back is when the board asks — once on mount, again whenever its Session
 * starts or stops running, and on a timer only while something is still going —
 * and what it draws for a plan in each phase.
 * @param runtime - the stubbed React and DOM.
 * @param claim - the board's slot claim.
 * @param deps - the effect runner, the services' stores and the knob projection.
 */
async function checkCoreBoard(runtime, claim, deps) {
	const { run, serve, installed, sources, projected, subscribers } = deps
	const settle = () => new Promise((resolve) => { setImmediate(resolve) })
	check('the core board seats itself in the session head\'s action row, after the shell\'s jobs list',
		claim?.registration?.options?.name === 'conversation.session.header.actions' && claim.registration.options.order === 30,
		JSON.stringify(claim?.registration?.options))
	const seat = claim?.registration?.occupant
	const effect = installed.find(entry => entry.label === 'purifier: core board')
	if (typeof seat !== 'function' || effect === undefined) return

	/** One posted plan per Session; what each read asked for. */
	const boards = new Map()
	const reads = []
	let answerOk = true
	runtime.window.fetch = (url, init) => {
		const body = JSON.parse(init.body)
		reads.push({ url, session: body.session })
		const board = boards.get(body.session) ?? null
		return Promise.resolve({ ok: true, json: () => Promise.resolve(answerOk ? { ok: true, board } : { ok: false, reason: 'off' }) })
	}
	const listOf = (running) => {
		sources.sessions.snapshot = { ids: ['session-1'], byId: { 'session-1': { id: 'session-1', displayTitle: 'Plan the work', running } }, projectionsBySession: {} }
		for (const listener of [...sources.sessions.listeners]) listener()
	}
	const plan = (phase, states, extra = {}) => ({
		objective: 'count the files',
		mode: 'terran',
		phase,
		criteria: [],
		nodes: [
			{ id: 'lib', goal: 'count lib', dependsOn: [], wave: 0, state: states[0], attempts: 1, summary: states[0] === 'success' ? '41 files' : '' },
			{ id: 'test', goal: 'count test', dependsOn: [], wave: 0, state: states[1], attempts: 2, summary: '' },
			{ id: 'total', goal: 'add them up', dependsOn: ['lib', 'test'], wave: 1, state: states[2], attempts: 0, summary: '' },
		],
		...extra,
	})
	listOf(false)
	runtime.hooks.length = 0
	const stop = run(effect)
	serve()

	const render = () => {
		runtime.resetHooks()
		return seat({ sessionId: 'session-1' })
	}
	const first = render()
	check('a Session with no plan draws nothing in the head', first === null, String(first))
	const mount = runtime.effects.at(-2)
	const unmount = mount()
	runtime.effects.at(-1)()
	await settle()
	check('the board is read once when it mounts, for its own Session', reads.length === 1 && reads[0].url === '/purifier/core' && reads[0].session === 'session-1', JSON.stringify(reads))
	runtime.advance(5000)
	await settle()
	check('an idle Session with no plan is not read again', reads.length === 1, `${reads.length} read(s)`)

	boards.set('session-1', plan('running', ['success', 'running', 'pending']))
	listOf(true)
	await settle()
	check('a Session that starts running wakes its board', reads.length === 2, `${reads.length} read(s)`)
	const live = render()
	const trigger = live?.props?.children?.[0]
	const parts = trigger?.props?.children ?? []
	check('a running plan draws a trigger saying how far it has got',
		live?.props?.['data-phase'] === 'running' && parts[1]?.props?.children === 'core' && parts[2]?.props?.children === '1/3' && trigger?.props?.title === 'count the files',
		JSON.stringify({ phase: live?.props?.['data-phase'], label: parts[1]?.props?.children, count: parts[2]?.props?.children }))
	runtime.advance(1500)
	await settle()
	check('while it runs, the board is read again on the poll', reads.length === 3, `${reads.length} read(s)`)

	trigger?.props?.onClick?.()
	const opened = render()
	const menu = opened?.props?.children?.[1]
	const rows = menu?.props?.children?.[2]?.props?.children ?? []
	const rowText = (row) => {
		const main = row?.props?.children?.[1]?.props?.children ?? []
		const primary = main[0]?.props?.children ?? []
		return { state: row?.props?.['data-state'], id: primary[0]?.props?.children, attempts: primary[2]?.props?.children ?? null, summary: main[1]?.props?.children, after: main[2]?.props?.children ?? null }
	}
	check('opening it draws one row per node, in the plan\'s order',
		opened?.props?.children?.[0]?.props?.['aria-expanded'] === 'true' && rows.length === 3 && rows.map(row => rowText(row).id).join(',') === 'lib,test,total',
		JSON.stringify(rows.map(rowText)))
	check('a row says what the node found once it has, and what it is for until then',
		rowText(rows[0]).summary === '41 files' && rowText(rows[2]).summary === 'add them up', JSON.stringify(rows.map(rowText)))
	check('a repaired node shows its attempts, and a dependent what it waits on',
		rowText(rows[1]).attempts === '×2' && rowText(rows[0]).attempts === null && rowText(rows[2]).after === 'after lib, test', JSON.stringify(rows.map(rowText)))
	check('the head names the mode and where the run is',
		menu?.props?.children?.[0]?.props?.children?.[0]?.props?.children === 'terran' && menu?.props?.children?.[0]?.props?.children?.[1]?.props?.children === 'running…',
		JSON.stringify(menu?.props?.children?.[0]?.props?.children?.map(child => child?.props?.children)))
	const openEffect = runtime.effects.at(-1)
	const closeWatch = openEffect()
	const escape = runtime.key('Escape')
	check('Escape closes an open board, and is taken while it does', escape.defaultPrevented === true && render()?.props?.children?.[1] === null)
	closeWatch?.()

	boards.set('session-1', plan('settled', ['success', 'success', 'success'], { verdict: { verdict: 'reject', reasons: ['no numbers'], missing: ['the counts'] } }))
	listOf(false)
	await settle()
	const settled = render()
	check('the end of the run is read when the Session stops running', reads.length === 4 && settled?.props?.['data-phase'] === 'settled', `${reads.length} read(s) / ${settled?.props?.['data-phase']}`)
	settled?.props?.children?.[0]?.props?.onClick?.()
	const verdictMenu = render()?.props?.children?.[1]
	const verdict = verdictMenu?.props?.children?.[3]
	check('a settled plan says what the verifier decided, and why',
		verdict?.props?.['data-verdict'] === 'reject' && verdict?.props?.children?.[0]?.props?.children === 'verifier: reject'
			&& verdict?.props?.children?.[1]?.props?.children === 'no numbers' && verdict?.props?.children?.[2]?.props?.children === 'missing: the counts',
		JSON.stringify(verdict?.props?.children?.map(child => child?.props?.children)))
	check('and the head says it was rejected', verdictMenu?.props?.children?.[0]?.props?.children?.[1]?.props?.children === 'rejected')
	runtime.advance(5000)
	await settle()
	check('a settled plan in an idle Session is not polled', reads.length === 4, `${reads.length} read(s)`)

	const project = (values) => {
		projected.value = { ...(projected.value ?? {}), ...values }
		for (const listener of [...subscribers]) listener()
	}
	project({ coreBoardEnabled: 0 })
	await settle()
	check('the switch off takes the board away without asking the host', render() === null && reads.length === 4, `${reads.length} read(s)`)
	project({ coreBoardEnabled: 1 })
	await settle()
	check('and the switch on reads it again', reads.length === 5 && render() !== null, `${reads.length} read(s)`)

	answerOk = false
	listOf(true)
	await settle()
	check('a host half that refuses is a board that is not drawn', render() === null, String(render()))
	answerOk = true
	listOf(false)
	await settle()

	unmount()
	const before = reads.length
	listOf(true)
	runtime.advance(5000)
	await settle()
	check('an unmounted board asks nothing more', reads.length === before, `${reads.length - before} read(s)`)
	stop()
	runtime.hooks.length = 0
}

/**
 * The side conversation, driven through everything it contributes: the row the
 * shell's slash menu lists, the trigger source that carries the argument form,
 * the resource address the child Session is read through, the right column's
 * page type and its two seats, the fork and the question those run, and the line
 * the dock draws when a side conversation did not happen.
 *
 * The refusals worth driving are the ordinary ones. A conversation with no
 * completed turn has nothing to cut at, a side conversation already standing in
 * the column is revealed where it is rather than cut twice, the switch takes the
 * whole feature away, and a page that never saw its tab close does not refuse
 * the next one on the strength of a record nothing is showing.
 * @param runtime - the stubbed React and DOM.
 * @param effect - the builder the feature installed under.
 * @param occupant - the seat the bundle registers in the composer dock.
 * @param deps - the stubs every step is read back from.
 */
async function checkSide(runtime, effect, occupant, deps) {
	const { run, serve, installed, waits, claimed, commands, triggers, archived, forks, asks, nextFork,
		sideResources, sideTypes, panes, sideOpen, sideHandlers, retained, projected, subscribers } = deps
	const document = runtime.document
	/** Let the promises the feature chains run; nothing here waits on a clock. */
	const settle = () => new Promise((resolve) => { setImmediate(resolve) })
	/** Move one knob the way the Configure form does. */
	const project = (values) => {
		projected.value = { ...(projected.value ?? {}), ...values }
		for (const listener of [...subscribers]) listener()
	}
	/** The declarations the route received, in order. */
	const declared = []
	runtime.window.fetch = (url, init) => {
		declared.push({ url, body: JSON.parse(init.body) })
		return Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true, action: 'open' }) })
	}
	/** One render pass over the seat, hooks reset the way React starts one. */
	const render = (sessionId) => {
		runtime.resetHooks()
		return occupant({ sessionId })
	}
	/** The seat as the dock would show it: mount, run the effect that fills the
	 * line, then read back what the state became. */
	const seatLine = (sessionId) => {
		render(sessionId)
		runtime.effects.at(-1)()
		return render(sessionId)
	}
	/** What the line says in one Session's dock, or null when it says nothing. */
	const lineText = (sessionId) => seatLine(sessionId)?.props?.children?.props?.children ?? null

	// The services this feature is built from belong to peer plugins, so it waits
	// for them; this is that arrival, the same way the checks serve the provider
	// above. What it registers on those services is installed by the arrival, and
	// the stub records effects rather than running them, so `serve` runs them.
	const installedAt = installed.length
	const stop = effect()
	/** Whether the column was waited for as one arrival: the pane stands on all
	 * five faces or on none, so the inject names them together. Read before
	 * `serve`, which is what consumes the waits. */
	const paneWaited = waits.some(wait => wait.deps.join(',') === 'slots,resources,sessions,sidebarRightTabs,sidebarRight')
	serve()
	/** The effects this feature registered on the services it waited for. */
	const inner = installed.slice(installedAt)
	check('the pane waits for the whole column as one arrival — its slots, its resource model, its tab types and its navigation',
		paneWaited, JSON.stringify(waits.map(wait => wait.deps)))
	check('the slash menu gains one client-owned row named side',
		commands.length === 1 && commands[0].name === 'side' && commands[0].ui?.kind === 'action'
		&& commands[0].label() === 'Side conversation',
		JSON.stringify(commands.map(command => command.name)))
	check('the row is offered only where a side conversation may start',
		commands[0].available({ sessionId: 'session-main' }) === true && commands[0].available({}) === false,
		String(commands[0].available({})))
	check('the argument form is a source of the bundle\'s own, on the shell\'s own trigger',
		triggers.length === 1 && triggers[0].trigger === '/' && triggers[0].name === 'purifier-side'
		&& triggers[0].showGroupTitle === false,
		JSON.stringify(triggers.map(source => source.name)))
	// The pipeline chains `.then` on whatever `candidates` answers, and it asks
	// the roster in order: an answer that is not a promise throws inside the menu
	// open, before any later source is asked, and leaves every group — the
	// shell's own commands, context and skills included — a skeleton row.
	const silent = triggers[0].candidates(
		{ sessionId: 'session-main' },
		{ query: '', quoted: false, position: 'leading', drilled: false, signal: new AbortController().signal },
	)
	check('the silent source answers with a promise, so the sources behind it are still asked',
		typeof silent?.then === 'function' && (await silent).length === 0,
		`${Object.prototype.toString.call(silent)} · ${JSON.stringify(await silent)}`)
	check('the line parks in the bundle\'s own corner box until a dock holds it',
		document.body.children.some(node => String(node.className).endsWith('dsh-purifier-side-fallback')),
		document.body.children.map(node => String(node.className)).join(', '))

	// What the column was handed: one protocol to read a side conversation
	// through, one page type to dispatch it with, and the two seats the pane's
	// body needs — the tab body itself, which declares the conversation seat it
	// hosts, and the seat under the provider, which is where the framework hands
	// the *child's* standard props and the shell's own conversation is assembled.
	check('the column gains one resource protocol for the side conversation',
		sideResources.length === 1 && sideResources[0].protocol === 'purifierside',
		JSON.stringify(sideResources.map(provider => provider.protocol)))
	const type = sideTypes[0]
	check('and one page type, claimed by that protocol and titled after the thread it was cut from',
		sideTypes.length === 1 && type?.id === 'dsh-purifier/side' && type?.kind === 'purifier-side'
		&& type.patterns?.length === 1 && type.patterns[0] === 'dsh-resource://purifierside/session/**'
		&& type.canOpen('dsh-resource://purifierside/session/side-9?parent=session-main') === true
		&& type.canOpen('dsh-resource://purifierside/nothing') === false
		&& type.canOpen('dsh-resource://file/session/main/a.txt') === false
		&& type.title('dsh-resource://purifierside/session/side-9?parent=session-main') === 'Side from the main thread'
		&& type.title('dsh-resource://purifierside/session/side-9') === 'Side conversation',
		JSON.stringify({ id: type?.id, kind: type?.kind, patterns: type?.patterns, canOpen: type?.canOpen('dsh-resource://purifierside/session/side-9') }))
	const bodyClaim = claimed.find(claim => claim.registration?.options?.key === 'dsh-purifier/side')
	check('the pane\'s body is dispatched by that type, and declares the conversation seat under it',
		bodyClaim?.key === 'sidebar.right.pane.tab' && typeof bodyClaim?.registration?.occupant === 'function'
		&& bodyClaim?.registration?.options?.children?.['purifier.side.conversation']?.kind === 'single'
		&& bodyClaim?.registration?.options?.children?.['purifier.side.conversation']?.scope === 'session',
		JSON.stringify(bodyClaim?.registration?.options))
	const panelClaim = claimed.find(claim => claim.key === 'purifier.side.conversation')
	check('and the seat itself is claimed, which is where the child Session\'s props arrive',
		panelClaim?.registration?.options?.name === 'purifier.side.conversation'
		&& typeof panelClaim?.registration?.occupant === 'function',
		JSON.stringify(panelClaim?.registration?.options))
	check('a tab of that kind being closed is answered for, which is how the fork is put away',
		typeof sideHandlers.get('purifier-side') === 'function', String(typeof sideHandlers.get('purifier-side')))

	// The protocol, driven the way the pane drives it: an address in, the child
	// Session's reference out, and the reference let go when the last reader goes.
	// The Session is a borrow from beginning to end — nothing here closes one.
	const provider = sideResources[0]
	const reader = new AbortController()
	const frames = provider.open('dsh-resource://purifierside/session/side-9?parent=session-main', { signal: reader.signal })
	const first = await frames.next()
	check('an address resolves to the child Session, retained the way the column\'s own chat retains one',
		first.done !== true && first.value?.ok === true && first.value.value?.parent === 'session-main'
		&& first.value.value?.reference === retained.at(-1)
		&& retained.at(-1)?.sessionId === 'side-9' && retained.at(-1)?.options?.source === 'purifierSide'
		&& retained.at(-1)?.options?.signal === reader.signal,
		JSON.stringify({ retained: retained.at(-1)?.sessionId, parent: first.value?.value?.parent }))
	reader.abort()
	const ended = await frames.next()
	check('and letting the last reader go releases the reference, never the Session',
		ended.done === true && retained.at(-1)?.releases === 1,
		JSON.stringify({ ended, releases: retained.at(-1)?.releases }))
	let refusedAddress = null
	try {
		await provider.open('dsh-resource://purifierside/nothing', { signal: new AbortController().signal }).next()
	} catch (error) {
		refusedAddress = error
	}
	check('an address that is not a side conversation is refused where it is read',
		String(refusedAddress).includes('not a side conversation'), String(refusedAddress))

	const session = { sessionId: 'session-main' }
	check('/sidebar is not /side, and a bare /side keeps the argument hint',
		triggers[0].matchEnter(session, '/sidebar anything', undefined, { attachments: 0 }) === undefined
		&& triggers[0].matchSpace(session, '/sidebar') === undefined
		&& triggers[0].matchSpace(session, '/side')?.claim?.token === '/side '
		&& triggers[0].matchSpace(session, '/side')?.claim?.hint === '[question]',
		JSON.stringify(triggers[0].matchSpace(session, '/side')))
	const argued = triggers[0].matchEnter(session, '/side what changed?', undefined, { attachments: 0 })?.claim
	check('an argued /side line claims the token rather than becoming a prompt',
		argued?.name === 'side' && argued?.token === '/side ', JSON.stringify(argued))

	nextFork.error = Object.assign(new Error('session fork failed: session/fork-unavailable: no completed turn'), {
		rpcError: { code: 'session/fork-unavailable' },
	})
	const refused = await argued.submit('what changed?')
	check('a conversation with no completed turn says what to do about it',
		refused?.kind === 'error' && String(refused.text).includes('no completed turn'), JSON.stringify(refused))
	nextFork.error = null

	const settled = await argued.submit('what changed?')
	await settle()
	check('the fork is cut from the Session on screen, at its last completed turn',
		forks.length === 2 && forks[1].sessionId === 'session-main' && forks[1].increaseTitle === false,
		JSON.stringify(forks[1]))
	check('the child is declared to the host half before anything is opened for it',
		declared.length === 1 && declared[0].url === '/purifier/side' && declared[0].body.action === 'open'
		&& declared[0].body.session === 'session-side-2' && declared[0].body.parent === 'session-main',
		JSON.stringify(declared[0]))
	check('the side conversation is opened in the column, at its own address, in a pane of its own',
		panes.length === 1
		&& panes[0].address === 'dsh-resource://purifierside/session/session-side-2?parent=session-main'
		&& panes[0].options?.kind === 'purifier-side' && panes[0].options?.preferNewPane === true,
		JSON.stringify(panes))
	check('the inline question is queued into the side Session',
		asks.at(-1)?.sessionId === 'session-side-2' && asks.at(-1)?.content?.[0]?.text === 'what changed?'
		&& asks.at(-1)?.mode === 'queue',
		JSON.stringify(asks.at(-1)))
	check('the claim settles as a success, so the composer clears the line',
		settled?.kind === 'success', JSON.stringify(settled))

	// The column is the authority on what is open, not this half's memory: a tab
	// already standing there is revealed where it is rather than cut a second
	// time, and the row stays offered — the refusal is what tells the reader why
	// nothing new was cut.
	sideOpen.push({
		sessionId: 'session-main',
		tabId: 'tab-side',
		kind: 'purifier-side',
		contentId: 'dsh-resource://purifierside/session/session-side-2?parent=session-main',
	})
	commands[0].ui.run(session)
	await settle()
	check('a side conversation already standing in the column is revealed, not cut again',
		forks.length === 2 && panes.length === 2 && panes[1].address === panes[0].address
		&& panes[1].options?.kind === 'purifier-side',
		JSON.stringify({ forks: forks.length, panes: panes.map(pane => pane.address) }))
	check('and the refusal is said on the line of the Session that asked for it',
		String(lineText('session-main')).includes('already open'), JSON.stringify(lineText('session-main')))
	check('nothing is said in another Session\'s dock', lineText('session-other') === null, JSON.stringify(lineText('session-other')))
	const line = seatLine('session-main')
	check('the line is a sentence, never a gesture: the pane is where a side conversation is closed',
		line?.props?.onMouseDown === undefined && line?.props?.['data-return'] === undefined
		&& typeof line?.props?.children?.props?.children === 'string',
		JSON.stringify(Object.keys(line?.props ?? {})))
	check('the row is still offered while one stands, because the reveal is the answer',
		commands[0].available(session) === true, String(commands[0].available(session)))

	// A page that never saw its tab close — another window's column, a layout this
	// half did not mint — does not refuse the next one on the strength of a record
	// nothing is showing: the column says nothing is open, and the next /side cuts.
	sideOpen.length = 0
	commands[0].ui.run(session)
	await settle()
	check('a record with no tab behind it does not refuse the next side conversation',
		forks.length === 3 && panes.length === 3, `${forks.length} fork(s), ${panes.length} pane(s)`)

	// Closing the pane's tab is what puts the fork away: the declaration is
	// retracted, and the Session archived with its running work stopped. A fork is
	// durable, so the archive is the closest thing this shell has to discarding one.
	const handler = sideHandlers.get('purifier-side')
	handler?.('session-main', { contentId: 'dsh-resource://purifierside/session/session-side-3?parent=session-main' })
	await settle()
	check('closing the tab retracts the declaration and archives the fork with its running work stopped',
		declared.at(-1)?.body?.action === 'close' && declared.at(-1)?.body?.session === 'session-side-3'
		&& archived.at(-1)?.id === 'session-side-3' && archived.at(-1)?.options?.stopActivity === true,
		JSON.stringify({ declared: declared.at(-1), archived: archived.at(-1) }))
	handler?.('session-main', { contentId: 'dsh-resource://file/session/main/a.txt' })
	await settle()
	check('a tab of another kind is none of this feature\'s business',
		archived.length === 1 && declared.length === 3, JSON.stringify({ archived: archived.length, declared: declared.length }))

	// The switch takes the whole feature away, in words rather than in silence,
	// and cuts nothing while it is off.
	project({ sideEnabled: 0 })
	await settle()
	commands[0].ui.run(session)
	await settle()
	check('the switch off is a refusal that names itself, and cuts nothing',
		forks.length === 3 && String(lineText('session-main')).includes('switched off'), JSON.stringify(lineText('session-main')))
	check('and the row is not offered while it is off', commands[0].available(session) === false, String(commands[0].available(session)))
	project({ sideEnabled: 1 })
	await settle()

	// The bare command line, handled where the row would have answered it.
	const bare = triggers[0].matchEnter(session, '/side', undefined, { attachments: 0 })
	await settle()
	check('a bare /side line is handled rather than sent as an ordinary prompt', bare === 'handled', String(bare))
	check('and it starts a side conversation with no question in it',
		forks.length === 4 && asks.length === 1 && panes.length === 4, `${forks.length} fork(s), ${asks.length} ask(s)`)

	for (const entry of inner) entry.dispose?.()
	stop()
	check('disposing the feature takes its row, its source, its protocol, its type and its seats back out',
		commands.length === 0 && triggers.length === 0 && sideResources.length === 0 && sideTypes.length === 0
		&& sideHandlers.size === 0, `${commands.length} row(s), ${triggers.length} source(s), ${sideResources.length} protocol(s), ${sideTypes.length} type(s)`)
	runtime.hooks.length = 0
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
			/** Place a child at a position, the way `insertBefore` does: the layer
			 * is mounted ahead of the app root, and the checks read that order
			 * back. A `before` that is not a child appends, as the DOM's does. */
			insertBefore(child, before) {
				if (child.parent !== null && child.parent !== node) {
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
		// The whole path decides, not the file name: a bundle is `lib/client.js`
		// under its package, which no walk of a directory would ever match by
		// basename. The archive branch has always matched on the path; a directory
		// root now reads the same set of bundles the archive does.
		if (!entry.isFile()) continue
		const at = path.join(entry.parentPath ?? entry.path, entry.name)
		if (!isScannedBundle(at)) continue
		bundles.set(at, fs.readFileSync(at, 'utf8'))
	}
	return bundles
}

/**
 * Assert the mobile-gateway entry is still named the way the footer rules name it.
 *
 * The footer keys three of its rules on `button[title='移动设备管理']` — the string
 * the gateway plugin itself publishes — because that button styles its own box
 * inline and carries no class of this bundle's to reach. A title is not a class
 * name and not a slot: nothing in the selector table reads it, so a plugin that
 * renamed the string would take those rules out of the cascade in silence, which
 * is the one failure this file exists to make loud. The name is read out of the
 * profile that mounts the plugin, and a profile without it says so.
 * @param profile - the profile directory the plugin is installed in.
 */
function checkMobileEntryName(profile) {
	const at = path.join(profile, 'node_modules', 'dsh-plugin-mobile-gateway')
	if (!fs.existsSync(at)) {
		lines.push(`skip  the mobile entry is not installed in ${profile}; its name in the footer rules was not read`)
		return
	}
	let text = ''
	try {
		text = [...readBundles(at).values()].join('\n')
	} catch (error) {
		check('the mobile entry\'s bundle could be read', false, String(error.message ?? error))
		return
	}
	check('the mobile entry still publishes the name the footer rules key on',
		text.includes("'移动设备管理'"), text === '' ? 'no client bundle under the plugin' : `${text.length} bytes read`)
}

/**
 * Assert the services this bundle asks the shell for are services the shell has.
 *
 * A service name is not a selector and not a class: both fixtures this repository
 * runs against — the node stub and the browser page — answer to whatever the
 * bundle asks for, because they were written from the same table. So a service
 * that was renamed in the shell would leave a branch dead in the real app with
 * every check green, which is the one failure this file exists to make loud. The
 * vocabulary is read from the installed shell's own plugins: the names they inject
 * and the names they provide. `theme` and `shortcuts` are what this bundle reaches
 * for, and both are names the shell's layout plugin injects.
 * @param bundlesPath - the installed shell, as an archive or a directory.
 */
function checkServices(bundlesPath) {
	const known = new Set()
	for (const text of readBundles(bundlesPath).values()) {
		for (const match of text.matchAll(/inject\(\s*\[([^\]]*)\]/g)) {
			for (const name of match[1].split(',')) {
				const clean = name.trim().replace(/^['"]|['"]$/g, '')
				if (clean !== '') known.add(clean)
			}
		}
		for (const match of text.matchAll(/provide\(\s*['"]([A-Za-z0-9_.:-]+)['"]/g)) known.add(match[1])
	}
	const client = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
	// What the bundle asks for: the dependencies its features declare, and the one
	// place it reaches into the context by hand. A dependency may name a path into
	// a service (`sessions.list`), so the first segment is the name to match.
	const asked = new Set()
	for (const match of client.matchAll(/inject:\s*\[([^\]]*)\]/g)) {
		for (const name of match[1].split(',')) {
			const clean = name.trim().replace(/^['"]|['"]$/g, '')
			if (clean !== '') asked.add(clean.split('.')[0])
		}
	}
	for (const match of client.matchAll(/ctx\.get\(\s*['"]([^'"]+)['"]/g)) asked.add(match[1].split('.')[0])
	// And the three things the bundle asks the shell to *do*, each checked in the
	// shape it is called with. Every one of those calls is written with `?.`, because
	// the service may arrive late — so a method the shell does not have is not an
	// error, it is silence: the branch does nothing and no check sees it. The calls
	// below are the ones the shell's own plugins write for the same methods.
	const shellCall = (pattern, what) => {
		const holders = [...readBundles(bundlesPath).entries()].filter(([, text]) => pattern.test(text))
		check(`the shell still offers ${what}`, holders.length > 0,
			holders.length === 0 ? 'no installed bundle has that call'
				: holders.slice(0, 2).map(([at]) => at.replace(/^.*node_modules\//, '')).join(', '))
	}
	shellCall(/uiWorkspace\.openSession\s*\(/, 'uiWorkspace.openSession, which opens a Session')
	shellCall(/archiveSession\s*\(\s*sessionId\s*,\s*options/, 'archiveSession(sessionId, options), which puts one away')
	shellCall(/sessions\.fork\s*\(\s*\{\s*sessionId/, 'sessions.fork({ sessionId, … }), which starts one')

	check('scanned the shell\'s own service names', known.size > 0, `${known.size} name(s) the installed plugins inject or provide`)
	check('the bundle asks the shell for something', asked.size > 0, [...asked].sort().join(', '))
	for (const name of [...asked].sort()) {
		check(`${name} is a service the shell has`, known.has(name), known.has(name) ? '' : 'no installed plugin injects or provides it')
	}
}

/**
 * Assert every two-language copy table in the bundle carries the same keys.
 *
 * The bundle writes its words twice — once per language — in tables that sit beside
 * the things they describe: the import panel's, and one for each group of the
 * configuration form. Only one language is ever rendered in this suite, so a key that
 * exists in one and not the other draws the word "undefined" on a page no check looks
 * at. The tables are read out of the built bundle, which is where they end up, and
 * every top-level key of the English half is looked for in the Chinese one.
 */
function checkCopyTables() {
	const source = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
	// The words themselves are English and Chinese prose, and prose carries colons: the
	// scan reads the code with its strings emptied, so a sentence cannot be mistaken for
	// a key and a table's shape is all that is left.
	const client = source.replace(/'(?:[^'\\]|\\.)*'/g, "''").replace(/"(?:[^"\\]|\\.)*"/g, '""')
	const keysOf = (text) => [...text.matchAll(/(?:^|[{,])\s*([A-Za-z][A-Za-z0-9]*)\s*:/g)].map((match) => match[1])
	/** The object literal that starts at `at`, by brace matching. */
	const objectAt = (text, at) => {
		let depth = 0
		for (let index = at; index < text.length; index += 1) {
			if (text[index] === '{') depth += 1
			else if (text[index] === '}') {
				depth -= 1
				if (depth === 0) return text.slice(at, index + 1)
			}
		}
		return ''
	}
	const mismatches = []
	let tables = 0
	let keys = 0
	for (const match of client.matchAll(/en:\s*\{/g)) {
		const english = objectAt(client, client.indexOf('{', match.index))
		if (english === '') continue
		const after = client.slice(client.indexOf('{', match.index) + english.length)
		const chineseAt = /^\s*,\s*zh:\s*\{/.exec(after)
		if (chineseAt === null) {
			mismatches.push(`an en table with no zh beside it at ${match.index}`)
			continue
		}
		const chinese = objectAt(client, client.indexOf('{', client.indexOf('{', match.index) + english.length + chineseAt[0].length - 1))
		tables += 1
		const left = keysOf(english)
		const right = keysOf(chinese)
		keys += left.length
		const missing = left.filter((key) => !right.includes(key)).concat(right.filter((key) => !left.includes(key)))
		if (missing.length > 0) mismatches.push(`${left[0] ?? 'a table'}: ${[...new Set(missing)].join(', ')}`)
	}
	check('the bundle\'s two-language tables were found and read', tables > 0, `${tables} table(s), ${keys} key(s)`)
	check('and every one carries the same keys in both languages',
		mismatches.length === 0, mismatches.length === 0 ? `${tables} table(s) agree` : mismatches.join(' | '))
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
	for (const [suffix, qualifier] of AMBIGUOUS_SUFFIXES) {
		const holders = [...bundles.entries()].filter(([, text]) => text.includes(suffix)).map(([at]) => at)
		check(`${suffix} is still shared, so the qualifier stays required`, holders.length > 1, `${holders.length} bundles (${qualifier})`)
	}
	for (const [hook, owner] of HOOK_ATTRIBUTES) {
		const holders = [...bundles.entries()].filter(([, text]) => text.includes(hook)).map(([at]) => at)
		check(`${hook} is still rendered by ${owner.replace('@deepseek-ai/', '')}`, holders.some(at => at.includes(owner)), holders.map(at => at.replace(/^.*node_modules\//, '')).join(', ') || 'none')
	}
	// The rail's one name, kept beside the vim layer's: both live in the script
	// rather than in a rule, so a shell rename is silent without a check here.
	const railClient = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
	for (const [suffix, owner] of RAIL_SCRIPT_SUFFIXES) {
		check(`the rail reaches ${suffix}`, railClient.includes(`[class*='${suffix}']`))
		const holders = [...bundles.entries()].filter(([, text]) => text.includes(suffix)).map(([at]) => at)
		check(`${suffix} still names one package for the rail`, holders.length === 1, holders.map(at => at.replace(/^.*node_modules\//, '')).join(', ') || 'none')
		check(`the rail's ${suffix} is still owned by ${owner.replace('@deepseek-ai/', '')}`, holders.length === 0 || holders[0].includes(owner), holders[0] ?? 'none')
	}
	// The settings mark's own name, asked the same two questions: the script has
	// to carry the cell it marks, and the panel has to still own that local name.
	for (const [suffix, owner] of SETTINGS_SCRIPT_SUFFIXES) {
		check(`the settings mark reaches ${suffix}`, railClient.includes(`[class*='${suffix}']`))
		const holders = [...bundles.entries()].filter(([, text]) => text.includes(suffix)).map(([at]) => at)
		check(`${suffix} still names one package for the settings mark`, holders.length === 1, holders.map(at => at.replace(/^.*node_modules\//, '')).join(', ') || 'none')
		check(`the settings mark's ${suffix} is still owned by ${owner.replace('@deepseek-ai/', '')}`, holders.length === 0 || holders[0].includes(owner), holders[0] ?? 'none')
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
	// The layer's own overlay stands inside the tree its observer watches, and
	// every paint rewrites the mode chip and the detail line — so a record has to
	// be read for who wrote it before it is believed. Without that question every
	// keystroke re-read the whole document: the flag the observer sets was set by
	// the layer's own last paint. A browser drive measures the cost; what this
	// pins is that the question is still asked.
	check('the vim layer reads a mutation\'s author before believing it',
		client.includes('const ownNode = (node) =>') && client.includes('records.every((record) => ownNode(record.target))'),
		'the observer that only sets a flag')
	// The running-group pass's own name, beside the rail's: the tree it reads is
	// the markup the shell renders, so a rename there would silently unhook the
	// nesting and leave a folded group's parent unlit.
	for (const [suffix, owner] of GROUP_SCRIPT_SUFFIXES) {
		check(`the running-group pass reaches ${suffix}`, client.includes(`[class*='${suffix}']`))
		const holders = [...bundles.entries()].filter(([, text]) => text.includes(suffix)).map(([at]) => at)
		check(`${suffix} still names one package for the running-group pass`, holders.length === 1, holders.map(at => at.replace(/^.*node_modules\//, '')).join(', ') || 'none')
		check(`the running-group pass's ${suffix} is still owned by ${owner.replace('@deepseek-ai/', '')}`, holders.length === 0 || holders[0].includes(owner), holders[0] ?? 'none')
	}
	// The layer hands the shell's commands to the shell's own command registry —
	// an internal field of the shortcut service, and the only way to reach the
	// commands that own no control at all (rename, fork, archive). A rename there
	// would be silent except for this check and the layer's own fallback.
	const service = [...bundles.entries()].find(([at]) => at.includes('dsh-client-shortcuts') && at.endsWith('lib/client.js'))
	// And the other service the layer asks for: `:theme` reads the preference off the
	// snapshot `getTheme()` answers with. The snapshot is built in one object literal
	// in the theme bundle, and its fields are property names — which a build renames
	// far less often than it renames everything else.
	const themeBundle = [...bundles.entries()].find(([at]) => at.includes('dsh-client-ui-theme') && at.endsWith('lib/client.js'))
	// What `:q` depends on. The layer cannot close the shell's dialogs itself, so it
	// presses the key they listen for — a key nothing pressed. The shell acts on it;
	// this bundle's own surfaces do not (every one of them guards on `isTrusted`),
	// which is what keeps a synthetic Escape from closing the layer's own surfaces by
	// accident. A shell that began guarding it would turn `q` into a key that says it
	// dismissed something and did not, so the absence is asserted rather than assumed.
	// The read is of `.isTrusted` — a guard reads the property off an event — because
	// the bare word is elsewhere and means something else: the frontend's event shim
	// carries `isTrusted: 0` in its interface table, and KaTeX ships a `isTrusted()`
	// that decides whether a LaTeX command is allowed. Neither has anything to do
	// with a keyboard.
	// A guard *reads* the property; KaTeX *calls* one of its own by that name
	// (`settings.isTrusted({command})`), so a read that is not a call is what is
	// looked for.
	const guarded = [...bundles.entries()].filter(([, text]) => /\.isTrusted(?!\s*\()/.test(text))
	check('the shell still acts on a key nothing pressed, which is how q dismisses a dialog',
		guarded.length === 0,
		guarded.length === 0
			? `${bundles.size} bundle(s) read, none read .isTrusted off an event`
			: guarded.map(([at]) => at.replace(/^.*node_modules\//, '')).join(', '))

	const themeLiteral = themeBundle === undefined ? -1 : themeBundle[1].indexOf('preference: this.preference')
	check('the theme service still answers with the preference the :theme line reads',
		themeLiteral >= 0,
		themeBundle === undefined ? 'no theme client bundle in the scan' : `${themeBundle[1].length} bytes read, the snapshot says ${themeLiteral >= 0 ? 'preference' : 'something else'}`)
	check('the shortcut service still carries the registry the vim layer invokes through',
		service !== undefined && service[1].includes('this.registry') && service[1].includes('invoke('), service === undefined ? 'no bundle' : 'found')
	check('the vim layer still reaches for that registry', client.includes('registry?.invoke'))
	// The design tokens the bundle's own rules resolve. A class name has a
	// qualifier table above; a token has only the shell's theme, and a renamed
	// one is not an error anywhere — the declaration is simply dropped and the
	// rule reads as the value it would have inherited, which for the completion
	// ghost is the draft's own ink.
	const theme = [...bundles.entries()].find(([at]) => at.includes('dsh-client-ui-theme') && at.endsWith('/client.js'))
	for (const token of [...COMPLETION_TOKENS, ...COMMAND_TOKENS]) {
		check(`the stylesheet reaches ${token}`, client.includes(`var(${token})`))
		check(`${token} is still declared by the shell's theme`,
			theme !== undefined && theme[1].includes(`${token}:`),
			theme === undefined ? 'no theme bundle in the scan' : theme[0].replace(/^.*node_modules\//, ''))
	}
}

const at = process.argv.indexOf('--bundles')
const bundlesPath = at === -1 ? DEFAULT_BUNDLES : (process.argv[at + 1] ?? DEFAULT_BUNDLES)
const harnessAt = process.argv.indexOf('--harness')
const harnessPath = harnessAt === -1 ? DEFAULT_HARNESS : (process.argv[harnessAt + 1] ?? DEFAULT_HARNESS)
const profileAt = process.argv.indexOf('--profile')
const profilePath = profileAt === -1 ? DEFAULT_PROFILE : (process.argv[profileAt + 1] ?? DEFAULT_PROFILE)
const logoAt = process.argv.indexOf('--purifier')
const logoPath = logoAt === -1 ? DEFAULT_PURIFIER : (process.argv[logoAt + 1] ?? DEFAULT_PURIFIER)

// The artifact first: everything below reads it, so a stale one would have the
// checks pass on bytes `src/` no longer produces.
const shipped = fs.readFileSync(path.join(here, 'lib/client.js'), 'utf8')
const assembled = assemble()
check('lib/client.js is what src/ assembles', assembled === shipped,
	assembled === shipped ? `${shipped.length} bytes` : 'stale — run `node assemble.mjs`')

const css = await checkBrowserHalf()
checkLogoAssets(logoPath)
checkKeyDocs()
checkModeCopyTable(path.join(here, 'modes.patch.yml'))
checkModeMarkTable()
checkPresetRows()
checkStylesheetParses(css, harnessPath)
await checkHostConfig(profilePath)
checkMobileEntryName(profilePath)
await checkWordmark()
await checkImportRoute()
try {
	checkSelectors(bundlesPath)
} catch (error) {
	check('bundle scan', false, error.message)
}
try {
	checkCopyTables()
} catch (error) {
	check('copy table scan', false, error.message)
}
try {
	checkServices(bundlesPath)
} catch (error) {
	check('service scan', false, error.message)
}

console.log(lines.join('\n'))
console.log(failures.length === 0
	? `\nall ${lines.length} checks passed`
	: `\n${failures.length} of ${lines.length} checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
