import { useState } from 'react'
import type Quill from 'quill'
import { typeMap, type BlotVariable, type ParamType } from '@/types/registry'
import {
	isVariableUsedInClauses,
	removeEntity,
	renameVariableInClauses,
	upsertEntity
} from '@/quill/contract-utils'
import { getEntityError } from '@/utils/entityErrors'

export function VariablesPanel({
	quillRef,
	variables,
	setVariables,
	onTemplateChange,
	setError
}: {
	quillRef: React.RefObject<Quill | null>
	variables: BlotVariable[]
	setVariables: React.Dispatch<React.SetStateAction<BlotVariable[]>>
	onTemplateChange: () => void
	setError: (msg: string) => void
}) {
	const [editingName, setEditingName] = useState<string | null>(null)
	const [nameInput, setNameInput] = useState('')
	const [typeInput, setTypeInput] = useState<ParamType>('number')

	function handleSave(e: React.FormEvent) {
		e.preventDefault()
		setError('')

		const name = nameInput.trim()
		if (!name) {
			setError(getEntityError('variable', 'EMPTY_REQUIRED'))
			return
		}

		const quill = quillRef.current
		const result = upsertEntity(
			variables,
			{ variableName: name, variableType: typeInput },
			{
				isEditing: editingName !== null,
				matchItem: (v) => v.variableName === editingName,
				isDuplicate: (v) => v.variableName.toLowerCase() === name.toLowerCase(),
				duplicateMessage: getEntityError('variable', 'DUPLICATE', name),
				validate: () => {
					if (editingName === null || !quill) return null
					const original = variables.find((v) => v.variableName === editingName)
					if (
						original &&
						original.variableType !== typeInput &&
						isVariableUsedInClauses(quill, original.variableName)
					) {
						return getEntityError('variable', 'TYPE_LOCKED', original.variableName)
					}
					return null
				},
				onBeforeUpdate: (existing) => {
					if (quill && existing.variableName !== name) {
						renameVariableInClauses(quill, existing.variableName, name)
					}
				}
			}
		)

		if (result.error) {
			setError(result.error)
			return
		}

		setVariables(result.items)
		setEditingName(null)
		setNameInput('')
		setTypeInput('number')
		onTemplateChange()
	}

	function handleDelete(variable: BlotVariable) {
		setError('')
		const quill = quillRef.current
		const result = removeEntity(variables, variable, {
			matchItem: (v) => v.variableName === variable.variableName,
			checkDependency: (target) =>
				quill && isVariableUsedInClauses(quill, target.variableName)
					? getEntityError('variable', 'IN_USE', target.variableName)
					: null
		})

		if (result.error) {
			setError(result.error)
			return
		}

		setVariables(result.items)
		onTemplateChange()
	}

	return (
		<div>
			<h3>Variables para cláusulas condicionales</h3>
			<form onSubmit={handleSave} className='inline-form'>
				<input
					type='text'
					placeholder='Nombre de la variable'
					value={nameInput}
					onChange={(e) => setNameInput(e.target.value)}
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
				<button type='submit'>
					{editingName !== null ? 'Actualizar variable' : 'Crear variable'}
				</button>
				{editingName !== null && (
					<button
						type='button'
						onClick={() => {
							setEditingName(null)
							setNameInput('')
							setTypeInput('number')
						}}
					>
						Cancelar
					</button>
				)}
			</form>

			{variables.length === 0 ? (
				<p className='hint-text'>No hay variables definidas.</p>
			) : (
				<ol className='compact-list'>
					{variables.map((variable) => (
						<li key={variable.variableName}>
							<span>
								{variable.variableName} ({typeMap[variable.variableType]})
							</span>
							<div className='button-row'>
								<button
									type='button'
									onClick={() => {
										setEditingName(variable.variableName)
										setNameInput(variable.variableName)
										setTypeInput(variable.variableType)
									}}
								>
									Editar
								</button>
								<button type='button' onClick={() => handleDelete(variable)}>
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
