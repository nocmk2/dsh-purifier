/**
 * Purifier core — the model-facing half.
 *
 * The engine is a service; this module is the handle a model turns. Five tools,
 * and each one exists because a step of the protocol would be unusable without
 * it: declare the plan, run it, look at it, judge it, and change the mode the
 * plan is executed under. The prompt section carries the rules that are not a
 * single call — above all that the model is the brain of a run and not one of
 * its workers.
 *
 * Everything here is a thin projection of {@link PurifierCore}: the tools
 * validate what the model sent, call the service, and render what came back.
 * The reasoning lives in the engine, where a test can reach it without a model.
 */

import { defineTool } from '@deepseek-ai/dsh-tools'

import { PurifierCore } from './engine.js'
import { PlanError, STATE } from './graph.js'

/** Loader-facing plugin name. */
export const name = 'purifier-core'

/** The engine drives the workflow seam and registers tools and prompt text. */
export const inject = ['tools', 'systemPrompt', 'workflowEngine']

/**
 * Where the protocol sits among the shipped prompt sections: with the
 * orchestration tool guidance, after the workflow tool and before the
 * delegation tools, because a run's plan is what a delegation decision is made
 * inside of.
 */
const PROTOCOL_ORDER = 2650

/** The protocol, as one prompt section. */
const PROTOCOL = `Purifier core is mounted in this session: an orchestration engine for work that splits into parts. \`core_mode\` reports the mode in force — terran runs a contract-aware graph, zerg runs a swarm of independent shards.

Multi-step work goes through the engine instead of a series of your own tool calls:

1. \`core_plan\` declares the objective and the nodes. A node is one bounded job: a goal, an optional approach, the nodes it depends on, what it requires and produces, and how much evidence counts as done (completion: attempted | successful-call | non-empty-evidence).
   - terran: \`dependsOn\` names the nodes whose output this one needs. Declare only real edges — an edge that carries no data between the two nodes is a false dependency and costs the run its width.
   - zerg: nodes are independent shards and \`dependsOn\` is refused. Choose it when the pieces genuinely do not need each other.
2. \`core_run\` executes the plan. Each node runs in a fresh child agent with its own context; independent nodes run at the same time; a failed node blocks its descendants rather than feeding them an absence; a node whose report misses its completion policy gets a repair attempt; and an independent verifier that never saw this conversation judges the evidence at the end.
3. \`core_status\` shows the node table and the verdict at any point. \`core_verify\` runs the verifier alone, against acceptance criteria you supply.

While a run is in flight you are its brain, not one of its workers: do not do a node's work yourself, and do not re-derive evidence the report already carries. Read the report's gaps before deciding whether to repair, re-plan, or answer.`

/**
 * Render one plan as a table a model can read at a glance.
 * @param described - the service's plan description.
 * @returns the text.
 */
function planText(described) {
	const { plan, mode } = described
	if (plan === null) return `no plan declared — engine mode ${mode}`
	const lines = [
		`plan · ${plan.mode} mode · ${plan.nodes.length} nodes · objective: ${plan.objective}`,
	]
	for (const node of plan.nodes) {
		const dependencies = node.dependsOn.length === 0 ? '' : ` after ${node.dependsOn.join(',')}`
		lines.push(`  w${node.wave} ${node.id} [${node.completion}]${dependencies} — ${node.goal}`)
	}
	const ready = plan.nodes.filter(node => node.state === STATE.pending && node.dependsOn.every((id) => {
		const parent = plan.nodes.find(candidate => candidate.id === id)
		return parent !== undefined && (parent.state === STATE.success || parent.state === STATE.partial || parent.state === STATE.unverified)
	}))
	if (ready.length > 0) lines.push(`ready now: ${ready.map(node => node.id).join(', ')}`)
	if (plan.criteria.length > 0) lines.push(`acceptance criteria: ${plan.criteria.join('; ')}`)
	lines.push(`engine mode: ${mode}`)
	return lines.join('\n')
}

/**
 * Render the status table.
 * @param described - the service's plan description.
 * @returns the text.
 */
function statusText(described) {
	const { plan } = described
	if (plan === null) return 'no plan is declared for this session.'
	const counts = Object.entries(plan.counts).map(([state, count]) => `${count} ${state}`).join(', ')
	const lines = [`plan · ${plan.mode} mode · ${counts} · ${plan.batches} batch(es) · ${plan.agentsStarted} child agent(s)`]
	for (const node of plan.nodes) {
		const attempts = node.attempts === 0 ? '' : ` (${node.attempts} attempt${node.attempts === 1 ? '' : 's'})`
		lines.push(`  ${node.state}${attempts} ${node.id} — ${node.summary === '' ? node.goal : node.summary}`)
	}
	if (plan.verdict !== undefined) {
		lines.push(`verifier: ${plan.verdict.verdict}${plan.verdict.reasons.length === 0 ? '' : ` — ${plan.verdict.reasons.join('; ')}`}`)
		if ((plan.verdict.missing ?? []).length > 0) lines.push(`  missing: ${plan.verdict.missing.join('; ')}`)
	}
	return lines.join('\n')
}

