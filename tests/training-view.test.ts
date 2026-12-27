// 修行の見せ方（M21 の D4・D5、完了条件 5・11）と、画面の状態の流れ。本番のコンテンツで確かめる（修行の子がいるため）

import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import type { Save } from '../src/data/saveSchema.ts'
import type { Area } from '../src/data/schema.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext } from '../src/game/context.ts'
import type { ActionBody } from '../src/game/run.ts'
import { markTipSeen } from '../src/game/save.ts'
import { DEFAULT_DEVICE } from '../src/ui/device/deviceSettings.ts'
import { emptyLog } from '../src/ui/playtest/log.ts'
import { appReducer, initialState } from '../src/ui/state/appReducer.ts'
import { type AppAction, type AppState, currentSave } from '../src/ui/state/appState.ts'
import { screenOf } from '../src/ui/state/screen.ts'
import { UI_TIP } from '../src/ui/view/battleView.ts'
import { outcomeView } from '../src/ui/view/outcomeView.ts'
import {
  missionsNow,
  partyPickView,
  stageAction,
  stageSelectView,
} from '../src/ui/view/stageView.ts'
import {
  hasTrainingMark,
  pendingTrainingOpen,
  showsFeatherFirst,
  trainingCardView,
  trainingZukan,
} from '../src/ui/view/trainingView.ts'
import {
  act,
  enter,
  FIRST_COMPANION,
  fightUntilEnd,
  toStageClear,
  veteran,
} from './fixtures/play.ts'

const ctx = (() => {
  const parsed = parseContent(readRawContent(resolve('src/data')).raw, { balance: BALANCE })
  if (parsed.content === null) throw new Error('本番のコンテンツが読めません')
  return createGameContext(parsed.content, BALANCE)
})()
const areaOf = (id: string): Area => {
  const a = ctx.index.areaById.get(id)
  if (a === undefined) throw new Error(`${id} がない`)
  return a
}
const forest = areaOf('forest')
const cave = areaOf('cave')
const PARTY = [FIRST_COMPANION, 'mokomoko-forest', 'piyokoro-forest']

function player(feathers: number, clearedAreaIds: string[] = ['forest']): Save {
  const base = veteran(300, PARTY)
  return { ...base, progress: { ...base.progress, clearedAreaIds, feathers } }
}
const train = (save: Save) =>
  act(save, { type: 'startTraining', areaId: 'forest', seed: 1, party: PARTY }, ctx)
const cardOf = (save: Save, area = forest) => trainingCardView(save, area, ctx)?.state ?? null

it('ステージ一覧のヒントではニジビレの弱点も含めて空の神殿の3つのテーマを伝える', () => {
  const view = stageSelectView(player(0), areaOf('skytemple'), ctx)
  expect(view.theme).toEqual(['geijutsu', 'ikimono', 'sports'])
  expect(view.themeHint).toContain('{生|い}き{物|もの}')
})

describe('ステージ一覧の修行ボタン', () => {
  it('ぬしに勝ったエリアだけに出し、はねがなければ始められない', () => {
    expect(cardOf(player(0, []))).toBeNull()
    expect(cardOf(player(1, []))).toBeNull()
    expect(cardOf(player(1), cave)).toBeNull()
    expect(cardOf(player(0))).toBe('feathers')
    expect(cardOf(player(1))).toBe('ready')
    const { trainingMonsterIds: _, ...bare } = forest
    expect(cardOf(player(1), bare)).toBeNull()
  })

  it('修行の続き：このエリアの修行は続きから、ステージは入れない。ほかのエリアは どちらも入れない', () => {
    const save = train(player(1))
    expect(trainingCardView(save, forest, ctx)).toMatchObject({ state: 'continue', feathers: 0 })
    const view = stageSelectView(save, forest, ctx)
    expect(view).toMatchObject({ runTraining: true, runStageIndex: null, blocked: false })
    for (const s of view.stages) expect(stageAction(view, s.index, save)).toBe('none')
    expect(
      cardOf({ ...save, progress: { ...save.progress, clearedAreaIds: ['forest', 'cave'] } }, cave),
    ).toBe('run')
    expect(stageSelectView(save, cave, ctx).blocked).toBe(true)
  })

  it('ステージの続き：修行は入れない（このエリアでも、ほかのエリアでも）', () => {
    const save = enter(player(3, ['forest', 'cave']), ctx)
    expect(cardOf(save)).toBe('run')
    expect(cardOf(save, cave)).toBe('run')
    expect(stageSelectView(save, forest, ctx).runTraining).toBe(false)
  })

  it('修行には、ぬしも連れていける。顔ぶれが空なら始められない', () => {
    const base = player(1)
    const save: Save = {
      ...base,
      progress: {
        ...base.progress,
        companions: [...base.progress.companions, { id: forest.bossId, exp: 300, visits: 1 }],
      },
    }
    const pick = partyPickView(save, forest, null, [forest.bossId], ctx)
    expect(pick.party).toEqual([forest.bossId])
    expect(pick.list.some((m) => m.watching)).toBe(false)
    expect(partyPickView(save, forest, null, [], ctx).canStart).toBe(false)
  })
})

