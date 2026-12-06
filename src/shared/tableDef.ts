/* テーブル定義書 (Markdown đã convert) → DDL / Mermaid erDiagram / JSON. Thuần, dùng chung main + renderer.
 * Nhận diện: meta `- **テーブルID**: X` / heading gần nhất cho tên bảng, rồi bảng Markdown kế tiếp có cột
 * tên vật lý + cột kiểu. Header mỗi công ty một kiểu nên so theo danh sách alias (NFKC, không phân biệt hoa thường). */
import { atxHeading, fenceAfter, isDelimRow, normLabel } from './mdLines'
import { detectTextLang, type TranslateLang } from './translate'
import { splitTableRow } from './specDiff'
import type { ProjectRules, TableColumnField } from './projectConfig'

export type SqlDialect = 'generic' | 'postgres' | 'mysql' | 'oracle' | 'sqlserver'
export const SQL_DIALECTS: readonly SqlDialect[] = ['generic', 'postgres', 'mysql', 'oracle', 'sqlserver']

export interface TableColumn {
  /** Tên vật lý (物理名), luôn khác rỗng */
  name: string
  /** Tên logic (論理名), '' nếu không có */
  logical: string
  /** Kiểu như trong tài liệu (NFKC), vd `VARCHAR(10)`, `文字列`; '' nếu trống */
  type: string
  /** 桁数 / 小数桁 dạng chuỗi ('' nếu không có), vd '10', '2', 'MAX' */
  length: string
  scale: string
  pk: boolean
  notNull: boolean
  /** 既定値 nguyên văn ('' nếu không có; `-`, `N/A`, `なし` coi như không có) */
  default: string
  comment: string
  /** Dòng của hàng trong Markdown (tính từ 1) */
  line: number
}

export interface TableDef {
  /** Tên file nguồn (tham số `source` của parseTableDefs) */
  source: string
  /** Tên vật lý của bảng (テーブルID / 物理名 / heading gần nhất) */
  tableName: string
  /** Tên logic (テーブル名 / 論理名), '' nếu không có */
  logicalName: string
  columns: TableColumn[]
  /** Dòng header của bảng cột trong Markdown (tính từ 1) */
  line: number
  /** Suy từ テーブル編集仕様 (không có テーブル定義書): chỉ có tên cột, không có kiểu / 桁数 / PK */
  inferred?: boolean
}

/** Quan hệ thêm vào ER ngoài FK suy từ PK (vd cột nối giữa hai bảng đọc từ 入力元情報) */
export interface ErRelation {
  from: string
  to: string
  label: string
}

/* ------------------------------- Nhận diện ------------------------------- */

type Field = TableColumnField

const ALIASES: Record<Field, string[]> = {
  name: ['物理名', 'カラム物理名', '項目物理名', 'カラム名', 'column', 'columnname', 'physical', 'physicalname', 'columnphysicalname', 'têncột', 'tênvậtlý'],
  logical: ['論理名', '項目名', 'カラム論理名', '項目論理名', 'name', 'logicalname', 'columnlogicalname', 'tênlogic', 'tênhiểnthị'],
  type: ['型', 'データ型', 'データタイプ', 'type', 'datatype', 'kiểu', 'kiểudữliệu'],
  length: ['桁', '桁数', '長さ', 'サイズ', 'length', 'size', 'độdài', 'kíchthước'],
  scale: ['小数', '小数桁', '小数桁数', 'scale', 'sốthậpphân'],
  pk: ['pk', '主キー', 'key', 'キー', 'primarykey', 'khóachính', 'khoáchính'],
  notnull: ['notnull', 'nn', '必須', 'required', 'mandatory', 'bắtbuộc'],
  nullable: ['null許可', 'null', 'nullable', 'null可', 'allownull', 'chophépnull'],
  default: ['既定値', '初期値', 'デフォルト', 'デフォルト値', 'default', 'defaultvalue', 'giátrịmặcđịnh', 'mặcđịnh'],
  comment: ['備考', '説明', 'comment', 'remarks', 'description', 'note', 'notes', 'ghichú', 'môtả'],
}
const FIELD_OF = new Map<string, Field>(Object.entries(ALIASES).flatMap(([f, list]) => list.map((a) => [a, f as Field])))

const YES = new Set(['○', '◯', '●', '〇', '◎', '✓', '✔', 'y', 'yes', '1', 'true', 'x', 'có'])
const isYes = (v: string): boolean => YES.has(v.normalize('NFKC').trim().toLowerCase())
/** Giá trị "không có" trong ô (既定値 `N/A`,桁数 `-`...) */
const isBlank = (v: string): boolean => /^(?:[-－ー―‐]|n\/a|none|なし|無し|không)?$/i.test(v.normalize('NFKC').trim())

