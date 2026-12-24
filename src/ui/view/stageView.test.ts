// ステージ一覧の判断（M13 の D4）。fixtures の森は3ステージ（ザコ 2・1・1、最後の奥にボス）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import {
  act,
  enter,
  FIRST_COMPANION,
  fresh,
  runOf,
  toStageClear,
  veteran,
} from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { Area } from '../../data/schema.ts'
import { createGameContext } from '../../game/context.ts'
import { DISPLAY_MODES, PARTY_SIZE_MAX } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { countLines, TEXT_LAYOUT } from '../../text/layout.ts'
import { STAGE } from '../../text/screens.ts'
import {
  missionsAfterClear,
  missionsNow,
  newlyMet,
  partyLevelNow,
  partyPickView,
  partyToSave,
  pickRefused,
  stageAction,
  stageClearSummary,
  stageGuideView,
  stageMissions,
  stageSelectView,
  themeHint,
  togglePick,
} from './stageView.ts'

const ctx = fixtureContext('full')
const forest = ctx.index.areaById.get('forest')
if (forest === undefined) throw new Error('森がありません')

const view = (save: Save) => stageSelectView(save, forest, ctx)

describe('stageSelectView', () => {
  it('はじめて：ステージ1だけ選べて「つぎは ここ」。ほかは錠。最初はステージ1を選ぶ', () => {
    const v = view(veteran())
    expect(v.stages.map((s) => [s.reachable, s.next, s.cleared, s.boss])).toEqual([
      [true, true, false, false],
      [false, false, false, false],
      [false, false, false, true],
    ])
    expect(v.defaultIndex).toBe(0)
  })

  it('ステージ1をクリアして出ると、ステージ2まで選べ、一番奥が選ばれる。記録が付く', () => {
    const out = act(toStageClear(enter(veteran(), ctx), ctx), { type: 'exit' }, ctx)
    const v = view(out)
    expect(v.stages.map((s) => s.reachable)).toEqual([true, true, false])
    expect(v.stages[0]).toMatchObject({ cleared: true, next: false })
    expect(v.stages[0]?.record?.fewestQuestions).toBeGreaterThan(0)
    expect(v.stages[1]).toMatchObject({ next: true, cleared: false })
    expect(v.defaultIndex).toBe(1)
  })

  it('クリア済みのエリア（v2 から移した、ステージの記録がない人も）：全部選べてクリアの印。最初はボス', () => {
    const base = veteran()
    const v = view({ ...base, progress: { ...base.progress, clearedAreaIds: ['forest'] } })
    expect(v.stages.every((s) => s.reachable && s.cleared && !s.next)).toBe(true)
    expect(v.defaultIndex).toBe(2)
  })

  it('このエリアの冒険の途中なら、そのステージが選ばれ［続きから］', () => {
    const playing = enter(veteran(), ctx)
    const v = view(playing)
    expect(v.runStageIndex).toBe(0)
    expect(v.defaultIndex).toBe(0)
    expect(stageAction(v, 0, playing)).toBe('continue')
  })
})

describe('themeHint（M17 の D4）', () => {
  it('テーマがないエリアでは相手ごとに弱点が違うと伝える', () => {
    expect(themeHint([])).toContain('ばらばら')
  })
  it('テーマが2つなら「・」でつなぎ、吹き出しの字数と行数に収まる（遺跡：歴史・地理）', () => {
    const hint = themeHint(['rekishi', 'chiri'])
    expect(hint).toContain('{歴史|れきし}・{地理|ちり}に')
    const { perLine, maxLines } = TEXT_LAYOUT.bubble
    for (const mode of DISPLAY_MODES)
      expect(countLines(hint, perLine, mode)).toBeLessThanOrEqual(maxLines)
  })

  it('テーマが1つなら、そのジャンルだけ', () => {
    expect(themeHint(['rika'])).toContain('{理科|りか}に')
    // 名前に「・」が入るジャンルは短い名前（M26。からくり工場の一言が2行になった）
    expect(themeHint(['norimono', 'sansu'])).toContain('{乗|の}り{物|もの}・{算数|さんすう}に')
    // 星の天文台（M27）の一言も1行に収まる短さ
    expect(themeHint(['rika', 'sansu'])).toContain('{理科|りか}・{算数|さんすう}に')
  })
})