describe('案内と印（D4。それぞれ1回だけ）', () => {
  it('はねの使い道は、ぬしに勝つ前の2回目のステージクリアで', () => {
    const first = toStageClear(enter(veteran(300, PARTY), ctx), ctx)
    expect(showsFeatherFirst(first, forest, ctx)).toBe(false)
    const second = markTipSeen(first, UI_TIP.stageClear)
    expect(showsFeatherFirst(second, forest, ctx)).toBe(true)
    expect(showsFeatherFirst(markTipSeen(second, UI_TIP.featherFirst), forest, ctx)).toBe(false)
    const beaten = { ...second, progress: { ...second.progress, clearedAreaIds: ['forest'] } }
    expect(showsFeatherFirst(beaten, forest, ctx)).toBe(false)
  })

  it('地図の案内は、ぬしに勝っていて はねがあるとき。いちばん後に勝ったエリアの名前で', () => {
    expect(pendingTrainingOpen(player(1, []), ctx)).toBeNull()
    expect(pendingTrainingOpen(player(0), ctx)).toBeNull()
    expect(pendingTrainingOpen(player(1, ['forest', 'cave']), ctx)?.id).toBe('cave')
    expect(pendingTrainingOpen(markTipSeen(player(1), UI_TIP.trainingOpen), ctx)).toBeNull()
  })

  it('地図の印は、いま修行できる入り口だけ', () => {
    expect(hasTrainingMark(player(1), 'forest', ctx)).toBe(true)
    expect(hasTrainingMark(player(1), 'cave', ctx)).toBe(false)
    expect(hasTrainingMark(player(0), 'forest', ctx)).toBe(false)
  })
})

describe('修行の中の見え方', () => {
  it('番号はなく、王冠の札を出さない。ステージクリアでは はねの数が出る', () => {
    const won = fightUntilEnd(act(train(player(2)), { type: 'advance' }, ctx), ctx, true)
    expect(outcomeView(won, ctx)).toMatchObject({ stageIndex: null, feathers: 0 })
    expect(missionsNow(won, ctx)).toBeNull()
    const clear = toStageClear(enter(player(0, []), ctx), ctx)
    expect(outcomeView(clear, ctx)).toMatchObject({ stageIndex: 0, feathers: 1 })
  })

  it('図鑑の金の ひなは、会ってから。エリアをまたいで同じ姿に数える', () => {
    expect(trainingZukan(player(1), ctx)).toBeNull()
    const save: Save = {
      ...player(1),
      bestiary: {
        'training1-forest': { status: 'met', defeated: 2, favoriteKnown: false },
        'training1-cave': { status: 'weaknessKnown', defeated: 1, favoriteKnown: false },
      },
    }
    const entries = trainingZukan(save, ctx)
    expect(entries?.map((e) => [e.state, e.defeated])).toEqual([
      ['weaknessKnown', 3],
      ['unseen', 0],
      ['unseen', 0],
    ])
    expect(entries?.[0]?.description).not.toBeNull()
  })
})

describe('画面の状態の流れ（D2・D5）', () => {
  let clock = 1
  const send = (state: AppState, action: AppAction) => appReducer(state, action)
  const saveOf = (s: AppState): Save => {
    const save = currentSave(s)
    if (save === null) throw new Error('プレイヤーがいません')
    return save
  }
  const game = (s: AppState, bodies: readonly ActionBody[]) => {
    clock += 1
    return send(s, { type: 'game', seq: saveOf(s).eventSeq, bodies, via: 'button', now: clock })
  }
  /** 森のステージ一覧を開いた状態 */
  function atStages(save: Save): AppState {
    const start = initialState(DEFAULT_DEVICE, emptyLog())
    const loaded = send(start, { type: 'contentLoaded', content: ctx.content, balance: BALANCE })
    const saves = send(loaded, {
      type: 'savesLoaded',
      players: [save],
      storage: 'ready',
      skippedIds: [],
      droppedRunIds: [],
    })
    const picked = send(saves, { type: 'selectPlayer', id: save.id, now: clock })
    return send(picked, { type: 'navigate', route: 'stages', areaId: 'forest', now: clock })
  }
  const startBody: ActionBody = { type: 'startTraining', areaId: 'forest', seed: 1, party: PARTY }

  it('一覧から修行へ → クリア → ［もういちど 修行］ → ［ステージ 一覧へ］', () => {
    let s = game(atStages(player(2)), [startBody])
    expect(s.route).toBe('play')
    expect(saveOf(s).progress.feathers).toBe(1)
    const toClear = (state: AppState): AppState =>
      send(state, {
        type: 'debug',
        apply: (save) => {
          let now = save
          for (let i = 0; i < 3; i++) {
            if (now.run?.battle === null) now = act(now, { type: 'advance' }, ctx)
            now = fightUntilEnd(now, ctx, true)
            if (i < 2) now = act(now, { type: 'next' }, ctx)
          }
          return now
        },
      })
    s = toClear(s)
    expect(screenOf(s, false)).toBe('stageClear')
    // 次へ・次のステージへは、何も起きない（行き止まりにならない）
    expect(game(s, [{ type: 'next' }])).toBe(s)
    expect(game(s, [{ type: 'nextStage' }])).toBe(s)
    s = game(s, [{ type: 'exit' }, startBody])
    expect(s.route).toBe('play')
    expect(saveOf(s)).toMatchObject({ progress: { feathers: 0 }, run: { defeatedCount: 0 } })
    s = game(toClear(s), [{ type: 'exit' }])
    expect([s.route, s.stageAreaId]).toEqual(['stages', 'forest'])
  })

  it('地図の案内を閉じると、もう出ない', () => {
    const s = send(atStages(player(1)), { type: 'trainingOpenSeen', now: clock })
    expect(pendingTrainingOpen(saveOf(s), ctx)).toBeNull()
    expect(send(s, { type: 'trainingOpenSeen', now: clock })).toBe(s)
  })
})
