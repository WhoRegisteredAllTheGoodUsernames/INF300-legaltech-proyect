import { ContractToolbar } from '@/quill/contract'
import { useQuillRef } from '@/quill/useQuillRef'
import Delta from 'quill-delta'

export function QuillEditor({
	content,
	embedToolbar
} : {
	content?: Delta
	embedToolbar: boolean
}) {
	const [wrapperRef, quillRef] = useQuillRef(true, content)

	return (
		<div>
			{embedToolbar ? (
				<ContractToolbar
					quillRef={quillRef}
				/>
			) : (<p/>)}
			<div ref={wrapperRef} />
		</div>
	)
}

