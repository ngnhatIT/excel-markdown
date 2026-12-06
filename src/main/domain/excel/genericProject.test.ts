/* Ứng dụng dùng được cho dự án không phải tiếng Nhật: tài liệu Excel tiếng Anh (và nhãn riêng khai trong x2m.json)
 * đi qua convert → Bản đồ thiết kế → các báo cáo; nhận đủ màn hình / 遷移 / bảng, báo cáo không lẫn chữ Nhật. */
import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { compareWithDb, dbDiffMarkdown } from '../../../shared/dbCompare'
import { glossaryMarkdown, suggestGlossary } from '../../../shared/glossary'
import { parseProjectConfig, projectMetaLabels } from '../../../shared/projectConfig'
import { buildQaRows, qaLang, qaTable } from '../../../shared/qaSheet'
import { diffSpecMarkdown, specDiffLang, specDiffReport } from '../../../shared/specDiff'
import { buildSpecIndex, crudMatrix, crudText, type SpecProject } from '../../../shared/specIndex'
import { tableDefLang, toAlterSql } from '../../../shared/tableDef'
import { buildTestDesign, testDesignMarkdown } from '../../../shared/testDesign'
import { buildMockScreens, mockScreenHtml } from '../../../shared/mockScreen'
import { DEFAULT_OPTIONS } from '../../../shared/types'
import { fileURLToPath } from 'node:url'
import { readWorkbook } from '../../adapters/outbound/xlsxFiles'
import { convertSheetsInWorkbook, sheetToMarkdown } from './converter'

const CJK = /[\p{scx=Hira}\p{scx=Kana}\p{scx=Han}]/u

const sheet = (labels: { id: string; name: string; flow: string }, screen: [string, string], next: string): XLSX.WorkSheet =>
  XLSX.utils.aoa_to_sheet([
    ['Basic Design', 'Order system'],
    [],
    [labels.id, screen[0], labels.name, screen[1]],
    [labels.flow, `${screen[1]} → ${next}`],
    [],
    ['No', 'Item name', 'Type', 'Length', 'Required'],
    [1, 'Customer code', 'Text', 10, 'Yes'],
    [2, 'Order date', 'Date', 8, 'Yes'],
    [3, 'Remarks', 'Text', 200, ''],
  ])

const tableSheet = (): XLSX.WorkSheet =>
  XLSX.utils.aoa_to_sheet([
    ['Table ID', 'T_ORDER', 'Table Name', 'Orders'],
    [],
    ['No', 'Column name', 'Logical name', 'Type', 'Length', 'PK'],
    [1, 'ORDER_ID', 'Order ID', 'VARCHAR', 10, 'Y'],
    [2, 'CUSTOMER_CD', 'Customer code', 'VARCHAR', 10, ''],
    [3, 'ORDER_DATE', 'Order date', 'DATE', '', ''],
  ])

const convert = (ws: XLSX.WorkSheet, metaLabels?: string[]): string =>
  sheetToMarkdown(ws, 'S', { ...DEFAULT_OPTIONS, includeSheetTitle: false, metaLabels })

