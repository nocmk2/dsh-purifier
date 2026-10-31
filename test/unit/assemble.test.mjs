import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { assemble } from '../../assemble.mjs'

function fragments(t, files) {
	const root = mkdtempSync(path.join(tmpdir(), 'purifier-assemble-'))
	t.after(() => rmSync(root, { recursive: true, force: true }))
	for (const [name, text] of Object.entries(files)) {
		mkdirSync(path.dirname(path.join(root, name)), { recursive: true })
		writeFileSync(path.join(root, name), text)
	}
	return root
}

test('assembler sorts relative paths, includes nested fragments and normalizes trailing newlines', t => {
	const root = fragments(t, { '90-end.js': 'end', '25-rail/10-layout.js': 'layout\n', '25-rail/20-list.js': 'list\n', '00-start.js': 'start', 'notes.md': 'not code' })
	assert.equal(assemble(root), 'start\nlayout\nlist\nend\n')
})

test('CSS is wrapped without evaluating its live interpolation', t => {
	const css = 'body { color: ${COLOR}; }\n'
	const root = fragments(t, { '55-sheet/test.css': css })
	assert.equal(assemble(root), '\t\tsheet(() => `\nbody { color: ${COLOR}; }\n`)\n\n')
})

test('a CSS backtick is refused with the offending path', t => {
	const root = fragments(t, { 'bad.css': 'body { content: `; }' })
	assert.throws(() => assemble(root), /bad\.css holds a backtick/)
})

test('the tracked client artifact is exactly what the source fragments assemble', () => {
	assert.equal(assemble(), readFileSync(new URL('../../lib/client.js', import.meta.url), 'utf8'))
})
