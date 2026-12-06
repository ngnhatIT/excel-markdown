import type { ConvertOptions, OutputMode, VerticalMergeMode } from '../../../../shared/types'
import type { FoundProjectConfig } from '../../../../shared/projectConfig'
import { MARKER_LANGS, MARKERS } from '../../../../shared/markers'
import { cn } from '../../lib/utils'
import { SidePanel } from '../../components/SidePanel'
import { btn, btnGhost, btnSm, cx, input } from '../../lib/ui'
import { useT } from '../../i18n'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent'
const segGroup = 'grid grid-cols-3 gap-1 rounded-lg border border-line-subtle bg-canvas p-[3px]'
const segBtn = cx(
  'cursor-pointer rounded-lg px-1 py-1.5 text-center text-xs font-semibold leading-tight [text-wrap:balance] transition-[background-color,color,box-shadow] duration-200 disabled:cursor-not-allowed disabled:opacity-50',
  focusRing
)
const segState = (on: boolean): string => (on ? 'active seg-on' : 'text-dim hover:bg-hover hover:text-ink')
const optRow = 'flex cursor-pointer items-start gap-2 text-[12.5px] leading-[1.45] [&_.dim]:mt-px [&_.dim]:block [&_.dim]:text-xs [&_.dim]:text-dim'
const optGroup = 'glass-chip flex flex-col gap-2 rounded-lg p-3'
const chk = 'chk size-3.5 shrink-0 cursor-pointer accent-accent disabled:cursor-not-allowed disabled:opacity-50'
const fieldCls = 'flex flex-col gap-1 mt-1 text-xs text-dim'

interface Props {
  options: ConvertOptions
  outputMode: OutputMode
  onSetOption: <K extends keyof ConvertOptions>(key: K, value: ConvertOptions[K]) => void
  onApplyPreset?: (patch: Partial<ConvertOptions>) => void
  onSetMode: (mode: OutputMode) => void
  onReset: () => void
  collapsed: boolean
  onToggleCollapsed: () => void
  width?: number
  /** x2m.json áp dụng cho thư mục xuất: tùy chọn có trong file bị khóa theo file */
  projectConfig?: FoundProjectConfig | null
  /** Có thư mục xuất mà chưa có x2m.json: cho phép tạo file mẫu */
  onCreateProjectConfig?: () => void
  onOpenProjectConfig?: (path: string) => void
}

