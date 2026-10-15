/**
 * The purifier core engine: one service that runs a plan as a graph or a swarm.
 *
 * The engine owns exactly four things, and nothing else in the harness owns
 * them: the plan and its contracts, the order nodes become runnable in, what
 * counts as done for each node, and whether the finished evidence survives an
 * independent check. Children are not its business — it drives
 * `ctx.workflowEngine`, which already owns child creation, structured output,
 * cancellation, concurrency and cleanup. That split is what makes this engine
 * testable without a model: swap the workflow engine for a stub and every
 * scheduling decision below still runs.
 *
 * Three properties are worth stating because they are decisions, not
 * accidents:
 *
 *   - Nodes run as soon as their inputs settle, not in barrier waves. Puri's
 *     own review of its graph core names the wave barrier as a cost it pays —
 *     a fast node waits for a slow one in the same wave — so this engine keeps
 *     the depth numbers for display and schedules by readiness instead.
 *   - A failed node blocks its descendants rather than feeding them an
 *     absence. They are marked blocked and never run, and the report says why.
 *   - The verifier is a different child with no access to the conversation
 *     that produced the work. It sees the objective, the criteria, and the
 *     claims with their evidence; it never sees the worker's reasoning.
 */

import { Service } from '@deepseek-ai/cordis'

import { PHASE, publish } from './board.js'
import { PlanError, STATE, edgesOf, judge, levels, normalizeNodes, propagateBlocks, readySet, tally } from './graph.js'
import { NODE_REPORT_SCHEMA, VERDICT_SCHEMA, clip, verifierPrompt, workerPrompt } from './prompts.js'
import { mergeEvidence, renderRun } from './report.js'

/**
 * The one script the engine runs, whatever the mode.
 *
 * It is deliberately fixed: every variation — which nodes, which prompts,
 * which schema, the phase title — arrives as `args`, so no run evaluates
 * generated code and the engine's behaviour lives in the host, where it can be
 * read and tested, rather than in a string built at call time.
 */
const BATCH_SCRIPT = `phase(args.phase)
const reports = await parallel(args.nodes.map((node) => () => {
	const opts = { schema: args.schema, label: node.id }
	if (node.provider !== undefined) opts.provider = node.provider
	if (node.model !== undefined) opts.model = node.model
	return agent(node.prompt, opts)
}))
return reports`

/** Engine defaults; a preset row overrides any of them through its config. */
export const DEFAULTS = {
	/** `terran` honours edges; `zerg` refuses them and runs independent shards. */
	mode: 'terran',
	/** Run the independent verifier once the plan settles. */
	verify: true,
	/** Extra attempts a node whose report missed its completion policy gets. */
	maxRepairRounds: 1,
	/** Largest plan the engine accepts, as a runaway guard. */
	maxNodes: 32,
	/** Nodes per batch; 0 runs every ready node at once. */
	batchLimit: 0,
	/** Characters in the rendered report. */
	reportChars: 12_000,
	/** Characters of one evidence item passed on to a dependent or the verifier. */
	evidenceChars: 400,
	/** Evidence items passed on per dependency. */
	evidenceItems: 4,
	/** Characters of one summary passed on. */
	summaryChars: 600,
	/** Characters of the objective in a worker or verifier prompt. */
	objectiveChars: 1500,
}

/** One mode's name, as the tool and the report spell it. */
const MODES = ['terran', 'zerg']

/**
 * Accept a configured value, or the default when it is unusable.
 * @param value - the raw config value.
 * @param fallback - the default.
 * @param kind - 'string' | 'boolean' | 'number'.
 * @param bounds - inclusive numeric bounds, when the kind is numeric.
 * @returns the accepted value.
 */
function accept(value, fallback, kind, bounds) {
	if (kind === 'string') return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback
	if (kind === 'boolean') return typeof value === 'boolean' ? value : fallback
	const number = typeof value === 'number' ? value : Number(value)
	if (!Number.isFinite(number)) return fallback
	const min = bounds?.[0] ?? Number.NEGATIVE_INFINITY
	const max = bounds?.[1] ?? Number.POSITIVE_INFINITY
	return Math.min(max, Math.max(min, Math.trunc(number)))
}

/**
 * Normalize a row's config into the engine's options.
 * @param config - the raw config from the preset row.
 * @returns the accepted options.
 */
