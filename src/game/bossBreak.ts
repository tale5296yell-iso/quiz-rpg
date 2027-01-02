// ぬし戦で答えた分だけを保存済みのステージ記録から読む。中断しても同じ値で再開できる。
import type { BattleState, RunState } from '../data/saveSchema.ts'
import type { Balance } from './balance.ts'

export function hasBossBreak(battle: Pick<BattleState, 'isBoss' | 'isTutorial' | 'difficulty'>) {
  return battle.isBoss && !battle.isTutorial && battle.difficulty !== 'relaxed'
}

export function breakLimit(run: Pick<RunState, 'areaId'>, balance: Balance): number {
  const { limit, limitByArea } = balance.bossBreak
  return Object.hasOwn(limitByArea, run.areaId) ? (limitByArea[run.areaId] ?? limit) : limit
}

export function breakCharge(run: RunState, balance: Balance): number {
  const b = run.battle
  if (!b || !hasBossBreak(b)) return 0
  const answered = b.questionCount - (b.current?.answered === null ? 1 : 0)
  if (answered <= 0) return 0
  const limit = breakLimit(run, balance)
  const { highStar, bonus, regular } = balance.bossBreak
  let charge = 0
  for (const a of run.stageAnswers.slice(-answered)) {
    if (!a.correct) continue
    if (charge === limit) {
      charge = 0
      continue
    }
    charge = Math.min(limit, charge + (a.weakness || a.stars >= highStar ? bonus : regular))
  }
  return charge
}
