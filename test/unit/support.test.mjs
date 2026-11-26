import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import { BOOT } from '../browser/boot.mjs'
import { readAsarText } from '../support/asar.mjs'
import { createChecks } from '../support/check.mjs'
import { pathOption, resolveEnvironment } from '../support/environment.mjs'
import { loadDependency } from '../support/dependencies.mjs'
import { parseArgs, runProcess } from '../../scripts/check.mjs'

function scratch(t) {
	const dir = mkdtempSync(path.join(tmpdir(), 'purifier-unit-'))
	t.after(() => rmSync(dir, { recursive: true, force: true }))
	return dir
}

test('assertion recorders are isolated and retain the historical report format', () => {
	const first = createChecks({ trace: false, strict: false })
	const second = createChecks({ trace: false, strict: false })
	first.check('yes', true)
	first.check('no', false, 'why')
	first.skip('optional')
	assert.deepEqual(first.lines, ['ok    yes', 'FAIL  no — why', 'skip  optional'])
	assert.deepEqual(first.failures, ['no'])
	assert.deepEqual(second.lines, [])
	const strict = createChecks({ trace: false, strict: true })
	strict.skip('required')
	assert.deepEqual(strict.failures, ['required'])
})

test('environment defaults are relocatable and explicit missing overrides are preserved', () => {
	const root = path.resolve('/sandbox/code/purifier')
	const home = path.resolve('/sandbox/home')
	const defaults = resolveEnvironment({ env: {}, root, home, exists: () => false })
	assert.equal(defaults.profile, path.join(home, '.dsh/profiles/desktop'))
	assert.equal(defaults.harness, path.resolve(root, '../deepseek-harness'))
	const resolved = resolveEnvironment({ root, home, exists: () => true, env: {
		DSH_HOME: '~/custom-dsh', DSH_PURIFIER_PROFILE: '~/test-profile',
		DSH_PURIFIER_ASAR: '~/missing.asar', DSH_PURIFIER_BUNDLES: '~/missing-bundles',
		DSH_PURIFIER_HARNESS: '~/harness', DSH_PURIFIER_LOGO_ASSETS: '~/assets',
	} })
	assert.equal(resolved.dshHome, path.join(home, 'custom-dsh'))
	assert.equal(resolved.profile, path.join(home, 'test-profile'))
	assert.equal(resolved.asar, path.join(home, 'missing.asar'))
	assert.equal(resolved.bundles, path.join(home, 'missing-bundles'))
	assert.equal(resolved.harness, path.join(home, 'harness'))
	assert.equal(resolved.logo, path.join(home, 'assets'))
	const fallback = resolveEnvironment({ env: {}, root, home, exists: at => at.endsWith('packages') })
	assert.equal(fallback.bundles, path.join(defaults.harness, 'packages'))
})

test('path flags reject missing values and override defaults', () => {
	assert.equal(pathOption([], '--profile', '/default'), '/default')
	assert.equal(pathOption(['--profile', './profile'], '--profile', '/default'), path.resolve('profile'))
	assert.throws(() => pathOption(['--profile'], '--profile', '/default'), /requires a path/)
	assert.throws(() => pathOption(['--profile', '--bundles'], '--profile', '/default'), /requires a path/)
})

test('dependency resolution respects local-first ordering', t => {
	const dir = scratch(t)
	for (const name of ['one', 'two']) {
		const target = path.join(dir, name, 'node_modules/purifier-unit-dependency')
		mkdirSync(target, { recursive: true })
		writeFileSync(path.join(target, 'index.js'), `module.exports = '${name}'`)
	}
	assert.equal(loadDependency('purifier-unit-dependency', [path.join(dir, 'one'), path.join(dir, 'two')]), 'one')
	assert.equal(loadDependency('not-installed', [dir]), null)
	const broken = path.join(dir, 'broken/node_modules/broken-dependency')
	mkdirSync(broken, { recursive: true })
	writeFileSync(path.join(broken, 'index.js'), "require('missing-transitive-dependency')")
	assert.throws(() => loadDependency('broken-dependency', [path.join(dir, 'broken')]), /missing-transitive-dependency/)
})

