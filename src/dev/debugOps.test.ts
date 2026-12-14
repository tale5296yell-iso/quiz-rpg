// 開発用パネルの「勝つ」「クリアする」が、ふつうに遊んだのと同じ所で止まるか

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { act, battleOf, enter, fresh, veteran } from '../../tests/fixtures/play.ts'
import { companionInfo } from '../game/party.ts'
import { atClear, clearStage, winFight } from './debugOps.ts'

const ctx = fixtureContext()
const never = () => false

describe('この 勝負に 勝つ', () => {
  it('いまの相手に勝った所で止まる。もう勝っていれば何もしない', () => {
    const won = winFight(enter(veteran(), ctx), ctx)
    expect(battleOf(won).phase).toBe('won')
    expect(won.run?.defeatedCount).toBe(1)
    expect(winFight(won, ctx)).toBe(won)
  })
  it('仲間の HP は、それぞれの最大を超えない', () => {
    const won = winFight(enter(veteran(), ctx), ctx)
    for (const m of won.run?.members ?? [])
      expect(m.hp).toBeLessThanOrEqual(companionInfo(won, m.id, ctx)?.maxHp ?? 0)
  })
})

describe('この ステージを クリア', () => {
  it('ステージクリアで止まり、記録が付く。続けて押しても先へは進まない', () => {
    const clear = clearStage(enter(veteran(), ctx), ctx, never)
    expect(atClear(clear, ctx)).toBe(true)
    expect(clear.records.forest?.stages['0']).toBeDefined()
    expect(clearStage(clear, ctx, never)).toBe(clear)
  })
  it('1つずつ押していくと、ぬしに勝ってエリアクリアまで行ける（負けない）', () => {
    let save = enter(veteran(), ctx)
    for (let i = 0; i < 20; i++) {
      save = clearStage(save, ctx, never)
      expect(atClear(save, ctx)).toBe(true)
      if (battleOf(save).isBoss) break
      save = act(save, { type: 'nextStage' }, ctx)
    }
    expect(save.progress.clearedAreaIds).toContain('forest')
    expect(save.events.some((e) => e.type === 'areaCleared')).toBe(true)
  })
  it('会話の出る所で止まり、もう一度押すと続きから進む', () => {
    const joined = (s: ReturnType<typeof fresh>) =>
      s.events.some((e) => e.type === 'companionJoined')
    const stopped = clearStage(enter(fresh(), ctx), ctx, joined)
    expect(joined(stopped)).toBe(true)
    expect(atClear(clearStage(stopped, ctx, joined), ctx)).toBe(true)
  })
})
