import { contextBridge, ipcRenderer, webFrame, webUtils } from 'electron'
import type {
  AiAskRequest,
  AiAskResponse,
  AiConfigInfo,
  AiProvider,
  AiSetConfigPayload,
  ApiResult,
  ConvertFileSpec,
  ConvertOptions,
  ConvertResultItem,
  MdFolderListing,
  MdSearchResult,
  OutputMode,
} from '../shared/types'
import type { SpecIndex } from '../shared/specIndex'
import type { CodeScanPayload } from '../shared/specImpact'
import type { MockScreen } from '../shared/mockScreen'
import type { TranslateResult } from '../shared/translate'
import type { FoundProjectConfig } from '../shared/projectConfig'

interface SheetListItem {
  name: string
  rows: number
  hidden: boolean
}

async function unwrap<T>(p: Promise<ApiResult<T>>): Promise<T> {
  const res = await p
  if (!res.ok) throw new Error(res.error ?? 'E_UNKNOWN') // mã lỗi, renderer dịch (errMsg)
  return res.data as T
}

contextBridge.exposeInMainWorld('api', {
  // Cỡ giao diện: zoom cả khung (không đổi px trong CSS), chặn giá trị lạ
  setUiZoom: (f: number): void => {
    if (Number.isFinite(f)) webFrame.setZoomFactor(Math.min(1.5, Math.max(0.8, f)))
  },
  storeGet: <T>(key: string): Promise<T | null> =>
    unwrap(ipcRenderer.invoke('store:get', key) as Promise<ApiResult<T | null>>),
  storeSet: (key: string, value: unknown): Promise<void> =>
    unwrap(ipcRenderer.invoke('store:set', key, value) as Promise<ApiResult<null>>).then(() => undefined),

  openExcelFiles: (): Promise<string[]> =>
    unwrap(ipcRenderer.invoke('dialog:openExcelFiles') as Promise<ApiResult<string[]>>),
  openMarkdownFiles: (): Promise<string[]> =>
    unwrap(ipcRenderer.invoke('dialog:openMarkdownFiles') as Promise<ApiResult<string[]>>),
  scanCode: (terms: string[]): Promise<CodeScanPayload | null> =>
    unwrap(ipcRenderer.invoke('code:scan', terms) as Promise<ApiResult<CodeScanPayload | null>>),
  openSchemaJson: (): Promise<string | null> =>
    unwrap(ipcRenderer.invoke('dialog:openSchemaJson') as Promise<ApiResult<string | null>>),
  openCompareFile: (): Promise<string | null> =>
    unwrap(ipcRenderer.invoke('dialog:openCompareFile') as Promise<ApiResult<string | null>>),
  /** Nội dung Markdown của file để so sánh (Excel được convert trong worker riêng). */
  compareRead: (path: string): Promise<string> => unwrap(ipcRenderer.invoke('compare:read', path) as Promise<ApiResult<string>>),
  openDirectory: (): Promise<string | null> =>
    unwrap(ipcRenderer.invoke('dialog:openDirectory') as Promise<ApiResult<string | null>>),
  saveHtml: (defaultName: string, html: string): Promise<string | null> =>
    unwrap(ipcRenderer.invoke('export:html', defaultName, html) as Promise<ApiResult<string | null>>),
  saveMarkdown: (defaultName: string, md: string): Promise<string | null> =>
    unwrap(ipcRenderer.invoke('export:md', defaultName, md) as Promise<ApiResult<string | null>>),
  saveJson: (defaultName: string, json: string): Promise<string | null> =>
    unwrap(ipcRenderer.invoke('export:json', defaultName, json) as Promise<ApiResult<string | null>>),
  openPath: (target: string): Promise<void> =>
    unwrap(ipcRenderer.invoke('shell:openPath', target) as Promise<ApiResult<null>>).then(() => undefined),
  getVersion: (): Promise<string> =>
    unwrap(ipcRenderer.invoke('app:getVersion') as Promise<ApiResult<string>>),
  /** Đường dẫn thật của File kéo-thả. Electron 32+ đã bỏ `File.path`;
   * trả '' nếu không phải file trên đĩa. */
  getPathForFile: (file: File): string => {
    try {
      return webUtils.getPathForFile(file)
    } catch {
      return ''
    }
  },
  /** Gửi lỗi render (ErrorBoundary) sang main để ghi error.log. */
  logRenderer: (msg: string): void => ipcRenderer.send('log:renderer', String(msg).slice(0, 20_000)),
  /** File Excel / Markdown mở bằng app (Explorer, dòng lệnh, instance thứ hai); renderer chia theo đuôi. */
  onOpenFiles: (cb: (paths: string[]) => void): (() => void) => {
    const listener = (_e: unknown, v: string[]): void => cb(v)
    ipcRenderer.on('open-files', listener)
    return () => ipcRenderer.removeListener('open-files', listener)
  },
  onProgress: (cb: (p: { done: number; total: number }) => void): (() => void) => {
    const listener = (_e: unknown, v: { done: number; total: number }): void => cb(v)
    ipcRenderer.on('excel:progress', listener)
    return () => ipcRenderer.removeListener('excel:progress', listener)
  },

  listSheets: (filePath: string, skipDelSheets: boolean): Promise<SheetListItem[]> =>
    unwrap(
      ipcRenderer.invoke('excel:listSheets', filePath, skipDelSheets) as Promise<
        ApiResult<SheetListItem[]>
      >
    ),
  previewSheet: (filePath: string, sheetName: string, options: ConvertOptions): Promise<string> =>
    unwrap(
      ipcRenderer.invoke('excel:preview', filePath, sheetName, options) as Promise<ApiResult<string>>
    ),
  convert: (payload: {
    files: ConvertFileSpec[]
    outDir: string
    options: ConvertOptions
    outputMode: OutputMode
  }): Promise<ConvertResultItem[]> =>
    unwrap(ipcRenderer.invoke('excel:convert', payload) as Promise<ApiResult<ConvertResultItem[]>>),
  cancelConvert: (): Promise<void> =>
    unwrap(ipcRenderer.invoke('excel:cancel') as Promise<ApiResult<null>>).then(() => undefined),


  // Đọc Markdown
  openMarkdownFolder: (): Promise<string | null> =>
    unwrap(ipcRenderer.invoke('dialog:openMarkdownFolder') as Promise<ApiResult<string | null>>),
  listMarkdownFolder: (root: string): Promise<MdFolderListing> =>
    unwrap(ipcRenderer.invoke('mdv:list', root) as Promise<ApiResult<MdFolderListing>>),
  readMarkdown: (path: string): Promise<string> =>
    unwrap(ipcRenderer.invoke('mdv:read', path) as Promise<ApiResult<string>>),
  searchMarkdownFolder: (root: string, query: string): Promise<MdSearchResult> =>
    unwrap(ipcRenderer.invoke('mdv:search', root, query) as Promise<ApiResult<MdSearchResult>>),
  /** x2m.json áp dụng cho thư mục / file (tìm lên thư mục cha, dừng ở gốc repo); null nếu không có. */
  configFind: (target: string): Promise<FoundProjectConfig | null> =>
    unwrap(ipcRenderer.invoke('config:find', target) as Promise<ApiResult<FoundProjectConfig | null>>),
  configCreate: (dir: string, text: string): Promise<string> =>
    unwrap(ipcRenderer.invoke('config:create', dir, text) as Promise<ApiResult<string>>),
  configOpen: (path: string): Promise<void> =>
    unwrap(ipcRenderer.invoke('config:open', path) as Promise<ApiResult<null>>).then(() => undefined),
  /** Bản đồ thiết kế + 影響調査 của thư mục đã mở. */
  specIndex: (root: string): Promise<SpecIndex> => unwrap(ipcRenderer.invoke('mdv:specIndex', root) as Promise<ApiResult<SpecIndex>>),
  /** Mock màn hình (項目定義) của mọi file trong thư mục đang mở */
  mockScreens: (root: string): Promise<MockScreen[]> => unwrap(ipcRenderer.invoke('mdv:mockScreens', root) as Promise<ApiResult<MockScreen[]>>),

  // Trợ lý AI (RAG: Gemini / Claude / OpenAI)
  aiGetConfig: (): Promise<AiConfigInfo> =>
    unwrap(ipcRenderer.invoke('ai:getConfig') as Promise<ApiResult<AiConfigInfo>>),
  aiSetConfig: (payload: AiSetConfigPayload): Promise<AiConfigInfo> =>
    unwrap(ipcRenderer.invoke('ai:setConfig', payload) as Promise<ApiResult<AiConfigInfo>>),
  aiAsk: (req: AiAskRequest): Promise<AiAskResponse> =>
    unwrap(ipcRenderer.invoke('ai:ask', req) as Promise<ApiResult<AiAskResponse>>),
  aiListModels: (provider?: AiProvider): Promise<string[]> =>
    unwrap(ipcRenderer.invoke('ai:listModels', provider) as Promise<ApiResult<string[]>>),
  /** Nhận từng đoạn câu trả lời đang stream; trả về hàm huỷ đăng ký. */
  onAiDelta: (cb: (text: string) => void): (() => void) => {
    const h = (_e: unknown, text: string): void => cb(text)
    ipcRenderer.on('ai:delta', h)
    return () => ipcRenderer.removeListener('ai:delta', h)
  },
  /** Dịch đoạn bôi đen / một mục / một bảng bằng nhà cung cấp AI đã cấu hình, kèm thuật ngữ 用語集 đã áp dụng.
   * Lỗi 'NO_KEY' = chưa có API Key. */
  aiTranslate: (text: string, target: string): Promise<TranslateResult> =>
    unwrap(ipcRenderer.invoke('ai:translate', text, target) as Promise<ApiResult<TranslateResult>>),
  aiCancel: (): Promise<void> =>
    unwrap(ipcRenderer.invoke('ai:cancel') as Promise<ApiResult<null>>).then(() => undefined),
})
