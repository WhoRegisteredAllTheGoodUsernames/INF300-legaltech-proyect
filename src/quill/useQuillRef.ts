import { useEffect, useRef, type RefObject } from 'react'
import Quill from 'quill'
import Delta from 'quill-delta'
import 'quill/dist/quill.snow.css'

export function useQuillRef(toolbar: boolean, content?: Delta): [RefObject<HTMLDivElement | null>, RefObject<Quill | null>]{
	const wrapperRef = useRef<HTMLDivElement | null>(null)
	const quillRef = useRef<Quill | null>(null)

	useEffect(() => {
		const wrapper = wrapperRef.current
		if (!wrapper) {
			return
		}

		wrapper.innerHTML = ''
		const container = document.createElement('div')
		wrapper.appendChild(container)

		const quillOpts = {
			theme: 'snow',
			modules: toolbar ? {} : { 'toolbar': false }
		}

		const quill = new Quill(container, quillOpts)

		quillRef.current = quill

		if (content) {
			quill.setContents(content)
		}
		return () => {
			quillRef.current = null
			wrapper.innerHTML = ''
		}
	})

	useEffect(() => {
		const quill = quillRef.current
		if (!quill || !content) {
			return
		}

		quill.setContents(content)
	}, [content])

	return [wrapperRef, quillRef]
}

