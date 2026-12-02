import { useContext } from 'react'
import RouterContext from '@/RouterContext'
import type { Views } from '@/types/view'

function Navbar({ views }: { views: Views }) {
	const { view, handleViewChange } = useContext(RouterContext)

	return (
		<nav className='navbar'>
			<ul className='navbar-list'>
				{Object.entries(views).map(([viewName, listView]) => (
					<li key={viewName}>
						<button
							type='button'
							className={view === viewName ? 'active-nav' : ''}
							onClick={() => handleViewChange(viewName)}
						>
							{listView.title}
						</button>
					</li>
				))}
			</ul>
		</nav>
	)
}

export default Navbar