/** Ô bảng → chữ thuần: bỏ escape Markdown của converter (`\_`, `\<`), `**`, `` ` ``, link. */
function cellText(s: string | undefined): string {
  return (s ?? '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\\([\\`*_{}[\]()#+\-.!<>~&|])/g, '$1')
    .trim()
}

const isTableStart = (line: string, next: string | undefined): boolean =>
  line.trimStart().startsWith('|') && next !== undefined && isDelimRow(next)

const META_RE = /^\s*(?:[-*+]\s+)?(?:\*\*)?([^*:：|]{1,40}?)(?:\*\*)?\s*[:：]\s*(?:\*\*)?\s*(.+?)\s*$/
const ID_LABELS = new Set(['テーブルid', 'テーブル物理名', '物理名', 'tableid', 'mã bảng'].map(normLabel))
const NAME_LABELS = new Set(['テーブル名', '論理名', 'テーブル論理名', 'tablename', 'tên bảng'].map(normLabel))
const IDENT_RE = /[A-Za-z_][A-Za-z0-9_$#.]*/
const isIdent = (s: string): boolean => new RegExp(`^${IDENT_RE.source}$`).test(s)

/** Heading chung chung (【カラム定義】, テーブル定義...) không dùng làm tên bảng. */
const GENERIC_HEADING = /^(?:テーブル|カラム|項目|列|フィールド|table|columns?|fields?)?\s*(?:定義|一覧|情報|レイアウト|definition|list)?\s*書?$/i
const cleanHeading = (s: string): string =>
  cellText(s)
    .replace(/[【】■□◆◇●]/g, ' ')
    .replace(/^\s*(?:\d+(?:\.\d+)*\.?|[(（]\d+[)）])\s*/, '')
    .trim()

/** Luật x2m.json mà テーブル定義 dùng: nhãn テーブルID / テーブル名 và tên cột riêng của dự án */
export type TableDefRules = Pick<ProjectRules, 'labels' | 'tableColumns'>

/** Tìm mọi テーブル定義 trong Markdown. Không ném với Markdown bất kỳ. `rules` (x2m.json) chỉ cộng thêm nhãn / tên cột. */
export function parseTableDefs(md: string, source = '', rules?: TableDefRules): TableDef[] {
  const fieldOf = rules ? new Map(FIELD_OF) : FIELD_OF
  if (rules) for (const [f, list] of Object.entries(rules.tableColumns)) for (const a of list) if (!fieldOf.has(normLabel(a))) fieldOf.set(normLabel(a), f as Field)
  const idLabels = rules ? new Set([...ID_LABELS, ...rules.labels.tableId.map(normLabel)]) : ID_LABELS
  const nameLabels = rules ? new Set([...NAME_LABELS, ...rules.labels.tableName.map(normLabel)]) : NAME_LABELS
  const lines = md.split(/\r?\n/)
  const defs: TableDef[] = []
  let metaId = ''
  let metaName = ''
  const headings: { level: number; text: string }[] = []
  let fence = ''
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const nf = fenceAfter(fence, line)
    if (nf !== undefined) {
      fence = nf
      continue
    }
    if (fence) continue
    const h = atxHeading(line)
    if (h) {
      const level = h.level
      while (headings.length > 0 && headings[headings.length - 1].level >= level) headings.pop()
      headings.push({ level, text: cleanHeading(h.text) })
      // Sheet / phần mới (# / ##): meta của bảng trước không còn hiệu lực
      if (level <= 2) metaId = metaName = ''
      continue
    }
    if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      metaId = metaName = ''
      continue
    }
    if (isTableStart(line, lines[i + 1])) {
      const header = splitTableRow(line)
      const cols = new Map<Field, number>()
      header.forEach((c, idx) => {
        const field = fieldOf.get(normLabel(cellText(c)))
        if (field && !cols.has(field)) cols.set(field, idx)
      })
      const start = i
      i += 2
      const rows: { cells: string[]; line: number }[] = []
      while (i < lines.length && lines[i].trimStart().startsWith('|')) {
        rows.push({ cells: splitTableRow(lines[i]), line: i + 1 })
        i++
      }
      i--
      if (!cols.has('name') || !cols.has('type')) continue
      const get = (cells: string[], f: Field): string => {
        const idx = cols.get(f)
        return idx === undefined ? '' : cellText(cells[idx]).replace(/\n+/g, ' ')
      }
      const columns: TableColumn[] = []
      for (const { cells, line: n } of rows) {
        const name = get(cells, 'name').normalize('NFKC').trim()
        if (!name || isBlank(name)) continue
        let length = get(cells, 'length').normalize('NFKC').trim()
        let scale = get(cells, 'scale').normalize('NFKC').trim()
        if (isBlank(length)) length = ''
        if (isBlank(scale)) scale = ''
        // 桁数 "10,2" / "10.2" khi không có cột 小数
        const ps = /^(\d+)\s*[,.、]\s*(\d+)$/.exec(length)
        if (ps && !scale) [length, scale] = [ps[1], ps[2]]
        const pkCell = get(cells, 'pk').normalize('NFKC').trim()
        const pk = isYes(pkCell) || /^[1-9]\d*$/.test(pkCell) || /\bpk\b|主/i.test(pkCell)
        const notNull = cols.has('notnull')
          ? isYes(get(cells, 'notnull')) || /not\s*null/i.test(get(cells, 'notnull'))
          : cols.has('nullable')
            ? !(isYes(get(cells, 'nullable')) || /^(?:null|可|許可)$/i.test(get(cells, 'nullable').normalize('NFKC').trim()))
            : false
        const def = get(cells, 'default')
        columns.push({
          name,
          logical: get(cells, 'logical'),
          type: get(cells, 'type').normalize('NFKC').trim(),
          length,
          scale,
          pk,
          notNull,
          default: isBlank(def) ? '' : def,
          comment: get(cells, 'comment'),
          line: n,
        })
      }
      if (columns.length === 0) continue
      // Tên bảng: meta trước, rồi heading gần nhất không chung chung
      let tableName = metaId
      let logicalName = metaName
      if (!tableName && isIdent(metaName)) [tableName, logicalName] = [metaName, '']
      if (!tableName) {
        const head = [...headings].reverse().find((x) => x.text && !GENERIC_HEADING.test(x.text))?.text ?? ''
        const id = IDENT_RE.exec(head)?.[0] ?? ''
        if (id.length >= 2) {
          tableName = id
          const rest = head.replace(id, '')
          logicalName ||= /[（(]([^)）]+)[)）]/.exec(rest)?.[1].trim() ?? rest.replace(/^[\s:：()（）\-_/]+|[\s:：()（）\-_/]+$/g, '')
        } else {
          tableName = head || `table_${defs.length + 1}`
          logicalName ||= head
        }
      }
      defs.push({ source, tableName, logicalName, columns, line: start + 1 })
      metaId = metaName = ''
      continue
    }
    const m = META_RE.exec(line)
    if (m) {
      const label = normLabel(m[1])
      const value = cellText(m[2])
      if (idLabels.has(label)) metaId = value.normalize('NFKC')
      else if (nameLabels.has(label)) metaName = value
    }
  }
  return defs
}

