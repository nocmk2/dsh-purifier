/**
 * Browser drive for the command deck.
 *
 * The deck is a claim about the page it stands on: the rows it offers are the
 * rows the shell already drew, the controls it offers are the controls the shell
 * already mounted, and a result is pressed through that same node. A stub could
 * prove the string matching; it could not prove that the page receives a real
 * click, that typing stays in the palette while vim owns the rest of the shell,
 * or that a locale change repaints a surface the bundle created outside React.
 *
 * The fixture is served over HTTP because these are real page events and a real
 * `document.activeElement`. It carries mixed Chinese and English titles so the
 * same drive can read the fallback copy and the non-ASCII ranking.
 *
 * Usage:
 *   node deck.browser.mjs
 *   node deck.browser.mjs --docs   # also re-shoot docs/command-deck.png
 */

import path from 'node:path'
import http from 'node:http'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createChecks } from './test/support/check.mjs'
import { loadPuppeteer } from './test/support/dependencies.mjs'
import { deckFixture, MOUNT } from './test/browser/fixtures.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const docs = process.argv.includes('--docs')
const { check, lines, failures } = createChecks()

const puppeteer = loadPuppeteer()
if (puppeteer === null) {
	console.log('skip  puppeteer is not installed on this machine; the command deck drive did not run')
	console.log('      install dev dependencies with: npm ci')
	process.exit(0)
}

