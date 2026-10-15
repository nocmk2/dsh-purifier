/**
 * The plan model: nodes, contracts, and the scheduling arithmetic over them.
 *
 * Purifier's graph core is a contract-aware DAG — each node declares what it
 * needs, what it produces, and how much it must show before it counts as done.
 * This module owns that model and nothing else: no children, no prompts, no
 * session. Everything here is a pure function over plain data, which is what
 * lets the engine's scheduling be tested without a model in the loop.
 *
 * Two shapes of plan share it. Terran honours `dependsOn` and runs nodes as
 * their inputs settle; Zerg refuses edges altogether, because a swarm is the
 * mode you choose precisely when the pieces are independent — a shard that
 * needs another shard's answer is a graph, not a swarm.
 */

/** Node states, as puri's seven-state set plus the ones a run needs to be resumable. */
export const STATE = {
	/** Declared, not yet runnable (a dependency has not settled). */
	pending: 'pending',
	/** In flight in the current batch. */
	running: 'running',
	/** Ran, and met its completion policy. */
	success: 'success',
	/** Ran, but its report did not meet the declared completion policy. */
	partial: 'partial',
	/** Ran and met policy, but the verifier did not accept the evidence. */
	unverified: 'unverified',
	/** The node itself errored, or its worker returned no usable report. */
	failure: 'failure',
	/** A dependency failed or was blocked; this node was never run. */
	blocked: 'blocked',
	/** Dropped by the caller or by a repair decision. */
	skipped: 'skipped',
}

/** Completion policies, loosest first — puri's Attempted / SuccessfulCall / NonEmptyEvidence. */
export const COMPLETION = {
	/** Any report settles the node; a tool call that returned something counts. */
	attempted: 'attempted',
	/** The report must claim success and carry at least one piece of evidence. */
	'successful-call': 'successful-call',
	/** Every piece of evidence must be distinct and non-empty after trimming. */
	'non-empty-evidence': 'non-empty-evidence',
}

/** A plan error the caller can act on: bad ids, bad edges, a cycle, a mode mismatch. */
export class PlanError extends Error {
	/**
	 * @param message - what is wrong with the plan.
	 */
	constructor(message) {
		super(message)
		this.name = 'PlanError'
	}
}

/** Whether a value is a plain object. */
function isObject(value) {
	return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * One string field, trimmed, with a default.
 * @param value - the raw value.
 * @param fallback - the value to use when the field is absent or empty.
 * @returns the string.
 */
function text(value, fallback = '') {
	return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback
}

/**
 * One string list, trimmed and de-duplicated in first-seen order.
 * @param value - the raw value.
 * @returns the list.
 */
function list(value) {
	if (!Array.isArray(value)) return []
	const seen = new Set()
	const out = []
	for (const item of value) {
		const entry = text(item)
		if (entry === '' || seen.has(entry)) continue
		seen.add(entry)
		out.push(entry)
	}
	return out
}

/**
 * Read one node's `dependsOn`, keeping the difference between "no edges
 * declared" and "declared with no edges": an explicit empty list is a root
 * node, an omitted list is a node the resource-family fallback may order.
 * @param raw - the node's raw value.
 * @returns the declared edges, or undefined.
 */
function edges(raw) {
	if (!Array.isArray(raw)) return undefined
	return list(raw)
}

/**
 * Validate and normalize the caller's nodes.
 * @param raw - the `nodes` value from a plan call.
 * @param mode - the execution mode the plan is being declared for.
 * @returns the normalized nodes.
 * @throws {PlanError} when a node is malformed, ids repeat, or edges break the mode.
 */
export function normalizeNodes(raw, mode) {
	if (!Array.isArray(raw) || raw.length === 0) throw new PlanError('nodes must be a non-empty array')
	const nodes = []
	const ids = new Set()
	for (const [index, value] of raw.entries()) {
		if (!isObject(value)) throw new PlanError(`node ${index} must be an object`)
		const id = text(value.id)
		if (id === '') throw new PlanError(`node ${index} needs an id`)
		if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id)) throw new PlanError(`node id ${JSON.stringify(id)} must be a slug: letters, digits, dot, dash, underscore`)
		if (ids.has(id)) throw new PlanError(`node id ${JSON.stringify(id)} is declared twice`)
		ids.add(id)
		const goal = text(value.goal)
		if (goal === '') throw new PlanError(`node ${id} needs a goal`)
		const completion = text(value.completion, COMPLETION['successful-call'])
		if (COMPLETION[completion] === undefined) {
			throw new PlanError(`node ${id} has completion ${JSON.stringify(completion)}; use one of ${Object.keys(COMPLETION).join(', ')}`)
		}
		const declared = edges(value.dependsOn)
		if (mode === 'zerg' && declared !== undefined && declared.length > 0) {
			throw new PlanError(`node ${id} declares dependencies, but the engine is in zerg mode: a swarm runs independent shards. Switch to terran (core_mode) or drop dependsOn.`)
		}
		nodes.push({
			id,
			goal,
			action: text(value.action),
			dependsOn: declared,
			requires: list(value.requires),
			produces: list(value.produces),
			completion,
			model: text(value.model),
			provider: text(value.provider),
		})
	}
	for (const node of nodes) {
		for (const dependency of node.dependsOn ?? []) {
			if (!ids.has(dependency)) throw new PlanError(`node ${node.id} depends on ${JSON.stringify(dependency)}, which no node declares`)
			if (dependency === node.id) throw new PlanError(`node ${node.id} depends on itself`)
		}
	}
	assertAcyclic(nodes)
	return nodes
}

