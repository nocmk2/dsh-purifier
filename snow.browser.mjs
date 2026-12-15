/**
 * Snowfall and composer-frost browser drive for this bundle.
 *
 * Verifies the real Canvas 2D rendering in Chromium: falling snowflakes above
 * the composer, the sculpted snow drift along `[data-composer-card]`'s rounded
 * top edge, dendritic frost crystals and rime concentrated in the card's
 * top-right and bottom-left corners while leaving the centre typing area
 * unobstructed, live `snowFrost` and `snowEnabled` updates, light-theme
 * adaptation, and `prefers-reduced-motion: reduce`.
 *
 * Usage:
 *   node snow.browser.mjs
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createChecks } from './test/support/check.mjs'
import { loadPuppeteer } from './test/support/dependencies.mjs'
import { BOOT } from './test/browser/boot.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const { check, lines, failures } = createChecks()

function fixture() {
	return `<!doctype html>
<html data-platform="darwin"><head><meta charset="utf-8"><title>snow</title>
<style>
  :root {
    --dsw-radius-xl: 20px;
    --dsw-alias-bg-base: #0d0e12;
    --dsw-alias-bg-layer-2: #181a20;
    --dsw-alias-border-l3: rgba(255, 255, 255, 0.12);
    --dsw-alias-label-primary: #f2f3f7;
    --dsw-alias-label-tertiary: #8a8f9d;
  }
  * { box-sizing: border-box; }
  html, body { height: 100%; margin: 0; }
  body {
    background: var(--dsw-alias-bg-base);
    color: var(--dsw-alias-label-primary);
    font: 14px/22px -apple-system, BlinkMacSystemFont, sans-serif;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 56px;
  }
  body.light {
    --dsw-alias-bg-base: #f4f6f9;
    --dsw-alias-bg-layer-2: #ffffff;
    --dsw-alias-border-l3: rgba(15, 23, 42, 0.12);
    --dsw-alias-label-primary: #12151b;
  }
  [data-composer-card] {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 780px;
    min-height: 132px;
    padding: 16px 16px 10px;
    border-radius: var(--dsw-radius-xl);
    background: var(--dsw-alias-bg-layer-2);
    border: 1px solid var(--dsw-alias-border-l3);
  }
  [data-composer-input] {
    padding: 4px 10px 0 8px;
    font-size: 16px;
    line-height: 24px;
    min-height: 44px;
    color: var(--dsw-alias-label-tertiary);
    outline: none;
  }
  .probe_card_fixture {
    position: fixed;
    top: 18px;
    left: 32px;
    width: 272px;
    height: 76px;
    border-radius: 16px;
    background: var(--dsw-alias-bg-layer-2);
    border: 1px solid var(--dsw-alias-border-l3);
  }
  [data-probe-button] {
    position: fixed;
    top: 18px;
    right: 32px;
    width: 96px;
    height: 36px;
    border-radius: 12px;
    border: 1px solid var(--dsw-alias-border-l3);
    background: var(--dsw-alias-bg-layer-2);
    color: var(--dsw-alias-label-primary);
    font: inherit;
  }
  .probe_composer_seat {
    position: relative;
    z-index: 7;
    display: flex;
    justify-content: center;
    width: 100%;
  }
  .cindy-pet {
    position: fixed;
    top: 112px;
    left: 180px;
    z-index: 40;
    width: 320px;
    height: 140px;
    pointer-events: none;
  }
  .cindy-pet-hit {
    position: absolute;
    inset: 5%;
    border-radius: 50%;
  }
</style>
</head>
<body data-ds-dark-theme="">
  <svg class="dsh-purifier-bot" aria-hidden="true" width="24" height="24" style="position: fixed; left: 20px; top: 20px"></svg>
  <span data-composer-stat="activity" style="display: none"></span>
  <div class="probe_card_fixture" data-probe-card=""></div>
  <button type="button" data-probe-button>Snow</button>
  <div class="cindy-pet" data-on><div class="cindy-pet-hit"></div></div>
  <div class="probe_composer_seat">
    <div data-composer-card="">
      <div data-composer-input contenteditable="true" role="textbox" aria-multiline="true"><p>Ask anything</p></div>
    </div>
  </div>
</body></html>`
}

const MOUNT = `(() => {
	const react = { useRef: () => ({ current: null }), useEffect: () => {}, useLayoutEffect: () => {}, useState: (value) => [typeof value === 'function' ? value() : value, () => {}], useId: () => ':r0:', useCallback: (value) => value }
	const api = window.__row.factory((name) => {
		if (name === 'react') return react
		if (name === 'react/jsx-runtime') return { jsx: () => null, jsxs: () => null }
		throw new Error('unexpected require: ' + name)
	})
	let snapshot = { value: { snowEnabled: 1, snowFrost: 100 }, revision: 1, writable: true }
	const listeners = new Set()
	const scope = {
		getSnapshot: () => snapshot,
		subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn) },
		mutate: () => Promise.resolve(true),
	}
	const disposers = []
	const ctx = {
		effect: (callback) => {
			const dispose = callback(ctx)
			if (typeof dispose === 'function') disposers.push(dispose)
			return dispose ?? (() => {})
		},
		inject: (deps, callback) => {
			if (deps.includes('configForms')) callback(ctx)
			return () => {}
		},
		get: (name) => (name === 'configForms' ? { get: (ns) => (ns === 'purifier' ? scope : undefined), whileServed: () => () => {} } : undefined),
		slots: { inject: () => () => {}, register: (options, occupant) => ({ options, occupant }) },
	}
	window.__project = (next) => {
		snapshot = { ...snapshot, value: { ...snapshot.value, ...next }, revision: snapshot.revision + 1 }
		for (const fn of [...listeners]) fn()
	}
	window.__disposeAll = () => { while (disposers.length > 0) disposers.pop()() }
	api.apply(ctx)
	return true
})()`

/** Sample inked pixels inside a CSS-pixel rectangle on `.dsh-purifier-snow`. */
const SAMPLE = `(rect) => {
	const canvas = document.querySelector('canvas.dsh-purifier-snow')
	if (canvas === null) return null
	const dpr = canvas.width / Math.max(1, window.innerWidth)
	const x = Math.max(0, Math.floor(rect.x * dpr))
	const y = Math.max(0, Math.floor(rect.y * dpr))
	const w = Math.max(1, Math.min(canvas.width - x, Math.floor(rect.w * dpr)))
	const h = Math.max(1, Math.min(canvas.height - y, Math.floor(rect.h * dpr)))
	const { data } = canvas.getContext('2d').getImageData(x, y, w, h)
	let inked = 0
	let rSum = 0
	let bSum = 0
	let alphaSum = 0
	let signature = 0
	for (let i = 0; i < data.length; i += 4) {
		const a = data[i + 3]
		if (a < 10) continue
		inked += 1
		rSum += data[i]
		bSum += data[i + 2]
		alphaSum += a
		signature = (signature + ((i * 31 + a) | 0)) & 0x7fffffff
	}
	return {
		inked,
		meanR: inked === 0 ? 0 : Math.round(rSum / inked),
		meanB: inked === 0 ? 0 : Math.round(bSum / inked),
		alphaSum,
		signature,
	}
}`

