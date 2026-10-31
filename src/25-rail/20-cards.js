		/**
		 * How long ago a Session last moved, in the long form a hover card uses.
		 * Intl carries the unit names and the grammar, so the card does not; a
		 * runtime without it simply drops this line rather than showing a number
		 * without a unit.
		 * @param stamp - the Session's last update, in milliseconds.
		 * @returns the phrase, or the empty string.
		 */
		function railCardStamp(stamp) {
			if (typeof stamp !== 'number' || !Number.isFinite(stamp)) return ''
			const elapsed = Date.now() - stamp
			const [unit, size] = RAIL_CARD_UNITS.find(([, span]) => elapsed >= span) ?? RAIL_CARD_UNITS[RAIL_CARD_UNITS.length - 1]
			const language = railLanguage()
			try {
				return new Intl.RelativeTimeFormat(language === '' ? undefined : language, { numeric: 'auto' })
					.format(-Math.max(1, Math.round(elapsed / size)), unit)
			} catch (error) {
				return ''
			}
		}

		/**
		 * The folder a Session lives in, which is how the shell's own list groups
		 * it and the one thing a flat list loses.
		 * @param cwd - the Session's working directory.
		 * @returns the last segment of the path, or the empty string.
		 */
		function railCardFolder(cwd) {
			const path = typeof cwd === 'string' ? cwd.trim().replace(/[\\/]+$/, '') : ''
			if (path === '') return ''
			return path.split(/[\\/]/).pop() ?? ''
		}

		/**
		 * Stand the card beside the row it belongs to. Beside rather than over it:
		 * the row is what the reader is pointing at, and the panel it sits in is
		 * already the wider surface. A card on the last row would hang off the
		 * window, so its own height is measured and the box is pulled back inside.
		 * @param row - the row the pointer is on.
		 */
		function paintRailCard(row) {
			if (railCard === null) return
			const at = row.getBoundingClientRect()
			const panel = railFlyout !== null && railFlyout.style.display !== 'none' && railFlyout.contains?.(row) === true
				? railFlyout.getBoundingClientRect()
				: null
			const edge = panel?.right ?? document.querySelector(RAIL_COLUMN)?.getBoundingClientRect?.().right ?? at.right
			railCard.style.left = `${Math.round(edge + 8)}px`
			railCard.style.top = `${Math.round(at.top)}px`
			const box = railCard.getBoundingClientRect()
			const room = (window.innerHeight ?? box.bottom) - box.height - 8
			if (box.bottom > room + box.height) railCard.style.top = `${Math.round(Math.max(8, Math.min(at.top, room)))}px`
			const width = window.innerWidth ?? box.right
			if (box.right > width - 8) railCard.style.left = `${Math.round(Math.max(8, width - box.width - 8))}px`
		}

		/**
		 * Write one line of the card, or hide it when it has nothing to say. One
		 * place, so a line that arrives late — the summary — is written by the
		 * same rule as the three that are already known.
		 * @param line - which of the card's lines.
		 * @param text - what it says; the empty string hides it.
		 */
		function railCardLine(line, text) {
			const node = railCardLines[line]
			if (node === undefined) return
			if (node.textContent !== text) node.textContent = text
			node.hidden = text === ''
		}

		/**
		 * What the card says about a row, from the stores alone: the whole title,
		 * whether it is running and how long ago it moved, and the folder it lives
		 * in. The summary is not here — it arrives from the host, and it is written
		 * when it does.
		 * @param summary - one Session's summary.
		 * @param id - the Session's id, drawn when the list has no title for it.
		 * @returns the three lines the list can answer for itself.
		 */
		function railCardKnown(summary, id) {
			const title = railRowTitle(summary) || id
			const running = summary.running === true
			const stamp = railCardStamp(summary.updatedAt)
			const words = railWords()
			return {
				title,
				meta: stamp === '' ? (running ? words.running : '') : `${running ? `${words.running} · ` : ''}${stamp}`,
				where: railCardFolder(summary.cwd),
			}
		}

		/**
		 * Take the summary call down. A card that leaves while its line is being
		 * written is a conversation the host has no reader for: the fetch is
		 * aborted, which closes that connection, and the answer is dropped rather
		 * than written onto whatever card stands there next.
		 */
		function cancelRailCardNote() {
			railCardAsk = ''
			if (railCardCall !== null) {
				railCardCall.abort()
				railCardCall = null
			}
		}

		/**
		 * Ask the host what this Session is working on, and write the answer onto
		 * the card if it is still the card that asked.
		 *
		 * The line is the one thing on the card that is not in the Session list,
		 * so it is asked for rather than read, and the card is drawn without it
		 * meanwhile: the pointer is already resting on the row, and three lines
		 * that are true now beat four in a second. The answer is cached per
		 * Session and language, because a pointer crossing a panel raises the
		 * same card over and over and each raise is a model call over a conversation.
		 * @param id - the Session the card is drawn for.
		 * @param language - the language the shell is read in.
		 */
		function askRailCardNote(id, language) {
			const key = `${language}\u0000${id}`
			// A card is redrawn on every pass over the list — a title landing late,
			// the open Session moving — and each of those passes is the same
			// question about the same Session. Only one is asked: a call already in
			// flight for this key is left to finish rather than aborted and started
			// again, which would restart the model call on every store change.
			if (railCardAsk === key) return
			cancelRailCardNote()
			const cached = RAIL_CARD_NOTES.get(key)
			if (cached !== undefined) {
				railCardNote = cached
				railCardLine('note', cached)
				if (railCardRow !== null) paintRailCard(railCardRow)
				return
			}
			if (TUNING.railCardNote !== 1) return
			const call = new AbortController()
			railCardCall = call
			railCardAsk = key
			void (async () => {
				let text = ''
				try {
					const response = await window.fetch(RAIL_CARD_ROUTE, {
						method: 'POST',
						headers: { 'content-type': 'application/json' },
						body: JSON.stringify({ session: id, language }),
						signal: call.signal,
					})
					if (response.ok) {
						const answer = await response.json()
						if (typeof answer?.brief === 'string') text = answer.brief
					}
				} catch (error) {
					// Offline, aborted, refused: the card is complete without this
					// line, and a card is not a place to report a failed model call.
					text = ''
				}
				if (railCardCall === call) railCardCall = null
				if (railCardAsk === key) railCardAsk = ''
				if (call.signal.aborted || text === '') return
				RAIL_CARD_NOTES.set(key, text)
				while (RAIL_CARD_NOTES.size > RAIL_CARD_NOTE_LIMIT) {
					RAIL_CARD_NOTES.delete(RAIL_CARD_NOTES.keys().next().value)
				}
				// The pointer may have moved on while the line was being written,
				// and the row it moved to is a different Session: the line belongs
				// to the card that asked, so it is written only onto that one.
				if (railCardRow === null || railCardRow.getAttribute(RAIL_ROW_SESSION) !== id) return
				if (railCard.getAttribute('data-purifier-note') !== key) return
				railCardNote = text
				railCardLine('note', text)
				paintRailCard(railCardRow)
			})()
		}

		/**
		 * Draw the card for one row. A row is a title, a state and a time, which
		 * is what the expanded list also says; the card is where the full title,
		 * the folder and the model-written line can breathe.
		 * @param row - the row the pointer came to rest on.
		 */
		function showRailCard(row) {
			const id = row.getAttribute(RAIL_ROW_SESSION) ?? ''
			const summary = railListStore?.getSnapshot?.()?.byId?.[id]
			if (summary == null) return
			if (railCard === null) {
				railCard = document.createElement('div')
				railCard.className = RAIL_CARD_CLASS
				railCard.setAttribute('role', 'tooltip')
				for (const line of RAIL_CARD_LINES) {
					const node = document.createElement('p')
					node.className = `${RAIL_CARD_CLASS}-${line}`
					railCardLines[line] = node
					railCard.appendChild(node)
				}
				document.body.appendChild(railCard)
			}
			const lines = railCardKnown(summary, id)
			for (const line of ['title', 'meta', 'where']) railCardLine(line, lines[line])
			railCard.setAttribute('data-purifier-state', summary.running === true ? 'running' : 'idle')
			railCardRow = row
			// A card that is raised again for the Session it was already describing
			// keeps the line it has: the summary is about the Session, not about this
			// raise of the card, and a pointer that leaves and comes back has not
			// made the conversation different.
			const language = railLanguage().toLowerCase().startsWith('zh') ? 'zh' : 'en'
			if (railCardNote !== '' && railCard.getAttribute('data-purifier-note') === `${language}\u0000${id}`) {
				railCardLine('note', railCardNote)
			} else {
				railCardNote = ''
				railCardLine('note', '')
				railCard.setAttribute('data-purifier-note', `${language}\u0000${id}`)
				askRailCardNote(id, language)
			}
			// The card has to be laid out before it is measured: a box read while
			// `display: none` is a zero, and a card at the foot of the panel would
			// be placed as if it had no height and then hang off the window.
			railCard.style.display = 'flex'
			paintRailCard(row)
		}

		/** Take the card down: the pointer left, the list moved, or the panel did. */
		function hideRailCard() {
			window.clearTimeout(railCardTimer)
			railCardTimer = 0
			railCardRow = null
			railCardNote = ''
			cancelRailCardNote()
			if (railCard !== null) railCard.style.display = 'none'
		}

		/**
		 * Arm the card for a row. The pointer has to rest there: a panel is a
		 * column of 32px rows, and a card that opened on the way past would
		 * flicker over every one of them.
		 * @param row - the row the pointer entered.
		 */
		function armRailCard(row) {
			window.clearTimeout(railCardTimer)
			railCardTimer = window.setTimeout(() => {
				railCardTimer = 0
				showRailCard(row)
			}, RAIL_CARD_DELAY)
		}

		/**
		 * Repaint the card if it is up, so a knob that moves the rail moves it too.
		 */
		function repaintRailCard() {
			if (railCard !== null && railCardRow !== null && railCard.style.display !== 'none') paintRailCard(railCardRow)
		}

