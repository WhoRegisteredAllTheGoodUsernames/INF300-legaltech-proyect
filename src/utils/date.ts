const DATE_INPUT_RE = /^\d{4}-\d{2}-\d{2}$/

/** Converts a Date instance into a local YYYY-MM-DD string for HTML date inputs. */
export function toDateInputValue(date: Date): string {
	if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
		return ''
	}
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	return `${year}-${month}-${day}`
}

/** Parses a local YYYY-MM-DD string into a Date at local midnight. */
export function fromDateInputValue(value: string): Date {
	if (!DATE_INPUT_RE.test(value)) {
		return new Date(NaN)
	}
	const [year, month, day] = value.split('-').map(Number)
	return new Date(year, month - 1, day)
}

/** Checks whether a string is a valid YYYY-MM-DD calendar date. */
export function isValidDateInput(value: string): boolean {
	if (!DATE_INPUT_RE.test(value)) {
		return false
	}
	const [year, month, day] = value.split('-').map(Number)
	const parsed = new Date(year, month - 1, day)
	return (
		parsed.getFullYear() === year &&
		parsed.getMonth() === month - 1 &&
		parsed.getDate() === day
	)
}

/** Formats a Date or YYYY-MM-DD string in Chilean convention (DD/MM/YYYY). */
export function formatDateCL(value: Date | string): string {
	if (typeof value === 'string') {
		if (DATE_INPUT_RE.test(value)) {
			const [year, month, day] = value.split('-')
			return `${day}/${month}/${year}`
		}
		const parsed = new Date(value)
		return formatDateCL(parsed)
	}

	if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
		return ''
	}

	const day = String(value.getDate()).padStart(2, '0')
	const month = String(value.getMonth() + 1).padStart(2, '0')
	const year = value.getFullYear()
	return `${day}/${month}/${year}`
}
