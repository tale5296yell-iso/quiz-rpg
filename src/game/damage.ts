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

/**
 * れんけい の足し（M24 の D2）：答えたジャンルを得意にしている仲間（気絶していない子）の数。上限は ため の power（段の cap）。
 * れんけい でなければ 0。ジャンルの候補の札の「＋N」も、ここから出す
 */
export function chainBonus(prepared: PreparedEffect | null, favoriteCount: number): number {
  if (prepared?.kind !== 'chain') return 0
  return Math.max(0, Math.min(prepared.power, favoriteCount))
}

/**
 * おおにぎわい の次の上乗せ（M25 の D2）：k 回目の正解で ＋min(k, cap)。今の power に1つ足し、cap で止める。
 * 正解でだけ育つ（run.ts の answer が、正解の後の ため に使う）
 */
export function grownOonigiwai(power: number, cap: number): number {
  return Math.min(cap, power + 1)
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
 * - れんけい（chain）：倍率と引き算の後に ＋chain（得意が合った仲間の数。上限 power。partyAttack が数える。M24 の D2）
 * - おおにぎわい（oonigiwai）：倍率と引き算の後に ＋power（今の上乗せ。正解のたびに育つのは run.ts。M25 の D2）
 */
export function attackDamage(
  params: {
    readonly stars: number
    readonly weakness: boolean
    readonly favorite: boolean
    readonly resisted: boolean
    readonly prepared: PreparedEffect | null
    /** れんけい の足し（chainBonus。れんけい でなければ 0 か省く） */
    readonly chain?: number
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
  if (prepared?.kind === 'plus' || prepared?.kind === 'oonigiwai') return base + prepared.power
  if (prepared?.kind === 'chain') return base + (params.chain ?? 0)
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
 * れんけい は、得意が合った攻撃する子の数（上限 cap）を全員の攻撃に足す。attackers は攻撃する順（顔ぶれの順）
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
  const chain = chainBonus(params.prepared, params.attackers.filter((a) => a.favorite).length)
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
        chain,
      },
      balance,
    ),
  }))
  return { hits, total: hits.reduce((sum, h) => sum + h.damage, 0) }
}
