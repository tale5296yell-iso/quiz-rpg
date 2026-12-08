// 勝利・敗北の画面の見え方（M3 の 2.4・C11）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { act, fightUntilEnd, fresh, runOf } from '../../../tests/fixtures/play.ts'
import type { SaveV1 } from '../../data/saveSchema.ts'
import { outcomeView } from './outcomeView.ts'

const ctx = fixtureContext('full')

function bossBattle(exp: number): SaveV1 {
  const base: SaveV1 = {
    ...fresh(),
    progress: { ...fresh().progress, exp },
    tutorial: { firstBattleDone: true, seenTips: [] },
  }
  const entered = act(base, { type: 'startArea', areaId: 'forest', seed: 5 }, ctx)
  const run = runOf(entered)
  const atBoss: SaveV1 = { ...entered, run: { ...run, defeatedCount: 4, battle: null } }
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
  })

  it('ザコに勝つと経験値と進み具合が出る。弱点は判明していなければ null', () => {
    const entered = act(
      { ...fresh(), tutorial: { firstBattleDone: true, seenTips: [] } },
      { type: 'startArea', areaId: 'forest', seed: 5 },
      ctx,
    )
    const won = fightUntilEnd(entered, ctx, true)
    const v = outcomeView(won, ctx)
    expect(v?.result).toBe('won')
    expect(v?.progress).toEqual({ defeated: 1, stages: 4 })
    const monster = v?.monster
    const known = monster !== undefined && won.bestiary[monster.id]?.status === 'weaknessKnown'
    expect(v?.weakness).toBe(known ? monster?.weakness : null)
  })

  it('戦闘中は null', () => {
    expect(outcomeView(bossBattle(0), ctx)).toBeNull()
  })
})
