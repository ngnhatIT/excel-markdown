/* Word (.docx) -> Markdown để so sánh 新旧 / đọc 設計書 dạng Word: tiêu đề (Heading n / 見出し n), danh sách, bảng, đoạn văn.
 * Chỉ lấy văn bản (không ảnh, không định dạng chữ, không ghi chú cuối trang). Chạy trong worker vì file đến từ nguồn không tin cậy:
 * giới hạn kích thước file và document.xml, để zip "bom" làm chết worker chứ không chết app. */
import { readFile, stat } from 'node:fs/promises'
import JSZip from 'jszip'

export const DOCX_MAX_BYTES = 30 * 1024 * 1024
export const DOCX_XML_MAX_BYTES = 60 * 1024 * 1024

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const decode = (s: string): string => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) => {
  if (e[0] !== '#') return ENTITIES[e.toLowerCase()]
  const cp = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
  return cp > 0 && cp < 0x110000 ? String.fromCodePoint(cp) : ''
})

const TOKEN = /<(\/?)w:(p|tbl|tr|tc)(?=[\s>/])[^>]*?(\/?)>|<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:(tab|br)\b[^>]*\/>|<w:pStyle\s+w:val="([^"]*)"|<w:numPr>/g

interface Para { text: string; style: string; list: boolean }
interface Tbl { rows: string[][]; row: string[]; cell: string[] }

const cellText = (s: string): string => s.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim()

function renderTable(rows: string[][]): string {
  const width = Math.max(...rows.map((r) => r.length), 1)
  const pad = (r: string[]): string => `| ${Array.from({ length: width }, (_, i) => r[i] ?? '').join(' | ')} |`
  return [pad(rows[0]), `|${' --- |'.repeat(width)}`, ...rows.slice(1).map(pad)].join('\n')
}

/** Nội dung document.xml -> Markdown (hàm thuần, test không cần file). */
export function documentXmlToMarkdown(xml: string): string {
  const blocks: string[] = []
  const tables: Tbl[] = []
  let para: Para | null = null
  TOKEN.lastIndex = 0
  for (let m = TOKEN.exec(xml); m; m = TOKEN.exec(xml)) {
    const [, close, tag, selfClose, text, brTab, style] = m
    if (text !== undefined) {
      if (para) para.text += decode(text)
    } else if (brTab) {
      if (para) para.text += brTab === 'tab' ? ' ' : '\n'
    } else if (style !== undefined) {
      if (para) para.style = style
    } else if (tag === undefined) {
      if (para) para.list = true // <w:numPr>
    } else if (tag === 'p') {
      if (!close && !selfClose) para = { text: '', style: '', list: false }
      else if (close && para) {
        const t = para.text.trim()
        const cur = tables[tables.length - 1]
        if (t) {
          const h = /^(?:heading|見出し)\s*(\d)$/i.exec(para.style.replace(/\s+/g, ' '))
          if (cur) cur.cell.push(t)
          else if (h) blocks.push(`${'#'.repeat(Math.min(6, Number(h[1])))} ${t.replace(/\s*\n\s*/g, ' ')}`)
          else if (/^title$/i.test(para.style)) blocks.push(`# ${t.replace(/\s*\n\s*/g, ' ')}`)
          else if (para.list || /list/i.test(para.style)) blocks.push(`- ${t.replace(/\s*\n\s*/g, ' ')}`)
          else blocks.push(t)
        }
        para = null
      }
    } else if (tag === 'tbl') {
      if (!close) tables.push({ rows: [], row: [], cell: [] })
      else {
        const t = tables.pop()
        if (t && t.rows.length > 0) {
          const parent = tables[tables.length - 1]
          // Bảng lồng trong ô: làm phẳng thành chữ trong ô cha (Markdown không có bảng lồng)
          if (parent) parent.cell.push(t.rows.map((r) => r.join(' / ')).join(' ; '))
          else blocks.push(renderTable(t.rows))
        }
      }
    } else if (tag === 'tr') {
      const t = tables[tables.length - 1]
      if (t && close) {
        if (t.row.length > 0) t.rows.push(t.row)
        t.row = []
      }
    } else if (tag === 'tc') {
      const t = tables[tables.length - 1]
      if (t && close) {
        t.row.push(cellText(t.cell.join(' ')))
        t.cell = []
      }
    }
  }
  return blocks.join('\n\n') + (blocks.length ? '\n' : '')
}

export async function docxToMarkdown(path: string): Promise<string> {
  if ((await stat(path)).size > DOCX_MAX_BYTES) throw new Error('E_DOCX_TOO_LARGE')
  const zip = await JSZip.loadAsync(await readFile(path)).catch(() => {
    throw new Error('E_DOCX_INVALID')
  })
  const entry = zip.file('word/document.xml')
  if (!entry) throw new Error('E_DOCX_INVALID')
  const bytes = await entry.async('uint8array')
  if (bytes.length > DOCX_XML_MAX_BYTES) throw new Error('E_DOCX_TOO_LARGE')
  return documentXmlToMarkdown(Buffer.from(bytes).toString('utf-8'))
}
