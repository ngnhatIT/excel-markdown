/* Kiểu của `window.api` (expose bởi src/preload/index.ts qua contextBridge). */
import type {
  AiAskRequest,
  AiAskResponse,
  AiConfigInfo,
  AiProvider,
  AiSetConfigPayload,
  ConvertOptions,
  ConvertResultItem,
  MdFolderListing,
  MdSearchResult,
  OutputMode,
} from '../../../shared/types'
import type { SpecIndex } from '../../../shared/specIndex'
import type { CodeScanPayload } from '../../../shared/specImpact'
import type { MockScreen } from '../../../shared/mockScreen'
import type { TranslateResult } from '../../../shared/translate'
import type { FoundProjectConfig } from '../../../shared/projectConfig'
import { errCodeText } from '../i18n'

export interface SheetListItem {
  name: string
  rows: number
  hidden: boolean
}

export interface ConvertProgress {
  done: number
  total: number
}

export interface WindowApi {
  setUiZoom(factor: number): void
  storeGet<T>(key: string): Promise<T | null>
  storeSet(key: string, value: unknown): Promise<void>
  openExcelFiles(): Promise<string[]>
  openMarkdownFiles(): Promise<string[]>
  scanCode(terms: string[]): Promise<CodeScanPayload | null>
  openSchemaJson(): Promise<string | null>
  openCompareFile(): Promise<string | null>
  compareRead(path: string): Promise<string>
  openDirectory(): Promise<string | null>
  saveHtml(defaultName: string, html: string): Promise<string | null>
  saveMarkdown(defaultName: string, md: string): Promise<string | null>
  saveJson(defaultName: string, json: string): Promise<string | null>
  openPath(target: string): Promise<void>
  getVersion(): Promise<string>
  getPathForFile(file: File): string
  logRenderer(msg: string): void
  onOpenFiles(cb: (paths: string[]) => void): () => void
  onProgress(cb: (p: ConvertProgress) => void): () => void
  listSheets(filePath: string, skipDelSheets: boolean): Promise<SheetListItem[]>
  previewSheet(filePath: string, sheetName: string, options: ConvertOptions): Promise<string>
  convert(payload: {
    files: { path: string; sheets: string[] }[]
    outDir: string
    options: ConvertOptions
    outputMode: OutputMode
  }): Promise<ConvertResultItem[]>
  cancelConvert(): Promise<void>
  openMarkdownFolder(): Promise<string | null>
  listMarkdownFolder(root: string): Promise<MdFolderListing>
  searchMarkdownFolder(root: string, query: string): Promise<MdSearchResult>
  specIndex(root: string): Promise<SpecIndex>
  mockScreens(root: string): Promise<MockScreen[]>
  configFind(target: string): Promise<FoundProjectConfig | null>
  configCreate(dir: string, text: string): Promise<string>
  configOpen(path: string): Promise<void>
  readMarkdown(path: string): Promise<string>
  aiGetConfig(): Promise<AiConfigInfo>
  aiSetConfig(payload: AiSetConfigPayload): Promise<AiConfigInfo>
  aiAsk(req: AiAskRequest): Promise<AiAskResponse>
  aiListModels(provider?: AiProvider): Promise<string[]>
  onAiDelta(cb: (text: string) => void): () => void
  aiTranslate(text: string, target: string): Promise<TranslateResult>
  aiCancel(): Promise<void>
}

declare global {
  interface Window {
    api: WindowApi
  }
}

/** Chữ lỗi để hiện: main trả mã `E_…` (có thể kèm tham số `E_…|x`) dịch theo ngôn ngữ giao diện, còn lại giữ nguyên chữ. */
export const errMsg = (err: unknown): string => {
  const msg = err instanceof Error ? err.message : String(err)
  return errCodeText(msg) ?? msg
}
