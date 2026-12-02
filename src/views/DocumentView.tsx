import { useContext, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db'
import DataList from '@/components/DataList'
import { QuillEditor } from '@/components/QuillEditor'
import RouterContext from '@/RouterContext'
import type { ContactAssignments, ParamValue, ParamValues } from '@/types/contract'
import type { Template } from '@/types/template'
import type { ListActions } from '@/types/view'
import { typeMap } from '@/types/registry'
import {
	evaluateClauseExpression,
	extractTemplateParams,
	resolveContractDelta,
	validateContractInputs
} from '@/utils/contractResolver'
import { describeClauseExpresion } from '@/utils/expression'
import { downloadContractDocx } from '@/utils/exportDocx'
import { downloadContractPdf } from '@/utils/exportPdf'
import { parseTemplatePayload } from '@/utils/templatePayload'

function TypedParamInput({
	label,
	type,
	value,
	onChange
}: {
	label: string
	type: 'number' | 'string' | 'date' | 'boolean'
	value: ParamValue
	onChange: (next: ParamValue) => void
}) {
	return (
		<label>
			<span>
				{label} <small>({typeMap[type]})</small>
			</span>
			{type === 'boolean' ? (
				<select
					value={value === undefined ? '' : String(value)}
					onChange={(e) => {
						if (e.target.value === '') {
							onChange(undefined)
						} else {
							onChange(e.target.value === 'true')
						}
					}}
				>
					<option value=''>-- Seleccionar --</option>
					<option value='true'>Sí</option>
					<option value='false'>No</option>
				</select>
			) : type === 'number' ? (
				<input
					type='number'
					step='any'
					value={value === undefined ? '' : String(value)}
					onChange={(e) =>
						onChange(e.target.value === '' ? undefined : Number(e.target.value))
					}
				/>
			) : type === 'date' ? (
				<input
					type='date'
					value={value === undefined ? '' : String(value)}
					onChange={(e) => onChange(e.target.value || undefined)}
				/>
			) : (
				<input
					type='text'
					value={value === undefined ? '' : String(value)}
					onChange={(e) => onChange(e.target.value)}
				/>
			)}
		</label>
	)
}

function DocumentCreate({ template }: { template: Template }) {
	const { navigate } = useContext(RouterContext)
	const directoryContacts = useLiveQuery(() => db.directory.toArray(), [])

	const [selectedContactIds, setSelectedContactIds] = useState<Record<number, number>>({})
	const [fieldValues, setFieldValues] = useState<ParamValues>({})
	const [variableValues, setVariableValues] = useState<ParamValues>({})
	const [validationErrors, setValidationErrors] = useState<string[]>([])
	const [exporting, setExporting] = useState(false)

	const payload = useMemo(() => parseTemplatePayload(template.delta), [template.delta])
	const params = useMemo(() => extractTemplateParams(payload), [payload])

	const contactAssignments = useMemo<ContactAssignments>(() => {
		const map: ContactAssignments = {}
		if (!directoryContacts) return map
		const byId = new Map(directoryContacts.map((c) => [c.id, c]))
		for (const role of params.contacts) {
			const assignedId = selectedContactIds[role.blotContactId]
			if (assignedId !== undefined && assignedId !== -1) {
				map[role.blotContactId] = byId.get(assignedId)
			}
		}
		return map
	}, [directoryContacts, params.contacts, selectedContactIds])

	const resolvedDelta = useMemo(
		() => resolveContractDelta(payload, contactAssignments, fieldValues, variableValues),
		[payload, contactAssignments, fieldValues, variableValues]
	)

	function ensureCompleteInputs(): boolean {
		const missing = validateContractInputs(
			params,
			contactAssignments,
			fieldValues,
			variableValues
		)
		setValidationErrors(missing)
		return missing.length === 0
	}

	function handleExportPdf() {
		if (!ensureCompleteInputs()) return
		downloadContractPdf(template.name, resolvedDelta.ops)
	}

	async function handleExportDocx() {
		if (!ensureCompleteInputs()) return
		setExporting(true)
		try {
			await downloadContractDocx(template.name, resolvedDelta.ops)
		} finally {
			setExporting(false)
		}
	}

	return (
		<div className='document-create-view'>
			<div className='view-header'>
				<div>
					<h1>Generar contrato: {template.name}</h1>
					{template.description && <p className='hint-text'>{template.description}</p>}
				</div>
				<button type='button' onClick={() => navigate('document', 'View', -1)}>
					Cambiar plantilla
				</button>
			</div>

			<div className='two-col-layout'>
				<div className='col-panel'>
					<h2>Parámetros del contrato</h2>

					<section className='param-section'>
						<h3>Personas (Directorio)</h3>
						{params.contacts.length === 0 ? (
							<p className='hint-text'>Esta plantilla no requiere personas.</p>
						) : (
							<div className='stacked-form'>
								{directoryContacts && directoryContacts.length === 0 && (
									<p className='error-text'>
										No hay contactos en el directorio.{' '}
										<button
											type='button'
											onClick={() => navigate('directory', 'Create', -1)}
										>
											Ir al directorio
										</button>
									</p>
								)}
								{params.contacts.map((role) => (
									<label key={role.blotContactId}>
										<span>{role.contactRole}</span>
										<select
											value={selectedContactIds[role.blotContactId] ?? -1}
											onChange={(e) => {
												const contactId = Number(e.target.value)
												setSelectedContactIds((prev) => ({
													...prev,
													[role.blotContactId]: contactId
												}))
												setValidationErrors([])
											}}
										>
											<option value={-1}>-- Seleccionar contacto --</option>
											{(directoryContacts ?? []).map((contact) => (
												<option key={contact.id} value={contact.id}>
													{contact.full_name} ({contact.rut})
												</option>
											))}
										</select>
									</label>
								))}
							</div>
						)}
					</section>

					<section className='param-section'>
						<h3>Campos</h3>
						{params.fields.length === 0 ? (
							<p className='hint-text'>Esta plantilla no tiene campos parametrizados.</p>
						) : (
							<div className='stacked-form'>
								{params.fields.map((field) => (
									<TypedParamInput
										key={field.fieldLabel}
										label={field.fieldLabel}
										type={field.fieldType}
										value={fieldValues[field.fieldLabel]}
										onChange={(next) => {
											setFieldValues((prev) => ({
												...prev,
												[field.fieldLabel]: next
											}))
											setValidationErrors([])
										}}
									/>
								))}
							</div>
						)}
					</section>

					<section className='param-section'>
						<h3>Variables (cláusulas)</h3>
						{params.variables.length === 0 ? (
							<p className='hint-text'>Esta plantilla no define variables.</p>
						) : (
							<div className='stacked-form'>
								{params.variables.map((variable) => (
									<TypedParamInput
										key={variable.variableName}
										label={variable.variableName}
										type={variable.variableType}
										value={variableValues[variable.variableName]}
										onChange={(next) => {
											setVariableValues((prev) => ({
												...prev,
												[variable.variableName]: next
											}))
											setValidationErrors([])
										}}
									/>
								))}
							</div>
						)}
					</section>

					{params.clauses.length > 0 && (
						<section className='param-section'>
							<h3>Estado de cláusulas</h3>
							<ul className='compact-list'>
								{params.clauses.map((clause, idx) => {
									const active = evaluateClauseExpression(
										clause.clauseExpresion,
										payload.variables,
										variableValues
									)
									return (
										<li key={`${clause.clauseLabel}-${idx}`}>
											<span>
												<strong>{clause.clauseLabel}</strong> (
												{describeClauseExpresion(clause.clauseExpresion)})
											</span>
											<span className={active ? 'badge-included' : 'badge-excluded'}>
												{active ? 'Incluida' : 'Excluida'}
											</span>
										</li>
									)
								})}
							</ul>
						</section>
					)}
				</div>

				<div className='col-panel'>
					<h2>Vista previa (solo lectura)</h2>

					{validationErrors.length > 0 && (
						<div className='validation-box'>
							<strong>Completa los siguientes datos antes de exportar:</strong>
							<ul>
								{validationErrors.map((err, i) => (
									<li key={i}>{err}</li>
								))}
							</ul>
						</div>
					)}

					<div className='button-row export-actions'>
						<button type='button' onClick={handleExportPdf}>
							Exportar a PDF
						</button>
						<button type='button' onClick={handleExportDocx} disabled={exporting}>
							{exporting ? 'Generando Word...' : 'Exportar a Word (.docx)'}
						</button>
					</div>

					<QuillEditor content={resolvedDelta} embedToolbar={false} readOnly={true} />
				</div>
			</div>
		</div>
	)
}

function DocumentView() {
	const { actionParam, action, navigate } = useContext(RouterContext)

	const template = useLiveQuery(
		async () => {
			if (action !== 'Create' || actionParam === -1) {
				return null
			}
			const found = await db.templates.get(actionParam)
			return found ?? null
		},
		[action, actionParam]
	)

	if (action === 'Create') {
		if (actionParam === -1) {
			return (
				<div>
					<h2>No se ha seleccionado ninguna plantilla.</h2>
					<button type='button' onClick={() => navigate('document', 'View', -1)}>
						Ir a la selección de plantillas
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
					<p className='error-text'>No se encontró la plantilla seleccionada.</p>
					<button type='button' onClick={() => navigate('document', 'View', -1)}>
						Volver a la lista
					</button>
				</div>
			)
		}

		return <DocumentCreate key={template.id} template={template} />
	}

	return (
		<div>
			<h1>Documentos</h1>
			<h2>Seleccionar plantilla para generar contrato</h2>
			<DataList
				store='templates'
				actions={
					{
						'Generar documento': { view: 'document', action: 'Create' }
					} as ListActions
				}
			/>
		</div>
	)
}

export default DocumentView