/**
 * Refuse a cycle with the path that proves it, because "invalid graph" is not
 * something a caller can act on and a cycle path is.
 * @param nodes - the normalized nodes.
 * @throws {PlanError} when a cycle exists.
 */
function assertAcyclic(nodes) {
	const byId = new Map(nodes.map(node => [node.id, node]))
	const done = new Set()
	const open = new Set()
	const path = []
	const visit = (node) => {
		if (done.has(node.id)) return
		if (open.has(node.id)) {
			const at = path.indexOf(node.id)
			throw new PlanError(`dependency cycle: ${[...path.slice(at), node.id].join(' -> ')}`)
		}
		open.add(node.id)
		path.push(node.id)
		for (const dependency of node.dependsOn ?? []) visit(byId.get(dependency))
		path.pop()
		open.delete(node.id)
		done.add(node.id)
	}
	for (const node of nodes) visit(node)
}

/**
 * The dependency edges a plan actually has.
 *
 * A node that declares no `dependsOn` at all falls back to the resource-family
 * rule puri keeps for legacy plans: nodes touching the same family run in
 * declaration order. The family is read off the node's own text, so the
 * fallback needs no extra field from the caller.
 * @param nodes - the normalized nodes.
 * @returns one edge map from node id to the ids it must follow.
 */
export function edgesOf(nodes) {
	const families = new Map()
	for (const node of nodes) {
		if (node.dependsOn !== undefined) continue
		const family = familyOf(node)
		const previous = families.get(family)
		if (previous !== undefined) node.dependsOn = [previous]
		families.set(family, node.id)
	}
	return new Map(nodes.map(node => [node.id, node.dependsOn ?? []]))
}

/**
 * The resource family a node belongs to when it declares no edges.
 *
 * Only 'operate' is ordered strictly: a node whose text says it changes
 * something runs after the previous node of the same family, the way puri
 * forces mutation-before-verification. Everything else is independent.
 * @param node - the normalized node.
 * @returns the family key.
 */
function familyOf(node) {
	const body = `${node.goal} ${node.action}`.toLowerCase()
	return /\b(edit|write|create|delete|rename|move|commit|install|migrate|deploy|chmod|patch|refactor)\b/.test(body) ? 'operate' : node.id
}

/**
 * Longest-path depth from the roots, which is the wave number a report shows.
 *
 * The engine does not schedule by these numbers — it runs whatever is ready —
 * but a reader wants to see the shape, and a depth is the honest one-line
 * description of where a node sits.
 * @param nodes - the normalized nodes.
 * @param edgesById - the effective edge map.
 * @returns one depth per node id.
 */