export function acceptConfig(config) {
	const input = config !== null && typeof config === 'object' ? config : {}
	const mode = accept(input.mode, DEFAULTS.mode, 'string')
	return {
		mode: MODES.includes(mode) ? mode : DEFAULTS.mode,
		verify: accept(input.verify, DEFAULTS.verify, 'boolean'),
		maxRepairRounds: accept(input.maxRepairRounds, DEFAULTS.maxRepairRounds, 'number', [0, 5]),
		maxNodes: accept(input.maxNodes, DEFAULTS.maxNodes, 'number', [1, 256]),
		batchLimit: accept(input.batchLimit, DEFAULTS.batchLimit, 'number', [0, 64]),
		reportChars: accept(input.reportChars, DEFAULTS.reportChars, 'number', [500, 200_000]),
		evidenceChars: accept(input.evidenceChars, DEFAULTS.evidenceChars, 'number', [40, 4000]),
		evidenceItems: accept(input.evidenceItems, DEFAULTS.evidenceItems, 'number', [0, 20]),
		summaryChars: accept(input.summaryChars, DEFAULTS.summaryChars, 'number', [80, 8000]),
		objectiveChars: accept(input.objectiveChars, DEFAULTS.objectiveChars, 'number', [200, 20_000]),
	}
}

/**
 * The key a plan is filed under.
 *
 * One session is one plan: an agent's session id is what survives a turn, and
 * a new session starting a new plan is the behaviour a caller expects.
 * @param agent - the calling agent, when the call came from a model turn.
 * @returns the owner key.
 */
function ownerKey(agent) {
	return agent?.session?.id ?? agent?.id ?? 'default'
}

/** The purifier core service, as registered in the preset's own realm. */
export class PurifierCore extends Service {
	/**
	 * @param ctx - the context whose realm owns this engine.
	 * @param config - the preset row's config.
	 */
	constructor(ctx, config) {
		super(ctx, 'purifierCore')
		this.config = acceptConfig(config)
		/** Default execution mode for plans declared from now on. */
		this.mode = this.config.mode
		/** One plan record per owning session. */
		this.plans = new Map()
	}

	/**
	 * The prompt budgets and evidence rules one run uses.
	 * @returns the option set the prompt builders read.
	 */
	get options() {
		const { evidenceChars, evidenceItems, summaryChars, objectiveChars } = this.config
		return { evidenceChars, evidenceItems, summaryChars, objectiveChars }
	}

	/**
	 * The plan filed under one owner, or undefined.
	 * @param owner - the owner key.
	 * @returns the record.
	 */
	record(owner) {
		return this.plans.get(owner)
	}

	/**
	 * Declare a plan for one owner, replacing any previous one.
	 *
	 * Declaring is not running: a caller can inspect the nodes, the depth of
	 * each, and the first ready set before spending a single child on it.
	 * @param request - objective, nodes, criteria, mode override, and owner.
	 * @returns the plan's summary.
	 * @throws {PlanError} when the plan is malformed, too large, or breaks the mode.
	 */
	plan(request) {
		const mode = request.mode ?? this.mode
		if (!MODES.includes(mode)) throw new PlanError(`unknown mode ${JSON.stringify(mode)}; use one of ${MODES.join(', ')}`)
		const objective = typeof request.objective === 'string' ? request.objective.trim() : ''
		if (objective === '') throw new PlanError('objective must be a non-empty string')
		if (Array.isArray(request.nodes) && request.nodes.length > this.config.maxNodes) {
			throw new PlanError(`the plan declares ${request.nodes.length} nodes; this engine accepts at most ${this.config.maxNodes}`)
		}
		const nodes = normalizeNodes(request.nodes, mode)
		const edges = edgesOf(nodes)
		const record = {
			owner: request.owner,
			objective,
			criteria: Array.isArray(request.criteria) ? request.criteria.filter(item => typeof item === 'string' && item.trim() !== '') : [],
			mode,
			nodes,
			edges,
			levels: levels(nodes, edges),
			states: new Map(nodes.map(node => [node.id, STATE.pending])),
			settled: new Map(),
			verdict: undefined,
			batches: 0,
			agentsStarted: 0,
			declaredAt: Date.now(),
		}
		this.plans.set(request.owner, record)
		this.post(record, PHASE.planned)
		return this.describe(record)
	}

	/**
	 * Put one plan on the board, where the page's core board reads it. Every move
	 * of the plan's state is posted — a declaration, a batch going out and coming
	 * back, the verifier, the end — so a reader watching a run sees each node
	 * change as the engine does.
	 * @param record - the plan record.
	 * @param phase - where the run is, as the board names it.
	 */
	post(record, phase) {
		publish(record.owner, this.describe(record).plan, phase)
	}

