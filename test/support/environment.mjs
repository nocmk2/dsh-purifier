import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = fileURLToPath(new URL('../../', import.meta.url))

/**
 * Explicit overrides win even when missing: a typo must not select another app.
 * @param {{ env?: NodeJS.ProcessEnv, root?: string, home?: string, exists?: (path: string) => boolean }} [options]
 */
export function resolveEnvironment({ env = process.env, root = ROOT, home = homedir(), exists = existsSync } = {}) {
	/** @param {string | undefined} value */
	const expand = (value) => value?.startsWith('~/') ? path.join(home, value.slice(2)) : value
	/** @param {string | undefined} override @param {string[]} candidates */
	const pick = (override, candidates) => path.resolve(expand(override?.trim()) || candidates.find(exists) || candidates[0])
	const dshHome = pick(env.DSH_HOME, [path.join(home, '.dsh')])
	const profile = pick(env.DSH_PURIFIER_PROFILE, [path.join(dshHome, 'profiles', 'desktop')])
	const harness = pick(env.DSH_PURIFIER_HARNESS, [path.resolve(root, '../deepseek-harness')])
	const asar = pick(env.DSH_PURIFIER_ASAR, [
		'/Applications/DeepSeek Harness.app/Contents/Resources/app.asar',
		path.join(home, 'Applications/DeepSeek Harness.app/Contents/Resources/app.asar'),
	])
	const bundles = pick(env.DSH_PURIFIER_BUNDLES, [asar, path.join(harness, 'packages')])
	const logo = pick(env.DSH_PURIFIER_LOGO_ASSETS, [path.resolve(root, '../purifier/assets')])
	return { root, dshHome, profile, harness, asar, bundles, logo }
}

export const environment = resolveEnvironment()

/** Read a path flag without silently treating the next flag as its value. */
export function pathOption(/** @type {string[]} */ argv, /** @type {string} */ name, /** @type {string} */ fallback) {
	const at = argv.indexOf(name)
	if (at === -1) return fallback
	const value = argv[at + 1]
	if (!value || value.startsWith('--')) throw new Error(`${name} requires a path`)
	return path.resolve(value.startsWith('~/') ? path.join(homedir(), value.slice(2)) : value)
}
