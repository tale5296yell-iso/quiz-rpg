// 戦闘画面の見え方（M3 の 2.4・2.5・C10）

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
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { BATTLE } from '../../text/battle.ts'
import { battleView, UI_TIP, visibleTipIds } from './battleView.ts'

const ctx = fixtureContext('full')

function enter(save: SaveV1 = fresh()): SaveV1 {
  return act(save, { type: 'startArea', areaId: 'forest', seed: 3 }, ctx)
}

function withRun(save: SaveV1, patch: Partial<NonNullable<SaveV1['run']>>): SaveV1 {
  return { ...save, run: { ...runOf(save), ...patch } }
}

function view(save: SaveV1) {
  const v = battleView(save, ctx)
  if (v === null) throw new Error('戦闘中ではありません')
  return v
}

describe('チュートリアルの台本（D25）', () => {
  it('T1：ジャンル選択で、弱点のジャンルを光らせて案内する', () => {
    const v = view(enter())
    expect(v.bubble?.id).toBe('tutorialChooseWeakness')
    expect(v.highlight).toEqual({ genre: 'ikimono' })
  })

  it('T1：弱点のジャンルが候補にないときは出さない', () => {
    const save = enter()
    const b = battleOf(save)
    const noWeakness = withRun(save, {
      battle: { ...b, genreOptions: b.genreOptions.filter((o) => o.genre !== 'ikimono') },
    })
    expect(view(noWeakness).bubble?.id).not.toBe('tutorialChooseWeakness')
  })

  it('T2：1問目の出題中は「せいかい すると こうげき！」を敵の欄に出す', () => {
    const v = view(choose(enter(), ctx, 'ikimono'))
    expect(v.bubble?.id).toBe('tutorialCorrectAttacks')
    expect(v.bubble?.place).toBe('enemy')
  })

  it('T3：弱点に正解した結果表示で、弱点の欄を光らせる', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const current = battleOf(asked).current
    if (current === null) throw new Error('出題中ではありません')
    const answered = act(asked, { type: 'answer', choice: current.question.correct }, ctx)
    const v = view(answered)
    expect(v.bubble?.id).toBe('tutorialWeaknessDouble')
    expect(v.highlight).toBe('weaknessField')
    expect(v.result?.attack?.weakness).toBe(true)
  })

  it('T3：1回見たら（seenTips に記録されたら）、もう出さない', () => {
    const first = choose(enter(), ctx, 'ikimono')
    const q1 = battleOf(first).current
    if (q1 === null) throw new Error('出題中ではありません')
    const answered = act(first, { type: 'answer', choice: q1.question.correct }, ctx)
    expect(visibleTipIds(answered, ctx)).toEqual([UI_TIP.weaknessDouble])
    // 画面では reducer が、次の有効な操作のときに記録する（D24）
    const marked: SaveV1 = {
      ...answered,
      tutorial: {
        ...answered.tutorial,
        seenTips: [...answered.tutorial.seenTips, UI_TIP.weaknessDouble],
      },
    }
    const afterFirst = act(marked, { type: 'next' }, ctx)
    const second = choose(afterFirst, ctx, 'ikimono')
    const q2 = battleOf(second).current
    if (q2 === null) throw new Error('出題中ではありません（敵を倒しきった）')
    const v = view(act(second, { type: 'answer', choice: q2.question.correct }, ctx))
    expect(v.result?.attack?.weakness).toBe(true)
    expect(v.bubble?.id).not.toBe('tutorialWeaknessDouble')
  })

  it('T3：チュートリアル戦で弱点に当てなかった子にも、後の戦闘のはじめての弱点への正解で出す', () => {
    const done: SaveV1 = { ...fresh(), tutorial: { firstBattleDone: true, seenTips: [] } }
    const entered = enter(done)
    const battle = battleOf(entered)
    expect(battle.isTutorial).toBe(false)
    const weakness = ctx.index.monsterById.get(battle.monsterId)?.weakness
    if (weakness === undefined) throw new Error('モンスターがいません')
    // 弱点のジャンルを候補に入れて選ぶ（候補の並びは乱数で決まるため）
    const withWeakness = withRun(entered, {
      battle: {
        ...battle,
        genreOptions: [
          { genre: weakness },
          ...battle.genreOptions.filter((o) => o.genre !== weakness),
        ],
      },
    })
    const v = view(answerRight(choose(withWeakness, ctx, weakness), ctx))
    expect(v.result?.attack?.weakness).toBe(true)
    expect(v.bubble?.id).toBe('tutorialWeaknessDouble')
  })
})

