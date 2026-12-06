// Các ca biên tìm được khi rà lõi convert (2026-12): mỗi test từng là một lỗi tái hiện được
import { it, expect } from 'vitest'
import * as XLSX from 'xlsx'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { sheetToMarkdown } from './converter'
import { convertSheet } from '../../adapters/outbound/xlsxFiles'
import { DEFAULT_OPTIONS } from '../../../shared/types'
import { marked } from 'marked'

const ws = (aoa: unknown[][], merges: string[] = []) => { const w = XLSX.utils.aoa_to_sheet(aoa); w['!merges'] = merges.map((m) => XLSX.utils.decode_range(m)); return w }
const md = (w: XLSX.WorkSheet, o = {}) => sheetToMarkdown(w, 'S', { ...DEFAULT_OPTIONS, includeSheetTitle: false, ...o })

it('1 date cell with Excel default date format (numFmtId 14)', () => {
  const w = XLSX.utils.aoa_to_sheet([['No', '作成日', '作成者'], [1, null, '山田'], [2, 'x', 'y']])
  w['B2'] = { t: 'n', v: 46309, z: XLSX.SSF.get_table()[14] } // 2026-10-14, what Excel stores when you type 2026/10/14
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, w, 'S')
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hunt2-')), 'd.xlsx')
  XLSX.set_fs(fs); XLSX.writeFile(wb, f)
  expect(convertSheet(f, 'S', DEFAULT_OPTIONS)).toContain('| 1 | 2026/10/14 | 山田 |') // actual: 10/14/26
})
it('2a 方眼紙: all header cells h-merged, sheet wider than table -> first data row eaten into header', () => {
  const out = md(ws([['■一覧', null, null, null, null, null, null, null, null, '作成者:山田'], [], ['No', null, '項目名', null, null, '説明', null, null], [1, null, '氏名', null, null, '利用者の氏名', null, null], [2, null, '住所', null, null, '利用者の住所', null, null]],
    ['A3:B3', 'C3:E3', 'F3:H3', 'A4:B4', 'C4:E4', 'F4:H4', 'A5:B5', 'C5:E5', 'F5:H5']))
  expect(out).toContain('| No | 項目名 | 説明 |\n|---|---|---|\n| 1 | 氏名 | 利用者の氏名 |')
})
it('2b same, narrow sheet: unmerged last column 備考 blank in first data row', () => {
  const out = md(ws([['No', null, '項目名', null, null, '備考'], [1, null, '氏名', null, null, null], [2, null, '住所', null, null, 'メモ']], ['A1:B1', 'C1:E1', 'A2:B2', 'C2:E2', 'A3:B3', 'C3:E3']))
  expect(out).toContain('| No | 項目名 | 備考 |\n|---|---|---|\n| 1 | 氏名 |  |')
})
it('3 banner: version label+value on the banner row are dropped', () => {
  const out = md(ws([['基本設計', '受注管理', '版数', '1.0', '作成者', '山田'], [], ['機能ID', 'F001']]))
  expect(out).toContain('1.0'); expect(out).toContain('山田')
})
it('4 data row whose first cell is No / # restarts the table', () => {
  const out = md(ws([['回答', '内容', '備考'], ['Yes', 'a', 'b'], ['No', 'c', 'd'], ['Yes', 'e', 'f']]))
  expect(out).toBe('| 回答 | 内容 | 備考 |\n|---|---|---|\n| Yes | a | b |\n| No | c | d |\n| Yes | e | f |')
})
it('5 cell line ending with backslash before a line break', () => {
  expect(md(ws([['No', 'パス', '備考'], [1, 'C:\\work\\\n配下', 'x']]))).toContain('C:\\work\\\\<br>配下') // actual `C:\work\<br>配下` renders a literal "<br>"
})
it('6 heading kết thúc bằng ` #` giữ nguyên dấu # khi render', () => {
  const out = md(ws([['■言語 C #'], [], ['No', '項目名', '備考'], [1, 'a', 'b']]))
  expect(marked.parse(out) as string).toContain('■言語 C #')
})
it('7 vùng ô cắt ngang ô gộp dọc: giá trị ô gốc phía trên vùng vẫn có trong kết quả', () => {
  const w = ws([['No', '区分', '項目'], [1, '基本', 'a'], [2, null, 'b'], [3, null, 'c']], ['B2:B4'])
  const out = md(w, { range: 'A3:C4' })
  expect(out).toContain('| 2 | 基本 | b |')
  expect(out).toContain('| 3 | 基本 | c |')
})
