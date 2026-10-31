import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'
import { environment, ROOT } from './environment.mjs'

/** Local, locked dependencies first; profile/global installs are legacy fallbacks. */
export function dependencyRoots() {
	const roots = [ROOT, environment.profile, path.dirname(environment.profile)]
	try {
		const global = execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['root', '-g'], {
			encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000,
		}).trim()
		if (global) roots.push(path.dirname(global))
	} catch { /* A local npm ci is sufficient; npm need not be on PATH at runtime. */ }
	return [...new Set(roots)]
}

/** @param {string} name @param {string[]} [roots] */
export function loadDependency(name, roots = dependencyRoots()) {
	for (const root of roots) {
		const require = createRequire(path.join(root, 'package.json'))
		let resolved
		try {
			resolved = require.resolve(name)
		} catch (error) {
			if (/** @type {NodeJS.ErrnoException} */ (error).code !== 'MODULE_NOT_FOUND') throw error
			continue
		}
		// A found but broken installation must fail, not silently borrow another version.
		return require(resolved)
	}
	return null
}

export function loadPuppeteer() {
	const puppeteer = loadDependency('puppeteer')
	if (puppeteer === null && (process.env.CI || process.env.PURIFIER_STRICT === '1')) {
		throw new Error('Puppeteer is required for browser checks. Run npm ci and npx puppeteer browsers install chrome.')
	}
	return puppeteer
}
