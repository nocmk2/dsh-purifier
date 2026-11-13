/**
 * Purifier — the sidebar's running-first order, without a browser.
 *
 * The feature is a rewrite of the workspace browser's own bundle, so the thing
 * worth checking is the rewrite itself: that it still parses, that every anchor
 * it needs exists in the bundle installed on this machine, that the three sorts
 * it adds order a list the way the menu says they do, that the groups lift live
 * work over the ones resting while each half keeps the shell's order, and that
 * the store's first read moves a reader from the old default without throwing
 * away the rest of their view. The Host-side install is checked against the
 * registry's shape: the record's bytes and revision move, the graph is
 * recomposed, and a second call does nothing.
 *
 * Usage:
 *   node order.test.mjs
 *   node order.test.mjs --bundle /path/to/app.asar
 *   node order.test.mjs --bundle /path/to/client.js
 */

import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { readAsarText } from './test/support/asar.mjs'
import { fileURLToPath } from 'node:url'

import {
  installWorkspaceOrder,
  MARKER,
  patchWorkspaceClient,
  watchWorkspaceOrder,
  WORKSPACE_CLIENT,
} from './lib/workspace-order.js'

const here = path.dirname(fileURLToPath(import.meta.url))
import { environment, pathOption } from './test/support/environment.mjs'
import { createChecks } from './test/support/check.mjs'
const bundlePath = pathOption(process.argv, '--bundle', environment.asar)
const { check, skip, lines, failures } = createChecks()

/**
 * Read one file out of an .asar archive, or the file itself when the argument
 * is already a path to the bundle.
 * @param root - the archive or the bundle file.
 * @param inner - archive path of the bundle.
 * @returns the bundle text.
 */
function readBundle(root, inner) {
	if (!root.endsWith('.asar')) return fs.readFileSync(root, 'utf8')
	return readAsarText(root, inner)
}


/**
 * Render the patched ViewOptionsMenu against stub primitives and a stub React,
 * enough to read the items it would hand the menu.
 * @param patched - the bundle the patch produced.
 * @returns the Menu element, with the picks it made recorded.
 */
function renderOptionsMenu(patched) {
	const start = patched.indexOf('function ViewOptionsMenu(')
	if (start === -1) throw new Error('ViewOptionsMenu is not in the bundle')
	// Walk the parameter list to its closing paren, then match the body's braces.
	let parens = 0
	let body = -1
	for (let index = patched.indexOf('(', start); index !== -1 && index < patched.length; index += 1) {
		if (patched[index] === '(') parens += 1
		else if (patched[index] === ')') {
			parens -= 1
			if (parens === 0) { body = patched.indexOf('{', index); break }
		}
	}
	if (body === -1) throw new Error('ViewOptionsMenu has no body')
	let depth = 0
	let end = -1
	for (let index = body; index !== -1 && index < patched.length; index += 1) {
		const char = patched[index]
		if (char === '{') depth += 1
		else if (char === '}') {
			depth -= 1
			if (depth === 0) { end = index + 1; break }
		}
	}
	if (end === -1) throw new Error('ViewOptionsMenu has no closing brace')
	const menuCalls = []
	const sandbox = {
		react: { useState: (value) => [value, () => {}] },
		react_jsx_runtime: {
			jsx: (type, props) => ({ type, props }),
			jsxs: (type, props) => ({ type, props }),
		},
		_deepseek_ai_dsh_client_ui_primitives: new Proxy({}, {
			get: (_target, name) => String(name).startsWith('Icon') ? function Icon() {} : String(name),
		}),
		WorkspaceBrowser_module_css_default: { viewOptionsMenu: 'menu', iconButton: 'icon', wide: 'wide' },
		clsx: (...parts) => parts.filter(Boolean).join(' '),
	}
	vm.createContext(sandbox)
	vm.runInContext(`${patched.slice(start, end)}\nthis.ViewOptionsMenu = ViewOptionsMenu;`, sandbox)
	const picks = []
	const tree = sandbox.ViewOptionsMenu({
		groupBy: 'workspace',
		orderBy: 'running',
		archivedFilter: 'default',
		onGroupPick: (id) => picks.push(`group:${id}`),
		onOrderPick: (id) => picks.push(id),
		onArchivedFilterPick: (id) => picks.push(`filter:${id}`),
		t: (key) => key,
	})
	if (tree?.type !== 'Menu') throw new Error(`the menu was not rendered: ${String(tree?.type)}`)
	tree.orderPicks = picks
	return tree
}

