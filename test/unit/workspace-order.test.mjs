/**
 * The order patch's two anchor sets, kept honest without an installed app.
 *
 * The patch carries one set for the readable bundle it was first written
 * against and one for the minified bundle the app ships now. Only one of them is
 * exercised by `order.test.mjs` on any given machine — whichever the installed
 * app happens to be — so both are assembled here out of their own anchors and
 * put through the classifier. That is enough to catch a typo, a duplicated count,
 * or a replacement that stopped producing the edit it claims, before the shape
 * rots into "the patch refuses on that build" for every reader who has it.
 */

import assert from 'node:assert/strict'
import test from 'node:test'

import { ANCHOR_SHAPES, MARKER, patchWorkspaceClient, shapeOf } from '../../lib/workspace-order.js'

/**
 * A bundle that answers to one shape: every anchor, exactly as often as its
 * count declares.
 * @param shape - one anchor set.
 * @returns the text.
 */
function bundleFor(shape) {
	// Each build binds the primitives module under its own generated name; the
	// patch has to read it from the bundle rather than carry one build's name.
	const primitives = shape.name === 'minified'
		? 'let _deepseek_ai_dsh_client_ui_primitives_client=require("@deepseek-ai/dsh-client-ui-primitives/client");'
		: 'let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");'
	return [primitives, ...shape.edits.flatMap((edit) => Array.from({ length: edit.count }, () => edit.find))].join('\n')
}

test('every anchor shape is complete and classifies a bundle built from its own anchors', () => {
	assert.ok(ANCHOR_SHAPES.length >= 2, 'the readable and the minified bundle are both known')
	for (const shape of ANCHOR_SHAPES) {
		assert.equal(shapeOf(bundleFor(shape)).name, shape.name, `${shape.name} classifies its own bundle`)
	}
})

test('patching through either shape makes the same edits, token for token', () => {
	for (const shape of ANCHOR_SHAPES) {
		const patched = patchWorkspaceClient(bundleFor(shape))
		assert.ok(patched.includes(MARKER), `${shape.name}: the marker names the inserted block`)
		assert.equal((patched.match(/function orderByActivity\(/g) ?? []).length, 1, `${shape.name}: the sort is inserted once`)
		assert.equal((patched.match(/function recentFirstGroups\(/g) ?? []).length, 1, `${shape.name}: the group order is inserted once`)
		assert.equal((patched.match(/orderForMode\(/g) ?? []).length, 4, `${shape.name}: three call sites plus the declaration`)
		assert.equal((patched.match(/list\.projectionsBySession,/g) ?? []).length, 3, `${shape.name}: all three memos follow the status board`)
		assert.ok(patched.includes('"orderBy.running": "运行中 / 刚运行完"'), `${shape.name}: the Chinese label is inserted`)
		assert.ok(patched.includes('"orderBy.running": "Running / just finished"'), `${shape.name}: the English label is inserted`)
		assert.ok(patched.includes('persist: "dsh.workspace.view.v6"'), `${shape.name}: the persisted key moves`)
		assert.ok(patched.includes('orderBy: "running"'), `${shape.name}: the default moves`)
	}
})

test('a bundle that is missing one anchor is refused rather than half-patched', () => {
	for (const shape of ANCHOR_SHAPES) {
		const parts = shape.edits.flatMap((edit) => Array.from({ length: edit.count }, () => edit.find))
		const broken = parts.slice(1).join('\n')
		assert.throws(() => patchWorkspaceClient(broken), /moved it/, `${shape.name}: the refusal names the anchor`)
	}
})

test('both shapes are the same sixteen edits in the same order', () => {
	const labels = new Set()
	for (const shape of ANCHOR_SHAPES) labels.add(shape.edits.map((edit) => edit.label).join('|'))
	assert.equal(labels.size, 1, `the shapes disagree: ${[...labels].join(' vs ')}`)
	assert.equal([...labels][0].split('|').length, 16, 'sixteen edits')
})

test('a patched bundle is returned as-is rather than patched twice', () => {
	const patched = patchWorkspaceClient(bundleFor(ANCHOR_SHAPES[0]))
	assert.equal(patchWorkspaceClient(patched), patched)
})

test('the injected menu icon follows the primitives binding of the bundle it patches', () => {
	const aliasByShape = {
		readable: '_deepseek_ai_dsh_client_ui_primitives',
		minified: '_deepseek_ai_dsh_client_ui_primitives_client',
	}
	for (const shape of ANCHOR_SHAPES) {
		const alias = aliasByShape[shape.name]
		assert.ok(alias, `${shape.name}: has a test expectation`)
		const patched = patchWorkspaceClient(bundleFor(shape))
		assert.ok(patched.includes(`${alias}.IconPlayOutlineRegular`), `${shape.name}: uses its own primitives binding`)
		assert.equal(
			patched.includes('_deepseek_ai_dsh_client_ui_primitives.IconPlayOutlineRegular'),
			alias === '_deepseek_ai_dsh_client_ui_primitives',
			`${shape.name}: does not name the other build's binding`,
		)
	}
})

test('a bundle whose primitives import moved is refused instead of patched', () => {
	const withoutPrimitives = bundleFor(ANCHOR_SHAPES[1]).replace(/^let .*\n/, '')
	assert.throws(() => patchWorkspaceClient(withoutPrimitives), /primitives import moved/)
})
