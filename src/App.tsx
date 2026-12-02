import { useState, useCallback } from 'react'
import { DefaultViews, type Action, type UIController } from '@/types/view'
import Navbar from '@/components/Navbar'
import IndexView from '@/views/IndexView'
import DocumentView from '@/views/DocumentView'
import DirectoryView from '@/views/DirectoryView'
import TemplateView from '@/views/TemplateView'
import RouterContext from '@/RouterContext'

function App() {
	const [view, setView] = useState('index')
	const [action, setAction] = useState<string>('Default')
	const [actionParam, setActionParam] = useState(-1)
	const [confirmation, setConfirmation] = useState(false)

	const navigate = useCallback(
		(nextView: string, nextAction: Action = 'Default', nextParam = -1) => {
			const viewConfig = DefaultViews[nextView]
			if (!viewConfig || !viewConfig.actions.includes(nextAction)) {
				return
			}

			if (nextView === view && nextAction === action && nextParam === actionParam) {
				return
			}

			if (confirmation) {
				const userConfirms = confirm('Hay cambios no guardados. ¿Desea salir igualmente?')
				if (!userConfirms) {
					return
				}
				setConfirmation(false)
			}

			setView(nextView)
			setAction(nextAction)
			setActionParam(nextParam)
		},
		[view, action, actionParam, confirmation]
	)

	const handleViewChange = useCallback(
		(nextView: string) => {
			navigate(nextView, 'Default', -1)
		},
		[navigate]
	)

	const handleActionChange = useCallback(
		(nextActionView: string, nextAction: string, nextActionParam: number) => {
			navigate(nextActionView, nextAction as Action, nextActionParam)
		},
		[navigate]
	)

	const UIControllerValue: UIController = {
		view,
		action,
		actionParam,
		confirmation,

		setView,
		setAction,
		setActionParam,
		setConfirmation,

		handleActionChange,
		handleViewChange,
		navigate
	}

	return (
		<RouterContext.Provider value={UIControllerValue}>
			<header>
				<Navbar views={DefaultViews} />
			</header>
			<main className='app-main'>
				{view === 'template' ? (
					<TemplateView />
				) : view === 'document' ? (
					<DocumentView />
				) : view === 'directory' ? (
					<DirectoryView />
				) : (
					<IndexView />
				)}
			</main>
		</RouterContext.Provider>
	)
}

export default App
