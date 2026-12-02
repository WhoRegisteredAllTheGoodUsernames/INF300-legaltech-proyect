import Quill from 'quill'
import Block from 'quill/blots/block'
import Container from 'quill/blots/container'
import { EmbedBlot } from 'parchment'
import {
	contactAttrMap,
	DEFAULT_CLAUSE_EXPRESION,
	typeMap,
	type BlotClause,
	type BlotClauseOperator,
	type BlotContact,
	type BlotContactAttr,
	type BlotField,
	type BlotVariable
} from '@/types/registry'

export class Contact extends EmbedBlot {
	static blotName = 'contact'
	static tagName = 'span'
	static className = 'contact'

	static create(value: BlotContact) {
		const node = super.create() as HTMLElement
		node.contentEditable = 'false'
		node.setAttribute('blot-contact-id', String(value.blotContactId))
		node.textContent = value.contactRole
		return node
	}

	static value(node: HTMLElement): BlotContact {
		return {
			blotContactId: Number(node.getAttribute('blot-contact-id') ?? '-1'),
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
		node.contentEditable = 'false'
		node.setAttribute('blot-contact-id', String(value.blotContactId))
		node.setAttribute('blot-contact-attr', value.contactAttr)
		node.setAttribute('blot-contact-attr-id', `${value.blotContactId}-${value.contactAttr}`)
		node.setAttribute('title', `Atributo de persona: ${contactAttrMap[value.contactAttr] ?? value.contactAttr}`)
		node.textContent = value.attrLabel
		return node
	}

	static value(node: HTMLElement): BlotContactAttr {
		return {
			blotContactId: Number(node.getAttribute('blot-contact-id') ?? '-1'),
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
		node.contentEditable = 'false'
		node.setAttribute('blot-field-type', value.fieldType)
		node.setAttribute('title', `Campo (${typeMap[value.fieldType] ?? value.fieldType})`)
		node.textContent = value.fieldLabel
		return node
	}

	static value(node: HTMLElement): BlotField {
		return {
			fieldType: node.getAttribute('blot-field-type') as BlotField['fieldType'],
			fieldLabel: node.textContent ?? ''
		}
	}
}

export class Variable extends EmbedBlot {
	static blotName = 'variable'
	static tagName = 'span'
	static className = 'variable'

	static create(value: BlotVariable) {
		const node = super.create() as HTMLElement
		node.contentEditable = 'false'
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

export class ClauseContainer extends Container {
	static blotName = 'clause-container'
	static tagName = 'div'
	static className = 'clause-container'

	checkMerge(): boolean {
		if (!super.checkMerge()) {
			return false
		}
		const first = this.children.head
		const nextContainer = this.next
		if (!(nextContainer instanceof ClauseContainer)) {
			return false
		}
		const nextFirst = nextContainer.children.head
		if (!(first instanceof Clause) || !(nextFirst instanceof Clause)) {
			return false
		}
		return (
			first.domNode.getAttribute('blot-clause-label') ===
				nextFirst.domNode.getAttribute('blot-clause-label') &&
			first.domNode.getAttribute('blot-clause-expresion') ===
				nextFirst.domNode.getAttribute('blot-clause-expresion')
		)
	}
}

export class Clause extends Block {
	static blotName = 'clause'
	static tagName = 'p'
	static className = 'clause'
	static requiredContainer = ClauseContainer

	static register() {
		Quill.register(ClauseContainer)
	}

	static create(value: BlotClause) {
		const node = super.create() as HTMLElement
		node.setAttribute('blot-clause-label', value?.clauseLabel ?? '')
		node.setAttribute(
			'blot-clause-expresion',
			JSON.stringify(value?.clauseExpresion ?? DEFAULT_CLAUSE_EXPRESION)
		)
		return node
	}

	static formats(node: HTMLElement): BlotClause | undefined {
		const label = node.getAttribute('blot-clause-label')
		const rawExpr = node.getAttribute('blot-clause-expresion')
		if (label === null || rawExpr === null) {
			return undefined
		}
		try {
			return {
				clauseLabel: label,
				clauseExpresion: JSON.parse(rawExpr) as BlotClauseOperator
			}
		} catch {
			return undefined
		}
	}

	format(name: string, value: unknown) {
		if (name === Clause.blotName && value && typeof value === 'object') {
			const clause = value as BlotClause
			this.domNode.setAttribute('blot-clause-label', clause.clauseLabel)
			this.domNode.setAttribute(
				'blot-clause-expresion',
				JSON.stringify(clause.clauseExpresion)
			)
		} else {
			super.format(name, value)
		}
	}
}

ClauseContainer.allowedChildren = [Clause]

Quill.register(ContactAttr)
Quill.register(Field)
Quill.register(ClauseContainer)
Quill.register(Clause)
Quill.register(Contact)
Quill.register(Variable)
