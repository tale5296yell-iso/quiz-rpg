// 経験値から仲間のレベルを、倒した ぬし の数から いそ の スキルを計算する（design.md 4.7・7.1、M19 の N3・N7）。
// 保存するのは経験値と クリア済みのエリアだけ。ここで求める値は保存しない（8.5）。

import type { Area } from '../data/schema.ts'
import type { Balance } from './balance.ts'
import { SPELL_IDS, type SpellId } from './types.ts'

/** 累計経験値からレベルを求める（上限は expTable の長さ） */
export function levelFromExp(exp: number, balance: Balance): number {
  let level = 1
  balance.expTable.forEach((need, index) => {
    if (exp >= need) level = index + 1
  })
  return level
}

/** 次のレベルに必要な累計経験値（上限のレベルなら null） */
export function nextLevelExp(level: number, balance: Balance): number | null {
  return balance.expTable[level] ?? null
}

/** 今のレベルの中での経験値の進み（0〜1。上限のレベルなら 1）。ステータスと勝利の画面のバーに使う */
export function levelProgress(exp: number, balance: Balance): number {
  const level = levelFromExp(exp, balance)
  const start = balance.expTable[level - 1] ?? 0
  const next = nextLevelExp(level, balance)
  if (next === null) return 1
  return Math.min(1, Math.max(0, (exp - start) / Math.max(1, next - start)))
}

/** ぬし を clears 匹 倒したときに覚えている いそ の スキル（覚える順。M19 の K2） */
export function learnedSpells(clears: number, balance: Balance): SpellId[] {
  return SPELL_IDS.filter((id) => balance.spells[id].learnAfterClears <= clears).sort(
    (a, b) => balance.spells[a].learnAfterClears - balance.spells[b].learnAfterClears,
  )
}

/** ぬし の数が from から to に増えたときに、新しく覚える スキル */
export function spellsLearnedBetween(from: number, to: number, balance: Balance): SpellId[] {
  return learnedSpells(to, balance).filter((id) => balance.spells[id].learnAfterClears > from)
}

/**
 * 解放済みのエリア（design.md 4.11）。order が最小のエリアと、1つ前の order のエリアをクリアしたエリア。
 */
export function unlockedAreaIds(
  areas: readonly Area[],
  clearedAreaIds: readonly string[],
): string[] {
  const sorted = [...areas].sort((a, b) => a.order - b.order)
  return sorted
    .filter((_area, i) => {
      const previous = sorted[i - 1]
      return previous === undefined || clearedAreaIds.includes(previous.id)
    })
    .map((area) => area.id)
}
