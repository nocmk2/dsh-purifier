			/* ------------------------------------------------------ the keyboard */

			/** Reset the count and the open prefix, as every fresh binding does. */
			const clearSequence = () => {
				count = ''
				pending = ''
				if (pendingTimer !== 0) { window.clearTimeout(pendingTimer); pendingTimer = 0 }
			}

			const waitForKey = (prefix) => {
				pending = prefix
				pendingTimer = window.setTimeout(() => { clearSequence(); paint() }, sequenceMs)
				paint()
			}

			/**
			 * The keys the layer answers to, in one table: the physical codes, the
			 * action, and the line the help panel shows. The dispatcher and the help
			 * are two readers of this list, so a key cannot be bound without being
			 * documented, or documented without being bound. A `prefix` row with no
			 * `key` is a two-key opener (`g`, `z`); the rest fire on their own.
			 */
			const VIM_BINDINGS = [
				{ key: 'KeyJ', alt: 'ArrowDown', help: 'j', about: 'Next message', run: (n) => moveStops(n, 'content') },
				{ key: 'KeyK', alt: 'ArrowUp', help: 'k', about: 'Previous message', run: (n) => moveStops(-n, 'content') },
				{ key: 'KeyH', help: 'h', about: 'Out one level', run: () => ascend() },
				{ key: 'KeyL', help: 'l', about: 'Into the stop', run: () => descend() },
				{ key: 'KeyG', shift: true, help: 'G', about: 'Last stop, or the Nth with a count', run: (n, counted) => { if (counted) goTo(n - 1, true); else goToEnd('last') } },
				{ key: 'KeyH', shift: true, help: 'H', about: 'First stop on screen', run: () => goToVisible('first') },
				{ key: 'KeyM', help: 'M', about: 'Middle stop on screen', run: () => goToVisible('middle') },
				{ key: 'KeyL', shift: true, help: 'L', about: 'Last stop on screen', run: () => goToVisible('last') },
				{ key: 'Digit0', help: '0', about: 'First stop in the pane', run: () => goToPaneStart() },
				{ key: 'Digit4', shift: true, help: '$', about: 'Last stop in the pane', run: () => goToPaneEnd() },
				{ key: 'KeyD', help: 'd', about: 'Half a screen on', run: (n) => scrollHalf(1, n) },
				{ key: 'KeyU', help: 'u', about: 'Half a screen back', run: (n) => scrollHalf(-1, n) },
				{ key: 'KeyD', control: true, help: 'ctrl-d', about: 'Half a screen on', run: (n) => scrollHalf(1, n) },
				{ key: 'KeyU', control: true, help: 'ctrl-u', about: 'Half a screen back', run: (n) => scrollHalf(-1, n) },
				{ key: 'KeyF', control: true, help: 'ctrl-f', about: 'A screen on', run: (n) => scrollPage(1, n) },
				{ key: 'KeyB', control: true, help: 'ctrl-b', about: 'A screen back', run: (n) => scrollPage(-1, n) },
				{ key: 'Space', help: 'space', about: 'A screen on', run: (n) => scrollPage(1, n) },
				{ key: 'Space', shift: true, help: 'shift-space', about: 'A screen back', run: (n) => scrollPage(-1, n) },
				{ key: 'PageDown', help: 'page-down', about: 'A screen on', run: (n) => scrollPage(1, n) },
				{ key: 'PageUp', help: 'page-up', about: 'A screen back', run: (n) => scrollPage(-1, n) },
				{ key: 'Semicolon', shift: true, help: ':', about: 'Run a command', run: () => openLine() },
				{ key: 'KeyF', help: 'f', about: 'Hint: activate', run: () => openHints(false) },
				{ key: 'KeyF', shift: true, help: 'F', about: 'Hint: go into', run: () => openHints(true) },
				{ key: 'Slash', shift: true, help: '?', about: 'This help', run: () => openHelp() },
				{ key: 'KeyV', help: 'v', about: 'Select characters in the message, or the stop', run: () => { if (!selectText()) setMode('visual') } },
				{ key: 'KeyV', shift: true, help: 'V', about: 'Select whole lines in the message, or the stops', run: () => { if (!startTextVisual(true)) setMode('visual') } },
				{ key: 'KeyY', help: 'y', about: 'Yank a motion or line in the message, or the stop', run: () => yankStop() },
				{ key: 'KeyY', shift: true, help: 'Y', about: 'Yank the conversation', run: () => yankConversation() },
				{ key: 'KeyI', help: 'i', about: 'Insert at the composer', run: () => insertAtComposer() },
				{ key: 'KeyA', help: 'a', about: 'Insert at the composer', run: () => insertAtComposer() },
				{ key: 'KeyO', help: 'o', about: 'New session, then insert', run: () => { runShell('session.new', VIM_NEW_SESSION); insertAtComposer() } },
				{ key: 'KeyO', shift: true, help: 'O', about: 'New session', run: () => runShell('session.new', VIM_NEW_SESSION) },
				{ key: 'Enter', help: 'enter', about: 'Press the stop', run: () => activate() },
				{ key: 'KeyR', help: 'r', about: 'Re-read the page', run: () => { stale = true; refresh(true); paint(); flash('re-read') } },
				{ key: 'BracketLeft', help: '[', about: 'Previous pane', run: () => stepPane(-1) },
				{ key: 'BracketRight', help: ']', about: 'Next pane', run: () => stepPane(1) },
				{ key: 'Tab', help: 'tab', about: 'Next stop with a control on it', run: (n) => moveStops(n, 'control') },
				{ key: 'Tab', shift: true, help: 'shift-tab', about: 'Previous stop with a control on it', run: (n) => moveStops(-n, 'control') },
				{ key: 'KeyO', control: true, help: 'ctrl-o', about: 'Back in the jump list', run: () => stepJump(-1) },
				{ key: 'KeyI', control: true, help: 'ctrl-i', about: 'Forward in the jump list', run: () => stepJump(1) },
				{ prefix: 'KeyG', help: 'g', about: 'Go to…' },
				{ prefix: 'KeyG', key: 'KeyG', help: 'gg', about: 'First stop of what is being read', run: () => goToEnd('first') },
				{ prefix: 'KeyG', key: 'KeyC', help: 'gc', about: 'Read the messages', run: () => { setFocus('content'); flash('the messages') } },
				{ prefix: 'KeyG', key: 'KeyV', help: 'gv', about: 'Read the shell\'s controls', run: () => { setFocus('control'); flash('the controls') } },
				{ prefix: 'KeyG', key: 'KeyI', help: 'gi', about: 'Insert at the composer', run: () => insertAtComposer() },
				{ prefix: 'KeyG', key: 'KeyN', help: 'gn', about: 'New session', run: () => runShell('session.new', VIM_NEW_SESSION) },
				{ prefix: 'KeyG', key: 'KeyS', help: 'gs', about: 'Settings', run: () => runShell('settings.open', VIM_SETTINGS) },
				{ prefix: 'KeyG', key: 'KeyB', help: 'gb', about: 'Toggle the sidebar', run: () => runShell('sidebar.left.toggle') },
				{ prefix: 'KeyG', key: 'KeyR', shift: true, help: 'gR', about: 'Toggle the right pane', run: () => runShell('sidebar.right.toggle') },
				{ prefix: 'KeyG', key: 'KeyD', help: 'gd', about: 'The sidebar', run: () => goToPane(0) },
				{ prefix: 'KeyG', key: 'KeyF', help: 'gf', about: 'Hint: activate a stop', run: () => openHints(false) },
				{ prefix: 'KeyG', key: 'KeyF', shift: true, help: 'gF', about: 'Hint: go into a stop', run: () => openHints(true) },
				{ prefix: 'KeyG', key: 'KeyM', help: 'gm', about: 'The conversation', run: () => goToPane(1) },
				{ prefix: 'KeyG', key: 'KeyR', help: 'gr', about: 'The right pane', run: () => goToPane(2) },
				{ prefix: 'KeyG', key: 'KeyY', help: 'gy', about: 'Yank the conversation', run: () => yankConversation() },
				{ prefix: 'KeyG', key: 'KeyH', help: 'gh', about: 'This help', run: () => openHelp() },
				{ prefix: 'KeyZ', help: 'z', about: 'Zoom…' },
				{ prefix: 'KeyZ', key: 'KeyZ', help: 'zz', about: 'Centre the stop', run: () => centreStop() },
				{ prefix: 'KeyZ', key: 'KeyT', help: 'zt', about: 'Put the stop at the top', run: () => reveal('start') },
				{ prefix: 'KeyZ', key: 'KeyB', help: 'zb', about: 'Put the stop at the bottom', run: () => reveal('end') },
			]

			/**
			 * Whether a binding's modifiers are exactly what the key carries. Exact
			 * rather than a subset: the layer must not take a combination the shell
			 * answers to, so `ctrl-d` and `d` are different rows and neither shadows
			 * the other's key.
			 * @param binding - the table row.
			 * @param event - the keydown.
			 * @returns whether this row is the one.
			 */
			const matchModifiers = (binding, event) => (binding.control === true) === event.ctrlKey
				&& (binding.shift === true) === event.shiftKey
				&& !event.altKey && !event.metaKey

			/**
			 * One key in NORMAL or VISUAL: a count, an opener, or a bound action.
			 * @param event - the keydown.
			 * @returns whether the layer took the key.
			 */
			const keyCommand = (event) => {
				// The rebuild is lazy — a change marks the level stale and the next key
				// pays for it — and that only holds if every key that reads the level
				// pays. It is done here rather than inside each movement, because the
				// ones that read before they move (`H`, `M`, `L` ask the window what it
				// is showing, then walk) were reading a level one key out of date: the
				// layer's own paint used to mark it stale on every frame, which hid
				// them until the observer stopped believing its own records.
				refresh()
				const code = event.code
				let inText = mode === 'text' || mode === 'textVisual'
				// The keys that need a second literal — a character to find, an object
				// after `i` or `a`, or the motion after `y` — are read before the count
				// parser so a digit after `f` is the character, not a repeat.
				if (inText && ['f', 'F', 't', 'T', 'i', 'a', 'y', 'yi', 'ya'].includes(pending)) {
					const prefix = pending
					const repeats = Number(count) || 1
					clearSequence()
					if (event.ctrlKey || event.altKey || event.metaKey) return false
					if (code !== 'Escape') {
						if (prefix === 'f' || prefix === 'F' || prefix === 't' || prefix === 'T') {
							findTextCharacter(prefix, event, repeats)
						} else if (prefix === 'i' || prefix === 'a') {
							const key = textObjectKey(event)
							if (key !== null) selectTextObject(prefix === 'a', key)
						} else if (prefix === 'y') {
							if (code === 'KeyY' && !event.shiftKey) yankLine()
							else if (!event.shiftKey && (code === 'KeyI' || code === 'KeyA')) {
								waitForKey(code === 'KeyI' ? 'yi' : 'ya')
								return true
							} else {
								const motion = yankMotionFor(event)
								if (motion !== null) yankMotion(motion)
							}
						} else {
							const key = textObjectKey(event)
							if (key !== null) yankObject(prefix === 'ya', key)
						}
					}
					paint()
					return true
				}
				// A count is digits; a leading zero is not, which is how `0` keeps
				// its own binding, and a shifted digit is punctuation.
				if (/^Digit[0-9]$/.test(code) && !event.ctrlKey && !event.altKey && !event.shiftKey && !(code === 'Digit0' && count === '')) {
					count = (count + code.slice(5)).replace(/^0+(?=\d)/, '').slice(0, 4)
					return true
				}
				const counted = count !== ''
				const amount = counted ? Math.max(1, Number(count)) : 1
				if (mode === 'visual' && visualKey(event, amount)) { clearSequence(); paint(); return true }
				// `gg` is the one two-key sequence whose first key is also a stop
				// opener. On a message it must seed TEXT before it jumps, or the stop
				// layer's first message would answer while the caret stayed behind.
				if ((mode === 'text' || (mode === 'normal' && here()?.content === true))
					&& pending === 'KeyG' && code === 'KeyG'
					&& !event.shiftKey && !event.ctrlKey && !event.altKey) {
					if (mode === 'normal') enterText()
					clearSequence()
					goToTextEnd('first')
					paint()
					return true
				}
				if (pending !== '') {
					// Escape belongs to the shell — the layer does not take it in
					// NORMAL — and a prefix waiting for its second key is no reason to
					// start: a `g` that was never going anywhere would eat the first of
					// the two presses that stop a running turn.
					if (code === 'Escape') { clearSequence(); paint(); return false }
					const row = VIM_BINDINGS.find((binding) => binding.prefix === pending && binding.key === code && matchModifiers(binding, event))
					clearSequence()
					if (row?.run !== undefined && row.run !== null) row.run(amount, counted)
					paint()
					return true
				}

				// NORMAL on a message is the character reader, as it is in t3: the
				// first text key enters TEXT and performs itself. The stop layer still
				// owns the same keys on a control, where there is no text to move over.
				// A prefix already open has first claim — `g` then `v` is the stop
				// layer's `gv`, not a `v` that abandons the `g`.
				if (mode === 'normal' && messageStartsText(event)) {
					enterText()
					inText = mode === 'text' || mode === 'textVisual'
				}
				// The text layer's keys come before the stop table and after a prefix
				// waiting for its second key: a `g` that is halfway through `gg` must
				// finish its own sequence rather than be read as a text motion, and
				// everything the text does not claim (`?`, `:`, `[`, `]`, a screen of
				// `d`, a hint) is still the stop layer's.
				if (inText && !event.ctrlKey && !event.altKey) {
					if (code === 'KeyF') { waitForKey(event.shiftKey ? 'F' : 'f'); return true }
					if (code === 'KeyT') { waitForKey(event.shiftKey ? 'T' : 't'); return true }
					if (mode === 'textVisual' && !event.shiftKey && (code === 'KeyI' || code === 'KeyA')) {
						waitForKey(code === 'KeyI' ? 'i' : 'a')
						return true
					}
				}
				if (inText && textKey(event, amount)) {
					// `y` opens an operator and waits for its motion. Emptying the
					// sequence here would take that second key away; only a text key
					// that completed an operation retires the prefix and count.
					if (pending !== '') count = ''
					else clearSequence()
					paint()
					return true
				}
				const opener = VIM_BINDINGS.find((binding) => binding.prefix === code && binding.key === undefined && matchModifiers(binding, event))
				if (opener !== undefined) {
					count = ''
					waitForKey(code)
					return true
				}
				const row = VIM_BINDINGS.find((binding) => binding.key === code && binding.prefix === undefined && matchModifiers(binding, event))
					?? (event.code === 'ArrowDown' || event.code === 'ArrowUp'
						? VIM_BINDINGS.find((binding) => binding.alt === code && matchModifiers(binding, event))
						: undefined)
				clearSequence()
				if (row?.run === undefined || row.run === null) {
					// A key no row claims. A character would land in whatever field
					// the shell still has focused, so it is swallowed; anything else
					// — Escape, a function key, a browser chord — belongs to the app
					// or to the page.
					paint()
					return printable(event) !== null
				}
				row.run(amount, counted)
				paint()
				return true
			}

			/**
			 * The keys VISUAL adds on top of movement.
			 * @param event - the keydown.
			 * @param amount - the count in force.
			 * @returns whether it was one of them.
			 */
			const visualKey = (event, amount) => {
				if (event.code === 'Escape' && !event.ctrlKey) { setMode('normal'); return true }
				if (event.code === 'KeyV' && !event.ctrlKey && !event.shiftKey) { setMode('normal'); return true }
				if (event.code === 'KeyY' && !event.ctrlKey && !event.shiftKey) {
					// A stop with nothing to say adds nothing — not even the blank line
					// between two others, which is what a stop whose text is empty would
					// otherwise leave in the middle of what was copied.
					const parts = runBetween(Math.min(anchor, index), Math.max(anchor, index))
						.map((stop) => textOf(stop.el, VIM_YANK))
						.filter((text) => text !== '')
					writeClipboard(parts.join('\n\n'), 'selection')
					// The yank is what the selection was for: the mode ends with it, the
					// marks go, and the next key moves again rather than extending a
					// selection that has already been copied. The cursor stays where it is,
					// which is where vim leaves it.
					setMode('normal')
					return true
				}
				if (event.code === 'KeyG' && event.shiftKey) { goToEnd('last'); paintMarks(); return true }
				return false
			}

			/**
			 * One key while a line is open: HINT takes a label and `:` takes
			 * text, and the editing keys work in both.
			 * @param event - the keydown.
			 * @returns whether the layer took the key.
			 */
			const keyText = (event) => {
				if (event.code === 'Escape' && !event.ctrlKey) { typed = ''; setMode('normal'); return true }
				if (event.code === 'Backspace' && !event.ctrlKey) {
					typed = typed.slice(0, -1)
					if (mode === 'hint') paintHints()
					else paint()
					return true
				}
				if (mode === 'command') {
					if (event.code === 'Enter') { commitLine(); return true }
					if (event.code === 'Tab') { typed = completeCommand(typed); paint(); return true }
					if (event.code === 'ArrowUp' || event.code === 'ArrowDown') {
						if (history.length > 0) {
							historyAt = Math.max(0, Math.min(history.length, historyAt + (event.code === 'ArrowUp' ? -1 : 1)))
							typed = history[historyAt] ?? ''
							paint()
						}
						return true
					}
				}
				const char = printable(event)
				if (char === null) return false
				typed += char
				if (mode === 'hint') {
					if (!hintTargets.some((hint) => hint.label.startsWith(typed))) {
						typed = ''
						paintHints()
						flash('no hint starts with that')
						return true
					}
					paintHints()
					return true
				}
				paint()
				return true
			}

			/**
			 * The character a keydown types, or null for a key that types nothing.
			 * `event.key` is the layout's answer, which is what a line editor wants;
			 * a bare modifier or a function key has no length.
			 * @param event - the keydown.
			 * @returns one character, or null.
			 */
			const printable = (event) => {
				if (event.ctrlKey || event.metaKey || event.altKey) return null
				const key = event.key
				return typeof key === 'string' && key.length === 1 ? key : null
			}

			/**
			 * Whether a key would write into the field that still holds the focus.
			 * The layer's own text keys are read before this — a bare character is
			 * swallowed in NORMAL either way — so this is the pair that deletes and
			 * the chords that paste or cut, which are the ones that change a draft
			 * under a cursor the reader is not looking at.
			 * @param event - the keydown.
			 * @returns whether the key edits the field's text.
			 */
			const writesIntoField = (event) => event.code === 'Backspace' || event.code === 'Delete'
				|| (event.ctrlKey && (event.code === 'KeyV' || event.code === 'KeyX'))

			/**
			 * Complete a partial `:` name from the table.
			 * @param line - what has been typed.
			 * @returns the line to show.
			 */
			const completeCommand = (line) => {
				if (line.includes(' ')) return line
				const names = commandRows().flatMap((row) => row.names)
				return names.find((name) => name.startsWith(line)) ?? line
			}

			/**
			 * The codes of a modifier pressed on its own. A modifier carries no
			 * action and no row in the table, and a hand reaches for one between the
			 * two keys of every sequence that needs it — so it is dropped ahead of
			 * the dispatcher rather than handed to it. Handed over, it matched no
			 * row and took the pending prefix with it, which is why `gR` — the
			 * table's only two-key binding that needs Shift, and a row the help panel
			 * prints — could never fire: `g`, then Shift, then `R` is the one order
			 * in which the sequence was cleared before the second key arrived.
			 */
			const VIM_MODIFIERS = new Set([
				'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
				'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight',
			])

			/**
			 * The one listener. It runs in the capture phase, ahead of the shell's
			 * own adapter and ahead of the app's handlers, and it only consumes a key
			 * when the mode says the layer owns the keyboard.
			 * @param event - the keydown.
			 */
			const onKeyDown = (event) => {
				if (!live) return
				if (event.isTrusted === false) return
				if (event.defaultPrevented) return
				// A composition in flight is the input method's, not the layer's. The
				// keystrokes that build a candidate arrive as ordinary keydowns, and
				// read as commands they both move a cursor the reader is not looking at
				// and take the keys the candidate window is waiting for. `isComposing`
				// is the event's own answer; the flag and the legacy 229 cover the
				// engines that report the key as `Process`.
				if (composing || event.isComposing === true || event.keyCode === 229) {
// The IME owns this key. An Escape that closes the candidate window
// is still a request to leave INSERT, so it is kept for the
// composition's own end rather than dropped with the keystroke.
if (mode === 'insert' && event.code === 'Escape' && !event.ctrlKey
&& !event.altKey && !event.shiftKey) leaveOnCompositionEnd = true
return
}
				// A modifier's own keydown is not a key: it is read off the keys that
				// carry it, and the ones that arrive alone are the glue between them.
				if (VIM_MODIFIERS.has(event.code)) return
				if (event.metaKey) return
				// A field the release kept for a turn that was out is handed back on
				// the first key that reaches the layer after it — Escape included, so
				// long as the shell's disc no longer holds a stop for it, because then
				// the press is a stop again and the target has to stay where it is.
				// That is one rule rather than two: the field is released when nothing
				// is running, and kept while something is, which is exactly what the
				// shell's own count is made of.
				if (heldField && (event.code !== 'Escape' || !composerRunning())) {
					heldField = false
					releaseField(false)
				}
				const target = event.composedPath?.()[0] ?? event.target
				const element = target instanceof Element ? target : null
				if (mode === 'insert') {
					// The shell stops a running turn on two Escape presses; the first
					// one both leaves INSERT and still reaches it, so neither is lost.
					if (event.code === 'Escape' && !event.ctrlKey && !event.altKey && !event.shiftKey) { setMode('normal'); return }
					if (event.ctrlKey && !event.altKey && event.code === 'BracketLeft') { event.preventDefault(); setMode('normal') }
					return
				}
				// A modal on top owns the keyboard: `enter` would otherwise press the
				// control the dialog is covering, and `j` would take the arrow key the
				// menu itself is waiting for. `:` is kept, because the line is how a
				// menu or a dialog is dismissed.
				if ((mode === 'normal' || mode === 'visual' || mode === 'text' || mode === 'textVisual') && modalHolds() && !colonKey(event)) return
				if (event.ctrlKey && event.altKey) return
				// NORMAL owns the keys, and the field the shell left focused — the
				// composer, which a click deliberately does not turn into INSERT — does
				// not get the ones that would write into it. A draft changing under a
				// cursor drawn on a message is the two-places hazard the blur on leaving
				// INSERT exists to prevent; `i` is how the field is meant to be reached.
				if (element !== null && element.closest?.('.xterm') === null
					&& element.closest?.(VIM_EDITABLE) !== null && writesIntoField(event)) {
					event.preventDefault()
					event.stopPropagation()
					flash('press i to type')
					return
				}
				// A chord aimed at a field the shell focused is the field's, not the
				// layer's: normal mode owns bare keys, not the editing chords.
				if (event.ctrlKey && element !== null && element.closest?.(VIM_EDITABLE) !== null) return
				// A command line waiting in the composer keeps the key that runs it. The
				// layer hands Enter back rather than consuming it, which is the only way
				// the shell's own listener gets to see the key at all.
				if (event.code === 'Enter' && commandLineWaiting()) return
				// A note belongs to the key that raised it; the next one retires it,
				// so the line falls back to saying where the cursor is.
				const noted = clearNote()
				const consumed = mode === 'command' || mode === 'hint'
					? keyText(event)
					: mode === 'help' ? keyHelp(event) : keyCommand(event)
				if (consumed) {
					event.preventDefault()
					event.stopPropagation()
				} else if (noted) paint()
			}

			/**
			 * The help panel scrolls with the movement keys and closes on Escape or
			 * `q`, so reading it needs no pointer either.
			 * @param event - the keydown.
			 * @returns whether the layer took the key.
			 */
			const keyHelp = (event) => {
				if (event.code === 'Escape' || (event.code === 'KeyQ' && !event.ctrlKey)) { setMode(helpBack); return true }
				const height = window.innerHeight
				const step = event.code === 'KeyJ' || event.code === 'ArrowDown' ? 40
					: event.code === 'KeyK' || event.code === 'ArrowUp' ? -40
						: event.code === 'PageDown' || (event.ctrlKey && event.code === 'KeyD') ? height * 0.6
							: event.code === 'PageUp' || (event.ctrlKey && event.code === 'KeyU') ? -height * 0.6
								: event.code === 'KeyG' && event.shiftKey ? helpBox.scrollHeight
									: event.code === 'KeyG' ? -helpBox.scrollHeight : 0
				if (step === 0) return false
				if (helpBox.scrollTop !== undefined) helpBox.scrollTop += step
				return true
			}

			/**
			 * A press inside a text field means the user is typing there, with one
			 * exception: the composer is where `i` puts them, and the shell focuses
			 * it on its own whenever a session opens.
			 * @param event - the pointerdown.
			 */
			const onPointerDown = (event) => {
				if (!live) return
				const target = event.composedPath?.()[0] ?? event.target
				const element = target instanceof Element ? target : null
				if (element === null || typeof element.closest !== 'function') return
				if (element.closest('.xterm') !== null) { setMode('insert'); return }
				const field = element.closest(VIM_EDITABLE)
				if (field === null) return
				if (autoInsert && field.matches?.(VIM_COMPOSER) !== true) setMode('insert')
			}

			/**
			 * The shell focuses a field on its own — a rename box, a dialog's first
			 * input, a terminal. Following that is what keeps a modal usable without
			 * a mode change, and it is why the composer is excluded: vim means NORMAL
			 * there until the user says otherwise.
			 * @param event - the focus event.
			 */
			const onFocusIn = (event) => {
				if (!live || !autoInsert || mode === 'insert') return
				const target = event.composedPath?.()[0] ?? event.target
				const element = target instanceof Element ? target : null
				if (element === null || typeof element.closest !== 'function') return
				if (element.matches?.(VIM_COMPOSER) === true) return
				if (element.closest(VIM_EDITABLE) === null) return
				setMode('insert')
			}

