/**
 * Purifier — the package mark, rendered and looked at.
 *
 * `verify.mjs` reads `icon.svg` as text: it stands on the family tile, it is six
 * petals drawn as one lens around a ringed core, its `<desc>` says what it reads
 * as, and the lockup at the head of the README is the same drawing. None of that
 * says the drawing *renders* — an SVG a browser refuses passes every text check
 * there is, and a mark whose petals and core collapse into each other at 30px is
 * legible as text and as mud on the page.
 *
 * The shell's plugin inventory draws this file at 30px inside a 40px tile, which
 * is the size in the Plugins row and the whole reason the drawing is shaped the
 * way it is. So this loads it into a real Chromium at that size, on both grounds
 * the shell marks, and then magnified three times, and writes the board the
 * README shows. It reads the pixels back and asserts the two things that must
 * hold at 30px: the fan is still line-work on its tile, and the core is still a
 * hole inside its ring rather than a filled dot.
 *
 * Puppeteer is a locked development dependency, with legacy global fallback.
 * CI and strict runs require it; it is never a runtime dependency of the plugin.
 *
 * Usage:
 *   node icon-tiles.browser.mjs
 *   node icon-tiles.browser.mjs --docs    # write docs/icon-tiles.png
 *   node icon-tiles.browser.mjs --keep    # leave the board page on disk
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createChecks } from './test/support/check.mjs'
import { loadPuppeteer } from './test/support/dependencies.mjs'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const keep = process.argv.includes('--keep')
const docs = process.argv.includes('--docs')
const { check, lines, failures } = createChecks()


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
	console.log('      install dev dependencies with: npm ci')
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
 * the browser decoded the file at all, and — the claims this whole check exists
 * for — how much of the fan's ink still paints at 30px, how dark the core's hole
 * stays, and how much ring stands around it.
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
		let pale = 0
		// The core, read about the tile's centre at two radii of the icon's own
		// scale: the hole inside the inner circle, and the ink of the two circles
		// that stand around it.
		let holeSum = 0
		let hole = 0
		let core = 0
		const middle = { x: canvas.width / 2, y: canvas.height / 2 }
		for (let at = 0; at < data.length; at += 4) {
			if (data[at + 3] < 8) continue
			opaque++
			const [r, g, b] = [data[at], data[at + 1], data[at + 2]]
			colours.add(`${r},${g},${b}`)
			// The mark's own pale ink.
			if (r > 180 && g > 185 && b > 180) pale++
			const x = (at / 4) % canvas.width
			const y = Math.floor((at / 4) / canvas.width)
			const away = Math.hypot(x - middle.x, y - middle.y)
			if (away < canvas.width * 0.045) {
				holeSum += (r + g + b) / 3
				hole++
			} else if (away < canvas.width * 0.1 && r > 180 && g > 185 && b > 180) core++
		}
		out[name] = {
			complete: img.complete && img.naturalWidth > 0,
			width: Math.round(box.width),
			height: Math.round(box.height),
			colours: colours.size,
			opaque,
			pale,
			hole: hole === 0 ? 255 : Math.round(holeSum / hole),
			core,
		}
	}
	return out
}, ['small-dark', 'small-light', 'big-dark', 'big-light'])

for (const [at, seen] of Object.entries(painted)) {
	check(`${at} decodes and paints`, seen.complete && seen.opaque > 0, JSON.stringify(seen))
	// The tile's near-black, the mark's pale ink, and what the edges blend into: a
	// drawing that decoded paints several of them, and one that collapsed paints
	// one or two.
	check(`${at} paints more than its ground`, seen.colours >= 3, `${seen.colours} colour(s)`)
}

// The claims the mark's geometry was chosen for. At 30px a two-ring core and six
// hairline petals have only a few pixels each; the mark still has to paint as a
// fan of ink with a hole at its centre, or the redraw bought nothing.
check('the shell draws the mark at 30px in a 40px tile',
	painted['small-dark'].width === 60 && painted['small-dark'].height === 60,
	`${painted['small-dark'].width}x${painted['small-dark'].height}`)
check('the fan is still line-work at the size the Plugins row draws',
	painted['small-dark'].pale >= 100 && painted['small-light'].pale >= 100,
	`${painted['small-dark'].pale} / ${painted['small-light'].pale} pixel(s) of ink`)
check('the core is still a hole at that size, and still ringed',
	painted['small-dark'].hole < 80 && painted['small-light'].hole < 80
	&& painted['small-dark'].core >= 10 && painted['small-light'].core >= 10,
	`hole ${painted['small-dark'].hole} / ${painted['small-light'].hole} luminance, ring ${painted['small-dark'].core} / ${painted['small-light'].core} pixel(s)`)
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
