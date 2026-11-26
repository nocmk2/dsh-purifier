/**
 * What a worker and a verifier are told, and what they must return.
 *
 * Two rules shape every prompt here. The first is puri's: a node is a bounded
 * job with a declared output, so the worker is given exactly one node, the
 * settled output of its dependencies, and nothing else — no parent
 * conversation, no sibling work in progress, no room to redefine the job. The
 * second is the harness's: a claim without evidence is not a result, so the
 * report schema demands evidence as a first-class field rather than a
 * courtesy, and the completion policy decides how much of it counts.
 *
 * The verifier is deliberately emptied of context. It sees the objective, the
 * acceptance criteria, and the claims with their evidence — never the
 * conversation that produced them, and never a summary written by the agent
 * under judgement.
 */

/** The structured report every worker must return. */
export const NODE_REPORT_SCHEMA = {
	type: 'object',
	additionalProperties: false,
	required: ['status', 'summary', 'evidence'],
	properties: {
		status: {
			type: 'string',
			enum: ['complete', 'partial', 'blocked'],
			description: 'complete only when the node goal is met and the evidence below proves it; partial when some of it is done; blocked when the node cannot proceed.',
		},
		summary: { type: 'string', description: 'What this node achieved, in a few sentences. State only what the evidence supports.' },
		evidence: {
			type: 'array',
			items: { type: 'string' },
			description: 'One entry per fact you established yourself: the command or file it came from and the concrete detail it showed. Empty is a wrong answer for a complete node.',
		},
		blocker: { type: 'string', description: 'Required when status is blocked: what stopped the node and what would unblock it.' },
		nextSteps: { type: 'array', items: { type: 'string' }, description: 'What a follow-up node should do, when the work is not finished.' },
	},
}

/** The structured verdict the independent verifier must return. */
export const VERDICT_SCHEMA = {
	type: 'object',
	additionalProperties: false,
	required: ['verdict', 'reasons'],
	properties: {
		verdict: { type: 'string', enum: ['keep', 'reject'], description: 'keep when the evidence supports the claims; reject when it does not.' },
		reasons: { type: 'array', items: { type: 'string' }, description: 'Why, one entry per reason, naming the claim or the gap it attaches to.' },
		missing: { type: 'array', items: { type: 'string' }, description: 'The evidence that would change a reject into a keep.' },
	},
}

/**
 * Clip one block to a budget, marking that it was clipped.
 * @param value - the text.
 * @param limit - maximum characters.
 * @returns the text, clipped when it was longer.
 */
export function clip(value, limit) {
	const text = typeof value === 'string' ? value : ''
	if (text.length <= limit) return text
	return `${text.slice(0, limit)}\n[clipped ${text.length - limit} characters]`
}

/**
 * The dependency block a node's worker sees: what its parents settled with,
 * and the evidence they showed. A dependency that settled `partial` is passed
 * on with that word attached — a worker that inherits a shortfall should know
 * it is inheriting one.
 * @param node - the node being prompted.
 * @param plan - the plan row set: nodes, effective edges, and settled reports.
 * @param options - evidence budget per parent and overall.
 * @returns the rendered block.
 */
function dependencyBlock(node, plan, options) {
	const parents = plan.edges.get(node.id) ?? []
	if (parents.length === 0) return 'Depends on: nothing — this node is a root.'
	const lines = []
	for (const parent of parents) {
		const settled = plan.settled.get(parent)
		const record = plan.nodes.find(candidate => candidate.id === parent)
		lines.push(`- ${parent} (${settled?.state ?? 'not run'}): ${clip(settled?.report?.summary ?? record?.goal ?? '', options.summaryChars)}`)
		for (const item of (settled?.report?.evidence ?? []).slice(0, options.evidenceItems)) {
			lines.push(`    evidence: ${clip(item, options.evidenceChars)}`)
		}
	}
	return `Depends on:\n${lines.join('\n')}`
}

/**
 * The prompt for one node's worker.
 * @param node - the node to run.
 * @param plan - the plan row set and the run's objective.
 * @param options - prompt budgets.
 * @param repair - why this node is being run again, when it is.
 * @returns the prompt text.
 */
export function workerPrompt(node, plan, options, repair) {
	const sections = [
		'You are one worker in a purifier graph run. You own exactly this node and nothing else.',
		`Run objective: ${clip(plan.objective, options.objectiveChars)}`,
		[
			`Your node: ${node.id}`,
			`Goal: ${node.goal}`,
			node.action === '' ? '' : `Approach: ${node.action}`,
			node.requires.length === 0 ? '' : `Inputs named: ${node.requires.join(', ')}`,
			node.produces.length === 0 ? '' : `Outputs expected: ${node.produces.join(', ')}`,
			`Counts as done when: ${node.completion}`,
		].filter(line => line !== '').join('\n'),
		dependencyBlock(node, plan, options),
		[
			`Working directory: ${plan.cwd}`,
			'The filesystem is authoritative: never claim a state you did not verify yourself.',
			'Do only this node\'s work. Do not start work that belongs to another node.',
			'Ground every claim in evidence you obtained in this session — a command you ran, a file you read, a result you observed — and quote the concrete detail (path, line, number, output).',
			'When you cannot finish, report partial or blocked and say exactly what is missing. A guess reported as complete is worse than an honest partial.',
			'Finish by calling the structured output tool with the declared schema. A plain text answer does not count as your result.',
		].join('\n'),
	]
	if (repair !== undefined) {
		sections.push([
			'This node is being run again because its previous report did not meet the contract.',
			`Why: ${clip(repair.reason, options.summaryChars)}`,
			repair.missing.length === 0 ? '' : `Missing, named by the verifier: ${repair.missing.map(item => clip(item, options.evidenceChars)).join('; ')}`,
			'Address that gap specifically; do not redo work whose evidence already stands.',
		].filter(line => line !== '').join('\n'))
	}
	return sections.join('\n\n')
}

/**
 * The prompt for the independent verifier.
 * @param plan - the plan, its settled reports, and the run's objective.
 * @param criteria - acceptance criteria the run was judged against.
 * @param options - prompt budgets.
 * @returns the prompt text.
 */
export function verifierPrompt(plan, criteria, options) {
	const claims = plan.nodes.map((node) => {
		const settled = plan.settled.get(node.id)
		const evidence = (settled?.report?.evidence ?? []).map(item => `    evidence: ${clip(item, options.evidenceChars)}`)
		return [
			`- ${node.id} (${settled?.state ?? 'not run'}, policy ${node.completion}): ${node.goal}`,
			`    claimed: ${clip(settled?.report?.summary ?? 'nothing was reported', options.summaryChars)}`,
			...evidence,
		].join('\n')
	})
	const lines = [
		'You are an independent verifier. You did not perform this work and you have no memory of it.',
		`Objective: ${clip(plan.objective, options.objectiveChars)}`,
		criteria.length === 0
			? 'Acceptance criteria: none were declared; judge whether the objective is met by the evidence itself.'
			: `Acceptance criteria:\n${criteria.map(item => `- ${clip(item, options.evidenceChars)}`).join('\n')}`,
		`Claims, with the evidence their workers reported:\n${claims.join('\n')}`,
		[
			`Working directory: ${plan.cwd}`,
			'Judge the evidence, not the confidence of the prose. A claim with no evidence behind it is unproven, however plausible it reads.',
			'You may check the working directory yourself: read files, run read-only commands, and confirm or refute a specific claim.',
			'Keep when the evidence supports the claims and the objective; reject when it does not, and name what is missing.',
			'Finish by calling the structured output tool with the declared schema.',
		].join('\n'),
	]
	return lines.join('\n\n')
}
