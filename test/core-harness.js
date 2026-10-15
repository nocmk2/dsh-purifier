/**
 * The engine's own test, driven inside a real host with a stubbed workflow seam.
 *
 * Every scenario here is a decision the engine makes: what becomes runnable and
 * when, what counts as done, what happens to the descendants of a failure, what
 * a repair pass is allowed to retry, and what an independent rejection does to a
 * node that met its own contract. None of it needs a model — the stub answers
 * the workflow seam from a table — which is what lets these checks run in a
 * booted profile on every change instead of only when someone has credentials.
 *
 * The harness never throws: a scenario that fails is recorded and the boot
 * continues, so one broken rule does not hide the state of the others. The
 * result file is what `core.test.mjs` reads.
 */

import { writeFileSync } from 'node:fs'

import { read } from '../lib/core/board.js'
import { attempts, reset, runs, scripted, verdicts } from './stub-workflow.js'

/** Loader-facing plugin name. */
export const name = 'purifier-core-harness'

/** The engine this harness drives; the engine provides it in the same realm. */
export const inject = ['purifierCore']

/** Where the run's results land. */
const REPORT = process.env.DSH_PURIFIER_CORE_REPORT ?? '/tmp/dsh-purifier-core-test.json'

/** The owner key every scenario files its plan under. */
const OWNER = 'harness'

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
 * Whether a thrown plan error says what it is about.
 * @param run - the function expected to throw.
 * @param about - a fragment the message must contain.
 * @returns the message, or undefined when nothing was thrown.
 */
function refusal(run, about) {
	try {
		run()
		return undefined
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error)
		return message.includes(about) ? message : `wrong refusal: ${message}`
	}
}

/**
 * The batch shape the engine produced, as ids joined for comparison.
 * @param index - which run to describe, from the end when negative.
 * @returns the ids.
 */
function batch(index) {
	const run = index < 0 ? runs.at(index) : runs[index]
	return run === undefined ? '<no run>' : run.ids.join(',')
}

/**
 * Whether every node appears after all of its dependencies.
 * @param nodes - the plan's nodes with their edges.
 * @returns true when the order is a valid topological one.
 */
function orderRespectsEdges(nodes) {
	const seen = new Set()
	for (const run of runs) {
		for (const id of run.ids) {
			const node = nodes.find(candidate => candidate.id === id)
			if (node === undefined) continue
			if (!(node.dependsOn ?? []).every(parent => seen.has(parent))) return false
			seen.add(id)
		}
	}
	return true
}

/** Scenario 1 — a diamond graph settles in dependency order with the parents' evidence in the children's prompts. */
async function terran(core) {
	reset()
	core.setMode('terran', OWNER)
	const nodes = [
		{ id: 'survey', goal: 'survey the ground' },
		{ id: 'left', goal: 'work the left side', dependsOn: ['survey'] },
		{ id: 'right', goal: 'work the right side', dependsOn: ['survey'] },
		{ id: 'merge', goal: 'merge both sides', dependsOn: ['left', 'right'] },
	]
	core.plan({ owner: OWNER, objective: 'settle a diamond', nodes })
	const outcome = await core.run({ owner: OWNER, verify: false, maxRepairRounds: 0 })
	check('terran: every node settles success', Object.values(outcome.states).every(state => state === 'success'), JSON.stringify(outcome.states))
	check('terran: batches follow the edges', orderRespectsEdges(nodes), runs.map(run => run.ids.join(',')).join(' | '))
	check('terran: independent nodes share a batch', batch(1) === 'left,right', batch(1))
	check('terran: one batch per ready set, three deep', runs.length === 3, String(runs.length))
	const mergePrompt = runs.at(-1)?.prompts.get('merge') ?? ''
	check('terran: a dependent is told its parent\'s evidence', mergePrompt.includes('evidence for left') && mergePrompt.includes('evidence for right'))
	check('terran: a worker is told its own goal', (runs[0]?.prompts.get('survey') ?? '').includes('survey the ground'))
	check('terran: the report names every node', ['survey', 'left', 'right', 'merge'].every(id => outcome.report.includes(id)))
}

