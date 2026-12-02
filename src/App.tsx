import { useState, useCallback } from 'react'
import { DefaultViews, type UIController } from '@/types/view'
import Navbar from "@/components/Navbar"
import IndexView from '@/views/IndexView'
import DocumentView from '@/views/DocumentView'
import DirectoryView from '@/views/DirectoryView'
import TemplateView from '@/views/TemplateView'
import RouterContext from '@/RouterContext'

// Acá definimos las vistas principales
//   1) El inicio, donde podemos acceder a las otras vistas :v
//   2) La vista de creación de plantillas
//   3) La vista de creación de documentos
//   3) El directorio

function App() {
	const [view, setView] = useState('index')
	const [action, setAction] = useState('default')
	const [actionParam, setActionParam] = useState(-1)
	const [confirmation, setConfirmation] = useState(false)

	const handleUIChange = useCallback(
		(actualValue: string, nextValue: string, handler: (value: string) => void) => {
			if (actualValue == nextValue){
				return
			}

			if (confirmation){
				const userConfirms = confirm("Hay cambios no guardados. ¿Desea salir igualmente?")

				if (userConfirms){
					setConfirmation(false)
					return handler(nextValue)
				} else {
					return
				}
			}

			handler(nextValue)
		}, [confirmation]
	)

	const handleViewChange = useCallback(
		(nextView: string) => {
			handleUIChange(view, nextView, setView)
		}, [handleUIChange, view]
	)

	const handleActionChange = useCallback(
		(nextActionView: string, nextAction: string, actionParam: number) => {
			if (action != nextAction && DefaultViews[nextActionView].actions.find((action) => action == nextAction)){
				setActionParam(actionParam)
				handleUIChange(action, nextAction, setAction)
			}
		}, [action, handleUIChange]
	)

	const UIController = {
		view: view,
		action: action,
		actionParam: actionParam,
		confirmation: confirmation,

		setView: setView,
		setAction: setAction,
		setActionParam: setActionParam,
		setConfirmation: setConfirmation,
		
		handleActionChange: handleActionChange,
		handleViewChange: handleViewChange
	} as UIController

	return (
		<RouterContext.Provider value={UIController}>
			<header>
			<Navbar
				views={DefaultViews}
			/>
			</header>
			{ view == 'template' ? (
			<TemplateView/>
			) : view == 'document' ? (
			<DocumentView/>
			) : view == 'directory' ? (
			<DirectoryView />
			) : (
			<IndexView/>
			)}
		</RouterContext.Provider>
	)
}

export default App
