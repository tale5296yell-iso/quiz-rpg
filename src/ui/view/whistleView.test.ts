// 呼び笛の画面の判断（M20 の D3・D7・D8・D9）と、appReducer の笛の受け付け。

import { describe, expect, it } from 'vitest'
import { readyState } from '../../../tests/fixtures/appState.ts'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  battleOf,
  choose,
  enter,
  FIRST_COMPANION,
  runOf,
  toBossGate,
  toStageClear,
  veteran,
} from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { companionInfo } from '../../game/party.ts'
import { appReducer } from '../state/appReducer.ts'
import { type AppState, currentSave, playKey } from '../state/appState.ts'
import { battleView } from './battleView.ts'
import { bondSteps, companionsView } from './companionsView.ts'
import { outcomeView, stageExpText, zakoWinPreview } from './outcomeView.ts'
import {
  missionsAfterClear,
  type PartyPick,
  runMembers,
  sortPicks,
  stageAction,
  stageClearSummary,
  stageSelectView,
} from './stageView.ts'
import { battleScene } from './storyView.ts'
import {
  firstWhistlePrompt,
  stageClearWhistleHint,
  starFill,
  starGain,
  whistleButtonView,
  whistleConfirmView,
  whistleResultLines,
  whistleResultView,
} from './whistleView.ts'

const ctx = fixtureContext('full', BALANCE)
const forest = (() => {
  const a = ctx.index.areaById.get('forest')
  if (a === undefined) throw new Error('森がない')
  return a
})()
const COST = BALANCE.whistle.cost

/** 笛をもらい、森のザコを倒したことにしたプレイヤー */
function ready(shards: number): Save {
  const base = veteran(0)
  return {
    ...base,
    bestiary: {
      ...base.bestiary,
      'mokomoko-forest': { status: 'met', defeated: 1, favoriteKnown: false },
    },
    progress: {
      ...base.progress,
      shards,
      whistle: { given: true, pity: {} },
      reachedStage: { forest: 1 },
    },
  }
}

describe('笛の星（M22 の D7。光っている笛は、遠くの友だちまで届く）', () => {
  it('まだ吹いていない間は いつも光り、クリアの画面には星を出さない', () => {
    const before = veteran(0)
    expect(starFill({ ...before, progress: { ...before.progress, shards: 20 } }, ctx)).toBe(1)
  })
  it('吹いた後は かけらの割合。足りれば1（光る）で、それより多くても1', () => {
    expect(starFill(ready(0), ctx)).toBe(0)
    expect(starFill(ready(COST / 2), ctx)).toBe(0.5)
    expect(starFill(ready(COST * 3), ctx)).toBe(1)
    // 光っていれば吹ける、光っていなければ吹けない
    for (const n of [0, COST - 1, COST, COST + 1])
      expect(whistleButtonView(ready(n), forest, ctx)?.block === null).toBe(
        starFill(ready(n), ctx) >= 1,
      )
  })
})

it('物語の場面：今の勝負の かけらが入る前から今まで。笛を吹く前は、光ったまま', () => {
  expect(starGain(ready(COST / 2), ctx)).toEqual({ from: 0.5, to: 0.5 })
  expect(starGain(veteran(0), ctx)).toEqual({ from: 1, to: 1 })
  expect(starGain(null, ctx)).toEqual({ from: 1, to: 1 })
})