describe('stageAction', () => {
  it('まだ行けないステージは押せない。選べるステージは［行く！］', () => {
    const save = veteran()
    const v = view(save)
    expect(stageAction(v, 0, save)).toBe('enter')
    expect(stageAction(v, 1, save)).toBe('none')
  })

  it('同じエリアでも別のエリアでも、進行中のステージ以外は切り替えの確認に進む', () => {
    const base = veteran()
    const cleared = { ...base, progress: { ...base.progress, clearedAreaIds: ['forest'] } }
    const playing = enter(cleared, ctx)
    const here = view(playing)
    expect(stageAction(here, 0, playing)).toBe('continue')
    expect(stageAction(here, 1, playing)).toBe('switch')
    expect(stageAction(here, 2, playing)).toBe('switch')
    const other: Save = { ...playing, run: { ...runOf(playing), areaId: 'cave' } }
    const v = view(other)
    expect(v.blocked).toBe(false)
    expect(stageAction(v, 0, other)).toBe('switch')
    expect(stageAction(v, 2, other)).toBe('switch')
  })

  it('続きがあっても、未解放のステージや勝敗確定前の撤退は許可しない', () => {
    const playing = enter(veteran(), ctx)
    const run = runOf(playing)
    if (run.battle === null) throw new Error('戦闘がありません')
    const other: Save = { ...playing, run: { ...run, areaId: 'cave' } }
    expect(stageAction(view(other), 1, other)).toBe('none')
    const result: Save = {
      ...other,
      run: { ...run, areaId: 'cave', battle: { ...run.battle, phase: 'result', enemyHp: 0 } },
    }
    expect(stageAction(view(result), 0, result)).toBe('none')
  })
})

describe('stageClearSummary', () => {
  it('ステージクリアの場面だけ：倒した数と、このステージのザコの経験値の和', () => {
    const cleared = toStageClear(enter(veteran(), ctx), ctx)
    const run = runOf(cleared)
    const exp = run.zakoIds.reduce((sum, id) => sum + (ctx.index.monsterById.get(id)?.exp ?? 0), 0)
    expect(stageClearSummary(cleared, ctx)).toEqual({ defeated: 2, exp })
    expect(stageClearSummary(enter(veteran(), ctx), ctx)).toBeNull()
  })
})

describe('stageMissions・missionsAfterClear（M13 の 7.2）', () => {
  const rec = {
    clears: 1,
    bestCombo: 3,
    fewestQuestions: 6,
    noDamageClear: false,
    missions: [false, true],
  }
  const missions = [
    { kind: 'noMiss' },
    { kind: 'combo', combo: 3 },
    { kind: 'quick', questions: 4 },
  ] as const

  it('保存した王冠を出す（短ければ まだ）。「○問 以内」は最少問題数が上限 以内でも取ったことにする', () => {
    expect(stageMissions(null, missions).map((m) => m.done)).toEqual([false, false, false])
    expect(stageMissions(rec, missions).map((m) => m.done)).toEqual([false, true, false])
    const loose = [missions[0], missions[1], { kind: 'quick', questions: 6 }] as const
    expect(stageMissions(rec, loose).map((m) => m.done)).toEqual([false, true, true])
    expect(stageMissions(rec, missions, [1]).map((m) => m.isNew)).toEqual([false, true, false])
  })

  it('クリアした直後：新しく取った王冠に印。一覧のカードにも同じ王冠が付く', () => {
    const cleared = toStageClear(enter(veteran(), ctx), ctx)
    const after = missionsAfterClear(cleared, ctx)
    const crowns = cleared.records.forest?.stages['0']?.missions ?? []
    expect(after?.map((m) => m.done)).toEqual(crowns)
    // はじめてのクリアなので、取った王冠はみな新しい
    expect(after?.map((m) => m.isNew)).toEqual(crowns)
    expect(after?.map((m) => m.mission)).toEqual(forest.stages[0]?.missions)
    expect(missionsAfterClear(enter(veteran(), ctx), ctx)).toBeNull()
    const out = act(cleared, { type: 'exit' }, ctx)
    expect(view(out).stages[0]?.missions.map((m) => m.done)).toEqual(crowns)
  })
})

