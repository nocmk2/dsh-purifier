/**
 * The board: what each session's plan looks like right now, for a reader.
 *
 * The engine runs inside a preset's isolated group and answers the model; the
 * page asks the bundle's own host row, which lives in the host realm and has no
 * handle on any preset's engine. Both rows are this package, in one process, so
 * the board is the one place they meet: the engine writes a snapshot of a plan
 * every time its state moves, and the host row's route reads it back.
 *
 * It is keyed on `globalThis` rather than held by a module, on purpose. The
 * Loader may evaluate this package's modules more than once — a preset's row and
 * the host's row are two mounts, and a reload is another — and a module-level
 * map would be one board per evaluation, with the engine writing to one and the
 * route reading another. A registered symbol is one name across all of them.
 *
 * What is published is plain data and nothing a page should not see: the
 * objective, the nodes with their states and one-line summaries, the counts and
 * the verdict — the same projection `core_status` hands the model. Evidence and
 * prompts stay in the engine.
 */

/** The board's one name, shared by every evaluation of this package. */
const BOARD = Symbol.for('dsh-purifier.core.board')

/**
 * How many sessions' plans the board keeps. A plan is kept after its run so a
 * reader can come back to it, and a long-lived host would otherwise keep every
 * plan it ever ran; the oldest goes first.
 */
export const BOARD_LIMIT = 64

/**
 * The phase a plan is in, as the board names it: declared and not run yet, a
 * batch of workers out, the verifier out, or everything settled.
 */
export const PHASE = Object.freeze({
	planned: 'planned',
	running: 'running',
	verifying: 'verifying',
	settled: 'settled',
})

/**
 * The board itself, created on first use.
 * @returns the session-to-snapshot map.
 */
function board() {
	globalThis[BOARD] ??= new Map()
	return globalThis[BOARD]
}

/**
 * Publish one session's plan as it stands.
 * @param owner - the session the plan belongs to.
 * @param plan - the engine's description of the plan (`describe(record).plan`).
 * @param phase - one of {@link PHASE}.
 */
export function publish(owner, plan, phase) {
	if (typeof owner !== 'string' || owner === '' || plan === null || plan === undefined) return
	const map = board()
	// Re-inserting moves the session to the newest end, so eviction takes the
	// plan nobody has touched for longest rather than the first one declared.
	map.delete(owner)
	map.set(owner, { ...plan, phase, updatedAt: Date.now() })
	while (map.size > BOARD_LIMIT) {
		const oldest = map.keys().next()
		if (oldest.done === true) break
		map.delete(oldest.value)
	}
}

/**
 * One session's plan, as last published.
 * @param owner - the session.
 * @returns the snapshot, or null when the session has published none.
 */
export function read(owner) {
	return board().get(owner) ?? null
}

/**
 * Forget one session's plan.
 * @param owner - the session.
 */
export function forget(owner) {
	board().delete(owner)
}