	/**
	 * Everything a caller needs to see about one plan, as plain data.
	 * @param record - the plan record.
	 * @returns the description.
	 */
	describe(record) {
		if (record === undefined) return { plan: null, mode: this.mode }
		const counts = tally(record.nodes, record.states)
		return {
			plan: {
				objective: record.objective,
				mode: record.mode,
				criteria: record.criteria,
				nodes: record.nodes.map(node => ({
					id: node.id,
					goal: node.goal,
					dependsOn: record.edges.get(node.id) ?? [],
					wave: record.levels.get(node.id) ?? 0,
					completion: node.completion,
					state: record.states.get(node.id),
					attempts: record.settled.get(node.id)?.attempts ?? 0,
					summary: record.settled.get(node.id)?.report?.summary ?? record.settled.get(node.id)?.reason ?? '',
				})),
				counts: counts.counts,
				batches: record.batches,
				agentsStarted: record.agentsStarted,
				verdict: record.verdict,
			},
			mode: this.mode,
		}
	}

	/**
	 * Switch the engine's execution mode.
	 *
	 * The switch is refused while a plan still has work in it: a zerg plan and
	 * a terran plan disagree about whether edges exist, and silently re-reading
	 * a running plan under the other mode would change its meaning mid-flight.
	 * @param mode - `terran` or `zerg`.
	 * @param owner - the owner key whose plan must be settled.
	 * @returns the engine's mode and a note about the running plan.
	 * @throws {PlanError} when the mode is unknown or a plan is mid-flight.
	 */
	setMode(mode, owner) {
		if (!MODES.includes(mode)) throw new PlanError(`unknown mode ${JSON.stringify(mode)}; use one of ${MODES.join(', ')}`)
		const record = this.plans.get(owner)
		if (record !== undefined && this.pending(record)) {
			throw new PlanError(`the current plan still has ${this.pending(record)} unsettled node(s); finish it or reset it before switching to ${mode}`)
		}
		this.mode = mode
		return { mode, note: record === undefined ? 'no plan declared yet' : 'the settled plan keeps the mode it was declared under' }
	}

	/**
	 * How many nodes are not settled.
	 * @param record - the plan record.
	 * @returns the count.
	 */
	pending(record) {
		return record.nodes.filter(node => record.states.get(node.id) === STATE.pending || record.states.get(node.id) === STATE.running).length
	}

	/**
	 * Run the plan to settlement.
	 *
	 * The loop is: propagate blocks, run whatever is ready, judge each report
	 * against its contract, repeat until nothing is ready. Then repair passes —
	 * a node whose report missed its policy gets another attempt with the reason
	 * attached — and finally the independent verifier, when enabled.
	 * @param request - owner, calling agent, cancellation signal, and overrides.
	 * @returns the rendered report and the run's outcome.
	 * @throws {PlanError} when no plan is declared or the workflow seam is absent.
	 */
	async run(request) {
		const record = this.plans.get(request.owner)
		if (record === undefined) throw new PlanError('no plan is declared for this session; call core_plan first')
		const engine = this.workflow()
		const verify = request.verify ?? this.config.verify
		const maxRepairRounds = request.maxRepairRounds ?? this.config.maxRepairRounds
		try {
			await this.drain(record, engine, request)
			for (let round = 0; round < maxRepairRounds; round += 1) {
				const retry = this.repairable(record)
				if (retry.length === 0) break
				await this.batch(record, engine, request, retry, round + 1)
			}
			if (verify) record.verdict = await this.verifyPlan(record, engine, request)
			return this.outcome(record)
		} finally {
			// Settled whichever way the run ended: a run that threw is not still
			// running, and a board left saying so would light a dot forever.
			this.post(record, PHASE.settled)
		}
	}

	/**
	 * Verify the settled plan without running anything else.
	 * @param request - owner, calling agent, cancellation signal, and criteria override.
	 * @returns the verdict.
	 * @throws {PlanError} when no plan is declared or it still has unsettled nodes.
	 */
	async verify(request) {
		const record = this.plans.get(request.owner)
		if (record === undefined) throw new PlanError('no plan is declared for this session; call core_plan first')
		if (this.pending(record) > 0) throw new PlanError('the plan still has unsettled nodes; run it before verifying')
		if (Array.isArray(request.criteria) && request.criteria.length > 0) {
			record.criteria = request.criteria.filter(item => typeof item === 'string' && item.trim() !== '')
		}
		try {
			record.verdict = await this.verifyPlan(record, this.workflow(), request)
			return record.verdict
		} finally {
			this.post(record, PHASE.settled)
		}
	}

