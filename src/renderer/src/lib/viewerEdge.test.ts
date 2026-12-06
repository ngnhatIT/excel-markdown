/* Ca biên của Bản đồ thiết kế + khung xem trước (mỗi test là một lỗi đã gặp). */
import { describe, expect, it } from 'vitest'
import { marked } from 'marked'
import { buildSpecIndex, crudMatrix, crudOpsOf } from '../../../shared/specIndex'
import { extractOutline } from '../components/PreviewPane'
import { sanitizeHtml } from './sanitize'

const TBL = `## TBL_CUSTOMER

- **テーブルID**: TBL_CUSTOMER
- **テーブル名**: 顧客マスタ

| No | 論理名 | 物理名 | データ型 | 桁数 | PK |
|---|---|---|---|---|---|
| 1 | 顧客コード | CUST_CD | VARCHAR | 10 | ○ |
| 2 | 削除フラグ | DELETE_FLG | CHAR | 1 |  |
`
const screen = (id: string, name: string, body: string): string => `## ${name}\n\n- **画面ID**: ${id}\n- **画面名**: ${name}\n\n### 【処理概要】\n\n${body}\n`
const crud = (id: string, name: string, body: string): string =>
  crudMatrix(buildSpecIndex([{ rel: 'db.md', text: TBL }, { rel: 's.md', text: screen(id, name, body) }])).cells[id].TBL_CUSTOMER.ops
const render = (md: string): string => sanitizeHtml(marked.parse(md) as string)
const count = (html: string, re: RegExp): number => (html.match(re) ?? []).length

describe('CRUD図', () => {
  it('động từ nằm trong tên cột (DELETE_FLG, UPDATE_DATE) không phải thao tác', () => {
    expect(crud('SCR010', '顧客照会', '- TBL_CUSTOMER から DELETE_FLG = 0 のデータを検索する。')).toBe('R')
    expect(crudOpsOf('UPDATE_DATE を表示する')).toEqual(['R'])
    expect(crudOpsOf('CREATE_USER を表示')).toEqual(['R'])
    expect(crudOpsOf('delete the row')).toEqual(['D'])
  })
  it('dòng dài: động từ cách xa tên bảng vẫn được đọc', () => {
    expect(crud('SCR020', '顧客メンテ', '- TBL_CUSTOMER ' + 'の顧客情報について、画面で入力された条件に基づき'.repeat(8) + '更新する。')).toBe('U')
  })
})

describe('画面遷移', () => {
  it('画面ID toàn góc (ＳＣＲ００１) trong dòng 画面遷移 khớp màn hình đã định nghĩa', () => {
    const idx = buildSpecIndex([
      { rel: 'a.md', text: '## A\n\n- **画面ID**: ＳＣＲ００１\n- **画面名**: ログイン画面\n- **画面遷移**: ＳＣＲ００１ → ＳＣＲ００２\n' },
      { rel: 'b.md', text: '## B\n\n- **画面ID**: ＳＣＲ００２\n- **画面名**: メニュー画面\n' },
    ])
    expect(idx.issues.filter((i) => i.code === 'dangling-transition')).toEqual([])
    expect(idx.nodes.filter((n) => !n.screen)).toEqual([])
  })
})

describe('tham chiếu trong thân văn bản', () => {
  const refs = (docs: { rel: string; text: string }[]): string[] => buildSpecIndex(docs).refs.filter((r) => r.rel === 's.md').map((r) => `${r.kind}:${r.name}:${r.term}`)
  it('画面ID toàn góc trong câu văn được tính, `term` giữ chữ gốc để tô sáng', () => {
    const a = { rel: 'a.md', text: '## A\n\n- **画面ID**: SCR001\n- **画面名**: ログイン画面\n' }
    expect(refs([a, { rel: 's.md', text: '## メモ\n\n- ＳＣＲ００１ から遷移する。\n' }])).toEqual(['screen:SCR001:ＳＣＲ００１'])
  })
  it('tên bảng CJK là chuỗi con của bảng khác không bị tính nhầm', () => {
    const t = (n: string): string => `## ${n}\n\n- **テーブル名**: ${n}\n\n| No | 論理名 | 物理名 | データ型 | 桁数 | PK |\n|---|---|---|---|---|---|\n| 1 | コード | CD | VARCHAR | 10 | ○ |\n`
    const db = { rel: 'db.md', text: t('顧客マスタ') + '\n---\n\n' + t('顧客マスタ履歴') }
    expect(refs([db, { rel: 's.md', text: screen('SCR030', '履歴照会', '- 顧客マスタ履歴 を検索する。') }]).filter((r) => r.startsWith('table:'))).toEqual(['table:顧客マスタ履歴:顧客マスタ履歴'])
    expect(refs([db, { rel: 's.md', text: screen('SCR030', '履歴照会', '- 顧客マスタ履歴 と 顧客マスタ を検索する。') }]).filter((r) => r.startsWith('table:')).length).toBe(2)
  })
  it('định danh nối bằng `-` (CUST_CD-DELETE_FLG) vẫn ra từng cột', () => {
    const got = refs([{ rel: 'db.md', text: TBL }, { rel: 's.md', text: screen('SCR040', '顧客照会', '- CUST_CD-DELETE_FLG の順。') }])
    expect(got).toEqual(['column:CUST_CD:CUST_CD', 'column:DELETE_FLG:DELETE_FLG'])
  })
})

describe('mục lục khung xem trước', () => {
  const headings = (md: string): number => extractOutline(md).filter((x) => x.kind === 'heading').length
  const tables = (md: string): number => extractOutline(md).filter((x) => x.kind === 'table').length
  it('số bảng / heading khớp HTML đã dựng (bảng một cột, heading setext, heading thụt lề)', () => {
    const t = '# T\n\n| 項目 |\n|---|\n| a |\n\n| A | B |\n|---|---|\n| 1 | 2 |\n'
    expect(tables(t)).toBe(count(render(t), /<table>/g))
    for (const md of ['タイトル\n===\n\n本文\n\n## 第1章\n\ntext\n\n## 第2章\n', '# A\n\n ## B\n\ntext\n\n---\n\n- a\n---\n\n| a | b |\n|---|---|\n\n## C\n'])
      expect(headings(md), md).toBe(count(render(md), /<h[1-4]>/g))
  })
  it('file CRLF vẫn có heading', () => {
    expect(headings('# タイトル\r\n\r\n## 第1章\r\n\r\ntext\r\n')).toBe(2)
  })
  it('TSV của bảng bỏ dấu thoát Markdown', () => {
    expect(extractOutline('| 物理名 | 備考 |\n|---|---|\n| CUST\\_CD | \\*必須 a\\|b \\<null> |\n')[0].tsvBlock).toBe('物理名\t備考\nCUST_CD\t*必須 a|b <null>')
  })
})

describe('sanitizeHtml', () => {
  it('giữ số bắt đầu của danh sách đánh số và ô đánh dấu của task list', () => {
    expect(render('3. third\n4. fourth\n')).toContain('<ol start="3">')
    const html = render('- [x] done\n- [ ] todo\n')
    expect(html).toContain('<input type="checkbox" disabled checked>')
    expect(html).toContain('<input type="checkbox" disabled>')
  })
  it('input khác checkbox và thuộc tính lạ vẫn bị bỏ', () => {
    expect(sanitizeHtml('<input type="text" value="x"><input type="checkbox" onclick="alert(1)" checked><ol start="1 onmouseover=x">')).toBe('<input type="checkbox" disabled checked><ol>')
  })
})
