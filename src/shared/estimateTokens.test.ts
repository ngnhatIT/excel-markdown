import { describe, expect, it } from 'vitest'
import { estimateTokens } from './estimateTokens'

describe('estimateTokens', () => {
  it('rỗng = 0; ASCII ~ 1/4 ký tự; CJK 1 token / ký tự', () => {
    expect(estimateTokens('')).toBe(0)
    expect(estimateTokens('abcdefgh')).toBe(2)
    expect(estimateTokens('画面設計')).toBe(4)
    expect(estimateTokens('画面ab')).toBe(3)
  })
})
