		/* ------------------------------------------------------- the approval note */

		/**
		 * One sentence under a command that waits for the reader's approval.
		 *
		 * The approval card shows the command and two buttons. A command is the
		 * one thing on that card most likely to be read by someone who did not
		 * write it, at the moment they are asked to let it run — and `git clean
		 * -fdx`, `rm -rf "$DIR"/` and a pipeline of three `sed`s all look the same
		 * size in a code face. So the card's detail cell gets a line under the
		 * command: what it will do and what it changes, the irreversible part
		 * first, from the model the composition already selects.
		 *
		 * The cell is the shell's own: `conversation.approval.detail`, the single
		 * seat the approval card renders under its headline, which the chat
		 * package fills with the bare command. This occupant ranks above that one
		 * and draws the same command — read from the conversation the same way,
		 * off the tool call the approval names — with the note beneath it. A call
		 * that carries no command draws nothing, which is what the shell's draws
		 * too. The buttons are never touched: the note is reading matter, and the
		 * card works the same whether it arrives, fails, or is switched off.
		 */

		/** Presentation hooks for the note; see the sheet. */
		const EXPLAIN_CLASS = 'dsh-purifier-explain'

		/** Where the note is asked for. */
		const EXPLAIN_ROUTE = '/purifier/explain'

		/**
		 * Notes already given, by language and command, so a card that remounts —
		 * the composer re-renders under it, a Session is switched away and back —
		 * does not ask again. Bounded, because a long session approves a lot.
		 */
		const EXPLAIN_CACHE = new Map()

		/** How many notes the cache keeps. */
		const EXPLAIN_CACHE_LIMIT = 32

		/**
		 * The tool call an approval names, read out of the conversation the way
		 * the shell's own detail reads it: the started call with that id, and the
		 * `command` its arguments carry.
		 * @param snapshot - the Session's chat snapshot.
		 * @param callId - the call the approval is for.
		 * @returns the tool's name and the command, joined by a NUL so the
		 * selector answers one comparable value; the empty string for none.
		 */
		function explainCall(snapshot, callId) {
			const nodes = snapshot?.nodes
			if (nodes === null || nodes === undefined || typeof nodes.values !== 'function') return ''
			for (const node of nodes.values()) {
				const root = node?.kind === 'tool-call' ? node.data?.root : undefined
				if (root === undefined || root === null || root.callId !== callId || 'kind' in root || root.phase !== 'start') continue
				try {
					const args = JSON.parse(root.argsRaw)
					return typeof args?.command === 'string' ? `${typeof root.name === 'string' ? root.name : ''}\u0000${args.command}` : ''
				} catch {
					return ''
				}
			}
			return ''
		}

		/**
		 * Ask the host half for one note.
		 * @param tool - the tool that asked for approval.
		 * @param command - the command waiting for it.
		 * @param language - the language the shell is read in.
		 * @param signal - aborted when the card stops waiting.
		 * @returns the note, or the empty string when there is none to draw.
		 */
		async function explainAsk(tool, command, language, signal) {
			try {
				const response = await window.fetch(EXPLAIN_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ tool, command, language }),
					signal,
				})
				if (!response.ok) return ''
				const answer = await response.json()
				return typeof answer?.explanation === 'string' ? answer.explanation : ''
			} catch {
				// Offline, aborted, refused: the card has its command either way.
				return ''
			}
		}

		/**
		 * The detail cell: the command, as the shell draws it, and the note under it.
		 * @param props - the approval's call id and the Session's chat selector hook.
		 * @returns the cell's content, or null when the call carries no command.
		 */
		function ApprovalNote(props) {
			const callId = props?.callId
			const useChat = props?.useChat
			const call = typeof useChat === 'function' ? useChat((snapshot) => explainCall(snapshot, callId)) ?? '' : ''
			const split = call.indexOf('\u0000')
			const tool = split < 0 ? '' : call.slice(0, split)
			const command = split < 0 ? '' : call.slice(split + 1)
			const language = FORM_LANGUAGE
			const key = `${language}\u0000${command}`
			const [note, setNote] = useState({ key: '', text: '', state: 'idle' })

			useEffect(() => {
				if (command === '' || TUNING.explainEnabled !== 1 || typeof window === 'undefined') return () => {}
				const cached = EXPLAIN_CACHE.get(key)
				if (cached !== undefined) {
					setNote({ key, text: cached, state: 'done' })
					return () => {}
				}
				const call = new AbortController()
				setNote({ key, text: '', state: 'asking' })
				void explainAsk(tool, command, language, call.signal).then((text) => {
					if (call.signal.aborted) return
					if (text !== '') {
						EXPLAIN_CACHE.set(key, text)
						while (EXPLAIN_CACHE.size > EXPLAIN_CACHE_LIMIT) EXPLAIN_CACHE.delete(EXPLAIN_CACHE.keys().next().value)
					}
					setNote({ key, text, state: 'done' })
				})
				return () => call.abort()
			}, [key])

			if (command === '') return null
			const current = note.key === key && TUNING.explainEnabled === 1 ? note : { key, text: '', state: 'idle' }
			const line = current.state === 'asking'
				? (language === 'zh' ? '正在说明这条命令…' : 'Explaining this command…')
				: current.text
			return jsxs('span', {
				className: EXPLAIN_CLASS,
				children: [
					jsx('span', { key: 'command', className: `${EXPLAIN_CLASS}-command`, children: command }),
					line === '' ? null : jsx('span', {
						key: 'note',
						className: `${EXPLAIN_CLASS}-note`,
						'data-state': current.state,
						children: line,
					}),
				],
			})
		}

		/**
		 * The note takes the approval card's detail cell, ranked above the shell's
		 * bare command so the cell is this one while the bundle is mounted and the
		 * shell's again when it is not.
		 */
		feature({
			id: 'approval-note',
			slots: [{
				name: 'conversation.approval.detail',
				options: { name: 'conversation.approval.detail', priority: -1 },
				occupant: ApprovalNote,
			}],
		})
