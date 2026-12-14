// もらった地図をつなげる演出の、紙の破れ目と道の光（M22）。本番の地図の絵で確かめる

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readRawContent } from '../scripts/lib/fs-content.ts'
import { parseContent } from '../src/data/parseContent.ts'
import { BALANCE } from '../src/game/balance.ts'
import { JOIN_MS, joinView } from '../src/story/mapJoin.ts'
import { mapLayout, mapSpots, worldMap } from '../src/ui/view/mapView.ts'
import { veteran } from './fixtures/play.ts'

const { content } = parseContent(readRawContent(resolve('src/data')).raw, { balance: BALANCE })
const map = content === null ? null : worldMap(content.art)
const layout = content === null || map === null ? null : mapLayout(content.art, map.backdrop)

describe('もらった地図をつなげる', () => {
  if (content === null || map === null || layout === null) throw new Error('地図の絵がない')
  const spots = mapSpots(content.areas, content.art, veteran(), {})
  const view = (areaId: string) => joinView(map.backdrop, layout, spots, areaId)

  it('どの紙にも目印が1つだけ入り、となりの紙と破れ目がかみ合う', () => {
    for (const [i, spot] of spots.entries()) {
      const v = view(spot.id)
      if (i === 0) {
        // はじまりの森の紙は、最後までもらえない
        expect(v).toBeNull()
        continue
      }
      if (v === null) throw new Error(spot.id)
      const inside = spots.filter((s) => {
        const y = s.pos?.[1] ?? -1
        return y > v.piece.top && y < v.piece.bottom
      })
      expect(inside.map((s) => s.id)).toEqual([spot.id])
      expect(v.owned).toHaveLength(i - 1)
      const last = v.owned.at(-1)
      if (last !== undefined) {
        expect(last.top).toBeCloseTo(v.piece.bottom, 6)
        // となりの紙と同じギザギザで、すき間も重なりもなくかみ合う
        expect(last.outline.slice(0, v.piece.seam.length)).toEqual(v.piece.seam)
      }
    }
  })

  it('道の光は、前の土地から破れ目をまたいで、もらった土地まで灯る', () => {
    for (const spot of spots.slice(1)) {
      const v = view(spot.id)
      if (v === null) throw new Error(spot.id)
      expect(v.lights.length, spot.id).toBeGreaterThan(3)
      expect(v.lights[0]?.[1], spot.id).toBeGreaterThan(v.piece.bottom)
      expect(v.lights.at(-1)?.[1], spot.id).toBeLessThan(v.piece.bottom)
    }
  })

  it('story.css の時間が JOIN_MS とそろっている', () => {
    const css = readFileSync(resolve('src/story/story.css'), 'utf8')
    const s = (ms: number) => `${ms / 1000}s`
    expect(css).toContain(`--cloud-wait: ${s(JOIN_MS.touch)}`)
    expect(css).toContain(`${s(JOIN_MS.rise)} both`)
    expect(css).toContain(`${s(JOIN_MS.dock)} both`)
    expect(css).toContain(`mj-snap 0.32s ease-out ${s(JOIN_MS.touch)}`)
    expect(css).toContain(`mj-flash 1s ease-out ${s(JOIN_MS.touch)}`)
    expect(css).toContain(`mj-out 0.7s ease-in ${s(JOIN_MS.melt)} forwards`)
    expect(JOIN_MS.end).toBe(JOIN_MS.melt + 700)
  })
})
