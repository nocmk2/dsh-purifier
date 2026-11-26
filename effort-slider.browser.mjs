/**
 * Browser drive for the model effort slider.
 *
 * The sheet is a claim about a menu this bundle does not render: the shell
 * draws the effort levels as radio rows in a portaled menu, and the slider
 * script finds that pane by its role-bearing shape. Only Chromium can say
 * whether the rows lie down as a track, whether the thumb lands on the
 * selected stop, whether a real pointer drag follows the hand and hands the
 * nearest row back to the shell, and whether the reduced-motion preference
 * takes the slide away without taking the control away.
 *
 * Usage:
 *   node effort-slider.browser.mjs
 *   node effort-slider.browser.mjs --docs    # write docs/effort-slider.png
 *   node effort-slider.browser.mjs --keep    # leave the fixture page on disk
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createChecks } from './test/support/check.mjs'
import { loadPuppeteer } from './test/support/dependencies.mjs'
import { fixture, BOOT, MOUNT } from './test/browser/fixtures.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const docs = process.argv.includes('--docs')
const keep = process.argv.includes('--keep')
const { check, lines, failures } = createChecks()

const puppeteer = loadPuppeteer()
if (puppeteer === null) {
	console.log('skip  puppeteer is not installed on this machine; the effort-slider drive did not run')
	console.log('      install dev dependencies with: npm ci')
	process.exit(0)
}

const pagePath = path.join(os.tmpdir(), 'dsh-purifier-effort-slider-shell.html')
fs.writeFileSync(pagePath, fixture())
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'], protocolTimeout: 120_000 })
try {
	const tab = await browser.newPage()
	await tab.setViewport({ width: 920, height: 720, deviceScaleFactor: 2 })
	const errors = []
	tab.on('pageerror', (error) => errors.push(String(error)))
	tab.on('console', (message) => {
		if (message.type() === 'error') errors.push(message.text())
	})

	await tab.goto(pathToFileURL(pagePath).href)
	await tab.addScriptTag({ content: BOOT })
	await tab.addScriptTag({ path: path.join(here, 'lib/client.js') })
	await tab.evaluate(MOUNT)
	await new Promise((resolve) => setTimeout(resolve, 260))

	// A plain monochrome reading: the fixture carries the aliases the fragment
	// names, and an opaque stage keeps the shell's own preview out of the shot.
	await tab.addStyleTag({
		content: `
:root {
  --dsw-font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --dsw-alias-bg-base: #f6f6f6;
  --dsw-alias-bg-layer-1: #ffffff;
  --dsw-alias-border-l1: #d8d8d8;
  --dsw-alias-label-primary: #111111;
  --dsw-alias-label-secondary: #555555;
  --dsw-alias-label-tertiary: #777777;
  --dsw-alias-label-caption: #777777;
  --dsw-focus-ring-color: #111111;
  --dsw-radius-sm: 6px;
  --dsw-radius-md: 8px;
  --dsw-radius-lg: 16px;
  --dsw-elevation-prominent: 0 20px 50px rgba(0, 0, 0, 0.12);
}
body { background: #f6f6f6; }
body > :not(.effort-slider-stage) { display: none !important; }
.effort-slider-stage {
  position: fixed;
  inset: 0;
  z-index: 9000;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  background: #f6f6f6;
  color: var(--dsw-alias-label-primary);
  font-family: var(--dsw-font-family);
}
.effort-slider-chip {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
}
.effort-slider-chip svg { opacity: 0.7; }
.effort-slider-chip-level { color: var(--dsw-alias-label-caption); }
.effort-slider-menu {
  position: relative;
  width: fit-content;
  min-width: 240px;
  max-width: 420px;
  padding: 4px;
  overflow: hidden;
  border: 0 solid transparent;
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-primary);
}
.effort-slider-material {
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: #eeeeee;
  backdrop-filter: blur(20px);
}
.effort-slider-groups { min-height: 0; overflow-y: auto; }
.effort-slider-option {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 6px;
  width: auto;
  min-width: 100%;
  min-height: 34px;
  padding: 5px 7px;
  border: 0;
  border-radius: 8px;
  outline: none;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.effort-slider-option > span:first-child {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}
.effort-slider-option > span:first-child > span {
  overflow: hidden;
  font-size: 13px;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.effort-slider-check { display: grid; place-items: center; flex: 0 0 14px; }
.effort-slider-check svg { width: 14px; height: 14px; }
`,
	})

	await tab.evaluate(() => {
		const stage = document.createElement('div')
		stage.className = 'effort-slider-stage'
		stage.innerHTML = `
<div class="effort-slider-chip">
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2 2 6v4l6 4 6-4V6Z" fill="none" stroke="currentColor"/></svg>
  <span>Example Model</span><span class="effort-slider-chip-level">High</span>
</div>
<div class="effort-slider-menu" role="menu" aria-label="Model and reasoning effort" data-menu-material="translucent">
  <div aria-hidden="true" class="effort-slider-material"></div>
  <div class="effort-slider-groups scrollable">
    <button type="button" role="menuitemradio" aria-checked="false" class="effort-slider-option"><span><span>Default</span></span><span class="effort-slider-check"><svg width="14" height="14" viewBox="0 0 16 16"><path d="m3 8 3 3 7-7" fill="none" stroke="currentColor"/></svg></span></button>
    <button type="button" role="menuitemradio" aria-checked="false" class="effort-slider-option"><span><span>None</span></span><span class="effort-slider-check"><svg width="14" height="14" viewBox="0 0 16 16"><path d="m3 8 3 3 7-7" fill="none" stroke="currentColor"/></svg></span></button>
    <button type="button" role="menuitemradio" aria-checked="false" class="effort-slider-option"><span><span>Low</span></span><span class="effort-slider-check"><svg width="14" height="14" viewBox="0 0 16 16"><path d="m3 8 3 3 7-7" fill="none" stroke="currentColor"/></svg></span></button>
    <button type="button" role="menuitemradio" aria-checked="false" class="effort-slider-option"><span><span>Medium</span></span><span class="effort-slider-check"><svg width="14" height="14" viewBox="0 0 16 16"><path d="m3 8 3 3 7-7" fill="none" stroke="currentColor"/></svg></span></button>
    <button type="button" role="menuitemradio" aria-checked="true" class="effort-slider-option"><span><span>High</span></span><span class="effort-slider-check"><svg width="14" height="14" viewBox="0 0 16 16"><path d="m3 8 3 3 7-7" fill="none" stroke="currentColor"/></svg></span></button>
    <button type="button" role="menuitemradio" aria-checked="false" class="effort-slider-option"><span><span>Extra High</span></span><span class="effort-slider-check"><svg width="14" height="14" viewBox="0 0 16 16"><path d="m3 8 3 3 7-7" fill="none" stroke="currentColor"/></svg></span></button>
    <button type="button" role="menuitemradio" aria-checked="false" class="effort-slider-option"><span><span>Max</span></span><span class="effort-slider-check"><svg width="14" height="14" viewBox="0 0 16 16"><path d="m3 8 3 3 7-7" fill="none" stroke="currentColor"/></svg></span></button>
  </div>
</div>`
		document.body.append(stage)
		// The shell's selected row is the radio group's checked row. Move the
		// check and the chip the way the shell would, so the drag checks ask the
		// sheet and the script to settle on the row the pointer chose.
		for (const option of stage.querySelectorAll('[role="menuitemradio"]')) {
			option.addEventListener('click', () => {
				for (const other of stage.querySelectorAll('[role="menuitemradio"]'))
					other.setAttribute('aria-checked', 'false')
				option.setAttribute('aria-checked', 'true')
				const chip = stage.querySelector('.effort-slider-chip-level')
				if (chip !== null) chip.textContent = option.textContent?.trim() ?? ''
			})
		}
	})

	await new Promise((resolve) => setTimeout(resolve, 220))
	const read = () =>
		tab.evaluate(() => {
			const menu = document.querySelector('.effort-slider-menu')
			const material = menu?.querySelector('[aria-hidden="true"]')
			const group = menu?.querySelector('.effort-slider-groups')
			const options =
				group === null || group === undefined
					? []
					: Array.from(group.querySelectorAll(':scope > [role="menuitemradio"]'))
			const selected = options.find((option) => option.getAttribute('aria-checked') === 'true')
			const selectedSvg = selected?.querySelector('span:last-child > svg')
			const thumb = group === null || group === undefined ? null : getComputedStyle(group, '::after')
			const rail = group === null || group === undefined ? null : getComputedStyle(group, '::before')
			const groupStyle = group === null || group === undefined ? null : getComputedStyle(group)
			const menuStyle = menu === null || menu === undefined ? null : getComputedStyle(menu)
			const materialStyle = material === null || material === undefined ? null : getComputedStyle(material)
			return {
				installed: document.querySelectorAll('style[data-plugin-css]').length,
				mark: group?.hasAttribute('data-purifier-effort-slider') ?? false,
				position: group?.style.getPropertyValue('--dsh-purifier-effort-position') ?? null,
				menu:
					menuStyle === null
						? null
						: {
								width: menuStyle.width,
								backgroundColor: menuStyle.backgroundColor,
								boxShadow: menuStyle.boxShadow,
								material: materialStyle?.backgroundColor ?? null,
								before: getComputedStyle(menu, '::before').content,
								after: getComputedStyle(menu, '::after').content,
							},
				group:
					groupStyle === null
						? null
						: {
								display: groupStyle.display,
								direction: groupStyle.flexDirection,
								height: groupStyle.height,
								padding: groupStyle.padding,
								touchAction: groupStyle.touchAction,
								animation: groupStyle.animationName,
								rail: rail.backgroundImage,
								thumbBackground: thumb.backgroundColor,
								thumbRadius: thumb.borderRadius,
								thumbLeft: thumb.left,
								thumbTransition: thumb.transitionDuration,
								checkDisplay:
									selectedSvg === null || selectedSvg === undefined ? null : getComputedStyle(selectedSvg).display,
							},
				selectedIndex: options.indexOf(selected),
				selectedText: selected?.textContent?.trim() ?? null,
				selectedWeight: selected === undefined ? null : getComputedStyle(selected).fontWeight,
				optionCount: options.length,
			}
		})
	const first = await read()
	const noHorizontalScroll = await tab.evaluate(() => {
		const menu = document.querySelector('.effort-slider-menu')
		return menu === null ? null : { scrollWidth: menu.scrollWidth, clientWidth: menu.clientWidth }
	})
	check('the bundle installs its one stylesheet into the fixture shell', first.installed === 1, String(first.installed))
	check('the effort pane is marked by the gesture pass', first.mark === true)
	check(
		'the menu is the flat solid ground rather than the shipped elevation',
		first.menu?.width === '400px' &&
			first.menu?.backgroundColor === 'rgb(255, 255, 255)' &&
			first.menu?.boxShadow === 'none' &&
			first.menu?.material === 'rgba(0, 0, 0, 0)',
		`${first.menu?.width} / ${first.menu?.backgroundColor} / ${first.menu?.boxShadow} / ${first.menu?.material}`,
	)
	check(
		'the pane says effort and keeps a left-right cue',
		first.menu?.before.includes('EFFORT') === true && first.menu?.after.includes('←') === true,
		`${first.menu?.before} / ${first.menu?.after}`,
	)
	check(
		'the radio rows are laid on their side as one track',
		first.group?.display === 'flex' &&
			first.group?.direction === 'row' &&
			first.group?.height === '66px' &&
			first.group?.padding === '0px 14px' &&
			first.group?.touchAction === 'none',
		`${first.group?.display} / ${first.group?.direction} / ${first.group?.height} / ${first.group?.padding}`,
	)
	check(
		'the rail is a flat two-colour line with the selected fraction filled',
		first.group?.rail.includes('linear-gradient') === true &&
			String(first.group?.rail).includes('var(--position)') === false,
		first.group?.rail.slice(0, 90),
	)
	check(
		'the thumb is a square monochrome mark, not a glowing coil',
		first.group?.thumbBackground === 'rgb(17, 17, 17)' &&
			first.group?.thumbRadius === '3px' &&
			first.selectedWeight === '700',
		`${first.group?.thumbBackground} / ${first.group?.thumbRadius} / ${first.selectedWeight}`,
	)
	check('the selected check glyph stands down while the thumb marks the value', first.group?.checkDisplay === 'none')
	check(
		'the thumb starts on the selected stop and can slide',
		first.position === String((first.selectedIndex + 0.5) / first.optionCount) &&
			first.group?.thumbTransition.includes('0.18s'),
		`${first.position} / ${first.group?.thumbTransition}`,
	)
	check(
		'the slider does not widen the menu horizontally',
		noHorizontalScroll?.scrollWidth === noHorizontalScroll?.clientWidth,
		JSON.stringify(noHorizontalScroll),
	)

	// A real pointer drag: start on the selected High stop and drag to the
	// second stop. The script must follow the hand, snap to None on release,
	// suppress the pointerup click and then click None once for the shell.
	const drag = await tab.evaluate(() => {
		const group = document.querySelector('.effort-slider-groups')
		const options = Array.from(group.querySelectorAll(':scope > [role="menuitemradio"]'))
		const rect = group.getBoundingClientRect()
		const y = rect.top + 16
		const at = (index) => {
			const box = options[index].getBoundingClientRect()
			return { x: box.left + box.width / 2, y }
		}
		return {
			from: at(4),
			to: at(1),
			selectedBefore: options.findIndex((option) => option.getAttribute('aria-checked') === 'true'),
		}
	})
	const thumbBefore = first.group?.thumbLeft
	await tab.mouse.move(drag.from.x, drag.from.y)
	await tab.mouse.down()
	await tab.mouse.move(drag.to.x, drag.to.y, { steps: 12 })
	await tab.mouse.up()
	await new Promise((resolve) => setTimeout(resolve, 360))
	const afterDrag = await read()
	check(
		'a real left-right drag settles on the nearest stop',
		afterDrag.selectedIndex === 1 && afterDrag.selectedText === 'None',
		`${afterDrag.selectedIndex} / ${afterDrag.selectedText}`,
	)
	check(
		'and the thumb travels with it',
		afterDrag.group?.thumbLeft !== thumbBefore,
		`${thumbBefore} -> ${afterDrag.group?.thumbLeft}`,
	)

	// The same control has to answer the keyboard after the pointer has left.
	await tab.evaluate(() => {
		document.querySelectorAll('.effort-slider-groups > [role="menuitemradio"]')[1].focus()
	})
	await tab.keyboard.press('ArrowRight')
	await new Promise((resolve) => setTimeout(resolve, 180))
	const afterKey = await read()
	check(
		'Left/Right walk the same radio rows',
		afterKey.selectedIndex === 2 && afterKey.selectedText === 'Low',
		`${afterKey.selectedIndex} / ${afterKey.selectedText}`,
	)

	await tab.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
	await new Promise((resolve) => setTimeout(resolve, 80))
	const still = await read()
	check(
		'reduced motion keeps the flat slider and removes the slide',
		still.group?.thumbTransition === '0s' &&
			still.group?.animation === 'none' &&
			still.group?.thumbBackground === 'rgb(17, 17, 17)',
		`${still.group?.thumbTransition} / ${still.group?.animation}`,
	)

	if (docs) {
		await tab.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
		await tab.evaluate(() => {
			if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
			const options = document.querySelectorAll('.effort-slider-groups > [role="menuitemradio"]')
			options[4]?.click()
		})
		await tab.setViewport({ width: 920, height: 560, deviceScaleFactor: 2 })
		await new Promise((resolve) => setTimeout(resolve, 360))
		await tab.screenshot({ path: path.join(here, 'docs/effort-slider.png') })
		console.log('wrote docs/effort-slider.png')
	}
	if (keep) console.log(`kept fixture: ${pagePath}`)
	check('the page raises no errors', errors.length === 0, errors.join(' | '))
} finally {
	await browser.close()
}

for (const line of lines) console.log(line)
console.log(
	failures.length === 0
		? `\nall ${lines.length} effort-slider checks passed`
		: `\n${failures.length} of ${lines.length} effort-slider checks failed`,
)
process.exit(failures.length === 0 ? 0 : 1)
