import { useState } from 'react'
import type Quill from 'quill'
import type { BlotContact } from '@/types/registry'
import {
	isContactUsedInEditor,
	removeEntity,
	upsertEntity
} from '@/quill/contract-utils'
import { getEntityError } from '@/utils/entityErrors'

export function ContactRolesPanel({
	quillRef,
	contacts,
	setContacts,
	onTemplateChange,
	setError
}: {
	quillRef: React.RefObject<Quill | null>
	contacts: BlotContact[]
	setContacts: React.Dispatch<React.SetStateAction<BlotContact[]>>
	onTemplateChange: () => void
	setError: (msg: string) => void
}) {
	const [editingId, setEditingId] = useState<number | null>(null)
	const [roleInput, setRoleInput] = useState('')

	function handleSave(e: React.FormEvent) {
		e.preventDefault()
		setError('')

		const role = roleInput.trim()
		if (!role) {
			setError(getEntityError('contact', 'EMPTY_REQUIRED'))
			return
		}

		const nextId =
			editingId ??
			contacts.reduce((max, c) => Math.max(max, c.blotContactId), 0) + 1

		const result = upsertEntity(
			contacts,
			{ blotContactId: nextId, contactRole: role },
			{
				isEditing: editingId !== null,
				matchItem: (c) => c.blotContactId === editingId,
				isDuplicate: (c) => c.contactRole.toLowerCase() === role.toLowerCase(),
				duplicateMessage: getEntityError('contact', 'DUPLICATE', role)
			}
		)

		if (result.error) {
			setError(result.error)
			return
		}

		setContacts(result.items)
		setEditingId(null)
		setRoleInput('')
		onTemplateChange()
	}

	function handleDelete(contact: BlotContact) {
		setError('')
		const quill = quillRef.current
		const result = removeEntity(contacts, contact, {
			matchItem: (c) => c.blotContactId === contact.blotContactId,
			checkDependency: (target) =>
				quill && isContactUsedInEditor(quill, target.blotContactId)
					? getEntityError('contact', 'IN_USE', target.contactRole)
					: null
		})

		if (result.error) {
			setError(result.error)
			return
		}

		setContacts(result.items)
		onTemplateChange()
	}

	return (
		<div>
			<h3>Roles de personas en la plantilla</h3>
			<form onSubmit={handleSave} className='inline-form'>
				<input
					type='text'
					placeholder='Ej: Arrendador, Arrendatario'
					value={roleInput}
					onChange={(e) => setRoleInput(e.target.value)}
					required
				/>
				<button type='submit'>
					{editingId !== null ? 'Actualizar rol' : 'Añadir persona'}
				</button>
				{editingId !== null && (
					<button
						type='button'
						onClick={() => {
							setEditingId(null)
							setRoleInput('')
						}}
					>
						Cancelar
					</button>
				)}
			</form>

			{contacts.length === 0 ? (
				<p className='hint-text'>No hay roles de personas definidos.</p>
			) : (
				<ol className='compact-list'>
					{contacts.map((contact) => (
						<li key={contact.blotContactId}>
							<span>{contact.contactRole}</span>
							<div className='button-row'>
								<button
									type='button'
									onClick={() => {
										setEditingId(contact.blotContactId)
										setRoleInput(contact.contactRole)
									}}
								>
									Editar
								</button>
								<button type='button' onClick={() => handleDelete(contact)}>
									Eliminar
								</button>
							</div>
						</li>
					))}
				</ol>
			)}
		</div>
	)
}
