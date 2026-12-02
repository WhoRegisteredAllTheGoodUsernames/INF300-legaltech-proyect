import type { BlotClauseOperator, BlotVariable } from '@/types/registry'
import { isValidDateInput } from '@/utils/date'

/** Validates that a clause expression is fully configured and type-consistent. */
export function validateClauseExpresion(
	expr: BlotClauseOperator,
	variables: BlotVariable[]
): string | null {
	if (!expr || expr.type === 'nop') {
		return 'Debes seleccionar una operación válida para la cláusula.'
	}

	const varByName = new Map(variables.map((v) => [v.variableName, v]))

	if (expr.type === 'negar') {
		if (!expr.operator1.variableName) {
			return 'Debes seleccionar una variable de tipo Sí o No para negar.'
		}
		const variable = varByName.get(expr.operator1.variableName)
		if (!variable || variable.variableType !== 'boolean') {
			return 'La operación de negación requiere una variable de tipo Sí o No.'
		}
		return null
	}

	const op = expr.operator1
	if (!op.variableName1) {
		return 'Debes seleccionar la primera variable de la comparación.'
	}

	const var1 = varByName.get(op.variableName1)
	if (!var1 || var1.variableType !== op.variableType) {
		return 'La primera variable no coincide con el tipo de operación.'
	}

	if (
		(expr.type === 'es mayor que' ||
			expr.type === 'es menor que' ||
			expr.type === 'es mayor o igual que' ||
			expr.type === 'es menor o igual que') &&
		op.variableType !== 'number' &&
		op.variableType !== 'date'
	) {
		return 'Las comparaciones de orden solo permiten variables de tipo Número o Fecha.'
	}

	if (op.variableName2 !== undefined) {
		if (!op.variableName2) {
			return 'Debes seleccionar la segunda variable o activar comparación con valor constante.'
		}
		const var2 = varByName.get(op.variableName2)
		if (!var2 || var2.variableType !== op.variableType) {
			return 'La segunda variable debe ser del mismo tipo que la primera.'
		}
		return null
	}

	if (op.parametro1 === undefined) {
		return 'Debes ingresar un valor constante para la comparación.'
	}

	if (op.variableType === 'number') {
		if (typeof op.parametro1 !== 'number' || !Number.isFinite(op.parametro1)) {
			return 'El valor constante debe ser un número válido.'
		}
	} else if (op.variableType === 'date') {
		if (typeof op.parametro1 !== 'string' || !isValidDateInput(op.parametro1)) {
			return 'El valor constante debe ser una fecha válida.'
		}
	} else if (op.variableType === 'string') {
		if (typeof op.parametro1 !== 'string' || op.parametro1.trim() === '') {
			return 'El texto constante no puede estar vacío.'
		}
	} else if (op.variableType === 'boolean') {
		if (typeof op.parametro1 !== 'boolean') {
			return 'Debes seleccionar Sí o No para el valor constante.'
		}
	}

	return null
}

/** Returns a human-readable Spanish description of a clause expression. */
export function describeClauseExpresion(expr: BlotClauseOperator): string {
	if (!expr || expr.type === 'nop') {
		return 'Sin configurar'
	}
	if (expr.type === 'negar') {
		return `NO (${expr.operator1.variableName || '?'})`
	}
	const op = expr.operator1
	const right = op.variableName2 !== undefined
		? op.variableName2 || '?'
		: op.variableType === 'boolean'
			? op.parametro1 ? 'Sí' : 'No'
			: String(op.parametro1 ?? '?')
	return `${op.variableName1 || '?'} ${expr.type} ${right}`
}
