import type { SpecProject } from '../../shared/specIndex'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  DEFAULT_OPTIONS,
  type MdSearchHit,
  type RagCitation,
  type AppMode,
  type ConvertOptions,
  type ConvertResultItem,
  type OutputMode,
} from '../../shared/types'
import { hrefHash, imageUrl, resolveRelative } from '../../shared/mdView'
import { projectMetaLabels, starterProjectConfig, type FoundProjectConfig } from '../../shared/projectConfig'
import { errMsg } from './lib/api'
import { baseName, copyText, toast } from './lib/utils'
import { iconBtn } from './lib/ui'
import { AiChatPanel } from './features/ai/AiChatPanel'
import { FileList } from './features/excel2md/FileList'
import { Footer } from './components/Footer'
import { Header, ModeRail } from './components/Header'
import { MdTreeList } from './features/viewer/MdTreeList'
import { OptionsPanel } from './features/excel2md/OptionsPanel'
import { extractOutline, PreviewPane, type ScrollTarget } from './components/PreviewPane'
import { CommandPalette, type PaletteItem } from './features/viewer/CommandPalette'
import { ResultsPanel } from './components/ResultsPanel'
import { Toasts } from './components/Toasts'
import { IconX } from './components/icons'
import { useExcelConvert } from './features/excel2md/useExcelConvert'
import { EXCEL_EXT, useFiles } from './features/excel2md/useFiles'
import { joinRoot, PASTE_PATH, useMdViewer } from './features/viewer/useMdViewer'
import { ComparePane } from './features/compare/ComparePane'
import { SpecMapPane } from './features/viewer/SpecMapPane'
import { useCompare } from './features/compare/useCompare'
import { usePreview } from './features/excel2md/usePreview'
import { useShortcuts } from './hooks/useShortcuts'
import { isAccent, normScale, type Accent } from './lib/appearance'
import { detectLang, getLang, isLang, setLang, t as tr, useT, type Lang } from './i18n'

/** Cửa sổ hẹp hơn thì cột phải tự thu gọn (px) */
const NARROW_WINDOW = 1200

/** Gợi ý khi thả nhầm loại file so với chế độ đang chọn (không tự chuyển chế độ). */
const hintExcelFile = (): string => tr('app.hint.excelFile')
const hintMdFile = (): string => tr('app.hint.mdFile')
const MD_EXT = /\.(md|markdown)$/i

/** `**chữ**` trong câu dịch -> <b>chữ</b> (onboarding). */
const withBold = (s: string): React.ReactNode[] => s.split('**').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))

