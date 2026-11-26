		/* ------------------------------------------------------------- the deck */

		/**
		 * The command deck: one keyboard-first surface over the page the bundle is
		 * already mounted in. It does not own the Session list or a second copy of
		 * the shell's commands. It reads the rows and controls that are already in
		 * the document when it opens, ranks them by what the reader typed, and
		 * presses the control the reader chose.
		 *
		 * That restraint is the feature. A palette is useful only when every row
		 * in it is a row the shell actually has: a Session row is the row the
		 * sidebar would open, and an action is the button the shell would press.
		 * There is no second navigation model to drift, no command registry to keep
		 * in step, and no model call behind opening the deck.
		 *
		 * The overlay is built on first use rather than at mount, so a page that
		 * never presses the shortcut carries no hidden input, no extra tab stop and
		 * no node a later feature could mistake for the shell's. It is a modal
		 * while it stands: the page behind is locked from scrolling, the deck's
		 * own keys are kept away from the vim layer by a capture listener installed
		 * before it, and a close returns focus to the control that opened it.
		 *
		 * Type `@` to search only Sessions, `>` to search only actions, or nothing
		 * for both. The ranking is fuzzy enough to find a title from a few letters,
		 * exact enough to put the title match above an action whose description
		 * happens to contain the same word, and stable for an empty query.
		 */

		/** The overlay root and the prefix every class and id it owns shares. */
		const DECK_CLASS = 'dsh-purifier-deck'
		const DECK_ID = 'dsh-purifier-deck'
		const DECK_RESULTS_ID = `${DECK_ID}-results`
		/** The body class that stands the page still while the deck is open. */
		const DECK_LOCK = 'dsh-purifier-deck-lock'
		/** The shell's Session rows, and the controls this deck may inspect. */
		const DECK_SESSION_ROW = "[data-row-key^='session:']"
		const DECK_ACTION_NODE = "button[aria-label], a[aria-label], [role='button'][aria-label]"
		/** More rows than this turn a palette into a scrolling conversation. */
		const DECK_MAX = 14
		/** Empty queries leave room for both families; a query lets one take the room. */
		const DECK_SESSION_ROOM = 8
		/** The controls that are navigation rather than an edit of the page. */
		const DECK_SAFE_ACTION = /(?:new|session|plugin|setting|sidebar|workspace|folder|panel|fleet|search|command|reload|theme|account|profile|help|keyboard|open|close|show|hide|toggle|新建|会话|插件|设置|侧边栏|工作区|文件夹|面板|编队|搜索|命令|重载|主题|账户|帮助|键盘|打开|关闭|显示|隐藏|切换)/i
		/** A control whose label asks for a change the reader should not stumble into. */
		const DECK_UNSAFE_ACTION = /(?:send|submit|stop|delete|remove|discard|approve|allow|reject|deny|dismiss|archive|fork|rename|复制|发送|提交|停止|删除|移除|丢弃|批准|允许|拒绝|关闭|取消|归档|分叉|重命名)/i
		/** The shortcut is the deck's whole invocation; there is no button to find. */
		/**
		 * The shortcut the deck owns. The shell already binds primary+K to its
		 * own Session search (session.search in dsh-client-ui-workspace), so the
		 * deck takes the shifted variant: a profile bundle must not shadow a
		 * shipped shortcut, and the deck must still be reachable from a draft.
		 */
		const DECK_SHORTCUT = 'k'

		/**
		 * The words the deck draws for itself. Session titles and the labels of the
		 * shell's own controls are never translated here; they are the page's.
		 */
		const DECK_COPY = {
			en: {
				dialog: 'Command deck',
				search: 'Search sessions and actions',
				placeholder: 'Jump to a session, or run an action…',
				sessions: 'Sessions',
				actions: 'Actions',
				action: 'Action',
				session: 'Session',
				current: 'Current',
				running: 'Running',
				waiting: 'Waiting',
				composer: 'Composer',
				conversation: 'Conversation',
				window: 'Window',
				focusComposer: 'Focus the composer',
				latest: 'Jump to the latest message',
				start: 'Jump to the start of the conversation',
				reload: 'Reload this window',
				emptyTitle: 'Nothing in the deck for that',
				emptyHint: 'Try another word. Type @ to search sessions, or > to search actions.',
				close: 'Close the command deck',
				move: 'move',
				openKey: 'open',
				closeKey: 'close',
				scopeSessions: '@ sessions',
				scopeActions: '> actions',
				commandLabel: 'Open the command deck',
				commandDescription: 'Jump to a Session or run an action without leaving the keyboard',
				results: (shown, total) => {
					const one = total === 1 ? 'result' : 'results'
					return shown === total ? `${shown} ${one}` : `${shown} of ${total} ${one}`
				},
			},
			zh: {
				dialog: '命令台',
				search: '搜索会话和操作',
				placeholder: '跳转到会话，或执行一个操作…',
				sessions: '会话',
				actions: '操作',
				action: '操作',
				session: '会话',
				current: '当前',
				running: '运行中',
				waiting: '等待中',
				composer: '输入框',
				conversation: '对话',
				window: '窗口',
				focusComposer: '聚焦到输入框',
				latest: '跳到最新一条消息',
				start: '跳到对话开头',
				reload: '重新加载页面',
				emptyTitle: '没有找到匹配项',
				emptyHint: '换个词试试。输入 @ 只搜会话，输入 > 只搜操作。',
				close: '关闭命令台',
				move: '移动',
				openKey: '打开',
				closeKey: '关闭',
				scopeSessions: '@ 会话',
				scopeActions: '> 操作',
				commandLabel: '打开命令台',
				commandDescription: '不用离开键盘，跳转到会话或执行操作',
				results: (shown, total) => shown === total ? `${shown} 项` : `${shown} / ${total} 项`,
			},
		}

		/** The page's reading language before a locale service says otherwise. */
		function deckInitialLanguage() {
			if (typeof navigator === 'undefined') return 'en'
			return /^zh/i.test(String(navigator.language ?? '')) ? 'zh' : 'en'
		}

		/** The language the deck's own words are drawn in. */
		let DECK_LANGUAGE = deckInitialLanguage()
		/** Anything that needs to repaint its copy when the locale moves. */
		const DECK_LANGUAGE_READERS = new Set()
		/** The one overlay, built at first use and kept for the life of the mount. */
		let DECK_VIEW = null

		/**
		 * The copy table for the current language, falling back to English.
		 * @returns the current words.
		 */
		function deckCopy() {
			return DECK_COPY[DECK_LANGUAGE] ?? DECK_COPY.en
		}

		/**
		 * Follow the shell's own locale. A deployment without the service keeps the
		 * browser's language for the deck's words, which is the best fallback a
		 * page-only overlay can offer.
		 * @param ctx - client root context.
		 * @returns the disposer the injection handed back, when it has one.
		 */
		function deckFollowLanguage(ctx) {
			return ctx.inject(['locale'], (scoped) => {
				const store = scoped.get('locale')
				if (store === null || store === undefined) return () => {}
				const read = () => {
					const next = store.getSnapshot?.().active === 'zh' ? 'zh' : 'en'
					if (next === DECK_LANGUAGE) return
					DECK_LANGUAGE = next
					for (const notify of [...DECK_LANGUAGE_READERS]) notify()
				}
				read()
				return store.subscribe?.(read)
			})
		}

		/**
		 * One small element, so the deck's DOM is assembled from nodes rather than
		 * a template string that could be talked into carrying page text.
		 * @param tag - the element's tag.
		 * @param className - the class to give it.
		 * @param text - optional text content.
		 * @returns the element.
		 */
		function deckElement(tag, className, text) {
			const node = document.createElement(tag)
			if (className !== '') node.className = className
			if (text !== undefined) node.textContent = text
			return node
		}

		/** The magnifier in the search head. */
		const DECK_SEARCH_GLYPH = "<svg viewBox='0 0 16 16' width='16' height='16' aria-hidden='true'><circle cx='6.9' cy='6.9' r='4.3' fill='none' stroke='currentColor' stroke-width='1.3'/><path d='M10.1 10.1 13.6 13.6' fill='none' stroke='currentColor' stroke-width='1.3' stroke-linecap='round'/></svg>"
		/** The close mark, a pair of hairline strokes in the shell's hand. */
		const DECK_CLOSE_GLYPH = "<svg viewBox='0 0 16 16' width='12' height='12' aria-hidden='true'><path d='M3.4 3.4L12.6 12.6M12.6 3.4L3.4 12.6' fill='none' stroke='currentColor' stroke-width='1.25' stroke-linecap='round'/></svg>"
		/** A Session's mark: the conversation bubble every app surface uses. */
		const DECK_SESSION_GLYPH = "<svg viewBox='0 0 16 16' width='16' height='16' aria-hidden='true'><path d='M3 4.2c0-.55.45-1 1-1h8c.55 0 1 .45 1 1v5.1c0 .55-.45 1-1 1H7.6L4.9 13V10.3H4c-.55 0-1-.45-1-1V4.2Z' fill='none' stroke='currentColor' stroke-width='1.2' stroke-linejoin='round'/></svg>"
		/** An action's mark: four tiles, the shell's "go somewhere" glyph. */
		const DECK_ACTION_GLYPH = "<svg viewBox='0 0 16 16' width='16' height='16' aria-hidden='true'><rect x='2.5' y='2.5' width='4.4' height='4.4' rx='1.1' fill='none' stroke='currentColor' stroke-width='1.2'/><rect x='9.1' y='2.5' width='4.4' height='4.4' rx='1.1' fill='none' stroke='currentColor' stroke-width='1.2'/><rect x='2.5' y='9.1' width='4.4' height='4.4' rx='1.1' fill='none' stroke='currentColor' stroke-width='1.2'/><rect x='9.1' y='9.1' width='4.4' height='4.4' rx='1.1' fill='none' stroke='currentColor' stroke-width='1.2'/></svg>"
		/** The focus/composer action's mark: the four corners of a text field. */
		const DECK_FOCUS_GLYPH = "<svg viewBox='0 0 16 16' width='16' height='16' aria-hidden='true'><path d='M3 6V4.5C3 3.7 3.7 3 4.5 3H6M10 3h1.5c.8 0 1.5.7 1.5 1.5V6M13 10v1.5c0 .8-.7 1.5-1.5 1.5H10M6 13H4.5C3.7 13 3 12.3 3 11.5V10M5.8 8h4.4' fill='none' stroke='currentColor' stroke-width='1.2' stroke-linecap='round'/></svg>"
		/** The conversation jumps: one arrow, one line. */
		const DECK_UP_GLYPH = "<svg viewBox='0 0 16 16' width='16' height='16' aria-hidden='true'><path d='M8 12.5v-9M4.2 7.5 8 3.7l3.8 3.8' fill='none' stroke='currentColor' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round'/></svg>"
		const DECK_DOWN_GLYPH = "<svg viewBox='0 0 16 16' width='16' height='16' aria-hidden='true'><path d='M8 3.5v9M4.2 8.5 8 12.3l3.8-3.8' fill='none' stroke='currentColor' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round'/></svg>"
		/** The reload action's mark: one turn of a ring. */
		const DECK_RELOAD_GLYPH = "<svg viewBox='0 0 16 16' width='16' height='16' aria-hidden='true'><path d='M12.6 6.8A5 5 0 1 0 13 9' fill='none' stroke='currentColor' stroke-width='1.2' stroke-linecap='round'/><path d='M13 3.6v3.4H9.6' fill='none' stroke='currentColor' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round'/></svg>"

		/**
		 * The mark a row draws.
		 * @param item - one Session or action.
		 * @returns the SVG markup.
		 */
		function deckGlyph(item) {
			if (item.kind === 'session') return DECK_SESSION_GLYPH
			if (item.icon === 'focus') return DECK_FOCUS_GLYPH
			if (item.icon === 'up') return DECK_UP_GLYPH
			if (item.icon === 'down') return DECK_DOWN_GLYPH
			if (item.icon === 'reload') return DECK_RELOAD_GLYPH
			return DECK_ACTION_GLYPH
		}

		/**
		 * A control's accessible name, falling back to the first line the row
		 * actually prints. A row that carries no words is not a row the reader can
		 * choose knowingly, so it is left out.
		 * @param node - a Session row or control.
		 * @returns the name, or the empty string.
		 */
		function deckNodeTitle(node) {
			const labelled = String(node.getAttribute('aria-label') ?? node.getAttribute('title') ?? '').replace(/\s+/g, ' ').trim()
			if (labelled !== '') return labelled
			const text = String(node.innerText ?? node.textContent ?? '')
			const line = text.split(/\n+/).map((part) => part.replace(/\s+/g, ' ').trim()).find((part) => part !== '')
			return line ?? ''
		}

		/**
		 * Whether a node is on screen, rather than merely in the document. Closed
		 * groups and collapsed panels keep their rows in the tree, and a row the
		 * reader cannot see is not a row the deck should offer to press.
		 * @param node - the candidate.
		 * @returns whether it has a box.
		 */
		function deckVisible(node) {
			if (node === null || node === undefined || node.isConnected === false) return false
			if (typeof node.getBoundingClientRect !== 'function') return true
			const rect = node.getBoundingClientRect()
			return rect.width > 0 && rect.height > 0
		}

		/**
		 * The state word a Session row publishes, in the deck's language. The shell
		 * has several spellings for the same two facts, and the deck does not make
		 * a third vocabulary by printing the raw token.
		 * @param state - the row's data-state, if it has one.
		 * @returns a word, or the empty string.
		 */
		function deckStateWord(state) {
			const value = String(state ?? '').toLowerCase()
			if (value === '') return ''
			if (/(?:ongoing|running|working|active|streaming)/.test(value)) return deckCopy().running
			if (/(?:waiting|approval|question|pending|blocked|paused)/.test(value)) return deckCopy().waiting
			return value
		}

		/**
		 * Every Session row the sidebar is showing, in the order it is showing them.
		 * The row itself is the press target, so opening a result is exactly the
		 * action a click would take.
		 * @returns the Session items.
		 */
		function deckSessionItems() {
			const copy = deckCopy()
			const found = []
			const seen = new Set()
			for (const row of document.querySelectorAll(DECK_SESSION_ROW)) {
				if (!deckVisible(row)) continue
				const key = String(row.getAttribute('data-row-key') ?? '')
				if (seen.has(key)) continue
				const title = deckNodeTitle(row)
				if (title === '') continue
				seen.add(key)
				const state = row.querySelector('[data-state]')?.getAttribute('data-state') ?? ''
				const current = row.getAttribute('aria-current') !== null || row.hasAttribute('data-active')
				const meta = [copy.session]
				if (current) meta.unshift(copy.current)
				const stateWord = deckStateWord(state)
				if (stateWord !== '') meta.push(stateWord)
				const id = key.startsWith('session:') ? key.slice('session:'.length) : key
				found.push({
					kind: 'session',
					title,
					meta: meta.join(' · '),
					haystack: `${title} ${id} ${copy.session} ${state}`,
					current,
					run: () => row.click(),
				})
			}
			return found
		}

		/**
		 * The first ancestor that actually scrolls the conversation, so "jump to the
		 * latest message" moves the reader's transcript rather than the page behind
		 * it.
		 * @returns the scroller, or null when the transcript has no overflow.
		 */
		function deckConversationScroller() {
			let node = document.querySelector('[data-conversation-region]')
			while (node !== null && node !== undefined && node !== document.documentElement) {
				if (node.scrollHeight > node.clientHeight + 4) return node
				node = node.parentElement
			}
			const page = document.scrollingElement
			return page !== null && page !== undefined && page.scrollHeight > page.clientHeight + 4 ? page : null
		}

		/**
		 * Scroll the conversation to one end, without taking motion from a reader
		 * who asked for less of it.
		 * @param bottom - whether to go to the latest message.
		 */
		function deckScrollTo(bottom) {
			const node = deckConversationScroller()
			if (node === null) return
			const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
			const top = bottom ? node.scrollHeight : 0
			if (typeof node.scrollTo === 'function') node.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })
			else node.scrollTop = top
		}

		/**
		 * Split an aria-keyshortcuts value into the tokens the row shows, so a
		 * command a reader already knows is recognisable inside the deck too.
		 * @param shortcut - the control's aria-keyshortcuts value.
		 * @returns zero or more key labels.
		 */
		function deckShortcutKeys(shortcut) {
			const darwin = document.documentElement?.getAttribute('data-platform') === 'darwin'
			const labels = darwin
				? { meta: '⌘', command: '⌘', cmd: '⌘', control: '⌃', ctrl: '⌃', alt: '⌥', option: '⌥', shift: '⇧' }
				: { meta: 'Ctrl', command: 'Ctrl', cmd: 'Ctrl', control: 'Ctrl', ctrl: 'Ctrl', alt: 'Alt', option: 'Alt', shift: 'Shift' }
			return String(shortcut ?? '').split('+').map((part) => part.trim()).filter((part) => part !== '')
				.map((part) => labels[part.toLowerCase()] ?? part.toUpperCase())
		}

		/**
		 * The controls the deck may offer besides the Session rows: the shell's
		 * navigation and the three gestures that any conversation wants. Controls
		 * for sending, stopping, deleting and the rest are deliberately absent; a
		 * palette is a place to go somewhere, not a place to spend a keystroke by
		 * accident.
		 * @returns the action items.
		 */
		function deckActionItems() {
			const copy = deckCopy()
			const found = []
			const seen = new Set()
			const add = (item) => {
				const key = item.title.toLocaleLowerCase()
				if (seen.has(key)) return
				seen.add(key)
				found.push(item)
			}
			for (const node of document.querySelectorAll(DECK_ACTION_NODE)) {
				if (node.closest(`.${DECK_CLASS}`) !== null) continue
				if (node.closest('[data-chat-node-key]') !== null) continue
				const title = deckNodeTitle(node)
				if (title === '' || !deckVisible(node)) continue
				const shortcut = String(node.getAttribute('aria-keyshortcuts') ?? '').trim()
				const safe = DECK_SAFE_ACTION.test(title)
				if (!safe && (shortcut === '' || DECK_UNSAFE_ACTION.test(title))) continue
				add({
					kind: 'action',
					title,
					meta: shortcut === '' ? copy.action : shortcut,
					keys: deckShortcutKeys(shortcut),
					haystack: `${title} ${copy.action} ${shortcut}`,
					run: () => node.click(),
				})
			}
			const composer = document.querySelector('[data-composer-input]')
			if (composer !== null && composer !== undefined && deckVisible(composer)) {
				add({
					kind: 'action',
					icon: 'focus',
					title: copy.focusComposer,
					meta: copy.composer,
					keys: [],
					haystack: `${copy.focusComposer} ${copy.composer} composer input`,
					run: () => composer.focus(),
				})
			}
			if (deckConversationScroller() !== null) {
				add({
					kind: 'action',
					icon: 'down',
					title: copy.latest,
					meta: copy.conversation,
					keys: [],
					haystack: `${copy.latest} ${copy.conversation} latest bottom transcript`,
					run: () => deckScrollTo(true),
				})
				add({
					kind: 'action',
					icon: 'up',
					title: copy.start,
					meta: copy.conversation,
					keys: [],
					haystack: `${copy.start} ${copy.conversation} start top transcript`,
					run: () => deckScrollTo(false),
				})
			}
			add({
				kind: 'action',
				icon: 'reload',
				title: copy.reload,
				meta: copy.window,
				keys: [],
				haystack: `${copy.reload} ${copy.window} reload refresh`,
				run: () => window.location.reload(),
			})
			return found
		}

		/**
		 * A small fuzzy score: exact titles first, prefix and substring next, and a
		 * final subsequence match for the reader who remembers the shape of a title
		 * but not its spacing. An empty query is a zero, which keeps the document's
		 * own order.
		 * @param text - the text to rank.
		 * @param query - what the reader typed.
		 * @returns a score, or -1 for no match.
		 */
		function deckScore(text, query) {
			const haystack = String(text).toLocaleLowerCase()
			const needle = String(query).toLocaleLowerCase()
			if (needle === '') return 0
			if (haystack === needle) return 120
			if (haystack.startsWith(needle)) return 96 - Math.min(haystack.length - needle.length, 24) * 0.1
			const at = haystack.indexOf(needle)
			if (at >= 0) return 72 - Math.min(at, 30) * 0.25
			let from = 0
			let last = -1
			for (const character of needle) {
				const found = haystack.indexOf(character, from)
				if (found < 0) return -1
				last = found
				from = found + 1
			}
			return 30 - Math.min(last, 30) * 0.2
		}

		/**
		 * Rank one family without letting its own order disappear on a tie.
		 * @param items - the items to rank.
		 * @param query - what the reader typed.
		 * @returns the matching items, best first.
		 */
		function deckRank(items, query) {
			if (query === '') return items.slice()
			return items.map((item, at) => {
				const title = deckScore(item.title, query)
				const broad = deckScore(item.haystack, query)
				return { item, at, score: title >= 0 ? title + 18 : broad }
			}).filter((entry) => entry.score >= 0)
			.sort((left, right) => right.score - left.score || left.at - right.at)
			.map((entry) => entry.item)
		}

		/**
		 * Parse the two filter prefixes. They are stripped before ranking, so `@`
		 * itself never has to match a title.
		 * @param raw - the input's value.
		 * @returns the scope and the words to rank.
		 */
		function deckQueryParts(raw) {
			const text = String(raw ?? '')
			const first = text.charAt(0)
			if (first === '>') return { scope: 'actions', query: text.slice(1).trim() }
			if (first === '@' || first === '#') return { scope: 'sessions', query: text.slice(1).trim() }
			return { scope: 'all', query: text.trim() }
		}

		/**
		 * A title with the typed substring lit up. A fuzzy-only match keeps the
		 * title plain rather than lighting characters that are not adjacent.
		 * @param text - the title.
		 * @param query - what the reader typed.
		 * @returns the fragment to append.
		 */
		function deckHighlight(text, query) {
			const fragment = document.createDocumentFragment()
			if (query === '') {
				fragment.append(document.createTextNode(text))
				return fragment
			}
			const at = text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase())
			if (at < 0) {
				fragment.append(document.createTextNode(text))
				return fragment
			}
			if (at > 0) fragment.append(document.createTextNode(text.slice(0, at)))
			const mark = document.createElement('mark')
			mark.textContent = text.slice(at, at + query.length)
			fragment.append(mark)
			if (at + query.length < text.length) fragment.append(document.createTextNode(text.slice(at + query.length)))
			return fragment
		}

		/**
		 * Build the overlay once, with every static label addressed by a reference
		 * the language pass can rewrite.
		 * @returns the view, or null when there is no body to stand it on.
		 */
		function deckEnsure() {
			if (DECK_VIEW !== null) return DECK_VIEW
			if (typeof document === 'undefined' || document.body === null) return null
			const copy = deckCopy()

			const root = deckElement('div', DECK_CLASS)
			root.id = DECK_ID
			root.setAttribute('aria-hidden', 'true')
			root.inert = true
			root.setAttribute('inert', '')

			const veil = deckElement('div', `${DECK_CLASS}-veil`)
			veil.setAttribute('aria-hidden', 'true')

			const card = deckElement('section', `${DECK_CLASS}-card`)
			card.setAttribute('role', 'dialog')
			card.setAttribute('aria-modal', 'true')
			card.setAttribute('aria-label', copy.dialog)

			const head = deckElement('div', `${DECK_CLASS}-head`)
			const searchGlyph = deckElement('span', `${DECK_CLASS}-search-glyph`)
			searchGlyph.innerHTML = DECK_SEARCH_GLYPH
			searchGlyph.setAttribute('aria-hidden', 'true')
			const input = deckElement('input', `${DECK_CLASS}-input`)
			input.id = `${DECK_ID}-search`
			input.type = 'text'
			input.autocomplete = 'off'
			input.spellcheck = false
			input.setAttribute('role', 'combobox')
			input.setAttribute('aria-autocomplete', 'list')
			input.setAttribute('aria-expanded', 'true')
			input.setAttribute('aria-controls', DECK_RESULTS_ID)
			const count = deckElement('span', `${DECK_CLASS}-count`)
			count.setAttribute('role', 'status')
			count.setAttribute('aria-live', 'polite')
			const close = deckElement('button', `${DECK_CLASS}-close`)
			close.type = 'button'
			close.innerHTML = DECK_CLOSE_GLYPH
			head.append(searchGlyph, input, count, close)

			const rule = deckElement('div', `${DECK_CLASS}-rule`)
			rule.setAttribute('aria-hidden', 'true')
			const list = deckElement('div', `${DECK_CLASS}-list`)
			list.id = DECK_RESULTS_ID
			list.setAttribute('role', 'listbox')
			const foot = deckElement('div', `${DECK_CLASS}-foot`)
			const hints = deckElement('div', `${DECK_CLASS}-hints`)
			const hintMove = deckElement('span', `${DECK_CLASS}-hint`)
			const hintOpen = deckElement('span', `${DECK_CLASS}-hint`)
			const hintClose = deckElement('span', `${DECK_CLASS}-hint`)
			const keyUp = deckElement('kbd', `${DECK_CLASS}-key`, '↑')
			const keyDown = deckElement('kbd', `${DECK_CLASS}-key`, '↓')
			const keyEnter = deckElement('kbd', `${DECK_CLASS}-key`, '↵')
			const keyEscape = deckElement('kbd', `${DECK_CLASS}-key`, 'esc')
			hints.append(keyUp, keyDown, hintMove, keyEnter, hintOpen, keyEscape, hintClose)
			const scopes = deckElement('div', `${DECK_CLASS}-scopes`)
			const scopeSessions = deckElement('span', `${DECK_CLASS}-scope`)
			const scopeActions = deckElement('span', `${DECK_CLASS}-scope`)
			scopes.append(scopeSessions, scopeActions)
			foot.append(hints, scopes)
			card.append(head, rule, list, foot)
			root.append(veil, card)
			document.body.append(root)

			const view = {
				root, veil, card, input, count, close, list,
				hintMove, hintOpen, hintClose, scopeSessions, scopeActions,
				open: false, lastFocus: null, selected: 0, items: [], query: '',
			}
			DECK_VIEW = view

			close.addEventListener('click', () => deckClose())
			input.addEventListener('input', () => {
				view.selected = 0
				deckRender()
			})
			root.addEventListener('pointerdown', (event) => {
				if (event.target !== root && event.target !== veil) return
				event.preventDefault()
				deckClose()
			})
			deckSyncCopy(view)
			return view
		}

		/**
		 * Rewrite the labels that live outside the result list. The list's own
		 * headings are rebuilt by the next render.
		 * @param view - the mounted overlay.
		 */
		function deckSyncCopy(view) {
			const copy = deckCopy()
			view.card.setAttribute('aria-label', copy.dialog)
			view.input.placeholder = copy.placeholder
			view.input.setAttribute('aria-label', copy.search)
			view.list.setAttribute('aria-label', copy.search)
			view.close.setAttribute('aria-label', copy.close)
			view.close.title = copy.close
			view.hintMove.textContent = copy.move
			view.hintOpen.textContent = copy.openKey
			view.hintClose.textContent = copy.closeKey
			view.scopeSessions.textContent = copy.scopeSessions
			view.scopeActions.textContent = copy.scopeActions
			if (view.items.length === 0 && view.open) view.count.textContent = copy.results(0, 0)
		}

		/**
		 * Paint the selected row and keep it inside the result scroller. The rows
		 * are the browser's to scroll; only the list's own scrollTop moves.
		 * @param view - the mounted overlay.
		 * @param scroll - whether to bring the selected row into view.
		 */
		function deckPaintSelection(view, scroll = true) {
			const rows = view.list.querySelectorAll(`.${DECK_CLASS}-result`)
			for (let at = 0; at < rows.length; at += 1) {
				const selected = at === view.selected
				rows[at].setAttribute('aria-selected', selected ? 'true' : 'false')
				rows[at].classList.toggle('is-selected', selected)
			}
			const item = view.items[view.selected]
			if (item === undefined) {
				view.input.removeAttribute('aria-activedescendant')
				return
			}
			view.input.setAttribute('aria-activedescendant', item.row.id)
			if (!scroll) return
			const rowRect = item.row.getBoundingClientRect()
			const listRect = view.list.getBoundingClientRect()
			if (rowRect.top < listRect.top + 4) view.list.scrollTop -= listRect.top - rowRect.top
			else if (rowRect.bottom > listRect.bottom - 4) view.list.scrollTop += rowRect.bottom - listRect.bottom
		}

		/**
		 * Append one result row. Its press target is the item's own run function;node_modules/the pointer and the keyboard therefore choose the same thing.
		 * @param view - the mounted overlay.
		 * @param item - the result to draw.
		 */
		function deckAppendItem(view, item, parent = view.list) {
			const index = view.items.length
			const row = deckElement('div', `${DECK_CLASS}-result`)
			row.setAttribute('role', 'option')
			row.setAttribute('aria-selected', 'false')
			row.setAttribute('tabindex', '-1')
			row.dataset.kind = item.kind
			if (item.current === true) row.dataset.current = ''
			row.id = `${DECK_ID}-option-${index}`

			const glyph = deckElement('span', `${DECK_CLASS}-glyph`)
			glyph.innerHTML = deckGlyph(item)
			glyph.setAttribute('aria-hidden', 'true')
			const words = deckElement('span', `${DECK_CLASS}-words`)
			const title = deckElement('span', `${DECK_CLASS}-title`)
			title.append(deckHighlight(item.title, view.query))
			const meta = deckElement('span', `${DECK_CLASS}-meta`, item.meta)
			words.append(title, meta)
			const trail = deckElement('span', `${DECK_CLASS}-trail`)
			for (const key of item.keys ?? []) trail.append(deckElement('kbd', `${DECK_CLASS}-key`, key))
			const enter = deckElement('span', `${DECK_CLASS}-enter`, '↵')
			enter.setAttribute('aria-hidden', 'true')
			trail.append(enter)
			row.append(glyph, words, trail)

			row.addEventListener('pointerenter', () => {
				view.selected = index
				deckPaintSelection(view, false)
			})
			row.addEventListener('pointerdown', (event) => {
				event.preventDefault()
				view.selected = index
				deckPaintSelection(view, false)
			})
			row.addEventListener('click', (event) => {
				event.preventDefault()
				deckExecute(view, item)
			})
			item.row = row
			view.items.push(item)
			parent.append(row)
		}

		/**
		 * Draw the result list for the current query. Results are rebuilt on every
		 * keystroke because the page may have moved since the last one, and because
		 * rebuilding is what makes a closing group disappear rather than linger.
		 */
		function deckRender() {
			const view = DECK_VIEW
			if (view === null || !view.open) return
			const copy = deckCopy()
			const parts = deckQueryParts(view.input.value)
			view.query = parts.query
			view.items = []
			view.list.replaceChildren()

			const sessions = parts.scope === 'actions' ? [] : deckRank(deckSessionItems(), parts.query)
			const actions = parts.scope === 'sessions' ? [] : deckRank(deckActionItems(), parts.query)
			const total = sessions.length + actions.length
			let shownSessions = sessions
			let shownActions = actions
			if (parts.scope === 'all' && shownSessions.length > DECK_SESSION_ROOM) {
				shownSessions = shownSessions.slice(0, DECK_SESSION_ROOM)
			}
			const roomLeft = Math.max(0, DECK_MAX - shownSessions.length)
			if (shownActions.length > roomLeft) shownActions = shownActions.slice(0, roomLeft)

			const appendGroup = (label, items, key) => {
				if (items.length === 0) return
				// A listbox may carry headings only through groups: the heading is the
				// group's accessible name, and the options are its children.
				const box = deckElement('div', `${DECK_CLASS}-groupbox`)
				box.setAttribute('role', 'group')
				const heading = deckElement('div', `${DECK_CLASS}-group`)
				heading.id = `${DECK_ID}-group-${key}`
				heading.append(deckElement('span', `${DECK_CLASS}-group-name`, label), deckElement('span', `${DECK_CLASS}-group-count`, String(items.length)))
				box.setAttribute('aria-labelledby', heading.id)
				box.append(heading)
				view.list.append(box)
				for (const item of items) deckAppendItem(view, item, box)
			}
			appendGroup(copy.sessions, shownSessions, 'sessions')
			appendGroup(copy.actions, shownActions, 'actions')

			if (view.items.length === 0) {
				const empty = deckElement('div', `${DECK_CLASS}-empty`)
				const mark = deckElement('span', `${DECK_CLASS}-empty-mark`)
				mark.innerHTML = DECK_ACTION_GLYPH
				mark.setAttribute('aria-hidden', 'true')
				empty.append(mark, deckElement('div', `${DECK_CLASS}-empty-title`, copy.emptyTitle), deckElement('div', `${DECK_CLASS}-empty-hint`, copy.emptyHint))
				view.list.append(empty)
			}

			view.count.textContent = copy.results(view.items.length, total)
			if (view.items.length === 0) view.selected = 0
			else if (view.selected >= view.items.length) view.selected = view.items.length - 1
			deckPaintSelection(view)
		}

		/**
		 * Move the selection by one or a page.
		 * @param delta - how many rows to travel.
		 */
		function deckMove(delta) {
			const view = DECK_VIEW
			if (view === null || !view.open || view.items.length === 0) return
			view.selected = (view.selected + delta + view.items.length) % view.items.length
			deckPaintSelection(view)
		}

		/**
		 * Close the overlay, give the page its scroll back, and restore the focus
		 * that opened it. The root stays in the document: a second open should not
		 * rebuild the focusable field the reader is about to type in.
		 * @returns whether a deck was open.
		 */
		function deckClose() {
			const view = DECK_VIEW
			if (view === null || !view.open) return false
			view.open = false
			view.root.removeAttribute('data-open')
			view.root.setAttribute('aria-hidden', 'true')
			view.root.inert = true
			view.root.setAttribute('inert', '')
			view.input.setAttribute('aria-expanded', 'false')
			if (typeof document !== 'undefined' && document.body !== null) document.body.classList.remove(DECK_LOCK)
			const focus = view.lastFocus
			view.lastFocus = null
			if (focus !== null && focus !== undefined && focus.isConnected !== false && typeof focus.focus === 'function') {
				focus.focus({ preventScroll: true })
			}
			return true
		}

		/**
		 * Open the deck on an empty query. A second invocation while it is already
		 * open brings the field back to the keyboard instead of closing the deck a
		 * reader is using.
		 */
		function deckOpen() {
			const view = deckEnsure()
			if (view === null) return
			if (view.open) {
				view.input.focus({ preventScroll: true })
				return
			}
			const active = document.activeElement
			view.lastFocus = active !== null && active !== undefined && active !== view.input && active !== document.body ? active : null
			view.open = true
			view.selected = 0
			view.query = ''
			view.input.value = ''
			view.root.removeAttribute('inert')
			view.root.inert = false
			view.root.setAttribute('aria-hidden', 'false')
			view.root.setAttribute('data-open', '')
			document.body.classList.add(DECK_LOCK)
			deckSyncCopy(view)
			deckRender()
			view.input.focus({ preventScroll: true })
			view.input.select()
		}

		/**
		 * Run one item after closing the overlay, so the chosen Session or control
		 * receives the same page state a pointer would have left it.
		 * @param view - the mounted overlay.
		 * @param item - the chosen result.
		 */
		function deckExecute(view, item) {
			if (item === undefined || item === null) return
			deckClose()
			try {
				item.run()
			} catch {
				// A control the shell has already unmounted is not a command the deck
				// can finish; closing cleanly is the useful half of the gesture.
			}
		}

		/**
		 * The deck's keyboard contract. It is installed in the capture phase and
		 * before the vim layer, so typing in the search field stays typing, Escape
		 * stays the deck's, and the shell behind cannot take the same key twice.
		 * @param event - the keydown.
		 */
		function deckKey(event) {
			const view = DECK_VIEW
			const key = String(event.key ?? '')
			const modifier = event.metaKey === true || event.ctrlKey === true
			if (modifier && event.shiftKey === true && !event.altKey && key.toLocaleLowerCase() === DECK_SHORTCUT) {
				event.preventDefault()
				event.stopImmediatePropagation()
				if (view !== null && view.open) {
					view.input.focus({ preventScroll: true })
					view.input.select()
				} else deckOpen()
				return
			}
			if (view === null || !view.open) return
			const inside = view.root.contains(event.target)
			if (!inside && key !== 'Escape') return
			if (event.isComposing === true) return
			// The deck is modal: no key that reaches it may also reach the shell's
			// vim layer, the composer or the page's own shortcuts.
			event.stopImmediatePropagation()
			if (key === 'Escape') {
				event.preventDefault()
				deckClose()
				return
			}
			if (key === 'Tab') {
				event.preventDefault()
				view.input.focus({ preventScroll: true })
				return
			}
			if (key === 'ArrowDown') {
				event.preventDefault()
				deckMove(1)
				return
			}
			if (key === 'ArrowUp') {
				event.preventDefault()
				deckMove(-1)
				return
			}
			if (key === 'PageDown') {
				event.preventDefault()
				deckMove(6)
				return
			}
			if (key === 'PageUp') {
				event.preventDefault()
				deckMove(-6)
				return
			}
			if (key === 'Enter') {
				event.preventDefault()
				deckExecute(view, view.items[view.selected])
			}
		}

		/**
		 * Install the deck: one capture listener, one lazy overlay, one `/deck`
		 * command and the language watch. The overlay is not even a node until the
		 * first open, which is why mounting this feature leaves the page unchanged.
		 * @param ctx - client root context.
		 * @returns the cleanup for the mount.
		 */
		function installDeck(ctx) {
			if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}
			const onKey = (event) => deckKey(event)
			window.addEventListener('keydown', onKey, true)
			const stopLanguage = deckFollowLanguage(ctx)
			const repaintCopy = () => {
				if (DECK_VIEW === null) return
				deckSyncCopy(DECK_VIEW)
				if (DECK_VIEW.open) deckRender()
			}
			DECK_LANGUAGE_READERS.add(repaintCopy)

			const stopCommand = ctx.inject(['commandUi'], (scoped) => {
				const commands = scoped.get('commandUi')
				if (commands === null || commands === undefined || typeof commands.register !== 'function') return () => {}
				return scoped.effect(() => commands.register({
					name: 'deck',
					label: () => deckCopy().commandLabel,
					description: () => deckCopy().commandDescription,
					available: () => true,
					ui: {
						kind: 'action',
						run: () => deckOpen(),
					},
				}), 'purifier: command deck command')
			})

			return () => {
				window.removeEventListener('keydown', onKey, true)
				DECK_LANGUAGE_READERS.delete(repaintCopy)
				if (typeof stopLanguage === 'function') stopLanguage()
				if (typeof stopCommand === 'function') stopCommand()
				if (DECK_VIEW !== null) {
					DECK_VIEW.root.remove()
					DECK_VIEW = null
				}
				if (typeof document !== 'undefined' && document.body !== null) document.body.classList.remove(DECK_LOCK)
			}
		}

		feature({
			id: 'command-deck',
			effects: [{ label: 'purifier: command deck', build: installDeck }],
		})