/* ---------------------------------- DDL ---------------------------------- */

type TypeClass = 'varchar' | 'nvarchar' | 'char' | 'nchar' | 'numeric' | 'int' | 'bigint' | 'smallint' | 'date' | 'datetime' | 'timestamp' | 'boolean' | 'text'

const TYPE_CLASS: Record<string, TypeClass> = {
  VARCHAR: 'varchar', VARCHAR2: 'varchar', 'CHARACTER VARYING': 'varchar', STRING: 'varchar', 文字列: 'varchar', 可変長文字列: 'varchar', 文字: 'varchar',
  NVARCHAR: 'nvarchar', NVARCHAR2: 'nvarchar',
  CHAR: 'char', CHARACTER: 'char', 固定長文字列: 'char',
  NCHAR: 'nchar',
  NUMBER: 'numeric', NUMERIC: 'numeric', DECIMAL: 'numeric', DEC: 'numeric', 数値: 'numeric', 数字: 'numeric',
  INT: 'int', INTEGER: 'int', INT4: 'int', 整数: 'int',
  BIGINT: 'bigint', INT8: 'bigint',
  SMALLINT: 'smallint', INT2: 'smallint',
  DATE: 'date', 日付: 'date',
  DATETIME: 'datetime', DATETIME2: 'datetime', 日時: 'datetime',
  TIMESTAMP: 'timestamp', タイムスタンプ: 'timestamp',
  BOOLEAN: 'boolean', BOOL: 'boolean', BIT: 'boolean', 真偽値: 'boolean',
  TEXT: 'text', CLOB: 'text', NCLOB: 'text', テキスト: 'text',
}

// Thứ tự cột: generic, postgres, mysql, oracle, sqlserver
const TYPE_NAME: Record<TypeClass, [string, string, string, string, string]> = {
  varchar: ['VARCHAR', 'VARCHAR', 'VARCHAR', 'VARCHAR2', 'VARCHAR'],
  nvarchar: ['NVARCHAR', 'VARCHAR', 'VARCHAR', 'NVARCHAR2', 'NVARCHAR'],
  char: ['CHAR', 'CHAR', 'CHAR', 'CHAR', 'CHAR'],
  nchar: ['NCHAR', 'CHAR', 'CHAR', 'NCHAR', 'NCHAR'],
  numeric: ['NUMERIC', 'NUMERIC', 'DECIMAL', 'NUMBER', 'DECIMAL'],
  int: ['INTEGER', 'INTEGER', 'INT', 'NUMBER(10)', 'INT'],
  bigint: ['BIGINT', 'BIGINT', 'BIGINT', 'NUMBER(19)', 'BIGINT'],
  smallint: ['SMALLINT', 'SMALLINT', 'SMALLINT', 'NUMBER(5)', 'SMALLINT'],
  date: ['DATE', 'DATE', 'DATE', 'DATE', 'DATE'],
  datetime: ['TIMESTAMP', 'TIMESTAMP', 'DATETIME', 'TIMESTAMP', 'DATETIME2'],
  timestamp: ['TIMESTAMP', 'TIMESTAMP', 'TIMESTAMP', 'TIMESTAMP', 'DATETIME2'],
  boolean: ['BOOLEAN', 'BOOLEAN', 'BOOLEAN', 'NUMBER(1)', 'BIT'],
  text: ['TEXT', 'TEXT', 'TEXT', 'CLOB', 'NVARCHAR(MAX)'],
}
const SIZED: ReadonlySet<TypeClass> = new Set(['varchar', 'nvarchar', 'char', 'nchar', 'numeric'])
/** Kiểu SQL "lạ" vẫn giữ nguyên nếu đúng hình dạng (UUID, JSONB, BLOB, RAW(16)...). */
const SQL_TYPE_RE = /^[A-Za-z][A-Za-z0-9_]*(?: [A-Za-z][A-Za-z0-9_]*)*(?:\(\s*[0-9A-Za-z]+(?:\s*,\s*[0-9]+)?(?:\s+(?:BYTE|CHAR))?\s*\))?(?: [A-Za-z][A-Za-z0-9_]*)*$/

