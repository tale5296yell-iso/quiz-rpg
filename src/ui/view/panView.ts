// 地図を指・マウスで動かす判断（M14 の D4・D5）。純粋関数。時刻は引数で受け取る。
// 位置（offset）は「地図の左上が、見える窓の左上からどれだけずれているか」（px）。地図は transform だけで動かす。

import type { Insets, Size } from './placeView.ts'

export type Vec = { readonly x: number; readonly y: number }

/** 位置の範囲（offset の取りうる値） */
export type PanBounds = {
  readonly minX: number
  readonly maxX: number
  readonly minY: number
  readonly maxY: number
}

/** 地図の幅＝画面の幅のこの倍（左右に少し動かせる。1.3 だと両端の入り口が窓のふちに付く。M14 の D4） */
export const MAP_WIDTH_RATIO = 1.2
/** 地図の幅の上限（px。PC・タブレットでは画面より狭くなり、横は動かさない） */
export const MAP_MAX_WIDTH = 760
/** これ以上動いたらドラッグ（px）。未満で離したらタップ。子どもの指のぶれは実機で見る（計画レビューの参考） */
export const TAP_SLOP = 10
/** 範囲の外へ引ける量の目安（px。はね返りは控えめ） */
export const RUBBER_LIMIT = 40
/** 慣性の減り方（ms。速さが 1/e になるまでの時間） */
export const INERTIA_TAU = 325
/** 慣性を止める速さ（px/ms） */
export const INERTIA_STOP = 0.02
/** 離したときの速さを測る範囲（ms）と、速さの上限（px/ms） */
export const VELOCITY_WINDOW = 80
export const VELOCITY_MAX = 3
/** 開いたとき・いまここへ で、いまここ を置く高さ（見える窓の中の割合。真ん中より少し下） */
export const FOCUS_ANCHOR_Y = 0.55
/** 寄せる動きの長さ（ms） */
export const GLIDE_MS = 400
/** ホイールの1行（deltaMode 1）を px に直す倍 */
export const WHEEL_LINE_PX = 40

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** 地図を表示する幅（px） */
export function mapDisplayWidth(viewWidth: number): number {
  return Math.round(Math.min(viewWidth * MAP_WIDTH_RATIO, MAP_MAX_WIDTH))
}

/**
 * 位置の範囲。地図が窓より狭い向きは真ん中に固定する。
 * 縦は、地図の上の端が上の帯の下（insets.top）、下の端が窓の下（insets.bottom の上）まで
 */
export function panBounds(view: Size, map: Size, insets: Insets): PanBounds {
  const axis = (viewLo: number, viewHi: number, size: number) => {
    const room = viewHi - viewLo
    if (size <= room) {
      const mid = viewLo + (room - size) / 2
      return [mid, mid] as const
    }
    return [viewHi - size, viewLo] as const
  }
  const [minX, maxX] = axis(0, view.width, map.width)
  const [minY, maxY] = axis(insets.top, view.height - insets.bottom, map.height)
  return { minX, maxX, minY, maxY }
}

export function clampPan(offset: Vec, bounds: PanBounds): Vec {
  return {
    x: clamp(offset.x, bounds.minX, bounds.maxX),
    y: clamp(offset.y, bounds.minY, bounds.maxY),
  }
}

/** 1つの向きの「引くほど重くなる」はね返り。範囲の外の量 d を、RUBBER_LIMIT に近づく量に縮める */
function rubber1(v: number, lo: number, hi: number, limit: number): number {
  if (v < lo) return lo - limit * (1 - 1 / (((lo - v) * 0.55) / limit + 1))
  if (v > hi) return hi + limit * (1 - 1 / (((v - hi) * 0.55) / limit + 1))
  return v
}

/** ドラッグ中の表示の位置（範囲の外ははね返りで縮める。動きを減らす設定では範囲で止める） */
export function rubberPan(raw: Vec, bounds: PanBounds, reduced: boolean): Vec {
  if (reduced) return clampPan(raw, bounds)
  return {
    x: rubber1(raw.x, bounds.minX, bounds.maxX, RUBBER_LIMIT),
    y: rubber1(raw.y, bounds.minY, bounds.maxY, RUBBER_LIMIT),
  }
}

