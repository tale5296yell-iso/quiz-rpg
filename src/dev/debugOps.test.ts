// 開発用パネルの「勝つ」「クリアする」が、ふつうに遊んだのと同じ所で止まるか

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { act, battleOf, enter, fresh, veteran } from '../../tests/fixtures/play.ts'
import { companionInfo } from '../game/party.ts'
import {
  atClear,
  clearNextArea,
  clearStage,
  replayLastEnding,
  unclearLastArea,
  winFight,
} from './debugOps.ts'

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

describe('エリアを みクリアに戻す・章の終わりを もう一度（いその依頼 2026-12-16）', () => {
  // 試しの中身はエリアが1つなので、同じエリアを写して2つ目を作る
  const base = ctx.content.areas[0]
  if (base === undefined) throw new Error('エリアがない')
  const areas = [base, { ...base, id: 'second', order: base.order + 1 }]
  const [first, second] = [base.id, 'second']
  const twice = clearNextArea(clearNextArea(fresh(), areas), areas)

  it('いちばん奥のクリア済みから順に戻し、記録と物語の印を消す', () => {
    const marked = {
      ...twice,
      tutorial: {
        ...twice.tutorial,
        seenTips: [...twice.tutorial.seenTips, `story:${second}:ending`, `story:${first}:ending`],
      },
    }
    const one = unclearLastArea(marked, areas)
    expect(one.progress.clearedAreaIds).toEqual([first])
    expect(one.records[second]).toBeUndefined()
    expect(one.records[first]).toBeDefined()
    expect(one.tutorial.seenTips).toContain(`story:${first}:ending`)
    expect(one.tutorial.seenTips).not.toContain(`story:${second}:ending`)
    const none = unclearLastArea(one, areas)
    expect(none.progress.clearedAreaIds).toEqual([])
    expect(unclearLastArea(none, areas)).toBe(none)
  })

  it('章の終わりの印を外し、ぬしの前の印を付ける（地図で章の終わりが出る）', () => {
    const seen = {
      ...twice,
      tutorial: { ...twice.tutorial, seenTips: [`story:${second}:ending`] },
    }
    const again = replayLastEnding(seen, areas)
    expect(again.tutorial.seenTips).toEqual([`story:${second}:boss`])
    expect(again.progress).toBe(seen.progress)
  })
})
