import type { Op } from 'quill-delta'
import type {
	ContactAssignments,
	DeltaLine,
	ExtractedTemplateParams,
	ParamValue,
	ParamValues
} from '@/types/contract'
import type { Contact } from '@/types/directory'
import type {
	BlotClause,
	BlotClauseOperator,
	BlotContact,
	BlotContactAttr,
	BlotField,
	BlotVariable,
	ContactAttrKey,
	ParamType
} from '@/types/registry'
import type { TemplatePayload } from '@/types/template'
import { formatDateCL, isValidDateInput } from '@/utils/date'

/** Splits Quill Delta ops into discrete lines preserving inline and line attributes. */
export function splitDeltaIntoLines(ops: Op[]): DeltaLine[] {
	const lines: DeltaLine[] = []
	let currentOps: Op[] = []

	for (const op of ops) {
		if (typeof op.insert === 'string') {
			const parts = op.insert.split('\n')
			parts.forEach((part, idx) => {
				if (part.length > 0) {
					currentOps.push(
						op.attributes ? { insert: part, attributes: { ...op.attributes } } : { insert: part }
					)
				}
				if (idx < parts.length - 1) {
					lines.push({
						ops: currentOps,
						attributes: op.attributes ? { ...op.attributes } : {}
					})
					currentOps = []
				}
			})
		} else if (op.insert != null) {
			currentOps.push(op)
		}
	}

	if (currentOps.length > 0) {
		lines.push({ ops: currentOps, attributes: {} })
	}

	return lines
}

/** Extracts unique contacts, variables, fields, contact attributes, and clauses from a template. */
export function extractTemplateParams(payload: TemplatePayload): ExtractedTemplateParams {
	const fieldMap = new Map<string, BlotField>()
	const contactAttrMap = new Map<string, BlotContactAttr>()
	const clauseMap = new Map<string, BlotClause>()
	const contactMap = new Map<number, BlotContact>()
	const variableMap = new Map<string, BlotVariable>()

	for (const contact of payload.contacts) {
		contactMap.set(contact.blotContactId, contact)
	}
	for (const variable of payload.variables) {
		variableMap.set(variable.variableName, variable)
	}

	for (const op of payload.delta.ops) {
		if (typeof op.insert === 'object' && op.insert !== null) {
			const insertObj = op.insert as Record<string, unknown>

			if ('field' in insertObj && insertObj.field) {
				const field = insertObj.field as BlotField
				if (field.fieldLabel && !fieldMap.has(field.fieldLabel)) {
					fieldMap.set(field.fieldLabel, field)
				}
			}

			if ('contact_attr' in insertObj && insertObj.contact_attr) {
				const attr = insertObj.contact_attr as BlotContactAttr
				const key = `${attr.blotContactId}-${attr.contactAttr}`
				if (!contactAttrMap.has(key)) {
					contactAttrMap.set(key, attr)
				}
			}

			if ('contact' in insertObj && insertObj.contact) {
				const contact = insertObj.contact as BlotContact
				if (!contactMap.has(contact.blotContactId)) {
					contactMap.set(contact.blotContactId, contact)
				}
			}

			if ('variable' in insertObj && insertObj.variable) {
				const variable = insertObj.variable as BlotVariable
				if (!variableMap.has(variable.variableName)) {
					variableMap.set(variable.variableName, variable)
				}
			}
		}

		const clauseAttr = op.attributes?.clause as BlotClause | undefined
		if (clauseAttr && clauseAttr.clauseLabel) {
			const clauseKey = `${clauseAttr.clauseLabel}::${JSON.stringify(clauseAttr.clauseExpresion)}`
			if (!clauseMap.has(clauseKey)) {
				clauseMap.set(clauseKey, clauseAttr)
			}
		}
	}

	return {
		contacts: Array.from(contactMap.values()),
		variables: Array.from(variableMap.values()),
		fields: Array.from(fieldMap.values()),
		contactAttrs: Array.from(contactAttrMap.values()),
		clauses: Array.from(clauseMap.values())
	}
}

