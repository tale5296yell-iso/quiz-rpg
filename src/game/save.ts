// 保存データ（Save）を作る関数と、戦闘の外の更新、画面向けの読み出し（design.md 4.1・4.2・4.9・4.13、M2 の 2.1）。
// 戦闘とエリアの進行による更新は run.ts の step が行う。ここは step を通さない小さな更新だけを置く。

import type { LossStreak, Save } from '../data/saveSchema.ts'
import type { Content } from '../data/schema.ts'
import { guardState } from './allyGuard.ts'
import type { Balance } from './balance.ts'
import type { GameContext } from './context.ts'
import { damageRange, enemyStats, sweepBase, sweepComing } from './enemy.ts'
import { activeMembers } from './party.ts'
import { areaRareIds, areaTrainingIds } from './stages.ts'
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
    schemaVersion: 13,
    updatedAt: params.now,
    profile: {
      name: params.name,
      difficulty: params.difficulty,
      display: params.display,
      createdAt: params.now,
    },
    progress: {
      companions: [],
      party: [],
      clearedAreaIds: [],
      lossStreaks: {},
      reachedStage: {},
      lastAreaId: null,
      shards: 0,
      feathers: 0,
      whistle: { given: false, pity: {} },
    },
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

/** 物語を見た印の頭（seenTips に入れる。M22 の D9） */
export const STORY_TIP_PREFIX = 'story:'

/**
 * チュートリアルと説明を見た記録を最初に戻す（プレイテストで、同じプレイヤーに案内をもう一度見せるため。M3 の 2.8）。
 * エリアの途中（run がある）では何もしない（チュートリアル戦の判定が途中で変わらないように）。
 * 物語を見た印（story: で始まる。M22 の D9）は残す（受け取った手紙が消えないように）。
 */
export function resetTutorial(save: Save): Save {
  if (save.run !== null) return save
  const kept = save.tutorial.seenTips.filter((tip) => tip.startsWith(STORY_TIP_PREFIX))
  if (!save.tutorial.firstBattleDone && save.tutorial.seenTips.length === kept.length) return save
  return { ...save, tutorial: { firstBattleDone: false, seenTips: kept } }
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

/** 今の run で負けた後の提案。修行では、前の連敗が残っていても出さない（M21 の D2） */
export function runLossAdvice(save: Save, balance: Balance): LossAdvice {
  const run = save.run
  if (run === null || run.mode === 'training') {
    return { suggestRelaxed: false, recommendRetry: false }
  }
  return lossAdvice(save, run.areaId, balance)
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
  // 修行の子は図鑑の数に入れない（M21 の D1）
  const trainingIds = new Set(content.areas.flatMap(areaTrainingIds))
  const ids = content.monsters
    .map((m) => m.id)
    .filter((id) => !rareIds.has(id) && !trainingIds.has(id))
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

/** 敵の得意が分かっているか（M19 の N13・K13） */
export function isFavoriteKnown(save: Save, monsterId: string): boolean {
  return save.bestiary[monsterId]?.favoriteKnown === true
}

/**
 * 次の敵の攻撃で、1匹が受けうる いちばん大きい量（難易度の倍率の後。ためていれば つよい こうげき、
 * 全体攻撃の予告中なら 全体攻撃の1匹ぶん、ゆれの上限まで。たてで防ぐ前の量。M15 の D2・M19 の D13）。
 * 戦闘中でなければ、知恵比べなら null。全体攻撃なら sweep が true（かばう の子は 全員の分を受ける）
 */
export function nextEnemyAttack(
  save: Save,
  ctx: GameContext,
): { readonly perHit: number; readonly sweep: boolean } | null {
  const battle = save.run?.battle
  if (battle === null || battle === undefined || battle.isTutorial || battle.shadowHide) return null
  const monster = ctx.index.monsterById.get(battle.monsterId)
  if (monster === undefined) return null
  const { attack } = enemyStats(monster, battle.difficulty, ctx.balance)
  const raw = attack * (battle.charging ? ctx.balance.bossCharge.multiplier : 1)
  const sweep = sweepComing(monster, battle.enemyTurns, battle.charging, ctx.balance)
  const base = sweep ? sweepBase(raw, ctx.balance) : raw
  return { perHit: damageRange(base, ctx.balance).high, sweep }
}

/** HP が危ない仲間（気絶していない子のうち、HP が 敵の攻撃力 × 倍 以下。M19 の D5） */
export function dangerMemberIds(save: Save, ctx: GameContext): string[] {
  const run = save.run
  const battle = run?.battle
  if (run === null || battle === null || battle === undefined) return []
  if (battle.phase !== 'selectGenre' && battle.phase !== 'question') return []
  if (battle.shield) return []
  const next = nextEnemyAttack(save, ctx)
  if (next === null) return []
  const active = activeMembers(run.members)
  const guard = battle.cover ? guardState(save, battle, next.sweep, ctx) : null
  const perHit = guard?.waveWall || guard?.guardCircle ? guard.reduce(next.perHit) : next.perHit
  const limit = perHit * ctx.balance.danger.hpAtOrBelowEnemyAttackTimes
  // 全体攻撃を かばう で受ける子は、全員の分を受ける（いその決定 2026-12-11）
  const coverBy = next.sweep && !guard?.skipCover ? (battle.cover?.by ?? null) : null
  return active
    .filter((m) => m.hp <= (m.id === coverBy ? limit * active.length : limit))
    .map((m) => m.id)
}

/**
 * HP が危ないか（design.md 4.13：誰かの HP が敵の攻撃力以下）。ジャンル選択と出題中だけ。
 * 危険時の案内（HP バーの点滅、［スキル］を光らせる）に使う。
 * ボスが ためていれば つよい こうげき の量で、たてが立っていれば危なくない（次の攻撃は 0。M15 の D2）
 */
export function isHpDanger(save: Save, ctx: GameContext): boolean {
  return dangerMemberIds(save, ctx).length > 0
}
