/* Nhãn 〔…〕 converter ghi vào Markdown cho shape / biểu đồ / mũi tên / bình luận / 入力規則 (data validation).
 * Converter in theo `ConvertOptions.markerLang`; parser (specIndex / testDesign / mockScreen) nhận mọi ngôn ngữ,
 * nên file .md cũ (tiếng Nhật) và file mới (en / vi) đều đọc được. */
export type MarkerLang = 'ja' | 'en' | 'vi'
export const MARKER_LANGS: readonly MarkerLang[] = ['ja', 'en', 'vi']

export const MARKERS: Record<MarkerLang, { shape: string; chart: string; arrow: string; comment: string; list: string; category: string; series: string }> = {
  ja: { shape: '図形', chart: 'グラフ', arrow: '矢印', comment: 'コメント', list: '入力規則', category: '項目', series: '系列' },
  en: { shape: 'Shape', chart: 'Chart', arrow: 'Arrow', comment: 'Comment', list: 'Validation', category: 'Category', series: 'Series' },
  vi: { shape: 'Hình', chart: 'Biểu đồ', arrow: 'Mũi tên', comment: 'Bình luận', list: 'Ràng buộc nhập', category: 'Danh mục', series: 'Chuỗi' },
}

const any = (k: 'arrow' | 'list'): string => MARKER_LANGS.map((l) => MARKERS[l][k]).join('|')
/** Dòng mũi tên: `〔矢印〕A → B（nhãn）` / `〔Arrow〕A → B (label)` */
export const ARROW_MARK_RE = new RegExp(`〔(?:${any('arrow')})〕\\s*(.+)$`)
/** Dòng 入力規則: `〔入力規則 C2:C50〕A / B` / `〔Validation C2:C50〕A / B` */
export const LIST_MARK_RE = new RegExp(`〔(?:${any('list')})\\s*([^〕]*)〕\\s*(.+)$`)

/** Tên loại biểu đồ (drawings.ts trả tiếng Nhật) theo ngôn ngữ nhãn. */
const CHART_NAMES: Record<string, { en: string; vi: string }> = {
  縦棒グラフ: { en: 'Column chart', vi: 'Biểu đồ cột' },
  横棒グラフ: { en: 'Bar chart', vi: 'Biểu đồ thanh' },
  折れ線グラフ: { en: 'Line chart', vi: 'Biểu đồ đường' },
  円グラフ: { en: 'Pie chart', vi: 'Biểu đồ tròn' },
  ドーナツグラフ: { en: 'Doughnut chart', vi: 'Biểu đồ vành khuyên' },
  面グラフ: { en: 'Area chart', vi: 'Biểu đồ vùng' },
  散布図: { en: 'Scatter chart', vi: 'Biểu đồ phân tán' },
  レーダーチャート: { en: 'Radar chart', vi: 'Biểu đồ radar' },
  バブルチャート: { en: 'Bubble chart', vi: 'Biểu đồ bong bóng' },
  株価チャート: { en: 'Stock chart', vi: 'Biểu đồ chứng khoán' },
  等高線グラフ: { en: 'Surface chart', vi: 'Biểu đồ bề mặt' },
}
export function chartTypeName(type: string, lang: MarkerLang): string {
  if (lang === 'ja') return type
  return type
    .split('・')
    .map((t) => CHART_NAMES[t]?.[lang] ?? t)
    .join(' / ')
}
/** Tên chuỗi mặc định `系列N` (biểu đồ không đặt tên chuỗi) theo ngôn ngữ nhãn. */
export const seriesName = (name: string, lang: MarkerLang): string => name.replace(/^系列(\d+)$/, `${MARKERS[lang].series} $1`)
