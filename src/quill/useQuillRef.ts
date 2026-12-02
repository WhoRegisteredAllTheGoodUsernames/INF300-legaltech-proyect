import { useEffect, useRef, type RefObject } from 'react'
import Quill, { type Range } from 'quill'
import Delta, { type Op } from 'quill-delta'
import 'quill/dist/quill.snow.css'
import '@/quill/registry'

export function useQuillRef(
	toolbar: boolean,
	content?: { ops: Op[] },
	options?: {
		readOnly?: boolean
		onUserChange?: () => void
	}
): [
	RefObject<HTMLDivElement | null>,
	RefObject<Quill | null>,
	RefObject<Range | null>
] {
	const wrapperRef = useRef<HTMLDivElement | null>(null)
	const quillRef = useRef<Quill | null>(null)
	const lastRangeRef = useRef<Range | null>(null)
	const initialContentRef = useRef(content)
	const onUserChangeRef = useRef(options?.onUserChange)

	useEffect(() => {
		onUserChangeRef.current = options?.onUserChange
	}, [options?.onUserChange])

	useEffect(() => {
		initialContentRef.current = content
	}, [content])

	const readOnly = options?.readOnly ?? false

	useEffect(() => {
		const wrapper = wrapperRef.current
		if (!wrapper) {
			return
		}

		wrapper.innerHTML = ''
		const container = document.createElement('div')
		wrapper.appendChild(container)

		const quill = new Quill(container, {
			theme: 'snow',
			readOnly,
			modules: toolbar && !readOnly
				? {
						toolbar: [
							[{ header: [1, 2, 3, false] }],
							['bold', 'italic', 'underline', 'strike'],
							[{ list: 'ordered' }, { list: 'bullet' }],
							[{ align: [] }],
							['blockquote', 'clean']
						]
					}
				: { toolbar: false }
		})

		quillRef.current = quill

		if (initialContentRef.current) {
			quill.setContents(new Delta(initialContentRef.current.ops), 'silent')
		}

		const handleSelection = (range: Range | null) => {
			if (range) {
				lastRangeRef.current = range
			}
		}

		const handleTextChange = (_delta: Delta, _old: Delta, source: string) => {
			if (source === 'user') {
				onUserChangeRef.current?.()
			}
		}

		quill.on('selection-change', handleSelection)
		quill.on('text-change', handleTextChange)

		return () => {
			quill.off('selection-change', handleSelection)
			quill.off('text-change', handleTextChange)
			quillRef.current = null
			wrapper.innerHTML = ''
		}
	}, [toolbar, readOnly])

	useEffect(() => {
		const quill = quillRef.current
		if (!quill || !content) {
			return
		}
		quill.setContents(new Delta(content.ops), 'silent')
	}, [content])

	return [wrapperRef, quillRef, lastRangeRef]
}
