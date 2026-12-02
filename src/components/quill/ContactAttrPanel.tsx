import { useState } from 'react'
import type Quill from 'quill'
import Delta from 'quill-delta'
import type { EmbedOccurrence } from '@/types/contract'
import {
	contactAttrMap,
	type BlotContact,
	type BlotContactAttr,
	type ContactAttrKey
} from '@/types/registry'
import { deleteEmbedAt } from '@/quill/contract-utils'
import { getEntityError } from '@/utils/entityErrors'

export function ContactAttrPanel({
	quillRef,
	contacts,
	occurrences,
	initialLabel,
	getInsertRange,
	onRefresh,
	onTemplateChange,
	setError
}: {
	quillRef: React.RefObject<Quill | null>
	contacts: BlotContact[]
	occurrences: EmbedOccurrence<BlotContactAttr>[]
	initialLabel: string
	getInsertRange: () => { index: number; length: number }
	onRefresh: () => void
	onTemplateChange: () => void
	setError: (msg: string) => void
}) {
	const [selectedContactId, setSelectedContactId] = useState<number>(
		contacts[0]?.blotContactId ?? -1
	)
	const [selectedAttrKey, setSelectedAttrKey] = useState<ContactAttrKey>('full_name')
	const [attrLabelInput, setAttrLabelInput] = useState(initialLabel)

	const effectiveContactId = contacts.some((c) => c.blotContactId === selectedContactId)
		? selectedContactId
		: contacts[0]?.blotContactId ?? -1

	function handleInsert(e: React.FormEvent) {
		e.preventDefault()
		setError('')
		const quill = quillRef.current
		if (!quill) return

		const target = contacts.find((c) => c.blotContactId === effectiveContactId)
		if (!target) {
			setError(getEntityError('contact_attr', 'NOT_SELECTED'))
			return
		}

		const label =
			attrLabelInput.trim() ||
			`${target.contactRole}.${contactAttrMap[selectedAttrKey]}`

		const payload: BlotContactAttr = {
			blotContactId: target.blotContactId,
			contactAttr: selectedAttrKey,
			blotContactAttrId: `${target.blotContactId}-${selectedAttrKey}`,
			attrLabel: label
		}

		const { index, length } = getInsertRange()
		quill.updateContents(
			new Delta().retain(index).delete(length).insert({ contact_attr: payload }),
			'user'
		)
		quill.setSelection(index + 1, 0, 'silent')
		setAttrLabelInput('')
		onRefresh()
		onTemplateChange()
	}

	return (
		<div>
			<h3>Insertar atributo de persona en el cursor</h3>
			{contacts.length === 0 ? (
				<p className='hint-text'>
					Primero debes crear al menos un rol en la pestaña "Personas".
				</p>
			) : (
				<form onSubmit={handleInsert} className='inline-form'>
					<select
						value={effectiveContactId}
						onChange={(e) => setSelectedContactId(Number(e.target.value))}
					>
						<option value={-1}>-- Seleccionar persona --</option>
						{contacts.map((contact) => (
							<option key={contact.blotContactId} value={contact.blotContactId}>
								{contact.contactRole}
							</option>
						))}
					</select>
					<select
						value={selectedAttrKey}
						onChange={(e) => setSelectedAttrKey(e.target.value as ContactAttrKey)}
					>
						{Object.entries(contactAttrMap).map(([key, label]) => (
							<option key={key} value={key}>
								{label}
							</option>
						))}
					</select>
					<input
						type='text'
						placeholder='Etiqueta visible (opcional)'
						value={attrLabelInput}
						onChange={(e) => setAttrLabelInput(e.target.value)}
					/>
					<button type='submit'>Insertar atributo</button>
				</form>
			)}

			{occurrences.length > 0 && (
				<>
					<h4>Atributos insertados en el texto</h4>
					<ul className='compact-list'>
						{occurrences.map((occ) => (
							<li key={`${occ.index}-${occ.value.blotContactAttrId}`}>
								<span>
									{occ.value.attrLabel} ({contactAttrMap[occ.value.contactAttr]})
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
