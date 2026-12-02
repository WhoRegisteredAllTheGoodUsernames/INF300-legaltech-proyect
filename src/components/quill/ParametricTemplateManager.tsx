import { useState, type RefObject } from 'react'
import type Quill from 'quill'
import type { Range } from 'quill'
import type { ClauseOccurrence, EmbedOccurrence } from '@/types/contract'
import type { WindowType } from '@/types/contractWindow'
import type {
	BlotContact,
	BlotContactAttr,
	BlotField,
	BlotVariable
} from '@/types/registry'
import {
	findClauseBlocks,
	findEmbedOccurrences,
	getUniqueFieldsInEditor
} from '@/quill/contract-utils'
import { ContactRolesPanel } from '@/components/quill/ContactRolesPanel'
import { VariablesPanel } from '@/components/quill/VariablesPanel'
import { ContactAttrPanel } from '@/components/quill/ContactAttrPanel'
import { FieldPanel } from '@/components/quill/FieldPanel'
import { ClausePanel } from '@/components/quill/ClausePanel'

export function ParametricTemplateManager({
	quillRef,
	lastRangeRef,
	contacts,
	setContacts,
	variables,
	setVariables,
	onTemplateChange
}: {
	quillRef: RefObject<Quill | null>
	lastRangeRef: RefObject<Range | null>
	contacts: BlotContact[]
	setContacts: React.Dispatch<React.SetStateAction<BlotContact[]>>
	variables: BlotVariable[]
	setVariables: React.Dispatch<React.SetStateAction<BlotVariable[]>>
	onTemplateChange: () => void
}) {
	const [windowType, setWindowType] = useState<WindowType>(null)
	const [error, setError] = useState('')
	const [selectionSeed, setSelectionSeed] = useState('')

	const [contactAttrs, setContactAttrs] = useState<EmbedOccurrence<BlotContactAttr>[]>([])
	const [fields, setFields] = useState<EmbedOccurrence<BlotField>[]>([])
	const [uniqueFields, setUniqueFields] = useState<BlotField[]>([])
	const [clauses, setClauses] = useState<ClauseOccurrence[]>([])

	function getInsertRange(): { index: number; length: number } {
		const quill = quillRef.current
		if (!quill) {
			return { index: 0, length: 0 }
		}
		const range = quill.getSelection() ?? lastRangeRef.current
		if (range) {
			return { index: range.index, length: range.length }
		}
		return { index: Math.max(0, quill.getLength() - 1), length: 0 }
	}

	function refreshSnapshots() {
		const quill = quillRef.current
		if (!quill) return
		setContactAttrs(findEmbedOccurrences<BlotContactAttr>(quill, 'contact_attr'))
		setFields(findEmbedOccurrences<BlotField>(quill, 'field'))
		setUniqueFields(getUniqueFieldsInEditor(quill))
		setClauses(findClauseBlocks(quill))
	}

	function openWindow(type: WindowType) {
		setError('')
		setWindowType(type)

		const quill = quillRef.current
		const range = quill ? quill.getSelection() ?? lastRangeRef.current : null
		const selected =
			quill && range && range.length > 0
				? quill.getText(range.index, range.length).trim()
				: ''
		setSelectionSeed(selected)
		refreshSnapshots()
	}

	return (
		<div className='contract-toolbar-wrapper'>
			<div id='contract-toolbox' className='button-row'>
				<button
					type='button'
					className={windowType === 'Contact' ? 'active-tab' : ''}
					onClick={() => openWindow('Contact')}
				>
					Personas ({contacts.length})
				</button>
				<button
					type='button'
					className={windowType === 'Variable' ? 'active-tab' : ''}
					onClick={() => openWindow('Variable')}
				>
					Variables ({variables.length})
				</button>
				<button
					type='button'
					className={windowType === 'ContactAttr' ? 'active-tab' : ''}
					onClick={() => openWindow('ContactAttr')}
				>
					Insertar dato de persona
				</button>
				<button
					type='button'
					className={windowType === 'Field' ? 'active-tab' : ''}
					onClick={() => openWindow('Field')}
				>
					Insertar campo
				</button>
				<button
					type='button'
					className={windowType === 'Clause' ? 'active-tab' : ''}
					onClick={() => openWindow('Clause')}
				>
					Cláusulas
				</button>
				{windowType && (
					<button type='button' onClick={() => setWindowType(null)}>
						Cerrar panel
					</button>
				)}
			</div>

			{error && <p className='error-text'>{error}</p>}

			{windowType && (
				<div id='contract-window' className='toolbar-panel'>
					{windowType === 'Contact' && (
						<ContactRolesPanel
							quillRef={quillRef}
							contacts={contacts}
							setContacts={setContacts}
							onTemplateChange={onTemplateChange}
							setError={setError}
						/>
					)}
					{windowType === 'Variable' && (
						<VariablesPanel
							quillRef={quillRef}
							variables={variables}
							setVariables={setVariables}
							onTemplateChange={onTemplateChange}
							setError={setError}
						/>
					)}
					{windowType === 'ContactAttr' && (
						<ContactAttrPanel
							key={`attr-${selectionSeed}`}
							quillRef={quillRef}
							contacts={contacts}
							occurrences={contactAttrs}
							initialLabel={selectionSeed}
							getInsertRange={getInsertRange}
							onRefresh={refreshSnapshots}
							onTemplateChange={onTemplateChange}
							setError={setError}
						/>
					)}
					{windowType === 'Field' && (
						<FieldPanel
							key={`field-${selectionSeed}`}
							quillRef={quillRef}
							existingFields={uniqueFields}
							occurrences={fields}
							initialLabel={selectionSeed}
							getInsertRange={getInsertRange}
							onRefresh={refreshSnapshots}
							onTemplateChange={onTemplateChange}
							setError={setError}
						/>
					)}
					{windowType === 'Clause' && (
						<ClausePanel
							quillRef={quillRef}
							variables={variables}
							clauses={clauses}
							getInsertRange={getInsertRange}
							onRefresh={refreshSnapshots}
							onTemplateChange={onTemplateChange}
							setError={setError}
						/>
					)}
				</div>
			)}
		</div>
	)
}