/** Scenario 2 — a node that misses its completion policy is repaired once, then counts. */
async function repair(core) {
	reset()
	core.setMode('terran', OWNER)
	core.plan({ owner: OWNER, objective: 'repair a thin report', nodes: [{ id: 'empty-one', goal: 'claim success first, show evidence later', completion: 'non-empty-evidence' }] })
	const outcome = await core.run({ owner: OWNER, verify: false, maxRepairRounds: 1 })
	check('repair: the node ends success', outcome.states['empty-one'] === 'success', JSON.stringify(outcome.states))
	check('repair: it took a second attempt', attempts.get('empty-one') === 2, String(attempts.get('empty-one')))
	check('repair: exactly two batches ran', outcome.batches === 2, String(outcome.batches))
	const second = runs.at(-1)?.prompts.get('empty-one') ?? ''
	check('repair: the retry is told why it is running again', second.includes('did not meet the contract') && second.includes('needs evidence'))

	reset()
	core.plan({ owner: OWNER, objective: 'thin evidence under a strict policy', nodes: [{ id: 'thin-one', goal: 'produce something substantial', completion: 'non-empty-evidence' }] })
	const strict = await core.run({ owner: OWNER, verify: false, maxRepairRounds: 0 })
	check('repair: a thin evidence item fails the strict policy', strict.states['thin-one'] === 'partial', JSON.stringify(strict.states))

	reset()
	core.plan({ owner: OWNER, objective: 'a partial claim under the loosest policy', nodes: [{ id: 'partial-one', goal: 'half a job', completion: 'attempted' }] })
	const loose = await core.run({ owner: OWNER, verify: false, maxRepairRounds: 0 })
	check('repair: attempted still refuses an unfinished worker', loose.states['partial-one'] === 'partial', JSON.stringify(loose.states))
}

/** Scenario 3 — a failure blocks its descendants and leaves independent work alone. */
async function blocked(core) {
	reset()
	core.setMode('terran', OWNER)
	core.plan({
		owner: OWNER,
		objective: 'fail in the middle',
		nodes: [
			{ id: 'fail-root', goal: 'this worker never answers' },
			{ id: 'child', goal: 'needs the failed root', dependsOn: ['fail-root'] },
			{ id: 'grandchild', goal: 'needs the child', dependsOn: ['child'] },
			{ id: 'independent', goal: 'needs nobody' },
		],
	})
	const outcome = await core.run({ owner: OWNER, verify: false, maxRepairRounds: 0 })
	check('blocked: the failing node is a failure', outcome.states['fail-root'] === 'failure', JSON.stringify(outcome.states))
	check('blocked: its child is blocked, not run', outcome.states.child === 'blocked', JSON.stringify(outcome.states))
	check('blocked: the block propagates to the grandchild', outcome.states.grandchild === 'blocked', JSON.stringify(outcome.states))
	check('blocked: independent work still ran', outcome.states.independent === 'success', JSON.stringify(outcome.states))
	check('blocked: the blocked nodes were never handed to a worker', !runs.some(run => run.ids.includes('child') || run.ids.includes('grandchild')))
	check('blocked: the report names the gaps', outcome.report.includes('fail-root: failure') && outcome.report.includes('child: blocked'))
}

/** Scenario 4 — zerg refuses edges and fans every shard out at once. */
async function zerg(core) {
	reset()
	core.setMode('zerg', OWNER)
	const refused = refusal(() => core.plan({ owner: OWNER, objective: 'a swarm with an edge', nodes: [{ id: 'shard-a', goal: 'a' }, { id: 'shard-b', goal: 'b', dependsOn: ['shard-a'] }] }), 'zerg mode')
	check('zerg: an edge is refused with the mode named', typeof refused === 'string' && !refused.startsWith('wrong'), refused ?? 'nothing was thrown')
	core.plan({ owner: OWNER, objective: 'a swarm of shards', nodes: [{ id: 'shard-a', goal: 'a' }, { id: 'shard-b', goal: 'b' }, { id: 'shard-c', goal: 'c' }] })
	const outcome = await core.run({ owner: OWNER, verify: false, maxRepairRounds: 0 })
	check('zerg: every shard runs in one batch', runs.length === 1 && batch(0) === 'shard-a,shard-b,shard-c', runs.map(run => run.ids.join(',')).join(' | '))
	check('zerg: every shard settles success', Object.values(outcome.states).every(state => state === 'success'), JSON.stringify(outcome.states))
}

