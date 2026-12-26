import { describe, expect, it } from 'vitest'
import { backdropFile } from '../../data/art.ts'
import type { Area, ArtCatalog, Monster } from '../../data/schema.ts'
import {
  areaArtUrls,
  areaSheetArt,
  backdropUrl,
  battleBackdrop,
  DEFAULT_BATTLE_FOCUS_Y,
  hasLowFace,
  monsterArtUrls,
  monsterArtView,
  monsterFaceView,
  prefetchBackdropUrls,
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
  it('会話では立ち絵と同じ姿勢のまばたきだけを重ね、戦闘や図鑑には持ち込まない', () => {
    const art = { emoji: '🐻', image: 'kumagon' }
    const pose = { aspect: 1.1, url: '/talk.webp', blink: '/talk-blink.webp' }
    const normal = monsterArtView(art, catalog, urls, [])
    expect(monsterArtView(art, catalog, urls, [], 'normal', pose)).toMatchObject({
      kind: 'image',
      aspect: pose.aspect,
      scale: 0.8,
      calm: true,
      base: pose.url,
      full: null,
      arms: [],
      blink: { url: pose.blink, eyes: null },
      urls: [pose.url, pose.blink],
    })
    expect(monsterArtView(art, catalog, urls, [pose.blink], 'normal', pose)).toMatchObject({
      base: pose.url,
      blink: null,
    })
    expect(monsterArtView(art, catalog, urls, [pose.url], 'normal', pose)).toEqual(normal)
    expect(monsterArtView(art, catalog, urls, [], 'battle', pose)).toEqual(normal)
  })

  it('戦闘だけの倍率で図鑑・仲間・物語の絵は大きくならない。指定がなければ共通の倍率を使う', () => {
    const art = { emoji: '🍄', image: 'kinokon' }
    const sized = {
      ...catalog,
      monsters: { kinokon: { aspect: 0.8, scale: 1.15, battleScale: 1.45 } },
    }
    const battleOnly = { ...catalog, monsters: { kinokon: { aspect: 0.8, battleScale: 1.2 } } }
    expect(monsterArtView(art, battleOnly, urls, [])).toMatchObject({ scale: 1 })
    expect(monsterArtView(art, sized, urls, [])).toMatchObject({ scale: 1.15 })
    expect(monsterArtView(art, sized, urls, [], 'battle')).toMatchObject({ scale: 1.45 })
    expect(
      monsterArtView({ emoji: '🐻', image: 'kumagon' }, catalog, urls, [], 'battle'),
    ).toMatchObject({ scale: 0.8 })
  })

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
    favorite: 'tabemono',
    skill: 'double',
    hpType: 'normal',
    attackStyle: 'strike',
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

  it('battle の絵がないエリア（M26 の D12）は、そのステージの最後の道の絵を、消失点の高さで見せる', () => {
    const fieldOf = (vy: number) => ({
      kind: 'field' as const,
      aspect: 0.5625,
      vanish: [0.5, vy] as [number, number],
      encounter: [0.5, 0.6] as [number, number],
    })
    const fields: ArtCatalog = {
      ...catalog,
      backdrops: {
        ...catalog.backdrops,
        'f-1': fieldOf(0.3),
        'f-2': fieldOf(0.35),
        'f-4': fieldOf(0.45),
      },
    }
    const base = make({ boss: 'forest-boss' })
    const stage = base.stages[0]
    if (stage === undefined) throw new Error('ステージがない')
    const noBattle: Area = {
      ...base,
      stages: [
        { ...stage, fields: ['f-1', 'f-2'] },
        { ...stage, fields: ['f-4'] },
      ],
    }
    expect(battleBackdrop(noBattle, false, fields, 0)).toEqual({ name: 'f-2', focusY: 0.35 })
    expect(battleBackdrop(noBattle, false, fields, 1)).toEqual({ name: 'f-4', focusY: 0.45 })
    // ステージを持たない場面（修行）は、エリアの最後の道の絵
    expect(battleBackdrop(noBattle, false, fields, null)).toEqual({ name: 'f-4', focusY: 0.45 })
    // ボス戦は今までどおり boss の絵
    expect(battleBackdrop(noBattle, true, fields, 1).name).toBe('forest-boss')
    // battle の絵があるエリアは、ステージに関係なく battle の絵（森〜お祭りはそのまま）
    expect(battleBackdrop(area, false, withBoss, 0).name).toBe('forest-battle')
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

describe('monsterFaceView（仲間の顔の丸。M19 の D11）', () => {
  it('絵がない・読めないときは絵文字', () => {
    expect(monsterFaceView({ emoji: '🍄' }, catalog, urls, [])).toEqual({
      kind: 'emoji',
      emoji: '🍄',
    })
    expect(
      monsterFaceView({ emoji: '🍄', image: 'kinokon' }, catalog, urls, ['/assets/kinokon-1.webp']),
    ).toEqual({ kind: 'emoji', emoji: '🍄' })
  })

  it('目の位置があれば、目の中心の少し下を丸の中心に寄せて大きく出す', () => {
    // キノコン：目の幅 rx 0.2 → 顔の幅 0.8（0.5〜1 の中）、横の倍率 1.25、縦の倍率 1.25 ÷ 0.8 ＝ 1.5625。
    // 中心は x 0.5、y 0.4 ＋ 0.1 × 0.6 ＝ 0.46。位置は (c × z − 0.5) ÷ (z − 1) × 100
    const view = monsterFaceView({ emoji: '🍄', image: 'kinokon' }, catalog, urls, [])
    if (view.kind !== 'image') throw new Error('絵になりません')
    expect(view.url).toBe('/assets/kinokon-1.webp')
    expect(view.sizePct).toBeCloseTo(125)
    expect(view.xPct).toBeCloseTo(50)
    expect(view.yPct).toBeCloseTo(((0.46 * 1.5625 - 0.5) / 0.5625) * 100)
  })

  it('やられた顔は、切り出す位置は同じで絵だけ替わる。その絵がなければ ふつうの顔', () => {
    const faceCatalog: ArtCatalog = {
      ...catalog,
      monsters: {
        ...catalog.monsters,
        kumagon: { ...catalog.monsters.kumagon, aspect: 0.9, defeated: true },
      },
    }
    const faceUrls = { ...urls, 'monsters/kumagon-defeated': '/assets/kumagon-defeated-1.webp' }
    const bear = { emoji: '🐻', image: 'kumagon' }
    const normal = monsterFaceView(bear, faceCatalog, faceUrls, [])
    expect(monsterFaceView(bear, faceCatalog, faceUrls, [], 'defeated')).toEqual({
      ...normal,
      url: '/assets/kumagon-defeated-1.webp',
    })
    expect(monsterFaceView(bear, catalog, urls, [], 'defeated')).toEqual(
      monsterFaceView(bear, catalog, urls, []),
    )
  })

  it('顔が絵の下のほうにあるか（hasLowFace）。目の位置がなければ、下とみなさない', () => {
    const low: ArtCatalog = {
      ...catalog,
      monsters: { ray: { aspect: 1, eyes: { x: 0.8, y: 0.64, rx: 0.1, ry: 0.1 } } },
    }
    expect(hasLowFace({ emoji: '🐟', image: 'ray' }, low)).toBe(true)
    expect(hasLowFace({ emoji: '🐻', image: 'kumagon' }, catalog)).toBe(false)
    expect(hasLowFace({ emoji: '❓', image: 'plain' }, catalog)).toBe(false)
    expect(hasLowFace({ emoji: '❓' }, catalog)).toBe(false)
  })

  it('顔の幅は 0.5 より小さくしない（目の小さいボスでも大きくしすぎない）。位置は 0〜100', () => {
    // クマゴン：rx 0.1 → 0.4 だが 0.5 に収める。横の倍率 2、縦 2 ÷ 0.9
    const view = monsterFaceView({ emoji: '🐻', image: 'kumagon' }, catalog, urls, [])
    if (view.kind !== 'image') throw new Error('絵になりません')
    // 腕のある絵は、腕ありの元の絵（still）
    expect(view.url).toBe('/assets/kumagon-1.webp')
    expect(view.sizePct).toBeCloseTo(200)
    expect(view.xPct).toBeCloseTo(50)
    const zy = 2 / 0.9
    expect(view.yPct).toBeCloseTo((((0.2 + 0.05 * 0.6) * zy - 0.5) / (zy - 1)) * 100)
    expect(view.yPct).toBeGreaterThanOrEqual(0)
    expect(view.yPct).toBeLessThanOrEqual(100)
  })

  it('目の位置がない絵は、全体を収めて下の中央にそろえる', () => {
    expect(monsterFaceView({ emoji: '❓', image: 'plain' }, catalog, urls, [])).toEqual({
      kind: 'image',
      url: '/assets/plain-1.webp',
      sizePct: 100,
      xPct: 50,
      yPct: 100,
    })
  })
})

describe('prefetchBackdropUrls（M25 の D5：行けるエリアの背景を裏で読む）', () => {
  const area = (id: string, order: number, fieldNames: readonly (readonly string[])[]): Area => ({
    id,
    order,
    name: id,
    theme: ['ikimono'],
    stages: fieldNames.map((fields) => ({
      zakoCount: 1,
      monsterIds: ['a'],
      missions: [{ kind: 'noMiss' }, { kind: 'quick', questions: 9 }, { kind: 'combo', combo: 2 }],
      fields: [...fields],
    })),
    bossId: 'boss',
    art: { battle: `${id}-battle`, boss: `${id}-lair`, sheet: `sheet-${id}` },
  })
  const areas = [
    area('cave', 2, [['cave-field-1'], ['cave-field-1', 'cave-field-2']]),
    area('forest', 1, [['forest-field-1']]),
    area('ruins', 3, [['ruins-field-1'], ['ruins-field-2']]),
    area('fruit', 4, [['fruit-field-1']]),
  ]
  const names = [
    ...['forest', 'cave', 'ruins', 'fruit'].flatMap((id) => [
      `${id}-battle`,
      `${id}-lair`,
      `sheet-${id}`,
    ]),
    'forest-field-1',
    'cave-field-1',
    'cave-field-2',
    'ruins-field-1',
    'ruins-field-2',
    'fruit-field-1',
  ]
  const urls = Object.fromEntries(names.map((n) => [backdropFile(n), `/assets/${n}-h.webp`]))
  const u = (n: string) => `/assets/${n}-h.webp`

  it('はじめは森だけが行けるので、読む物はない（森の背景は先に保存に入っている）', () => {
    expect(prefetchBackdropUrls(areas, [], urls)).toEqual([])
  })

  it('森をクリアしたら、洞窟の背景を ステージ1の道 → すみか → 戦闘 → 残りの道 の順で（窓の絵は読まない）', () => {
    expect(prefetchBackdropUrls(areas, ['forest'], urls)).toEqual([
      u('cave-field-1'),
      u('cave-lair'),
      u('cave-battle'),
      u('cave-field-2'),
    ])
  })

  it('まだクリアしていない行けるエリアを先に、遊び済みのエリアを後に（まだ行けないエリアは読まない）', () => {
    const got = prefetchBackdropUrls(areas, ['forest', 'cave'], urls)
    expect(got.slice(0, 4)).toEqual([
      u('ruins-field-1'),
      u('ruins-lair'),
      u('ruins-battle'),
      u('ruins-field-2'),
    ])
    expect(got.slice(4)).toEqual([
      u('cave-field-1'),
      u('cave-lair'),
      u('cave-battle'),
      u('cave-field-2'),
    ])
    expect(got.some((url) => url.includes('fruit'))).toBe(false)
  })

  it('ファイルの無い背景は飛ばす', () => {
    const { [backdropFile('cave-lair')]: _gone, ...rest } = urls
    expect(prefetchBackdropUrls(areas, ['forest'], rest)).not.toContain(u('cave-lair'))
  })
})

it('まぶたを描く方式に切り替えた子も、仲間の丸には顔を大きく出す', () => {
  for (const image of [
    'tsukikujira',
    'mahorou',
    'fudeimori',
    'shokan',
    'akarisabi',
    'maou',
    'amatsubasa',
    'shizukazuno',
    'gouen',
    'tamategame',
    'kadoban',
    'chinana',
  ]) {
    const url = '/assets/' + image + '.webp'
    const view = monsterFaceView(
      { image, emoji: '🐋' },
      { monsters: { [image]: { aspect: 1 } }, backdrops: {} },
      { ['monsters/' + image]: url },
      [],
    )
    expect(view.kind).toBe('image')
    if (view.kind === 'image') {
      expect(view.sizePct, image).toBeGreaterThanOrEqual(image === 'chinana' ? 100 : 140)
      if (image === 'shokan') expect(view.sizePct).toBe(200)
    }
  }
})
