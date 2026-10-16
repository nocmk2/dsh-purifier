		/* ------------------------------------------------- the settings page */

		/**
		 * The bundle's configuration as a page of the shell's own Settings panel.
		 *
		 * The panel's navigation is a projection of the `settings.section` list
		 * slot — one entry per package that declares one — and the shell mounts
		 * the selected entry in its content column, so one registration is one page
		 * beside General, Models, Plugins and the agent presets. This bundle is
		 * already editable from the Plugins page, twice over, and this is the same
		 * form a third time: the place a reader looks for a preference before they
		 * look for a plugin.
		 *
		 * The seat waits for the host to serve the namespace the form edits, so a
		 * deployment that never composed this bundle — or one with no settings
		 * provider — shows no trace of the page, and the registration goes when the
		 * namespace does. Nothing here writes: the form carries the write path, and
		 * the occupant is the very component the Plugins page mounts.
		 */

		/** The page's root class; its rules and its elements share the prefix. */
		const SETTINGS_PAGE_CLASS = 'dsh-purifier-settings'

		/**
		 * The seat in the shell's navigation: the id the section is keyed by, and
		 * the order that stands the page directly after the shipped Plugins page
		 * (15) and before the agent presets (20).
		 */
		const SETTINGS_PAGE_ID = 'purifier'
		const SETTINGS_PAGE_ORDER = 16

		/**
		 * The page's own words: the navigation entry, the heading, and the one
		 * sentence under it. A section draws its own heading — the panel supplies
		 * the frame, not the title — and the navigation label is read through the
		 * same language mirror the form follows.
		 */
		const SETTINGS_PAGE_COPY = {
			en: {
				nav: 'Purifier',
				title: 'Purifier',
				note: 'Every knob this bundle has, on one page: the orb, the rail, the caret, the keyboard, the completion, the commands, the notices, the core board and the import.',
			},
			zh: {
				nav: '净化器',
				title: '净化器',
				note: '本插件的全部开关都在这一页：光球、图标栏、光标、键盘、补全、命令、通知、编排面板与导入。',
			},
		}

		/**
		 * The page: the heading and its note, then the occupant the Plugins page
		 * mounts, on the same namespace scope. The panel hands a section its
		 * `close` too, which this page has no use for — the shell's own close
		 * control and Escape are the ways out.
		 *
		 * It is the one seat that asks the form for its search box: a page of its
		 * own is where a reader arrives looking for one knob by name, while the
		 * Plugins page's card and the loader row's page are read as the form they
		 * already are.
		 * @param props - the section's owner props, plus the injected namespace scope.
		 * @returns the page.
		 */
		function PurifierSettingsPage(props) {
			const language = useFormLanguage()
			const copy = pick(SETTINGS_PAGE_COPY, language)
			return jsxs('div', {
				className: SETTINGS_PAGE_CLASS,
				'data-plugin-settings': NAMESPACE,
				children: [
					jsx('h2', { className: `${SETTINGS_PAGE_CLASS}-title`, children: copy.title }),
					jsx('p', { className: `${SETTINGS_PAGE_CLASS}-note`, children: copy.note }),
					// The page's mark, between its words and its controls: the one
					// thing on this page that is not a knob.
					jsx(PurifierFlower, {}, 'mark'),
					jsx(PurifierConfig, { scope: props.scope, search: true }, 'form'),
				],
			})
		}

		/**
		 * Register the page once the host serves the namespace, and take it back
		 * when the namespace goes. The label is a thunk: the shell re-resolves
		 * every navigation label when the locale revision moves, which is the same
		 * signal the form's own language mirror follows.
		 * @param ctx - client root context.
		 */
		function installSettingsPage(ctx) {
			ctx.inject(['configForms'], (scoped) => {
				const forms = scoped.get('configForms')
				scoped.effect(() => forms.whileServed([NAMESPACE], () => {
					const scope = forms.get(NAMESPACE)
					return scoped.slots.inject('settings.section', () => scoped.slots.register(
						{
							name: 'settings.section',
							id: SETTINGS_PAGE_ID,
							order: SETTINGS_PAGE_ORDER,
							label: () => pick(SETTINGS_PAGE_COPY, FORM_LANGUAGE).nav,
							inject: () => ({ scope }),
						},
						PurifierSettingsPage,
					))
				}), 'purifier: settings page')
			})
		}

		/**
		 * The page owns no effect of its own — it waits for the settings provider
		 * through `ctx.inject`, the way the configuration page next door does, and
		 * the watch it registers belongs to the service that opened it.
		 */
		feature({ id: 'settings-page', setup: installSettingsPage })
