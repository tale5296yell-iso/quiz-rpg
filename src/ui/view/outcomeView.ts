// 勝利・敗北の画面に出すもの（design.md 4.7・4.9・4.10・4.15、M3 の 2.4）。勝利と敗北で共通。
// ボスに負けても経験値が付き、レベルアップや呪文の習得が起きうる（「負けても育った」を見せる）。

import type { GameEvent, Save } from '../../data/saveSchema.ts'
import type { Area, Monster } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import {
  bestiarySummary,
  isWeaknessKnown,
  type LossAdvice,
  lossAdvice,
  playerStatus,
  spellsLearnedOnWin,
} from '../../game/save.ts'
import type { GenreId, SpellId } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { OUTCOME } from '../../text/screens.ts'

type RecordField = 'bestCombo' | 'fewestQuestions' | 'noDamageClear'

export type OutcomeView = {
  readonly result: 'won' | 'lost'
  readonly monster: Monster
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
  /** 判明している弱点（判明していなければ null。4.9） */
  readonly weakness: GenreId | null
  /** 負けたときの、敵の残り HP */
  readonly enemyHpLeft: number | null
  readonly hp: number
  readonly maxHp: number
  readonly mp: number
  readonly maxMp: number
  /** 倒したザコの数と、ザコの数 */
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
  const cleared = eventsOf(events, 'areaCleared')[0]
  const summary = bestiarySummary(save, ctx.content)
  return {
    result: battle.phase,
    monster,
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
    weakness: isWeaknessKnown(save, monster.id) ? monster.weakness : null,
    enemyHpLeft: battle.phase === 'lost' ? battle.enemyHp : null,
    hp: run.hp,
    maxHp: status.maxHp,
    mp: run.mp,
    maxMp: status.maxMp,
    progress: { defeated: run.defeatedCount, stages: area.stageCount },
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

/** ボスまでに残っているザコの数（run かエリアがなければ null） */
export function zakoLeft(save: Save, ctx: GameContext): number | null {
  const run = save.run
  const area = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  if (run === null || area === undefined) return null
  return Math.max(0, area.stageCount - run.defeatedCount)
}

/** 次の戦闘がボスか（ザコをすべて倒した後。［ボスに 挑む］の文言に使う） */
export function nextIsBoss(save: Save, ctx: GameContext): boolean {
  return zakoLeft(save, ctx) === 0
}

/**
 * 結果表示・決着の後の［次へ］（メッセージの窓をタップ。ユーザーの指摘でボタンをなくした）。
 * label は窓の右下（▼ の横）の文言、info は左下の一言（ザコに勝ったときの、ボスまでの残り。M3 の D31）。
 * zakoWin はザコに勝ったときだけ渡す
 */
export function nextPrompt(
  zakoWin: { readonly bossNext: boolean; readonly left: number | null } | null,
): { readonly label: string; readonly info: string | null } {
  if (zakoWin === null) return { label: say(BATTLE.next), info: null }
  const info =
    zakoWin.left === null
      ? null
      : zakoWin.bossNext || zakoWin.left === 0
        ? say(BATTLE.bossNext)
        : say(BATTLE.bossAhead, { n: zakoWin.left })
  return { label: say(zakoWin.bossNext ? OUTCOME.advanceBoss : OUTCOME.advance), info }
}
