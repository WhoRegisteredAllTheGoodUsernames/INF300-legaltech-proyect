import Quill from 'quill'
import { InlineBlot, EmbedBlot, ContainerBlot,
	TextBlot, BlockBlot, type BlotConstructor, ScrollBlot } from 'parchment'
import type { BlotContact, BlotContactAttr,
	BlotField, BlotVariable, BlotClause,
	BlotClauseOperator, BlotClauseUnaryOperator,
	BlotClauseBinaryOperator } from '@/types/registry'
import { childrenOperatorMap } from '@/types/registry'

// Entidades:
//   1) Personas: Define cuantas y cuales personas se usan en el documento.
//   	Ej: Persona1 -> Arrendador y Persona2 -> Arrendatario
//   2) Atributos de personas: Persona1.nombre, rut, etc.
//   3) Parámetros generales (campos): valor de arriendo, fecha, etc.
//   4) Clausula: Texto condicional que depende del valor de una o varias
//   	variables.
//   5) Variables: Parámetros que no se traducen en campos, pero que definen
//   	las clausulas.

// Requerimientos mínimos para las clases: blotName, tagName o className
export class Contact extends EmbedBlot {
	static blotName = 'contact'
	static tagName = 'span'
	static className = 'contact'
	
	static create(value: BlotContact) {
		const node = super.create() as HTMLElement

		node.style.color = 'red'
		node.style.fontWeight = 'bold'

		node.contentEditable ='false'

		node.setAttribute('blot-contact-id', String(value.blotContactId))
		node.textContent = value.contactRole

		return node
	}

	static value(node: HTMLElement): BlotContact {
		return {
			blotContactId: 	Number(node.getAttribute('blot-contact-id') ?? '-1'),
			contactRole: node.textContent ?? ''
		}
	}
}

export class ContactAttr extends EmbedBlot {
	static blotName = 'contact_attr'
	static tagName = 'span'
	static className = 'contact_attr'

	static create(value: BlotContactAttr) {
		const node = super.create() as HTMLElement

		node.style.color = 'blue'
		node.style.fontWeight = 'bold'

		node.contentEditable ='false'

		node.setAttribute('blot-contact-id', String(value.blotContactId))
		node.setAttribute('blot-contact-attr', value.contactAttr)
		node.setAttribute('blot-contact-attr-id', `${value.blotContactId}-${value.contactAttr}`)
		node.textContent = value.attrLabel

		return node
	}

	static value(node: HTMLElement): BlotContactAttr {
		return {
			blotContactId: 	Number(node.getAttribute('blot-contact-id') ?? '-1'),
			contactAttr: node.getAttribute('blot-contact-attr') as BlotContactAttr['contactAttr'],
			blotContactAttrId: node.getAttribute('blot-contact-attr-id') ?? '',
			attrLabel: node.textContent ?? ''
		}
	}
}

export class Field extends EmbedBlot {
	static blotName = 'field'
	static tagName = 'span'
	static className = 'field'

	static create(value: BlotField) {
		const node = super.create() as HTMLElement

		node.style.color = 'blue'
		node.style.fontWeight = 'bold'
		
		node.contentEditable ='false'
		
		node.setAttribute('blot-field-type', value.fieldType)
		node.textContent = value.fieldLabel

		return node
	}

	static value(node: HTMLElement): BlotField {
		return {
			fieldType: 	node.getAttribute('blot-field-type') as BlotField['fieldType'],
			fieldLabel: node.textContent ?? ''
		}
	}
}

export class Clause extends ContainerBlot {
	static blotName = 'clause'
	static tagName = 'div'
	static className = 'clause'

	static allowedChildren = [TextBlot, InlineBlot, BlockBlot, EmbedBlot]

	static create(value: BlotClause) {
		const node = super.create() as HTMLElement

		node.style.border = '1px solid grey'

		node.setAttribute('blot-clause-label', value.clauseLabel)
		node.setAttribute('blot-clause-expresion', JSON.stringify(value.clauseExpresion))

		return node
	}

	static value(node: HTMLElement): BlotClause {
		return {
			clauseLabel: node.getAttribute('blot-clause-label') ?? '',
			clauseExpresion: JSON.parse(node.getAttribute('blot-clause-expresion') ?? '')
		}
	}
}

export class Variable extends EmbedBlot {
	static blotName = 'variable'
	static tagName = 'span'
	static className = 'variable'
	
	static create(value: BlotVariable) {
		const node = super.create() as HTMLElement

		node.style.color = 'blue'
		node.style.fontWeight = 'bold'
		
		node.contentEditable ='false'
		
		node.setAttribute('blot-variable-type', String(value.variableType))
		node.textContent = value.variableName

		return node
	}

	static value(node: HTMLElement): BlotVariable {
		return {
			variableType: node.getAttribute('blot-variable-type') as BlotVariable['variableType'],
			variableName: node.textContent ?? ''
		}
	}
}

export class ClauseUnaryOperator extends EmbedBlot {
	static blotName = 'clause-unary-operator'
	static tagName = 'span'
	static className = 'clause-unary-operator'
	
