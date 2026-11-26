/**
 * The pet's media contract.
 *
 * The player picks from three pools by file name and never guesses one, so a
 * clip with the wrong prefix is a clip she never plays — silently, because the
 * manifest simply leaves it out. And a clip re-encoded without its alpha
 * channel, or at another size, still plays: it just shows a black box, or a
 * character that changes scale at every handover.
 *
 * The naming rule is pinned against the manifest reduction. The media itself is
 * read with ffprobe when the machine has it — the delivery contract is
 * 640x360, 24fps, VP9 with `alpha_mode=1` — and skipped where it does not,
 * because a portable suite cannot install a media tool.
 */

import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { PET_DIR_URL, PET_KINDS, petKind, petManifest } from '../../lib/pet-manifest.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PET_DIR = path.resolve(HERE, '../../lib/pet')

/** The delivery contract every clip is held to. */
const CONTRACT = { width: 640, height: 360, rate: '24/1', codec: 'vp9' }

test('a clip belongs to the pool its file name declares, and nothing else is served', () => {
	assert.equal(petKind('idle-chibi.webm'), 'idle')
	assert.equal(petKind('action-wave.webm'), 'action')
	assert.equal(petKind('click-chibi.webm'), 'click')
	assert.equal(petKind('notes.txt'), undefined)
	assert.equal(petKind('chibi-idle.webm'), undefined, 'the pool is the prefix, not a word anywhere in the name')
	const manifest = petManifest(['click-chibi.webm', 'idle-chibi.webm', 'README.md', 'action-wave.webm'])
	assert.deepEqual(manifest.idle, [{ name: 'idle-chibi', url: `${PET_DIR_URL}idle-chibi.webm` }])
	assert.deepEqual(manifest.action.map((clip) => clip.name), ['action-wave'])
	assert.deepEqual(manifest.click.map((clip) => clip.name), ['click-chibi'])
	for (const kind of PET_KINDS) assert.ok(Array.isArray(manifest[kind]), `${kind} is present even when empty`)
})

test('every pool is present even when the bundle ships nothing', () => {
	const empty = petManifest([])
	assert.deepEqual(empty, { idle: [], action: [], click: [] })
})

test('what this bundle ships covers the three things the player has to do', () => {
	const files = readdirSync(PET_DIR)
	const manifest = petManifest(files)
	assert.ok(manifest.idle.length > 0, 'an idle and something to react with are the minimum for a pet that is alive')
	assert.ok(manifest.click.length > 0, 'a press with no reaction is a dead corner')
	assert.ok(manifest.action.length > 0, 'the pool she draws her own departures from')
	for (const clip of [...manifest.idle, ...manifest.action, ...manifest.click]) {
		assert.ok(files.includes(`${clip.name}.webm`), `${clip.name} is a file on disk`)
	}
})

test('the clips keep the delivery contract: 640x360, 24fps, VP9 with an alpha channel', (t) => {
	const available = (() => {
		try {
			return execFileSync('ffprobe', ['-version'], { encoding: 'utf8' })
		} catch {
			return null
		}
	})()
	if (available === null) {
		t.skip('ffprobe is not installed on this machine; the media contract was not read')
		return
	}
	assert.match(available, /ffprobe version/, 'ffprobe answered')
	const files = readdirSync(PET_DIR).filter((name) => name.endsWith('.webm')).sort()
	assert.ok(files.length > 0, 'the bundle ships at least one clip')
	for (const file of files) {
		const output = execFileSync('ffprobe', [
			'-v', 'error',
			'-select_streams', 'v:0',
			'-show_streams',
			path.join(PET_DIR, file),
		], { encoding: 'utf8' })
		const field = (name) => new RegExp(`^${name}=(.*)$`, 'm').exec(output)?.[1]?.trim()
		assert.equal(field('codec_name'), CONTRACT.codec, `${file} is VP9`)
		assert.equal(field('width'), String(CONTRACT.width), `${file} is ${CONTRACT.width}px wide`)
		assert.equal(field('height'), String(CONTRACT.height), `${file} is ${CONTRACT.height}px tall`)
		assert.equal(field('r_frame_rate'), CONTRACT.rate, `${file} is 24fps`)
		assert.equal(field('TAG:alpha_mode'), '1', `${file} carries its alpha channel`)
		assert.equal(petKind(file) !== undefined, true, `${file} has a pool prefix, so the manifest lists it`)
	}
})
