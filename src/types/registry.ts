export type ParamType = 'number' | 'string' | 'date' | 'boolean'

export type ContactAttrKey =
	| 'rut'
	| 'gender'
	| 'full_name'
	| 'birthday'
	| 'marital_status'
	| 'direction'
	| 'bank_account'

export const typeMap: Record<ParamType, string> = {
	'number': 'Número',
	'string': 'Cadena de texto',
	'date': 'Fecha',
	'boolean': 'Sí o No'
}

export const nameMap = {
	'contact': 'El Contacto',
	'contact_attr': 'El Atributo de Contacto',
	'field': 'El Campo',
	'clause': 'La Cláusula',
	'variable': 'La Variable'
}

export const contactAttrMap: Record<ContactAttrKey, string> = {
	'rut': 'Rol Único Tributario',
	'gender': 'Género',
	'full_name': 'Nombre Completo',
	'birthday': 'Fecha de Nacimiento',
	'marital_status': 'Estado Marital',
	'direction': 'Dirección',
	'bank_account': 'Cuenta Bancaria'
}

export const childrenOperatorMap = {
	'negar': {'amount': 1, 'name': 'clause-unary-operator', 'type': ''},
	'es mayor que': {'amount': 1, 'name': 'clause-binary-operator', 'type': 'number'},
	'es menor que': {'amount': 1, 'name': 'clause-binary-operator', 'type': 'number'},
	'es mayor o igual que': {'amount': 1, 'name': 'clause-binary-operator', 'type': 'number'},
	'es menor o igual que': {'amount': 1, 'name': 'clause-binary-operator', 'type': 'number'},
	'es igual que': {'amount': 1, 'name': 'clause-binary-operator', 'type': ''},
	'no es igual que': {'amount': 1, 'name': 'clause-binary-operator', 'type': ''},
	'y': {'amount': 2, 'name': 'clause-operator', 'type': ''},
	'o': {'amount': 2, 'name': 'clause-operator', 'type': ''},
	'nop': {amount: 0, 'name': '', 'type': ''}
}

export type BlotContact = {
	blotContactId: number
	contactRole: string
}

export type BlotContactAttr = {
	blotContactId: number
	contactAttr: ContactAttrKey
	blotContactAttrId: string
	attrLabel: string
}

export type BlotField = {
	fieldLabel: string
	fieldType: ParamType
}

export type BlotVariable = {
	variableName: string
	variableType: ParamType
}

export type BlotClauseUnaryOperator = {
	operatorName: string
	variableName: string
	variableType: 'boolean'
}

export type BlotClauseBinaryOperator =
	| {
		operatorName: string
		variableName1: string
		variableName2: string
		parametro1: undefined
		variableType: ParamType
	}
	| {
		operatorName: string
		variableName1: string
		variableName2: undefined
		parametro1: number
		variableType: 'number'
	}
	| {
		operatorName: string
		variableName1: string
		variableName2: undefined
		parametro1: string
		variableType: 'string' | 'date'
	}
	| {
		operatorName: string
		variableName1: string
		variableName2: undefined
		parametro1: boolean
		variableType: 'boolean'
	}

export type BlotClauseOperator =
	| {
		type: 'negar'
		operator1: BlotClauseUnaryOperator
		operator2: undefined
	}
	| {
		type:
			| 'es mayor que'
			| 'es menor que'
			| 'es mayor o igual que'
			| 'es menor o igual que'
		operator1: BlotClauseBinaryOperator
		operator2: undefined
	}
	| {
		type: 'es igual que' | 'no es igual que'
		operator1: BlotClauseBinaryOperator
		operator2: undefined
	}
	| {
		type: 'nop'
		operator1: null
		operator2: null
	}

export type BlotClause = {
	clauseLabel: string
	clauseExpresion: BlotClauseOperator
}

export const DEFAULT_CLAUSE_EXPRESION: BlotClauseOperator = {
	type: 'nop',
	operator1: null,
	operator2: null
}
