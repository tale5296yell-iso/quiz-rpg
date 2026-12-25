// 戦闘の舞台と演出の判断（M9 の D5・D6）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter as enterArea,
  fresh,
  veteran,
} from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { buildTimeline, type Cue } from '../effects/timeline.ts'
import { battleView, UI_TIP } from './battleView.ts'
import { canAutoNext, enemyFooting, enemyLook } from './sceneView.ts'

const ctx = fixtureContext('full')
// 種 7 は、森の1体目（モコモコ）の弱点 ikimono が最初の候補に出る
const enter = (save: Save = veteran()) => enterArea(save, ctx, 7)

function cueOf(prev: Save, next: Save, kind: Cue['kind']): Cue {
  const found = buildTimeline(prev, next, ctx).find((c) => c.kind === kind)
  if (found === undefined) throw new Error(`${kind} の cue がありません`)
  return found
}

describe('enemyFooting', () => {
  it('飛行・滑空・遊泳の絵は砂や雪に触れず、足のついた鳥は地面に立つ', () => {
    for (const id of ['bunbun', 'hoshimonga', 'yorupata', 'eimon', 'soratsubame', 'hikarimonga']) {
      expect(enemyFooting(id, 'forest-field-1')).toBe('floating')
    }
    expect(enemyFooting('fuyubane', 'snow-field-5')).toBe('snow')
    expect(enemyFooting('kondoru', 'skytemple-field-1')).toBe('ground')
  })

  it('浜辺だけに砂を出し、同じ洞窟の岩場や桟橋、海底の道、絵のない場所には出さない', () => {
    expect(enemyFooting('hitoden', 'cave-field-1')).toBe('dust')
    for (const backdrop of ['cave-field-5', 'cave-field-3', 'seatemple-field-6', undefined]) {
      expect(enemyFooting('hitoden', backdrop)).toBe('ground')
    }
  })
})

describe('enemyLook', () => {
  it('登場・被弾・相手の攻撃は cue で決まり、cue ごとに key が変わる', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const answered = answerRight(asked, ctx)
    expect(enemyLook(cueOf(veteran(), enter(), 'appear'), 0, 5, false).pose).toBe('appear')
    const cue = cueOf(asked, answered, 'attack')
    expect(enemyLook(cue, 1, cue.enemyHp, false).pose).toBe('idle')
    const hit = enemyLook({ ...cue, enemyHp: 3 }, 1, 3, false)
    expect(hit).toMatchObject({ pose: 'hit', still: true, key: 'impact-1-3' })
    expect(enemyLook(cueOf(asked, answered, 'enemyAttack'), 4, 3, false).pose).toBe('lunge')
  })

  it('とどめの結果表示：ザコは倒れて消え、ぬしは消えない（勝った瞬間の画面 BossWin に替わる）', () => {
    expect(enemyLook(null, 0, 0, false)).toMatchObject({ pose: 'down' })
    expect(enemyLook(null, 0, 0, true)).toMatchObject({ pose: 'idle', still: true })
  })

  it('ふだんは待機', () => {
    expect(enemyLook(null, 0, 5, true)).toMatchObject({
      pose: 'idle',
      still: false,
    })
  })

  it('知恵比べ：「まいった」でひるみ、「なかまに なった」で帯へ。勝ちが決まった後は舞台から消える（M19 の D9）', () => {
    let s = enterArea(fresh(), ctx, 7)
    for (let i = 0; i < 2; i++) s = act(answerRight(choose(s, ctx), ctx), { type: 'next' }, ctx)
    const asked = choose(s, ctx)
    const last = answerRight(asked, ctx)
    const giveUp = cueOf(asked, last, 'tutorialGiveUp')
    expect(enemyLook(giveUp, 1, 0, false, true)).toMatchObject({ pose: 'hit', join: null })
    const won = act(last, { type: 'next' }, ctx)
    const joined = cueOf(last, won, 'joined')
    expect(enemyLook(joined, 0, 0, false, true)).toMatchObject({ join: 'joining' })
    // 「まいった！」の後、［次へ］までは舞台に残る
    expect(enemyLook(null, 0, 0, false, true, false)).toMatchObject({ pose: 'idle', join: null })
    // 仲間に なった後（cue なし）は消える
    expect(enemyLook(null, 0, 0, false, true, true)).toMatchObject({ join: 'gone' })
  })
})

describe('canAutoNext（?autonext の試し）', () => {
  const view = (save: Save) => {
    const v = battleView(save, ctx)
    if (v === null) throw new Error('戦闘中ではありません')
    return v
  }
  // 吹き出し（T2・T3）を見た後のプレイヤー
  const seen: Save = {
    ...veteran(),
    tutorial: {
      firstBattleDone: true,
      seenTips: [UI_TIP.weaknessDouble, UI_TIP.starMeaning],
    },
  }

  it('正解の結果表示で、吹き出しがなく、再生が終わっていれば進める', () => {
    const answered = answerRight(choose(enter(seen), ctx), ctx)
    if (battleOf(answered).enemyHp === 0) return
    expect(canAutoNext(view(answered), false)).toBe(true)
    expect(canAutoNext(view(answered), true)).toBe(false)
  })

  it('不正解・ジャンル選択では進めない', () => {
    const wrong = answerWrong(choose(enter(seen), ctx), ctx)
    expect(canAutoNext(view(wrong), false)).toBe(false)
    expect(canAutoNext(view(act(wrong, { type: 'next' }, ctx)), false)).toBe(false)
  })
})
