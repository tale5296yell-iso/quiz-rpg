// 絵の加工の計算・ファイルの検査・設定の形のテスト（M8 の C4・C5・C7）。sharp は使わない。

import { describe, expect, it } from 'vitest'
import type { ArtCatalog } from '../src/data/schema.ts'
import type { ArtFile } from './lib/art-files.ts'
import { checkArtFiles } from './lib/art-files.ts'
import {
  cropImage,
  diffOutside,
  ellipseRegion,
  expandRect,
  fitSize,
  keyOut,
  keyOutGlow,
  keyPixel,
  opaqueBounds,
  polygonRegion,
  type RgbaImage,
  rectContains,
  remapPoint,
  unionRect,
  webpSize,
} from './lib/art-image.ts'
import { formatCatalogJson } from './lib/art-json.ts'
import { DIFF_WARN_RATIO, GLOW_ALPHA, MAX_IMAGE_BYTES } from './lib/art-limits.ts'
import {
  checkManifest,
  layerOutputName,
  ManifestSchema,
  manifestLayers,
} from './lib/art-manifest.ts'

const BLUE = [0, 80, 255] as const
const RED = [220, 60, 50] as const
const GREEN = [0, 255, 0] as const

/** 青い背景（background で変えられる）に、長方形（x, y, w, h）を塗った絵 */
function picture(
  width: number,
  height: number,
  boxes: readonly { x: number; y: number; w: number; h: number; color?: readonly number[] }[],
  background: readonly number[] = BLUE,
): RgbaImage {
  const data = new Uint8Array(width * height * 4)
  for (let i = 0; i < width * height; i++) data.set([...background, 255], i * 4)
  for (const box of boxes) {
    for (let y = box.y; y < box.y + box.h; y++) {
      for (let x = box.x; x < box.x + box.w; x++)
        data.set([...(box.color ?? RED), 255], (y * width + x) * 4)
    }
  }
  return { width, height, data }
}

describe('切り抜き', () => {
  it('青い背景は透明、青くない色は不透明（試作の keyout.ps1 と同じ式）', () => {
    expect(keyPixel(...BLUE).alpha).toBe(0)
    expect(keyPixel(...RED).alpha).toBe(255)
    // k = b − max(r, g) = 90 → 1 − (90 − 50) / 80 = 0.5
    expect(keyPixel(100, 60, 190).alpha).toBe(128)
  })

  it('ふちの青みを抜く（b を max(r, g) まで下げる）', () => {
    expect(keyPixel(100, 60, 190).b).toBe(100)
    expect(keyPixel(...RED).b).toBe(50)
  })

  it('入力を書き換えない', () => {
    const image = picture(4, 4, [])
    const before = new Uint8Array(image.data)
    keyOut(image)
    expect(image.data).toEqual(before)
  })
})

describe('光のふちのある絵の切り抜き（manifest の glow）', () => {
  const GOLD = [255, 226, 150] as const
  /** 背景の青に、金を share（0〜1）だけ混ぜた色 */
  const mixed = (share: number) => BLUE.map((c, i) => Math.round(c + ((GOLD[i] ?? 0) - c) * share))
  /** 60×60。体（24〜39）のまわりを、半分透けた金の光（20〜43）が囲む。体の中に青みの点が1つ。左上の16pxは背景だけ */
  const image = picture(60, 60, [
    { x: 20, y: 20, w: 24, h: 24, color: mixed(0.5) },
    { x: 24, y: 24, w: 16, h: 16 },
    { x: 32, y: 32, w: 1, h: 1, color: mixed(0.5) },
  ])
  const at = (img: RgbaImage, x: number, y: number) => [
    ...img.data.subarray((y * img.width + x) * 4, (y * img.width + x) * 4 + 4),
  ]

  it('光は、青を取り除いて金色の半透明になる。背景は透明、体はそのまま', () => {
    const out = keyOutGlow(image, '#ffe296')
    const [r, g, b, alpha] = at(out, 22, 22)
    expect([r, g, b]).toEqual([...GOLD])
    expect(Math.abs((alpha ?? 0) - 128)).toBeLessThanOrEqual(2)
    expect(at(out, 2, 2)[3]).toBe(0)
    expect(at(out, 26, 26)).toEqual([...RED, 255])
  })

  it('体の中の色は、外とつながっていないので変えない（ふつうの切り抜きと同じ）', () => {
    expect(at(keyOutGlow(image, '#ffe296'), 32, 32)).toEqual(at(keyOut(image), 32, 32))
  })

  it('範囲は、薄い光まで含めて測れる（crop で光が切れるのに気づくため）', () => {
    const faint = keyOutGlow(
      picture(60, 60, [
        { x: 20, y: 20, w: 24, h: 24, color: mixed(0.2) },
        { x: 24, y: 24, w: 16, h: 16 },
      ]),
      '#ffe296',
    )
    expect(opaqueBounds(faint)).toEqual({ x: 24, y: 24, w: 16, h: 16 })
    expect(opaqueBounds(faint, GLOW_ALPHA)).toEqual({ x: 20, y: 20, w: 24, h: 24 })
  })
})

