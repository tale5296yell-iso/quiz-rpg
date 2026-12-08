// 入力の受け付け（M3 の D10）。演出の再生中と、場面が切り替わった直後（約0.4秒）のタップを捨てる。
// 判定は playback.ts の acceptInput（純粋関数）。ここは「その場面をいつ描いたか」を覚えるだけ。

import { useCallback, useEffect, useRef } from 'react'
import { acceptInput } from './playback.ts'

/**
 * scene は場面の識別子（画面・eventSeq・開いているモーダルなど）。描いた時刻は effect で記録するので、
 * 描いた直後（effect の前）のタップと、前の場面で作ったハンドラーのタップは、どちらも捨てる。
 */
export function useInputGuard(
  scene: string,
  playing: boolean,
  guardMs: number,
): (fn: () => void) => () => void {
  const shown = useRef<{ readonly scene: string; readonly at: number } | null>(null)
  useEffect(() => {
    shown.current = { scene, at: performance.now() }
  }, [scene])
  return useCallback(
    (fn: () => void) => () => {
      const s = shown.current
      const shownAt = s !== null && s.scene === scene ? s.at : null
      if (acceptInput(performance.now(), shownAt, playing, guardMs)) fn()
    },
    [scene, playing, guardMs],
  )
}
