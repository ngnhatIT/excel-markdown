import { describe, expect, it } from 'vitest'
import { compareWithDb, dbDiffMarkdown } from './dbCompare'
import { parseTableDefs } from './tableDef'

const md = `# テーブル定義
## CUSTOMER
| 物理名 | 論理名 | 型 | 桁数 | PK | 必須 |
|---|---|---|---|---|---|
| ID | ID | INTEGER | | ○ | ○ |
| NAME | 氏名 | VARCHAR | 50 | | ○ |
| MEMO | 備考 | 文字列 | | | |
| ONLY_DOC | x | DATE | | | |
`
const db = JSON.stringify({
  name: 'x',
  tables: [
    { name: 'public.customer', type: 'BASE TABLE', columns: [
      { name: 'id', type: 'integer', nullable: false },
      { name: 'name', type: 'character varying(100)', nullable: false },
      { name: 'memo', type: 'text', nullable: true },
      { name: 'only_db', type: 'integer', nullable: true },
    ] },
    { name: 'orders', type: 'BASE TABLE', columns: [{ name: 'id', type: 'integer', nullable: false }] },
    { name: 'v_customer', type: 'VIEW', columns: [{ name: 'id', type: 'integer', nullable: true }] },
  ],
})

describe('compareWithDb', () => {
  const rows = compareWithDb(parseTableDefs(md, 'a.md'), db)
  const kinds = rows.map((r) => `${r.kind}:${r.table}.${r.column}`)
  it('phát hiện lệch kiểu / cột / bảng, bỏ qua VIEW và kiểu tài liệu không phải SQL', () => {
    expect(kinds).toEqual(
      expect.arrayContaining(['type:CUSTOMER.NAME', 'col-doc-only:CUSTOMER.ONLY_DOC', 'col-db-only:CUSTOMER.only_db', 'table-db-only:orders.'])
    )
    expect(kinds.some((k) => k.startsWith('type:CUSTOMER.MEMO'))).toBe(false)
    expect(kinds.some((k) => k.includes('v_customer'))).toBe(false)
    expect(kinds.some((k) => k.startsWith('type:CUSTOMER.ID') || k.startsWith('null:CUSTOMER.ID'))).toBe(false)
  })
  it('báo cáo Markdown có bảng, và rỗng thì ghi "差分なし"', () => {
    expect(dbDiffMarkdown(rows, 'ja')).toContain('| 型の不一致 | CUSTOMER | NAME | VARCHAR(50) | character varying(100) |')
    expect(dbDiffMarkdown([], 'ja')).toContain('差分なし')
  })
  it('JSON sai cấu trúc thì ném lỗi', () => {
    expect(() => compareWithDb([], '{}')).toThrow()
  })
})
