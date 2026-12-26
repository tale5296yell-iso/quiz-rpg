import { describe, expect, it } from 'vitest'
import { BALANCE, type Balance } from '../game/balance.ts'
import {
  genreFromFileName,
  type Issue,
  type ParseContentResult,
  parseContent,
  type RawContent,
} from './parseContent.ts'

// ── 検査の土台になる、正しい小さなコンテンツ ──

function question(id: string, patch: Record<string, unknown> = {}) {
  const genre = id.replace(/-\d+$/u, '')
  return {
    id,
    genre,
    stars: 1,
    text: `${id} の もんだい`,
    correct: 'あ',
    wrong: ['い', 'う', 'え'],
    explanation: 'かいせつ',
    ...patch,
  }
}

function monster(id: string, weakness: string, patch: Record<string, unknown> = {}) {
  return {
    id,
    baseId: id,
    name: 'モンス',
    look: 'cute',
    hp: 5,
    attack: 1,
    exp: 6,
    weakness,
    favorite: weakness === 'tabemono' ? 'sansu' : 'tabemono',
    skill: 'double',
    hpType: 'normal',
    attackStyle: 'strike',
    art: { emoji: '🍄' },
    description: 'せつめい',
    ...patch,
  }
}

const MONSTERS = [
  monster('t1', 'ikimono', { exp: 5 }),
  monster('t2', 'ikimono'),
  monster('o1', 'rika'),
  monster('o2', 'rekishi'),
  monster('o3', 'sansu'),
  monster('boss', 'tabemono', { hp: 16, attack: 3, exp: 30 }),
]

const AREA = {
  id: 'forest',
  order: 1,
  name: 'はじまりの{森|もり}',
  theme: ['ikimono'],
  stages: [
    {
      zakoCount: 2,
      monsterIds: ['t1', 't2'],
      missions: [{ kind: 'noMiss' }, { kind: 'quick', questions: 9 }, { kind: 'combo', combo: 2 }],
    },
    {
      zakoCount: 2,
      monsterIds: ['o1', 'o2', 'o3'],
      missions: [{ kind: 'noMiss' }, { kind: 'quick', questions: 9 }, { kind: 'combo', combo: 2 }],
    },
  ],
  bossId: 'boss',
  tutorialMonsterId: 't1',
}

function raw(patch: Partial<RawContent> = {}): RawContent {
  return {
    questionFiles: {
      ikimono: [question('ikimono-0001'), question('ikimono-0002', { stars: 2 })],
      rika: [question('rika-0001')],
    },
    monsters: MONSTERS,
    areas: [AREA],
    retiredIds: [],
    ...patch,
  }
}

function parse(content: RawContent, balance: Balance = BALANCE): ParseContentResult {
  return parseContent(content, { balance })
}

function messages(result: ParseContentResult, level: Issue['level']): string[] {
  return result.issues
    .filter((issue) => issue.level === level)
    .map((issue) => `${issue.where}: ${issue.message}`)
}

function withArea(patch: Record<string, unknown>): RawContent {
  return raw({ areas: [{ ...AREA, ...patch }] })
}

function withMonsters(monsters: unknown[], areaPatch: Record<string, unknown> = {}): RawContent {
  return raw({ monsters, areas: [{ ...AREA, ...areaPatch }] })
}

function replaceMonster(id: string, patch: Record<string, unknown>): unknown[] {
  return MONSTERS.map((m) => (m.id === id ? { ...m, ...patch } : m))
}

// ── テスト ──

