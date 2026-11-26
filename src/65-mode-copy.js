		/* -------------------------------------------------- the modes, translated */

		/**
		 * The picker's copy for the three modes, in the reader's language.
		 *
		 * The roster publishes a custom preset's name and description verbatim:
		 * `presetDisplayText` consults the shell's dictionaries only for the four
		 * shipped ids, because user-authored metadata is deliberately never
		 * translated. That default leaves exactly one owner for a translation of
		 * this bundle's own copy — this bundle — and a small, known set of surfaces
		 * to put it on: the spans the shell renders a preset's name and description
		 * in, wherever the picker shows them.
		 *
		 * So the overlay rewrites those spans in place and keeps watching while the
		 * shell reads Chinese, because the chip mounts late, the menu is created on
		 * demand and the roster in Settings renders after its read arrives. On a
		 * switch back to English it restores the shell's own copy in one pass and
		 * stands down: the strings the shell renders are the truth, and this overlay
		 * only ever holds a translation of them.
		 *
		 * The English side of the table is a copy of `modes.patch.yml`, which is the
		 * one thing here that can drift: `verify.mjs` fails when a description stops
		 * matching the declaration it translates.
		 */

		/** What `modes.patch.yml` declares, and what the picker shows in Chinese. */
		const MODE_COPY = [
			{
				id: 'protoss',
				name: 'Protoss mode',
				description: 'The line: one agent, one loop, no delegation and no orchestration. Cheapest of the three, and the right choice for work that is small, truly serial, or wants tight supervision.',
				zh: {
					name: 'Protoss 模式',
					description: '直线：单 agent、单循环，不委派、不编排。三种模式里最省的一种，适合小任务、真正串行的工作，或需要紧密盯着的活儿。',
				},
			},
			{
				id: 'zerg',
				name: 'Zerg mode',
				description: 'The swarm: independent shards run at the same time, each in a fresh worker context that returns evidence and nothing else. The engine merges and deduplicates what comes back, repairs what fell short, and has an independent verifier judge it.',
				zh: {
					name: 'Zerg 模式',
					description: '集群：彼此独立的分片同时开跑，每片一个全新的 worker 上下文，只带证据回来。引擎合并去重、补做没达标的分片，最后交给独立验证者裁决。',
				},
			},
			{
				id: 'terran',
				name: 'Terran mode',
				description: 'The graph: a contract-aware DAG with explicit dependency edges, readiness scheduling, blocked propagation, policy-based repair, and an independent verifier. Use it when the steps have real order and the run must be able to say what it proved.',
				zh: {
					name: 'Terran 模式',
					description: '图：带契约的 DAG，显式依赖边、就绪即跑、失败向下阻塞、按策略补做，外加一次独立验证。步骤之间确有先后、而且这次执行需要说清自己证明了什么时用它。',
				},
			},
		]

		/** The language this overlay translates into. */
		const COPY_LANGUAGE = 'zh'

		/**
		 * The session header's read-only preset label — the one surface here whose
		 * local name the rest of the shell also uses. `_label` is drawn by twenty-five
		 * different components (the goal panel, the agent roster, the settings rows,
		 * the usage stats), so a page-wide sweep of that name reaches every one of
		 * them; only the exact preset strings were ever rewritten, which is why this
		 * has been a silence rather than a wrong answer.
		 *
		 * The container is what says which `_label` this overlay means: the shell
		 * writes `data-slot` on every slot's outlet — one attribute, the slot's own
		 * key, on an anchor that is `display: contents` — and the header's label is
		 * registered into `conversation.session.header.actions`, the same seat this
		 * bundle's core board takes. So the selector asks for the label inside that
		 * one seating, and no other `_label` in the document is a candidate.
		 */
		const COPY_HEADER_LABEL = '[data-slot="conversation.session.header.actions"] [class*="_label"]'

		/**
		 * Where preset copy is rendered, by the stable half of each class name: the
		 * hash in front of the underscore is per build, the local name after it is
		 * not. The others are the new-task chip, the picker's menu rows and the
		 * roster cards in Settings, whose local names are each drawn by one
		 * component; the header's is the scoped one above.
		 */
		const COPY_SURFACES = [
			'[class*="_seatLabel"]',
			'[class*="_itemName"]',
			'[class*="_itemDesc"]',
			COPY_HEADER_LABEL,
			'[class*="_cardName"]',
			'[class*="_cardDesc"]',
		]

		/**
		 * Quiet time before a pass. A streamed answer mutates the document
		 * constantly, and none of those mutations can change a preset label, so the
		 * overlay waits for the DOM to settle rather than sweeping per frame.
		 */
		const COPY_SETTLE_MS = 120

		/**
		 * The two directions of the table, so a locale switch can be undone as
		 * exactly as it was applied.
		 * @returns the English-to-Chinese and Chinese-to-English tables.
		 */
		function copyTables() {
			const toChinese = new Map()
			const toEnglish = new Map()
			for (const mode of MODE_COPY) {
				toChinese.set(mode.name, mode.zh.name)
				toChinese.set(mode.description, mode.zh.description)
				toEnglish.set(mode.zh.name, mode.name)
				toEnglish.set(mode.zh.description, mode.description)
			}
			return { toChinese, toEnglish }
		}

		/**
		 * Rewrite one labelled element, or restore it.
		 *
		 * An element that owns nothing but text is replaced whole. One that carries
		 * an icon beside its text — the session header's label, and the picker's
		 * chip once its reveal animation has finished — has only its text nodes
		 * touched, because replacing the content would take the icon out with it.
		 * The `title` is the same copy in a hover, so it moves with it.
		 * @param element - a node from one of the surfaces.
		 * @param table - the direction to translate in.
		 */
		function rewriteCopy(element, table) {
			if (element.children.length === 0) {
				if (typeof element.textContent === 'string') {
					const next = table.get(element.textContent.trim())
					if (next !== undefined && next !== element.textContent) element.textContent = next
				}
			} else {
				for (const child of element.childNodes) {
					if (child.nodeType !== 3) continue
					const next = table.get(String(child.nodeValue ?? '').trim())
					if (next !== undefined) child.nodeValue = next
				}
			}
			const title = typeof element.getAttribute === 'function' ? element.getAttribute('title') : null
			const nextTitle = title === null ? undefined : table.get(title.trim())
			if (nextTitle !== undefined) element.setAttribute('title', nextTitle)
		}

		/**
		 * Install the overlay: one pass now, one on every locale change, and a
		 * debounced pass on every document mutation while Chinese is active.
		 *
		 * The locale service is a peer that may mount after this bundle, so the
		 * overlay waits for it instead of reading it once: a first pass with no
		 * locale to read would be a pass that never comes again.
		 * @param ctx - client root context.
		 */
		function installModeCopy(ctx) {
			ctx.inject(['locale'], (scoped) => {
				scoped.effect(() => {
					const locale = scoped.get('locale')
					if (locale == null || typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return () => {}
					const tables = copyTables()
					const root = document.documentElement ?? document.body ?? null
					let observer = null
					let settle = null

					/** Whether the shell is reading the language this overlay translates into. */
					const active = () => locale.getSnapshot?.().active === COPY_LANGUAGE

					/**
					 * One pass over every surface.
					 * @param table - the direction to translate in.
					 */
					const sweep = (table) => {
						for (const selector of COPY_SURFACES) {
							for (const element of document.querySelectorAll(selector)) rewriteCopy(element, table)
						}
					}

					/** Stop watching; a pass already scheduled is cancelled. */
					const standDown = () => {
						if (observer !== null) {
							observer.disconnect()
							observer = null
						}
						if (settle !== null) {
							window.clearTimeout(settle)
							settle = null
						}
					}

					/** Watch the document for the surfaces the shell mounts later. */
					const watch = () => {
						if (observer !== null || root === null || typeof MutationObserver !== 'function') return
						observer = new MutationObserver(() => {
							if (settle !== null) return
							settle = window.setTimeout(() => {
								settle = null
								sweep(active() ? tables.toChinese : tables.toEnglish)
							}, COPY_SETTLE_MS)
						})
						observer.observe(root, { childList: true, subtree: true, characterData: true })
					}

					/** Apply the reading's direction once, then keep up with what mounts. */
					const apply = () => {
						const chinese = active()
						standDown()
						sweep(chinese ? tables.toChinese : tables.toEnglish)
						if (chinese) watch()
					}

					apply()
					const unsubscribe = locale.subscribe?.(apply)
					return () => {
						standDown()
						unsubscribe?.()
					}
				}, 'purifier: mode copy')
			})
		}

		feature({ id: 'mode-copy', setup: installModeCopy })

