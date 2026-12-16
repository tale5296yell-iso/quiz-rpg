// 絵の加工の計算（M8 の D4）。純粋関数。ピクセルの配列（RGBA）だけを扱い、sharp には依存しない（テストのため）。

import {
  DIFF_ALPHA_TOLERANCE,
  DIFF_COLOR_TOLERANCE,
  GLOW_BACKGROUND_SAMPLE,
  GLOW_MIN,
  GLOW_TOLERANCE,
  KEY_LOW,
  KEY_RANGE,
  OPAQUE_ALPHA,
} from './art-limits.ts'

/** RGBA の画素の並び（1画素4バイト） */
export type RgbaImage = {
  readonly width: number
  readonly height: number
  readonly data: Uint8Array
}

/** 長方形（px。x・y は左上、w・h は幅・高さ） */
export type Rect = {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

/** 背景の色（manifest の key。書かなければ青。緑は青い子を入れる絵だけ。docs/art/v1.0/README.md の「緑の背景」） */
export type KeyColor = 'blue' | 'green'

/** キーの色の画素の位置（RGBA の中で 0 始まり） */
function keyChannel(key: KeyColor): 1 | 2 {
  return key === 'green' ? 1 : 2
}

/** 1画素の切り抜き：青の強さから透明度を作り、ふちの青みを抜く */
export function keyPixel(r: number, g: number, b: number): { alpha: number; b: number } {
  const base = Math.max(r, g)
  const k = b - base
  const a = Math.min(1, Math.max(0, 1 - (k - KEY_LOW) / KEY_RANGE))
  return { alpha: Math.round(a * 255), b: Math.min(b, base) }
}

/** キーの色の背景を抜いた絵（入力は書き換えない）。緑は k = g − max(r, b) で、にじみ消しは g を max(r, b) まで下げる */
export function keyOut(image: RgbaImage, key: KeyColor = 'blue'): RgbaImage {
  const data = new Uint8Array(image.data)
  const c = keyChannel(key)
  // キーでない残りの色（赤と、青のときは緑・緑のときは青）
  const other = c === 2 ? 1 : 2
  for (let i = 0; i < data.length; i += 4) {
    const { alpha, b } = keyPixel(data[i] ?? 0, data[i + other] ?? 0, data[i + c] ?? 0)
    data[i + c] = b
    data[i + 3] = alpha
  }
  return { width: image.width, height: image.height, data }
}

/** #rrggbb を [r, g, b] に */
function hexRgb(hex: string): readonly [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** 左上の小さな四角の平均の色（背景の色） */
function backgroundRgb(image: RgbaImage): readonly [number, number, number] {
  const w = Math.min(GLOW_BACKGROUND_SAMPLE, image.width)
  const h = Math.min(GLOW_BACKGROUND_SAMPLE, image.height)
  let r = 0
  let g = 0
  let b = 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * image.width + x) * 4
      r += image.data[i] ?? 0
      g += image.data[i + 1] ?? 0
      b += image.data[i + 2] ?? 0
    }
  }
  const n = w * h
  return [r / n, g / n, b / n]
}

/**
 * キーの色（青か緑）の背景を抜き、体のまわりの半透明の光を、混ざった背景の色を取り除いて glow の色の半透明にした絵（入力は書き換えない）。
 * 光とみなすのは、絵の外の背景からつながっていて、背景と光を混ぜた色に近い（またはキーの色がいちばん強い）画素だけ。
 * 体の中の金色や青みは、輪郭の線で外と分かれているので変わらない。
 */
