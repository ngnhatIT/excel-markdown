/* Ước lượng số token của văn bản (không dùng tokenizer thật): chữ CJK ~1 token / ký tự, còn lại ~1 token / 4 ký tự.
 * Sai số vài chục % tùy mô hình; đủ để biết tài liệu có vừa ngữ cảnh AI không. */
const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uff66-\uff9f]/g

export function estimateTokens(text: string): number {
  const cjk = (text.match(CJK) ?? []).length
  return cjk + Math.ceil((text.length - cjk) / 4)
}
