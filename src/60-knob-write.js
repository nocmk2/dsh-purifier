		/* ------------------------------------------------------ the knob write path */

		/**
		 * One projected knob, clamped to the range its form enforces. A value that
		 * is not a number at all is a different case and is refused outright: the
		 * form could not use it, so the knob keeps what it had.
		 * @param key - knob name.
		 * @param raw - the value the settings projection carries.
		 * @returns the accepted value, or null when there is nothing to accept.
		 */
		function clampKnob(key, raw) {
			if (typeof raw !== 'number' || !Number.isFinite(raw)) return null
			const [min, max] = BOUNDS[key]
			return Math.min(max, Math.max(min, raw))
		}

		/**
		 * Everything that repaints when a knob moves: the stylesheet's rewrite and
		 * the vim layer's flags, each registered by its own `watchTuning`, plus the
		 * configuration form's own re-render. A local edit calls them directly, so
		 * the shell follows a slider in the same frame; the projection's echo,
		 * which can only confirm what was written, arrives afterwards and moves
		 * nothing.
		 */
		const LIVE = new Set()

		/**
		 * What a local edit applied and the projection has not echoed yet. It
		 * exists so a projection still holding the previous value cannot pull a
		 * knob back under the pointer mid-drag: the host is one round trip behind,
		 * not authoritative about a value it has not been told yet.
		 */
		const PENDING = new Map()

		/** How long an edit waits for company before it is written out. */
		const WRITE_DEBOUNCE = 300

		/** This namespace's settings controller, once the provider serves it. */
		let controller = null
		/** The queued write's timer; 0 when none is waiting. */
		let flushTimer = 0
		/**
		 * What the form's status line says: `idle` before anything moved, `saving`
		 * while a write is out, then the host's answer. `refused` is the one state
		 * the Save button exists for — the edit is live either way, it is only not
		 * persisted.
		 */
		let writeState = 'idle'
		/** The form's re-render: the write state is module-level, the status line is not. */
		const writeWatchers = new Set()

		/**
		 * @param next - the new write state.
		 */
		function setWriteState(next) {
			if (writeState === next) return
			writeState = next
			for (const notify of [...writeWatchers]) notify()
		}

		/** Tell every live consumer that the knob table moved. */
		function announce() {
			for (const notify of [...LIVE]) notify()
		}

		/**
		 * The ops the host does not hold yet, in the form's row order. A knob the
		 * projection already carries is dropped from the queue rather than written
		 * again: the echo arrived, so there is nothing left to persist.
		 * @param snapshot - the namespace's form snapshot.
		 * @returns the ordered ops, empty when the host is already current.
		 */
		function pendingPlan(snapshot) {
			const ops = []
			const value = snapshot?.value
			for (const { key } of FORM_FIELDS) {
				const held = PENDING.get(key)
				if (held === undefined) continue
				const served = value === null || typeof value !== 'object' ? null : clampKnob(key, value[key])
				if (served === held) { PENDING.delete(key); continue }
				ops.push({ op: 'set', path: [key], value: held })
			}
			return ops
		}

		/**
		 * Write what the edits left behind, now rather than when the debounce runs
		 * out. The revision is read here, not carried in from a render: a drag
		 * writes more than once, and each write has to fence against what the host
		 * holds at that moment.
		 */
		function flushNow() {
			if (flushTimer !== 0) { window.clearTimeout(flushTimer); flushTimer = 0 }
			const scope = controller
			if (scope === null || typeof scope?.mutate !== 'function') return
			const snapshot = scope.getSnapshot()
			if (snapshot?.writable !== true) return
			const ops = pendingPlan(snapshot)
			if (ops.length === 0) { setWriteState('idle'); return }
			setWriteState('saving')
			scope.mutate(ops, snapshot.revision).then((accepted) => {
				setWriteState(accepted ? 'saved' : 'refused')
			}, () => setWriteState('refused'))
		}

		/** Queue the write an edit asks for, collapsing a run of them into one. */
		function queueFlush() {
			if (controller === null) return
			setWriteState('idle')
			if (flushTimer !== 0) window.clearTimeout(flushTimer)
			flushTimer = window.setTimeout(() => { flushTimer = 0; flushNow() }, WRITE_DEBOUNCE)
		}

		/**
		 * Move one knob now, locally, and queue the write that persists it. The
		 * value takes the same clamp the projection's reader applies, so a slider
		 * and a hand-written patch can never disagree about a bound.
		 * @param key - knob name.
		 * @param raw - the value to apply.
		 */
		function applyKnob(key, raw) {
			const next = clampKnob(key, raw)
			if (next === null) return
			PENDING.set(key, next)
			if (TUNING[key] !== next) {
				TUNING[key] = next
				announce()
			}
			queueFlush()
		}

		/**
		 * Follow the knobs the host half declares. The settings service projects
		 * every plugin's volatile config to the browser; a bundle installed without
		 * a settings provider simply keeps the declared defaults.
		 *
		 * The provider is a peer client plugin, not an ancestor, and it can still be
		 * mounting while this bundle applies — on this shell it is. `inject` is what
		 * bridges that: the watch starts when the service appears, whenever that is,
		 * instead of reading a service this plugin would never see.
		 *
		 * The reader doubles as a live consumer: a local edit announces itself
		 * through this same callback, and a projection that is behind the write in
		 * flight is ignored rather than allowed to undo it.
		 * @param ctx - client root context.
		 * @param onChange - called after an accepted change.
		 */
		function watchTuning(ctx, onChange) {
			ctx.inject(['configForms'], (scoped) => {
				const scope = scoped.get('configForms')?.get(NAMESPACE)
				if (scope === undefined) return
				/**
				 * What this reader last accepted. Each reader keeps its own, because
				 * the table is shared: comparing against the live values would let the
				 * first reader's write-back starve every later one, which is exactly
				 * what the stylesheet did to the vim layer's own watch.
				 */
				let seen = { ...TUNING }
				const read = () => {
					const value = scope.getSnapshot().value
					if (value === null || typeof value !== 'object') return
					let changed = false
					for (const key of Object.keys(TUNING)) {
						const next = clampKnob(key, value[key])
						if (next === null) continue
						const held = PENDING.get(key)
						if (held !== undefined) {
							// Behind this edit, or echoing it. Behind: the local value
							// stands, because the pointer is still on it. Echoing: the
							// queue entry is done and the two now agree.
							if (next !== held) continue
							PENDING.delete(key)
						}
						if (next === seen[key]) continue
						seen[key] = next
						TUNING[key] = next
						changed = true
					}
					if (changed) onChange()
				}
				scoped.effect(() => {
					LIVE.add(onChange)
					read()
					const stop = scope.subscribe(read)
					return () => { stop(); LIVE.delete(onChange) }
				}, 'purifier: tuning watch')
			})
		}

		/* --------------------------------------------------- the stylesheet's tag */

		/** Identity of this bundle's one style tag, in the shell's tag convention. */
		const STYLE_KEY = 'dsh-purifier/purifier.css'

		/**
		 * Install the stylesheet, reusing a tag a previous materialization left
		 * behind (HMR remounts the same row). The glow's two durations are written
		 * into the text, so a knob change rewrites this tag rather than reloading
		 * the plugin.
		 * @param ctx - client root context.
		 * @returns disposer removing the tag this call created.
		 */
		function installStylesheet(ctx) {
			if (typeof document === 'undefined') return () => {}
			const selector = 'style[data-plugin-css=' + JSON.stringify(STYLE_KEY) + ']'
			const existing = document.querySelector(selector)
			const tag = existing ?? document.createElement('style')
			if (existing === null) {
				tag.dataset.plugin = 'dsh-purifier'
				tag.dataset.pluginCss = STYLE_KEY
				document.head.appendChild(tag)
			}
			const write = () => { tag.textContent = stylesheet() }
			write()
			watchTuning(ctx, write)
			return () => {
				if (existing === null) tag.remove()
			}
		}

		/** Required service: the UI slot registry. */
		const inject = ['slots']

