import Quill from 'quill'
import Delta, { Op } from 'quill-delta'
import type {
	ClauseOccurrence,
	EmbedOccurrence,
	EntityCrudResult,
	LineClauseRange,
	RemoveEntityOptions,
	UpsertEntityOptions
} from '@/types/contract'
import type {
	BlotClause,
	BlotClauseOperator,
	BlotContactAttr,
	BlotField
} from '@/types/registry'

/** Generic CRUD helper for creating or updating metadata entities with custom validation hooks. */
export function upsertEntity<T>(
	items: T[],
	nextItem: T,
	options: UpsertEntityOptions<T>
): EntityCrudResult<T> {
	if (options.isEditing) {
		const existing = items.find(options.matchItem)
		if (!existing) {
			return { items }
		}

		const customErr = options.validate?.()
		if (customErr) {
			return { items, error: customErr }
		}

		const duplicate = items.some(
			(item) => !options.matchItem(item) && options.isDuplicate(item)
		)
		if (duplicate) {
			return { items, error: options.duplicateMessage }
		}

		options.onBeforeUpdate?.(existing)
		return {
			items: items.map((item) => (options.matchItem(item) ? nextItem : item))
		}
	}

	const customErr = options.validate?.()
	if (customErr) {
		return { items, error: customErr }
	}

	if (items.some(options.isDuplicate)) {
		return { items, error: options.duplicateMessage }
	}

	return { items: [...items, nextItem] }
}

/** Generic CRUD helper for removing a metadata entity after checking dependencies. */
export function removeEntity<T>(
	items: T[],
	target: T,
	options: RemoveEntityOptions<T>
): EntityCrudResult<T> {
	const dependencyErr = options.checkDependency?.(target)
	if (dependencyErr) {
		return { items, error: dependencyErr }
	}
	return {
		items: items.filter((item) => !options.matchItem(item))
	}
}

/** Finds all embed blots of a given blotName along with their exact character offsets. */
export function findEmbedOccurrences<T>(
	quill: Quill,
	blotName: string
): EmbedOccurrence<T>[] {
	const occurrences: EmbedOccurrence<T>[] = []
	const delta = quill.getContents()
	let offset = 0

	for (const op of delta.ops) {
		if (
			typeof op.insert === 'object' &&
			op.insert !== null &&
			blotName in op.insert
		) {
			occurrences.push({
				index: offset,
				value: (op.insert as Record<string, T>)[blotName]
			})
		}
		offset += Op.length(op)
	}

	return occurrences
}

function extractLineClauseRanges(ops: Op[]): LineClauseRange[] {
	const ranges: LineClauseRange[] = []
	let pos = 0
	let lineStart = 0

	for (const op of ops) {
		if (typeof op.insert !== 'string') {
			pos += Op.length(op)
			continue
		}

		const parts = op.insert.split('\n')
		for (let i = 0; i < parts.length; i++) {
			pos += parts[i].length
			if (i === parts.length - 1) {
				continue
			}

			ranges.push({
				index: lineStart,
				length: pos - lineStart + 1,
				clause: op.attributes?.clause as BlotClause | undefined
			})
			pos += 1
			lineStart = pos
		}
	}

	return ranges
}

function isAdjacentSameClause(
	prev: ClauseOccurrence,
	nextStart: number,
	nextClause: BlotClause
): boolean {
	if (prev.index + prev.length !== nextStart) {
		return false
	}
	if (prev.value.clauseLabel !== nextClause.clauseLabel) {
		return false
	}
	return (
		JSON.stringify(prev.value.clauseExpresion) ===
		JSON.stringify(nextClause.clauseExpresion)
	)
}

/** Finds all clause blocks, grouping contiguous lines that share the same clause definition. */
export function findClauseBlocks(quill: Quill): ClauseOccurrence[] {
	const ranges = extractLineClauseRanges(quill.getContents().ops)
	const blocks: ClauseOccurrence[] = []

	for (const range of ranges) {
		if (!range.clause) {
			continue
		}

		const prev = blocks[blocks.length - 1]
		if (prev && isAdjacentSameClause(prev, range.index, range.clause)) {
			prev.length += range.length
			continue
		}

		blocks.push({
			index: range.index,
			length: range.length,
			value: range.clause
		})
	}

	return blocks
}

/** Checks whether any ContactAttr embed in the editor references the given contact ID. */
export function isContactUsedInEditor(quill: Quill, blotContactId: number): boolean {
	const attrs = findEmbedOccurrences<BlotContactAttr>(quill, 'contact_attr')
	return attrs.some((item) => item.value.blotContactId === blotContactId)
}

function expressionUsesVariable(expr: BlotClauseOperator, variableName: string): boolean {
	if (!expr || expr.type === 'nop') {
		return false
	}
	if (expr.type === 'negar') {
		return expr.operator1.variableName === variableName
	}
	return (
		expr.operator1.variableName1 === variableName ||
		expr.operator1.variableName2 === variableName
	)
}

/** Checks whether any Clause block in the editor references the given variable name. */
export function isVariableUsedInClauses(quill: Quill, variableName: string): boolean {
	const clauses = findClauseBlocks(quill)
	return clauses.some((clause) =>
		expressionUsesVariable(clause.value.clauseExpresion, variableName)
	)
}

function replaceVariableNameInExpr(
	expr: BlotClauseOperator,
	oldName: string,
	newName: string
): { updated: BlotClauseOperator; changed: boolean } {
	if (!expr || expr.type === 'nop') {
		return { updated: expr, changed: false }
	}
	if (expr.type === 'negar') {
		if (expr.operator1.variableName !== oldName) {
			return { updated: expr, changed: false }
		}
		return {
			changed: true,
			updated: {
				...expr,
				operator1: { ...expr.operator1, variableName: newName }
			}
		}
	}

	let changed = false
	const op1 = { ...expr.operator1 }
	if (op1.variableName1 === oldName) {
		op1.variableName1 = newName
		changed = true
	}
	if (op1.variableName2 === oldName) {
		op1.variableName2 = newName
		changed = true
	}
	return changed
		? { changed: true, updated: { ...expr, operator1: op1 } as BlotClauseOperator }
		: { changed: false, updated: expr }
}

/** Updates variable references inside all Clause blocks when a variable is renamed. */
export function renameVariableInClauses(
	quill: Quill,
	oldName: string,
	newName: string
): void {
	if (oldName === newName) {
		return
	}
	const clauses = findClauseBlocks(quill)
	for (const clause of clauses) {
		const { updated, changed } = replaceVariableNameInExpr(
			clause.value.clauseExpresion,
			oldName,
			newName
		)
		if (changed) {
			quill.formatLine(
				clause.index,
				clause.length,
				'clause',
				{ ...clause.value, clauseExpresion: updated },
				'user'
			)
		}
	}
}

/** Returns unique Fields currently inserted in the editor. */
export function getUniqueFieldsInEditor(quill: Quill): BlotField[] {
	const occurrences = findEmbedOccurrences<BlotField>(quill, 'field')
	const byLabel = new Map<string, BlotField>()
	for (const item of occurrences) {
		if (!byLabel.has(item.value.fieldLabel)) {
			byLabel.set(item.value.fieldLabel, item.value)
		}
	}
	return Array.from(byLabel.values())
}

/** Deletes a single embed blot at a character offset. */
export function deleteEmbedAt(quill: Quill, index: number): void {
	quill.updateContents(new Delta().retain(index).delete(1), 'user')
}
