/* So テーブル定義 trong tài liệu với DB thật qua `schema.json` do `tbls out -t json` sinh ra (không cần driver DB).
 * Thuần: nhận chuỗi JSON, trả báo cáo. Không đoán: kiểu tài liệu không phải kiểu SQL quen thì bỏ qua phần kiểu. */
import type { TableDef } from './tableDef'
import type { TranslateLang as DocLang } from './translate'

export interface DbDiffRow {
  table: string
  column: string
  kind: 'table-doc-only' | 'table-db-only' | 'col-doc-only' | 'col-db-only' | 'type' | 'null'
  doc: string
  db: string
}

interface DbColumn { name: string; type: string; nullable: boolean }
interface DbTable { name: string; columns: DbColumn[] }

const ALIAS: Record<string, string> = {
  'character varying': 'varchar', varchar2: 'varchar', nvarchar: 'varchar', nvarchar2: 'varchar', char: 'char', character: 'char', nchar: 'char',
  integer: 'int', int4: 'int', int: 'int', smallint: 'smallint', int2: 'smallint', bigint: 'bigint', int8: 'bigint',
  'timestamp without time zone': 'timestamp', 'timestamp with time zone': 'timestamptz', datetime: 'timestamp', datetime2: 'timestamp',
  'double precision': 'double', float8: 'double', float: 'double', real: 'real', float4: 'real',
  boolean: 'bool', bool: 'bool', text: 'text', date: 'date', numeric: 'numeric', decimal: 'numeric', number: 'numeric', uuid: 'uuid',
}

const CANON = new Set(Object.values(ALIAS))

/** `VARCHAR(50)` -> { base: 'varchar', args: '50' }; base theo bảng ALIAS, kiểu lạ thì known=false. */
function splitType(raw: string): { base: string; args: string; known: boolean } {
  // Phần sau ngoặc thuộc tên kiểu: `timestamp(6) without time zone`, `bigint(20) unsigned`
  const m = raw.normalize('NFKC').trim().toLowerCase().match(/^([^(]*?)\s*(?:\(([^)]*)\))?\s*([^()]*)$/)
  const full = `${m?.[1] ?? ''} ${m?.[3] ?? ''}`.replace(/\s+/g, ' ').trim()
  // Hậu tố lạ (unsigned, zerofill...) thì so theo tên kiểu gốc
  const name = ALIAS[full] !== undefined || CANON.has(full) ? full : (m?.[1] ?? '').replace(/\s+/g, ' ')
  const args = (m?.[2] ?? '').replace(/\s+/g, '')
  const base = ALIAS[name] ?? (CANON.has(name) ? name : undefined)
  return { base: base ?? name, args, known: base !== undefined }
}

/** Kiểu trong tài liệu: ghép 桁数 / 小数桁 nếu kiểu chưa có ngoặc. */
const docType = (c: TableDef['columns'][number]): string => (c.type.includes('(') || !c.length ? c.type : `${c.type}(${c.length}${c.scale ? `,${c.scale}` : ''})`)

export function parseTblsSchema(json: string): DbTable[] {
  const data = JSON.parse(json) as { tables?: unknown }
  if (!data || !Array.isArray(data.tables)) throw new Error('E_BAD_SCHEMA')
  const out: DbTable[] = []
  for (const t of data.tables as Record<string, unknown>[]) {
    if (typeof t?.name !== 'string' || !Array.isArray(t.columns) || /view/i.test(String(t.type ?? ''))) continue
    out.push({
      name: t.name,
      columns: (t.columns as Record<string, unknown>[])
        .filter((c) => typeof c?.name === 'string' && typeof c?.type === 'string')
        .map((c) => ({ name: c.name as string, type: c.type as string, nullable: c.nullable !== false })),
    })
  }
  return out
}

const key = (s: string): string => (s.split('.').pop() ?? s).trim().toUpperCase()