/** Formats a Contact property into a readable Spanish string for contract insertion. */
export function formatContactAttr(contact: Contact, attr: ContactAttrKey): string {
	switch (attr) {
		case 'rut':
			return contact.rut ?? ''
		case 'gender':
			return contact.gender ?? ''
		case 'full_name':
			return contact.full_name ?? ''
		case 'marital_status':
			return contact.marital_status ?? ''
		case 'birthday': {
			const birthday = contact.birthday instanceof Date
				? contact.birthday
				: new Date(contact.birthday)
			return formatDateCL(birthday)
		}
		case 'direction': {
			const d = contact.direction
			if (!d) return ''
			const streetPart = [d.street, d.number].filter(Boolean).join(' ')
			return [streetPart, d.state, d.city, d.country].filter(Boolean).join(', ')
		}
		case 'bank_account': {
			const b = contact.bank_account
			if (!b) return ''
			const holder = b.titular_id ? `${b.titular} (RUT ${b.titular_id})` : b.titular
			return [holder, b.bank, b.type].filter(Boolean).join(' - ')
		}
	}
}

/** Formats a filled field value according to its parametric type. */
export function formatFieldValue(value: ParamValue, type: ParamType): string {
	if (value === undefined || value === '') {
		return ''
	}

	switch (type) {
		case 'date':
			return formatDateCL(String(value))
		case 'boolean':
			return value === true || value === 'true' ? 'Sí' : 'No'
		case 'number':
			return String(value)
		case 'string':
			return String(value)
	}
}

function isValuePresentForType(value: ParamValue, type: ParamType): boolean {
	if (value === undefined || value === null) {
		return false
	}

	switch (type) {
		case 'number': {
			if (value === '') return false
			const num = typeof value === 'number' ? value : Number(value)
			return Number.isFinite(num)
		}
		case 'string':
			return typeof value === 'string' && value.trim().length > 0
		case 'date':
			return typeof value === 'string' && isValidDateInput(value)
		case 'boolean':
			return typeof value === 'boolean'
	}
}

function coerceComparable(
	value: ParamValue,
	type: ParamType
): number | string | boolean | undefined {
	if (!isValuePresentForType(value, type)) {
		return undefined
	}

	switch (type) {
		case 'number':
			return typeof value === 'number' ? value : Number(value)
		case 'date':
			return String(value)
		case 'string':
			return String(value)
		case 'boolean':
			return Boolean(value)
	}
}

/** Evaluates a clause expression against typed variable values with strict type matching. */
export function evaluateClauseExpression(
	expr: BlotClauseOperator,
	variables: BlotVariable[],
	values: ParamValues
): boolean {
	if (!expr || expr.type === 'nop') {
		return false
	}

	const varByName = new Map(variables.map((v) => [v.variableName, v]))

	if (expr.type === 'negar') {
		const target = varByName.get(expr.operator1.variableName)
		if (!target || target.variableType !== 'boolean') {
			return false
		}
		const val = coerceComparable(values[target.variableName], 'boolean')
		if (typeof val !== 'boolean') {
			return false
		}
		return !val
	}

	const op = expr.operator1
	const var1 = varByName.get(op.variableName1)
	if (!var1 || var1.variableType !== op.variableType) {
		return false
	}

	const left = coerceComparable(values[var1.variableName], op.variableType)
	if (left === undefined) {
		return false
	}

	let right: number | string | boolean | undefined
	if (op.variableName2) {
		const var2 = varByName.get(op.variableName2)
		if (!var2 || var2.variableType !== op.variableType) {
			return false
		}
		right = coerceComparable(values[var2.variableName], op.variableType)
	} else {
		right = coerceComparable(op.parametro1, op.variableType)
	}

	if (right === undefined) {
		return false
	}

	switch (expr.type) {
		case 'es igual que':
			return left === right
		case 'no es igual que':
			return left !== right
		case 'es mayor que':
			return (op.variableType === 'number' || op.variableType === 'date') && left > right
		case 'es menor que':
			return (op.variableType === 'number' || op.variableType === 'date') && left < right
		case 'es mayor o igual que':
			return (op.variableType === 'number' || op.variableType === 'date') && left >= right
		case 'es menor o igual que':
			return (op.variableType === 'number' || op.variableType === 'date') && left <= right
	}
}

