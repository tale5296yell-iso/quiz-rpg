// BGM の「望む状態」と「今の状態」から、何をするかを決める（M11 の D9）。純粋。
// 書き出し（非同期）と resume（非同期）の間に画面が変わる・オフにする・同じ曲を2回望む、が起きても、
// 曲が重ならず、オフなら鳴らないようにするため、player は契機のたびにこれを呼んで、結果だけを行う。

import type { TrackId } from './tracks.ts'

export type BgmFacts = {
  /** BGM がオンか */
  readonly enabled: boolean
  /** AudioContext が動いているか（自動再生または操作で再開し、裏に回っていない） */
  readonly running: boolean
  /** 鳴らしたい曲（無音なら null） */
  readonly desired: TrackId | null
  /** 鳴らしたい曲の書き出しが済んでいるか */
  readonly ready: boolean
  /** 今鳴っている曲（なければ null） */
  readonly current: TrackId | null
}

/**
 * - none：何もしない
 * - stop：今の曲を止める（フェードアウト）
 * - start：鳴らしたい曲を始める
 * - switch：今の曲を止めて、鳴らしたい曲を始める
 */
export type BgmPlan = 'none' | 'stop' | 'start' | 'switch'

export function planBgm(f: BgmFacts): BgmPlan {
  const canPlay = f.enabled && f.running && f.desired !== null
  if (!canPlay) return f.current === null ? 'none' : 'stop'
  if (f.current === f.desired) return 'none'
  // 鳴らしたい曲がまだ書き出し中なら、今の曲（もう望まれていない）だけを止めて待つ
  if (!f.ready) return f.current === null ? 'none' : 'stop'
  return f.current === null ? 'start' : 'switch'
}

/** 書き出しを始めるか（オンで、鳴らしたい曲が書き出し済みでも書き出し中でもない） */
export function shouldRender(enabled: boolean, wanted: TrackId | null, known: boolean): boolean {
  return enabled && wanted !== null && !known
}
