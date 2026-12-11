import { describe, expect, it } from 'vitest'
import {
  AreaSchema,
  ArtCatalogSchema,
  DraftQuestionSchema,
  LedgerSchema,
  MonsterSchema,
  QuestionSchema,
} from './schema.ts'

const question = {
  id: 'ikimono-0001',
  genre: 'ikimono',
  stars: 1,
  text: 'クモの あしは なんぼん？',
  correct: '8ほん',
  wrong: ['6ほん', '4ほん', '10ぽん'],
  explanation: 'クモは こんちゅうでは ないよ。',
}

const monster = {
  id: 'kinokon-forest',
  baseId: 'kinokon',
  name: 'キノコン',
  look: 'cute',
  hp: 4,
  attack: 1,
  exp: 5,
  weakness: 'ikimono',
  favorite: 'tabemono',
  skill: 'double',
  hpType: 'normal',
  attackStyle: 'strike',
  art: { emoji: '🍄' },
  description: 'もりに いる。',
}

const area = {
  id: 'forest',
  order: 1,
  name: 'はじまりの{森|もり}',
  theme: ['ikimono'],
  stages: [
    {
      zakoCount: 2,
      monsterIds: ['kinokon-forest'],
      missions: [{ kind: 'noMiss' }, { kind: 'quick', questions: 9 }, { kind: 'combo', combo: 2 }],
    },
  ],
  bossId: 'kumagon-forest',
  tutorialMonsterId: 'kinokon-forest',
}

describe('QuestionSchema', () => {
  it('正しい問題を受け付ける。wrong は3つ組の型になる', () => {
    const parsed = QuestionSchema.parse({ ...question, flags: ['allowBareKanji'] })
    const wrong: readonly [string, string, string] = parsed.wrong
    expect(wrong).toHaveLength(3)
  })

  it('ID は任意の文字列でよい（さんすうの生成問題や保存データでも使うため）', () => {
    expect(QuestionSchema.safeParse({ ...question, id: 'sansu-gen-1' }).success).toBe(true)
    expect(QuestionSchema.safeParse({ ...question, id: '' }).success).toBe(false)
  })

  it.each([
    ['★が範囲外', { stars: 6 }],
    ['★が文字列', { stars: '1' }],
    ['ジャンルが一覧にない', { genre: 'anime' }],
    ['まちがいが2つ', { wrong: ['a', 'b'] }],
    ['まちがいが4つ', { wrong: ['a', 'b', 'c', 'd'] }],
    ['空の問題文', { text: '' }],
    ['知らないフラグ', { flags: ['noRuby'] }],
    ['フラグの重複', { flags: ['allowBareKanji', 'allowBareKanji'] }],
    ['未知のキー（書き間違い）', { wrongs: ['a', 'b', 'c'] }],
  ])('%s はエラー', (_label, patch) => {
    expect(QuestionSchema.safeParse({ ...question, ...patch }).success).toBe(false)
  })
})

describe('DraftQuestionSchema', () => {
  const { id: _id, ...body } = question

  it('draftId と warn を持つ', () => {
    const draft = { ...body, draftId: 'draft-ikimono-001', warn: 'じしんが ない' }
    expect(DraftQuestionSchema.safeParse(draft).success).toBe(true)
  })

  it('draftId は draft- で始める。id は持たない', () => {
    expect(DraftQuestionSchema.safeParse({ ...body, draftId: 'ikimono-001' }).success).toBe(false)
    expect(DraftQuestionSchema.safeParse({ ...question, draftId: 'draft-a' }).success).toBe(false)
  })
})

describe('MonsterSchema', () => {
  it('正しいモンスターを受け付ける', () => {
    expect(MonsterSchema.safeParse(monster).success).toBe(true)
  })

  it.each([
    ['HP が0', { hp: 0 }],
    ['攻撃力が小数', { attack: 1.5 }],
    ['ID に大文字', { id: 'Kinokon' }],
    ['見た目が一覧にない', { look: 'scary' }],
    ['絵の形が古い（kind つき）', { art: { kind: 'emoji', emoji: '🍄' } }],
    ['絵の組の名前に大文字', { art: { emoji: '🍄', image: 'Kinokon' } }],
    ['色相が範囲外', { art: { emoji: '🍄', hue: 360 } }],
  ])('%s はエラー', (_label, patch) => {
    expect(MonsterSchema.safeParse({ ...monster, ...patch }).success).toBe(false)
  })
})

