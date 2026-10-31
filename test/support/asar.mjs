import { closeSync, fstatSync, openSync, readSync } from 'node:fs'

/**
 * Read one packed UTF-8 entry without npx/network access or a stale global cache.
 * The DSH client bundles used by the checks are packed files, not symlinks.
 * @param {string} archive
 * @param {string} entry
 */
export function readAsarText(archive, entry) {
	const fd = openSync(archive, 'r')
	try {
		const size = fstatSync(fd).size
		/** @param {number} offset @param {number} length */
		const read = (offset, length) => {
			if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset < 0 || length < 0 || offset + length > size) {
				throw new Error(`invalid asar range for ${entry}`)
			}
			const buffer = Buffer.alloc(length)
			if (readSync(fd, buffer, 0, length, offset) !== length) throw new Error(`truncated asar: ${archive}`)
			return buffer
		}
		const head = read(0, 16)
		const headerSize = head.readUInt32LE(4)
		const jsonLength = head.readUInt32LE(12)
		if (headerSize < 8 || headerSize > 64 * 1024 * 1024 || jsonLength > headerSize - 8) throw new Error(`invalid asar header: ${archive}`)
		const tree = JSON.parse(read(8, headerSize).toString('utf8', 8, 8 + jsonLength))
		let node = tree
		for (const part of entry.split('/')) node = node?.files?.[part]
		if (!node || node.files || node.link || node.unpacked) throw new Error(`not a packed file: ${entry} in ${archive}`)
		return read(8 + headerSize + Number(node.offset), node.size).toString('utf8')
	} finally {
		closeSync(fd)
	}
}
