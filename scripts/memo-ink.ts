// 【2026-12-15 から使わない】プロローグのメモは、Gemini が字まで描いた絵に替えた（いその決定）。走らせると prologue-3.jpg を上書きするので注意。
// pnpm exec tsx scripts/memo-ink.ts：プロローグの3枚目の紙に、お父さんのメモ「てっぺんで まってる」を手書きの字で描く（M22 の D6）。
// 元：content/art/raw/prologue-3-paper.jpg（何も書いていない紙）→ content/art/raw/prologue-3.jpg。その後 pnpm art prologue-3。
// 書体だと線の太さと間隔がそろって手書きに見えなかった（いその指摘 2026-12-13）ので、1画ずつの骨組み（点の列）から、
// ペンの向き・筆圧・はらいで太さを変えた線を作る。乱数は使わず、ゆれは位置から決まる（毎回同じ字になる）。

import { resolve } from 'node:path'
import { wobble } from '../src/story/handwriting.ts'
import { isDirectRun } from './lib/cli.ts'

type Point = readonly [number, number]
/** 1画。segs は角で折り返すごとに分けた点の列（100×100 のます）。tail は終わり方：hane 細く抜く・stop 止める */
type Stroke = {
  readonly segs: readonly (readonly Point[])[]
  readonly tail: 'hane' | 'stop'
  readonly dot?: boolean
}

// biome-ignore format: 1画ずつの骨組みを見比べやすいように
const GLYPHS: Readonly<Record<string, readonly Stroke[]>> = {
  て: [{ segs: [[[8, 30], [34, 27], [62, 20], [84, 15]], [[84, 15], [60, 30], [42, 48], [37, 66], [46, 82], [66, 88]]], tail: 'stop' }],
  で: [
    { segs: [[[6, 30], [34, 28], [62, 21], [86, 15]], [[86, 15], [58, 31], [41, 50], [37, 68], [47, 84], [70, 90]]], tail: 'hane' },
    { segs: [[[66, 42], [73, 53]]], tail: 'stop', dot: true },
    { segs: [[[82, 33], [90, 45]]], tail: 'stop', dot: true },
  ],
  っ: [{ segs: [[[10, 50], [34, 40], [60, 35], [80, 46], [78, 66], [58, 82], [38, 91]]], tail: 'hane' }],
  ぺ: [
    { segs: [[[2, 62], [14, 50], [26, 37], [35, 36], [52, 52], [72, 68], [97, 80]]], tail: 'hane' },
    { segs: [[[76, 22], [69, 28], [72, 38], [82, 38], [86, 28], [78, 21]]], tail: 'hane', dot: true },
  ],
  ん: [{ segs: [[[50, 6], [38, 32], [20, 66], [5, 94]], [[5, 94], [18, 70], [32, 54], [43, 56], [45, 74], [53, 88], [69, 82], [93, 52]]], tail: 'hane' }],
  ま: [
    { segs: [[[18, 31], [46, 29], [80, 22]]], tail: 'stop' },
    { segs: [[[24, 51], [48, 49], [74, 43]]], tail: 'stop' },
    { segs: [[[51, 6], [53, 34], [54, 64], [49, 86], [31, 92], [20, 82], [30, 71], [52, 74], [74, 85], [88, 96]]], tail: 'hane' },
  ],
  る: [{ segs: [[[24, 18], [46, 17], [70, 11]], [[70, 11], [52, 33], [33, 52], [15, 72]], [[15, 72], [36, 53], [60, 44], [80, 53], [84, 72], [70, 89], [48, 93], [36, 84], [44, 74], [57, 79], [60, 90]]], tail: 'hane' }],
}

/** 紙の上の並び（絵の幅を 1125 とした px）：字・左・上・大きさ・傾き（度）・横の縮み。そろえすぎない */
const LAYOUT: readonly (readonly [string, number, number, number, number, number])[] = [
  ['て', 218, 706, 132, -5, 0.95],
  ['っ', 328, 738, 80, -3, 1],
  ['ぺ', 432, 690, 138, 1, 1.05],
  ['ん', 580, 676, 140, -2, 0.92],
  ['で', 706, 660, 146, -4, 1],
  ['ま', 388, 898, 142, -3, 0.92],
  ['っ', 518, 944, 80, 2, 1],
  ['て', 606, 892, 128, -6, 1],
  ['る', 730, 866, 150, -2, 0.95],
]
const BASE_WIDTH = 1125
/** ペン先の太さ（px） */
const PEN = 10.5
const INK = '#2c1c10'
const INK_OPACITY = 0.9
const CURVE_STEPS = 16

/** なめらかに変わる -1〜1 のゆれ */
function drift(t: number, seed: number): number {
  const i = Math.floor(t)
  const u = (t - i) ** 2 * (3 - 2 * (t - i))
  return wobble(i + 1, seed) * (1 - u) + wobble(i + 2, seed) * u
}

const pointAt = (points: readonly Point[], i: number): Point =>
  points[Math.min(points.length - 1, Math.max(0, i))] ?? [0, 0]

