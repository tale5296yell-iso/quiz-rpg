import { describe, expect, it } from 'vitest'
import {
  act,
  answerRight,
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
    const from = answerRight(choose(current, ctx), ctx)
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
    onRoad.push(arts.map((a) => a.name))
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
