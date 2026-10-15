/**
 * The mode marks, rendered and looked at.
 *
 * `verify.mjs` reads the files as text: they resolve, they stand on the family
 * tile and carry an ink of their own, they are told apart by it, and the copy
 * the client overlay draws in the app is the same drawing. None of that says the
 * drawings *render* — an SVG a browser refuses, or one whose shapes are all the
 * colour of the tile, passes every text check there is. This loads each mark
 * into a real Chromium at the three sizes the app actually draws it (40px in
 * the Plugins row, 32px on a card, 20px in a list), reads the pixels back, and
 * writes the board the README shows.
 *
 * The roster is the shell's own four presets and then this bundle's three: the
 * four have no Loader row this bundle owns, so their mark is drawn by the
 * client overlay rather than by a row icon, and the file is the same either way.
 *
 * Puppeteer is not a dependency of this package — it is whatever the machine
 * already has installed globally. The check says so and skips when it is absent.
 *
 * Usage:
 *   node preset-icons.browser.mjs
 *   node preset-icons.browser.mjs --docs    # write docs/preset-icons.png
 *   node preset-icons.browser.mjs --keep    # leave the board page on disk
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const keep = process.argv.includes('--keep')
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

/** Find a puppeteer this machine already has. */
function loadPuppeteer() {
	const roots = []
	try {
		roots.push(execFileSync('npm', ['root', '-g'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim())
	} catch { /* npm is not on PATH; the other root may still answer. */ }
	roots.push(path.join(process.env.HOME ?? '', '.dsh', 'profiles', 'node_modules'))
	for (const root of roots) {
		if (root === '' || !fs.existsSync(path.join(root, 'puppeteer', 'package.json'))) continue
		try {
			return createRequire(path.join(root, 'anchor.cjs'))('puppeteer')
		} catch { /* try the next root */ }
	}
	return null
}

// The whole roster the bundle can draw a mark for, in the order the picker
// lists it: the shell's own four presets first, then the three this bundle
// declares. `standard`, `ptc`, `minimal` and `cordis` are the shipped ids — the
// bundle owns no row for them, so their mark is drawn by the client overlay and
// never rides a Loader row; the file is the same either way.
const ids = ['standard', 'ptc', 'minimal', 'cordis', 'protoss', 'zerg', 'terran']
// The icons go in as data URLs rather than file paths: an `img` loaded from
// `file://` taints a canvas, and reading the pixels back is the whole point.
const icons = ids.map((id) => {
	const at = path.join(here, 'lib', 'presets', id, 'icon.svg')
	const bytes = fs.existsSync(at) ? fs.readFileSync(at) : Buffer.alloc(0)
	return { id, at, src: `data:image/svg+xml;base64,${bytes.toString('base64')}`, bytes }
})
check('every mode has an icon file on disk', icons.every(icon => fs.existsSync(icon.at)), icons.map(icon => icon.id).join(', '))
check('every icon is SVG the page can inline', icons.every(icon => icon.bytes.toString('utf8').startsWith('<?xml')),
	icons.map(icon => `${icon.id}:${icon.bytes.length}`).join(', '))

/**
 * The same drawings the way the client overlay draws them.
 *
 * The overlay does not read files: it carries each drawing as a literal and puts
 * it in an `img` as `data:image/svg+xml;charset=utf-8,` and the percent-encoded
 * text. That is a different URL form from the base64 the board above uses, and a
 * form nothing else in this bundle travels by — so it is rendered here, at the
 * two sizes the surfaces take, and read back. The ink alone is the glyph:
 * everything below the drawing's own `<!-- ink -->` seam, which is what the chip
 * and the session header wear. The seam is what lets one rule read both
 * families — the shell's four put their ink under the purifier core's brackets,
 * this bundle's three put theirs under their menu rows — without either shape
 * having to be guessed at.
 */
const asTheAppDrawsIt = icons.map((icon) => {
	const text = icon.bytes.toString('utf8').trimEnd()
	const marker = '<!-- ink -->'
	const ink = text.slice(text.indexOf(marker) + marker.length, text.lastIndexOf('</svg>')).trim()
	const glyph = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">${ink}</svg>`
	return {
		id: icon.id,
		tile: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`,
		glyph: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(glyph)}`,
	}
})

const puppeteer = loadPuppeteer()
if (puppeteer === null) {
	console.log('skip  puppeteer is not installed on this machine; the icon drive did not run')
	console.log('      install it with: npm install -g puppeteer')
	process.exit(0)
}

/** One mode's row on the board: the name, then the three sizes the app draws. */
const row = (icon, band) => `
  <div class="row">
    <div class="name">${icon.id}</div>
    <div class="col"><div class="tile" style="width:52px;height:52px"><img id="${band}-${icon.id}-40" src="${icon.src}" width="40" height="40"></div></div>
    <div class="col"><div class="tile" style="width:44px;height:44px"><img id="${band}-${icon.id}-32" src="${icon.src}" width="32" height="32"></div></div>
    <div class="col"><div class="tile" style="width:28px;height:28px"><img id="${band}-${icon.id}-20" src="${icon.src}" width="20" height="20"></div></div>
    <div class="cap">40 · 32 · 20px</div>
  </div>`

/**
 * The rules a mark is drawn by, out of the artifact rather than out of this
 * drive: the sheet fragment that names the mark class, evaluated with the three
 * names it interpolates. A rename in the fragment fails this drive loudly
 * instead of quietly testing a copy of the rules that no longer ships.
 */
const markSheet = (() => {
	const source = fs.readFileSync(path.join(here, 'lib', 'client.js'), 'utf8')
	const fragment = [...source.matchAll(/sheet\(\(\) => `([\s\S]*?)`\)/g)]
		.map(match => match[1])
		// The fragment interpolates the class name rather than carrying it, so the
		// interpolation is what identifies it in the artifact.
		.find(body => body.includes('${MARK_CLASS}'))
	if (fragment === undefined) return ''
	return new Function('MARK_CLASS', 'MARK_ATTRIBUTE', 'MARK_OFF_ATTRIBUTE', `return \`${fragment}\``)('dsh-purifier-mode', 'data-purifier-mark', 'data-purifier-glyph-off')
})()
check('the artifact carries the rules a mark is drawn by',
	markSheet.includes('dsh-purifier-mode-tile') && markSheet.includes('data-purifier-glyph-off'),
	`${markSheet.length} byte(s)`)

/**
 * One mode drawn the way a surface draws it: a list row, whose name carries the
 * tile on the text's baseline, and a glyph box, which is the shell's own generic
 * mark stood aside with the chip's ink beside it.
 */
const appRow = (mode) => `
  <div class="line">
    <span class="itemName"><img id="app-${mode.id}-tile" class="dsh-purifier-mode-tile" data-purifier-mark="${mode.id}:tile" src="${mode.tile}" alt="">${mode.id}</span>
    <span class="seatLabel" style="display:inline-flex;align-items:center;gap:4px"><svg data-purifier-glyph-off width="14" height="14" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#8a8a8a"/></svg><img id="app-${mode.id}-glyph" class="dsh-purifier-mode-glyph" data-purifier-mark="${mode.id}:glyph" src="${mode.glyph}" alt="">${mode.id}</span>
  </div>`

/** The board: every mark at the three sizes the app draws it, on both readings,
 * and then the two surfaces that draw one, in the artifact's own rules. */
const board = `<!doctype html>
<html><head><meta charset="utf-8"><title>purifier modes</title>
<style>
  body { margin: 0; font: 12px/1.4 -apple-system, system-ui, sans-serif; }
  .band { padding: 18px 24px; }
  .dark { background: #17181a; color: #e8e8ea; }
  .light { background: #f2f2f3; color: #1c1c1e; }
  .row { display: flex; align-items: center; gap: 20px; height: 60px; }
  .row img { display: block; }
  .col { display: grid; justify-items: center; gap: 6px; }
  .name { width: 76px; font-weight: 600; }
  .cap { opacity: .5; }
  .tile { display: grid; place-items: center; border-radius: 11px; }
  .dark .tile { background: #ffffff12; }
  .light .tile { background: #0000000a; }
  .line { display: flex; align-items: center; gap: 26px; height: 26px; font-size: 13px; }
  .itemName { width: 180px; }
${markSheet}
</style></head>
<body>
  ${['dark', 'light'].map(band => `<div class="band ${band}">
    ${icons.map(icon => row(icon, band)).join('')}
  </div>`).join('')}
  <div class="band dark">
    ${asTheAppDrawsIt.map(appRow).join('')}
  </div>
</body></html>`

const page = path.join(os.tmpdir(), 'dsh-purifier-mode-icons.html')
fs.writeFileSync(page, board)
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const view = await browser.newPage()
const pageErrors = []
view.on('pageerror', (error) => pageErrors.push(String(error)))
await view.setViewport({ width: 720, height: 900, deviceScaleFactor: 1 })
await view.goto(`file://${page}`, { waitUntil: 'load' })
await new Promise(resolve => setTimeout(resolve, 150))

/**
 * What one drawn icon looks like: how many distinct colours it paints, and
 * whether any pixel carries the tile's own near-black. A drawing that decoded
 * paints its ink; a drawing the browser refused paints nothing.
 */
const painted = await view.evaluate((names) => {
	const out = {}
	for (const band of ['dark', 'light']) {
		for (const id of names) {
			for (const size of [40, 32, 20]) {
				const img = document.getElementById(`${band}-${id}-${size}`)
				const canvas = document.createElement('canvas')
				canvas.width = size
				canvas.height = size
				const context = canvas.getContext('2d')
				context.drawImage(img, 0, 0, size, size)
				const { data } = context.getImageData(0, 0, size, size)
				const colours = new Set()
				let opaque = 0
				for (let at = 0; at < data.length; at += 4) {
					if (data[at + 3] < 8) continue
					opaque++
					colours.add(`${data[at]},${data[at + 1]},${data[at + 2]}`)
				}
				out[`${band}-${id}-${size}`] = { colours: colours.size, opaque, complete: img.complete && img.naturalWidth > 0 }
			}
		}
	}
	return out
}, ids)

for (const [at, seen] of Object.entries(painted)) {
	// A mode's mark is the family tile plus an ink of its own: the tile's
	// near-black, the ink's accent, and what the two blend into along every edge.
	// A drawing that paints fewer than three colours painted nothing of its own.
	check(`${at} decodes and paints`, seen.complete && seen.opaque > 0, JSON.stringify(seen))
	check(`${at} paints more than its tile`, seen.colours >= 3, `${seen.colours} colour(s)`)
}
/**
 * What the two surfaces draw: the sizes the artifact's own rules give them, the
 * pixels each paints, and the one thing a mark must never do — leave the shell's
 * generic glyph showing beside it.
 */
const surfaces = await view.evaluate((names) => {
	const out = {}
	for (const name of names) {
		for (const kind of ['tile', 'glyph']) {
			const img = document.getElementById(`app-${name}-${kind}`)
			const box = img.getBoundingClientRect()
			const canvas = document.createElement('canvas')
			canvas.width = Math.max(1, Math.round(box.width))
			canvas.height = Math.max(1, Math.round(box.height))
			const context = canvas.getContext('2d')
			context.drawImage(img, 0, 0, canvas.width, canvas.height)
			const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
			const colours = new Set()
			let opaque = 0
			for (let at = 0; at < data.length; at += 4) {
				if (data[at + 3] < 8) continue
				opaque++
				colours.add(`${data[at]},${data[at + 1]},${data[at + 2]}`)
			}
			out[`${name}-${kind}`] = {
				complete: img.complete && img.naturalWidth > 0,
				width: Math.round(box.width),
				height: Math.round(box.height),
				colours: colours.size,
				opaque,
			}
		}
	}
	return {
		out,
		stood: [...document.querySelectorAll('svg[data-purifier-glyph-off]')].map(svg => getComputedStyle(svg).display),
		tileBox: getComputedStyle(document.getElementById(`app-${names[0]}-tile`)).borderRadius,
	}
}, ids)

for (const [at, seen] of Object.entries(surfaces.out)) {
	check(`a surface draws ${at}`, seen.complete && seen.opaque > 0, JSON.stringify(seen))
	check(`${at} is the size the rules give it`,
		seen.width === (at.endsWith('-tile') ? 18 : 14) && seen.height === (at.endsWith('-tile') ? 18 : 14),
		`${seen.width}x${seen.height}`)
	check(`${at} paints its own drawing`, seen.colours >= (at.endsWith('-tile') ? 3 : 2), `${seen.colours} colour(s)`)
}
check('a mark rounds its corners on the text baseline', surfaces.tileBox === '5px', surfaces.tileBox)
check('the shell\'s own glyph is hidden wherever a mark took its box',
	surfaces.stood.length === ids.length && surfaces.stood.every(display => display === 'none'),
	surfaces.stood.join(', '))
check('the seven marks are seven different readings of the tile',
	new Set(ids.map(id => JSON.stringify(painted[`dark-${id}-40`]))).size === ids.length,
	ids.map(id => `${id}:${painted[`dark-${id}-40`].colours}`).join(', '))
check('a mark still reads at the smallest size the app draws it',
	ids.every(id => painted[`dark-${id}-20`].colours >= 3), ids.map(id => `${id}:${painted[`dark-${id}-20`].colours}`).join(', '))

if (docs) {
	await view.screenshot({ path: path.join(here, 'docs', 'preset-icons.png'), fullPage: true })
	check('the board was written', true, 'docs/preset-icons.png')
}
check('the page logged no errors', pageErrors.length === 0, pageErrors.join(' | '))
if (!keep) fs.rmSync(page, { force: true })
await browser.close()

console.log(lines.join('\n'))
console.log(failures.length === 0
	? `\nicons: all ${lines.length} checks passed`
	: `\nicons: ${failures.length} of ${lines.length} checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
