// 入力の受け付け（M3 の D10）。演出の再生中と、場面が切り替わった直後（約0.4秒）のタップを捨てる。
// 判定は playback.ts の acceptInput（純粋関数）。ここは「その場面をいつ描いたか」を覚えるだけ。

import { useCallback, useEffect, useRef } from 'react'
import { playSelect } from '../sound/useSfx.ts'
import { acceptInput } from './playback.ts'

/**
 * scene は場面の識別子（画面・eventSeq・開いているモーダルなど）。描いた時刻は effect で記録するので、
 * 描いた直後（effect の前）のタップと、前の場面で作ったハンドラーのタップは、どちらも捨てる。
 */
export type GuardOptions = {
  /** 決定の音を鳴らさない（回答・呪文など、すぐに演出の音が鳴るボタン。M9 の D7） */
  readonly silent?: boolean
}

export function useInputGuard(
  scene: string,
  playing: boolean,
  guardMs: number,
): (fn: () => void, options?: GuardOptions) => () => void {
  const shown = useRef<{ readonly scene: string; readonly at: number } | null>(null)
  useEffect(() => {
    shown.current = { scene, at: performance.now() }
  }, [scene])
  return useCallback(
    (fn: () => void, options?: GuardOptions) => () => {
      const s = shown.current
      const shownAt = s !== null && s.scene === scene ? s.at : null
      if (!acceptInput(performance.now(), shownAt, playing, guardMs)) return
      if (options?.silent !== true) playSelect()
      fn()
    },
    [scene, playing, guardMs],
  )
}
