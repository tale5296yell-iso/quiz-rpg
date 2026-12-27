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
  // ふりがな付きの「続き」の札と、上の面の王冠にも余白を確保する。
  let prev = null
  expect(route.points).toHaveLength(area.stages.length)
  for (const point of route.points) {
    const x = (point.x * width) / 100
    const y = (point.y * height) / 100
    expect(Math.min(x, width - x)).toBeGreaterThanOrEqual(30)
    expect(Math.min(y, height - y)).toBeGreaterThanOrEqual(40)
    if (prev !== null) expect(prev - y).toBeGreaterThanOrEqual(86)
    prev = y
  }
})

it('地図の読み込みに失敗した場合や面の数が変わった場合は一覧に戻す', () => {
  for (const area of areas) {
    expect(stageRoute(area, true)).toBeNull()
    expect(stageRoute({ ...area, stages: area.stages.slice(1) }, false)).toBeNull()
  }
})
