import Quill from 'quill'
import { useState, type RefObject } from 'react'
import type { WindowType, WindowAction } from '@/types/contractWindow'
import type { BlotContact, BlotContactAttr,
	BlotField, BlotVariable, BlotClause,
	BlotClauseOperator } from '@/types/registry'
import { typeMap, nameMap } from '@/types/registry'
import { handleCRUD, findBlotByKey } from '@/quill/contract-utils'
import { ExpresionBuilder } from '@/components/ExpresionBuilder'

export function ContractToolbar({
	quillRef
} : {
	quillRef: RefObject<Quill | null>
}) {
	const [window, setWindow] = useState<WindowType>()
	const [action, setAction] = useState<WindowAction>('list')

	const [contacts, setContacts] = useState<{[index: number]: BlotContact}>({})
	const [contactsInserted, setContactsInserted] = useState(0)
	const [variables, setVariables] = useState<{[index: number]: BlotVariable}>({})
	const [fields, setFields] = useState<{[index: number]: BlotField}>({})
	const [contactAttrs, setContactAttrs] = useState<{[index: number]: BlotContactAttr}>({})

	const [tempContact, setTempContact] = useState<BlotContact>()
	const [tempVariable, setTempVariable] = useState<BlotVariable>()
	const [tempClause, setTempClause] = useState<BlotClause>()
	const [tempField, setTempField] = useState<BlotField>()
	const [tempContactAttr, setTempContactAttr] = useState<BlotContactAttr>()
	const [tempExpresion, setTempExpresion] = useState<BlotClauseOperator>({'type': 'nop', 'operator1': null, 'operator2': null})

	const [error, setError] = useState<string>()

	function handleContact() {
		return handleCRUD<BlotContact, 'blotContactId', 'contactRole'>(
			'contact', contacts, setContacts, contactsInserted,
			setContactsInserted, tempContact, setTempContact,
			'blotContactId', 'contactRole', true, quillRef, action,
			setError
		)
	}

	function handleVariable() {
		return handleCRUD<BlotVariable, 'variableName', 'variableName'>(
			'variable', variables, setVariables, undefined,
			() => {}, tempVariable, setTempVariable, 'variableName',
			'variableName', true, quillRef, action, setError
		)
	}

	function handleField() {
		if (!tempField) {
			return
		}

		const quill = quillRef.current
		if (!quill) {
			return
		}
		
		const range = quill.getSelection()

		if (range && range.length > 0) {
			const selection = quill.getText(range.index, range.length)
			setTempField({...tempField, fieldLabel: selection})
		}

		return handleCRUD<BlotField, 'fieldLabel', 'fieldLabel'>(
			'field', fields, setFields, undefined,
			() => {}, tempField, setTempField, 'fieldLabel',
			'fieldLabel', false, quillRef, action, setError
		)
	}

	function handleContactAttr() {
		if (!tempContactAttr) {
			return
		}

		const index = findBlotByKey(contacts, 'blotContactId', tempContactAttr.blotContactId)

		if (!index) {
			setError('No se encontró ' + nameMap['contact'])
			return
		}

		const quill = quillRef.current
		if (!quill) {
			return
		}
		
		const range = quill.getSelection()

		if (range && range.length > 0) {
			const selection = quill.getText(range.index, range.length)
			setTempContactAttr({...tempContactAttr, attrLabel: selection})
		}

		return handleCRUD<BlotContactAttr, 'blotContactAttrId', 'blotContactAttrId'>(
			'contact_attr', contactAttrs, setContactAttrs, undefined,
			() => {}, tempContactAttr, setTempContactAttr, 'blotContactAttrId',
			'blotContactAttrId', false, quillRef, action, setError
		)
	}
	return (
		<div>
			<p><b>{error}</b></p>
			<div id='contract-toolbox'>
				<button
					onClick={() => {setWindow('Contact'); setAction('list'); handleContact()}}>
					Ver personas
				</button>
				<button
					onClick={() => {setWindow('Variable'); setAction('list'); handleVariable()}}>
					Ver variables
				</button>
				<button
					onClick={() => {setWindow('Clause'); setTempClause(undefined); handleClause(quillRef, variables, tempClause)}}>
					Insertar clausula
				</button>
				<button
					onClick={() => {setWindow('Field'); handleField()}}>
					Insertar campo
				</button>
				<button
					onClick={() => {setWindow('ContactAttr'); handleContactAttr()}}>
					Insertar dato de persona
				</button>
			</div>
			<div id='contract-window'>
			{ window == 'Contact' ? (
				action == 'list' ? (
					<>
					<button
						onClick={() => {setTempContact(undefined); setWindow('Contact'); setAction('create'); handleContact()}}>
						Añadir persona
					</button>
					<ol>
					{Object.values(contacts).map((contact) => (
						<li key={contact.blotContactId}>{contact.contactRole}
							<button
								key={`${contact.blotContactId}-edit`}
								onClick={() => {setTempContact(contact); setWindow('Contact'); setAction('edit'); handleContact()}}>
								Editar
							</button>
							<button
								key={`${contact.blotContactId}-delete`}
								onClick={() => {setTempContact(contact); setWindow('Contact'); setAction('delete'); handleContact()}}>
								Eiminar
							</button>
						</li>
					))}
					</ol>
					</>
				) : ( // 'create' o 'edit'
					<>
					<button
						onClick={() => {setWindow('Contact'); setAction('list'); handleContact()}}>
						Volver a la lista
					</button>
					<input
						type='text'
						value={tempContact?.contactRole ?? ''}
						onChange={(e) => setTempContact({blotContactId: tempContact?.blotContactId ?? -1, contactRole: e.target.value})}
						required
					/>
					<button
						onClick={() => {setWindow('Contact'); setAction(action == 'edit' ? 'edit-save' : 'create-save'); handleContact()}}>
						Guardar
					</button>
					</>
				)
			) : window == 'Variable' ? (
				action == 'list' ? (
					<>
					<button
						onClick={() => {setTempVariable(undefined); setWindow('Variable'); setAction('create'); handleVariable()}}>
						Crear variable
					</button>
					<ol>
					{Object.values(variables).map((variable) => (
						<li key={variable.variableName}>{variable.variableName} ({typeMap[variable.variableType]})
							<button
								onClick={() => {setTempVariable(variable); setWindow('Variable'); setAction('edit'); handleVariable()}}>
								Editar
							</button>
							<button
								key={`${variable.variableName}-delete`}
								onClick={() => {setTempVariable(variable); setWindow('Variable'); setAction('delete'); handleContact()}}>
								Eiminar
							</button>
						</li>
					))}
					</ol>
					</>
				) : (
					<>
					<input
						type='text'
						value={tempVariable?.variableName ?? ''}
						onChange={(e) => setTempVariable({variableType: tempVariable?.variableType ?? 'number', variableName: e.target.value})}
						required
					/>
					<select
						value={tempVariable?.variableType ?? 'number'}
						onChange={(e) => setTempVariable({variableType: e.target.value as BlotVariable['variableType'], variableName: tempVariable?.variableName ?? ''})}
						required
					>
						<option value='number'>Número</option>
						<option value='string'>Cadena de texto</option>
						<option value='date'>Fecha</option>
						<option value='boolean'>Sí o No</option>
					</select>
					<button
						onClick={() => {setWindow('Variable'); setAction(action == 'edit' ? 'edit-save' : 'create-save'); handleVariable()}}>
						Guardar
					</button>
					</>
				)
			) : window == 'ContactAttr' ? (
				<>
				<input
					type='text'
					value={tempContactAttr?.attrLabel ?? ''}
					onChange={(e) => setTempContactAttr({
						blotContactId: tempContactAttr?.blotContactId ?? -1,
						contactAttr: tempContactAttr?.contactAttr ?? 'rut',
						blotContactAttrId: '',
						attrLabel: e.target.value
					})}
					required
				/>
				<select
					value={tempContactAttr?.contactAttr ?? 'rut'}
					onChange={(e) => setTempContactAttr({
						blotContactId: tempContactAttr?.blotContactId ?? -1,
						contactAttr: e.target.value as BlotContactAttr['contactAttr'],
						blotContactAttrId: '',
						attrLabel: tempContactAttr?.attrLabel ?? ''
					})}
					required
				>
					<option value='rut'>Rol Único Tributario</option>
					<option value='gender'>Género</option>
					<option value='full_name'>Nombre Completo</option>
					<option value='birthday'>Fecha de Nacimiento</option>
					<option value='marital_status'>Estado Marital</option>
					<option value='direction'>Dirección</option>
					<option value='bank_account'>Cuenta Bancaria</option>
				</select>
				<select
					value={tempContactAttr?.blotContactId ?? -1}
					onChange={(e) => setTempContactAttr({
						blotContactId: Number(e.target.value ?? '0'),
						contactAttr: tempContactAttr?.contactAttr ?? 'rut',
						blotContactAttrId: '',
						attrLabel: tempContactAttr?.attrLabel ?? ''
					})}
					required
				>
					{Object.values(contacts).map((contact) => (
						<option value={contact.blotContactId}>{contact.contactRole}</option>
					))}
				</select>
				<button
					onClick={() => {setWindow('ContactAttr'); setAction(action == 'edit' ? 'edit-save' : 'create-save'); handleContactAttr()}}>
					Guardar
				</button>
				</>
			) : window == 'Field' ? (
				<>
				<input
					type='text'
					value={tempField?.fieldLabel ?? ''}
					onChange={(e) => setTempField({fieldType: tempField?.fieldType ?? 'number', fieldLabel: e.target.value})}
					required
				/>
				<select
					value={tempField?.fieldType ?? 'number'}
					onChange={(e) => setTempField({fieldType: e.target.value as BlotField['fieldType'], fieldLabel: tempField?.fieldLabel ?? ''})}
				>
					<option value='number'>Número</option>
					<option value='string'>Cadena de texto</option>
					<option value='date'>Fecha</option>
					<option value='boolean'>Sí o No</option>
				</select>
				<button
					onClick={() => {setWindow('Field'); setAction(action == 'edit' ? 'edit-save' : 'create-save'); handleField()}}>
					Guardar
				</button>
				</>
			) : ( // window == 'Clause'
				<>
				<input
					type='text'
					value={tempClause?.clauseLabel ?? ''}
					onChange={(e) => setTempClause({
						clauseExpresion: tempClause?.clauseExpresion ?? {'type': 'nop', 'operator1': null, 'operator2': null},
						clauseLabel: e.target.value})}
					required
				/>
				<ExpresionBuilder
					variables={variables}
					expresion={tempExpresion}
					setExpresion={setTempExpresion}
				/>
				<button
					onClick={() => {setWindow('Clause'); setAction(action == 'edit' ? 'edit-save' : 'create-save'); handleClause()}}>
					Guardar
				</button>
				</>
			)}
			</div>
		</div>
	)
}
