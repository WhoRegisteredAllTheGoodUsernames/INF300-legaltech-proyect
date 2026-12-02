import { useEffect, type RefObject } from 'react'
import type { Op } from 'quill-delta'
import { ParametricTemplateManager } from '@/components/quill/ParametricTemplateManager'
import { useQuillRef } from '@/quill/useQuillRef'
import type { BlotContact, BlotVariable } from '@/types/registry'

export function QuillEditor({
	content,
	embedToolbar,
	readOnly = false,
	contacts = [],
	setContacts,
	variables = [],
	setVariables,
	onUserChange,
	getOpsRef
}: {
	content?: { ops: Op[] }
	embedToolbar: boolean
	readOnly?: boolean
	contacts?: BlotContact[]
	setContacts?: React.Dispatch<React.SetStateAction<BlotContact[]>>
	variables?: BlotVariable[]
	setVariables?: React.Dispatch<React.SetStateAction<BlotVariable[]>>
	onUserChange?: () => void
	getOpsRef?: RefObject<(() => Op[]) | null>
}) {
	const [wrapperRef, quillRef, lastRangeRef] = useQuillRef(!readOnly, content, {
		readOnly,
		onUserChange
	})

	useEffect(() => {
		if (!getOpsRef) return
		getOpsRef.current = () => quillRef.current?.getContents().ops ?? []
		return () => {
			getOpsRef.current = null
		}
	}, [getOpsRef, quillRef])

	return (
		<div className={readOnly ? 'quill-viewer' : 'quill-editor'}>
			{embedToolbar && !readOnly && setContacts && setVariables && (
				<ParametricTemplateManager
					quillRef={quillRef}
					lastRangeRef={lastRangeRef}
					contacts={contacts}
					setContacts={setContacts}
					variables={variables}
					setVariables={setVariables}
					onTemplateChange={() => onUserChange?.()}
				/>
			)}
			<div ref={wrapperRef} />
		</div>
	)
}
