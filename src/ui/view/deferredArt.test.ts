import { describe, expect, it } from 'vitest'
import areasJson from '../../data/areas.json'
import artJson from '../../data/art.json'
import monstersJson from '../../data/monsters.json'
import type { Area, ArtCatalog, Monster } from '../../data/schema.ts'
import { AreasFileSchema, ArtCatalogSchema, MonstersFileSchema } from '../../data/schema.ts'
import {
  deferredMonsterFiles,
  deferredMonsterImages,
  deferredMonsterUrls,
  stillFileOf,
} from './deferredArt.ts'

const areas = AreasFileSchema.parse(areasJson)
const monsters = MonstersFileSchema.parse(monstersJson)
const catalog = ArtCatalogSchema.parse(artJson)
const byId = new Map(monsters.map((m) => [m.id, m]))

// 関数を使わずに、本番のデータから「残す絵」を並べる（同じ関数で確かめると、決まりが間違っていても通る。案B の 4.6）
const first = [...areasJson].sort((a, b) => a.order - b.order)[0]
const imageOfId = (id: string) => monstersJson.find((m) => m.id === id)?.art.image
const keptByHand = new Set(
  [
    ...(first?.stages.flatMap((s) => s.monsterIds) ?? []),
    first?.bossId,
    first?.rareMonsterId,
    first?.tutorialMonsterId,
    ...areasJson.flatMap((a) => a.trainingMonsterIds),
  ]
    .filter((id): id is string => id !== undefined)
    .map(imageOfId)
    .filter((image): image is string => image !== undefined),
)

describe('deferredMonsterImages（本番のデータ）', () => {
  const images = deferredMonsterImages(areas, byId)

  it('森の子・修行の子の絵は外さない', () => {
    for (const image of keptByHand) expect(images).not.toContain(image)
    expect(keptByHand.size).toBeGreaterThan(0)
  })

  it('森より後のエリアのザコ・ぬし・レアの絵は外す', () => {
    for (const area of areasJson.filter((a) => a.id !== first?.id)) {
      const ids = [
        ...area.stages.flatMap((s) => s.monsterIds),
        area.bossId,
        ...(area.rareMonsterId === undefined ? [] : [area.rareMonsterId]),
      ]
      for (const id of ids) {
        const image = imageOfId(id)
        if (image !== undefined && !keptByHand.has(image)) expect(images).toContain(image)
      }
    }
  })

  it('M28 の前の版で 77組・ファイル159個（エリアを足したら数を直す）', () => {
    expect(images).toHaveLength(77)
    expect(deferredMonsterFiles(images, catalog)).toHaveLength(159)
  })

  it('ファイルは art.json にある差分だけ（無い -blink を作らない）', () => {
    for (const file of deferredMonsterFiles(images, catalog)) {
      const match = /^monsters\/(.+?)(-blink|-noarms|-defeated)?$/u.exec(file)
      const image = match?.[1] ?? ''
      const set = catalog.monsters[image]
      expect(set, file).toBeDefined()
      if (match?.[2] === '-blink') expect(set?.eyes).toBeDefined()
      if (match?.[2] === '-noarms') expect(set?.arms).toBeDefined()
      if (match?.[2] === '-defeated') expect(set?.defeated).toBe(true)
    }
  })
})

const area = (id: string, order: number, ids: string[], training: string[] = []): Area => ({
  id,
  order,
  name: id,
  theme: ['ikimono'],
  stages: [
    {
      zakoCount: 1,
      monsterIds: ids,
      missions: [{ kind: 'noMiss' }, { kind: 'quick', questions: 9 }, { kind: 'combo', combo: 2 }],
    },
  ],
  bossId: ids[0] ?? '',
  trainingMonsterIds: training,
})

describe('deferredMonsterImages（小さな例）', () => {
  const art = (image: string): Monster['art'] => ({ emoji: '🐾', image })
  const lookup = new Map<string, Pick<Monster, 'art'>>([
    ['a', { art: art('a') }],
    ['b', { art: art('b') }],
    ['t1', { art: art('train') }],
    ['t2', { art: art('late-train') }],
    ['shared', { art: art('shared') }],
  ])
  it('後のエリアだけの修行の子も外さない・森と共有の絵は外さない', () => {
    const areas2 = [
      area('forest', 1, ['a', 'shared'], ['t1']),
      area('cave', 2, ['b', 'shared'], ['t2']),
    ]
    expect(deferredMonsterImages(areas2, lookup)).toEqual(['b'])
  })

  it('エリアが無ければ空', () => {
    expect(deferredMonsterImages([], lookup)).toEqual([])
  })
})

describe('stillFileOf・deferredMonsterUrls', () => {
  const cat: ArtCatalog = {
    ...catalog,
    monsters: { x: { aspect: 1, eyes: { x: 0.5, y: 0.3, rx: 0.1, ry: 0.05 } } },
  }
  it('通常の絵は組の名前そのもの', () => {
    expect(stillFileOf('x', cat)).toBe('monsters/x')
    expect(stillFileOf('none', cat)).toBeNull()
  })
  it('URL の無いファイルは入れない', () => {
    const lookup = new Map<string, Pick<Monster, 'art'>>([
      ['f', { art: { emoji: '🍄' } }],
      ['x', { art: { emoji: '🐾', image: 'x' } }],
    ])
    const two = [area('forest', 1, ['f']), area('cave', 2, ['x'])]
    expect(
      deferredMonsterUrls(two, lookup, cat, { 'monsters/x': '/assets/x-aaaaaaaa.webp' }),
    ).toEqual(['/assets/x-aaaaaaaa.webp'])
  })
})
