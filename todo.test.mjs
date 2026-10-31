/**
 * Purifier todo guard — the host half, driven without an agent.
 *
 * The guard listens on `agent/turn-stopping`, the last moment before a turn
 * closes, and steers once when the `todos` projection still holds an open item.
 * It never writes the list itself: marking an item completed on the model's
 * behalf would turn a status display into a claim the work may not support.
 *
 * What is worth pinning without a live loop is the decision: the projection read,
 * the one-nudge-per-turn limit, the two ways out named in the message, the
 * completed and absent cases, an aborted turn, and the disposer that takes the
 * listener back out.
 *
 * Usage:
 *   node todo.test.mjs
 */

import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
import { createChecks } from './test/support/check.mjs'
const { check, lines, failures } = createChecks()

/** One todo item, in the shape the projection carries. */
const item = (content, status) => ({ content, status })

/**
 * Mount the row the way the Loader does, with only the services this feature
 * reads supplied. The other injections still run — the plugin mounts its routes,
 * prompt section and yolo listener in a real composition — so their scoped
 * halves are stubbed rather than omitted.
 * @param options - the projection's items, or a snapshot that throws.
 * @returns the agent, the steers it received, the log, and how to fire or drop the listener.
 */
function mount({ todos = null, throws = false, missing = false } = {}) {
	const steered = []
	const logged = []
	const projections = []
	let listener = null
	let onOptions = null
	const agent = {
		session: { id: 'session-guard' },
		steer(input) { steered.push(input) },
	}
	const base = {
		effect(callback) { return callback() },
		webServer: { register: () => () => {} },
		connection: { requestRejection: () => undefined },
		systemPrompt: { section: () => () => {} },
		logger: { warn: (line) => logged.push(line) },
	}
	const todo = {
		effect(callback) {
			const dispose = callback()
			return typeof dispose === 'function' ? dispose : undefined
		},
		logger: base.logger,
	}
	if (!missing) {
		todo.sessionProjections = {
			snapshot(session) {
				projections.push(session)
				if (throws) throw new Error('projection unavailable')
				return { values: { todos } }
			},
		}
	}
	const ctx = {
		inject: (deps, callback) => {
			callback(deps.includes('sessionProjections') ? todo : base)
			return () => {}
		},
		// The guard is a root listener: registered once, and removed by the
		// effect's own disposer when the row unmounts.
		on: (event, handler, options) => {
			if (event !== 'agent/turn-stopping') return () => {}
			listener = handler
			onOptions = options
			return () => { if (listener === handler) listener = null }
		},
		logger: base.logger,
	}
	apply(ctx, {})
	return {
		agent,
		steered,
		logged,
		projections,
		hasListener: () => listener !== null,
		onOptions: () => onOptions,
		fire: (payload = {}) => {
			if (listener === null) return false
			listener({ agent, turn: 1, signal: new AbortController().signal, ...payload })
			return true
		},
		drop: () => { listener = null },
	}
}

const { apply } = await import(pathToFileURL(path.join(here, 'lib/index.js')).href)

/* ---------------------------------------------------------- the open list */

{
	const api = mount({
		todos: [
			item('Redesign the rail directory', 'in_progress'),
			item('Update the stylesheet', 'pending'),
			item('Run the checks', 'completed'),
		],
	})
	check('the row installs the turn-stopping guard at the profile root, over every agent',
		api.hasListener() === true && api.onOptions()?.global === true, JSON.stringify(api.onOptions()))
	const fired = api.fire({ turn: 7 })
	const first = api.steered[0]
	const text = first?.content?.[0]?.text ?? ''
	check('a turn about to close with an open todo list is steered once',
		fired === true && api.steered.length === 1, `${api.steered.length} steer(s)`)
	check('the reminder names the open items and both ways out',
		text.includes('2 open items')
			&& text.includes('in_progress: Redesign the rail directory')
			&& text.includes('pending: Update the stylesheet')
			&& text.includes('call todo_write with the complete list')
			&& text.includes('intentionally left open')
			&& text.includes('Do not mark an item completed unless it is actually done'),
		JSON.stringify(text))
	check('the completed item is not named as open', text.includes('Run the checks') === false, JSON.stringify(text))
	check('the steer carries a source of its own, so the log can tell it from the reader',
		first?.source?.kind === 'dsh-purifier/todo-guard', JSON.stringify(first?.source))
	check('the projection is read for the agent whose turn is stopping',
		api.projections[0]?.id === 'session-guard', String(api.projections[0]?.id))
	check('a second stop in the same turn does not steer again',
		api.fire({ turn: 7 }) === true && api.steered.length === 1, `${api.steered.length} steer(s)`)
	check('the next turn is a new opportunity to close the list',
		api.fire({ turn: 8 }) === true && api.steered.length === 2, `${api.steered.length} steer(s)`)
	api.drop()
	check('dropping the guard takes the listener back out', api.hasListener() === false)
}