export function keyOutGlow(image: RgbaImage, glow: string, key: KeyColor = 'blue'): RgbaImage {
  const { width, height } = image
  const keyed = keyOut(image, key)
  const c = keyChannel(key)
  const [br, bg, bb] = backgroundRgb(image)
  const [fr, fg, fb] = hexRgb(glow)
  const vr = fr - br
  const vg = fg - bg
  const vb = fb - bb
  const length2 = vr * vr + vg * vg + vb * vb
  if (length2 === 0 || width === 0 || height === 0) return keyed
  const total = width * height
  const visited = new Uint8Array(total)
  const stack = new Int32Array(total)
  let top = 0

  /** まだ見ていない画素が光か背景なら、色を直して次に広げる */
  const visit = (p: number): void => {
    if (visited[p] === 1) return
    visited[p] = 1
    const i = p * 4
    const r = image.data[i] ?? 0
    const g = image.data[i + 1] ?? 0
    const b = image.data[i + 2] ?? 0
    const dr = r - br
    const dg = g - bg
    const db = b - bb
    const share = (dr * vr + dg * vg + db * vb) / length2
    const off = Math.hypot(dr - share * vr, dg - share * vg, db - share * vb)
    // キーの色がいちばん強い画素は、背景か光（ほかの色は光の色に近いときだけ）
    const keyIsNotStrongest = c === 2 ? b <= Math.max(r, g) : g <= Math.max(r, b)
    if (off > GLOW_TOLERANCE && keyIsNotStrongest) return
    const a = share < GLOW_MIN ? 0 : Math.min(1, share)
    keyed.data[i] = fr
    keyed.data[i + 1] = fg
    keyed.data[i + 2] = fb
    keyed.data[i + 3] = Math.round(a * 255)
    stack[top++] = p
  }

  visit(0)
  while (top > 0) {
    const p = stack[--top] ?? 0
    const x = p % width
    if (x > 0) visit(p - 1)
    if (x < width - 1) visit(p + 1)
    if (p >= width) visit(p - width)
    if (p < total - width) visit(p + width)
  }
  return keyed
}

/** 見える画素（透明度 > minAlpha。省略時は不透明な所だけ）を囲む長方形。1つもなければ null */
export function opaqueBounds(image: RgbaImage, minAlpha: number = OPAQUE_ALPHA): Rect | null {
  let minX = image.width
  let minY = image.height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      if ((image.data[(y * image.width + x) * 4 + 3] ?? 0) > minAlpha) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  return maxX < 0 ? null : { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
}

/** 長方形の和 */
export function unionRect(a: Rect, b: Rect): Rect {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  return {
    x,
    y,
    w: Math.max(a.x + a.w, b.x + b.w) - x,
    h: Math.max(a.y + a.h, b.y + b.h) - y,
  }
}

/** 余白を足す（絵の外には出さない） */
export function expandRect(rect: Rect, margin: number, width: number, height: number): Rect {
  const x = Math.max(0, rect.x - margin)
  const y = Math.max(0, rect.y - margin)
  return {
    x,
    y,
    w: Math.min(width, rect.x + rect.w + margin) - x,
    h: Math.min(height, rect.y + rect.h + margin) - y,
  }
}

/** inner が outer の中に収まっているか */
export function rectContains(outer: Rect, inner: Rect): boolean {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.w <= outer.x + outer.w &&
    inner.y + inner.h <= outer.y + outer.h
  )
}

/** 長方形が絵の中にあるか */
export function rectInside(rect: Rect, width: number, height: number): boolean {
  return rectContains({ x: 0, y: 0, w: width, h: height }, rect) && rect.w > 0 && rect.h > 0
}

/** 長い辺を maxSize に縮めた大きさ（大きくはしない） */
export function fitSize(w: number, h: number, maxSize: number): { width: number; height: number } {
  const scale = Math.min(1, maxSize / Math.max(w, h))
  return { width: Math.round(w * scale), height: Math.round(h * scale) }
}

/** 範囲（切り出した絵の中の割合の座標）。true の画素はずれの確認から除く */
export type Region = (u: number, v: number) => boolean

/** だ円（中心 x・y、半径 rx・ry。割合）を grow 倍に広げた範囲 */
export function ellipseRegion(
  eyes: { readonly x: number; readonly y: number; readonly rx: number; readonly ry: number },
  grow: number,
): Region {
  return (u, v) => {
    const dx = (u - eyes.x) / (eyes.rx * grow)
    const dy = (v - eyes.y) / (eyes.ry * grow)
    return dx * dx + dy * dy <= 1
  }
}

function distanceToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const vx = bx - ax
  const vy = by - ay
  const len = vx * vx + vy * vy
  const t = len === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * vx + (py - ay) * vy) / len))
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy))
}

/**
 * 多角形（割合の点）の中か、辺から grow 以内の範囲。
 * aspect（幅÷高さ）で横の距離を直し、広げる幅を絵の短い辺に対する割合にする
 */
export function polygonRegion(
  poly: readonly (readonly [number, number])[],
  grow: number,
  aspect: number,
): Region {
  const sx = Math.max(aspect, 1)
  const sy = aspect >= 1 ? 1 : 1 / aspect
  const pts = poly.map(([x, y]) => [x * sx, y * sy] as const)
  return (u, v) => {
    const px = u * sx
    const py = v * sy
    let inside = false
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i] ?? [0, 0]
      const [xj, yj] = pts[j] ?? [0, 0]
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside
      if (distanceToSegment(px, py, xi, yi, xj, yj) <= grow) return true
    }
    return inside
  }
}

