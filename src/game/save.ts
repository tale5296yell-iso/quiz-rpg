// 保存データ（Save）を作る関数と、戦闘の外の更新、画面向けの読み出し（design.md 4.1・4.2・4.9・4.13、M2 の 2.1）。
// 戦闘とエリアの進行による更新は run.ts の step が行う。ここは step を通さない小さな更新だけを置く。

import type { LossStreak, Save } from '../data/saveSchema.ts'
import type { Content } from '../data/schema.ts'
import type { Balance } from './balance.ts'
import type { GameContext } from './context.ts'
import { learnedSpells, nextLevelExp, playerLevel } from './progression.ts'
import { areaRareIds } from './stages.ts'
import type { Difficulty, DisplayMode, SpellId } from './types.ts'

export type NewSaveParams = {
  /** crypto.randomUUID() など（作るのは画面の側） */
  readonly id: string
  /** 作った時刻（ミリ秒。作るのは画面の側） */
  readonly now: number
  readonly name: string
  readonly difficulty: Difficulty
  readonly display: DisplayMode
}

/** 新しいプレイヤーの保存データ */
export function newSave(params: NewSaveParams): Save {
  return {
    id: params.id,
    schemaVersion: 6,
    updatedAt: params.now,
    profile: {
      name: params.name,
      difficulty: params.difficulty,
      display: params.display,
      createdAt: params.now,
    },
    progress: { exp: 0, clearedAreaIds: [], lossStreaks: {}, reachedStage: {}, lastAreaId: null },
    run: null,
    bestiary: {},
    questions: { seenIds: [], stats: {} },
    records: {},
    tutorial: { firstBattleDone: false, seenTips: [] },
    events: [],
    eventSeq: 0,
  }
}

/** プレイヤーの並び（作った順。同じ時刻なら ID の順）。起動時の読み込みとファイルの読み込みで同じ並びにする（M4） */
export function byCreatedAt(a: Save, b: Save): number {
  return a.profile.createdAt - b.profile.createdAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
}

/** 難易度を変える（戦闘中なら、次の戦闘から反映される。design.md 4.2） */
export function setDifficulty(save: Save, difficulty: Difficulty): Save {
  if (save.profile.difficulty === difficulty) return save
  return { ...save, profile: { ...save.profile, difficulty } }
}

/** 表示モードを変える（表示だけなので、すぐ反映される。design.md 4.12） */
export function setDisplay(save: Save, display: DisplayMode): Save {
  if (save.profile.display === display) return save
  return { ...save, profile: { ...save.profile, display } }
}

/** 説明を見たことを記録する（一度見た説明は繰り返さない。design.md 4.13） */
export function markTipSeen(save: Save, tipId: string): Save {
  if (save.tutorial.seenTips.includes(tipId)) return save
  return { ...save, tutorial: { ...save.tutorial, seenTips: [...save.tutorial.seenTips, tipId] } }
}

/**
 * チュートリアルと説明を見た記録を最初に戻す（プレイテストで、同じプレイヤーに案内をもう一度見せるため。M3 の 2.8）。
 * エリアの途中（run がある）では何もしない（チュートリアル戦の判定が途中で変わらないように）。
 */
export function resetTutorial(save: Save): Save {
  if (save.run !== null) return save
  if (!save.tutorial.firstBattleDone && save.tutorial.seenTips.length === 0) return save
  return { ...save, tutorial: { firstBattleDone: false, seenTips: [] } }
}

export type PlayerStatus = {
  readonly level: number
  readonly maxHp: number
  readonly maxMp: number
  readonly exp: number
  /** 次のレベルに必要な累計経験値（上限なら null） */
  readonly nextLevelExp: number | null
  readonly spells: readonly SpellId[]
}

export function playerStatus(save: Save, balance: Balance): PlayerStatus {
  const { level, maxHp, maxMp } = playerLevel(save.progress.exp, balance)
  return {
    level,
    maxHp,
    maxMp,
    exp: save.progress.exp,
    nextLevelExp: nextLevelExp(level, balance),
    spells: learnedSpells(level, balance),
  }
}

const NO_LOSSES: LossStreak = { area: 0, boss: 0 }

export function lossStreakOf(save: Save, areaId: string): LossStreak {
  return save.progress.lossStreaks[areaId] ?? NO_LOSSES
}

export type LossAdvice = {
  /** 「のんびりにしてみる？」と提案する（design.md 4.2） */
  readonly suggestRelaxed: boolean
  /** 「もういちど ボスへ」を、おすすめとして強調する（4.10。「入口から」は強調しない） */
  readonly recommendRetry: boolean
}

/** 負けた後の提案（連続敗北数による。M2 の D8・D20） */
export function lossAdvice(save: Save, areaId: string, balance: Balance): LossAdvice {
  const streak = lossStreakOf(save, areaId)
  return {
    suggestRelaxed:
      streak.area >= balance.relief.suggestRelaxedAfterLosses &&
      save.profile.difficulty !== 'relaxed',
    recommendRetry: streak.boss >= balance.relief.recommendRetryAfterBossLosses,
  }
}

export type BestiarySummary = {
  /** 会ったことのあるモンスターの数 */
  readonly met: number
  /** 図鑑のモンスターの総数 */
  readonly total: number
  /** 弱点が判明したモンスターの数 */
  readonly weaknessKnown: number
  /** レアモンスター（M16 の D3）。上の数には入れず、別に数える（出会った数・エリアのレアの数） */
  readonly rare: { readonly met: number; readonly total: number }
}

