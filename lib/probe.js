/**
 * Purifier core — node half, probe cut.
 *
 * This row is the floor test for the purifier core engine. Before any engine
 * work starts it answers four questions about an out-of-tree, linked bundle:
 * can its code import the harness's runtime packages, can it register a real
 * model-facing tool, can it provide a service of its own inside a preset's
 * isolated realm, and can it contribute a system-prompt section? Those four are
 * the whole surface an engine is built from — `dsh-workflow`, `dsh-subagent`
 * and `experimental-agent-team` are each exactly this shape.
 *
 * The import is the first thing to break. A linked package lives outside the
 * profile tree, so Node's own lookup walks this checkout's ancestors and finds
 * nothing; the harness answers a bare specifier from its installation scope only
 * when the package declares that specifier as a peer. That is why every import
 * below stands in `peerDependencies` in `package.json` — remove one and this
 * module fails to load with ERR_MODULE_NOT_FOUND, which is what the probe is for.
 *
 * The report file is the second half of the answer. A headless boot attaches no
 * console to a plugin's activation, so each mount writes what it could reach
 * next to itself, and the entry id in the file name is what tells the top-level
 * mount from the one inside a preset.
 */

import { writeFileSync } from 'node:fs'

import { Service } from '@deepseek-ai/cordis'
import { defineTool } from '@deepseek-ai/dsh-tools'

/** Loader-facing plugin name. */
export const name = 'purifier-core-probe'

/** The services this row drives: the tool registry and the prompt-section registry. */
export const inject = ['tools', 'systemPrompt']

/** Where the probe records its findings; a test run can point it elsewhere. */
const REPORT = process.env.DSH_PURIFIER_PROBE_REPORT ?? '/tmp/dsh-purifier-probe.json'

/**
 * The engine's own service, in the shape the real core engine will take.
 *
 * A preset that wants its own engine instance mounts its rows inside a group
 * whose `isolate` names this service, which is what keeps two presets — or a
 * preset and the host — from colliding on one realm. The name here and the key
 * in that `isolate` map must be the same string; a mismatch is the one way this
 * shape fails, and it fails loudly as a duplicate service registration.
 */
class PurifierCoreProbe extends Service {
	/**
	 * @param ctx - the context whose realm owns this service.
	 */
	constructor(ctx) {
		super(ctx, 'purifierCore')
		this.mountedAt = Date.now()
	}

	/**
	 * One line proving a caller reached this instance rather than another.
	 * @returns the service identity and its process.
	 */
	stamp() {
		return `purifierCore@${process.pid}`
	}
}

/**
 * The Loader entry this row was mounted as. A preset mounts rows inside its own
 * tree, so the id is what tells two mounts of the same module apart — the whole
 * reason the preset half of the probe is readable at all.
 * @param ctx - the plugin context.
 * @returns the entry id, or `entry` when the shape is not what this probe knows.
 */
function entryId(ctx) {
	const entry = ctx.fiber?.entry
	return entry?.options?.id ?? entry?.id ?? 'entry'
}

/**
 * What one service lookup answered, without throwing when the host has no such
 * service: the engine rows a graph or swarm engine would drive are optional at
 * this layer, and a probe must report the absence rather than fail the boot.
 * @param ctx - the plugin context.
 * @param key - the service name.
 * @param strict - whether to require an active providing fiber; the row's own
 * service is provided during activation, so a strict read of it is `undefined`
 * until that fiber goes active and must be read non-strictly.
 * @returns the service's runtime type, or the message saying there is none.
 */
function service(ctx, key, strict = true) {
	try {
		const found = ctx.get(key, strict)
		return found === undefined ? 'absent' : typeof found
	} catch (error) {
		return `unavailable: ${error instanceof Error ? error.message : String(error)}`
	}
}

/**
 * What this module could see at activation.
 * @param ctx - the plugin context the row was mounted with.
 * @returns the report the probe writes.
 */
