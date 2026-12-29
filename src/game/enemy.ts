// 敵の強さ（案B）。エリア別のHP調整後、難易度倍率を掛ける。ぬしの固定値は難易度補正済み。
// 敵の HP・攻撃力は、モンスターの値を直接読まず、ここを通す（tests/architecture.test.ts が検査する）。
// 経験値には掛けない。知恵比べ（チュートリアル戦）の敵は、ここを通さない（HP の代わりに「あと ○問」）。

import type { BattleState } from '../data/saveSchema.ts'
import type { Monster } from '../data/schema.ts'
import type { Balance } from './balance.ts'
import { ceilByRate } from './rate.ts'
import type { Difficulty } from './types.ts'

export type EnemyStats = {
  readonly hp: number
  readonly attack: number
}

/** その番（数えて turn 回目）に ちからを ためるか（ため の後の番は ためない。M15 の D2） */
export function isChargeTurn(
  monster: Monster,
  turn: number,
  charging: boolean,
  balance: Balance,
): boolean {
  const { every } = balance.bossCharge
  return monster.charge === true && !charging && turn % every === every - 1
}

/**
 * その番（数えて turn 回目）が全体攻撃か（M19、いその決定 2026-12-11）。
 * charging は、その番の前に ためていたか（ためた後の強い攻撃の番と、ためる番には重ねない）
 */
export function isSweepTurn(
  monster: Monster,
  turn: number,
  charging: boolean,
  balance: Balance,
): boolean {
  return (
    monster.sweep === true &&
    !charging &&
    !isChargeTurn(monster, turn, charging, balance) &&
    turn % balance.bossSweep.every === 0
  )
}

/** 次の敵の番が全体攻撃か（予告の札。turns は これまでの敵の番の数） */
export function sweepComing(
  monster: Monster,
  turns: number,
  charging: boolean,
  balance: Balance,
): boolean {
  return isSweepTurn(monster, turns + 1, charging, balance)
}

/**
 * 1匹ぶんの攻撃の量の幅（ゆれ。BALANCE.enemyDamageSpread）。敵の番（run.ts）と「危ない！」の線（save.ts）が同じ幅を使う
 */
export function damageRange(base: number, balance: Balance): { low: number; high: number } {
  const spread = balance.enemyDamageSpread
  return { low: Math.round(base * (1 - spread)), high: Math.round(base * (1 + spread)) }
}

/** 全体攻撃の1匹ぶんの量（ゆれの前。攻撃力 × bossSweep.multiplier の切り上げ） */
export function sweepBase(raw: number, balance: Balance): number {
  return ceilByRate(raw, balance.bossSweep.multiplier)
}

export function enemyStats(monster: Monster, difficulty: Difficulty, balance: Balance): EnemyStats {
  const scale = balance.enemyScale[difficulty]
  const fixed = Object.hasOwn(balance.bossStats, monster.id)
    ? balance.bossStats[monster.id]
    : undefined
  // のんびりの小さな反撃（森の2〜3など）が切り上げで急に強くなるのを避ける。
  const attack =
    fixed?.attack[difficulty] ??
    (difficulty === 'relaxed'
      ? Math.round(monster.attack * scale.attack)
      : ceilByRate(monster.attack, scale.attack))
  if (fixed !== undefined) return { hp: fixed.hp[difficulty], attack }

  return { hp: ceilByRate(areaHp(monster, difficulty, balance), scale.hp), attack }
}

function areaHp(monster: Monster, difficulty: Difficulty, balance: Balance): number {
  // 本番の個体IDは「基本ID-エリアID」。通常・レア・修行の全件で検査する。
  const prefix = `${monster.baseId}-`
  const areaId = monster.id.startsWith(prefix) ? monster.id.slice(prefix.length) : ''
  const rates = Object.hasOwn(balance.enemyHpPercent, areaId)
    ? balance.enemyHpPercent[areaId]
    : undefined
  const percent = difficulty === 'relaxed' ? (rates?.relaxed ?? rates?.base) : rates?.base
  return percent === undefined ? monster.hp : Math.round((monster.hp * percent) / 100)
}

/** HP引き下げ前に始めた戦闘では、累積ダメージと残HPの合計を下回らない。
 * 敗北時の経験値・削った割合・結果表示中のHPバーで分母をそろえる。 */
export function battleMaxHp(monster: Monster, battle: BattleState, balance: Balance): number {
  const hp = enemyStats(monster, battle.difficulty, balance).hp
  const total = battle.enemyHp + battle.damageDealt
  // 新しく始めた戦闘は、残HPと実際に削った量の合計が常に開始時のHPになる。
  // それより小さい旧戦闘では、前版と同じ計算を保つ。さらに古い戦闘の上限補正も含む。
  if (battle.difficulty === 'relaxed' && total < hp) {
    if (battle.isBoss) {
      const previous = balance.bossStats[monster.id]?.previousRelaxedHp
      if (previous !== undefined) return Math.max(previous, total)
    } else {
      const previous = ceilByRate(
        areaHp(monster, battle.difficulty, balance),
        balance.previousRelaxedHpScale,
      )
      if (battle.enemyHp <= previous) return previous
    }
  }
  return battle.isBoss ? Math.max(hp, total) : hp
}
