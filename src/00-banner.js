/**
 * Purifier — browser half.
 *
 * This file is the artifact's banner: the first fragment of the concatenation
 * `assemble.mjs` writes into `lib/client.js`, and the one that opens the
 * registration every later fragment lives inside. It is written directly
 * against the two contracts the shell enforces — an out-of-tree profile bundle
 * has no tsdown face.
 *
 *   1. `window.__ModuleLoader__.load({ id, factory })` only registers the
 *      factory; `id` must equal this package's name because that is the row id
 *      the boot graph carries. Module bodies (and any CSS injection) belong
 *      inside the factory, which materializes on first import.
 *   2. The materialized exports are an ordinary Cordis plugin face (`apply`,
 *      with `inject` for the services it reads), plus one handle the self-check
 *      regenerates this package's logo files from. The only imports are baseline
 *      module-table externals: `react`, `react/jsx-runtime`.
 *
 * The bundle contributes four things: a stylesheet, one occupant for the
 * sidebar's brand mark — a bot whose gaze follows the pointer, in the box the
 * shipped whale mark used to fill — the bundle's own configuration form on the
 * Plugins page, which is where the host half's knobs are edited, and the vim
 * layer that drives the whole shell from the keyboard. The logo is not one of
 * them: it is a file this module writes (`icon.svg`), which the shell's plugin
 * inventory reads out of the manifest without ever mounting the bundle in a
 * page. Each of the four is one file under `src/`; see the README's Layout.
 */

/** This package's name, which is also the loader id and the bundle's slot key. */
const PACKAGE = 'dsh-purifier'

window.__ModuleLoader__.load({
	id: PACKAGE,
	factory: (require) => {
		var module = { exports: {} }
		var exports = module.exports
		Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
		const { jsx, jsxs } = require('react/jsx-runtime')
		const { useEffect, useId, useRef, useState } = require('react')

