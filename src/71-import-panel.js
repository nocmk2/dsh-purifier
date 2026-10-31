		/* --------------------------------------------------------- the import */

		/**
		 * The import panel: the foot of this bundle's configuration page, and
		 * the only place in the shell where a conversation that happened in
		 * *another* coding agent becomes a Session of this one.
		 *
		 * It is a page and not a command because an import is a choice made by
		 * reading: which agent, which conversation, and — for a session whose
		 * project has moved or is gone — which of this profile's projects to
		 * file it under. Each of those is a list to look at, and the browser
		 * half draws it.
		 *
		 * What the browser half does *not* do is read anything. The transcript
		 * trees belong to the host, the Session log is written by the host's
		 * persistence seam, and this half sends one request and draws what comes
		 * back. The one thing it owns is what happens after a write lands: the
		 * shell's session list is refreshed, so the session the user just
		 * imported is in the sidebar rather than only in this panel.
		 */

		/** The route the host registers the import surface under. */
		const IMPORT_ROUTE = '/purifier/import'

		/** The panel's own class prefix; its elements and rules share it. */
		const IMPORT_CLASS = 'dsh-purifier-import'

		/**
		 * The two services the panel leans on after an import, as the shell
		 * exposes them: the Session list, which knows how to re-read itself, and
		 * the workspace navigation, which knows how to open a session by id.
		 * Both are peers that may mount after this bundle, so they arrive through
		 * `inject` and are read at the moment they are used.
		 */
		const IMPORT_SHELL = { sessions: null, workspace: null }

		/**
		 * One request, and the JSON it answers with, or null. A page whose host
		 * has no such route, or a fetch that fails, is answered as "nothing" —
		 * the panel says it could not read, which is the truth, rather than
		 * throwing a rejection nobody is waiting for.
		 * @param body - the request body, serialized as JSON.
		 * @returns the answer, or null.
		 */
		async function importAsk(body) {
			if (typeof window === 'undefined' || typeof window.fetch !== 'function') return null
			try {
				const response = await window.fetch(IMPORT_ROUTE, {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify(body),
				})
				if (response.ok !== true) return null
				return await response.json()
			} catch {
				return null
			}
		}

		/**
		 * The panel's words, in the reader's language. They are this fragment's
		 * own rather than the knob table's: the panel names the other agents on
		 * this machine, and an agent's name is a proper noun that does not
		 * translate.
		 */
		const IMPORT_COPY = {
			en: {
				title: 'Import a session',
				note: 'Read a conversation another coding agent kept on this machine, and open it here as a Session of this harness — its turns become the context the next reply is written against.',
				rescan: 'Scan again',
				scanning: 'Scanning…',
				scanHint: 'Reading the sessions the other agents kept on this machine — this can take a moment…',
				unavailable: 'Nothing to read: this page could not reach the host’s importer.',
				empty: 'No sessions found.',
				target: 'File the import under',
				ownDir: 'the directory the session ran in',
				pick: 'a project of this profile…',
				import: 'Import',
				importing: 'Importing…',
				open: 'Open',
				imported: (title, count) => `Imported “${title}” — ${count} messages, and it is in the session list now.`,
				refused: (reason) => `The import did not happen: ${reason}.`,
				ready: (agent, count) => `${agent} has ${count} sessions; showing the newest.`,
				pickRow: (title) => `Select “${title}”`,
				selectAll: (count) => `Select all (${count})`,
				clearAll: 'Clear all',
				importPicked: (count) => `Import ${count} selected`,
				batching: (at, count) => `Importing ${at} of ${count}…`,
				batched: (ok, count, reason) => (ok === count
					? `Imported all ${count} sessions, and they are in the session list now.`
					: `Imported ${ok} of ${count} sessions; the first that did not happen said: ${reason}.`),
				count: (n) => `${n} msg`,
				ago: (text) => text,
			},
			zh: {
				title: '导入会话',
				note: '把本机其他编程 agent 的会话读进来，在这里开成一个 DSH 会话——它原本的对话会成为下一轮回答所依据的上下文。',
				rescan: '重新扫描',
				scanning: '扫描中…',
				scanHint: '正在读取本机其他 agent 的会话，可能要等一会儿…',
				unavailable: '读不到内容：这个页面联系不上宿主机的导入接口。',
				empty: '没有找到会话。',
				target: '导入到',
				ownDir: '会话原来所在的目录',
				pick: '选一个本配置里的项目…',
				import: '导入',
				importing: '导入中…',
				open: '打开',
				imported: (title, count) => `已导入「${title}」——${count} 条消息，已经出现在会话列表里。`,
				refused: (reason) => `没有导入成功：${reason}。`,
				ready: (agent, count) => `${agent} 共 ${count} 个会话，这里显示最新的。`,
				pickRow: (title) => `选中「${title}」`,
				selectAll: (count) => `全选（${count}）`,
				clearAll: '取消全选',
				importPicked: (count) => `导入所选的 ${count} 个`,
				batching: (at, count) => `正在导入第 ${at} 个，共 ${count} 个…`,
				batched: (ok, count, reason) => (ok === count
					? `已导入全部 ${count} 个会话，已经出现在会话列表里。`
					: `导入了 ${ok} 个，共 ${count} 个；第一个没成功的原因：${reason}。`),
				count: (n) => `${n} 条`,
				ago: (text) => text,
			},
		}

		/**
		 * How long ago, in the reader's language and at a glance: minutes, hours,
		 * days. The panel is a list of other agents' history, where the exact
		 * minute a session was last used is noise.
		 * @param at - the time in epoch milliseconds, or 0 when unknown.
		 * @param language - the language the panel is drawn in.
		 * @returns the phrase, or the empty string when there is no time.
		 */
		function importAgo(at, language) {
			if (!Number.isFinite(at) || at <= 0) return ''
			const minutes = Math.max(0, Math.round((Date.now() - at) / 60000))
			if (minutes < 1) return language === 'zh' ? '刚刚' : 'just now'
			if (minutes < 60) return language === 'zh' ? `${minutes} 分钟前` : `${minutes}m ago`
			const hours = Math.round(minutes / 60)
			if (hours < 24) return language === 'zh' ? `${hours} 小时前` : `${hours}h ago`
			const days = Math.round(hours / 24)
			if (days < 30) return language === 'zh' ? `${days} 天前` : `${days}d ago`
			return new Date(at).toISOString().slice(0, 10)
		}

		/**
		 * One session row's second line: where it ran, when it was last used, and
		 * how much of it there is. Every part is optional, because the agents
		 * differ in what they record — Cursor's CLI writes no time at all, Codex's
		 * index no message count — and a missing part is left out rather than
		 * filled with a zero.
		 * @param session - the row as the host listed it.
		 * @param language - the language the panel is drawn in.
		 * @returns the line.
		 */
		function importMeta(session, language) {
			const strings = IMPORT_COPY[language] ?? IMPORT_COPY.en
			const parts = []
			if (typeof session.cwd === 'string' && session.cwd !== '') parts.push(session.cwd)
			const ago = importAgo(session.updatedAt, language)
			if (ago !== '') parts.push(ago)
			if (Number.isFinite(session.messages) && session.messages > 0) parts.push(strings.count(session.messages))
			return parts.join(' · ')
		}

		/**
		 * The ring that turns while the panel is waiting on the host.
		 *
		 * A scan walks every other agent's transcript tree, so it is the one
		 * thing this panel does that is not over by the next frame. The ring is
		 * the shell's own spinner — a track at a quarter ink under an arc that
		 * both turns and lengthens — drawn at the 12px the scan's line box can
		 * hold, so the wait reads the same in the bar, in the foot's status
		 * line, and in the rail's running rows above.
		 * @returns the ring, hidden from a reader that cannot see it.
		 */
		function importSpin() {
			return jsx('span', {
				className: `${IMPORT_CLASS}-spin`,
				'aria-hidden': 'true',
				children: jsx('svg', {
					className: `${IMPORT_CLASS}-spinRing`,
					viewBox: '0 0 24 24',
					width: 12,
					height: 12,
					focusable: 'false',
					children: [
						jsx('circle', { className: `${IMPORT_CLASS}-spinTrack`, cx: 12, cy: 12, r: 9 }, 'track'),
						jsx('circle', { className: `${IMPORT_CLASS}-spinArc`, cx: 12, cy: 12, r: 9 }, 'arc'),
					],
				}, 'ring'),
			}, 'spin')
		}

		/**
		 * Three rows of the list's own shape, for the first scan.
		 *
		 * A scan that has not answered yet has nothing to draw, and an empty
		 * list under a spinner is a panel that appears to have finished with
		 * nothing. The bones hold the lines the rows will take — a tick, a
		 * title, a place-and-age line, a button — so the panel opens at close
		 * to the height it will keep, and they say nothing at all, because a
		 * reader who cannot see them already has the status line's sentence.
		 * @returns the placeholder rows.
		 */
		function importBones() {
			return jsx('div', {
				className: `${IMPORT_CLASS}-skeleton`,
				'data-import': 'skeleton',
				'aria-hidden': 'true',
				children: [0, 1, 2].map((at) => jsxs('div', {
					className: `${IMPORT_CLASS}-bone`,
					children: [
						jsx('span', { className: `${IMPORT_CLASS}-boneTick` }, 'tick'),
						jsxs('span', {
							className: `${IMPORT_CLASS}-boneText`,
							children: [
								jsx('span', { className: `${IMPORT_CLASS}-boneLine`, 'data-line': 'title' }, 'title'),
								jsx('span', { className: `${IMPORT_CLASS}-boneLine`, 'data-line': 'meta' }, 'meta'),
							],
						}, 'text'),
						jsx('span', { className: `${IMPORT_CLASS}-boneGo` }, 'go'),
					],
				}, `bone-${at}`)),
			}, 'skeleton')
		}

		/**
		 * The panel itself.
		 *
		 * It reads once when it appears — a scan is the host's work, and the page
		 * has just been opened by someone who wants to see the list — and again
		 * whenever the user asks. Everything else is local: choosing an agent is
		 * a filter over what the scan already returned, and an import is one
		 * request.
		 * @param props - the form's own view, which carries the knobs and the
		 *   language the panel is drawn in.
		 * @returns the panel, or null when the knob has it off.
		 */
		function ImportPanel(props) {
			const language = props.language
			const strings = IMPORT_COPY[language] ?? IMPORT_COPY.en
			const enabled = props.view.value('importEnabled') === 1
			const [sources, setSources] = useState(null)
			const [agent, setAgent] = useState('')
			const [busy, setBusy] = useState('')
			const [note, setNote] = useState('')
			const [failed, setFailed] = useState(false)
			const [done, setDone] = useState(null)
			const [target, setTarget] = useState('')
			const [scanning, setScanning] = useState(false)
			// The sessions ticked for a batch, by id, in the agent the list shows.
			const [picked, setPicked] = useState([])
			const targetId = `${props.view.formId}-import-target`
			const allId = `${props.view.formId}-import-all`
			/**
			 * Read what the other agents have. The panel keeps the last answer
			 * while a new one is in flight, so pressing "scan again" does not blank
			 * the list the user is reading.
			 */
			const scan = async () => {
				setScanning(true)
				const answer = await importAsk({ action: 'list' })
				setScanning(false)
				if (answer === null || answer.ok !== true || !Array.isArray(answer.agents)) {
					setSources([])
					setFailed(true)
					setNote(strings.unavailable)
					return
				}
				const available = answer.agents.filter((entry) => entry.available && entry.sessions.length > 0)
				setSources(available)
				setPicked([])
				setFailed(false)
				setNote(available.length === 0 ? strings.empty : '')
				setAgent((current) => (available.some((entry) => entry.id === current) ? current : available[0]?.id ?? ''))
			}
			useEffect(() => {
				if (!enabled) return undefined
				scan()
				return undefined
				// The scan is the page's own act, and it is re-run only when the
				// panel is switched on or the reader's language moves under it.
			}, [enabled, language])
			if (!enabled) return null
			const current = (sources ?? []).find((entry) => entry.id === agent) ?? null
			const workspaces = IMPORT_SHELL.workspaces?.() ?? []
			// Waiting is wider than `scanning`: on the panel's first pass the
			// effect has not asked yet, and a list with nothing in it and no word
			// about why is the state this loading face exists to replace. Once the
			// host has answered, `sources` is an array even when it is empty, so
			// "nothing found" and "still reading" stay two different faces.
			const waiting = sources === null || scanning
			// The rows the master tick speaks for: the ones on screen, which is the
			// set the foot's batch acts on. The agent's history is longer than the
			// list — the listing carries its newest twenty-five — so a tick that
			// meant "all twelve" would promise rows nothing here can name.
			const rowIds = (current?.sessions ?? []).map((session) => session.id)
			const allTicked = rowIds.length > 0 && rowIds.every((id) => picked.includes(id))
			/**
			 * The one request an import is, for one session.
			 * @param session - the row to import.
			 * @returns the host's answer, or null.
			 */
			const ask = (session) => importAsk({
				action: 'import',
				agent: session.agent,
				id: session.id,
				...(target === '' ? {} : { project: target }),
			})
			/**
			 * Import one session, then put it where the user can see it: the
			 * shell's own list is re-read, because a Session written by this bundle
			 * is not one the shell watched being created.
			 */
			const run = async (session) => {
				setBusy(session.id)
				setDone(null)
				const answer = await ask(session)
				setBusy('')
				if (answer === null || answer.ok !== true) {
					setFailed(true)
					setNote(strings.refused(answer?.reason ?? 'unreachable'))
					return
				}
				setFailed(false)
				setDone({ id: answer.sessionId, title: answer.title || session.title })
				setNote(strings.imported(answer.title || session.title, answer.messages ?? session.messages))
				try {
					await IMPORT_SHELL.sessions?.refresh?.()
				} catch {
					// A list that cannot re-read itself is a list that shows up on
					// the next load; the import itself has already happened.
				}
			}
			/**
			 * Import every ticked session, one request at a time and in the order
			 * the list shows them — the route writes one Session per request, and a
			 * batch is that route asked again rather than a second surface. A
			 * refusal does not stop the batch: the rest are still worth bringing
			 * over, and the note at the end says how many landed and why the first
			 * that did not, did not. The shell's list is re-read once, at the end.
			 */
			const runPicked = async () => {
				const queue = (current?.sessions ?? []).filter((session) => picked.includes(session.id))
				if (queue.length === 0) return
				setBusy('batch')
				setDone(null)
				setFailed(false)
				let landed = 0
				let refusal = ''
				let last = null
				for (const [index, session] of queue.entries()) {
					setNote(strings.batching(index + 1, queue.length))
					const answer = await ask(session)
					if (answer === null || answer.ok !== true) {
						if (refusal === '') refusal = answer?.reason ?? 'unreachable'
						continue
					}
					landed += 1
					last = { id: answer.sessionId, title: answer.title || session.title }
				}
				setBusy('')
				setPicked([])
				setDone(last)
				setFailed(landed < queue.length)
				setNote(strings.batched(landed, queue.length, refusal))
				if (landed === 0) return
				try {
					await IMPORT_SHELL.sessions?.refresh?.()
				} catch {
					// As for one import: the Sessions are written either way.
				}
			}
			/** Tick or untick one session for the batch. */
			const toggle = (id) => setPicked((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]))
			/**
			 * The master tick above the rows: every row the list is showing, or —
			 * when it already holds them all — none of them. It is the batch, made
			 * with one gesture: what it writes is the same `picked` the rows' own
			 * ticks write, so the foot's button and the route behind it never learn
			 * where the batch came from. Half a batch is not "all": a list with two
			 * of seven ticked draws the master unticked, and pressing it finishes the
			 * batch rather than clearing it.
			 */
			const toggleAll = () => setPicked((held) => (rowIds.every((id) => held.includes(id)) ? [] : [...rowIds]))
			return jsxs('section', {
				className: IMPORT_CLASS,
				'data-import': 'panel',
				'aria-busy': waiting ? 'true' : 'false',
				children: [
					jsxs('div', {
						className: `${IMPORT_CLASS}-head`,
						children: [
							jsx('h4', { className: `${IMPORT_CLASS}-title`, children: strings.title }),
							jsx('p', { className: `${IMPORT_CLASS}-note`, children: strings.note }),
						],
					}, 'head'),
					jsxs('div', {
						className: `${IMPORT_CLASS}-bar`,
						children: [
							(sources ?? []).map((entry) => jsxs('button', {
								type: 'button',
								className: `${IMPORT_CLASS}-source`,
								'data-source': entry.id,
								'aria-pressed': entry.id === agent,
								disabled: scanning,
								onClick: () => { setAgent(entry.id); setDone(null); setPicked([]) },
								children: [
									jsx('span', { children: entry.label }, 'label'),
									jsx('span', { className: `${IMPORT_CLASS}-count`, children: String(entry.found) }, 'count'),
								],
							}, entry.id)),
							jsxs('button', {
								type: 'button',
								className: `${IMPORT_CLASS}-scan`,
								'data-busy': waiting ? 'true' : 'false',
								disabled: waiting,
								onClick: () => { scan() },
								children: [
									waiting ? importSpin() : null,
									jsx('span', { children: waiting ? strings.scanning : strings.rescan }, 'label'),
								],
							}, 'scan'),
						],
					}, 'bar'),
					current === null ? null : jsxs('div', {
						className: `${IMPORT_CLASS}-target`,
						children: [
							jsx('label', { htmlFor: targetId, className: `${IMPORT_CLASS}-targetLabel`, children: strings.target }),
							jsxs('select', {
								id: targetId,
								className: `${IMPORT_CLASS}-select`,
								value: target,
								onChange: (event) => setTarget(event.target.value),
								children: [
									jsx('option', { value: '', children: strings.ownDir }, 'own'),
									workspaces.length === 0 ? null : jsx('option', { value: '', disabled: true, children: strings.pick }, 'pick'),
									workspaces.map((workspace) => jsx('option', {
										value: workspace.path,
										children: workspace.path,
									}, workspace.workspaceId)),
								],
							}, 'select'),
						],
					}, 'target'),
					current === null ? null : jsxs('div', {
						className: `${IMPORT_CLASS}-all`,
						'data-import': 'all',
						'data-busy': scanning ? 'true' : 'false',
						children: [
							jsx('input', {
								type: 'checkbox',
								id: allId,
								className: `${IMPORT_CLASS}-pickAll`,
								checked: allTicked,
								disabled: busy !== '',
								onChange: () => { toggleAll() },
							}, 'pickAll'),
							jsx('label', {
								htmlFor: allId,
								className: `${IMPORT_CLASS}-allLabel`,
								children: allTicked ? strings.clearAll : strings.selectAll(rowIds.length),
							}, 'label'),
						],
					}, 'all'),
					sources === null ? importBones() : jsx('ul', {
						className: `${IMPORT_CLASS}-list`,
						'data-busy': scanning ? 'true' : 'false',
						children: (current?.sessions ?? []).map((session) => jsxs('li', {
							className: `${IMPORT_CLASS}-row`,
							'data-agent': current.id,
							'data-session': session.id,
							children: [
								jsx('input', {
									type: 'checkbox',
									className: `${IMPORT_CLASS}-pick`,
									checked: picked.includes(session.id),
									disabled: busy !== '',
									'aria-label': strings.pickRow(session.title),
									onChange: () => toggle(session.id),
								}, 'pick'),
								jsxs('span', {
									className: `${IMPORT_CLASS}-rowText`,
									children: [
										jsx('span', {
											className: `${IMPORT_CLASS}-rowTitle`,
											title: session.cwd ?? '',
											children: session.title,
										}, 'title'),
										jsx('span', {
											className: `${IMPORT_CLASS}-rowMeta`,
											children: importMeta(session, language),
										}, 'meta'),
									],
								}, 'text'),
								jsx('button', {
									type: 'button',
									className: `${IMPORT_CLASS}-go`,
									disabled: busy !== '',
									onClick: () => { run(session) },
									children: busy === session.id ? strings.importing : strings.import,
								}, 'go'),
							],
						}, `${current.id}:${session.id}`)),
					}, 'list'),
					jsxs('div', {
						className: `${IMPORT_CLASS}-foot`,
						children: [
							jsxs('span', {
								className: `${IMPORT_CLASS}-status`,
								'data-state': waiting ? 'busy' : failed ? 'failed' : done === null ? 'idle' : 'done',
								role: 'status',
								children: [
									waiting ? importSpin() : null,
									jsx('span', {
										className: `${IMPORT_CLASS}-statusText`,
										children: waiting
											? strings.scanHint
											: note === '' && current !== null ? strings.ready(current.label, current.found) : note,
									}, 'text'),
								],
							}, 'status'),
							picked.length === 0 ? null : jsx('button', {
								type: 'button',
								className: `${IMPORT_CLASS}-batch`,
								disabled: busy !== '',
								onClick: () => { runPicked() },
								children: strings.importPicked(picked.length),
							}, 'batch'),
							done === null ? null : jsx('button', {
								type: 'button',
								className: `${IMPORT_CLASS}-open`,
								onClick: () => {
									try {
										IMPORT_SHELL.workspace?.openSession?.(done.id)
									} catch {
										// A shell that will not open it still has it in the
										// list, which is where the user found it.
									}
								},
								children: strings.open,
							}, 'open'),
						],
					}, 'foot'),
				],
			})
		}

		/**
		 * The two services the panel uses after an import, taken apart from each
		 * other: a shell whose session list can be re-read is still worth having
		 * when nothing can be opened, and the other way round. The workspaces
		 * reader answers with the profile's projects, which is what the target
		 * menu offers.
		 * @param ctx - client root context.
		 */
		function installImportServices(ctx) {
			ctx.inject(['sessions'], (scoped) => {
				IMPORT_SHELL.sessions = scoped.get('sessions') ?? null
				scoped.effect(() => () => { IMPORT_SHELL.sessions = null }, 'purifier: import session list')
			})
			ctx.inject(['workspaces'], (scoped) => {
				const store = scoped.get('workspaces')?.list
				IMPORT_SHELL.workspaces = typeof store?.getSnapshot === 'function'
					? () => {
						const snapshot = store.getSnapshot()
						const items = Array.isArray(snapshot?.items) ? snapshot.items : []
						return items
							.filter((item) => typeof item?.path === 'string' && item.path !== '')
							.map((item) => ({ workspaceId: item.workspaceId, path: item.path }))
					}
					: null
				scoped.effect(() => () => { IMPORT_SHELL.workspaces = null }, 'purifier: import projects')
			})
			ctx.inject(['uiWorkspace'], (scoped) => {
				const workspace = scoped.get('uiWorkspace')
				IMPORT_SHELL.workspace = typeof workspace?.openSession === 'function' ? workspace : null
				scoped.effect(() => () => { IMPORT_SHELL.workspace = null }, 'purifier: import navigation')
			})
		}

		/**
		 * The panel is a setup rather than an effect, for the same reason the form
		 * is: it waits for services the shell may mount later.
		 */
		feature({ id: 'import-panel', setup: installImportServices })
