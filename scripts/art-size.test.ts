// 絵の大きさの知らせ（M26 の D7）のテスト。数の入力だけで固定する（本物の絵は読まない）。

import { describe, expect, it } from 'vitest'
import {
  type ArtSizeInput,
  artSizeReport,
  faceSize,
  fittedHeight,
  formatArtSizeReport,
  frameAspectFromCss,
  screenArea,
} from './lib/art-size.ts'

const FRAME = 1.35

function input(over: Partial<ArtSizeInput> & { id: string; areaId: string }): ArtSizeInput {
  return { kind: 'zako', opaqueRatio: 0.4, aspect: FRAME, scale: 1, eyesRy: 0.05, ...over }
}

describe('screenArea・faceSize', () => {
  it('枠と同じ縦横比の絵は、不透明の割合がそのまま面積になる', () => {
    expect(screenArea(input({ id: 'a', areaId: 'x' }), FRAME)).toBeCloseTo(0.4)
  })

  it('縦長の絵は a/b、横長の絵は b/a だけ枠に占める割合が減る', () => {
    expect(screenArea(input({ id: 'a', areaId: 'x', aspect: 0.675 }), FRAME)).toBeCloseTo(0.2)
    expect(screenArea(input({ id: 'a', areaId: 'x', aspect: 2.7 }), FRAME)).toBeCloseTo(0.2)
  })

  it('面積は scale の2乗、顔は scale に比例する', () => {
    const big = input({ id: 'a', areaId: 'x', scale: 1.2 })
    expect(screenArea(big, FRAME)).toBeCloseTo(0.4 * 1.44)
    expect(faceSize(big, FRAME)).toBeCloseTo(0.1 * 1.2)
  })

  it('顔は、横長の絵だと枠に合わせた高さが縮むぶん小さくなる。目の座標がなければ null', () => {
    expect(fittedHeight(0.7, FRAME)).toBe(1)
    expect(fittedHeight(2.7, FRAME)).toBeCloseTo(0.5)
    expect(faceSize(input({ id: 'a', areaId: 'x', aspect: 2.7 }), FRAME)).toBeCloseTo(0.05)
    expect(faceSize(input({ id: 'a', areaId: 'x', eyesRy: null }), FRAME)).toBeNull()
  })
})

describe('artSizeReport', () => {
  // ほかのエリア（old）は面積 0.4・顔 0.1。新しいエリア（new）に小さな子が1体
  const inputs = [
    input({ id: 'o1', areaId: 'old' }),
    input({ id: 'o2', areaId: 'old' }),
    input({ id: 'n1', areaId: 'new' }),
    input({ id: 'n2', areaId: 'new', opaqueRatio: 0.25 }),
    input({ id: 'n3', areaId: 'new', eyesRy: 0.03 }),
    input({ id: 'nr', areaId: 'new', kind: 'rare', opaqueRatio: 0.1 }),
  ]
  const report = artSizeReport(inputs, FRAME)
  const row = (id: string) => report.rows.find((r) => r.input.id === id)

  it('ほかのエリアのザコの平均と比べ、−15% より小さい子を知らせる', () => {
    expect(row('n1')?.small).toBe(false)
    expect(row('n2')?.areaVsOthers).toBeCloseTo(0.625)
    expect(row('n2')?.small).toBe(true)
    // 面積は同じでも、顔が小さければ知らせる（持ち物の大きい子）
    expect(row('n3')?.areaVsOthers).toBeCloseTo(1)
    expect(row('n3')?.faceVsOthers).toBeCloseTo(0.6)
    expect(row('n3')?.small).toBe(true)
  })

  it('scale の案は平均に届く倍率（0.05 刻みに切り上げ、上限 1.3）', () => {
    // 面積 0.625 倍 → √(1/0.625) ≒ 1.265 → 1.3
    expect(row('n2')?.proposedScale).toBe(1.3)
    // 顔 0.6 倍 → 1.667 → 上限 1.3
    expect(row('n3')?.proposedScale).toBe(1.3)
    expect(row('n1')?.proposedScale).toBeNull()
    const mild = artSizeReport(
      [input({ id: 'o', areaId: 'old' }), input({ id: 'n', areaId: 'new', opaqueRatio: 0.32 })],
      FRAME,
    )
    // 面積 0.8 倍 → √1.25 ≒ 1.118 → 1.15
    expect(mild.rows[1]?.proposedScale).toBe(1.15)
  })

  it('レアは平均に入れない（平均はザコだけ）', () => {
    expect(row('o1')?.areaVsOthers).toBeCloseTo(0.4 / ((0.4 + 0.25 + 0.4) / 3))
  })

  it('エリア全体の平均がほかより小さいときも知らせる', () => {
    const small = artSizeReport(
      [
        input({ id: 'o', areaId: 'old' }),
        input({ id: 'n1', areaId: 'new', opaqueRatio: 0.3 }),
        input({ id: 'n2', areaId: 'new', opaqueRatio: 0.3 }),
      ],
      FRAME,
    )
    expect(small.areas.find((a) => a.areaId === 'new')?.small).toBe(true)
    expect(small.areas.find((a) => a.areaId === 'old')?.small).toBe(false)
  })

  it('表は、選んだエリアの行だけを出す', () => {
    const lines = formatArtSizeReport(report, FRAME, ['new'])
    expect(lines.some((l) => l.startsWith('| n2 |'))).toBe(true)
    expect(lines.some((l) => l.startsWith('| o1 |'))).toBe(false)
  })
})

describe('frameAspectFromCss', () => {
  it('.mon-stage の幅の calc から枠の縦横比を読む（ぬしの枠は読まない）', () => {
    const css = `
.mon-stage {
  --mon-h: 164px;
  width: min(94cqw, calc(var(--mon-h) * 1.35));
}
.mon-stage-boss {
  width: min(108cqw, calc(var(--mon-h) * 1.2));
}`
    expect(frameAspectFromCss(css)).toBe(1.35)
    expect(frameAspectFromCss('.other { width: 1px }')).toBeNull()
  })
})
