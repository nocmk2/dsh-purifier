		/* ---------------------------------------------------------- the features */

		/**
		 * Every feature this bundle contributes, in the order the files under
		 * `src/` declare them. A feature owns its own stylesheet fragments, its own
		 * effects and its own slot claims, and appends itself here; `apply` walks
		 * this table and never learns a name, so a session adding a feature adds a
		 * file and meets no other session's edits.
		 */
		const FEATURES = []

		/**
		 * Register one feature, contributed for as long as this plugin is mounted.
		 * @param definition - what the feature contributes: the `id` a failure names
		 * it by, the `effects` to install (each with the label cordis reports and
		 * the builder it runs), the `slots` to claim (`name` to inject into,
		 * `options` as the shell's registration takes them, `occupant` to render),
		 * and a `setup` for what is neither.
		 */
		function feature(definition) {
			FEATURES.push(definition)
		}

