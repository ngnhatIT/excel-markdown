import { readFileSync } from 'node:fs'
import { join } from 'node:path'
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

describe('màu nhấn: tương phản WCAG', () => {
  const lum = (h: string): number => {
    const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
  }
  const ratio = (a: string, b: string): number => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }
  it('chữ trắng trên nền accent và chữ accent trên nền theme đều ≥ 4.5:1', () => {
    const css = readFileSync(join(__dirname, '../index.css'), 'utf8')
    const rows = [...css.matchAll(/(\[data-theme='light'\])?\[data-accent='(\w+)'\] \{ --accent: (#\w+);.*?--accent-text: (#\w+);/g)]
    expect(rows.length).toBe(8)
    for (const [, light, , accent, text] of rows) {
      expect(ratio('#ffffff', accent)).toBeGreaterThanOrEqual(4.5)
      expect(ratio(text, light ? '#ffffff' : '#161d28')).toBeGreaterThanOrEqual(4.5)
    }
  })
})