describe('parseContent：正しいコンテンツ', () => {
  it('エラーも警告もなく、Content を返す', () => {
    const result = parse(raw())
    expect(result.issues).toEqual([])
    expect(result.content?.questions.map((q) => q.id)).toEqual([
      'ikimono-0001',
      'ikimono-0002',
      'rika-0001',
    ])
    expect(result.content?.monsters).toHaveLength(MONSTERS.length)
    expect(result.content?.areas).toHaveLength(1)
  })

  it('問題の並びは GENRE_IDS の順で、ファイルを渡す順によらない', () => {
    const forward = parse(raw())
    const reversed = parse(
      raw({ questionFiles: { rika: [question('rika-0001')], ...raw().questionFiles } }),
    )
    expect(reversed.content).toEqual(forward.content)
    const backwards = parse(
      raw({
        questionFiles: {
          rika: [question('rika-0001')],
          ikimono: [question('ikimono-0001'), question('ikimono-0002', { stars: 2 })],
        },
      }),
    )
    expect(backwards.content).toEqual(forward.content)
  })

  it('issues の並びも、ファイルを渡す順によらない', () => {
    const files = {
      ikimono: [question('ikimono-0001', { text: '山？' })],
      rika: [question('rika-0001', { correct: 'い' })],
    }
    const forward = parse(raw({ questionFiles: files }))
    const backward = parse(raw({ questionFiles: { rika: files.rika, ikimono: files.ikimono } }))
    expect(forward.issues.length).toBeGreaterThan(1)
    expect(backward.issues).toEqual(forward.issues)
  })

  it('枠の集計（手作業のジャンルごとの★の数。さんすうは含めない）', () => {
    const { coverage } = parse(raw())
    expect(coverage.map((c) => c.genre)).not.toContain('sansu')
    expect(coverage.find((c) => c.genre === 'ikimono')?.counts).toEqual([1, 1, 0, 0, 0])
    expect(coverage.find((c) => c.genre === 'eigo')?.counts).toEqual([0, 0, 0, 0, 0])
  })

  it('genreFromFileName はパスからジャンルを取り出す', () => {
    expect(genreFromFileName('./questions/ikimono.json')).toBe('ikimono')
    expect(genreFromFileName('C:\\data\\questions\\rika.json')).toBe('rika')
  })
})

