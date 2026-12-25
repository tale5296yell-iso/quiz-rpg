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

it('幅320pxの地図で各面のタップ枠を離し、王冠も絵の中に収める', () => {
  const width = 320
  const height = (width * 12) / 5
  const points = stageRoute(area, false) ?? []
  let previous = height
  for (const point of points) {
    const x = (point.x * width) / 100
    const y = (point.y * height) / 100
    expect(Math.min(x, width - x)).toBeGreaterThanOrEqual(30)
    expect(Math.min(y, height - y)).toBeGreaterThanOrEqual(40)
    expect(previous - y).toBeGreaterThanOrEqual(60)
    previous = y
  }
})

it('地図の読み込みに失敗した場合や面の数が変わった場合はカード一覧に戻す', () => {
  expect(stageRoute(area, true)).toBeNull()
  expect(stageRoute({ ...area, stages: area.stages.slice(1) }, false)).toBeNull()
})
