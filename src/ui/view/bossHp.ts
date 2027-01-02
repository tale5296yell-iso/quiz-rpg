import type { BattleState } from '../../data/saveSchema.ts'
import { hasBossBreak } from '../../game/bossBreak.ts'
import type { Cue } from '../effects/timeline.ts'

export function bossHp(
  battle: Pick<BattleState, 'isBoss' | 'isTutorial' | 'difficulty'>,
  max: number,
  hp: number,
  cue: Cue | null,
) {
  if (!hasBossBreak(battle) || max <= 0) return null
  // 最後の着弾で、全体の残りHP・読み上げ・ブレイクの進みを同時に更新する。
  const attack = cue?.attack
  const landed = attack && (cue.landed ?? 0) >= attack.hits.length
  const value = attack && !landed ? attack.initialHp : hp
  return {
    value,
    danger: value > 0 && value <= max / 4,
    percent: value === max ? 100 : Math.min(99, Math.ceil((100 * value) / max)),
    charge: landed ? attack.breakAfter : cue?.breakBefore,
    breaking: landed && attack.breakReady && value > 0,
    burst: landed && attack.burst,
  }
}