describe('dự án tiếng Anh: không cần nhãn tiếng Nhật', () => {
  const EN = { id: 'Screen ID', name: 'Screen Name', flow: 'Screen Transition' }
  const docs = [
    { rel: 'SCR001.md', text: convert(sheet(EN, ['SCR001', 'Order Entry'], 'Order Confirm SCR002')) },
    { rel: 'SCR002.md', text: convert(sheet(EN, ['SCR002', 'Order Confirm'], 'Order Entry SCR001')) + '\nThe discount rule is TBD.\nSee the notes etc.\n' },
    { rel: 'T_ORDER.md', text: convert(tableSheet()) },
  ]

  it('converter: ô nhãn tiếng Anh thành dòng meta, banner loại tài liệu giữ nguyên chữ', () => {
    expect(docs[0].text).toContain('> Basic Design：Order system')
    expect(docs[0].text).toMatch(/- \*\*Screen ID\*\*: SCR001/)
    expect(docs[0].text).toMatch(/- \*\*Screen Transition\*\*: Order Entry → Order Confirm SCR002/)
    expect(docs[2].text).toMatch(/- \*\*Table ID\*\*: T_ORDER/)
  })

  const index = buildSpecIndex(docs)

  it('Bản đồ thiết kế: màn hình, 遷移, bảng, hạng mục và cảnh báo mơ hồ tiếng Anh', () => {
    expect(index.screens.map((s) => `${s.id} ${s.name}`)).toEqual(['SCR001 Order Entry', 'SCR002 Order Confirm'])
    expect(index.transitions.map((t) => `${t.from}->${t.to}`)).toEqual(['SCR001->SCR002', 'SCR002->SCR001'])
    expect(index.tables.map((t) => `${t.tableName}:${t.columns.map((c) => c.name).join(',')}`)).toEqual(['T_ORDER:ORDER_ID,CUSTOMER_CD,ORDER_DATE'])
    expect(index.itemScreens).toEqual(['SCR001', 'SCR002'])
    expect(index.issues.filter((i) => i.code === 'ambiguous-term').map((i) => i.subject)).toEqual(['TBD', 'etc.'])
    expect(index.tables[0].columns.map((c) => c.pk)).toEqual([true, false, false])
  })

  it('chữ mơ hồ tiếng Anh không bắt nhầm đường dẫn / chữ hoa', () => {
    const issues = buildSpecIndex([{ rel: 'a.md', text: 'Edit /etc/hosts, ETC card reader, the etcetera rule.\n' }]).issues
    expect(issues.filter((i) => i.code === 'ambiguous-term')).toEqual([])
  })

  it('ALTER: chú thích theo ngôn ngữ của テーブル定義', () => {
    const shrunk = index.tables.map((t) => ({ ...t, columns: t.columns.slice(0, 2) }))
    const lang = tableDefLang(index.tables)
    expect(lang).toBe('en')
    const sql = toAlterSql(index.tables, shrunk, 'generic', lang)
    expect(sql).toContain('-- Check: data in ORDER_DATE will be deleted')
    expect(sql).not.toMatch(CJK)
  })

  it('converter: header bảng bắt đầu bằng nhãn meta (Screen ID | Screen Name | ...) vẫn là bảng', () => {
    const md = convert(XLSX.utils.aoa_to_sheet([['Screen ID', 'Screen Name', 'Description'], ['SCR001', 'Login', 'x'], ['SCR002', 'Menu', 'y']]))
    expect(md.split('\n')[0]).toBe('| Screen ID | Screen Name | Description |')
    const phys = convert(XLSX.utils.aoa_to_sheet([['TABLE_NAME', 'COLUMN_NAME', 'TYPE'], ['T1', 'C1', 'INT'], ['T2', 'C2', 'INT']]))
    expect(phys.split('\n')[0]).toBe('| TABLE_NAME | COLUMN_NAME | TYPE |')
    // Dòng meta (nhãn | giá trị) ngay trên header bảng: vẫn là meta
    const meta = convert(XLSX.utils.aoa_to_sheet([['Screen ID', 'SCR001', 'Screen Name', 'Login'], ['Item name', 'Type', 'Length', 'Required'], ['User ID', 'Text', 10, 'Yes']]))
    expect(meta).toMatch(/- \*\*Screen ID\*\*: SCR001/)
  })

  it('báo cáo theo ngôn ngữ tài liệu (en): không lẫn chữ Nhật', () => {
    const lang = qaLang(index)
    expect(lang).toBe('en')
    const outputs = [
      qaTable(buildQaRows(index, lang), lang).flat().join('\n'),
      crudText(crudMatrix(index), 'md', lang),
      glossaryMarkdown(suggestGlossary(index, undefined, lang), lang),
      testDesignMarkdown(buildTestDesign(docs[0].text, { lang }), lang),
      ...buildMockScreens(docs).map((m, i) => mockScreenHtml(m, i, 'en')),
      dbDiffMarkdown(compareWithDb(index.tables, JSON.stringify({ tables: [] })), lang),
    ]
    const diff = diffSpecMarkdown(docs[0].text, docs[1].text)
    expect(specDiffLang(diff)).toBe('en')
    outputs.push(specDiffReport(diff, { oldName: 'a.md', newName: 'b.md' }, 'en'))
    for (const out of outputs) expect(out).not.toMatch(CJK)
  })
})

