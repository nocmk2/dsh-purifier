			/* ------------------------------------------------------------- wiring */

			/** Keep the runtime flags in step with the knob the moment the
			 * projection moves it. */
			const readKnobs = () => {
				sequenceMs = TUNING.vimSequenceMs
				autoInsert = TUNING.vimAutoInsert >= 0.5
				const wanted = TUNING.vimEnabled >= 0.5
				if (wanted !== live) {
					live = wanted
					if (!live) {
						draftCaret = null
						clearSequence()
						trimPool(badgePool, 0)
						trimPool(markPool, 0)
						helpBox.style.display = 'none'
						mode = 'normal'
					}
				}
				paint()
			}
			// The watch belongs to the injected settings scope, which cordis
			// disposes with this plugin: there is nothing here to release.
			watchTuning(ctx, readKnobs)

			// A scroll moves every rect the cursor was placed from, so the boxes are
			// forgotten once per frame rather than once per scroll event.
			let scrollPending = 0
			const onScroll = () => {
				if (!live || scrollPending !== 0) return
				scrollPending = window.requestAnimationFrame(() => {
					scrollPending = 0
					// A scroll moves every box the cursor was placed from but does not
					// change what the page holds: the boxes are forgotten rather than
					// read again, so the frame costs the cursor's own box and nothing
					// else. A mutation leaves the level stale for the next key, which
					// re-reads it through `refresh`; a scroll must not read it here.
					// A sidebar collapse fires scrolls out of the reflowing frame, and
					// a full read in this frame forces layout for every candidate
					// while the track is already moving — on a long conversation that
					// is a second of frozen main thread for a cursor that did not
					// move. The stop already in hand is painted from its own box; a
					// stop the shell has unmounted is left for the next key rather
					// than measured at 0,0.
					forgetBoxes()
					if (stale && stops[index]?.el?.isConnected === false) return
					paint()
				})
			}
			const onResize = () => { if (!live) return; stale = true; refresh(true); paint() }
			// A window that loses the focus has no composition in flight any more, and
			// a flag left set would leave the keyboard with an input method that is not
			// there. The composition's own end arrives too; this is the floor under it.
			const onWindowBlur = () => { clearSequence(); composing = false; leaveOnCompositionEnd = false; paint() }

			/**
			 * The input method has the keyboard while it composes. Tracked on the
			 * document rather than read off one field, because the composition can be
			 * in any field the shell focused — and because a keydown is not obliged to
			 * carry `isComposing`.
			 */
			const onCompositionStart = () => {
				composing = true
				leaveOnCompositionEnd = false
				if (pending || count) { clearSequence(); paint() }
			}
			const onCompositionEnd = () => {
				composing = false
				if (!leaveOnCompositionEnd) return
				leaveOnCompositionEnd = false
				if (live && mode === 'insert') setMode('normal')
			}

			window.addEventListener('keydown', onKeyDown, true)
			window.addEventListener('pointerdown', onPointerDown, true)
			window.addEventListener('focusin', onFocusIn, true)
			window.addEventListener('scroll', onScroll, { passive: true, capture: true })
			window.addEventListener('resize', onResize)
			window.addEventListener('blur', onWindowBlur)
			document.addEventListener('compositionstart', onCompositionStart, true)
			document.addEventListener('compositionend', onCompositionEnd, true)
			stale = true
			refresh(true)
			readModal()
			paint()

			return () => {
				window.removeEventListener('keydown', onKeyDown, true)
				window.removeEventListener('pointerdown', onPointerDown, true)
				window.removeEventListener('focusin', onFocusIn, true)
				window.removeEventListener('scroll', onScroll, { capture: true })
				window.removeEventListener('resize', onResize)
				window.removeEventListener('blur', onWindowBlur)
				document.removeEventListener('compositionstart', onCompositionStart, true)
				document.removeEventListener('compositionend', onCompositionEnd, true)
				if (scrollPending !== 0) window.cancelAnimationFrame(scrollPending)
				if (pendingTimer !== 0) window.clearTimeout(pendingTimer)
				if (noteTimer !== 0) window.clearTimeout(noteTimer)
				observer?.disconnect()
				vimSeat.watch.delete(adoptSeat)
				layer.remove()
			}
		}

		/**
		 * The layer, and the status line's home in the shell's own chrome: a list
		 * slot in the composer dock, where it renders beside the turn stats under
		 * the composer. Ranked after them, so the row keeps its own order.
		 */
		feature({
			id: 'vim',
			effects: [{ label: 'purifier: vim layer', build: installVim }],
			slots: [{
				name: 'conversation.composer.dock',
				options: { name: 'conversation.composer.dock', id: 'purifier-vim', order: 10 },
				occupant: VimStatusSeat,
			}],
		})


