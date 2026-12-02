import { useContext } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db'
import RouterContext from '@/RouterContext'
import type { ListActions } from '@/types/view'
import type { Template } from '@/types/template'
import type { Contact } from '@/types/directory'
import { formatDateCL } from '@/utils/date'

function DataList({
	store,
	actions
}: {
	store: 'templates' | 'directory'
	actions: ListActions
}) {
	const { navigate } = useContext(RouterContext)
	const items = useLiveQuery(
		() => db.table(store).toArray() as Promise<(Template | Contact)[]>,
		[store]
	)

	if (!items) {
		return <p>Cargando...</p>
	}

	if (items.length === 0) {
		return <p>No hay elementos registrados.</p>
	}

	return (
		<ul className='data-list'>
			{items.map((item) => (
				<li key={item.id} className='data-list-item'>
					<div className='data-list-info'>
						{'name' in item ? (
							<>
								<strong>{item.name}</strong>
								{item.description && (
									<span className='data-list-meta'> — {item.description}</span>
								)}
								{item.last_edited && (
									<span className='data-list-meta'>
										{' '}
										(Editado: {formatDateCL(new Date(item.last_edited))})
									</span>
								)}
							</>
						) : (
							<>
								<strong>{item.full_name}</strong>
								{item.rut && <span className='data-list-meta'> ({item.rut})</span>}
							</>
						)}
					</div>
					<div className='data-list-actions'>
						{Object.entries(actions).map(([actionName, listAction]) => (
							<button
								key={`${item.id}-${listAction.action}`}
								type='button'
								onClick={() => navigate(listAction.view, listAction.action, item.id)}
							>
								{actionName}
							</button>
						))}
					</div>
				</li>
			))}
		</ul>
	)
}

export default DataList
