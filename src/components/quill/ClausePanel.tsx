import { useState } from 'react'
import type Quill from 'quill'
import Delta from 'quill-delta'
import type { ClauseOccurrence } from '@/types/contract'
import {
	DEFAULT_CLAUSE_EXPRESION,
	type BlotClause,
	type BlotClauseOperator,
	type BlotVariable
} from '@/types/registry'
import { ExpresionBuilder } from '@/components/quill/ExpresionBuilder'
import { getEntityError } from '@/utils/entityErrors'
import {
	describeClauseExpresion,
	validateClauseExpresion
} from '@/utils/expression'

export function ClausePanel({
	quillRef,
	variables,
	clauses,
	getInsertRange,
	onRefresh,
	onTemplateChange,
	setError
}: {
	quillRef: React.RefObject<Quill | null>
	variables: BlotVariable[]
	clauses: ClauseOccurrence[]
	getInsertRange: () => { index: number; length: number }
	onRefresh: () => void
	onTemplateChange: () => void
	setError: (msg: string) => void
}) {
	const [editingClause, setEditingClause] = useState<ClauseOccurrence | null>(null)
	const [formOpen, setFormOpen] = useState(false)
	const [labelInput, setLabelInput] = useState('')
	const [expresion, setExpresion] = useState<BlotClauseOperator>(DEFAULT_CLAUSE_EXPRESION)

	function openNew() {
		setError('')
		setEditingClause(null)
		setLabelInput('')
		setExpresion(DEFAULT_CLAUSE_EXPRESION)
		setFormOpen(true)
	}

	function openEdit(clause: ClauseOccurrence) {
		setError('')
		setEditingClause(clause)
		setLabelInput(clause.value.clauseLabel)
		setExpresion(clause.value.clauseExpresion)
		setFormOpen(true)
	}

	function handleSave(e: React.FormEvent) {
		e.preventDefault()
		setError('')
		const quill = quillRef.current
		if (!quill) return

		const label = labelInput.trim()
		if (!label) {
			setError(getEntityError('clause', 'EMPTY_REQUIRED'))
			return
		}

		const exprError = validateClauseExpresion(expresion, variables)
		if (exprError) {
			setError(exprError)
			return
		}

		const clauseValue: BlotClause = {
			clauseLabel: label,
			clauseExpresion: expresion
		}

		if (editingClause) {
			quill.formatLine(
				editingClause.index,
				editingClause.length,
				'clause',
				clauseValue,
				'user'
			)
		} else {
			const { index, length } = getInsertRange()
			if (length > 0) {
				quill.formatLine(index, length, 'clause', clauseValue, 'user')
			} else {
				const placeholder = 'Texto de la cláusula\n'
				quill.updateContents(
					new Delta().retain(index).insert(placeholder, { clause: clauseValue }),
					'user'
				)
				quill.setSelection(index, placeholder.length - 1, 'silent')
			}
		}

		setFormOpen(false)
		setEditingClause(null)
		onRefresh()
		onTemplateChange()
	}

	function handleRemove(clause: ClauseOccurrence) {
		const quill = quillRef.current
		if (!quill) return
		quill.formatLine(clause.index, clause.length, 'clause', false, 'user')
		onRefresh()
		onTemplateChange()
	}

	return (
		<div>
			<h3>Cláusulas condicionales</h3>
			{!formOpen ? (
				<>
					<p className='hint-text'>
						Selecciona texto en el editor antes de crear una cláusula, o créala en la posición del cursor.
					</p>
					<button type='button' onClick={openNew}>
						Nueva cláusula
					</button>
					{clauses.length > 0 && (
						<ul className='compact-list'>
							{clauses.map((clause, idx) => (
								<li key={`${clause.index}-${idx}`}>
									<span>
										<strong>{clause.value.clauseLabel}</strong>:{' '}
										{describeClauseExpresion(clause.value.clauseExpresion)}
									</span>
									<div className='button-row'>
										<button type='button' onClick={() => openEdit(clause)}>
											Editar condición
										</button>
										<button type='button' onClick={() => handleRemove(clause)}>
											Quitar cláusula
										</button>
									</div>
								</li>
							))}
						</ul>
					)}
				</>
			) : (
				<form onSubmit={handleSave} className='stacked-form'>
					<label>
						Nombre / etiqueta de la cláusula
						<input
							type='text'
							placeholder='Ej: Cláusula de garantía'
							value={labelInput}
							onChange={(e) => setLabelInput(e.target.value)}
							required
						/>
					</label>

					<ExpresionBuilder
						variables={variables}
						expresion={expresion}
						setExpresion={setExpresion}
					/>

					<div className='button-row'>
						<button type='submit'>
							{editingClause ? 'Actualizar cláusula' : 'Insertar cláusula'}
						</button>
						<button
							type='button'
							onClick={() => {
								setFormOpen(false)
								setEditingClause(null)
							}}
						>
							Cancelar
						</button>
					</div>
				</form>
			)}
		</div>
	)
}
