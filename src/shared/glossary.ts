/* 用語集 của dự án: file `用語集.md` / `glossary.md` (bảng Markdown cột 日本語 | Tiếng Việt | English | 備考).
 * Dùng cho dịch nhanh (giữ đúng thuật ngữ), RAG (bung từ khóa Việt/Anh -> Nhật) và gợi ý tạo file từ Bản đồ thiết kế.
 * Thuần, dùng chung main + renderer. File là dữ liệu không tin cậy: mọi thứ đều có giới hạn. */
import { isDelimRow } from './mdLines'
import { splitTableRow } from './specDiff'
import type { SpecIndex } from './specIndex'
import { foldText } from './textFold'
import { detectTextLang, type TranslateLang } from './translate'

export interface GlossaryEntry {
  /** Thuật ngữ gốc (cột 日本語 / Term / Thuật ngữ): tên trường giữ `ja` cho tương thích, nội dung có thể là ngôn ngữ bất kỳ */
  ja: string
  vi: string
  en: string
  note: string
  /** Cột ngôn ngữ khác của dự án (`한국어`, `中文`, `Français`...): tiêu đề cột -> bản dịch */
  extra?: Record<string, string>
}

/** Mọi cách viết của một mục (gốc, vi, en, các cột khác), bỏ ô trống. */
export const entryForms = (e: GlossaryEntry): string[] => [e.ja, e.vi, e.en, ...Object.values(e.extra ?? {})].map((t) => t.trim()).filter(Boolean)


/** Tên file 用語集 (không phân biệt hoa thường), tìm ở gốc thư mục rồi tới thư mục con sâu tối đa 2 cấp */
export const GLOSSARY_FILES = ['用語集.md', 'glossary.md', 'terms.md', 'thuật ngữ.md'].map((f) => f.normalize('NFKC'))
export const GLOSSARY_MAX = 2000
/** Thuật ngữ dài hơn bị cắt (ô bảng bất thường không phình prompt) */
const TERM_MAX = 80

/** File 用語集 trong danh sách đường dẫn tương đối (`/`): nông nhất, rồi theo thứ tự danh sách. */
export function findGlossaryRel(rels: string[]): string | undefined {
  let best: string | undefined
  let bestDepth = 3
  for (const rel of rels) {
    const parts = rel.split('/')
    const depth = parts.length - 1
    const name = parts[parts.length - 1].normalize('NFKC').toLowerCase()
    if (depth < bestDepth && GLOSSARY_FILES.includes(name)) {
      best = rel
      bestDepth = depth
    }
  }
  return best
}

