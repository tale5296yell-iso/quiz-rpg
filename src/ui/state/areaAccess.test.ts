import { expect, it } from 'vitest'
import { readyState } from '../../../tests/fixtures/appState.ts'
import {
  act,
  answerRight,
  answerWrong,
  choose,
  enter,
  startAction,
  veteran,
} from '../../../tests/fixtures/play.ts'
import { loadContent } from '../../data/load.ts'
import type { Save } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { type ActionBody, canExit } from '../../game/run.ts'
import { areaSheet, mapSpots, openedByClear, pendingAreaOpen } from '../view/mapView.ts'
import { stageAction, stageSelectView } from '../view/stageView.ts'
import { endingScene } from '../view/storyView.ts'
import { pendingTrainingOpen } from '../view/trainingView.ts'
import { appReducer } from './appReducer.ts'
import { type AppState, currentSave } from './appState.ts'
import { pausedAreaIds } from './areaAccess.ts'

const content = await loadContent()
const { areas, art } = content
const ctx = createGameContext(content, BALANCE)
const host = 'shitteru-quest.kondate-home.workers.dev'
const paused = pausedAreaIds(areas, `https://${host}`)
const all = areas.map((a) => a.id)
const firstEight = all.slice(0, 8)
const vet = veteran(1000)
const save = {
  ...vet,
  progress: { ...vet.progress, clearedAreaIds: all, feathers: 2, lastAreaId: 'castle' },
}
const now = 1234
function loaded(player: Save, pause: readonly string[] = paused) {
  const state = appReducer(readyState([player]), {
    type: 'contentLoaded',
    content,
    balance: BALANCE,
    paused: pause,
  })
  return appReducer(state, { type: 'selectPlayer', id: player.id, now })
}
const stages = (state: AppState, areaId: string) =>
  appReducer(state, { type: 'navigate', route: 'stages', areaId, now })
const game = (state: AppState, ...bodies: ActionBody[]) =>
  appReducer(state, {
    type: 'game',
    seq: currentSave(state)?.eventSeq ?? 0,
    bodies,
    via: 'button',
    now,
  })
it('本番だけ図書館から魔王の城まで休止。通常と開発の仮公開先は全域を維持', () => {
  expect(paused).toEqual([
    'library',
    'volcano',
    'seatemple',
    'toyland',
    'skytemple',
    'ice',
    'darkforest',
    'castle',
  ])
  for (const prefix of ['pr-202-', 'pr-202-dev-', 'pr-205-']) {
    const open = pausedAreaIds(areas, `https://${prefix}${host}`)
    expect(open).toEqual([])
    expect(mapSpots(areas, art, save, {}, open).filter((s) => s.playable)).toHaveLength(16)
  }
})
it('天文台クリア後は図書館だけ準備中。既に全クリアしていても未公開の道を開かない', () => {
  for (const ids of [firstEight, all]) {
    const player = { ...save, progress: { ...save.progress, clearedAreaIds: ids } }
    const spots = mapSpots(areas, art, player, {}, paused)
    expect(spots.filter((s) => s.playable).map((s) => s.id)).toEqual(firstEight)
    expect(spots.filter((s) => s.marks.soon).map((s) => s.id)).toEqual(['library'])
    expect(spots.filter((s) => s.marks.here).map((s) => s.id)).toEqual(['observatory'])
    expect(spots.filter((s) => s.marks.flag).map((s) => s.id)).toEqual(firstEight)
    expect(spots.filter((s) => s.marks.locked)).toHaveLength(7)
    expect(spots.filter((s) => areaSheet(s) === null)).toHaveLength(8)
    expect(openedByClear(spots, 'observatory', player)).toBeNull()
    expect(pendingAreaOpen(spots, player)?.id).not.toBe('library')
    expect(pendingTrainingOpen(player, ctx, paused)?.id).toBe('observatory')
    expect(endingScene(player, () => true, paused)).toBeNull()
  }
})
it('本番では一覧・直接開始・修行・笛を止め、切替拒否時には前の冒険を保つ', () => {
  const state = loaded(save)
  const prev = loaded(enter(save, ctx, 1, 'observatory'))
  const early = stages(prev, 'forest')
  for (const id of paused) {
    expect(stages(state, id)).toBe(state)
    expect(game(state, startAction(save, 1, id))).toBe(state)
    expect(game(early, { type: 'exit' }, startAction(save, 1, id))).toBe(early)
    const allowed = stages(state, 'observatory')
    expect(
      game(allowed, { type: 'startTraining', areaId: id, seed: 2, party: save.progress.party }),
    ).toBe(allowed)
    expect(game(allowed, { type: 'blowWhistle', areaId: id, seed: 2 })).toBe(allowed)
  }
  expect(currentSave(game(state, startAction(save, 1, 'observatory')))?.run?.areaId).toBe(
    'observatory',
  )
})
it.each(['observatory', 'castle'])(
  '別のエリア（%s）の続きがあっても、開いた森の一覧から森の笛だけを吹ける',
  (id) => {
    const player = enter(
      {
        ...save,
        progress: {
          ...save.progress,
          whistle: { given: true, pity: {} },
          shards: BALANCE.whistle.cost,
        },
        bestiary: {
          ...save.bestiary,
          'mokomoko-forest': { status: 'met', defeated: 1, favoriteKnown: false },
        },
      },
      ctx,
      1,
      id,
    )
    const early = stages(loaded(player), 'forest')
    const body = { type: 'blowWhistle', areaId: 'forest', seed: 3 } as const
    const elsewhere = stages(early, 'observatory')
    expect(game(elsewhere, body)).toBe(elsewhere)
    const blown = game(early, body)
    expect(blown).toMatchObject({ route: 'stages', stageAreaId: 'forest' })
    const after = currentSave(blown)
    expect(after?.events).toContainEqual(
      expect.objectContaining({ type: 'whistleBlown', areaId: 'forest' }),
    )
    expect(after?.run?.areaId).toBe(id)
    expect(after?.run?.battle).toEqual(player.run?.battle)
    expect(appReducer(blown, { type: 'navigate', route: 'play', now }).route).toBe(
      paused.includes(id) ? 'stages' : 'play',
    )
  },
)

