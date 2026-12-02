import { jsPDF } from 'jspdf'
import type { Op } from 'quill-delta'
import type { PdfRunToken } from '@/types/contract'
import { splitDeltaIntoLines } from '@/utils/contractResolver'

const PAGE_MARGIN_X = 20
const PAGE_MARGIN_TOP = 20
const PAGE_MARGIN_BOTTOM = 20

function sanitizeFilename(title: string, ext: string): string {
	const slug = title
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9áéíóúüñ_-]+/gi, '-')
		.replace(/^-+|-+$/g, '')
	return `${slug || 'contrato'}.${ext}`
}

function fontStyleFromToken(token: PdfRunToken): string {
	if (token.bold && token.italic) return 'bolditalic'
	if (token.bold) return 'bold'
	if (token.italic) return 'italic'
	return 'normal'
}

function fontSizeFromHeader(header: unknown): number {
	if (header === 1) return 18
	if (header === 2) return 15
	if (header === 3) return 13
	return 11
}

function tokenizeLineOps(ops: Op[], isHeader: boolean): PdfRunToken[] {
	const tokens: PdfRunToken[] = []

	for (const op of ops) {
		if (typeof op.insert !== 'string') continue
		const attrs = op.attributes ?? {}
		const parts = op.insert.split(/(\s+)/)

		for (const part of parts) {
			if (!part) continue
			tokens.push({
				text: part,
				bold: Boolean(attrs.bold) || isHeader,
				italic: Boolean(attrs.italic),
				underline: Boolean(attrs.underline),
				strike: Boolean(attrs.strike)
			})
		}
	}

	return tokens
}

function wrapTokens(
	doc: jsPDF,
	tokens: PdfRunToken[],
	maxWidth: number
): PdfRunToken[][] {
	const lines: PdfRunToken[][] = []
	let currentLine: PdfRunToken[] = []
	let currentWidth = 0

	for (const token of tokens) {
		doc.setFont('helvetica', fontStyleFromToken(token))
		const tokenWidth = doc.getTextWidth(token.text)
		const isSpace = /^\s+$/.test(token.text)

		if (currentLine.length === 0 && isSpace) {
			continue
		}

		if (currentWidth + tokenWidth > maxWidth && currentLine.length > 0 && !isSpace) {
			lines.push(currentLine)
			currentLine = [token]
			currentWidth = tokenWidth
			continue
		}

		currentLine.push(token)
		currentWidth += tokenWidth
	}

	if (currentLine.length > 0) {
		lines.push(currentLine)
	}

	return lines.length > 0 ? lines : [[]]
}

function measureVisualLineWidth(doc: jsPDF, line: PdfRunToken[]): number {
	let width = 0
	for (const token of line) {
		doc.setFont('helvetica', fontStyleFromToken(token))
		width += doc.getTextWidth(token.text)
	}
	return width
}

/** Builds a jsPDF document from a resolved Quill Delta. */
export function buildContractPdf(ops: Op[]): jsPDF {
	const doc = new jsPDF({ unit: 'mm', format: 'a4' })
	const pageWidth = doc.internal.pageSize.getWidth()
	const pageHeight = doc.internal.pageSize.getHeight()
	const deltaLines = splitDeltaIntoLines(ops)

	let y = PAGE_MARGIN_TOP
	let orderedIndex = 0

	for (const line of deltaLines) {
		const header = line.attributes.header
		const isHeader = header === 1 || header === 2 || header === 3
		const fontSize = fontSizeFromHeader(header)
		const lineHeight = fontSize * 0.48
		const isQuote = Boolean(line.attributes.blockquote)
		const listType = line.attributes.list

		if (listType === 'ordered') {
			orderedIndex += 1
		} else {
			orderedIndex = 0
		}

		const listPrefix =
			listType === 'ordered'
				? `${orderedIndex}. `
				: listType === 'bullet'
					? '• '
					: ''

		const extraIndent = (isQuote ? 8 : 0) + (listPrefix ? 5 : 0)
		const leftX = PAGE_MARGIN_X + extraIndent
		const availWidth = pageWidth - PAGE_MARGIN_X - leftX

		doc.setFontSize(fontSize)
		const tokens = tokenizeLineOps(line.ops, isHeader)
		if (listPrefix) {
			tokens.unshift({
				text: listPrefix,
				bold: isHeader,
				italic: false,
				underline: false,
				strike: false
			})
		}

		if (tokens.length === 0) {
			y += lineHeight * 0.8
			if (y > pageHeight - PAGE_MARGIN_BOTTOM) {
				doc.addPage()
				y = PAGE_MARGIN_TOP
			}
			continue
		}

		const visualLines = wrapTokens(doc, tokens, availWidth)
		const align = line.attributes.align

		for (const vLine of visualLines) {
			if (y + lineHeight > pageHeight - PAGE_MARGIN_BOTTOM) {
				doc.addPage()
				y = PAGE_MARGIN_TOP
			}

			const lineWidth = measureVisualLineWidth(doc, vLine)
			let cursorX = leftX
			if (align === 'center') {
				cursorX = leftX + Math.max(0, (availWidth - lineWidth) / 2)
			} else if (align === 'right') {
				cursorX = leftX + Math.max(0, availWidth - lineWidth)
			}

			for (const token of vLine) {
				doc.setFont('helvetica', fontStyleFromToken(token))
				const w = doc.getTextWidth(token.text)
				doc.text(token.text, cursorX, y)

				if (token.underline) {
					doc.line(cursorX, y + 0.8, cursorX + w, y + 0.8)
				}
				if (token.strike) {
					doc.line(cursorX, y - fontSize * 0.14, cursorX + w, y - fontSize * 0.14)
				}
				cursorX += w
			}

			y += lineHeight
		}

		y += isHeader ? 3 : 2
	}

	return doc
}

/** Generates and downloads a PDF contract file in the browser. */
export function downloadContractPdf(title: string, ops: Op[]): void {
	const doc = buildContractPdf(ops)
	doc.save(sanitizeFilename(title, 'pdf'))
}
