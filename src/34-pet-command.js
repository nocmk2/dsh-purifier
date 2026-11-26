		/* ------------------------------------------------------ the pet command */

		/**
		 * The `/pet` row in the shell's own slash menu: a client-owned command
		 * whose whole behavior is the knob the settings form also writes. The pet
		 * has no window of its own and no process to start — it is one overlay the
		 * page draws while `petEnabled` is on — so "open the pet" is this switch,
		 * said from the composer instead of from the form.
		 *
		 * A client command, not a model message: the row, its label and its
		 * availability follow this bundle, and the token never reaches the draft.
		 * The label states what the press will do, because the command's feedback
		 * is the pet appearing or leaving rather than a line in the transcript.
		 *
		 * The registry is a peer plugin's, and a profile bundle may mount before
		 * it, so the row is registered when the service arrives rather than read
		 * once and lost. The write goes through `applyKnob`, the same path the
		 * form's switch takes: the pet follows in the same frame, and the host is
		 * told the value a reload should come back with.
		 * @param ctx - client root context.
		 */
		function petCommand(ctx) {
			ctx.inject(['commandUi'], (scoped) => {
				const commands = scoped.get('commandUi')
				if (commands === null || commands === undefined || typeof commands.register !== 'function') return
				scoped.effect(() => commands.register({
					name: 'pet',
					label: () => (TUNING.petEnabled >= 0.5 ? 'Hide the pet' : 'Show the pet'),
					description: () => 'Stand the pet in the corner of the page, or leave the page without her',
					// The shell asks every contribution whether it is offered, on a path
					// that does not guard the call: a row without this throws inside the
					// menu it was registered for. The pet is always offered; the label is
					// what says which way the press goes.
					available: () => true,
					ui: {
						kind: 'action',
						run: () => {
							applyKnob('petEnabled', TUNING.petEnabled >= 0.5 ? 0 : 1)
						},
					},
				}), 'purifier: pet command')
			})
		}

		feature({ id: 'pet-command', setup: petCommand })