/** 点の列を通る曲線（Catmull-Rom） */
function curve(points: readonly Point[]): Point[] {
  const out: Point[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((k) => pointAt(points, k)) as [
      Point,
      Point,
      Point,
      Point,
    ]
    for (let k = 0; k < CURVE_STEPS; k++) {
      const t = k / CURVE_STEPS
      const at = (j: 0 | 1) =>
        0.5 *
        (2 * b[j] +
          (c[j] - a[j]) * t +
          (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t ** 2 +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)
      out.push([at(0), at(1)])
    }
  }
  out.push(pointAt(points, points.length - 1))
  return out
}

/** 1画を、太さの変わる線の面（SVG の path）にする */
function inkPath(stroke: Stroke, place: (p: Point) => Point, seed: number): string {
  const raw: Point[] = []
  const corners: number[] = []
  for (const seg of stroke.segs) {
    if (raw.length > 0) corners.push(raw.length - 1)
    raw.push(
      ...curve(seg)
        .slice(raw.length > 0 ? 1 : 0)
        .map(place),
    )
  }
  const length: number[] = []
  let total = 0
  raw.forEach(([x, y], i) => {
    const [px, py] = pointAt(raw, i - 1)
    total += i === 0 ? 0 : Math.hypot(x - px, y - py)
    length.push(total)
  })
  const line = raw.map(([x, y], i): Point => {
    const s = (length[i] ?? 0) / 46
    return [x + drift(s, seed) * PEN * 0.2, y + drift(s, seed + 50) * PEN * 0.2]
  })
  const radius = line.map((_, i) => {
    const [ax, ay] = pointAt(line, i - 2)
    const [bx, by] = pointAt(line, i + 2)
    // ペン先の向き：縦や右下がりは太く、右上がりは細い
    const nib = 0.66 + 0.46 * Math.abs(Math.sin(Math.atan2(by - ay, bx - ax) - 0.62))
    const s = length[i] ?? 0
    const rest = total - s
    let press = 1 + 0.14 * Math.exp(-s / (PEN * 1.3)) - 0.2 * Math.sin(Math.PI * (s / total))
    for (const c of corners) press += 0.1 * Math.exp(-Math.abs((length[c] ?? 0) - s) / (PEN * 1.1))
    if (stroke.tail === 'stop') press += 0.06 * Math.exp(-rest / (PEN * 1.2))
    else press *= 0.12 + 0.88 * Math.min(1, (rest / (PEN * (stroke.dot === true ? 2 : 7))) ** 0.7)
    press *= Math.min(1, 0.45 + s / (PEN * 0.9))
    return Math.max(0.35, (PEN * nib * press * (1 + 0.07 * drift(s / 26, seed + 20))) / 2)
  })
  const n = (v: number) => v.toFixed(1)
  return line
    .map(([x, y], i) => {
      const r = radius[i] ?? 0
      const dot = `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`
      if (i === 0) return dot
      const [px, py] = pointAt(line, i - 1)
      const pr = radius[i - 1] ?? 0
      const l = Math.hypot(x - px, y - py) || 1
      const nx = (py - y) / l
      const ny = (x - px) / l
      return `${dot}M${n(px + nx * pr)} ${n(py + ny * pr)}L${n(x + nx * r)} ${n(y + ny * r)}L${n(x - nx * r)} ${n(y - ny * r)}L${n(px - nx * pr)} ${n(py - ny * pr)}Z`
    })
    .join('')
}

/** メモの字の全部の線（絵の幅 1125 の座標） */
export function memoPath(): string {
  let seed = 1
  return LAYOUT.flatMap(([ch, left, top, size, tilt, narrow]) => {
    const turn = (tilt * Math.PI) / 180
    const place = ([a, b]: Point): Point => {
      const u = ((a - 50) * size * narrow) / 100
      const v = ((b - 50) * size) / 100
      return [
        left + size / 2 + u * Math.cos(turn) - v * Math.sin(turn),
        top + size / 2 + u * Math.sin(turn) + v * Math.cos(turn),
      ]
    }
    return (GLYPHS[ch] ?? []).map((stroke) => {
      seed += 1
      return inkPath(stroke, place, seed)
    })
  }).join('')
}

async function main(): Promise<void> {
  const raw = resolve(import.meta.dirname, '..', 'content', 'art', 'raw')
  const sharp = (await import('sharp')).default
  const paper = sharp(resolve(raw, 'prologue-3-paper.jpg'))
  const { width, height } = await paper.metadata()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${BASE_WIDTH} ${(height * BASE_WIDTH) / width}"><path d="${memoPath()}" fill="${INK}" fill-opacity="${INK_OPACITY}"/></svg>`
  await paper
    .composite([{ input: await sharp(Buffer.from(svg)).png().toBuffer() }])
    .jpeg({ quality: 95, chromaSubsampling: '4:4:4' })
    .toFile(resolve(raw, 'prologue-3.jpg'))
  console.log('content/art/raw/prologue-3.jpg を書きました。次に pnpm art prologue-3')
}

if (isDirectRun(import.meta.url)) await main()
