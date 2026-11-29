import { describe, expect, it } from 'vitest'
import { isAccent, normScale } from './appearance'

describe('appearance', () => {
  it('chỉ nhận màu và cỡ hợp lệ, còn lại về mặc định', () => {
    expect(isAccent('teal')).toBe(true)
    expect(isAccent('red; x')).toBe(false)
    expect(normScale(1.1)).toBe(1.1)
    expect(normScale(3)).toBe(1)
    expect(normScale('1.25')).toBe(1)
  })
})
