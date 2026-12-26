// 旧本番72面のプレイ中・勝利直後を、92面の本番と同じ読み込み口から復元する。

import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import type { Save } from '../src/data/saveSchema.ts'
import { decodeSave } from '../src/db/decode.ts'
import { parseImportText } from '../src/db/exportImport.ts'
import { at } from '../src/game/array.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import { enemyStats } from '../src/game/enemy.ts'
import { markTipSeen } from '../src/game/save.ts'
import { beforeV13 } from './fixtures/beforeV13.ts'
import { deepFreeze } from './fixtures/deepFreeze.ts'
import {
  act,
  answerRight,
  battleOf,
  choose,
  enter,
  fightUntilEnd,
  fresh,
  runOf,
  toStageClear,
  veteran,
} from './fixtures/play.ts'
import { routesV11, routeV11Context } from './fixtures/routeV11.ts'

const { content } = parseContent(readRawContent('src/data').raw, { balance: BALANCE })
if (!content) throw new Error('本番コンテンツを読み込めません')
const ctx = createGameContext(content, BALANCE)
const old = routeV11Context(ctx)

function oldSave(save: Save) {
  return {
    ...save,
    schemaVersion: 11,
    run: save.run && { ...save.run, battle: beforeV13(save.run.battle) },
  }
}

// 旧版の残りHPが新しい最大HPを超えている場合だけ、読み込み時の上限補正が入る。
function cappedBattle(save: Save) {
  const b = battleOf(save)
  const enemy = ctx.index.monsterById.get(b.monsterId)
  if (!enemy || b.isTutorial) return b
  const hp = enemyStats(enemy, b.difficulty, BALANCE).hp
  return b.enemyHp > hp ? { ...b, enemyHp: hp } : b
}
function restore(save: Save) {
  const raw = deepFreeze(oldSave(save))
  const decoded = decodeSave(raw, ctx)
  if (!decoded.ok) throw new Error(decoded.reason)
  expect(decoded.repairs).toEqual(cappedBattle(save) === battleOf(save) ? [] : ['enemyHpClamped'])
  expect(decoded.save.schemaVersion).toBe(13)
  // 一度移行したセーブを読み直しても、番号が二重にずれない。
  expect(decodeSave(decoded.save, ctx)).toEqual({ ...decoded, repairs: [] })
  return decoded.save
}

describe('72面の保存から92面へ', () => {
  it('初めての知恵比べから復帰し、旧2戦でクリアした後の挑戦を新3戦に切り替える', () => {
    const intro = enter(fresh(), old)
    expect(battleOf(intro).isTutorial).toBe(true)
    const resumed = restore(intro)
    expect(runOf(resumed).zakoIds).toHaveLength(2)
    const won = toStageClear(resumed, ctx)
    expect(runOf(won).defeatedCount).toBe(2)
    expect(won.tutorial.firstBattleDone).toBe(true)
    const next = act(won, { type: 'nextStage' }, ctx)
    expect(runOf(next).legacyZakoCount).toBeUndefined()
    expect(runOf(next).zakoIds).toHaveLength(3)
    expect(decodeSave(next, ctx)).toEqual({ ok: true, save: next, repairs: [] })
  })

  it('修行は通常の面に変換せず、使ったはねと手紙も維持する', () => {
    const base = markTipSeen(veteran(), 'story:forest:letter')
    const start = act(
      { ...base, progress: { ...base.progress, feathers: 1, clearedAreaIds: ['forest'] } },
      { type: 'startTraining', areaId: 'forest', seed: 42, party: base.progress.party },
      old,
    )
    const asked = choose(act(start, { type: 'advance' }, old), old)
    expect(restore(asked)).toEqual(asked)
  })

  it.each(routesV11)(
    '$id で全ステージの出題、既読、記録、王冠とぬしを維持する',
    ({ id, indices, counts }) => {
      const base = veteran(99999, ['kinokon-forest', 'mokomoko-forest', 'piyokoro-forest'])
      const clearedAreaIds = routesV11
        .slice(
          0,
          routesV11.findIndex((row) => row.id === id),
        )
        .map((row) => row.id)
      let save: Save = {
        ...base,
        progress: { ...base.progress, clearedAreaIds, reachedStage: { [id]: 0 } },
      }
      const tips = ['story:prologue', `story:${id}:entry`]
      for (const tip of tips) save = markTipSeen(save, tip)
      for (const [i, index] of indices.entries()) {
        const started = enter(save, old, 23, id, i)
        save = markTipSeen(started, `story:${id}:road:${i}`)
        tips.push(`story:${id}:road:${index}`)
        const count = at(counts, i)
        const last = i === indices.length - 1
        const fights = last ? count + 1 : count
        for (let j = 0; j < fights; j++) {
          if (j === 0 || j === count) {
            const asked = choose(save, old)
            const resumed = restore(asked)
            expect(resumed.progress).toEqual({ ...asked.progress, reachedStage: { [id]: index } })
            expect(resumed.tutorial.seenTips).toEqual(tips)
            expect(runOf(resumed)).toMatchObject({
              ...runOf(asked),
              battle: cappedBattle(asked),
              stageIndex: index,
            })
            expect(battleOf(resumed).isBoss).toBe(j === count)
            expect(battleOf(answerRight(resumed, ctx)).phase).toBe('result')
          }
          save = fightUntilEnd(save, old, true)
          expect(battleOf(save).phase).toBe('won')
          if (j + 1 < fights) save = act(act(save, { type: 'next' }, old), { type: 'advance' }, old)
        }
        const won = restore(save)
        const records = save.records[id]
        if (!records) throw new Error('クリア記録がありません')
        const stages = Object.fromEntries(
          Object.entries(records.stages).map(([key, v]) => [at(indices, Number(key)), v]),
        )
        expect(won.records[id]).toEqual({ ...records, stages })
        expect(won.events).toEqual(
          save.events.map((e) => (e.type === 'stageCleared' ? { ...e, stageIndex: index } : e)),
        )
        if (!last) {
          expect(won.progress.reachedStage[id]).toBe(at(indices, i + 1))
          const next = act(won, { type: 'nextStage' }, ctx)
          expect(runOf(next).stageIndex).toBe(index + 1)
          expect(runOf(next).zakoIds).toHaveLength(
            at(at(ctx.content.areas, clearedAreaIds.length).stages, index + 1).zakoCount,
          )
        } else {
          expect(won.progress.clearedAreaIds).toContain(id)
          expect(won.records[id]?.boss?.clears).toBe(1)
          const file = JSON.stringify({
            app: 'shitteru-quest',
            kind: 'save',
            save: oldSave(save),
          })
          expect(parseImportText(file, ctx)).toEqual({ ok: true, save: won, repairs: [] })
        }
        save = act(save, { type: 'exit' }, old)
      }
    },
  )
})