describe('吹き出しの優先順位', () => {
  it('危険時の案内がいちばん先（チュートリアル戦でも）', () => {
    const danger = withRun(enter(), { hp: 1 })
    const v = view(danger)
    expect(v.danger).toBe(true)
    expect(v.bubble?.id).toBe('danger')
    expect(v.highlight).toBe('shortcut')
  })

  it('MP が足りないときの危険時の案内は、いやしを勧めない', () => {
    const v = view(withRun(enter(), { hp: 1, mp: 0 }))
    expect(v.bubble?.id).toBe('dangerNoMp')
    expect(v.highlight).toBeNull()
  })

  it('いやしの説明は、healIntro を step が出した後のジャンル選択で、まだ画面が出していなければ出す', () => {
    const base = withRun(enter(), { hp: 5 })
    const save: SaveV1 = { ...base, tutorial: { ...base.tutorial, seenTips: ['healIntro'] } }
    const v = view(save)
    expect(v.bubble?.id).toBe('healIntro')
    expect(v.bubble?.tipId).toBe(UI_TIP.healIntroShown)
    expect(visibleTipIds(save, ctx)).toEqual([UI_TIP.healIntroShown])
    const seen: SaveV1 = {
      ...save,
      tutorial: { ...save.tutorial, seenTips: ['healIntro', UI_TIP.healIntroShown] },
    }
    expect(view(seen).bubble?.id).not.toBe('healIntro')
  })

  it('新しい呪文の案内：みやぶるを覚えた後、弱点が「？」の敵とのジャンル選択で1回だけ', () => {
    const veteran: SaveV1 = {
      ...fresh(),
      progress: { ...fresh().progress, exp: BALANCE.expTable[1] ?? 10 },
      tutorial: { firstBattleDone: true, seenTips: [] },
    }
    const save = enter(veteran)
    const v = view(save)
    expect(v.bubble?.id).toBe('spellHintMiyaburu')
    expect(v.highlight).toBe('spells')
    const seen: SaveV1 = {
      ...save,
      tutorial: { ...save.tutorial, seenTips: [UI_TIP.spellHint('miyaburu')] },
    }
    expect(view(seen).bubble).toBeNull()
  })
})

describe('呪文のボタン', () => {
  it('習得した呪文だけを並べ、押せない理由を具体的に出す', () => {
    const v = view(enter())
    expect(v.spells.map((s) => s.spell)).toEqual(['iyashi'])
    expect(v.shortcut?.castable).toBe(false)
    expect(v.shortcut?.reason).toBe(BATTLE.reasonHpFull)
  })

  it('ふたつけしは、ジャンル選択中は「もんだいが でたら つかえる」', () => {
    const lv3: SaveV1 = {
      ...fresh(),
      progress: { ...fresh().progress, exp: BALANCE.expTable[2] ?? 22 },
      tutorial: { firstBattleDone: true, seenTips: [] },
    }
    const v = view(enter(lv3))
    expect(v.spells.find((s) => s.spell === 'futatsukeshi')?.reason).toBe(BATTLE.reasonQuestionOnly)
  })
})

describe('ジャンルと選択肢', () => {
  it('判明している弱点のジャンルに印を付ける。★の先出しなら★を持つ', () => {
    const preview = createGameContext(ctx.content, { ...BALANCE, starPreview: true })
    const save = act(fresh(), { type: 'startArea', areaId: 'forest', seed: 3 }, preview)
    const known: SaveV1 = {
      ...save,
      bestiary: {
        ...save.bestiary,
        [battleOf(save).monsterId]: { status: 'weaknessKnown', defeated: 0 },
      },
    }
    const v = battleView(known, preview)
    expect(v?.weakness).toBe('ikimono')
    expect(v?.genres.find((g) => g.genre === 'ikimono')?.isWeakness).toBe(true)
    expect(v?.genres.every((g) => g.stars !== null)).toBe(true)
  })

  it('不正解の結果表示：正しい選択肢に〇、選んだ選択肢に×', () => {
    const answered = answerWrong(choose(enter(), ctx, 'ikimono'), ctx)
    const v = view(answered)
    expect(v.result?.correct).toBe(false)
    expect(v.choices.filter((c) => c.mark === 'correct')).toHaveLength(1)
    expect(v.choices.filter((c) => c.mark === 'wrong')).toHaveLength(1)
  })
})
