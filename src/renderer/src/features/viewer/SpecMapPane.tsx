/* Bản đồ thiết kế + 影響調査 (chế độ Đọc Markdown): 画面遷移図, ER, CRUD図, phân tích ảnh hưởng, kiểm tra nhất quán,
 * 用語集 của cả thư mục.
 * Chỉ mục lập ở main (mdv:specIndex); sơ đồ và 影響調査 tính ở đây bằng hàm thuần của shared/specIndex. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  crudMatrix,
  crudText,
  erMermaid,
  impactOf,
  impactSuggestions,
  impactCodeTerms,
  tableText,
  transitionMermaid,
  type CodeScanPayload,
  type ImpactResult,
  type SpecIndex,
  type SpecIssue,
} from '../../../../shared/specIndex'
import { glossaryMarkdown, suggestGlossary } from '../../../../shared/glossary'
import { qaLang } from '../../../../shared/qaSheet'
import { renderMermaidIn } from '../../lib/mermaid'
import { SpecGuide } from './SpecGuide'
import { SpecQa } from './SpecQa'
import { SpecCompleteness } from './SpecCompleteness'
import { compareWithDb, dbDiffMarkdown } from '../../../../shared/dbCompare'
import { ExportBar } from '../../components/ExportBar'
import { MockDialog } from '../../components/MockDialog'
import type { MockScreen } from '../../../../shared/mockScreen'
import { errMsg } from '../../lib/api'
import { btn, btnGhost, btnSm, cx, emptyBox, emptyHint, emptyP, input } from '../../lib/ui'
import { cn, copyText, toast } from '../../lib/utils'
import { IconMap, IconRefresh, IconX } from '../../components/icons'
import { t as tr, useLang, useT } from '../../i18n'

type Tab = 'flow' | 'er' | 'crud' | 'impact' | 'lint' | 'qa' | 'done' | 'glossary' | 'guide'
const TABS: Tab[] = ['flow', 'er', 'crud', 'impact', 'lint', 'qa', 'done', 'glossary', 'guide']

/** Mở tài liệu `rel` (tương đối thư mục), cuộn tới `heading` rồi tô `text`. */
export type SpecOpen = (rel: string, heading: string, text: string, line?: number) => void

interface Props {
  root: string
  onOpen: SpecOpen
  onClose: () => void
}

/** Khối Mermaid do DOM quản lý (renderMermaidIn thay node), React không đụng vào bên trong. */
function MermaidBox({ source, label, onReady }: { source: string; label: string; onReady?: (box: HTMLElement) => void }): React.ReactElement {
  const ref = useRef<HTMLDivElement | null>(null)
  const ready = useRef(onReady)
  ready.current = onReady
  useEffect(() => {
    const box = ref.current
    if (!box) return
    const pre = document.createElement('pre')
    const code = document.createElement('code')
    code.className = 'language-mermaid'
    code.textContent = source
    pre.append(code)
    box.replaceChildren(pre)
    let alive = true
    void renderMermaidIn(box, document.documentElement.dataset.theme === 'light' ? 'default' : 'dark').then(() => {
      if (alive) ready.current?.(box)
    })
    return () => {
      alive = false
    }
  }, [source])
  return <div ref={ref} className="x2m-specmap-diagram md-body full !max-w-none p-4" aria-label={label} role="group" />
}

const copyOut = async (src: string, label = tr('sm.copied')): Promise<void> => {
  const ok = await copyText(src)
  toast(ok ? tr('toast.copied', { label }) : tr('common.copyFailed'), ok ? 'ok' : 'err')
}

const issueText = (i: SpecIssue): string =>
  tr(`sm.issue.${i.code}`, { subject: i.subject, other: i.other ? `${i.other.rel}:${i.other.line}` : '', detail: i.detail ?? '' })

/* ------------------------- Xuất báo cáo 影響調査 / 整合性 ------------------------- */

const impactTitle = (r: ImpactResult): string => `${tr('sm.tab.impact')}: ${r.targets.join(', ')} (${tr(`sm.kind.${r.kind as 'table' | 'column' | 'screen'}`)})`

/** Mỗi chỗ một hàng: file, dòng, lý do, nội dung (TSV dán Excel; Markdown trong báo cáo). */
const impactRows = (r: ImpactResult): string[][] => [
  [tr('sm.export.file'), tr('sm.export.line'), tr('sm.export.reason'), tr('sm.export.content')],
  ...r.groups.flatMap((g) => g.hits.map((h) => [g.rel, String(h.line), tr(`sm.reason.${h.reason}`), h.snippet])),
]