describe('parseContent：絵の参照（M8 の D3）', () => {
  const ART = {
    monsters: { t1: { aspect: 0.8 } },
    backdrops: {
      'forest-battle': { kind: 'battle', aspect: 0.75, focusY: 0.4 },
      'forest-field-1': {
        kind: 'field',
        aspect: 0.5625,
        vanish: [0.5, 0.5],
        encounter: [0.7, 0.5],
      },
    },
  }
  const withArt = (
    art: unknown,
    image = 't1',
    areaArt: unknown = { battle: 'forest-battle' },
    field: string | null = 'forest-field-1',
  ) =>
    raw({
      monsters: MONSTERS.map((m) => (m.id === 't1' ? { ...m, art: { emoji: '🍄', image } } : m)),
      areas: [
        {
          ...AREA,
          art: areaArt,
          stages: AREA.stages.map((st, i) =>
            i === 0 && field !== null ? { ...st, fields: [field] } : st,
          ),
        },
      ],
      art,
    })

  it('art.json がなくても通る（絵文字だけ）', () => {
    const result = parse(raw())
    expect(messages(result, 'error')).toEqual([])
    expect(result.content?.art).toEqual({ monsters: {}, backdrops: {} })
  })

  it('正しい参照は通り、Content に入る', () => {
    const result = parse(withArt(ART))
    expect(messages(result, 'error')).toEqual([])
    expect(result.content?.art.monsters.t1?.aspect).toBe(0.8)
  })

  it.each([
    ['絵の組がない', withArt(ART, 'nai'), '絵の組 nai が art.json にありません'],
    ['背景がない', withArt(ART, 't1', { battle: 'nai' }), '背景 nai が art.json にありません'],
    ['戦闘にフィールドの背景', withArt(ART, 't1', { boss: 'forest-field-1' }), 'field の背景です'],
    ['フィールドに戦闘の背景', withArt(ART, 't1', {}, 'forest-battle'), 'battle の背景です'],
    [
      'art.json のスキーマ',
      withArt({ monsters: { t1: {} }, backdrops: {} }),
      'art.json.monsters.t1',
    ],
  ])('%s はエラー', (_label, content, expected) => {
    expect(messages(parse(content), 'error').join('\n')).toContain(expected)
  })

  describe('地図（M10 の D1・M14 の D2）', () => {
    const TILE = { 'world-map-1': { kind: 'mapTile', aspect: 0.5625, widths: [1530, 960] } }
    const map = (spots: readonly string[], patch: Record<string, unknown> = {}) => ({
      kind: 'map',
      tiles: ['world-map-1'],
      overlap: 0.07,
      spots: spots.map((area, i) => ({ area, tile: 0, x: 0.5, y: 0.9 - i * 0.1 })),
      road: spots.slice(1).map(() => [{ tile: 0, x: 0.5, y: 0.5 }]),
      ...patch,
    })
    const withMap = (backdrops: Record<string, unknown>, areas: unknown[] = [AREA]) =>
      raw({ areas, art: { ...ART, backdrops: { ...ART.backdrops, ...TILE, ...backdrops } } })
    const second = { ...AREA, id: 'cave', order: 2 }

    it('雲・紋章・錠の絵を指せば通り、使っていない背景の警告に出ない（M14 の D13・D16）', () => {
      const result = parse(
        withMap({
          'world-map': map(['forest'], {
            spots: [{ area: 'forest', tile: 0, x: 0.5, y: 0.5, emblem: 'emblem-forest' }],
            clouds: ['map-cloud-1'],
            lock: 'map-lock',
            ambient: [{ kind: 'embers', tile: 0, x: 0.5, y: 0.5 }],
          }),
          'map-cloud-1': { kind: 'mapCloud', aspect: 2 },
          'emblem-forest': { kind: 'mapEmblem', aspect: 1 },
          'map-lock': { kind: 'mapEmblem', aspect: 0.75 },
        }),
      )
      expect(messages(result, 'error')).toEqual([])
      const warnings = messages(result, 'warning').join('\n')
      for (const name of ['map-cloud-1', 'emblem-forest', 'map-lock']) {
        expect(warnings).not.toContain(name)
      }
    })

    it('実在のエリアが order の順に入り口を持てば通り、使っていない背景の警告に出ない', () => {
      const result = parse(withMap({ 'world-map': map(['forest', 'cave', 'castle']) }))
      expect(messages(result, 'error')).toEqual([])
      expect(messages(result, 'warning').join('\n')).not.toContain('world-map')
    })

    it.each([
      ['入り口がない', withMap({ m: map(['cave']) }), 'エリア forest の入り口がありません'],
      [
        'order の順でない',
        withMap({ m: map(['cave', 'forest']) }, [AREA, second]),
        'order の順に並んでいません',
      ],
      ['地図が2つ', withMap({ a: map(['forest']), b: map(['forest']) }), '地図は1つだけ置きます'],
      [
        'タイルが mapTile でない',
        withMap({ m: map(['forest'], { tiles: ['forest-battle'] }) }),
        'mapTile を書きます',
      ],
      [
        '入り口のタイルが範囲の外',
        withMap({ m: map(['forest'], { spots: [{ area: 'forest', tile: 1, x: 0.5, y: 0.5 }] }) }),
        'タイルの範囲（0〜0）の外',
      ],
      [
        '道の本数が合わない',
        withMap({ m: map(['forest', 'cave'], { road: [] }) }),
        '道は入り口の数 − 1',
      ],
      [
        '道の点のタイルが範囲の外',
        withMap({ m: map(['forest', 'cave'], { road: [[{ tile: 2, x: 0, y: 0 }]] }) }),
        'road[0][0]',
      ],
      [
        '跳ねるザコの点のタイルが範囲の外（M14 の D15）',
        withMap({
          m: map(['forest'], {
            spots: [
              { area: 'forest', tile: 0, x: 0.5, y: 0.5, critters: [{ tile: 3, x: 0, y: 0 }] },
            ],
          }),
        }),
        'critters[0]',
      ],
      [
        '動きのタイルが範囲の外（M14 の D15）',
        withMap({ m: map(['forest'], { ambient: [{ kind: 'snow', tile: 1, x: 0, y: 0 }] }) }),
        'ambient[0]',
      ],
      [
        '雲がない（M14 の D13）',
        withMap({ m: map(['forest'], { clouds: ['no-cloud'] }) }),
        '背景 no-cloud がありません',
      ],
      [
        '雲が mapCloud でない',
        withMap({ m: map(['forest'], { clouds: ['world-map-1'] }) }),
        'mapCloud を書きます',
      ],
      [
        '紋章が mapEmblem でない（M14 の D16）',
        withMap({
          m: map(['forest'], {
            spots: [{ area: 'forest', tile: 0, x: 0.5, y: 0.5, emblem: 'world-map-1' }],
          }),
        }),
        'mapEmblem を書きます',
      ],
      [
        '錠がない（M14 の D16）',
        withMap({ m: map(['forest'], { lock: 'no-lock' }) }),
        '背景 no-lock がありません',
      ],
    ])('%s はエラー', (_label, content, expected) => {
      expect(messages(parse(content), 'error').join('\n')).toContain(expected)
    })
  })

  it('使われていない絵の組と背景は警告', () => {
    const result = parse(
      withArt(
        { ...ART, monsters: { ...ART.monsters, extra: { aspect: 1 } } },
        't1',
        { battle: 'forest-battle' },
        // 道の絵を使わないステージ（M13 の D1：道の絵はステージの field）
        null,
      ),
    )
    expect(messages(result, 'error')).toEqual([])
    const warnings = messages(result, 'warning').join('\n')
    expect(warnings).toContain('art.json monsters.extra')
    expect(warnings).toContain('art.json backdrops.forest-field-1')
  })
})

