		/* ------------------------------------------------------- the command line */

		/** Presentation hooks for the command line and its console; see the sheet. */
		const CMD_CLASS = 'dsh-purifier-cmd'

		/**
		 * Where the browser half runs a line. The host half registers this route
		 * behind the composition's trust fence; asking through it is the whole of
		 * what the mode wants from the host half — the page is served from the same
		 * origin, so the request is an ordinary same-origin fetch carrying the
		 * shell's own cookie, and the fence, not this half, decides who is answered.
		 */
		const CMD_ROUTE = '/purifier/exec'

		/** The composer's editable, the shell's published hook for it. */
		const CMD_INPUT = '[data-composer-input]'

		/** The card the mode is drawn on: the shell's own composer surface. */
		const CMD_CARD = '[data-composer-card]'

		/**
		 * The controls the mode reads: the card's own action buttons, in the order
		 * the shell draws them. A command line is never a prompt, so a pointer press
		 * on the arrow runs the line instead — which is also what keeps the send path
		 * from handing the model a draft that starts with the mark.
		 *
		 * A card with a turn out holds TWO of them under this selector: the stop
		 * square the shell draws first, and the arrow that sends, after it (0.2.2's
		 * input bar gives both the same local name). The arrow is the last one, and
		 * it is the only one this mode takes over: a press on the stop square is the
		 * shell's, and stopping a turn is not running a line.
		 */
		const CMD_RUN = "[data-composer-card] [class*='_standardControls'] ~ [class*='_primary']"

		/**
		 * Whether a pointer press landed on the card's arrow rather than on the
		 * interruption control beside it.
		 *
		 * The row is read in document order because that order is the shell's own
		 * decision — interrupt first, act last — and reading only the first match
		 * would take the stop press over. The card is found from the press itself,
		 * not from the document: a side conversation mounts a composer of its own,
		 * and the press belongs to the card it happened in.
		 * @param target - the event target.
		 * @returns whether the press is the arrow's.
		 */
		function cmdRunPress(target) {
			const card = target !== null && typeof target?.closest === 'function' ? target.closest(CMD_CARD) : null
			if (card === null || typeof card.querySelectorAll !== 'function') return false
			const discs = card.querySelectorAll(CMD_RUN)
			const arrow = discs.length > 0 ? discs[discs.length - 1] : null
			if (arrow === null || arrow === undefined) return false
			if (arrow === target) return true
			return typeof arrow.contains === 'function' && arrow.contains(target)
		}

		/** The character that makes a line a command: the draft's own first one. */
		const CMD_MARK = '!'

		/** The attribute the card carries while the line under the caret is a command. */
		const CMD_ATTR = 'data-dsh-purifier-cmd'

		/** How many command lines the ↑ history keeps. */
		const CMD_HISTORY = 50

		/**
		 * What the ghost after the caret says while the line holds the mark and
		 * nothing else. It is the whole of the mode's teaching: one gesture opens
		 * it, and the two keys that end it are the two it names.
		 */
		const CMD_HINT = 'shell command · enter runs it · esc leaves'

		/** What the console says about a line that had nothing to run. */
		const CMD_EMPTY = 'Type a command after the ! — enter runs the line, esc leaves the mode.'

		/** The most of a command the console's header draws. */
		const CMD_LINE_MAX = 160

		/**
		 * How close to the foot of the output the reader has to be for the view to
		 * keep following it, in pixels. A reader who scrolled up to read something
		 * is left where they are; one at the foot watches the command write.
		 */
		const CMD_TAIL_SLACK = 8

		/**
		 * The mode and its console, as one record. It is not a model of the shell:
		 * the draft, the phase and the shell's own insertion actions arrive through
		 * the seat's projection and are kept here because the key listener, the
		 * history and the request all run outside the render.
		 */
		const cmd = {
			/** The draft the projection last carried. */
			draft: '',
			/** The submit machine's phase, as the projection reports it. */
			phase: 'plain',
			/** The shell's published input actions: how a line is written and cleared. */
			actions: null,
			/** The Session the composer on screen belongs to, or null when none does. */
			session: null,
			/** The mounted seat: the two setters and the box the hint is placed in. */
			seat: null,
			/** The ghost after the caret, empty when there is nothing to say. */
			hint: '',
			/** The run the console draws, or null when the console is closed. */
			run: null,
			/** The lines that have been run, oldest first. */
			history: [],
			/** Where ↑/↓ stands: an index into `history`, or −1 for the line being typed. */
			cursor: -1,
			/** The line the history walk started from, put back by walking past the end. */
			editing: '',
			/** The request in flight, or null. One command runs at a time. */
			call: null,
			/** How many runs this page has started: a run's identity, so a late answer finds its own. */
			started: 0,
		}

		/** The composer's editable surface, or null when none is on screen. */
		function cmdEditable() {
			const node = document.querySelector(CMD_INPUT)
			return node !== null && typeof node.getBoundingClientRect === 'function' ? node : null
		}

		/** Whether the composer owns the caret right now. */
		function cmdFocused(editable) {
			const active = document.activeElement
			return active !== null && active !== undefined && (active === editable || editable.contains(active))
		}

		/**
		 * Whether a draft is a command line. The mode is the mark: a line whose
		 * first character is `!` runs in the shell, whether it was typed there or
		 * pasted, and deleting the mark — or leaving the line — gives the composer
		 * back to the shell. Nothing else arms it, so an ordinary message that
		 * happens to carry a `!` further along its length is untouched.
		 * @param draft - the draft, as the projection carries it.
		 * @returns whether the line is a command.
		 */
		function cmdIsLine(draft) {
			return typeof draft === 'string' && draft.startsWith(CMD_MARK)
		}

		/**
		 * What a command line asks the shell to run: the line without its mark.
		 * @param draft - the draft, as the projection carries it.
		 * @returns the command.
		 */
		function cmdCommand(draft) {
			return cmdIsLine(draft) ? draft.slice(CMD_MARK.length) : ''
		}

		/**
		 * Whether the mode is live on this page right now: the knob is on, the
		 * composer holds a command line, and this half has somewhere to send it.
		 * @returns whether the mode answers.
		 */
		function cmdLive() {
			return TUNING.cmdEnabled === 1 && cmdIsLine(cmd.draft)
		}

		/**
		 * Mark the card the mode is drawn on. The attribute is this bundle's rather
		 * than a class on a shell element, so the sheet's rules can key on the one
		 * fact — the line under the caret is a command — and the shell's own
		 * rendering is never given a name it does not own.
		 * @param on - whether the composer currently holds a command line.
		 */
		function cmdCard(on) {
			const card = document.querySelector?.(CMD_CARD) ?? null
			if (card === null || typeof card.setAttribute !== 'function') return
			if (on) card.setAttribute(CMD_ATTR, '')
			else card.removeAttribute(CMD_ATTR)
		}

		/**
		 * Put the hint where the caret is, in the field's own type: the mark is one
		 * character wide, so the line that is left is the field's own remainder, and
		 * the box is capped to it the way the completion ghost is capped to its own
		 * line. Copied metrics rather than inherited ones, because the card is the
		 * shell's to re-dress at any time.
		 */
		function cmdPlaceHint() {
			const seat = cmd.seat
			if (seat === null || seat.hintBox === null || cmd.hint === '') return
			const editable = cmdEditable()
			if (editable === null || !cmdFocused(editable)) return
			const box = seat.hintBox
			const frame = box.offsetParent ?? box.parentElement
			if (frame === null || frame === undefined) return
			const selection = window.getSelection?.()
			if (selection === null || selection === undefined || selection.rangeCount !== 1) return
			const caret = selection.getRangeAt(0).getBoundingClientRect()
			// A caret with no box is a selection the engine could not measure: there
			// is nowhere true to draw, and guessing would draw on the wrong line.
			if (caret.width === 0 && caret.height === 0) return
			const style = window.getComputedStyle(editable)
			const rect = editable.getBoundingClientRect()
			const right = rect.right - (parseFloat(style.paddingRight) || 0)
			const origin = frame.getBoundingClientRect()
			box.style.fontFamily = style.fontFamily
			box.style.fontSize = style.fontSize
			box.style.fontWeight = style.fontWeight
			box.style.fontStyle = style.fontStyle
			box.style.lineHeight = style.lineHeight
			box.style.letterSpacing = style.letterSpacing
			box.style.left = `${Math.round(caret.left - origin.left)}px`
			box.style.top = `${Math.round(caret.top - origin.top)}px`
			box.style.maxWidth = `${Math.max(0, Math.round(right - caret.left))}px`
		}

		/**
		 * Draw what the mode says: the hint after the caret, and the console, in the
		 * Session it belongs to. A run is shown in the Session it was made in and
		 * nowhere else — the working directory and the output are that
		 * conversation's — and a line run with no Session at all, which is the stub
		 * page and no page at all, is shown wherever the composer is.
		 */
		function cmdDraw() {
			const seat = cmd.seat
			if (seat === null) return
			const run = cmd.run
			// The Session compared against is the one the composer carries now rather
			// than the one the seat mounted with: the shell keeps one composer across
			// a Session change, so a seat is not a Session's own for good.
			const mine = cmd.session === null || run === null || run.session === null || run.session === cmd.session
			seat.setHint(cmd.hint)
			seat.setRun(run !== null && mine ? run : null)
			cmdPlaceHint()
		}

		/**
		 * Follow the draft the projection carries. This is the whole of the mode's
		 * state: the mark is read here, the card is marked from it, and the hint and
		 * the console are redrawn for it — so a keystroke, a paste, a history walk
		 * and the shell's own clearing all arrive by the same road.
		 * @param draft - the draft the projection now carries.
		 * @param phase - the submit machine's phase.
		 * @param actions - the shell's published input actions.
		 * @param sessionId - the Session the composer belongs to.
		 */
		function cmdFollow(draft, phase, actions, sessionId) {
			cmd.draft = typeof draft === 'string' ? draft : ''
			cmd.phase = typeof phase === 'string' ? phase : 'plain'
			cmd.actions = actions ?? null
			cmd.session = typeof sessionId === 'string' ? sessionId : null
			const live = cmdLive()
			cmdCard(live)
			cmd.hint = live && cmd.draft === CMD_MARK ? CMD_HINT : ''
			// A line the user is writing is not a history position: the walk is over
			// the moment the draft is edited by hand, which is what leaves ↓ at the
			// end of the history returning the line it started from.
			if (live && cmd.cursor >= 0 && cmd.history[cmd.cursor] !== cmd.draft) cmd.cursor = -1
			cmdDraw()
		}

		/** Write one line into the composer, through the shell's own setter. */
		function cmdWrite(line) {
			const actions = cmd.actions
			if (actions === null || typeof actions.setDraft !== 'function') return
			actions.setDraft(line)
		}

		/**
		 * Close a console whose run has settled. A run still in flight has no close
		 * control at all: the panel is where its answer will be read, the deadline
		 * bounds the wait, and a command that was asked for is not thrown away by a
		 * click on its own frame.
		 */
		function cmdDismiss() {
			if (cmd.run === null) return
			cmd.run = null
			cmdDraw()
		}

		/**
		 * Say one refusal in the console. A refusal is not a run: the line stays in
		 * the composer to be corrected, and the console says why in the place the
		 * output would have been.
		 * @param line - the line that was refused.
		 * @param note - what to say about it.
		 */
		function cmdRefuse(line, note) {
			cmd.run = { session: cmd.session, line, state: 'refused', note }
			cmdDraw()
		}

		/**
		 * Run the line the composer holds.
		 *
		 * Nothing is decided by this half about whether the command may run: the
		 * route answers that, in the Session's own workspace, with the composition's
		 * executor and its budgets. What is decided here is that a command line is
		 * never a prompt — the draft is cleared the moment the request leaves, so no
		 * keystroke, click or shell gesture can send it to the model — and that one
		 * command runs at a time.
		 */
		function cmdRun() {
			if (cmd.run !== null && cmd.run.state === 'running') return
			const line = cmd.draft
			if (!cmdIsLine(line)) return
			const command = cmdCommand(line).trim()
			if (command === '') {
				cmdRefuse(line, CMD_EMPTY)
				return
			}
			if (cmd.history[cmd.history.length - 1] !== line) cmd.history.push(line)
			if (cmd.history.length > CMD_HISTORY) cmd.history.splice(0, cmd.history.length - CMD_HISTORY)
			cmd.cursor = -1
			cmd.editing = ''
			cmdWrite('')
			cmd.started += 1
			cmd.run = { session: cmd.session, line, state: 'running', started: cmd.started, stdout: '', stderr: '' }
			cmdDraw()
			void cmdAsk(command, cmd.session)
		}

		/**
		 * Leave the line without running it: the composer is emptied and the mode
		 * with it. Escape is not taken — it is still the shell's key, so a menu it
		 * owns closes and the two-press stop still reaches the run — which is why
		 * this clears the draft rather than swallowing the gesture.
		 */
		function cmdLeave() {
			cmd.cursor = -1
			cmd.editing = ''
			cmdWrite('')
		}

		/**
		 * Walk the history, with the line being typed as the working buffer: `↑`
		 * from a fresh line steps to the newest command, `↓` past it puts the line
		 * back, which is what every shell's own history does.
		 * @param delta - −1 for `↑`, 1 for `↓`.
		 */
		function cmdWalk(delta) {
			const history = cmd.history
			if (history.length === 0) return
			if (cmd.cursor === -1) {
				cmd.editing = cmd.draft
				if (delta > 0) return
				cmd.cursor = history.length - 1
			} else {
				const at = cmd.cursor + delta
				if (at < 0) return
				cmd.cursor = at > history.length - 1 ? -1 : at
			}
			const line = cmd.cursor === -1 ? cmd.editing : history[cmd.cursor]
			cmdWrite(line === '' ? CMD_MARK : line)
		}

		/**
		 * A fence that no line of the text can close: one backtick longer than the
		 * longest run of backticks the text carries, and never shorter than three.
		 * @param text - what the fence will hold.
		 * @returns the fence.
		 */
		function cmdFence(text) {
			let longest = 0
			for (const run of String(text).match(/`+/g) ?? []) longest = Math.max(longest, run.length)
			return '`'.repeat(Math.max(3, longest + 1))
		}

		/**
		 * One settled run, as the text a message can carry: what was run, how it
		 * ended and where, and both streams fenced apart. This is what the model is
		 * shown when the reader hands the run over, so it says everything the
		 * console says and nothing it does not.
		 * @param run - a settled run.
		 * @returns the block.
		 */
		function cmdBlock(run) {
			const command = cmdCommand(run.line).trim()
			const facts = [cmdStateText(run)]
			if (typeof run.cwd === 'string' && run.cwd !== '') facts.push(`in ${run.cwd}`)
			if (run.truncated === true) facts.push('output cut')
			const parts = [`Output of \`${command}\` (${facts.join(', ')}):`]
			const fenced = (label, text) => {
				const fence = cmdFence(text)
				parts.push(`${label === '' ? '' : `${label}:\n`}${fence}text\n${text.replace(/\n$/, '')}\n${fence}`)
			}
			if (run.stdout !== '') fenced('', run.stdout)
			if (run.stderr !== '') fenced('stderr', run.stderr)
			if (run.stdout === '' && run.stderr === '') parts.push('(no output)')
			return parts.join('\n')
		}

		/**
		 * Whether a run can be handed to the model: it ran and it settled. A
		 * refusal never ran and a run whose answer never arrived has nothing true to
		 * say, so neither offers it.
		 * @param run - the run on screen.
		 * @returns whether the console offers the hand-over.
		 */
		function cmdHandable(run) {
			return run !== null && run.state === 'done' && (run.note ?? '') === ''
		}

		/**
		 * Put the run on screen into the draft, so the reader can ask about it.
		 *
		 * Nothing is sent: the run lands in the composer as text the reader reads,
		 * edits and sends — the command line's promise that the model is never told
		 * anything is kept by handing the reader the words, not by sending them. A
		 * draft the reader was writing keeps its words and takes the block after
		 * them; a command line still being written is not a message, so it gives
		 * way, and it is kept in the history the arrows walk.
		 */
		function cmdHandOver() {
			const run = cmd.run
			if (!cmdHandable(run)) return
			const block = cmdBlock(run)
			const draft = cmd.draft
			if (cmdIsLine(draft) && cmdCommand(draft).trim() !== '' && cmd.history[cmd.history.length - 1] !== draft) {
				cmd.history.push(draft)
				if (cmd.history.length > CMD_HISTORY) cmd.history.splice(0, cmd.history.length - CMD_HISTORY)
			}
			const keep = cmdIsLine(draft) || draft.trim() === '' ? '' : `${draft.replace(/\s+$/, '')}\n\n`
			cmd.cursor = -1
			cmd.editing = ''
			cmdWrite(`${keep}${block}\n\n`)
			cmd.run = null
			cmdDraw()
			cmdEditable()?.focus?.()
		}

		/** Milliseconds, as the console's foot reads them. */
		function cmdDuration(ms) {
			if (!Number.isFinite(ms) || ms < 0) return ''
			if (ms < 950) return `${Math.round(ms)}ms`
			return `${(ms / 1000).toFixed(ms < 9500 ? 2 : 0)}s`
		}

		/** What the console's header says the run is doing, or did. */
		function cmdStateText(run) {
			if (run.state === 'running') return 'running…'
			if (run.state === 'refused') return 'not run'
			if (run.timedOut === true) {
				const seconds = Number.isFinite(run.timeoutMs) ? Math.round(run.timeoutMs / 1000) : 0
				return seconds > 0 ? `timed out after ${seconds}s` : 'timed out'
			}
			if (Number.isFinite(run.exitCode)) return `exit ${run.exitCode}`
			if (typeof run.signal === 'string' && run.signal !== '') return `stopped by ${run.signal}`
			return 'no exit'
		}

		/** What the console's foot says about where and how long. */
		function cmdFootText(run) {
			const parts = []
			if (typeof run.cwd === 'string' && run.cwd !== '') parts.push(`in ${run.cwd}`)
			const took = cmdDuration(run.durationMs)
			if (took !== '') parts.push(took)
			if (run.truncated === true) parts.push('output cut to the knob')
			return parts.join(' · ')
		}

		/**
		 * The sentence a refusal from the host half is read as. The host names its
		 * refusals by code, because the answer is also a log line; this is where a
		 * code becomes something a reader can act on.
		 * @param reason - the code the host half answered with.
		 * @returns the line.
		 */
		function cmdReason(reason) {
			if (reason === 'off') return 'The command line is switched off in this bundle\'s Configure form.'
			if (reason === 'unavailable') return 'This composition has no shell executor, so there is nothing to run a command with.'
			if (reason === 'bad-request') return 'The host half could not read that line.'
			if (reason === 'too-large') return 'That command is too long to send.'
			return `The command could not be run: ${reason}`
		}

		/**
		 * Turn the host half's answer into the console's record, whatever it says —
		 * an answer that never arrived, a refusal, an execution that failed, and an
		 * exit code that is not zero are four different lines, and none of them is
		 * an error on this side of the wire.
		 * @param run - the run that was drawn while the request was out.
		 * @param answer - the parsed body, or null when nothing usable came back.
		 * @returns the record to draw.
		 */
		function cmdSettle(run, answer) {
			if (answer === null || typeof answer !== 'object') {
				return { ...run, state: 'done', note: 'The host half did not answer.' }
			}
			if (answer.ok !== true) {
				const reason = typeof answer.reason === 'string' && answer.reason !== '' ? answer.reason : 'error'
				return { ...run, state: 'done', note: cmdReason(reason) }
			}
			return {
				...run,
				state: 'done',
				note: '',
				cwd: typeof answer.cwd === 'string' ? answer.cwd : '',
				exitCode: Number.isFinite(answer.exitCode) ? answer.exitCode : null,
				signal: typeof answer.signal === 'string' ? answer.signal : '',
				timedOut: answer.timedOut === true,
				timeoutMs: Number.isFinite(answer.timeoutMs) ? answer.timeoutMs : 0,
				durationMs: Number.isFinite(answer.durationMs) ? answer.durationMs : 0,
				truncated: answer.truncated === true,
				stdout: typeof answer.stdout === 'string' ? answer.stdout : '',
				stderr: typeof answer.stderr === 'string' ? answer.stderr : '',
			}
		}

		/**
		 * Keep the output's foot in view while the command writes, if that is where
		 * the reader was. Measured before the redraw and applied on the next frame,
		 * after React has put the new text in: a reader who scrolled up stays put.
		 * @param draw - the redraw that adds the new text.
		 */
		function cmdFollowTail(draw) {
			const out = document.querySelector?.(`.${CMD_CLASS}-out`) ?? null
			const stuck = out === null || typeof out.scrollHeight !== 'number'
				|| out.scrollHeight - out.scrollTop - out.clientHeight <= CMD_TAIL_SLACK
			draw()
			if (!stuck) return
			requestAnimationFrame(() => {
				const next = document.querySelector?.(`.${CMD_CLASS}-out`) ?? null
				if (next !== null && typeof next.scrollHeight === 'number') next.scrollTop = next.scrollHeight
			})
		}

		/**
		 * Add what the command just wrote to the run on screen. Only the run this
		 * request started is written to: a console closed or replaced while the
		 * request was out takes nothing from it.
		 * @param run - the run the request was made for.
		 * @param delta - the new text of each stream.
		 */
		function cmdAppend(run, delta) {
			const current = cmd.run
			if (current === null || current.state !== 'running' || current.started !== run?.started) return
			const stdout = typeof delta?.stdout === 'string' ? delta.stdout : ''
			const stderr = typeof delta?.stderr === 'string' ? delta.stderr : ''
			if (stdout === '' && stderr === '') return
			cmd.run = { ...current, stdout: current.stdout + stdout, stderr: current.stderr + stderr }
			cmdFollowTail(cmdDraw)
		}

		/**
		 * Read a streamed answer: one JSON value per line, the output as the command
		 * writes it and then the answer itself. A line that does not parse is
		 * skipped rather than fatal — the last line is the authority, and it says
		 * everything the lines before it did.
		 * @param body - the response's readable stream.
		 * @param onOutput - receives each output line.
		 * @returns the answer, or null when the stream ended without one.
		 */
		async function cmdReadStream(body, onOutput) {
			const reader = body.getReader()
			const decoder = new TextDecoder()
			let buffered = ''
			let answer = null
			const take = (line) => {
				if (line.trim() === '') return
				let value = null
				try {
					value = JSON.parse(line)
				} catch {
					return
				}
				if (value === null || typeof value !== 'object') return
				if (value.type === 'output') onOutput(value)
				else if (value.type === 'result') {
					const { type: _type, ...rest } = value
					answer = rest
				}
			}
			for (;;) {
				const { done, value } = await reader.read()
				if (done) break
				buffered += decoder.decode(value, { stream: true })
				let at = buffered.indexOf('\n')
				while (at >= 0) {
					take(buffered.slice(0, at))
					buffered = buffered.slice(at + 1)
					at = buffered.indexOf('\n')
				}
			}
			take(buffered + decoder.decode())
			return answer
		}

		/**
		 * Ask the host half to run one command, in the Session it was typed in. The
		 * request is abandoned when the page stops waiting for it — the seat
		 * unmounted, which is the page going away — and that closes the connection,
		 * which is what stops the command on the host. A console closed by hand is
		 * not one of these: a run that is already out is left to finish, and its
		 * answer simply has nowhere to be drawn.
		 * @param command - the command, without the mark.
		 * @param session - the Session the line was typed in, read at dispatch.
		 */
		async function cmdAsk(command, session) {
			const call = new AbortController()
			cmd.call = call
			const asked = cmd.run
			let answer = null
			try {
				// The run is asked for as a stream, and read as one when the host
				// half answers with one: a host half that predates the stream answers
				// the whole run as JSON, and that is read the old way.
				const response = await window.fetch(CMD_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ sessionId: session, command, stream: true }),
					signal: call.signal,
				})
				const type = String(response.headers?.get?.('content-type') ?? '')
				if (!response.ok) answer = null
				else if (type.includes('ndjson') && typeof response.body?.getReader === 'function') {
					answer = await cmdReadStream(response.body, (delta) => cmdAppend(asked, delta))
				} else answer = await response.json()
			} catch {
				// Aborted, offline or refused: the console says so, and the composer
				// is not waiting on this — the line was cleared when it was sent.
				answer = null
			}
			if (cmd.call === call) cmd.call = null
			if (call.signal.aborted) return
			const run = cmd.run
			if (run === null || run.state !== 'running' || run.started !== asked?.started) return
			cmd.run = cmdSettle(run, answer)
			cmdFollowTail(cmdDraw)
		}

		/**
		 * Watch the composer while the seat is mounted: the three keys the mode
		 * owns, and the control it takes over.
		 *
		 * The listener sits on the window in the capture phase, ahead of the
		 * composer's own keymap — that keymap is Lexical commands dispatched from a
		 * listener on the editable, so a capture-phase listener above the editable
		 * is what gets to answer Enter first. Every key here is read against the
		 * draft the projection last carried, so a line that is not a command is
		 * never touched: Enter sends it, Escape is the shell's, and the arrows move
		 * the caret the way they always did.
		 * @returns the disposer removing every listener.
		 */
		function cmdWatch() {
			const owned = (event) => event.ctrlKey !== true && event.altKey !== true && event.metaKey !== true
			const onKeyDown = (event) => {
				if (event.isTrusted === false) return
				if (!cmdLive()) return
				const editable = cmdEditable()
				if (editable === null) return
				// The mark is the contract. A line that starts with `!` is a command line
				// wherever the caret is — the hint above it says Enter runs it, and a
				// reader who leaves the field to read the line back presses exactly that.
				// An ordinary draft keeps the old rule: its Enter belongs to the shell.
				if (!cmdFocused(editable) && !cmdIsLine(cmd.draft)) return
				if (typeof editable.hasAttribute === 'function' && editable.hasAttribute('data-composer-composing')) return
				if (event.isComposing === true) return
				if (event.code === 'Enter' && owned(event) && event.shiftKey !== true) {
					// Repeat is left alone: holding Enter is one command, not a burst.
					if (event.repeat === true) {
						event.preventDefault()
						event.stopPropagation()
						return
					}
					event.preventDefault()
					event.stopPropagation()
					cmdRun()
					return
				}
				if (event.code === 'Escape' && owned(event) && event.shiftKey !== true) {
					// Left to the shell: it closes its menus and counts its stop
					// presses, and the line it was holding is simply gone.
					cmdLeave()
					return
				}
				if ((event.code === 'ArrowUp' || event.code === 'ArrowDown') && owned(event)) {
					// A command that spans lines is a script, and its arrows belong to
					// the caret: the walk is for the one-line command the mode is for.
					if (cmd.draft.includes('\n')) return
					event.preventDefault()
					event.stopPropagation()
					cmdWalk(event.code === 'ArrowUp' ? -1 : 1)
				}
			}
			/**
			 * The send button, in a command line: the click is taken before the
			 * shell's own handler can see it, and the line is run instead of sent.
			 */
			const onPress = (event) => {
				if (event.isTrusted === false) return
				if (!cmdLive()) return
				const target = event.target
				if (target === null || target === undefined || typeof target.closest !== 'function') return
				if (!cmdRunPress(target)) return
				event.preventDefault()
				event.stopPropagation()
				if (event.type === 'click') cmdRun()
			}
			window.addEventListener('keydown', onKeyDown, true)
			window.addEventListener('mousedown', onPress, true)
			window.addEventListener('click', onPress, true)
			return () => {
				window.removeEventListener('keydown', onKeyDown, true)
				window.removeEventListener('mousedown', onPress, true)
				window.removeEventListener('click', onPress, true)
			}
		}

		/**
		 * The console: what was asked, what is happening to it, and what came back.
		 * It is drawn in the composer card's floating overlay, above the card, in
		 * the shell's own menu material — the one surface a floating panel of this
		 * shell is made of — and it takes the pointer only where it is read.
		 * @param run - the run to draw.
		 * @returns the panel.
		 */
		function cmdConsole(run) {
			const line = run.line.length > CMD_LINE_MAX ? `${run.line.slice(0, CMD_LINE_MAX)}…` : run.line
			const children = [
				jsxs('div', {
					key: 'head',
					className: `${CMD_CLASS}-head`,
					children: [
						jsx('span', { key: 'line', className: `${CMD_CLASS}-line`, children: line }),
						jsx('span', { key: 'state', className: `${CMD_CLASS}-state`, children: cmdStateText(run) }),
						!cmdHandable(run) ? null : jsx('span', {
							key: 'hand',
							className: `${CMD_CLASS}-hand`,
							role: 'button',
							title: 'Put this run into the draft, to ask the model about it',
							// Same as the close: the pointer must not take the caret out of
							// the composer on its way here, and the draft is where it goes.
							onMouseDown: (event) => { event.preventDefault(); cmdHandOver() },
							children: 'to draft',
						}),
						run.state === 'running' ? null : jsx('span', {
							key: 'close',
							className: `${CMD_CLASS}-close`,
							role: 'button',
							title: 'Close',
							// The pointer must not take the caret out of the composer on
							// its way to the console, which is what the click is for.
							onMouseDown: (event) => { event.preventDefault(); cmdDismiss() },
							children: '×',
						}),
					],
				}),
			]
			if (typeof run.note === 'string' && run.note !== '') {
				children.push(jsx('div', { key: 'note', className: `${CMD_CLASS}-note`, children: run.note }))
			}
			if (typeof run.stdout === 'string' && run.stdout !== '') {
				children.push(jsx('pre', { key: 'out', className: `${CMD_CLASS}-out`, children: run.stdout }))
			}
			if (typeof run.stderr === 'string' && run.stderr !== '') {
				children.push(jsx('div', { key: 'err-label', className: `${CMD_CLASS}-label`, children: 'stderr' }))
				children.push(jsx('pre', { key: 'err', className: `${CMD_CLASS}-err`, children: run.stderr }))
			}
			if (run.state === 'done' && run.stdout === '' && run.stderr === '' && (run.note ?? '') === '') {
				children.push(jsx('div', { key: 'quiet', className: `${CMD_CLASS}-note`, children: 'No output.' }))
			}
			const foot = cmdFootText(run)
			if (foot !== '') children.push(jsx('div', { key: 'foot', className: `${CMD_CLASS}-foot`, children: foot }))
			// The one thing a reader wants off this panel without reading it: did
			// the command work. A refusal is not a failure — it never ran — so it
			// carries no exit state at all.
			const exit = run.state !== 'done' || !Number.isFinite(run.exitCode)
				? undefined
				: run.exitCode === 0 ? 'ok' : 'fail'
			return jsxs('div', {
				className: CMD_CLASS,
				'data-state': run.state,
				'data-exit': exit,
				children,
			})
		}

		/**
		 * The mode's seat in the composer card: the hint that stands after the caret
		 * while the line holds nothing but its mark, and the console that carries the
		 * last command this page ran. Both are placed by script inside the card's
		 * own floating overlay — the slot the shell declares for entries that belong
		 * to the card without being part of its flow — so the editable is never
		 * written into and nothing about the shell's layout moves.
		 * @param props - the slot's standard session share: the input hook and the
		 * shell's input actions.
		 * @returns the layer the hint and the console are drawn in.
		 */
		function CommandSeat(props) {
			const hintBox = useRef(null)
			const [hint, setHint] = useState('')
			const [run, setRun] = useState(null)
			const draft = props.useInput((state) => state.draft)
			const phase = props.useInput((state) => state.phase)
			const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : null

			useEffect(() => {
				const node = hintBox.current
				if (node === null || node === undefined || typeof window === 'undefined') return () => {}
				const seat = { hintBox: node, setHint, setRun }
				cmd.seat = seat
				cmdFollow(draft, phase, props.inputActions, sessionId)
				return () => {
					if (cmd.seat === seat) cmd.seat = null
					// The seat is the composer's own: with it gone there is no line for
					// the mode to read, so the listeners above it stand down rather than
					// answering for a draft nobody can see.
					cmd.draft = ''
					cmd.actions = null
					cmd.hint = ''
					cmdCard(false)
				}
			}, [])

			useEffect(() => {
				cmdFollow(draft, phase, props.inputActions, sessionId)
			}, [draft, phase, props.inputActions, sessionId])

			return jsxs('div', {
				className: `${CMD_CLASS}-layer`,
				children: [
					// The hint is dress, not content: it names two keys and stands where
					// the caret is, so it is hidden from anything reading the page.
					jsx('div', {
						key: 'hint',
						ref: hintBox,
						className: `${CMD_CLASS}-hint`,
						'aria-hidden': 'true',
						children: hint,
					}),
					run === null ? null : jsx('div', { key: 'console', className: `${CMD_CLASS}-holder`, children: cmdConsole(run) }),
				],
			})
		}

		/**
		 * Take the keyboard and the one control the mode drives. Every listener is
		 * installed once for the page and reads the record the seat keeps current,
		 * which is what lets the mode follow the composer across Sessions without
		 * reinstalling anything.
		 * @returns the disposer putting back everything this feature installed.
		 */
		function installCommand() {
			if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}
			const stopKeys = cmdWatch()
			return () => {
				stopKeys()
				const call = cmd.call
				cmd.call = null
				if (call !== null) call.abort()
				cmdCard(false)
				cmd.hint = ''
				cmd.seat = null
				cmd.run = null
				cmd.cursor = -1
				cmd.editing = ''
			}
		}

		/**
		 * The command line: the `!` mode of the composer, the hint that opens it,
		 * the console that answers it, and the history its arrows walk. Nothing here
		 * reaches the model — the whole of the mode is a shell of the reader's own,
		 * in the Session's workspace.
		 */
		feature({
			id: 'command',
			effects: [{ label: 'purifier: command line', build: () => installCommand() }],
			slots: [{
				name: 'conversation.input.overlay',
				options: { name: 'conversation.input.overlay', id: 'purifier-cmd', order: 11 },
				occupant: CommandSeat,
			}],
		})
