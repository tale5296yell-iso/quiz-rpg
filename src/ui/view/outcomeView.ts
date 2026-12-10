// 勝利・敗北の画面に出すもの（design.md 4.7・4.9・4.10・4.15、M3 の 2.4）。勝利と敗北で共通。
// ボスに負けても経験値が付き、レベルアップや呪文の習得が起きうる（「負けても育った」を見せる）。

import type { GameEvent, RecordField, Save } from '../../data/saveSchema.ts'
import type { Area, Monster } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import { levelProgress } from '../../game/progression.ts'
import {
  bestiarySummary,
  isWeaknessKnown,
  type LossAdvice,
  lossAdvice,
  playerStatus,
  spellsLearnedOnWin,
} from '../../game/save.ts'
import { isLastStage, isRareMonster, stageAt, zakoLeftInStage } from '../../game/stages.ts'
import type { GenreId, SpellId } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { OUTCOME } from '../../text/screens.ts'

export type OutcomeView = {
  readonly result: 'won' | 'lost'
  readonly monster: Monster
  /** 倒したのがエリアのレアモンスター（M16 の D3。「めずらしい モンスターを たおした！」と札） */
  readonly rare: boolean
  readonly area: Area
  readonly isBoss: boolean
  readonly exp: number
  readonly levelUp: {
    readonly to: number
    readonly maxHpGain: number
    readonly maxMpGain: number
  } | null
  readonly spellsLearned: readonly SpellId[]
  /** 次のレベルまでの経験値（上限なら null） */
  readonly toNextLevel: number | null
  /** 今のレベルの中の進み（0〜1。上限なら null。「次のレベルまで」のバー。M15 の D8） */
  readonly levelProgress: number | null
  /** 判明している弱点（判明していなければ null。4.9） */
  readonly weakness: GenreId | null
  /** 負けたときの、敵の残り HP */
  readonly enemyHpLeft: number | null
  /** 負けたときに、敵の HP を削った割合（0〜1。敗北の画面の主役のバー。M15 の D8） */
  readonly dealtRatio: number | null
  readonly hp: number
  readonly maxHp: number
  readonly mp: number
  readonly maxMp: number
  /** 今のステージ（0 始まり）と、そのステージで倒したザコの数・ザコの数 */
  readonly stageIndex: number
  readonly progress: { readonly defeated: number; readonly stages: number }
  readonly cleared: {
    readonly firstClear: boolean
    readonly newRecords: readonly RecordField[]
    /** この挑戦の値（記録を更新した項目に「しんきろく！」を添える） */
    readonly combo: number
    readonly questions: number
    readonly noDamage: boolean
  } | null
  readonly bestiary: { readonly met: number; readonly total: number; readonly known: number }
  readonly advice: LossAdvice
}

function eventsOf<T extends GameEvent['type']>(
  events: readonly GameEvent[],
  type: T,
): Extract<GameEvent, { type: T }>[] {
  return events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type)
}

/** 倒したときの見出し（レアなら「めずらしい モンスターを たおした！」。M16 の D3） */
export function defeatedHeadline(view: Pick<OutcomeView, 'monster' | 'rare'>): string {
  return view.rare
    ? say(OUTCOME.rareDefeated)
    : say(OUTCOME.defeated, { monster: view.monster.name })
}

