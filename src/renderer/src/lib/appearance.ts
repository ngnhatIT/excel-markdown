/* Tùy chỉnh giao diện (màu nhấn, cỡ giao diện): lưu trong store, áp bằng data-attribute + webFrame zoom. */
export const ACCENTS = ['indigo', 'teal', 'violet', 'rose', 'graphite'] as const
export type Accent = (typeof ACCENTS)[number]
export const SCALES = [0.9, 1, 1.1, 1.25] as const

/** Màu mẫu trên nút chọn (cùng gốc với --accent của theme sáng) */
export const ACCENT_SWATCH: Record<Accent, string> = {
  indigo: '#23468f',
  teal: '#0f766e',
  violet: '#5b3aa8',
  rose: '#a8274a',
  graphite: '#374151',
}

export const isAccent = (v: unknown): v is Accent => typeof v === 'string' && (ACCENTS as readonly string[]).includes(v)
/** Giá trị lạ trong store -> 1 */
export const normScale = (v: unknown): number => (typeof v === 'number' && (SCALES as readonly number[]).includes(v) ? v : 1)
