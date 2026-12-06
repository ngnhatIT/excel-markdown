// Các ca biên của lớp vẽ tìm được khi rà (2026-12): test trong khối findings từng là lỗi tái hiện được
import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { DEFAULT_OPTIONS } from '../../../shared/types'
import { convertSheetInWorkbook, sheetToMarkdown } from './converter'
import { parseChart, sheetDrawings } from './drawings'
import { listRules, richRuns } from './cellExtras'

function fakeWb(drawingBody: string, extra: Record<string, string> = {}): any {
  const f = (s: string) => ({ content: Buffer.from(s) })
  const rel = (id: string, type: string, target: string) =>
    `<Relationships><Relationship Id="${id}" Type="http://x/${type}" Target="${target}"/></Relationships>`
  return {
    SheetNames: ['S'], Sheets: { S: {} }, Workbook: { Sheets: [{ name: 'S', id: 'rId1' }] },
    files: {
      'xl/_rels/workbook.xml.rels': f(rel('rId1', 'worksheet', 'worksheets/sheet1.xml')),
      'xl/worksheets/_rels/sheet1.xml.rels': f(rel('rId1', 'drawing', '../drawings/drawing1.xml')),
      'xl/drawings/drawing1.xml': f(`<xdr:wsDr>${drawingBody}</xdr:wsDr>`),
      ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, f(v)])),
    },
  }
}
const anchor = (c1: number, r1: number, c2: number, r2: number, body: string) =>
  `<xdr:twoCellAnchor><xdr:from><xdr:col>${c1}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${r1}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>` +
  `<xdr:to><xdr:col>${c2}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${r2}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>${body}</xdr:twoCellAnchor>`
const box = (id: number, text: string, tx = false) =>
  `<xdr:sp><xdr:nvSpPr><xdr:cNvPr id="${id}" name="B${id}"/><xdr:cNvSpPr${tx ? ' txBox="1"' : ''}/></xdr:nvSpPr><xdr:txBody><a:p><a:r><a:t>${text}</a:t></a:r></a:p></xdr:txBody></xdr:sp>`
const cxn = (id: number, a: number, b: number) =>
  `<xdr:cxnSp><xdr:nvCxnSpPr><xdr:cNvPr id="${id}" name="C"/><xdr:cNvCxnSpPr><a:stCxn id="${a}" idx="1"/><a:endCxn id="${b}" idx="3"/></xdr:cNvCxnSpPr></xdr:nvCxnSpPr>` +
  '<xdr:spPr><a:ln><a:tailEnd type="triangle"/></a:ln></xdr:spPr></xdr:cxnSp>'
const md = (wb: any) => convertSheetInWorkbook(wb, 'S', DEFAULT_OPTIONS)

