/**
 * Purifier — the mode marks, drawn.
 *
 * Seven drawings live in `lib/presets/<mode>/icon.svg`, one per preset the
 * bundle can mark, and each of them is a whole document that the client half
 * carries a second time as a literal (`mark-table.mjs` writes those literals
 * from the files). This script is the hand that draws them, so that the set is
 * one drawing rather than seven transcriptions.
 *
 * What a drawing is made of is fixed and what it says is not:
 *
 *   - the **tile** is every mark's ground — the near-black rounded square the
 *     package's own icon is cut from, and the thing that makes seven files read
 *     as one family in a list;
 *   - the **furniture** is the purifier core's brackets, verbatim, on the four
 *     marks the shell ships. Those four speak for the core this bundle is built
 *     on; the three this bundle declares draw their own menu instead, and put
 *     their rows straight on the tile;
 *   - the **ink** is everything below the `<!-- ink -->` seam, which is what the
 *     chip and the session header have room for: `mark-table.mjs`, `verify.mjs`
 *     and `preset-icons.browser.mjs` all read a file at that seam.
 *
 * Every mark is drawn with one pen: `STROKE_HAND` units of stroke, turned and
 * capped round, and at most one lighter tone laid on the shape the accent drew.
 * The weight is shared with `verify.mjs`, which holds every file to it — the
 * numbers below are the drawing, and the check is what keeps a later edit from
 * drawing in a second hand.
 *
 * Usage:
 *   node tools/mark-draw.mjs            # write the seven files
 *   node tools/mark-draw.mjs --check    # report stale files, write nothing
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CORE, HAND, SEAM, TILE } from '../lib/presets/marks.mjs'

/** This checkout's root, from the script's own location. */
const HERE = fileURLToPath(new URL('..', import.meta.url))

/** The weight the spec gives the pen; every shape here is drawn with it. */
const STROKE_HAND = HAND

/**
 * The purifier core's brackets, as the four shipped marks wear them: the folds
 * the spec carries, drawn with this script's own hand.
 */
const CORE_BRACKETS = CORE.map(fold => shape({ kind: 'line', from: fold.points, ink: fold.ink }))

/**
 * One shape of ink, as its own line of the drawing.
 *
 * A shape is either `stroke` — an outline in the accent, in the family's hand —
 * or `fill`, which is the lighter tone laid on what the accent drew. Both carry
 * their colour; the hand is not a parameter, because a mark that drew itself
 * with a weight of its own would not be part of this set.
 *
 * @param spec - the shape.
 * @returns the element, one line, as the files carry it.
 */
function shape(spec) {
	const hand = `stroke-width="${STROKE_HAND}" stroke-linejoin="round" stroke-linecap="round"`
	if (spec.kind === 'line') {
		// A stroked path: one segment for a bar, three for a bracket. The round cap
		// is what makes a bar a bar rather than a rectangle that happens to be
		// short, and the round join is what folds a bracket's corners.
		const points = spec.from.map(([x, y]) => `${x} ${y}`)
		return `<path d="M${points.join(' ')}" fill="none" stroke="${spec.ink}" ${hand}/>`
	}
	if (spec.kind === 'ring') {
		// A closed outline: the corners are turned round by the join, which is what
		// keeps a hexagon reading as one stroke rather than six. A `solid` ring is
		// the same path filled instead — one element, one line of the drawing — and
		// it is how the lit core inside a mark's outline is drawn.
		const points = spec.points.map(([x, y]) => `${x} ${y}`)
		return spec.solid === true
			? `<path d="M${points.join(' ')}Z" fill="${spec.ink}"/>`
			: `<path d="M${points.join(' ')}Z" fill="none" stroke="${spec.ink}" ${hand}/>`
	}
	if (spec.kind === 'solid') {
		const rx = spec.rx === undefined ? '' : ` rx="${spec.rx}"`
		return `<rect x="${spec.x}" y="${spec.y}" width="${spec.w}" height="${spec.h}"${rx} fill="${spec.ink}"/>`
	}
	if (spec.kind === 'pill') {
		// A solid bar whose ends are round: the same shape a capped stroke draws,
		// written as a rectangle because a row of a menu is a box.
		const rx = spec.h / 2
		return `<rect x="${spec.x}" y="${spec.y}" width="${spec.w}" height="${spec.h}" rx="${rx}" fill="${spec.ink}"/>`
	}
	throw new Error(`mark-draw: unknown shape kind "${spec.kind}"`)
}

