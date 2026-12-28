// 呼び笛の画面の判断（M20 の D3・D7・D9）。純粋関数。コンポーネントは表示に徹する。

import type { Save } from '../../data/saveSchema.ts'
import type { Area, Monster } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import { bondOf } from '../../game/party.ts'
import type { WhistleKind } from '../../game/types.ts'
import {
  firstWhistleReady,
  type WhistleBlock,
  whistleBlock,
  whistleCandidates,
  whistleLevelFloor,
  whistleOdds,
} from '../../game/whistle.ts'
import { playKey } from '../state/appState.ts'
import { type AttackRise, attackRise } from './attackView.ts'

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

/** 笛を吹く前の確かめの窓（誤タップを防ぐ一手間。いその指摘 2026-12-12） */
export type WhistleConfirm = {
  readonly cost: number
  /** 吹く前と後の かけらの数 */
  readonly from: number
  readonly to: number
  readonly levelFloor: number
  /** 中断中、新しい仲間が来る可能性があれば事前に控え入りを知らせる */
  readonly reserveNew: boolean
  /** 来るかも しれない子（そのエリアで勝ったザコ・レア、ぬしに勝っていれば ぬし。勝った子だけなので、驚きは減らない） */
  readonly faces: readonly Monster[]
  readonly areaName: string
  readonly nextNew: string
  readonly bossIn: number | null
  readonly chances: readonly {
    readonly monster: Monster
    readonly kind: WhistleKind
    readonly bond: number
    readonly percent: string
  }[]
}

export function whistleConfirmView(save: Save, area: Area, ctx: GameContext): WhistleConfirm {
  const cost = ctx.balance.whistle.cost
  const from = save.progress.shards
  const odds = whistleOdds(save, area, ctx)
  const owned = new Map(save.progress.companions.map((c) => [c.id, c.visits]))
  const percent = (p: number) => `${Number((100 * p).toFixed(2))}%`
  const chances = odds.flatMap(({ id, kind, probability }) => {
    const monster = ctx.index.monsterById.get(id)
    const visits = owned.get(id)
    const bond = visits === undefined ? 0 : bondOf(visits, ctx.balance)
    return monster ? [{ monster, kind, bond, percent: percent(probability), probability }] : []
  })
  // 初めて来る子を先に。同じグループでは確率の高い順に並べる。
  chances.sort((a, b) => Number(a.bond > 0) - Number(b.bond > 0) || b.probability - a.probability)
  const fresh = chances.reduce((sum, c) => (c.bond === 0 ? sum + c.probability : sum), 0)
  const faces = chances.map((c) => c.monster)
  return {
    areaName: area.name,
    chances,
    nextNew: percent(fresh),
    bossIn: odds.some((o) => o.kind === 'boss')
      ? Math.max(1, ctx.balance.whistle.pityLimit + 1 - (save.progress.whistle.pity[area.id] ?? 0))
      : null,
    cost,
    from,
    to: Math.max(0, from - cost),
    levelFloor: whistleLevelFloor(save, ctx),
    reserveNew: save.run !== null && fresh > 0,
    faces,
  }
}

/** ステージクリアの画面の一言「笛で 呼べるよ（ステージ一覧で）」（D3：笛をもらっていて、かけらが足り、候補がいる） */
export function stageClearWhistleHint(save: Save, area: Area, ctx: GameContext): boolean {
  return (
    save.progress.whistle.given &&
    save.progress.shards >= ctx.balance.whistle.cost &&
    whistleCandidates(save, area, ctx).length > 0
  )
}

/** 笛の胸の星が満ちている割合（0〜1。1 なら光る）。M22 の D7 */
export const starRatio = (shards: number, cost: number): number =>
  Math.min(1, Math.max(0, shards) / Math.max(1, cost))

/**
 * 今の笛の星：まだ吹いていない間は、いつも光っている（父が込めておいた1回分）。
 * 吹いた後は、持っている かけらの割合
 */
export function starFill(save: Save, ctx: GameContext): number {
  if (!save.progress.whistle.given) return 1
  return starRatio(save.progress.shards, ctx.balance.whistle.cost)
}

/** 今の勝負でもらった かけらが入る前と後の、笛の星（物語の場面で、かけらが星に入る動きに使う） */
export function starGain(
  save: Save | null,
  ctx: GameContext,
): { readonly from: number; readonly to: number } {
  if (save === null || !save.progress.whistle.given) return { from: 1, to: 1 }
  const { cost } = ctx.balance.whistle
  const { shards } = save.progress
  return {
    from: starRatio(shards - (save.run?.battle?.shardsGained ?? 0), cost),
    to: starRatio(shards, cost),
  }
}