describe('findings (each failing test = one reported bug)', () => {
  it('1 group with two connectors -> both arrows', () => {
    const g = `<xdr:grpSp><xdr:nvGrpSpPr><xdr:cNvPr id="1" name="G"/></xdr:nvGrpSpPr><xdr:grpSpPr/>${box(2, '開始')}${box(3, '処理')}${box(4, '終了')}${cxn(5, 2, 3)}${cxn(6, 3, 4)}</xdr:grpSp>`
    const m = md(fakeWb(anchor(1, 1, 5, 12, g)))
    expect(m.match(/〔矢印〕/g)).toHaveLength(2)
  })
  it('2 text-box endpoints are not taken as label', () => {
    const wb = fakeWb(anchor(1, 1, 3, 3, box(2, '画面A', true)) + anchor(3, 1, 5, 2, cxn(9, 2, 3)) + anchor(5, 1, 7, 3, box(3, '画面B', true)))
    const d = sheetDrawings(wb, 'S')
    const m = md(wb)
    expect(d.items.find((i) => i.arrow)?.arrow).toMatchObject({ from: '画面A', to: '画面B', label: undefined })
    expect(m).toContain('〕画面A')
  })
  it('5 multi-level categories keep leaf labels', () => {
    const lvl = (pts: [number, string][]) => `<c:lvl>${pts.map(([i, v]) => `<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>`).join('')}</c:lvl>`
    const xml = `<c:chartSpace><c:chart><c:plotArea><c:barChart><c:ser><c:tx><c:strRef><c:strCache><c:pt idx="0"><c:v>売上</c:v></c:pt></c:strCache></c:strRef></c:tx>` +
      `<c:cat><c:multiLvlStrRef><c:multiLvlStrCache><c:ptCount val="4"/>${lvl([[0, 'Q1'], [1, 'Q2'], [2, 'Q1'], [3, 'Q2']])}${lvl([[0, '2023'], [2, '2024']])}</c:multiLvlStrCache></c:multiLvlStrRef></c:cat>` +
      `<c:val><c:numRef><c:numCache><c:pt idx="0"><c:v>1</c:v></c:pt><c:pt idx="1"><c:v>2</c:v></c:pt><c:pt idx="2"><c:v>3</c:v></c:pt><c:pt idx="3"><c:v>4</c:v></c:pt></c:numCache></c:numRef></c:val></c:ser></c:barChart></c:plotArea></c:chart></c:chartSpace>`
    const c = parseChart(xml)!
    expect(c.categories[0]).toContain('Q1')
    expect(c.categories[0]).toContain('2023')
  })
  it('6a AlternateContent Choice/Fallback -> one shape line', () => {
    const ac = `<mc:AlternateContent><mc:Choice Requires="a14">${box(2, '数式つき説明')}</mc:Choice><mc:Fallback>${box(2, '数式つき説明')}</mc:Fallback></mc:AlternateContent>`
    const m = md(fakeWb(anchor(1, 1, 3, 3, ac)))
    expect(m.match(/数式つき説明/g)).toHaveLength(1)
  })
  it('6b chartex fallback text not emitted as shape', () => {
    const a1 = anchor(1, 2, 8, 18, '<xdr:graphicFrame><a:graphic><a:graphicData><cx:chart r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame>')
    const a2 = anchor(1, 2, 8, 18, box(2, 'このグラフは、お使いのバージョンの Excel では利用できません。'))
    const m = md(fakeWb(`<mc:AlternateContent><mc:Choice Requires="cx1">${a1}</mc:Choice><mc:Fallback>${a2}</mc:Fallback></mc:AlternateContent>`))
    expect(m).not.toContain('利用できません')
  })
  it('7 adjacent struck runs', () => {
    const ws: any = { '!ref': 'A1:A1', A1: { t: 's', v: '旧仕様ABC残す', r: '<r><rPr><strike/><sz val="11"/></rPr><t>旧仕様</t></r><r><rPr><strike/><b/></rPr><t>ABC</t></r><r><t>残す</t></r>' } }
    const m = sheetToMarkdown(ws, 'S', DEFAULT_OPTIONS)
    expect(m).not.toContain('~~~~')
  })
  it('8 date categories', () => {
    const xml = `<c:chartSpace><c:chart><c:plotArea><c:lineChart><c:ser><c:cat><c:numRef><c:numCache><c:formatCode>yyyy/m/d</c:formatCode><c:pt idx="0"><c:v>45292</c:v></c:pt></c:numCache></c:numRef></c:cat>` +
      `<c:val><c:numRef><c:numCache><c:formatCode>0%</c:formatCode><c:pt idx="0"><c:v>0.25</c:v></c:pt></c:numCache></c:numRef></c:val></c:ser></c:lineChart></c:plotArea></c:chart></c:chartSpace>`
    const c = parseChart(xml)!
    expect(c.categories).toEqual(['2024/1/1'])
  })
})

