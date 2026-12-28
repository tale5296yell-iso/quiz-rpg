import { describe, expect, it } from 'vitest'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter,
  runOf,
  toBossGate,
  veteran,
} from '../../../tests/fixtures/play.ts'
import { toPlainText } from '../../data/furigana.ts'
import { loadContent } from '../../data/load.ts'
import type { Save } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { playKey } from '../state/appState.ts'
import { zakoWinPreview } from './outcomeView.ts'
import { rewardArts } from './rewardArts.ts'

const ctx = createGameContext(await loadContent(), BALANCE)
const shards = 'yotsuban-forest'
const up = 'shinjun-cave'
const nest = 'hanadori-fruit'
const star = 'nagarerisu-observatory'
const spare = 'kinokon-forest'

function finish(entered: Save) {
  let current = entered
  const onRoad: string[][] = []
  for (let i = 0; i < 150; i++) {
    const asked = choose(current, ctx)
    const from = answerRight(asked, ctx)
    if (zakoWinPreview(from, ctx)?.skipSummary) {
      const shown = rewardArts(from, { from: asked, key: playKey(from) }, ctx)
      onRoad.push(shown.map((a) => a.name))
      expect(rewardArts(from, null, ctx)).toEqual([])
    }
    current = act(from, { type: 'next' }, ctx)
    if (battleOf(current).phase !== 'won') continue
    const tx = { from, key: playKey(current) }
    const arts = rewardArts(current, tx, ctx)
    if (
      current.events.some(
        (e) =>
          e.type === 'trainingCleared' || e.type === 'areaCleared' || e.type === 'stageCleared',
      )
    ) {
      for (const art of arts) expect(toPlainText(art.label)).toBe(art.name)
      return { save: current, tx, onRoad, names: arts.map((a) => a.name) }
    }

    current = act(act(current, { type: 'next' }, ctx), { type: 'advance' }, ctx)
  }
  throw new Error('決着しません')
}

function withBench(ids: string[], exp = 10000) {
  const save = veteran(exp, [...ids, spare])
  return { ...save, progress: { ...save.progress, party: ids } }
}

describe('報酬の常時技', () => {
  it('実際に増えた報酬を仲間の順に祝い、再開や別の遷移では再生しない', () => {
    const { save, tx, names } = finish(enter(withBench([shards, nest, star]), ctx))
    expect(names).toEqual(['かけら集め', '巣立ち', '流れ星'])
    expect(rewardArts(save, null, ctx)).toEqual([])
    expect(rewardArts(save, { ...tx, key: '別の報酬' }, ctx)).toEqual([])
    expect(rewardArts({ ...save, run: { ...runOf(save), legacySkills: true } }, tx, ctx)).toEqual(
      [],
    )
  })
  it('控えがいないときは流れ星を出さず、同じ技を重ねて表示しない', () => {
    expect(finish(enter(veteran(10000, [star, up, 'kingyon-festival']), ctx)).names).toEqual([
      '経験アップ',
    ])
    expect(finish(enter(veteran(10000, [shards, 'kirariza-ruins']), ctx)).names).toEqual([
      'かけら集め',
    ])
  })
  it('経験アップの効果が巣立ち・流れ星の倍率を上回る場合、上乗せ分のない技を除外する', () => {
    const save = withBench([up, nest, star])
    const companions = save.progress.companions.map((c) =>
      c.id === up ? { ...c, visits: 100 } : { ...c, exp: 0 },
    )
    expect(
      finish(enter({ ...save, progress: { ...save.progress, companions } }, ctx)).names,
    ).toEqual(['経験アップ'])
  })
  it('倍率が上がっても、切り捨てで獲得値が変わらなければ表示しない', () => {
    const { names, onRoad } = finish(enter(withBench([up, star], 1000), ctx))
    expect(onRoad).toEqual([['経験アップ'], ['経験アップ']])
    expect(names).toEqual([])
  })
  it('ぬし戦のごほうびの対象も含む', () => {
    const gate = toBossGate(withBench([up, star, shards]), ctx)
    expect(finish(act(gate, { type: 'advance' }, ctx)).names).toEqual([
      '経験アップ',
      '流れ星',
      'かけら集め',
    ])
  })
  it('修行でも経験値は上乗せされるが、かけら集めは発動しない', () => {
    const party = [shards, nest, star]
    const player = withBench(party)
    const trained = act(
      { ...player, progress: { ...player.progress, clearedAreaIds: ['forest'], feathers: 1 } },
      { type: 'startTraining', areaId: 'forest', party, seed: 1 },
      ctx,
    )
    expect(finish(act(trained, { type: 'advance' }, ctx)).names).toEqual(['巣立ち', '流れ星'])
  })
})

it('ぬしに負けたときも、与えたダメージによる経験値が増えた場合だけ出す', () => {
  const gate = toBossGate(withBench([up, nest, star]), ctx)
  const initial = act(gate, { type: 'advance' }, ctx)
  for (const damageDealt of [0, 50]) {
    const run = runOf(initial)
    const weak = {
      ...initial,
      run: {
        ...run,
        members: run.members.map((m) => ({ ...m, hp: 1 })),
        battle: { ...battleOf(initial), damageDealt },
      },
    }
    let current: Save = weak
    for (let i = 0; i < 40; i++) {
      const from = answerWrong(choose(current, ctx), ctx)
      current = act(from, { type: 'next' }, ctx)
      if (battleOf(current).phase !== 'lost') continue
      const names = rewardArts(current, { from, key: playKey(current) }, ctx).map((a) => a.name)
      if (damageDealt) expect(names).toContain('経験アップ')
      else expect(names).toEqual([])
      break
    }
    expect(battleOf(current).phase).toBe('lost')
  }
})
