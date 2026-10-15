/**
 * Reduce: turning settled nodes into one report a model can act on.
 *
 * Puri's swarm merges in code rather than in a model, because the merge is
 * bookkeeping — which shards reported, which evidence is the same evidence
 * twice, which claims never arrived — and bookkeeping is cheaper and more
 * reliable done directly. The same holds here. What the model receives is the
 * reduced view: the outcome per node, the distinct evidence behind it, and the
 * gaps it has to reason about.
 */

import { STATE } from './graph.js'

/** How a settled state reads in a one-word column. */
const MARK = {
	[STATE.pending]: 'wait',
	[STATE.running]: 'run ',
	[STATE.success]: 'ok  ',
	[STATE.partial]: 'part',
	[STATE.unverified]: 'unvr',
	[STATE.failure]: 'FAIL',
	[STATE.blocked]: 'blkd',
	[STATE.skipped]: 'skip',
}

/**
 * Normalize one evidence string for comparison: whitespace collapsed and case
 * folded, so the same command quoted twice is one fact rather than two.
 * @param value - the evidence text.
 * @returns the comparison key.
 */
function evidenceKey(value) {
	return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

/**
 * Merge every settled node's evidence into one de-duplicated list.
 *
 * Deduplication is by normalized text and keeps the first node that showed it,
 * which is the one whose work the evidence actually belongs to. The count of
 * dropped duplicates is reported rather than hidden: a swarm whose shards all
 * found the same fact found one fact.
 * @param nodes - the plan's nodes.
 * @param settled - settled state and report per node id.
 * @param limit - maximum characters for one evidence entry.
 * @returns the distinct evidence, the duplicate count, and how many entries were dropped by the entry cap.
 */
export function mergeEvidence(nodes, settled, limit) {
	const seen = new Map()
	let duplicates = 0
	for (const node of nodes) {
		for (const item of settled.get(node.id)?.report?.evidence ?? []) {
			const key = evidenceKey(item)
			if (key === '') continue
			if (seen.has(key)) {
				duplicates += 1
				continue
			}
			seen.set(key, { node: node.id, text: item.length <= limit ? item : `${item.slice(0, limit)}…` })
		}
	}
	return { entries: [...seen.values()], duplicates }
}

/**
 * The shortfall list: every node that did not come out clean, and why.
 *
 * A node that never ran has no settled entry — its state lives in the state
 * map alone — so the state map is the source of truth here and the settled
 * record only adds the reason and the blocker when there is one.
 * @param nodes - the plan's nodes.
 * @param settled - settled state and report per node id.
 * @param states - current state per node id.
 * @returns one line per gap.
 */
export function gaps(nodes, settled, states) {
	const lines = []
	for (const node of nodes) {
		const state = states.get(node.id) ?? settled.get(node.id)?.state ?? STATE.pending
		if (state === STATE.success || state === STATE.unverified) continue
		const reason = settled.get(node.id)?.reason ?? ''
		const blocker = settled.get(node.id)?.report?.blocker ?? ''
		lines.push(`${node.id}: ${state}${reason === '' ? '' : ` — ${reason}`}${blocker === '' ? '' : ` (${blocker})`}`)
	}
	return lines
}

/**
 * Render the run's report, bounded to the caller's budget.
 *
 * The order is deliberate: outcome first, because that is what a model needs to
 * decide its next move; then the evidence, because that is what it must not
 * re-derive; then the gaps, because those are what a repair round would run.
 * @param options - the run's identity, its nodes, states, and merge output.
 * @returns the report text.
 */
export function renderRun(options) {
	const { mode, objective, nodes, settled, states, levels, evidence, duplicates, verdict, criteria, budget } = options
	const counts = new Map()
	for (const node of nodes) {
		const state = states.get(node.id) ?? settled.get(node.id)?.state ?? STATE.pending
		counts.set(state, (counts.get(state) ?? 0) + 1)
	}
	const tally = [...counts.entries()].map(([state, count]) => `${count} ${state}`).join(', ')
	const lines = [
		`purifier ${mode} run — ${tally}`,
		'',
		`objective: ${objective}`,
		'',
		'nodes',
	]
	for (const node of [...nodes].sort((left, right) => (levels.get(left.id) ?? 0) - (levels.get(right.id) ?? 0))) {
		const entry = settled.get(node.id)
		const state = states.get(node.id) ?? entry?.state ?? STATE.pending
		const summary = entry?.report?.summary ?? entry?.reason ?? ''
		lines.push(`  ${MARK[state] ?? '?   '} w${levels.get(node.id) ?? 0} ${node.id}  ${summary}`)
	}
	if (evidence.entries.length > 0) {
		lines.push('', `evidence (${evidence.entries.length} distinct${duplicates === 0 ? '' : `, ${duplicates} duplicate${duplicates === 1 ? '' : 's'} dropped`})`)
		for (const entry of evidence.entries) lines.push(`  [${entry.node}] ${entry.text}`)
	}
	const shortfall = gaps(nodes, settled, states)
	if (shortfall.length > 0) {
		lines.push('', 'gaps')
		for (const line of shortfall) lines.push(`  ${line}`)
	}
	if (criteria.length > 0) {
		lines.push('', 'acceptance criteria')
		for (const item of criteria) lines.push(`  - ${item}`)
	}
	if (verdict !== undefined) {
		lines.push('', `verifier: ${verdict.verdict}${verdict.reasons.length === 0 ? '' : ` — ${verdict.reasons.join('; ')}`}`)
		if ((verdict.missing ?? []).length > 0) lines.push(`  missing: ${verdict.missing.join('; ')}`)
	}
	const text = lines.join('\n')
	return text.length <= budget ? text : `${text.slice(0, budget)}\n[report clipped at ${budget} characters]`
}
