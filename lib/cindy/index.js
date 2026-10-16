/**
 * Purifier — the Cindy bridge, as the model's handle on it.
 *
 * One tool. Cindy is a second agent harness on this machine, and this is how a
 * Session here hands it a job: the task goes out, a Cindy Session runs it to
 * its end, and what that Session produced is the tool result.
 *
 * What the model is told about it is the description below, and it has to be
 * told the two things that make this unlike its own tools or its own
 * subagents: the work happens in a different harness with its own profile,
 * model route and isolated home rather than in this workspace; and only one
 * such run happens at a time. A model that assumed otherwise would hand over
 * work that needed this conversation's files and get back an answer about a
 * directory it never saw.
 *
 * The configuration is the environment rather than a knob, and deliberately:
 * the executable and the profile are properties of the machine this bundle is
 * installed on, not of the profile file a user tunes in the app. The import
 * panel's readers resolve the other agents' directories the same way, by
 * deriving them rather than by asking.
 */

import { defineTool } from '@deepseek-ai/dsh-tools'

import { DEFAULT_TIMEOUT_MS, ENV, MAX_TASK_CHARS, describe, resolveBridgeConfig, runCindy } from './run.js'

/** Loader-facing plugin name. */
export const name = 'purifier-cindy'

/** The tool registry is the whole of what this row needs. */
export const inject = ['tools']

/**
 * How long the registry waits before it stops waiting on this tool.
 *
 * Headless holds the real deadline and stops itself, writing its trace as it
 * goes; this is only the backstop for a process that never returns, so it is
 * the longer of the two by a margin rather than the same number twice. Two
 * deadlines set to the same value would race, and the one that killed the
 * process would be the one that lost the artifacts.
 */
const BACKSTOP_MARGIN_MS = 120_000

/**
 * Mount the bridge.
 * @param ctx - the plugin context.
 * @param config - unused; this row has no knobs.
 * @returns the disposer that unregisters the tool.
 */
export function apply(ctx, config) {
	const configured = resolveBridgeConfig()
	const backstopMs = Math.max(configured.timeoutMs, DEFAULT_TIMEOUT_MS) + BACKSTOP_MARGIN_MS
	const dispose = ctx.tools.register(defineTool({
		name: 'cindy_run',
		description: [
			'Hand one task to Cindy Headless — a second agent harness on this machine — and return what it produced.',
			'Cindy runs the task in its own Session, with its own agent backend (Claude Code, Codex or Pi) and its own model route, in a temporary home of its own: it does not see this conversation, this session\'s history, or this harness\'s configuration, and its files are whatever the working directory you name holds.',
			'Give it a task that stands alone, and say in the task anything it needs to know, because it cannot ask you a question and cannot read this conversation.',
			'Runs are serialised: only one Cindy run happens at a time, so a second call waits for the first.',
			'Use it when the work should happen in that other harness rather than here; use your own tools when the work is this workspace\'s.',
		].join(' '),
		parameters: {
			task: { type: 'string', required: true, description: 'The whole job, written for an agent that cannot see this conversation. Include the paths it needs and what finished looks like.' },
			workingDir: { type: 'string', description: 'Absolute directory Cindy works in. Defaults to this session\'s own working directory when the deployment names no other.' },
			profile: { type: 'string', description: 'Absolute path to the Cindy Headless profile that names its model route. Only needed when the deployment has not configured one.' },
		},
		output: {
			schema: {
				type: 'object',
				additionalProperties: false,
				properties: {
					ok: { type: 'boolean', description: 'Whether the run finished as passed.' },
					status: { type: 'string', description: 'The verdict Cindy recorded, when it recorded one.' },
					answer: { type: 'string', description: 'What Cindy\'s Session produced, as its own final text.' },
					error: { type: 'string', description: 'Why the run did not pass, when it did not.' },
					outputDir: { type: 'string', description: 'Where the run\'s artifacts were kept, when a failure left them on disk.' },
				},
			},
			render: (_args, value) => [{ type: 'text', text: renderRun(value) }],
		},
		timeoutMs: backstopMs,
		execute(args, exec) {
			const settings = resolveBridgeConfig()
			const task = typeof args.task === 'string' ? args.task.slice(0, MAX_TASK_CHARS) : ''
			const sessionCwd = exec?.agent?.session?.header?.cwd
			const workingDir = firstString(args.workingDir, settings.workingDir, sessionCwd)
			const profile = firstString(args.profile, settings.profile)
			return runCindy({
				task,
				workingDir,
				profile,
				bin: settings.bin,
				timeoutMs: settings.timeoutMs,
				...(exec?.signal ? { signal: exec.signal } : {}),
			}).then((outcome) => ({
				ok: outcome.ok,
				...(outcome.status === null ? {} : { status: outcome.status }),
				...(outcome.answer === '' ? {} : { answer: outcome.answer }),
				...(outcome.error === null || outcome.error === undefined ? {} : { error: outcome.error }),
				...(outcome.outputDir === null || outcome.outputDir === undefined ? {} : { outputDir: outcome.outputDir }),
			})).catch((error) => ({ ok: false, error: `the Cindy bridge failed: ${describe(error)}` }))
		},
	}))
	return () => dispose()
}

/** The first of these that is a non-empty string, or undefined. */
function firstString(...values) {
	for (const value of values) {
		if (typeof value === 'string' && value.trim() !== '') return value.trim()
	}
	return undefined
}

/**
 * The run as the model reads it. The answer leads when there is one, because a
 * partial answer from a run that timed out is still the work, and the verdict
 * follows it rather than replacing it.
 * @param value - the tool's own output.
 * @returns the text.
 */
function renderRun(value) {
	const lines = []
	if (value.answer !== undefined && value.answer !== '') lines.push(String(value.answer))
	if (value.ok !== true) lines.push(value.error === undefined ? 'the run did not pass' : `Cindy did not pass this run: ${value.error}`)
	if (value.status !== undefined) lines.push(`status: ${value.status}`)
	if (value.outputDir !== undefined) lines.push(`artifacts kept at ${value.outputDir}`)
	return lines.join('\n\n')
}

export { ENV, resolveBridgeConfig, runCindy } from './run.js'
