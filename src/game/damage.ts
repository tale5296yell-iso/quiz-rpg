// 与ダメージ（design.md 4.4・4.5、M19 の D8）。
// レベルは与ダメージに効かない（2章の役割分担の原則）。仲間は1匹ずつ攻撃する（partyAttack。M19 の N17）。ため の枠は1つなので、ため は重ならない。

import type { Balance } from './balance.ts'
import { type AttackKind, type PreparedKind, STARS } from './types.ts'

const MAX_STARS = Math.max(...STARS)

/** 次の正解に乗る ため（保存の battle.prepared のうち、ダメージに要る所） */
export type PreparedEffect = {
  readonly kind: PreparedKind
  readonly power: number
}

/** 正解したときの攻撃の種類（ため がなければ通常） */
export function attackKindOf(prepared: PreparedEffect | null): AttackKind {
  return prepared?.kind ?? 'normal'
}

/**
 * 与ダメージ（M19 の D8）
 *   max(0, ★' × 弱点倍率 ＋ 得意の足し − 敵の得意の引き) × 2ばい の倍率 ＋ みのりの うた の足し
 * - ★'：出題した問題の★。ほしあげ が効いていれば ＋power（★5 まで）
 * - 得意の足し：答えたジャンルが、気絶していない つれている子の誰かの得意なら favoriteBonus（何匹合っても1回）
 * - 敵の得意の引き：答えたジャンルが敵の得意なら enemyFavoriteResist（弱点とは重ならない）
 * - みのりの うた（plus）：倍率と引き算の後に ＋power（0 になった攻撃にも足す。M23 の D2）
 */
export function attackDamage(
  params: {
    readonly stars: number
    readonly weakness: boolean
    readonly favorite: boolean
    readonly resisted: boolean
    readonly prepared: PreparedEffect | null
  },
  balance: Balance,
): number {
  const { prepared } = params
  const stars = Math.min(
    MAX_STARS,
    params.stars + (prepared?.kind === 'starUp' ? prepared.power : 0),
  )
  const weakness = params.weakness ? balance.weaknessMultiplier : 1
  const base = Math.max(
    0,
    stars * weakness +
      (params.favorite ? balance.party.favoriteBonus : 0) -
      (params.resisted ? balance.enemyFavoriteResist : 0),
  )
  if (prepared?.kind === 'double') return base * prepared.power
  if (prepared?.kind === 'plus') return base + prepared.power
  return base
}

/** 1匹ぶんの攻撃（M19 の N17） */
export type AttackHit = {
  /** 攻撃した仲間 */
  readonly by: string
  readonly damage: number
  /** 答えたジャンルが、この子の得意だった（＋1） */
  readonly favorite: boolean
}

/**
 * 仲間の攻撃（M19 の N17）：気絶していない子が1匹ずつ、attackDamage の式で攻撃し、合計が入る。
 * 得意の ＋1 はその子だけ、敵の得意の −1 は1匹ずつから引く。ほしあげ（★）と 2ばい は全員の攻撃に効く。
 * attackers は攻撃する順（顔ぶれの順）
 */
export function partyAttack(
  params: {
    readonly stars: number
    readonly weakness: boolean
    readonly resisted: boolean
    readonly prepared: PreparedEffect | null
    readonly attackers: readonly { readonly id: string; readonly favorite: boolean }[]
  },
  balance: Balance,
): { readonly hits: readonly AttackHit[]; readonly total: number } {
  const hits = params.attackers.map((a) => ({
    by: a.id,
    favorite: a.favorite,
    damage: attackDamage(
      {
        stars: params.stars,
        weakness: params.weakness,
        favorite: a.favorite,
        resisted: params.resisted,
        prepared: params.prepared,
      },
      balance,
    ),
  }))
  return { hits, total: hits.reduce((sum, h) => sum + h.damage, 0) }
}
