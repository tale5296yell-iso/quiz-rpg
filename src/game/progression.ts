// 経験値から、レベル・最大HP・最大MP・習得した呪文を計算する（design.md 4.7・7.1）。
// 保存するのは経験値だけ。ここで求める値は保存しない（8.5）。

import type { Area } from '../data/schema.ts'
import type { Balance } from './balance.ts'
import { SPELL_IDS, type SpellId } from './types.ts'

export type PlayerLevel = {
  readonly level: number
  readonly maxHp: number
  readonly maxMp: number
}

/** 累計経験値からレベルを求める（上限は expTable の長さ） */
export function levelFromExp(exp: number, balance: Balance): number {
  let level = 1
  balance.expTable.forEach((need, index) => {
    if (exp >= need) level = index + 1
  })
  return level
}

export function maxHpAt(level: number, balance: Balance): number {
  return balance.player.baseHp + balance.player.hpPerLevel * (level - 1)
}

export function maxMpAt(level: number, balance: Balance): number {
  return balance.player.baseMp + balance.player.mpPerLevel * (level - 1)
}

export function playerLevel(exp: number, balance: Balance): PlayerLevel {
  const level = levelFromExp(exp, balance)
  return { level, maxHp: maxHpAt(level, balance), maxMp: maxMpAt(level, balance) }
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

/** そのレベルで習得している呪文（習得レベルの順。M15 で v0.3 の呪文も実装した） */
export function learnedSpells(level: number, balance: Balance): SpellId[] {
  return SPELL_IDS.filter((id) => balance.spells[id].learnLevel <= level).sort(
    (a, b) => balance.spells[a].learnLevel - balance.spells[b].learnLevel,
  )
}

/** レベルが from から to に上がったときに、新しく習得する呪文 */
export function spellsLearnedBetween(from: number, to: number, balance: Balance): SpellId[] {
  return learnedSpells(to, balance).filter((id) => balance.spells[id].learnLevel > from)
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
