		/* ------------------------------------------------------------- the form */

		/** The form's root class; its rules and its elements share the prefix. */
		const CONFIG_CLASS = 'dsh-purifier-config'

		/**
		 * The language the form is drawn in. The shell's locale service is a peer
		 * that can mount after this bundle, and a deployment may have none at all,
		 * so the form starts in English and follows the service when it arrives —
		 * the same road the mode copy next door takes.
		 */
		let FORM_LANGUAGE = 'en'

		/** The mounted forms, each a re-render waiting for the language to move. */
		const FORM_WATCHERS = new Set()

		/**
		 * One group's or one field's copy in the reader's language, falling back to
		 * English: a translation that has not caught up with a new knob shows the
		 * English sentence rather than an empty one.
		 * @param entry - an object carrying one sub-object per language.
		 * @param language - the language the form is being drawn in.
		 * @returns the entry's copy for that language.
		 */
		function pick(entry, language) {
			return entry[language] ?? entry.en
		}

		/**
		 * Follow the shell's reading language, and re-render every mounted form
		 * when it changes. A page with no locale service keeps English, which is
		 * what the copy tables fall back to anyway.
		 * @param ctx - client root context.
		 */
		function installFormLanguage(ctx) {
			ctx.inject(['locale'], (scoped) => {
				const store = scoped.get('locale')
				if (store == null) return
				const read = () => {
					const next = store.getSnapshot?.().active === 'zh' ? 'zh' : 'en'
					if (next === FORM_LANGUAGE) return
					FORM_LANGUAGE = next
					for (const notify of [...FORM_WATCHERS]) notify()
				}
				read()
				return store.subscribe?.(read)
			})
		}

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

		/** Every declared default, applied live: one move of every knob, one write. */
		function applyDefaults() {
			for (const { key } of FORM_FIELDS) applyKnob(key, DEFAULTS[key])
		}

		/**
		 * What one field says on hover: the host half's sentence for the knob, and
		 * the range it takes unless that range is only off and on, where the label
		 * and the switch already say so. The visible hint under the control is this
		 * bundle's own sentence; this is the host's, kept in the host's words.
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
		 * The language the form is drawn in, re-read whenever the shell's locale
		 * moves. It is a module-level cell rather than a prop because the locale
		 * service is watched by a feature of its own, which is what a deployment
		 * without one still needs.
		 * @returns the current language.
		 */
		function useFormLanguage() {
			const [language, setLanguage] = useState(FORM_LANGUAGE)
			useEffect(() => {
				const notify = () => setLanguage(FORM_LANGUAGE)
				FORM_WATCHERS.add(notify)
				notify()
				return () => { FORM_WATCHERS.delete(notify) }
			}, [])
			return language
		}

		/**
		 * One field's head: what the knob is called, what its value is counted in,
		 * and — once the value has left the value this bundle ships — the mark that
		 * says so and the control that puts it back. The reset is the whole point
		 * of the mark: a form of twenty-one knobs is one where "which of these did
		 * I move?" is a question worth answering without a reload.
		 * @param spec - the field's row in `FORM_FIELDS`.
		 * @param copy - the field's copy in the reader's language.
		 * @param id - the id of the control the label belongs to.
		 * @param view - the live form state and the callbacks one edit goes through.
		 * @returns the head element.
		 */
		function fieldHead(spec, copy, id, view) {
			const changed = view.value(spec.key) !== DEFAULTS[spec.key]
			return jsxs('div', {
				className: `${CONFIG_CLASS}-head`,
				children: [
					jsx('label', {
						id: `${id}-label`,
						className: `${CONFIG_CLASS}-label`,
						htmlFor: spec.control === 'segments' ? undefined : id,
						children: copy.label,
					}),
					copy.unit === '' ? null : jsx('span', { className: `${CONFIG_CLASS}-unit`, children: copy.unit }),
					jsxs('span', {
						className: `${CONFIG_CLASS}-marks`,
						children: [
							changed ? jsx('span', { className: `${CONFIG_CLASS}-changed`, children: view.strings.changed }) : null,
							changed
								? jsx('button', {
									type: 'button',
									className: `${CONFIG_CLASS}-reset`,
									disabled: !view.writable,
									title: view.strings.resetTitle(String(DEFAULTS[spec.key])),
									onClick: () => view.onReset(spec.key),
									children: view.strings.reset,
								})
								: null,
						],
					}, 'marks'),
				],
			}, 'head')
		}

		/**
		 * The two controls of one numeric knob: the slider that feels the value and
		 * the box that types it. They share a field, not a value — the box keeps
		 * the text being typed while the slider keeps the number it means.
		 * @param spec - the field's row in `FORM_FIELDS`.
		 * @param id - the field's id prefix.
		 * @param view - the live form state and the callbacks one edit goes through.
		 * @returns the control row.
		 */
		function sliderControl(spec, id, view) {
			const { key } = spec
			const [min, max] = BOUNDS[key]
			const shown = shownKnob(view.draft, view.state, key)
			const live = sliderKnob(view.draft, view.state, key)
			return jsxs('div', {
				className: `${CONFIG_CLASS}-control`,
				children: [
					jsx('input', {
						id,
						className: `${CONFIG_CLASS}-range`,
						type: 'range',
						min,
						max,
						step: spec.step,
						value: live,
						disabled: !view.writable,
						'aria-describedby': `${id}-hint`,
						style: { '--dsh-purifier-fill': `${r2(fillPercent(key, live))}%` },
						onChange: (event) => view.onEdit(key, event.target.value),
						onPointerUp: () => view.onRelease(key),
						onKeyUp: () => view.onRelease(key),
					}),
					jsxs('span', {
						className: `${CONFIG_CLASS}-box`,
						children: [
							jsx('input', {
								// A text box rather than a number box, and a decimal keypad
								// rather than a keyboard: the caret this bundle draws can only
								// be placed where a script can read the caret's index, and a
								// number box reports none.
								className: `${CONFIG_CLASS}-input`,
								type: 'text',
								inputMode: 'decimal',
								value: shown,
								disabled: !view.writable,
								'aria-label': view.copy(key).label,
								onChange: (event) => view.onEdit(key, event.target.value),
								// The arrows a number box would have stepped with are stepped
								// here, by the same step its slider takes, and held at the bound
								// the field declares.
								onKeyDown: (event) => {
									const direction = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0
									if (direction === 0) return
									event.preventDefault()
									const next = clampKnob(key, sliderKnob(view.draft, view.state, key) + direction * spec.step)
									if (next !== null) view.onEdit(key, String(r2(next)))
								},
								onBlur: () => view.onRelease(key),
							}),
							jsx('span', { className: `${CONFIG_CLASS}-suffix`, children: view.copy(key).unit }),
						],
					}, 'box'),
				],
			}, 'control')
		}

		/**
		 * One off-and-on knob as the shell's own switch: a two-state control that
		 * says which state it is in by its own shape, rather than a slider the user
		 * has to read a number off.
		 * @param spec - the field's row in `FORM_FIELDS`.
		 * @param id - the field's id prefix.
		 * @param view - the live form state and the callbacks one edit goes through.
		 * @returns the switch element.
		 */
		function switchControl(spec, id, view) {
			const on = sliderKnob(view.draft, view.state, spec.key) === 1
			return jsx('button', {
				id,
				type: 'button',
				role: 'switch',
				'aria-checked': on,
				'aria-label': view.copy(spec.key).label,
				'aria-describedby': `${id}-hint`,
				className: `${CONFIG_CLASS}-switch`,
				disabled: !view.writable,
				onClick: () => view.onPick(spec.key, on ? 0 : 1),
				children: jsx('span', { className: `${CONFIG_CLASS}-thumb` }),
			}, 'switch')
		}

		/**
		 * One enumerated knob as a segmented control: every value it can take is on
		 * screen with its own name, so a shape or a caption mode is chosen by
		 * reading three words rather than by decoding a number.
		 *
		 * It is a radiogroup, not a tablist: the segments are one value with
		 * several choices, and the arrow keys walk them the way a radio group
		 * does. The knob's own values are still 0, 1, 2 — what the patch, the
		 * projection and the browser half read — and only the control knows the
		 * names.
		 * @param spec - the field's row in `FORM_FIELDS`.
		 * @param id - the field's id prefix.
		 * @param view - the live form state and the callbacks one edit goes through.
		 * @returns the segmented control.
		 */
		function segmentsControl(spec, id, view) {
			const options = FORM_OPTIONS[view.language]?.[spec.key] ?? FORM_OPTIONS.en[spec.key]
			const current = Math.round(sliderKnob(view.draft, view.state, spec.key))
			/** Step to the next enabled segment, wrapping, the way a radiogroup walks. */
			const walk = (event, at) => {
				const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1
					: event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
				if (step === 0) return
				event.preventDefault()
				const next = (at + step + spec.options.length) % spec.options.length
				view.onPick(spec.key, next)
			}
			return jsxs('div', {
				role: 'radiogroup',
				'aria-labelledby': `${id}-label`,
				className: `${CONFIG_CLASS}-segments`,
				style: {
					'--dsh-purifier-segments': String(spec.options.length),
					'--dsh-purifier-segment': String(Math.max(0, current)),
				},
				children: [
					jsx('span', { className: `${CONFIG_CLASS}-glider`, 'aria-hidden': 'true' }, 'glider'),
					spec.options.map((option, at) => jsxs('button', {
						type: 'button',
						role: 'radio',
						'aria-checked': at === current,
						tabIndex: at === current ? 0 : -1,
						className: `${CONFIG_CLASS}-segment`,
						disabled: !view.writable,
						onClick: () => view.onPick(spec.key, at),
						onKeyDown: (event) => walk(event, at),
						children: [
							spec.preview === undefined ? null : jsx('span', {
								className: `${CONFIG_CLASS}-glyph`,
								'data-shape': option,
								'aria-hidden': 'true',
							}, 'glyph'),
							jsx('span', { children: options[option] }, 'name'),
						],
					}, option)),
				],
			}, 'segments')
		}

		/**
		 * One field of the form: its head, the control its range deserves, and the
		 * sentence that says what moving it does. The control is chosen from the
		 * knob rather than from taste — see `FORM_FIELDS`.
		 * @param spec - the field's row in `FORM_FIELDS`.
		 * @param view - the live form state and the callbacks one edit goes through.
		 * @returns the field element.
		 */
		function configField(spec, view) {
			const id = `${view.formId}-${spec.key}`
			const copy = view.copy(spec.key)
			return jsxs('div', {
				className: `${CONFIG_CLASS}-field`,
				'data-field': spec.key,
				'data-control': spec.control,
				title: fieldHint(spec.key),
				children: [
					fieldHead(spec, copy, id, view),
					spec.control === 'slider' ? sliderControl(spec, id, view) : null,
					spec.control === 'switch' ? switchControl(spec, id, view) : null,
					spec.control === 'segments' ? segmentsControl(spec, id, view) : null,
					jsx('p', { id: `${id}-hint`, className: `${CONFIG_CLASS}-hint`, children: copy.hint }),
				],
			}, spec.key)
		}

		/**
		 * The search box the settings page draws over the sections, the count of
		 * what it found, and the control that empties it again.
		 *
		 * It is one row above the form rather than a filter somewhere else,
		 * because the thing a reader is looking for when they arrive at a page
		 * this long is one knob, and the fastest way to it is to type what it is
		 * called. The count under the box is what tells them the query landed at
		 * all: a section that vanished without a word looks like a page that
		 * broke.
		 *
		 * The magnifier is drawn here rather than imported — the bundle's only
		 * externals are React and its jsx runtime, so the shell's own icon set is
		 * not reachable from this file.
		 * @param query - what stands in the box.
		 * @param hits - the knobs the query found, or null when there is no query.
		 * @param strings - the form's words in the reader's language.
		 * @param onQuery - what a keystroke, the clear control and Escape call.
		 * @returns the row.
		 */
		function searchRow(query, hits, strings, onQuery) {
			return jsxs('div', {
				className: `${CONFIG_CLASS}-search`,
				children: [
					jsxs('div', {
						className: `${CONFIG_CLASS}-searchField`,
						children: [
							jsxs('svg', {
								className: `${CONFIG_CLASS}-searchIcon`,
								viewBox: '0 0 16 16',
								'aria-hidden': 'true',
								children: [
									jsx('circle', { cx: 7, cy: 7, r: 4.5 }, 'glass'),
									jsx('path', { d: 'M10.6 10.6 14 14' }, 'handle'),
								],
							}, 'icon'),
							jsx('input', {
								className: `${CONFIG_CLASS}-searchBox`,
								type: 'search',
								value: query,
								placeholder: strings.search,
								'aria-label': strings.searchLabel,
								onChange: (event) => onQuery(event.target.value),
								onKeyDown: (event) => {
									if (event.key !== 'Escape' || query === '') return
									// Escape empties a box that has something in it, and leaves
									// the panel standing: the shell's own modal layer reads
									// Escape only when nothing has claimed it, so the empty
									// box below is what a second Escape closes the panel with.
									event.preventDefault()
									onQuery('')
								},
							}, 'box'),
							query === '' ? null : jsx('button', {
								type: 'button',
								className: `${CONFIG_CLASS}-searchClear`,
								title: strings.searchClear,
								'aria-label': strings.searchClear,
								onClick: () => onQuery(''),
								children: '×',
							}, 'clear'),
						],
					}, 'field'),
					// The count is a live region and stands in the page whether or not
					// there is a query, because a region that arrives with its text
					// already in it is a region assistive technology says nothing about.
					jsx('p', {
						className: `${CONFIG_CLASS}-searchNote`,
						role: 'status',
						children: hits === null ? '' : hits.size === 0 ? strings.noMatch : strings.matches(hits.size),
					}, 'note'),
				],
			}, 'search')
		}

		/**
		 * The bundle's configuration, as the Plugins page renders it: one section
		 * per group of knobs, one field per knob, and every edit live — the
		 * stylesheet, the orb and the gaze follow in the same frame — while the
		 * write that persists it follows on a short debounce, so a drag is one
		 * entry in the profile patch rather than sixty. Save is what writes without
		 * waiting, and what retries a write the host refused.
		 *
		 * A seat that asks for it with `search` also gets the box over the
		 * sections: what it types narrows the form to the knobs it finds, and
		 * empty query being the form as it ships. Only the sections are filtered —
		 * the actions row, the import panel and the live line are not knobs, and a
		 * page that hid its Save button while a query stood would be hiding what a
		 * refused write has to say.
		 * @param props - the slot's owner props, plus the injected namespace scope.
		 * @returns the form, or null where the page asks only for a summary line.
		 */
		function PurifierConfig(props) {
			const scope = props.scope
			const state = useConfigState(scope)
			const language = useFormLanguage()
			const [draft, setDraft] = useState(null)
			const [, bump] = useState(0)
			// What stands in the search box. The state is taken whether or not this
			// seat draws the box, because hooks are unconditional: the box is what
			// the seat asks for, and a seat that does not ask for one has no way to
			// put anything in it.
			const [query, setQuery] = useState('')
			const formId = useId().replace(/[^A-Za-z0-9_-]/g, '')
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
			const strings = formStrings(language)
			const ready = state.status === 'ready' || state.status === 'loading'
			const writable = ready && state.writable === true
			// What Save would write. Building it here is also what retires a queue
			// entry the projection has since caught up with.
			const queued = writable ? pendingPlan(state) : []
			const status = !ready ? strings.waiting : !writable ? strings.readOnly
				: writeState === 'saving' ? strings.saving
					: writeState === 'saved' ? strings.saved
						: writeState === 'refused' ? strings.refused : ''
			// The search: this seat draws the box, and what stands in it is the one
			// thing that can narrow the form. `hits` is null while there is no
			// query — no filter at all — and the empty set is a query that found
			// nothing, which the row says in words.
			const searching = props.search === true
			const hits = searching ? formSearchHits(query, language) : null
			const stands = (key) => hits === null || hits.has(key)
			const view = {
				draft,
				state,
				writable,
				strings,
				language,
				formId: `purifier-${formId}`,
				copy: (key) => (FORM_COPY[language] ?? FORM_COPY.en)[key] ?? FORM_COPY.en[key],
				value: (key) => servedKnob(state, key),
				onPick: (key, value) => { edit(key, String(value)); release(key) },
				onEdit: edit,
				onRelease: release,
				onReset: (key) => {
					setDraft((current) => {
						if (current === null || current[key] === undefined) return current
						const next = { ...current }
						delete next[key]
						return Object.keys(next).length === 0 ? null : next
					})
					applyKnob(key, DEFAULTS[key])
					flushNow()
				},
			}
			/**
			 * One edit, from either control of a slider. The draft keeps the text the
			 * user is typing, the table takes the number it means — applied now, not
			 * on a Save — and the write that persists it waits for the drag to stop.
			 * An emptied box asks for no write at all: empty is not zero.
			 */
			function edit(key, raw) {
				setDraft((current) => ({ ...(current ?? {}), [key]: raw }))
				if (String(raw).trim() === '') return
				applyKnob(key, Number(raw))
			}
			/** A control that has let go: its text snaps to the value it applied. */
			function release(key) {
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
				'data-language': language,
				children: [
					searching ? searchRow(query, hits, strings, setQuery) : null,
					FORM_GROUPS.map((group) => {
						const copy = pick(group, language)
						const fields = FORM_FIELDS.filter((field) => field.group === group.id && stands(field.key))
						// A section left with nothing to show goes with it: the query
						// is what the page is about while one stands, and thirteen
						// headings over no fields are not an answer to anything.
						if (fields.length === 0) return null
						return jsxs('section', {
							className: `${CONFIG_CLASS}-group`,
							'data-group': group.id,
							children: [
								jsxs('div', {
									className: `${CONFIG_CLASS}-groupHead`,
									children: [
										jsx('h4', { className: `${CONFIG_CLASS}-groupTitle`, children: copy.title }),
										jsx('p', { className: `${CONFIG_CLASS}-groupNote`, children: copy.note }),
									],
								}, 'head'),
								jsx('div', {
									className: `${CONFIG_CLASS}-fields`,
									children: fields.map((field) => configField(field, view)),
								}, 'fields'),
							],
						}, group.id)
					}),
					jsxs('div', {
						className: `${CONFIG_CLASS}-actions`,
						children: [
							jsx('button', {
								className: `${CONFIG_CLASS}-button ${CONFIG_CLASS}-save`,
								type: 'button',
								disabled: !writable || writeState === 'saving' || queued.length === 0,
								onClick: () => flushNow(),
								children: strings.save,
							}),
							jsx('button', {
								className: `${CONFIG_CLASS}-button`,
								type: 'button',
								disabled: !writable,
								onClick: () => {
									setDraft(null)
									applyDefaults()
								},
								children: strings.defaults,
							}),
							jsx('span', {
								className: `${CONFIG_CLASS}-note`,
								role: 'status',
								children: status,
							}),
						],
					}),
					// The import panel stands below the knobs and above the buttons:
					// it is the one part of this page that is not a value, and it is
					// drawn from its own fragment next door.
					jsx(ImportPanel, { view, language }, 'import'),
					jsx('p', { className: `${CONFIG_CLASS}-live`, children: strings.live }),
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

		/**
		 * The language watch is its own feature: a deployment without a locale
		 * service still gets the form, in the copy tables' English, rather than no
		 * form at all.
		 */
		feature({ id: 'form-language', setup: installFormLanguage })
