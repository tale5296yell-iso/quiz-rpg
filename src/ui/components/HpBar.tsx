// HP・MP のバー。数字を必ず添える（色だけで示さない。design.md 6.3）。
// danger のときは赤く点滅させ、「あぶない！」の文字を出す（4.13）。

export type HpBarProps = {
  readonly label: string
  readonly value: number
  readonly max: number
  readonly tone: 'hp' | 'mp' | 'enemy'
  readonly danger?: boolean
  readonly dangerLabel?: string
}

const TONE = {
  hp: 'bg-emerald-500',
  mp: 'bg-sky-500',
  enemy: 'bg-orange-500',
} as const

export function HpBar({ label, value, max, tone, danger = false, dangerLabel }: HpBarProps) {
  const ratio = max <= 0 ? 0 : Math.max(0, Math.min(1, value / max))
  return (
    <div className="flex items-center gap-2 text-sm font-bold">
      <span className="w-7 shrink-0">{label}</span>
      <div
        className={`relative h-3 flex-1 overflow-hidden rounded-full border border-stone-700 bg-stone-600 ${danger ? 'fx-blink' : ''}`}
        // 値は右の文字（5/20）で読めるので、バーは飾りにする
        aria-hidden="true"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${danger ? 'bg-rose-500' : TONE[tone]}`}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
      <span className="w-14 shrink-0 text-right tabular-nums">
        {value}/{max}
      </span>
      {danger && dangerLabel !== undefined ? (
        <span className="shrink-0 rounded bg-rose-600 px-1 text-xs text-white">{dangerLabel}</span>
      ) : null}
    </div>
  )
}
