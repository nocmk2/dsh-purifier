/**
 * Purifier — the mark spec.
 *
 * The numbers the seven mode marks are drawn with, in one place because two
 * programs need them and neither owns them: `tools/mark-draw.mjs` draws the
 * files from them, and `verify.mjs` holds every drawing to them. A weight that
 * lived in both would be two weights the first time one of them was edited.
 *
 * What the numbers say:
 *
 *   - `BOX` is the square every drawing shares, and the one the app scales to
 *     whatever box it draws a mark in;
 *   - `HAND` is the weight of the pen: one number, because seven marks are a set
 *     by their hand and not by their shapes. 15 units is also the leg of the
 *     brackets the package's own icon is cut from, so a mark's own outline is
 *     drawn in the same hand as the furniture it stands between;
 *   - `TILE` is the ground every mark stands on — the near-black rounded square
 *     purifier's own icon is cut from, which is what makes seven files read as
 *     one family in a list;
 *   - `SEAM` separates a drawing's furniture from its ink. It is a comment
 *     rather than a shape so that `mark-table.mjs`, `verify.mjs` and
 *     `preset-icons.browser.mjs` can read a file at that line without any of them
 *     guessing at geometry;
 *   - `CORE` is the purifier core's brackets, which the four shipped modes wear
 *     because they speak for the core this bundle is built on.
 */

/** The box every mark is drawn in, and the box the app scales from. */
export const BOX = 256

/** The weight of the pen, in the box's own units. */
export const HAND = 15

/** The ground: the tile purifier's own icon and all seven marks are cut from. */
export const TILE = '<rect width="256" height="256" rx="56" fill="#111516"/>'

/** The seam: everything after this line in a file is the mark's ink. */
export const SEAM = '<!-- ink -->'

/**
 * The core's brackets, as the drawing's own geometry rather than as a string: an
 * inner edge and an outer one, each folded twice, with the corners turned round
 * by the stroke's join. They are the same two folds purifier's own icon carries,
 * at the same weight.
 */
export const CORE = [
	{ points: [[97, 55], [67, 73], [67, 183], [97, 201]], ink: '#F1F5F2' },
	{ points: [[159, 55], [189, 73], [189, 183], [159, 201]], ink: '#C8D0CD' },
]