/** 母の窓（1回目の笛）を出すか（地図・ステージ一覧・ステージクリアの場面） */
export function firstWhistlePrompt(save: Save, ctx: GameContext): boolean {
  return firstWhistleReady(save, ctx)
}

/** 笛の結果（演出と結果の窓）。見せる笛がなければ null */
export type WhistleResult = {
  readonly areaId: string
  readonly key: string
  readonly monster: Monster
  readonly kind: WhistleKind
  readonly first: boolean
  readonly isNew: boolean
  readonly expGained: number
  readonly shardsGained: number
  readonly levelFrom: number
  readonly levelTo: number
  readonly attack: AttackRise
  readonly bondFrom: number
  readonly bondTo: number
  /** 次の★まで、あと何回 来れば よいか（★3 なら null） */
  readonly nextBondIn: number | null
  /** 新しく来て、顔ぶれに入った */
  readonly inParty: boolean
  /** 中断中の通常の笛で、進行中の顔ぶれに影響するかを結果に添える */
  readonly runNote: 'reserve' | 'hpKept' | null
  /** 1回目の笛で来たとき、次に吹ける かけらの数（案内に出す） */
  readonly cost: number
  /** 吹いた後に残っている かけら（笛の星が空から満ち直す分。M22 の D7） */
  readonly shards: number
  /** 演出の舞台：吹いたエリアの道の絵（art.json の backdrops のキー。なければ null） */
  readonly field: string | null
  /** めずらしい子の「格上げ」（白い光から途中で虹に変わる。試作の いそ の好み。key から決まる） */
  readonly upgrade: boolean
}

export function whistleResultView(
  save: Save,
  seen: string | null,
  ctx: GameContext,
): WhistleResult | null {
  const key = playKey(save)
  if (seen === key) return null
  const event = save.events.at(-1)
  if (event?.type !== 'whistleBlown') return null
  const monster = ctx.index.monsterById.get(event.companionId)
  if (monster === undefined) return null
  const visits = save.progress.companions.find((c) => c.id === event.companionId)?.visits ?? 1
  const { star2Visits, star3Visits } = ctx.balance.bond
  const bond = bondOf(visits, ctx.balance)
  const inParty = event.isNew && save.progress.party.includes(event.companionId)
  let runNote: WhistleResult['runNote'] = null
  if (save.run && !event.first) {
    if (event.isNew && !inParty) runNote = 'reserve'
    else if (
      event.levelTo > event.levelFrom &&
      save.run.members.some((m) => m.id === event.companionId)
    )
      runNote = 'hpKept'
  }
  return {
    key,
    monster,
    areaId: event.areaId,
    kind: event.kind,
    first: event.first,
    isNew: event.isNew,
    expGained: event.expGained,
    shardsGained: event.shardsGained,
    levelFrom: event.levelFrom,
    levelTo: event.levelTo,
    attack: attackRise(event.levelFrom, event.levelTo, ctx.balance),
    bondFrom: event.bondFrom,
    bondTo: event.bondTo,
    nextBondIn: bond >= 3 ? null : (bond === 1 ? star2Visits : star3Visits) - visits,
    inParty,
    runNote,
    cost: ctx.balance.whistle.cost,
    shards: save.progress.shards,
    field: whistleField(ctx.index.areaById.get(event.areaId), event.kind),
    upgrade: event.kind === 'rare' && rareUpgrade(key),
  }
}

/**
 * 演出の舞台の道の絵（M20 の D9。試作の「道の奥から だれかが来る」）：エリアの道の絵の3枚目（奥の道）。
 * ぬしは いちばん奥（ぬしの手前の道）。道の絵がないエリアは null（暗い地のまま）
 */
export function whistleField(area: Area | undefined, kind: WhistleKind): string | null {
  if (area === undefined) return null
  const fields = [...new Set(area.stages.flatMap((s) => s.fields ?? []))]
  if (fields.length === 0) return null
  // 道を足した章でも笛の背景は従来のまま。橋や積み石を会話より先に出さない。
  const original = `${area.id}-field-3`
  if (kind !== 'boss' && fields.includes(original)) return original
  return fields[kind === 'boss' ? fields.length - 1 : Math.min(2, fields.length - 1)] ?? null
}

