import {
	AlignmentType,
	Document,
	HeadingLevel,
	LevelFormat,
	Packer,
	Paragraph,
	TextRun
} from 'docx'
import type { Op } from 'quill-delta'
import { splitDeltaIntoLines } from '@/utils/contractResolver'

function sanitizeFilename(title: string, ext: string): string {
	const slug = title
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9áéíóúüñ_-]+/gi, '-')
		.replace(/^-+|-+$/g, '')
	return `${slug || 'contrato'}.${ext}`
}

function mapHeading(header: unknown) {
	if (header === 1) return HeadingLevel.HEADING_1
	if (header === 2) return HeadingLevel.HEADING_2
	if (header === 3) return HeadingLevel.HEADING_3
	return undefined
}

function mapAlignment(align: unknown) {
	if (align === 'center') return AlignmentType.CENTER
	if (align === 'right') return AlignmentType.RIGHT
	if (align === 'justify') return AlignmentType.JUSTIFIED
	return AlignmentType.LEFT
}

function buildParagraphRuns(ops: Op[]): TextRun[] {
	const runs: TextRun[] = []

	for (const op of ops) {
		if (typeof op.insert !== 'string') continue
		const attrs = op.attributes ?? {}
		runs.push(
			new TextRun({
				text: op.insert,
				bold: Boolean(attrs.bold),
				italics: Boolean(attrs.italic),
				underline: attrs.underline ? {} : undefined,
				strike: Boolean(attrs.strike)
			})
		)
	}

	return runs.length > 0 ? runs : [new TextRun('')]
}

/** Builds a docx Document from a resolved Quill Delta. */
export function buildContractDocx(ops: Op[]): Document {
	const deltaLines = splitDeltaIntoLines(ops)

	const paragraphs = deltaLines.map((line) => {
		const listType = line.attributes.list
		return new Paragraph({
			children: buildParagraphRuns(line.ops),
			heading: mapHeading(line.attributes.header),
			alignment: mapAlignment(line.attributes.align),
			indent: line.attributes.blockquote ? { left: 720 } : undefined,
			bullet: listType === 'bullet' ? { level: 0 } : undefined,
			numbering:
				listType === 'ordered'
					? { reference: 'contract-ordered-list', level: 0 }
					: undefined,
			spacing: { after: 120 }
		})
	})

	return new Document({
		numbering: {
			config: [
				{
					reference: 'contract-ordered-list',
					levels: [
						{
							level: 0,
							format: LevelFormat.DECIMAL,
							text: '%1.',
							alignment: AlignmentType.START
						}
					]
				}
			]
		},
		sections: [
			{
				children: paragraphs
			}
		]
	})
}

/** Generates and downloads a Word (.docx) contract file in the browser. */
export async function downloadContractDocx(title: string, ops: Op[]): Promise<void> {
	const doc = buildContractDocx(ops)
	const blob = await Packer.toBlob(doc)
	const url = URL.createObjectURL(blob)

	const link = document.createElement('a')
	link.href = url
	link.download = sanitizeFilename(title, 'docx')
	document.body.appendChild(link)
	link.click()
	document.body.removeChild(link)
	URL.revokeObjectURL(url)
}
