// 窓（M9 の D1）：深い藍の地に金の枠、4隅の飾り、任意の紋章。ボス戦は赤み。CSS は theme.css の .win

import type { CSSProperties, ReactNode } from 'react'
import { CornerOrnament, Crest } from './Icon.tsx'

export type WindowProps = {
  readonly children: ReactNode
  readonly className?: string
  readonly style?: CSSProperties
  readonly boss?: boolean
  readonly crest?: boolean
  readonly role?: string
  readonly ariaLive?: 'polite'
  readonly ariaModal?: boolean
}

export function Window({
  children,
  className = '',
  style,
  boss = false,
  crest = false,
  role,
  ariaLive,
  ariaModal,
}: WindowProps) {
  return (
    <div
      className={`win ${boss ? 'win-boss' : ''} ${className}`}
      style={style}
      role={role}
      aria-live={ariaLive}
      {...(ariaModal === true ? { 'aria-modal': true } : {})}
    >
      <CornerOrnament corner="tl" />
      <CornerOrnament corner="tr" />
      <CornerOrnament corner="bl" />
      <CornerOrnament corner="br" />
      {crest ? <Crest /> : null}
      {children}
    </div>
  )
}
