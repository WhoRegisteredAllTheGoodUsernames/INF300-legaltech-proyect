import Quill, { type Range } from 'quill'
import Delta from 'quill-delta'
import { useState, type RefObject } from 'react'
import type { WindowType } from '@/types/contractWindow'
import {
	contactAttrMap,
	typeMap,
	type BlotClause,
	type BlotClauseOperator,
	type BlotContact,
	type BlotContactAttr,
	type BlotField,
	type BlotVariable,
	type ContactAttrKey,
	type ParamType
} from '@/types/registry'
import {
	deleteEmbedAt,
	findClauseBlocks,
	findEmbedOccurrences,
	getUniqueFieldsInEditor,
	isContactUsedInEditor,
	isVariableUsedInClauses,
	renameVariableInClauses,
	type ClauseOccurrence,
	type EmbedOccurrence
} from '@/quill/contract-utils'
import { ExpresionBuilder } from '@/components/ExpresionBuilder'
import {
	describeClauseExpresion,
	EMPTY_EXPRESION,
	validateClauseExpresion
} from '@/utils/expression'

export function ContractToolbar({
	quillRef,
	lastRangeRef,
	contacts,
	setContacts,
	variables,
	setVariables,
	onTemplateChange
}: {
	quillRef: RefObject<Quill | null>
	lastRangeRef: RefObject<Range | null>
	contacts: BlotContact[]
	setContacts: React.Dispatch<React.SetStateAction<BlotContact[]>>
	variables: BlotVariable[]
	setVariables: React.Dispatch<React.SetStateAction<BlotVariable[]>>
	onTemplateChange: () => void
}) {
	const [windowType, setWindowType] = useState<WindowType>(null)
	const [error, setError] = useState('')

	// Contact CRUD state
	const [editingContactId, setEditingContactId] = useState<number | null>(null)
	const [contactRoleInput, setContactRoleInput] = useState('')

	// Variable CRUD state
	const [editingVariableName, setEditingVariableName] = useState<string | null>(null)
	const [variableNameInput, setVariableNameInput] = useState('')
	const [variableTypeInput, setVariableTypeInput] = useState<ParamType>('number')

	// ContactAttr insertion state
	const [selectedContactId, setSelectedContactId] = useState<number>(-1)
	const [selectedAttrKey, setSelectedAttrKey] = useState<ContactAttrKey>('full_name')
	const [attrLabelInput, setAttrLabelInput] = useState('')
	const [contactAttrOccurrences, setContactAttrOccurrences] = useState<
		EmbedOccurrence<BlotContactAttr>[]
	>([])

	// Field insertion state
	const [fieldLabelInput, setFieldLabelInput] = useState('')
	const [fieldTypeInput, setFieldTypeInput] = useState<ParamType>('string')
	const [existingFields, setExistingFields] = useState<BlotField[]>([])
	const [fieldOccurrences, setFieldOccurrences] = useState<
		EmbedOccurrence<BlotField>[]
	>([])

	// Clause state
	const [clauseList, setClauseList] = useState<ClauseOccurrence[]>([])
	const [editingClause, setEditingClause] = useState<ClauseOccurrence | null>(null)
	const [clauseFormOpen, setClauseFormOpen] = useState(false)
	const [clauseLabelInput, setClauseLabelInput] = useState('')
	const [clauseExpresion, setClauseExpresion] =
		useState<BlotClauseOperator>(EMPTY_EXPRESION)

	function getInsertIndex(): { index: number; length: number } {
		const quill = quillRef.current
		if (!quill) {
			return { index: 0, length: 0 }
		}
		const range = quill.getSelection() ?? lastRangeRef.current
		if (range) {
			return { index: range.index, length: range.length }
		}
		return { index: Math.max(0, quill.getLength() - 1), length: 0 }
	}

	function refreshEditorSnapshots() {
		const quill = quillRef.current
		if (!quill) return
		setContactAttrOccurrences(findEmbedOccurrences<BlotContactAttr>(quill, 'contact_attr'))
		setFieldOccurrences(findEmbedOccurrences<BlotField>(quill, 'field'))
		setExistingFields(getUniqueFieldsInEditor(quill))
		setClauseList(findClauseBlocks(quill))
	}

	function openWindow(type: WindowType) {
		setError('')
		setWindowType(type)

		const quill = quillRef.current
		const range = quill ? quill.getSelection() ?? lastRangeRef.current : null
		const selectedText =
			quill && range && range.length > 0
				? quill.getText(range.index, range.length).trim()
				: ''

		refreshEditorSnapshots()

		if (type === 'ContactAttr') {
			if (
				contacts.length > 0 &&
				!contacts.some((c) => c.blotContactId === selectedContactId)
			) {
				setSelectedContactId(contacts[0].blotContactId)
			}
			if (selectedText) {
				setAttrLabelInput(selectedText)
			}
		} else if (type === 'Field') {
			if (selectedText) {
				setFieldLabelInput(selectedText)
			}
		} else if (type === 'Clause') {
			setClauseFormOpen(false)
			setEditingClause(null)
		}
	}

	// ---- Contacts ----
	function handleSaveContact(e: React.FormEvent) {
		e.preventDefault()
		setError('')
		const role = contactRoleInput.trim()
		if (!role) {
			setError('El rol de la persona no puede estar vacío.')
			return
		}

		const duplicate = contacts.find(
			(c) =>
				c.contactRole.toLowerCase() === role.toLowerCase() &&
				c.blotContactId !== editingContactId
		)
		if (duplicate) {
			setError(`Ya existe una persona con el rol "${role}".`)
			return
		}

		if (editingContactId !== null) {
			setContacts((prev) =>
				prev.map((c) =>
					c.blotContactId === editingContactId ? { ...c, contactRole: role } : c
				)
			)
		} else {
			const nextId =
				contacts.reduce((max, c) => Math.max(max, c.blotContactId), 0) + 1
			setContacts((prev) => [...prev, { blotContactId: nextId, contactRole: role }])
		}

		setEditingContactId(null)
		setContactRoleInput('')
		onTemplateChange()
	}

	function handleDeleteContact(contact: BlotContact) {
		setError('')
		const quill = quillRef.current
		if (quill && isContactUsedInEditor(quill, contact.blotContactId)) {
			setError(
				`No se puede eliminar "${contact.contactRole}" porque tiene atributos insertados en el texto.`
			)
			return
		}
		setContacts((prev) =>
			prev.filter((c) => c.blotContactId !== contact.blotContactId)
		)
		onTemplateChange()
	}

	// ---- Variables ----
	function handleSaveVariable(e: React.FormEvent) {
		e.preventDefault()
		setError('')
		const name = variableNameInput.trim()
		if (!name) {
			setError('El nombre de la variable no puede estar vacío.')
			return
		}

		const duplicate = variables.find(
			(v) =>
				v.variableName.toLowerCase() === name.toLowerCase() &&
				v.variableName !== editingVariableName
		)
		if (duplicate) {
			setError(`Ya existe una variable llamada "${name}".`)
			return
		}

		const quill = quillRef.current
		if (editingVariableName !== null) {
			const original = variables.find((v) => v.variableName === editingVariableName)
			if (
				original &&
				original.variableType !== variableTypeInput &&
				quill &&
				isVariableUsedInClauses(quill, original.variableName)
			) {
				setError(
					`No se puede cambiar el tipo de "${original.variableName}" mientras se utilice en una cláusula.`
				)
				return
			}

			if (quill && editingVariableName !== name) {
				renameVariableInClauses(quill, editingVariableName, name)
			}

			setVariables((prev) =>
				prev.map((v) =>
					v.variableName === editingVariableName
						? { variableName: name, variableType: variableTypeInput }
						: v
				)
			)
		} else {
			setVariables((prev) => [
				...prev,
				{ variableName: name, variableType: variableTypeInput }
			])
		}

		setEditingVariableName(null)
		setVariableNameInput('')
		setVariableTypeInput('number')
		onTemplateChange()
	}

	function handleDeleteVariable(variable: BlotVariable) {
		setError('')
		const quill = quillRef.current
		if (quill && isVariableUsedInClauses(quill, variable.variableName)) {
			setError(
				`No se puede eliminar la variable "${variable.variableName}" porque está siendo usada en una cláusula.`
			)
			return
		}
		setVariables((prev) =>
			prev.filter((v) => v.variableName !== variable.variableName)
		)
		onTemplateChange()
	}

	// ---- ContactAttr ----
	function handleInsertContactAttr(e: React.FormEvent) {
		e.preventDefault()
		setError('')
		const quill = quillRef.current
		if (!quill) return

		const targetContact = contacts.find((c) => c.blotContactId === selectedContactId)
		if (!targetContact) {
			setError('Debes seleccionar una persona.')
			return
		}

		const label =
			attrLabelInput.trim() ||
			`${targetContact.contactRole}.${contactAttrMap[selectedAttrKey]}`

		const payload: BlotContactAttr = {
			blotContactId: targetContact.blotContactId,
			contactAttr: selectedAttrKey,
			blotContactAttrId: `${targetContact.blotContactId}-${selectedAttrKey}`,
			attrLabel: label
		}

		const { index, length } = getInsertIndex()
		quill.updateContents(
			new Delta().retain(index).delete(length).insert({ contact_attr: payload }),
			'user'
		)
		quill.setSelection(index + 1, 0, 'silent')
		setAttrLabelInput('')
		refreshEditorSnapshots()
		onTemplateChange()
	}

	// ---- Field ----
	function insertFieldPayload(payload: BlotField) {
		const quill = quillRef.current
		if (!quill) return

		const { index, length } = getInsertIndex()
		quill.updateContents(
			new Delta().retain(index).delete(length).insert({ field: payload }),
			'user'
		)
		quill.setSelection(index + 1, 0, 'silent')
		refreshEditorSnapshots()
		onTemplateChange()
	}

	function handleInsertField(e: React.FormEvent) {
		e.preventDefault()
		setError('')
		const label = fieldLabelInput.trim()
		if (!label) {
			setError('La etiqueta del campo no puede estar vacía.')
			return
		}

		const existingWithSameName = existingFields.find(
			(f) => f.fieldLabel.toLowerCase() === label.toLowerCase()
		)
		if (existingWithSameName && existingWithSameName.fieldType !== fieldTypeInput) {
			setError(
				`El campo "${existingWithSameName.fieldLabel}" ya existe con tipo ${typeMap[existingWithSameName.fieldType]}.`
			)
			return
		}

		insertFieldPayload({
			fieldLabel: existingWithSameName ? existingWithSameName.fieldLabel : label,
			fieldType: fieldTypeInput
		})
		setFieldLabelInput('')
	}

	// ---- Clause ----
	function openNewClauseForm() {
		setError('')
		setEditingClause(null)
		setClauseLabelInput('')
		setClauseExpresion(EMPTY_EXPRESION)
		setClauseFormOpen(true)
	}

	function openEditClauseForm(clause: ClauseOccurrence) {
		setError('')
		setEditingClause(clause)
		setClauseLabelInput(clause.value.clauseLabel)
		setClauseExpresion(clause.value.clauseExpresion)
		setClauseFormOpen(true)
	}

	function handleSaveClause(e: React.FormEvent) {
		e.preventDefault()
		setError('')
		const quill = quillRef.current
		if (!quill) return

		const label = clauseLabelInput.trim()
		if (!label) {
			setError('La etiqueta de la cláusula es obligatoria.')
			return
		}

		const exprError = validateClauseExpresion(clauseExpresion, variables)
		if (exprError) {
			setError(exprError)
			return
		}

		const clauseValue: BlotClause = {
			clauseLabel: label,
			clauseExpresion
		}

		if (editingClause) {
			quill.formatLine(
				editingClause.index,
				editingClause.length,
				'clause',
				clauseValue,
				'user'
			)
		} else {
			const { index, length } = getInsertIndex()
			if (length > 0) {
				quill.formatLine(index, length, 'clause', clauseValue, 'user')
			} else {
				const placeholder = 'Texto de la cláusula\n'
				quill.updateContents(
					new Delta().retain(index).insert(placeholder, { clause: clauseValue }),
					'user'
				)
				quill.setSelection(index, placeholder.length - 1, 'silent')
			}
		}

		setClauseFormOpen(false)
		setEditingClause(null)
		refreshEditorSnapshots()
		onTemplateChange()
	}

	function handleRemoveClause(clause: ClauseOccurrence) {
		const quill = quillRef.current
		if (!quill) return
		quill.formatLine(clause.index, clause.length, 'clause', false, 'user')
		refreshEditorSnapshots()
		onTemplateChange()
	}

	return (
		<div className='contract-toolbar-wrapper'>
			<div id='contract-toolbox' className='button-row'>
				<button
					type='button'
					className={windowType === 'Contact' ? 'active-tab' : ''}
					onClick={() => openWindow('Contact')}
				>
					Personas ({contacts.length})
				</button>
				<button
					type='button'
					className={windowType === 'Variable' ? 'active-tab' : ''}
					onClick={() => openWindow('Variable')}
				>
					Variables ({variables.length})
				</button>
				<button
					type='button'
					className={windowType === 'ContactAttr' ? 'active-tab' : ''}
					onClick={() => openWindow('ContactAttr')}
				>
					Insertar dato de persona
				</button>
				<button
					type='button'
					className={windowType === 'Field' ? 'active-tab' : ''}
					onClick={() => openWindow('Field')}
				>
					Insertar campo
				</button>
				<button
					type='button'
					className={windowType === 'Clause' ? 'active-tab' : ''}
					onClick={() => openWindow('Clause')}
				>
					Cláusulas
				</button>
				{windowType && (
					<button type='button' onClick={() => setWindowType(null)}>
						Cerrar panel
					</button>
				)}
			</div>

			{error && <p className='error-text'>{error}</p>}

			{windowType && (
				<div id='contract-window' className='toolbar-panel'>
					{windowType === 'Contact' && (
						<div>
							<h3>Roles de personas en la plantilla</h3>
							<form onSubmit={handleSaveContact} className='inline-form'>
								<input
									type='text'
									placeholder='Ej: Arrendador, Arrendatario'
									value={contactRoleInput}
									onChange={(e) => setContactRoleInput(e.target.value)}
									required
								/>
								<button type='submit'>
									{editingContactId !== null ? 'Actualizar rol' : 'Añadir persona'}
								</button>
								{editingContactId !== null && (
									<button
										type='button'
										onClick={() => {
											setEditingContactId(null)
											setContactRoleInput('')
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
														setEditingContactId(contact.blotContactId)
														setContactRoleInput(contact.contactRole)
													}}
												>
													Editar
												</button>
												<button
													type='button'
													onClick={() => handleDeleteContact(contact)}
												>
													Eliminar
												</button>
											</div>
										</li>
									))}
								</ol>
							)}
						</div>
					)}

					{windowType === 'Variable' && (
						<div>
							<h3>Variables para cláusulas condicionales</h3>
							<form onSubmit={handleSaveVariable} className='inline-form'>
								<input
									type='text'
									placeholder='Nombre de la variable'
									value={variableNameInput}
									onChange={(e) => setVariableNameInput(e.target.value)}
									required
								/>
								<select
									value={variableTypeInput}
									onChange={(e) =>
										setVariableTypeInput(e.target.value as ParamType)
									}
								>
									<option value='number'>Número</option>
									<option value='string'>Cadena de texto</option>
									<option value='date'>Fecha</option>
									<option value='boolean'>Sí o No</option>
								</select>
								<button type='submit'>
									{editingVariableName !== null ? 'Actualizar variable' : 'Crear variable'}
								</button>
								{editingVariableName !== null && (
									<button
										type='button'
										onClick={() => {
											setEditingVariableName(null)
											setVariableNameInput('')
											setVariableTypeInput('number')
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
														setEditingVariableName(variable.variableName)
														setVariableNameInput(variable.variableName)
														setVariableTypeInput(variable.variableType)
													}}
												>
													Editar
												</button>
												<button
													type='button'
													onClick={() => handleDeleteVariable(variable)}
												>
													Eliminar
												</button>
											</div>
										</li>
									))}
								</ol>
							)}
						</div>
					)}

					{windowType === 'ContactAttr' && (
						<div>
							<h3>Insertar atributo de persona en el cursor</h3>
							{contacts.length === 0 ? (
								<p className='hint-text'>
									Primero debes crear al menos un rol en la pestaña "Personas".
								</p>
							) : (
								<form onSubmit={handleInsertContactAttr} className='inline-form'>
									<select
										value={selectedContactId}
										onChange={(e) => setSelectedContactId(Number(e.target.value))}
									>
										<option value={-1}>-- Seleccionar persona --</option>
										{contacts.map((contact) => (
											<option
												key={contact.blotContactId}
												value={contact.blotContactId}
											>
												{contact.contactRole}
											</option>
										))}
									</select>
									<select
										value={selectedAttrKey}
										onChange={(e) =>
											setSelectedAttrKey(e.target.value as ContactAttrKey)
										}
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

							{contactAttrOccurrences.length > 0 && (
								<>
									<h4>Atributos insertados en el texto</h4>
									<ul className='compact-list'>
										{contactAttrOccurrences.map((occ) => (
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
														refreshEditorSnapshots()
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
					)}

					{windowType === 'Field' && (
						<div>
							<h3>Insertar campo parametrizable</h3>
							<form onSubmit={handleInsertField} className='inline-form'>
								<input
									type='text'
									placeholder='Nombre del campo (ej: monto_arriendo)'
									value={fieldLabelInput}
									onChange={(e) => setFieldLabelInput(e.target.value)}
									required
								/>
								<select
									value={fieldTypeInput}
									onChange={(e) => setFieldTypeInput(e.target.value as ParamType)}
								>
									<option value='number'>Número</option>
									<option value='string'>Cadena de texto</option>
									<option value='date'>Fecha</option>
									<option value='boolean'>Sí o No</option>
								</select>
								<button type='submit'>Insertar campo</button>
							</form>

							{existingFields.length > 0 && (
								<div className='reuse-bar'>
									<span>Reutilizar campo existente: </span>
									{existingFields.map((field) => (
										<button
											key={field.fieldLabel}
											type='button'
											onClick={() => insertFieldPayload(field)}
										>
											+ {field.fieldLabel} ({typeMap[field.fieldType]})
										</button>
									))}
								</div>
							)}

							{fieldOccurrences.length > 0 && (
								<>
									<h4>Campos insertados en el texto</h4>
									<ul className='compact-list'>
										{fieldOccurrences.map((occ) => (
											<li key={`${occ.index}-${occ.value.fieldLabel}`}>
												<span>
													{occ.value.fieldLabel} ({typeMap[occ.value.fieldType]})
												</span>
												<button
													type='button'
													onClick={() => {
														const quill = quillRef.current
														if (!quill) return
														deleteEmbedAt(quill, occ.index)
														refreshEditorSnapshots()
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
					)}

					{windowType === 'Clause' && (
						<div>
							<h3>Cláusulas condicionales</h3>
							{!clauseFormOpen ? (
								<>
									<p className='hint-text'>
										Selecciona texto en el editor antes de crear una cláusula, o créala en la posición del cursor.
									</p>
									<button type='button' onClick={openNewClauseForm}>
										Nueva cláusula
									</button>
									{clauseList.length > 0 && (
										<ul className='compact-list'>
											{clauseList.map((clause, idx) => (
												<li key={`${clause.index}-${idx}`}>
													<span>
														<strong>{clause.value.clauseLabel}</strong>:{' '}
														{describeClauseExpresion(clause.value.clauseExpresion)}
													</span>
													<div className='button-row'>
														<button
															type='button'
															onClick={() => openEditClauseForm(clause)}
														>
															Editar condición
														</button>
														<button
															type='button'
															onClick={() => handleRemoveClause(clause)}
														>
															Quitar cláusula
														</button>
													</div>
												</li>
											))}
										</ul>
									)}
								</>
							) : (
								<form onSubmit={handleSaveClause} className='stacked-form'>
									<label>
										Nombre / etiqueta de la cláusula
										<input
											type='text'
											placeholder='Ej: Cláusula de garantía'
											value={clauseLabelInput}
											onChange={(e) => setClauseLabelInput(e.target.value)}
											required
										/>
									</label>

									<ExpresionBuilder
										variables={variables}
										expresion={clauseExpresion}
										setExpresion={setClauseExpresion}
									/>

									<div className='button-row'>
										<button type='submit'>
											{editingClause ? 'Actualizar cláusula' : 'Insertar cláusula'}
										</button>
										<button
											type='button'
											onClick={() => {
												setClauseFormOpen(false)
												setEditingClause(null)
											}}
										>
											Cancelar
										</button>
									</div>
								</form>
							)}
						</div>
					)}
				</div>
			)}
		</div>
	)
}
