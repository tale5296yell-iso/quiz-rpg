import type { BattleState } from '../../data/saveSchema.ts'

/** 難易度は戦闘開始時のもの。知恵比べ・のんびり・道中は従来のテンポと1本のバー。 */
export function usesBossVolley(battle: Pick<BattleState, 'isBoss' | 'isTutorial' | 'difficulty'>) {
  return battle.isBoss && !battle.isTutorial && battle.difficulty !== 'relaxed'
}