export function levels(nodes, edgesById) {
	const depth = new Map()
	const visit = (id, seen) => {
		if (depth.has(id)) return depth.get(id)
		if (seen.has(id)) return 0
		seen.add(id)
		const parents = edgesById.get(id) ?? []
		const value = parents.length === 0 ? 0 : 1 + Math.max(...parents.map(parent => visit(parent, seen)))
		seen.delete(id)
		depth.set(id, value)
		return value
	}
	for (const node of nodes) visit(node.id, new Set())
	return depth
}

/**
 * Nodes that may run now: pending, with every dependency settled successfully.
 *
 * `partial` counts as settled-with-output — a dependent runs on what the
 * dependency did produce, and the run's report carries the shortfall. `failure`
 * and `blocked` are handled by {@link propagateBlocks} before this is called.
 * @param nodes - the normalized nodes.
 * @param edgesById - the effective edge map.
 * @param states - current state per node id.
 * @returns the ready nodes, in declaration order.
 */
export function readySet(nodes, edgesById, states) {
	return nodes.filter((node) => {
		if (states.get(node.id) !== STATE.pending) return false
		return (edgesById.get(node.id) ?? []).every((parent) => {
			const state = states.get(parent)
			return state === STATE.success || state === STATE.partial || state === STATE.unverified
		})
	})
}

/**
 * Mark every node whose ancestry failed as blocked, transitively.
 *
 * Puri propagates a block rather than letting dependents run on nothing; the
 * same rule here means a failed node costs the run its descendants, not a
 * cascade of workers reasoning about an absence.
 * @param nodes - the normalized nodes.
 * @param edgesById - the effective edge map.
 * @param states - current state per node id; mutated in place.
 * @returns the ids newly blocked, in declaration order.
 */
export function propagateBlocks(nodes, edgesById, states) {
	const blocked = []
	let changed = true
	while (changed) {
		changed = false
		for (const node of nodes) {
			if (states.get(node.id) !== STATE.pending) continue
			const parents = edgesById.get(node.id) ?? []
			const dead = parents.some((parent) => {
				const state = states.get(parent)
				return state === STATE.failure || state === STATE.blocked || state === STATE.skipped
			})
			if (!dead) continue
			states.set(node.id, STATE.blocked)
			blocked.push(node.id)
			changed = true
		}
	}
	return blocked
}

/**
 * Whether a node's report satisfies its declared completion policy.
 *
 * This is the whole point of the contract: a worker that says "done" with
 * nothing behind it is not done, and the difference between the three policies
 * is exactly how much it has to show.
 * @param node - the normalized node.
 * @param report - the worker's structured report, when it produced one.
 * @returns the state the node settles into, and why when it did not meet policy.
 */
export function judge(node, report) {
	if (report === undefined || report === null) {
		return { state: STATE.failure, reason: 'the worker returned no structured report' }
	}
	const status = text(report.status, 'partial')
	if (status === 'blocked') {
		return { state: STATE.blocked, reason: text(report.blocker, 'the worker reported itself blocked') }
	}
	const evidence = list(report.evidence)
	const policy = node.completion
	if (status !== 'complete') {
		return { state: STATE.partial, reason: `the worker reported ${status}` }
	}
	if (policy === COMPLETION.attempted) return { state: STATE.success }
	if (evidence.length === 0) {
		return { state: STATE.partial, reason: `completion policy ${policy} needs evidence, and the report carried none` }
	}
	if (policy === COMPLETION['non-empty-evidence']) {
		const thin = evidence.filter(item => item.trim().length < 8)
		if (thin.length > 0) {
			return { state: STATE.partial, reason: `completion policy ${policy} rejects thin evidence: ${JSON.stringify(thin[0])}` }
		}
	}
	return { state: STATE.success }
}

/**
 * A plan's own summary: what has settled, what has not, and what never will.
 * @param nodes - the normalized nodes.
 * @param states - current state per node id.
 * @returns counts per state and the node ids in each.
 */
export function tally(nodes, states) {
	const counts = {}
	const byState = {}
	for (const node of nodes) {
		const state = states.get(node.id) ?? STATE.pending
		counts[state] = (counts[state] ?? 0) + 1
		;(byState[state] ??= []).push(node.id)
	}
	return { counts, byState }
}
