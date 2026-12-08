// 生成器で使う、乱数の小さな道具。

import { at } from '../array.ts'
import { nextInt, type RngResult, type RngState } from '../random.ts'

/** 候補から1つを一様に選ぶ */
export function choose<T>(rng: RngState, items: readonly T[]): RngResult<T> {
  const [index, next] = nextInt(rng, 0, items.length - 1)
  return [at(items, index), next]
}

/** min 以上 max 以下で、step の倍数の整数 */
export function intStep(rng: RngState, min: number, max: number, step: number): RngResult<number> {
  const [k, next] = nextInt(rng, Math.ceil(min / step), Math.floor(max / step))
  return [k * step, next]
}