function findings(ctx) {
	const registered = typeof ctx.tools.get === 'function' ? ctx.tools.get('core_probe') !== undefined : 'no tools.get'
	const visible = typeof ctx.tools.schemas === 'function'
		? ctx.tools.schemas().some(schema => schema.name === 'core_probe')
		: 'no tools.schemas'
	const core = ctx.get('purifierCore', false)
	return {
		plugin: name,
		entry: entryId(ctx),
		defineTool: typeof defineTool,
		registry: typeof ctx.tools?.register,
		registered,
		visible,
		coreService: core === undefined ? 'absent' : typeof core.stamp === 'function' ? core.stamp() : 'present',
		scope: ctx.fiber?.entry === undefined ? 'global' : 'entry',
		services: {
			subagents: service(ctx, 'subagents'),
			workflowEngine: service(ctx, 'workflowEngine'),
			agentTeams: service(ctx, 'agentTeams'),
			goals: service(ctx, 'goals'),
			systemPrompt: service(ctx, 'systemPrompt'),
			sessionProjections: service(ctx, 'sessionProjections'),
		},
		node: process.version,
	}
}

/**
 * Register the probe tool and the two contributions an engine ships with.
 *
 * The service is constructed here rather than exported as a class so that both
 * mounts — the top-level row and the row inside a preset — take exactly the same
 * path: the constructor provides the name into whichever realm this context
 * belongs to, which is the preset's own when the group isolates it.
 * @param ctx - the plugin context.
 */
export function apply(ctx) {
	new PurifierCoreProbe(ctx)
	ctx.systemPrompt.section({
		name: `purifier:probe:${entryId(ctx)}`,
		order: 4500,
		interpolate: false,
		text: 'A purifier core probe row is mounted in this composition.',
	})
	ctx.tools.register(defineTool({
		name: 'core_probe',
		description: 'Report what the purifier core row can reach inside this host: the tool registry, and the services a graph or swarm engine would drive.',
		parameters: {
			echo: { type: 'string', description: 'Text returned unchanged, to prove the call reached this row.' },
		},
		output: {
			schema: {
				type: 'object',
				additionalProperties: false,
				properties: {
					pong: { type: 'string', description: 'The echoed text, or `pong` when none was sent.' },
					entry: { type: 'string', description: 'The Loader entry this row was mounted as.' },
					defineTool: { type: 'string', description: 'What the imported `@deepseek-ai/dsh-tools` export is; `undefined` would mean the import resolved to nothing.' },
					registry: { type: 'string', description: 'Type of the registry method this tool registered through.' },
					registered: { type: 'string', description: 'Whether the registry hands this tool back by name — the model-facing definition survived registration.' },
					visible: { type: 'string', description: 'Whether the tool appears in the registry’s model-facing schema projection.' },
					coreService: { type: 'string', description: 'The engine service this row provided, read back from its own realm; `absent` would mean the provide did not land.' },
					scope: { type: 'string', description: 'Whether the row is mounted globally or under an entry scope.' },
					subagents: { type: 'string', description: 'Reachability of the subagent service — the worker path a swarm engine drives.' },
					workflowEngine: { type: 'string', description: 'Reachability of the workflow engine service.' },
					agentTeams: { type: 'string', description: 'Reachability of the team task board service.' },
					goals: { type: 'string', description: 'Reachability of the goal service.' },
					systemPrompt: { type: 'string', description: 'Reachability of the prompt-section registry.' },
					node: { type: 'string', description: 'The Node.js version the host runs.' },
				},
			},
			render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
		},
		execute(args) {
			const seen = findings(ctx)
			return Promise.resolve({
				pong: args.echo ?? 'pong',
				entry: seen.entry,
				defineTool: seen.defineTool,
				registry: seen.registry,
				registered: String(seen.registered),
				visible: String(seen.visible),
				coreService: seen.coreService,
				scope: seen.scope,
				subagents: seen.services.subagents,
				workflowEngine: seen.services.workflowEngine,
				agentTeams: seen.services.agentTeams,
				goals: seen.services.goals,
				systemPrompt: seen.services.systemPrompt,
				node: seen.node,
			})
		},
	}))
	try {
		const seen = { ...findings(ctx), report: REPORT }
		writeFileSync(REPORT, JSON.stringify(seen, null, 2) + '\n')
		// A second, per-entry file: the preset mount must not overwrite the
		// answer the top-level mount gave, and one of them failing to appear is
		// exactly the signal this probe exists to produce.
		const own = REPORT.replace(/\.json$/, `-${seen.entry.replace(/[^A-Za-z0-9_-]/g, '_')}.json`)
		if (own !== REPORT) writeFileSync(own, JSON.stringify(seen, null, 2) + '\n')
	} catch {
		// A read-only /tmp is not this row's problem: the tool above is the probe.
	}
}
