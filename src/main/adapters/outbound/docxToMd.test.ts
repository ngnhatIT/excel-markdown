import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { docxToMarkdown, documentXmlToMarkdown } from './docxToMd'

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
const p = (text: string, style = '', num = false): string =>
  `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${num ? '<w:numPr><w:ilvl w:val="0"/></w:numPr>' : ''}</w:pPr><w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`
const cell = (...paras: string[]): string => `<w:tc>${paras.map((x) => p(x)).join('')}</w:tc>`
const row = (...cells: string[]): string => `<w:tr>${cells.join('')}</w:tr>`
const doc = (body: string): string => `<w:document ${W}><w:body>${body}</w:body></w:document>`

describe('documentXmlToMarkdown', () => {
  it('tiêu đề, danh sách, đoạn văn, thực thể XML', () => {
    const md = documentXmlToMarkdown(doc(p('画面設計書', 'Heading1') + p('概要 &amp; 目的', 'Heading2') + p('本文です') + p('項目A', 'ListParagraph', true) + p('', '') + p('項目B', '', true)))
    expect(md).toBe('# 画面設計書\n\n## 概要 & 目的\n\n本文です\n\n- 項目A\n\n- 項目B\n')
  })
  it('bảng thành bảng pipe: dòng đầu là header, | trong ô được escape, ô nhiều đoạn nối bằng khoảng trắng', () => {
    const md = documentXmlToMarkdown(doc(`<w:tbl>${row(cell('項目名'), cell('桁数'))}${row(cell('顧客名', '漢字'), cell('10', 'a|b'))}</w:tbl>`))
    expect(md).toBe('| 項目名 | 桁数 |\n| --- | --- |\n| 顧客名 漢字 | 10 a\\|b |\n')
  })
  it('bảng lồng trong ô được làm phẳng, không làm vỡ bảng ngoài', () => {
    const inner = `<w:tbl>${row(cell('x'), cell('y'))}</w:tbl>`
    const md = documentXmlToMarkdown(doc(`<w:tbl>${row(`<w:tc>${p('A')}${inner}</w:tc>`, cell('B'))}</w:tbl>`))
    expect(md).toContain('| A x / y | B |')
  })
  it('tài liệu rỗng -> chuỗi rỗng', () => {
    expect(documentXmlToMarkdown(doc(''))).toBe('')
  })
})

describe('docxToMarkdown', () => {
  it('đọc file .docx thật (zip) và từ chối file không phải docx', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'x2m-docx-'))
    const zip = new JSZip()
    zip.file('word/document.xml', doc(p('題名', 'Heading1') + p('内容')))
    const ok = join(dir, 'a.docx')
    writeFileSync(ok, await zip.generateAsync({ type: 'nodebuffer' }))
    expect(await docxToMarkdown(ok)).toBe('# 題名\n\n内容\n')
    const bad = join(dir, 'b.docx')
    writeFileSync(bad, 'not a zip')
    await expect(docxToMarkdown(bad)).rejects.toThrow('E_DOCX_INVALID')
    const nodoc = join(dir, 'c.docx')
    writeFileSync(nodoc, await new JSZip().file('x.txt', 'y').generateAsync({ type: 'nodebuffer' }))
    await expect(docxToMarkdown(nodoc)).rejects.toThrow('E_DOCX_INVALID')
  })
})
