import { useState } from 'react'
import type Quill from 'quill'
import Delta from 'quill-delta'
import type { EmbedOccurrence } from '@/types/contract'
import { typeMap, type BlotField, type ParamType } from '@/types/registry'
import { deleteEmbedAt } from '@/quill/contract-utils'
import { getEntityError } from '@/utils/entityErrors'

export function FieldPanel({
	quillRef,
	existingFields,
	occurrences,
	initialLabel,
	getInsertRange,
	onRefresh,
	onTemplateChange,
	setError
}: {
	quillRef: React.RefObject<Quill | null>
	existingFields: BlotField[]
	occurrences: EmbedOccurrence<BlotField>[]
	initialLabel: string
	getInsertRange: () => { index: number; length: number }
	onRefresh: () => void
	onTemplateChange: () => void
	setError: (msg: string) => void
}) {
	const [labelInput, setLabelInput] = useState(initialLabel)
	const [typeInput, setTypeInput] = useState<ParamType>('string')

	function insertPayload(payload: BlotField) {
		const quill = quillRef.current
		if (!quill) return

		const { index, length } = getInsertRange()
		quill.updateContents(
			new Delta().retain(index).delete(length).insert({ field: payload }),
			'user'
		)
		quill.setSelection(index + 1, 0, 'silent')
		onRefresh()
		onTemplateChange()
	}

	function handleInsert(e: React.FormEvent) {
		e.preventDefault()
		setError('')

		const label = labelInput.trim()
		if (!label) {
			setError(getEntityError('field', 'EMPTY_REQUIRED'))
			return
		}

		const existing = existingFields.find(
			(f) => f.fieldLabel.toLowerCase() === label.toLowerCase()
		)
		if (existing && existing.fieldType !== typeInput) {
			setError(
				getEntityError('field', 'TYPE_MISMATCH', `${existing.fieldLabel}: ${typeMap[existing.fieldType]}`)
			)
			return
		}

		insertPayload({
			fieldLabel: existing ? existing.fieldLabel : label,
			fieldType: typeInput
		})
		setLabelInput('')
	}

	return (
		<div>
			<h3>Insertar campo parametrizable</h3>
			<form onSubmit={handleInsert} className='inline-form'>
				<input
					type='text'
					placeholder='Nombre del campo (ej: monto_arriendo)'
					value={labelInput}
					onChange={(e) => setLabelInput(e.target.value)}
					required
				/>
				<select
					value={typeInput}
					onChange={(e) => setTypeInput(e.target.value as ParamType)}
				>
					<option value='number'>Número</option>
					<option value='string'>Cadena de texto</option>
					<option value='date'>Fecha</option>
					<option value='boolean'>Sí o No</option>
				</select>
				<button type='submit'>Insertar campo</button>
			</form>

			{existingFields.length > 0 && (
				<div className='reuse-bar'>
					<span>Reutilizar campo existente: </span>
					{existingFields.map((field) => (
						<button
							key={field.fieldLabel}
							type='button'
							onClick={() => insertPayload(field)}
						>
							+ {field.fieldLabel} ({typeMap[field.fieldType]})
						</button>
					))}
				</div>
			)}

			{occurrences.length > 0 && (
				<>
					<h4>Campos insertados en el texto</h4>
					<ul className='compact-list'>
						{occurrences.map((occ) => (
							<li key={`${occ.index}-${occ.value.fieldLabel}`}>
								<span>
									{occ.value.fieldLabel} ({typeMap[occ.value.fieldType]})
								</span>
								<button
									type='button'
									onClick={() => {
										const quill = quillRef.current
										if (!quill) return
										deleteEmbedAt(quill, occ.index)
										onRefresh()
										onTemplateChange()
									}}
								>
									Quitar del texto
								</button>
							</li>
						))}
					</ul>
				</>
			)}
		</div>
	)
}