/**
 * One mark, as its document.
 *
 * The order of the parts is the drawing's own: the tile, then whatever furniture
 * the mark's family wears, then the seam, then the ink.
 *
 * @param mode - the mode id, which is the file's directory.
 * @param title - the drawing's own name, which the shell never reads but a reader
 *   of the file does.
 * @param reads - the sentence the drawing is worth, as `docs` and this script say it.
 * @param furniture - the elements between the tile and the seam.
 * @param ink - the elements below the seam.
 * @returns the whole file, ending in a newline.
 */
function draw(mode, title, reads, furniture, ink) {
	const lines = [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-labelledby="title desc">',
		`  <title id="title">${title}</title>`,
		`  <desc id="desc">${reads}</desc>`,
		'',
		`  ${TILE}`,
		...furniture.map((element) => `  ${element}`),
		`  ${SEAM}`,
		...ink.map((element) => `  ${element}`),
		'</svg>',
		'',
	]
	return lines.join('\n')
}

/**
 * One row of a menu, as this bundle's three modes draw them: an outlined box in
 * the mode's accent with the lighter tone laid along its leading end, which is
 * the row's own line of text at the size a menu row is read at.
 *
 * @param row - the row's box, and the inks it is drawn in.
 * @returns the row's own lines of ink.
 */
function menuRow(row) {
	const { x, y, w, h, ink, lit } = row
	// A row is a box, not a path that happens to close: the outline is a stroked
	// `<rect>` whose corners are turned by its own radius, and the line of text it
	// carries is a solid bar in the lit tone. `verify.mjs` holds a mode's drawing
	// to rows, which is what makes the three read as the menu a preset is picked
	// from rather than as three more cores.
	return [
		`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="none" stroke="${ink}" stroke-width="${STROKE_HAND}" stroke-linejoin="round" stroke-linecap="round"/>`,
		shape({
			kind: 'solid',
			x: x + STROKE_HAND + 8,
			y: y + h / 2 - 6,
			w: Math.round(w * 0.24),
			h: 12,
			rx: 6,
			ink: lit,
		}),
	]
}

/**
 * The seven marks. Each entry is one file: the mode it belongs to, the name and
 * the sentence the drawing carries, and the ink it draws.
 *
 * The four the shell ships keep the meaning they had — the core brackets around
 * the shape each mode was always read as — and are redrawn in the family's hand:
 * an outline in the accent with the lighter tone inside it, where they used to
 * be two stacked fills. The three this bundle declares draw the menu they are
 * picked from, in rows made of rectangles, because that is the one shape all
 * seven marks share and a mode is a row in a menu.
 */
