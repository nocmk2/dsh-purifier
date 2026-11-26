/** Loader registration and the routes a file:// fixture cannot serve. */
export const BOOT = `window.__row = undefined
window.__ModuleLoader__ = { load: (row) => { window.__row = row } }
;(() => {
const previousFetch = window.fetch.bind(window)
window.fetch = (url, init) => {
if (String(url) === '/purifier/side' && (init?.method ?? 'GET') === 'GET') {
// The sidebar's marks read the standing side declarations back. No fixture
// declares one, and a GET is not a request these checks count.
return Promise.resolve({ ok: true, json: async () => ({ ok: true, pairs: [] }) })
}
return previousFetch(url, init)
}
})()`
