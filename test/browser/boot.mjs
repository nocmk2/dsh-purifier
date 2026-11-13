/** Loader registration for the file:// fixtures. */
export const BOOT = `window.__row = undefined
window.__ModuleLoader__ = { load: (row) => { window.__row = row } }
`