/** Validates that all required contacts, fields, and variables are filled before export. */
export function validateContractInputs(
	params: ExtractedTemplateParams,
	contactAssignments: ContactAssignments,
	fieldValues: ParamValues,
	variableValues: ParamValues
): string[] {
	const errors: string[] = []

	for (const contactRole of params.contacts) {
		const assigned = contactAssignments[contactRole.blotContactId]
		if (!assigned) {
			errors.push(`Falta asignar una persona del directorio para el rol "${contactRole.contactRole}".`)
			continue
		}

		for (const attr of params.contactAttrs) {
			if (attr.blotContactId === contactRole.blotContactId) {
				const formatted = formatContactAttr(assigned, attr.contactAttr)
				if (!formatted.trim()) {
					errors.push(
						`El contacto "${assigned.full_name || contactRole.contactRole}" no tiene completo el atributo "${attr.attrLabel}".`
					)
				}
			}
		}
	}

	for (const field of params.fields) {
		if (!isValuePresentForType(fieldValues[field.fieldLabel], field.fieldType)) {
			errors.push(`Falta completar el campo "${field.fieldLabel}".`)
		}
	}

	for (const variable of params.variables) {
		if (!isValuePresentForType(variableValues[variable.variableName], variable.variableType)) {
			errors.push(`Falta completar la variable "${variable.variableName}".`)
		}
	}

	return errors
}

/** Resolves a template payload into a clean Quill Delta for preview and export. */
export function resolveContractDelta(
	payload: TemplatePayload,
	contactAssignments: ContactAssignments,
	fieldValues: ParamValues,
	variableValues: ParamValues
): { ops: Op[] } {
	const lines = splitDeltaIntoLines(payload.delta.ops)
	const resolvedOps: Op[] = []

	for (const line of lines) {
		const lineAttrs = { ...line.attributes }
		const clauseAttr = lineAttrs.clause as BlotClause | undefined

		if (clauseAttr) {
			const shouldInclude = evaluateClauseExpression(
				clauseAttr.clauseExpresion,
				payload.variables,
				variableValues
			)
			if (!shouldInclude) {
				continue
			}
			delete lineAttrs.clause
		}

		for (const op of line.ops) {
			if (typeof op.insert === 'string') {
				resolvedOps.push(
					op.attributes ? { insert: op.insert, attributes: { ...op.attributes } } : { insert: op.insert }
				)
				continue
			}

			if (typeof op.insert === 'object' && op.insert !== null) {
				const insertObj = op.insert as Record<string, unknown>

				if ('contact' in insertObj || 'variable' in insertObj) {
					continue
				}

				if ('contact_attr' in insertObj && insertObj.contact_attr) {
					const attr = insertObj.contact_attr as BlotContactAttr
					const assigned = contactAssignments[attr.blotContactId]
					const resolvedText = assigned
						? formatContactAttr(assigned, attr.contactAttr) || `[Dato vacío: ${attr.attrLabel}]`
						: `[Sin asignar: ${attr.attrLabel}]`

					resolvedOps.push(
						op.attributes
							? { insert: resolvedText, attributes: { ...op.attributes } }
							: { insert: resolvedText }
					)
					continue
				}

				if ('field' in insertObj && insertObj.field) {
					const field = insertObj.field as BlotField
					const formatted = formatFieldValue(fieldValues[field.fieldLabel], field.fieldType)
					const resolvedText = formatted || `[${field.fieldLabel}]`

					resolvedOps.push(
						op.attributes
							? { insert: resolvedText, attributes: { ...op.attributes } }
							: { insert: resolvedText }
					)
					continue
				}

				resolvedOps.push(op)
			}
		}

		resolvedOps.push(
			Object.keys(lineAttrs).length > 0
				? { insert: '\n', attributes: lineAttrs }
				: { insert: '\n' }
		)
	}

	if (resolvedOps.length === 0) {
		resolvedOps.push({ insert: '\n' })
	}

	return { ops: resolvedOps }
}