	static create(value: BlotClauseUnaryOperator) {
		const node = super.create() as HTMLElement

		node.style.color = 'blue'
		node.style.fontWeight = 'bold'
		
		node.contentEditable ='false'
		
		node.setAttribute('blot-variable-name', String(value.variableName))
		node.setAttribute('blot-variable-type', String(value.variableType))
		node.textContent = value.operatorName

		return node
	}

	static value(node: HTMLElement): BlotClauseUnaryOperator {
		return {
			variableType: node.getAttribute('blot-variable-type') as BlotClauseUnaryOperator['variableType'],
			variableName: node.getAttribute('blot-variable-name') ?? '',
			operatorName: node.textContent ?? ''
		}
	}
}

export class ClauseBinaryOperator extends EmbedBlot {
	static blotName = 'clause-binary-operator'
	static tagName = 'span'
	static className = 'clause-binary-operator'
	
	static create(value: BlotClauseBinaryOperator) {
		const node = super.create() as HTMLElement

		node.style.color = 'red'
		node.style.fontWeight = 'bold'
		
		node.contentEditable ='false'
		
		node.setAttribute('blot-variable-name1', value.variableName1)
		node.setAttribute('blot-variable-name2', value.variableName2 ?? '')
		node.setAttribute('blot-parametro1', String(value.parametro1))
		node.setAttribute('blot-variable-type', value.variableType)
		node.textContent = value.operatorName

		return node
	}

	static value(node: HTMLElement): BlotClauseBinaryOperator {
		const variableName2 = node.getAttribute('blot-variable-name2') ?? ''
		const variableType = node.getAttribute('blot-variable-type') ?? ''
		const parametro1 = node.getAttribute('blot-parametro1') ?? ''
		const parametro1Casted = variableName2 == '' ? (
			variableType == 'number' ? Number(parametro1) :
			variableType == 'boolean' ? parametro1 == 'true' :
			parametro1
		) : undefined

		return {
			variableType: variableType as BlotClauseBinaryOperator['variableType'],
			variableName1: node.getAttribute('blot-variable-name1') ?? '',
			variableName2: variableName2 != '' ? variableName2 : undefined,
			parametro1: parametro1Casted,
			operatorName: node.textContent ?? ''
		} as BlotClauseBinaryOperator
	}
}

export class ClauseOperator extends ContainerBlot {
	static blotName = 'clause-operator'
	static tagName = 'div'
	static className = 'clause-operator'

	static allowedChildren: BlotConstructor[] = [ClauseOperator, ClauseBinaryOperator, ClauseUnaryOperator]

	type: BlotClauseOperator['type']
	childrenAmount: number
	childrenName: string
	operatorType: string

	constructor(scroll: ScrollBlot, domNode: HTMLElement, value?: BlotClauseOperator) {
		super(scroll, domNode)

		this.type = value?.type ?? 'nop'

		const childrenData = childrenOperatorMap[this.type]

		this.childrenAmount = childrenData.amount
		this.childrenName = childrenData.name
		this.operatorType = childrenData.type
	}

	static create(value: BlotClauseOperator) {
		const node = super.create() as HTMLElement

		node.style.border = '1px solid black'

		node.setAttribute('blot-clause-operator-type', value.type)
		node.setAttribute('blot-clause-operator1-expresion', JSON.stringify(value.operator1))
		node.setAttribute('blot-clause-operator2-expresion', JSON.stringify(value.operator2))
		return node
	}

	//// eslint-disable-next-line @typescript-eslint/no-explicit-any
	// optimize(context: Record<string, any>) {
	// 	super.optimize(context)

	// 	while(this.children.length < this.childrenAmount) {
	// 		const child = this.scroll.create(this.childrenName)

	// 		if (child && child.domNode instanceof HTMLElement) {
	// 			if (this.operatorType != '') {
	// 				child.domNode.setAttribute('variableType', this.operatorType)
	// 			}

	// 			this.appendChild(child)
	// 		}
	// 	}

	// 	if (this.operatorType == '') {
	// 		return
	// 	}

	// 	this.children.forEach((child) => {
	// 		if ('value' in child && typeof child.value == 'function') {
	// 			const childValue = child.value()

	// 			if (childValue.variableType != this.operatorType) {
	// 				child.remove()
	// 			}
	// 		} else {
	// 			const variableType = child.domNode instanceof HTMLElement
	// 				? child.domNode.getAttribute('variableType')
	// 				: null
	// 			
	// 			if (variableType != this.operatorType) {
	// 				child.remove()
	// 			}
	// 		}
	// 	})
	// }

	static value(node: HTMLElement): BlotClauseOperator {
		return {
			type: node.getAttribute('blot-clause-operator-type') as ClauseOperator['type'],
			operator1: JSON.parse(node.getAttribute('blot-clause-operator1-expresion') ?? 'null'),
			operator2: JSON.parse(node.getAttribute('blot-clause-operator2-expresion') ?? 'null')
		}
	}
}

Quill.register(Contact)
Quill.register(ContactAttr)
Quill.register(Field)
Quill.register(Clause)
Quill.register(Variable)
Quill.register(ClauseOperator)
Quill.register(ClauseUnaryOperator)
Quill.register(ClauseBinaryOperator)