/* -------------------------------------------------------- the closed list */

{
	const api = mount({
		todos: [
			item('Redesign the rail directory', 'completed'),
			item('Update the stylesheet', 'completed'),
			item('Run the checks', 'completed'),
		],
	})
	api.fire({ turn: 2 })
	check('a list with every item completed is left to close',
		api.steered.length === 0, `${api.steered.length} steer(s)`)
}

{
	const api = mount({ todos: null })
	api.fire({ turn: 2 })
	check('a session that never wrote a todo list is left to close',
		api.steered.length === 0, `${api.steered.length} steer(s)`)
}

{
	const api = mount({ todos: [] })
	api.fire({ turn: 2 })
	check('an empty todo list is left to close', api.steered.length === 0, `${api.steered.length} steer(s)`)
}

/* ------------------------------------------------------------- the edges */

{
	const api = mount({ todos: [item('Finish the guard', 'in_progress')] })
	api.fire({ turn: 3, signal: { aborted: true } })
	check('an aborted turn is not steered into another step', api.steered.length === 0, `${api.steered.length} steer(s)`)
}

{
	const api = mount({ todos: [item('Finish the guard', 'in_progress')] })
	api.fire({ turn: undefined })
	check('a stop that names no turn is not guessed at', api.steered.length === 0, `${api.steered.length} steer(s)`)
}

{
	const api = mount({ todos: [item('Finish the guard', 'in_progress')], throws: true })
	let threw = false
	try {
		api.fire({ turn: 4 })
	} catch {
		threw = true
	}
	check('a projection that cannot answer is a quiet no rather than a thrown turn',
		threw === false && api.steered.length === 0, `threw ${threw}, ${api.steered.length} steer(s)`)
}

{
	const api = mount({ missing: true })
	api.fire({ turn: 5 })
	check('a composition without the projection registry mounts without the guard and stays quiet',
		api.hasListener() === false && api.steered.length === 0,
		`listener ${api.hasListener()}, ${api.steered.length} steer(s)`)
}

{
	const api = mount({
		todos: [
			item('One', 'pending'), item('Two', 'pending'), item('Three', 'pending'),
			item('Four', 'pending'), item('Five', 'pending'), item('Six', 'pending'),
			item('Seven', 'pending'), item('Eight', 'pending'),
		],
	})
	api.fire({ turn: 6 })
	const text = api.steered[0]?.content?.[0]?.text ?? ''
	check('a long list names six and counts the rest rather than pasting the whole plan',
		text.includes('8 open items') && text.includes('- pending: Six')
			&& text.includes('… and 2 more') && text.includes('- pending: Seven') === false,
		JSON.stringify(text))
}

{
	const api = mount({ todos: [item(`${'x'.repeat(200)}\nand a second line`, 'pending')] })
	api.fire({ turn: 10 })
	const text = api.steered[0]?.content?.[0]?.text ?? ''
	check('one pathological item is collapsed and capped rather than pasted whole',
		text.includes('…') && text.includes('and a second line') === false
			&& text.split('\n').filter(line => line.startsWith('- pending:')).length === 1,
		JSON.stringify(text))
}

{
	const api = mount({ todos: [item('Finish the guard', 'in_progress')] })
	const original = api.agent.steer
	api.agent.steer = () => { throw new Error('agent closed') }
	api.fire({ turn: 9 })
	api.agent.steer = original
	check('a steer that cannot be delivered is logged rather than thrown at the loop',
		api.logged.some(line => line.includes('todo guard could not steer')),
		JSON.stringify(api.logged))
}

console.log(lines.join('\n'))
console.log(`\n${lines.length - failures.length} of ${lines.length} todo-guard checks passed`)
if (failures.length > 0) {
	console.error(failures.map(label => `  ${label}`).join('\n'))
	process.exit(1)
}