it('途中の戦闘・修行は再開を止め、休止解除でそのまま再開。確認後の前半への切替は可能', () => {
  const training = act(
    save,
    { type: 'startTraining', areaId: 'library', party: save.progress.party, seed: 1 },
    ctx,
  )
  const forest = areas[0]
  if (!forest) throw Error('forest')
  for (const player of [enter(save, ctx, 1, 'castle'), training]) {
    const state = loaded(player)
    const resume = { type: 'navigate', route: 'play', now } as const
    expect(appReducer(state, resume)).toBe(state)
    expect(currentSave(state)).toBe(player)
    expect(appReducer(loaded(player, []), resume).route).toBe('play')
    expect(mapSpots(areas, art, player, {}, paused).find((s) => s.marks.here)?.id).toBe(
      'observatory',
    )
    expect(stageAction(stageSelectView(player, forest, ctx, paused), 0, player)).toBe('switch')
    const early = stages(state, 'forest')
    expect(currentSave(game(early, { type: 'exit' }, startAction(player)))?.run?.areaId).toBe(
      'forest',
    )
  }
})

it.each([true, false])(
  '図書館の決着直後から前半へ切替。確定時だけ勝敗を一度反映する（正解 %s）',
  (correct) => {
    let pending = enter(save, ctx, 1, 'library')
    for (let i = 0; i < 100; i++) {
      pending = (correct ? answerRight : answerWrong)(choose(pending, ctx), ctx)
      if (!canExit(pending)) break
      pending = act(pending, { type: 'next' }, ctx)
    }
    expect(canExit(pending)).toBe(false)
    const expected = act(pending, { type: 'next' }, ctx)
    expect(expected.run?.battle?.phase).toBe(correct ? 'won' : 'lost')
    const state = stages(loaded(pending), 'forest')
    for (const area of areas.slice(0, 8)) {
      const view = stageSelectView(pending, area, ctx, paused)
      expect(stageAction(view, 0, pending)).toBe('switch')
    }
    expect(currentSave(appReducer(state, { type: 'navigate', route: 'map', now }))).toBe(pending)
    expect(game(state, { type: 'exit' }, startAction(pending, 1, 'forest', 999))).toBe(state)
    const sent = {
      type: 'game',
      seq: pending.eventSeq,
      bodies: [{ type: 'exit' }, startAction(pending)],
      via: 'button',
      now,
    } as const
    const moved = appReducer(state, sent)
    const after = currentSave(moved)
    expect(after?.run?.areaId).toBe('forest')
    expect(after?.progress.lossStreaks.library).toEqual(expected.progress.lossStreaks.library)
    expect(after?.progress.companions).toEqual(expected.progress.companions)
    expect(after?.bestiary).toMatchObject(expected.bestiary)
    expect(appReducer(moved, sent)).toBe(moved)
  },
)