const ORDINAL = new Set(['no', 'no.', '№', '#', 'stt', '項番', 'seq'])
const key = (s: string): string => s.normalize('NFKC').toLowerCase().replace(/[\s*_`]/g, '')
type Col = 'ja' | 'vi' | 'en' | 'note'
const HEADER: Record<Col, string[]> = {
  ja: ['日本語', 'japanese', 'ja', '用語', 'term', 'thuậtngữ'],
  vi: ['ベトナム語', 'tiếngviệt', 'vietnamese', 'vi'],
  en: ['英語', 'english', 'en'],
  note: ['備考', 'note', 'notes', 'ghichú'],
}
/** Bỏ escape Markdown của converter (`\_`, `\|`), `**`, `` ` ``, xuống dòng; một dòng, tối đa TERM_MAX ký tự. */
const cell = (s: string | undefined): string =>
  (s ?? '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\\([\\`*_{}[\]()#+\-.!<>~&|])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, TERM_MAX)

/** Mọi bảng có cột thuật ngữ gốc (日本語 / Term / Thuật ngữ) + ít nhất một cột dịch (Tiếng Việt, English hoặc cột ngôn ngữ bất kỳ)
 * -> mục; hàng thiếu thuật ngữ gốc hoặc không có bản dịch nào bị bỏ. Cột số thứ tự (No / STT / #) không tính là ngôn ngữ. */
export function parseGlossary(md: string): GlossaryEntry[] {
  const out: GlossaryEntry[] = []
  const lines = md.split(/\r?\n/)
  for (let i = 0; i + 1 < lines.length && out.length < GLOSSARY_MAX; i++) {
    if (!lines[i].trimStart().startsWith('|') || !isDelimRow(lines[i + 1])) continue
    const head = splitTableRow(lines[i]).map(key)
    const col = (k: Col): number => head.findIndex((h) => HEADER[k].includes(h))
    const idx = { ja: col('ja'), vi: col('vi'), en: col('en'), note: col('note') }
    const known = new Set(Object.values(idx))
    const rawHead = splitTableRow(lines[i]).map((h) => cell(h))
    const others = head.flatMap((h, k) => (!known.has(k) && h && !ORDINAL.has(h) ? [k] : []))
    if (idx.ja < 0 || (idx.vi < 0 && idx.en < 0 && others.length === 0)) continue
    for (i += 2; i < lines.length && lines[i].trimStart().startsWith('|') && out.length < GLOSSARY_MAX; i++) {
      const cells = splitTableRow(lines[i])
      const e: GlossaryEntry = { ja: cell(cells[idx.ja]), vi: idx.vi < 0 ? '' : cell(cells[idx.vi]), en: idx.en < 0 ? '' : cell(cells[idx.en]), note: idx.note < 0 ? '' : cell(cells[idx.note]) }
      const extra = Object.fromEntries(others.map((k) => [rawHead[k], cell(cells[k])]).filter(([, v]) => v))
      if (Object.keys(extra).length > 0) e.extra = extra
      if (e.ja && (e.vi || e.en || e.extra)) out.push(e)
    }
  }
  return out
}

/** Ngôn ngữ theo chữ của tài liệu; không có chữ thì tiếng Anh */
const langOf = (sample: string): TranslateLang => (sample.trim() ? detectTextLang(sample.slice(0, 4000)) : 'en')
const fold = (s: string): string => foldText(s.normalize('NFKC'))
const ASCII_WORD = /^[a-z0-9 _.-]+$/

/** Mục có thuật ngữ ja / vi / en xuất hiện trong `text` (không phân biệt hoa thường, toàn/bán角, hiragana/katakana).
 * Thuật ngữ ASCII phải đứng nguyên từ (`order` không khớp `ordering`); ký tự đơn bỏ qua. */
export function termsIn(text: string, entries: readonly GlossaryEntry[], max = 40): GlossaryEntry[] {
  const hay = fold(text)
  const out: GlossaryEntry[] = []
  for (const e of entries) {
    if (out.length >= max) break
    const hit = entryForms(e).some((t) => {
      const n = fold(t).trim()
      if (n.length < 2) return false
      if (!ASCII_WORD.test(n)) return hay.includes(n)
      let at = hay.indexOf(n)
      while (at >= 0) {
        if (!/[a-z0-9_]/.test(hay[at - 1] ?? '') && !/[a-z0-9_]/.test(hay[at + n.length] ?? '')) return true
        at = hay.indexOf(n, at + 1)
      }
      return false
    })
    if (hit) out.push(e)
  }
  return out
}

/** Hàng gợi ý cho 用語集: 論理名 bảng / cột (en = 物理名 để tham khảo) và tên màn hình; vi để trống cho người dùng điền.
 * Bỏ thuật ngữ đã có trong 用語集 hiện tại và trùng lặp. */
const GL_TEXT: Record<TranslateLang, { table: string; column: string; screen: string; title: string; term: string; note: string }> = {
  ja: { table: 'テーブル', column: 'カラム', screen: '画面', title: '用語集', term: '日本語', note: '備考' },
  vi: { table: 'Bảng', column: 'Cột', screen: 'Màn hình', title: 'Thuật ngữ', term: 'Thuật ngữ', note: 'Ghi chú' },
  en: { table: 'Table', column: 'Column', screen: 'Screen', title: 'Glossary', term: 'Term', note: 'Note' },
}
export function suggestGlossary(index: SpecIndex, max = 1000, lang: TranslateLang = langOf([...index.screens.map((s) => s.name), ...index.tables.map((t) => t.logicalName)].join(' '))): GlossaryEntry[] {
  const T = GL_TEXT[lang]
  const seen = new Set((index.glossary?.entries ?? []).map((e) => fold(e.ja)))
  const out: GlossaryEntry[] = []
  const add = (ja: string, en: string, note: string): void => {
    const j = ja.replace(/\s+/g, ' ').trim()
    if (j.length < 2 || seen.has(fold(j)) || out.length >= max) return
    seen.add(fold(j))
    out.push({ ja: j, vi: '', en, note })
  }
  for (const t of index.tables) {
    add(t.logicalName, t.tableName, `${T.table} ${t.tableName}`)
    for (const c of t.columns) add(c.logical, c.name, `${T.column} ${t.tableName}.${c.name}`)
  }
  for (const s of index.screens) add(s.name, '', `${T.screen} ${s.id}`)
  return out
}

/** Bảng Markdown của 用語集 (parseGlossary đọc lại được). */
export function glossaryMarkdown(entries: readonly GlossaryEntry[], lang: TranslateLang = langOf(entries.map((e) => e.ja).join(' '))): string {
  const T = GL_TEXT[lang]
  const esc = (s: string): string => s.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\s+/g, ' ')
  // Cột ngôn ngữ khác (extra) của các mục giữ lại, theo thứ tự gặp đầu tiên
  const langs = [...new Set(entries.flatMap((e) => Object.keys(e.extra ?? {})))]
  const rows = entries.map((e) => `| ${[e.ja, e.vi, e.en, ...langs.map((l) => e.extra?.[l] ?? ''), e.note].map(esc).join(' | ')} |`)
  const head = [T.term, 'Tiếng Việt', 'English', ...langs, T.note]
  return [`# ${T.title}`, '', `| ${head.map(esc).join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows].join('\n') + '\n'
}
