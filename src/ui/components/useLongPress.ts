// 長押し（いその指摘 2026-12-12：顔ぶれを選ぶ窓で、長押しすると仲間の詳しい窓を開く）。
// 押して LONG_PRESS_MS 動かさずにいると onLong。そのあとの click は1回だけ止める（選ぶ・外すにしない）。
// 指を動かした（一覧のスクロール）・離した・外れたら取りやめる。長押しで出る端末のメニュー（画像の保存など）も止める。

import { type MouseEvent, type PointerEvent, useEffect, useRef } from 'react'

/** 長押しとみなす時間（ミリ秒） */
export const LONG_PRESS_MS = 450
/** これより動いたら長押しをやめる（スクロールとみなす。px） */
const MOVE_TOLERANCE_PX = 10

export function useLongPress(onLong: (() => void) | undefined, onClick: () => void) {
  const timer = useRef<number | null>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const fired = useRef(false)

  const cancel = () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
    start.current = null
  }
  // 外れる（窓を閉じる）ときに、待っている長押しを止める
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  if (onLong === undefined) return { onClick }
  return {
    onPointerDown: (e: PointerEvent) => {
      fired.current = false
      start.current = { x: e.clientX, y: e.clientY }
      timer.current = window.setTimeout(() => {
        timer.current = null
        fired.current = true
        onLong()
      }, LONG_PRESS_MS)
    },
    onPointerMove: (e: PointerEvent) => {
      const s = start.current
      if (s === null) return
      if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > MOVE_TOLERANCE_PX) cancel()
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    onClick: () => {
      if (fired.current) {
        fired.current = false
        return
      }
      onClick()
    },
  }
}
