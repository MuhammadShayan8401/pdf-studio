// Turn an AI answer (Markdown) into a Word file
export async function toDocx(markdown) {
  const { Document, Packer, Paragraph, TextRun } = await import('docx')
  const children = markdown.split('\n').map(line => {
    const [, hashes, bullet, rest] = line.match(/^(?:(#{1,3})\s+|(\s*[-*]\s+))?(.*)$/)
    const rtl = /[\u0590-\u08ff]/.test(rest)
    return new Paragraph({
      heading: hashes ? `Heading${hashes.length}` : undefined, bullet: bullet ? { level: 0 } : undefined, bidirectional: rtl,
      children: rest.split('**').map((text, i) => new TextRun({ text, bold: i % 2 === 1, rightToLeft: rtl }))
    })
  })
  return new Uint8Array(await (await Packer.toBlob(new Document({ sections: [{ children }] }))).arrayBuffer())
}
