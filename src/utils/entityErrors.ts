import type { EntityErrorCode, ParametricEntityType } from '@/types/contract'

const ENTITY_ERROR_MESSAGES: Record<
	ParametricEntityType,
	Partial<Record<EntityErrorCode, string>>
> = {
	contact: {
		EMPTY_REQUIRED: 'El rol de la persona no puede estar vacío.',
		DUPLICATE: 'Ya existe una persona con ese rol.',
		IN_USE: 'No se puede eliminar la persona porque tiene atributos insertados en el documento.'
	},
	variable: {
		EMPTY_REQUIRED: 'El nombre de la variable no puede estar vacío.',
		DUPLICATE: 'Ya existe una variable con ese nombre.',
		IN_USE: 'No se puede eliminar la variable porque está siendo usada en una cláusula.',
		TYPE_LOCKED: 'No se puede cambiar el tipo de una variable mientras se utilice en una cláusula.'
	},
	contact_attr: {
		NOT_SELECTED: 'Debes seleccionar una persona antes de insertar el atributo.'
	},
	field: {
		EMPTY_REQUIRED: 'La etiqueta del campo no puede estar vacía.',
		TYPE_MISMATCH: 'Ya existe un campo con ese nombre pero con un tipo distinto.'
	},
	clause: {
		EMPTY_REQUIRED: 'La etiqueta de la cláusula es obligatoria.'
	}
}

/** Resolves a localized Spanish error message for a parametric entity and error code. */
export function getEntityError(
	entity: ParametricEntityType,
	code: EntityErrorCode,
	detail?: string
): string {
	const base =
		ENTITY_ERROR_MESSAGES[entity]?.[code] ?? 'Ocurrió un error al procesar la entidad.'
	return detail ? `${base} (${detail})` : base
}
