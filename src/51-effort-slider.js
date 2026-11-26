/* -------------------------------------------------------- the effort slider */

/**
 * The shell draws the model menu's effort levels as a vertical column of
 * radio rows. The sheet lays those same rows on their side and paints one
 * horizontal track, but the pointer is the part CSS cannot write: a drag
 * has to follow the hand, snap to the nearest tap, and then let the shell
 * select it. This pass supplies only that gesture — the option elements,
 * their roles, their labels and their click handlers stay the shell's.
 *
 * Every group the watcher finds gets the same treatment: its selected
 * index is projected onto `--dsh-purifier-effort-position`, a pointer
 * track runs from the group's own horizontal padding, and ArrowLeft /
 * ArrowRight walk the rows when the pane has the keyboard. Nothing here
 * changes the DOM tree a React commit owns; the only attributes written
 * are this pass's own markers.
 */

/** The one menu whose direct child is a column of radio rows. */
const EFFORT_SLIDER_GROUP = "[role='menu'] > div:has(> button[role='menuitemradio'])"

/** The marker that says this group already has the gesture attached. */
const EFFORT_SLIDER_MARK = 'data-purifier-effort-slider'

/** Present only while a pointer owns the thumb. */
const EFFORT_SLIDER_DRAGGING = 'data-purifier-effort-dragging'

/** The fraction of the track the thumb sits at, as a number in [0, 1]. */
const EFFORT_SLIDER_POSITION = '--dsh-purifier-effort-position'

/**
 * The option buttons under one slider group, in DOM order.
 * @param group - the effort pane's row container.
 * @returns the radio rows, whether or not they are enabled.
 */
function effortSliderOptions(group) {
	return Array.from(group.children).filter((child) => child.getAttribute('role') === 'menuitemradio')
}

/**
 * The row the shell currently marks as selected, or the first when a
 * projection has not settled yet.
 * @param options - the group's radio rows.
 * @returns the selected index.
 */
function effortSliderSelected(options) {
	const at = options.findIndex((option) => option.getAttribute('aria-checked') === 'true')
	return at < 0 ? 0 : at
}

/**
 * The fraction that centres one stop on the rail. Stops are laid out by
 * flex, so the centre of stop `i` of `n` is `(i + 0.5) / n` of the width
 * between the group's own paddings — exactly what the thumb's `left`
 * expression resolves.
 * @param index - the stop's index.
 * @param count - how many stops the group holds.
 * @returns the fraction in [0, 1].
 */
function effortSliderStop(index, count) {
	return count <= 1 ? 0.5 : (Math.max(0, Math.min(count - 1, index)) + 0.5) / count
}

/**
 * The stop nearest to a fraction of the track.
 * @param fraction - the pointer's fraction in [0, 1].
 * @param count - how many stops the group holds.
 * @returns the nearest stop's index.
 */
function effortSliderNearest(fraction, count) {
	return Math.max(0, Math.min(count - 1, Math.floor(Math.max(0, Math.min(1, fraction)) * count)))
}

/**
 * Where a client x stands between the group's two horizontal paddings.
 * The browser has already laid the group out by the time a pointer reaches
 * it, so the padding is the same 14px the sheet uses for the rail.
 * @param group - the effort pane's row container.
 * @param clientX - the pointer's viewport x.
 * @returns the fraction in [0, 1].
 */
function effortSliderFraction(group, clientX) {
	const rect = group.getBoundingClientRect()
	const style = window.getComputedStyle(group)
	const left = rect.left + (Number.parseFloat(style.paddingLeft) || 0)
	const right = rect.right - (Number.parseFloat(style.paddingRight) || 0)
	return right <= left ? 0.5 : Math.max(0, Math.min(1, (clientX - left) / (right - left)))
}

/**
 * Move the thumb to a fraction. The row's own CSS transition decides
 * whether that is a slide or an immediate jump.
 * @param group - the effort pane's row container.
 * @param fraction - the fraction in [0, 1].
 */
function effortSliderPlace(group, fraction) {
	group.style.setProperty(EFFORT_SLIDER_POSITION, String(Math.max(0, Math.min(1, fraction))))
}

/**
 * Clean up one group when the plugin unmounts.
 * @typedef {() => void} EffortSliderTeardown
 */