describe('緑の背景の切り抜き（manifest の key: green。M24）', () => {
  const at = (img: RgbaImage, x: number, y: number) => [
    ...img.data.subarray((y * img.width + x) * 4, (y * img.width + x) * 4 + 4),
  ]
  const BODY_BLUE = [40, 120, 230] as const
  const image = picture(
    10,
    10,
    [
      { x: 2, y: 2, w: 3, h: 3, color: BODY_BLUE },
      { x: 6, y: 6, w: 1, h: 1, color: [100, 190, 60] },
    ],
    GREEN,
  )

  it('緑の背景は透明に、青い体は不透明のまま残る', () => {
    const out = keyOut(image, 'green')
    expect(at(out, 0, 0)[3]).toBe(0)
    expect(at(out, 3, 3)).toEqual([...BODY_BLUE, 255])
  })

  it('ふちの緑みを抜く（g を max(r, b) まで下げる。k = 190 − 100 = 90 で半分透ける）', () => {
    const [r, g, b, alpha] = at(keyOut(image, 'green'), 6, 6)
    expect([r, g, b]).toEqual([100, 100, 60])
    expect(alpha).toBe(128)
  })

  it('青の絵は、key を書かないときと同じ（今の絵が1画素も変わらない）', () => {
    const blue = picture(6, 6, [{ x: 1, y: 1, w: 2, h: 2, color: [100, 60, 190] }])
    expect(keyOut(blue, 'blue').data).toEqual(keyOut(blue).data)
    expect(keyOutGlow(blue, '#ffe296', 'blue').data).toEqual(keyOutGlow(blue, '#ffe296').data)
  })

  it('光のふちも、緑の背景で金色の半透明になる', () => {
    const GOLD = [255, 226, 150] as const
    const mixed = GREEN.map((c, i) => Math.round(c + ((GOLD[i] ?? 0) - c) * 0.5))
    const glowing = picture(
      60,
      60,
      [
        { x: 20, y: 20, w: 24, h: 24, color: mixed },
        { x: 24, y: 24, w: 16, h: 16 },
      ],
      GREEN,
    )
    const out = keyOutGlow(glowing, '#ffe296', 'green')
    const [r, g, b, alpha] = at(out, 22, 22)
    expect([r, g, b]).toEqual([...GOLD])
    expect(Math.abs((alpha ?? 0) - 128)).toBeLessThanOrEqual(2)
    expect(at(out, 2, 2)[3]).toBe(0)
    expect(at(out, 26, 26)).toEqual([...RED, 255])
  })
})

