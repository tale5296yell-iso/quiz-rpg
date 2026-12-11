// バー（M9 の D1）：仲間の HP・敵の HP。伸び縮みは transform: scaleX（theme.css の .qbar）。
// 値は横の数字で読めるので、バーは飾り（aria-hidden）。危険は色に加えて点滅と「あぶない！」の文字で示す（呼ぶ側）。

import type { CSSProperties } from 'react'

export type BarProps = {
  readonly value: number
  readonly max: number
  readonly tone: 'hp' | 'enemy'
  readonly danger?: boolean
  /** 遅れて減る白い帯（敵の HP） */
  readonly lag?: boolean
  readonly className?: string
}

export function barRatio(value: number, max: number): number {
  return max <= 0 ? 0 : Math.max(0, Math.min(1, value / max))
}

export function Bar({ value, max, tone, danger = false, lag = false, className = '' }: BarProps) {
  const ratio = barRatio(value, max)
  const style = { '--ratio': ratio } as CSSProperties
  return (
    <div
      className={`qbar qbar-${tone} ${danger ? 'qbar-danger' : ''} ${className}`}
      style={style}
      aria-hidden="true"
    >
      {lag ? <i className="qbar-lag" /> : null}
      <i className="qbar-fill" />
    </div>
  )
}
