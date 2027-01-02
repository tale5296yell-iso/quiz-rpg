import type { BattleState } from '../../data/saveSchema.ts'
import { usesBossVolley } from '../effects/bossVolley.ts'
import type { Cue } from '../effects/timeline.ts'

/** 端数はHPではなく目盛り側で扱う。ちょうど75%なら残り3段で、次の段は満タン。 */
function segment(hp: number, max: number) {
  const scaled = (4 * hp) / max
  const left = Math.ceil(scaled)
  return { left, ratio: left === 0 ? 0 : scaled - left + 1 }
}

export function bossHp(
  battle: Pick<BattleState, 'isBoss' | 'isTutorial' | 'difficulty'>,
  max: number,
  hp: number,
  cue: Cue | null,
) {
  if (!usesBossVolley(battle) || max <= 0) return null
  // 被弾の絵は各着弾で変える。ゲージと読み上げ用の数値だけを最後の着弾で進める。
  const attack = cue?.attack
  const before = attack?.initialHp ?? hp
  const value = attack && (cue.landed ?? 0) < attack.hits.length ? before : hp
  const current = segment(value, max)
  const prior = segment(before, max)
  return {
    ...current,
    value,
    // とどめまで0%、満タン以外で100%と表示しない。
    percent: value === max ? 100 : Math.min(99, Math.ceil((100 * value) / max)),
    crossed: current.left > 0 && current.left < prior.left,
    from: prior.ratio,
  }
}
