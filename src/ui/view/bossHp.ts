import type { BattleState } from '../../data/saveSchema.ts'
import { hasBossBreak } from '../../game/bossBreak.ts'
import type { Cue } from '../effects/timeline.ts'
import type { BattleView } from './battleView.ts'

/** 生存中の 0% と、少し削った直後の 100% を避ける。 */
export function hpPercent(value: number, max: number) {
  if (max <= 0 || value <= 0) return 0
  return value >= max ? 100 : Math.min(99, Math.ceil((100 * value) / max))
}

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
    percent: hpPercent(value, max),
    charge: landed ? attack.breakAfter : cue?.breakBefore,
    breaking: landed && attack.breakReady && value > 0,
    burst: landed && attack.burst,
  }
}

// 攻撃を飛ばすと、着弾の合図を経ずに戦闘記録の残量へ切り替わる。
export function breakFull(gauge: ReturnType<typeof bossHp>, meter: BattleView['bossBreak']) {
  return !!meter && !!gauge && gauge.value > 0 && (gauge.charge ?? meter.charge) === meter.limit
}