const puppeteer = loadPuppeteer()
if (puppeteer === null) {
	console.log('skip  puppeteer is not installed on this machine; the snow drive did not run')
	process.exit(0)
}

const pageFile = path.join(os.tmpdir(), 'dsh-purifier-snow.html')
fs.writeFileSync(pageFile, fixture())
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'], protocolTimeout: 60_000 })

try {
	const tab = await browser.newPage()
	const errors = []
	tab.on('pageerror', (error) => errors.push(String(error)))
	tab.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
	await tab.setViewport({ width: 1000, height: 480, deviceScaleFactor: 2 })
	await tab.goto(`file://${pageFile}`, { waitUntil: 'load' })
	// Drive requestAnimationFrame deterministically, the way verify.browser.mjs
	// drives the loader orb, so headless Chromium never stalls on a throttled
	// compositor and consecutive frames step by an exact interval.
	await tab.evaluate(() => {
		let next = 1
		const pending = new Map()
		window.__clock = 1000
		window.requestAnimationFrame = (callback) => { const id = next++; pending.set(id, callback); return id }
		window.cancelAnimationFrame = (id) => { pending.delete(id) }
		window.__pump = (frames, step = 40) => {
			for (let at = 0; at < frames; at += 1) {
				window.__clock += step
				const due = [...pending.values()]
				pending.clear()
				for (const callback of due) callback(window.__clock)
			}
		}
	})
	// Record the radius of every main-canvas snowflake, whether it is drawn as a
	// small arc or as a sprite. Frost glints and snow caps live inside card
	// rectangles, so excluding every card leaves the falling snow alone.
	await tab.evaluate(() => {
		window.__snowRadii = []
		const outsideCard = (x, y, w, h) => {
			const cx = x + w * 0.5
			const cy = y + h * 0.5
			return [...document.querySelectorAll('[data-composer-card], [class*="_card_"], [class*="Card_"]')].every((card) => {
				const r = card.getBoundingClientRect()
				return cx < r.left || cx > r.right || cy < r.top || cy > r.bottom
			})
		}
		const arc = CanvasRenderingContext2D.prototype.arc
		CanvasRenderingContext2D.prototype.arc = function (x, y, radius, ...rest) {
			if (this.canvas?.className === 'dsh-purifier-snow' && outsideCard(x, y, 0, 0)) window.__snowRadii.push(radius)
			return arc.call(this, x, y, radius, ...rest)
		}
		const drawImage = CanvasRenderingContext2D.prototype.drawImage
		CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
			if (this.canvas?.className === 'dsh-purifier-snow' && args.length === 4 && args[2] < 12
				&& outsideCard(args[0], args[1], args[2], args[3])) {
				window.__snowRadii.push(args[2] / 3.3)
			}
			return drawImage.call(this, image, ...args)
		}
	})
	await tab.addScriptTag({ content: BOOT })
	await tab.addScriptTag({ path: path.join(here, 'lib', 'client.js') })
	await tab.addScriptTag({ content: MOUNT })

	/** The snow bot's centre, state and computed dress, read from the DOM. */
	const readBot = () => tab.evaluate(() => {
		const node = document.querySelector('.dsh-purifier-snow-bot')
		if (node === null) return { present: false }
		const style = getComputedStyle(node)
		const matrix = /^matrix\(([^)]+)\)$/.exec(style.transform)
		const values = matrix === null ? [] : matrix[1].split(',').map(Number)
		const brand = document.querySelector('.dsh-purifier-bot').getBoundingClientRect()
		const card = document.querySelector('[data-composer-card]').getBoundingClientRect()
		return {
			present: true,
			hidden: node.getAttribute('aria-hidden'),
			position: style.position,
			pointer: style.pointerEvents,
			zIndex: style.zIndex,
			appRegion: style.getPropertyValue('-webkit-app-region'),
			state: node.getAttribute('data-snow-state'),
			cap: Number(node.style.getPropertyValue('--dsh-purifier-snow-cap') || 0),
			transform: style.transform,
			x: values[4],
			y: values[5],
			brand: { x: brand.left + brand.width / 2, y: brand.top + brand.height / 2 },
			card: { left: card.left, right: card.right, top: card.top, bottom: card.bottom },
		}
	})

	const botLaunch = await readBot()
	await tab.evaluate(() => {
		window.__petSnowHits = 0
		window.__petSnowDetail = null
		document.querySelector('.cindy-pet').addEventListener('purifier:snow-hit', (event) => {
			window.__petSnowHits += 1
			window.__petSnowDetail = event.detail
		})
	})
	await tab.evaluate(() => window.__pump(20, 50))
	const botLeap = await readBot()

	const info = await tab.evaluate(() => {
		const canvas = document.querySelector('canvas.dsh-purifier-snow')
		const card = document.querySelector('[data-composer-card]').getBoundingClientRect()
		if (canvas === null) return { canvas: null, card }
		const style = getComputedStyle(canvas)
		return {
			canvas: {
				hidden: canvas.getAttribute('aria-hidden'),
				position: style.position,
				pointer: style.pointerEvents,
				zIndex: style.zIndex,
				appRegion: style.getPropertyValue('-webkit-app-region'),
				backing: `${canvas.width}x${canvas.height}`,
			},
			card: { x: card.left, y: card.top, w: card.width, h: card.height },
		}
	})
	check('one aria-hidden fixed snowfall canvas mounts outside the pointer path',
		info.canvas !== null && info.canvas.hidden === 'true' && info.canvas.position === 'fixed'
			&& info.canvas.pointer === 'none' && info.canvas.zIndex === '8'
			&& info.canvas.appRegion === 'none' && info.canvas.backing === '2000x960',
		JSON.stringify(info.canvas))

	const petHits = await tab.evaluate(() => ({ count: window.__petSnowHits, detail: window.__petSnowDetail }))
	check('snowflakes entering the pet body notify the pet bundle',
		petHits.count > 0 && Number.isFinite(petHits.detail?.x) && Number.isFinite(petHits.detail?.y),
		`${petHits.count} hit(s), detail=${JSON.stringify(petHits.detail)}`)

	// The little brand bot leaves its sidebar mark, hops into the snow on the
	// composer's top drift, patrols it and gathers a cap of snow.
	await tab.evaluate(() => window.__pump(24, 50))
	const botPlay = await readBot()
	await tab.evaluate(() => window.__pump(84, 50))
	const botCap = await readBot()
	check('a snow-playing copy of the brand bot mounts with the snowfall',
		botLaunch.present && botLaunch.state === 'playing' && botLaunch.hidden === 'true'
			&& botLaunch.position === 'fixed' && botLaunch.pointer === 'none'
			&& botLaunch.zIndex === '8' && botLaunch.appRegion === 'none',
		JSON.stringify({ ...botLaunch, transform: undefined }))
	check('it starts on the sidebar brand mark it came from',
		Math.abs(botLaunch.x - botLaunch.brand.x) <= 1 && Math.abs(botLaunch.y - botLaunch.brand.y) <= 1,
		`bot ${botLaunch.x?.toFixed(1)},${botLaunch.y?.toFixed(1)} vs mark ${botLaunch.brand?.x},${botLaunch.brand?.y}`)
	check('it hops out of the mark toward the snow on the composer card',
		Number.isFinite(botLeap.x) && Number.isFinite(botLeap.y)
			&& Math.hypot(botLeap.x - botLaunch.brand.x, botLeap.y - botLaunch.brand.y) > 100
			&& botPlay.x > botPlay.card.left && botPlay.x < botPlay.card.right
			&& botPlay.y < botPlay.card.top && botPlay.y > botPlay.card.top - 42,
		`launch ${botLaunch.x?.toFixed(1)},${botLaunch.y?.toFixed(1)} → leap ${botLeap.x?.toFixed(1)},${botLeap.y?.toFixed(1)} → play ${botPlay.x?.toFixed(1)},${botPlay.y?.toFixed(1)} (card top ${botPlay.card?.top})`)
	check('it patrols the snow drift and gathers a snow cap while playing',
		Math.abs(botCap.x - botPlay.x) > 8 && botCap.cap > 0.55 && botCap.state === 'playing',
		`moved ${Math.abs(botCap.x - botPlay.x).toFixed(1)}px, cap ${botCap.cap}`)

	const sample = (rect) => tab.evaluate(new Function('rect', `return (${SAMPLE})(rect)`), rect)
	const c = info.card
	const sky1 = await sample({ x: 40, y: 10, w: 920, h: Math.max(40, c.y - 24) })
	await tab.evaluate(() => window.__pump(6, 50))
	const sky2 = await sample({ x: 40, y: 10, w: 920, h: Math.max(40, c.y - 24) })
	check('falling snowflakes paint across the sky and animate between frames',
		sky1.inked > 20 && sky2.inked > 20 && sky1.signature !== sky2.signature,
		`frame1=${sky1.inked}px sig=${sky1.signature}, frame2=${sky2.inked}px sig=${sky2.signature}`)

	// Every card gets corner frost, and every button gets its own tiny snow cap.
	// The probe surfaces sit above the composer and outside its card, so these
	// samples cannot be explained by the composer's own frost or its snow ridge.
	const probes = await tab.evaluate(() => {
		const rect = (selector) => {
			const r = document.querySelector(selector).getBoundingClientRect()
			return { x: r.left, y: r.top, w: r.width, h: r.height }
		}
		return { card: rect('[data-probe-card]'), button: rect('[data-probe-button]') }
	})
	const probeFrost = await sample({ x: probes.card.x + 2, y: probes.card.y + probes.card.h - 30, w: 64, h: 28 })
	const probeCap = await sample({ x: probes.button.x, y: probes.button.y - 6, w: probes.button.w, h: 10 })
	check('every card receives corner frost and every button receives a snow cap',
		probeFrost.inked > 200 && probeCap.inked > 100,
		`frost=${probeFrost.inked}px cap=${probeCap.inked}px`)

	// TPS comes from the shell's activity pill. At rest the snow keeps its
	// original size; a slow response shrinks the flakes and a fast response
	// grows them, with the easing settled over a few seconds.
	const medianSnowRadius = () => tab.evaluate(() => {
		window.__snowRadii = []
		window.__pump(1, 50)
		const radii = window.__snowRadii.filter(Number.isFinite).sort((a, b) => a - b)
		return { count: radii.length, median: radii.length === 0 ? 0 : radii[Math.floor(radii.length / 2)] }
	})
	const setTps = (text) => tab.evaluate((value) => {
		document.querySelector('[data-composer-stat="activity"]').textContent = value
	}, text)
	await setTps('0 tok/s')
	await tab.evaluate(() => window.__pump(80, 50))
	const slowSnow = await medianSnowRadius()
	const slowFrost = await sample({ x: c.x + c.w - 140, y: c.y + 4, w: 136, h: 70 })
	await setTps('120 tok/s')
	await tab.evaluate(() => window.__pump(80, 50))
	const fastSnow = await medianSnowRadius()
	const fastFrost = await sample({ x: c.x + c.w - 140, y: c.y + 4, w: 136, h: 70 })
	const fastCentre = await sample({ x: c.x + c.w * 0.34, y: c.y + 24, w: c.w * 0.28, h: c.h - 48 })
	check('higher TPS from the activity pill draws larger falling snowflakes',
		slowSnow.count > 20 && fastSnow.count > 20 && fastSnow.median > slowSnow.median * 1.5,
		`0 TPS=${slowSnow.median.toFixed(2)}px (${slowSnow.count}) → 120 TPS=${fastSnow.median.toFixed(2)}px (${fastSnow.count})`)
	check('higher TPS grows the corner frost crystals without reaching the typing centre',
		fastFrost.alphaSum > slowFrost.alphaSum * 1.02 && fastFrost.signature !== slowFrost.signature && fastCentre.inked === 0,
		`frost alpha 0 TPS=${slowFrost.alphaSum} → 120 TPS=${fastFrost.alphaSum}, centre=${fastCentre.inked}px`)
	await setTps('')
	await tab.evaluate(() => window.__pump(80, 50))

	const cap = await sample({ x: c.x + 80, y: c.y - 10, w: c.w - 160, h: 10 })
	check('a bright snow drift rests along the composer card’s top edge',
		cap.inked > 2000 && cap.meanR > 210 && cap.meanB > 225,
		`${cap.inked}px, mean rgb(${cap.meanR}, _, ${cap.meanB})`)

	const topRight = await sample({ x: c.x + c.w - 140, y: c.y + 4, w: 136, h: 70 })
	const bottomLeft = await sample({ x: c.x + 4, y: c.y + c.h - 62, w: 110, h: 58 })
	const centre = await sample({ x: c.x + c.w * 0.34, y: c.y + 24, w: c.w * 0.28, h: c.h - 48 })
	check('frost crystals and rime coat the composer’s top-right and bottom-left corners',
		topRight.inked > 1500 && bottomLeft.inked > 500,
		`top-right=${topRight.inked}px, bottom-left=${bottomLeft.inked}px`)
	check('the centre typing region stays clear of frost',
		centre.inked === 0, `${centre.inked}px in centre`)

	// Dialing snowFrost to 0 removes corner frost while keeping the snow cap
	// (sample below the rounded top-right shoulder where the snow cap tapers).
	await tab.evaluate(() => { window.__project({ snowFrost: 0 }); window.__pump(2, 50) })
	const meltedTR = await sample({ x: c.x + c.w - 140, y: c.y + 22, w: 136, h: 56 })
	const meltedBL = await sample({ x: c.x + 4, y: c.y + c.h - 62, w: 110, h: 58 })
	const meltedCap = await sample({ x: c.x + 80, y: c.y - 10, w: c.w - 160, h: 10 })
	check('setting snowFrost to 0 clears the corner frost while keeping the top drift',
		meltedTR.inked === 0 && meltedBL.inked === 0 && meltedCap.inked > 2000,
		`tr=${meltedTR.inked}px bl=${meltedBL.inked}px, cap=${meltedCap.inked}px`)

	// Turning snowEnabled off tears down the canvas cleanly; turning it back on restores it.
	await tab.evaluate(() => window.__project({ snowEnabled: 0 }))
	check('turning snowEnabled off removes the snowfall canvas and the snow bot',
		await tab.evaluate(() => document.querySelector('canvas.dsh-purifier-snow') === null
			&& document.querySelector('.dsh-purifier-snow-bot') === null))
	await tab.evaluate(() => { window.__project({ snowEnabled: 1, snowFrost: 100 }); window.__pump(20, 50) })
	const restoredTR = await sample({ x: c.x + c.w - 140, y: c.y + 4, w: 136, h: 70 })
	check('turning snowEnabled back on restores the frost and snow',
		restoredTR !== null && restoredTR.inked > 1500, `${restoredTR?.inked ?? 0}px`)

	// Light mode adapts the frost to cool glacier-blue tones rather than invisible white-on-white.
	await tab.evaluate(() => {
		document.body.removeAttribute('data-ds-dark-theme')
		document.body.classList.add('light')
	})
	await new Promise((r) => setTimeout(r, 40))
	await tab.evaluate(() => window.__pump(3, 50))
	const lightTR = await sample({ x: c.x + c.w - 140, y: c.y + 4, w: 136, h: 70 })
	check('light mode tints the composer frost in cool glacier blue so it stays legible',
		lightTR.inked > 1500 && lightTR.meanB > lightTR.meanR + 30,
		`${lightTR.inked}px, mean R=${lightTR.meanR} B=${lightTR.meanB}`)

	// The pointer moves the snow without stealing a click from what is under it:
	// crossing an open stretch brushes up a trail of loose dust, and a press on
	// a control still reaches that control while throwing a burst in the field.
	await tab.evaluate(() => {
		document.body.setAttribute('data-ds-dark-theme', '')
		document.body.classList.remove('light')
		window.__probeClicks = 0
		document.querySelector('[data-probe-button]').addEventListener('click', () => { window.__probeClicks += 1 })
	})
	await tab.evaluate(() => window.__pump(3, 50))
	const trailRect = { x: 520, y: 118, w: 180, h: 70 }
	const trailBefore = await sample(trailRect)
	await tab.mouse.move(520, 154)
	await tab.mouse.move(700, 154, { steps: 16 })
	await tab.evaluate(() => window.__pump(3, 50))
	const trailAfter = await sample(trailRect)
	check('moving the pointer through the field brushes up a trail of loose snow',
		trailAfter.inked > trailBefore.inked + 120 && trailAfter.signature !== trailBefore.signature,
		`${trailBefore.inked}px → ${trailAfter.inked}px (sig ${trailBefore.signature} → ${trailAfter.signature})`)
	const probe = await tab.$eval('[data-probe-button]', (el) => {
		const rect = el.getBoundingClientRect()
		return { x: rect.left, y: rect.top, w: rect.width, h: rect.height }
	})
	const burstRect = { x: probe.x + 18, y: probe.y + 10, w: probe.w - 36, h: probe.h - 14 }
	const burstBefore = await sample(burstRect)
	await tab.mouse.click(probe.x + probe.w / 2, probe.y + probe.h / 2)
	await tab.evaluate(() => window.__pump(3, 50))
	const burstAfter = await sample(burstRect)
	const probeClicks = await tab.evaluate(() => window.__probeClicks)
	check('a click still reaches the control under the snow while the field throws a burst',
		probeClicks === 1 && burstAfter.inked > burstBefore.inked + 120,
		`clicks ${probeClicks}, burst ${burstBefore.inked}px → ${burstAfter.inked}px`)

	// Disposing removes the canvas.
	await tab.evaluate(() => window.__disposeAll())
	check('disposing removes the snowfall canvas and the snow bot from the document',
		await tab.evaluate(() => document.querySelector('canvas.dsh-purifier-snow') === null
			&& document.querySelector('.dsh-purifier-snow-bot') === null))
	check('no page or console errors during the dark/light drive', errors.length === 0, errors.join(' | '))
	await tab.close()

	// Reduced-motion check: draws one crisp still frame and runs no animation loop.
	const calm = await browser.newPage()
	const calmErrors = []
	calm.on('pageerror', (error) => calmErrors.push(String(error)))
	await calm.setViewport({ width: 1000, height: 480, deviceScaleFactor: 2 })
	await calm.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
	await calm.goto(`file://${pageFile}`, { waitUntil: 'load' })
	await calm.addScriptTag({ content: BOOT })
	await calm.addScriptTag({ path: path.join(here, 'lib', 'client.js') })
	await calm.addScriptTag({ content: MOUNT })
	await new Promise((r) => setTimeout(r, 150))
	const sampleCalm = (rect) => calm.evaluate(new Function('rect', `return (${SAMPLE})(rect)`), rect)
	const calmCard = await calm.$eval('[data-composer-card]', (el) => {
		const r = el.getBoundingClientRect()
		return { x: r.left, y: r.top, w: r.width, h: r.height }
	})
	const calmSky1 = await sampleCalm({ x: 40, y: 10, w: 920, h: Math.max(40, calmCard.y - 24) })
	const calmTR = await sampleCalm({ x: calmCard.x + calmCard.w - 140, y: calmCard.y + 4, w: 136, h: 70 })
	const calmBot1 = await calm.evaluate(() => {
		const node = document.querySelector('.dsh-purifier-snow-bot')
		return node === null ? null : { state: node.getAttribute('data-snow-state'), transform: getComputedStyle(node).transform }
	})
	await new Promise((r) => setTimeout(r, 250))
	const calmSky2 = await sampleCalm({ x: 40, y: 10, w: 920, h: Math.max(40, calmCard.y - 24) })
	const calmBot2 = await calm.evaluate(() => {
		const node = document.querySelector('.dsh-purifier-snow-bot')
		return node === null ? null : { state: node.getAttribute('data-snow-state'), transform: getComputedStyle(node).transform }
	})
	check('prefers-reduced-motion renders the full frost and still snow with no animation loop',
		calmTR.inked > 1500 && calmSky1.inked > 20 && calmSky1.signature === calmSky2.signature && calmErrors.length === 0,
		`frost=${calmTR.inked}px sky=${calmSky1.inked}px sig ${calmSky1.signature}==${calmSky2.signature}`)
	check('and the snow bot sits still on the drift instead of patrolling',
		calmBot1 !== null && calmBot1.state === 'still' && calmBot1.transform === calmBot2?.transform,
		JSON.stringify({ first: calmBot1, second: calmBot2 }))
	await calm.mouse.click(560, 168)
	await new Promise((r) => setTimeout(r, 180))
	const calmSky3 = await sampleCalm({ x: 40, y: 10, w: 920, h: Math.max(40, calmCard.y - 24) })
	check('reduced motion keeps the snow still even under the pointer',
		calmSky3.signature === calmSky1.signature, `sig ${calmSky1.signature} → ${calmSky3.signature}`)
	await calm.close()
} finally {
	await browser.close()
	try { fs.unlinkSync(pageFile) } catch {}
}

for (const line of lines) console.log(line)
console.log(failures.length === 0 ? `\nall ${lines.length} snowfall checks passed` : `\n${failures.length} of ${lines.length} snowfall checks failed`)
process.exit(failures.length === 0 ? 0 : 1)
