// 呼び笛の画面の判断（M20 の D3・D7・D9）。純粋関数。コンポーネントは表示に徹する。

import type { GameEvent, Save } from '../../data/saveSchema.ts'
import type { Area, Monster } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import { bondOf } from '../../game/party.ts'
import type { WhistleKind } from '../../game/types.ts'
import {
  firstWhistleReady,
  type WhistleBlock,
  whistleBlock,
  whistleCandidates,
} from '../../game/whistle.ts'
import { playKey } from '../state/appState.ts'

/** ステージ一覧の笛のボタン（出さないなら null。笛をもらう前・そのエリアで倒した子がいないとき） */
export type WhistleButton = {
  readonly shards: number
  readonly cost: number
  /** 吹けない理由（吹けるなら null） */
  readonly block: Exclude<WhistleBlock, 'notGiven' | 'noCandidate'> | null
  /** かけらが足りないときの、あと何こ */
  readonly need: number
}

export function whistleButtonView(save: Save, area: Area, ctx: GameContext): WhistleButton | null {
  const block = whistleBlock(save, area, ctx)
  if (block === 'notGiven' || block === 'noCandidate') return null
  const cost = ctx.balance.whistle.cost
  const shards = save.progress.shards
  return { shards, cost, block, need: Math.max(0, cost - shards) }
}

/** ステージクリアの画面の一言「笛が 吹けるよ（ステージ一覧で）」（D3：笛をもらっていて、かけらが足り、候補がいる） */
export function stageClearWhistleHint(save: Save, area: Area, ctx: GameContext): boolean {
  return (
    save.progress.whistle.given &&
    save.progress.shards >= ctx.balance.whistle.cost &&
    whistleCandidates(save, area, ctx).length > 0
  )
}

/** 母の窓（1回目の笛）を出すか（地図・ステージ一覧・ステージクリアの場面） */
export function firstWhistlePrompt(save: Save, ctx: GameContext): boolean {
  return firstWhistleReady(save, ctx)
}

/** 笛の結果（演出と結果の窓）。見せる笛がなければ null */
export type WhistleResult = {
  readonly key: string
  readonly monster: Monster
  readonly kind: WhistleKind
  readonly first: boolean
  readonly isNew: boolean
  readonly expGained: number
  readonly shardsGained: number
  readonly levelFrom: number
  readonly levelTo: number
  readonly bondFrom: number
  readonly bondTo: number
  /** 次の★まで、あと何回 来れば よいか（★3 なら null） */
  readonly nextBondIn: number | null
  /** 新しく来て、顔ぶれに入った */
  readonly inParty: boolean
  /** 1回目の笛で来たとき、次に吹ける かけらの数（案内に出す） */
  readonly cost: number
}

export function whistleResultView(
  save: Save,
  seen: string | null,
  ctx: GameContext,
): WhistleResult | null {
  const key = playKey(save)
  if (seen === key) return null
  const event = save.events.find(
    (e): e is Extract<GameEvent, { type: 'whistleBlown' }> => e.type === 'whistleBlown',
  )
  if (event === undefined) return null
  const monster = ctx.index.monsterById.get(event.companionId)
  if (monster === undefined) return null
  const visits = save.progress.companions.find((c) => c.id === event.companionId)?.visits ?? 1
  const { star2Visits, star3Visits } = ctx.balance.bond
  const bond = bondOf(visits, ctx.balance)
  return {
    key,
    monster,
    kind: event.kind,
    first: event.first,
    isNew: event.isNew,
    expGained: event.expGained,
    shardsGained: event.shardsGained,
    levelFrom: event.levelFrom,
    levelTo: event.levelTo,
    bondFrom: event.bondFrom,
    bondTo: event.bondTo,
    nextBondIn: bond >= 3 ? null : (bond === 1 ? star2Visits : star3Visits) - visits,
    inParty: event.isNew && save.progress.party.includes(event.companionId),
    cost: ctx.balance.whistle.cost,
  }
}

/** 笛の予兆の光（D9）：ふつうは白、レアは虹、ぬしは暗く */
export function whistleGlow(kind: WhistleKind): 'white' | 'rainbow' | 'dark' {
  return kind === 'boss' ? 'dark' : kind === 'rare' ? 'rainbow' : 'white'
}