describe('parseContent：エラー', () => {
  const cases: readonly [string, RawContent, string][] = [
    [
      '1 スキーマ（問題）',
      raw({ questionFiles: { ikimono: [{ id: 'x' }] } }),
      'questions/ikimono.json[0]',
    ],
    ['1 スキーマ（モンスター）', raw({ monsters: [{ id: 't1' }] }), 'monsters.json[0]'],
    ['1 スキーマ（retired-ids）', raw({ retiredIds: [1] }), 'retired-ids.json[0]'],
    ['2 ファイル名がジャンルでない', raw({ questionFiles: { anime: [] } }), 'questions/anime.json'],
    ['2 さんすうのファイル', raw({ questionFiles: { sansu: [] } }), '自動生成'],
    [
      '3 genre とファイル名の食い違い',
      raw({ questionFiles: { rika: [question('rika-0001', { genre: 'chiri' })] } }),
      'ファイルのジャンル',
    ],
    [
      '3 ID の形式',
      raw({ questionFiles: { rika: [question('rika-0001', { id: 'rika-1' })] } }),
      'rika-0001」の形',
    ],
    [
      '4 ID の重複',
      raw({
        questionFiles: { rika: [question('rika-0001'), question('rika-0001', { text: 'b' })] },
      }),
      'ID が重複',
    ],
    ['4 retired の再利用', raw({ retiredIds: ['rika-0001'] }), 'retired-ids.json'],
    [
      '5 1問ごとの検査',
      raw({ questionFiles: { rika: [question('rika-0001', { correct: 'い' })] } }),
      '同じもの',
    ],
    [
      '7 モンスター ID の重複',
      withMonsters([...MONSTERS, monster('t1', 'ikimono')]),
      'モンスターの ID が重複',
    ],
    [
      '7 エリアの order の重複',
      raw({
        areas: [
          AREA,
          {
            ...AREA,
            id: 'sea',
            stages: [
              {
                zakoCount: 1,
                monsterIds: ['x'],
                missions: [
                  { kind: 'noMiss' },
                  { kind: 'quick', questions: 9 },
                  { kind: 'combo', combo: 2 },
                ],
              },
            ],
            bossId: 'y',
          },
        ],
      }),
      'order 1 が重複',
    ],
    [
      '7 エリア ID の重複',
      raw({
        areas: [
          AREA,
          {
            ...AREA,
            order: 2,
            stages: [
              {
                zakoCount: 1,
                monsterIds: ['x'],
                missions: [
                  { kind: 'noMiss' },
                  { kind: 'quick', questions: 9 },
                  { kind: 'combo', combo: 2 },
                ],
              },
            ],
            bossId: 'y',
          },
        ],
      }),
      'エリアの ID が重複',
    ],
    [
      '8 ないモンスター',
      withArea({
        stages: [
          ...AREA.stages,
          {
            zakoCount: 1,
            monsterIds: ['zzz'],
            missions: [
              { kind: 'noMiss' },
              { kind: 'quick', questions: 9 },
              { kind: 'combo', combo: 2 },
            ],
          },
        ],
      }),
      'zzz',
    ],
    ['8 ないボス', withArea({ bossId: 'zzz' }), 'zzz'],
    [
      '8 ボスがザコにも入っている',
      withArea({
        stages: [
          ...AREA.stages,
          {
            zakoCount: 1,
            monsterIds: ['boss'],
            missions: [
              { kind: 'noMiss' },
              { kind: 'quick', questions: 9 },
              { kind: 'combo', combo: 2 },
            ],
          },
        ],
      }),
      'ボス boss が',
    ],
    [
      '9 2つのエリアに出る',
      raw({
        areas: [
          AREA,
          {
            ...AREA,
            id: 'sea',
            order: 2,
            tutorialMonsterId: undefined,
            stages: [
              {
                zakoCount: 1,
                monsterIds: ['t2'],
                missions: [
                  { kind: 'noMiss' },
                  { kind: 'quick', questions: 9 },
                  { kind: 'combo', combo: 2 },
                ],
              },
            ],
          },
        ],
      }),
      'エリア forest にも出ます',
    ],
    ['9 どこにも出ない', withMonsters([...MONSTERS, monster('lonely', 'rika')]), 'どのエリアにも'],
    [
      '10 チュートリアルのザコがステージ1にいない',
      withArea({ tutorialMonsterId: 'boss' }),
      'ステージ1の monsterIds にありません',
    ],
    [
      '10 チュートリアルのザコがステージ2にしかいない（M13 の D1）',
      withArea({
        stages: [
          {
            zakoCount: 2,
            monsterIds: ['t2', 'o1'],
            missions: [
              { kind: 'noMiss' },
              { kind: 'quick', questions: 9 },
              { kind: 'combo', combo: 2 },
            ],
          },
          {
            zakoCount: 2,
            monsterIds: ['t1', 'o2', 'o3'],
            missions: [
              { kind: 'noMiss' },
              { kind: 'quick', questions: 9 },
              { kind: 'combo', combo: 2 },
            ],
          },
        ],
      }),
      'ステージ1の monsterIds にありません',
    ],
    ['ステージがない', withArea({ stages: [] }), 'stages'],
    [
      '10 チュートリアルのザコの弱点がテーマでない',
      withArea({
        tutorialMonsterId: 'o1',
        stages: [
          {
            zakoCount: 2,
            monsterIds: ['t1', 'o1'],
            missions: [
              { kind: 'noMiss' },
              { kind: 'quick', questions: 9 },
              { kind: 'combo', combo: 2 },
            ],
          },
          {
            zakoCount: 2,
            monsterIds: ['t2', 'o2', 'o3'],
            missions: [
              { kind: 'noMiss' },
              { kind: 'quick', questions: 9 },
              { kind: 'combo', combo: 2 },
            ],
          },
        ],
      }),
      'テーマではありません',
    ],
    [
      '11 最初のエリアに tutorialMonsterId がない',
      withArea({ tutorialMonsterId: undefined }),
      'tutorialMonsterId が必要',
    ],
    [
      '17 モンスター名の記法の誤り',
      withMonsters(replaceMonster('t1', { name: '{キノ|' })),
      'monsters.json t1 name',
    ],
    ['17 エリア名の記法の誤り', withArea({ name: 'はじまりの{森}' }), 'areas.json forest name'],
  ]

  for (const [label, content, expected] of cases) {
    it(label, () => {
      const result = parse(content)
      expect(result.content).toBeNull()
      const errors = messages(result, 'error')
      expect(
        errors.some((m) => m.includes(expected)),
        errors.join('\n'),
      ).toBe(true)
    })
  }
})