const di = (d: SqlDialect): number => SQL_DIALECTS.indexOf(d)
const num = (s: string): string => /\d+/.exec(s)?.[0] ?? ''

/** Kiểu SQL theo dialect; null nếu kiểu không phải dạng SQL (vd 時刻) → caller dùng kiểu dự phòng. */
function sqlType(col: TableColumn, d: SqlDialect): string | null {
  const m = /^(.*?)\s*(\(.*\))?$/.exec(col.type.trim()) ?? ['', '', undefined]
  const base = m[1].trim()
  let parens = m[2]
  const cls = TYPE_CLASS[base.toUpperCase().replace(/\s+/g, ' ')]
  if (!cls) return SQL_TYPE_RE.test(col.type.trim()) ? col.type.trim() : null
  const name = TYPE_NAME[cls][di(d)]
  if (!SIZED.has(cls) || name.includes('(')) return name
  if (parens) {
    // VARCHAR2(10 BYTE) chỉ hợp lệ ở Oracle
    if (d !== 'oracle') parens = parens.replace(/\s+(?:BYTE|CHAR)\s*\)/i, ')')
    const p = /^\(\s*(\d+|MAX)\s*(?:,\s*(\d+)\s*)?(\s(?:BYTE|CHAR))?\s*\)$/i.exec(parens)
    // (MAX) chỉ có ở SQL Server: dialect khác đi tiếp nhánh không độ dài bên dưới
    if (!p || !/^max$/i.test(p[1]) || d === 'sqlserver') return p ? `${name}(${p[1]}${p[2] ? ',' + p[2] : ''}${p[3] ? ' ' + p[3].trim().toUpperCase() : ''})` : name
  }
  const len = parens || /^max$/i.test(col.length) ? (d === 'sqlserver' ? 'MAX' : '') : num(col.length)
  const scale = num(col.scale)
  if (cls === 'numeric') return len ? `${name}(${len}${scale ? ',' + scale : ''})` : name
  // VARCHAR không độ dài: MySQL / Oracle / SQL Server bắt buộc (SQL Server mặc định 1)
  return len ? `${name}(${len})` : d === 'mysql' || d === 'oracle' || d === 'sqlserver' ? `${name}(255)` : name
}

const RESERVED = new Set(
  'add all alter and as asc between by case check column comment constraint create current date default delete desc distinct drop else end exists from grant group having in index insert into is key level like limit not null number of offset on option or order primary references rename row rows select session set size start table then to trigger union unique update user values view when where with'.split(' ')
)

