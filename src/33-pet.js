		/* ---------------------------------------------------------------- the pet */

		/**
		 * The IP pet: a transparent clip that stands in the page's bottom-right
		 * corner, does something now and then, and answers a press.
		 *
		 * The clips are not named in this file. The node half serves a manifest of
		 * what the bundle ships — an idle loop or three, the small actions it does
		 * on its own, and the reactions a press can land on — and this player
		 * chooses from those lists. Adding a clip is dropping a file into
		 * `lib/pet/`; nothing here changes.
		 *
		 * Two `<video>` elements take turns rather than one swapping its source:
		 * a source swap unmounts the decoder and the character blinks out for a
		 * frame between clips. The idle element preloads whatever it expects to
		 * play next while the current clip runs, so a handover is an opacity
		 * change on an element that is already decoded.
		 *
		 * The overlay is outside React on purpose, like the rest of this bundle's
		 * paint: the element lives for the life of the window and changes only
		 * when a knob moves. It is also `pointer-events: none` except for one
		 * centred ellipse over the body, so the corner it stands in still belongs
		 * to whatever is underneath.
		 */

		/** The overlay's own class; the sheet dresses it. */
		const PET_CLASS = 'dsh-purifier-pet'
		/** Where the manifest and the clips it names are served from. */
		const PET_MANIFEST = '/purifier/pet/manifest.json'
		/** The chance an idle hands the next slot to one of the actions, when it has any. */
		const PET_ACTION_CHANCE = 0.45
		/** A clip that did not decode in time is skipped rather than waited on forever. */
		const PET_READY_TIMEOUT = 4000
		/** Where a dragged pet's corner is remembered; a browser that refuses storage keeps the default. */
		const PET_STORE = 'purifier:pet-pos'
		/** The gap a placed pet keeps from the window's own edge. */
		const PET_INSET = 8
		/** Movement under this is a press on the pet, not a drag of it. */
		const PET_DRAG_SLOP = 4

		/**
		 * Which clip plays when the current one ends.
		 *
		 * After an idle, roughly half the time is one of the small actions, so the
		 * pet is doing something on its own without becoming a slideshow. After an
		 * action it goes back to idling, with the odd run of two.
		 * @param last - the kind of the clip that just ended.
		 * @param pool - the manifest, grouped by kind.
		 * @param pick - the random source, injected for the deterministic check.
		 * @returns the clip to play next, or null when the bundle ships none.
		 */
		function petNext(last, pool, pick = Math.random) {
			const idle = pool.idle ?? []
			const action = pool.action ?? []
			if (idle.length === 0 && action.length === 0) return null
			if (idle.length === 0) return action[Math.floor(pick() * action.length)] ?? null
			if (action.length === 0) return idle[Math.floor(pick() * idle.length)] ?? null
			// An action is a short departure; idling is the resting state.
			const wantAction = last === 'action' ? pick() < 0.15 : pick() < PET_ACTION_CHANCE
			const list = wantAction ? action : idle
			return list[Math.floor(pick() * list.length)] ?? null
		}

		/**
		 * Mount the pet, or stand it down when the knob is off.
		 *
		 * The elements are created once and then only shown or hidden: a clip that
		 * is already decoded starts on the beat, and re-creating a `video` per
		 * toggle would request the files again each time the form is touched.
		 * @param ctx - client root context.
		 * @returns the cleanup that unmounts the overlay.
		 */
		function installPet(ctx) {
			if (typeof document === 'undefined' || typeof window === 'undefined') return () => {}

			const root = document.createElement('div')
			root.className = PET_CLASS
			root.setAttribute('aria-hidden', 'true')

			const clips = [document.createElement('video'), document.createElement('video')]
			for (const clip of clips) {
				clip.muted = true
				clip.playsInline = true
				clip.preload = 'auto'
				clip.disablePictureInPicture = true
				clip.setAttribute('tabindex', '-1')
				clip.className = 'dsh-purifier-pet-clip'
			}
			clips[0].className += ' dsh-purifier-pet-front'

			/** The one part of the corner that answers a press. */
			const hit = document.createElement('div')
			hit.className = 'dsh-purifier-pet-hit'
			root.append(clips[0], clips[1], hit)
			document.body.append(root)

			const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

			/**
			 * Where the pet stands, in viewport pixels from the top-left. It is the
			 * one thing this feature remembers between windows: a reader who moved
			 * the pet expects it there next time, and the knob's corner is only the
			 * fallback. A pet dragged to a spot the window can no longer hold is
			 * pulled back on screen rather than left half outside.
			 */
			let box = { x: 0, y: 0 }
			/** The drag in flight, or null while the pointer is not on the pet. */
			let drag = null

			/** The box a given width knob draws: the clip's own 16:9 frame. */
			const metrics = () => {
				const w = Math.round(TUNING.petSize)
				return { w, h: Math.round((w * 9) / 16) }
			}

			/** Keep the box on screen, wholly, with a small margin from every edge. */
			const clamp = (x, y) => {
				const { w, h } = metrics()
				const maxX = Math.max(PET_INSET, window.innerWidth - w - PET_INSET)
				const maxY = Math.max(PET_INSET, window.innerHeight - h - PET_INSET)
				return {
					x: Math.min(Math.max(PET_INSET, x), maxX),
					y: Math.min(Math.max(PET_INSET, y), maxY),
				}
			}

			/** The corner the knob ships: bottom-right, 18px in. */
			const corner = () => {
				const { w, h } = metrics()
				return clamp(window.innerWidth - w - 18, window.innerHeight - h - 18)
			}

			/** What the last session dragged this pet to, if anything. */
			const remembered = () => {
				try {
					const raw = window.localStorage.getItem(PET_STORE)
					if (raw === null) return null
					const found = JSON.parse(raw)
					if (Number.isFinite(found?.x) && Number.isFinite(found?.y)) return { x: found.x, y: found.y }
				} catch {
					// A browser that refuses storage is a browser that forgets; the pet
					// still stands where the knob says.
				}
				return null
			}

			/** Put the box where it is now, clamped and on screen. */
			const place = (x, y) => {
				box = clamp(x, y)
				root.style.left = `${box.x}px`
				root.style.top = `${box.y}px`
			}

			/** Remember where the reader left it. */
			const remember = () => {
				try {
					window.localStorage.setItem(PET_STORE, JSON.stringify(box))
				} catch {}
			}
			/** The manifest, once it arrives. */
			let pool = null
			/** Index of the element in front; the other one preloads. */
			let front = 0
			/** What the front element is playing, and what the other one holds. */
			let playing = null
			let next = null
			/** Whether the knobs want the pet on, and whether it may move right now. */
			let on = false
			let live = true
			let disposed = false

			const frontEl = () => clips[front]
			const backEl = () => clips[1 - front]

			/** Play a clip, ignoring the rejection a policy or a pause causes. */
			const start = (el) => {
				const started = el.play()
				if (started !== undefined && typeof started.catch === 'function') started.catch(() => {})
			}

			/** Hand the frame to `el`, taking it from the one in front. */
			const promote = (el) => {
				const previous = frontEl()
				if (previous === el) return
				el.classList.add('dsh-purifier-pet-front')
				previous.classList.remove('dsh-purifier-pet-front')
				previous.pause()
				front = clips.indexOf(el)
			}

			/** Ask an element to hold a clip, without playing it. */
			const load = (el, clip) => {
				if (clip === null || el.dataset.clip === clip.url) return
				el.dataset.clip = clip.url
				el.src = clip.url
				el.load()
			}

			/** What comes after `clip`; loaded into the element behind while it runs. */
			const queue = (clip) => {
				next = pool === null ? null : petNext(clip?.kind ?? 'idle', pool)
				load(backEl(), next)
			}

			/** Play a clip now, interrupting whatever is in front. */
			const show = (clip) => {
				if (clip === null) return
				const el = backEl()
				playing = clip
				load(el, clip)
				const go = () => {
					if (disposed || !on) return
					// A reader who asked for less motion gets the character's first
					// frame rather than her loop: the clip is loaded and stood in
					// front the same way, it is simply never played, and the next one
					// is not fetched. The chain only advances from `ended`, so this is
					// a still — and turning the preference back on starts the frame
					// already behind the handover.
					if (reduced.matches) {
						promote(el)
						return
					}
					start(el)
					promote(el)
					queue(clip)
				}
				if (el.readyState >= 2) go()
				else {
					// A clip that never arrives must not freeze the chain: the
					// timeout plays it anyway (the browser will catch up), and a
					// later `ended` or the next click moves on.
					const at = window.setTimeout(go, PET_READY_TIMEOUT)
					el.addEventListener('canplay', () => { window.clearTimeout(at); go() }, { once: true })
				}
			}

			/** The first clip of a chain: an idle when the bundle ships one. */
			const first = () => {
				if (pool === null) return
				const list = (pool.idle?.length ? pool.idle : pool.action) ?? []
				show(list[Math.floor(Math.random() * list.length)] ?? null)
			}

			const onEnded = (event) => {
				if (!on || disposed) return
				const el = event.currentTarget
				if (el !== frontEl() || playing === null) return
				if (playing.kind === 'click' && next !== null) {
					// The reaction handed back to whatever was queued before it.
					show(next)
					return
				}
				show(next ?? (pool === null ? null : petNext(playing.kind, pool)))
			}

			/**
			 * A press on the pet: play a reaction, then hand the frame back to the
			 * chain it was already on. A press during a reaction restarts that one
			 * rather than queueing a second.
			 */
			const react = () => {
				if (!on || reduced.matches || pool === null) return
				const reactions = pool.click ?? []
				if (reactions.length === 0) return
				show(reactions[Math.floor(Math.random() * reactions.length)])
			}

			/**
			 * The pointer goes down on the pet: a drag from here on, unless it
			 * travels less than a few pixels, which is how a press is told from a
			 * drag without a timer.
			 */
			const onPointerDown = (event) => {
				if (!on || (event.button !== undefined && event.button !== 0)) return
				event.preventDefault()
				hit.setPointerCapture?.(event.pointerId)
				drag = { id: event.pointerId, x: event.clientX, y: event.clientY, ox: box.x, oy: box.y, moved: 0 }
				root.classList.add('is-dragging')
			}

			const onPointerMove = (event) => {
				if (drag === null || event.pointerId !== drag.id) return
				event.preventDefault()
				const dx = event.clientX - drag.x
				const dy = event.clientY - drag.y
				drag.moved = Math.max(drag.moved, Math.hypot(dx, dy))
				place(drag.ox + dx, drag.oy + dy)
			}

			const onPointerUp = (event) => {
				if (drag === null || event.pointerId !== drag.id) return
				const { moved } = drag
				drag = null
				root.classList.remove('is-dragging')
				hit.releasePointerCapture?.(event.pointerId)
				if (moved >= PET_DRAG_SLOP) remember()
				else react()
			}

			/** A cancelled pointer is a drag that never happened: keep the old spot. */
			const onPointerCancel = () => {
				if (drag !== null) place(drag.ox, drag.oy)
				drag = null
				root.classList.remove('is-dragging')
			}

			/** A resized window pulls a pet that is now outside it back on screen. */
			const onResize = () => place(box.x, box.y)

			/** A hidden tab is not being watched; its clips are not decoded. */
			const onVisibility = () => {
				live = !document.hidden
				if (!live) {
					for (const clip of clips) clip.pause()
					return
				}
				if (!on || playing === null || reduced.matches) return
				start(frontEl())
			}

			/** A preference change takes effect without a reload. */
			const onReduced = () => {
				if (!on) return
				if (reduced.matches) for (const clip of clips) clip.pause()
				else if (playing !== null) start(frontEl())
			}

			/** The knobs, applied to elements that already exist. */
			const apply = () => {
				const want = TUNING.petEnabled >= 0.5
				root.style.width = `${metrics().w}px`
				// The width knob moves the box's edges; a placement the reader chose
				// keeps its corner and is only pulled back when the new size would
				// carry it off screen.
				place(box.x, box.y)
				if (want === on) return
				on = want
				root.toggleAttribute('data-on', on)
				if (!on) {
					for (const clip of clips) clip.pause()
					return
				}
				if (playing === null) first()
				else start(frontEl())
			}

			for (const clip of clips) clip.addEventListener('ended', onEnded)
			hit.addEventListener('pointerdown', onPointerDown)
			hit.addEventListener('pointermove', onPointerMove)
			hit.addEventListener('pointerup', onPointerUp)
			hit.addEventListener('pointercancel', onPointerCancel)
			window.addEventListener('resize', onResize)
			document.addEventListener('visibilitychange', onVisibility)
			if (typeof reduced.addEventListener === 'function') reduced.addEventListener('change', onReduced)

			// The manifest is a read like any other: no store, because the file list
			// is what the bundle on disk ships and a cached copy outlives an edit.
			fetch(PET_MANIFEST, { cache: 'no-store' })
				.then((response) => (response.ok ? response.json() : null))
				.then((manifest) => {
					if (disposed || manifest === null) return
					pool = {
						idle: Array.isArray(manifest.idle) ? manifest.idle.map((clip) => ({ ...clip, kind: 'idle' })) : [],
						action: Array.isArray(manifest.action) ? manifest.action.map((clip) => ({ ...clip, kind: 'action' })) : [],
						click: Array.isArray(manifest.click) ? manifest.click.map((clip) => ({ ...clip, kind: 'click' })) : [],
					}
					// The knobs may already be on — the first `apply` ran before the
					// manifest landed and had nothing to start. Start the chain now,
					// and leave a pet that is switched off alone.
					if (on && playing === null) first()
				})
				.catch(() => {})

			box = remembered() ?? corner()
			place(box.x, box.y)
			apply()
			// The projection is the other way a knob moves: a profile patch saying
			// `petEnabled: 0` lands after this overlay exists, and a reader whose
			// file says so must not see her. `watchTuning` reads that value,
			// subscribes to later ones, and keeps this paint in the shared table —
			// the seam every other knob-driven feature here uses.
			watchTuning(ctx, apply)

			return () => {
				disposed = true
				for (const clip of clips) {
					clip.removeEventListener('ended', onEnded)
				}
				hit.removeEventListener('pointerdown', onPointerDown)
				hit.removeEventListener('pointermove', onPointerMove)
				hit.removeEventListener('pointerup', onPointerUp)
				hit.removeEventListener('pointercancel', onPointerCancel)
				window.removeEventListener('resize', onResize)
				document.removeEventListener('visibilitychange', onVisibility)
				if (typeof reduced.removeEventListener === 'function') reduced.removeEventListener('change', onReduced)
				// The sources are dropped so a remount requests the clips again
				// rather than holding decoded megabytes after the switch is off.
				for (const clip of clips) {
					clip.pause()
					clip.removeAttribute('src')
					clip.load()
				}
				root.remove()
			}
		}

		feature({
			id: 'pet',
			effects: [{ label: 'purifier: pet', build: installPet }],
		})
