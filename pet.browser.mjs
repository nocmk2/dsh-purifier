/**
 * Browser drive for the IP pet.
 *
 * The player is a claim about a corner of the page this bundle does not own: two
 * `<video>` elements taking turns, a manifest the node half serves, a press that
 * is told from a drag by four pixels, and a corner that stays the page's
 * everywhere but her body. Only a browser can say whether any of that is true,
 * and only a page with a real origin can say whether the corner she was dragged
 * to survives into the next window.
 *
 * The fixture is served over HTTP rather than opened from disk for that second
 * reason: a `file://` page has no storage, so the remembered corner would be
 * untestable, and its fetch has no manifest route. The manifest here is built
 * from the bundle's own `lib/pet/` with the same naming rule the node half
 * applies, so the pools the suite plays are the pools the package ships.
 *
 * The clips themselves are not decoded: `play` is stubbed and `canplay`/`ended`
 * are dispatched, because the suite is about the handover the player makes, not
 * about whether Chromium has a VP9 decoder in this build.
 *
 * Usage:
 *   node pet.browser.mjs
 *   node pet.browser.mjs --keep    # leave the fixture server's port and pages up? no — print state only
 */

import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createChecks } from './test/support/check.mjs'
import { loadPuppeteer } from './test/support/dependencies.mjs'
import { fixture, MOUNT } from './test/browser/fixtures.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const keep = process.argv.includes('--keep')
const { check, lines, failures } = createChecks()

const puppeteer = loadPuppeteer()
if (puppeteer === null) {
	console.log('skip  puppeteer is not installed on this machine; the pet drive did not run')
	console.log('      install dev dependencies with: npm ci')
	process.exit(0)
}

/** The bundle's own clips, grouped the way the node half groups them. */
const PET_DIR = path.join(here, 'lib', 'pet')
const clips = fs.readdirSync(PET_DIR).filter((name) => name.endsWith('.webm')).sort()
const manifest = { idle: [], action: [], click: [] }
for (const file of clips) {
	const kind = ['idle', 'action', 'click'].find((pool) => file.startsWith(`${pool}-`))
	if (kind !== undefined) manifest[kind].push({ name: file.replace(/\.webm$/, ''), url: `/purifier/pet/${file}` })
}

/** Every URL the manifest names, by the pool it came from. */
const urls = Object.fromEntries(Object.entries(manifest).map(([pool, list]) => [pool, list.map((clip) => clip.url)]))
const allUrls = [...urls.idle, ...urls.action, ...urls.click]

