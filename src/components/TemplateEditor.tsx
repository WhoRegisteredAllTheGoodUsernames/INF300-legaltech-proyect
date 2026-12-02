import { useContext, useMemo, useRef, useState } from 'react'
import type { Op } from 'quill-delta'
import type { Template } from '@/types/template'
import type { BlotContact, BlotVariable } from '@/types/registry'
import { QuillEditor } from '@/components/QuillEditor'
import { db } from '@/db'
import RouterContext from '@/RouterContext'
import { formatDateCL } from '@/utils/date'
import {
	parseTemplatePayload,
	serializeTemplatePayload
} from '@/utils/templatePayload'

function TemplateEditor({ template }: { template?: Template }) {
	const { navigate, setConfirmation } = useContext(RouterContext)

	const initialPayload = useMemo(
		() => parseTemplatePayload(template?.delta),
		[template?.delta]
	)

	const [name, setName] = useState(template?.name ?? '')
	const [description, setDescription] = useState(template?.description ?? '')
	const [contacts, setContacts] = useState<BlotContact[]>(initialPayload.contacts)
	const [variables, setVariables] = useState<BlotVariable[]>(initialPayload.variables)
	const [error, setError] = useState('')
	const [statusMsg, setStatusMsg] = useState('')
	const [saving, setSaving] = useState(false)

	const getOpsRef = useRef<(() => Op[]) | null>(null)

	async function handleSave(e: React.FormEvent) {
		e.preventDefault()
		setError('')
		setStatusMsg('')

		const trimmedName = name.trim()
		if (!trimmedName) {
			setError('El nombre de la plantilla es obligatorio.')
			return
		}

		setSaving(true)
		try {
			const ops = getOpsRef.current ? getOpsRef.current() : initialPayload.delta.ops
			const serialized = serializeTemplatePayload({
				delta: { ops },
				contacts,
				variables
			})
			const now = new Date()

			if (template) {
				await db.templates.put({
					...template,
					name: trimmedName,
					description: description.trim(),
					last_edited: now,
					delta: serialized
				})
				setConfirmation(false)
				setStatusMsg('Plantilla actualizada correctamente.')
			} else {
				const newId = await db.templates.add({
					name: trimmedName,
					description: description.trim(),
					created: now,
					last_edited: now,
					delta: serialized
				} as Template)
				setConfirmation(false)
				navigate('template', 'Edit', Number(newId))
			}
		} catch (err) {
			setError(`Error al guardar la plantilla: ${String(err)}`)
		} finally {
			setSaving(false)
		}
	}

	return (
		<div className='template-editor-view'>
			<div className='view-header'>
				<h1>{template ? `Editando plantilla: ${template.name}` : 'Nueva plantilla'}</h1>
				<button
					type='button'
					onClick={() => navigate('template', 'View', -1)}
				>
					Volver a la lista
				</button>
			</div>

			{error && <p className='error-text'>{error}</p>}
			{statusMsg && <p className='success-text'>{statusMsg}</p>}

			<form onSubmit={handleSave} className='template-meta-form'>
				<label>
					Nombre de la plantilla
					<input
						type='text'
						placeholder='Ej: Contrato de arriendo'
						value={name}
						onChange={(e) => {
							setName(e.target.value)
							setConfirmation(true)
						}}
						required
					/>
				</label>

				<label>
					Descripción
					<input
						type='text'
						placeholder='Descripción breve de la plantilla'
						value={description}
						onChange={(e) => {
							setDescription(e.target.value)
							setConfirmation(true)
						}}
					/>
				</label>

				{template && (
					<div className='meta-dates'>
						<span>Creada: {formatDateCL(new Date(template.created))}</span>
						<span>Última edición: {formatDateCL(new Date(template.last_edited))}</span>
					</div>
				)}

				<div className='button-row'>
					<button type='submit' disabled={saving}>
						{saving ? 'Guardando...' : 'Guardar plantilla'}
					</button>
					{template && (
						<button
							type='button'
							onClick={() => navigate('document', 'Create', template.id)}
						>
							Generar contrato desde esta plantilla
						</button>
					)}
				</div>
			</form>

			<QuillEditor
				content={initialPayload.delta}
				embedToolbar={true}
				contacts={contacts}
				setContacts={setContacts}
				variables={variables}
				setVariables={setVariables}
				getOpsRef={getOpsRef}
				onUserChange={() => {
					setConfirmation(true)
					setStatusMsg('')
				}}
			/>
		</div>
	)
}

export default TemplateEditor