describe('笛のボタン（ステージ一覧）', () => {
  it('笛をもらう前・倒した子がいないときは出さない', () => {
    expect(whistleButtonView(veteran(0), forest, ctx)).toBeNull()
    const noCandidate = { ...ready(COST), bestiary: {} }
    expect(whistleButtonView(noCandidate, forest, ctx)).toBeNull()
  })

  it('かけらが足りなければ あと何こ。足りれば吹ける', () => {
    expect(whistleButtonView(ready(COST - 3), forest, ctx)).toMatchObject({
      block: 'shards',
      need: 3,
    })
    expect(whistleButtonView(ready(COST), forest, ctx)).toMatchObject({ block: null, need: 0 })
  })

  it('吹く前の確かめの窓：かけらの前と後、来るかも しれない子（勝った子だけ）', () => {
    const v = whistleConfirmView(ready(COST + 5), forest, ctx)
    expect(v).toMatchObject({ cost: COST, from: COST + 5, to: 5 })
    const beaten = Object.keys(ready(COST).bestiary)
    expect(v.faces.length).toBeGreaterThan(0)
    for (const m of v.faces) expect(beaten.includes(m.id) || m.id === forest.bossId).toBe(true)
  })

  it('来る確率は未加入を先に、ぬし確定の回にはぬしだけを出す', () => {
    const base = ready(COST)
    const forPity = (count: number) =>
      whistleConfirmView(
        {
          ...base,
          progress: {
            ...base.progress,
            clearedAreaIds: [forest.id],
            whistle: { given: true, pity: { [forest.id]: count } },
            companions: [{ id: forest.bossId, visits: 1, exp: 0 }],
          },
        },
        forest,
        ctx,
      )
    const view = forPity(6)
    expect(view.bossIn).toBe(5)
    expect(view.nextNew).toBe('97%')
    expect(view.chances[0]?.bond).toBe(0)
    expect(view.chances.at(-1)).toMatchObject({ kind: 'boss', bond: 1, percent: '3%' })
    const sure = forPity(BALANCE.whistle.pityLimit)
    expect(sure.faces.map((m) => m.id)).toEqual([forest.bossId])
    expect(sure).toMatchObject({
      nextNew: '0%',
      bossIn: 1,
      chances: [{ kind: 'boss', percent: '100%' }],
    })
    expect(whistleConfirmView(base, forest, ctx).bossIn).toBeNull()
  })

  it('かけらを使う前に表示した最低 Lv で、森の子が仲間になる', () => {
    const save = ready(COST)
    const high = veteran(BALANCE.expTable[30])
    const player = { ...save, progress: { ...save.progress, companions: high.progress.companions } }
    const view = whistleConfirmView(player, forest, ctx)
    expect(view.levelFloor).toBe(31)
    const blown = act(player, { type: 'blowWhistle', areaId: 'forest', seed: 1 }, ctx)
    expect(whistleResultView(blown, null, ctx)?.levelTo).toBe(view.levelFloor)
  })

  it('ステージクリアの一言は、笛をもらっていて かけらが足り、候補がいるとき', () => {
    expect(stageClearWhistleHint(ready(COST), forest, ctx)).toBe(true)
    expect(stageClearWhistleHint(ready(COST - 1), forest, ctx)).toBe(false)
    expect(stageClearWhistleHint(veteran(0), forest, ctx)).toBe(false)
  })
})

describe('笛の結果の窓と whistleSeen', () => {
  it('吹いた save では結果を出し、見終えた key では出さない', () => {
    const blown = act(ready(COST), { type: 'blowWhistle', areaId: 'forest', seed: 1 }, ctx)
    const result = whistleResultView(blown, null, ctx)
    expect(result).toMatchObject({ areaId: 'forest', isNew: true, first: false, kind: 'zako' })
    expect(whistleResultView(blown, playKey(blown), ctx)).toBeNull()
    expect(whistleResultView(ready(COST), null, ctx)).toBeNull()
  })

  it('結果の札：新しく来た子は Lv（金）と顔ぶれ入り、ダブりは経験値・レベルアップ（金）・仲よし', () => {
    const blown = act(ready(COST), { type: 'blowWhistle', areaId: 'forest', seed: 1 }, ctx)
    const result = whistleResultView(blown, null, ctx)
    if (result === null) throw new Error('結果がない')
    const fresh = whistleResultLines(result)
    expect(fresh[0]).toMatchObject({ kind: 'level', hi: true })
    const again = whistleResultLines({
      ...result,
      isNew: false,
      expGained: 30,
      levelFrom: 3,
      levelTo: 4,
      bondFrom: 1,
      bondTo: 1,
      nextBondIn: 2,
      shardsGained: 0,
    })
    expect(again.map((l) => [l.kind, l.hi])).toEqual([
      ['exp', false],
      ['levelUp', true],
      ['bondNext', false],
    ])
  })

  it('1回目の笛の窓（母の窓）は、森のステージ1のクリアの場面で出る', () => {
    const clear = toStageClear(enter(veteran(0), ctx, 2), ctx)
    expect(firstWhistlePrompt(clear, ctx)).toBe(true)
    expect(firstWhistlePrompt(veteran(0), ctx)).toBe(false)
  })
})

