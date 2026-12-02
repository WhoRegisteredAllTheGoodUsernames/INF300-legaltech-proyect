import { useContext } from 'react'
import RouterContext from '@/RouterContext'

function IndexView() {
	const { navigate } = useContext(RouterContext)

	return (
		<div className='index-view'>
			<h1>Generador Paramétrico de Contratos</h1>

			<h2>Documentos</h2>
			<ul>
				<li>
					Crear documento a partir de plantilla{' '}
					<button type='button' onClick={() => navigate('document', 'View', -1)}>
						&rarr;
					</button>
				</li>
			</ul>

			<h2>Plantillas</h2>
			<ul>
				<li>
					Ver plantillas{' '}
					<button type='button' onClick={() => navigate('template', 'View', -1)}>
						&rarr;
					</button>
				</li>
				<li>
					Crear plantilla{' '}
					<button type='button' onClick={() => navigate('template', 'Create', -1)}>
						&rarr;
					</button>
				</li>
			</ul>

			<h2>Directorio</h2>
			<ul>
				<li>
					Ver directorio{' '}
					<button type='button' onClick={() => navigate('directory', 'View', -1)}>
						&rarr;
					</button>
				</li>
				<li>
					Añadir persona al directorio{' '}
					<button type='button' onClick={() => navigate('directory', 'Create', -1)}>
						&rarr;
					</button>
				</li>
			</ul>
		</div>
	)
}

export default IndexView