/** めずらしい子の格上げ（5回に3回。key の文字から決める。画面だけの演出なので乱数の状態を使わない） */
export function rareUpgrade(key: string): boolean {
  let h = 0
  for (const ch of key) h = (h * 31 + (ch.codePointAt(0) ?? 0)) % 1000003
  return h % 5 < 3
}

/** 演出の場面（試作の流れ）。blow 笛 → peer 道の奥へ → omen 予兆 →（up 格上げ）→ approach 影絵が近づく → closed 光って目を閉じた絵 → open 目が開く → result */
export type WhistlePhase =
  | 'blow'
  | 'peer'
  | 'omen'
  | 'up'
  | 'approach'
  | 'closed'
  | 'open'
  | 'result'

/** 場面と長さ（ms）の並び。最後は result（長さなし）。動きを減らす設定では 影絵 → 目を閉じた絵 → 結果 だけ、短く */
export function whistleTimeline(
  kind: WhistleKind,
  upgrade: boolean,
  reduced: boolean,
): readonly { readonly phase: WhistlePhase; readonly ms: number }[] {
  if (reduced)
    return [
      { phase: 'approach', ms: 500 },
      { phase: 'closed', ms: 300 },
      { phase: 'open', ms: 200 },
      { phase: 'result', ms: 0 },
    ]
  const omen = kind === 'boss' ? 1850 : kind === 'rare' && upgrade ? 800 : 1000
  return [
    { phase: 'blow', ms: 1100 },
    { phase: 'peer', ms: 900 },
    { phase: 'omen', ms: omen },
    ...(kind === 'rare' && upgrade ? [{ phase: 'up' as const, ms: 900 }] : []),
    { phase: 'approach', ms: kind === 'boss' ? 2050 : 1450 },
    { phase: 'closed', ms: 520 },
    { phase: 'open', ms: 1450 },
    { phase: 'result', ms: 0 },
  ]
}

/** 笛の予兆の光（D9）：ふつうは白、レアは虹、ぬしは暗く */
export function whistleGlow(kind: WhistleKind): 'white' | 'rainbow' | 'dark' {
  return kind === 'boss' ? 'dark' : kind === 'rare' ? 'rainbow' : 'white'
}

/** 笛の結果の窓に並べる札1つ（文は画面が src/text から引く）。hi は金の札（大事な知らせ） */
export type WhistleLine =
  | { readonly kind: 'level'; readonly n: number; readonly hi: true }
  | { readonly kind: 'partyIn' | 'reserve' | 'hpKept'; readonly hi: false }
  | { readonly kind: 'exp'; readonly n: number; readonly hi: false }
  | { readonly kind: 'levelUp'; readonly n: number; readonly hi: true; readonly attack: AttackRise }
  | { readonly kind: 'bondUp'; readonly n: number; readonly hi: true }
  | { readonly kind: 'bondNext'; readonly n: number; readonly s: number; readonly hi: false }
  | { readonly kind: 'shards'; readonly n: number; readonly hi: false }

/**
 * 笛の結果の札（UI レビュー 2026-12-12）。新しく来た子は「Lv○で 来たよ」と顔ぶれ入り、
 * ダブりは 経験値・レベルアップ・仲よし★（上がった／あと何回）。かけらは どちらでも
 */
export function whistleResultLines(r: WhistleResult): WhistleLine[] {
  const lines: WhistleLine[] = []
  if (r.isNew) {
    lines.push({ kind: 'level', n: r.levelTo, hi: true })
    if (r.inParty) lines.push({ kind: 'partyIn', hi: false })
  } else {
    if (r.expGained > 0) lines.push({ kind: 'exp', n: r.expGained, hi: false })
    if (r.levelTo > r.levelFrom)
      lines.push({ kind: 'levelUp', n: r.levelTo, hi: true, attack: r.attack })
    if (r.bondTo > r.bondFrom) lines.push({ kind: 'bondUp', n: r.bondTo, hi: true })
    else if (r.nextBondIn !== null)
      lines.push({ kind: 'bondNext', n: r.nextBondIn, s: r.bondTo + 1, hi: false })
  }
  if (r.runNote) lines.push({ kind: r.runNote, hi: false })
  if (r.shardsGained > 0) lines.push({ kind: 'shards', n: r.shardsGained, hi: false })
  return lines
}
