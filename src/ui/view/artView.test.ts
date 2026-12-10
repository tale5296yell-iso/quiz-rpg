import { describe, expect, it } from 'vitest'
import type { Area, ArtCatalog, Monster } from '../../data/schema.ts'
import {
  areaArtUrls,
  areaSheetArt,
  backdropUrl,
  battleBackdrop,
  DEFAULT_BATTLE_FOCUS_Y,
  monsterArtUrls,
  monsterArtView,
} from './artView.ts'

const catalog: ArtCatalog = {
  monsters: {
    kinokon: { aspect: 0.8, eyes: { x: 0.5, y: 0.4, rx: 0.2, ry: 0.1 } },
    kumagon: {
      aspect: 0.9,
      scale: 0.8,
      eyes: { x: 0.5, y: 0.2, rx: 0.1, ry: 0.05 },
      arms: [
        {
          side: 'l',
          pivot: [0.3, 0.4],
          poly: [
            [0, 0.2],
            [0.2, 0.2],
            [0.3, 0.6],
          ],
        },
      ],
    },
    plain: { aspect: 1 },
  },
  backdrops: { 'forest-battle': { kind: 'battle', aspect: 0.75, focusY: 0.4 } },
}

const urls = {
  'monsters/kinokon': '/assets/kinokon-1.webp',
  'monsters/kinokon-blink': '/assets/kinokon-blink-1.webp',
  'monsters/kumagon': '/assets/kumagon-1.webp',
  'monsters/kumagon-blink': '/assets/kumagon-blink-1.webp',
  'monsters/kumagon-noarms': '/assets/kumagon-noarms-1.webp',
  'monsters/plain': '/assets/plain-1.webp',
  'backdrops/forest-battle': '/assets/forest-battle-1.webp',
}

describe('monsterArtView（M8 の C9）', () => {
  it('ザコ：土台とまばたき', () => {
    const view = monsterArtView({ emoji: '🍄', image: 'kinokon' }, catalog, urls, [])
    expect(view).toMatchObject({
      kind: 'image',
      aspect: 0.8,
      scale: 1,
      base: '/assets/kinokon-1.webp',
      full: null,
      still: '/assets/kinokon-1.webp',
      arms: [],
      blink: { url: '/assets/kinokon-blink-1.webp' },
    })
  })

  it('ボス：土台は腕のない版、腕は元の絵から切る', () => {
    const view = monsterArtView({ emoji: '🐻', image: 'kumagon' }, catalog, urls, [])
    expect(view).toMatchObject({
      kind: 'image',
      scale: 0.8,
      base: '/assets/kumagon-noarms-1.webp',
      full: '/assets/kumagon-1.webp',
      // 止まった1枚絵（ステージ一覧・影絵・図鑑の影）は腕ありの元の絵（M17 の実機の指摘）
      still: '/assets/kumagon-1.webp',
    })
    expect(view.kind === 'image' ? view.urls.length : 0).toBe(3)
  })

  it('ボスのやられた顔：あれば URL を持ち、先に読む URL にも入る。読めなければ null（M9 の D5）', () => {
    const withFace: ArtCatalog = {
      ...catalog,
      monsters: {
        ...catalog.monsters,
        kumagon: { ...catalog.monsters.kumagon, aspect: 0.9, defeated: true },
      },
    }
    const faceUrls = { ...urls, 'monsters/kumagon-defeated': '/assets/kumagon-defeated-1.webp' }
    const view = monsterArtView({ emoji: '🐻', image: 'kumagon' }, withFace, faceUrls, [])
    expect(view.kind === 'image' ? view.defeated : null).toBe('/assets/kumagon-defeated-1.webp')
    expect(view.kind === 'image' ? view.urls : []).toContain('/assets/kumagon-defeated-1.webp')
    const failed = monsterArtView({ emoji: '🐻', image: 'kumagon' }, withFace, faceUrls, [
      '/assets/kumagon-defeated-1.webp',
    ])
    expect(failed.kind === 'image' ? failed.defeated : 'x').toBeNull()
    const zako = monsterArtView({ emoji: '🍄', image: 'kinokon' }, catalog, urls, [])
    expect(zako.kind === 'image' ? zako.defeated : 'x').toBeNull()
  })

  it('まばたきも腕もない絵の組', () => {
    expect(monsterArtView({ emoji: '🍄', image: 'plain' }, catalog, urls, [])).toMatchObject({
      kind: 'image',
      blink: null,
      urls: ['/assets/plain-1.webp'],
    })
  })

  it.each([
    ['絵の組の指定がない', { emoji: '🍄' }, urls, []],
    ['絵の組が art.json にない', { emoji: '🍄', image: 'nai' }, urls, []],
    ['URL がない（ファイルがない）', { emoji: '🍄', image: 'kinokon' }, {}, []],
    [
      'まばたきの URL だけない',
      { emoji: '🍄', image: 'kinokon' },
      { 'monsters/kinokon': '/assets/kinokon-1.webp' },
      [],
    ],
    ['読めなかった', { emoji: '🍄', image: 'kinokon' }, urls, ['/assets/kinokon-blink-1.webp']],
    [
      'ボスの腕の元の絵が読めなかった',
      { emoji: '🍄', image: 'kumagon' },
      urls,
      ['/assets/kumagon-1.webp'],
    ],
  ] as const)('%s → 絵文字', (_label, art, table, failed) => {
    expect(monsterArtView(art, catalog, table, failed)).toEqual({ kind: 'emoji', emoji: '🍄' })
  })

  it('絵文字のときは、先に読む URL もない', () => {
    expect(monsterArtUrls({ emoji: '🍄' }, catalog, urls)).toEqual([])
  })
})

