/** A fresh assertion recorder for each suite; no global state or process exits. */
export function createChecks({ trace = process.env.PURIFIER_TRACE === '1', strict = process.env.PURIFIER_STRICT === '1' } = {}) {
	/** @type {string[]} */
	const lines = []
	/** @type {string[]} */
	const failures = []
	/**
	 * Keep the historical output format so existing report consumers still work.
	 * @param {string} label
	 * @param {unknown} ok
	 * @param {string} [detail]
	 */
	function check(label, ok, detail = '') {
		lines.push(`${ok ? 'ok  ' : 'FAIL'}  ${label}${detail === '' ? '' : ` — ${detail}`}`)
		if (!ok) failures.push(label)
		if (trace) process.stderr.write(`· ${label}\n`)
	}
	/** Missing integration prerequisites must not look like a pass in strict runs. */
	function skip(/** @type {string} */ label) {
		if (strict) check(label, false, 'required prerequisite is missing')
		else lines.push(`skip  ${label}`)
	}
	return { check, skip, lines, failures }
}