describe('appReducer：ステージ一覧から吹くと、画面は元のまま', () => {
  it('stages で blowWhistle → route は stages のまま。whistleSeen で結果が消える', () => {
    const base = readyState([ready(COST)])
    const selected = appReducer(base, { type: 'selectPlayer', id: 'test', now: 1 })
    const onStages = appReducer(selected, {
      type: 'navigate',
      route: 'stages',
      areaId: 'forest',
      now: 2,
    })
    const save0 = currentSave(onStages)
    if (save0 === null) throw new Error('プレイヤーがいない')
    const blown: AppState = appReducer(onStages, {
      type: 'game',
      seq: save0.eventSeq,
      bodies: [{ type: 'blowWhistle', areaId: 'forest', seed: 3 }],
      via: 'button',
      now: 3,
    })
    expect(blown.route).toBe('stages')
    const save = currentSave(blown)
    if (save === null) throw new Error('プレイヤーがいない')
    expect(save.progress.shards).toBe(0)
    expect(whistleResultView(save, blown.whistleSeen, ctx)).not.toBeNull()
    const seen = appReducer(blown, { type: 'whistleSeen', key: playKey(save) })
    expect(whistleResultView(save, seen.whistleSeen, ctx)).toBeNull()
    expect(seen.whistleRefill).toBe(playKey(save))
    expect(appReducer(seen, { type: 'navigate', route: 'map', now: 4 }).whistleRefill).toBeNull()
    const reloaded = appReducer(readyState([save]), { type: 'selectPlayer', id: save.id, now: 5 })
    expect(reloaded.whistleSeen).toBe(playKey(save))
    expect(reloaded.whistleRefill).toBeNull()
  })

  it('地図・ステージ一覧のほかの画面（図鑑など）からは受け付けない', () => {
    const base = appReducer(readyState([ready(COST)]), { type: 'selectPlayer', id: 'test', now: 1 })
    const zukan = appReducer(base, { type: 'navigate', route: 'zukan', now: 2 })
    const save = currentSave(zukan)
    if (save === null) throw new Error('プレイヤーがいない')
    const next = appReducer(zukan, {
      type: 'game',
      seq: save.eventSeq,
      bodies: [{ type: 'blowWhistle', areaId: 'forest', seed: 3 }],
      via: 'button',
      now: 3,
    })
    expect(next).toBe(zukan)
  })
})