/** Tên định danh SQL: chỉ bọc khi cần (ký tự lạ, từ khóa, bắt đầu bằng số). `a.b` an toàn giữ nguyên dạng schema.table. */
export function quoteIdent(name: string, d: SqlDialect): string {
  // `#` chỉ an toàn không bọc ở Oracle / SQL Server; MySQL coi là mở đầu chú thích
  const safe = (p: string): boolean => (d === 'oracle' || d === 'sqlserver' ? /^[A-Za-z_][A-Za-z0-9_$#]*$/ : /^[A-Za-z_][A-Za-z0-9_$]*$/).test(p) && !RESERVED.has(p.toLowerCase())
  if (name.split('.').every(safe)) return name
  if (d === 'mysql') return '`' + name.replace(/`/g, '``') + '`'
  if (d === 'sqlserver') return '[' + name.replace(/]/g, ']]') + ']'
  return '"' + name.replace(/"/g, '""') + '"'
}

/** Chuỗi SQL: nháy đơn nhân đôi; MySQL coi `\` là escape nên nhân đôi luôn. */
const sqlString = (s: string, d: SqlDialect): string => "'" + (d === 'mysql' ? s.replace(/\\/g, '\\\\') : s).replace(/'/g, "''") + "'"
const oneLine = (s: string): string => s.replace(/[\r\n]+/g, ' ').trim()
const blockComment = (s: string): string => '/* ' + oneLine(s).replace(/\*\//g, '* /').replace(/\/\*/g, '/ *') + ' */'

const SQL_FUNCS = new Set(['CURRENT_TIMESTAMP', 'CURRENT_DATE', 'CURRENT_TIME', 'LOCALTIMESTAMP', 'LOCALTIME', 'SYSDATE', 'SYSTIMESTAMP', 'CURRENT_USER', 'NULL', 'TRUE', 'FALSE'])

function sqlDefault(v: string, d: SqlDialect): string {
  const s = oneLine(v)
  // Số có số 0 đứng đầu ('01') là chuỗi mã, giữ nháy
  if (/^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s)) return s
  if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s)) return s.replace(/,/g, '')
  if (SQL_FUNCS.has(s.toUpperCase())) return s.toUpperCase()
  // Lời gọi hàm: now(), CURRENT_TIMESTAMP(6), nextval('seq')
  if (/^[A-Za-z_][A-Za-z0-9_.]*\(.*\)$/.test(s)) return s
  const quoted = /^'(.*)'$/.exec(s)
  return sqlString(quoted ? quoted[1].replace(/''/g, "'") : s, d)
}

/** CREATE TABLE cho mọi bảng (bỏ cột không có tên vật lý / trùng tên; bảng không còn cột thì bỏ). */
export function toDDL(defs: TableDef[], dialect: SqlDialect = 'generic'): string {
  const d = SQL_DIALECTS.includes(dialect) ? dialect : 'generic'
  const out: string[] = []
  for (const def of defs) {
    const seen = new Set<string>()
    const cols = def.columns.filter((c) => {
      const k = c.name.trim().toLowerCase()
      if (!k || seen.has(k)) return false
      seen.add(k)
      return true
    })
    if (cols.length === 0 || !def.tableName.trim()) continue
    const table = quoteIdent(def.tableName.trim(), d)
    const label = (c: TableColumn): string => oneLine(c.logical || c.comment)
    const lines = cols.map((c) => {
      const type = sqlType(c, d)
      const parts = [quoteIdent(c.name.trim(), d), type ?? `${d === 'oracle' ? 'VARCHAR2' : 'VARCHAR'}(${num(c.length) || 255})`]
      if (type === null) parts.push(blockComment(c.type || '?'))
      if (c.default) parts.push('DEFAULT ' + sqlDefault(c.default, d))
      if (c.notNull || c.pk) parts.push('NOT NULL')
      if (d === 'mysql' && label(c)) parts.push('COMMENT ' + sqlString(label(c), d))
      return '  ' + parts.join(' ')
    })
    const pk = cols.filter((c) => c.pk)
    if (pk.length > 0) lines.push(`  PRIMARY KEY (${pk.map((c) => quoteIdent(c.name.trim(), d)).join(', ')})`)
    const head = [def.logicalName, def.source].map(oneLine).filter(Boolean).join(' / ')
    const tableComment = d === 'mysql' && def.logicalName ? ' COMMENT=' + sqlString(oneLine(def.logicalName), d) : ''
    const block = [...(head ? ['-- ' + head] : []), `CREATE TABLE ${table} (`, lines.join(',\n'), `)${tableComment};`]
    if (d === 'postgres' || d === 'oracle') {
      if (def.logicalName) block.push(`COMMENT ON TABLE ${table} IS ${sqlString(oneLine(def.logicalName), d)};`)
      for (const c of cols) if (label(c)) block.push(`COMMENT ON COLUMN ${table}.${quoteIdent(c.name.trim(), d)} IS ${sqlString(label(c), d)};`)
    }
    out.push(block.join('\n'))
  }
  return out.length > 0 ? out.join('\n\n') + '\n' : ''
}

/* ------------------------------ ALTER TABLE ------------------------------ */

/** Kiểu SQL của cột để so và để ghi (kiểu lạ không chuẩn hóa được thì giữ chữ gốc + 桁数). */
const colType = (c: TableColumn, d: SqlDialect): string => sqlType(c, d) ?? `${d === 'oracle' ? 'VARCHAR2' : 'VARCHAR'}(${num(c.length) || 255})`
const colKey = (c: TableColumn): string => c.name.trim().toUpperCase()
const sameType = (a: TableColumn, b: TableColumn, d: SqlDialect): boolean =>
  (sqlType(a, d) ?? `${a.type}|${a.length}|${a.scale}`).toUpperCase() === (sqlType(b, d) ?? `${b.type}|${b.length}|${b.scale}`).toUpperCase()
const notNullOf = (c: TableColumn): boolean => c.notNull || c.pk

/** Định nghĩa đầy đủ một cột (dùng cho ADD và MODIFY của MySQL). */
function columnDef(c: TableColumn, d: SqlDialect): string {
  const parts = [quoteIdent(c.name.trim(), d), colType(c, d)]
  if (c.default) parts.push('DEFAULT ' + sqlDefault(c.default, d))
  if (notNullOf(c)) parts.push('NOT NULL')
  // MySQL: MODIFY / ADD thiếu COMMENT thì chú thích cột (論理名) đã có bị xóa
  const label = oneLine(c.logical || c.comment)
  if (d === 'mysql' && label) parts.push('COMMENT ' + sqlString(label, d))
  return parts.join(' ')
}

/** Câu lệnh đưa CSDL từ thiết kế cũ sang thiết kế mới, khớp bảng / cột theo tên vật lý (không phân biệt hoa thường).
 * Bảng mới: CREATE TABLE. Bảng / cột bị bỏ: DROP kèm cảnh báo mất dữ liệu. Đổi kiểu / NULL / 既定値: ALTER theo dialect.
 * Những gì không chắc (đổi khóa chính, có thể là đổi tên cột, 既定値 của SQL Server) ghi thành chú thích `-- 要確認`
 * để người đọc tự quyết, không đoán câu lệnh. '' nếu hai bản giống nhau về cấu trúc. */
const ALTER_TEXT = {
  ja: {
    check: '要確認', newTable: '新規テーブル',
    rename: (l: string, o: string, n: string) => `論理名「${l}」が同じ。列名変更 ${o} → ${n} なら ADD / DROP ではなく RENAME COLUMN を使う`,
    notNull: (c: string) => `${c} は NOT NULL で既定値なし。既存データがあると失敗する`,
    dropCol: (c: string) => `${c} のデータは削除される`,
    msDefault: (x: string) => `SQL Server の既定値は制約名つきで変更する（${x}）`,
    pk: (o: string, n: string) => `主キー変更 (${o}) → (${n})。制約名を確認して DROP / ADD PRIMARY KEY を行う`,
    dropTable: (t: string) => `テーブル ${t} が新しい設計書にない（データは削除される）`,
  },
  vi: {
    check: 'Cần xác nhận', newTable: 'Bảng mới',
    rename: (l: string, o: string, n: string) => `cùng tên logic "${l}". Nếu là đổi tên cột ${o} → ${n} thì dùng RENAME COLUMN thay cho ADD / DROP`,
    notNull: (c: string) => `${c} NOT NULL mà không có giá trị mặc định: lỗi nếu bảng đã có dữ liệu`,
    dropCol: (c: string) => `dữ liệu của ${c} sẽ bị xóa`,
    msDefault: (x: string) => `giá trị mặc định của SQL Server đổi theo tên ràng buộc (${x})`,
    pk: (o: string, n: string) => `đổi khóa chính (${o}) → (${n}). Kiểm tra tên ràng buộc rồi DROP / ADD PRIMARY KEY`,
    dropTable: (t: string) => `bảng ${t} không còn trong tài liệu mới (dữ liệu sẽ bị xóa)`,
  },
  en: {
    check: 'Check', newTable: 'New table',
    rename: (l: string, o: string, n: string) => `same logical name "${l}". If column ${o} was renamed to ${n}, use RENAME COLUMN instead of ADD / DROP`,
    notNull: (c: string) => `${c} is NOT NULL without a default: fails if the table already has rows`,
    dropCol: (c: string) => `data in ${c} will be deleted`,
    msDefault: (x: string) => `SQL Server defaults change through the constraint name (${x})`,
    pk: (o: string, n: string) => `primary key change (${o}) → (${n}). Check the constraint name, then DROP / ADD PRIMARY KEY`,
    dropTable: (t: string) => `table ${t} is not in the new document (its data will be deleted)`,
  },
}

/** Ngôn ngữ của テーブル定義 (theo tên logic bảng / cột): ja / vi / en, để chú thích ALTER cùng ngôn ngữ với tài liệu. */
export function tableDefLang(defs: TableDef[], fallback: TranslateLang = 'ja'): TranslateLang {
  const sample = defs.flatMap((t) => [t.logicalName, ...t.columns.map((c) => c.logical)]).join(' ').slice(0, 4000)
  return sample.trim() ? detectTextLang(sample) : fallback
}

export function toAlterSql(oldDefs: TableDef[], newDefs: TableDef[], dialect: SqlDialect = 'generic', lang: TranslateLang = tableDefLang(newDefs.length ? newDefs : oldDefs)): string {
  const d = SQL_DIALECTS.includes(dialect) ? dialect : 'generic'
  const T = ALTER_TEXT[lang]
  const warn = (msg: string): string => `-- ${T.check}: ${msg}`
  const byName = (defs: TableDef[]): Map<string, TableDef> => {
    const m = new Map<string, TableDef>()
    for (const t of defs) if (t.tableName.trim() && !m.has(t.tableName.trim().toUpperCase())) m.set(t.tableName.trim().toUpperCase(), t)
    return m
  }
  const olds = byName(oldDefs)
  const news = byName(newDefs)
  const out: string[] = []
  const alter = (t: string, body: string): string => `ALTER TABLE ${t} ${body};`

  for (const [key, nt] of news) {
    const ot = olds.get(key)
    if (!ot) {
      const ddl = toDDL([nt], d).trim()
      if (ddl) out.push(`-- ${T.newTable}: ${nt.tableName}\n${ddl}`)
      continue
    }
    const t = quoteIdent(nt.tableName.trim(), d)
    const oc = new Map(ot.columns.filter((c) => c.name.trim()).map((c) => [colKey(c), c]))
    const nc = new Map(nt.columns.filter((c) => c.name.trim()).map((c) => [colKey(c), c]))
    const lines: string[] = []
    const added = [...nc.values()].filter((c) => !oc.has(colKey(c)))
    const removed = [...oc.values()].filter((c) => !nc.has(colKey(c)))
    for (const c of added) {
      // Cột mới cùng 論理名 với cột bị bỏ: nhiều khả năng là đổi tên, ADD + DROP sẽ mất dữ liệu
      const twin = c.logical.trim() ? removed.find((r) => r.logical.trim() === c.logical.trim()) : undefined
      if (twin) lines.push(warn(T.rename(oneLine(c.logical), twin.name, c.name)))
      if (notNullOf(c) && !c.default) lines.push(warn(T.notNull(c.name)))
      const def = columnDef(c, d)
      lines.push(alter(t, d === 'oracle' ? `ADD (${def})` : d === 'sqlserver' ? `ADD ${def}` : `ADD COLUMN ${def}`))
    }
    for (const c of removed) {
      lines.push(warn(T.dropCol(c.name)))
      lines.push(alter(t, `DROP COLUMN ${quoteIdent(c.name.trim(), d)}`))
    }
    for (const [k, n] of nc) {
      const o = oc.get(k)
      if (!o) continue
      const col = quoteIdent(n.name.trim(), d)
      const typeChanged = !sameType(o, n, d)
      const nullChanged = notNullOf(o) !== notNullOf(n)
      const defChanged = oneLine(o.default) !== oneLine(n.default)
      if (!typeChanged && !nullChanged && !defChanged) continue
      const what = [typeChanged && `${colType(o, d)} → ${colType(n, d)}`, nullChanged && (notNullOf(n) ? 'NULL → NOT NULL' : 'NOT NULL → NULL'), defChanged && `DEFAULT ${o.default || '-'} → ${n.default || '-'}`]
        .filter(Boolean)
        .join(', ')
      lines.push(`-- ${n.name}: ${what}`)
      if (d === 'mysql') {
        // MODIFY phải ghi lại đủ định nghĩa cột
        lines.push(alter(t, `MODIFY COLUMN ${columnDef(n, d)}`))
        continue
      }
      if (d === 'oracle') {
        const parts = [typeChanged && colType(n, d), defChanged && `DEFAULT ${n.default ? sqlDefault(n.default, d) : 'NULL'}`, nullChanged && (notNullOf(n) ? 'NOT NULL' : 'NULL')].filter(Boolean)
        lines.push(alter(t, `MODIFY (${col} ${parts.join(' ')})`))
        continue
      }
      if (d === 'sqlserver') {
        if (typeChanged || nullChanged) lines.push(alter(t, `ALTER COLUMN ${col} ${colType(n, d)} ${notNullOf(n) ? 'NOT NULL' : 'NULL'}`))
        if (defChanged) lines.push(warn(T.msDefault(`DROP CONSTRAINT / ADD DEFAULT ${n.default ? sqlDefault(n.default, d) : ''} FOR ${col}`)))
        continue
      }
      // generic / postgres
      if (typeChanged) lines.push(alter(t, `ALTER COLUMN ${col} TYPE ${colType(n, d)}`))
      if (nullChanged) lines.push(alter(t, `ALTER COLUMN ${col} ${notNullOf(n) ? 'SET' : 'DROP'} NOT NULL`))
      if (defChanged) lines.push(alter(t, n.default ? `ALTER COLUMN ${col} SET DEFAULT ${sqlDefault(n.default, d)}` : `ALTER COLUMN ${col} DROP DEFAULT`))
    }
    const pk = (cols: Map<string, TableColumn>): string => [...cols.values()].filter((c) => c.pk).map((c) => c.name.trim()).join(', ')
    if (pk(oc).toUpperCase() !== pk(nc).toUpperCase()) lines.push(warn(T.pk(pk(oc) || '-', pk(nc) || '-')))
    if (lines.length > 0) out.push([`-- ${nt.tableName}${nt.logicalName ? ` (${oneLine(nt.logicalName)})` : ''}`, ...lines].join('\n'))
  }
  for (const [key, ot] of olds) {
    if (news.has(key)) continue
    out.push(`${warn(T.dropTable(ot.tableName))}\nDROP TABLE ${quoteIdent(ot.tableName.trim(), d)};`)
  }
  return out.length > 0 ? out.join('\n\n') + '\n' : ''
}

/* -------------------------------- Mermaid -------------------------------- */

/** Định danh ASCII an toàn cho Mermaid; tên có ký tự khác (tiếng Nhật...) thay bằng `prefix_n`. */
function mermaidId(name: string, prefix: string, n: number, used: Set<string>): string {
  let id = /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) ? name : name.replace(/[^A-Za-z0-9_]/g, '_')
  if (id !== name && !/[A-Za-z0-9]/.test(id)) id = `${prefix}_${n}`
  // PK / FK / UK là từ khóa của lexer Mermaid
  if (/^[0-9]/.test(id) || /^(?:pk|fk|uk)$/i.test(id)) id = `${prefix}_${id}`
  let out = id
  for (let k = 2; used.has(out.toLowerCase()); k++) out = `${id}_${k}`
  used.add(out.toLowerCase())
  return out
}
/** Kiểu thuộc tính: chữ ASCII + `(),` (ngữ pháp Mermaid), kiểu tiếng Nhật / trống thành `unknown`. */
function mermaidType(type: string): string {
  const t = type.replace(/\s+/g, '_').replace(/[^A-Za-z0-9_(),]/g, '')
  return /^[A-Za-z_]/.test(t) && /[A-Za-z0-9]/.test(t) ? t : 'unknown'
}
/** Chuỗi trong "...": Mermaid không cho `"`, `%`, `\`, xuống dòng. */
const mermaidText = (s: string): string => oneLine(s).replace(/["%\\]/g, ' ').replace(/\s+/g, ' ').trim()

/** Bảng có đúng 1 cột PK → tên cột PK (chữ thường), không thì ''. */
const singlePk = (def: TableDef): string => {
  const pk = def.columns.filter((c) => c.pk)
  return pk.length === 1 ? pk[0].name.toLowerCase() : ''
}

/** Mermaid `erDiagram`: thực thể + thuộc tính (kiểu, PK/FK, tên logic) + quan hệ FK suy ra thận trọng:
 * cột A trùng tên với PK đơn của bảng B (hoặc tên `<B>_ID`, bỏ tiền tố TBL_/M_/T_...) và không phải PK đơn của A. */
export function toErMermaid(defs: TableDef[], extra: ErRelation[] = []): string {
  const used = new Set<string>()
  const tables = defs
    .filter((d) => d.columns.length > 0)
    .map((def, i) => {
      const id = mermaidId(def.tableName, 'T', i + 1, used)
      return { def, id, pk: singlePk(def) }
    })
  const rels: string[] = []
  const fk = new Set<string>()
  for (const a of tables) {
    for (const c of a.def.columns) {
      const col = c.name.toLowerCase()
      if (c.pk && a.pk === col) continue
      for (const b of tables) {
        if (b === a || !b.pk) continue
        const bName = b.def.tableName.toLowerCase()
        const stem = bName.replace(/^(?:tbl|tb|t|m|mst|tm|tt)_/, '')
        if (col !== b.pk && col !== `${bName}_id` && col !== `${stem}_id`) continue
        const key = `${a.id}|${b.id}|${col}`
        if (fk.has(key)) continue
        fk.add(key)
        fk.add(`${a.id}|${col}`)
        rels.push(`  ${a.id} }o--|| ${b.id} : "${mermaidText(c.name) || 'fk'}"`)
      }
    }
  }
  // Quan hệ không rõ bội số: đường đứt `}o..o{`
  const idOf = new Map(tables.map((t) => [t.def.tableName.toUpperCase(), t.id]))
  for (const r of extra) {
    const a = idOf.get(r.from.toUpperCase())
    const b = idOf.get(r.to.toUpperCase())
    if (a && b && a !== b) rels.push(`  ${a} }o..o{ ${b} : "${mermaidText(r.label) || 'ref'}"`)
  }
  const lines = ['erDiagram']
  for (const { def, id } of tables) {
    const label = mermaidText([def.tableName, def.logicalName && def.logicalName !== def.tableName && `(${def.logicalName})`].filter(Boolean).join(' '))
    lines.push(`  ${id}${label && label !== id ? `["${label}"]` : ''} {`)
    const attrUsed = new Set<string>()
    def.columns.forEach((c, j) => {
      const type = mermaidType(sqlType(c, 'generic') ?? c.type)
      const name = mermaidId(c.name, 'col', j + 1, attrUsed)
      const keys = [c.pk && 'PK', fk.has(`${id}|${c.name.toLowerCase()}`) && 'FK'].filter(Boolean).join(', ')
      const comment = mermaidText([c.logical, name !== c.name && c.name].filter(Boolean).join(' / '))
      lines.push(`    ${type} ${name}${keys ? ' ' + keys : ''}${comment ? ` "${comment}"` : ''}`)
    })
    lines.push('  }')
  }
  return [...lines, ...rels].join('\n') + '\n'
}

/** JSON (2 khoảng trắng) của danh sách bảng. */
export function toJson(defs: TableDef[]): string {
  return JSON.stringify(defs, null, 2) + '\n'
}