describe('missionsNow・newlyMet（道中の王冠の札。M13 の 7.2）', () => {
  it('いまのステージのミッションと進み具合。run がなければ null', () => {
    const now = missionsNow(enter(veteran(), ctx), ctx)
    expect(now?.map((m) => m.mission)).toEqual(forest.stages[0]?.missions)
    // まだ答えていない：数えるものは 0、間違えていない
    expect(now?.[0]?.progress).toEqual({ kind: 'count', now: 0, need: 1 })
    expect(now?.[1]?.progress).toEqual({ kind: 'noMiss', ok: true })
    expect(missionsNow(veteran(), ctx)).toBeNull()
  })

  it('数えるものが いま満たされ、まだ王冠を取っていないときだけ知らせる', () => {
    const base = missionsNow(enter(veteran(), ctx), ctx) ?? []
    const met = base.map((m, i) => (i === 0 ? { ...m, met: true } : m))
    expect(newlyMet(base, met)).toEqual([0])
    expect(newlyMet(met, met)).toEqual([])
    const owned = met.map((m, i) => (i === 0 ? { ...m, done: true } : m))
    expect(newlyMet(base, owned)).toEqual([])
    expect(newlyMet(null, met)).toEqual([])
  })
})

describe('顔ぶれの選び方（M19 の D10）', () => {
  const four = ['kinokon-forest', 'mokomoko-forest', 'piyokoro-forest', 'hanapyon-forest']

  it('顔を押すと、選んでいれば外し、空きがあれば足す', () => {
    expect(togglePick(['a'], 'a')).toEqual([])
    expect(togglePick(['a'], 'b')).toEqual(['a', 'b'])
  })

  it('満員のときに、まだ入っていない子を押すと入れられない（pickRefused。知らせを出す）', () => {
    const full = four.slice(0, PARTY_SIZE_MAX)
    const outside = four[PARTY_SIZE_MAX] ?? ''
    expect(pickRefused(full, outside)).toBe(true)
    expect(togglePick(full, outside)).toEqual(full)
    // 入っている子を押すのは外すだけ。空きがあれば断らない
    expect(pickRefused(full, full[0] ?? '')).toBe(false)
    expect(pickRefused(full.slice(1), outside)).toBe(false)
  })

  it('仲間の一覧と前回の顔ぶれ。仲間が1匹だけで空なら、その子を入れる。0匹なら欄なしで知恵比べに入れる', () => {
    const three = four.slice(0, PARTY_SIZE_MAX)
    const v = partyPickView(veteran(0, three), forest, 0, null, ctx)
    expect(v.list.map((p) => [p.id, p.picked])).toEqual(three.map((id) => [id, true]))
    // 選び直した顔ぶれ（持っていない子は外す）
    const picked = partyPickView(veteran(0, three), forest, 0, [three[1] ?? '', 'nobody'], ctx)
    expect(picked.party).toEqual([three[1]])
    expect(v.max).toBe(PARTY_SIZE_MAX)
    const one = { ...veteran(), progress: { ...veteran().progress, party: [] } }
    expect(partyPickView(one, forest, 0, null, ctx).party).toEqual([FIRST_COMPANION])
    const none = partyPickView(fresh(), forest, 0, null, ctx)
    expect(none.list).toEqual([])
    expect(none.canStart).toBe(true)
  })
})