describe('parseContent：目安 Lv（guide。M25 の D6）', () => {
  const guided = (first: unknown, second: unknown) =>
    withArea({
      stages: AREA.stages.map((stage, i) => ({ ...stage, guide: i === 0 ? first : second })),
    })

  it('値は省いてよい。あるときは手前より下がらなければ通る', () => {
    expect(messages(parse(raw()), 'error')).toEqual([])
    const ok = parse(
      guided({ relaxed: 2, normal: 3, challenge: 3 }, { relaxed: 2, normal: 4, challenge: 5 }),
    )
    expect(messages(ok, 'error')).toEqual([])
    expect(ok.content?.areas[0]?.stages[1]?.guide).toEqual({ relaxed: 2, normal: 4, challenge: 5 })
    // 片方のステージだけでもよい
    expect(
      messages(parse(guided(undefined, { relaxed: 1, normal: 1, challenge: 1 })), 'error'),
    ).toEqual([])
  })

  it('奥のステージで下がる・Lv の上限を越える・欠けた難易度はエラー', () => {
    const down = parse(
      guided({ relaxed: 5, normal: 5, challenge: 5 }, { relaxed: 4, normal: 5, challenge: 5 }),
    )
    expect(messages(down, 'error').join('\n')).toContain(
      'relaxed の目安 Lv 4 が、手前の forest stages[0]（5）より下がっています',
    )
    const over = parse(
      guided({ relaxed: 1, normal: 1, challenge: BALANCE.expTable.length + 1 }, undefined),
    )
    expect(messages(over, 'error').join('\n')).toContain('challenge の目安 Lv')
    const missing = parse(guided({ relaxed: 1, normal: 1 }, undefined))
    expect(missing.content).toBeNull()
  })

  it('エリアをまたいでも、地図の順（order）で奥ほど下がらない', () => {
    const second = {
      ...AREA,
      id: 'sea',
      order: 2,
      tutorialMonsterId: undefined,
      stages: [
        {
          zakoCount: 1,
          monsterIds: ['o3'],
          missions: AREA.stages[0]?.missions,
          guide: { relaxed: 1, normal: 9, challenge: 9 },
        },
      ],
      bossId: 'o2',
    }
    const first = {
      ...AREA,
      stages: AREA.stages.map((stage) => ({
        ...stage,
        monsterIds: stage.monsterIds.filter((id) => id !== 'o3' && id !== 'o2'),
        guide: { relaxed: 3, normal: 3, challenge: 3 },
      })),
    }
    const result = parse(raw({ areas: [second, first] }))
    expect(messages(result, 'error').join('\n')).toContain('relaxed の目安 Lv 1 が、手前の forest')
  })
})

