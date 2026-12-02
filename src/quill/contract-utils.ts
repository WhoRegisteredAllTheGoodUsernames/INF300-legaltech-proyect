import Quill from 'quill'
import Delta from 'quill-delta'
import type { RefObject } from 'react'
import type { WindowAction } from '@/types/contractWindow'
import { nameMap } from '@/types/registry'

export function findAllBlots(quill: Quill, blotName: string) {
	const blots: {[index: number]: unknown} = {}
	const delta = quill.getContents()

	for (const index in delta.ops) {
		const op = delta.ops[index]
		if (typeof op.insert === 'object' && op.insert != null && blotName in op.insert){
			blots[Number(index)] = op
		}
	}

	return blots
}

export function findBlotByKey<BlotType extends object, Key extends keyof BlotType>(
	blots: {[index: number]: BlotType},
	key: Key,
	value: BlotType[Key]
) {
	const index = Object.keys(blots).find((index) => blots[Number(index)][key] == value)

	return index != undefined ? Number(index) : undefined
}

export function handleCRUD<BlotType extends object, IdKey extends keyof BlotType, UniqueKey extends keyof BlotType>(
	blotName: string,
	blots: {[index: number]: BlotType},
	setBlots: React.Dispatch<React.SetStateAction<{[index: number]: BlotType}>>,
	blotsInserted: number | undefined,
	setBlotsInserted: (blotsInserted: number) => void | undefined,
	tempBlot: BlotType | undefined,
	setTempBlot: (tempBlot: BlotType) => void,
	blotId: IdKey,
	blotUnique: UniqueKey,
	embed: boolean,
	quillRef: RefObject<Quill | null>,
	action: WindowAction,
	setError: (error: string) => void
) {
	const quill = quillRef.current
	if (!quill) {
		return
	}

	switch (action) {
		case 'list': {
			setBlots(findAllBlots(quill, blotName) as typeof blots)

			if (blotsInserted) {
				const maxInserted = Math.max(...Object.values(blots).map((blot) => {return blot[blotId] as number}))
				if (maxInserted > blotsInserted) {
					setBlotsInserted(maxInserted)
				}
			}
		}
		break
		case 'edit-save': {
			if (!tempBlot) {
				return
			}
			
			const index = findBlotByKey(blots, blotId, tempBlot[blotId])
			
			if (!index) {
				setError('No se encontró ' + nameMap[blotName as keyof typeof nameMap])
				return
			}

			quill.updateContents(new Delta()
								 .retain(index)
								 .delete(1)
								 .insert({ blotName: tempBlot }))
			setBlots(findAllBlots(quill, blotName) as typeof blots)
		}
		break
		case 'create-save': {
			if (!tempBlot) {
				return
			}

			const index = findBlotByKey(blots, blotUnique, tempBlot[blotUnique])

			if (index) {
				setError(nameMap[blotName as keyof typeof nameMap] + ' ya existe')
				return
			}

			if (blotsInserted) {
				setBlotsInserted(blotsInserted + 1)
				setTempBlot({...tempBlot, blotId: blotsInserted})
			}

			if (embed) {
				quill.insertEmbed(0, blotName, tempBlot, 'user')
			} else {
				const range = quill.getSelection()

				if (!range) {
					setError('El cursor debe estar en el editor')
					return
				}

				quill.updateContents(new Delta()
									 .retain(range.index)
									 .delete(range.length)
									 .insert({ blotName: tempBlot }))

			}

			setBlots(findAllBlots(quill, blotName) as typeof blots)
		}
		break
		case 'delete': {
			if (!tempBlot) {
				return
			}

			const index = findBlotByKey(blots, blotId, tempBlot[blotId])

			if (!index) {
				setError('No se encontró ' + nameMap[blotName as keyof typeof nameMap])
				return
			}

			quill.updateContents(new Delta()
								 .retain(index)
								 .delete(1))
			setBlots(findAllBlots(quill, blotName) as typeof blots)
		}
		break;
	}
}