/** Theme mặc định lần đầu chạy: theo OS thay vì cứng dark. */
function systemTheme(): 'dark' | 'light' {
  try {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

/** decodeURIComponent không ném với chuỗi % hỏng (link do người viết tài liệu gõ tay). */
const safeDecode = (s: string): string => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/** File mở đầu tiên của một thư mục tài liệu: README / index gần gốc nhất, không có thì file đầu danh sách */
const homeFile = (files: string[]): string =>
  files.filter((f) => /(^|[\\/])(readme|index)\.md$/i.test(f)).sort((x, y) => x.length - y.length)[0] ?? files[0]

/** Người dùng mới / bấm Mặc định: nhãn 〔…〕 theo ngôn ngữ giao diện; tùy chọn đã lưu từ bản cũ (không có markerLang) giữ 'ja' như trước */
const freshOptions = (): ConvertOptions => ({ ...DEFAULT_OPTIONS, markerLang: getLang() })

export default function App(): React.ReactElement {
  const t = useT()
  const [options, setOptions] = useState<ConvertOptions>(freshOptions)
  const [outputMode, setOutputMode] = useState<OutputMode>('per-sheet')
  const [outDir, setOutDir] = useState<string>('')
  /** x2m.json của thư mục xuất: tùy chọn trong file đè lên tùy chọn của người dùng (không ghi vào store) */
  const [projectCfg, setProjectCfg] = useState<FoundProjectConfig | null>(null)
  useEffect(() => {
    let live = true
    if (!outDir) setProjectCfg(null)
    else
      window.api.configFind(outDir).then(
        (c) => live && setProjectCfg(c),
        () => live && setProjectCfg(null)
      )
    return () => {
      live = false
    }
  }, [outDir])
  /** x2m.json của thư mục đang đọc (Đọc Markdown): luật dự án cho Mock / テスト観点表 của file đang xem */
  const [viewerProject, setViewerProject] = useState<SpecProject | undefined>(undefined)
  const effectiveOptions = useMemo(
    () => (projectCfg ? { ...options, ...projectCfg.config.convert, metaLabels: projectMetaLabels(projectCfg.config.rules) } : options),
    [options, projectCfg]
  )
  const [recentDirs, setRecentDirs] = useState<string[]>([])
  const [theme, setTheme] = useState<'dark' | 'light'>(systemTheme)
  const [projects, setProjects] = useState<string[]>([])
  const [accent, setAccent] = useState<Accent>('indigo')
  const [uiScale, setUiScale] = useState(1)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [selFileId, setSelFileId] = useState<string | null>(null)
  const [selSheet, setSelSheet] = useState<string | null>(null)
  /** Dùng chung cho cả 2 chế độ convert: main từ chối lần convert thứ hai khi đang chạy */
  const [converting, setConverting] = useState(false)
  const [results, setResults] = useState<ConvertResultItem[] | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [sheetFilter, setSheetFilter] = useState('')
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [appMode, setAppMode] = useState<AppMode>('excel2md')
  /** Cột Tùy chọn bên phải và cột File bên trái (thu gọn & độ rộng kéo giãn) */
  const [sideCollapsed, setSideCollapsed] = useState(false)
  const [leftCollapsed, setLeftCollapsed] = useState(false)
  const [leftWidth, setLeftWidth] = useState(300)
  const [rightWidth, setRightWidth] = useState(304)
  // onUp cần giá trị mới nhất sau khi kéo (closure của startResize giữ giá trị lúc bắt đầu)
  const widthRef = useRef({ left: 300, right: 304 })
  widthRef.current = { left: leftWidth, right: rightWidth }
  const [scrollTarget, setScrollTarget] = useState<ScrollTarget | null>(null)
  /** Bản đồ thiết kế + 影響調査 thay vùng xem của chế độ Đọc Markdown */
  const [specMapOpen, setSpecMapOpen] = useState(false)

  const persist = useCallback((key: string, value: unknown) => {
    window.api.storeSet(key, value).catch(() => undefined)
  }, [])

  const {
    files,
    setSavedChecks,
    addPaths,
    removeFile: dropFile,
    restoreFiles,
    toggleFileSheets,
    toggleSheet,
    reloadSheets,
    relistAll,
  } = useFiles(effectiveOptions.skipDelSheets, persist)

  const viewer = useMdViewer(persist)
  const compare = useCompare()

  /* ------------------------------- theme/store ------------------------------ */
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])
  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accent)
  }, [accent])
  useEffect(() => {
    window.api.setUiZoom(uiScale)
  }, [uiScale])

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const [th, d, o, m, sc, am, lg] = await Promise.all([
          window.api.storeGet<'dark' | 'light'>('theme'),
          window.api.storeGet<string>('outDir'),
          window.api.storeGet<ConvertOptions>('options'),
          window.api.storeGet<OutputMode>('outputMode'),
          window.api.storeGet<Record<string, string[]>>('checkedSheets'),
          window.api.storeGet<AppMode>('mode'),
          window.api.storeGet<string>('lang'),
        ])
        if (!alive) return
        setLang(isLang(lg) ? lg : detectLang())
        if (th === 'dark' || th === 'light') setTheme(th)
        window.api.storeGet<string[]>('projectDirs').then((r) => { if (Array.isArray(r)) setProjects(r.filter((x) => typeof x === 'string').slice(0, 8)) }).catch(() => undefined)
        window.api.storeGet<string>('accent').then((v) => { if (isAccent(v)) setAccent(v) }).catch(() => undefined)
        window.api.storeGet<number>('uiScale').then((v) => setUiScale(normScale(v))).catch(() => undefined)
        if (d) setOutDir(d)
        window.api
          .storeGet<string[]>('recentDirs')
          .then((r) => {
            if (Array.isArray(r)) setRecentDirs(r.filter((x) => typeof x === 'string').slice(0, 5))
          })
          .catch(() => undefined)
        if (o) setOptions({ ...DEFAULT_OPTIONS, ...o })
        if (m === 'per-sheet' || m === 'per-workbook') setOutputMode(m)
        if (sc && typeof sc === 'object') setSavedChecks(sc)
        if ((am === 'excel2md' || am === 'mdview' || am === 'compare') && !openedByOs.current) setAppMode(am)
      } catch {
        /* bỏ qua: dùng mặc định */
      }
    })()
    return () => {
      alive = false
    }
    // chỉ nạp một lần khi mở app
  }, [])

  // Cột Tùy chọn thu gọn + thư mục/file Đọc Markdown lần trước (thư mục đã mất thì bỏ qua, không báo lỗi)
  const { openFolder: viewerOpenFolder, select: viewerSelect, openFiles: viewerOpenFiles } = viewer
  /** Hệ điều hành vừa yêu cầu mở file (Open with, kéo vào exe, dòng lệnh): việc khôi phục phiên trước không được đè lên */
  const openedByOs = useRef(false)
  /** Người dùng mở thư mục: mở luôn README / index (gần gốc nhất), không có thì file đầu, để khung đọc không trống */
  const openFolderAndRead = useCallback(
    async (dir: string): Promise<void> => {
      const files = await viewerOpenFolder(dir)
      if (files?.length) void viewerSelect(homeFile(files))
    },
    [viewerOpenFolder, viewerSelect]
  )
  useEffect(() => {
    window.api
      .storeGet<boolean>('sideCollapsed')
      .then((c) => setSideCollapsed(c === true))
      .catch(() => undefined)
    // Độ rộng cột trái/phải và trạng thái thu gọn cột trái (ngoài khoảng cho phép thì bỏ qua)
    const num = (v: unknown, min: number, max: number): number | null =>
      typeof v === 'number' && v >= min && v <= max ? v : null
    window.api.storeGet<number>('leftWidth').then((v) => { const w = num(v, 220, 520); if (w) setLeftWidth(w) }).catch(() => undefined)
    window.api.storeGet<number>('rightWidth').then((v) => { const w = num(v, 240, 500); if (w) setRightWidth(w) }).catch(() => undefined)
    window.api.storeGet<boolean>('leftCollapsed').then((c) => setLeftCollapsed(c === true)).catch(() => undefined)
    ;(async () => {
      try {
        const [root, file] = await Promise.all([
          window.api.storeGet<string>('viewerRoot'),
          window.api.storeGet<string>('viewerFile'),
        ])
        if (typeof root !== 'string' || root === '') return
        const files = await viewerOpenFolder(root, true)
        if (files?.length && !openedByOs.current) void viewerSelect(typeof file === 'string' && files.includes(file) ? file : homeFile(files))
      } catch {
        /* bỏ qua: bắt đầu với chế độ đọc trống */
      }
    })()
  }, [viewerOpenFolder, viewerSelect])

  // Cửa sổ hẹp: cột phải (Tùy chọn / Trợ lý AI) tự thu gọn để khung đọc đủ chỗ. Không ghi vào cài đặt; người dùng mở lại
  // thì giữ mở cho tới khi cửa sổ đổi cỡ qua ngưỡng lần nữa.
  const [autoSide, setAutoSide] = useState(() => window.innerWidth < NARROW_WINDOW)
  useEffect(() => {
    let wasNarrow = window.innerWidth < NARROW_WINDOW
    const onResize = (): void => {
      const n = window.innerWidth < NARROW_WINDOW
      if (n !== wasNarrow) setAutoSide(n)
      wasNarrow = n
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  /** Chế độ tập trung (Ctrl+\): ẩn cả hai cột bên, không lưu; bấm nút mở cột nào thì thoát chế độ, cột trở về trạng thái cũ */
  const [focusMode, setFocusMode] = useState(false)
  const sideHidden = sideCollapsed || autoSide || focusMode
  const leftHidden = leftCollapsed || focusMode

  const toggleSide = useCallback(() => {
    if (focusMode) {
      setFocusMode(false)
      return
    }
    if (sideHidden) {
      setAutoSide(false)
      if (sideCollapsed) {
        setSideCollapsed(false)
        persist('sideCollapsed', false)
      }
    } else {
      setSideCollapsed(true)
      persist('sideCollapsed', true)
    }
  }, [persist, sideHidden, sideCollapsed, focusMode])

  const toggleLeft = useCallback(() => {
    if (focusMode) {
      setFocusMode(false)
      return
    }
    setLeftCollapsed((c) => {
      persist('leftCollapsed', !c)
      return !c
    })
  }, [persist, focusMode])

  // Thư mục tài liệu đang mở thành "dự án gần đây" (tối đa 8) để đổi nhanh giữa nhiều dự án
  const viewerRoot = viewer.root
  useEffect(() => {
    if (!viewerRoot) return
    setProjects((prev) => {
      if (prev[0] === viewerRoot) return prev
      const next = [viewerRoot, ...prev.filter((x) => x !== viewerRoot)].slice(0, 8)
      persist('projectDirs', next)
      return next
    })
  }, [viewerRoot, persist])

  const startResize = useCallback(
    (side: 'left' | 'right', e: React.MouseEvent<HTMLDivElement>) => {
      e.preventDefault()
      const startX = e.clientX
      const startW = side === 'left' ? leftWidth : rightWidth
      const onMove = (ev: MouseEvent): void => {
        const delta = ev.clientX - startX
        if (side === 'left') {
          setLeftWidth(Math.min(520, Math.max(220, startW + delta)))
        } else {
          setRightWidth(Math.min(500, Math.max(240, startW - delta)))
        }
      }
      const onUp = (): void => {
        persist(side === 'left' ? 'leftWidth' : 'rightWidth', side === 'left' ? widthRef.current.left : widthRef.current.right)
        window.removeEventListener('mousemove', onMove)
        window.removeEventListener('mouseup', onUp)
        document.body.style.cursor = ''
      }
      document.body.style.cursor = 'col-resize'
      window.addEventListener('mousemove', onMove)
      window.addEventListener('mouseup', onUp)
    },
    [leftWidth, rightWidth, persist]
  )

  // Nhấp đúp thanh kéo: về độ rộng mặc định
  const resetWidth = useCallback(
    (side: 'left' | 'right') => {
      if (side === 'left') {
        setLeftWidth(300)
        persist('leftWidth', 300)
      } else {
        setRightWidth(304)
        persist('rightWidth', 304)
      }
    },
    [persist]
  )

  const addPathsRef = useRef(addPaths)
  addPathsRef.current = addPaths
  const appModeRef = useRef(appMode)
  appModeRef.current = appMode
  const viewerOpenFilesRef = useRef(viewerOpenFiles)
  viewerOpenFilesRef.current = viewerOpenFiles
  // File mở bằng app: Markdown -> chế độ Đọc Markdown; Excel -> luôn vào danh sách Excel
  useEffect(
    () =>
      window.api.onOpenFiles((paths) => {
        openedByOs.current = true
        const md = paths.filter((p) => MD_EXT.test(p))
        const excel = paths.filter((p) => !MD_EXT.test(p))
        if (md.length > 0) {
          setAppMode('mdview')
          persist('mode', 'mdview')
          viewerOpenFilesRef.current(md)
        }
        if (excel.length === 0) return
        void addPathsRef.current(excel)
        if (md.length === 0 && appModeRef.current !== 'excel2md') toast(hintExcelFile(), 'err')
      }),
    [persist]
  )

  useEffect(() => {
    window.api
      .storeGet<boolean>('onboardingSeen')
      .then((seen) => {
        if (!seen) setShowOnboarding(true)
      })
      .catch(() => undefined)
  }, [])

  const changeAppMode = useCallback(
    (m: AppMode) => {
      setAppMode(m)
      persist('mode', m)
    },
    [persist]
  )

  const changeLang = useCallback(
    (l: Lang) => {
      setLang(l)
      persist('lang', l)
    },
    [persist]
  )

  const toggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    persist('theme', next)
  }, [theme, persist])

  /* -------------------------------- files ---------------------------------- */
  const pickFiles = useCallback(async () => {
    try {
      await addPaths(await window.api.openExcelFiles())
    } catch (err) {
      toast(errMsg(err), 'err')
    }
  }, [addPaths])

  const pickViewerFolder = useCallback(async () => {
    try {
      const dir = await window.api.openMarkdownFolder()
      if (dir) await openFolderAndRead(dir)
    } catch (err) {
      toast(errMsg(err), 'err')
    }
  }, [openFolderAndRead])

  const pickViewerFiles = useCallback(async () => {
    try {
      viewerOpenFiles(await window.api.openMarkdownFiles())
    } catch (err) {
      toast(errMsg(err), 'err')
    }
  }, [viewerOpenFiles])

  /** Thả file: chỉ nhận loại file của chế độ đang chọn, loại kia chỉ gợi ý chuyển chế độ.
   * Chế độ Đọc Markdown: file .md mở để xem, thứ khác thử mở như thư mục. */
  const dropPaths = useCallback(
    (paths: string[]) => {
      if (appMode === 'compare') {
        if (compare.addPaths(paths) === 0) toast(t('compare.unsupported'), 'err')
        return
      }
      if (appMode === 'mdview') {
        if (paths.some((p) => EXCEL_EXT.test(p))) toast(hintExcelFile(), 'err')
        viewerOpenFiles(paths.filter((p) => MD_EXT.test(p)))
        const dir = paths.find((p) => !MD_EXT.test(p) && !EXCEL_EXT.test(p))
        // Thả kèm file .md: giữ file người dùng vừa thả, chỉ nạp cây thư mục
        if (dir) void (paths.some((p) => MD_EXT.test(p)) ? viewerOpenFolder(dir) : openFolderAndRead(dir))
        return
      }
      if (paths.some((p) => MD_EXT.test(p))) toast(hintMdFile(), 'err')
      const rest = paths.filter((p) => !MD_EXT.test(p))
      if (rest.length > 0) void addPaths(rest)
    },
    [appMode, addPaths, viewerOpenFiles, viewerOpenFolder, openFolderAndRead, compare]
  )

  const removeFile = useCallback(
    (id: string) => {
      dropFile(id)
      if (selFileId === id) {
        setSelFileId(null)
        setSelSheet(null)
      }
    },
    [dropFile, selFileId]
  )

  const clearAllFiles = useCallback(() => {
    const removed = files
    for (const f of removed) dropFile(f.id)
    setSelFileId(null)
    setSelSheet(null)
    setResults(null)
    toast(t('toast.excel.cleared', { n: removed.length }), 'ok', { label: t('common.undo'), onClick: () => restoreFiles(removed) })
  }, [files, dropFile, restoreFiles])

  const toggleExpanded = useCallback((id: string) => {
    setExpanded((p) => ({ ...p, [id]: !(p[id] ?? false) }))
  }, [])

  // chọn mặc định file/sheet đầu tiên khi có dữ liệu
  useEffect(() => {
    if (selFileId) return
    const first = files.find((f) => f.sheets.length > 0)
    if (first) {
      setSelFileId(first.id)
      setSelSheet(first.sheets[0].name)
      setExpanded((prev) => ({ ...prev, [first.id]: true }))
    }
  }, [files, selFileId])

  const selFile = useMemo(() => files.find((f) => f.id === selFileId) ?? null, [files, selFileId])

  const selectSheet = useCallback((fileId: string, sheetName: string) => {
    setSelFileId(fileId)
    setSelSheet(sheetName)
    setExpanded((prev) => ({ ...prev, [fileId]: true }))
    setResults(null)
  }, [])

  const moveSheet = useCallback(
    (dir: 1 | -1) => {
      if (!selFile || !selSheet) return
      const names = selFile.sheets.map((x) => x.name)
      const next = names[names.indexOf(selSheet) + dir]
      if (next) selectSheet(selFile.id, next)
    },
    [selFile, selSheet, selectSheet]
  )

  const preview = usePreview(selFile, selSheet, effectiveOptions)

  // skipDelSheets đổi (người dùng chỉnh, preset, đặt lại, hoặc x2m.json của thư mục xuất): nạp lại danh sách sheet
  const lastSkipDel = useRef(effectiveOptions.skipDelSheets)
  useEffect(() => {
    if (lastSkipDel.current === effectiveOptions.skipDelSheets) return
    lastSkipDel.current = effectiveOptions.skipDelSheets
    void relistAll(effectiveOptions.skipDelSheets)
  }, [effectiveOptions.skipDelSheets, relistAll])

  const createProjectConfig = useCallback(async () => {
    try {
      await window.api.configCreate(outDir, starterProjectConfig(options))
      setProjectCfg(await window.api.configFind(outDir))
      toast(tr('toast.projectCreated'), 'ok')
    } catch (err) {
      toast(errMsg(err), 'err')
    }
  }, [outDir, options])

  const openProjectConfig = useCallback(async (path: string) => {
    try {
      await window.api.configOpen(path)
    } catch (err) {
      toast(errMsg(err), 'err')
    }
  }, [])

  /* ------------------------------- options --------------------------------- */
  const setOption = useCallback(
    <K extends keyof ConvertOptions>(key: K, value: ConvertOptions[K]) => {
      setOptions((prev) => {
        const next = { ...prev, [key]: value }
        persist('options', next)
        return next
      })
      // đổi skipDelSheets: effect theo effectiveOptions.skipDelSheets nạp lại danh sách sheet
    },
    [persist]
  )

  const applyPreset = useCallback(
    (patch: Partial<ConvertOptions>) => {
      setOptions((prev) => {
        const next = { ...prev, ...patch }
        persist('options', next)
        return next
      })
    },
    [persist]
  )

  const setMode = useCallback(
    (m: OutputMode) => {
      setOutputMode(m)
      persist('outputMode', m)
    },
    [persist]
  )

  const dismissOnboarding = useCallback(() => {
    setShowOnboarding(false)
    persist('onboardingSeen', true)
  }, [persist])

  const resetOptions = useCallback(() => {
    const fresh = freshOptions()
    setOptions(fresh)
    persist('options', fresh)
    setOutputMode('per-sheet')
    persist('outputMode', 'per-sheet')
    toast(tr('toast.optionsReset'), 'ok')
  }, [persist])

  /* ------------------------------- out dir --------------------------------- */
  const rememberDir = useCallback(
    (dir: string) => {
      setRecentDirs((prev) => {
        const next = [dir, ...prev.filter((x) => x !== dir)].slice(0, 5)
        persist('recentDirs', next)
        return next
      })
    },
    [persist]
  )

  const applyOutDir = useCallback(
    (dir: string, remember: boolean) => {
      setOutDir(dir)
      persist('outDir', dir)
      if (remember) rememberDir(dir)
    },
    [persist, rememberDir]
  )

  const chooseOutDir = useCallback(async () => {
    try {
      const dir = await window.api.openDirectory()
      if (dir) applyOutDir(dir, true)
    } catch (err) {
      toast(errMsg(err), 'err')
    }
  }, [applyOutDir])

  const copyOutDir = useCallback(async () => {
    if (!outDir) return
    const ok = await copyText(outDir)
    toast(tr(ok ? 'toast.dirCopied' : 'common.copyFailed'), ok ? 'ok' : 'err')
  }, [outDir])

  const openOutDir = useCallback(async () => {
    if (!outDir) return
    try {
      await window.api.openPath(outDir)
    } catch (err) {
      toast(errMsg(err), 'err')
    }
  }, [outDir])

  /* ------------------------------- convert --------------------------------- */
  const checkedCount = useMemo(
    () => files.reduce((n, f) => n + f.sheets.filter((s) => s.checked && !(effectiveOptions.skipEmptySheets && s.rows === 0)).length, 0),
    [files, effectiveOptions.skipEmptySheets]
  )

  /** Thư mục xuất hiện tại; chưa có thì hỏi người dùng. null = bỏ qua (hoặc lỗi đã báo). */
  const ensureOutDir = useCallback(async (): Promise<string | null> => {
    if (outDir) return outDir
    try {
      const picked = await window.api.openDirectory()
      if (!picked) return null
      applyOutDir(picked, true)
      return picked
    } catch (err) {
      toast(errMsg(err), 'err')
      return null
    }
  }, [outDir, applyOutDir])


  const { progress, doConvert, cancelConvert } = useExcelConvert({
    files,
    // Tùy chọn của người dùng: useExcelConvert tự đọc lại x2m.json của thư mục xuất ngay lúc convert
    options,
    outputMode,
    ensureOutDir,
    converting,
    setConverting,
    setResults,
  })

  const isView = appMode === 'mdview'
  const isCompare = appMode === 'compare'
  const pickCompareFile = useCallback(async () => {
    try {
      const p = await window.api.openCompareFile()
      if (p) compare.addPaths([p])
    } catch (err) {
      toast(errMsg(err), 'err')
    }
  }, [compare])

  /** Preview Excel: ảnh trong sheet được worker nhúng sẵn dạng data:. */
  const resolvePreviewImage = useCallback((src: string): string | null => (/^data:image\/(png|jpe?g|gif|webp|bmp);/i.test(src) ? src : null), [])

  /* ----------------------------- Đọc Markdown ------------------------------ */
  const viewerPath = viewer.doc?.path ?? null

  /** Ảnh trong file đang xem: đường dẫn tương đối -> scheme ảnh cục bộ; data: ảnh raster giữ nguyên;
   * ảnh từ mạng bị bỏ (CSP không cho tải mạng). */
  const resolveViewerImage = useCallback(
    (src: string): string | null => {
      if (/^data:image\/(png|jpe?g|gif|webp);/i.test(src)) return src
      const abs = viewerPath && viewerPath !== PASTE_PATH ? resolveRelative(viewerPath, src) : null
      return abs ? imageUrl(abs) : null
    },
    [viewerPath]
  )

  const { record: viewerRecord, showPaste: viewerShowPaste, go: viewerGo } = viewer

  /** Mở `path` (nếu chưa xem) rồi cuộn tới `heading` (anchor / tiêu đề) và tô `text`; ghi vào lịch sử Lùi/Tiến.
   * `instant`: nhảy ngay như link anchor của trình duyệt (trích dẫn AI / kết quả tìm vẫn cuộn mượt). */
  const openAt = useCallback(
    async (path: string, heading: string, text?: string, instant?: boolean, line?: number) => {
      if (path === viewerPath) viewerRecord({ path, heading: heading || undefined })
      else if (path === PASTE_PATH) viewerShowPaste()
      else await viewerSelect(path, { heading })
      setScrollTarget({ heading, text, instant, line, seq: Date.now() })
    },
    [viewerPath, viewerRecord, viewerShowPaste, viewerSelect]
  )

  /** Lùi/Tiến (Alt+←/→, nút chuột 3/4, nút trên thanh preview): mục không có anchor thì về đầu file. */
  const viewerNavigate = useCallback(
    async (dir: 'back' | 'forward') => {
      const entry = await viewerGo(dir)
      if (entry) setScrollTarget({ heading: entry.heading ?? '', instant: true, seq: Date.now() })
    },
    [viewerGo]
  )

  /** Link `#mục`: cuộn tới tiêu đề trong file. Link tới file .md khác (tương đối, có thể kèm `#mục`): mở ngay
   * trong app rồi cuộn tới mục. Link http/mailto: để main mở bằng trình duyệt. */
  const viewerLinkClick = useCallback(
    (href: string): boolean => {
      if (/^(https?:|mailto:)/i.test(href)) return false
      const hash = hrefHash(href)
      if (href.startsWith('#')) {
        if (hash && viewerPath) void openAt(viewerPath, hash, undefined, true)
        return true
      }
      const abs = viewerPath && viewerPath !== PASTE_PATH ? resolveRelative(viewerPath, href) : null
      if (abs && MD_EXT.test(abs)) {
        if (abs === viewerPath) {
          if (hash) void openAt(abs, hash, undefined, true)
        } else {
          // Kiểm file tồn tại trước: link hỏng không được thêm "file ma" vào danh sách File đã mở
          window.api.readMarkdown(abs).then(
            () => {
              viewerOpenFiles([abs], hash || undefined)
              if (hash) setScrollTarget({ heading: hash, instant: true, seq: Date.now() })
            },
            (err: unknown) => toast(tr('toast.linkBroken', { target: safeDecode(href.replace(/#.*$/, '')), error: errMsg(err) }), 'err')
          )
        }
      } else toast(tr('toast.linkUnsupported'), 'err')
      return true
    },
    [viewerPath, viewerOpenFiles, openAt]
  )

  // Quay lại cửa sổ (focus / tab hiện lại): đọc lại file đang xem nếu đã bị sửa ở ngoài.
  // Gộp focus + visibilitychange dồn dập thành một lần đọc.
  const viewerReload = viewer.reloadCurrent
  useEffect(() => {
    if (!isView) return
    let t: number | undefined
    const onBack = (e: Event): void => {
      if (e.type === 'visibilitychange' && document.visibilityState !== 'visible') return
      window.clearTimeout(t)
      t = window.setTimeout(() => void viewerReload(), 250)
    }
    window.addEventListener('focus', onBack)
    document.addEventListener('visibilitychange', onBack)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('focus', onBack)
      document.removeEventListener('visibilitychange', onBack)
    }
  }, [isView, viewerReload])

  /* Bảng lệnh Ctrl+K: file của thư mục, file lẻ, mục của file đang xem */
  const [paletteOpen, setPaletteOpen] = useState(false)
  const viewerMarkdown = viewer.doc?.markdown ?? ''
  const paletteItems = useMemo<PaletteItem[]>(() => {
    if (!paletteOpen) return []
    const root = viewer.root
    return [
      ...(root ? viewer.relFiles.map((r): PaletteItem => ({ kind: 'file', label: r, value: joinRoot(root, r) })) : []),
      ...viewer.loose.map((p): PaletteItem => ({ kind: 'file', label: baseName(p), value: p })),
      ...extractOutline(viewerMarkdown)
        .filter((i) => i.kind === 'heading')
        .map((i): PaletteItem => ({ kind: 'heading', label: i.label, value: `${i.line ?? 0}:${i.label}` })),
    ]
  }, [paletteOpen, viewer.root, viewer.relFiles, viewer.loose, viewerMarkdown])

  const pickPalette = useCallback(
    (item: PaletteItem) => {
      setPaletteOpen(false)
      setSpecMapOpen(false)
      if (item.kind === 'file') void viewerSelect(item.value)
      else if (viewerPath) void openAt(viewerPath, item.label, undefined, true, parseInt(item.value, 10) || undefined)
    },
    [viewerSelect, viewerPath, openAt]
  )

  /** Thanh trên preview: đường dẫn tương đối trong thư mục đang mở, file lẻ thì tên file. */
  useEffect(() => {
    let live = true
    const set = (c: FoundProjectConfig | null): void => {
      if (live) setViewerProject(c ? { path: c.path, warnings: c.warnings, rules: c.config.rules } : undefined)
    }
    if (!viewerRoot) set(null)
    else window.api.configFind(viewerRoot).then(set, () => set(null))
    return () => {
      live = false
    }
  }, [viewerRoot])
  const viewerTitle = useMemo(() => {
    if (!viewerPath) return null
    if (viewerPath === PASTE_PATH) return t('viewer.paste')
    // Luôn `/` (như rel của Bản đồ / 影響調査), không theo dấu `\` của Windows
    // Ranh giới thư mục: `C:\proj` không được khớp `C:\proj2\a.md`
    if (viewerRoot && viewerPath.startsWith(viewerRoot) && (/[\\/]$/.test(viewerRoot) || /^[\\/]/.test(viewerPath.slice(viewerRoot.length)))) return viewerPath.slice(viewerRoot.length).replace(/^[\\/]+/, '').replace(/\\/g, '/')
    return baseName(viewerPath)
  }, [viewerPath, viewerRoot, t])

  /** Dán Markdown từ clipboard để xem; clipboard rỗng hoặc bị từ chối thì báo lỗi, giữ nguyên tài liệu đang xem. */
  const pasteViewer = useCallback(async () => {
    let text = ''
    try {
      text = await navigator.clipboard.readText()
    } catch {
      /* bị từ chối quyền: xử lý như clipboard rỗng */
    }
    if (text.trim() === '') toast(tr('toast.clipboardEmpty'), 'err')
    else viewer.pasteText(text)
  }, [viewer.pasteText])

  const viewerLooseItems = useMemo(
    () => viewer.loose.map((p) => ({ path: p, name: baseName(p) })),
    [viewer.loose]
  )

  /* Bản đồ thiết kế: mở tài liệu từ bản đồ (hoặc chọn file trên cây / bảng lệnh) thì đóng bản đồ */
  const openFromMap = useCallback(
    (rel: string, heading: string, text: string, line?: number) => {
      setSpecMapOpen(false)
      if (viewerRoot) void openAt(joinRoot(viewerRoot, rel), heading, text, false, line)
    },
    [viewerRoot, openAt]
  )
  const closeSpecMap = useCallback(() => setSpecMapOpen(false), [])

  const handleJumpToCitation = useCallback((c: RagCitation) => openAt(c.filePath, c.sectionTitle), [openAt])

  const searchQuery = viewer.search?.query ?? ''
  const handleOpenSearchHit = useCallback(
    (path: string, hit: MdSearchHit) => openAt(path, hit.heading ?? '', searchQuery, false, hit.line),
    [openAt, searchQuery]
  )

  useShortcuts({
    onEscape: () => {
      setResults(null)
      setSheetFilter('')
      viewer.setFilter('')
    },
    onMoveSheet: isCompare ? () => undefined : isView ? viewer.move : moveSheet,
    // Đọc Markdown không có convert
    onConvert: () => void (isView || isCompare ? undefined : doConvert()),
    onPickFiles: () => void (isCompare ? pickCompareFile() : isView ? pickViewerFolder() : pickFiles()),
    onZoom: (a) =>
      setZoom((z) =>
        a === 'reset'
          ? 1
          : a === 'in'
            ? Math.min(2, Math.round((z + 0.1) * 100) / 100)
            : Math.max(0.5, Math.round((z - 0.1) * 100) / 100)
      ),
    onFocusMode: () => setFocusMode((f) => !f),
    onPalette: isView ? () => setPaletteOpen((o) => !o) : undefined,
    onHistory: isView ? (dir) => void viewerNavigate(dir) : undefined,
  })

  // Trạng thái + nút convert ở thanh dưới theo chế độ (chế độ Excel giữ nguyên chữ cũ)
  const footerMode = {
    convertLabel: checkedCount > 0 ? t('app.excel.convertN', { n: checkedCount }) : t('app.excel.convert'),
    canConvert: files.length > 0 && checkedCount > 0,
    onConvert: doConvert,
  }

  /* -------------------------------- render --------------------------------- */
  return (
    <div
      className="x2m-app flex h-screen flex-col text-ink"
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragOver(false)
        const paths = Array.from(e.dataTransfer.files)
          .map((f) => window.api.getPathForFile(f))
          .filter(Boolean)
        dropPaths(paths)
      }}
    >
      <div className="x2m-shell flex min-h-0 flex-1">
      <ModeRail
        mode={appMode}
        onModeChange={changeAppMode}
        theme={theme}
        onToggleTheme={toggleTheme}
        accent={accent}
        scale={uiScale}
        onAccent={(a) => { setAccent(a); persist('accent', a) }}
        onScale={(s) => { setUiScale(s); persist('uiScale', s) }}
      />
      <div className="x2m-core flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[var(--glass)]">
      <Header
        projects={projects}
        currentProject={viewerRoot}
        onOpenProject={(d) => void openFolderAndRead(d)}
        onPickFiles={isCompare ? pickCompareFile : isView ? pickViewerFolder : pickFiles}
        mode={appMode}
        onLangChange={changeLang}
      />

      {showOnboarding && (
        <div className="x2m-onboarding flex shrink-0 items-center justify-between border-b border-accent-line/40 bg-accent-soft px-4 py-1.5 text-xs text-dim [&_b]:font-semibold [&_b]:text-ink">
          <span>{withBold(t(`onboarding.${appMode}`))}</span>
          <button className={`icon-btn ${iconBtn}`} onClick={dismissOnboarding} title={t('common.close')} aria-label={t('common.close')}>
            <IconX size={14} />
          </button>
        </div>
      )}

      <div className="x2m-body flex min-h-0 flex-1">
        {isCompare ? (
          <ComparePane state={compare} dragOver={dragOver} />
        ) : isView ? (
          <>
            {!focusMode && (
            <MdTreeList
              root={viewer.root}
              tree={viewer.tree}
              relFiles={viewer.relFiles}
              recent={viewer.recent}
              mtimes={viewer.mtimes}
              sort={viewer.sort}
              onSortChange={viewer.setSort}
              pasted={viewer.pasted !== null}
              onPaste={() => void pasteViewer()}
              onShowPaste={viewer.showPaste}
              onClosePaste={viewer.closePaste}
              loose={viewer.loose}
              collapsed={viewer.collapsed}
              selectedPath={viewerPath}
              listing={viewer.listing}
              dragOver={dragOver}
              filter={viewer.filter}
              onFilterChange={viewer.setFilter}
              contentSearch={viewer.contentSearch}
              onContentSearchChange={viewer.setContentSearch}
              search={viewer.search}
              onOpenHit={(p, h) => {
                setSpecMapOpen(false)
                void handleOpenSearchHit(p, h)
              }}
              onSelect={(p) => {
                setSpecMapOpen(false)
                setScrollTarget(null) // mục tiêu cuộn của file trước không áp vào file vừa chọn
                void viewerSelect(p)
              }}
              specMapOpen={specMapOpen && !!viewer.root}
              onToggleSpecMap={() => setSpecMapOpen((o) => !o)}
              onToggleDir={viewer.toggleDir}
              onOpenFolder={() => void pickViewerFolder()}
              onOpenFiles={() => void pickViewerFiles()}
              onRefresh={() => viewer.root && void viewerOpenFolder(viewer.root)}
              onCloseFolder={viewer.closeFolder}
              onRemoveLoose={viewer.removeLoose}
            />
            )}

            {specMapOpen && viewer.root ? (
              <SpecMapPane root={viewer.root} onOpen={openFromMap} onClose={closeSpecMap} />
            ) : (
            <main className="x2m-main flex min-w-0 flex-1 flex-col overflow-hidden bg-editor">
              <PreviewPane
                title={viewerTitle}
                project={viewerProject}
                md={viewer.doc?.markdown ?? ''}
                loading={viewer.doc?.loading ?? false}
                error={viewer.doc?.error ?? ''}
                zoom={zoom}
                onResetZoom={() => setZoom(1)}
                noSelectionText={t('common.noFile')}
                loadingText={t('common.reading')}
                emptyText={t(viewer.doc ? 'viewer.emptyFile' : 'viewer.pickFile')}
                resolveImage={resolveViewerImage}
                onLinkClick={viewerLinkClick}
                fullWidth
                scrollTarget={scrollTarget}
                leading={
                  <span className="x2m-nav flex shrink-0 items-center gap-0.5">
                    <button
                      className={`icon-btn ${iconBtn}`}
                      onClick={() => void viewerNavigate('back')}
                      disabled={!viewer.canBack}
                      title={t('viewer.backTitle')}
                      aria-label={t('viewer.back')}
                    >
                      <span aria-hidden="true">←</span>
                    </button>
                    <button
                      className={`icon-btn ${iconBtn}`}
                      onClick={() => void viewerNavigate('forward')}
                      disabled={!viewer.canForward}
                      title={t('viewer.forwardTitle')}
                      aria-label={t('viewer.forward')}
                    >
                      <span aria-hidden="true">→</span>
                    </button>
                  </span>
                }
              />
            </main>
            )}

            {!sideHidden && (
              <div
                className="x2m-resizer relative z-[5] -mx-[3px] w-[5px] shrink-0 cursor-col-resize bg-transparent transition-colors duration-300 ease-spring hover:bg-accent/70 active:bg-accent"
                onMouseDown={(e) => startResize('right', e)}
                onDoubleClick={() => resetWidth('right')}
                title={t('app.resize.ai')}
              />
            )}

            <AiChatPanel
              collapsed={sideHidden}
              onToggleCollapsed={toggleSide}
              width={rightWidth}
              rootDir={viewer.root}
              relFiles={viewer.relFiles}
              looseFiles={viewerLooseItems}
              activeFilePath={viewerPath}
              activeMarkdown={viewer.doc?.markdown ?? ''}
              pastedMarkdown={viewer.pasted}
              onJumpToCitation={(c) => void handleJumpToCitation(c)}
            />
          </>
        ) : (
          <>
            <FileList
              files={files}
              skipEmpty={effectiveOptions.skipEmptySheets}
              expanded={expanded}
              onToggleExpanded={toggleExpanded}
              selFileId={selFileId}
              selSheet={selSheet}
              sheetFilter={sheetFilter}
              onSheetFilterChange={setSheetFilter}
              dragOver={dragOver}
              onToggleFileSheets={toggleFileSheets}
              onToggleSheet={toggleSheet}
              onSelectSheet={selectSheet}
              onRemoveFile={removeFile}
              onClearAll={clearAllFiles}
              onReloadSheets={reloadSheets}
              collapsed={leftHidden}
              onToggleCollapsed={toggleLeft}
              width={leftWidth}
            />

            {!leftHidden && (
              <div
                className="x2m-resizer relative z-[5] -mx-[3px] w-[5px] shrink-0 cursor-col-resize bg-transparent transition-colors duration-300 ease-spring hover:bg-accent/70 active:bg-accent"
                onMouseDown={(e) => startResize('left', e)}
                onDoubleClick={() => resetWidth('left')}
                title={t('app.resize.files')}
              />
            )}

            <main className="x2m-main flex min-w-0 flex-1 flex-col overflow-hidden bg-editor">
              <PreviewPane
                title={selFile && selSheet ? `${selFile.name} / ${selSheet}` : null}
                md={preview.md}
                resolveImage={resolvePreviewImage}
                loading={preview.loading}
                error={preview.error}
                zoom={zoom}
                onResetZoom={() => setZoom(1)}
              />
              {results && (
                <ResultsPanel
                  results={results}
                  outDir={outDir}
                  converting={converting}
                  onRetry={() => void doConvert()}
                  onClose={() => setResults(null)}
                  onOpenDir={openOutDir}
                  onCopyDir={copyOutDir}
                />
              )}
            </main>

            {!sideHidden && (
              <div
                className="x2m-resizer relative z-[5] -mx-[3px] w-[5px] shrink-0 cursor-col-resize bg-transparent transition-colors duration-300 ease-spring hover:bg-accent/70 active:bg-accent"
                onMouseDown={(e) => startResize('right', e)}
                onDoubleClick={() => resetWidth('right')}
                title={t('app.resize.options')}
              />
            )}

            <OptionsPanel
              options={effectiveOptions}
              projectConfig={projectCfg}
              onCreateProjectConfig={outDir ? () => void createProjectConfig() : undefined}
              onOpenProjectConfig={openProjectConfig}
              outputMode={outputMode}
              onSetOption={setOption}
              onApplyPreset={applyPreset}
              onSetMode={setMode}
              onReset={resetOptions}
              collapsed={sideHidden}
              onToggleCollapsed={toggleSide}
              width={rightWidth}
            />
          </>
        )}
      </div>

      {/* Đọc Markdown không convert nên không có thanh thư mục lưu + nút convert */}
      {!isView && !isCompare && (
        <Footer
          outDir={outDir}
          recentDirs={recentDirs}
          onPickRecentDir={(dir) => applyOutDir(dir, false)}
          onChooseDir={chooseOutDir}
          onOpenDir={openOutDir}
          converting={converting}
          progress={progress}
          onCancel={cancelConvert}
          {...footerMode}
        />
      )}
      </div>
      </div>

      {isView && paletteOpen && <CommandPalette items={paletteItems} onPick={pickPalette} onClose={() => setPaletteOpen(false)} />}
      <Toasts />
    </div>
  )
}
