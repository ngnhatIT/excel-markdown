/* IPC chung: store cài đặt, hộp thoại chọn file/thư mục, lưu HTML/Markdown, mở thư mục, phiên bản app, log lỗi của renderer. */
import { app, dialog, ipcMain, shell } from 'electron'
import { readFile, stat, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join } from 'node:path'
import { errorCode, errText } from '../../../domain/errors'
import { safeFileName } from '../../../domain/excel/output'
import { isOpenableDirectory } from '../../../domain/guards'
import { isSecretStoreKey } from '../../outbound/llm/aiConfig'
import { logError, readStore, updateStore } from '../../outbound/store'
import { scanCode } from '../../outbound/codeScan'
import { findProjectConfig } from '../../outbound/projectConfigFile'
import { parseProjectConfig, PROJECT_CONFIG_FILE } from '../../../../shared/projectConfig'
import { mt, setMainLang } from '../../../i18nMain'

/** Giá trị lưu vào store tối đa (ký tự JSON): renderer bị chiếm quyền không làm phình store.json. */
const STORE_VALUE_MAX = 1024 * 1024
/** Log lỗi renderer gửi sang (stack + component stack) tối đa. */
const RENDERER_LOG_MAX = 20_000
const HTML_EXPORT_MAX = 20_000_000
const MD_EXPORT_MAX = 5_000_000

async function pickPaths(options: Electron.OpenDialogOptions): Promise<string[]> {
  const res = await dialog.showOpenDialog(options)
  return res.canceled ? [] : res.filePaths
}