function impactMarkdown(r: ImpactResult): string {
  const screens = r.screens.map((s) => `- ${s.relation === 'direct' ? '●' : '○'} ${s.id}${s.name ? ' ' + s.name : ''} (${tr(s.relation === 'direct' ? 'sm.screens.direct' : 'sm.screens.related')})`)
  const scr = screens.length > 0 ? [`## ${tr('sm.export.screens')}`, '', ...screens, ''] : []
  return [`# ${impactTitle(r)}`, '', ...scr, `## ${tr('sm.export.detail')}`, '', tableText(impactRows(r), 'md')].join('\n')
}

/** Lỗi trước cảnh báo (như danh sách trên màn hình). */
const sortIssues = (issues: SpecIssue[]): SpecIssue[] => [...issues].sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1))

const lintSummary = (issues: SpecIssue[]): string => {
  const errors = issues.filter((i) => i.severity === 'error').length
  return tr('sm.lint.summary', { errors, warnings: issues.length - errors })
}

const lintRows = (issues: SpecIssue[]): string[][] => [
  [tr('sm.export.severity'), tr('sm.export.content'), tr('sm.export.file'), tr('sm.export.line')],
  ...sortIssues(issues).map((i) => [tr(i.severity === 'error' ? 'sm.lint.error' : 'sm.lint.warning'), issueText(i), i.rel, String(i.line)]),
]

const lintMarkdown = (issues: SpecIssue[]): string => [`# ${tr('sm.tab.lint')}`, '', lintSummary(issues), '', tableText(lintRows(issues), 'md')].join('\n')