describe('parseContent：警告（content は返す）', () => {
  const cases: readonly [string, RawContent, string][] = [
    [
      '5 記法の外の漢字',
      raw({ questionFiles: { rika: [question('rika-0001', { text: '山は？' })] } }),
      'ふりがなのない漢字',
    ],
    [
      '6 問題文の重複（正規化して一致）',
      raw({
        questionFiles: {
          rika: [
            question('rika-0001', { text: 'ＡＢ？' }),
            question('rika-0002', { text: 'AB ？' }),
          ],
        },
      }),
      'rika-0001 と同じ',
    ],
    [
      '12 テーマ弱点が多すぎる',
      withMonsters(replaceMonster('o1', { weakness: 'ikimono' })),
      'テーマを弱点にするザコが 3/5',
    ],
    [
      '12 テーマ弱点が少なすぎる',
      withMonsters(replaceMonster('t2', { weakness: 'chiri' })),
      'テーマを弱点にするザコが 1/5',
    ],
    [
      '13 ボスの弱点がテーマ',
      withMonsters(replaceMonster('boss', { weakness: 'ikimono' })),
      'ボス boss の弱点',
    ],
    [
      '14 テーマ以外の弱点のかたより',
      withMonsters(replaceMonster('o2', { weakness: 'rika' })),
      'rika に 2 種',
    ],
    [
      '15 ボスの攻撃力が、3匹ぶんの レベルごとの最大HPの増え（18）を越える（M15 の D5・M19 の N17。全エリアのボス）',
      withMonsters(replaceMonster('boss', { attack: 19 })),
      'ボス boss の攻撃力（19）',
    ],
    ['16 Lv2 の必要経験値', withMonsters(replaceMonster('t1', { exp: 3 })), 'Lv2 の必要経験値'],
    [
      'ステージのザコの種類が zakoCount より少ない（M13 の D1）',
      withArea({
        stages: [
          {
            zakoCount: 3,
            monsterIds: ['t1', 't2'],
            missions: [
              { kind: 'noMiss' },
              { kind: 'quick', questions: 9 },
              { kind: 'combo', combo: 2 },
            ],
          },
          {
            zakoCount: 2,
            monsterIds: ['o1', 'o2', 'o3'],
            missions: [
              { kind: 'noMiss' },
              { kind: 'quick', questions: 9 },
              { kind: 'combo', combo: 2 },
            ],
          },
        ],
      }),
      '同じザコが重なります',
    ],
    [
      '17 説明文の記法の外の漢字',
      withMonsters(replaceMonster('t1', { description: '森にいる' })),
      'monsters.json t1 description',
    ],
    [
      '17 ぬしの8文字の名前は長い',
      withMonsters(replaceMonster('boss', { name: 'アイウエオカキク' })),
      '名前が長すぎます',
    ],
    [
      '17 モンスター名が長い',
      withMonsters(replaceMonster('t1', { name: 'アイウエオカキ' })),
      '名前が長すぎます',
    ],
    [
      '17 モンスターの説明文が長い',
      withMonsters(replaceMonster('t1', { description: 'あ'.repeat(46) })),
      '説明文が長すぎます',
    ],
  ]

  for (const [label, content, expected] of cases) {
    it(label, () => {
      const result = parse(content)
      expect(messages(result, 'error')).toEqual([])
      expect(result.content).not.toBeNull()
      const warnings = messages(result, 'warning')
      expect(
        warnings.some((m) => m.includes(expected)),
        warnings.join('\n'),
      ).toBe(true)
    })
  }

  it('ボスの攻撃力が 6 以下なら、割り切れなくても警告しない（M15 の D5。割り切れる決まりを外した）', () => {
    const result = parse(withMonsters(replaceMonster('boss', { attack: 4 })))
    expect(messages(result, 'warning')).toEqual([])
  })

  it('ためる攻撃（charge）は、ランク3より前のエリアではボスだけ。ザコに付けるとエラー（M15 の D2）', () => {
    expect(
      messages(parse(withMonsters(replaceMonster('boss', { charge: true }))), 'error'),
    ).toEqual([])
    const zako = messages(parse(withMonsters(replaceMonster('t1', { charge: true }))), 'error')
    expect(zako.join('\n')).toContain('t1 に charge があります')
  })

  it('ランク3から先のエリア（図書館から）は、ザコにも charge を付けてよい（M28 の Q4）', () => {
    const late = withMonsters(replaceMonster('t1', { charge: true }), { order: 9 })
    expect(messages(parse(late), 'error').filter((m) => m.includes('charge'))).toEqual([])
    // 境目は BALANCE の zakoFromRank で決まる
    const stricter = {
      ...BALANCE,
      bossCharge: { ...BALANCE.bossCharge, zakoFromRank: 4 },
    }
    expect(messages(parse(late, stricter), 'error').join('\n')).toContain('t1 に charge があります')
  })

  it('レアにも charge は付けられない（M16 で検査を広げた。ランク3から先のエリアでも）', () => {
    const rare = monster('r1', 'rika', { charge: true })
    for (const order of [1, 9]) {
      const result = parse(withMonsters([...MONSTERS, rare], { rareMonsterId: 'r1', order }))
      expect(messages(result, 'error').join('\n')).toContain('r1 に charge があります')
    }
  })
})