	/**
	 * Forget one owner's plan.
	 * @param owner - the owner key.
	 * @returns whether a plan was there to forget.
	 */
	reset(owner) {
		return this.plans.delete(owner)
	}

	/**
	 * The workflow seam, or a failure that names it.
	 * @returns the workflow engine service.
	 * @throws {PlanError} when the composition does not supply one.
	 */
	workflow() {
		const engine = this.ctx.get('workflowEngine')
		if (engine === undefined) {
			throw new PlanError('this composition has no workflow engine: the purifier core rows need `@deepseek-ai/dsh-workflow-ptc` in the same group')
		}
		return engine
	}

	/**
	 * Run ready nodes until nothing is ready.
	 * @param record - the plan record.
	 * @param engine - the workflow engine.
	 * @param request - owner, agent, and signal.
	 */
	async drain(record, engine, request) {
		for (;;) {
			propagateBlocks(record.nodes, record.edges, record.states)
			const ready = readySet(record.nodes, record.edges, record.states)
			if (ready.length === 0) return
			const limit = this.config.batchLimit
			await this.batch(record, engine, request, limit > 0 ? ready.slice(0, limit) : ready, 0)
		}
	}

	/**
	 * Nodes that missed their contract and may be attempted again.
	 * @param record - the plan record.
	 * @returns the nodes to re-run.
	 */
	repairable(record) {
		return record.nodes.filter((node) => {
			if (record.states.get(node.id) !== STATE.partial) return false
			return (record.settled.get(node.id)?.attempts ?? 0) <= this.config.maxRepairRounds
		})
	}

	/**
	 * Run one batch of nodes through a single workflow run.
	 * @param record - the plan record.
	 * @param engine - the workflow engine.
	 * @param request - owner, agent, and signal.
	 * @param nodes - the nodes to run.
	 * @param repairRound - 0 for a first attempt, 1+ for a repair pass.
	 */
	async batch(record, engine, request, nodes, repairRound) {
		for (const node of nodes) record.states.set(node.id, STATE.running)
		this.post(record, PHASE.running)
		const view = {
			objective: record.objective,
			mode: record.mode,
			cwd: this.workingDirectory(request.agent),
			nodes: record.nodes,
			edges: record.edges,
			settled: record.settled,
		}
		const missing = record.verdict?.missing ?? []
		const args = {
			phase: repairRound === 0 ? `${record.mode} · ${nodes.length} node${nodes.length === 1 ? '' : 's'}` : `repair ${repairRound} · ${nodes.length} node${nodes.length === 1 ? '' : 's'}`,
			schema: NODE_REPORT_SCHEMA,
			nodes: nodes.map((node) => {
				const previous = record.settled.get(node.id)
				const repair = repairRound === 0
					? undefined
					: { reason: previous?.reason ?? 'the previous report did not meet the completion policy', missing }
				return {
					id: node.id,
					prompt: workerPrompt(node, view, this.options, repair),
					...(node.provider === '' ? {} : { provider: node.provider }),
					...(node.model === '' ? {} : { model: node.model }),
				}
			}),
		}
		const settled = await this.execute(engine, args, request, `purifier core · ${record.mode}`)
		record.batches += 1
		record.agentsStarted += settled.agentsStarted
		for (const [index, node] of nodes.entries()) {
			const report = settled.reports[index]
			const attempts = (record.settled.get(node.id)?.attempts ?? 0) + 1
			if (settled.error !== undefined) {
				record.settled.set(node.id, { state: STATE.failure, reason: settled.error, attempts })
				record.states.set(node.id, STATE.failure)
				continue
			}
			const judged = judge(node, report)
			record.settled.set(node.id, { state: judged.state, reason: judged.reason ?? '', report, attempts })
			record.states.set(node.id, judged.state)
		}
		this.post(record, PHASE.running)
	}