export function SpecMapPane({ root, onOpen, onClose }: Props): React.ReactElement {
  const t = useT()
  const [tab, setTab] = useState<Tab>('flow')
  /** Sơ đồ co vừa khung (nhìn toàn cảnh) hay cỡ chữ thật (đọc rõ, cuộn ngang) */
  const [fit, setFit] = useState(false)
  /** Mock màn hình của cả thư mục (đọc lại file ở main khi bấm) */
  const [mock, setMock] = useState<MockScreen[] | null>(null)
  const openMock = async (): Promise<void> => {
    try {
      const screens = await window.api.mockScreens(root)
      if (screens.length === 0) toast(t('mock.none'), 'err')
      else setMock(screens)
    } catch (err) {
      toast(errMsg(err), 'err')
    }
  }
  const [index, setIndex] = useState<SpecIndex | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const req = useRef(0)

  const load = useCallback(async () => {
    const id = ++req.current
    setLoading(true)
    setError('')
    try {
      const data = await window.api.specIndex(root)
      if (id === req.current) setIndex(data)
    } catch (err) {
      // Có yêu cầu mới hơn: kết quả của nó sẽ tới
      if (id === req.current && errMsg(err) !== 'E_SPECMAP_STALE') setError(errMsg(err))
    } finally {
      if (id === req.current) setLoading(false)
    }
  }, [root])
  useEffect(() => {
    void load()
  }, [load])

  const flow = useMemo(() => (index ? transitionMermaid(index) : null), [index])
  const er = useMemo(() => (index ? erMermaid(index) : null), [index])
  const crud = useMemo(() => (index ? crudMatrix(index) : null), [index])
  const [crudSel, setCrudSel] = useState<{ id: string; table: string } | null>(null)
  const selCell = crudSel ? crud?.cells[crudSel.id]?.[crudSel.table] : undefined
  const uiLang = useLang()
  const docLang = useMemo(() => (index ? qaLang(index, uiLang) : uiLang), [index, uiLang])
  const glLangs = useMemo(() => [...new Set((index?.glossary?.entries ?? []).flatMap((e) => Object.keys(e.extra ?? {})))], [index])
  const suggest = useMemo(() => (index ? suggestGlossary(index, undefined, docLang) : []), [index, docLang])
  const columns = useMemo(() => index?.tables.reduce((n, d) => n + d.columns.length, 0) ?? 0, [index])
  const errors = index?.issues.filter((i) => i.severity === 'error').length ?? 0
  const [codeScan, setCodeScan] = useState<CodeScanPayload | null>(null)
  const scanCodeFor = async (r: ImpactResult): Promise<void> => {
    try {
      const res = await window.api.scanCode(impactCodeTerms(r))
      if (res) setCodeScan(res)
    } catch (err) {
      toast(errMsg(err), 'err')
    }
  }
  const [dbReport, setDbReport] = useState<string | null>(null)
  const [dbRows, setDbRows] = useState(0)
  const compareDb = async (): Promise<void> => {
    if (!index) return
    try {
      const text = await window.api.openSchemaJson()
      if (text === null) return
      const rows = compareWithDb(index.tables, text)
      setDbRows(rows.length)
      setDbReport(dbDiffMarkdown(rows, docLang))
    } catch (err) {
      toast(err instanceof SyntaxError || (err as Error).message === 'E_BAD_SCHEMA' ? t('sm.db.bad') : errMsg(err), 'err')
    }
  }
  const saveModel = async (): Promise<void> => {
    if (!index) return
    try {
      const saved = await window.api.saveJson('design-model', JSON.stringify(index, null, 2))
      if (saved) toast(t('sm.export.saved', { path: saved }), 'ok')
    } catch (err) {
      toast(t('sm.export.saveFailed', { err: errMsg(err) }), 'err')
    }
  }
  const empty = !!index && index.screens.length === 0 && index.transitions.length === 0 && index.tables.length === 0

  /** Nút màn hình trong sơ đồ: bấm / Enter mở tài liệu định nghĩa 画面ID (Mermaid strict không cho click nên gắn tay). */
  const wireFlow = useCallback(
    (box: HTMLElement) => {
      if (!index || !flow) return
      box.querySelector('.mmd')?.removeAttribute('role')
      for (const g of Array.from(box.querySelectorAll<SVGGElement>('g.node'))) {
        const id = g.getAttribute('data-id') ?? /(?:^|-)(n\d+)(?:-\d+)?$/.exec(g.id)?.[1] ?? ''
        const screen = index.screens.find((s) => s.id === flow.ids[id])
        if (!screen) continue
        const label = screen.name ? `${screen.id} ${screen.name}` : screen.id
        g.setAttribute('tabindex', '0')
        g.setAttribute('role', 'button')
        g.setAttribute('aria-label', tr('sm.flow.open', { name: label }))
        g.classList.add('x2m-specmap-node', 'cursor-pointer')
        const open = (): void => onOpen(screen.rel, screen.heading, screen.id, screen.line)
        g.addEventListener('click', open)
        g.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            open()
          }
        })
      }
    },
    [index, flow, onOpen]
  )

  /* 影響調査 */
  const [query, setQuery] = useState('')
  const [impact, setImpact] = useState<{ q: string; r: ImpactResult } | null>(null)
  const suggestions = useMemo(() => (index ? impactSuggestions(index) : []), [index])
  useEffect(() => setCodeScan(null), [impact?.q])
  useEffect(() => setImpact((cur) => (cur && index ? { q: cur.q, r: impactOf(index, cur.q) } : null)), [index])
  const runImpact = (): void => {
    if (index && query.trim()) setImpact({ q: query.trim(), r: impactOf(index, query) })
  }

  // Thanh tab tràn (cửa sổ hẹp): mờ dần mép bị cắt để thấy là cuộn được; tab đang chọn luôn cuộn vào tầm nhìn
  const tabsRef = useRef<HTMLDivElement | null>(null)
  const [tabsCut, setTabsCut] = useState({ left: false, right: false })
  useEffect(() => {
    const el = tabsRef.current
    if (!el) return
    const check = (): void => setTabsCut({ left: el.scrollLeft > 1, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1 })
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    el.addEventListener('scroll', check)
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', check)
    }
  }, [])
  useEffect(() => {
    tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${tab}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [tab])

  const tabKeys = (e: React.KeyboardEvent): void => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    const next = TABS[(TABS.indexOf(tab) + d + TABS.length) % TABS.length]
    setTab(next)
    ;(e.currentTarget.querySelector(`[data-tab="${next}"]`) as HTMLElement | null)?.focus()
  }

  const chip = 'rounded-md bg-soft px-1.5 py-0.5 text-dim'
  const locBtn =
    'x2m-specmap-hit flex w-full cursor-pointer items-baseline gap-2 rounded-md px-2 py-1 text-left text-[12px] text-dim outline-none hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-accent'

  return (
    <main className="x2m-main x2m-specmap flex min-w-0 flex-1 flex-col overflow-hidden bg-editor" aria-label={t('sm.button')}>
      <div className="x2m-specmap-bar flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line-subtle px-3 py-1.5">
        <div
          ref={tabsRef}
          className={cn(
            'x2m-tabs flex min-w-0 max-w-full shrink items-center gap-0.5 overflow-x-auto rounded-md border border-line-subtle bg-canvas p-0.5 [scrollbar-width:none] [&>button]:shrink-0 [&>button]:whitespace-nowrap',
            tabsCut.right && !tabsCut.left && '[mask-image:linear-gradient(90deg,#000_calc(100%-28px),transparent)]',
            tabsCut.left && !tabsCut.right && '[mask-image:linear-gradient(90deg,transparent,#000_28px)]',
            tabsCut.left && tabsCut.right && '[mask-image:linear-gradient(90deg,transparent,#000_28px,#000_calc(100%-28px),transparent)]'
          )}
          role="tablist"
          aria-label={t('sm.tabs')}
          onKeyDown={tabKeys}
        >
          {TABS.map((k) => (
            <button
              key={k}
              data-tab={k}
              role="tab"
              aria-selected={tab === k}
              tabIndex={tab === k ? 0 : -1}
              className={cn(
                'x2m-tab x2m-specmap-tab inline-flex items-center gap-1.5 rounded-md px-2.5 py-[3px] text-xs font-medium text-dim transition-colors duration-300 ease-spring hover:text-ink',
                tab === k && 'active seg-on'
              )}
              onClick={() => setTab(k)}
            >
              {t(`sm.tab.${k}`)}
            </button>
          ))}
        </div>
        {index && !empty && (
          // Một hàng cao cố định: chip không vừa rơi xuống hàng 2 (bị ẩn trọn, không cắt giữa chữ); số vấn đề đứng đầu nên luôn thấy
          <span className="x2m-specmap-chips order-last flex h-[22px] basis-full min-w-0 flex-wrap items-center gap-x-1.5 gap-y-2 overflow-hidden text-xs font-medium tabular-nums [&>span]:shrink-0">
            <span className={cn('rounded-md px-1.5 py-0.5', errors > 0 ? 'bg-danger-soft text-danger' : index.issues.length > 0 ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success')}>
              {t('sm.chip.issues', { n: index.issues.length })}
            </span>
            <span className={chip}>{t('sm.chip.screens', { n: index.screens.length })}</span>
            <span className={chip}>{t('sm.chip.transitions', { n: index.transitions.length })}</span>
            <span className={chip}>{t('sm.chip.tables', { n: index.tables.length })}</span>
            <span className={chip}>{t('sm.chip.columns', { n: columns })}</span>
          </span>
        )}
        <span className="ml-auto flex shrink-0 items-center gap-1">
          {index && index.tables.length > 0 && (
            <button className={cx('x2m-specmap-db', btnGhost, btnSm)} onClick={() => void compareDb()} title={t('sm.db.title')}>
              {t('sm.db.button')}
            </button>
          )}
          {index && !empty && (
            <button className={cx('x2m-specmap-json', btnGhost, btnSm)} onClick={() => void saveModel()} title={t('sm.json.title')}>
              {t('sm.json.save')}
            </button>
          )}
          {index && index.screens.length > 0 && (
            <button className={cx('x2m-specmap-mock', btnGhost, btnSm)} onClick={() => void openMock()} title={t('mock.folderTitle')}>
              {t('mock.button')}
            </button>
          )}
          <button className={cx(btnGhost)} onClick={() => void load()} disabled={loading} title={t('sm.refresh')} aria-label={t('sm.refresh')}>
            <IconRefresh size={14} />
          </button>
          <button className={cx(btnGhost, 'x2m-specmap-close')} onClick={onClose} title={t('sm.close')} aria-label={t('sm.close')}>
            <IconX size={14} />
          </button>
        </span>
      </div>

      {index?.project && (
        <p className="m-0 border-b border-line-subtle px-3 py-1 text-xs text-dim" title={index.project.path}>
          {t('project.applied')}: <span className="text-faint">{index.project.path}</span>
          {index.project.warnings.length > 0 && <span className="block text-warning">{index.project.warnings.join(' · ')}</span>}
        </p>
      )}
      {index && (index.truncated.docs || index.truncated.refs) && (
        <p className="m-0 border-b border-line-subtle bg-warning-soft px-3 py-1 text-xs text-warning">
          {[index.truncated.docs && t('sm.truncated.docs', { n: index.docCount }), index.truncated.refs && t('sm.truncated.refs')].filter(Boolean).join(' ')}
        </p>
      )}

      <div className="x2m-specmap-body min-h-0 flex-1 overflow-auto" role="tabpanel" aria-label={t(`sm.tab.${tab}`)}>
        {dbReport !== null && (
          <section className="x2m-specmap-dbreport border-b border-line bg-soft p-4" aria-label={t('sm.db.heading')}>
            <div className="mb-2 flex items-center gap-2">
              <h2 className="m-0 text-[13px] font-semibold text-ink">{t('sm.db.heading')}</h2>
              <ExportBar md={() => dbReport} tsv={() => dbReport.split('\n').filter((l) => l.startsWith('|') && !l.startsWith('|---')).map((l) => l.slice(1, -1).split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|')).join('\t')).join('\n')} name="db-diff" label={t('sm.db.heading')} />
              <button className={cx(btnGhost, btnSm)} onClick={() => setDbReport(null)}>
                {t('sm.db.close')}
              </button>
            </div>
            {dbRows === 0 ? (
              <p className="m-0 text-xs text-success">{t('sm.db.none')}</p>
            ) : (
              <pre className="m-0 max-h-72 overflow-auto whitespace-pre-wrap rounded-md border border-line-subtle bg-[var(--code-bg)] p-3 font-mono text-xs">{dbReport}</pre>
            )}
          </section>
        )}
        {error ? (
          <div className="x2m-error m-4 rounded-lg border border-danger/30 bg-danger-soft p-4 text-sm text-danger">{error}</div>
        ) : !index ? (
          <div className={cx('x2m-loading h-full', emptyBox)}>{t('sm.loading')}</div>
        ) : empty && tab !== 'guide' ? (
          <div className={cx('x2m-empty h-full', emptyBox)}>
            <IconMap size={36} />
            <p className={cx(emptyP, 'font-semibold !text-ink')}>{t('sm.empty.title')}</p>
            <p className={cx(emptyHint, 'max-w-[60ch] leading-relaxed')}>{t('sm.empty.desc')}</p>
            <button className={cx(btn, btnSm, 'mt-2')} onClick={() => setTab('guide')}>
              {t('sm.empty.guide')}
            </button>
          </div>
        ) : tab === 'guide' ? (
          <SpecGuide index={index} onOpen={(rel) => onOpen(rel, '', '')} />
        ) : tab === 'qa' ? (
          <SpecQa index={index} onOpen={onOpen} />
        ) : tab === 'done' ? (
          <SpecCompleteness index={index} onOpen={onOpen} />
        ) : tab === 'flow' || tab === 'er' ? (
          (() => {
            const src = tab === 'flow' ? flow?.source ?? '' : er?.source ?? ''
            const has = tab === 'flow' ? index.transitions.length > 0 || index.screens.length > 0 : index.tables.length > 0
            if (!has) return <p className={cx(emptyP, 'p-6')}>{t(tab === 'flow' ? 'sm.flow.none' : 'sm.er.none')}</p>
            return (
              <div className={cn('x2m-specmap-sheet', fit && 'is-fit')}>
                <div className="flex flex-wrap items-center gap-2 border-b border-line-subtle px-4 py-2 text-xs text-faint">
                  {tab === 'flow' && <span>{t('sm.flow.hint')}</span>}
                  {(tab === 'flow' ? flow?.truncated : er?.truncated) && <span className="text-warning">{t('sm.truncated.diagram')}</span>}
                  <span className="ml-auto flex items-center gap-1">
                    <button className={cx(btnGhost, btnSm)} onClick={() => setFit((f) => !f)} aria-pressed={fit} title={t('sm.fitTitle')}>
                      {t(fit ? 'sm.actualSize' : 'sm.fit')}
                    </button>
                    <button className={cx(btnGhost, btnSm)} onClick={() => void copyOut(src)}>
                      {t('sm.copyMermaid')}
                    </button>
                  </span>
                </div>
                <MermaidBox key={tab} source={src} label={t(tab === 'flow' ? 'sm.flow.aria' : 'sm.er.aria')} onReady={tab === 'flow' ? wireFlow : undefined} />
              </div>
            )
          })()
        ) : tab === 'crud' && crud ? (
          <div className="x2m-specmap-crud x2m-specmap-sheet flex flex-col gap-3 p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-faint">
              <span className="max-w-[80ch]">{t('sm.crud.hint')}</span>
              <span className="ml-auto flex items-center gap-1">
                <button className={cx(btnGhost, btnSm)} onClick={() => void copyOut(crudText(crud, 'tsv', docLang), t('sm.crud.copied'))}>
                  {t('sm.crud.copyTsv')}
                </button>
                <button className={cx(btnGhost, btnSm)} onClick={() => void copyOut(crudText(crud, 'md', docLang), t('sm.crud.copied'))}>
                  {t('sm.crud.copyMd')}
                </button>
              </span>
            </div>
            {crud.screens.length === 0 || crud.tables.length === 0 ? (
              <p className={cx(emptyP, 'm-0')}>{t('sm.crud.none')}</p>
            ) : (
              <div className="x2m-crud-grid max-h-[60vh] overflow-auto rounded-lg border border-line-subtle">
                <table className="border-separate border-spacing-0 text-[12px]" aria-label={t('sm.crud.aria')}>
                  <thead>
                    <tr>
                      <th scope="col" className="sticky left-0 top-0 z-20 border-b border-r border-line-subtle bg-canvas px-2 py-1 text-left font-semibold text-dim">
                        {t('sm.crud.screen')}
                      </th>
                      {crud.tables.map((tb) => (
                        <th key={tb} scope="col" className="sticky top-0 z-10 whitespace-nowrap border-b border-line-subtle bg-canvas px-2 py-1 font-semibold text-dim" title={index.tables.find((x) => x.tableName === tb)?.logicalName || undefined}>
                          {tb}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {crud.screens.map((s) => (
                      <tr key={s.id}>
                        <th scope="row" className="sticky left-0 z-10 whitespace-nowrap border-r border-line-subtle bg-canvas px-2 py-1 text-left font-medium text-ink">
                          {s.id} <span className="text-dim">{s.name}</span>
                        </th>
                        {crud.tables.map((tb) => {
                          const c = crud.cells[s.id]?.[tb]
                          const on = crudSel?.id === s.id && crudSel.table === tb
                          return (
                            <td key={tb} className="border-b border-line-subtle p-0.5 text-center">
                              {c && (
                                <button
                                  className={cn(
                                    // Chữ C/R/U/D đủ lớn + nền nhạt để quét nhanh cả ma trận
                                    'x2m-crud-cell min-w-10 rounded-md px-2 py-1 text-[13px] font-semibold tracking-[0.12em] outline-none hover:brightness-110 focus-visible:outline-2 focus-visible:outline-accent',
                                    c.ops === '?' ? 'text-faint' : 'bg-accent-soft text-accent-ink',
                                    on && 'ring-2 ring-accent'
                                  )}
                                  aria-pressed={on}
                                  aria-label={t('sm.crud.cell', { screen: s.id, table: tb, ops: c.ops })}
                                  title={c.evidence.map((e) => `${e.rel}:${e.line} [${e.ops}] ${e.snippet}`).join('\n')}
                                  onClick={() => setCrudSel(on ? null : { id: s.id, table: tb })}
                                >
                                  {c.ops}
                                </button>
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {crudSel && selCell ? (
              <section className="x2m-specmap-group glass-chip rounded-lg p-2" aria-live="polite">
                <h3 className="m-0 px-2 pb-1 text-[12px] font-semibold text-ink">{t('sm.crud.cell', { screen: crudSel.id, table: crudSel.table, ops: selCell.ops })}</h3>
                {selCell.evidence.map((e) => (
                  <button key={`${e.rel}:${e.line}`} className={locBtn} onClick={() => onOpen(e.rel, e.heading, e.term, e.line)} title={t('sm.openAt', { rel: e.rel, line: e.line })}>
                    <span className="shrink-0 rounded bg-soft px-1 font-mono text-xs">{e.ops}</span>
                    <span className="shrink-0 tabular-nums text-faint">
                      {e.rel}:{e.line}
                    </span>
                    <span className="min-w-0 truncate">{e.snippet}</span>
                  </button>
                ))}
              </section>
            ) : (
              crud.screens.length > 0 && <p className={cx(emptyHint, 'm-0')}>{t('sm.crud.pick')}</p>
            )}
          </div>
        ) : tab === 'glossary' ? (
          <div className="x2m-specmap-glossary x2m-specmap-sheet flex flex-col gap-3 p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-faint">
              <span className="max-w-[80ch]">{index.glossary ? t('sm.gl.file', { rel: index.glossary.rel, n: index.glossary.entries.length }) : t('sm.gl.none')}</span>
              <span className="ml-auto flex items-center gap-1">
                {index.glossary && (
                  <button className={cx(btnGhost, btnSm)} onClick={() => index.glossary && onOpen(index.glossary.rel, '', '')}>
                    {t('sm.gl.open')}
                  </button>
                )}
                <button className={cx(btnGhost, btnSm)} disabled={suggest.length === 0} onClick={() => void copyOut(glossaryMarkdown(suggest, docLang), t('sm.tab.glossary'))} title={t('sm.gl.suggestTitle')}>
                  {t('sm.gl.copySuggest', { n: suggest.length })}
                </button>
              </span>
            </div>
            {index.glossary && index.glossary.entries.length > 0 ? (
              <div className="max-h-[65vh] overflow-auto rounded-lg border border-line-subtle">
                <table className="w-full border-separate border-spacing-0 text-[12px]">
                  <thead>
                    <tr>
                      {(['ja', 'vi', 'en'] as const).map((k) => (
                        <th key={k} scope="col" className="sticky top-0 border-b border-line-subtle bg-canvas px-2 py-1 text-left font-semibold text-dim">
                          {t(`sm.gl.${k}`)}
                        </th>
                      ))}
                      {glLangs.map((l) => (
                        <th key={'x' + l} scope="col" className="sticky top-0 border-b border-line-subtle bg-canvas px-2 py-1 text-left font-semibold text-dim">
                          {l}
                        </th>
                      ))}
                      {(['note'] as const).map((k) => (
                        <th key={k} scope="col" className="sticky top-0 border-b border-line-subtle bg-canvas px-2 py-1 text-left font-semibold text-dim">
                          {t(`sm.gl.${k}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {index.glossary.entries.map((e, k) => (
                      <tr key={k}>
                        {[e.ja, e.vi, e.en, ...glLangs.map((l) => e.extra?.[l] ?? ''), e.note].map((v, j) => (
                          <td key={j} className={cn('border-b border-line-subtle px-2 py-1', j === 0 ? 'text-ink' : 'text-dim')}>
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className={cx(emptyHint, 'm-0 max-w-[70ch] leading-relaxed')}>{t(index.glossary ? 'sm.gl.emptyFile' : 'sm.gl.hint')}</p>
            )}
          </div>
        ) : tab === 'impact' ? (
          <div className="x2m-specmap-impact x2m-specmap-sheet flex flex-col gap-3 p-4">
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                runImpact()
              }}
            >
              <input
                className={cx('x2m-specmap-query max-w-[480px]', input)}
                list="x2m-specmap-suggest"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('sm.impact.placeholder')}
                aria-label={t('sm.impact.aria')}
                maxLength={200}
                autoFocus
              />
              <datalist id="x2m-specmap-suggest">
                {suggestions.map((s) => (
                  <option key={s.value} value={s.value} label={s.label || undefined} />
                ))}
              </datalist>
              <button type="submit" className={cx(btn, btnSm)} disabled={!query.trim()}>
                {t('sm.impact.run')}
              </button>
            </form>
            {!impact ? (
              <p className={cx(emptyHint, 'm-0 max-w-[70ch] leading-relaxed')}>{t('sm.impact.hint')}</p>
            ) : impact.r.kind === 'none' ? (
              <p className={cx(emptyP, 'm-0')} aria-live="polite">
                {t('sm.impact.none', { q: impact.q })}
              </p>
            ) : (
              <div className="flex flex-col gap-3" aria-live="polite">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="x2m-specmap-summary m-0 text-[12.5px] font-semibold text-ink">
                    {t('sm.impact.summary', {
                      kind: t(`sm.kind.${impact.r.kind as 'table' | 'column' | 'screen'}`),
                      targets: impact.r.targets.join(', '),
                      docs: impact.r.groups.length,
                      hits: impact.r.groups.reduce((n, g) => n + g.hits.length, 0),
                    })}
                  </p>
                  {impactCodeTerms(impact.r).length > 0 && (
                    <button className={cx('x2m-specmap-codescan', btnGhost, btnSm)} onClick={() => void scanCodeFor(impact.r)} title={t('sm.code.title')}>
                      {t('sm.code.button')}
                    </button>
                  )}
                  <ExportBar
                    md={() => impactMarkdown(impact.r)}
                    tsv={() => tableText(impactRows(impact.r), 'tsv')}
                    name={`${t('file.impact')}_${impact.r.targets.join('_')}`}
                    label={t('sm.tab.impact')}
                  />
                </div>
                {impact.r.screens.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {impact.r.screens.map((s) => {
                      const def = index.screens.find((x) => x.id === s.id)
                      return (
                        <button
                          key={s.id}
                          className={cn('glass-chip rounded-full px-2.5 py-1 hover:bg-hover', s.relation === 'direct' ? 'text-accent-ink' : 'text-dim')}
                          onClick={() => def && onOpen(def.rel, def.heading, def.id, def.line)}
                          title={t(s.relation === 'direct' ? 'sm.screens.direct' : 'sm.screens.related')}
                        >
                          {s.relation === 'direct' ? '● ' : '○ '}
                          {s.id} {s.name}
                        </button>
                      )
                    })}
                  </div>
                )}
                {codeScan && (
                  <section className="x2m-specmap-codehits glass-chip rounded-lg p-2" aria-label={t('sm.code.heading')}>
                    <h3 className="m-0 px-2 pb-1 text-[12px] font-semibold text-ink">
                      {t('sm.code.heading')}: {codeScan.hits.length > 0 ? t('sm.code.summary', { n: codeScan.hits.length, files: codeScan.files, root: codeScan.root }) : t('sm.code.none', { files: codeScan.files })}
                    </h3>
                    {codeScan.truncated && <p className="m-0 px-2 pb-1 text-xs text-warning">{t('sm.code.truncated')}</p>}
                    {codeScan.hits.map((h, i) => (
                      <div key={i} className="flex gap-2 px-2 py-0.5 text-xs" title={`${h.rel}:${h.line}`}>
                        <span className="w-48 shrink-0 truncate font-mono text-faint">{h.rel}:{h.line}</span>
                        <span className="min-w-0 truncate">{h.snippet}</span>
                      </div>
                    ))}
                  </section>
                )}
                {impact.r.groups.map((g) => (
                  <section key={g.rel} className="x2m-specmap-group glass-chip rounded-lg p-2">
                    <h3 className="m-0 truncate px-2 pb-1 text-[12px] font-semibold text-ink" title={g.rel}>
                      {g.rel}
                    </h3>
                    {g.hits.map((h) => (
                      <button key={h.line} className={locBtn} onClick={() => onOpen(g.rel, h.heading, h.term, h.line)} title={t('sm.openAt', { rel: g.rel, line: h.line })}>
                        <span className="w-9 shrink-0 text-right tabular-nums text-faint">{h.line}</span>
                        <span className={cn('shrink-0 rounded px-1 text-xs', h.reason === 'definition' ? 'bg-accent-soft text-accent-ink' : h.reason === 'reference' ? 'bg-soft' : 'bg-warning-soft text-warning')}>
                          {t(`sm.reason.${h.reason}`)}
                        </span>
                        <span className="min-w-0 truncate">{h.snippet}</span>
                      </button>
                    ))}
                  </section>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="x2m-specmap-lint x2m-specmap-sheet flex flex-col gap-1 p-4">
            {index.issues.length === 0 ? (
              <p className={cx(emptyP, 'm-0')}>{t('sm.lint.ok')}</p>
            ) : (
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <p className="m-0 text-[12.5px] font-semibold text-ink">{lintSummary(index.issues)}</p>
                <ExportBar md={() => lintMarkdown(index.issues)} tsv={() => tableText(lintRows(index.issues), 'tsv')} name={t('file.lint')} label={t('sm.tab.lint')} />
              </div>
            )}
            {sortIssues(index.issues).map((i, k) => (
              <button key={k} className={locBtn} onClick={() => onOpen(i.rel, i.heading, i.subject, i.line)} title={t('sm.openAt', { rel: i.rel, line: i.line })}>
                <span className={cn('shrink-0 rounded px-1 text-xs font-semibold', i.severity === 'error' ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-warning')}>
                  {t(i.severity === 'error' ? 'sm.lint.error' : 'sm.lint.warning')}
                </span>
                <span className="min-w-0 flex-1 text-ink [overflow-wrap:anywhere]">{issueText(i)}</span>
                <span className="shrink-0 tabular-nums text-faint">
                  {i.rel}:{i.line}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      {mock && <MockDialog screens={mock} title={root.split(/[\\/]/).filter(Boolean).pop() ?? null} onClose={() => setMock(null)} />}
    </main>
  )
}
