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
  shapeOf,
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
	const menuSource = patched.slice(start, end)
	// The module binding changed between DSH builds (`primitives` in 0.2, the
	// `/client` entry plus a `_client` suffix in 0.3). Read the binding the
	// patched menu actually calls so this stub mirrors the bundle it came from.
	const primitiveBinding = /([A-Za-z_$][\w$]*)\.IconPlayOutlineRegular/.exec(menuSource)?.[1]
	if (primitiveBinding === undefined) throw new Error('ViewOptionsMenu does not name the primitives module')
	const sandbox = {
		react: { useState: (value) => [value, () => {}], useCallback: (fn) => fn, useMemo: (fn) => fn() },
		react_jsx_runtime: {
			jsx: (type, props) => ({ type, props }),
			jsxs: (type, props) => ({ type, props }),
		},
		[primitiveBinding]: new Proxy({}, {
			get: (_target, name) => String(name).startsWith('Icon') ? function Icon() {} : String(name),
		}),
		WorkspaceBrowser_module_css_default: { viewOptionsMenu: 'menu', iconButton: 'icon', wide: 'wide' },
		clsx: (...parts) => parts.filter(Boolean).join(' '),
	}
	vm.createContext(sandbox)
	vm.runInContext(`${menuSource}\nthis.ViewOptionsMenu = ViewOptionsMenu;`, sandbox)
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
 * The function declaration whose body contains an offset.
 *
 * Walks back to the nearest `function ` and then forward through its parameter
 * list and body, so the answer is the function the call site is actually compiled
 * inside rather than the nearest name that happens to precede it.
 * @param text - the bundle.
 * @param at - an offset inside the function.
 * @returns the declaration's start, its opening text and its body, or null.
 */
function enclosingFunction(text, at) {
	const head = text.lastIndexOf('function ', at)
	if (head < 0) return null
	let parens = 0
	let close = -1
	for (let index = text.indexOf('(', head); index !== -1 && index < text.length; index += 1) {
		if (text[index] === '(') parens += 1
		else if (text[index] === ')') {
			parens -= 1
			if (parens === 0) { close = index; break }
		}
	}
	if (close < 0) return null
	const open = text.indexOf('{', close)
	let depth = 0
	for (let index = open; index !== -1 && index < text.length; index += 1) {
		if (text[index] === '{') depth += 1
		else if (text[index] === '}') {
			depth -= 1
			if (depth === 0) return { start: head, name: text.slice(head, head + 60), body: text.slice(head, index + 1) }
		}
	}
	return null
}

/**
 * Evaluate the inserted sort block against a flat list and status map.
 * @param patched - the bundle the patch produced.
 * @returns the inserted helpers, in a sandbox with the closure's own sort stubs.
 */