test('runner validates names, supports selection, and rejects unsafe timeout values', () => {
	assert.deepEqual(parseArgs(['--suite', 'board,import', '--suite', 'cindy']).ids, ['board', 'import', 'cindy'])
	assert.equal(parseArgs(['--timeout', '2.5']).timeout, 2500)
	for (const args of [['--suite', 'typo'], ['--group', 'typo'], ['--surprise'], ['--suite'], ['--timeout', '0'], ['--timeout', 'NaN'], ['--timeout', '-2']]) {
		assert.throws(() => parseArgs(args))
	}
})

test('runner captures success, stderr, and a nonzero exit without losing evidence', async t => {
	const log = path.join(scratch(t), 'run.log')
	const result = await runProcess(['-e', 'console.log("out"); console.error("err"); process.exitCode = 7'], { log, timeout: 5000 })
	assert.equal(result.code, 7)
	assert.equal(result.timedOut, false)
	assert.match(readFileSync(log, 'utf8'), /out\nerr/)
	const pass = await runProcess(['-e', ''], { log, timeout: 5000 })
	assert.equal(pass.code, 0)
})

test('runner surfaces launch failures instead of treating them as passing suites', async t => {
	const dir = scratch(t)
	const log = path.join(dir, 'launch.log')
	await assert.rejects(runProcess(['-e', ''], { log, timeout: 5000, cwd: path.join(dir, 'missing') }), /ENOENT/)
	await assert.rejects(runProcess(['bad\u0000argument'], { log, timeout: 5000 }), /null bytes/)
	assert.equal((await runProcess(['-e', ''], { log, timeout: 5000 })).code, 0)
})

test('runner terminates hung processes on timeout', async t => {
	const log = path.join(scratch(t), 'timeout.log')
	const result = await runProcess(['-e', 'setInterval(() => {}, 1000)'], { log, timeout: 100 })
	assert.equal(result.timedOut, true)
	assert.notEqual(result.code, 0)
	assert.ok(result.durationMs < 5000)
})

test('runner cancellation terminates a running suite and rejects no work as a pass', async t => {
	const log = path.join(scratch(t), 'abort.log')
	const controller = new AbortController()
	const timer = setTimeout(() => controller.abort(), 100)
	t.after(() => clearTimeout(timer))
	const result = await runProcess(['-e', 'setInterval(() => {}, 1000)'], { log, timeout: 5000, signal: controller.signal })
	assert.equal(result.interrupted, true)
	const already = await runProcess(['-e', 'process.exit(0)'], { log, timeout: 5000, signal: controller.signal })
	assert.equal(already.interrupted, true)
	assert.equal(already.code, null)
})

test('browser boot serves the side declaration route and delegates every other request', async () => {
const calls = []
const window = { fetch: async (url, init) => { calls.push({ url, init }); return { status: 503 } } }
vm.runInNewContext(BOOT, { window })
const response = await window.fetch('/purifier/side')
assert.equal(response.ok, true)
assert.equal(JSON.stringify(await response.json()), '{"ok":true,"pairs":[]}')
const init = { method: 'POST' }
assert.equal((await window.fetch('/purifier/side', init)).status, 503)
assert.equal((await window.fetch('/purifier/other')).status, 503)
assert.deepEqual(calls, [{ url: '/purifier/side', init }, { url: '/purifier/other', init: undefined }])
})

test('asar reads packed UTF-8 entries without cached content and rejects invalid ranges', t => {
	const archive = path.join(scratch(t), 'fixture.asar')
	const content = Buffer.from('hello 中文')
	const tree = { files: { lib: { files: { 'client.js': { size: content.length, offset: '0' } } } } }
	const pack = () => {
		const json = Buffer.from(JSON.stringify(tree))
		const header = Buffer.alloc(8 + json.length)
		header.writeUInt32LE(json.length, 4)
		json.copy(header, 8)
		const prefix = Buffer.alloc(8)
		prefix.writeUInt32LE(4, 0)
		prefix.writeUInt32LE(header.length, 4)
		writeFileSync(archive, Buffer.concat([prefix, header, content]))
	}
	pack()
	assert.equal(readAsarText(archive, 'lib/client.js'), 'hello 中文')
	assert.throws(() => readAsarText(archive, 'missing'), /not a packed file/)
	assert.throws(() => readAsarText(archive, 'lib'), /not a packed file/)
	tree.files.lib.files['client.js'].offset = '-10000'
	pack()
	assert.throws(() => readAsarText(archive, 'lib/client.js'), /invalid asar range/)
	writeFileSync(archive, 'broken')
	assert.throws(() => readAsarText(archive, 'lib/client.js'), /invalid asar range/)
})
