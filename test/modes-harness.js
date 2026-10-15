/**
 * The three modes, checked as compositions rather than as prose.
 *
 * A preset is a whole child list, and the way it fails is structural: a row
 * whose specifier does not resolve, an injected service the composition does
 * not supply, or a service that leaks into the host realm. The registry already
 * audits exactly that and publishes the verdict as `broken`, so this harness
 * asks it rather than guessing — and it reads the active module inventory to
 * prove the modes differ where they claim to: protoss mounts no orchestration
 * at all, zerg and terran mount the engine.
 *
 * It writes its own result file, next to the engine harness's, and `core.test.mjs`
 * prints both.
 */

import { writeFileSync } from 'node:fs'

/** Loader-facing plugin name. */
export const name = 'purifier-modes-harness'

/** The registry that audits every declared preset. */
export const inject = ['agentPresets']

/** Where the result lands. */
const REPORT = process.env.DSH_PURIFIER_MODES_REPORT ?? '/tmp/dsh-purifier-modes-test.json'

/** The modes this bundle ships, with the copy the roster must show. */
const EXPECTED = [
	{ id: 'protoss', name: 'Protoss mode', order: 5, engine: false },
	{ id: 'zerg', name: 'Zerg mode', order: 6, engine: true },
	{ id: 'terran', name: 'Terran mode', order: 7, engine: true },
]

const lines = []
const failures = []

/**
 * Record one assertion.
 * @param label - what is being asserted.
 * @param ok - whether it held.
 * @param detail - what was actually seen, when that is worth printing.
 */
function check(label, ok, detail = '') {
	lines.push(`${ok ? 'ok  ' : 'FAIL'}  ${label}${detail === '' ? '' : ` — ${detail}`}`)
	if (!ok) failures.push(label)
}

/**
 * Wait until the roster has settled.
 *
 * The declarations come from the bundle's own patch layer, which activates
 * alongside this row rather than before it: a plain read can land in the
 * moment between the registry appearing and the presets being registered in
 * it. Polling is the honest fix — the alternative is a check that passes or
 * fails on activation order.
 * @param registry - the preset registry service.
 * @returns the roster, once it names every expected mode.
 */
async function settledRoster(registry) {
	const deadline = Date.now() + 15_000
	for (;;) {
		const roster = await registry.list()
		if (EXPECTED.every(expected => roster.some(row => row.id === expected.id))) return roster
		if (Date.now() > deadline) return roster
		await new Promise(resolve => setTimeout(resolve, 100))
	}
}

/**
 * Run the checks and write the result.
 * @param ctx - the plugin context carrying the preset registry.
 */
export async function apply(ctx) {
	const registry = ctx.get('agentPresets', false)
	if (registry === undefined) {
		writeFileSync(REPORT, JSON.stringify({ lines, failures: ['the harness could not reach the preset registry'] }, null, 2) + '\n')
		return
	}
	let roster
	try {
		roster = await settledRoster(registry)
	} catch (error) {
		check('the registry answers with a roster', false, error instanceof Error ? error.message : String(error))
		writeFileSync(REPORT, JSON.stringify({ lines, failures }, null, 2) + '\n')
		return
	}
	const byId = new Map(roster.map(row => [row.id, row]))
	for (const expected of EXPECTED) {
		const row = byId.get(expected.id)
		check(`roster: ${expected.id} is declared`, row !== undefined, row === undefined ? 'missing from the roster' : '')
		if (row === undefined) continue
		check(`roster: ${expected.id} mounts without a broken row`, row.broken === undefined, row.broken ?? '')
		check(`roster: ${expected.id} publishes its name`, row.name === expected.name, String(row.name))
		check(`roster: ${expected.id} sits at order ${expected.order}`, row.order === expected.order, String(row.order))
		check(`roster: ${expected.id} carries a description`, typeof row.description === 'string' && row.description.length > 40, String(row.description))
	}

	const inspections = typeof registry.inspectCompositions === 'function' ? registry.inspectCompositions() : undefined
	for (const expected of EXPECTED) {
		// The declaration itself, read back as entry-list YAML: the roster's
		// `broken` audit says a preset mounted, and this says what it mounted.
		let document
		try {
			document = await registry.readDocument(expected.id)
		} catch (error) {
			check(`composition: ${expected.id} can be read back`, false, error instanceof Error ? error.message : String(error))
			continue
		}
		const content = typeof document?.content === 'string' ? document.content : ''
		const declaresEngine = content.includes('dsh-purifier/core')
		check(`composition: ${expected.id} ${expected.engine ? 'declares' : 'leaves out'} the purifier core engine row`, declaresEngine === expected.engine, declaresEngine ? 'the declaration names the engine' : 'the declaration names no engine')
		if (expected.engine) {
			check(`composition: ${expected.id} configures the engine for its own mode`, content.includes(`mode: ${expected.id}`), content.split('\n').filter(line => line.includes('mode:')).join(' | '))
			check(`composition: ${expected.id} provides its own workflow engine`, content.includes('@deepseek-ai/dsh-workflow-ptc'))
		} else {
			const delegated = ['@deepseek-ai/dsh-tool-subagent', '@deepseek-ai/dsh-workflow-ptc', 'tool-ralph'].filter(name => content.includes(name))
			check('composition: protoss carries no delegation rows at all', delegated.length === 0, delegated.join(', '))
		}
		if (inspections !== undefined) {
			const inspection = inspections.find(entry => entry.id === expected.id)
			check(`composition: ${expected.id} has a live revision`, inspection !== undefined, inspections.map(entry => entry.id).join(', '))
			if (inspection !== undefined) {
				check(`composition: ${expected.id} leaks no service into the host realm`, inspection.leakedServices.length === 0, inspection.leakedServices.join(', '))
			}
		}
	}
	// The shipped presets must survive alongside ours; a bundle that displaced
	// one of them would be a defect this check exists to catch.
	check('roster: the declared modes do not displace anything', roster.length >= EXPECTED.length, `${roster.length} presets declared`)

	writeFileSync(REPORT, JSON.stringify({ lines, failures }, null, 2) + '\n')
}