/** 勝利・敗北の画面の見え方（決着の場面でなければ null） */
export function outcomeView(save: Save, ctx: GameContext): OutcomeView | null {
  const run = save.run
  const battle = run?.battle
  if (run === null || battle === null || battle === undefined) return null
  if (battle.phase !== 'won' && battle.phase !== 'lost') return null
  const monster = ctx.index.monsterById.get(battle.monsterId)
  const area = ctx.index.areaById.get(run.areaId)
  if (monster === undefined || area === undefined) return null
  const events = save.events
  const status = playerStatus(save, ctx.balance)
  const levelUps = eventsOf(events, 'levelUp')
  const lastLevelUp = levelUps.at(-1)
  // ボスならエリアのクリア、ボスのいないステージの最後のザコならステージクリア（記録の欄は同じ形）
  const cleared = eventsOf(events, 'areaCleared')[0] ?? eventsOf(events, 'stageCleared')[0]
  const summary = bestiarySummary(save, ctx.content)
  return {
    result: battle.phase,
    monster,
    rare: battle.phase === 'won' && isRareMonster(area, monster.id),
    area,
    isBoss: battle.isBoss,
    exp: eventsOf(events, 'expGained').reduce((sum, e) => sum + e.amount, 0),
    levelUp:
      lastLevelUp === undefined
        ? null
        : {
            to: lastLevelUp.to,
            maxHpGain: levelUps.reduce((sum, e) => sum + e.maxHpGain, 0),
            maxMpGain: levelUps.reduce((sum, e) => sum + e.maxMpGain, 0),
          },
    spellsLearned: spellsLearnedOnWin(save),
    toNextLevel: status.nextLevelExp === null ? null : status.nextLevelExp - status.exp,
    levelProgress:
      status.nextLevelExp === null ? null : levelProgress(save.progress.exp, ctx.balance),
    weakness: isWeaknessKnown(save, monster.id) ? monster.weakness : null,
    enemyHpLeft: battle.phase === 'lost' ? battle.enemyHp : null,
    dealtRatio:
      battle.phase === 'lost' && monster.hp > 0 ? (monster.hp - battle.enemyHp) / monster.hp : null,
    hp: run.hp,
    maxHp: status.maxHp,
    mp: run.mp,
    maxMp: status.maxMp,
    stageIndex: run.stageIndex,
    progress: {
      defeated: run.defeatedCount,
      stages: stageAt(area, run.stageIndex)?.zakoCount ?? 0,
    },
    cleared:
      cleared === undefined
        ? null
        : {
            firstClear: cleared.firstClear,
            newRecords: cleared.newRecords,
            combo: run.bestComboInRun,
            questions: run.questionsAnswered,
            noDamage: run.damageTaken === 0,
          },
    bestiary: { met: summary.met, total: summary.total, known: summary.weaknessKnown },
    advice: lossAdvice(save, area.id, ctx.balance),
  }
}

/** ステージの中で、ボスかステージクリアまでに残っているザコの数（run かエリアがなければ null） */
export function zakoLeft(save: Save, ctx: GameContext): number | null {
  const run = save.run
  const area = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  if (run === null || area === undefined) return null
  return zakoLeftInStage(area, run.stageIndex, run.defeatedCount)
}

/** 今が最後のステージ（奥にボスがいる）か */
export function inLastStage(save: Save, ctx: GameContext): boolean {
  const run = save.run
  const area = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  return run !== null && area !== undefined && isLastStage(area, run.stageIndex)
}

/** 次の戦闘がボスか（最後のステージでザコをすべて倒した後。［ボスに 挑む］の文言に使う） */
export function nextIsBoss(save: Save, ctx: GameContext): boolean {
  return inLastStage(save, ctx) && zakoLeft(save, ctx) === 0
}

/**
 * 結果表示・決着の後の［次へ］（メッセージの窓をタップ。ユーザーの指摘でボタンをなくした）。
 * label は窓の右下（▼ の横）の文言、info は左下の一言（ザコに勝ったときの、ボスまでの残り。M3 の D31）。
 * zakoWin はザコに勝ったときだけ渡す
 */
export function nextPrompt(
  zakoWin: {
    readonly bossNext: boolean
    readonly left: number | null
    /** 最後のステージか（ほかのステージでは「あと N匹で ステージ クリア！」。M13 の D4） */
    readonly lastStage?: boolean
  } | null,
): { readonly label: string; readonly info: string | null } {
  if (zakoWin === null) return { label: say(BATTLE.next), info: null }
  const last = zakoWin.lastStage ?? true
  const info =
    zakoWin.left === null
      ? null
      : zakoWin.bossNext || (last && zakoWin.left === 0)
        ? say(BATTLE.bossNext)
        : zakoWin.left === 0
          ? null
          : say(last ? BATTLE.bossAhead : BATTLE.stageAhead, { n: zakoWin.left })
  return { label: say(zakoWin.bossNext ? OUTCOME.advanceBoss : OUTCOME.advance), info }
}
