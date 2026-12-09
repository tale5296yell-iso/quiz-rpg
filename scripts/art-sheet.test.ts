// 1枚に何体も描いた絵の切り出し（ザコの3体並び。v0.3 の M16 の前倒し）のテスト。sharp は使わない。

import { describe, expect, it } from 'vitest'
import { keyOut, opaqueBounds, type RgbaImage } from './lib/art-image.ts'
import { checkManifest, ManifestSchema } from './lib/art-manifest.ts'
import {
  clearOutsideColumns,
  cutColumns,
  interiorGaps,
  opaqueColumns,
  proposeColumnRanges,
} from './lib/art-sheet.ts'

/** 青い背景に、長方形（x, y, w, h）を赤で塗った絵 */
function picture(
  width: number,
  height: number,
  boxes: readonly { x: number; y: number; w: number; h: number }[],
): RgbaImage {
  const data = new Uint8Array(width * height * 4)
  for (let i = 0; i < width * height; i++) data.set([0, 80, 255, 255], i * 4)
  for (const box of boxes) {
    for (let y = box.y; y < box.y + box.h; y++) {
      for (let x = box.x; x < box.x + box.w; x++) data.set([220, 60, 50, 255], (y * width + x) * 4)
    }
  }
  return { width, height, data }
}

// 幅 30 の絵に3体。真ん中の体は列の境（20）をはみ出し、右とのすき間は 1px だけ（zako-cave-3 のような絵）
const sheet = keyOut(
  picture(30, 6, [
    { x: 2, y: 1, w: 6, h: 4 },
    { x: 11, y: 0, w: 11, h: 5 },
    { x: 23, y: 2, w: 5, h: 3 },
  ]),
)

describe('すき間で分ける', () => {
  it('左右の端の余白はすき間に数えない', () => {
    expect(interiorGaps(opaqueColumns(sheet))).toEqual([
      [8, 11],
      [22, 23],
    ])
    expect(interiorGaps([0, 0, 1, 1, 0, 0])).toEqual([])
  })

  it('列の境ではなく、すき間の真ん中で分ける（はみ出した体を切らない）', () => {
    const proposal = proposeColumnRanges([opaqueColumns(sheet)], 3)
    expect(proposal?.ranges).toEqual([
      [0, 9],
      [9, 22],
      [22, 30],
    ])
  })

  it('目を閉じた絵など、組の絵すべてで体のない列だけをすき間にする', () => {
    const blink = keyOut(picture(30, 6, [{ x: 8, y: 0, w: 2, h: 1 }]))
    const proposal = proposeColumnRanges([opaqueColumns(sheet), opaqueColumns(blink)], 3)
    expect(proposal?.gaps).toEqual([
      [10, 11],
      [22, 23],
    ])
  })

  it('すき間が足りなければ null。広いすき間から選ぶ', () => {
    expect(proposeColumnRanges([opaqueColumns(sheet)], 4)).toBeNull()
    expect(proposeColumnRanges([opaqueColumns(sheet)], 2)?.ranges).toEqual([
      [0, 9],
      [9, 30],
    ])
  })

  it('範囲の外を透明にすると、となりの体が入らない（入力は書き換えない）', () => {
    const before = sheet.data.slice()
    const middle = clearOutsideColumns(sheet, [9, 22])
    expect(opaqueBounds(middle)).toEqual({ x: 11, y: 0, w: 11, h: 5 })
    expect(sheet.data).toEqual(before)
  })

  it('境の列に体がかかっていれば知らせる', () => {
    const counts = opaqueColumns(sheet)
    expect(cutColumns(counts, [9, 22])).toEqual([])
    expect(cutColumns(counts, [0, 20])).toEqual([20])
    expect(cutColumns(counts, [5, 30])).toEqual([5])
  })
})

describe('manifest の clipX', () => {
  const entry = (set: string, clipX?: [number, number], blink = 'zako-cave-1-blink.jpg') => ({
    set,
    base: 'zako-cave-1.jpg',
    blink,
    ...(clipX === undefined ? {} : { clipX }),
  })
  const parse = (monsters: object[]) => ManifestSchema.parse({ monsters, backdrops: [] })

  it('左から右に並んだ範囲はエラーなし（clipX がまだない組があってもよい）', () => {
    expect(checkManifest(parse([entry('a', [0, 10]), entry('b', [10, 20]), entry('c')]))).toEqual(
      [],
    )
  })

  it('重なり・順の逆・左が右以上・ほかの絵が違う、はエラー', () => {
    expect(checkManifest(parse([entry('a', [0, 10]), entry('b', [5, 20])]))).toEqual([
      'monsters b: clipX が a と重なっているか、左から右の順になっていません',
    ])
    expect(checkManifest(parse([entry('a', [10, 20]), entry('b', [0, 10])]))).toHaveLength(1)
    expect(checkManifest(parse([entry('a', [5, 5]), entry('b')]))).toEqual([
      'monsters a: clipX の左が右以上です',
    ])
    expect(checkManifest(parse([entry('a'), entry('b', undefined, 'x.jpg')]))).toEqual([
      'monsters b: zako-cave-1.jpg から切り出す組は、ほかの絵（blink など）も同じ1枚を使います',
    ])
  })
})
