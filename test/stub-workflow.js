/**
 * A workflow engine that answers with a script instead of a model.
 *
 * The purifier core engine drives `ctx.workflowEngine`; that seam is the whole
 * reason its scheduling can be tested at all. This stub provides the same
 * service and answers every run from a table keyed by node id, so a test can
 * stage a failure, a thin report, a blocked worker, or a rejected verdict and
 * watch what the engine does about it — no credentials, no children, no model.
 *
 * The behaviours are named by the node ids the harness declares, and the
 * scenario table is exported so the harness can stage a one-off answer for a
 * specific id without the stub knowing the scenarios.
 */

import { Service } from '@deepseek-ai/cordis'

/** Every run the engine started, in order: what it asked for and when. */
export const runs = []

/** Answers for node ids, when a test wants one specific reply. */
export const scripted = new Map()

/** How many times each node id has been answered, so repairs can differ from first attempts. */
export const attempts = new Map()

/** The verdict queue the `verify` pseudo-node reads. */
export const verdicts = []

/** Forget every observation and staged answer. */
export function reset() {
	runs.length = 0
	scripted.clear()
	attempts.clear()
	verdicts.length = 0
}

/**
 * The answer for one node.
 * @param id - the node id the engine asked for.
 * @returns the report the stub pretends the child returned.
 */
function answer(id) {
	const count = (attempts.get(id) ?? 0) + 1
	attempts.set(id, count)
	if (scripted.has(id)) {
		const staged = scripted.get(id)
		return typeof staged === 'function' ? staged(count) : staged
	}
	if (id === 'verify') return verdicts.shift() ?? { verdict: 'keep', reasons: ['the stub keeps what it is given'], missing: [] }
	if (id.startsWith('fail')) return null
	if (id.startsWith('blocked')) return { status: 'blocked', summary: 'the stub cannot proceed', evidence: [], blocker: 'a stubbed blocker' }
	if (id.startsWith('empty')) {
		return count === 1
			? { status: 'complete', summary: 'first attempt claims success with nothing to show', evidence: [] }
			: { status: 'complete', summary: 'second attempt brings evidence', evidence: [`${id}: evidence produced on attempt ${count}`] }
	}
	if (id.startsWith('thin')) return { status: 'complete', summary: 'a thin claim', evidence: ['ok'] }
	if (id.startsWith('partial')) return { status: 'partial', summary: 'the stub did half the job', evidence: [`${id}: half`], nextSteps: ['finish it'] }
	return { status: 'complete', summary: `${id} done by the stub`, evidence: [`${id}: evidence for ${id}`] }
}

/** One stub run: resolves immediately, records what it was asked for. */
class StubRun {
	/**
	 * @param request - the start request the engine passed.
	 */
	constructor(request) {
		this.id = `stub-run-${runs.length + 1}`
		this.meta = request.meta
		this.cancelled = false
		const nodes = Array.isArray(request.args?.nodes) ? request.args.nodes : []
		const batch = {
			phase: request.args?.phase,
			ids: nodes.map(node => node.id),
			prompts: new Map(nodes.map(node => [node.id, node.prompt])),
			startedAt: Date.now(),
		}
		runs.push(batch)
		this.result = Promise.resolve({
			value: nodes.map(node => answer(node.id)),
			stopReason: 'completed',
			agentsStarted: nodes.length,
		})
	}

	/** Cancel is a no-op: the stub resolves before anyone could. */
	cancel() {
		this.cancelled = true
	}

	/** Nothing to clean up. */
	dispose() {}
}

/** The stub service, under the name the real engine resolves. */
export class StubWorkflowEngine extends Service {
	/**
	 * @param ctx - the context whose realm owns this service.
	 */
	constructor(ctx) {
		super(ctx, 'workflowEngine')
	}

	/**
	 * Answer one run.
	 * @param request - the workflow start request.
	 * @returns the settled run.
	 */
	start(request) {
		return new StubRun(request)
	}
}

export default StubWorkflowEngine