/**
 * Evaluate the inserted sort block against a flat list and status map.
 * @param patched - the bundle the patch produced.
 * @returns the inserted helpers, in a sandbox with the closure's own sort stubs.
 */
function sortSandbox(patched) {
	const start = patched.indexOf(MARKER)
	const end = patched.indexOf('\t\t/**\n\t\t* Reconcile a browser-local manual order')
	const block = patched.slice(start, end)
	const sandbox = {
		runningChildCount: (list, id, statuses) => (list.projectionsBySession[id]?.values.subagentCatalog ?? [])
			.filter((child) => (statuses.get(child.id)?.running ?? list.byId[child.id]?.running) === true).length,
		reconcileManualOrder: (ids, saved) => {
			const wanted = saved ?? []
			return [...wanted.filter((id) => ids.includes(id)), ...ids.filter((id) => !wanted.includes(id))]
		},
		orderByRecency: (ids, summaries) => [...ids].sort((a, b) => summaries[b].updatedAt - summaries[a].updatedAt),
	}
	vm.createContext(sandbox)
	vm.runInContext(`${block}\nthis.orderByActivity = orderByActivity; this.orderForMode = orderForMode; this.runningFirstGroups = runningFirstGroups;`, sandbox)
	return sandbox
}

// ── the bundle as this machine has it ──────────────────────────────────────

let source = ''
try {
	source = readBundle(bundlePath, `dsh/node_modules/${WORKSPACE_CLIENT}/lib/client.js`)
} catch (error) {
	skip(`the workspace bundle was not readable at ${bundlePath}: ${error.message}`)
}

