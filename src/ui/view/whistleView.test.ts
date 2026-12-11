// 呼び笛の画面の判断（M20 の D3・D7・D8・D9）と、appReducer の笛の受け付け。

import { describe, expect, it } from 'vitest'
import { readyState } from '../../../tests/fixtures/appState.ts'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { act, enter, FIRST_COMPANION, toStageClear, veteran } from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import { appReducer } from '../state/appReducer.ts'
import { type AppState, currentSave, playKey } from '../state/appState.ts'
import { companionsView } from './companionsView.ts'
import { type PartyPick, sortPicks } from './stageView.ts'
import {
  firstWhistlePrompt,
  stageClearWhistleHint,
  whistleButtonView,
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
    expect(result).toMatchObject({ isNew: true, first: false, kind: 'zako' })
    expect(whistleResultView(blown, playKey(blown), ctx)).toBeNull()
    expect(whistleResultView(ready(COST), null, ctx)).toBeNull()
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

describe('顔ぶれを選ぶ窓の並べ方と、仲間の一覧（D8）', () => {
  const pick = (id: string, level: number, recommended: boolean): PartyPick => ({
    id,
    name: id,
    art: { emoji: '?' },
    level,
    favorite: 'ikimono',
    skill: 'double',
    picked: false,
    bond: 1,
    recommended,
    weak: false,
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
      bond: 1,
      nextBondIn: BALANCE.bond.star2Visits - 1,
    })
  })
})
