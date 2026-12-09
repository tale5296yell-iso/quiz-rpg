// 読み込んだ保存データの修復（design.md 8.9、M4 の 2.4・D4）。純粋関数。
// コンテンツの更新で、保存した run が参照するものが消えたら run を捨てる（撤退と同じ扱い）。
// ステージが減ったら、たどり着いたステージとステージの記録を範囲の中に切り詰める（M13 の D2）。
// run が残るときは、HP・MP・敵の HP・ゲージを最大値に切り詰める（BALANCE やコンテンツの変更で最大値が下がった場合）。
// ため（prepared）が今の決まりで成り立たなければ捨てる（MP は戻さない。M7 の D7）。

import type { Save } from '../data/saveSchema.ts'
import type { GameContext } from './context.ts'
import { learnedSpells, playerLevel } from './progression.ts'
import { lastStageIndex, stageAt } from './stages.ts'

export type RepairKind =
  | 'runDropped'
  | 'hpClamped'
  | 'mpClamped'
  | 'enemyHpClamped'
  | 'gaugeClamped'
  | 'preparedDropped'
  /** たどり着いたステージ・ステージの記録を、今のステージの数に切り詰めた */
  | 'stagesClamped'

export type RepairResult = {
  /** 直すところがなければ、受け取った save と同じ参照 */
  readonly save: Save
  readonly repairs: readonly RepairKind[]
}

/**
 * run の参照が切れているか（R1〜R6）。切れていれば、step がその run で先へ進めない。
 * ステージが範囲の外、またはザコの並び・倒した数がそのステージと合わなければ捨てる
 * （付け替えると、ザコを飛ばした run ができるため。M13 の D2）
 */
function hasBrokenReference(save: Save, ctx: GameContext): boolean {
  const run = save.run
  if (run === null) return false
  const monsters = ctx.index.monsterById
  const area = ctx.index.areaById.get(run.areaId)
  if (area === undefined) return true // R1
  const stage = stageAt(area, run.stageIndex)
  if (stage === undefined) return true // R1'
  if (run.zakoIds.length !== stage.zakoCount) return true // R2
  if (run.zakoIds.some((id) => !monsters.has(id))) return true // R3
  if (!monsters.has(area.bossId)) return true // R4
  if (run.defeatedCount > stage.zakoCount) return true // R5
  return run.battle !== null && !monsters.has(run.battle.monsterId) // R6
}

/** たどり着いたステージとステージの記録を、今のコンテンツのステージの数に切り詰める */
function clampStages(save: Save, ctx: GameContext): Save {
  let changed = false
  const reachedStage = Object.fromEntries(
    Object.entries(save.progress.reachedStage).map(([id, index]) => {
      const area = ctx.index.areaById.get(id)
      const clamped = area === undefined ? index : Math.min(index, lastStageIndex(area))
      if (clamped !== index) changed = true
      return [id, clamped]
    }),
  )
  const records = Object.fromEntries(
    Object.entries(save.records).map(([id, record]) => {
      const area = ctx.index.areaById.get(id)
      if (area === undefined) return [id, record]
      // ボスのいないステージの番号は 0〜最後−1
      const stages = Object.fromEntries(
        Object.entries(record.stages).filter(([key]) => {
          const keep = Number(key) < lastStageIndex(area)
          if (!keep) changed = true
          return keep
        }),
      )
      return [id, { ...record, stages }]
    }),
  )
  return changed ? { ...save, progress: { ...save.progress, reachedStage }, records } : save
}

export function repairSave(save: Save, ctx: GameContext): RepairResult {
  const clamped = clampStages(save, ctx)
  const head: RepairKind[] = clamped === save ? [] : ['stagesClamped']
  const result = repairRun(clamped, ctx)
  if (head.length === 0) return result
  return { save: result.save, repairs: [...head, ...result.repairs] }
}

function repairRun(save: Save, ctx: GameContext): RepairResult {
  const run = save.run
  if (run === null) return { save, repairs: [] }
  if (hasBrokenReference(save, ctx)) {
    return { save: { ...save, run: null }, repairs: ['runDropped'] }
  }
  const repairs: RepairKind[] = []
  const { level, maxHp, maxMp } = playerLevel(save.progress.exp, ctx.balance)
  const { gaugeMax } = ctx.balance.special
  const hp = Math.min(run.hp, maxHp)
  const mp = Math.min(run.mp, maxMp)
  const gauge = Math.min(run.gauge, gaugeMax)
  if (hp !== run.hp) repairs.push('hpClamped')
  if (mp !== run.mp) repairs.push('mpClamped')
  if (gauge !== run.gauge) repairs.push('gaugeClamped')
  let battle = run.battle
  if (battle !== null) {
    const monster = ctx.index.monsterById.get(battle.monsterId)
    if (monster !== undefined && battle.enemyHp > monster.hp) {
      battle = { ...battle, enemyHp: monster.hp }
      repairs.push('enemyHpClamped')
    }
    const prepared = battle.prepared
    const canHold = battle.phase === 'selectGenre' || battle.phase === 'question'
    const valid =
      prepared === null ||
      (canHold &&
        (prepared === 'special'
          ? gauge >= gaugeMax
          : learnedSpells(level, ctx.balance).includes('hinotama')))
    if (!valid) {
      battle = { ...battle, prepared: null }
      repairs.push('preparedDropped')
    }
  }
  if (repairs.length === 0) return { save, repairs }
  return { save: { ...save, run: { ...run, hp, mp, gauge, battle } }, repairs }
}