	/**
	 * One workflow run, with every failure mode turned into data.
	 * @param engine - the workflow engine.
	 * @param args - the script's arguments.
	 * @param request - owner, agent, and signal.
	 * @param description - the run's display description.
	 * @returns the structured reports by index, or the run's error.
	 */
	async execute(engine, args, request, description) {
		let run
		try {
			run = engine.start({
				script: BATCH_SCRIPT,
				meta: { name: 'purifier-core', description },
				args,
				parent: request.agent,
				signal: request.signal,
			})
		} catch (error) {
			return { reports: [], agentsStarted: 0, error: `the workflow run was rejected: ${error instanceof Error ? error.message : String(error)}` }
		}
		try {
			const result = await run.result
			if (result.stopReason !== 'completed') {
				return { reports: [], agentsStarted: result.agentsStarted ?? 0, error: `the workflow run ${result.stopReason}: ${result.error ?? 'no detail'}` }
			}
			const reports = Array.isArray(result.value) ? result.value : []
			return { reports, agentsStarted: result.agentsStarted ?? 0 }
		} finally {
			try {
				await run.dispose?.()
			} catch {
				// A disposed run that refuses again is not the caller's problem.
			}
		}
	}

	/**
	 * The independent verification pass: one fresh child, no conversation.
	 * @param record - the plan record.
	 * @param engine - the workflow engine.
	 * @param request - owner, agent, and signal.
	 * @returns the verdict.
	 */
	async verifyPlan(record, engine, request) {
		this.post(record, PHASE.verifying)
		const args = {
			phase: 'verification',
			schema: VERDICT_SCHEMA,
			nodes: [{
				id: 'verify',
				prompt: verifierPrompt(
					{
						objective: record.objective,
						cwd: this.workingDirectory(request.agent),
						nodes: record.nodes,
						settled: record.settled,
					},
					record.criteria,
					this.options,
				),
			}],
		}
		const settled = await this.execute(engine, args, request, 'purifier core · verification')
		record.batches += 1
		record.agentsStarted += settled.agentsStarted
		if (settled.error !== undefined) {
			return { verdict: 'reject', reasons: [settled.error], missing: [] }
		}
		const report = settled.reports[0]
		if (report === null || report === undefined || typeof report !== 'object') {
			return { verdict: 'reject', reasons: ['the verifier returned no structured verdict'], missing: [] }
		}
		const verdict = report.verdict === 'keep' ? 'keep' : 'reject'
		const reasons = Array.isArray(report.reasons) ? report.reasons.filter(item => typeof item === 'string') : []
		const missing = Array.isArray(report.missing) ? report.missing.filter(item => typeof item === 'string') : []
		// A rejected verdict demotes what met its own contract: the node did what
		// its worker promised, and the independent check says the promise was not
		// enough. `unverified` is that state, and it is what a caller repairs from.
		if (verdict === 'reject') {
			for (const node of record.nodes) {
				if (record.states.get(node.id) === STATE.success) record.states.set(node.id, STATE.unverified)
			}
		}
		return { verdict, reasons, missing }
	}

	/**
	 * The run's outcome: the rendered report plus the machine-readable shape.
	 * @param record - the plan record.
	 * @returns the outcome.
	 */
	outcome(record) {
		const merged = mergeEvidence(record.nodes, record.settled, this.config.evidenceChars)
		const counts = tally(record.nodes, record.states)
		return {
			report: renderRun({
				mode: record.mode,
				objective: clip(record.objective, this.config.objectiveChars),
				nodes: record.nodes,
				settled: record.settled,
				states: record.states,
				levels: record.levels,
				evidence: merged,
				duplicates: merged.duplicates,
				verdict: record.verdict,
				criteria: record.criteria,
				budget: this.config.reportChars,
			}),
			states: Object.fromEntries(record.nodes.map(node => [node.id, record.states.get(node.id)])),
			counts: counts.counts,
			verdict: record.verdict,
			batches: record.batches,
			agentsStarted: record.agentsStarted,
		}
	}

	/**
	 * The working directory to name in a prompt.
	 *
	 * The child inherits the session's directory on its own; this is only what
	 * the prompt says, and a prompt that names the wrong directory is worse than
	 * one that names none, so an unavailable provider says `unknown`.
	 * @param agent - the calling agent.
	 * @returns the directory, or `unknown`.
	 */
	workingDirectory(agent) {
		try {
			const provider = this.ctx.get('workingDirectory', false)
			const cwd = provider?.get?.(agent?.session)
			return typeof cwd === 'string' && cwd !== '' ? cwd : 'unknown'
		} catch {
			return 'unknown'
		}
	}
}

export { STATE }
