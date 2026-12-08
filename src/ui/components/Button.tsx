// ボタン（design.md 6.3：縦56px以上）。押せないときは、見た目と aria で示す。

import type { ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger'

const VARIANT: Readonly<Record<Variant, string>> = {
  primary:
    'border-2 border-amber-300 bg-emerald-700 text-white shadow-[0_4px_0_rgb(6_78_59)] active:translate-y-0.5',
  secondary:
    'border-2 border-[var(--wood)] bg-[var(--parchment)] text-stone-800 shadow-[0_3px_0_var(--wood-dark)] active:translate-y-0.5',
  quiet: 'bg-transparent text-stone-700 underline underline-offset-4',
  danger: 'bg-rose-600 text-white shadow-[0_4px_0_rgb(159_18_57)] active:translate-y-0.5',
}

export type ButtonProps = {
  readonly onClick: () => void
  readonly children: ReactNode
  readonly variant?: Variant
  readonly disabled?: boolean
  readonly glow?: boolean
  readonly className?: string
  readonly label?: string
}

export function Button({
  onClick,
  children,
  variant = 'primary',
  disabled = false,
  glow = false,
  className = '',
  label,
}: ButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`text-ui min-h-14 rounded-2xl px-4 py-2 text-lg font-bold transition-transform disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none ${VARIANT[variant]} ${glow ? 'fx-glow' : ''} ${className}`}
    >
      {children}
    </button>
  )
}