describe('controls / below the cap', () => {
  it('1b control: two connectors in separate anchors -> 2 arrows (passes)', () => {
    const m = md(fakeWb(anchor(1, 1, 3, 3, box(2, '開始')) + anchor(1, 5, 3, 7, box(3, '処理')) + anchor(1, 9, 3, 11, box(4, '終了')) + anchor(2, 3, 2, 5, cxn(5, 2, 3)) + anchor(2, 7, 2, 9, cxn(6, 3, 4))))
    expect(m.match(/〔矢印〕/g)).toHaveLength(2)
  })
  it('2b control: glued text boxes with gap > 1 from the connector rect -> no label, text kept (passes)', () => {
    const wb = fakeWb(anchor(1, 1, 3, 3, box(2, '画面A', true)) + anchor(5, 1, 7, 2, cxn(9, 2, 3)) + anchor(10, 1, 12, 3, box(3, '画面B', true)))
    expect(sheetDrawings(wb, 'S').items.find((i) => i.arrow)?.arrow?.label).toBeUndefined()
    expect(md(wb)).toContain('〕画面A')
  })
  it('3b Fallback sp inside ONE anchor (Choice graphicFrame) is not emitted', () => {
    const body = `<mc:AlternateContent><mc:Choice Requires="sle15"><xdr:graphicFrame/></mc:Choice><mc:Fallback>${box(2, 'この図形はスライサーを表しています。')}</mc:Fallback></mc:AlternateContent>`
    expect(md(fakeWb(anchor(1, 1, 3, 3, body)))).not.toContain('スライサー')
  })
  it('rels: absolute /xl/ target resolves, External target ignored (passes)', () => {
    const pic = (rid: string) => `<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="5" name="P"/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="${rid}"/></xdr:blipFill></xdr:pic>`
    const wb = fakeWb(anchor(1, 1, 3, 3, pic('rId1')) + anchor(5, 1, 7, 3, pic('rId2')), {
      'xl/drawings/_rels/drawing1.xml.rels': '<Relationships><Relationship Id="rId1" Type="http://x/image" Target="/xl/media/image1.png"/><Relationship Id="rId2" Type="http://x/image" Target="http://example.invalid/a.png" TargetMode="External"/></Relationships>',
      'xl/media/image1.png': 'PNG',
    })
    expect(Object.keys(sheetDrawings(wb, 'S').media)).toEqual(['image1.png'])
  })
  it('entities + math text decode cleanly (passes)', () => {
    const sp = `<xdr:sp><xdr:nvSpPr><xdr:cNvPr id="2" name="x"/></xdr:nvSpPr><xdr:txBody><a:p><a:r><a:t>面積 &amp;lt; &#x3000;</a:t></a:r><a14:m><m:oMath><m:r><m:t>S=πr</m:t></m:r></m:oMath></a14:m></a:p></xdr:txBody></xdr:sp>`
    expect(sheetDrawings(fakeWb(anchor(1, 1, 3, 3, sp)), 'S').items[0].texts[0]).toBe('面積 &lt; 　S=πr')
  })
  it('a:br inside a paragraph loses the line break (drawings.ts:75)', () => {
    const sp = `<xdr:sp><xdr:nvSpPr><xdr:cNvPr id="2" name="x"/></xdr:nvSpPr><xdr:txBody><a:p><a:r><a:t>1行目</a:t></a:r><a:br/><a:r><a:t>2行目</a:t></a:r></a:p></xdr:txBody></xdr:sp>`
    expect(sheetDrawings(fakeWb(anchor(1, 1, 3, 3, sp)), 'S').items[0].texts[0]).toBe('1行目\n2行目')
  })
  it('glued arrow between two shapes with identical text is dropped (drawings.ts:305)', () => {
    expect(md(fakeWb(anchor(1, 1, 3, 3, box(2, '確認')) + anchor(3, 1, 5, 2, cxn(9, 2, 3)) + anchor(5, 1, 7, 3, box(3, '確認'))))).toContain('〔矢印〕確認 → 確認')
  })
  it('inline list with "" escaped quote keeps both quotes (cellExtras.ts:124)', () => {
    const r = listRules('<dataValidation type="list" sqref="A2"><formula1>"say ""hi"",b"</formula1></dataValidation>', { SheetNames: ['S'], Sheets: { S: {} } } as any, 'S')
    expect(r[0].values).toEqual(['say "hi"', 'b'])
  })
  it('chart value with formatCode 0% printed raw (drawings.ts:173)', () => {
    const xml = '<c:chartSpace><c:chart><c:plotArea><c:lineChart><c:ser><c:val><c:numRef><c:numCache><c:formatCode>0%</c:formatCode><c:pt idx="0"><c:v>0.25</c:v></c:pt></c:numCache></c:numRef></c:val></c:ser></c:lineChart></c:plotArea></c:chart></c:chartSpace>'
    expect(parseChart(xml)!.series[0].values).toEqual(['25%'])
  })
})