/**
 * Attach the drag, click and keyboard gesture to one effort group. The
 * group is the only element this pass listens on, so a removed menu takes
 * its listeners with it; the teardown is for an unmount while it is open.
 * @param group - the effort pane's row container.
 * @returns the teardown for this group.
 */
function bindEffortSlider(group) {
	group.setAttribute(EFFORT_SLIDER_MARK, '')
	let drag = null
	let suppressClick = false

	/** Project the shell's selected row onto the rail. */
	const refresh = () => {
		if (!group.hasAttribute(EFFORT_SLIDER_MARK)) return
		const options = effortSliderOptions(group)
		if (options.length === 0) return
		if (!group.hasAttribute(EFFORT_SLIDER_DRAGGING)) {
			effortSliderPlace(group, effortSliderStop(effortSliderSelected(options), options.length))
		}
	}

	/**
	 * The browser's click from the pointerup must not reach the shell before
	 * this pass has chosen the snapped row. The synthetic click below is a
	 * separate event and is allowed through.
	 */
	const onClick = (event) => {
		if (!suppressClick) return
		suppressClick = false
		event.preventDefault()
		event.stopImmediatePropagation()
	}

	/** Start a drag anywhere on the rail's horizontal body. */
	const onPointerDown = (event) => {
		if (event.button !== 0) return
		const options = effortSliderOptions(group)
		if (options.length === 0 || options.every((option) => option.disabled)) return
		const target = event.target instanceof Element ? event.target.closest("button[role='menuitemradio']") : null
		drag = {
			pointerId: event.pointerId,
			startX: event.clientX,
			moved: false,
			target,
		}
		group.setAttribute(EFFORT_SLIDER_DRAGGING, '')
		effortSliderPlace(group, effortSliderFraction(group, event.clientX))
		try {
			group.setPointerCapture(event.pointerId)
		} catch {
			// Pointer capture is an optimisation: a browser without it still
			// receives the moves that stay over the slider body.
		}
		event.preventDefault()
	}

	/** Follow the pointer while it owns the thumb. */
	const onPointerMove = (event) => {
		if (drag === null || event.pointerId !== drag.pointerId) return
		if (Math.abs(event.clientX - drag.startX) > 3) drag.moved = true
		effortSliderPlace(group, effortSliderFraction(group, event.clientX))
		event.preventDefault()
	}

	/**
	 * Snap to the row under the pointer and hand that row's own click back
	 * to the shell. The pointerup's browser click is suppressed first, so a
	 * drag that began on one label can settle on another without selecting
	 * both.
	 */
	const onPointerUp = (event) => {
		if (drag === null || event.pointerId !== drag.pointerId) return
		const options = effortSliderOptions(group)
		const fraction = effortSliderFraction(group, event.clientX)
		let index = effortSliderNearest(fraction, options.length)
		if (!drag.moved && drag.target !== null) {
			const at = options.indexOf(drag.target)
			if (at >= 0) index = at
		}
		const option = options[index]
		group.removeAttribute(EFFORT_SLIDER_DRAGGING)
		if (options.length > 0) effortSliderPlace(group, effortSliderStop(index, options.length))
		try {
			group.releasePointerCapture(event.pointerId)
		} catch {
			// The pointer can be released by the browser before this handler.
		}
		drag = null
		event.preventDefault()
		if (option === undefined || option.disabled) return
		suppressClick = true
		window.setTimeout(() => {
			suppressClick = false
			option.click()
		}, 0)
	}

	/** Return the thumb to the shell's value if the pointer is cancelled. */
	const onPointerCancel = () => {
		drag = null
		suppressClick = false
		group.removeAttribute(EFFORT_SLIDER_DRAGGING)
		refresh()
	}

	/** Left and Right are the slider's own keys; Home and End reach its ends. */
	const onKeyDown = (event) => {
		const step =
			event.key === 'ArrowRight' || event.key === 'End' ? 1 : event.key === 'ArrowLeft' || event.key === 'Home' ? -1 : 0
		if (step === 0) return
		const options = effortSliderOptions(group)
		if (options.length === 0) return
		const current = effortSliderSelected(options)
		const next =
			event.key === 'Home'
				? 0
				: event.key === 'End'
					? options.length - 1
					: Math.max(0, Math.min(options.length - 1, current + step))
		event.preventDefault()
		event.stopPropagation()
		const option = options[next]
		if (next !== current && option !== undefined && !option.disabled) option.click()
	}

	refresh()
	group.addEventListener('pointerdown', onPointerDown, { passive: false })
	group.addEventListener('pointermove', onPointerMove, { passive: false })
	group.addEventListener('pointerup', onPointerUp, { passive: false })
	group.addEventListener('pointercancel', onPointerCancel)
	group.addEventListener('click', onClick, true)
	group.addEventListener('keydown', onKeyDown, true)
	return () => {
		group.removeEventListener('pointerdown', onPointerDown)
		group.removeEventListener('pointermove', onPointerMove)
		group.removeEventListener('pointerup', onPointerUp)
		group.removeEventListener('pointercancel', onPointerCancel)
		group.removeEventListener('click', onClick, true)
		group.removeEventListener('keydown', onKeyDown, true)
		group.removeAttribute(EFFORT_SLIDER_MARK)
		group.removeAttribute(EFFORT_SLIDER_DRAGGING)
		group.style.removeProperty(EFFORT_SLIDER_POSITION)
	}
}

