// 敵の強さ（M19 の D13 の A）。難易度ごとの倍率（BALANCE.enemyScale）を HP と攻撃力に掛ける（切り上げ）。
// 敵の HP・攻撃力は、モンスターの値を直接読まず、ここを通す（tests/architecture.test.ts が検査する）。
// 経験値には掛けない。知恵比べ（チュートリアル戦）の敵は、ここを通さない（HP の代わりに「あと ○問」）。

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
  return {
    hp: ceilByRate(monster.hp, scale.hp),
    attack: ceilByRate(monster.attack, scale.attack),
  }
}
