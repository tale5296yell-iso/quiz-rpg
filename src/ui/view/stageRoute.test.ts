import { expect, it } from 'vitest'
import { loadContent } from '../../data/load.ts'
import { routeArt } from './routeArt.ts'
import { stageRoute } from './stageRoute.ts'

const { areas } = await loadContent()

it('全エリアに専用の地図と道しるべがあり、全体地図と同じ紋章を使う', () => {
  const maps = new Set<string>()
  const signs = new Set<string>()
  for (const area of areas) {
    const art = routeArt(area.id)
    if (!art) throw new Error(area.id)
    expect(art.map).toContain(`/${area.id}-route.webp`)
    expect(art.sign).toContain(`/${area.id}-sign.webp`)
    expect(art.boss).toContain(`/emblem-${area.id}.webp`)
    maps.add(art.map)
    signs.add(art.sign)
  }
  expect(maps.size).toBe(areas.length)
  expect(signs.size).toBe(areas.length)
})

it.each(areas)('$id の各面のタップ枠を離し、幅320pxでも王冠と案内を収める', (area) => {
  const route = stageRoute(area, false)
  if (!route) throw new Error(area.id)
  const width = 320
  const height = width * route.aspect
  expect(route.points).toHaveLength(area.stages.length)
  for (const [index, point] of route.points.entries()) {
    const x = (point.x * width) / 100
    const y = (point.y * height) / 100
    expect(Math.min(x, width - x)).toBeGreaterThanOrEqual(30)
    expect(Math.min(y, height - y)).toBeGreaterThanOrEqual(40)
    // 近い高さの足場は横に離す。折り返す道もあるので、直前以外の面とも照合する。
    // 幅320pxで王冠と「続き」を含めて縦80px。横並びなら左右の半幅各30pxと案内札分。
    for (const other of route.points.slice(0, index)) {
      const dx = Math.abs(x - (other.x * width) / 100)
      const dy = Math.abs(y - (other.y * height) / 100)
      expect(dy >= 80 || dx >= 160).toBe(true)
    }
  }
})

// 背景に描かれた目的地の範囲（左・右・上・下、単位は%）。上空や天井への逆戻りを防ぐ。
it.each([
  ['factory', 51, 61, 25, 31], // 時計塔の階段
  ['observatory', 68, 78, 34, 40], // 天文台の玄関
  ['library', 82, 91, 25, 30], // 上階の扉
  ['volcano', 74, 83, 21, 28], // 闘技場の門
  ['toyland', 29, 40, 20, 26], // 丘の工房
] as const)('%s のぬしが目的地にいる', (id, left, right, top, bottom) => {
  const area = areas.find((a) => a.id === id)
  if (!area) throw new Error(id)
  const boss = stageRoute(area, false)?.points.at(-1)
  if (!boss) throw new Error(id)
  expect(boss.x).toBeGreaterThanOrEqual(left)
  expect(boss.x).toBeLessThanOrEqual(right)
  expect(boss.y).toBeGreaterThanOrEqual(top)
  expect(boss.y).toBeLessThanOrEqual(bottom)
})

it('地図の読み込みに失敗した場合や面の数が変わった場合は一覧に戻す', () => {
  for (const area of areas) {
    expect(stageRoute(area, true)).toBeNull()
    expect(stageRoute({ ...area, stages: area.stages.slice(1) }, false)).toBeNull()
  }
})
