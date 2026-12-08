import js from '@eslint/js'
import globals from 'globals'

export default [
	{
		// src/ files are deliberate slices of a shared factory, not JS modules.
		// lint first checks assembly freshness, then parses that exact factory.
		ignores: ['.tmp/**', '.pnpm-store/**', 'node_modules/**', 'outputs/**', 'coverage/**', 'src/**', 'film/build/**'],
	},
	{
		files: ['**/*.{js,mjs}'],
		languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.node, ...globals.browser } },
		rules: {
			'constructor-super': 'error',
			'no-dupe-args': 'error',
			'no-dupe-class-members': 'error',
			'no-duplicate-case': 'error',
			'no-func-assign': 'error',
			'no-undef': 'error',
			'no-unsafe-finally': 'error',
			'valid-typeof': 'error',
		},
	},
	{ files: ['lib/client.js'], languageOptions: { sourceType: 'script' } },
	{
		files: ['scripts/**/*.mjs', 'test/support/**/*.mjs', 'test/unit/**/*.mjs', 'test/suites.mjs', 'eslint.config.mjs'],
		rules: js.configs.recommended.rules,
	},
]
