export const typeMap = {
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

export const contactAttrMap = {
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
	contactAttr: 'rut' | 'gender' | 'full_name' | 'birthday' | 'marital_status' | 'direction' | 'bank_account'
	blotContactAttrId: string
	attrLabel: string
}

export type BlotField = {
	fieldLabel: string
	fieldType: 'number' | 'string' | 'date' | 'boolean'
}

export type BlotVariable = {
	variableName: string
	variableType: 'number' | 'string' | 'date' | 'boolean'
}

export type BlotClauseUnaryOperator = {
	operatorName: string
	variableName: string 
	variableType: 'boolean'
}

export type BlotClauseBinaryOperator = {
	operatorName: string
	variableName1: string
	variableName2: string
	parametro1: undefined
	variableType: 'number' | 'boolean' | 'string'
} | {
	operatorName: string
	variableName1: string
	variableName2: undefined
	parametro1: number
	variableType: 'number'
} | {
	operatorName: string
	variableName1: string
	variableName2: undefined
	parametro1: string
	variableType: 'string'
} | {
	operatorName: string
	variableName1: string
	variableName2: undefined
	parametro1: boolean
	variableType: 'boolean'
}

// Después se me ocurrirá como implementar los parentesis
// Creo que dejaré las operaciones 'y' y 'o' para despues xd
export type BlotClauseOperator = {
	type: 'negar'
	operator1: BlotClauseUnaryOperator
	operator2: undefined
} | {
	type: 
		'es mayor que' |
		'es menor que' |
		'es mayor o igual que' |
		'es menor o igual que'
	// operator1: Extract<BlotClauseBinaryOperator, {variableType: 'number'}>
	operator1: BlotClauseBinaryOperator
	operator2: undefined
} | {
	type:
		'es igual que' |
		'no es igual que'
	operator1: BlotClauseBinaryOperator
	operator2: undefined
} | {type: 'nop', operator1: null, operator2: null}
// {
// 	type:
// 		'y' | 'o'
// 	operator1: BlotClauseOperator
// 	operator2: BlotClauseOperator
// }

export type BlotClause = {
	clauseLabel: string
	clauseExpresion: BlotClauseOperator
}
