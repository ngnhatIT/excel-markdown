/* Quét mã nguồn tìm chỗ nhắc tới bảng / cột / 画面ID (影響調査 lan sang code). Chỉ đọc văn bản, so khớp chuỗi thường
 * không phân biệt hoa thường. Có giới hạn cứng để thư mục lạ (node_modules, file nhị phân, repo khổng lồ) không treo app. */
import { readdir, readFile, stat } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'

export interface CodeHit {
  rel: string
  line: number
  term: string
  snippet: string
}
export interface CodeScanResult {
  hits: CodeHit[]
  files: number
  truncated: boolean
}

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', 'bin', 'obj', 'target', 'vendor', '.venv', '__pycache__', '.idea', '.vs', '.next', 'coverage'])
const TEXT_EXT = new Set([
  '.java', '.kt', '.scala', '.cs', '.vb', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py', '.rb', '.php', '.go', '.rs', '.c', '.cpp', '.h', '.sql',
  '.xml', '.xhtml', '.html', '.htm', '.jsp', '.vue', '.json', '.yaml', '.yml', '.properties', '.sh', '.bat', '.ps1', '.md', '.txt', '.csv', '.cbl', '.cob',
])
export const SCAN_MAX_FILES = 5000
export const SCAN_MAX_HITS = 500
const FILE_MAX_BYTES = 1024 * 1024
const SNIPPET_MAX = 160

/** `terms` đã bỏ trống / trùng; mỗi term tối thiểu 3 ký tự để tránh khớp tràn lan (vd "ID"). */
export async function scanCode(root: string, terms: string[]): Promise<CodeScanResult> {
  const needles = [...new Set(terms.map((t) => t.normalize('NFKC').trim()).filter((t) => t.length >= 3))].map((t) => ({ term: t, low: t.toLowerCase() }))
  const result: CodeScanResult = { hits: [], files: 0, truncated: false }
  if (needles.length === 0) return result
  const queue = [root]
  while (queue.length > 0 && !result.truncated) {
    const dir = queue.shift() as string
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      continue
    }
    for (const e of entries) {
      if (e.isSymbolicLink()) continue // không đi theo symlink ra ngoài thư mục đã chọn
      const full = join(dir, e.name)
      if (e.isDirectory()) {
        if (!SKIP_DIRS.has(e.name)) queue.push(full)
        continue
      }
      if (!e.isFile() || !TEXT_EXT.has(extname(e.name).toLowerCase())) continue
      if (result.files >= SCAN_MAX_FILES) {
        result.truncated = true
        break
      }
      try {
        if ((await stat(full)).size > FILE_MAX_BYTES) continue
        const text = await readFile(full, 'utf-8')
        result.files++
        const lines = text.split(/\r?\n/)
        for (let i = 0; i < lines.length; i++) {
          const low = lines[i].toLowerCase()
          const n = needles.find((x) => low.includes(x.low))
          if (!n) continue
          result.hits.push({ rel: relative(root, full).split('\\').join('/'), line: i + 1, term: n.term, snippet: lines[i].trim().slice(0, SNIPPET_MAX) })
          if (result.hits.length >= SCAN_MAX_HITS) {
            result.truncated = true
            return result
          }
        }
      } catch {
        /* file đọc lỗi (quyền, mã hóa): bỏ qua */
      }
    }
  }
  return result
}
