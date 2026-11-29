import { describe, expect, it } from 'vitest'
import { impactCodeTerms, type ImpactResult } from './specImpact'

const r = (targets: string[]): ImpactResult => ({ kind: 'column', targets, screens: [], groups: [] })

describe('impactCodeTerms', () => {
  it('tách TBL.COL, bỏ phần ngắn và trùng', () => {
    expect(impactCodeTerms(r(['TBL_CUSTOMER.CUST_CD', 'TBL_CUSTOMER']))).toEqual(['TBL_CUSTOMER', 'CUST_CD'])
    expect(impactCodeTerms(r(['T.ID']))).toEqual([])
  })
})