describe('範囲', () => {
  it('不透明な部分を囲む長方形', () => {
    const keyed = keyOut(picture(10, 8, [{ x: 2, y: 3, w: 4, h: 2 }]))
    expect(opaqueBounds(keyed)).toEqual({ x: 2, y: 3, w: 4, h: 2 })
    expect(opaqueBounds(keyOut(picture(4, 4, [])))).toBeNull()
  })

  it('和・余白（絵の外に出さない）・包含', () => {
    const a = { x: 2, y: 2, w: 2, h: 2 }
    const b = { x: 5, y: 1, w: 1, h: 1 }
    expect(unionRect(a, b)).toEqual({ x: 2, y: 1, w: 4, h: 3 })
    expect(expandRect(a, 3, 6, 6)).toEqual({ x: 0, y: 0, w: 6, h: 6 })
    expect(rectContains({ x: 0, y: 0, w: 6, h: 6 }, a)).toBe(true)
    expect(rectContains(a, b)).toBe(false)
  })

  it('切り出しと縮小の大きさ', () => {
    const image = keyOut(picture(6, 6, [{ x: 1, y: 1, w: 2, h: 2 }]))
    const cut = cropImage(image, { x: 1, y: 1, w: 2, h: 2 })
    expect(cut.width).toBe(2)
    expect(cut.data[3]).toBe(255)
    expect(() => cropImage(image, { x: 5, y: 5, w: 3, h: 3 })).toThrow()
    expect(fitSize(1191, 1444, 720)).toEqual({ width: 594, height: 720 })
    expect(fitSize(100, 50, 720)).toEqual({ width: 100, height: 50 })
  })

  it('crop を広げたときの座標の直し', () => {
    expect(
      remapPoint([0.5, 0.5], { x: 10, y: 10, w: 100, h: 100 }, { x: 0, y: 0, w: 120, h: 120 }),
    ).toEqual([0.5, 0.5])
  })
})

describe('ずれの確認（C5）', () => {
  // 20×20 の体に、目（2×2）が2つ
  const body = { x: 2, y: 2, w: 16, h: 16 }
  const eyes = [
    { x: 6, y: 7, w: 2, h: 2, color: [20, 20, 20] },
    { x: 12, y: 7, w: 2, h: 2, color: [20, 20, 20] },
  ]
  const base = keyOut(picture(20, 20, [body, ...eyes]))
  const eyeRegion = ellipseRegion({ x: 0.5, y: 0.4, rx: 0.3, ry: 0.1 }, 1.5)

  it('目のまわりだけ変わった絵は、範囲の外の差が 0', () => {
    const blink = keyOut(picture(20, 20, [body]))
    const diff = diffOutside(base, blink, eyeRegion)
    expect(diff.changed).toBe(0)
    // 範囲で除かなければ、目の分が違う
    expect(diffOutside(base, blink, () => false).changed).toBe(8)
  })

  it('全体が1画素ずれた絵は、範囲の外で警告の割合を超える', () => {
    const shifted = keyOut(picture(20, 20, [{ ...body, x: 3 }, ...eyes]))
    const diff = diffOutside(base, shifted, eyeRegion)
    expect(diff.changed / diff.total).toBeGreaterThan(DIFF_WARN_RATIO)
    expect(diff.bounds).not.toBeNull()
  })

  it('腕の多角形（広げた範囲）の中の差は数えない', () => {
    const withArm = keyOut(picture(20, 20, [body, { x: 18, y: 4, w: 2, h: 6 }]))
    const noArm = keyOut(picture(20, 20, [body]))
    const arm = polygonRegion(
      [
        [0.9, 0.2],
        [1, 0.2],
        [1, 0.5],
        [0.9, 0.5],
      ],
      0.05,
      1,
    )
    expect(diffOutside(withArm, noArm, arm).changed).toBe(0)
    expect(diffOutside(withArm, noArm, () => false).changed).toBe(12)
  })

  it('大きさが違う絵は比べない', () => {
    expect(() => diffOutside(base, keyOut(picture(10, 10, [])), eyeRegion)).toThrow()
  })
})

describe('WebP の大きさの読み取り', () => {
  const riff = (chunk: string, body: number[]) => {
    const bytes = new Uint8Array(30 + body.length)
    bytes.set(
      [...'RIFF'].map((c) => c.charCodeAt(0)),
      0,
    )
    bytes.set(
      [...'WEBP'].map((c) => c.charCodeAt(0)),
      8,
    )
    bytes.set(
      [...chunk].map((c) => c.charCodeAt(0)),
      12,
    )
    bytes.set(body, 16)
    return bytes
  }

  it('VP8X（透明つき）', () => {
    // 幅 594 − 1 = 593 = 0x251、高さ 720 − 1 = 719 = 0x2CF（24〜29バイト目）
    const body = new Array(14).fill(0)
    body.splice(8, 6, 0x51, 0x02, 0x00, 0xcf, 0x02, 0x00)
    expect(webpSize(riff('VP8X', body))).toEqual({ width: 594, height: 720 })
  })

  it('VP8（不透明）', () => {
    const body = new Array(14).fill(0)
    // 26〜29バイト目：幅 1050、高さ 1400（下位14ビット）
    body.splice(10, 4, 1050 & 0xff, 1050 >> 8, 1400 & 0xff, 1400 >> 8)
    expect(webpSize(riff('VP8 ', body))).toEqual({ width: 1050, height: 1400 })
  })

  it('WebP でなければ null', () => {
    expect(webpSize(new Uint8Array(40))).toBeNull()
  })
})