describe('AreaSchema', () => {
  it('チュートリアルのザコの指定（tutorialMonsterId）を持てる', () => {
    expect(AreaSchema.parse(area).tutorialMonsterId).toBe('kinokon-forest')
  })

  it.each([
    ['テーマが空', { theme: [] }],
    ['ステージが空', { stages: [] }],
    [
      'ステージのザコが空',
      {
        stages: [
          {
            zakoCount: 1,
            monsterIds: [],
            missions: [
              { kind: 'noMiss' },
              { kind: 'quick', questions: 9 },
              { kind: 'combo', combo: 2 },
            ],
          },
        ],
      },
    ],
    [
      'ステージのザコの重複',
      {
        stages: [
          {
            zakoCount: 1,
            monsterIds: ['a', 'a'],
            missions: [
              { kind: 'noMiss' },
              { kind: 'quick', questions: 9 },
              { kind: 'combo', combo: 2 },
            ],
          },
        ],
      },
    ],
    [
      'ステージのザコの数が0',
      {
        stages: [
          {
            zakoCount: 0,
            monsterIds: ['a'],
            missions: [
              { kind: 'noMiss' },
              { kind: 'quick', questions: 9 },
              { kind: 'combo', combo: 2 },
            ],
          },
        ],
      },
    ],
    [
      'ミッションが2つ',
      {
        stages: [
          { zakoCount: 1, monsterIds: ['a'], missions: [{ kind: 'noMiss' }, { kind: 'keepHp' }] },
        ],
      },
    ],
    [
      'ミッションの問題数が0',
      {
        stages: [
          {
            zakoCount: 1,
            monsterIds: ['a'],
            missions: [{ kind: 'noMiss' }, { kind: 'keepHp' }, { kind: 'quick', questions: 0 }],
          },
        ],
      },
    ],
    ['M13 でやめた stageCount（知らないキー）', { stageCount: 4 }],
    ['M13 でやめたエリアの monsterIds（知らないキー）', { monsterIds: ['a'] }],
    ['order が0', { order: 0 }],
    ['未知のキー', { boss: 'x' }],
    ['背景の知らないキー', { art: { map: 'x' } }],
    ['M13 でステージに移したフィールドの背景', { art: { field: ['forest-field-1'] } }],
    ['M10 でやめた mapPos（知らないキー）', { mapPos: { x: 0.5, y: 0.5 } }],
  ])('%s はエラー', (_label, patch) => {
    expect(AreaSchema.safeParse({ ...area, ...patch }).success).toBe(false)
  })

  const stage = {
    zakoCount: 2,
    monsterIds: ['kinokon-forest'],
    missions: [{ kind: 'noMiss' }, { kind: 'quick', questions: 9 }, { kind: 'combo', combo: 2 }],
  }

  it('背景を持てる（M8。道の絵は M13 でステージに、M15 で並び fields に）', () => {
    const parsed = AreaSchema.parse({
      ...area,
      stages: [{ ...stage, fields: ['forest-field-1', 'forest-field-2'] }],
      art: { battle: 'forest-battle' },
    })
    expect(parsed.art?.battle).toBe('forest-battle')
    expect(parsed.stages[0]?.fields).toEqual(['forest-field-1', 'forest-field-2'])
  })

  it('道の絵の並びは1枚以上。古い field は読まない（M15 の D7）', () => {
    expect(AreaSchema.safeParse({ ...area, stages: [{ ...stage, fields: [] }] }).success).toBe(
      false,
    )
    expect(
      AreaSchema.safeParse({ ...area, stages: [{ ...stage, field: 'forest-field-1' }] }).success,
    ).toBe(false)
  })
})

