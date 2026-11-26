/**
 * The pet's clips, as data: which files this bundle ships, which pool each one
 * belongs to, and the URL it is served on.
 *
 * The naming rule is the whole contract — `idle-…` loops, `action-…` is one of
 * the things she does on her own, `click-…` answers a press — so it lives here
 * where a test can read it without a host, and the route that serves the
 * manifest is a thin wrapper over this reduction.
 */

/** The URL prefix every clip is served under. */
export const PET_DIR_URL = '/purifier/pet/'

/**
 * The kinds of clip the pet plays, read off the first word of a file's name. A
 * file without one of these prefixes is not a pet clip and is never served.
 */
export const PET_KINDS = ['idle', 'action', 'click']

/**
 * The kind a clip file name declares, or `undefined` when it declares none.
 * @param file - a clip file name.
 * @returns `idle`, `action`, `click` or undefined.
 */
export function petKind(file) {
	const kind = file.slice(0, file.indexOf('-'))
	return PET_KINDS.includes(kind) ? kind : undefined
}

/**
 * The manifest: which clips exist, grouped by kind, with the name and the URL
 * each is served on. The browser half picks from these lists and never guesses
 * a file name.
 * @param files - the clip file names the bundle ships.
 * @returns the grouped manifest, every pool present even when it is empty.
 */
export function petManifest(files) {
	const groups = Object.fromEntries(PET_KINDS.map((kind) => [kind, []]))
	for (const file of [...files].sort()) {
		const kind = petKind(file)
		if (kind === undefined) continue
		groups[kind].push({ name: file.replace(/\.webm$/, ''), url: `${PET_DIR_URL}${file}` })
	}
	return groups
}
