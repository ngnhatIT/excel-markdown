import { estimateTokens } from '../../../shared/estimateTokens'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { marked } from 'marked'
import { buildGuideHtml, guideFileStem } from '../../../shared/guideHtml'
import { frontMatterAsCode, slugifyHeading, uniqueSlugs } from '../../../shared/mdView'
import { errMsg } from '../lib/api'
import { sanitizeHtml } from '../lib/sanitize'
import { inlineMermaid, renderMermaidIn } from '../lib/mermaid'
import { findTextRanges, setSearchHighlight } from '../lib/highlight'
import { SelectionTranslate } from './SelectionTranslate'
import { TranslateDialog } from './TranslateDialog'
import { MockDialog } from './MockDialog'
import { buildMockScreens } from '../../../shared/mockScreen'
import type { SpecProject } from '../../../shared/specIndex'
import { sectionMarkdown } from '../../../shared/translate'
import { DdlPopover, ErDialog } from './TableDefTools'
import { TestDesignDialog } from './TestDesignTools'
import { buildTestDesign } from '../../../shared/testDesign'
import { parseTableDefs, type TableDef } from '../../../shared/tableDef'
import { atxHeading, fenceAfter, isDelimRow } from '../../../shared/mdLines'
import { cn, copyText, matchHeadingText, toast } from '../lib/utils'
import { btnGhost, btnSm, cx } from '../lib/ui'
import { getLocale, LOCALES, t as tr, useLang, useT } from '../i18n'
import { IconEye, IconList, IconMarkdown, IconSplit, IconTable, IconWrap } from './icons'

/** Preview dài hơn số dòng này thì cắt, bấm "Hiện thêm" để xem hết. */
const PREVIEW_LINE_LIMIT = 300

/** Theo dõi data-theme trên <html> (App đổi khi bấm Sáng/Tối). */
function subscribeTheme(cb: () => void): () => void {
  const mo = new MutationObserver(cb)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => mo.disconnect()
}
const readTheme = (): string => document.documentElement.dataset.theme ?? 'dark'

/** Lựa chọn hiển thị nhớ giữa các lần mở (localStorage bị chặn thì dùng mặc định). */
function usePref<T extends string | boolean>(key: string, init: T, ok: (v: unknown) => v is T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [v, setV] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      const parsed: unknown = raw === null ? init : JSON.parse(raw)
      return ok(parsed) ? parsed : init
    } catch {
      return init
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v))
    } catch {
      /* bỏ qua */
    }
  }, [key, v])
  return [v, setV]
}
const isBool = (v: unknown): v is boolean => typeof v === 'boolean'
type Tab = 'rendered' | 'split' | 'source'
const isTab = (v: unknown): v is Tab => v === 'rendered' || v === 'split' || v === 'source'

/** Icon chép của nút trên khối code (chèn bằng DOM vì bản render là innerHTML) */
const COPY_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>'

interface OutlineItem {
  kind: 'heading' | 'table'
  label: string
  /** Chỉ số thứ tự trong danh sách h1..h6 hoặc table của .md-body */
  domIndex: number
  /** Nếu là bảng: lưu dữ liệu dòng/cột và mã nguồn Markdown của bảng để copy nhanh */
  mdBlock?: string
  tsvBlock?: string
  colCount?: number
  rowCount?: number
  /** Dòng (tính từ 1) của heading / header của bảng, để khớp với TableDef.line và nhảy đúng heading trùng tên */
  line?: number
}

let scrollAnim = 0
/** Cuộn `el` vào khung xem. Tự chạy hiệu ứng mượt thay cho `behavior: 'smooth'` của trình duyệt: cuộn mượt gốc đang chạy
 * không dừng được và cộng dồn vào lần nhảy kế tiếp (bấm kết quả tìm kiếm rồi Lùi / bấm link ngay là lệch cả trăm px). */
