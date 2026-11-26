/**
 * The run edge's contrast audit.
 *
 * The margin is a non-text boundary — WCAG 2.1 SC 1.4.11 holds it to 3:1 against
 * the card it is drawn on — and its stop mark and its wire are the parts a reader
 * finds the control by, so those are held to the same line against the margin.
 * None of that can be judged by eye on a page whose card is #ffffff in one reading
 * and #2c2c2e in the other, so the numbers are computed from the two things that
 * decide them: the sheet's own tokens and the shell's theme.
 *
 * The theme is read out of the installed shell (the same archive the browser
 * drives read), so this is a check against this machine's shell, not a snapshot:
 * `npm run contrast` answers for the shell you have, and exits non-zero when a
 * claim in the stylesheet's comment or the README has stopped being true.
 */
import { readAsarText } from '../test/support/asar.mjs'
import { environment } from '../test/support/environment.mjs'

const THEME = 'dsh/node_modules/@deepseek-ai/dsh-client-ui-theme/lib/client.js'
const LINE = 3 // WCAG 2.1 SC 1.4.11, non-text contrast

/** The theme's token CSS: the template literals that carry the custom properties.
 * @param {string} source
 * @returns {string}
 */
function tokenCss(source) {
	const kept = []
	let i = 0
	while (true) {
		const start = source.indexOf('`', i)
		if (start === -1) break
		const end = source.indexOf('`', start + 1)
		if (end === -1) break
		const body = source.slice(start + 1, end)
		if (body.includes('--dsw-') && body.includes('--dsw-static-neutral-bluish-00')) kept.push(body)
		i = end + 1
	}
	return kept.join('\n')
}

/** Every custom property the theme declares, split into the dark reading and the rest.
 * @param {string} css
 * @returns {{ light: Map<string, string>, dark: Map<string, string> }}
 */
function declarations(css) {
	const light = new Map()
	const dark = new Map()
	let selector = ''
	let buffer = ''
	for (const char of css) {
		if (char === '{') {
			selector = buffer.slice(Math.max(buffer.lastIndexOf('}'), buffer.lastIndexOf(';')) + 1).trim()
			buffer = ''
			continue
		}
		if (char === '}') {
			for (const declaration of buffer.split(';')) {
				const at = declaration.indexOf(':')
				if (at === -1) continue
				const name = declaration.slice(0, at).trim()
				if (!name.startsWith('--')) continue
				;(selector.includes('data-ds-dark-theme') ? dark : light).set(name, declaration.slice(at + 1).trim())
			}
			buffer = ''
			continue
		}
		buffer += char
	}
	return { light, dark }
}

/** A token's value in one reading, following var() chains.
 * @param {string} name
 * @param {Map<string, string>} table
 * @param {Set<string>} [seen]
 * @returns {string | null}
 */
