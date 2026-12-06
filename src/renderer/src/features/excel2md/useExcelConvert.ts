import { useCallback, useEffect, useRef, useState } from 'react'
import type { ConvertOptions, ConvertResultItem, FileItem, OutputMode } from '../../../../shared/types'
import { projectMetaLabels } from '../../../../shared/projectConfig'
import { errMsg, type ConvertProgress } from '../../lib/api'
import { toast } from '../../lib/utils'
import { t } from '../../i18n'

/** Luồng convert Excel → Markdown: gửi các sheet đã chọn, nhận tiến độ + kết quả. */
export function useExcelConvert({
  files,
  options,
  outputMode,
  ensureOutDir,
  converting,
  setConverting,
  setResults,
}: {
  files: FileItem[]
  options: ConvertOptions
  outputMode: OutputMode
  ensureOutDir: () => Promise<string | null>
  converting: boolean
  setConverting: (v: boolean) => void
  /** State kết quả do App giữ (App còn xóa nó khi đổi file/sheet, Esc). */
  setResults: (r: ConvertResultItem[] | null) => void
}) {
  const [progress, setProgress] = useState<ConvertProgress | null>(null)

  useEffect(() => window.api.onProgress((pr) => setProgress(pr)), [])

  const starting = useRef(false)
  const doConvert = useCallback(async () => {
    // đang chạy (kể cả lần tạo Excel ở chế độ kia): không gửi lần mới, tránh xóa cờ converting khi main từ chối
    if (converting || starting.current) return
    if (files.length === 0) {
      toast(t('toast.excel.noFiles'), 'err')
      return
    }
    const specs = files
      .map((f) => ({ path: f.path, sheets: f.sheets.filter((s) => s.checked).map((s) => s.name) }))
      .filter((s) => s.sheets.length > 0)
    if (specs.length === 0) {
      toast(t('toast.excel.noSheets'), 'err')
      return
    }
    // Cờ đồng bộ: bấm Convert lần hai trong lúc còn chờ chọn thư mục / đọc x2m.json không được chạy song song rồi xóa cờ converting
    starting.current = true
    const dir = await ensureOutDir()
    if (!dir) {
      starting.current = false
      return
    }
    // Thư mục xuất có thể vừa được chọn ở bước trên: áp x2m.json của nó (lỗi đọc thì convert theo tùy chọn hiện có)
    const cfg = await window.api.configFind(dir).catch(() => null)
    const opts = cfg ? { ...options, ...cfg.config.convert, metaLabels: projectMetaLabels(cfg.config.rules) } : options
    setConverting(true)
    setResults(null)
    setProgress(null)
    try {
      const res = await window.api.convert({ files: specs, outDir: dir, options: opts, outputMode })
      // Bấm Hủy ở hộp thoại ghi đè (hoặc Hủy trước khi ghi được gì): không phải lỗi, không hiện bảng kết quả đỏ
      if (res.length > 0 && res.every((r) => r.cancelled && r.filesWritten.length === 0)) {
        toast(t('toast.excel.cancelledAll'))
        return
      }
      setResults(res)
      const okCount = res.filter((r) => r.ok).length
      const cancelledCount = res.filter((r) => r.cancelled).length
      const mdCount = res.reduce((n, r) => n + r.filesWritten.length, 0)
      if (cancelledCount > 0) {
        toast(t('toast.excel.cancelled', { ok: okCount, cancelled: cancelledCount }), 'err')
      } else if (okCount === res.length) {
        // có file ghi ra thì bảng Kết quả đã nói đủ, không thêm toast lặp lại
        if (mdCount === 0) toast(t('toast.excel.nothing'))
      } else {
        toast(t('toast.excel.partial', { ok: okCount, n: res.length }), 'err')
      }
    } catch (err) {
      toast(errMsg(err), 'err')
    } finally {
      starting.current = false
      setConverting(false)
      window.setTimeout(() => setProgress(null), 1500)
    }
  }, [converting, files, options, outputMode, ensureOutDir, setConverting, setResults])

  const cancelConvert = useCallback(() => {
    window.api.cancelConvert().catch((err) => toast(errMsg(err), 'err'))
  }, [])

  return { progress, setProgress, doConvert, cancelConvert }
}