describe('ファイルの検査（C7）', () => {
  const catalog: ArtCatalog = {
    monsters: {
      kinokon: { aspect: 0.825, eyes: { x: 0.5, y: 0.5, rx: 0.1, ry: 0.1 } },
    },
    backdrops: {
      'forest-battle': { kind: 'battle', aspect: 0.75, focusY: 0.4 },
      'world-map-1': { kind: 'mapTile', aspect: 0.5625, widths: [1530, 960] },
      'world-map': {
        kind: 'map',
        tiles: ['world-map-1'],
        overlap: 0.07,
        spots: [{ area: 'forest', tile: 0, x: 0.2, y: 0.9 }],
        road: [],
      },
    },
  }
  const file = (name: string, patch: Partial<ArtFile> = {}): ArtFile => ({
    name,
    bytes: 40_000,
    size: { width: 594, height: 720 },
    ...patch,
  })
  const ok = [
    file('monsters/kinokon'),
    file('monsters/kinokon-blink'),
    file('backdrops/forest-battle', { size: { width: 1050, height: 1400 } }),
    file('backdrops/world-map-1', { size: { width: 1530, height: 2720 }, bytes: 450_000 }),
    file('backdrops/world-map-1@960', { size: { width: 960, height: 1707 } }),
  ]

  it('そろっていれば、エラーも警告もない', () => {
    expect(checkArtFiles(catalog, ok)).toEqual({ errors: [], warnings: [] })
  })

  it.each([
    [
      '目を閉じた版がない',
      ok.filter((f) => f.name !== 'monsters/kinokon-blink'),
      'kinokon-blink.webp: ファイルがありません',
    ],
    [
      '背景がない',
      ok.filter((f) => !f.name.startsWith('backdrops')),
      'forest-battle.webp: ファイルがありません',
    ],
    [
      '縦横比が正しくても小さい背景は検出する',
      ok.map((f) =>
        f.name === 'backdrops/forest-battle' ? { ...f, size: { width: 414, height: 552 } } : f,
      ),
      '道中・戦闘の背景は幅600px',
    ],
    [
      '背景の aspect が絵と合わない',
      ok.map((f) =>
        f.name === 'backdrops/forest-battle' ? { ...f, size: { width: 1400, height: 1400 } } : f,
      ),
      'backdrops.forest-battle.aspect',
    ],
    [
      '大きすぎる',
      [...ok.slice(1), file('monsters/kinokon', { bytes: MAX_IMAGE_BYTES + 1 })],
      '大きすぎます',
    ],
    [
      '組の絵の大きさが違う',
      [ok[0], file('monsters/kinokon-blink', { size: { width: 600, height: 720 } }), ok[2]].filter(
        (f): f is ArtFile => f !== undefined,
      ),
      '組の絵の大きさが違います',
    ],
    [
      'aspect が絵と合わない',
      ok.map((f) =>
        f.name.startsWith('monsters') ? { ...f, size: { width: 720, height: 720 } } : f,
      ),
      'aspect: 0.825 が絵',
    ],
    [
      '地図のタイルの小さい幅がない',
      ok.filter((f) => f.name !== 'backdrops/world-map-1@960'),
      'world-map-1@960.webp: ファイルがありません',
    ],
    [
      '地図のタイルの幅が widths と違う',
      ok.map((f) =>
        f.name === 'backdrops/world-map-1@960' ? { ...f, size: { width: 900, height: 1600 } } : f,
      ),
      '幅が 900px です',
    ],
    [
      '地図のタイルが上限を超える',
      ok.map((f) => (f.name === 'backdrops/world-map-1' ? { ...f, bytes: 500_001 } : f)),
      '大きすぎます',
    ],
    [
      'WebP として読めない',
      [...ok.slice(1), file('monsters/kinokon', { size: null })],
      'WebP として読めません',
    ],
  ])('%s はエラー', (_label, files, expected) => {
    expect(checkArtFiles(catalog, files).errors.join('\n')).toContain(expected)
  })

  it('絵があるのに地図がなければエラー（M10 の D1）', () => {
    const { 'world-map': _map, ...rest } = catalog.backdrops
    const files = ok.filter((f) => f.name !== 'backdrops/world-map')
    const errors = checkArtFiles({ ...catalog, backdrops: rest }, files).errors
    expect(errors.some((e) => e.includes('地図'))).toBe(true)
    expect(checkArtFiles({ monsters: {}, backdrops: {} }, []).errors).toEqual([])
  })

  it('使われていない絵は警告', () => {
    expect(checkArtFiles(catalog, [...ok, file('monsters/old')]).warnings.join('\n')).toContain(
      'monsters/old.webp',
    )
  })
})