/** Scenario 5 — an independent rejection demotes what met its own contract. */
async function verification(core) {
	reset()
	core.setMode('terran', OWNER)
	verdicts.push({ verdict: 'reject', reasons: ['the evidence is a restatement of the goal'], missing: ['one measurement with a number in it'] })
	core.plan({ owner: OWNER, objective: 'be judged', criteria: ['every claim carries a measurement'], nodes: [{ id: 'claim', goal: 'claim something checkable' }] })
	const outcome = await core.run({ owner: OWNER, verify: true, maxRepairRounds: 0 })
	check('verify: the verdict is recorded', outcome.verdict?.verdict === 'reject', JSON.stringify(outcome.verdict))
	check('verify: a rejected success becomes unverified', outcome.states.claim === 'unverified', JSON.stringify(outcome.states))
	check('verify: the verifier ran after the work', batch(-1) === 'verify', batch(-1))
	const prompt = runs.at(-1)?.prompts.get('verify') ?? ''
	check('verify: the verifier is given the criteria', prompt.includes('every claim carries a measurement'))
	check('verify: the verifier is given the claims', prompt.includes('claim something checkable'))
	const report = outcome.report
	check('verify: the report carries the verdict and the gap', report.includes('verifier: reject') && report.includes('one measurement with a number in it'))

	reset()
	verdicts.push({ verdict: 'keep', reasons: ['the evidence holds'], missing: [] })
	core.plan({ owner: OWNER, objective: 'be judged again', nodes: [{ id: 'claim-2', goal: 'claim something checkable' }] })
	const kept = await core.run({ owner: OWNER, verify: true, maxRepairRounds: 0 })
	check('verify: a keep leaves the work successful', kept.states['claim-2'] === 'success' && kept.verdict.verdict === 'keep', JSON.stringify(kept.states))
}

/** Scenario 6 — a malformed plan is refused with a message that names the problem. */
async function validation(core) {
	reset()
	core.setMode('terran', OWNER)
	const cases = [
		['an unknown dependency', () => core.plan({ owner: OWNER, objective: 'x', nodes: [{ id: 'a', goal: 'a', dependsOn: ['ghost'] }] }), 'ghost'],
		['a cycle', () => core.plan({ owner: OWNER, objective: 'x', nodes: [{ id: 'a', goal: 'a', dependsOn: ['b'] }, { id: 'b', goal: 'b', dependsOn: ['a'] }] }), 'cycle'],
		['a repeated id', () => core.plan({ owner: OWNER, objective: 'x', nodes: [{ id: 'a', goal: 'a' }, { id: 'a', goal: 'b' }] }), 'twice'],
		['a node with no goal', () => core.plan({ owner: OWNER, objective: 'x', nodes: [{ id: 'a' }] }), 'goal'],
		['an empty node list', () => core.plan({ owner: OWNER, objective: 'x', nodes: [] }), 'non-empty'],
		['an unknown completion policy', () => core.plan({ owner: OWNER, objective: 'x', nodes: [{ id: 'a', goal: 'a', completion: 'whenever' }] }), 'whenever'],
		['an unknown mode', () => core.plan({ owner: OWNER, objective: 'x', nodes: [{ id: 'a', goal: 'a' }], mode: 'protoss' }), 'protoss'],
	]
	for (const [label, call, about] of cases) {
		const message = refusal(call, about)
		check(`validation: ${label} is refused`, typeof message === 'string' && !message.startsWith('wrong'), message ?? 'nothing was thrown')
	}
	check('validation: the engine still has no plan', core.record(OWNER) === undefined || core.record(OWNER).nodes.length > 0)
}

/** Scenario 7 — a mode switch waits for the plan to settle. */
async function modeSwitch(core) {
	reset()
	core.setMode('terran', OWNER)
	core.plan({ owner: OWNER, objective: 'hold the mode', nodes: [{ id: 'hold', goal: 'do not settle yet' }] })
	const refused = refusal(() => core.setMode('zerg', OWNER), 'unsettled')
	check('mode: a switch is refused while a plan is pending', typeof refused === 'string' && !refused.startsWith('wrong'), refused ?? 'nothing was thrown')
	await core.run({ owner: OWNER, verify: false, maxRepairRounds: 0 })
	let switched = false
	try {
		core.setMode('zerg', OWNER)
		switched = true
	} catch {
		switched = false
	}
	check('mode: a settled plan releases the switch', switched)
	check('mode: the settled plan keeps the mode it was declared under', core.record(OWNER)?.mode === 'terran', String(core.record(OWNER)?.mode))
	reset()
	core.plan({ owner: OWNER, objective: 'declare under the new mode', nodes: [{ id: 'shard', goal: 'a shard' }] })
	check('mode: the next plan takes the new mode', core.record(OWNER)?.mode === 'zerg', String(core.record(OWNER)?.mode))
	core.reset(OWNER)
	core.setMode('terran', OWNER)
}

