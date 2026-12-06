/* Chữ ở cấp app (ngoài các tính năng): màn hình lỗi của ErrorBoundary. */
export const appVi = {
  'file.mock': 'Mock màn hình',
  'file.impact': 'Phân tích ảnh hưởng',
  'file.lint': 'Kiểm tra nhất quán',
  'file.report': 'Báo cáo thay đổi',
  'file.qa': 'Bảng câu hỏi',
  'file.done': 'Mức hoàn thiện',
  'crash.title': 'Giao diện gặp lỗi',
  'crash.body': 'Đã ghi lỗi vào error.log (menu Trợ giúp → Mở thư mục log). File trên đĩa không bị ảnh hưởng; bấm Tải lại để tiếp tục.',
  'crash.reload': 'Tải lại',
}

type AppDict = Record<keyof typeof appVi, string>

export const appEn: AppDict = {
  'file.mock': 'Screen mock',
  'file.impact': 'Impact analysis',
  'file.lint': 'Consistency check',
  'file.report': 'Change report',
  'file.qa': 'QA sheet',
  'file.done': 'Completeness',
  'crash.title': 'Something went wrong',
  'crash.body': 'The error was written to error.log (Help menu → Open Log Folder). Files on disk are not affected; click Reload to continue.',
  'crash.reload': 'Reload',
}

export const appJa: AppDict = {
  'file.mock': '画面モック',
  'file.impact': '影響調査',
  'file.lint': '整合性チェック',
  'file.report': '変更レポート',
  'file.qa': '質問票',
  'file.done': '完成度',
  'crash.title': '画面でエラーが発生しました',
  'crash.body': 'エラーを error.log に記録しました（ヘルプ → ログフォルダーを開く）。ディスク上のファイルには影響しません。「再読み込み」で続行してください。',
  'crash.reload': '再読み込み',
}
