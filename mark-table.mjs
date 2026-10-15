/**
 * Purifier — the mode-mark table.
 *
 * The client half draws each preset's mark from a literal it carries, because a
 * browser bundle cannot read a file: `MODE_MARKS` in `src/66-mode-mark.js` holds
 * every drawing twice, whole for a list row's badge and as its ink alone for the
 * chip and the session header. Hand-copying seven drawings into a fragment is a
 * transcription waiting to go wrong, so the table is written from the drawings
 * themselves — `lib/presets/<mode>/icon.svg`, the one home each has.
 *
 * `verify.mjs` holds the table to those files from the other side: the literal
 * it finds in `lib/client.js` has to be the file's own text, and the glyph has
 * to be the ink inside it. This script is how a drawing is changed without
 * breaking that: edit the SVG, run this, assemble.
 *
 * Usage:
 *   node mark-table.mjs
 */

import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

/** This checkout's root, from the script's own location. */
const HERE = fileURLToPath(new URL('.', import.meta.url))
/** The fragment the table stands in. */
const FRAGMENT = `${HERE}src/66-mode-mark.js`
/** The opening of the block, which is also how it is found again. */
const OPEN = 'const MODE_MARKS = [\n'

/**
 * Every mode in the picker's order, and the names the shell's own four are
 * rendered under: the shipped copy, in both readings, which the shell translates
 * from its own dictionary — this bundle translates only its own three, and their
 * names come from the copy table beside this block.
 */
const ROSTER = [
	['standard', "names: ['Standard mode', '标准模式'],"],
	['ptc', "names: ['PTC mode', 'PTC 模式'],"],
	['minimal', "names: ['Minimal mode', '极简模式'],"],
	['cordis', "names: ['Creator mode', '创造模式'],"],
	['protoss', undefined],
	['zerg', undefined],
	['terran', undefined],
]

/**
 * What one file draws after its own ink seam: everything below the `<!-- ink -->`
 * comment every drawing carries between its furniture — the family tile, and for
 * the shell's four the purifier core's brackets — and the shapes a surface has
 * room for. That is what the 14px box the shell's generic glyph occupied draws,
 * and the seam is what lets one rule serve both families: the three menu marks
 * put their rows directly under the tile, the shell's four put theirs under the
 * brackets, and neither has to be inferred from the shapes.
 * @param svg - the file's text.
 * @returns the ink's markup.
 */
function inkOf(svg) {
	const marker = '<!-- ink -->'
	return svg.slice(svg.indexOf(marker) + marker.length, svg.lastIndexOf('</svg>')).trim()
}

/**
 * One record, laid out the way `verify.mjs` reads it back: the id, the pinned
 * names where the shell owns the copy, then the tile and the ink.
 * @param id - the preset id, which is also the directory under `lib/presets/`.
 * @param names - the pinned name line, or undefined for this bundle's own three.
 * @returns the record's text.
 */
function recordOf(id, names) {
	const file = `${HERE}lib/presets/${id}/icon.svg`
	const text = fs.readFileSync(file, 'utf8').trimEnd()
	const ink = inkOf(text)
	if (ink === '' || !text.includes('<!-- ink -->')) {
		console.error(`mark-table: lib/presets/${id}/icon.svg has no ink seam to read`)
		process.exit(1)
	}
	return [
		'\t\t\t{',
		`\t\t\t\tid: '${id}',`,
		...(names === undefined ? [] : [`\t\t\t\t${names}`]),
		`\t\t\t\ttile: \`${text}\`,`,
		`\t\t\t\tmark: \`${ink}\`,`,
		'\t\t\t},',
	].join('\n')
}

const source = fs.readFileSync(FRAGMENT, 'utf8')
const from = source.indexOf(OPEN)
const to = source.indexOf('\n\t\t]\n', from)
if (from < 0 || to < 0) {
	console.error('mark-table: the MODE_MARKS block is not where this script expects it')
	process.exit(1)
}
const table = ROSTER.map(([id, names]) => recordOf(id, names)).join('\n')
fs.writeFileSync(FRAGMENT, `${source.slice(0, from)}${OPEN}${table}\n\t\t]${source.slice(to + 4)}`)
console.log(`wrote the marks for ${ROSTER.length} modes into src/66-mode-mark.js from lib/presets/<mode>/icon.svg`)