if (source !== '') {
	check('the shipped bundle is the one this patch was written against', source.includes('orderByRecency') && source.includes('orderBy.updated'), `${source.length} byte(s)`)

	let patched = ''
	try {
		patched = patchWorkspaceClient(source)
		check('the patch applies to the installed bundle', patched !== source && patched.includes(MARKER), `${source.length} → ${patched.length} byte(s)`)
	} catch (error) {
		check('the patch applies to the installed bundle', false, error.message)
	}

	if (patched !== '') {
		try {
			new vm.Script(patched)
			check('the patched bundle still parses as a classic script', true)
		} catch (error) {
			check('the patched bundle still parses as a classic script', false, error.message)
		}

		check('the patch is idempotent', patchWorkspaceClient(patched) === patched, 'second pass returned the same bytes')
		check('the menu gains the running item before Manual',
			patched.indexOf('id: "running"') !== -1 && patched.indexOf('id: "running"') < patched.indexOf('id: "manual"'),
			`${patched.indexOf('id: "running"')} < ${patched.indexOf('id: "manual"')}`)
		check('the item carries the play glyph the primitives ship', patched.includes('IconPlayOutlineRegular'))
		check('a click on it reaches the store', patched.includes('id === "running" || id === "manual" || id === "updated"'))
		check('both dictionaries name it', patched.includes('"orderBy.running": "运行中 / 刚运行完"') && patched.includes('"orderBy.running": "Running / just finished"'))
		check('the default is the new order', patched.includes('orderBy: "running"') && patched.includes('persist: "dsh.workspace.view.v6"'))
		check('one-time v5 migration is in the store init', patched.includes('localStorage.getItem("dsh.workspace.view.v5")'))
		check('all three accounts read the selected mode', (patched.match(/orderForMode\(/g) ?? []).length === 4, 'three call sites plus the declaration')
		check('the memos follow status and subagent changes', (patched.match(/list\.projectionsBySession,\n\t\t\t\tstatuses,/g) ?? []).length === 3)

		// A build where one anchor moved is left alone rather than half-patched.
		const moved = source.replace('id: "manual",', 'id: "manual-moved",')
		let refused = false
		try { patchWorkspaceClient(moved) } catch { refused = true }
		check('a moved anchor is refused instead of guessed', refused)

		// A build that already answered the question is not given a second answer.
		let already = false
		try { patchWorkspaceClient(patched.split(MARKER).join('')) } catch { already = true }
		check('a build with its own running order is left alone', already)

		// ── the menu, rendered against the primitives' shape ────────────────
		try {
			const menu = renderOptionsMenu(patched)
			const items = menu.props.items
			const runningAt = items.findIndex((item) => item.id === 'running')
			const manualAt = items.findIndex((item) => item.id === 'manual')
			check('the menu carries the running item', runningAt !== -1, items.map((item) => item.id).join(' '))
			check('it stands before Manual, under the Order by label', runningAt > 0 && runningAt < manualAt, `${runningAt} < ${manualAt}`)
			check('the item is drawn with an icon, not text alone', typeof menu.props.items[runningAt].icon === 'object' && menu.props.items[runningAt].icon !== null)
			check('the default marks it selected', menu.props.selectedIds.includes('running'), menu.props.selectedIds.join(' '))
			menu.props.onSelect('running')
			check('selecting it writes the order', menu.orderPicks.join(' ') === 'running', menu.orderPicks.join(' '))
		} catch (error) {
			check('the menu renders', false, error.message)
		}

		// ── the order the menu promises ─────────────────────────────────────
		const { orderByActivity, orderForMode, runningFirstGroups } = sortSandbox(patched)
		const list = {
			byId: {
				idle: { updatedAt: 10 },
				running: { updatedAt: 20, running: true },
				finished: { updatedAt: 30 },
				subagent: { updatedAt: 40 },
				waiting: { updatedAt: 50 },
				child: { updatedAt: 5 },
			},
			projectionsBySession: {
				subagent: { values: { subagentCatalog: [{ id: 'child' }] } },
			},
		}
		const statuses = new Map([
			['idle', { running: false, completionUnread: false }],
			['running', { running: true }],
			['finished', { running: false, completionUnread: true }],
			['subagent', { running: false, completionUnread: false }],
			['waiting', { running: false, pendingInteraction: { kind: 'approval' } }],
			['child', { running: true }],
		])
		const order = orderByActivity(['idle', 'running', 'finished', 'subagent', 'waiting'], list, statuses)
		check('running work leads, newest first',
			order.slice(0, 3).every((id) => ['running', 'subagent', 'waiting'].includes(id)) && order.length === 5,
			order.join(' '))
		check('a Session with a running subagent counts as running', order.indexOf('subagent') < order.indexOf('finished'), order.join(' '))
		check('a parked turn leads with the running rows', order.slice(0, 3).includes('waiting'), order.join(' '))
		check('the just-finished row follows the running ones', order.indexOf('finished') === 3, order.join(' '))
		check('the rest fall back to recency', order.slice(4).join(' ') === 'idle', order.slice(4).join(' '))
		check('manual is still the stored manual order', orderForMode(['a', 'b'], 'manual', { byId: {} }, new Map(), ['b'], {}).join(' ') === 'b a')
		check('an unknown mode falls back to recency', orderForMode(['a', 'b'], 'updated', { byId: { a: { updatedAt: 1 }, b: { updatedAt: 2 } } }, new Map(), [], {}).join(' ') === 'b a')

		// ── the spaces, which answer the same question one level up ──────────
		// The groups carry no rows here on purpose: a folded group hands the
		// browser an empty `sessions` array, so the lift has to read membership.
		const spaceWorkspaces = [
			{ workspaceId: 'beta', sessionIds: ['b1'] },
			{ workspaceId: 'alpha', sessionIds: ['a1'] },
			{ workspaceId: 'gamma', sessionIds: ['g1'] },
		]
		const spaceGroups = [
			{ key: 'beta', sessions: [] },
			{ key: 'alpha', sessions: [] },
			{ key: 'gamma', sessions: [] },
			{ key: '', sessions: [] },
		]
		const spacesList = {
			byId: {
				a1: { updatedAt: 10, running: true },
				b1: { updatedAt: 20 },
				g1: { updatedAt: 30 },
				u1: { updatedAt: 40 },
			},
			projectionsBySession: {},
		}
		const resting = new Map()
		const names = (groups) => groups.map((group) => group.key || 'ungrouped').join(' ')
		const lifted = runningFirstGroups(spaceGroups, spaceWorkspaces, ['u1'], spacesList, resting, false)
		check('a space with work in it leads the resting ones', names(lifted) === 'alpha beta gamma ungrouped', names(lifted))
		check('each half keeps the shell\'s order', names(lifted).split(' ').slice(1).join(' ') === 'beta gamma ungrouped', names(lifted))
		const twoLive = { ...spacesList, byId: { ...spacesList.byId, g1: { updatedAt: 30, running: true } } }
		check('two running spaces never trade places', names(runningFirstGroups(spaceGroups, spaceWorkspaces, ['u1'], twoLive, resting, false)) === 'alpha gamma beta ungrouped', 'registry order inside the running half')
		const quiet = { byId: { a1: { updatedAt: 10 }, b1: { updatedAt: 20 }, g1: { updatedAt: 30 }, u1: { updatedAt: 40 } }, projectionsBySession: {} }
		check('a list with nothing running is handed back as it came', runningFirstGroups(spaceGroups, spaceWorkspaces, ['u1'], quiet, resting, false) === spaceGroups, 'same array, no copy')
		const parked = new Map([['a1', { running: false, pendingInteraction: { kind: 'approval' } }]])
		const parkedList = { ...spacesList, byId: { ...spacesList.byId, a1: { updatedAt: 10 } } }
		check('a space parked on the reader leads too', names(runningFirstGroups(spaceGroups, spaceWorkspaces, ['u1'], parkedList, parked, false)) === 'alpha beta gamma ungrouped', 'approval')
		const childList = { ...parkedList, projectionsBySession: { b1: { values: { subagentCatalog: [{ id: 'bchild' }] } } } }
		const childStatuses = new Map([['bchild', { running: true }]])
		check('a space whose subagent keeps working leads', names(runningFirstGroups(spaceGroups, spaceWorkspaces, ['u1'], childList, childStatuses, false)) === 'beta alpha gamma ungrouped', 'subagent')
		const ungroupedList = { ...parkedList, byId: { ...parkedList.byId, u1: { updatedAt: 40, running: true } } }
		check('the ungrouped bucket takes the same partition', names(runningFirstGroups(spaceGroups, spaceWorkspaces, ['u1'], ungroupedList, resting, false)) === 'ungrouped beta alpha gamma', 'ungrouped')
		check('the nested tree and a drag hold the shell\'s order', runningFirstGroups(spaceGroups, spaceWorkspaces, ['u1'], spacesList, resting, true) === spaceGroups, 'held')
		const nodeList = runningFirstGroups(spaceGroups, spaceWorkspaces, ['u1'], spacesList, resting, false)
		check('a lift is a copy, never a mutation', nodeList !== spaceGroups && spaceGroups.map((group) => group.key).join(' ') === 'beta alpha gamma ', spaceGroups.map((group) => group.key).join(' '))
	}

	// ── the render path, anchored like the rest ─────────────────────────────
	if (patched !== '') {
		check('the tree derives its rows through the group lift',
			patched.includes('runningFirstGroups(deriveGroups(') && patched.includes('nestWorkspaces || workspaceDrag !== null'))
		check('the memo follows status, drag and nesting changes',
			patched.includes('\t\t\t\tnestWorkspaces,\n\t\t\t\tworkspaceDrag\n\t\t\t]);'),
			'both dependencies added')
		check('the helper is inserted once', (patched.match(/function runningFirstGroups/g) ?? []).length === 1)
		const treeAt = patched.indexOf('function SessionTree(')
		const memoAt = patched.indexOf('runningFirstGroups(deriveGroups(')
		const nestAt = patched.indexOf('nestWorkspaces,', treeAt)
		const dragAt = patched.indexOf('const [workspaceDrag, setWorkspaceDrag]', treeAt)
		check('the memo reads two names its own component declared first',
			treeAt !== -1 && nestAt > treeAt && nestAt < memoAt && dragAt > treeAt && dragAt < memoAt,
			`tree ${treeAt} < nest ${nestAt} / drag ${dragAt} < memo ${memoAt}`)
		const callSite = 'const groups = (0, react.useMemo)(() => deriveGroups(list, workspaces, rowState, statuses, {'
		check('a group is keyed by Workspace id, the ungrouped bucket by the empty key',
			patched.includes('buildGroup(workspace.workspaceId, workspace.workspaceId, workspace.path')
				&& patched.includes('buildGroup("", void 0, void 0, void 0, "", orderedUngrouped('),
			'the lift reads membership by that key')
		check('the group memo anchor names one call site', source.split(callSite).length - 1 === 1)
		let movedGroup = false
		try { patchWorkspaceClient(source.replace(callSite, callSite.replace('deriveGroups(', 'deriveGroupsMoved('))) } catch { movedGroup = true }
		check('a moved group memo is refused instead of guessed', movedGroup)
		let renamedDrag = false
		try { patchWorkspaceClient(source.replace('const [workspaceDrag, setWorkspaceDrag] = (0, react.useState)(null);', 'const [workspaceDrag, setWorkspaceDrag] = (0, react.useState)(void 0);')) } catch { renamedDrag = true }
		check('a build that renamed the drag state is refused', renamedDrag)
	}

	// ── the store's first read after the default moved ────────────────────
	const initMatch = /init: (\(\) => \{[\s\S]*?\n\t\t\t\t\}),\n\t\t\t\tpersist: "dsh\.workspace\.view\.v6"/.exec(source === '' ? '' : (patched || ''))
	if (initMatch === null) {
		check('the store init can be read out of the patch', false)
	} else {
		const init = new Function('localStorage', `return (${initMatch[1]})`)
		const withStorage = (value, read) => {
			const storage = { getItem: () => value }
			const state = init(storage)()
			return { state, read }
		}
		const fresh = withStorage(null)
		check('a fresh view starts on the running order', fresh.state.orderBy === 'running' && fresh.state.groupBy === 'workspace', JSON.stringify(fresh.state))
		const previous = withStorage(JSON.stringify({
			groupBy: 'flat',
			orderBy: 'updated',
			groupExpansion: { one: true },
			sessionOrderByAccount: { one: ['a', 'b'] },
			archivedFilter: 'show',
		}))
		check('the old default moves to the new one', previous.state.orderBy === 'running', previous.state.orderBy)
		check('the rest of the old view survives the move',
			previous.state.groupBy === 'flat' && previous.state.groupExpansion.one === true
			&& previous.state.sessionOrderByAccount.one.join(' ') === 'a b' && previous.state.archivedFilter === 'show',
			JSON.stringify(previous.state))
		const manual = withStorage(JSON.stringify({ orderBy: 'manual', sessionOrderByAccount: { one: ['b'] } }))
		check('a manual order is kept', manual.state.orderBy === 'manual' && manual.state.sessionOrderByAccount.one.join(' ') === 'b', JSON.stringify(manual.state))
		check('a malformed snapshot falls back to the new default', withStorage('{not json').state.orderBy === 'running')
		check('an array snapshot falls back to the new default', withStorage('[]').state.orderBy === 'running')
	}
}

// ── the Host-side install against the registry's shape ─────────────────────

if (source !== '') {
	const record = { entry: { id: WORKSPACE_CLIENT, rev: 'old', url: 'plugins/??old', inject: [], external: [] }, bundle: Buffer.from(source, 'utf8') }
	const clientModules = {
		table: new Map([[WORKSPACE_CLIENT, record]]),
		composed: { rev: 'before' },
		composes: 0,
		notifications: 0,
		compose() { this.composes += 1; return { rev: 'after' } },
		notifyGraphChanged() { this.notifications += 1 },
	}
	check('the install reports that it patched', installWorkspaceOrder(clientModules, { warn() {} }) === true)
	check('the served bytes are the patched ones', record.bundle.toString('utf8').includes(MARKER))
	check('the record is addressed by a new twelve-character revision', /^[0-9a-f]{12}$/.test(record.entry.rev) && record.entry.rev !== 'old', record.entry.rev)
	check('the entry URL carries that revision', record.entry.url === `plugins/??${WORKSPACE_CLIENT}/client.js&rev=${record.entry.rev}`, record.entry.url)
	check('the dependency edges are untouched', Array.isArray(record.entry.inject) && Array.isArray(record.entry.external))
	check('the graph is recomposed and published', clientModules.composes === 1 && clientModules.notifications === 1 && clientModules.composed.rev === 'after')
	check('a second install is a no-op', installWorkspaceOrder(clientModules, { warn() {} }) === false && clientModules.composes === 1 && clientModules.notifications === 1)

	const broken = { ...record, bundle: Buffer.from('not the workspace bundle', 'utf8'), entry: { ...record.entry, rev: 'kept', url: 'kept' } }
	const warned = []
	const brokenModules = {
		table: new Map([[WORKSPACE_CLIENT, broken]]),
		compose() { throw new Error('must not be reached') },
		notifyGraphChanged() { throw new Error('must not be reached') },
	}
	check('a bundle this patch cannot read is refused', installWorkspaceOrder(brokenModules, { warn: (line) => warned.push(line) }) === false)
	check('the refusal is reported once and names the reason', warned.length === 1 && warned[0].includes('anchor'), warned[0])
	check('the refused record keeps its bytes and revision', broken.entry.rev === 'kept' && broken.bundle.toString('utf8') === 'not the workspace bundle')
	check('a composition without the package is left alone', installWorkspaceOrder({ table: new Map() }, { warn() {} }) === false)

	// The registry can compose before the workspace row has reported its client
	// half; the watch is what turns a record that arrives later into a patch.
	let graphListeners = new Set()
	const lateRecord = { entry: { id: WORKSPACE_CLIENT, rev: 'late', url: 'plugins/??late', inject: [], external: [] }, bundle: Buffer.from(source, 'utf8') }
	const late = {
		table: new Map(),
		composed: { rev: 'empty' },
		composes: 0,
		onGraphChanged(listener) { graphListeners.add(listener); return () => graphListeners.delete(listener) },
		notifyGraphChanged() { for (const listener of [...graphListeners]) listener() },
		compose() { this.composes += 1; return { rev: `composition-${this.composes}` } },
	}
	const stop = watchWorkspaceOrder(late, { warn() {} })
	check('the watch starts before the record exists', late.table.has(WORKSPACE_CLIENT) === false && graphListeners.size === 1)
	late.table.set(WORKSPACE_CLIENT, lateRecord)
	late.notifyGraphChanged()
	await new Promise((resolve) => setTimeout(resolve, 0))
	check('a record that arrives with a later graph is patched', lateRecord.bundle.toString('utf8').includes(MARKER), late.composed.rev)
	check('the patch is on the record while the watch runs', lateRecord.bundle.toString('utf8').includes(MARKER))
	stop()
	check('the disposer takes the watch out of the registry', graphListeners.size === 0)
	check('the disposer puts the shipped bytes back', lateRecord.bundle.toString('utf8') === source && lateRecord.entry.rev === 'late', lateRecord.entry.rev)
	check('the restored graph is published', late.composes === 2, String(late.composes))
	late.table.set(WORKSPACE_CLIENT, { ...lateRecord, bundle: Buffer.from(source, 'utf8'), entry: { ...lateRecord.entry, rev: 'late-2' } })
	late.notifyGraphChanged()
	await new Promise((resolve) => setTimeout(resolve, 0))
	check('a disposed watch stops patching', late.composes === 2, String(late.composes))
}

// ── report ─────────────────────────────────────────────────────────────────

for (const line of lines) console.log(line)
if (failures.length > 0) {
	console.error(`\n${failures.length} failure(s)`)
	process.exitCode = 1
} else {
	console.log(`\n${lines.length} check(s), no failures`)
}
