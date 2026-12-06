/* Giao thức main <-> worker đọc Excel (utilityProcess). Chỉ chứa type và hằng / lỗi nhỏ:
 * main import file này mà không kéo SheetJS vào main process.
 */
import type { ConvertOptions } from '../../../shared/types'

export type WorkerRequest =
  | { id: number; type: 'listSheets'; path: string; skipDelSheets: boolean }
  | { id: number; type: 'preview'; path: string; sheet: string; options: ConvertOptions }
  | { id: number; type: 'convert'; path: string; sheets: string[]; options: ConvertOptions }
  // Markdown cả workbook để so sánh 新旧 (data: string)
  | { id: number; type: 'workbookMarkdown'; path: string; labels?: { metaLabels?: string[]; markerLang?: ConvertOptions['markerLang'] } }
  // Word (.docx) -> Markdown để so sánh 新旧 (data: string); xử lý bất đồng bộ ở worker.ts, không qua handleRequest
  | { id: number; type: 'docxMarkdown'; path: string }

export type WorkerResponse =
  | { id: number; ok: true; data: unknown }
  | { id: number; ok: false; error: string; stack?: string }

/** Yêu cầu tới worker bị hủy (process bị kill khi người dùng bấm Hủy). */
export class CancelledError extends Error {
  constructor() {
    super('Đã hủy')
    this.name = 'CancelledError'
  }
}

/** Omit phân phối trên union (Omit thường làm mất discriminant `type`). */
export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never
