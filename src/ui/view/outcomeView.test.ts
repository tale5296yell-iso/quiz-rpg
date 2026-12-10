// 勝利・敗北の画面の見え方（M3 の 2.4・C11）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { act, enter, fightUntilEnd, fresh, runOf } from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { OUTCOME } from '../../text/screens.ts'
import { nextPrompt, outcomeView } from './outcomeView.ts'

const ctx = fixtureContext('full')

function bossBattle(exp: number): Save {
  const base: Save = {
    ...fresh(),
    progress: { ...fresh().progress, exp, reachedStage: { forest: 2 } },
    tutorial: { firstBattleDone: true, seenTips: [] },
  }
  // 最後のステージの、ザコを倒しきった後（M13。ボスは最後のステージの奥）
  const area = ctx.index.areaById.get('forest')
  const last = area?.stages.at(-1)
  if (area === undefined || last === undefined) throw new Error('森がありません')
  const entered = enter(base, ctx, 5, 'forest', area.stages.length - 1)
  const run = runOf(entered)
  const atBoss: Save = { ...entered, run: { ...run, defeatedCount: last.zakoCount, battle: null } }
  return act(atBoss, { type: 'advance' }, ctx)
}

describe('outcomeView', () => {
  it('ボスに負けても経験値が付き、レベルアップと覚えた呪文が出る（負けても育った）', () => {
    // Lv2 の直前（経験値 21）で、ボスに少しダメージを与えてから負ける
    let save = bossBattle(21)
    const run = runOf(save)
    const battle = run.battle
    if (battle === null) throw new Error('戦闘中ではありません')
    save = { ...save, run: { ...run, battle: { ...battle, damageDealt: 8 } } }
    const lost = fightUntilEnd(save, ctx, false)
    const v = outcomeView(lost, ctx)
    expect(v?.result).toBe('lost')
    expect(v?.exp).toBeGreaterThan(0)
    expect(v?.levelUp?.to).toBe(3)
    expect(v?.spellsLearned).toEqual(['futatsukeshi'])
    expect(v?.enemyHpLeft).toBeGreaterThan(0)
    // 敗北の画面の主役「ここまで 削った」（M15 の D8）
    const hp = v?.monster.hp ?? 0
    expect(v?.dealtRatio).toBeCloseTo((hp - (v?.enemyHpLeft ?? 0)) / hp)
    // 次のレベルまでのバー（今のレベルの中の進み。0〜1）
    expect(v?.levelProgress).toBeGreaterThanOrEqual(0)
    expect(v?.levelProgress).toBeLessThan(1)
  })

  it('ザコに勝つと経験値と進み具合が出る。弱点は判明していなければ null', () => {
    const entered = enter({ ...fresh(), tutorial: { firstBattleDone: true, seenTips: [] } }, ctx, 5)
    const won = fightUntilEnd(entered, ctx, true)
    const v = outcomeView(won, ctx)
    expect(v?.result).toBe('won')
    expect(v?.progress).toEqual({ defeated: 1, stages: 2 })
    // 勝ったときは削った割合を出さない
    expect(v?.dealtRatio).toBeNull()
    const monster = v?.monster
    const known = monster !== undefined && won.bestiary[monster.id]?.status === 'weaknessKnown'
    expect(v?.weakness).toBe(known ? monster?.weakness : null)
  })

  it('戦闘中は null', () => {
    expect(outcomeView(bossBattle(0), ctx)).toBeNull()
  })
})

describe('nextPrompt（窓をタップして次へ）', () => {
  it('ザコの勝利でないときは「次へ」だけ', () => {
    expect(nextPrompt(null)).toEqual({ label: say(BATTLE.next), info: null })
  })
  it('ザコに勝って まだ残りがあれば「次へ 進む」と残りの数', () => {
    expect(nextPrompt({ bossNext: false, left: 2 })).toEqual({
      label: say(OUTCOME.advance),
      info: say(BATTLE.bossAhead, { n: 2 }),
    })
  })
  it('次がボスなら「ボスに 挑む」と「いよいよ ボスだ！」', () => {
    expect(nextPrompt({ bossNext: true, left: 0 })).toEqual({
      label: say(OUTCOME.advanceBoss),
      info: say(BATTLE.bossNext),
    })
  })
})
