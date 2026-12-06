// Các ca biên tìm được khi rà DDL / So với DB / テスト観点表 (2026-12): mỗi test từng là một lỗi tái hiện được
import { it, expect } from 'vitest'
import { parseTableDefs, toAlterSql, toDDL } from './tableDef'
import { compareWithDb } from './dbCompare'
import { buildTestDesign } from './testDesign'

const doc = (rows: string) => `## T\n\n- **テーブルID**: T_ORDER\n- **テーブル名**: 受注\n\n| No | 論理名 | 物理名 | 型 | 桁数 | PK | NOT NULL | 既定値 | 備考 |\n|---|---|---|---|---|---|---|---|---|\n${rows}\n`
it('6 DDL: function-call defaults quoted as strings; # identifier unquoted', () => {
  const defs = parseTableDefs(doc(`| 1 | 登録日時 | created_at | TIMESTAMP |  |  | ○ | CURRENT_TIMESTAMP(6) | |\n| 2 | 連番 | seq | BIGINT |  | ○ | ○ | nextval('order_seq') | |\n| 3 | 枝番 | eda#no | INT |  |  |  |  | |`))
  const pg = toDDL(defs, 'postgres');
  expect.soft(pg).toContain('DEFAULT CURRENT_TIMESTAMP(6)')
  expect.soft(pg).toContain("DEFAULT nextval('order_seq')")
  expect.soft(toDDL(defs, 'mysql')).toContain('`eda#no`')
})
it('8 dbCompare: type with text after the parens -> false 型の不一致', () => {
  const docs = parseTableDefs(doc(`| 1 | 受注ID | order_id | BIGINT |  | ○ | ○ |  | |\n| 2 | 登録日時 | created_at | TIMESTAMP |  |  | ○ |  | |`))
  const db = JSON.stringify({ tables: [{ name: 't_order', columns: [{ name: 'order_id', type: 'bigint(20) unsigned', nullable: false }, { name: 'created_at', type: 'timestamp(6) without time zone', nullable: false }] }] })
  expect(compareWithDb(docs, db).filter((r) => r.column === 'created_at')).toEqual([])
})
it('9 testDesign: "Update" / "candidate" in 備考 -> bogus 形式チェック（日付）', () => {
  const m = `## 画面\n\n- **画面ID**: SCR010\n- **画面名**: 顧客登録\n\n### 【項目定義】\n\n| No | 項目名 | 種別 | 型 | 桁数 | 必須 | 備考 |\n|---|---|---|---|---|---|---|\n| 1 | 氏名 | 入力 | 文字列 | 20 | ○ | Update時は変更不可 |\n`
  expect(buildTestDesign(m, { source: 'a.md' }).rows.map((r) => r.aspect)).not.toContain('形式チェック（日付）')
})
it('7 MySQL ALTER ... MODIFY COLUMN omits the COMMENT that CREATE TABLE emits', () => {
  const o = parseTableDefs(doc(`| 1 | 状態 | status | VARCHAR | 10 |  | ○ |  | |`)), n = parseTableDefs(doc(`| 1 | 状態 | status | VARCHAR | 20 |  | ○ |  | |`))
  expect(toDDL(n, 'mysql')).toContain("status VARCHAR(20) NOT NULL COMMENT '状態'")
  expect(toAlterSql(o, n, 'mysql')).toContain("COMMENT '状態'")
})