describe('areaArtUrls（M8 の D7）', () => {
  const monster = (id: string, image?: string): Monster => ({
    id,
    baseId: id,
    name: 'モンス',
    look: 'cute',
    hp: 1,
    attack: 1,
    exp: 1,
    weakness: 'ikimono',
    art: image === undefined ? { emoji: '🍄' } : { emoji: '🍄', image },
    description: 'せつめい',
  })
  const monsterById = new Map(
    [monster('a', 'kinokon'), monster('b'), monster('boss', 'kumagon')].map((m) => [m.id, m]),
  )
  const area: Area = {
    id: 'forest',
    order: 1,
    name: 'もり',
    theme: ['ikimono'],
    stages: [
      {
        zakoCount: 2,
        monsterIds: ['a', 'b'],
        missions: [
          { kind: 'noMiss' },
          { kind: 'quick', questions: 9 },
          { kind: 'combo', combo: 2 },
        ],
      },
    ],
    bossId: 'boss',
    tutorialMonsterId: 'a',
    art: { battle: 'forest-battle', boss: 'nai' },
  }

  it('ザコ・ボスの絵と背景を、重なりなしで並べる（ない背景は飛ばす）', () => {
    expect(areaArtUrls(area, monsterById, catalog, urls)).toEqual([
      '/assets/kinokon-1.webp',
      '/assets/kinokon-blink-1.webp',
      '/assets/kumagon-noarms-1.webp',
      '/assets/kumagon-1.webp',
      '/assets/kumagon-blink-1.webp',
      '/assets/forest-battle-1.webp',
    ])
  })

  it('レアモンスターの絵も先読みする（M16 の D3）', () => {
    // ザコ・ボスは絵文字だけにして、レアの絵（kumagon）だけが URL になるようにする
    const byId = new Map<string, Monster>([
      ['a', monster('a')],
      ['b', monster('b')],
      ['boss', monster('boss')],
      ['rare', monster('rare', 'kumagon')],
    ])
    expect(areaArtUrls({ ...area, rareMonsterId: 'rare' }, byId, catalog, urls)).toContain(
      '/assets/kumagon-1.webp',
    )
    expect(areaArtUrls(area, byId, catalog, urls)).not.toContain('/assets/kumagon-1.webp')
  })

  it('背景の URL', () => {
    expect(backdropUrl('forest-battle', urls)).toBe('/assets/forest-battle-1.webp')
    expect(backdropUrl(undefined, urls)).toBeNull()
    expect(backdropUrl('nai', urls)).toBeNull()
  })
})