/** The fixture page, the manifest, and the clips: one origin, so storage works. */
const server = http.createServer((request, response) => {
	const url = new URL(request.url ?? '/', 'http://127.0.0.1')
	if (url.pathname === '/') {
		response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
		response.end(fixture())
		return
	}
	if (url.pathname === '/purifier/pet/manifest.json') {
		response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' })
		response.end(JSON.stringify(manifest))
		return
	}
	// The sidebar's marks read the standing side declarations back on boot; these
	// fixtures declare none, and an unanswered read would be a page error.
	if (url.pathname === '/purifier/side' && (request.method ?? 'GET') === 'GET') {
		response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' })
		response.end(JSON.stringify({ ok: true, pairs: [] }))
		return
	}
	const clip = path.join(PET_DIR, path.basename(url.pathname))
	if (url.pathname.startsWith('/purifier/pet/') && fs.existsSync(clip)) {
		response.writeHead(200, { 'content-type': 'video/webm' })
		response.end(fs.readFileSync(clip))
		return
	}
	// The browser asks for a favicon nobody promised; a 404 there is not a page
	// error, and the suite's last check is that the pages raise none.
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

/** Wait for the page to move a frame or two. */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Let a pending handover happen: the player promotes on `canplay`, which is the
 * event a real decode would send. The suite sends it instead of waiting out the
 * four-second readiness deadline.
 * @param tab - the page.
 */
async function settle(tab) {
	for (let pass = 0; pass < 3; pass += 1) {
		await tab.evaluate(() => window.__pet.pump())
		await wait(70)
	}
}

/**
 * Open the fixture with the bundle mounted and the pet on.
 * @param browser - the launched browser.
 * @param seed - knob values the page projects before the bundle mounts. The
 *   pet ships off, so the player checks opt in unless a check says otherwise.
 * @param reduced - emulate a reader who asked for less motion.
 * @returns the page, its errors, and the storage it starts from.
 */
async function open(browser, seed = { petEnabled: 1 }, reduced = false) {
	const tab = await browser.newPage()
	await tab.setViewport({ width: 1000, height: 700, deviceScaleFactor: 1 })
	const errors = []
	tab.on('pageerror', (error) => errors.push(String(error)))
	tab.on('console', (message) => {
		if (message.type() === 'error') errors.push(message.text())
	})
	if (reduced) await tab.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
	await tab.evaluateOnNewDocument((seed) => {
		// The one fetch that must reach the fixture server: the shared BOOT stubs
		// the manifest route for `file://` pages, and this page has a real origin.
		window.__realFetch = window.fetch.bind(window)
		window.__configSeed = seed
	}, seed)
	await tab.goto(origin)
	await tab.evaluate(() => { window.__ModuleLoader__ = { load: (row) => { window.__row = row } } })
	await tab.addScriptTag({ path: path.join(here, 'lib/client.js') })
	await tab.evaluate(() => {
		const proto = HTMLMediaElement.prototype
		window.__played = []
		window.__paused = 0
		window.__petReads = 0
		proto.play = function () {
			window.__played.push(this.dataset.clip ?? '')
			return Promise.resolve()
		}
		proto.pause = function () { window.__paused += 1 }
		const loader = window.fetch
		window.fetch = (url, init) => {
			if (String(url) !== '/purifier/pet/manifest.json') return loader(url, init)
			window.__petReads += 1
			return window.__realFetch(url, init)
		}
		window.__pet = {
			state: () => {
				const root = document.querySelector('.dsh-purifier-pet')
				const elements = [...document.querySelectorAll('.dsh-purifier-pet-clip')]
				const front = document.querySelector('.dsh-purifier-pet-clip.dsh-purifier-pet-front')
				const back = elements.find((element) => element !== front) ?? null
				const style = root === null ? null : getComputedStyle(root)
				const rect = root === null ? null : root.getBoundingClientRect()
				let stored = null
				try {
					stored = JSON.parse(localStorage.getItem('purifier:pet-pos') ?? 'null')
				} catch {
					stored = 'denied'
				}
				return {
					mounted: root !== null,
					on: root === null ? false : root.hasAttribute('data-on'),
					display: style === null ? null : style.display,
					width: style === null ? null : style.width,
					ariaHidden: root === null ? null : root.getAttribute('aria-hidden'),
					left: root === null ? null : Number.parseFloat(root.style.left),
					top: root === null ? null : Number.parseFloat(root.style.top),
					box: rect === null ? null : { x: rect.left, y: rect.top, w: rect.width, h: rect.height },
					front: front === null ? null : front.dataset.clip ?? null,
					back: back === null ? null : back.dataset.clip ?? null,
					sources: elements.map((element) => element.getAttribute('src')),
					played: window.__played.slice(),
					paused: window.__paused,
					reads: window.__petReads,
					stored,
				}
			},
			hitCentre: () => {
				const rect = document.querySelector('.dsh-purifier-pet-hit').getBoundingClientRect()
				return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) }
			},
			at: (x, y) => {
				const element = document.elementFromPoint(x, y)
				return element === null ? null : String(element.className ?? element.tagName)
			},
			pump: () => {
				for (const element of document.querySelectorAll('.dsh-purifier-pet-clip')) element.dispatchEvent(new Event('canplay'))
			},
			end: () => {
				document.querySelector('.dsh-purifier-pet-clip.dsh-purifier-pet-front')?.dispatchEvent(new Event('ended'))
			},
			cancel: () => {
				document.querySelector('.dsh-purifier-pet-hit')?.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }))
			},
		}
	})
	await tab.addScriptTag({ content: MOUNT })
	await settle(tab)
	return { tab, errors }
}