/** Cột phải: chế độ xuất file, preset nhanh và tùy chọn convert. */
export function OptionsPanel({
  options,
  outputMode,
  onSetOption,
  onApplyPreset,
  onSetMode,
  onReset,
  collapsed,
  onToggleCollapsed,
  width,
  projectConfig,
  onCreateProjectConfig,
  onOpenProjectConfig,
}: Props): React.ReactElement {
  const t = useT()
  const locked = new Set(Object.keys(projectConfig?.config.convert ?? {}))
  const lock = (k: keyof ConvertOptions): boolean => locked.has(k)
  const vMerge: VerticalMergeMode = options.verticalMerge ?? 'repeat'
  const markerLang = options.markerLang ?? 'ja'
  const alignTables = options.alignTables === true

  // Hai mục đích khác nhau thật sự: người đọc (mặc định) và AI / RAG. Tổ hợp khác = tùy chỉnh
  const activePreset =
    options.frontMatter && options.chunkRows > 0 && options.detectTwoColTables && vMerge === 'repeat'
      ? 'rag'
      : !options.detectTwoColTables && vMerge === 'repeat' && !alignTables && !options.frontMatter && options.chunkRows === 0
        ? 'spec'
        : null

  const applyPreset = (patch: Partial<ConvertOptions>): void => {
    if (onApplyPreset) {
      onApplyPreset(patch)
      return
    }
    ;(Object.keys(patch) as (keyof ConvertOptions)[]).forEach((k) => {
      const val = patch[k]
      if (val !== undefined) onSetOption(k, val as never)
    })
  }

  return (
    <SidePanel
      collapsed={collapsed}
      onToggle={onToggleCollapsed}
      width={width}
      actions={
        <button className={cx('btn btn-sm btn-ghost', btnGhost, btnSm)} onClick={onReset} title={t('opts.resetTitle')}>
          {t('opts.reset')}
        </button>
      }
    >
      <div className="x2m-opts flex flex-col gap-2.5 px-3 pb-4 pt-3">
        {projectConfig && (
          <div className={`x2m-project-config ${optGroup} text-xs leading-[1.5]`} role="note">
            <div className="font-semibold text-ink">{t('opts.project.title')}</div>
            <div className="text-dim">{t(locked.size > 0 ? 'opts.project.locked' : 'opts.project.none')}</div>
            <div className="truncate text-faint" title={projectConfig.path}>
              {projectConfig.path}
            </div>
            {projectConfig.warnings.length > 0 && (
              <ul className="list-disc pl-4 text-warning">
                {projectConfig.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
            {onOpenProjectConfig && (
              <button
                type="button"
                className={cx('btn btn-sm btn-ghost self-start', btnGhost, btnSm)}
                onClick={() => onOpenProjectConfig(projectConfig.path)}
              >
                {t('opts.project.open')}
              </button>
            )}
          </div>
        )}
        <div className={`x2m-opt-group ${optGroup}`}>
          <div className="x2m-opt-label text-[12.5px] font-semibold tracking-[-0.005em] text-ink">{t('opts.preset')}</div>
          <div className={`x2m-presets ${segGroup} !grid-cols-2`} role="group" aria-label={t('opts.presetAria')}>
            <button
              type="button"
              disabled={locked.size > 0}
              aria-pressed={activePreset === 'spec'}
              className={cn('x2m-preset-btn', segBtn, segState(activePreset === 'spec'), activePreset === 'spec' && 'active')}
              onClick={() => applyPreset({ detectTwoColTables: false, verticalMerge: 'repeat', alignTables: false, frontMatter: false, chunkRows: 0 })}
            >
              {t('opts.preset.spec')}
            </button>
            <button
              type="button"
              disabled={locked.size > 0}
              aria-pressed={activePreset === 'rag'}
              className={cn('x2m-preset-btn', segBtn, segState(activePreset === 'rag'), activePreset === 'rag' && 'active')}
              onClick={() => applyPreset({ detectTwoColTables: true, verticalMerge: 'repeat', alignTables: false, frontMatter: true, chunkRows: 50 })}
            >
              {t('opts.preset.rag')}
            </button>
          </div>
          {/* Ghi rõ preset đang chọn làm gì (trước chỉ có tooltip nên 3 nút trông như nhau) */}
          <p className="x2m-preset-desc m-0 text-xs leading-relaxed text-dim">
            {t(activePreset === 'rag' ? 'opts.preset.ragDesc' : activePreset === 'spec' ? 'opts.preset.specDesc' : 'opts.preset.customDesc')}
          </p>
        </div>

        <div className={`x2m-opt-group ${optGroup}`}>
          <div className="x2m-opt-label text-[12.5px] font-semibold tracking-[-0.005em] text-ink">{t('opts.output')}</div>
          <label className={`x2m-radio ${optRow}`}>
            <input
              type="radio"
              className={cx('chk', chk)}
              checked={outputMode === 'per-sheet'}
              onChange={() => onSetMode('per-sheet')}
            />
            <span>
              {t('opts.perSheet')}
              <span className="dim text-dim">{t('opts.perSheetHint')}</span>
            </span>
          </label>
          <label className={`x2m-radio ${optRow}`}>
            <input
              type="radio"
              className={cx('chk', chk)}
              checked={outputMode === 'per-workbook'}
              onChange={() => onSetMode('per-workbook')}
            />
            <span>
              {t('opts.perWorkbook')}
              <span className="dim text-dim">{t('opts.perWorkbookHint')}</span>
            </span>
          </label>
        </div>

        <div className={`x2m-opt-group ${optGroup}`}>
          <div className="x2m-opt-label text-[12.5px] font-semibold tracking-[-0.005em] text-ink">{t('opts.layout')}</div>
          <label className={`x2m-check ${optRow}`}>
            <input
              type="checkbox"
              className={cx('chk', chk)}
              disabled={lock('skipDelSheets')}
              checked={options.skipDelSheets}
              onChange={(e) => onSetOption('skipDelSheets', e.target.checked)}
            />
            {t('opts.skipDel')}
          </label>
          <label className={`x2m-check ${optRow}`}>
            <input
              type="checkbox"
              className={cx('chk', chk)}
              disabled={lock('skipEmptySheets')}
              checked={options.skipEmptySheets}
              onChange={(e) => onSetOption('skipEmptySheets', e.target.checked)}
            />
            {t('opts.skipEmpty')}
          </label>
          <label className={`x2m-check ${optRow}`}>
            <input
              type="checkbox"
              className={cx('chk', chk)}
              disabled={lock('includeSheetTitle')}
              checked={options.includeSheetTitle}
              onChange={(e) => onSetOption('includeSheetTitle', e.target.checked)}
            />
            {t('opts.sheetTitle')}
          </label>
          <label className={`x2m-check ${optRow}`}>
            <input
              type="checkbox"
              className={cx('chk', chk)}
              disabled={lock('detectTwoColTables')}
              checked={options.detectTwoColTables}
              onChange={(e) => onSetOption('detectTwoColTables', e.target.checked)}
            />
            <span>
              {t('opts.twoCol')}
              <span className="dim text-dim">{t('opts.twoColHint')}</span>
            </span>
          </label>
          <label className={`x2m-check ${optRow}`}>
            <input
              type="checkbox"
              className={cx('chk', chk)}
              disabled={lock('alignTables')}
              checked={alignTables}
              onChange={(e) => onSetOption('alignTables', e.target.checked)}
            />
            <span>
              {t('opts.align')}
              <span className="dim text-dim">{t('opts.alignHint')}</span>
            </span>
          </label>
          <label className={`x2m-check ${optRow}`}>
            <input
              type="checkbox"
              className={cx('chk', chk)}
              disabled={lock('escapeMarkdown')}
              checked={options.escapeMarkdown}
              onChange={(e) => onSetOption('escapeMarkdown', e.target.checked)}
            />
            <span>
              {t('opts.escape')}
              <span className="dim text-dim">{t('opts.escapeHint')}</span>
            </span>
          </label>
        </div>

        <div className={`x2m-opt-group ${optGroup}`}>
          <div className="x2m-opt-label text-[12.5px] font-semibold tracking-[-0.005em] text-ink">{t('opts.vmerge')}</div>
          <div className={`x2m-seg-group ${segGroup}`} role="radiogroup" aria-label={t('opts.vmergeAria')}>
            <button
              type="button"
              disabled={lock('verticalMerge')}
              className={cn('x2m-seg-btn', segBtn, segState(vMerge === 'repeat'), vMerge === 'repeat' && 'active')}
              onClick={() => onSetOption('verticalMerge', 'repeat')}
              title={t('opts.vmerge.repeatTitle')}
            >
              {t('opts.vmerge.repeat')}
            </button>
            <button
              type="button"
              disabled={lock('verticalMerge')}
              className={cn('x2m-seg-btn', segBtn, segState(vMerge === 'empty'), vMerge === 'empty' && 'active')}
              onClick={() => onSetOption('verticalMerge', 'empty')}
              title={t('opts.vmerge.emptyTitle')}
            >
              {t('opts.vmerge.empty')}
            </button>
            <button
              type="button"
              disabled={lock('verticalMerge')}
              className={cn('x2m-seg-btn', segBtn, segState(vMerge === 'ditto'), vMerge === 'ditto' && 'active')}
              onClick={() => onSetOption('verticalMerge', 'ditto')}
              title={t('opts.vmerge.dittoTitle')}
            >
              {t('opts.vmerge.ditto')}
            </button>
          </div>
        </div>

        <div className={`x2m-opt-group ${optGroup}`}>
          <div className="x2m-opt-label text-[12.5px] font-semibold tracking-[-0.005em] text-ink">{t('opts.markerLang')}</div>
          <div className={`x2m-seg-group ${segGroup}`} role="radiogroup" aria-label={t('opts.markerLangTitle')} title={t('opts.markerLangTitle')}>
            {MARKER_LANGS.map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={markerLang === l}
                disabled={lock('markerLang')}
                className={cn('x2m-seg-btn', segBtn, segState(markerLang === l), markerLang === l && 'active')}
                onClick={() => onSetOption('markerLang', l)}
              >
                {MARKERS[l].shape}
              </button>
            ))}
          </div>
        </div>

        <div className={`x2m-opt-group ${optGroup}`}>
          <div className="x2m-opt-label text-[12.5px] font-semibold tracking-[-0.005em] text-ink">{t('opts.multiline')}</div>
          <label className={`x2m-radio ${optRow}`}>
            <input
              type="radio"
              className={cx('chk', chk)}
              disabled={lock('multiline')}
              checked={options.multiline === 'br'}
              onChange={() => onSetOption('multiline', 'br')}
            />
            {t('opts.multiline.br')}
          </label>
          <label className={`x2m-radio ${optRow}`}>
            <input
              type="radio"
              className={cx('chk', chk)}
              disabled={lock('multiline')}
              checked={options.multiline === 'space'}
              onChange={() => onSetOption('multiline', 'space')}
            />
            {t('opts.multiline.space')}
          </label>
        </div>

        <div className={`x2m-opt-group ${optGroup}`}>
          <div className="x2m-opt-label text-[12.5px] font-semibold tracking-[-0.005em] text-ink">{t('opts.advanced')}</div>
          <label className={`x2m-check ${optRow}`}>
            <input
              type="checkbox"
              className={cx('chk', chk)}
              disabled={lock('showFormulas')}
              checked={options.showFormulas}
              onChange={(e) => onSetOption('showFormulas', e.target.checked)}
            />
            <span>
              {t('opts.formulas')}
              <span className="dim text-dim">{t('opts.formulasHint')}</span>
            </span>
          </label>
          <label className={`x2m-check ${optRow}`}>
            <input
              type="checkbox"
              className={cx('chk', chk)}
              disabled={lock('frontMatter')}
              checked={options.frontMatter}
              onChange={(e) => onSetOption('frontMatter', e.target.checked)}
            />
            <span>
              {t('opts.frontMatter')}
              <span className="dim text-dim">{t('opts.frontMatterHint')}</span>
            </span>
          </label>
          <label className={`x2m-field ${fieldCls}`}>
            {t('opts.range')}
            <input
              type="text"
              className={cx('input', input, '!bg-canvas !text-[12.5px]')}
              value={options.range}
              placeholder={t('opts.rangePlaceholder')}
              onChange={(e) => onSetOption('range', e.target.value)}
            />
          </label>
          <label className={`x2m-field ${fieldCls}`}>
            {t('opts.chunk')}
            <input
              type="number"
              className={cx('input', input, '!bg-canvas !text-[12.5px]')}
              min={0}
              disabled={lock('chunkRows')}
              value={options.chunkRows}
              onChange={(e) => onSetOption('chunkRows', Math.max(0, Math.floor(Number(e.target.value)) || 0))}
            />
          </label>
        </div>

        {/* Việc của cả đội, làm một lần: để cuối cột, không chắn preset của người mới dùng */}
        {!projectConfig && onCreateProjectConfig && (
          <div className={`x2m-project-config ${optGroup} text-xs leading-[1.5]`} role="note">
            <div className="text-dim">{t('opts.project.createHint')}</div>
            <button type="button" className={cx('btn btn-sm self-start', btn, btnSm)} onClick={onCreateProjectConfig}>
              {t('opts.project.create')}
            </button>
          </div>
        )}

        <div className="x2m-opt-note border-t border-line pt-2.5 text-xs leading-[1.55] text-faint">
          {t('opts.note')}
        </div>
      </div>
    </SidePanel>
  )
}
