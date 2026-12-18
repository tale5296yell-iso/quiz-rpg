// シード付きの乱数（mulberry32）。
// 乱数の状態は「ただの数値」として受け渡し、関数は新しい状態を返す（design.md 8.2）。
// ゲームの状態に rngState として入れておけば、同じ状態と行動からは必ず同じ結果になる。

import { at } from './array.ts'

/** 乱数の状態（32ビットの符号なし整数） */
export type RngState = number

/** 乱数の値と、進めた後の状態 */
export type RngResult<T> = readonly [value: T, next: RngState]

/** シードから乱数の状態を作る */
export function seedRng(seed: number): RngState {
  return seed >>> 0
}

/** 0 以上 1 未満の数 */
export function nextFloat(state: RngState): RngResult<number> {
  const next = (state + 0x6d2b79f5) >>> 0
  let t = next
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296
  return [value, next]
}

/** min 以上 max 以下の整数 */
export function nextInt(state: RngState, min: number, max: number): RngResult<number> {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
    throw new RangeError(`nextInt の範囲が不正です: ${min}〜${max}`)
  }
  const [value, next] = nextFloat(state)
  return [min + Math.floor(value * (max - min + 1)), next]
}

/** 重みに比例して添字を選ぶ（重みは0以上。合計は正であること） */
export function pickWeighted(state: RngState, weights: readonly number[]): RngResult<number> {
  if (weights.length === 0) {
    throw new RangeError('pickWeighted の重みが空です')
  }
  if (weights.some((w) => !Number.isFinite(w) || w < 0)) {
    throw new RangeError('pickWeighted の重みに、負の数か有限でない数があります')
  }
  const total = weights.reduce((sum, w) => sum + w, 0)
  if (total <= 0) {
    throw new RangeError('pickWeighted の重みの合計が0です')
  }
  const [value, next] = nextFloat(state)
  const target = value * total
  let cumulative = 0
  let lastPositive = 0
  for (let i = 0; i < weights.length; i++) {
    const w = at(weights, i)
    if (w <= 0) continue
    lastPositive = i
    cumulative += w
    if (target < cumulative) {
      return [i, next]
    }
  }
  // 浮動小数点の誤差で末尾を超えた場合は、最後の正の重みを返す
  return [lastPositive, next]
}

/** 並びをシャッフルした新しい配列を返す（元の配列は書き換えない） */
export function shuffle<T>(state: RngState, items: readonly T[]): RngResult<T[]> {
  const result = [...items]
  let current = state
  for (let i = result.length - 1; i > 0; i--) {
    const [j, next] = nextInt(current, 0, i)
    current = next
    const a = at(result, i)
    result[i] = at(result, j)
    result[j] = a
  }
  return [result, current]
}

/** 重複なしで count 個を選ぶ（選んだ順に並ぶ） */
export function sample<T>(state: RngState, items: readonly T[], count: number): RngResult<T[]> {
  if (!Number.isInteger(count) || count < 0 || count > items.length) {
    throw new RangeError(`sample の個数が不正です: ${count}（候補 ${items.length}）`)
  }
  const [shuffled, next] = shuffle(state, items)
  return [shuffled.slice(0, count), next]
}

/** FNV-1a（32ビット）の始めの値と掛ける数（決まった数。seedFromText だけが使う） */
const FNV_OFFSET_BASIS = 0x811c9dc5
const FNV_PRIME = 0x01000193

/**
 * 文字列から乱数の状態を作る（同じ文字列なら いつも同じ状態）。保存の状態に欄を足さずに、
 * 先に見せた予告と同じ結果にしたい所（敵のねらう仲間。M28 の D4 の みとおし）で使う
 */
export function seedFromText(text: string): RngState {
  let hash = FNV_OFFSET_BASIS
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), FNV_PRIME)
  }
  return hash >>> 0
}