describe('加工の設定（manifest）', () => {
  const manifest = {
    monsters: [
      {
        set: 'kumagon',
        base: 'kumagon.jpg',
        blink: 'kumagon-blink.jpg',
        noarms: 'kumagon-noarms.jpg',
        crop: [1, 2, 3, 4],
      },
    ],
    backdrops: [{ name: 'forest-battle', raw: 'bg-battle-forest.jpg' }],
  }

  it('組の絵と出力の名前', () => {
    const parsed = ManifestSchema.parse(manifest)
    const entry = parsed.monsters[0]
    expect(entry && manifestLayers(entry).map((l) => layerOutputName(entry.set, l.kind))).toEqual([
      'kumagon',
      'kumagon-blink',
      'kumagon-noarms',
    ])
  })

  it.each([
    ['知らないキー', { ...manifest, extra: 1 }],
    ['crop の幅が 0', { ...manifest, monsters: [{ ...manifest.monsters[0], crop: [0, 0, 0, 4] }] }],
    ['元の絵のファイル名に大文字', { ...manifest, backdrops: [{ name: 'a', raw: 'A.jpg' }] }],
    [
      'region の幅が 0（M14 の D16）',
      {
        ...manifest,
        backdrops: [{ name: 'a', raw: 'a.jpg', cutout: true, region: [0, 0, 0, 10] }],
      },
    ],
  ])('%s はエラー', (_label, value) => {
    expect(ManifestSchema.safeParse(value).success).toBe(false)
  })

  it('1枚の絵の一部を切り抜く（紋章。M14 の D16）', () => {
    const parsed = ManifestSchema.parse({
      ...manifest,
      backdrops: [
        {
          name: 'emblem-forest',
          raw: 'map-emblems-1.jpg',
          cutout: true,
          region: [0, 0, 1000, 1000],
        },
      ],
    })
    expect(parsed.backdrops[0]?.region).toEqual([0, 0, 1000, 1000])
  })

  it('絵を回す設定（rotate）は、1枚から何体も切り出す設定（clipX）と一緒に使わない', () => {
    const ray = { set: 'eigon', base: 'eigon.jpg', rotate: -10 }
    const only = (monster: object) =>
      checkManifest(ManifestSchema.parse({ monsters: [monster], backdrops: [] }))
    expect(only(ray)).toEqual([])
    expect(only({ ...ray, clipX: [0, 900] })).toEqual([
      'monsters eigon: rotate は clipX と一緒に使いません',
    ])
  })

  it('名前の重なり', () => {
    const parsed = ManifestSchema.parse({
      ...manifest,
      backdrops: [...manifest.backdrops, ...manifest.backdrops],
    })
    expect(checkManifest(parsed)).toEqual(['backdrops forest-battle: 名前が重なっています'])
  })
})

describe('art.json の書き方', () => {
  it('数の配列は1行、物は字下げ', () => {
    expect(formatCatalogJson({ a: { p: [0.5, 1], q: [[0, 1]] }, e: [] })).toBe(
      '{\n  "a": {\n    "p": [0.5, 1],\n    "q": [\n      [0, 1]\n    ]\n  },\n  "e": []\n}\n',
    )
  })
})