const MARKS = [
	{
		mode: 'standard',
		title: 'Standard mode',
		// The meaning is the one it always had: the whole kit, in its plainest form.
		reads: 'The purifier core brackets around one green hexagon: the whole kit, in its plainest form.',
		furniture: CORE_BRACKETS,
		ink: [
			shape({ kind: 'ring', points: [[128, 96], [156, 112], [156, 144], [128, 160], [100, 144], [100, 112]], ink: '#4FCF95' }),
			// The lit core: solid, because the smallest box a mark is drawn in is
			// 14px and an outline inside an outline is under a pixel there.
			shape({ kind: 'ring', points: [[128, 116], [142, 124], [142, 140], [128, 148], [114, 140], [114, 124]], ink: '#CFF6E4', solid: true }),
		],
	},
	{
		mode: 'ptc',
		title: 'PTC mode',
		// Many calls in, one result out: three bars, each shorter than the last.
		reads: 'The purifier core brackets around three cyan bars, each shorter than the last: many calls in, one result out.',
		furniture: CORE_BRACKETS,
		ink: [
			shape({ kind: 'line', from: [[98, 108], [158, 108]], ink: '#2FB6CC' }),
			shape({ kind: 'line', from: [[108, 128], [148, 128]], ink: '#5FD8E8' }),
			shape({ kind: 'line', from: [[118, 148], [138, 148]], ink: '#C6F4FB' }),
		],
	},
	{
		mode: 'minimal',
		title: 'Minimal mode',
		// The fewest moving parts the core will run with: one shard, alone.
		reads: 'The purifier core brackets around a single small grey shard: the fewest moving parts the core will run with.',
		furniture: CORE_BRACKETS,
		ink: [
			shape({ kind: 'ring', points: [[128, 102], [150, 128], [128, 154], [106, 128]], ink: '#9AA8B2' }),
			shape({ kind: 'ring', points: [[128, 118], [139, 128], [128, 138], [117, 128]], ink: '#E7EDF2', solid: true }),
		],
	},
	{
		mode: 'cordis',
		title: 'Creator mode',
		// One more thing added to the shell, written for it: a rose plus.
		reads: 'The purifier core brackets around a rose plus: one more thing added to the shell, written for it.',
		furniture: CORE_BRACKETS,
		ink: [
			shape({ kind: 'line', from: [[108, 128], [148, 128]], ink: '#E469A8' }),
			shape({ kind: 'line', from: [[128, 108], [128, 148]], ink: '#F3A9CE' }),
		],
	},
	{
		mode: 'protoss',
		title: 'Protoss mode',
		// One agent, one loop: the line, alone on the tile.
		reads: 'A single amber menu row: the line, one agent and one loop.',
		furniture: [],
		ink: menuRow({ x: 58, y: 118, w: 140, h: 20, ink: '#E0A33C', lit: '#F6D79A' }),
	},
	{
		mode: 'zerg',
		title: 'Zerg mode',
		// Independent workers, fanned out at once: rows joined by nothing.
		reads: 'Three equal violet menu rows joined by nothing: independent workers, fanned out at once.',
		furniture: [],
		ink: [
			...menuRow({ x: 58, y: 62, w: 140, h: 20, ink: '#9A7BE0', lit: '#D7C8F7' }),
			...menuRow({ x: 58, y: 118, w: 140, h: 20, ink: '#9A7BE0', lit: '#D7C8F7' }),
			...menuRow({ x: 58, y: 174, w: 140, h: 20, ink: '#9A7BE0', lit: '#D7C8F7' }),
		],
	},
	{
		mode: 'terran',
		title: 'Terran mode',
		// Ordered steps, joined by explicit edges: rows hanging off one rail.
		reads: 'Three blue menu rows hanging off one darker rail: ordered steps, joined by explicit edges.',
		furniture: [],
		ink: [
			shape({ kind: 'solid', x: 52, y: 56, w: 22, h: 144, rx: 11, ink: '#2B3138' }),
			...menuRow({ x: 84, y: 62, w: 112, h: 20, ink: '#4E86D8', lit: '#A8C6F2' }),
			...menuRow({ x: 84, y: 118, w: 112, h: 20, ink: '#4E86D8', lit: '#A8C6F2' }),
			...menuRow({ x: 84, y: 174, w: 112, h: 20, ink: '#4E86D8', lit: '#A8C6F2' }),
		],
	},
]

/**
 * Write the seven files, or — with `--check` — report whether they are current.
 * @param argv - the command line.
 * @returns the process exit code.
 */
function main(argv) {
	const check = argv.includes('--check')
	const stale = []
	for (const mark of MARKS) {
		const at = join(HERE, 'lib', 'presets', mark.mode, 'icon.svg')
		const next = draw(mark.mode, mark.title, mark.reads, mark.furniture, mark.ink)
		let current = ''
		try {
			current = readFileSync(at, 'utf8')
		} catch { /* not drawn yet */ }
		if (current === next) continue
		stale.push(mark.mode)
		if (!check) writeFileSync(at, next)
	}
	if (check) {
		if (stale.length === 0) {
			console.log(`the seven mode marks are current — ${MARKS.length} drawing(s)`)
			return 0
		}
		console.error(`the mode marks are stale: ${stale.join(', ')}`)
		console.error('Run `node tools/mark-draw.mjs`, then `npm run marks` and a build.')
		return 1
	}
	console.log(`wrote ${MARKS.length - stale.length + stale.length} mark(s); redrawn: ${stale.length === 0 ? 'none' : stale.join(', ')}`)
	return 0
}

if (process.argv[1] !== undefined && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
	process.exit(main(process.argv.slice(2)))
}