/**
 * Watch the document for the effort menu the shell portals in when the
 * reader drills into Effort. The menu is mounted once per opening and
 * React then changes only the selected row's `aria-checked`, so the same
 * watcher listens for that attribute and reprojects the thumb.
 * @param ctx - client root context.
 */
function installEffortSlider(ctx) {
	ctx.effect(() => {
		if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return () => {}
		const root = document.documentElement ?? document.body ?? null
		/** @type {Map<Element, EffortSliderTeardown>} */
		const bound = new Map()
		let observer = null
		let settle = null

		/** Take one pass over every group the menu has rendered. */
		const sweep = () => {
			for (const group of document.querySelectorAll(EFFORT_SLIDER_GROUP)) {
				const teardown = bound.get(group)
				if (teardown !== undefined) {
					// React can replace the options under a group that stays put; refresh is the only part of binding that is not permanent.
					const options = effortSliderOptions(group)
					if (options.length > 0 && !group.hasAttribute(EFFORT_SLIDER_DRAGGING)) {
						group.style.setProperty(
							EFFORT_SLIDER_POSITION,
							String(effortSliderStop(effortSliderSelected(options), options.length)),
						)
					}
					continue
				}
				bound.set(group, bindEffortSlider(group))
			}
			// A closed menu is removed by React without a callback. The map's teardown
			// is the listener set, so a detached group leaves it now.
			for (const [group, teardown] of bound) {
				if (group.isConnected) continue
				teardown()
				bound.delete(group)
			}
		}

		/** Coalesce the streams of child and aria mutations into one pass. */
		const schedule = () => {
			if (settle !== null) return
			settle = window.setTimeout(() => {
				settle = null
				sweep()
			}, 16)
		}

		/** Whether a node just added or removed is one the slider cares about. */
		const carriesSlider = (node) => {
			if (node === null || typeof node !== 'object' || node.nodeType !== 1) return false
			if (typeof node.matches === 'function') {
				if (node.matches(EFFORT_SLIDER_GROUP)) return true
				if (node.getAttribute('role') === 'menuitemradio' && node.closest(EFFORT_SLIDER_GROUP) !== null) return true
			}
			return typeof node.querySelector === 'function' && node.querySelector(EFFORT_SLIDER_GROUP) !== null
		}

		/** Follow only the menu's arrival, its removal and its checked row. */
		const onMutations = (records) => {
			for (const record of records) {
				if (record.type === 'attributes') {
					if (record.target.getAttribute?.('role') === 'menuitemradio') {
						schedule()
						return
					}
					continue
				}
				for (const node of record.addedNodes) {
					if (!carriesSlider(node)) continue
					schedule()
					return
				}
				for (const node of record.removedNodes) {
					if (!carriesSlider(node)) continue
					schedule()
					return
				}
			}
		}

		if (root !== null && typeof MutationObserver === 'function') {
			observer = new MutationObserver(onMutations)
			observer.observe(root, {
				childList: true,
				subtree: true,
				attributes: true,
				attributeFilter: ['aria-checked'],
			})
		}
		sweep()
		return () => {
			if (observer !== null) {
				observer.disconnect()
				observer = null
			}
			if (settle !== null) {
				window.clearTimeout(settle)
				settle = null
			}
			for (const teardown of bound.values()) teardown()
			bound.clear()
		}
	}, 'purifier: effort slider')
}

feature({ id: 'effort-slider', setup: installEffortSlider })
