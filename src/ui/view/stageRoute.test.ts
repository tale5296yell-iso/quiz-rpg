import { expect, it } from 'vitest'
import { loadContent } from '../../data/load.ts'
import { stageRoute } from './stageRoute.ts'

const { areas } = await loadContent()
const area = areas.find((a) => a.id === 'darkforest')
if (area === undefined) throw new Error('闇の森がありません')

it('闇の森だけ、入口からぬしまで各面に絵の中の地点が1つずつある', () => {
  expect(areas.filter((a) => stageRoute(a, false) !== null)).toEqual([area])
  const points = stageRoute(area, false) ?? []
  expect(points).toHaveLength(area.stages.length)
  let previous = 100
  for (const { x, y } of points) {
    expect(x).toBeGreaterThan(0)
    expect(x).toBeLessThan(100)
    expect(y).toBeGreaterThan(0)
    expect(y).toBeLessThan(previous)
    previous = y
  }
})

it('地図の読み込みに失敗した場合や面の数が変わった場合はカード一覧に戻す', () => {
  expect(stageRoute(area, true)).toBeNull()
  expect(stageRoute({ ...area, stages: area.stages.slice(1) }, false)).toBeNull()
})
