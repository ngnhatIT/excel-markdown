import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { scanCode, SCAN_MAX_HITS } from './codeScan'

describe('scanCode', () => {
  const root = mkdtempSync(join(tmpdir(), 'x2m-scan-'))
  mkdirSync(join(root, 'src'))
  mkdirSync(join(root, 'node_modules'))
  writeFileSync(join(root, 'src', 'Dao.java'), 'class Dao {\n  String q = "SELECT cust_cd FROM tbl_customer";\n}\n')
  writeFileSync(join(root, 'src', 'a.bin'), 'tbl_customer')
  writeFileSync(join(root, 'node_modules', 'x.js'), 'tbl_customer')
  const outside = mkdtempSync(join(tmpdir(), 'x2m-out-'))
  writeFileSync(join(outside, 'secret.txt'), 'tbl_customer')
  symlinkSync(outside, join(root, 'link'))

  it('tìm không phân biệt hoa thường, bỏ node_modules, file lạ đuôi và symlink', async () => {
    const r = await scanCode(root, ['TBL_CUSTOMER'])
    expect(r.hits).toEqual([{ rel: 'src/Dao.java', line: 2, term: 'TBL_CUSTOMER', snippet: 'String q = "SELECT cust_cd FROM tbl_customer";' }])
    expect(r.files).toBe(1)
  })
  it('term ngắn hơn 3 ký tự bị bỏ; không term thì không quét', async () => {
    expect((await scanCode(root, ['ID', ' '])).hits).toEqual([])
  })
  it('dừng ở giới hạn số kết quả', async () => {
    const big = mkdtempSync(join(tmpdir(), 'x2m-big-'))
    writeFileSync(join(big, 'm.txt'), 'abcdef\n'.repeat(SCAN_MAX_HITS + 50))
    const r = await scanCode(big, ['abcdef'])
    expect(r.hits.length).toBe(SCAN_MAX_HITS)
    expect(r.truncated).toBe(true)
  })
})
