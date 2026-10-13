		/* ------------------------------------------------------------- the form */

		/** The form's root class; its rules and its elements share the prefix. */
		const CONFIG_CLASS = 'dsh-purifier-config'
		/** What the form's status line says, one string per outcome. */
		const SAVING = 'Saving…'
		const SAVED = 'Saved to the profile patch'
		const REFUSED = 'The host refused the write'
		const WAITING = 'Waiting for the host configuration…'
		const READ_ONLY = 'This configuration is read-only here'

		/**
		 * One knob as the host serves it: the projected value when that is a
		 * usable number, the declared default otherwise. A field the projection
		 * dropped — or a page with no settings provider at all — still has to show
		 * something, and the default is what the browser half is drawing with.
		 *
		 * An edit in flight outranks both: the projection is a round trip behind a
		 * slider, and the value under the pointer is the one the user means.
		 * @param state - the namespace's form snapshot.
		 * @param key - knob name.
		 * @returns the value the form shows for that knob.
		 */
		function servedKnob(state, key) {
			const held = PENDING.get(key)
			if (held !== undefined) return held
			const value = state?.value
			if (value === null || typeof value !== 'object') return DEFAULTS[key]
			return clampKnob(key, value[key]) ?? DEFAULTS[key]
		}

		/**
		 * What one input shows: the draft while the user has one, the served value
		 * otherwise, always as the string a number input round-trips.
		 * @param draft - the raw draft, or null while the form follows the host.
		 * @param state - the namespace's form snapshot.
		 * @param key - knob name.
		 * @returns the input's value.
		 */
		function shownKnob(draft, state, key) {
			const raw = draft?.[key]
			return typeof raw === 'string' ? raw : String(servedKnob(state, key))
		}

		/**
		 * What one slider sits on: a number, never the half-typed string a box can
		 * hold. `4.` and an emptied field both leave the slider where the table is.
		 * @param draft - the raw draft, or null while the form follows the host.
		 * @param state - the namespace's form snapshot.
		 * @param key - knob name.
		 * @returns the value the range input shows.
		 */
		function sliderKnob(draft, state, key) {
			const raw = draft?.[key]
			if (typeof raw === 'string' && raw.trim() !== '') {
				const typed = clampKnob(key, Number(raw))
				if (typed !== null) return typed
			}
			return servedKnob(state, key)
		}

		/**
		 * Where a value sits in its own range, as the percentage the filled part of
		 * the slider's track is painted from.
		 * @param key - knob name.
		 * @param value - the value the slider is showing.
		 * @returns the percentage, from 0 to 100.
		 */
		function fillPercent(key, value) {
			const [min, max] = BOUNDS[key]
			return max === min ? 0 : ((value - min) / (max - min)) * 100
		}

		/** Every declared default, applied live: one move of nine knobs, one write. */
		function applyDefaults() {
			for (const { key } of KNOBS) applyKnob(key, DEFAULTS[key])
		}

		/**
		 * What one field says on hover: the host half's sentence for the knob, and
		 * the range it takes unless that range is only off and on, where the label
		 * already says so. The form has room above a control for a label, not for
		 * the sentence a knob like `0.7t` or `gg` needs to explain itself.
		 * @param key - knob name.
		 * @returns the title the field carries.
		 */
		function fieldHint(key) {
			const [min, max] = BOUNDS[key]
			const text = HINTS[key] ?? ''
			return min === 0 && max === 1 ? text : `${text} (${min}–${max})`
		}

		/**
		 * The namespace's live form snapshot. The row's own page re-renders with
		 * the settings mirror and hands a fresh snapshot down, but the bundle's
		 * page mounts its occupant once and keeps it: the form subscribes to the
		 * controller rather than trusting the props it happened to be rendered
		 * with, and a write folds back into both call sites the same way.
		 * @param scope - the settings service's controller for this namespace.
		 * @returns the current snapshot.
		 */
		function useConfigState(scope) {
			const [state, setState] = useState(() => scope?.getSnapshot())
			useEffect(() => scope?.subscribe(() => setState(scope.getSnapshot())), [scope])
			return state
		}

		/**
		 * The bundle's configuration, as the Plugins page renders it: a slider and a
		 * box per knob, both live. Moving either one applies the value to the
		 * browser half's own table at once — the stylesheet, the orb and the gaze
		 * follow in the same frame — while the write that persists it follows on a
		 * short debounce, so a drag is one entry in the profile patch rather than
		 * sixty. Save is what writes without waiting, and what retries a write the
		 * host refused.
		 * @param props - the slot's owner props, plus the injected namespace scope.
		 * @returns the form, or null where the page asks only for a summary line.
		 */
		function PurifierConfig(props) {
			const scope = props.scope
			const state = useConfigState(scope)
			const [draft, setDraft] = useState(null)
			const [, bump] = useState(0)
			// One notifier, two registrations: `LIVE` is what repaints the shell when
			// a knob moves, and the write state is module-level, so the status line
			// needs a render of its own when a write goes out or comes back.
			useEffect(() => {
				const notify = () => bump((count) => count + 1)
				LIVE.add(notify)
				writeWatchers.add(notify)
				return () => { LIVE.delete(notify); writeWatchers.delete(notify) }
			}, [scope])
			// The occupant keeps the description the shell reads from the bundle:
			// the row's summary cell stays empty rather than replacing it.
			if (props.view === 'summary' || scope === undefined) return null
			const ready = state.status === 'ready' || state.status === 'loading'
			const writable = ready && state.writable === true
			// What Save would write. Building it here is also what retires a queue
			// entry the projection has since caught up with.
			const queued = writable ? pendingPlan(state) : []
			const status = !ready ? WAITING : !writable ? READ_ONLY
				: writeState === 'saving' ? SAVING
					: writeState === 'saved' ? SAVED
						: writeState === 'refused' ? REFUSED : ''
			/**
			 * One edit, from either control. The draft keeps the text the user is
			 * typing, the table takes the number it means — applied now, not on a
			 * Save — and the write that persists it waits for the drag to stop. An
			 * emptied box asks for no write at all: empty is not zero.
			 */
			const edit = (key, raw) => {
				setDraft((current) => ({ ...(current ?? {}), [key]: raw }))
				if (String(raw).trim() === '') return
				applyKnob(key, Number(raw))
			}
			/** A control that has let go: its text snaps to the value it applied. */
			const release = (key) => {
				setDraft((current) => {
					if (current === null || current[key] === undefined) return current
					const next = { ...current }
					delete next[key]
					return Object.keys(next).length === 0 ? null : next
				})
				flushNow()
			}
			return jsxs('div', {
				className: CONFIG_CLASS,
				'data-plugin-config': NAMESPACE,
				children: [
					jsx('div', {
						className: `${CONFIG_CLASS}-grid`,
						children: KNOBS.map(({ key, label, step }) => {
							const shown = shownKnob(draft, state, key)
							const live = sliderKnob(draft, state, key)
							const [min, max] = BOUNDS[key]
							return jsxs('label', {
								className: `${CONFIG_CLASS}-field`,
								// The whole field answers the pointer: the label, the
								// handle and the box all sit inside it.
								title: fieldHint(key),
								children: [
									jsx('span', { className: `${CONFIG_CLASS}-label`, children: label }),
									jsxs('span', {
										className: `${CONFIG_CLASS}-row`,
										children: [
											jsx('input', {
												className: `${CONFIG_CLASS}-range`,
												type: 'range',
												min,
												max,
												step,
												value: live,
												disabled: !writable,
												style: { '--dsh-purifier-fill': `${r2(fillPercent(key, live))}%` },
												onChange: (event) => edit(key, event.target.value),
												onPointerUp: () => release(key),
												onKeyUp: () => release(key),
											}),
											jsx('input', {
												className: `${CONFIG_CLASS}-input`,
												type: 'number',
												min,
												max,
												step,
												value: shown,
												disabled: !writable,
												onChange: (event) => edit(key, event.target.value),
												onBlur: () => release(key),
											}),
										],
									}),
								],
							}, key)
						}),
					}),
					jsxs('div', {
						className: `${CONFIG_CLASS}-actions`,
						children: [
							jsx('button', {
								className: `${CONFIG_CLASS}-action ${CONFIG_CLASS}-save`,
								type: 'button',
								disabled: !writable || writeState === 'saving' || queued.length === 0,
								onClick: () => flushNow(),
								children: 'Save',
							}),
							jsx('button', {
								className: `${CONFIG_CLASS}-action`,
								type: 'button',
								disabled: !writable,
								onClick: () => {
									setDraft(null)
									applyDefaults()
								},
								children: 'Use defaults',
							}),
							jsx('span', {
								className: `${CONFIG_CLASS}-note`,
								role: 'status',
								children: status,
							}),
						],
					}),
				],
			})
		}

		/**
		 * Contribute the bundle's configuration to the Plugins page: the bundle's
		 * own page gets the form between its description and its rows, and the
		 * loader row gets a page of its own behind the configure control. Both wait
		 * for the host to serve the namespace, so a deployment that never composed
		 * this row — or one without a settings provider — shows no trace of either.
		 * @param ctx - client root context.
		 */
		function installConfigPage(ctx) {
			ctx.inject(['configForms'], (scoped) => {
				const forms = scoped.get('configForms')
				scoped.effect(() => forms.whileServed([NAMESPACE], () => {
					const scope = forms.get(NAMESPACE)
					// The write path's handle on the namespace: an edit writes through
					// the same controller the form reads its snapshot from.
					controller = scope
					const bound = () => ({ scope })
					const stopBundle = scoped.slots.inject('plugins.bundle.config', () => scoped.slots.register(
						{ name: 'plugins.bundle.config', key: BUNDLE_KEY, inject: bound },
						PurifierConfig,
					))
					const stopRow = scoped.slots.inject('plugins.row.config', () => scoped.slots.register(
						{ name: 'plugins.row.config', key: ROW_KEY, inject: bound },
						PurifierConfig,
					))
					return () => {
						if (controller === scope) controller = null
						stopBundle()
						stopRow()
					}
				}), 'purifier: config page')
			})
		}

		/**
		 * The form owns no effect of its own: it waits for the settings provider
		 * through `ctx.inject`, which is why it registers as a setup rather than as
		 * an effect like the sheet and the layer.
		 */
		feature({ id: 'config-form', setup: installConfigPage })


