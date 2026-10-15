		/* ------------------------------------------------------------- wordmark */

		/**
		 * Presentation-only hook for the name cell's occupant; the stylesheet
		 * carries the paint, and this is the one name the script and the sheet
		 * share.
		 */
		const WORDS_CLASS = 'dsh-purifier-wordmark'

		/**
		 * The wordmark field, as the host half declares it: the namespace the
		 * settings service keys this bundle's configuration by, the field inside
		 * it, the shipped default, and the length ceiling the host enforces. The
		 * browser half cannot read a Config, so these are copies — and they are
		 * copies of a value the user owns, which is why an ABSENT field is not the
		 * same as an empty one.
		 */
		const WORDS_FIELD = 'logoText'
		const WORDS_DEFAULT = 'PURIFIER'
		const WORDS_LIMIT = 32

		/**
		 * The wordmark as this half stores it: one line, no control characters, no
		 * run of whitespace, at most 32 characters. The host half folds a value
		 * with its own copy of this rule on the way in; the same fold has to
		 * happen here, on the way out, because this is what the user typed and a
		 * newline pasted into the box must not become one.
		 * @param raw - what the field, or the input, carried.
		 * @returns the accepted wordmark.
		 */
		function sanitizeText(raw) {
			return String(raw)
				.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
				.replace(/\s+/g, ' ')
				.trim()
				.slice(0, WORDS_LIMIT)
		}

		/**
		 * The wordmark on screen. It starts at the shipped default and follows the
		 * projection; a local edit moves it first and the projection's echo
		 * confirms it afterwards.
		 */
		let LOGO_TEXT = WORDS_DEFAULT

		/** Everything that repaints when the wordmark moves: the occupant's own re-render. */
		const WORD_WATCHERS = new Set()

		/** This namespace's settings controller, once the provider serves it. */
		let wordsScope = null

		/**
		 * Whether an edit outranks the projection. The host is a round trip behind
		 * a keystroke, so a projection still carrying the previous word must not
		 * pull the text back out from under the user. A REFUSED write clears this
		 * again, which is what lets the next projection read correct the screen.
		 */
		let wordsPending = false

		/** Tell every live consumer that the wordmark moved. */
		function announceText() {
			for (const notify of [...WORD_WATCHERS]) notify()
		}

		/**
		 * What one projection read means for the wordmark. A field that is there
		 * and a string is the value, empty included — empty is how the user clears
		 * the wordmark, and it is stored as an empty string rather than as an
		 * absent field precisely so it survives the round trip. A field that is
		 * absent, or is not a string at all, is not an edit: it is a page with no
		 * settings provider, or a bundle that has never been configured, and the
		 * shipped default stands.
		 * @param value - the namespace's projected value.
		 * @returns the wordmark that value means.
		 */
		function textOf(value) {
			if (value === null || typeof value !== 'object') return WORDS_DEFAULT
			const raw = value[WORDS_FIELD]
			return typeof raw === 'string' ? sanitizeText(raw) : WORDS_DEFAULT
		}

		/**
		 * Persist the wordmark through the shell's own settings controller — the
		 * same scope and the same op shape the knobs are written with, so the
		 * value lands in the profile patch beside them and is editable by hand
		 * there too.
		 *
		 * The scope is read at call time rather than captured: a page can have no
		 * provider at all, and the controller can still be mounting while the
		 * bundle applies. A write that never happens is not a failure — the
		 * wordmark is live either way, it is only not persisted — so nothing here
		 * throws, and a refusal is answered the same way an acceptance is: by
		 * dropping the claim that the projection is behind, so the next read can
		 * settle the screen.
		 * @param text - the accepted wordmark.
		 */
		function writeText(text) {
			const scope = wordsScope
			if (scope === null || typeof scope.mutate !== 'function') { wordsPending = false; return }
			let revision
			try {
				revision = scope.getSnapshot()?.revision
			} catch {
				wordsPending = false
				return
			}
			/**
			 * Give the projection its say again, but only for the edit this write
			 * carried. A second edit landing while the first is still out is a newer
			 * wordmark, and the answer to the older one says nothing about it —
			 * clearing the flag then would let a projection that has not caught up
			 * pull the newer text back off the screen.
			 */
			const settled = () => { if (LOGO_TEXT === text) wordsPending = false }
			try {
				Promise.resolve(scope.mutate([{ op: 'set', path: [WORDS_FIELD], value: text }], revision)).then(settled, settled)
			} catch {
				settled()
			}
		}

		/**
		 * Move the wordmark now, locally, and queue the write that persists it.
		 * The value takes the same fold the projection's reader applies, so an edit
		 * in the sidebar and a hand-written patch can never disagree about what
		 * the field means.
		 * @param raw - the text to apply.
		 */
		function applyText(raw) {
			const next = sanitizeText(raw)
			wordsPending = true
			if (LOGO_TEXT !== next) {
				LOGO_TEXT = next
				announceText()
			}
			writeText(next)
		}

		/**
		 * Follow the wordmark the host half stores. It rides the settings
		 * projection, which is the same road the knobs travel; a bundle installed
		 * without a settings provider simply keeps the shipped default.
		 *
		 * The provider is a peer client plugin, not an ancestor, and it can still
		 * be mounting while this bundle applies — `inject` is what bridges that, so
		 * the watch starts when the service appears instead of reading one this
		 * plugin would never see.
		 * @param ctx - client root context.
		 * @param onChange - called after an accepted change.
		 * @returns the disposer that stops following.
		 */
		function watchText(ctx, onChange) {
			return ctx.inject(['configForms'], (scoped) => {
				const scope = scoped.get('configForms')?.get(NAMESPACE)
				if (scope === undefined) return
				/** What this reader last accepted, so an echo moves nothing. */
				let seen = LOGO_TEXT
				const read = () => {
					const next = textOf(scope.getSnapshot().value)
					// A local edit outranks the projection until the host answers.
					if (wordsPending) return
					if (next === seen) return
					seen = next
					LOGO_TEXT = next
					onChange()
				}
				return scoped.effect(() => {
					wordsScope = scope
					read()
					const stop = typeof scope.subscribe === 'function' ? scope.subscribe(read) : () => {}
					return () => {
						stop()
						if (wordsScope === scope) wordsScope = null
					}
				}, 'purifier: wordmark watch')
			})
		}

		/**
		 * The name cell's occupant: the custom wordmark, and the editor that
		 * changes it.
		 *
		 * The cell the shipped product wordmark used to fill is a button on most
		 * platforms and a window-drag surface on macOS, so this is a text element
		 * rather than a control: a double-click opens the editor, and the editor is
		 * the only thing that takes the keyboard. Nothing it does moves a pixel of
		 * the row — the input takes the box the text had, at the same font metrics
		 * and the same paint — so opening and closing an edit cannot reflow the
		 * sidebar.
		 *
		 * The shell marks the identity cell `aria-hidden`, so this is decoration
		 * the way the mark beside it is, and the editor is reached by pointer
		 * rather than by tab. That is deliberate: a focusable control inside an
		 * `aria-hidden` subtree is the accessibility bug, not the fix.
		 * @returns the wordmark, or the editor while one is open.
		 */
		function BrandWordmark() {
			const [editing, setEditing] = useState(false)
			const [draft, setDraft] = useState(LOGO_TEXT)
			const [text, setText] = useState(LOGO_TEXT)
			const input = useRef(null)
			/**
			 * The editor that is already closing. Enter commits and then the field
			 * blurs, and without this the blur would commit a second time — which
			 * is harmless for the same text and not harmless at all for a draft the
			 * user changed between the two events.
			 */
			const closed = useRef(false)
			useEffect(() => {
				const notify = () => setText(LOGO_TEXT)
				WORD_WATCHERS.add(notify)
				notify()
				return () => { WORD_WATCHERS.delete(notify) }
			}, [])

			useEffect(() => {
				if (!editing) return
				const field = input.current
				if (field === null) return
				field.focus()
				field.select()
			}, [editing])

			/** Open an editor on the wordmark as it stands. */
			const open = () => {
				setDraft(LOGO_TEXT)
				closed.current = false
				setEditing(true)
			}

			/** Take what the editor holds, and put the editor away. */
			const commit = () => {
				if (closed.current) return
				closed.current = true
				applyText(draft)
				setEditing(false)
			}

			/** Put the editor away and leave the wordmark as it was. */
			const abandon = () => {
				closed.current = true
				setEditing(false)
			}

			if (!editing) {
				return jsx('span', {
					className: WORDS_CLASS,
					'data-purifier-wordmark': '',
					title: 'Double-click to edit',
					onDoubleClick: open,
					children: text,
				})
			}

			return jsx('input', {
				ref: input,
				className: WORDS_CLASS + ' ' + WORDS_CLASS + '-editing',
				'data-purifier-wordmark': '',
				type: 'text',
				value: draft,
				// Wide enough for the text it holds rather than a fixed width: the
				// glyphs are tracked, and a box that clipped its own last letter
				// would read as a bug in the text, not in the field.
				size: Math.max(4, draft.length + 2),
				'aria-label': 'Sidebar wordmark',
				onChange: (event) => setDraft(event.target.value),
				onBlur: commit,
				onKeyDown: (event) => {
					// The shell binds keys at the document too, and a keystroke that
					// belongs to this field must not also reach it: Escape would
					// otherwise close a panel on its way to cancelling this edit.
					event.stopPropagation()
					if (event.key === 'Enter') commit()
					else if (event.key === 'Escape') abandon()
				},
			})
		}

		/**
		 * The wordmark takes the name cell. It ranks below the shipped occupant's
		 * default so that registration stays and yields the cell rather than being
		 * displaced: the product wordmark comes back the moment this bundle
		 * unmounts, and a second bundle claiming the same cell still loses to the
		 * shell's own.
		 */
		feature({
			id: 'logo-text',
			effects: [{
				label: 'purifier: wordmark watch',
				build: (ctx) => watchText(ctx, announceText),
			}],
			slots: [{
				name: 'sidebar.brand.name',
				options: { name: 'sidebar.brand.name', priority: -1 },
				occupant: BrandWordmark,
			}],
		})