describe('続きがあるときの呼び笛', () => {
  const body = { type: 'blowWhistle', areaId: 'forest', seed: 3 } as const
  const resume = { type: 'navigate', route: 'play', now: 4 } as const
  const blow = (save: Save) =>
    ({ type: 'game', seq: save.eventSeq, bodies: [body], via: 'button', now: 3 }) as const
  function stages(save: Save) {
    const map = appReducer(readyState([save]), { type: 'selectPlayer', id: save.id, now: 1 })
    return appReducer(map, { type: 'navigate', route: 'stages', areaId: 'forest', now: 2 })
  }
  it('同じエリアの新しい仲間は控え。出題を重複記録せず、同じ質問に戻る', () => {
    const asked = choose(enter(ready(COST), ctx, 2), ctx)
    expect(asked.events.some((e) => e.type === 'questionShown')).toBe(true)
    expect(whistleButtonView(asked, forest, ctx)?.block).toBeNull()
    expect(whistleConfirmView(asked, forest, ctx).reserveNew).toBe(true)
    const onStages = stages(asked)
    const blown = appReducer(onStages, blow(asked))
    const after = currentSave(blown)
    if (!after) throw Error('保存がない')
    const result = whistleResultView(after, blown.whistleSeen, ctx)
    if (!result) throw Error('結果がない')
    expect(result).toMatchObject({ inParty: false, runNote: 'reserve', isNew: true })
    expect(whistleResultLines(result)).toContainEqual({ kind: 'reserve', hi: false })
    expect(after.progress.party).toEqual(asked.progress.party)
    expect(after.progress.shards).toBe(0)
    expect(blown.playtestLog.players[asked.id]?.entries).toEqual(
      onStages.playtestLog.players[asked.id]?.entries,
    )
    expect(blown).toMatchObject({ route: 'stages', playedKey: playKey(after), transition: null })
    expect(stageAction(stageSelectView(after, forest, ctx), 0, after)).toBe('continue')
    const seen = appReducer(blown, { type: 'whistleSeen', key: playKey(after) })
    const resumed = appReducer(seen, resume)
    expect(resumed.route).toBe('play')
    expect(currentSave(resumed)?.run?.battle).toEqual(asked.run?.battle)
    expect(whistleResultView(after, resumed.whistleSeen, ctx)).toBeNull()
  })
  it('連れている子のレベルが上がっても、続きの表示と戦闘の表示で残りHPを保つ', () => {
    const base = ready(COST)
    const asked = choose(
      enter(
        {
          ...base,
          bestiary: { [FIRST_COMPANION]: { status: 'met', defeated: 1, favoriteKnown: false } },
          progress: {
            ...base.progress,
            companions: veteran((BALANCE.expTable[1] ?? 1) - 1).progress.companions,
          },
        },
        ctx,
        2,
      ),
      ctx,
    )
    const run = runOf(asked)
    const wounded = {
      ...asked,
      run: { ...run, members: run.members.map((m) => ({ ...m, hp: 1 })) },
    }
    expect(whistleConfirmView(wounded, forest, ctx).reserveNew).toBe(false)
    const after = currentSave(appReducer(stages(wounded), blow(wounded)))
    if (!after) throw Error('保存がない')
    const result = whistleResultView(after, null, ctx)
    if (!result) throw Error('結果がない')
    expect(whistleResultLines(result)).toContainEqual({ kind: 'hpKept', hi: false })
    const member = {
      id: FIRST_COMPANION,
      level: result.levelTo,
      hp: 1,
      maxHp: companionInfo(after, FIRST_COMPANION, ctx)?.maxHp,
    }
    expect(runMembers(after, ctx)[0]).toMatchObject(member)
    expect(battleView(after, ctx)?.members[0]).toMatchObject(member)
  })
  it('面のクリア後に続けて吹いても、まとめの経験値やミッションに笛の分を混ぜない', () => {
    const clear = toStageClear(enter(ready(COST * 2), ctx, 2), ctx)
    const summary = stageClearSummary(clear, ctx)
    if (!summary) throw Error('まとめがない')
    const first = appReducer(stages(clear), blow(clear))
    const once = currentSave(first)
    if (!once) throw Error('保存がない')
    const seen = appReducer(first, { type: 'whistleSeen', key: playKey(once) })
    const twice = appReducer(seen, blow(once))
    const after = currentSave(twice)
    if (!after) throw Error('保存がない')
    expect(after.eventSeq).toBe(clear.eventSeq + 2)
    expect(after.events.filter((e) => e.type === 'whistleBlown')).toHaveLength(1)
    expect(whistleResultView(after, twice.whistleSeen, ctx)?.key).toBe(playKey(after))
    expect(stageClearSummary(after, ctx)).toEqual(summary)
    expect(missionsAfterClear(after, ctx)).toEqual(missionsAfterClear(clear, ctx))
    expect(stageExpText(after, summary.exp)).toEqual(stageExpText(clear, summary.exp))
    expect(outcomeView(after, ctx)?.stageShards).toBe(outcomeView(clear, ctx)?.stageShards)
  })
  it.each([true, false])('ぬしの会話は見終えた場合だけ再表示しない（既読 %s）', (seen) => {
    const boss = act(toBossGate(ready(COST), ctx), { type: 'advance' }, ctx)
    const before = stages(boss)
    const state = seen ? appReducer(before, { type: 'storyPlayed', key: playKey(boss) }) : before
    const blown = appReducer(state, blow(boss))
    const after = currentSave(blown)
    if (!after) throw Error('保存がない')
    expect(after.eventSeq).toBe(boss.eventSeq + 1)
    const resumed = appReducer(blown, resume)
    expect(battleScene(after, playKey(after), resumed.storySeenKey, () => true)?.kind).toBe(
      seen ? undefined : 'boss',
    )
  })
  it('中断時は地図や戦闘からの直接操作と、別の操作に混ぜた笛を拒む', () => {
    const asked = choose(enter(ready(COST), ctx, 2), ctx)
    const play = appReducer(stages(asked), resume)
    const map = appReducer(play, { type: 'navigate', route: 'map', now: 5 })
    expect(appReducer(map, blow(asked))).toBe(map)
    expect(appReducer(play, blow(asked))).toBe(play)
    expect(appReducer(play, { ...blow(asked), bodies: [{ type: 'exit' }, body] })).toBe(play)
    expect(appReducer(play, { ...blow(asked), bodies: [body, { type: 'exit' }] })).toBe(play)
  })
})

describe('顔ぶれを選ぶ窓の並べ方と、仲間の一覧（D8）', () => {
  const pick = (id: string, level: number, recommended: boolean): PartyPick => ({
    id,
    name: id,
    art: { emoji: '?' },
    level,
    favorite: 'ikimono',
    skill: 'double',
    skillName: '2倍',
    evolved: false,
    tier: 1,
    picked: false,
    bond: 1,
    recommended,
    weak: false,
    watching: false,
  })

  it('おすすめは得意が合う子が先、その中は Lv の高い順。レベル順は Lv だけ', () => {
    const list = [pick('a', 3, false), pick('b', 1, true), pick('c', 5, false), pick('d', 4, true)]
    expect(sortPicks(list, 'recommend').map((p) => p.id)).toEqual(['d', 'b', 'c', 'a'])
    expect(sortPicks(list, 'level').map((p) => p.id)).toEqual(['c', 'd', 'a', 'b'])
  })

  it('仲間の一覧は、エリアの見出しごと。かけらの数と、次の★までの回数', () => {
    const save = ready(12)
    const view = companionsView(save, ctx)
    expect(view.shards).toBe(12)
    expect(view.groups[0]?.area.id).toBe('forest')
    expect(view.groups[0]?.cards[0]).toMatchObject({
      id: FIRST_COMPANION,
      attackRate: '1.00',
      bond: 1,
      nextBondIn: BALANCE.bond.star2Visits - 1,
    })
    // スキルの欄：何回 正解するたびに使えるか（仲よしで短くなった後の値）
    const first = view.groups[0]?.cards[0]
    expect(first?.skillEvery).toBe(
      first === undefined ? null : companionInfo(save, first.id, ctx)?.cooldown,
    )
    expect(first?.skillEvery).toBeGreaterThan(0)
  })
})