export function compareWithDb(docs: TableDef[], dbJson: string): DbDiffRow[] {
  const db = new Map(parseTblsSchema(dbJson).map((t) => [key(t.name), t]))
  const rows: DbDiffRow[] = []
  const seen = new Set<string>()
  for (const d of docs) {
    const k = key(d.tableName)
    if (!k || seen.has(k)) continue
    seen.add(k)
    const t = db.get(k)
    if (!t) {
      rows.push({ table: d.tableName, column: '', kind: 'table-doc-only', doc: d.tableName, db: '' })
      continue
    }
    const dc = new Map(d.columns.map((c) => [c.name.trim().toUpperCase(), c]))
    const tc = new Map(t.columns.map((c) => [c.name.trim().toUpperCase(), c]))
    for (const [n, c] of dc) {
      const x = tc.get(n)
      if (!x) {
        rows.push({ table: d.tableName, column: c.name, kind: 'col-doc-only', doc: docType(c), db: '' })
        continue
      }
      const a = splitType(docType(c))
      const b = splitType(x.type)
      // Bỏ qua kiểu tài liệu không phải SQL (vd 文字列) và tài liệu suy từ テーブル編集仕様 (không có kiểu)
      if (!d.inferred && a.known && (a.base !== b.base || (a.args && b.args && a.args !== b.args))) {
        rows.push({ table: d.tableName, column: c.name, kind: 'type', doc: docType(c), db: x.type })
      }
      if (!d.inferred && (c.notNull || c.pk) === x.nullable) {
        rows.push({ table: d.tableName, column: c.name, kind: 'null', doc: c.notNull || c.pk ? 'NOT NULL' : 'NULL', db: x.nullable ? 'NULL' : 'NOT NULL' })
      }
    }
    for (const [n, x] of tc) if (!dc.has(n)) rows.push({ table: d.tableName, column: x.name, kind: 'col-db-only', doc: '', db: x.type })
  }
  for (const [k, t] of db) if (!seen.has(k)) rows.push({ table: t.name, column: '', kind: 'table-db-only', doc: '', db: t.name })
  return rows
}

const DB_TEXT: Record<DocLang, { title: string; none: string; count: string; head: string[]; kind: Record<DbDiffRow['kind'], string> }> = {
  ja: {
    title: 'ドキュメント ↔ DB 差分', none: '差分なし。', count: '件', head: ['種別', 'テーブル', '列', 'ドキュメント', 'DB'],
    kind: { 'table-doc-only': 'DBに無いテーブル', 'table-db-only': 'ドキュメントに無いテーブル', 'col-doc-only': 'DBに無い列', 'col-db-only': 'ドキュメントに無い列', type: '型の不一致', null: 'NULL可否の不一致' },
  },
  vi: {
    title: 'Chênh lệch tài liệu ↔ DB', none: 'Không có chênh lệch.', count: 'mục', head: ['Loại', 'Bảng', 'Cột', 'Tài liệu', 'DB'],
    kind: { 'table-doc-only': 'Bảng không có trong DB', 'table-db-only': 'Bảng không có trong tài liệu', 'col-doc-only': 'Cột không có trong DB', 'col-db-only': 'Cột không có trong tài liệu', type: 'Lệch kiểu', null: 'Lệch NULL' },
  },
  en: {
    title: 'Document ↔ DB differences', none: 'No differences.', count: 'items', head: ['Kind', 'Table', 'Column', 'Document', 'DB'],
    kind: { 'table-doc-only': 'Table missing in DB', 'table-db-only': 'Table missing in document', 'col-doc-only': 'Column missing in DB', 'col-db-only': 'Column missing in document', type: 'Type mismatch', null: 'Nullability mismatch' },
  },
}

export function dbDiffMarkdown(rows: DbDiffRow[], lang: DocLang): string {
  const T = DB_TEXT[lang]
  if (rows.length === 0) return `# ${T.title}\n\n${T.none}\n`
  const cell = (s: string): string => s.replace(/\|/g, '\\|')
  const lines = [`# ${T.title}`, '', `${rows.length} ${T.count}`, '', `| ${T.head.join(' | ')} |`, '|---|---|---|---|---|']
  for (const r of rows) lines.push(`| ${T.kind[r.kind]} | ${cell(r.table)} | ${cell(r.column)} | ${cell(r.doc)} | ${cell(r.db)} |`)
  return lines.join('\n') + '\n'
}