/** Press the pet where its body is. */
async function press(tab) {
	const at = await tab.evaluate(() => window.__pet.hitCentre())
	await tab.mouse.move(at.x, at.y)
	await tab.mouse.down()
	await tab.mouse.up()
	await settle(tab)
}

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'], protocolTimeout: 120_000 })
let first
try {
	first = await open(browser)
	const one = await first.tab.evaluate(() => window.__pet.state())

	check('the pet stands in the page: one overlay, on, hidden from the tree', one.mounted && one.on && one.ariaHidden === 'true',
		`${one.mounted} / ${one.on} / ${one.ariaHidden}`)
	check('and is drawn at the knob\'s own width, in the clip\'s 16:9 frame',
		one.width === '190px' && one.box !== null && Math.abs(one.box.w / one.box.h - 16 / 9) < 0.02,
		`${one.width}, ${one.box?.w.toFixed(0)}x${one.box?.h.toFixed(0)}`)
	check('the manifest is read once, and the first clip is one of its idles',
		one.reads === 1 && urls.idle.includes(one.front),
		`${one.reads} read(s), front ${one.front}`)
	check('the element behind waits with the next clip already chosen',
		one.back !== null && allUrls.includes(one.back),
		`back ${one.back}`)

	// The handover: what is behind comes forward, and the frame it leaves is
	// handed a new clip rather than being unloaded.
	const behind = one.back
	await first.tab.evaluate(() => window.__pet.end())
	await settle(first.tab)
	const two = await first.tab.evaluate(() => window.__pet.state())
	check('an ended clip hands the frame to the one behind it', two.front === behind,
		`${behind} -> ${two.front}`)
	check('and the element it left is loaded with the clip after that', two.back !== null && allUrls.includes(two.back),
		`back ${two.back}`)

	// A press: the reaction pool, then back to the chain it interrupted.
	await press(first.tab)
	const three = await first.tab.evaluate(() => window.__pet.state())
	check('a press plays a click clip', urls.click.includes(three.front), `front ${three.front}`)
	check('and it starts the clip rather than only loading it', three.played.includes(three.front),
		`played ${three.played.length}`)
	await first.tab.evaluate(() => window.__pet.end())
	await settle(first.tab)
	const four = await first.tab.evaluate(() => window.__pet.state())
	check('the reaction hands the frame back to the chain', four.front !== null && !urls.click.includes(four.front),
		`front ${four.front}`)

	// A drag: the box follows the pointer, is remembered by the release, and is
	// not a press. The drag goes up and left because she starts 18px from the
	// corner and a box dragged past the edge would be clamped, which is a
	// different claim and one the corner rule already makes.
	const before = await first.tab.evaluate(() => window.__pet.state())
	const playedBefore = before.played.length
	const at = await first.tab.evaluate(() => window.__pet.hitCentre())
	await first.tab.mouse.move(at.x, at.y)
	await first.tab.mouse.down()
	await first.tab.mouse.move(at.x - 60, at.y - 20, { steps: 3 })
	await first.tab.mouse.move(at.x - 120, at.y - 40, { steps: 3 })
	await first.tab.mouse.up()
	await wait(120)
	const dragged = await first.tab.evaluate(() => window.__pet.state())
	check('a drag moves the box with the pointer',
		Math.abs(dragged.left - (before.left - 120)) <= 2 && Math.abs(dragged.top - (before.top - 40)) <= 2,
		`${before.left},${before.top} -> ${dragged.left},${dragged.top}`)
	check('a drag is not a press', dragged.played.length === playedBefore, `${playedBefore} -> ${dragged.played.length}`)
	check('the corner it was left in is remembered',
		dragged.stored !== null && dragged.stored !== 'denied'
		&& Math.abs(dragged.stored.x - dragged.left) <= 1 && Math.abs(dragged.stored.y - dragged.top) <= 1,
		JSON.stringify(dragged.stored))

	// A cancelled pointer is a drag that never happened: the old corner, and
	// nothing written over the one already stored.
	const storedBefore = dragged.stored
	const cancelled = await (async () => {
		const now = await first.tab.evaluate(() => window.__pet.hitCentre())
		await first.tab.mouse.move(now.x, now.y)
		await first.tab.mouse.down()
		await first.tab.mouse.move(now.x - 90, now.y - 30, { steps: 3 })
		await first.tab.evaluate(() => window.__pet.cancel())
		await first.tab.mouse.up()
		await wait(80)
		return first.tab.evaluate(() => window.__pet.state())
	})()
	check('a cancelled drag puts the box back where it began',
		Math.abs(cancelled.left - dragged.left) <= 1 && Math.abs(cancelled.top - dragged.top) <= 1,
		`${cancelled.left},${cancelled.top}`)
	check('and does not write over the corner already stored',
		JSON.stringify(cancelled.stored) === JSON.stringify(storedBefore),
		`${JSON.stringify(cancelled.stored)}`)

	// The remembered corner, in a window opened after the drag.
	await first.tab.close()
	const second = await open(browser)
	const remembered = await second.tab.evaluate(() => window.__pet.state())
	check('a new window stands her where she was left',
		remembered.stored !== null && remembered.stored !== 'denied'
		&& Math.abs(remembered.left - remembered.stored.x) <= 1 && Math.abs(remembered.top - remembered.stored.y) <= 1,
		`${remembered.left},${remembered.top} vs ${JSON.stringify(remembered.stored)}`)

	// The knob: off takes the box out of the page and stops the media, on brings
	// it back where it stood.
	const pausedBefore = remembered.paused
	await second.tab.evaluate(() => window.__project({ petEnabled: 0 }))
	await wait(80)
	const off = await second.tab.evaluate(() => window.__pet.state())
	check('the knob off takes the box out of the page',
		off.mounted && !off.on && off.display === 'none', `${off.on} / ${off.display}`)
	check('and pauses the clips it was playing', off.paused > pausedBefore, `${pausedBefore} -> ${off.paused}`)
	await second.tab.evaluate(() => window.__project({ petEnabled: 1 }))
	await settle(second.tab)
	const back = await second.tab.evaluate(() => window.__pet.state())
	check('and the knob on stands her back up, with the corner she had',
		back.on && back.display === 'block' && Math.abs(back.left - remembered.left) <= 1,
		`${back.display} @ ${back.left},${back.top}`)

	// A page that mounts with the switch already off asks for the manifest and
	// never for a clip.
	await second.tab.close()
	const offPage = await open(browser, { petEnabled: 0 })
	const offState = await offPage.tab.evaluate(() => window.__pet.state())
	check('a page mounting with the switch off reads the manifest and no clip',
		offState.reads === 1 && offState.front === null && offState.sources.every((src) => src === null),
		`${offState.reads} read(s), sources ${JSON.stringify(offState.sources)}`)
	check('and plays nothing', offState.played.length === 0, `${offState.played.length} play(s)`)

	// The hit area: the body answers, the corners of the frame do not.
	await offPage.tab.close()
	const hitPage = await open(browser)
	const hit = await hitPage.tab.evaluate(() => {
		const centre = window.__pet.hitCentre()
		const corner = window.__pet.state().box
		return {
			onBody: window.__pet.at(centre.x, centre.y),
			onCorner: window.__pet.at(Math.round(corner.x) + 2, Math.round(corner.y) + 2),
		}
	})
	check('the body answers a pointer', String(hit.onBody).includes('dsh-purifier-pet-hit'), String(hit.onBody))
	check('and the corner of the frame stays the page\'s',
		!String(hit.onCorner).includes('dsh-purifier-pet'), String(hit.onCorner))
	await hitPage.tab.close()

	// Reduced motion: her first frame, held; no second clip, no reaction.
	const stillPage = await open(browser, { petEnabled: 1 }, true)
	const still = await stillPage.tab.evaluate(() => window.__pet.state())
	check('under reduced motion the first frame is loaded and stood in front',
		still.on && still.front !== null && allUrls.includes(still.front), `front ${still.front}`)
	check('but it is never played, and no second clip is fetched',
		still.played.length === 0 && still.back === null, `${still.played.length} play(s), back ${still.back}`)
	await press(stillPage.tab)
	const stillPressed = await stillPage.tab.evaluate(() => window.__pet.state())
	check('and a press does not start anything',
		stillPressed.played.length === 0 && stillPressed.front === still.front,
		`${stillPressed.played.length} play(s), front ${stillPressed.front}`)
	check('the pet pages raise no errors',
		stillPage.errors.length === 0 && hitPage.errors.length === 0 && second.errors.length === 0 && first.errors.length === 0,
		[...stillPage.errors, ...hitPage.errors, ...second.errors, ...first.errors].join(' | '))
	await stillPage.tab.close()
} finally {
	await browser.close()
	server.close()
}

if (keep) console.log(`kept fixture origin: ${origin}`)
for (const line of lines) console.log(line)
console.log(
	failures.length === 0
		? `\nall ${lines.length} pet checks passed`
		: `\n${failures.length} of ${lines.length} pet checks failed`,
)
process.exit(failures.length === 0 ? 0 : 1)