describe('大人向けの欄の確率（D3。実装レビューの必須）', () => {
  it('ぬしの確率・天井・めずらしい子の来やすさを BALANCE から出す', async () => {
    const { whistleOddsText } = await import('../screens/AdultPanel.tsx')
    const text = whistleOddsText(BALANCE)
    expect(text).toContain(`${BALANCE.whistle.bossChance * 100}%`)
    expect(text).toContain(`${BALANCE.whistle.pityLimit}回`)
    expect(text).toContain('半分')
    expect(text).not.toMatch(/ガチャ|くじ/)
  })
})

describe('ザコへの とどめの札の ほしのかけら（D2。実装レビューの再レビューの必須）', () => {
  /** 敵の HP を 1 にして正解し、とどめの「結果」の場面にする */
  function finishing(save: Save, monsterId?: string): Save {
    const asked = choose(save, ctx)
    const run = runOf(asked)
    const battle = battleOf(asked)
    const patched: Save = {
      ...asked,
      run: {
        ...run,
        battle: { ...battle, enemyHp: 1, monsterId: monsterId ?? battle.monsterId },
      },
    }
    return answerRight(patched, ctx)
  }

  it('とどめでまとめを飛ばすときも仲間ごとにレベルアップ前後の攻撃倍率が分かる', () => {
    const done = finishing(enter(veteran((BALANCE.expTable[1] ?? 0) - 1), ctx, 2))
    const preview = zakoWinPreview(done, ctx)
    expect(preview?.skipSummary).toBe(true)
    expect(preview?.gains[0]).toMatchObject({ levelTo: 2, attack: { was: '1.00', rate: '1.08' } })
  })

  it('ふつうのザコへの とどめで、この戦闘の正解の数だけ出る', () => {
    const done = finishing(enter(veteran(0), ctx, 2))
    expect(battleOf(done)).toMatchObject({ phase: 'result', enemyHp: 0 })
    expect(zakoWinPreview(done, ctx)?.shards).toBe(battleOf(done).shardsGained)
    expect(battleOf(done).shardsGained).toBeGreaterThan(0)
  })

  it('レアへの とどめでは、レアの分（＋10）も足して見込む', () => {
    // テスト用の森にはレアがないので、森のザコ1匹をレアにした文脈で見る
    const rare = 'mokomoko-forest'
    const rareCtx = createGameContext(
      {
        ...ctx.content,
        areas: ctx.content.areas.map((a) =>
          a.id === 'forest' ? { ...a, rareMonsterId: rare } : a,
        ),
      },
      BALANCE,
    )
    const done = finishing(enter(veteran(0), ctx, 2), rare)
    expect(zakoWinPreview(done, rareCtx)?.shards).toBe(
      battleOf(done).shardsGained + BALANCE.whistle.shardsRareWin,
    )
  })
})

describe('仲よしの段（いその指摘：何が強くなったか分からない）', () => {
  it('★2 は型の効き目を数字で見せ、届いたか・あと何回かを出す', () => {
    const kinokon = ctx.index.monsterById.get('kinokon-forest')
    if (kinokon === undefined) throw new Error('キノコンがいない')
    const { cooldown } = BALANCE.party.skills.double.tiers[0]
    const steps = bondSteps(kinokon, 1, 1, BALANCE.bond.star2Visits, ctx)
    expect(steps.map((s) => [s.star, s.reached, s.left])).toEqual([
      [1, true, null],
      [2, true, null],
      [3, false, BALANCE.bond.star3Visits - BALANCE.bond.star2Visits],
    ])
    expect(steps[1]?.effect).toEqual({ kind: 'cooldown', from: cooldown, to: cooldown - 1 })
    expect(steps[2]?.effect).toEqual({ kind: 'star3', percent: 10 })
  })
})
