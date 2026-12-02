import { useContext, useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { ListActions } from '@/types/view'
import DataList from '@/components/DataList'
import { db } from '@/db'
import RouterContext from '@/RouterContext'
import TemplateEditor from '@/components/TemplateEditor'

function TemplateView() {
	const { actionParam, action, navigate } = useContext(RouterContext)
	const [error, setError] = useState('')

	const template = useLiveQuery(
		async () => {
			if (action !== 'Edit' || actionParam === -1) {
				return null
			}
			const found = await db.templates.get(actionParam)
			return found ?? null
		},
		[action, actionParam]
	)

	useEffect(() => {
		if (action !== 'Delete' || actionParam === -1) {
			return
		}

		const confirmed = confirm('¿Está seguro que quiere eliminar la plantilla?')
		if (!confirmed) {
			navigate('template', 'View', -1)
			return
		}

		db.templates
			.delete(actionParam)
			.then(() => navigate('template', 'View', -1))
			.catch((err) => setError(String(err)))
	}, [action, actionParam, navigate])

	if (action === 'Create') {
		return <TemplateEditor key='new-template' />
	}

	if (action === 'Edit') {
		if (actionParam === -1) {
			return (
				<div>
					<p>No se seleccionó ninguna plantilla.</p>
					<button type='button' onClick={() => navigate('template', 'View', -1)}>
						Volver a la lista
					</button>
				</div>
			)
		}

		if (template === undefined) {
			return <p>Cargando plantilla...</p>
		}

		if (template === null) {
			return (
				<div>
					<p className='error-text'>No se encontró la plantilla solicitada.</p>
					<button type='button' onClick={() => navigate('template', 'View', -1)}>
						Volver a la lista
					</button>
				</div>
			)
		}

		return <TemplateEditor key={template.id} template={template} />
	}

	return (
		<div>
			<h1>Plantillas</h1>
			{error && <p className='error-text'>{error}</p>}

			<button
				type='button'
				onClick={() => navigate('template', 'Create', -1)}
			>
				Crear nueva plantilla
			</button>

			<h2>Seleccionar plantilla</h2>

			<DataList
				store='templates'
				actions={
					{
						Editar: { view: 'template', action: 'Edit' },
						'Generar documento': { view: 'document', action: 'Create' },
						Eliminar: { view: 'template', action: 'Delete' }
					} as ListActions
				}
			/>
		</div>
	)
}

export default TemplateView
