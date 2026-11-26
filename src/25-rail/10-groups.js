		/* ------------------------------------------- the folders in the rail */

		/**
		 * The rail's own directory. Rail state renders the browsing region's two
		 * controls and nothing else — the shell keeps the Session list out of a
		 * collapsed column on purpose — so the rail is a stack of glyphs over a
		 * hole the height of the window, and neither what is running nor what was
		 * being read is on screen. That is the one thing a collapse should not
		 * cost: the list is what a reader collapses *to* reach.
		 *
		 * The list the shell groups by folder is drawn as folders: one Workspace
		 * per row, carrying only the shell's own folder glyph and the two states
		 * a folder can be in — it contains the open Session, or it contains work
		 * that is running. The Sessions themselves are one hover to the right, in
		 * a panel dressed from the same numbers as the shell's expanded rows: the
		 * leading 16px status cell, the 14px title, the 10px time, the same 32px
		 * row and the same 12px radius. A reader who collapsed the column to get
		 * the list is handed the list, not a second way of reading it.
		 *
		 * Everything comes from stores the Client already holds: the Session list
		 * gives titles, running flags and times; the Workspace registry gives the
		 * folders and their membership, plus the archive set and the pin order the
		 * shell's own list uses. The folders live in `document.body` and are moved
		 * over the region's own list area with `transform`, the way the loading
		 * orbs are: the region's children are React's, and appending to them would
		 * fight reconciliation.
		 */
		const RAIL_LIST_CLASS = 'dsh-purifier-rail-list'
		/**
		 * The empty box the shell leaves under the region's two controls, and the
		 * region itself.
		 *
		 * The list area answers to a data attribute of its own (`data-sidebar-list-area`),
		 * which is one hop instead of two and does not depend on two packages' local
		 * class names agreeing; it is asked for first, and the older shells that
		 * predate the attribute still answer through the class chain — both are
		 * scoped to the sidebar column, so neither can pick up another column's list.
		 */
		const RAIL_LIST_AREA = `${RAIL_COLUMN} [data-sidebar-list-area], ${RAIL_COLUMN} [class*='_regionArea'] [class*='_listArea']`
		const RAIL_LIST_REGION = `${RAIL_COLUMN} [class*='_regionArea']`

		/** One folder: the Workspace key, and the three states a folder can wear. */
		const RAIL_FOLDER_CLASS = 'dsh-purifier-rail-folder'
		const RAIL_FOLDER_KEY = 'data-purifier-folder'
		const RAIL_FOLDER_RUNNING = 'data-purifier-running'
		const RAIL_FOLDER_CURRENT = 'data-purifier-current'
		const RAIL_FOLDER_OPENED = 'data-purifier-open'
		/**
		 * The shell's own two folder glyphs. The closed one is its 16px stroked
		 * folder; the open one is the filled folder-open the expanded list swaps
		 * in, inner tab and all. Copying the paths is what keeps the rail's icon
		 * the same picture as the sidebar's rather than a second drawing of a
		 * folder that nearly matches.
		 */
		const RAIL_GLYPH_CLOSED = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true" stroke-width="1"><path d="M1.50439 3.11059C1.50439 2.55831 1.95211 2.1106 2.50439 2.1106H5.43389C5.67773 2.1106 5.91318 2.19969 6.09593 2.36113L7.71649 3.79265C7.89924 3.95409 8.1347 4.04319 8.3785 4.04319H13.4958C14.0481 4.04319 14.4958 4.4909 14.4958 5.04319V12.8894C14.4958 13.4417 14.0481 13.8894 13.4958 13.8894H2.50439C1.95211 13.8894 1.50439 13.4417 1.50439 12.8894V4.04319V3.11059Z" stroke="currentColor"></path><path d="M3.63501 7.66614H12.3647" stroke="currentColor"></path></svg>'
		const RAIL_GLYPH_OPEN = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.55912 7.93683C2.67584 7.49906 3.0723 7.19446 3.52536 7.19446H13.6491C14.3061 7.19446 14.7846 7.81725 14.6153 8.45209L13.4411 12.856C13.3244 13.2938 12.9279 13.5984 12.4748 13.5984H2.35113C1.69411 13.5984 1.21562 12.9756 1.38489 12.3407L2.55912 7.93683Z" fill="currentColor" opacity="0.16"></path><path d="M13.6491 6.69446C14.6346 6.69453 15.3522 7.62895 15.0983 8.58118L13.9245 12.9845C13.7494 13.6412 13.1539 14.0988 12.4743 14.0988H2.35126C1.36574 14.0988 0.648153 13.1643 0.902044 12.212L2.07587 7.80774C2.25102 7.15128 2.84567 6.69455 3.52509 6.69446H13.6491ZM3.52509 7.69446C3.29865 7.69455 3.10004 7.84674 3.04169 8.06555L1.86786 12.4698C1.78345 12.7872 2.02285 13.0988 2.35126 13.0988H12.4743C12.7007 13.0988 12.8992 12.9463 12.9577 12.7277L14.1325 8.32336C14.2171 8.00598 13.9776 7.69453 13.6491 7.69446H3.52509Z" fill="currentColor"></path><path d="M4.7666 1.90137C5.13227 1.90144 5.48571 2.03525 5.75977 2.27734L7.27246 3.61328C7.36379 3.69382 7.48174 3.73828 7.60352 3.73828H12.3994C13.2276 3.73841 13.8993 4.41005 13.8994 5.23828V6.7168C13.8183 6.70327 13.735 6.69436 13.6494 6.69434H12.8994V5.23828C12.8993 4.96233 12.6754 4.73841 12.3994 4.73828H7.60352C7.23781 4.73828 6.88446 4.60438 6.61035 4.3623L5.09766 3.02637C5.00636 2.94576 4.88838 2.90144 4.7666 2.90137H2.0498C1.77366 2.90137 1.5498 3.12523 1.5498 3.40137V9.78223L0.902344 12.2119C0.648452 13.1642 1.36604 14.0986 2.35156 14.0986H2.0498C1.2214 14.0986 0.549838 13.427 0.549805 12.5986V3.40137C0.549805 2.57294 1.22138 1.90137 2.0498 1.90137H4.7666Z" fill="currentColor"></path></svg>'

		/** The panel a folder opens, and the rows it draws under its own title. */
		const RAIL_FLYOUT_CLASS = 'dsh-purifier-rail-flyout'
		const RAIL_FLYOUT_ID = 'dsh-purifier-rail-flyout'
		const RAIL_FLYOUT_HEAD_CLASS = 'dsh-purifier-rail-flyout-head'
		const RAIL_FLYOUT_ICON_CLASS = 'dsh-purifier-rail-flyout-icon'
		const RAIL_FLYOUT_TITLE_CLASS = 'dsh-purifier-rail-flyout-title'
		const RAIL_ROWS_CLASS = 'dsh-purifier-rail-rows'
		const RAIL_ROW_CLASS = 'dsh-purifier-rail-row'
		const RAIL_ROW_SESSION = 'data-purifier-session'
		const RAIL_ROW_RUNNING = 'data-purifier-running'
		const RAIL_ROW_LEAD_CLASS = 'dsh-purifier-rail-row-lead'
		const RAIL_ROW_BODY_CLASS = 'dsh-purifier-rail-row-body'
		const RAIL_ROW_HEAD_CLASS = 'dsh-purifier-rail-row-head'
		const RAIL_ROW_TITLE_CLASS = 'dsh-purifier-rail-row-title'
		const RAIL_ROW_TIME_CLASS = 'dsh-purifier-rail-row-time'
		const RAIL_ROW_LAST_CLASS = 'dsh-purifier-rail-row-last'
		/** What the last line is: ok, empty, missing, error, timeout, or waiting. */
		const RAIL_ROW_LAST_STATE = 'data-purifier-last-state'
		/** Where the last assistant line is asked for, and how many rows one call may name. */
		const RAIL_LAST_ROUTE = '/purifier/last'
		const RAIL_LAST_BATCH = 24
		/** How far past the panel's box the prefetch reaches, in pixels. */
		const RAIL_LAST_PREFETCH = 140
		/** The client's ceiling for one batch, a little above the host's own. */
		const RAIL_LAST_TIMEOUT = 6000
		/** The shell's running mark, at the size its expanded rows draw it. */
		const RAIL_SPINNER_CLASS = 'dsh-purifier-rail-spinner'
		const RAIL_SPINNER_HTML = `<svg class="${RAIL_SPINNER_CLASS}" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><g class="${RAIL_SPINNER_CLASS}-motion"><circle class="${RAIL_SPINNER_CLASS}-track" cx="12" cy="12" r="9.5"></circle><circle class="${RAIL_SPINNER_CLASS}-arc" cx="12" cy="12" r="9.5"></circle></g></svg>`

		/**
		 * How long the pointer has to settle on a folder before the panel opens, and
		 * how much room it gets to cross the gap into the panel before it closes.
		 * The first number is the rail's own: a column of 32px folders is a target a
		 * pointer crosses on the way to another row, and a panel that opened on the
		 * way past would flash over every one of them — but the wait is short enough
		 * that a pointer which stops on a folder sees the panel arrive in the same
		 * gesture. Once the panel is standing, another folder needs no wait at all:
		 * the panel is already the reader's surface, and following the pointer there
		 * is what makes it feel like one surface rather than a popup per folder.
		 * The grace is the other half of the first number: the panel stands 8px to
		 * the right of the column, so the pointer has to be allowed to leave the
		 * folder before it arrives at the panel.
		 */
		const RAIL_FLYOUT_DELAY = 80
		const RAIL_FLYOUT_GRACE = 180
		/** Stamped once the panel has been placed, so later moves can be eased. */
		const RAIL_FLYOUT_SHOWN = 'data-purifier-shown'

		/** The card a row shows on hover, and the lines it draws. */
		const RAIL_CARD_CLASS = 'dsh-purifier-rail-card'
		const RAIL_CARD_LINES = ['title', 'meta', 'where', 'note']
		/** How long the pointer rests on a row before the card is worth showing. */
		const RAIL_CARD_DELAY = 600
		/** Where the card's summary is asked for. */
		const RAIL_CARD_ROUTE = '/purifier/brief'
		/**
		 * Summaries already given, by Session, in the language they were written
		 * in. A card is raised and dropped dozens of times over one rail — every
		 * pass over a row, every scroll, every knob — and each one is a model
		 * call over a conversation, so the answer is kept rather than asked for
		 * again. Bounded, because a long-lived page hovers a lot of Sessions.
		 */
		const RAIL_CARD_NOTES = new Map()
		/** How many summaries the cache keeps. */
		const RAIL_CARD_NOTE_LIMIT = 32
		/**
		 * The words the rail writes for itself, in the reader's language: the two
		 * card states, the three labels the shell would have localized for us,
		 * and the compact relative-time units its own rows use. Everything else on
		 * screen is the shell's own copy, which is what lets the directory follow
		 * a locale it never translated for.
		 */
		const RAIL_CARD_WORDS = {
			en: {
				running: 'Running',
				idle: 'Idle',
				now: 'now',
				newSession: 'New Session',
				untitled: 'Untitled',
				ungrouped: 'Ungrouped',
				noReply: 'No reply yet',
				logUnavailable: 'Log unavailable',
				readFailed: 'Could not read the log',
				minutes: (n) => `${n}min`,
				hours: (n) => `${n}h`,
				days: (n) => `${n}d`,
				months: (n) => `${n}mo`,
				years: (n) => `${n}y`,
			},
			zh: {
				running: '运行中',
				idle: '空闲',
				now: '刚刚',
				newSession: '新会话',
				untitled: '未命名',
				ungrouped: '未分组',
				noReply: '尚无回复',
				logUnavailable: '日志不可用',
				readFailed: '读取失败',
				minutes: (n) => `${n}分钟`,
				hours: (n) => `${n}小时`,
				days: (n) => `${n}天`,
				months: (n) => `${n}个月`,
				years: (n) => `${n}年`,
			},
		}
		/** The units a "how long ago" is told in, in the shell's own buckets. */
		const RAIL_CARD_UNITS = [
			['day', 86400000],
			['hour', 3600000],
			['minute', 60000],
		]

		/** The directory, once it is on screen, and the folders it currently holds. */
		let railList = null
		const railFolderNodes = new Map()
		/** The groups the last pass derived, which is what a folder node stands for. */
		let railGroups = []
		/** What it reads: the Session list, the Workspace registry, and the open Session. */
		let railListStore = null
		let railWorkspaceStore = null
		let railListSelection = null
		/** How it opens one, and the subscriptions it holds while showing. */
		let railOpen = null
		const railListStops = new Map()
		/** The box the directory was last placed in, as the engine measured it. */
		let railListShape = ''
		/** The Session the directory last drew, which a re-measure brings back into view. */
		let railListCurrent = ''
		/** The Session whose folder the directory last brought into view. */
		let railListRevealed = ''
		/** Whether the global dismissal listeners are already on. */
		let railListWatching = false

		/** The panel, its three fixed parts, and the rows it is currently holding. */
		let railFlyout = null
		let railFlyoutTitle = null
		let railFlyoutRows = null
		const railFlyoutRowsById = new Map()
		let railFlyoutGroup = null
		let railFlyoutAnchor = null
		let railFlyoutPinned = false
		/** The swap animation on screen, so a second turn replaces it instead of stacking. */
		let railFlyoutSwap = null
		let railFlyoutTimer = 0
		let railFlyoutCloseTimer = 0

		/**
		 * The last assistant line, by Session: `{stamp, state, text, at}`. The stamp
		 * is the summary `updatedAt` that asked for it, so a Session that moved is a
		 * miss without a second invalidation channel. The line is a read-through
		 * cache; the route is the source.
		 */
		const railLastCache = new Map()
		let railLastTimer = 0
		let railLastCall = null
		let railLastQueued = false
		/** The ids and stamps one in-flight request is for, so a close can drop them. */
		let railLastRequest = null

		/** The card on screen, its own lines, and the row it belongs to. */
		let railCard = null
		let railCardLines = {}
		let railCardRow = null
		let railCardTimer = 0
		/** The summary call in flight, the Session it is being asked about, and its line. */
		let railCardCall = null
		let railCardAsk = ''
		let railCardNote = ''
		/** The shell's locale, read when a row or a card is drawn rather than followed. */
		let railLocale = null

		/**
		 * The key one group is held under. The ungrouped bucket has no Workspace
		 * id, so it would collide with the empty string in a Map; the attribute
		 * keeps the empty key, and the map uses a character no id can contain.
		 * @param key - the Workspace id, or the empty string.
		 * @returns the map key.
		 */
		function railGroupKey(key) {
			return key === '' ? '\u0000ungrouped' : key
		}

		/**
		 * The language the rail's own labels are drawn in, read at the moment they
		 * are drawn: a row can be up for as long as a pointer rests, so what it
		 * needs is the locale in force then — and a watch nothing else wants would
		 * hold a subscription for the whole life of the rail.
		 * @returns the shell's active locale id, or the empty string.
		 */
		function railLanguage() {
			return String(railLocale?.getSnapshot?.().active ?? '')
		}

		/**
		 * The words the rail adds to what the stores already know, in the language
		 * the shell is reading.
		 * @returns the rail's own dictionary for that language.
		 */
		function railWords() {
			return railLanguage().toLowerCase().startsWith('zh') ? RAIL_CARD_WORDS.zh : RAIL_CARD_WORDS.en
		}

		/** What the ungrouped bucket is called. */
		function railUngroupedLabel() {
			return railWords().ungrouped
		}

		/**
		 * Whether a Session is a row of the directory. The shell has a rule for
		 * this and the rail follows that one rather than inventing a second: a
		 * subagent's own Session is not a row (its parent's header carries it), a
		 * blank Session is a row only while it is the one the reader is in, and an
		 * archived Session is a row the reader has put away. Reading the raw list
		 * without them would fill the folders with rows the shell itself never draws.
		 * @param summary - one Session's summary.
		 * @param current - the Session the shell has open, or the empty string.
		 * @param archived - the ids the Workspace registry reports as archived.
		 * @returns whether the Session gets a row.
		 */
		function railVisible(summary, current, archived) {
			if (summary?.origin === 'subagent') return false
			if (summary?.blank === true && summary.id !== current) return false
			return !archived.has(summary?.id)
		}

		/**
		 * The label a Workspace is drawn under. Its own title wins, because that is
		 * what the shell's expanded list draws; a title the host has not given yet
		 * falls back to the last segment of its path, which is the same word the
		 * hover card would have shown.
		 * @param workspace - one Workspace record.
		 * @returns its label, never empty.
		 */
		function railWorkspaceLabel(workspace) {
			const title = typeof workspace?.title === 'string' ? workspace.title.trim() : ''
			if (title !== '') return title
			const path = typeof workspace?.path === 'string' ? workspace.path : ''
			const base = railCardFolder(path)
			return base === '' ? railUngroupedLabel() : base
		}

		/**
		 * Turn one folder's members into the row order the shell's expanded list
		 * uses: the visible New Session placeholder first, then pinned Sessions,
		 * then the Workspace's own order. Running is a property of the folder, not
		 * of a row, so it is read once here rather than scanned by every pass.
		 * @param key - the Workspace id, or the empty string for Ungrouped.
		 * @param label - what the folder is called.
		 * @param path - the Workspace's own directory, when it has one.
		 * @param members - the visible Sessions in the folder.
		 * @param pinned - the ids the registry reports as pinned.
		 * @returns the group.
		 */
		function railGroupOfMembers(key, label, path, members, pinned) {
			const placeholders = []
			const leading = []
			const rest = []
			for (const summary of members) {
				if (summary.blank === true) placeholders.push(summary)
				else if (pinned.has(summary.id)) leading.push(summary)
				else rest.push(summary)
			}
			const sessions = [...placeholders, ...leading, ...rest]
			return {
				key,
				mapKey: railGroupKey(key),
				label,
				path,
				sessions,
				running: sessions.some(summary => summary.running === true),
			}
		}

		/**
		 * Running folders first, everything else after it in the order it came in.
		 * A folder holds work that is still out, so it is the one a reader is most
		 * likely to reach for; lifting it is a partition rather than a sort, which
		 * keeps the registry's order inside each half. The list is read top to
		 * bottom and the eye starts there, so the moving folders are the ones that
		 * start the column.
		 * @param groups - the groups in registry order.
		 * @returns the groups, running first.
		 */
		function railRunningFirst(groups) {
			const running = []
			const resting = []
			for (const group of groups) (group.running ? running : resting).push(group)
			return [...running, ...resting]
		}

		/**
		 * The folders drawn from the stores: the ones with work still out first,
		 * then the registry's own order. A Workspace with no visible Session is
		 * left out: the rail is a directory of what a reader can open, and a
		 * folder that opens onto nothing is a row with no Session behind it. The
		 * ungrouped bucket is built after the real Workspaces and takes the same
		 * partition as any other folder, so a stray running Session lifts it too.
		 * @returns the groups, in draw order.
		 */
		function railGroupsNow() {
			const snapshot = railListStore?.getSnapshot?.()
			if (snapshot == null) return []
			const current = railListSelection?.getSnapshot?.()?.sessionId ?? ''
			railListCurrent = current
			const registry = railWorkspaceStore?.getSnapshot?.() ?? {}
			const archived = new Set(registry.archivedSessionIds ?? [])
			const pinned = new Set(registry.pinnedSessionIds ?? [])
			const byId = snapshot.byId ?? {}
			const known = new Set(snapshot.ids ?? [])
			const items = Array.isArray(registry.items) ? registry.items : []
			const groups = []
			const accounted = new Set()
			if (items.length === 0) return railRunningFirst(railCwdGroups(snapshot, current, archived, pinned))
			for (const workspace of items) {
				const members = []
				for (const id of workspace.sessionIds ?? []) {
					if (!known.has(id)) continue
					const summary = byId[id]
					if (summary === undefined) continue
					accounted.add(id)
					if (railVisible(summary, current, archived)) members.push(summary)
				}
				if (members.length === 0) continue
				const key = String(workspace.workspaceId ?? '')
				groups.push(railGroupOfMembers(key, railWorkspaceLabel(workspace), String(workspace.path ?? ''), members, pinned))
			}
			const stray = (snapshot.ids ?? [])
				.map(id => byId[id])
				.filter(summary => summary !== undefined && !accounted.has(summary.id) && railVisible(summary, current, archived))
			if (stray.length > 0) groups.push(railGroupOfMembers('', railUngroupedLabel(), '', stray, pinned))
			return railRunningFirst(groups)
		}

		/**
		 * The fallback directory, for a composition that hands over Sessions but
		 * no Workspace registry: folders read from each Session's own working
		 * directory, in the order their first row appears. It is not the shell's
		 * grouping — it is the only grouping left — and it keeps the rail usable
		 * where the browser plugin is absent.
		 * @param snapshot - the Session list snapshot.
		 * @param current - the Session the shell has open.
		 * @param archived - the ids the registry reports as archived.
		 * @param pinned - the ids the registry reports as pinned.
		 * @returns the groups, in draw order.
		 */
		function railCwdGroups(snapshot, current, archived, pinned) {
			const buckets = new Map()
			for (const id of snapshot.ids ?? []) {
				const summary = snapshot.byId?.[id]
				if (summary === undefined || !railVisible(summary, current, archived)) continue
				const cwd = typeof summary.cwd === 'string' ? summary.cwd.trim() : ''
				const key = `cwd:${cwd}`
				let bucket = buckets.get(key)
				if (bucket === undefined) {
					bucket = { key, label: cwd === '' ? railUngroupedLabel() : railCardFolder(cwd), members: [] }
					buckets.set(key, bucket)
				}
				bucket.members.push(summary)
			}
			return [...buckets.values()].map(bucket => railGroupOfMembers(bucket.key, bucket.label, '', bucket.members, pinned))
		}

		/**
		 * What a Session is called on a row. A blank Session is the shell's own
		 * "New Session" placeholder rather than its stored title, and a Session
		 * whose title never arrived is "Untitled" — the same two words the
		 * expanded list swaps in, so the flyout and the sidebar name a row alike.
		 * @param summary - one Session's summary.
		 * @returns the row's title.
		 */
		function railRowTitle(summary) {
			if (summary?.blank === true) return railWords().newSession
			const title = typeof summary?.displayTitle === 'string' ? summary.displayTitle.trim() : ''
			return title === '' ? railWords().untitled : title
		}

		/**
		 * How long ago a Session last moved, in the shell's own compact buckets:
		 * "now", "5min", "3h", "2d", "4mo", "1y", localized. The thresholds are
		 * the ones the shell's expanded rows use, so a row here and a row there
		 * age into the same word at the same moment.
		 * @param stamp - the Session's last update, in milliseconds.
		 * @returns the label, or the empty string when there is no usable stamp.
		 */
		function railRowTime(stamp) {
			if (typeof stamp !== 'number' || !Number.isFinite(stamp)) return ''
			const elapsed = Math.max(0, Date.now() - stamp)
			const words = railWords()
			if (elapsed < 60000) return words.now
			if (elapsed < 3600000) return words.minutes(Math.floor(elapsed / 60000))
			if (elapsed < 86400000) return words.hours(Math.floor(elapsed / 3600000))
			if (elapsed < 30 * 86400000) return words.days(Math.floor(elapsed / 86400000))
			if (elapsed < 365 * 86400000) return words.months(Math.floor(elapsed / (30 * 86400000)))
			return words.years(Math.floor(elapsed / (365 * 86400000)))
		}

		/**
		 * What one row's last line should say, from the cache alone. A blank
		 * Session has no reply by definition; a missing or failed read has its own
		 * word so the row cannot be mistaken for an assistant that said nothing; a
		 * stamp that has moved is unknown until the next batch answers.
		 * @param summary - the Session the row stands for.
		 * @returns the state and the text to draw, or null while it is unknown.
		 */
		function railLastView(summary) {
			const words = railWords()
			if (summary?.blank === true) return { state: 'empty', text: words.noReply }
			if (typeof summary?.updatedAt !== 'number') return null
			const entry = railLastCache.get(summary.id)
			if (entry === undefined || entry.stamp !== summary.updatedAt) return null
			if (entry.state === 'pending') return null
			if (entry.state === 'ok') return { state: 'ok', text: entry.text }
			if (entry.state === 'empty') return { state: 'empty', text: words.noReply }
			if (entry.state === 'missing') {
				return Date.now() - entry.at < 30000 ? { state: 'missing', text: words.logUnavailable } : null
			}
			if (entry.state === 'error' || entry.state === 'timeout') {
				return Date.now() - entry.at < 5000 ? { state: entry.state, text: words.readFailed } : null
			}
			if (entry.state === 'unavailable') {
				return Date.now() - entry.at < 30000 ? { state: 'unavailable', text: '' } : null
			}
			return null
		}

		/**
		 * Whether a row still needs its last line read: no cache, a new stamp, or a
		 * negative answer old enough to try again. Successful and empty answers are
		 * good until the stamp moves.
		 * @param summary - the Session the row stands for.
		 * @returns whether to include it in the next batch.
		 */
		function railLastNeeds(summary) {
			if (summary?.blank === true) return false
			if (typeof summary?.updatedAt !== 'number') return false
			const entry = railLastCache.get(summary.id)
			if (entry === undefined || entry.stamp !== summary.updatedAt) return true
			if (entry.state === 'pending' || entry.state === 'ok' || entry.state === 'empty') return false
			if (entry.state === 'missing' || entry.state === 'unavailable') return Date.now() - entry.at >= 30000
			return Date.now() - entry.at >= 5000
		}

		/**
		 * Write the last line onto one row. The cache is the only input, so a row
		 * that is reused by another Session is written from that Session's own
		 * entry rather than from whatever stood on the node before it.
		 * @param row - the row.
		 * @param summary - the Session it now stands for.
		 */
		function paintRailLast(row, summary) {
			const body = row.children[1]
			const last = body?.children?.[1]
			if (last === undefined) return
			const view = railLastView(summary)
			const text = view === null ? '' : view.text
			if (last.textContent !== text) last.textContent = text
			last.hidden = text === ''
			const state = view === null ? 'waiting' : view.state
			if (row.getAttribute(RAIL_ROW_LAST_STATE) !== state) row.setAttribute(RAIL_ROW_LAST_STATE, state)
		}

		/** Repaint one row's last line after its cache entry changed. */
		function refreshRailLast(id) {
			const row = railFlyoutRowsById.get(id)
			if (row === undefined) return
			const summary = railListStore?.getSnapshot?.()?.byId?.[id]
			if (summary !== undefined) paintRailLast(row, summary)
		}

		/**
		 * The rows the panel is showing, plus one screen of margin: a batch is for
		 * what the reader can see next, not for the whole folder. Capped like the
		 * batch itself, so a very tall window still sends one route-sized request.
		 * @returns the visible rows, top to bottom.
		 */
		function railLastVisible() {
			if (railFlyoutRows === null || railFlyout === null || railFlyout.style.display === 'none') return []
			const box = railFlyoutRows.getBoundingClientRect()
			const top = box.top - RAIL_LAST_PREFETCH
			const bottom = box.bottom + RAIL_LAST_PREFETCH
			const rows = []
			for (const row of railFlyoutRows.children) {
				const at = row.getBoundingClientRect()
				if (at.bottom < top || at.top > bottom) continue
				rows.push(row)
				if (rows.length >= RAIL_LAST_BATCH) break
			}
			return rows
		}

		/**
		 * Ask the host for the visible rows' last lines. One request at a time; a
		 * scroll that arrives during one queues a second pass, which is what makes a
		 * fast flick fill the rows it lands on without starting a request per frame.
		 */
		function requestRailLast() {
			if (railFlyout === null || railFlyout.style.display === 'none' || railFlyoutRows === null) return
			if (typeof window.fetch !== 'function') return
			if (railLastCall !== null) {
				railLastQueued = true
				return
			}
			const items = []
			const seen = new Set()
			for (const row of railLastVisible()) {
				const id = row.getAttribute(RAIL_ROW_SESSION)
				if (typeof id !== 'string' || id === '' || seen.has(id)) continue
				seen.add(id)
				const summary = railListStore?.getSnapshot?.()?.byId?.[id]
				if (summary === undefined || !railLastNeeds(summary)) continue
				items.push({ id, updatedAt: summary.updatedAt })
			}
			if (items.length === 0) return
			const controller = new AbortController()
			railLastCall = controller
			railLastRequest = { controller, stamps: new Map(items.map(item => [item.id, item.updatedAt])) }
			for (const item of items) {
				railLastCache.set(item.id, { stamp: item.updatedAt, state: 'pending', text: '', at: Date.now() })
				refreshRailLast(item.id)
			}
			const timer = window.setTimeout(() => controller.abort(), RAIL_LAST_TIMEOUT)
			void (async () => {
				try {
					const response = await window.fetch(RAIL_LAST_ROUTE, {
						method: 'POST',
						headers: { 'content-type': 'application/json' },
						body: JSON.stringify({ items }),
						signal: controller.signal,
					})
					// A host that predates the route answers 404; that is a missing feature,
					// not a broken log, and the row should stay quiet until the host catches up.
					if (response.status === 404 || response.status === 405) {
						for (const [id, stamp] of railLastRequest?.stamps ?? []) {
							railLastCache.set(id, { stamp, state: 'unavailable', text: '', at: Date.now() })
							refreshRailLast(id)
						}
						return
					}
					if (!response.ok) throw new Error(`last lines answered ${response.status}`)
					const answer = await response.json()
					const rows = Array.isArray(answer?.items) ? answer.items : []
					const byId = new Map(rows.map(entry => [String(entry?.id ?? ''), entry]))
					for (const [id, stamp] of railLastRequest?.stamps ?? []) {
						const entry = byId.get(id)
						if (entry === undefined || typeof entry.state !== 'string') {
							railLastCache.set(id, { stamp, state: 'error', text: '', at: Date.now() })
						} else {
							railLastCache.set(id, {
								stamp,
								state: entry.state,
								text: typeof entry.text === 'string' ? entry.text : '',
								at: Date.now(),
							})
						}
						refreshRailLast(id)
					}
				} catch (error) {
					if (!controller.signal.aborted) {
						for (const [id, stamp] of railLastRequest?.stamps ?? []) {
							railLastCache.set(id, { stamp, state: 'error', text: '', at: Date.now() })
							refreshRailLast(id)
						}
					}
				} finally {
					window.clearTimeout(timer)
					if (railLastCall === controller) railLastCall = null
					if (railLastRequest?.controller === controller) railLastRequest = null
					if (railLastQueued) {
						railLastQueued = false
						scheduleRailLast(0)
					}
				}
			})()
		}

		/** Ask for the visible rows after the pointer, a scroll, or a store pass settles. */
		function scheduleRailLast(delay = 40) {
			window.clearTimeout(railLastTimer)
			railLastTimer = window.setTimeout(() => {
				railLastTimer = 0
				requestRailLast()
			}, delay)
		}

		/**
		 * Drop the work of a panel that is going away. Successful entries stay in the
		 * cache; the pending ones are forgotten so the next open asks again.
		 */
		function cancelRailLast() {
			window.clearTimeout(railLastTimer)
			railLastTimer = 0
			railLastQueued = false
			if (railLastCall !== null) {
				railLastCall.abort()
				railLastCall = null
			}
			if (railLastRequest !== null) {
				for (const id of railLastRequest.stamps.keys()) {
					const entry = railLastCache.get(id)
					if (entry?.state === 'pending') railLastCache.delete(id)
				}
				railLastRequest = null
			}
		}

