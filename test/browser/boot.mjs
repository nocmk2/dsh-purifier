/** Loader registration and the routes a file:// fixture cannot serve. */
export const BOOT = `window.__row = undefined
window.__ModuleLoader__ = { load: (row) => { window.__row = row } }
;(() => {
	const previousFetch = window.fetch.bind(window)
	window.__petManifestReads = 0
	window.fetch = (url, init) => {
		if (String(url) === '/purifier/side' && (init?.method ?? 'GET') === 'GET') {
			// The sidebar's marks read the standing side declarations back. No fixture
			// declares one, and a GET is not a request these checks count.
			return Promise.resolve({ ok: true, json: async () => ({ ok: true, pairs: [] }) })
		}
		if (String(url) !== '/purifier/pet/manifest.json') return previousFetch(url, init)
		window.__petManifestReads += 1
		// No media in keyboard/layout fixtures; every other request keeps its real handler.
		return Promise.resolve({ ok: true, json: async () => ({ idle: [], action: [], click: [] }) })
	}
})()`
