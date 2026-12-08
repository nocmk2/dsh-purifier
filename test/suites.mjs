import { readdirSync } from 'node:fs'
import { ROOT } from './support/environment.mjs'
import path from 'node:path'

/** @typedef {{ id: string, args: string[], timeout?: number, env?: NodeJS.ProcessEnv }} Suite */
/** @type {Suite[]} */
export const suites = [
	{ id: 'artifact', args: ['assemble.mjs', '--check'] },
	{ id: 'unit', args: ['--test', ...readdirSync(path.join(ROOT, 'test/unit')).filter(name => name.endsWith('.test.mjs')).sort().map(name => `test/unit/${name}`)] },
	{ id: 'portable-verify', args: ['verify.mjs', '--portable'] },
	{ id: 'verify', args: ['verify.mjs'] },
	{ id: 'browser', args: ['verify.browser.mjs'], timeout: 300_000 },
	{ id: 'head', args: ['head.browser.mjs'] },
	{ id: 'effort-slider', args: ['effort-slider.browser.mjs'] },
	{ id: 'deck', args: ['deck.browser.mjs'] },
	{ id: 'home', args: ['home.browser.mjs'] },
	{ id: 'snow', args: ['snow.browser.mjs'] },
	{ id: 'wordmark', args: ['wordmark.browser.mjs'] },
	...['complete', 'next', 'side', 'todo', 'last', 'order', 'command', 'board', 'explain', 'import', 'cindy']
		.map(id => ({ id, args: [`${id}.test.mjs`] })),
	{ id: 'core', args: ['core.test.mjs'], timeout: 660_000 },
	{ id: 'probe', args: ['probe.mjs'], timeout: 660_000 },
	{ id: 'imports', args: ['import.probe.mjs'], timeout: 660_000 },
	{ id: 'form', args: ['form.browser.mjs'] },
	{ id: 'icons', args: ['preset-icons.browser.mjs'] },
	{ id: 'logo', args: ['icon-tiles.browser.mjs'] },
]

const host = ['complete', 'next', 'side', 'todo', 'last', 'command', 'board', 'explain', 'import', 'cindy']
/** @type {Record<string, string[]>} */
export const groups = {
	portable: ['artifact', 'unit', 'portable-verify', ...host],
	default: ['artifact', 'unit', 'verify', 'browser', 'head', 'effort-slider', 'deck', 'home', 'snow', 'wordmark', ...host.slice(0, 5), 'order', ...host.slice(5)],
	browser: ['artifact', 'browser', 'head', 'effort-slider', 'deck', 'home', 'snow', 'icons', 'logo'],
	live: ['core', 'probe', 'imports'],
}
groups.all = [...groups.default, ...groups.live, 'form', 'icons', 'logo']
