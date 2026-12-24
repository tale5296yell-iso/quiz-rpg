// 現版の操作で作った戦闘を旧版の移行試験に使うとき、v13で追加した3欄を除く。
import type { BattleState } from '../../src/data/saveSchema.ts'

export function beforeV13(battle: BattleState | null) {
  if (battle === null) return null
  const { tailwind: _wind, iceHeart: _ice, shadowHide: _shadow, ...old } = battle
  return old
}
