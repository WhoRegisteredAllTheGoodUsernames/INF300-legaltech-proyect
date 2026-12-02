import type { Op } from 'quill-delta'
import type { BlotContact, BlotVariable } from '@/types/registry'

export type Template = {
	id: number,
	name: string,
	description: string,
	created: Date,
	last_edited: Date,
	delta: string
}

export type TemplatePayload = {
	delta: { ops: Op[] },
	contacts: BlotContact[],
	variables: BlotVariable[]
}
