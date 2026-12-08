// 演出の cue（M3 の 2.6・C8）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { act, answerWrong, battleOf, choose, fresh } from '../../../tests/fixtures/play.ts'
import type { SaveV1 } from '../../data/saveSchema.ts'
import { buildTimeline } from './timeline.ts'

const ctx = fixtureContext('full')

function enter(save: SaveV1 = fresh()): SaveV1 {
  return act(save, { type: 'startArea', areaId: 'forest', seed: 3 }, ctx)
}

describe('buildTimeline', () => {
  it('prev が null なら演出なし', () => {
    expect(buildTimeline(null, enter(), ctx)).toEqual([])
  })

  it('チュートリアル戦の開始は「あらわれた」だけ（テーマの一言は吹き出しで出す）', () => {
    const before = fresh()
    const cues = buildTimeline(before, enter(before), ctx)
    expect(cues.map((c) => c.kind)).toEqual(['appear'])
  })

  it('チュートリアル以外の挑戦の1体目は、テーマの一言を添える', () => {
    const done: SaveV1 = { ...fresh(), tutorial: { firstBattleDone: true, seenTips: [] } }
    const cues = buildTimeline(done, enter(done), ctx)
    expect(cues.map((c) => c.kind)).toEqual(['appear', 'themeHint'])
  })

  it('正解：〇 → こうげき（敵の HP はこうげきの cue で減る）→ こうかばつぐん', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const current = battleOf(asked).current
    if (current === null) throw new Error('出題中ではありません')
    const answered = act(asked, { type: 'answer', choice: current.question.correct }, ctx)
    const cues = buildTimeline(asked, answered, ctx)
    expect(cues.map((c) => c.kind)).toEqual([
      'correct',
      'attack',
      'weaknessHit',
      'weaknessRevealed',
    ])
    const hpBefore = battleOf(asked).enemyHp
    expect(cues[0]?.enemyHp).toBe(hpBefore)
    expect(cues[1]?.enemyHp).toBe(battleOf(answered).enemyHp)
    expect(cues[1]?.amount).toBe(hpBefore - battleOf(answered).enemyHp)
  })

  it('弱点の欄は「じゃくてんは …！」の cue で判明に変わる（それより前の cue では「？」のまま）', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const current = battleOf(asked).current
    if (current === null) throw new Error('出題中ではありません')
    const answered = act(asked, { type: 'answer', choice: current.question.correct }, ctx)
    const cues = buildTimeline(asked, answered, ctx)
    expect(cues.map((c) => c.weaknessKnown)).toEqual([false, false, false, true])
    // コンボは正解の cue から増える。レベルは再生中は行動の前の値
    expect(cues[0]?.combo).toBe(1)
    expect(cues.every((c) => c.level === 1)).toBe(true)
  })

  it('不正解のコンボは「コンボが とぎれた」の cue まで残る', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const withCombo: SaveV1 = {
      ...asked,
      run: asked.run === null ? null : { ...asked.run, combo: 3 },
    }
    const answered = answerWrong(withCombo, ctx)
    const cues = buildTimeline(withCombo, answered, ctx)
    const reset = cues.findIndex((c) => c.kind === 'comboReset')
    expect(reset).toBeGreaterThan(0)
    expect(cues.slice(0, reset).every((c) => c.combo === 3)).toBe(true)
    expect(cues[reset]?.combo).toBe(0)
  })

  it('不正解：× → てきの こうげき（主人公の HP はこうげきの cue で減る）', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const answered = answerWrong(asked, ctx)
    const cues = buildTimeline(asked, answered, ctx)
    expect(cues.map((c) => c.kind)).toEqual(['wrong', 'enemyAttack'])
    expect(cues[0]?.hp).toBe(asked.run?.hp)
    expect(cues[1]?.hp).toBe(answered.run?.hp)
  })

  it('呪文：いやしは MP が減り、HP が増える', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const hurt: SaveV1 = { ...asked, run: asked.run === null ? null : { ...asked.run, hp: 2 } }
    const healed = act(hurt, { type: 'castSpell', spell: 'iyashi' }, ctx)
    const cues = buildTimeline(hurt, healed, ctx)
    expect(cues.map((c) => c.kind)).toEqual(['heal'])
    expect(cues[0]?.hp).toBe(healed.run?.hp)
    expect(cues[0]?.mp).toBe(healed.run?.mp)
  })

  it('結果表示の「つぎへ」で次のターンに進むだけなら、cue はない', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const answered = answerWrong(asked, ctx)
    const next = act(answered, { type: 'next' }, ctx)
    expect(buildTimeline(answered, next, ctx)).toEqual([])
  })
})
