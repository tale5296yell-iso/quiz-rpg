// 与ダメージ（design.md 4.4・4.5、M19 の D8）。
// 仲間は1匹ずつ、本人のレベルに応じて攻撃する。ため の枠は1つなので、ため は重ならない。

import type { Save } from '../data/saveSchema.ts'
import { effectiveArt } from './allyAttack.ts'

export { turnChainBonus } from './allyAttack.ts'

import { at } from './array.ts'
import type { Balance } from './balance.ts'
import type { GameContext } from './context.ts'
import { activeMembers, companionLevel } from './party.ts'
import { lossStreakOf } from './save.ts'
import { stageNumber } from './stages.ts'
import { type AttackKind, type GenreId, type PreparedKind, STARS } from './types.ts'

const MAX_STARS = Math.max(...STARS)

/** レベルごとの攻撃倍率。表示と計算で同じ百分率を使う */
export function attackPercent(level: number, balance: Balance): number {
  return at(balance.party.attackPercents, level - 1)
}

/** ぬしへの敗数は難易度共通。再訪・修行・知恵比べには持ち込まない */
function eligibleForRetryBoost(save: Save, balance: Balance): boolean {
  const run = save.run
  return (
    run !== null &&
    stageNumber(run) !== null &&
    run.battle?.isBoss === true &&
    !run.battle.isTutorial &&
    !save.progress.clearedAreaIds.includes(run.areaId) &&
    lossStreakOf(save, run.areaId).boss >= balance.relief.boostAfterBossLosses
  )
}

/** 今の戦闘は開始時の難易度で判定。敗数が確定した後の敗北画面は次回分だけを案内する */
export function retryBoostActive(save: Save, balance: Balance): boolean {
  const battle = save.run?.battle
  return (
    !!battle &&
    battle.phase !== 'lost' &&
    battle.phase !== 'won' &&
    battle.difficulty !== 'relaxed' &&
    eligibleForRetryBoost(save, balance)
  )
}

/** 敗北後の再挑戦では、変更後の難易度が使われる */
export function retryBoostNext(save: Save, balance: Balance): boolean {
  return (
    save.run?.battle?.phase === 'lost' &&
    save.profile.difficulty !== 'relaxed' &&
    eligibleForRetryBoost(save, balance)
  )
}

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
 * 仲間1匹の一撃。弱点は★の部分だけに掛け、本人の得意と敵の得意で増減する。
 * 加算技は下限0の後。レベルと再挑戦の補正を一度に丸め、最後に「2ばい」「ほんき」を掛ける。
 */
export function attackDamage(
  params: {
    readonly stars: number
    readonly retryBoost?: boolean
    readonly weakness: boolean
    readonly favorite: boolean
    readonly level: number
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
  const bonus =
    prepared?.kind === 'plus' || prepared?.kind === 'oonigiwai'
      ? prepared.power
      : prepared?.kind === 'chain'
        ? (params.chain ?? 0)
        : 0
  const retry = params.retryBoost ? balance.relief.retryAttackPercent : 100
  const hit = Math.round(((base + bonus) * attackPercent(params.level, balance) * retry) / 10000)
  return prepared?.kind === 'double' ? hit * prepared.power : hit
}

/** 1匹ぶんの攻撃（M19 の N17） */
export type AttackHit = {
  /** 攻撃した仲間 */
  readonly by: string
  readonly damage: number
  /** 答えたジャンルが、この子の得意だった（基礎値に＋1） */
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
    readonly retryBoost?: boolean
    readonly weakness: boolean
    readonly resisted: boolean
    readonly prepared: PreparedEffect | null
    readonly attackers: readonly {
      readonly id: string
      readonly level: number
      readonly favorite: boolean
    }[]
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
        level: a.level,
        retryBoost: params.retryBoost ?? false,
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

/** 合計を丸めてから各着弾に配分。ぬしのブレイクは全員が0でも先頭に1を保証。 */
export function boostAttack(
  attack: { readonly hits: readonly AttackHit[]; readonly total: number },
  multiplier: number,
  guarantee = false,
) {
  // 百分率を整数にしてから掛ける（50 × 1.15 が 57.499… にずれないように）。
  const percent = Math.round(multiplier * 100)
  let base = 0,
    total = 0
  const hits = attack.hits.map((hit) => {
    base += hit.damage
    const boosted =
      base === 0
        ? guarantee && attack.total === 0
          ? 1
          : 0
        : Math.max(base + 1, Math.round((base * percent) / 100))
    const damage = boosted - total
    total = boosted
    return { ...hit, damage }
  })
  return { hits, total }
}

/**
 * この番の顔ぶれ、レベル、ため、連敗補正を確定。実戦とシミュレーターの候補比較で共有し、
 * 未判明の弱点や敵の得意を見込みに使わないよう、相性の判定は呼び出し側から渡す。
 */
export function attackForTurn(save: Save, ctx: GameContext) {
  const members = activeMembers(save.run?.members ?? []).map(({ id }) => ({
    id,
    level: companionLevel(save, id, ctx.balance),
    favorite: ctx.index.monsterById.get(id)?.favorite,
  }))
  const retryBoost = retryBoostActive(save, ctx.balance)
  return (question: { genre: GenreId; stars: number; weakness: boolean; resisted: boolean }) =>
    partyAttack(
      {
        stars: question.stars,
        weakness: question.weakness,
        resisted: question.resisted,
        prepared: effectiveArt(save, ctx, question.genre, question.stars),
        retryBoost,
        attackers: members.map(({ id, level, favorite }) => ({
          id,
          level,
          favorite: favorite === question.genre,
        })),
      },
      ctx.balance,
    )
}
