// 敵の次の番（M28 の D4。いそのスキル みとおし で、答える前に見せる）。
// 敵の番（run.ts の enemyTurn）と同じ決まりで、「何をして、だれに、どれくらい」を先に求める純粋関数。
// ねらう仲間は乱数の状態（答えで進み方が変わる）に頼らず、戦闘の状態から決める（aimIndex）。
// だから、先に見せた ねらいと、実際の攻撃が食い違わない（交代・おこす で顔ぶれが変われば、ねらいも変わる）。
// ダメージは ゆれ（乱数）があるので、幅で見せる。

import type { BattleState, RunState, Save } from '../data/saveSchema.ts'
import type { Monster } from '../data/schema.ts'
import { guardState } from './allyGuard.ts'
import { at } from './array.ts'
import type { Balance } from './balance.ts'
import type { GameContext } from './context.ts'
import { damageRange, enemyStats, isChargeTurn, isSweepTurn, sweepBase } from './enemy.ts'
import { activeMembers } from './party.ts'
import { nextInt, seedFromText } from './random.ts'

export type EnemyIntent =
  /** 攻撃できる相手がいない */
  | { readonly kind: 'none' }
  /** ちからを ためる（攻撃しない） */
  | { readonly kind: 'charge' }
  | {
      readonly kind: 'attack'
      /** 全体攻撃 */
      readonly sweep: boolean
      /** ためた後の強い攻撃 */
      readonly charged: boolean
      /** まもりのたて で防ぐ（ダメージは 0 になる） */
      readonly shielded: boolean
      /** かばう の子が代わりに受ける */
      readonly covered: boolean
      /** 当たる子（顔ぶれの順） */
      readonly targetIds: readonly string[]
      /** 1匹が受ける量の幅（たての前。かばう で全体攻撃をまとめて受けるなら、その合計） */
      readonly low: number
      readonly high: number
    }

/**
 * 敵がねらう仲間の番号（気絶していない子の並びの中で）。同じ戦闘の同じ番なら、いつも同じ子。
 * 答える前でも後でも変わらない値だけから決める（エリア・倒した数・敵・敵の番の数・気絶していない子）
 */
export function aimIndex(
  run: Pick<RunState, 'areaId' | 'defeatedCount'>,
  battle: Pick<BattleState, 'enemyTurns' | 'charging'>,
  activeIds: readonly string[],
  monster: Pick<Monster, 'id' | 'baseId'>,
  balance: Balance,
): number {
  if (activeIds.length <= 1) return 0
  // 魔王の「星の矢」は、ため攻撃の周期ごとに最初の狙いを決め、続く矢を隣の子に向ける。
  // 顔ぶれが同じなら、みとおしや中断からの再開でも、前の狙いを保存せずに再現できる。
  const offset =
    monster.baseId === 'maou' && !battle.charging ? battle.enemyTurns % balance.bossCharge.every : 0
  const seed = seedFromText(
    [
      run.areaId,
      run.defeatedCount,
      monster.id,
      battle.enemyTurns - offset,
      activeIds.join(','),
    ].join('|'),
  )
  const first = nextInt(seed, 0, activeIds.length - 1)[0]
  return (first + offset) % activeIds.length
}

/** 敵の次の番（敵の番の処理と同じ決まり。run.ts の enemyTurn） */
export function enemyIntent(
  run: RunState,
  battle: BattleState,
  monster: Monster,
  balance: Balance,
  save?: Save,
  ctx?: GameContext,
): EnemyIntent {
  if (battle.shadowHide) return { kind: 'none' }
  const turn = battle.enemyTurns + 1
  if (isChargeTurn(monster, turn, battle.charging, balance)) return { kind: 'charge' }
  const active = activeMembers(run.members)
  if (active.length === 0) return { kind: 'none' }
  const charged = battle.charging
  const attack = enemyStats(monster, battle.difficulty, balance).attack
  const raw = attack * (charged ? balance.bossCharge.multiplier : 1)
  const sweep = isSweepTurn(monster, turn, charged, balance)
  const range = damageRange(sweep ? sweepBase(raw, balance) : raw, balance)
  const guard = save && ctx ? guardState(save, battle, sweep, ctx) : null
  // 解答前は星の守りが効くか未定。下限は誤答での軽減を含め、上限は正解時の量。
  const onMiss = save && ctx && battle.prepared ? guardState(save, battle, sweep, ctx, true) : guard
  const low = onMiss?.reduce(range.low) ?? range.low
  const high = guard?.reduce(range.high) ?? range.high
  const common = { kind: 'attack', sweep, charged, shielded: battle.shield } as const
  const cover = guard?.skipCover ? null : battle.cover
  const coverer = cover === null ? undefined : active.find((m) => m.id === cover.by)
  if (coverer !== undefined) {
    const times = sweep ? active.length : 1
    return {
      ...common,
      covered: true,
      targetIds: [coverer.id],
      low: low * times,
      high: high * times,
    }
  }
  const ids = active.map((m) => m.id)
  return {
    ...common,
    covered: false,
    targetIds:
      sweep || guard?.guardCircle ? ids : [at(ids, aimIndex(run, battle, ids, monster, balance))],
    low,
    high,
  }
}
