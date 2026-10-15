		/* ------------------------------------------------------------ the notices */

		/**
		 * A Session that needs the reader says so outside the window.
		 *
		 * Everything this bundle draws about running work — the row's light, the
		 * group's glyph, the rail's tile — is drawn on the page, and a page is only
		 * read while it is in front. The moment that matters most is the one where
		 * it is not: a task handed to the agent is a task the reader walked away
		 * from, and an agent that stops on an approval or a question is waiting on
		 * someone who is not looking. So two transitions raise a system
		 * notification while the window is not the one in front — a Session that
		 * stops running, and a Session that starts waiting on the reader — and a
		 * click on it brings the window back to that Session.
		 *
		 * The state is the shell's own: `uiSession.sessionStatus`, the same map its
		 * sidebar draws the running dot, the pending badge and the unread mark from.
		 * Nothing here decides what "running" or "waiting" means. Only top-level
		 * Sessions speak — the ids the Session list names — because a subagent or
		 * one of the engine's workers finishing is a step of the task, not the end
		 * of it, and a run that fans out to eight workers is one notice, not nine.
		 *
		 * The first snapshot is a baseline rather than news: a page that opens onto
		 * a Session already waiting for an approval has its reader looking at it.
		 */

		/** The tag a notice carries, per Session, so a newer one replaces the last. */
		const NOTIFY_TAG = 'dsh-purifier'

		/**
		 * The notices, as one record. `seen` is null until the first snapshot has
		 * been read, which is what makes that snapshot a baseline.
		 */
		const notice = {
			/** The Session list, for names and for which Sessions are top-level. */
			sessions: null,
			/** The shell's workspace face: the navigation a click takes. */
			workspace: null,
			/** What each top-level Session was last seen doing, by id. */
			seen: null,
			/** The notices on screen, by Session id, so the window coming back can take them down. */
			shown: new Map(),
		}

		/**
		 * Whether the reader is somewhere else: the page is hidden, or the window
		 * holding it is not the one with the focus. A reader looking at another
		 * Session in this same window is not away — the shell's own unread mark is
		 * on the row beside them, and a notice on top of it would be noise.
		 * @returns whether a notice would reach someone who cannot see the page.
		 */
		function noticeAway() {
			if (document.visibilityState === 'hidden') return true
			return typeof document.hasFocus === 'function' && document.hasFocus() === false
		}

		/**
		 * What a notice says, in the shell's language. The kinds are the pending
		 * interaction domains the shell itself registers — an approval, a question,
		 * a plan put up for review — plus the one this record adds: a Session that
		 * stopped running. A domain this build does not know still gets a sentence.
		 * @param kind - the interaction's kind, or `finished`.
		 * @param interaction - the pending interaction, when there is one.
		 * @returns the notice's body.
		 */
		function noticeBody(kind, interaction) {
			const tool = typeof interaction?.toolName === 'string' && interaction.toolName !== '' ? interaction.toolName : ''
			if (FORM_LANGUAGE === 'zh') {
				if (kind === 'finished') return '已完成，轮到你了'
				if (kind === 'approval') return tool === '' ? '等待你的审批' : `等待你审批 ${tool}`
				if (kind === 'question') return '有个问题在等你回答'
				if (kind === 'plan-review') return '有份计划在等你审阅'
				return '在等你处理'
			}
			if (kind === 'finished') return 'Finished — your turn'
			if (kind === 'approval') return tool === '' ? 'Waiting for your approval' : `Waiting for you to approve ${tool}`
			if (kind === 'question') return 'Has a question for you'
			if (kind === 'plan-review') return 'Has a plan for you to review'
			return 'Waiting for you'
		}

		/**
		 * The name a notice is titled with: the Session's own label in the list,
		 * which is what the reader will look for when the window comes back.
		 * @param id - the Session.
		 * @returns the title.
		 */
		function noticeTitle(id) {
			const row = notice.sessions?.list?.getSnapshot?.()?.byId?.[id]
			const label = typeof row?.displayTitle === 'string' ? row.displayTitle.trim() : ''
			if (label !== '') return label
			return FORM_LANGUAGE === 'zh' ? '会话' : 'Session'
		}

		/**
		 * Take every notice this page raised off the screen. They were for a
		 * reader who was away; one who is back reads the page instead.
		 */
		function noticeClear() {
			for (const shown of notice.shown.values()) {
				try {
					shown.close?.()
				} catch {
					// A notice the platform already took down has nothing to close.
				}
			}
			notice.shown.clear()
		}

		/**
		 * Raise one notice, if the reader is away and the switch is on.
		 *
		 * The platform asks for permission once; a page whose permission is still
		 * undecided asks then, and a refusal is final — nothing here asks twice or
		 * falls back to anything louder. A click brings the window forward and opens
		 * the Session through the shell's own navigation, the call a row makes.
		 * @param id - the Session the notice is about.
		 * @param kind - the interaction's kind, or `finished`.
		 * @param interaction - the pending interaction, when there is one.
		 */
		function noticeRaise(id, kind, interaction) {
			if (TUNING.notifyEnabled !== 1) return
			if (!noticeAway()) return
			const Notice = window.Notification
			if (typeof Notice !== 'function') return
			const post = () => {
				let shown = null
				try {
					shown = new Notice(noticeTitle(id), { body: noticeBody(kind, interaction), tag: `${NOTIFY_TAG}:${id}` })
				} catch (error) {
					// A platform that will not construct a notice — an insecure page, a
					// worker-only API — is a platform without notices, not a failure.
					console.warn('purifier: a notice could not be raised', error)
					return
				}
				notice.shown.set(id, shown)
				shown.onclick = () => {
					try {
						window.focus?.()
					} catch {
						// Focus is the platform's to grant; the navigation still runs.
					}
					try {
						notice.workspace?.openSession?.(id)
					} catch (error) {
						console.warn('purifier: a notice could not open its Session', error)
					}
					shown.close?.()
					if (notice.shown.get(id) === shown) notice.shown.delete(id)
				}
				shown.onclose = () => {
					if (notice.shown.get(id) === shown) notice.shown.delete(id)
				}
			}
			if (Notice.permission === 'granted') {
				post()
				return
			}
			if (Notice.permission !== 'default' || typeof Notice.requestPermission !== 'function') return
			Promise.resolve(Notice.requestPermission()).then((answer) => {
				if (answer === 'granted') post()
			}, () => {})
		}

		/**
		 * Read the shell's Session status and raise what changed.
		 *
		 * A waiting interaction outranks a finished turn, because it is what the
		 * reader has to act on: a Session that stops running *because* it is waiting
		 * on an approval is a Session waiting on an approval. An interaction is news
		 * once — the next one in the same Session is a new object and news again,
		 * which is what a run of approvals is.
		 * @param status - the shell's Session status store.
		 */
		function noticeRead(status) {
			const snapshot = status?.getSnapshot?.()
			const list = notice.sessions?.list?.getSnapshot?.()
			if (!(snapshot instanceof Map) || list === null || list === undefined) return
			const top = new Set(Array.isArray(list.ids) ? list.ids : [])
			const next = new Map()
			for (const [id, entry] of snapshot) {
				if (!top.has(id) || list.byId?.[id]?.origin === 'subagent') continue
				next.set(id, { running: entry?.running === true, pending: entry?.pendingInteraction ?? null })
			}
			const before = notice.seen
			notice.seen = next
			if (before === null) return
			for (const [id, now] of next) {
				const was = before.get(id)
				if (now.pending !== null) {
					if (was === undefined || was.pending !== now.pending) noticeRaise(id, typeof now.pending.kind === 'string' ? now.pending.kind : '', now.pending)
					continue
				}
				if (was !== undefined && was.running && !now.running) noticeRaise(id, 'finished', null)
			}
		}

		/**
		 * Follow the shell's Session status for as long as the bundle is mounted.
		 * The three services are peers that may mount after this bundle does, so
		 * the watch starts when they arrive; until then there is nothing to read
		 * and nothing to say.
		 * @param ctx - client root context.
		 * @returns the disposer dropping the window watch and every notice raised.
		 */
		function installNotices(ctx) {
			if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}
			const onBack = () => { noticeClear() }
			window.addEventListener('focus', onBack)
			ctx.inject(['uiSession', 'sessions', 'uiWorkspace'], (scoped) => {
				const status = scoped.get('uiSession')?.sessionStatus
				notice.sessions = scoped.get('sessions') ?? null
				notice.workspace = scoped.get('uiWorkspace') ?? null
				if (status === null || status === undefined || typeof status.subscribe !== 'function') return
				scoped.effect(() => {
					notice.seen = null
					noticeRead(status)
					const stop = status.subscribe(() => { noticeRead(status) })
					return () => {
						stop()
						notice.seen = null
						notice.sessions = null
						notice.workspace = null
					}
				}, 'purifier: session notices')
			})
			return () => {
				window.removeEventListener('focus', onBack)
				noticeClear()
			}
		}

		feature({
			id: 'notices',
			effects: [{ label: 'purifier: notices', build: installNotices }],
		})
