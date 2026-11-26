/**
 * The core engine's two contracts with the harness around it.
 *
 * The workflow runtime refuses a schema it cannot compile: an `enum` without a
 * `type` is not a supported subset, and the whole run dies before a child agent
 * exists. The tool layer refuses a result it cannot round-trip: an own property
 * set to `undefined` is not lossless JSON, so `core_plan` and `core_status`
 * answered with an error while the plan itself was fine.
 *
 * Both are cheap to get wrong again — a new enum field, a new optional key in
 * the plan view — so they are pinned here, away from any model or context.
 */

import assert from 'node:assert/strict'
import test from 'node:test'

import { describePlan } from '../../lib/core/describe.js'
import { STATE } from '../../lib/core/graph.js'
import { NODE_REPORT_SCHEMA, VERDICT_SCHEMA } from '../../lib/core/prompts.js'

/**
 * Every property of a schema, the root included, as a path and a node.
 * @param schema - the schema to walk.
 * @returns the entries found.
 */
function properties(schema) {
	const found = []
	/**
	 * @param node - the schema node.
	 * @param at - its path in the document.
	 */
	const walk = (node, at) => {
		if (node === null || typeof node !== 'object') return
		found.push({ path: at, node })
		for (const [key, child] of Object.entries(node.properties ?? {})) walk(child, `${at}.${key}`)
		if (node.items !== undefined) walk(node.items, `${at}[]`)
	}
	walk(schema, '$')
	return found
}

test('the report schemas stay inside the workflow runtime\'s supported subset', () => {
	for (const [name, schema] of [['node report', NODE_REPORT_SCHEMA], ['verdict', VERDICT_SCHEMA]]) {
		assert.equal(schema.type, 'object', `${name}: the root is an object`)
		assert.equal(schema.additionalProperties, false, `${name}: the root closes its properties`)
		for (const required of schema.required) {
			assert.ok(schema.properties[required] !== undefined, `${name}: required ${required} is declared`)
		}
		for (const { path, node } of properties(schema)) {
			if (path === '$') continue
			assert.equal(typeof node.type, 'string', `${name}: ${path} declares a type beside its other keywords`)
			if (node.enum !== undefined) {
				assert.ok(Array.isArray(node.enum) && node.enum.length > 0, `${name}: ${path}.enum is a non-empty list`)
				for (const value of node.enum) assert.equal(typeof value, node.type, `${name}: ${path}.enum member ${String(value)} matches ${node.type}`)
			}
			if (node.type === 'array') assert.ok(node.items !== undefined, `${name}: ${path} types its items`)
		}
	}
})

/** One plan record as the engine files it, with the maps its views read. */
function record() {
	return {
		objective: 'settle the plan',
		mode: 'terran',
		criteria: ['the evidence holds'],
		nodes: [
			{ id: 'a', goal: 'first', completion: 'non-empty-evidence' },
			{ id: 'b', goal: 'second', completion: 'attempted' },
		],
		edges: new Map([['a', []], ['b', ['a']]]),
		levels: new Map([['a', 0], ['b', 1]]),
		states: new Map([['a', STATE.success]]),
		settled: new Map([['a', { attempts: 1, report: { summary: 'done', evidence: ['x'] } }]]),
		verdict: undefined,
		batches: 1,
		agentsStarted: 1,
	}
}

test('a plan description is lossless JSON, with no undefined-valued key', () => {
	const described = describePlan(record(), 'terran')
	const roundTrip = JSON.parse(JSON.stringify(described.plan))
	assert.deepEqual(roundTrip, described.plan, 'the plan survives a JSON round trip unchanged')
	/**
	 * @param value - the value to inspect.
	 * @param at - its path in the document.
	 */
	const walk = (value, at) => {
		if (Array.isArray(value)) {
			value.forEach((item, index) => walk(item, `${at}[${index}]`))
			return
		}
		if (value === null || typeof value !== 'object') return
		for (const [key, child] of Object.entries(value)) {
			assert.notEqual(child, undefined, `${at}.${key} is not undefined`)
			walk(child, `${at}.${key}`)
		}
	}
	walk(described.plan, 'plan')
	assert.equal(described.verdict, undefined, 'a fresh plan carries no verdict')
	assert.equal(described.plan.verdict, undefined, 'and the view omits the key rather than leaving it undefined')
	assert.equal(described.plan.nodes[1].state, STATE.pending, 'a node the run has not touched is pending, not absent')
})

test('a settled plan carries the verifier\'s verdict in the same view', () => {
	const settled = record()
	settled.verdict = { verdict: 'keep', reasons: ['the evidence holds'], missing: [] }
	const described = describePlan(settled, 'terran')
	assert.deepEqual(JSON.parse(JSON.stringify(described.plan)).verdict, settled.verdict)
	assert.equal(described.mode, 'terran')
})

test('with no plan declared there is nothing to read and nothing to serialise', () => {
	const described = describePlan(undefined, 'zerg')
	assert.equal(described.plan, null)
	assert.equal(described.mode, 'zerg')
})
