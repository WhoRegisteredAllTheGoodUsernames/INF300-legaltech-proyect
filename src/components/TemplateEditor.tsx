import { use } from 'react'
import type { Template } from '@/types/template'
import { QuillEditor } from '@/components/QuillEditor'

function TemplateEditor({
	templatePromise
}: {
	templatePromise: Promise<Template>
}) {
	const template = use(templatePromise)

	return (
		<QuillEditor
			embedToolbar={true}
		/>
	)
}

export default TemplateEditor
