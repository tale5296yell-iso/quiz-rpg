// 演出の cue（M3 の 2.6・C8）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  fresh,
  runOf,
} from '../../../tests/fixtures/play.ts'
import type { SaveV1 } from '../../data/saveSchema.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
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

  /** とどめの結果表示まで正解で進め、その save（「次へ」の前）を返す */
  function finishingBlow(save: SaveV1): SaveV1 {
    let s = save
    for (let i = 0; i < 100; i++) {
      s = answerRight(choose(s, ctx), ctx)
      if (battleOf(s).enemyHp === 0) return s
      s = act(s, { type: 'next' }, ctx)
    }
    throw new Error('倒せません')
  }

  /** 経験値を exp にした save */
  function withExp(save: SaveV1, exp: number): SaveV1 {
    return { ...save, progress: { ...save.progress, exp } }
  }

  it('ザコに勝つ：倒した → 経験値（次のレベルまで）→ はじめての説明文 → ボスまでの残り（D31）', () => {
    const before = finishingBlow(enter())
    const won = act(before, { type: 'next' }, ctx)
    const cues = buildTimeline(before, won, ctx)
    expect(cues.map((c) => c.kind)).toEqual(['defeated', 'expGained', 'monsterNote', 'bossAhead'])
    // 倒れた敵を揺らさない（とどめの結果表示で倒れた見た目にしている）
    expect(cues[0]?.effect).toBe('none')
    expect(cues[1]?.sub).not.toBeNull()
    expect(cues[2]?.text).toBe(ctx.index.monsterById.get(battleOf(before).monsterId)?.description)
    expect(cues[2]?.sub).not.toBeNull()
  })

  it('レベルアップ：経験値の cue に「次のレベルまで」を出さず、レベルアップの cue から後の値になる', () => {
    const lv2 = ctx.balance.expTable[1] ?? 0
    const before = finishingBlow(enter(withExp(fresh(), lv2 - 1)))
    const won = act(before, { type: 'next' }, ctx)
    const cues = buildTimeline(before, won, ctx)
    expect(cues.map((c) => c.kind).slice(0, 3)).toEqual(['defeated', 'expGained', 'levelUp'])
    const [, exp, levelUp] = cues
    expect(exp?.sub).toBeNull()
    expect(exp?.level).toBe(1)
    expect(levelUp?.level).toBe(2)
    expect(levelUp?.hp).toBe(runOf(won).hp)
    expect(levelUp?.mp).toBe(runOf(won).mp)
    expect(levelUp?.sub).not.toBeNull()
    expect(levelUp?.amount).toBe((levelUp?.maxHp ?? 0) - (exp?.maxHp ?? 0))
  })

  it('図鑑に載っていないザコを倒したときも、説明文を出す', () => {
    const before = finishingBlow(enter())
    const monsterId = battleOf(before).monsterId
    const { [monsterId]: _, ...rest } = before.bestiary
    const missing: SaveV1 = { ...before, bestiary: rest }
    const won = act(missing, { type: 'next' }, ctx)
    expect(buildTimeline(missing, won, ctx).map((c) => c.kind)).toContain('monsterNote')
  })

  it('最後のザコを倒したら「いよいよ ボスだ！」', () => {
    const before = finishingBlow(enter())
    const area = ctx.index.areaById.get(runOf(before).areaId)
    if (area === undefined) throw new Error('エリアがありません')
    const last: SaveV1 = {
      ...before,
      run: { ...runOf(before), defeatedCount: area.stageCount - 1 },
    }
    const won = act(last, { type: 'next' }, ctx)
    const cues = buildTimeline(last, won, ctx)
    expect(cues.at(-1)?.kind).toBe('bossAhead')
    expect(cues.at(-1)?.text).toBe(say(BATTLE.bossNext))
  })

  it('2回目に倒したザコでは、説明文を出さない', () => {
    const before = finishingBlow(enter())
    const monsterId = battleOf(before).monsterId
    const seen: SaveV1 = {
      ...before,
      bestiary: { ...before.bestiary, [monsterId]: { status: 'met', defeated: 1 } },
    }
    const won = act(seen, { type: 'next' }, ctx)
    expect(buildTimeline(seen, won, ctx).map((c) => c.kind)).not.toContain('monsterNote')
  })

  it('ボスを倒したときは、倒した の cue だけ（クリアの画面に任せる）', () => {
    const start = enter(withExp(fresh(), (ctx.balance.expTable[1] ?? 0) - 1))
    const asBoss: SaveV1 = {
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