describe('dự án dùng nhãn riêng (x2m.json rules)', () => {
  const { config, warnings } = parseProjectConfig(
    JSON.stringify({ rules: { screenIdLabels: ['Page Code'], transitionLabels: ['Navigation'], labels: { screenName: ['Page Title'] } } })
  )
  const labels = projectMetaLabels(config.rules)
  const OWN = { id: 'Page Code', name: 'Page Title', flow: 'Navigation' }
  const project: SpecProject = { path: 'x2m.json', warnings, rules: config.rules }

  it('không có nhãn dự án: ô nhãn lạ không thành meta', () => {
    expect(convert(sheet(OWN, ['P01', 'Home'], 'Cart P02'))).not.toContain('- **Page Code**')
  })

  it('có nhãn dự án: converter ra meta, chỉ mục nhận màn hình và 遷移', () => {
    expect(warnings).toEqual([])
    const docs = [
      { rel: 'P01.md', text: convert(sheet(OWN, ['P01', 'Home'], 'Cart P02'), labels) },
      { rel: 'P02.md', text: convert(sheet(OWN, ['P02', 'Cart'], 'Home P01'), labels) },
    ]
    expect(docs[0].text).toMatch(/- \*\*Page Code\*\*: P01/)
    const index = buildSpecIndex(docs, project)
    expect(index.screens.map((s) => `${s.id} ${s.name}`)).toEqual(['P01 Home', 'P02 Cart'])
    expect(index.transitions.map((t) => `${t.from}->${t.to}`)).toEqual(['P01->P02', 'P02->P01'])
  })
})

describe('nhãn 〔…〕 theo markerLang: parser đọc được mọi ngôn ngữ', () => {
  const docs = (arrow: string, list: string) => [
    { rel: 'a.md', text: `- **Screen ID**: S01\n- **Screen Name**: Home\n\n| No | Item name | Control | Type |\n|---|---|---|---|\n| 1 | Plan | Dropdown | Text |\n\n- 〔${list} C2:C9〕Basic / Pro\n- 〔${arrow}〕Home S01 → Cart S02 (Buy)\n` },
    { rel: 'b.md', text: '- **Screen ID**: S02\n- **Screen Name**: Cart\n' },
  ]
  for (const [arrow, list] of [['矢印', '入力規則'], ['Arrow', 'Validation'], ['Mũi tên', 'Ràng buộc nhập']]) {
    it(`${arrow} / ${list}`, () => {
      const d = docs(arrow, list)
      expect(buildSpecIndex(d).transitions.map((t) => `${t.from}->${t.to}(${t.label})`)).toEqual(['S01->S02(Buy)'])
      const rows = buildTestDesign(d[0].text, { lang: 'en' }).rows
      expect(rows.some((r) => r.steps.includes('Basic'))).toBe(true)
      expect(JSON.stringify(rows)).not.toMatch(CJK)
    })
  }

  it('converter in nhãn theo markerLang; Bản đồ đọc lại mũi tên như bản ja', () => {
    const wb = readWorkbook(fileURLToPath(new URL('../../../../test/fixtures/ui-drawings-advanced.xlsx', import.meta.url)))
    const run = (markerLang: 'ja' | 'en' | 'vi') => {
      const sheets = convertSheetsInWorkbook(wb, wb.SheetNames, { ...DEFAULT_OPTIONS, markerLang })
      return { md: sheets.map((x) => x.markdown).join('\n'), edges: buildSpecIndex(sheets.map((x) => ({ rel: x.sheet + '.md', text: x.markdown }))).transitions.length }
    }
    const ja = run('ja')
    expect(ja.md).toContain('〔矢印〕')
    expect(ja.edges).toBeGreaterThan(0)
    for (const lang of ['en', 'vi'] as const) {
      const r = run(lang)
      expect(r.md).not.toMatch(/〔(?:図形|矢印|コメント|グラフ|入力規則)/)
      expect(r.md).toContain(lang === 'en' ? '〔Arrow〕' : '〔Mũi tên〕')
      expect(r.edges).toBe(ja.edges)
    }
  })
})