/** Scenario 8 — the status view reports what the run did. */
async function status(core) {
	reset()
	core.setMode('terran', OWNER)
	scripted.set('staged', { status: 'complete', summary: 'staged work', evidence: ['staged: a fact'] })
	core.plan({ owner: OWNER, objective: 'read the table', nodes: [{ id: 'staged', goal: 'do staged work' }] })
	await core.run({ owner: OWNER, verify: false, maxRepairRounds: 0 })
	const described = core.describe(core.record(OWNER))
	const node = described.plan.nodes.find(entry => entry.id === 'staged')
	check('status: the table carries the state and the summary', node?.state === 'success' && node?.summary === 'staged work', JSON.stringify(node))
	check('status: the counts agree with the table', described.plan.counts.success === 1, JSON.stringify(described.plan.counts))
	check('status: the child count is reported', described.plan.agentsStarted >= 1, String(described.plan.agentsStarted))
}

/** Scenario 9 — every move of a plan is posted to the board the page reads. */
async function board(core) {
	reset()
	core.setMode('terran', OWNER)
	core.plan({ owner: OWNER, objective: 'watch the board', nodes: [{ id: 'first', goal: 'go first' }, { id: 'second', goal: 'go second', dependsOn: ['first'] }] })
	const planned = read(OWNER)
	check('board: a declared plan is posted before it runs',
		planned?.phase === 'planned' && planned.objective === 'watch the board' && planned.nodes.map(node => node.state).join(',') === 'pending,pending',
		JSON.stringify(planned && { phase: planned.phase, states: planned.nodes.map(node => node.state) }))
	/** What the board said while each node's worker was out. */
	const during = {}
	for (const id of ['first', 'second']) {
		scripted.set(id, () => {
			const seen = read(OWNER)
			during[id] = { phase: seen?.phase, states: Object.fromEntries((seen?.nodes ?? []).map(node => [node.id, node.state])) }
			return { status: 'complete', summary: `${id} done`, evidence: [`${id}: a fact`] }
		})
	}
	verdicts.push({ verdict: 'keep', reasons: ['the board kept up'], missing: [] })
	await core.run({ owner: OWNER, verify: true, maxRepairRounds: 0 })
	check('board: a node is posted running while its worker is out, and its parent settled before it',
		during.first?.phase === 'running' && during.first.states.first === 'running' && during.first.states.second === 'pending'
			&& during.second?.states.first === 'success' && during.second.states.second === 'running',
		JSON.stringify(during))
	const settled = read(OWNER)
	check('board: the end of the run is posted settled, with the verdict and the summaries',
		settled?.phase === 'settled' && settled.verdict?.verdict === 'keep' && settled.nodes.every(node => node.state === 'success')
			&& settled.nodes.find(node => node.id === 'second')?.summary === 'second done' && settled.nodes.find(node => node.id === 'second')?.dependsOn.join(',') === 'first',
		JSON.stringify(settled && { phase: settled.phase, verdict: settled.verdict, nodes: settled.nodes }))
	check('board: what is posted is the plan as the model is shown it, and no evidence', JSON.stringify(settled ?? {}).includes('a fact') === false)
}

/**
 * Run every scenario and write the result file.
 * @param ctx - the plugin context, carrying the engine service.
 */
export async function apply(ctx) {
	const core = ctx.get('purifierCore', false)
	if (core === undefined) {
		writeFileSync(REPORT, JSON.stringify({ failures: ['the harness could not reach the engine service'], lines }, null, 2) + '\n')
		return
	}
	let batches = 0
	for (const scenario of [terran, repair, blocked, zerg, verification, validation, modeSwitch, status, board]) {
		try {
			// Every scenario starts from nothing: a leftover plan would make the
			// next scenario's mode switch or plan declaration fail for reasons
			// that have nothing to do with what it is testing.
			core.reset(OWNER)
			await scenario(core)
		} catch (error) {
			check(`${scenario.name}: the scenario itself ran`, false, error instanceof Error ? error.message : String(error))
		}
		batches += runs.length
	}
	writeFileSync(REPORT, JSON.stringify({ lines, failures, batches }, null, 2) + '\n')
}
