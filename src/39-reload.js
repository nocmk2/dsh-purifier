		/* ---------------------------------------------------- the reload command */

		/**
		 * The `/reload` row in the shell's own slash menu: one press fetches this page
		 * again, from the host, with nothing retained but what the Session holds.
		 *
		 * It exists for the one thing a page cannot repair from inside itself. The
		 * shell hot-swaps this bundle's client half — `dsh-client-hmr` stat-polls
		 * every graph row's bundle and reloads a module when its file moves — but it
		 * does that over one long-lived event stream, and its own client says what
		 * happens when that stream ends: graph changes stop until the page reloads.
		 * A machine that slept, a tunnel that reconnected, a host that restarted
		 * under the window: each leaves the page running with live reload quietly
		 * dead, and the only cure used to be quitting the application.
		 *
		 * A reload is also how a rebuild gets on screen without touching the host: the
		 * client bundle is fetched again on boot, so the row is the cheap half of the
		 * restart. A turn that is running belongs to the host and keeps running; the
		 * window comes back and re-attaches to it.
		 *
		 * It does not rebuild anything, and it does not reload the host half. A changed
		 * `lib/index.js` is the host's row to reload, and a command that claimed to
		 * have done it would be a command that lies about what is on screen.
		 *
		 * `available` is not decoration: the shell asks every contribution whether it
		 * is offered, on a path that does not guard the call, so a row without it
		 * throws inside the menu it was meant to appear in.
		 * @param ctx - client root context.
		 */
		function reloadCommand(ctx) {
			ctx.inject(['commandUi'], (scoped) => {
				const commands = scoped.get('commandUi')
				if (commands === null || commands === undefined || typeof commands.register !== 'function') return
				scoped.effect(() => commands.register({
					name: 'reload',
					label: () => 'Reload this window',
					description: () => 'Fetch the page again: reconnects live reload and loads the newest client bundle',
					available: () => true,
					ui: {
						kind: 'action',
						run: () => {
							const at = typeof window === 'undefined' ? undefined : window.location
							if (at !== undefined && at !== null && typeof at.reload === 'function') at.reload()
						},
					},
				}), 'purifier: reload command')
			})
		}

		feature({ id: 'reload', setup: reloadCommand })