function scrollToEl(container: HTMLElement, el: Element, block: 'start' | 'center', smooth: boolean): void {
  cancelAnimationFrame(scrollAnim)
  const from = container.scrollTop
  el.scrollIntoView({ behavior: 'instant', block })
  const to = container.scrollTop
  if (!smooth || to === from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  container.scrollTop = from
  const t0 = performance.now()
  // Người dùng tự cuộn / bấm giữa chừng thì thôi
  const stop = (): void => cancelAnimationFrame(scrollAnim)
  for (const e of ['wheel', 'pointerdown', 'keydown']) container.addEventListener(e, stop, { once: true, passive: true })
  const step = (now: number): void => {
    const k = Math.min(1, (now - t0) / 260)
    container.scrollTop = from + (to - from) * (1 - (1 - k) ** 3)
    if (k < 1) scrollAnim = requestAnimationFrame(step)
  }
  scrollAnim = requestAnimationFrame(step)
}

/** Heading (phần tử DOM) chứa dòng `line` của file nguồn: đếm heading ATX ngoài khối code tới dòng đó.
 * Chỉ nhận khi chữ khớp `expect` (nguồn có heading kiểu khác làm lệch số đếm thì bỏ, dùng cách tìm theo tên). */
function headingAtLine(md: string, line: number | undefined, headings: HTMLElement[], expect: string): HTMLElement | undefined {
  if (!line || !expect) return undefined
  let n = 0
  let fence = ''
  for (const l of md.split(/\r?\n/).slice(0, line)) {
    const nf = fenceAfter(fence, l)
    if (nf !== undefined) fence = nf
    else if (!fence && atxHeading(l)) n++
  }
  const el = headings[n - 1]
  return el && matchHeadingText(el.textContent ?? '', expect) ? el : undefined
}

/** Trích xuất danh sách mục lục (Headings + Bảng) từ mã Markdown để nhảy nhanh & copy bảng. */
export function extractOutline(md: string): OutlineItem[] {
  if (!md) return []
  const lines = md.split(/\r?\n/) // file CRLF: `\r` cuối dòng làm regex heading không khớp
  let para = false // dòng trước là chữ thường của đoạn văn (để nhận heading setext `===` / `---`)
  const items: OutlineItem[] = []
  let headingIdx = 0
  let tableIdx = 0
  let i = 0
  let fence = ''
  while (i < lines.length) {
    const line = lines[i]
    // Dòng trong khối code (`# comment` của bash / SQL) không phải heading hay bảng: bỏ qua để chỉ số khớp DOM
    const nf = fenceAfter(fence, line)
    if (nf !== undefined) fence = nf
    if (nf !== undefined || fence) {
      para = false
      i++
      continue
    }
    // Heading setext (chữ rồi dòng `===` / `---`): marked dựng thành h1 / h2 nên phải đếm để chỉ số khớp DOM
    if (para && /^ {0,3}(=+|-+)\s*$/.test(line)) {
      items.push({ kind: 'heading', label: lines[i - 1].trim(), domIndex: headingIdx++ })
      para = false
      i++
      continue
    }
    para = line.trim() !== '' && !/^ {0,3}([#>|]|[-*+]\s|\d+[.)]\s| )/.test(line)
    const hMatch = /^ {0,3}(#{1,4})\s+(.+)$/.exec(line)
    if (hMatch) {
      const rawText = hMatch[2].replace(/\\([#*~_`[\]()<>|-])/g, '$1').trim()
      items.push({
        kind: 'heading',
        label: rawText,
        domIndex: headingIdx++,
        line: i + 1,
      })
      i++
      continue
    }
    // Nhận diện khối bảng Markdown: dòng bắt đầu bằng | và dòng kế tiếp là |---|
    if (
      line.startsWith('|') &&
      i + 1 < lines.length &&
      isDelimRow(lines[i + 1])
    ) {
      const line = i + 1
      const tableLines: string[] = []
      while (i < lines.length && lines[i].startsWith('|')) {
        tableLines.push(lines[i])
        i++
      }
      const parseCells = (rowLine: string): string[] =>
        rowLine
          .trim()
          .replace(/^\||\|$/g, '')
          .split(/(?<!\\)\|/)
          .map((c) =>
            c
              .trim()
              // Bỏ dấu thoát Markdown (`CUST\_CD`, `\*必須`): dán vào Excel phải ra chữ gốc
              .replace(/\\([\\`*_{}[\]()#+\-.!<>~&|])/g, '$1')
              .replace(/<br\s*\/?>/gi, ' ')
          )
      const headerCells = parseCells(tableLines[0])
      const dataRows = tableLines.slice(2).map(parseCells)
      const firstHeader = headerCells.find((c) => c !== '') ?? tr('preview.table', { n: tableIdx + 1 })
      const tsvLines = [headerCells, ...dataRows].map((r) => r.join('\t')).join('\n')
      items.push({
        kind: 'table',
        label: tr('preview.tableLabel', { name: `${firstHeader.slice(0, 22)}${firstHeader.length > 22 ? '…' : ''}` }),
        domIndex: tableIdx++,
        mdBlock: tableLines.join('\n'),
        tsvBlock: tsvLines,
        colCount: headerCells.length,
        rowCount: dataRows.length,
        line,
      })
      continue
    }
    i++
  }
  return items
}

interface Props {
  /** "file / sheet" đang xem, null nếu chưa chọn */
  title: string | null
  md: string
  loading: boolean
  error: string
  zoom: number
  onResetZoom: () => void
  /** Chữ ở thanh trên khi chưa chọn gì */
  noSelectionText?: string
  /** Chữ khi đang tải nội dung */
  loadingText?: string
  /** Chữ vùng trống khi chưa có nội dung */
  emptyText?: string
  /** Hiện ảnh: URL cho `src` của ảnh, null = bỏ ảnh. Không truyền thì không hiện ảnh. */
  resolveImage?: (src: string) => string | null
  /** Bấm link trong bản render; trả true nếu đã xử lý (không cho trình duyệt điều hướng). */
  onLinkClick?: (href: string) => boolean
  /** Bản render giãn hết chiều rộng vùng xem */
  fullWidth?: boolean
  /** Nhảy tới heading (trích dẫn AI) và/hoặc chữ `text` sau heading đó (kết quả tìm, được tô sáng) */
  scrollTarget?: ScrollTarget | null
  /** Nút đặt trước tiêu đề trên thanh preview (vd Lùi/Tiến của chế độ Đọc Markdown) */
  leading?: React.ReactNode
  /** x2m.json của thư mục đang đọc: luật nhận diện của dự án cho Mock / テスト観点表 */
  project?: SpecProject
}

export interface ScrollTarget {
  heading: string
  /** Từ khóa (cách nhau bởi khoảng trắng) cần cuộn tới và tô sáng */
  text?: string
  /** Nhảy ngay (link #anchor, Lùi/Tiến) thay vì cuộn mượt */
  instant?: boolean
  /** Dòng (từ 1) trong file nguồn: chọn đúng heading khi nhiều heading trùng tên (【処理概要】 ở mỗi màn hình) */
  line?: number
  seq: number
}

/** Thanh tab + vùng xem trước (Markdown đã render, Song song, hoặc Mã nguồn). */
/** Nút "Xuất ▾" mở danh sách thao tác; Esc / bấm ra ngoài thì đóng, phím ↑ ↓ đi giữa các mục. */
function ExportMenu({ items, disabled }: { items: { label: string; title: string; run: () => void }[]; disabled: boolean }): React.ReactElement {
  const t = useT()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent): void => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
        ref.current?.querySelector<HTMLButtonElement>('button')?.focus()
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey, true)
    ref.current?.querySelector<HTMLButtonElement>('[role=menuitem]')?.focus()
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [open])
  const move = (e: React.KeyboardEvent): void => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const list = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role=menuitem]') ?? [])
    const i = list.indexOf(document.activeElement as HTMLButtonElement)
    list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus()
  }
  return (
    <div ref={ref} className="x2m-export-menu relative">
      <button className={cx('btn btn-sm btn-ghost', btnGhost, btnSm)} disabled={disabled} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {t('preview.export')} <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-1 flex min-w-44 flex-col rounded-md border border-line bg-[var(--sheet)] p-1 shadow-pop" onKeyDown={move}>
          {items.map((it) => (
            <button
              key={it.label}
              role="menuitem"
              className="rounded px-2.5 py-1.5 text-left text-[12.5px] text-ink hover:bg-hover focus-visible:bg-hover focus-visible:outline-none"
              title={it.title}
              onClick={() => {
                setOpen(false)
                it.run()
              }}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function PreviewPane({
  title,
  md,
  loading,
  error,
  zoom,
  onResetZoom,
  noSelectionText,
  loadingText,
  emptyText,
  resolveImage,
  onLinkClick,
  fullWidth = true,
  scrollTarget,
  leading,
  project,
}: Props): React.ReactElement {
  const t = useT()
  const lang = useLang()
  const [tab, setTab] = usePref<Tab>('x2m.preview.tab', 'rendered', isTab)
  const [expanded, setExpanded] = useState(false)
  const [wrapTables, setWrapTables] = usePref('x2m.preview.wrap', true, isBool)
  const [showOutline, setShowOutline] = usePref('x2m.preview.outline', true, isBool)
  const previewRef = useRef<HTMLDivElement | null>(null)
  const outlineBarRef = useRef<HTMLDivElement | null>(null)
  const progressRef = useRef<HTMLSpanElement | null>(null)
  /** Mục lục đang đọc (chỉ số trong `outline`), -1 = trước mục đầu tiên */
  const [activeIdx, setActiveIdx] = useState(-1)
  const [showTop, setShowTop] = useState(false)

  // Đổi file mới thu gọn lại; cùng file được tải lại (đổi md) thì giữ "Hiện thêm" để không mất vị trí cuộn
  useEffect(() => {
    setExpanded(false)
  }, [title])

  const display = useMemo(() => {
    const lines = md.split('\n')
    if (expanded || lines.length <= PREVIEW_LINE_LIMIT) {
      return { md, truncated: false, hidden: 0 }
    }
    // cắt ở ranh giới dòng trống gần nhất để không xé đôi bảng
    let cut = PREVIEW_LINE_LIMIT
    while (cut > PREVIEW_LINE_LIMIT - 40 && lines[cut].trim() !== '') cut--
    if (lines[cut].trim() !== '') cut = PREVIEW_LINE_LIMIT
    return { md: lines.slice(0, cut).join('\n'), truncated: true, hidden: lines.length - cut }
  }, [md, expanded])

  const html = useMemo(() => {
    if (!display.md) return ''
    try {
      return sanitizeHtml(marked.parse(frontMatterAsCode(display.md), { breaks: false }) as string, { resolveImage })
    } catch {
      return ''
    }
  }, [display, resolveImage])

  // Khối ```mermaid -> sơ đồ SVG; vẽ lại khi đổi tab hoặc đổi giao diện sáng/tối
  const theme = useSyncExternalStore(subscribeTheme, readTheme)
  useEffect(() => {
    const root = previewRef.current
    if (!root || loading || !html.includes('language-mermaid')) return
    void renderMermaidIn(root, theme === 'light' ? 'default' : 'dark')
  }, [html, tab, theme, loading])

  // Tô sáng chỉ thuộc về bản render hiện tại
  useEffect(() => () => setSearchHighlight([]), [html, tab])

  /** seq của scrollTarget đã xử lý: đổi file sau đó không cuộn/tô lại theo mục tiêu cũ */
  const doneSeq = useRef(0)
  useEffect(() => {
    if (loading || !html || !scrollTarget || scrollTarget.seq === doneSeq.current) return
    if (tab === 'source') {
      setTab('rendered')
      return
    }
    if (display.truncated) {
      setExpanded(true)
      return
    }
    const container = previewRef.current
    if (!container) return
    const body = container.querySelector('.md-body')
    if (!body) return
    doneSeq.current = scrollTarget.seq
    const targetHeading = scrollTarget.heading.trim()
    // Không heading, không chữ: về đầu file (Lùi/Tiến tới mục không có anchor)
    if (!targetHeading && !scrollTarget.text) {
      cancelAnimationFrame(scrollAnim)
      container.scrollTo({ top: 0 })
      return
    }
    const headings = Array.from(body.querySelectorAll('h1, h2, h3, h4, h5, h6')) as HTMLElement[]
    // Slug kiểu GitHub trước (link `#anchor`), rồi mới so gần đúng (tiêu đề trích dẫn AI)
    const bySlug = targetHeading ? headings[uniqueSlugs(headings.map((h) => h.textContent ?? '')).indexOf(slugifyHeading(targetHeading))] : undefined
    const matched = headingAtLine(md, scrollTarget.line, headings, targetHeading) ?? bySlug ?? (targetHeading ? headings.find((h) => matchHeadingText(h.textContent ?? '', targetHeading)) : undefined)
    if (scrollTarget.text) {
      const ranges = findTextRanges(body, scrollTarget.text.split(/\s+/))
      setSearchHighlight(ranges)
      // Chỗ khớp đầu tiên sau heading của kết quả (không có thì chỗ đầu tiên của file)
      const after = matched
        ? ranges.find((r) => matched.compareDocumentPosition(r.startContainer) & Node.DOCUMENT_POSITION_FOLLOWING)
        : undefined
      const hit = after ?? ranges[0]
      if (hit) {
        if (hit.startContainer.parentElement) scrollToEl(container, hit.startContainer.parentElement, 'center', true)
        return
      }
    }
    if (targetHeading.toLowerCase() === 'tổng quan') {
      cancelAnimationFrame(scrollAnim)
      container.scrollTo({ top: 0 })
      return
    }
    if (matched) scrollToEl(container, matched, 'start', !scrollTarget.instant)
  }, [scrollTarget, loading, html, display.truncated, tab])

  // lang: nhãn "Bảng: ..." theo ngôn ngữ giao diện
  // Mục lục tính trên toàn văn (không phải bản đã cắt "Hiện thêm"): copy TSV/MD của bảng dài phải đủ dòng
  const outline = useMemo(() => extractOutline(md), [md, lang])
  const tablesInOutline = useMemo(() => outline.filter((x) => x.kind === 'table'), [outline])
  // テーブル定義書: bảng có cột 物理名 + 型 -> nút DDL trên chip, nút ER trên thanh xem
  const tableDefs = useMemo(() => parseTableDefs(md, title ?? '', project?.rules), [md, title, project])
  const defByLine = useMemo(() => new Map(tableDefs.map((d) => [d.line, d])), [tableDefs])
  const hasOutlineBar = outline.length > 1 || tableDefs.length > 0
  const [ddl, setDdl] = useState<{ def: TableDef; x: number; y: number } | null>(null)
  const [erOpen, setErOpen] = useState(false)
  const closeDdl = useCallback(() => setDdl(null), [])
  const closeEr = useCallback(() => setErOpen(false), [])
  // テスト観点表: nút 観点表 khi tài liệu có bảng 項目定義 thuộc một 画面
  const testTables = useMemo(() => buildTestDesign(md, { project }).tables, [md, project])
  const [testOpen, setTestOpen] = useState(false)
  const [trTarget, setTrTarget] = useState<{ source: string; label: string } | null>(null)
  const [mockOpen, setMockOpen] = useState(false)
  const closeTest = useCallback(() => setTestOpen(false), [])
  useEffect(() => {
    setDdl(null)
    setErOpen(false)
    setTestOpen(false)
  }, [title])

  const jumpToItem = useCallback((item: OutlineItem) => {
    const container = previewRef.current
    if (!container) return
    const body = container.querySelector('.md-body')
    if (!body) return
    const selector = item.kind === 'heading' ? 'h1, h2, h3, h4' : 'table'
    const targets = body.querySelectorAll(selector)
    const el = targets[item.domIndex] as HTMLElement | undefined
    if (el) {
      scrollToEl(container, el, 'start', true)
    } else if (display.truncated) {
      // Mục nằm trong phần đang ẩn: mở hết rồi nhảy sau khi render
      setExpanded(true)
      pendingJump.current = item
    }
  }, [display.truncated])
  const pendingJump = useRef<OutlineItem | null>(null)
  useEffect(() => {
    const item = pendingJump.current
    if (!item || display.truncated) return
    pendingJump.current = null
    requestAnimationFrame(() => jumpToItem(item))
  }, [display.truncated, jumpToItem])

  // Vị trí đọc (tab Đọc): mục lục sáng theo mục đang xem, thước tiến độ, nút về đầu.
  // So tọa độ màn hình của phần tử với khung cuộn (đúng cả khi zoom); chỉ đặt state khi giá trị đổi.
  useEffect(() => {
    const c = previewRef.current
    const body = c?.querySelector('.md-body')
    if (!c || !body || tab !== 'rendered' || loading) {
      setActiveIdx(-1)
      setShowTop(false)
      return
    }
    const hs = body.querySelectorAll('h1, h2, h3, h4')
    const ts = body.querySelectorAll('table')
    const els = outline.map((it) => (it.kind === 'heading' ? hs : ts)[it.domIndex] as Element | undefined)
    let raf = 0
    const update = (): void => {
      raf = 0
      const line = c.getBoundingClientRect().top + 72
      let idx = -1
      for (let i = 0; i < els.length; i++) {
        const top = els[i]?.getBoundingClientRect().top
        if (top === undefined) continue
        if (top > line) break
        idx = i
      }
      setActiveIdx(idx)
      setShowTop(c.scrollTop > c.clientHeight)
      const max = c.scrollHeight - c.clientHeight
      const bar = progressRef.current
      if (bar) {
        bar.style.transform = `scaleX(${max > 0 ? Math.min(1, c.scrollTop / max) : 0})`
        // Tài liệu vừa một màn hình: không có gì để đo
        bar.parentElement!.style.visibility = max > 8 ? '' : 'hidden'
      }
    }
    const onScroll = (): void => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    c.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      c.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [html, tab, loading, outline, display.truncated])

  // Giữ chip đang đọc trong tầm nhìn của thanh mục lục (chỉ cuộn ngang thanh, không đụng khung ngoài)
  useEffect(() => {
    const bar = outlineBarRef.current
    const chip = bar?.querySelector<HTMLElement>(`[data-idx="${activeIdx}"]`)
    if (!bar || !chip) return
    const b = bar.getBoundingClientRect()
    const r = chip.getBoundingClientRect()
    if (r.left < b.left + 16) bar.scrollLeft -= b.left + 16 - r.left
    else if (r.right > b.right - 16) bar.scrollLeft += r.right - (b.right - 16)
  }, [activeIdx])

  // Nút chép trên mỗi khối code (bỏ khối mermaid: sẽ được thay bằng sơ đồ). Chỉ icon, không chữ:
  // không lọt vào tìm kiếm / chọn chữ để dịch.
  useEffect(() => {
    const root = previewRef.current
    if (!root || loading) return
    for (const pre of root.querySelectorAll('.md-body pre')) {
      if (pre.querySelector(':scope > .x2m-code-copy, code.language-mermaid')) continue
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'x2m-code-copy'
      b.title = tr('preview.copyCode')
      b.setAttribute('aria-label', tr('preview.copyCode'))
      b.innerHTML = COPY_SVG
      pre.append(b)
    }
  }, [html, tab, loading, lang])

  const copyTableData = useCallback(async (text: string, label: string) => {
    const ok = await copyText(text)
    toast(ok ? tr('toast.copied', { label }) : tr('common.copyFailed'), ok ? 'ok' : 'err')
  }, [])

  const exportHtml = useCallback(async () => {
    if (!md) return
    try {
      // Bản xuất đứng riêng: chỉ ảnh data: còn dùng được, ảnh cục bộ không đi theo file.
      // Sơ đồ Mermaid được vẽ sẵn thành SVG (giao diện sáng) để trang xuất không cần thư viện
      const body = await inlineMermaid(
        sanitizeHtml(marked.parse(frontMatterAsCode(md), { breaks: false }) as string, {
          resolveImage: (src) => (/^data:image\//i.test(src) ? src : null),
        }),
        'default'
      )
      // Tiêu đề trang: h1 (không có thì h2) đầu tiên của bản đã render, nên không dính "# ..." trong khối code.
      const doc = new DOMParser().parseFromString(body, 'text/html')
      const docHeading = (doc.querySelector('h1') ?? doc.querySelector('h2'))?.textContent?.trim()
      const stem = guideFileStem(title)
      const saved = await window.api.saveHtml(stem, buildGuideHtml(docHeading || stem, body, { date: new Date().toLocaleDateString(getLocale()) }))
      if (saved) toast(tr('toast.htmlSaved', { path: saved }), 'ok')
    } catch (err) {
      toast(tr('toast.htmlFailed', { err: errMsg(err) }), 'err')
    }
  }, [md, title])

  const clickBody = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const codeBtn = (e.target as HTMLElement).closest('.x2m-code-copy')
      if (codeBtn) {
        const code = codeBtn.parentElement?.querySelector('code')?.textContent ?? ''
        void copyText(code).then((ok) => {
          toast(ok ? tr('toast.copied', { label: tr('preview.codeBlock') }) : tr('common.copyFailed'), ok ? 'ok' : 'err')
          if (ok) {
            codeBtn.classList.add('is-done')
            setTimeout(() => codeBtn.classList.remove('is-done'), 1200)
          }
        })
        return
      }
      if (!onLinkClick) return
      const a = (e.target as HTMLElement).closest('a')
      const href = a?.getAttribute('href')
      if (href && onLinkClick(href)) e.preventDefault()
    },
    [onLinkClick]
  )

  const stats = useMemo(() => {
    if (!md) return null
    const tables = (md.match(/^\|[-| :]+\|$/gm) || []).length
    return { lines: md.split('\n').length, chars: md.length, tables, tokens: estimateTokens(md) }
  }, [md])

  const copy = useCallback(async () => {
    if (!md) return
    const ok = await copyText(md)
    toast(tr(ok ? 'toast.mdCopied' : 'common.copyFailed'), ok ? 'ok' : 'err')
  }, [md])

  const sourceLines = useMemo(() => display.md.split('\n'), [display.md])

  return (
    <>
      {/* @container: khung rộng (@5xl) thì một hàng; hẹp hơn thì hai hàng gọn: hàng 1 = tab + các nút, hàng 2 = tên file + số liệu (không cắt tên) */}
      <div className="x2m-preview-bar @container flex min-h-10 flex-wrap items-center gap-x-1.5 gap-y-1 border-b border-line-subtle px-3 py-1 text-xs">
        <div className="x2m-tabs flex shrink-0 items-center gap-0.5 rounded-md border border-line-subtle bg-canvas p-0.5">
          <button
            className={cn(
              'x2m-tab inline-flex items-center gap-1.5 rounded-md px-2.5 py-[3px] text-xs font-medium text-dim transition-colors duration-300 ease-spring hover:text-ink',
              tab === 'rendered' && 'active seg-on'
            )}
            onClick={() => setTab('rendered')}
            title={t('preview.tab.rendered')}
          >
            <IconEye size={15} /> <span className="sr-only @4xl:not-sr-only">{t('preview.tab.rendered')}</span>
          </button>
          <button
            className={cn(
              'x2m-tab inline-flex items-center gap-1.5 rounded-md px-2.5 py-[3px] text-xs font-medium text-dim transition-colors duration-300 ease-spring hover:text-ink',
              tab === 'split' && 'active seg-on'
            )}
            onClick={() => setTab('split')}
            title={t('preview.tab.splitTitle')}
          >
            <IconSplit size={15} /> <span className="sr-only @4xl:not-sr-only">{t('preview.tab.split')}</span>
          </button>
          <button
            className={cn(
              'x2m-tab inline-flex items-center gap-1.5 rounded-md px-2.5 py-[3px] text-xs font-medium text-dim transition-colors duration-300 ease-spring hover:text-ink',
              tab === 'source' && 'active seg-on'
            )}
            onClick={() => setTab('source')}
            title={t('preview.tab.source')}
          >
            <IconMarkdown size={15} /> <span className="sr-only @4xl:not-sr-only">{t('preview.tab.source')}</span>
          </button>
        </div>
        {/* Khung hẹp: `contents` để các nút và tên file là con trực tiếp của thanh, tên file xuống hàng riêng (order-last, basis-full) */}
        <div className="x2m-preview-meta contents min-w-0 flex-1 items-center justify-end gap-1 @5xl:flex">
          {leading}
          <span className="flex-1 @5xl:hidden" />
          {title ? (
            <span className="x2m-meta-stats dim order-last min-w-0 basis-full truncate pl-1 text-dim @5xl:order-none @5xl:mr-auto @5xl:min-w-[14rem] @5xl:flex-[1_1_14rem]" title={title}>
              <strong className="x2m-meta-title font-semibold text-ink">{title}</strong>
              {stats ? ` · ${t('preview.stats', { lines: stats.lines, tables: stats.tables, chars: stats.chars.toLocaleString(LOCALES[lang]), tokens: stats.tokens.toLocaleString(LOCALES[lang]) })}` : ''}
            </span>
          ) : (
            <span className="dim order-last basis-full pl-1 text-dim @5xl:order-none @5xl:basis-auto">{noSelectionText ?? t('preview.noSheet')}</span>
          )}
          {zoom !== 1 && (
            <button className={cx('btn btn-sm btn-ghost', btnGhost, btnSm)} onClick={onResetZoom} title={t('preview.resetZoom')}>
              {Math.round(zoom * 100)}%
            </button>
          )}
          {tab !== 'source' && md && (
            <button
              className={cx('btn btn-sm btn-ghost', btnGhost, btnSm, wrapTables && 'active-pill border-accent-line bg-accent-soft text-accent-ink')}
              onClick={() => setWrapTables((w) => !w)}
              title={t(wrapTables ? 'preview.wrapOnTitle' : 'preview.wrapOffTitle')}
              aria-pressed={wrapTables}
            >
              <IconWrap size={14} /> <span className="sr-only @4xl:not-sr-only">{t(wrapTables ? 'preview.wrapOn' : 'preview.wrapOff')}</span>
            </button>
          )}
          {hasOutlineBar && tab !== 'source' && (
            <button
              className={cx('btn btn-sm btn-ghost', btnGhost, btnSm, showOutline && 'active-pill border-accent-line bg-accent-soft text-accent-ink')}
              onClick={() => setShowOutline((s) => !s)}
              title={t('preview.outlineTitle')}
              aria-pressed={showOutline}
            >
              <IconList size={14} /> {t('preview.outline', { n: outline.length })}
            </button>
          )}
          {tableDefs.length > 0 && !loading && (
            <button className={cx('x2m-er-btn btn btn-sm btn-ghost', btnGhost, btnSm)} onClick={() => setErOpen(true)} title={t('td.erTitle', { n: tableDefs.length })}>
              {t('td.er')}
            </button>
          )}
          {testTables > 0 && !loading && (
            <button className={cx('x2m-mock-btn-open btn btn-sm btn-ghost', btnGhost, btnSm)} onClick={() => setMockOpen(true)} title={t('mock.buttonTitle')}>
              {t('mock.button')}
            </button>
          )}
          {testTables > 0 && !loading && (
            <button className={cx('x2m-testdesign-btn btn btn-sm btn-ghost', btnGhost, btnSm)} onClick={() => setTestOpen(true)} title={t('tsd.btnTitle', { n: testTables })}>
              {t('tsd.btn')}
            </button>
          )}
          {/* Copy / Xuất HTML / In gom vào một menu: thanh công cụ giữ một hàng ở cửa sổ hẹp */}
          <ExportMenu
            disabled={!md || loading}
            items={[
              { label: t('common.copy'), title: t('preview.copyTitle'), run: () => void copy() },
              { label: t('preview.exportHtml'), title: t('preview.exportHtmlTitle'), run: () => void exportHtml() },
              { label: t('preview.print'), title: t('preview.printTitle'), run: () => window.print() },
            ]}
          />
        </div>
      </div>

      {showOutline && hasOutlineBar && tab !== 'source' && !loading && !error && md && (
        <div ref={outlineBarRef} className="x2m-outline-bar border-b border-line-subtle px-3 py-2 overflow-x-auto [scrollbar-width:none] [mask-image:linear-gradient(90deg,transparent,#000_14px,#000_calc(100%-14px),transparent)]" role="navigation" aria-label={t('preview.outlineAria')}>
          <div className="x2m-outline-items flex w-max items-center gap-1.5">
            {outline.map((item, idx) => (
              <div
                key={idx}
                data-idx={idx}
                className={cn('x2m-outline-chip group glass-chip inline-flex shrink-0 items-center overflow-hidden whitespace-nowrap rounded-md text-xs', item.kind === 'table' && 'is-table', idx === activeIdx && 'is-active')}
              >
                <button
                  className="x2m-outline-jump inline-flex items-center gap-1 px-2.5 py-1 text-dim transition-colors hover:bg-hover hover:text-ink"
                  aria-current={idx === activeIdx ? 'location' : undefined}
                  onClick={() => jumpToItem(item)}
                  title={
                    item.kind === 'table'
                      ? t('preview.jumpTable', { label: item.label, rows: item.rowCount ?? 0, cols: item.colCount ?? 0 })
                      : t('preview.jumpHeading', { label: item.label })
                  }
                >
                  {item.kind === 'table' && <IconTable size={12} />}
                  <span>{item.label}</span>
                  {item.kind === 'table' && (
                    <span className="x2m-outline-badge ml-1 rounded bg-line px-1 py-0.5 text-xs text-faint">
                      {item.rowCount}×{item.colCount}
                    </span>
                  )}
                </button>
                <button
                  className="x2m-outline-tr hidden border-l border-line px-1.5 py-1 text-xs font-semibold group-hover:inline-flex group-focus-within:inline-flex text-accent-ink transition-colors hover:bg-accent-soft"
                  onClick={() => setTrTarget({ label: item.label, source: item.kind === 'table' ? (item.mdBlock ?? '') : sectionMarkdown(md, item.domIndex) })}
                  title={t('tr.section')}
                  aria-label={`${t('tr.section')}: ${item.label}`}
                  lang="ja"
                >
                  訳
                </button>
                {item.kind === 'table' && item.tsvBlock && (
                  <button
                    className="x2m-outline-copy hidden border-l border-line px-1.5 py-1 text-xs font-semibold group-hover:inline-flex group-focus-within:inline-flex text-accent-ink transition-colors hover:bg-accent-soft"
                    onClick={() => void copyTableData(item.tsvBlock!, t('preview.copyTsv', { label: item.label }))}
                    title={t('preview.copyTsvTitle')}
                  >
                    TSV
                  </button>
                )}
                {item.kind === 'table' && item.mdBlock && tablesInOutline.length > 1 && (
                  <button
                    className="x2m-outline-copy hidden border-l border-line px-1.5 py-1 text-xs font-semibold group-hover:inline-flex group-focus-within:inline-flex text-accent-ink transition-colors hover:bg-accent-soft"
                    onClick={() => void copyTableData(item.mdBlock!, t('preview.copyMd', { label: item.label }))}
                    title={t('preview.copyMdTitle')}
                  >
                    MD
                  </button>
                )}
                {item.kind === 'table' && item.line !== undefined && defByLine.has(item.line) && (
                  <button
                    className="x2m-outline-copy x2m-outline-ddl hidden border-l border-line px-1.5 py-1 text-xs font-semibold group-hover:inline-flex group-focus-within:inline-flex text-accent-ink transition-colors hover:bg-accent-soft"
                    onClick={(e) => {
                      const r = e.currentTarget.getBoundingClientRect()
                      setDdl({ def: defByLine.get(item.line!)!, x: r.left, y: r.bottom + 6 })
                    }}
                    title={t('td.ddlTitle')}
                    aria-haspopup="dialog"
                  >
                    DDL
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'rendered' && md && !loading && !error && !display.truncated && (
        <div className="x2m-read-ruler" aria-hidden="true">
          <span ref={progressRef} />
        </div>
      )}

      <div
        ref={previewRef}
        className={cn('x2m-preview relative flex-1 overflow-auto p-6', tab === 'split' && 'is-split !p-4')}
        style={{ zoom }}
      >
        {loading ? (
          <div className="x2m-loading flex h-full items-center justify-center p-8 text-sm text-dim">{loadingText ?? t('common.converting')}</div>
        ) : error ? (
          <div className="x2m-error m-4 rounded-lg border border-danger/30 bg-danger-soft p-4 text-sm text-danger">{error}</div>
        ) : !md ? (
          <div className="x2m-empty flex h-full flex-col items-center justify-center gap-3 p-12 text-center text-faint">
            <IconEye size={36} />
            <p className="text-dim text-sm">{emptyText ?? t('preview.empty')}</p>
          </div>
        ) : tab === 'source' ? (
          <div className="x2m-source-wrap flex min-h-full overflow-auto rounded-lg border border-line bg-code font-mono text-xs">
            <div className="x2m-gutter flex select-none flex-col border-r border-line bg-raised/40 px-2 py-3 text-right text-faint" aria-hidden="true">
              {sourceLines.map((_, i) => (
                <span key={i}>{i + 1}</span>
              ))}
            </div>
            <pre className="x2m-source flex-1 overflow-x-auto whitespace-pre p-3 font-mono leading-relaxed text-ink outline-none">{display.md}</pre>
          </div>
        ) : tab === 'split' ? (
          <div className="x2m-split-pane grid h-full grid-cols-2 gap-4">
            <div className="x2m-split-col x2m-split-source flex flex-col overflow-hidden rounded-lg border border-line">
              <div className="x2m-split-col-head border-b border-line bg-raised px-3 py-1.5 text-xs font-semibold text-dim">{t('preview.sourceHead')}</div>
              <div className="x2m-source-wrap flex flex-1 overflow-auto bg-code font-mono text-xs">
                <div className="x2m-gutter flex select-none flex-col border-r border-line bg-raised/40 px-2 py-3 text-right text-faint" aria-hidden="true">
                  {sourceLines.map((_, i) => (
                    <span key={i}>{i + 1}</span>
                  ))}
                </div>
                <pre className="x2m-source flex-1 overflow-x-auto whitespace-pre p-3 font-mono leading-relaxed text-ink outline-none">{display.md}</pre>
              </div>
            </div>
            <div className="x2m-split-col x2m-split-rendered flex flex-col overflow-hidden rounded-lg border border-line">
              <div className="x2m-split-col-head border-b border-line bg-raised px-3 py-1.5 text-xs font-semibold text-dim">{t('preview.renderedHead')}</div>
              <div className="flex-1 overflow-auto p-4">
                <div
                  className={cn('md-body', fullWidth && 'full', wrapTables && 'wrap-cells')}
                  onClick={clickBody}
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div
            className={cn('md-body mx-auto', fullWidth && 'full', wrapTables && 'wrap-cells')}
            onClick={clickBody}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )}
        {tab === 'rendered' && showTop && (
          <div className="x2m-to-top pointer-events-none sticky bottom-0 left-0 flex h-0 items-end justify-end">
            <button
              className="pointer-events-auto mb-1 shrink-0 whitespace-nowrap rounded-md border border-line bg-[var(--sheet)] px-2.5 py-1.5 text-xs text-dim shadow-pop hover:text-ink"
              onClick={() => {
                cancelAnimationFrame(scrollAnim)
                previewRef.current?.scrollTo({ top: 0 })
              }}
              title={t('preview.toTop')}
            >
              <span aria-hidden="true">↑</span> {t('preview.toTop')}
            </button>
          </div>
        )}
      </div>
      {display.truncated && (
        <button className={cx('btn btn-sm x2m-show-more mx-auto my-3', btnGhost, btnSm)} onClick={() => setExpanded(true)}>
          {t('preview.showMore', { n: display.hidden })}
        </button>
      )}
      <SelectionTranslate containerRef={previewRef} />
      {ddl && <DdlPopover def={ddl.def} x={ddl.x} y={ddl.y} onClose={closeDdl} onCopy={(text, label) => void copyTableData(text, label)} />}
      {erOpen && <ErDialog defs={tableDefs} onClose={closeEr} onCopy={(text, label) => void copyTableData(text, label)} />}
      {mockOpen && <MockDialog screens={buildMockScreens([{ rel: title ?? 'document.md', text: md }], project)} title={title} onClose={() => setMockOpen(false)} />}
      {trTarget && trTarget.source && <TranslateDialog source={trTarget.source} label={trTarget.label} onClose={() => setTrTarget(null)} />}
      {testOpen && <TestDesignDialog md={md} title={title} project={project} onClose={closeTest} onCopy={(text, label) => void copyTableData(text, label)} />}
    </>
  )
}