function sortSandbox(patched) {
	const start = patched.indexOf(MARKER)
	const end = patched.indexOf('function reconcileManualOrder(')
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
	vm.runInContext(`${block}\nthis.orderByActivity = orderByActivity; this.orderForMode = orderForMode; this.recentFirstGroups = recentFirstGroups;`, sandbox)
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

	// Which anchor set this build answers to — the readable bundle the patch was
	// first written against, or the minified one the app now ships. The checks
	// below take the shape-sensitive bytes from here rather than spelling one
	// shape's text, so a build that minifies differently is still read honestly.
	const shape = (() => {
		try {
			return shapeOf(source)
		} catch {
			return null
		}
	})()
	check('the bundle answers to one of the anchor shapes the patch knows', shape !== null,
		shape === null ? 'no shape matched' : `${shape.name}, ${shape.edits.length} anchors`)
	const anchor = (label) => shape?.edits.find((edit) => edit.label === label)

	let patched = ''
	try {
		patched = patchWorkspaceClient(source)
		check('the patch applies to the installed bundle', patched !== source && patched.includes(MARKER), `${source.length} → ${patched.length} byte(s)`)
	} catch (error) {
		check('the patch applies to the installed bundle', false, error.message)
	}

	// Quotes and whitespace are the two things a minifier rewrites freely, so the
	// token checks below read one copy of the bundle with both normalised away
	// instead of one build's spelling. Checks about indentation stay on the bytes:
	// that text is this patch's own, whatever shape it edits.
	const tokens = patched === '' ? '' : patched.replace(/[`"]/g, '"').replace(/\s+/g, '')

	if (patched !== '') {
		try {
			new vm.Script(patched)
			check('the patched bundle still parses as a classic script', true)
		} catch (error) {
			check('the patched bundle still parses as a classic script', false, error.message)
		}

		check('the patch is idempotent', patchWorkspaceClient(patched) === patched, 'second pass returned the same bytes')
		check('the menu gains the running item before Manual',
			tokens.indexOf('id:"running"') !== -1 && tokens.indexOf('id:"running"') < tokens.indexOf('id:"manual"'),
			`${tokens.indexOf('id:"running"')} < ${tokens.indexOf('id:"manual"')}`)
		const primitiveImport = /\b(?:let|const|var)\s+([A-Za-z_$][\w$]*)\s*=\s*require\(\s*["'`]@deepseek-ai\/dsh-client-ui-primitives(?:\/client)?["'`]\s*\)/.exec(source)
		check('the item carries the play glyph the primitives ship', patched.includes('IconPlayOutlineRegular'))
		check('the item calls through the bundle\'s own primitives binding',
			primitiveImport !== null && patched.includes(`${primitiveImport[1]}.IconPlayOutlineRegular`),
			primitiveImport === null ? 'no primitives import found' : primitiveImport[1])
		check('the inserted glyph does not assume another build\'s primitives binding',
			patched.includes('_deepseek_ai_dsh_client_ui_primitives.IconPlayOutlineRegular')
				=== (primitiveImport?.[1] === '_deepseek_ai_dsh_client_ui_primitives'),
			String(primitiveImport?.[1]))
		check('a click on it reaches the store', tokens.includes('id==="running"||id==="manual"||id==="updated"'))
		check('both dictionaries name it', patched.includes('"orderBy.running": "运行中 / 刚运行完"') && patched.includes('"orderBy.running": "Running / just finished"'))
		check('the default is the new order', patched.includes('orderBy: "running"') && patched.includes('persist: "dsh.workspace.view.v6"'))
		check('one-time v5 migration is in the store init', patched.includes('localStorage.getItem("dsh.workspace.view.v5")'))
		check('all three accounts read the selected mode', (patched.match(/orderForMode\(/g) ?? []).length === 4, 'three call sites plus the declaration')
		check('the memos follow status and subagent changes', (patched.match(/list\.projectionsBySession,\n\t\t\t\tstatuses,/g) ?? []).length === 3)

		// A build where one anchor moved is left alone rather than half-patched.
		const menuAnchor = anchor('menu item')
		const moved = source.replace(menuAnchor.find, '/* the menu moved */')
		let refused = false
		try { patchWorkspaceClient(moved) } catch { refused = true }
		check('a moved anchor is refused instead of guessed', refused && moved !== source)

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
		const { orderByActivity, orderForMode, recentFirstGroups } = sortSandbox(patched)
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
				a1: { updatedAt: 10 },
				b1: { updatedAt: 20 },
				g1: { updatedAt: 30 },
				u1: { updatedAt: 40 },
			},
			projectionsBySession: {},
		}
		const names = (groups) => groups.map((group) => group.key || 'ungrouped').join(' ')
		// A Workspace's activity is the newest thing in it: the folder holding the
		// Session written to last leads, and the ungrouped bucket takes part like any
		// other group.
		const byActivity = recentFirstGroups(spaceGroups, spaceWorkspaces, ['u1'], spacesList, false)
		check('the spaces are ordered by the newest Session in each',
			names(byActivity) === 'ungrouped gamma beta alpha', names(byActivity))
		check('the order is a copy, never a mutation',
			byActivity !== spaceGroups && spaceGroups.map((group) => group.key).join(' ') === 'beta alpha gamma ',
			spaceGroups.map((group) => group.key).join(' '))
		// Ties keep the registry's order: two Workspaces quiet for the same minute
		// must not trade places on every pass.
		const tied = { ...spacesList, byId: { ...spacesList.byId, b1: { updatedAt: 30 } } }
		check('spaces touched in the same minute keep the registry order',
			names(recentFirstGroups(spaceGroups, spaceWorkspaces, ['u1'], tied, false)) === 'ungrouped beta gamma alpha',
			names(recentFirstGroups(spaceGroups, spaceWorkspaces, ['u1'], tied, false)))
		check('a space with nothing in it sinks to the bottom',
			names(recentFirstGroups([...spaceGroups, { key: 'delta', sessions: [] }], spaceWorkspaces, ['u1'], spacesList, false))
				=== 'ungrouped gamma beta alpha delta',
			'empty folder last')
		check('the nested tree and a drag hold the shell\'s order',
			recentFirstGroups(spaceGroups, spaceWorkspaces, ['u1'], spacesList, true) === spaceGroups, 'held')
		check('one group is handed back as it came',
			recentFirstGroups([spaceGroups[0]], spaceWorkspaces, ['u1'], spacesList, false)[0] === spaceGroups[0], 'singleton')
		// The list already in that order is the same array: a memo that copied it on
		// every pass would re-render every group for nothing.
		const inOrder = [spaceGroups[3], spaceGroups[2], spaceGroups[0], spaceGroups[1]]
		check('a list already in that order is handed back as it came',
			recentFirstGroups(inOrder, spaceWorkspaces, ['u1'], spacesList, false) === inOrder, 'same array')
	}

	// ── the render path, anchored like the rest ─────────────────────────────
	if (patched !== '') {
		check('the tree derives its rows through the group lift',
			patched.includes('recentFirstGroups(deriveGroups(') && patched.includes('nestWorkspaces || workspaceDrag !== null'))
		check('the memo follows status, drag and nesting changes',
			patched.includes('\t\t\t\tnestWorkspaces,\n\t\t\t\tworkspaceDrag\n\t\t\t]);'),
			'both dependencies added')
		check('the helper is inserted once', (patched.match(/function recentFirstGroups/g) ?? []).length === 1)
		// The memo reads two names its own component declares — the nested-tree flag
		// from its props and the drag state from its own body — so the check is made
		// inside that component's body rather than anywhere in the bundle.
		const memoAt = patched.indexOf('recentFirstGroups(deriveGroups(')
		const tree = memoAt === -1 ? null : enclosingFunction(patched, memoAt)
		const nestAt = tree === null ? -1 : tree.body.indexOf('nestWorkspaces')
		const dragAt = tree === null ? -1 : tree.body.search(/\[workspaceDrag,\s*setWorkspaceDrag\]/)
		const memoIn = tree === null ? -1 : memoAt - tree.start
		check('the memo reads two names its own component declared first',
			tree !== null && nestAt > 0 && nestAt < memoIn && dragAt > 0 && dragAt < memoIn,
			`${tree === null ? 'no enclosing function' : tree.name.split('(')[0]}: nest ${nestAt} / drag ${dragAt} < memo ${memoIn}`)
		// The three sorts read the status board, and the patch declares it in the
		// component that owns them. A call site in any other component would compile
		// and throw on its first render, which is the one thing a patch of a bundle
		// this size can get wrong without the suite above noticing.
		const sortSites = [...patched.matchAll(/orderForMode\(/g)]
			.map((match) => match.index)
			.filter((at) => !/function\s*$/.test(patched.slice(Math.max(0, at - 20), at)))
		const scoped = sortSites.map((at) => ({ at, body: enclosingFunction(patched, at) }))
		check('each sort call site stands in the component that declares the status board',
			scoped.length === 3 && scoped.every((one) => one.body !== null && one.body.body.includes('useSessionStatus')),
			scoped.map((one) => `${one.body === null ? '?' : one.body.name.split('(')[0]}@${one.at}`).join(' '))
		const groupAnchor = anchor('group order')
		check('a group is keyed by Workspace id, the ungrouped bucket by the empty key',
			tokens.includes('buildGroup(workspace.workspaceId,workspace.workspaceId,workspace.path')
				&& tokens.includes('buildGroup("",void0,void0,void0,"",orderedUngrouped('),
			'the lift reads membership by that key')
		check('the group memo anchor names one call site', source.split(groupAnchor.find).length - 1 === groupAnchor.count)
		let movedGroup = false
		try { patchWorkspaceClient(source.replace(groupAnchor.find, groupAnchor.find.replace('deriveGroups(', 'deriveGroupsMoved('))) } catch { movedGroup = true }
		check('a moved group memo is refused instead of guessed', movedGroup)
		const dragAnchor = anchor('group lift drag state')
		let renamedDrag = false
		try {
			patchWorkspaceClient(source.replace(dragAnchor.find, dragAnchor.find.replace('workspaceDrag', 'workspaceDragMoved')))
		} catch {
			renamedDrag = true
		}
		check('a build that renamed the drag state is refused', renamedDrag)
	}

	// ── the store's first read after the default moved ────────────────────
	/** The `init: () => { … }` the patch inserts, brace-matched out of the bundle. */
	const initArrow = (() => {
		const head = /init:\s*\(\)\s*=>\s*\{/.exec(patched === '' ? '' : patched)
		if (head === null) return null
		const open = patched.indexOf('{', head.index)
		let depth = 0
		for (let index = open; index < patched.length; index += 1) {
			if (patched[index] === '{') depth += 1
			else if (patched[index] === '}') {
				depth -= 1
				if (depth === 0) return `() => ${patched.slice(open, index + 1)}`
			}
		}
		return null
	})()
	if (initArrow === null) {
		check('the store init can be read out of the patch', false)
	} else {
		const init = new Function('localStorage', `return (${initArrow})`)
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

	// A page can name the workspace revision the Host published a moment ago
	// while the graph has already moved. The client retries the failed batch at
	// the row's solo URL, so that URL has to answer even when its revision is no
	// longer in the registry's composition.
	const staleRecord = { entry: { id: WORKSPACE_CLIENT, rev: 'stale', url: 'plugins/??stale', inject: [], external: [] }, bundle: Buffer.from(source, 'utf8') }
	const notFound = async () => ({ status: 404 })
	const staleModules = {
		table: new Map([[WORKSPACE_CLIENT, staleRecord]]),
		composed: { rev: 'before' },
		compose() { return { rev: 'after' } },
		notifyGraphChanged() {},
		bundleResource: notFound,
	}
	const stopStale = watchWorkspaceOrder(staleModules, { warn() {} })
	const staleUrl = `/plugins/??${WORKSPACE_CLIENT}/client.js&rev=b8f03fd5901e`
	const staleResponse = await staleModules.bundleResource('GET', staleUrl)
	check('a stale workspace revision still serves the patched bundle',
		staleResponse.status === 200 && staleResponse.body.toString('utf8').includes(MARKER),
		String(staleResponse.status))
	const staleHead = await staleModules.bundleResource('HEAD', staleUrl)
	check('the stale-revision fallback leaves HEAD bodyless', staleHead.status === 200 && staleHead.body === undefined)
	const otherResponse = await staleModules.bundleResource('GET', '/plugins/??@deepseek-ai/dsh-client-ui-chat/client.js&rev=b8f03fd5901e')
	check('the stale-revision fallback is scoped to the workspace package', otherResponse.status === 404)
	stopStale()
	check('the disposer restores the registry bundle reader', staleModules.bundleResource === notFound)
}

// ── report ─────────────────────────────────────────────────────────────────

for (const line of lines) console.log(line)
if (failures.length > 0) {
	console.error(`\n${failures.length} failure(s)`)
	process.exitCode = 1
} else {
	console.log(`\n${lines.length} check(s), no failures`)
}