/** 結果画面の1行表示「ずかん 4/10　じゃくてん はっけん 2」（design.md 4.9） */
export function bestiarySummary(save: Save, content: Content): BestiarySummary {
  // レアは運しだいで出会うので、全体の数に入れない（埋まらない図鑑にしない。M16 の計画レビューの必須）
  const rareIds = new Set(content.areas.flatMap(areaRareIds))
  const ids = content.monsters.map((m) => m.id).filter((id) => !rareIds.has(id))
  const entries = ids.flatMap((id) => save.bestiary[id] ?? [])
  return {
    met: entries.length,
    total: ids.length,
    weaknessKnown: entries.filter((e) => e.status === 'weaknessKnown').length,
    rare: {
      met: [...rareIds].filter((id) => save.bestiary[id] !== undefined).length,
      total: rareIds.size,
    },
  }
}

/**
 * 直前の行動（ザコやボスへの勝利・ボスへの敗北）で覚えた呪文（M3 の D31）。
 * 勝利の後の画面で止まるかを決める。events を読むのはここだけにする（M4 では events も保存する）。
 */
export function spellsLearnedOnWin(save: Save): SpellId[] {
  return spellsLearnedIn(save.events)
}

/** イベントの中の「覚えた呪文」（勝利・ボスへの敗北の経験値で覚えたもの） */
export function spellsLearnedIn(events: Save['events']): SpellId[] {
  return events.flatMap((e) => (e.type === 'spellLearned' ? [e.spell] : []))
}

/** 敵の弱点が判明しているか（判明していれば、戦闘画面に最初から表示する） */
export function isWeaknessKnown(save: Save, monsterId: string): boolean {
  return save.bestiary[monsterId]?.status === 'weaknessKnown'
}

/**
 * 次の敵の攻撃の量（ためていれば つよい こうげき。たてで防ぐ前の量。M15 の D2）。戦闘中でなければ null
 */
export function nextEnemyAttack(save: Save, ctx: GameContext): number | null {
  const battle = save.run?.battle
  if (battle === null || battle === undefined) return null
  const monster = ctx.index.monsterById.get(battle.monsterId)
  if (monster === undefined) return null
  return monster.attack * (battle.charging ? ctx.balance.bossCharge.multiplier : 1)
}

/**
 * HP が危ないか（design.md 4.13：HP が敵の攻撃力以下）。ジャンル選択と出題中だけ。
 * 危険時の案内（HP バーの点滅、［じゅもん］を光らせる）に使う。
 * ボスが ためていれば つよい こうげき の量で、たてが立っていれば危なくない（次の攻撃は 0。M15 の D2）
 */
export function isHpDanger(save: Save, ctx: GameContext): boolean {
  const run = save.run
  const battle = run?.battle
  if (run === null || battle === null || battle === undefined) return false
  if (battle.phase !== 'selectGenre' && battle.phase !== 'question') return false
  if (battle.shield) return false
  const attack = nextEnemyAttack(save, ctx)
  if (attack === null) return false
  return run.hp > 0 && run.hp <= attack * ctx.balance.danger.hpAtOrBelowEnemyAttackTimes
}

// ── 今のプレイヤーへの知らせ（M15 の D4） ──

/** 呪文を知らせた（覚えた）印。seenTips に入れる。戦闘で覚えたときも付ける */
export function learnedTipId(spell: SpellId): string {
  return `learned:${spell}`
}

/** 表を伸ばしてレベルが上がったことを知らせた印 */
export const LEVEL_NOTICE_TIP = 'levelCapRaised'

export type SpellNotice = {
  /** まだ知らせていない、覚えている呪文（v0.3 で入った呪文だけ） */
  readonly spells: readonly SpellId[]
  /** M14 までの上限を越えて上がったレベル（知らせ済み・越えていなければ null） */
  readonly level: number | null
}

/** 地図で出す「おぼえた！」の知らせ（なければ null） */
export function pendingSpellNotice(save: Save, balance: Balance): SpellNotice | null {
  const { level } = playerLevel(save.progress.exp, balance)
  const seen = save.tutorial.seenTips
  const spells = learnedSpells(level, balance).filter(
    (id) => balance.spells[id].since === 'v0.3' && !seen.includes(learnedTipId(id)),
  )
  const levelUp =
    level > balance.previousMaxLevel && !seen.includes(LEVEL_NOTICE_TIP) ? level : null
  if (spells.length === 0 && levelUp === null) return null
  return { spells, level: levelUp }
}

/** 知らせを見た（知らせた呪文とレベルの印を付ける） */
export function markNoticeSeen(save: Save, notice: SpellNotice): Save {
  const ids = [
    ...notice.spells.map(learnedTipId),
    ...(notice.level === null ? [] : [LEVEL_NOTICE_TIP]),
  ]
  return ids.reduce(markTipSeen, save)
}

/**
 * 経験値が増えたときに付ける印（戦闘で覚えた v0.3 の呪文・上限を越えたレベル）。
 * 勝利の画面で知らせたので、地図で重ねて知らせない
 */
export function noticeTipsOnLevelUp(
  learned: readonly SpellId[],
  level: number,
  balance: Balance,
): string[] {
  return [
    ...learned.filter((id) => balance.spells[id].since === 'v0.3').map(learnedTipId),
    ...(level > balance.previousMaxLevel ? [LEVEL_NOTICE_TIP] : []),
  ]
}
