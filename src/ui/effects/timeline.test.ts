// 演出の cue（M3 の 2.6・C8）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter as enterArea,
  fightUntilEnd,
  fresh,
  toBossGate,
} from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { buildTimeline } from './timeline.ts'

const ctx = fixtureContext('full')

function enter(save: Save = fresh()): Save {
  return enterArea(save, ctx, 3)
}

describe('buildTimeline', () => {
  it('prev が null なら演出なし', () => {
    expect(buildTimeline(null, enter(), ctx)).toEqual([])
  })

  it('チュートリアル戦の開始は、入口の歩き → 出会い → あらわれた（M10 の D2。テーマの一言は出さない）', () => {
    const before = fresh()
    const cues = buildTimeline(before, enter(before), ctx)
    expect(cues.map((c) => c.kind)).toEqual(['walkIn', 'encounter', 'appear'])
    expect(cues[0]?.typed).toBe(false)
  })

  it('チュートリアル以外の挑戦の1体目も、テーマの一言は出さない（ユーザーの指摘で外した）', () => {
    const done: Save = { ...fresh(), tutorial: { firstBattleDone: true, seenTips: [] } }
    const cues = buildTimeline(done, enter(done), ctx)
    expect(cues.map((c) => c.kind)).toEqual(['walkIn', 'encounter', 'appear'])
  })

  it('2体目からは短い歩き、ボスは ボスの手前の歩き → すみか → ボスの登場（M10 の D2）', () => {
    const done: Save = { ...fresh(), tutorial: { firstBattleDone: true, seenTips: [] } }
    const won = fightUntilEnd(enter(done), ctx, true)
    const next = act(act(won, { type: 'next' }, ctx), { type: 'advance' }, ctx)
    expect(buildTimeline(won, next, ctx).map((c) => c.kind)).toEqual([
      'walk',
      'encounter',
      'appear',
    ])
    const gate = toBossGate(done, ctx)
    const boss = act(gate, { type: 'advance' }, ctx)
    expect(buildTimeline(gate, boss, ctx).map((c) => c.kind)).toEqual([
      'walkBoss',
      'lair',
      'bossAppear',
    ])
  })

  it('正解：〇 → こうげき（敵の HP はこうげきの cue で減る）→ こうかばつぐん → 相手の攻撃（交代制）', () => {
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
      'enemyAttack',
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
    expect(cues.map((c) => c.weaknessKnown)).toEqual([false, false, false, true, true])
    // コンボは正解の cue から増える。レベルは再生中は行動の前の値
    expect(cues[0]?.combo).toBe(1)
    expect(cues.every((c) => c.level === 1)).toBe(true)
  })

  it('不正解でコンボが途切れても、cue は出さない（戦闘中はコンボの数字を出さない。M9 の D13）', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const withCombo: Save = {
      ...asked,
      run: asked.run === null ? null : { ...asked.run, combo: 3 },
    }
    const answered = answerWrong(withCombo, ctx)
    const cues = buildTimeline(withCombo, answered, ctx)
    expect(cues.map((c) => c.kind)).toEqual(['wrong', 'enemyAttack'])
  })

  it('コンボの ほめる表示は、しきい値の正解の cue にだけ付く（M9 の D13）', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const withCombo = (combo: number): Save => ({
      ...asked,
      run: asked.run === null ? null : { ...asked.run, combo },
    })
    const praiseAfter = (combo: number) =>
      buildTimeline(withCombo(combo), answerRight(withCombo(combo), ctx), ctx)[0]?.praise
    expect(praiseAfter(1)).toBeNull()
    expect(praiseAfter(2)).toBe(3)
    expect(praiseAfter(4)).toBe(5)
    expect(praiseAfter(9)).toBe(10)
    expect(praiseAfter(14)).toBe(15)
    expect(praiseAfter(12)).toBeNull()
  })

  it('攻撃の cue は攻撃の種類を持ち、見出しの cue は文字送りしない（M9 の D3・D5）', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const cues = buildTimeline(asked, answerRight(asked, ctx), ctx)
    expect(cues.find((c) => c.kind === 'attack')?.attackKind).toBe('normal')
    expect(cues.find((c) => c.kind === 'correct')?.typed).toBe(false)
    expect(cues.find((c) => c.kind === 'weaknessHit')?.typed).toBe(false)
    expect(cues.find((c) => c.kind === 'enemyAttack')?.typed).toBe(true)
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
    const hurt: Save = { ...asked, run: asked.run === null ? null : { ...asked.run, hp: 2 } }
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

  /** とどめの結果表示まで正解で進め、その save（「次へ」の前）を返す */
  function finishingBlow(save: Save): Save {
    let s = save
    for (let i = 0; i < 100; i++) {
      s = answerRight(choose(s, ctx), ctx)
      if (battleOf(s).enemyHp === 0) return s
      s = act(s, { type: 'next' }, ctx)
    }
    throw new Error('倒せません')
  }

  /** 経験値を exp にした save */
  function withExp(save: Save, exp: number): Save {
    return { ...save, progress: { ...save.progress, exp } }
  }

  it('ザコに勝ったら演出はない（結果はメッセージ欄にまとめて出す。D31・10.10）', () => {
    const before = finishingBlow(enter(withExp(fresh(), (ctx.balance.expTable[1] ?? 0) - 1)))
    const won = act(before, { type: 'next' }, ctx)
    expect(won.events.map((e) => e.type)).toContain('levelUp')
    expect(buildTimeline(before, won, ctx)).toEqual([])
  })

  it('ボスを倒したときは、倒した の cue だけ（クリアの画面に任せる）', () => {
    const start = enter(withExp(fresh(), (ctx.balance.expTable[1] ?? 0) - 1))
    const asBoss: Save = {
      ...start,
      run:
        start.run === null ? null : { ...start.run, battle: { ...battleOf(start), isBoss: true } },
    }
    const before = finishingBlow(asBoss)
    const won = act(before, { type: 'next' }, ctx)
    const kinds = buildTimeline(before, won, ctx).map((c) => c.kind)
    // 経験値・レベルアップ・説明文・残りは出さない（クリアの画面に並べて出す）
    expect(kinds).toEqual(['defeated'])
  })
})
