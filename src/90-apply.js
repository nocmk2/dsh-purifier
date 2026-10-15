		/* --------------------------------------------------------------- apply */

		/**
		 * Contribute every registered feature for as long as this plugin is
		 * mounted, in the order the files under `src/` declare them: the stylesheet,
		 * the bot in the mark's cell, the sidebar rail, the vim layer with its seat
		 * in the shell's composer dock, the caret, the bundle's configuration form,
		 * and the loader orbs. Each feature's own file says what it contributes;
		 * this function never learns their names.
		 * @param ctx - Client root context.
		 */
		function apply(ctx) {
			for (const entry of FEATURES) {
				// The effect callback receives no context of its own, so the builder is
				// handed one from here.
				for (const effect of entry.effects ?? []) ctx.effect(() => effect.build(ctx), effect.label)
				for (const slot of entry.slots ?? []) {
					ctx.slots.inject(slot.name, () => ctx.slots.register(slot.options, slot.occupant))
				}
				entry.setup?.(ctx)
			}
		}

		exports.apply = apply
		exports.inject = inject
		return module.exports