/** 範囲のどれかに入っているか */
export function anyRegion(regions: readonly Region[]): Region {
  return (u, v) => regions.some((region) => region(u, v))
}

export type DiffResult = {
  /** 比べた画素の数（除いた範囲の外） */
  readonly total: number
  /** 違う画素の数 */
  readonly changed: number
  /** 違う画素を囲む長方形（px。なければ null） */
  readonly bounds: Rect | null
}

/**
 * 2つの絵（同じ大きさ、切り抜き済み）の、範囲の外の差。
 * 透明度の差が大きいか、どちらも不透明で色の差が大きい画素を「違う」と数える
 */
export function diffOutside(a: RgbaImage, b: RgbaImage, exclude: Region): DiffResult {
  if (a.width !== b.width || a.height !== b.height) {
    throw new Error('大きさの違う絵は比べられません')
  }
  let total = 0
  let changed = 0
  let bounds: Rect | null = null
  for (let y = 0; y < a.height; y++) {
    for (let x = 0; x < a.width; x++) {
      if (exclude((x + 0.5) / a.width, (y + 0.5) / a.height)) continue
      total += 1
      const i = (y * a.width + x) * 4
      const alphaA = a.data[i + 3] ?? 0
      const alphaB = b.data[i + 3] ?? 0
      let differs = Math.abs(alphaA - alphaB) > DIFF_ALPHA_TOLERANCE
      if (!differs && alphaA > OPAQUE_ALPHA && alphaB > OPAQUE_ALPHA) {
        for (let c = 0; c < 3; c++) {
          if (Math.abs((a.data[i + c] ?? 0) - (b.data[i + c] ?? 0)) > DIFF_COLOR_TOLERANCE) {
            differs = true
            break
          }
        }
      }
      if (differs) {
        changed += 1
        const here = { x, y, w: 1, h: 1 }
        bounds = bounds === null ? here : unionRect(bounds, here)
      }
    }
  }
  return { total, changed, bounds }
}

/** 絵の一部を切り出す（px） */
export function cropImage(image: RgbaImage, rect: Rect): RgbaImage {
  if (!rectInside(rect, image.width, image.height)) throw new Error('範囲が絵の外に出ています')
  const data = new Uint8Array(rect.w * rect.h * 4)
  for (let y = 0; y < rect.h; y++) {
    const from = ((rect.y + y) * image.width + rect.x) * 4
    data.set(image.data.subarray(from, from + rect.w * 4), y * rect.w * 4)
  }
  return { width: rect.w, height: rect.h, data }
}

/**
 * 切り出す範囲を変えたときに、割合の座標を新しい範囲の割合に直す
 * （crop を広げたとき、art.json の座標を直すのに使う）
 */
export function remapPoint(
  [u, v]: readonly [number, number],
  from: Rect,
  to: Rect,
): [number, number] {
  return [(from.x + u * from.w - to.x) / to.w, (from.y + v * from.h - to.y) / to.h]
}

/** WebP の頭から幅と高さを読む（VP8・VP8L・VP8X）。読めなければ null */
export function webpSize(bytes: Uint8Array): { width: number; height: number } | null {
  const text = (start: number, length: number) =>
    String.fromCharCode(...bytes.subarray(start, start + length))
  if (bytes.length < 30 || text(0, 4) !== 'RIFF' || text(8, 4) !== 'WEBP') return null
  const u8 = (i: number) => bytes[i] ?? 0
  const u16 = (i: number) => u8(i) | (u8(i + 1) << 8)
  const u24 = (i: number) => u8(i) | (u8(i + 1) << 8) | (u8(i + 2) << 16)
  const chunk = text(12, 4)
  if (chunk === 'VP8X') return { width: u24(24) + 1, height: u24(27) + 1 }
  if (chunk === 'VP8 ') return { width: u16(26) & 0x3fff, height: u16(28) & 0x3fff }
  if (chunk === 'VP8L') {
    const b0 = u8(21)
    const b1 = u8(22)
    const b2 = u8(23)
    const b3 = u8(24)
    return {
      width: 1 + (((b1 & 0x3f) << 8) | b0),
      height: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)),
    }
  }
  return null
}
