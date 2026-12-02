import type { Op } from 'quill-delta'
import type { Contact } from '@/types/directory'
import type {
	BlotClause,
	BlotContact,
	BlotContactAttr,
	BlotField,
	BlotVariable
} from '@/types/registry'

export type ContactAssignments = Record<number, Contact | undefined>

export type ParamValue = string | number | boolean | undefined

export type ParamValues = Record<string, ParamValue>

export type ExtractedTemplateParams = {
	contacts: BlotContact[]
	variables: BlotVariable[]
	fields: BlotField[]
	contactAttrs: BlotContactAttr[]
	clauses: BlotClause[]
}

export type DeltaLine = {
	ops: Op[]
	attributes: Record<string, unknown>
}

export type EmbedOccurrence<T> = {
	index: number
	value: T
}

export type ClauseOccurrence = {
	index: number
	length: number
	value: BlotClause
}

export type LineClauseRange = {
	index: number
	length: number
	clause?: BlotClause
}

export type PdfRunToken = {
	text: string
	bold: boolean
	italic: boolean
	underline: boolean
	strike: boolean
}

export type ParametricEntityType =
	| 'contact'
	| 'variable'
	| 'contact_attr'
	| 'field'
	| 'clause'

export type EntityErrorCode =
	| 'EMPTY_REQUIRED'
	| 'DUPLICATE'
	| 'IN_USE'
	| 'TYPE_LOCKED'
	| 'NOT_SELECTED'
	| 'TYPE_MISMATCH'

export type EntityCrudResult<T> = {
	items: T[]
	error?: string
}

export type UpsertEntityOptions<T> = {
	isEditing: boolean
	matchItem: (existing: T) => boolean
	isDuplicate: (existing: T) => boolean
	duplicateMessage: string
	validate?: () => string | null
	onBeforeUpdate?: (existing: T) => void
}

export type RemoveEntityOptions<T> = {
	matchItem: (existing: T) => boolean
	checkDependency?: (target: T) => string | null
}