describe('目安 Lv（M25 の D6）', () => {
  const levelExp = (level: number) => ctx.balance.expTable[level - 1] ?? 0
  const withExp = (save: Save, exps: Readonly<Record<string, number>>): Save => ({
    ...save,
    progress: {
      ...save.progress,
      companions: save.progress.companions.map((c) => ({ ...c, exp: exps[c.id] ?? c.exp })),
    },
  })

  it('ステージの guide から、プレイヤーの難易度の値を取る。guide が無ければ null', () => {
    const guided: Area = {
      ...forest,
      stages: forest.stages.map((stage, i) =>
        i === 1 ? { ...stage, guide: { relaxed: 3, normal: 5, challenge: 7 } } : stage,
      ),
    }
    const base = veteran()
    const c = createGameContext(
      { ...ctx.content, areas: ctx.content.areas.map((a) => (a.id === 'forest' ? guided : a)) },
      ctx.balance,
    )
    const area = c.index.areaById.get('forest')
    if (area === undefined) throw new Error('森がありません')
    const as = (difficulty: 'relaxed' | 'normal' | 'challenge') => ({
      ...base,
      profile: { ...base.profile, difficulty },
    })
    expect(stageSelectView(as('normal'), area, c).stages.map((s) => s.guide)).toEqual([
      null,
      5,
      null,
    ])
    expect(stageSelectView(as('relaxed'), area, c).stages[1]?.guide).toBe(3)
    expect(stageSelectView(as('challenge'), area, c).stages[1]?.guide).toBe(7)
  })

  it('今の 仲間 Lv は、今の顔ぶれの平均（切り捨て）。顔ぶれが空なら null', () => {
    const party = [FIRST_COMPANION, 'mokomoko-forest', 'donguri-forest']
    const save = withExp(veteran(0, party), {
      [FIRST_COMPANION]: levelExp(10),
      'mokomoko-forest': levelExp(9),
      'donguri-forest': levelExp(9),
    })
    expect(partyLevelNow(save, ctx.balance)).toBe(9)
    const none = { ...save, progress: { ...save.progress, party: [] } }
    expect(partyLevelNow(none, ctx.balance)).toBeNull()
  })

  it('行の文：目安が無ければ何も出さない。顔ぶれが空なら目安だけ', () => {
    expect(stageGuideView(null, 10)).toBeNull()
    expect(stageGuideView(12, 10)).toEqual({
      guide: say(STAGE.guideLevel, { n: 12 }),
      party: say(STAGE.partyLevel, { n: 10 }),
    })
    expect(stageGuideView(12, null)?.party).toBeNull()
    for (const text of [STAGE.guideLevel, STAGE.partyLevel]) {
      for (const mode of DISPLAY_MODES) {
        expect(countLines(say(text, { n: 60 }), TEXT_LAYOUT.label.perLine, mode)).toBe(1)
      }
    }
  })
})

describe('partyToSave（選び直した顔ぶれを保存に書く形。M25）', () => {
  it('ぬしのステージでなければ、選んだまま', () => {
    expect(partyToSave(['a', 'boss'], ['a'], null)).toEqual(['a'])
  })
  it('前の顔ぶれにいた見ている ぬしは、空きがあれば残す', () => {
    expect(partyToSave(['a', 'boss'], ['a', 'b'], 'boss')).toEqual(['a', 'b', 'boss'])
  })
  it('空きが無ければ残さない。前の顔ぶれにいなければ足さない', () => {
    expect(partyToSave(['a', 'boss'], ['a', 'b', 'c'], 'boss')).toEqual(['a', 'b', 'c'])
    expect(partyToSave(['a'], ['a', 'b'], 'boss')).toEqual(['a', 'b'])
  })
})
