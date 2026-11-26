			/* The clipboard, motions and painted ranges share one reading of a message. */
			const messageBuffers = new WeakMap()
			let graphemes

			const messageBuffer = (stop) => {
				const cached = messageBuffers.get(stop.el)
				if (cached) return cached
				const chunks = []
				const parts = []
				let size = 0
				let gap = ''
				const separate = (lineBreaks) => { if (gap.length < lineBreaks.length) gap = lineBreaks }
				const visit = (node) => {
					if (node.nodeType === 3) {
						const value = node.nodeValue
						if (!value || (gap && /^\s*\n\s*$/.test(value) && !node.parentElement?.closest('pre'))) return
						if (size && gap) { parts.push(gap); size += gap.length }
						gap = ''
						chunks.push({ node, start: size, end: size + value.length })
						parts.push(value)
						size += value.length
						return
					}
					if (node.nodeType !== 1 || node.matches('button,input,textarea,select,[role="button"],[contenteditable],[hidden],[aria-hidden="true"],svg,script,style,noscript,template')) return
					if (node.tagName === 'BR') { gap += '\n'; return }
					const paragraph = node.matches('p,pre,blockquote,h1,h2,h3,h4,h5,h6,ul,ol,table')
					const boundary = paragraph ? '\n\n' : node.matches('div,li,tr,td,th,section,article,dt,dd') ? '\n' : ''
					separate(boundary)
					for (const child of node.childNodes) visit(child)
					separate(boundary)
				}
				visit(stop.el)
				const text = parts.join('')
				const cells = []
				const offsets = []
				const lines = []
				let lineStart = 0
				graphemes ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' })
				for (const { segment, index } of graphemes.segment(text)) {
					const at = cells.length
					if (/[\r\n]/.test(segment)) {
						if (lineStart < at) lines.push({ start: lineStart, end: at })
						lineStart = at + 1
					}
					offsets.push(index)
					cells.push(segment)
				}
				if (lineStart < cells.length) lines.push({ start: lineStart, end: cells.length })
				offsets.push(text.length)
				const buffer = { text, chunks, cells, offsets, lines }
				messageBuffers.set(stop.el, buffer)
				return buffer
			}

			/** First index satisfying an ordered predicate, or length. */
			const firstTextIndex = (length, matches) => {
				let low = 0
				let high = length
				while (low < high) {
					const mid = Math.floor((low + high) / 2)
					if (matches(mid)) high = mid
					else low = mid + 1
				}
				return low
			}

			const lineIndex = ({ lines }, at) => Math.min(lines.length - 1,
				firstTextIndex(lines.length, (i) => lines[i].end > at))

			/** Offsets in a DOM Range are UTF-16. Cursor positions count graphemes. */
			const textRanges = ({ chunks, offsets }, from, to) => {
				const start = offsets[from]
				const end = offsets[to]
				const ranges = []
				let i = firstTextIndex(chunks.length, (at) => chunks[at].end > start)
				for (; i < chunks.length && chunks[i].start < end; i++) {
					const chunk = chunks[i]
					const range = document.createRange()
					range.setStart(chunk.node, Math.max(0, start - chunk.start))
					range.setEnd(chunk.node, Math.min(end, chunk.end) - chunk.start)
					ranges.push(range)
				}
				return ranges
			}
