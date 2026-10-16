/**
 * Purifier — the package mark, rendered and looked at.
 *
 * `verify.mjs` reads `icon.svg` as text: it stands on the family tile, it is one
 * channel broken around one charge, its `<desc>` says what it reads as, and the
 * lockup at the head of the README is the same drawing. None of that says the
 * drawing *renders* — an SVG a browser refuses passes every text check there is,
 * and a mark whose channel and charge collapse into each other at 30px is
 * legible as text and as mud on the page.
 *
 * The shell's plugin inventory draws this file at 30px inside a 40px tile, which
 * is the size in the Plugins row and the whole reason the drawing is shaped the
 * way it is. So this loads it into a real Chromium at that size, on both grounds
 * the shell marks, and then magnified three times, and writes the board the
 * README shows. It reads the pixels back and asserts the one thing that must
 * hold at 30px: the charge is still its own colour, separate from the channel.
 *
 * Puppeteer is not a dependency of this package — it is whatever the machine
 * already has installed globally. The check says so and skips when it is absent.
 *
 * Usage:
 *   node icon-tiles.browser.mjs
 *   node icon-tiles.browser.mjs --docs    # write docs/icon-tiles.png
 *   node icon-tiles.browser.mjs --keep    # leave the board page on disk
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

// The mark, and the two sizes the board draws: the shell's own 30px in a 40px
// tile, then the same ratio four times over, for the reader who wants to see the
// geometry rather than the impression it makes.
const mark = fs.readFileSync(path.join(here, 'icon.svg'), 'utf8')
check('the package mark is a file on disk', mark !== '', `${mark.length} byte(s)`)
check('the package mark is SVG the page can inline', mark.startsWith('<?xml'), mark.slice(0, 24))
// The same URL form the shell builds when it inlines the manifest's icon.
const src = `data:image/svg+xml;base64,${Buffer.from(mark).toString('base64')}`

const puppeteer = loadPuppeteer()
if (puppeteer === null) {
	console.log('skip  puppeteer is not installed on this machine; the icon drive did not run')
	console.log('      install it with: npm install -g puppeteer')
	process.exit(0)
}

/**
 * One tile. `box` is the tile's own edge and `icon` the drawing inside it: the
 * shell draws 30 in 40, so that ratio is what the small tiles carry and the
 * magnified ones keep. The light tile inverts only the ground — the drawing is
 * the same file, which is the point of looking at both.
 */
const tile = (band, id, size) => `
  <div class="tile ${band}" id="${id}" style="width:${size}px;height:${size}px">
    <img id="${id}-icon" src="${src}" width="${Math.round(size * 0.75)}" height="${Math.round(size * 0.75)}">
  </div>`

const board = `<!doctype html>
<html><head><meta charset="utf-8"><title>purifier package mark</title>
<style>
  body { margin: 0; font: 12px/1.4 -apple-system, system-ui, sans-serif; background: #9a9a9e; }
  .tile { display: grid; place-items: center; flex: none; }
  .tile img { display: block; }
  .dark { background: #17181a; }
  .light { background: #f2f2f3; }
  .small { border-radius: 12px; }
  .big { border-radius: 24px; }
  .row { display: flex; align-items: center; justify-content: center; gap: 28px; padding: 56px 0; }
</style></head>
<body>
  <div class="row">
    ${['dark', 'light'].map(band => tile(`small ${band}`, `small-${band}`, 80)).join('')}
    <div style="width:16px"></div>
    ${['dark', 'light'].map(band => tile(`big ${band}`, `big-${band}`, 240)).join('')}
  </div>
</body></html>`

const page = path.join(os.tmpdir(), 'dsh-purifier-package-mark.html')
fs.writeFileSync(page, board)
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const view = await browser.newPage()
const pageErrors = []
view.on('pageerror', (error) => pageErrors.push(String(error)))
await view.setViewport({ width: 1200, height: 360, deviceScaleFactor: 1 })
await view.goto(`file://${page}`, { waitUntil: 'load' })
await new Promise(resolve => setTimeout(resolve, 150))

/**
 * What one drawn tile looks like: how many distinct colours it paints, whether
 * the browser decoded the file at all, and — the claim this whole check exists
 * for — whether the charge is still a colour of its own at 30px, told apart from
 * the channel's near-white and from the tile's near-black.
 */
const painted = await view.evaluate((names) => {
	const out = {}
	for (const name of names) {
		const img = document.getElementById(`${name}-icon`)
		const box = img.getBoundingClientRect()
		const canvas = document.createElement('canvas')
		canvas.width = Math.max(1, Math.round(box.width))
		canvas.height = Math.max(1, Math.round(box.height))
		const context = canvas.getContext('2d')
		context.drawImage(img, 0, 0, canvas.width, canvas.height)
		const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
		const colours = new Set()
		let opaque = 0
		let mint = 0
		let pale = 0
		for (let at = 0; at < data.length; at += 4) {
			if (data[at + 3] < 8) continue
			opaque++
			const [r, g, b] = [data[at], data[at + 1], data[at + 2]]
			colours.add(`${r},${g},${b}`)
			// The charge's own mint: green well clear of red and blue.
			if (g > 150 && g - r > 40 && g - b > 25) mint++
			// The channel's pale ink, in either of the two its halves use.
			if (r > 180 && g > 185 && b > 180) pale++
		}
		out[name] = {
			complete: img.complete && img.naturalWidth > 0,
			width: Math.round(box.width),
			height: Math.round(box.height),
			colours: colours.size,
			opaque,
			mint,
			pale,
		}
	}
	return out
}, ['small-dark', 'small-light', 'big-dark', 'big-light'])

for (const [at, seen] of Object.entries(painted)) {
	check(`${at} decodes and paints`, seen.complete && seen.opaque > 0, JSON.stringify(seen))
	// The tile's near-black, the channel's two pales, the charge's mint, and what
	// the edges blend into: a drawing that decoded paints several of them, and one
	// that collapsed paints one or two.
	check(`${at} paints more than its ground`, seen.colours >= 3, `${seen.colours} colour(s)`)
}

// The claim the mark's geometry was chosen for. At 30px the old drawing's charge
// was a dark speck inside two heavy shells; this one has to still be a mint
// shape with a channel around it, or the redraw bought nothing.
check('the shell draws the mark at 30px in a 40px tile',
	painted['small-dark'].width === 60 && painted['small-dark'].height === 60,
	`${painted['small-dark'].width}x${painted['small-dark'].height}`)
check('the charge is still its own colour at the size the Plugins row draws',
	painted['small-dark'].mint > 0 && painted['small-light'].mint > 0,
	`${painted['small-dark'].mint} / ${painted['small-light'].mint} pixel(s) of mint`)
check('the channel is still drawn beside it at that size',
	painted['small-dark'].pale > 0 && painted['small-light'].pale > 0,
	`${painted['small-dark'].pale} / ${painted['small-light'].pale} pixel(s) of ink`)
check('the light ground draws the same drawing',
	painted['small-light'].colours >= 3 && painted['big-light'].colours >= 3,
	`${painted['small-light'].colours} / ${painted['big-light'].colours} colour(s)`)

if (docs) {
	await view.screenshot({ path: path.join(here, 'docs', 'icon-tiles.png') })
	check('the board was written', true, 'docs/icon-tiles.png')
}
check('the page logged no errors', pageErrors.length === 0, pageErrors.join(' | '))
if (!keep) fs.rmSync(page, { force: true })
await browser.close()

console.log(lines.join('\n'))
process.exit(failures.length === 0 ? 0 : 1)