describe('ArtCatalogSchema（M8 の D3）', () => {
  const catalog = {
    monsters: {
      kinokon: { aspect: 0.8, eyes: { x: 0.5, y: 0.4, rx: 0.2, ry: 0.1 } },
      kumagon: {
        aspect: 0.9,
        scale: 1,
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
        defeated: true,
      },
    },
    backdrops: {
      'forest-battle': { kind: 'battle', aspect: 0.75, focusY: 0.4 },
      'forest-field-1': {
        kind: 'field',
        aspect: 0.5625,
        vanish: [0.5, 0.5],
        sign: { x: 0.28, y: 0.55, w: 0.1, rot: -7 },
        encounter: [0.7, 0.52],
      },
      'world-map-1': { kind: 'mapTile', aspect: 0.5625, widths: [1530, 960] },
      'world-map': {
        kind: 'map',
        tiles: ['world-map-1'],
        overlap: 0.07,
        spots: [
          { area: 'forest', tile: 0, x: 0.25, y: 0.9 },
          { area: 'cave', tile: 0, x: 0.76, y: 0.74 },
        ],
        road: [[{ tile: 0, x: 0.5, y: 0.8 }]],
      },
    },
  }

  it('正しい表を受け付ける', () => {
    expect(ArtCatalogSchema.safeParse(catalog).success).toBe(true)
  })

  const kinokon = catalog.monsters.kinokon
  it.each([
    ['座標が 1 を超える', { ...kinokon, eyes: { ...kinokon.eyes, x: 1.2 } }],
    ['座標が負', { ...kinokon, eyes: { ...kinokon.eyes, y: -0.1 } }],
    ['だ円の半径が 0', { ...kinokon, eyes: { ...kinokon.eyes, rx: 0 } }],
    ['aspect がない', { eyes: kinokon.eyes }],
    ['scale が小さすぎる', { ...kinokon, scale: 0.1 }],
    [
      '多角形の点が2つ',
      {
        ...kinokon,
        arms: [
          {
            side: 'l',
            pivot: [0, 0],
            poly: [
              [0, 0],
              [1, 1],
            ],
          },
        ],
      },
    ],
    [
      '腕の向きが一覧にない',
      {
        ...kinokon,
        arms: [
          {
            side: 'x',
            pivot: [0, 0],
            poly: [
              [0, 0],
              [1, 1],
              [0, 1],
            ],
          },
        ],
      },
    ],
    ['知らないキー', { ...kinokon, blink: true }],
  ])('絵の組：%s はエラー', (_label, set) => {
    expect(ArtCatalogSchema.safeParse({ ...catalog, monsters: { kinokon: set } }).success).toBe(
      false,
    )
  })

  it.each([
    ['種類が一覧にない', { kind: 'sky', aspect: 1, focusY: 0.4 }],
    ['縦横の比がない', { kind: 'battle', focusY: 0.4 }],
    ['地図に入り口がない', { kind: 'map', tiles: ['t'], overlap: 0.07, spots: [], road: [] }],
    [
      '地図の入り口のエリアが重複',
      {
        kind: 'map',
        tiles: ['t'],
        overlap: 0.07,
        spots: [
          { area: 'forest', tile: 0, x: 0.1, y: 0.1 },
          { area: 'forest', tile: 0, x: 0.2, y: 0.2 },
        ],
        road: [[]],
      },
    ],
    [
      '地図の重ねが大きすぎる',
      {
        kind: 'map',
        tiles: ['t'],
        overlap: 0.5,
        spots: [{ area: 'forest', tile: 0, x: 0.1, y: 0.1 }],
        road: [],
      },
    ],
    ['地図のタイルの幅が大きい順でない', { kind: 'mapTile', aspect: 0.5, widths: [960, 1530] }],
    [
      '戦闘の背景にフィールドの座標',
      { kind: 'battle', aspect: 1, focusY: 0.4, vanish: [0.5, 0.5] },
    ],
    ['フィールドに出会いの位置がない', { kind: 'field', aspect: 0.5, vanish: [0.5, 0.5] }],
    [
      '看板の傾きが大きすぎる',
      {
        kind: 'field',
        vanish: [0.5, 0.5],
        encounter: [0.5, 0.5],
        sign: { x: 0, y: 0, w: 0.1, rot: 90 },
      },
    ],
  ])('背景：%s はエラー', (_label, backdrop) => {
    expect(ArtCatalogSchema.safeParse({ ...catalog, backdrops: { a: backdrop } }).success).toBe(
      false,
    )
  })
})

describe('LedgerSchema', () => {
  it('取り込み台帳の形', () => {
    const ledger = {
      'draft-a': { status: 'OK', id: 'ikimono-0001', tsv: 'ikimono-20261208.tsv', note: '' },
      'draft-b': { status: 'NG', id: null, tsv: 'ikimono-20261208.tsv', note: 'こたえが ちがう' },
    }
    expect(LedgerSchema.safeParse(ledger).success).toBe(true)
    const bad = [
      { status: 'ok', id: null, tsv: '', note: '' },
      { status: 'OK', id: null, tsv: '', note: '' },
      { status: 'FIX', id: '', tsv: '', note: '' },
      { status: 'NG', id: 'ikimono-0001', tsv: '', note: '' },
    ]
    for (const entry of bad) {
      expect(LedgerSchema.safeParse({ 'draft-a': entry }).success, JSON.stringify(entry)).toBe(
        false,
      )
    }
  })
})
