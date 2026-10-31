/**
 * The resolve hook the bridge's check runs under, and the one question it
 * answers: where does `defineTool` come from today?
 *
 * `lib/cindy/index.js` imports `@deepseek-ai/dsh-tools` the way `lib/core/`
 * does, and that specifier resolves inside a booted profile and nowhere else.
 * A check that boots a profile to reach it costs a minute and a pnpm install;
 * this one wants the real thing only when the machine already has it, which is
 * the case on any machine that can run the bundle at all.
 *
 * So the hook borrows the installed harness's own copy — found through the
 * `dsh` on PATH, so it is the copy this bundle will actually be loaded against
 * — and falls back to the stub beside this file only when there is no `dsh` to
 * borrow from. `toolsSource` reports which one answered, so the check says out
 * loud when it ran against the stub instead of quietly passing on it.
 */

import { execFileSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

/**
 * The installed harness's `@deepseek-ai/dsh-tools`, or null when this machine
 * cannot offer one.
 * @returns the file URL to load, or null.
 */
export function toolsSource() {
	if (process.env.PURIFIER_PORTABLE === '1') return null
	try {
		const override = process.env.DSH_PURIFIER_DSH_BIN
		const bin = typeof override === 'string' && override !== ''
			? override
			: execFileSync('sh', ['-c', 'command -v dsh'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
		if (bin === '') return null
		const resolved = createRequire(realpathSync(bin)).resolve('@deepseek-ai/dsh-tools')
		return pathToFileURL(resolved).href
	} catch {
		return null
	}
}

/**
 * Point every import of the registry at the source `toolsSource` names.
 * @param specifier - what is being imported.
 * @param context - the importer.
 * @param next - the default resolution.
 * @returns the resolved module.
 */
export async function resolve(specifier, context, next) {
	if (specifier !== '@deepseek-ai/dsh-tools') return next(specifier, context)
	const real = toolsSource()
	return { url: real ?? new URL('./cindy-stub-tools.mjs', import.meta.url).href, shortCircuit: true }
}
