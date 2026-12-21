// 仲間の攻撃力と敵HPの変更。修復でHPを切り詰める前に、旧戦闘を一度だけ換算する。
// この関数で変換できないデータは migrateSave が invalid にする。端末内の原本は残す。

import type { Save } from '../data/saveSchema.ts'
import type { Difficulty } from '../game/types.ts'
import { type MigrationStats, V9_TO_V10 } from './migrationStatsV9.ts'

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function statsOf(id: string): MigrationStats | undefined {
  return Object.hasOwn(V9_TO_V10, id) ? V9_TO_V10[id] : undefined
}

// 各組は旧基礎HPに掛ける割合（十分率）、新最大HPの列番号。旧版の切り上げを整数で再現。
const SCALES = { relaxed: [10, 1], normal: [15, 2], challenge: [18, 3] } as const

function oldMaxima(stats: MigrationStats, difficulty: Difficulty): number[] {
  return stats[0].map((base) => Math.ceil((base * SCALES[difficulty][0]) / 10))
}

function remaining(oldHp: number, oldMax: number, newMax: number): number {
  return Math.max(1, Math.round((newMax * oldHp) / oldMax))
}

function allDown(members: unknown): boolean {
  return (
    Array.isArray(members) &&
    members.length > 0 &&
    members.every((m: unknown) => object(m) && m.hp === 0)
  )
}

export function migrateV9toV10(raw: unknown): unknown {
  if (!object(raw)) return raw
  const next = { ...raw, schemaVersion: 10 }
  const run = raw.run
  if (!object(run) || !object(run.battle)) return next
  const battle = run.battle
  if ('legacyDefeatExp' in battle) throw new Error('旧版にない経験値の指定')
  // 知恵比べは残り問題数。撃破済みは残HPが0で、旧版の累積にとどめの超過分も含む。
  if (battle.isTutorial === true) {
    if (battle.isBoss) throw new Error('ぬしは知恵比べに出ない')
    return next
  }
  if (battle.enemyHp === 0) {
    if (battle.phase !== 'result' && battle.phase !== 'won') throw new Error('撃破前に敵のHPが0')
    return next
  }

  const { enemyHp, damageDealt, difficulty, monsterId } = battle
  const stats = typeof monsterId === 'string' ? statsOf(monsterId) : undefined
  if (
    stats === undefined ||
    battle.isBoss !== (stats[4] !== undefined) ||
    (difficulty !== 'relaxed' && difficulty !== 'normal' && difficulty !== 'challenge') ||
    typeof enemyHp !== 'number' ||
    !Number.isSafeInteger(enemyHp) ||
    enemyHp <= 0 ||
    typeof damageDealt !== 'number' ||
    !Number.isSafeInteger(damageDealt) ||
    damageDealt < 0 ||
    battle.phase === 'won'
  ) {
    throw new Error('戦闘中の敵を特定できない')
  }

  const oldMax = enemyHp + damageDealt
  if (!oldMaxima(stats, difficulty).includes(oldMax)) throw new Error('旧最大HPが一致しない')
  const newMax = stats[SCALES[difficulty][1]]
  const hp = remaining(enemyHp, oldMax, newMax)
  // 旧版の敗北経験値率は1。全滅の結果から［次へ］を押すまでは未付与。lost では再付与しない。
  const pending =
    stats[4] !== undefined && battle.phase === 'result' && allDown(run.members)
      ? { legacyDefeatExp: Math.floor((stats[4] * damageDealt) / oldMax) }
      : {}
  return {
    ...next,
    run: { ...run, battle: { ...battle, enemyHp: hp, damageDealt: newMax - hp, ...pending } },
  }
}

/** 再読込やファイル復元でも、実際に旧版の全滅から移行し得る値しか認めない。 */
export function validLegacyDefeatExp(save: Save): boolean {
  const run = save.run
  const battle = run?.battle
  if (!run || !battle || battle.legacyDefeatExp === undefined) return true
  const stats = statsOf(battle.monsterId)
  const exp = stats?.[4]
  if (
    stats === undefined ||
    exp === undefined ||
    battle.legacyDefeatExp >= exp ||
    run.mode !== 'stage' ||
    !battle.isBoss ||
    battle.isTutorial ||
    battle.phase !== 'result' ||
    battle.enemyHp <= 0 ||
    !allDown(run.members)
  ) {
    return false
  }
  const max = stats[SCALES[battle.difficulty][1]]
  if (battle.enemyHp + battle.damageDealt !== max) return false
  // 旧最大HPは最大443。旧残HPを全て試し、丸め後の残HPと付与額が両方一致する組を探す。
  for (const oldMax of oldMaxima(stats, battle.difficulty)) {
    for (let hp = 1; hp <= oldMax; hp++) {
      if (
        remaining(hp, oldMax, max) === battle.enemyHp &&
        Math.floor((exp * (oldMax - hp)) / oldMax) === battle.legacyDefeatExp
      ) {
        return true
      }
    }
  }
  return false
}