describe('parseContent：レアモンスター（M16 の D3）', () => {
  const rare = monster('r1', 'rika', { exp: 18 })

  it('ステージに出ないレアは、エリアの rareMonsterId で使われていればエラーにならない', () => {
    const result = parse(withMonsters([...MONSTERS, rare], { rareMonsterId: 'r1' }))
    expect(messages(result, 'error')).toEqual([])
    expect(messages(result, 'warning')).toEqual([])
  })

  it('レアは弱点の割合（4.9）に数えない', () => {
    // テーマ（いきもの）以外の弱点のレアを足しても、割合の警告が変わらない
    const result = parse(
      withMonsters([...MONSTERS, monster('r1', 'nazonazo')], { rareMonsterId: 'r1' }),
    )
    expect(messages(result, 'warning')).toEqual([])
  })

  it('monsters.json にないレアはエラー', () => {
    const result = parse(withArea({ rareMonsterId: 'nai' }))
    expect(messages(result, 'error').join('\n')).toContain(
      'レアモンスター nai が monsters.json にありません',
    )
  })

  it('エリアのザコ・ボスをレアにするとエラー', () => {
    expect(messages(parse(withArea({ rareMonsterId: 'o1' })), 'error').join('\n')).toContain(
      'レアモンスター o1 が、エリア forest のザコかボスにもなっています',
    )
    expect(messages(parse(withArea({ rareMonsterId: 'boss' })), 'error').join('\n')).toContain(
      'レアモンスター boss が、エリア forest のザコかボスにもなっています',
    )
  })

  it('ほかのエリアのザコをレアにするとエラー', () => {
    const other = {
      ...AREA,
      id: 'cave',
      order: 2,
      tutorialMonsterId: undefined,
      stages: [{ ...AREA.stages[0], monsterIds: ['c1', 'c2'] }],
      bossId: 'cboss',
      rareMonsterId: 't1',
    }
    const ms = [
      ...MONSTERS,
      monster('c1', 'ikimono'),
      monster('c2', 'ikimono'),
      monster('cboss', 'sansu', { hp: 16, attack: 3 }),
    ]
    const result = parse(raw({ monsters: ms, areas: [AREA, other] }))
    expect(messages(result, 'error').join('\n')).toContain(
      'レアモンスター t1 が、エリア forest のザコかボスにもなっています',
    )
  })

  it('同じレアを2つのエリアで使うとエラー', () => {
    const other = {
      ...AREA,
      id: 'cave',
      order: 2,
      tutorialMonsterId: undefined,
      stages: [{ ...AREA.stages[0], monsterIds: ['c1', 'c2'] }],
      bossId: 'cboss',
      rareMonsterId: 'r1',
    }
    const ms = [
      ...MONSTERS,
      rare,
      monster('c1', 'ikimono'),
      monster('c2', 'ikimono'),
      monster('cboss', 'sansu', { hp: 16, attack: 3 }),
    ]
    const result = parse(raw({ monsters: ms, areas: [{ ...AREA, rareMonsterId: 'r1' }, other] }))
    expect(messages(result, 'error').join('\n')).toContain(
      'レアモンスター r1 が、エリア forest のレアにもなっています',
    )
  })

  it('レアの弱点のジャンルに問題がなければ、遊べない理由に出る（computeReadiness）', () => {
    const result = parse(
      withMonsters([...MONSTERS, monster('r1', 'eigo')], { rareMonsterId: 'r1' }),
    )
    expect(result.readiness.join('\n')).toContain('r1')
  })

  it('弱点の割合の範囲は balance で差し替えられる', () => {
    const balance: Balance = {
      ...BALANCE,
      contentRules: { themeWeaknessRatio: { min: 0.5, max: 0.6 } },
    }
    expect(messages(parse(raw(), balance), 'warning')).toHaveLength(1)
  })
})

describe('parseContent：準備状況（readiness）', () => {
  it('弱点のジャンルに問題がなければ知らせる（さんすうは自動生成なので知らせない）', () => {
    const { readiness, issues } = parse(raw())
    expect(issues).toEqual([])
    expect(readiness).toEqual([
      'forest: 弱点のジャンル rekishi の問題がありません（o2 の弱点を突けません）',
      'forest: 弱点のジャンル tabemono の問題がありません（boss の弱点を突けません）',
    ])
  })

  it('チュートリアルの1問目（テーマのジャンルの★1）がなければ知らせる', () => {
    const { readiness } = parse(
      raw({ questionFiles: { ikimono: [question('ikimono-0001', { stars: 2 })] } }),
    )
    expect(readiness).toContain('forest: チュートリアルの1問目（ikimono の★1）の問題がありません')
  })
})
