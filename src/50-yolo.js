		/* -------------------------------------------------------- the yolo toggle */

		/**
		 * The yolo switch, where the reader already is.
		 *
		 * The knob itself is answered on the host half — the agent answers its own
		 * `ask_user_question` instead of stopping — and the only place it could be
		 * flipped was the bundle's configuration page, three clicks deep on the
		 * Plugins page. That is the wrong distance for this particular switch: it
		 * is the one knob whose whole subject is *a question about to be asked*, so
		 * the moment a reader wants it is the moment they are standing in the
		 * composer, and a switch they have to go and find is a switch they will not
		 * find in time.
		 *
		 * So it also stands in the composer dock, beside the turn stats: one small
		 * capsule that says what it is and whether it is on, and flips on a click.
		 * It is the same knob, not a second one — a click goes through `applyKnob`,
		 * the same call the configuration form makes, so the two controls are the
		 * same value seen twice and cannot drift. The write it queues is the same
		 * debounced write, so flipping it persists into the profile patch exactly
		 * as moving the form's switch does.
		 *
		 * It is deliberately quiet. The dock is the shell's own row — a status
		 * line, a turn timer — and a control that shouted there would be worse than
		 * the trip to the Plugins page. It reads as a caption until the pointer is
		 * on it, and only its "on" state carries an accent, because off is the
		 * default and the safe state and does not need to be announced.
		 */

		/** Presentation hooks for the toggle. */
		const YOLO_CLASS = 'dsh-purifier-yolo'

		/**
		 * What the capsule says, in the shell's language. Two words rather than a
		 * sentence: this is a status line's neighbour, and the paragraph that
		 * explains the knob belongs in the form's hint, where there is room for it.
		 * The title carries the rest.
		 */
		const YOLO_COPY = {
			en: { label: 'YOLO', on: 'On', off: 'Off', title: 'Answer the agent’s questions for me — its recommended option, or the first it offered — instead of stopping to ask. Click to switch.' },
			zh: { label: '免打扰', on: '开', off: '关', title: '本该停下来问你的问题，由它自己作答——优先选推荐的、否则选第一个——然后继续跑。点一下切换。' },
		}

		/**
		 * The words for the language the shell is being read in. The form next door
		 * follows the locale service the same way; this reads the same setting and
		 * falls back to English, which is what a deployment with no locale service
		 * gets.
		 * @returns the copy for the current language.
		 */
		function yoloCopy() {
			return FORM_LANGUAGE === 'zh' ? YOLO_COPY.zh : YOLO_COPY.en
		}

		/**
		 * The switch as the composer dock renders it: one item of that row, holding
		 * the knob's current value and flipping it on a click.
		 *
		 * The value is read from `TUNING` and re-read whenever the knob table
		 * announces a move, so the form's switch and this one always agree — a
		 * change made in either place repaints both. A read-only namespace renders
		 * the state but cannot flip it, the same rule the form's controls follow.
		 * @returns the capsule.
		 */
		function YoloToggle() {
			const [, bump] = useState(0)
			// One subscription per mounted capsule, following `LIVE`: the knob's own
			// announcement is what a flip in the form sends, and what a flip here
			// sends to the form.
			useEffect(() => {
				const notify = () => bump((count) => count + 1)
				LIVE.add(notify)
				return () => { LIVE.delete(notify) }
			}, [])
			const copy = yoloCopy()
			const on = TUNING.yoloEnabled === 1
			return jsx('button', {
				type: 'button',
				className: YOLO_CLASS,
				'data-on': on ? 'true' : 'false',
				role: 'switch',
				'aria-checked': on,
				title: copy.title,
				'aria-label': `${copy.label} — ${on ? copy.on : copy.off}`,
				onClick: () => applyKnob('yoloEnabled', on ? 0 : 1),
				children: [
					jsx('span', { className: `${YOLO_CLASS}-label`, children: copy.label }, 'label'),
					jsx('span', { className: `${YOLO_CLASS}-state`, children: on ? copy.on : copy.off }, 'state'),
				],
			})
		}

		/**
		 * The toggle, and its home in the shell's own composer dock: the same list
		 * slot the vim status line and the side conversation's line take, ranked so
		 * it stands after them and keeps the row's own order.
		 */
		feature({
			id: 'yolo',
			slots: [{
				name: 'conversation.composer.dock',
				options: { name: 'conversation.composer.dock', id: 'purifier-yolo', order: 12 },
				occupant: YoloToggle,
			}],
		})