describe('battleBackdrop（M9 の D2）', () => {
  const make = (art: Area['art']): Area => ({
    id: 'forest',
    order: 1,
    name: 'もり',
    theme: ['ikimono'],
    stages: [
      {
        zakoCount: 2,
        monsterIds: ['a'],
        missions: [
          { kind: 'noMiss' },
          { kind: 'quick', questions: 9 },
          { kind: 'combo', combo: 2 },
        ],
      },
    ],
    bossId: 'boss',
    ...(art === undefined ? {} : { art }),
  })
  const area = make({ battle: 'forest-battle', boss: 'forest-boss' })
  const withBoss: ArtCatalog = {
    ...catalog,
    backdrops: {
      ...catalog.backdrops,
      'forest-boss': { kind: 'battle', aspect: 0.75, focusY: 0.7 },
    },
  }

  it('ザコ戦は battle、ボス戦は boss の背景と focusY', () => {
    expect(battleBackdrop(area, false, withBoss)).toEqual({ name: 'forest-battle', focusY: 0.4 })
    expect(battleBackdrop(area, true, withBoss)).toEqual({ name: 'forest-boss', focusY: 0.7 })
  })

  it('ボスの背景がなければ battle、art.json になければ既定の位置', () => {
    const noBoss = make({ battle: 'forest-battle' })
    expect(battleBackdrop(noBoss, true, catalog).name).toBe('forest-battle')
    expect(battleBackdrop(area, true, catalog)).toEqual({
      name: 'forest-boss',
      focusY: DEFAULT_BATTLE_FOCUS_Y,
    })
    expect(battleBackdrop(undefined, false, catalog).name).toBeUndefined()
  })
})

describe('areaSheetArt（エリアの窓の絵。M10）', () => {
  const area = (sheet?: string): Area => ({
    id: 'forest',
    order: 1,
    name: 'もり',
    theme: ['ikimono'],
    stages: [
      {
        zakoCount: 2,
        monsterIds: ['a'],
        missions: [
          { kind: 'noMiss' },
          { kind: 'quick', questions: 9 },
          { kind: 'combo', combo: 2 },
        ],
      },
    ],
    bossId: 'boss',
    ...(sheet === undefined ? {} : { art: { sheet } }),
  })
  const withSheet: ArtCatalog = {
    ...catalog,
    backdrops: { ...catalog.backdrops, 'sheet-forest': { kind: 'sheet', aspect: 1.7 } },
  }
  const sheetUrls = { ...urls, 'backdrops/sheet-forest': '/assets/sheet-forest-1.webp' }

  it('エリアの窓の絵があれば、その URL と縦横の比', () => {
    expect(areaSheetArt(area('sheet-forest'), withSheet, sheetUrls)).toEqual({
      url: '/assets/sheet-forest-1.webp',
      aspect: 1.7,
    })
  })
  it('エリアに絵の指定がない・art.json にない・窓の絵でない・ファイルがないときは null（CSS の窓）', () => {
    expect(areaSheetArt(area(), withSheet, sheetUrls)).toBeNull()
    expect(areaSheetArt(undefined, withSheet, sheetUrls)).toBeNull()
    expect(areaSheetArt(area('sheet-forest'), catalog, sheetUrls)).toBeNull()
    expect(areaSheetArt(area('forest-battle'), withSheet, urls)).toBeNull()
    expect(areaSheetArt(area('sheet-forest'), withSheet, urls)).toBeNull()
  })
})
