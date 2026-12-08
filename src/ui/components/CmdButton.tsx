// コマンドのボタン（M9 の D4。縦56px以上。design.md 6.3）。CSS は theme.css の .cbtn

import type { ReactNode } from 'react'

export type CmdVariant = 'normal' | 'primary' | 'quiet'

export type CmdButtonProps = {
  readonly onClick: () => void
  readonly children: ReactNode
  readonly variant?: CmdVariant
  readonly disabled?: boolean
  /** 光らせる（案内）。'green' は危険時の いやし */
  readonly glow?: boolean | 'green'
  /** ▶ を添える（先へ進むボタン） */
  readonly go?: boolean
  readonly wide?: boolean
  readonly className?: string
  readonly label?: string
}

export function CmdButton({
  onClick,
  children,
  variant = 'normal',
  disabled = false,
  glow = false,
  go = false,
  wide = false,
  className = '',
  label,
}: CmdButtonProps) {
  const glowClass = glow === 'green' ? 'q-glow q-glow-green' : glow ? 'q-glow' : ''
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`cbtn ${variant === 'primary' ? 'cbtn-primary' : variant === 'quiet' ? 'cbtn-quiet' : ''} ${go ? 'cbtn-go' : ''} ${wide ? 'cbtn-wide' : ''} ${disabled ? 'cbtn-dim' : ''} ${glowClass} ${className}`}
    >
      {children}
    </button>
  )
}
