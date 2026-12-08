// 吹き出し（案内・説明）。文字はふりがな記法。

import type { DisplayMode } from '../../game/types.ts'
import { Ruby } from './Ruby.tsx'

export type BubbleProps = {
  readonly text: string
  readonly mode: DisplayMode
  readonly tone?: 'info' | 'danger' | 'tip'
  /** 敵の欄（絵の横）では小さい字にする */
  readonly size?: 'base' | 'sm'
  readonly className?: string
}

const TONE = {
  info: 'border-[var(--wood)] bg-[var(--parchment)]',
  tip: 'border-amber-500 bg-amber-50',
  danger: 'border-rose-500 bg-rose-50',
} as const

export function Bubble({ text, mode, tone = 'tip', size = 'base', className = '' }: BubbleProps) {
  return (
    <div
      className={`text-ui ruby-lines rounded-2xl border-2 px-3 py-1 font-bold shadow-sm ${size === 'sm' ? 'text-sm' : 'text-base'} ${TONE[tone]} ${className}`}
      role="status"
    >
      <Ruby text={text} mode={mode} />
    </div>
  )
}
