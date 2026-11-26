/**
 * The public view of a plan: what the board draws and what `core_status` and
 * `core_plan` hand back.
 *
 * Kept apart from the engine because it is a pure reduction over a record, and
 * because its one hard rule is testable without a context or a model: a tool
 * result has to round-trip through JSON, so nothing here may be an own property
 * set to `undefined`. The verdict is therefore present only when a verifier ran,
 * and a node's state is named rather than left to be read as absent.
 */

import { STATE, tally } from './graph.js'

/**
 * Everything a caller needs to see about one plan, as plain data.
 * @param record - the plan record, or undefined when nothing is declared.
 * @param mode - the engine's default mode, reported when no plan stands.
 * @returns the description.
 */
export function describePlan(record, mode) {
	if (record === undefined) return { plan: null, mode }
	const counts = tally(record.nodes, record.states)
	/** @type {Record<string, unknown>} */
	const plan = {
		objective: record.objective,
		mode: record.mode,
		criteria: record.criteria,
		nodes: record.nodes.map(node => ({
			id: node.id,
			goal: node.goal,
			dependsOn: record.edges.get(node.id) ?? [],
			wave: record.levels.get(node.id) ?? 0,
			completion: node.completion,
			state: record.states.get(node.id) ?? STATE.pending,
			attempts: record.settled.get(node.id)?.attempts ?? 0,
			summary: record.settled.get(node.id)?.report?.summary ?? record.settled.get(node.id)?.reason ?? '',
		})),
		counts: counts.counts,
		batches: record.batches,
		agentsStarted: record.agentsStarted,
	}
	if (record.verdict !== undefined) plan.verdict = record.verdict
	return { plan, mode }
}
