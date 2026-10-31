/**
 * Purifier — the assembler.
 *
 * `lib/client.js` is the artifact the shell serves, and it is not edited by
 * hand: every file under `src/` is one fragment of it, and this script writes
 * the artifact as their concatenation in path order. The numeric prefixes are
 * the order — `src/30-bot.js` before `src/40-vim/`, every sheet file under
 * `src/55-sheet/` in the order its rules stand in the stylesheet, and the
 * closing braces of the registration last. Nothing here knows what any
 * fragment says, so a feature is added by adding a file: no manifest, no
 * import list, no line to merge.
 *
 * Two kinds of fragment:
 *
 *   - `.js` — appended verbatim. Each one is a slice of the factory body, at
 *     the indentation the artifact carries (two tabs; the sheet's own CSS is
 *     at column zero, as CSS is).
 *   - `.css` — wrapped into a `sheet(...)` contribution, which is why the
 *     stylesheet is a list of files rather than one 600-line template
 *     literal: a rule belongs to the feature that owns it, and two features
 *     never meet in the same file. The wrapper is emitted around the file's
 *     text exactly as written, so an interpolation (`${BOT_CLASS}`) still
 *     resolves against the module's own scope at the moment the sheet is
 *     read. A backtick inside a `.css` fragment would close that literal
 *     early, so the assembler refuses one.
 *
 * `--check` writes nothing and exits non-zero when the artifact is stale —
 * which is what `verify.mjs` runs first, so a session that edited `src/` and
 * forgot to assemble fails loudly instead of passing on the old bytes.
 */

import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** This checkout's root, from the assembler's own location. */
const HERE = fileURLToPath(new URL('.', import.meta.url))
/** The fragments. */
const SRC = join(HERE, 'src')
/** The artifact the Loader serves. */
const ARTIFACT = join(HERE, 'lib', 'client.js')

/**
 * Every fragment under `src/`, in assembled order. A path's own ordering is
 * the assembler's only input, so the walk is a plain lexicographic sort of
 * relative paths rather than a directory-then-file traversal: `src/40-vim/*`,
 * then `src/55-sheet/*`, then `src/60-knob-write.js` — which is the order they
 * must stand in the file.
 * @param {string} root - the directory to walk.
 * @returns the absolute paths, sorted.
 */
function fragments(root = SRC) {
	/** @type {string[]} */
	const found = []
	/** @param {string} at */
	const walk = (at) => {
		for (const entry of readdirSync(at, { withFileTypes: true })) {
			const child = join(at, entry.name)
			if (entry.isDirectory()) walk(child)
			else if (/\.(?:js|css)$/.test(entry.name)) found.push(child)
		}
	}
	walk(root)
	// `sep` is `/` everywhere this runs; the replace keeps the sort honest if it is not.
	return found.sort((left, right) => {
		const a = relative(root, left).split(sep).join('/')
		const b = relative(root, right).split(sep).join('/')
		return a < b ? -1 : a > b ? 1 : 0
	})
}

/**
 * One fragment's contribution to the artifact.
 * @param {string} at - the fragment's absolute path.
 * @returns the text to append.
 */
function contribution(at) {
	const text = readFileSync(at, 'utf8')
	if (!at.endsWith('.css')) return text.endsWith('\n') ? text : `${text}\n`
	if (text.includes('`')) {
		throw new Error(`assemble: ${relative(HERE, at)} holds a backtick, which would close the sheet literal early`)
	}
	const body = text.endsWith('\n') ? text.slice(0, -1) : text
	// The closing delimiter sits at column zero, so the fragment's own text is
	// the whole of its value — the indentation of the call is not part of it.
	return `\t\tsheet(() => \`\n${body}\n\`)\n\n`
}

/**
 * The artifact, as `src/` composes it.
 * @param {string} root - the fragment directory, for the checks.
 * @returns the file's whole text.
 */
export function assemble(root = SRC) {
	return fragments(root).map(contribution).join('')
}

/** The artifact on disk, or the empty string before the first assembly. */
function shipped() {
	try {
		return readFileSync(ARTIFACT, 'utf8')
	} catch {
		return ''
	}
}

/**
 * Write the artifact, or — with `--check` — report whether it is current.
 * @param {string[]} argv - the command line.
 * @returns the process exit code.
 */
function main(argv) {
	const next = assemble()
	const current = shipped()
	if (argv.includes('--check')) {
		if (next === current) {
			console.log(`lib/client.js is current — ${fragments().length} fragments`)
			return 0
		}
		console.error('lib/client.js is stale: src/ no longer assembles to the shipped bytes.')
		console.error('Run `node assemble.mjs` and commit the artifact with the fragments.')
		return 1
	}
	writeFileSync(ARTIFACT, next)
	console.log(`wrote lib/client.js — ${fragments().length} fragments, ${next.length} bytes`)
	return 0
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
	process.exit(main(process.argv.slice(2)))
}