export function isOutside(offset: Vec, bounds: PanBounds): boolean {
  const c = clampPan(offset, bounds)
  return c.x !== offset.x || c.y !== offset.y
}

/** 押してから動いた距離でタップかを決める */
export function isTap(start: Vec, end: Vec): boolean {
  return Math.hypot(end.x - start.x, end.y - start.y) < TAP_SLOP
}

export type PointerSample = { readonly t: number; readonly x: number; readonly y: number }

/** 離したときの速さ（px/ms）。最後の VELOCITY_WINDOW の間の動きから。指を止めてから離したら 0 */
export function releaseVelocity(samples: readonly PointerSample[], now: number): Vec {
  const recent = samples.filter((s) => now - s.t <= VELOCITY_WINDOW)
  const first = recent[0]
  const last = recent[recent.length - 1]
  if (first === undefined || last === undefined || last.t - first.t <= 0) return { x: 0, y: 0 }
  const dt = last.t - first.t
  const cap = (v: number) => clamp(v, -VELOCITY_MAX, VELOCITY_MAX)
  return { x: cap((last.x - first.x) / dt), y: cap((last.y - first.y) / dt) }
}

export type Inertia = { readonly offset: Vec; readonly velocity: Vec; readonly done: boolean }

/** 慣性の1歩（dt ms）。範囲の端に着いたら、その向きの速さを 0 にして止める */
export function inertiaStep(offset: Vec, velocity: Vec, dt: number, bounds: PanBounds): Inertia {
  const decay = Math.exp(-dt / INERTIA_TAU)
  const vx = velocity.x * decay
  const vy = velocity.y * decay
  const next = { x: offset.x + vx * dt, y: offset.y + vy * dt }
  const clamped = clampPan(next, bounds)
  const v = {
    x: clamped.x === next.x ? vx : 0,
    y: clamped.y === next.y ? vy : 0,
  }
  const done = Math.hypot(v.x, v.y) < INERTIA_STOP
  return { offset: clamped, velocity: done ? { x: 0, y: 0 } : v, done }
}

/**
 * 地図の上の点（地図の左上からの px）を見せる位置。横はいつも地図の真ん中（いまここ に横を合わせると、
 * 反対の列の入り口が窓のふちで切れるため。計画レビューの必須1）。縦は見える窓の FOCUS_ANCHOR_Y の高さ
 */
export function focusOffset(
  pointY: number,
  view: Size,
  map: Size,
  insets: Insets,
  bounds: PanBounds,
): Vec {
  const x = (view.width - map.width) / 2
  const visible = view.height - insets.top - insets.bottom
  const y = insets.top + visible * FOCUS_ANCHOR_Y - pointY
  return clampPan({ x, y }, bounds)
}

/** 点が見える窓の中にあるか（margin px だけ内側で見る） */
export function isPointVisible(
  point: Vec,
  offset: Vec,
  view: Size,
  insets: Insets,
  margin: number,
): boolean {
  const sx = point.x + offset.x
  const sy = point.y + offset.y
  return (
    sx >= margin &&
    sx <= view.width - margin &&
    sy >= insets.top + margin &&
    sy <= view.height - insets.bottom - margin
  )
}

/** 寄せる動きの途中の位置（t は始めからの ms）。ゆっくり止まる（3次の ease-out） */
export function glideAt(
  from: Vec,
  to: Vec,
  t: number,
): { readonly offset: Vec; readonly done: boolean } {
  const p = clamp(t / GLIDE_MS, 0, 1)
  const e = 1 - (1 - p) ** 3
  return {
    offset: { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e },
    done: p >= 1,
  }
}

/** ホイールの回転を、動かす量（px）に直す。縦の回転は上下、Shift か横の回転は左右（地図は回した向きと逆に動く） */
export function wheelDelta(
  e: {
    readonly deltaX: number
    readonly deltaY: number
    readonly deltaMode: number
    readonly shiftKey: boolean
  },
  pageHeight: number,
): Vec {
  const unit = e.deltaMode === 1 ? WHEEL_LINE_PX : e.deltaMode === 2 ? pageHeight : 1
  const dx = e.deltaX * unit
  const dy = e.deltaY * unit
  return e.shiftKey && dx === 0 ? { x: -dy, y: 0 } : { x: -dx, y: -dy }
}
