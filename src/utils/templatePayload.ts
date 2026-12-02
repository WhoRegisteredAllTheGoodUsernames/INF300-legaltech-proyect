import type { Op } from 'quill-delta'
import type { TemplatePayload } from '@/types/template'

/** Parses serialized template JSON, supporting both wrapped payloads and legacy raw Deltas. */
export function parseTemplatePayload(rawDelta?: string): TemplatePayload {
	if (!rawDelta) {
		return { delta: { ops: [] }, contacts: [], variables: [] }
	}

	try {
		const parsed = JSON.parse(rawDelta) as Partial<TemplatePayload> & { ops?: Op[] }

		if (Array.isArray(parsed.ops)) {
			return {
				delta: { ops: parsed.ops },
				contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
				variables: Array.isArray(parsed.variables) ? parsed.variables : []
			}
		}

		return {
			delta: parsed.delta && Array.isArray(parsed.delta.ops) ? { ops: parsed.delta.ops } : { ops: [] },
			contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
			variables: Array.isArray(parsed.variables) ? parsed.variables : []
		}
	} catch {
		return { delta: { ops: [] }, contacts: [], variables: [] }
	}
}

/** Serializes template Delta alongside hidden contact roles and variables metadata. */
export function serializeTemplatePayload(payload: TemplatePayload): string {
	return JSON.stringify({
		delta: { ops: payload.delta.ops },
		contacts: payload.contacts,
		variables: payload.variables
	})
}