/** A tool failure the model can act on, as an errored result rather than a crash. */
function fail(error) {
	return error instanceof PlanError ? error.message : `purifier core failed: ${error instanceof Error ? error.message : String(error)}`
}

/**
 * Mount the engine and its tools.
 * @param ctx - the plugin context, inside the preset's realm.
 * @param config - the preset row's config.
 * @returns the disposer that unregisters everything this row added.
 */
export function apply(ctx, config) {
	const core = new PurifierCore(ctx, config)
	const disposers = []

	disposers.push(ctx.tools.register(defineTool({
		name: 'core_plan',
		description: 'Declare the objective and nodes of a purifier core run. A node is one bounded job with a goal, an optional approach, the nodes it depends on, and the evidence that counts as done. Declaring costs nothing: inspect the plan, then call core_run to execute it. Re-declaring replaces the previous plan.',
		parameters: {
			objective: { type: 'string', required: true, description: 'What the whole run must achieve, in one or two sentences.' },
			nodes: {
				type: 'array',
				required: true,
				description: 'The plan\'s nodes, in the order they should read. Each entry: { id, goal, action?, dependsOn?, requires?, produces?, completion?, model?, provider? }. ids are short slugs; dependsOn names other node ids; completion is attempted | successful-call | non-empty-evidence.',
				items: {
					type: 'object',
					additionalProperties: false,
					properties: {
						id: { type: 'string', description: 'Short unique slug, e.g. `survey`, `fix-a`.' },
						goal: { type: 'string', description: 'What this node must achieve. One bounded job, not a phase.' },
						action: { type: 'string', description: 'How to go about it, when the approach matters.' },
						dependsOn: { type: 'array', items: { type: 'string' }, description: 'Node ids whose output this node needs. Terran only; a false edge costs the run its width.' },
						requires: { type: 'array', items: { type: 'string' }, description: 'Named inputs this node consumes.' },
						produces: { type: 'array', items: { type: 'string' }, description: 'Named outputs this node is expected to leave behind.' },
						completion: { type: 'string', description: 'How much evidence counts as done: attempted, successful-call (default), or non-empty-evidence.' },
						model: { type: 'string', description: 'Optional model for this node\'s worker, so cheap nodes can run cheap.' },
						provider: { type: 'string', description: 'Optional provider for this node\'s worker, paired with model when the route needs both.' },
					},
				},
			},
			criteria: { type: 'array', items: { type: 'string' }, description: 'Acceptance criteria the verifier judges the final evidence against.' },
			mode: { type: 'string', description: 'Declare this plan under terran or zerg, overriding the engine mode for this plan only.' },
		},
		output: {
			schema: {
				type: 'object',
				additionalProperties: false,
				properties: {
					plan: { type: 'json', description: 'The declared plan, or null when the call failed.' },
					mode: { type: 'string', description: 'The engine mode in force.' },
					error: { type: 'string', description: 'Why the plan was refused, when it was.' },
				},
			},
			render: (_args, value) => [{ type: 'text', text: value.error === undefined ? planText(value) : String(value.error) }],
		},
		execute(args, exec) {
			const owner = exec.agent?.session?.id ?? exec.agent?.id ?? 'default'
			try {
				const described = core.plan({ owner, objective: args.objective, nodes: args.nodes, criteria: args.criteria, mode: args.mode })
				return Promise.resolve({ plan: described.plan, mode: described.mode })
			} catch (error) {
				return Promise.resolve({ plan: null, mode: core.mode, error: fail(error) })
			}
		},
	})))

	disposers.push(ctx.tools.register(defineTool({
		name: 'core_run',
		description: 'Execute the plan declared with core_plan. Every node runs in a fresh child agent; independent nodes run concurrently; a failed node blocks its descendants; nodes that miss their completion policy get a repair attempt; and an independent verifier judges the final evidence unless disabled. Blocks until the run settles and returns its report.',
		parameters: {
			verify: { type: 'boolean', description: 'Run the independent verifier at the end. Defaults to the engine\'s setting.' },
			maxRepairRounds: { type: 'integer', description: 'Extra attempts a node whose report missed its completion policy may get, 0 to disable repair.' },
		},
		output: {
			schema: {
				type: 'object',
				additionalProperties: false,
				properties: {
					report: { type: 'string', description: 'The rendered run report: outcome, evidence, and gaps.' },
					states: { type: 'json', description: 'Final state per node id.' },
					verdict: { type: 'json', description: 'The verifier\'s verdict, when verification ran.' },
					agentsStarted: { type: 'integer', description: 'Child agents the run started.' },
					error: { type: 'string', description: 'Why the run could not start, when it could not.' },
				},
			},
			render: (_args, value) => [{ type: 'text', text: value.error === undefined ? String(value.report) : String(value.error) }],
		},
		async execute(args, exec) {
			const owner = exec.agent?.session?.id ?? exec.agent?.id ?? 'default'
			try {
				const outcome = await core.run({
					owner,
					agent: exec.agent,
					signal: exec.signal,
					verify: args.verify,
					maxRepairRounds: args.maxRepairRounds,
				})
				return { report: outcome.report, states: outcome.states, ...(outcome.verdict === undefined ? {} : { verdict: outcome.verdict }), agentsStarted: outcome.agentsStarted }
			} catch (error) {
				return { report: '', states: {}, agentsStarted: 0, error: fail(error) }
			}
		},
	})))

	disposers.push(ctx.tools.register(defineTool({
		name: 'core_status',
		description: 'Report the declared plan: the engine mode, each node\'s state and attempts, its summary or shortfall, and the verifier\'s verdict when one ran. Read it before deciding whether to repair, re-plan, or answer.',
		parameters: {},
		output: {
			schema: {
				type: 'object',
				additionalProperties: false,
				properties: {
					status: { type: 'string', description: 'The rendered status table.' },
					plan: { type: 'json', description: 'The plan as data, or null when none is declared.' },
				},
			},
			render: (_args, value) => [{ type: 'text', text: String(value.status) }],
		},
		execute(_args, exec) {
			const owner = exec.agent?.session?.id ?? exec.agent?.id ?? 'default'
			const described = core.describe(core.record(owner))
			return Promise.resolve({ status: statusText(described), plan: described.plan })
		},
	})))

	disposers.push(ctx.tools.register(defineTool({
		name: 'core_verify',
		description: 'Run the independent verifier over the settled plan: a fresh child that never saw this conversation judges whether the evidence supports the claims and the acceptance criteria. Use it when you doubt a verdict or want the run judged against different criteria.',
		parameters: {
			criteria: { type: 'array', items: { type: 'string' }, description: 'Acceptance criteria for this verification, replacing the plan\'s when given.' },
		},
		output: {
			schema: {
				type: 'object',
				additionalProperties: false,
				properties: {
					verdict: { type: 'string', description: 'keep or reject.' },
					reasons: { type: 'array', items: { type: 'string' }, description: 'Why the verifier decided as it did.' },
					missing: { type: 'array', items: { type: 'string' }, description: 'The evidence that would change a reject into a keep.' },
					error: { type: 'string', description: 'Why verification could not run, when it could not.' },
				},
			},
			render: (_args, value) => [{
				type: 'text',
				text: value.error === undefined
					? `verifier: ${value.verdict}${(value.reasons ?? []).length === 0 ? '' : ` — ${(value.reasons ?? []).join('; ')}`}${(value.missing ?? []).length === 0 ? '' : `\nmissing: ${(value.missing ?? []).join('; ')}`}`
					: String(value.error),
			}],
		},
		async execute(args, exec) {
			const owner = exec.agent?.session?.id ?? exec.agent?.id ?? 'default'
			try {
				const verdict = await core.verify({ owner, agent: exec.agent, signal: exec.signal, criteria: args.criteria })
				return { verdict: verdict.verdict, reasons: verdict.reasons, missing: verdict.missing ?? [] }
			} catch (error) {
				return { verdict: 'reject', reasons: [], missing: [], error: fail(error) }
			}
		},
	})))

	disposers.push(ctx.tools.register(defineTool({
		name: 'core_mode',
		description: 'Report or change the purifier core engine\'s execution mode. terran schedules a contract-aware graph and honours dependsOn; zerg runs independent shards concurrently and refuses dependsOn. A mode change is refused while the current plan still has unsettled nodes.',
		parameters: {
			mode: { type: 'string', description: 'The mode to switch to: terran or zerg. Omit to only report the current mode.' },
		},
		output: {
			schema: {
				type: 'object',
				additionalProperties: false,
				properties: {
					mode: { type: 'string', description: 'The engine mode in force.' },
					note: { type: 'string', description: 'What the change means for the current plan.' },
					error: { type: 'string', description: 'Why the switch was refused, when it was.' },
				},
			},
			render: (_args, value) => [{ type: 'text', text: value.error === undefined ? `${value.mode}${value.note === undefined ? '' : ` — ${value.note}`}` : String(value.error) }],
		},
		execute(args, exec) {
			const owner = exec.agent?.session?.id ?? exec.agent?.id ?? 'default'
			if (args.mode === undefined) return Promise.resolve({ mode: core.mode })
			try {
				const switched = core.setMode(args.mode, owner)
				return Promise.resolve({ mode: switched.mode, note: switched.note })
			} catch (error) {
				return Promise.resolve({ mode: core.mode, error: fail(error) })
			}
		},
	})))

	ctx.systemPrompt.section({
		name: 'purifier:core',
		order: PROTOCOL_ORDER,
		interpolate: false,
		text: PROTOCOL,
	})

	return () => {
		for (const dispose of disposers) dispose()
	}
}

export { PurifierCore } from './engine.js'
export { PlanError, STATE } from './graph.js'
