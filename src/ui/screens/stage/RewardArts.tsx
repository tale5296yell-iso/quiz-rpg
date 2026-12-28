import { useCallback, useState } from 'react'
import { Ruby } from '../../components/Ruby.tsx'
import { AllyEffect } from '../../effects/ally/AllyEffect.tsx'
import { useReducedMotion } from '../../effects/useReducedMotion.ts'
import { rewardArts } from '../../view/rewardArts.ts'
import type { PlayProps } from '../shared.ts'

// もらった物の表示と並行して流す。演出中も成長の記録と画面送りはこれまでどおり。
export function RewardArts({
  save,
  ctx,
  transition,
}: Pick<PlayProps, 'save' | 'ctx'> & {
  readonly transition: PlayProps['state']['transition']
}) {
  const [arts] = useState(() => rewardArts(save, transition, ctx))
  const [index, setIndex] = useState(0)
  const reduced = useReducedMotion()
  const next = useCallback(() => setIndex((i) => i + 1), [])
  const art = arts[index]
  if (!art || reduced) return null
  const durationMs = (arts.length === 1 ? 1960 : 1460) / (transition?.fastBattle ? 2 : 1)
  return (
    <div
      key={art.name}
      className="reward-art"
      data-art={art.name}
      aria-hidden="true"
      style={{ animationDuration: `${durationMs}ms` }}
    >
      <AllyEffect name={art.name} durationMs={durationMs} onComplete={next} />
      <span className="reward-art-name">
        <Ruby text={art.label} mode={save.profile.display} />
      </span>
    </div>
  )
}