/** `onLangChange`: renderer vừa lưu ngôn ngữ giao diện mới (main dựng lại menu). */
export function registerSystemIpc(onLangChange: () => void): void {
  // API Key chỉ đi qua ai:* (đã mã hóa, renderer chỉ thấy bản che); store:* không bao giờ chạm tới
  ipcMain.handle('store:get', async (_e, key: unknown) => {
    if (isSecretStoreKey(key)) return { ok: true, data: null }
    try {
      const store = await readStore()
      return { ok: true, data: (key as string) in store ? store[key as string] : null }
    } catch (err) {
      return { ok: false, error: errText(err) }
    }
  })

  ipcMain.handle('store:set', async (_e, key: unknown, value: unknown) => {
    if (typeof key !== 'string' || key === '' || isSecretStoreKey(key)) return { ok: false, error: 'E_BAD_REQUEST' }
    const json = JSON.stringify(value) as string | undefined
    if (json !== undefined && json.length > STORE_VALUE_MAX) return { ok: false, error: 'E_STORE_TOO_LARGE' }
    try {
      await updateStore((store) => {
        store[key] = value
      })
      if (key === 'lang') {
        setMainLang(value, app.getLocale())
        onLangChange()
      }
      return { ok: true, data: null }
    } catch (err) {
      return { ok: false, error: errText(err) }
    }
  })

  ipcMain.handle('dialog:openExcelFiles', async () => {
    try {
      const data = await pickPaths({
        title: mt('dialog.openExcel'),
        properties: ['openFile', 'multiSelections'],
        filters: [{ name: 'Excel', extensions: ['xlsx', 'xlsm', 'xls', 'xltx', 'xltm'] }],
      })
      return { ok: true, data }
    } catch (err) {
      return { ok: false, error: errText(err) }
    }
  })

  ipcMain.handle('dialog:openMarkdownFiles', async () => {
    try {
      const data = await pickPaths({
        title: mt('dialog.openMd'),
        properties: ['openFile', 'multiSelections'],
        filters: [{ name: 'Markdown', extensions: ['md', 'markdown'] }],
      })
      return { ok: true, data }
    } catch (err) {
      return { ok: false, error: errText(err) }
    }
  })

  /** Chọn một file để so sánh 新旧 (Excel hoặc Markdown). */
  ipcMain.handle('dialog:openCompareFile', async () => {
    try {
      const [file] = await pickPaths({
        title: mt('dialog.openCompare'),
        properties: ['openFile'],
        filters: [{ name: 'Excel / Word / Markdown', extensions: ['xlsx', 'xlsm', 'xls', 'docx', 'md', 'markdown'] }],
      })
      return { ok: true, data: file ?? null }
    } catch (err) {
      return { ok: false, error: errText(err) }
    }
  })

  /** Chọn schema.json (tbls) để so với テーブル定義: trả văn bản, null nếu hủy. File > 20 MB bị từ chối. */
  ipcMain.handle('dialog:openSchemaJson', async () => {
    try {
      const [file] = await pickPaths({ title: mt('dialog.openSchema'), properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] })
      if (!file) return { ok: true, data: null }
      if ((await stat(file)).size > 20 * 1024 * 1024) return { ok: false, error: 'E_EXPORT_TOO_LARGE' }
      return { ok: true, data: await readFile(file, 'utf-8') }
    } catch (err) {
      void logError('dialog:openSchemaJson', err)
      return { ok: false, error: errorCode(err) }
    }
  })

  /** 影響調査 -> mã nguồn: người dùng tự chọn thư mục code trong hộp thoại (renderer không chỉ định đường dẫn), main quét và trả kết quả. */
  ipcMain.handle('code:scan', async (_e, terms: unknown) => {
    try {
      if (!Array.isArray(terms) || terms.length === 0 || terms.length > 20 || !terms.every((t) => typeof t === 'string' && t.length <= 100)) {
        return { ok: false, error: 'E_BAD_REQUEST' }
      }
      const [dir] = await pickPaths({ title: mt('dialog.codeDir'), properties: ['openDirectory'] })
      if (!dir) return { ok: true, data: null }
      return { ok: true, data: { root: dir, ...(await scanCode(dir, terms as string[])) } }
    } catch (err) {
      void logError('code:scan', err)
      return { ok: false, error: errorCode(err) }
    }
  })

  ipcMain.handle('dialog:openDirectory', async () => {
    try {
      const [dir] = await pickPaths({ title: mt('dialog.outDir'), properties: ['openDirectory', 'createDirectory'] })
      return { ok: true, data: dir ?? null }
    } catch (err) {
      return { ok: false, error: errText(err) }
    }
  })

  ipcMain.handle('dialog:openMarkdownFolder', async () => {
    try {
      const [dir] = await pickPaths({ title: mt('dialog.mdFolder'), properties: ['openDirectory'] })
      return { ok: true, data: dir ?? null }
    } catch (err) {
      return { ok: false, error: errText(err) }
    }
  })

  /** Lưu trang HTML xuất từ khung xem trước. Người dùng chọn nơi lưu; trả đường dẫn, null nếu hủy. */
  ipcMain.handle('export:html', async (_e, defaultName: unknown, html: unknown) => {
    try {
      if (typeof defaultName !== 'string' || typeof html !== 'string') return { ok: false, error: 'E_BAD_REQUEST' }
      if (html.length > HTML_EXPORT_MAX) return { ok: false, error: 'E_EXPORT_TOO_LARGE' }
      const res = await dialog.showSaveDialog({
        title: mt('dialog.saveHtml'),
        // Renderer đã bỏ đuôi file (guideFileStem); ở đây chỉ lọc ký tự cấm vì dữ liệu từ renderer.
        defaultPath: safeFileName(defaultName) + '.html',
        filters: [{ name: 'HTML', extensions: ['html'] }],
      })
      if (res.canceled || !res.filePath) return { ok: true, data: null }
      await writeFile(res.filePath, html, 'utf-8')
      return { ok: true, data: res.filePath }
    } catch (err) {
      void logError('export:html', err)
      return { ok: false, error: errorCode(err) }
    }
  })

  /** Lưu file Markdown (xuất cuộc trò chuyện AI). Luôn đuôi .md; trả đường dẫn, null nếu hủy. */
  ipcMain.handle('export:md', async (_e, defaultName: unknown, md: unknown) => {
    try {
      if (typeof defaultName !== 'string' || typeof md !== 'string') return { ok: false, error: 'E_BAD_REQUEST' }
      if (md.length > MD_EXPORT_MAX) return { ok: false, error: 'E_EXPORT_TOO_LARGE' }
      const res = await dialog.showSaveDialog({
        title: mt('dialog.saveMd'),
        defaultPath: safeFileName(defaultName.replace(/\.(md|markdown)$/i, '')) + '.md',
        filters: [{ name: 'Markdown', extensions: ['md'] }],
      })
      if (res.canceled || !res.filePath) return { ok: true, data: null }
      const filePath = /\.md$/i.test(res.filePath) ? res.filePath : res.filePath + '.md'
      await writeFile(filePath, md, 'utf-8')
      return { ok: true, data: filePath }
    } catch (err) {
      void logError('export:md', err)
      return { ok: false, error: errorCode(err) }
    }
  })

  /** Lưu file JSON (mô hình thiết kế từ Bản đồ thiết kế). Luôn đuôi .json; trả đường dẫn, null nếu hủy. */
  ipcMain.handle('export:json', async (_e, defaultName: unknown, json: unknown) => {
    try {
      if (typeof defaultName !== 'string' || typeof json !== 'string') return { ok: false, error: 'E_BAD_REQUEST' }
      if (json.length > MD_EXPORT_MAX) return { ok: false, error: 'E_EXPORT_TOO_LARGE' }
      const res = await dialog.showSaveDialog({
        title: mt('dialog.saveJson'),
        defaultPath: safeFileName(defaultName.replace(/\.json$/i, '')) + '.json',
        filters: [{ name: 'JSON', extensions: ['json'] }],
      })
      if (res.canceled || !res.filePath) return { ok: true, data: null }
      const filePath = /\.json$/i.test(res.filePath) ? res.filePath : res.filePath + '.json'
      await writeFile(filePath, json, 'utf-8')
      return { ok: true, data: filePath }
    } catch (err) {
      void logError('export:json', err)
      return { ok: false, error: errorCode(err) }
    }
  })

  ipcMain.handle('shell:openPath', async (_e, target: unknown) => {
    try {
      // Chỉ mở thư mục (thư mục xuất); không bao giờ mở/chạy file.
      if (!(await isOpenableDirectory(target))) {
        return { ok: false, error: 'E_DIR_NOT_FOUND' }
      }
      const errMsg = await shell.openPath(target as string)
      return errMsg ? { ok: false, error: errMsg } : { ok: true, data: null }
    } catch (err) {
      return { ok: false, error: errText(err) }
    }
  })

  /** x2m.json áp dụng cho một thư mục (thư mục xuất) hoặc file (bản mới khi so sánh); null nếu không có.
   * Chỉ đọc đúng file x2m.json nên không mở rộng quyền đọc của renderer. */
  const foundConfigs = new Set<string>()
  ipcMain.handle('config:find', async (_e, target: unknown) => {
    if (typeof target !== 'string' || target === '' || !isAbsolute(target)) return { ok: true, data: null }
    const isFile = await stat(target).then((s) => s.isFile(), () => false)
    const found = await findProjectConfig(isFile ? dirname(target) : target)
    if (found) foundConfigs.add(found.path)
    return { ok: true, data: found }
  })

  /** Tạo x2m.json mẫu trong thư mục `dir` (không bao giờ ghi đè file có sẵn). Trả đường dẫn file. */
  ipcMain.handle('config:create', async (_e, dir: unknown, text: unknown) => {
    try {
      if (typeof text !== 'string' || text.length > 64 * 1024 || !(await isOpenableDirectory(dir))) return { ok: false, error: 'E_BAD_REQUEST' }
      if (parseProjectConfig(text).warnings.length > 0) return { ok: false, error: 'E_BAD_REQUEST' }
      const path = join(dir as string, PROJECT_CONFIG_FILE)
      await writeFile(path, text, { encoding: 'utf-8', flag: 'wx' }) // wx: có file rồi thì lỗi EEXIST
      foundConfigs.add(path)
      return { ok: true, data: path }
    } catch (err) {
      void logError('config:create', err)
      return { ok: false, error: errorCode(err) }
    }
  })

  /** Mở x2m.json bằng app mặc định: chỉ đường dẫn mà config:find đã trả (không mở được file bất kỳ). */
  ipcMain.handle('config:open', async (_e, path: unknown) => {
    if (typeof path !== 'string' || !foundConfigs.has(path)) return { ok: false, error: 'E_BAD_REQUEST' }
    const errMsg = await shell.openPath(path)
    return errMsg ? { ok: false, error: errMsg } : { ok: true, data: null }
  })

  ipcMain.handle('app:getVersion', () => ({ ok: true, data: app.getVersion() }))

  /** Lỗi render của React (ErrorBoundary) gửi sang để ghi error.log; cắt ngắn, chỉ nhận chuỗi. */
  ipcMain.on('log:renderer', (_e, msg: unknown) => {
    if (typeof msg === 'string') void logError('renderer', msg.slice(0, RENDERER_LOG_MAX))
  })
}
