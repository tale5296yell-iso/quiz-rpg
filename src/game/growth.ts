// 仲間の育ち（M20 の D4・D5）。倒したときの経験値の量、笛のダブりの経験値、1匹に経験値を足す。純粋関数。
// 経験値を増やす道（レア・ダブり。M21 で修行）は、ここを通す。

import type { BattleState, Save } from '../data/saveSchema.ts'
import type { Area, Monster } from '../data/schema.ts'
import type { Balance } from './balance.ts'
import type { GameContext } from './context.ts'
import { enemyStats } from './enemy.ts'
import { levelFromExp } from './progression.ts'
import { floorByRate } from './rate.ts'
import { areaZakoIds, isRareMonster } from './stages.ts'

/**
 * 倒したときの経験値の量（けいけんアップ を掛ける前。M20 の D5）。レアは rareExpMultiplier を掛ける（約5倍。P7）。
 * 勝ちの処理・次の札の見込み・ステージクリアの画面の合計は、ここを使う（計画レビュー EN 参考2）
 */
export function defeatExp(monster: Monster, area: Area, balance: Balance): number {
  return isRareMonster(area, monster.id)
    ? floorByRate(monster.exp, balance.growth.rareExpMultiplier)
    : monster.exp
}

/** ぬしに負けたときの経験値。仲間ごとの倍率を掛ける前の値を配布と表示で共用する。 */
export function bossLossExp(monster: Monster, battle: BattleState, balance: Balance): number {
  return (
    battle.legacyDefeatExp ??
    floorByRate(
      monster.exp * battle.damageDealt,
      balance.bossDefeatExpRate,
      // HP引き下げ前の戦闘は残HPと累積ダメージの合計を下回る分母にしない。
      Math.max(
        enemyStats(monster, battle.difficulty, balance).hp,
        battle.enemyHp + battle.damageDealt,
      ),
    )
  )
}

/** 笛のダブりの経験値（そのエリアのザコの経験値の平均 × duplicateBattles。切り捨て。K3） */
export function duplicateExp(area: Area, ctx: GameContext): number {
  const exps = areaZakoIds(area).flatMap((id) => {
    const m = ctx.index.monsterById.get(id)
    return m === undefined ? [] : [m.exp]
  })
  if (exps.length === 0) return 0
  const total = exps.reduce((a, b) => a + b, 0)
  return floorByRate(total, ctx.balance.growth.duplicateBattles, exps.length)
}

/** レベルの上限か */
export function isMaxLevel(exp: number, balance: Balance): boolean {
  return levelFromExp(exp, balance) >= balance.expTable.length
}

/**
 * 仲間1匹に経験値を足す（いなければ そのまま）。上がる前と後の Lv を返す。
 * 上限の Lv を越える分も exp には入れる（Lv は表の長さで止まる）
 */
export function addCompanionExp(
  save: Save,
  id: string,
  amount: number,
  balance: Balance,
): { readonly save: Save; readonly levelFrom: number; readonly levelTo: number } {
  const companion = save.progress.companions.find((c) => c.id === id)
  if (companion === undefined) return { save, levelFrom: 1, levelTo: 1 }
  const levelFrom = levelFromExp(companion.exp, balance)
  if (amount <= 0) return { save, levelFrom, levelTo: levelFrom }
  const exp = companion.exp + amount
  return {
    save: {
      ...save,
      progress: {
        ...save.progress,
        companions: save.progress.companions.map((c) => (c.id === id ? { ...c, exp } : c)),
      },
    },
    levelFrom,
    levelTo: levelFromExp(exp, balance),
  }
}