const CLIENT = path.join(here, 'lib/client.js')
const server = http.createServer((request, response) => {
	const url = new URL(request.url ?? '/', 'http://127.0.0.1')
	if (url.pathname === '/') {
		response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
		response.end(deckFixture())
		return
	}
	if (url.pathname === '/purifier/side') {
		response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' })
		response.end(JSON.stringify({ ok: true, pairs: [] }))
		return
	}
	if (url.pathname === '/favicon.ico') {
		response.writeHead(204)
		response.end()
		return
	}
	response.writeHead(404)
	response.end()
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${server.address().port}/`

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Open the fixture with the shipped bundle mounted. MOUNT runs the bundle's
 * effects immediately, which is what installs the deck's capture listener.
 * @param browser - the launched browser.
 * @returns the page and the page errors.
 */
async function open(browser, { reduced = false, width = 1180, height = 760 } = {}) {
	const tab = await browser.newPage()
	await tab.setViewport({ width, height, deviceScaleFactor: docs ? 2 : 1 })
	if (reduced) await tab.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
	const errors = []
	tab.on('pageerror', (error) => errors.push(String(error)))
	tab.on('console', (message) => {
		if (message.type() === 'error') errors.push(message.text())
	})
	await tab.goto(origin)
	await tab.evaluate(() => {
		window.__ModuleLoader__ = { load: (row) => { window.__row = row } }
		// The deck's fixture is about the palette, not the vim layer: the shared
		// MOUNT seeds vim on, and its status line in the composer dock would sit
		// in every screenshot of a surface that has nothing to do with it.
		window.__configSeed = { vimEnabled: 0 }
	})
	await tab.addScriptTag({ path: CLIENT })
	await tab.addScriptTag({ content: MOUNT })
	await wait(160)
	return { tab, errors }
}

/** Press the deck's own invocation. */
async function summon(tab, modifier = 'Meta') {
	await tab.keyboard.down(modifier)
	await tab.keyboard.down('Shift')
	await tab.keyboard.press('k')
	await tab.keyboard.up('Shift')
	await tab.keyboard.up(modifier)
	await wait(90)
}

/** Put a value in the search field the way a paste or a language IME would. */
async function search(tab, value) {
	await tab.evaluate((next) => {
		const input = document.querySelector('.dsh-purifier-deck-input')
		input.value = next
		input.dispatchEvent(new Event('input', { bubbles: true }))
	}, value)
	await wait(40)
}

/**
 * The deck's public state, read from the page without reaching into the
 * bundle's closure: every claim below is something a reader or an assertion
 * could see.
 * @param tab - the page.
 * @returns the deck state.
 */
function deckState(tab) {
	return tab.evaluate(() => {
		const root = document.querySelector('.dsh-purifier-deck')
		const input = document.querySelector('.dsh-purifier-deck-input')
		const list = document.querySelector('.dsh-purifier-deck-list')
		const card = document.querySelector('.dsh-purifier-deck-card')
		const style = root === null ? null : getComputedStyle(root)
		const options = [...document.querySelectorAll('.dsh-purifier-deck-result')].map((row) => ({
			title: row.querySelector('.dsh-purifier-deck-title')?.textContent ?? '',
			meta: row.querySelector('.dsh-purifier-deck-meta')?.textContent ?? '',
			selected: row.getAttribute('aria-selected'),
			role: row.getAttribute('role'),
			current: row.hasAttribute('data-current'),
			keys: [...row.querySelectorAll('.dsh-purifier-deck-key')].map((key) => key.textContent),
		}))
		const groups = [...document.querySelectorAll('.dsh-purifier-deck-group-name')].map((node) => node.textContent)
		const focused = document.activeElement
		const rows = [...document.querySelectorAll('.dsh-purifier-deck-result')]
		const selected = rows.find((row) => row.getAttribute('aria-selected') === 'true') ?? null
		const unselected = rows.find((row) => row.getAttribute('aria-selected') !== 'true') ?? null
		const token = (name) => getComputedStyle(document.body).getPropertyValue(name).trim()
		const cardStyle = card === null ? null : getComputedStyle(card)
		const veil = document.querySelector('.dsh-purifier-deck-veil')
		return {
			mounted: root !== null,
			open: root?.hasAttribute('data-open') ?? false,
			ariaHidden: root?.getAttribute('aria-hidden') ?? null,
			visibility: style?.visibility ?? null,
			opacity: style?.opacity ?? null,
			pointerEvents: style?.pointerEvents ?? null,
			cardWidth: card === null ? null : card.getBoundingClientRect().width,
			scopesDisplay: document.querySelector('.dsh-purifier-deck-scopes') === null ? null : getComputedStyle(document.querySelector('.dsh-purifier-deck-scopes')).display,
			cardBackground: cardStyle?.backgroundColor ?? null,
			cardShadow: cardStyle?.boxShadow ?? null,
			cardBorderWidth: cardStyle?.borderTopWidth ?? null,
			cardRadius: cardStyle?.borderTopLeftRadius ?? null,
			cardAnimation: cardStyle?.animationName ?? null,
			listAnimation: list === null ? null : getComputedStyle(list).animationName,
			maskBackground: veil === null ? null : getComputedStyle(veil).backgroundColor,
			labelColor: cardStyle?.color ?? null,
			titleColor: document.querySelector('.dsh-purifier-deck-title') === null ? null : getComputedStyle(document.querySelector('.dsh-purifier-deck-title')).color,
			metaColor: document.querySelector('.dsh-purifier-deck-meta') === null ? null : getComputedStyle(document.querySelector('.dsh-purifier-deck-meta')).color,
			selectedBackground: selected === null ? null : getComputedStyle(selected).backgroundColor,
			unselectedBackground: unselected === null ? null : getComputedStyle(unselected).backgroundColor,
			hoverToken: token('--dsw-alias-interactive-bg-hover'),
			layerToken: token('--dsw-alias-bg-layer-2'),
			primaryToken: token('--dsw-alias-label-primary'),
			tertiaryToken: token('--dsw-alias-label-tertiary'),
			maskToken: token('--dsw-alias-bg-mask-1'),
			decorativeLayers: document.querySelectorAll('.dsh-purifier-deck-aurora, .dsh-purifier-deck-grain').length,
			dialogRole: card?.getAttribute('role') ?? null,
			dialogLabel: card?.getAttribute('aria-label') ?? null,
			ariaModal: card?.getAttribute('aria-modal') ?? null,
			placeholder: input?.getAttribute('placeholder') ?? null,
			inputFocused: focused === input,
			expanded: input?.getAttribute('aria-expanded') ?? null,
			activeDescendant: input?.getAttribute('aria-activedescendant') ?? null,
			listRole: list?.getAttribute('role') ?? null,
			count: document.querySelector('.dsh-purifier-deck-count')?.textContent ?? null,
			groups,
			groupRoles: [...document.querySelectorAll('.dsh-purifier-deck-groupbox')].map((node) => ({
				role: node.getAttribute('role'),
				labelled: node.getAttribute('aria-labelledby'),
				options: node.querySelectorAll('.dsh-purifier-deck-result').length,
			})),
			options,
			emptyTitle: document.querySelector('.dsh-purifier-deck-empty-title')?.textContent ?? null,
			emptyHint: document.querySelector('.dsh-purifier-deck-empty-hint')?.textContent ?? null,
			bodyLocked: document.body.classList.contains('dsh-purifier-deck-lock'),
			focusTag: focused === null ? null : focused.tagName,
			focusComposer: focused?.hasAttribute?.('data-composer-input') ?? false,
		}
	})
}

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'], protocolTimeout: 120_000 })
try {
	const first = await open(browser)
	const tab = first.tab
	const before = await deckState(tab)
	check('mounting the bundle does not put a hidden palette in the page',
	before.mounted === false, JSON.stringify({ mounted: before.mounted }))

	await tab.evaluate(() => document.querySelector('[data-composer-input]').focus())
	await tab.keyboard.down('Meta')
	await tab.keyboard.press('k')
	await tab.keyboard.up('Meta')
	await wait(90)
	const plain = await deckState(tab)
	check('plain Cmd+K is left to the shell\'s own Session search',
		plain.mounted === false, JSON.stringify({ mounted: plain.mounted }))
	await summon(tab)
	const opened = await deckState(tab)
	check('Cmd+K summons one modal deck and focuses its search field',
	opened.mounted && opened.open && opened.inputFocused && opened.ariaHidden === 'false',
	JSON.stringify({ open: opened.open, focused: opened.inputFocused, hidden: opened.ariaHidden }))
	check('the open deck is a named dialog over a listbox with a combobox',
	opened.dialogRole === 'dialog' && opened.dialogLabel === 'Command deck' && opened.ariaModal === 'true' && opened.listRole === 'listbox' && opened.expanded === 'true',
	JSON.stringify({ dialog: opened.dialogRole, name: opened.dialogLabel, modal: opened.ariaModal, list: opened.listRole, expanded: opened.expanded }))
	check('the page behind is locked while the deck stands',
	opened.bodyLocked, String(opened.bodyLocked))
check('the card is the shell\'s elevated dialog surface, not a skin of its own',
opened.cardBackground === opened.layerToken && opened.cardBorderWidth === '0px' && opened.cardShadow !== 'none',
JSON.stringify({ background: opened.cardBackground, layer: opened.layerToken, border: opened.cardBorderWidth, shadow: opened.cardShadow?.slice(0, 40) }))
check('the blocking mask is the shell\'s mask token, and there is no decorative layer',
opened.maskBackground === opened.maskToken && opened.decorativeLayers === 0 && opened.cardAnimation === 'none' && opened.listAnimation === 'none',
JSON.stringify({ mask: opened.maskBackground, token: opened.maskToken, layers: opened.decorativeLayers, card: opened.cardAnimation, list: opened.listAnimation }))
check('the selected row takes the same fill a menu item takes under the pointer',
opened.selectedBackground === opened.hoverToken && opened.unselectedBackground === 'rgba(0, 0, 0, 0)',
JSON.stringify({ selected: opened.selectedBackground, hover: opened.hoverToken, idle: opened.unselectedBackground }))
check('the card, the row title and its meta read in the shell\'s inks',
opened.labelColor === opened.primaryToken && opened.titleColor === opened.primaryToken && opened.metaColor === opened.tertiaryToken,
JSON.stringify({ card: opened.labelColor, title: opened.titleColor, meta: opened.metaColor, tertiary: opened.tertiaryToken }))
	check('the first paint offers both the Sessions and the page controls',
	opened.groups.includes('Sessions') && opened.groups.includes('Actions'), opened.groups.join(' / '))
	check('each heading is a listbox group that owns the options under it',
		opened.groupRoles.length === 2
		&& opened.groupRoles.every((group) => group.role === 'group' && group.labelled !== null && group.options > 0),
		JSON.stringify(opened.groupRoles))
	check('it finds the mixed-language Session rows the sidebar drew',
	opened.options.some((row) => row.title === 'Redesign the command deck') && opened.options.some((row) => row.title === '重写命令面板'),
	opened.options.slice(0, 8).map((row) => row.title).join(' | '))
	check('a dangerous control the page draws is not offered',
	opened.options.every((row) => row.title !== 'Delete conversation' && row.title !== 'Send message'),
	opened.options.map((row) => row.title).join(' | '))
	check('the count says how many rows the frame holds out of the matches',
	opened.count === '14 of 15 results', opened.count)
	check('the current Session is marked without a second copy of the state',
	opened.options.find((row) => row.title === 'Redesign the command deck')?.current === true,
	JSON.stringify(opened.options[0]))

	await summon(tab)
	const resummoned = await deckState(tab)
	check('summoning again keeps the open deck and puts the field back under the hand',
	resummoned.open && resummoned.inputFocused, `${resummoned.open} / ${resummoned.inputFocused}`)

	await tab.keyboard.press('Tab')
	const tabbed = await deckState(tab)
	check('Tab stays in the modal field instead of walking into the page behind',
	tabbed.open && tabbed.inputFocused, `${tabbed.open} / ${tabbed.inputFocused}`)

	await tab.keyboard.press('ArrowDown')
	const moved = await deckState(tab)
	const selectedAt = moved.options.findIndex((row) => row.selected === 'true')
	check('the down arrow moves the selection and keeps the row active for the field',
	selectedAt === 1 && moved.activeDescendant?.endsWith('-option-1'),
	`${selectedAt} / ${moved.activeDescendant}`)
	await tab.keyboard.press('ArrowUp')
	const back = await deckState(tab)
	check('the up arrow wraps back to the first row', back.options[0]?.selected === 'true', back.options[0]?.selected)

	await search(tab, 'flaky')
	const filtered = await deckState(tab)
	check('a query keeps only the matching Session', filtered.options.length === 1 && filtered.options[0].title === 'Fix the flaky test',
	filtered.options.map((row) => row.title).join(' | '))
	check('and lights the typed text inside the title',
	await tab.evaluate(() => document.querySelector('.dsh-purifier-deck-title mark')?.textContent === 'flaky'),
	await tab.evaluate(() => document.querySelector('.dsh-purifier-deck-title')?.innerHTML ?? ''))
	check('the count follows the filter', filtered.count === '1 result', filtered.count)
	check('the field points at the selected result', filtered.activeDescendant?.endsWith('-option-0'),
	String(filtered.activeDescendant))

	await tab.keyboard.press('Enter')
	await tab.waitForFunction(() => {
		const root = document.querySelector('.dsh-purifier-deck')
		if (root === null) return false
		const style = getComputedStyle(root)
		return style.visibility === 'hidden' && style.opacity === '0'
	}, { timeout: 2000 }).catch(() => {})
	const entered = await tab.evaluate(() => window.__clicks.slice())
	const afterEnter = await deckState(tab)
	check('Enter presses the shell row the result stands for',
	entered.includes('session:flaky'), entered.join(' | '))
	check('and closes the deck, giving the page its scroll and focus back',
	!afterEnter.open && afterEnter.ariaHidden === 'true' && !afterEnter.bodyLocked && afterEnter.focusComposer,
	JSON.stringify({ open: afterEnter.open, hidden: afterEnter.ariaHidden, locked: afterEnter.bodyLocked, composer: afterEnter.focusComposer }))
	check('the closed deck is invisible to the pointer again',
	afterEnter.pointerEvents === 'none' && (afterEnter.visibility === 'hidden' || afterEnter.opacity === '0'),
	JSON.stringify({ visibility: afterEnter.visibility, opacity: afterEnter.opacity, pointer: afterEnter.pointerEvents }))

	await summon(tab)
	await search(tab, '>new')
	const actionsOnly = await deckState(tab)
	check('a leading > narrows the deck to actions',
	actionsOnly.groups.length === 1 && actionsOnly.groups[0] === 'Actions' && actionsOnly.options.every((row) => row.title === 'New session'),
	JSON.stringify({ groups: actionsOnly.groups, rows: actionsOnly.options.map((row) => row.title) }))
	check('the shell control keeps the shortcut it advertised',
	actionsOnly.options[0]?.keys.join(' ') === '⌘ N', JSON.stringify(actionsOnly.options[0]?.keys))
	await tab.evaluate(() => document.documentElement.setAttribute('data-platform', 'win32'))
	await search(tab, '>new')
	const windowsKeys = await deckState(tab)
	check('on Windows the same advertised shortcut reads Ctrl, not a Mac glyph',
		windowsKeys.options[0]?.keys.join(' ') === 'Ctrl N', JSON.stringify(windowsKeys.options[0]?.keys))
	await tab.evaluate(() => document.documentElement.setAttribute('data-platform', 'darwin'))
	await tab.keyboard.press('Enter')
	await wait(60)
	const actionClicks = await tab.evaluate(() => window.__clicks.slice())
	check('pressing an action presses the shell control itself',
	actionClicks.join('|') === 'session:flaky|New session', actionClicks.join(' | '))

	await summon(tab)
	await search(tab, '@landing')
	const sessionsOnly = await deckState(tab)
	check('a leading @ narrows the deck to Sessions',
	sessionsOnly.groups.length === 1 && sessionsOnly.groups[0] === 'Sessions' && sessionsOnly.options[0]?.title === 'Landing page review',
	JSON.stringify({ groups: sessionsOnly.groups, rows: sessionsOnly.options.map((row) => row.title) }))
	check('a waiting Session says so in the row rather than the raw state token',
	sessionsOnly.options[0]?.meta.includes('Waiting'), sessionsOnly.options[0]?.meta)

	await search(tab, '重写')
	const chinese = await deckState(tab)
	check('a non-ASCII query finds a non-ASCII title', chinese.options.length === 1 && chinese.options[0].title === '重写命令面板',
	chinese.options.map((row) => row.title).join(' | '))

	await tab.evaluate(() => window.__setLocale('zh'))
	await wait(60)
	const chineseCopy = await deckState(tab)
	check('the deck follows the shell locale while it is open',
	chineseCopy.placeholder === '跳转到会话，或执行一个操作…' && chineseCopy.groups.includes('会话'),
	JSON.stringify({ placeholder: chineseCopy.placeholder, groups: chineseCopy.groups }))
	await tab.evaluate(() => window.__setLocale('en'))

	await search(tab, 'no such result anywhere')
	const empty = await deckState(tab)
	check('no match is an empty state with the two scopes explained',
	empty.options.length === 0 && empty.emptyTitle === 'Nothing in the deck for that' && empty.emptyHint.includes('@') && empty.emptyHint.includes('>'),
	JSON.stringify({ rows: empty.options.length, title: empty.emptyTitle }))
	await tab.keyboard.press('Escape')
	await wait(50)
	const escaped = await deckState(tab)
	check('Escape closes the deck from the empty state',
	!escaped.open && escaped.ariaHidden === 'true', `${escaped.open} / ${escaped.ariaHidden}`)

	await summon(tab, 'Control')
	const controlOpen = await deckState(tab)
	check('Control+Shift+K is the same invocation on a non-Apple keyboard',
	controlOpen.open && controlOpen.inputFocused, `${controlOpen.open} / ${controlOpen.inputFocused}`)
	await tab.mouse.click(6, 6)
	await wait(60)
	const backdrop = await deckState(tab)
	check('a click on the veil closes without choosing a row',
	!backdrop.open && backdrop.ariaHidden === 'true', `${backdrop.open} / ${backdrop.ariaHidden}`)

	const slashCommand = await tab.evaluate(() => {
		const command = window.__deckCommands.find((entry) => entry.name === 'deck')
		if (command === undefined) return null
		const label = command.label()
		command.ui.run()
		return { label, available: command.available() }
	})
	await wait(80)
	const slashOpen = await deckState(tab)
	check('the shell slash menu carries a /deck row that opens the same overlay',
	slashCommand !== null && slashCommand.available === true && slashCommand.label === 'Open the command deck' && slashOpen.open && slashOpen.inputFocused,
	JSON.stringify({ command: slashCommand, open: slashOpen.open, focused: slashOpen.inputFocused }))
	await tab.keyboard.press('Escape')
	await wait(60)

const lightSurface = await deckState(tab)
await tab.evaluate(() => window.__setTheme(true))
await wait(80)
const darkSurface = await tab.evaluate(() => {
const card = document.querySelector('.dsh-purifier-deck-card')
const title = document.querySelector('.dsh-purifier-deck-title')
const veil = document.querySelector('.dsh-purifier-deck-veil')
return {
background: getComputedStyle(card).backgroundColor,
label: getComputedStyle(card).color,
title: title === null ? null : getComputedStyle(title).color,
mask: getComputedStyle(veil).backgroundColor,
layerToken: getComputedStyle(document.body).getPropertyValue('--dsw-alias-bg-layer-2').trim(),
maskToken: getComputedStyle(document.body).getPropertyValue('--dsw-alias-bg-mask-1').trim(),
}
})
check('the dark reading is the shell\'s dark tokens, not a second palette',
darkSurface.background === darkSurface.layerToken && darkSurface.background !== lightSurface.cardBackground
&& darkSurface.label === 'rgb(255, 255, 255)' && darkSurface.title === 'rgb(255, 255, 255)'
&& darkSurface.mask === darkSurface.maskToken,
JSON.stringify({ light: lightSurface.cardBackground, dark: darkSurface.background, label: darkSurface.label, mask: darkSurface.mask }))

	if (docs) {
		await summon(tab)
		await search(tab, 're')
		await wait(180)
		mkdirSync(path.join(here, 'docs'), { recursive: true })
		await tab.screenshot({ path: path.join(here, 'docs/command-deck-dark.png'), fullPage: false })
		await tab.evaluate(() => window.__setTheme(false))
		await wait(60)
		await tab.screenshot({ path: path.join(here, 'docs/command-deck.png'), fullPage: false })
	}
	await tab.evaluate(() => window.__setTheme(false))

	check('the drive raised no page errors', first.errors.length === 0, first.errors.join(' | '))

	const quiet = await open(browser, { reduced: true, width: 390, height: 700 })
	await summon(quiet.tab)
	const quietState = await deckState(quiet.tab)
const motion = await quiet.tab.evaluate(() => {
const root = document.querySelector('.dsh-purifier-deck')
const veil = document.querySelector('.dsh-purifier-deck-veil')
const card = document.querySelector('.dsh-purifier-deck-card')
const moving = [...document.querySelectorAll('.dsh-purifier-deck *')]
.filter((node) => getComputedStyle(node).animationName !== 'none')
return {
rootTransition: getComputedStyle(root).transitionDuration,
veilTransition: getComputedStyle(veil).transitionDuration,
cardTransition: getComputedStyle(card).transitionDuration,
moving: moving.length,
}
})
check('a reduced-motion reader gets the same deck with no fade and no animation',
[motion.rootTransition, motion.veilTransition, motion.cardTransition].every((value) => value.split(',').every((part) => part.trim() === '0s'))
&& motion.moving === 0,
JSON.stringify(motion))
	check('on a phone the card stays inside the viewport and the scope legend yields',
		quietState.cardWidth > 0 && quietState.cardWidth <= 390 && quietState.scopesDisplay === 'none',
		JSON.stringify({ width: quietState.cardWidth, scopes: quietState.scopesDisplay }))
	check('the phone page raises no errors', quiet.errors.length === 0, quiet.errors.join(' | '))
	await quiet.tab.close()
	await first.tab.close()
} finally {
	await browser.close()
	await new Promise((resolve) => server.close(resolve))
}

for (const line of lines) console.log(line)
if (failures.length > 0) {
	console.error(`\n${failures.length} check(s) failed`)
	process.exitCode = 1
} else {
	console.log(`\nall ${lines.length} checks passed`)
}