function resolve(name, table, seen = new Set()) {
	if (seen.has(name)) return null
	seen.add(name)
	const declared = table.get(name) ?? null
	if (declared === null) return null
	const reference = /var\((--[a-z0-9-]+)/.exec(declared)
	return reference === null ? declared.trim() : resolve(reference[1], table, seen)
}

/** #rgb / #rrggbb -> [r, g, b]. */
/** @param {string | null} value
 * @returns {number[]}
 */
function rgb(value) {
	if (value === null) throw new Error('a token did not resolve')
	const text = value.trim().replace('#', '')
	const digits = text.length === 3 ? [...text].map((character) => character + character).join('') : text
	if (!/^[0-9a-f]{6}$/i.test(digits)) throw new Error(`not a hex colour: ${value}`)
	return [0, 2, 4].map((at) => parseInt(digits.slice(at, at + 2), 16))
}

/** Alpha over a ground, in sRGB — how CSS composites. */
/** @param {number[]} colour @param {number} alpha @param {number[]} ground */
const over = (colour, alpha, ground) => colour.map((channel, at) => channel * alpha + ground[at] * (1 - alpha))

/** WCAG relative luminance. @param {number[]} colour */
function luminance(colour) {
	const [r, g, b] = colour.map((channel) => {
		const c = channel / 255
		return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
	})
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio. @param {number[]} a @param {number[]} b */
function ratio(a, b) {
	const [high, low] = [luminance(a), luminance(b)].sort((left, right) => right - left)
	return (high + 0.05) / (low + 0.05)
}

/** @param {number[]} colour */
const hex = (colour) => `#${colour.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`
/** @param {number} value */
const show = (value) => `${value.toFixed(2)}:1`

const css = tokenCss(readAsarText(environment.asar, THEME))
const { light, dark } = declarations(css)
/** @typedef {{ light: number[], dark: number[] }} TwoReadings */
/** @type {TwoReadings} */
const card = { light: rgb(resolve('--dsw-specific-input-major', light)), dark: rgb(resolve('--dsw-specific-input-major', dark)) }
/** @type {TwoReadings} */
const mark = { light: rgb(resolve('--dsw-alias-label-primary', light)), dark: rgb(resolve('--dsw-alias-label-primary', dark)) }
// The sheet's own tokens: the margin is -700 in the light reading and steps to
// -600 in the dark one (see src/55-sheet/092-flow.css).
/** @type {TwoReadings} */
const margin = { light: rgb(resolve('--dsw-static-neutral-bluish-700', light)), dark: rgb(resolve('--dsw-static-neutral-bluish-600', dark)) }
const STOPS = [
	{ at: '0px (outline)', weight: 0.94, boundary: true },
	{ at: '8px', weight: 0.72, boundary: false },
	{ at: '17px (the mark)', weight: 0.46, boundary: false },
	{ at: '26px', weight: 0.16, boundary: false },
]

/** @type {string[]} */
const failures = []
/**
 * One claim, printed either way.
 * @param {string} claim
 * @param {boolean} ok
 * @param {string} [evidence]
 */
const check = (claim, ok, evidence) => {
	console.log(`${ok ? 'ok   ' : 'FAIL '} ${claim}${evidence === undefined ? '' : ` — ${evidence}`}`)
	if (!ok) failures.push(claim)
}

for (const reading of /** @type {const} */ (['light', 'dark'])) {
	const ground = card[reading]
	console.log(`\n== ${reading} ==  card ${hex(ground)}  margin ${hex(margin[reading])}  mark ${hex(mark[reading])}`)
	for (const stop of STOPS) {
		const edge = over(margin[reading], stop.weight, ground)
		const wire = over([255, 255, 255], 0.92, edge)
		const boundary = ratio(edge, ground)
		const known = ratio(mark[reading], edge)
		const line = ratio(wire, edge)
		console.log(`   ${stop.at.padEnd(16)} ${hex(edge)}   margin vs card ${show(boundary)}   mark vs margin ${show(known)}   wire vs margin ${show(line)}`)
		if (stop.boundary) {
			check(`${reading}: the margin clears ${LINE}:1 against the card at its outline`, boundary >= LINE, `${hex(edge)} on ${hex(ground)} — ${show(boundary)}`)
			// The wire is 3px on that same outline; the later stops have no wire on them.
			const wireLine = ratio(over([255, 255, 255], 0.92, edge), edge)
			check(`${reading}: the wire clears ${LINE}:1 on the margin's outline`, wireLine >= LINE, show(wireLine))
		}
		if (stop.at.includes('the mark')) {
			check(`${reading}: the stop mark clears ${LINE}:1 on the margin under it`, known >= LINE, `${hex(mark[reading])} on ${hex(edge)} — ${show(known)}`)
		}
	}
}

console.log(`\n${failures.length === 0 ? 'all contrast claims hold' : `${failures.length} claim(s) broken`}`)
process.exit(failures.length === 0 ? 0 : 1)
