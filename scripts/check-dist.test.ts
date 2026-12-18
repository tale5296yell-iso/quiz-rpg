import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  MAX_AREA_BACKDROP_BYTES,
  MAX_IMAGE_BYTES,
  MAX_MAP_TILE_BYTES,
  MAX_MEDIA_TOTAL_BYTES,
  MAX_PRECACHE_BYTES,
} from './lib/art-limits.ts'
import {
  areaBackdropRoute,
  checkDist,
  checkPwa,
  containsText,
  DEV_MARKERS,
  DEV_MARKERS_BY_FILE,
  entryChunkPaths,
  hasImmutableAssets,
  hasNoindex,
  isMapTilePath,
  MAX_CHUNK_BYTES,
  precacheUrls,
  STORY_MARKERS,
  STORY_MARKERS_BY_FILE,
  TEST_ONLY_MARKERS,
} from './lib/check-dist.ts'
import {
  AREA_BACKDROPS_CACHE,
  AREA_BACKDROPS_MAX_ENTRIES,
  DEFERRED_BACKDROP_AREA_IDS,
  DEFERRED_BACKDROP_URL,
  deferredBackdropArea,
  isPrecacheExempt,
  MAX_PWA_ICON_BYTES,
} from './lib/pwa-files.ts'

const NOINDEX = '<meta name="robots" content="noindex, nofollow" />'
const INDEX = `${NOINDEX}<script type="module" crossorigin src="/assets/index-abc.js"></script>`
const HEADERS = '/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n'

const base = {
  indexHtml: INDEX,
  fixtureMarkers: ['てすと：いきもの'],
  devMarkers: ['じぶんの HP を 1'],
  headersFile: HEADERS,
}

describe('containsText', () => {
  it('そのままの文字列と、\\uXXXX に逃がした文字列の両方を見つける', () => {
    expect(containsText('a="てすと"', 'てすと')).toBe(true)
    expect(containsText('a="\\u3066\\u3059\\u3068"', 'てすと')).toBe(true)
    expect(containsText('a="\\u3066\\u3059\\u3068 HP"', 'てすと HP')).toBe(true)
    expect(containsText('a="ほか"', 'てすと')).toBe(false)
  })
})

describe('物語（M22。本番の dist にも入れる。Q7）', () => {
  it('目印は、それぞれのファイルに本当にある', () => {
    for (const [file, markers] of Object.entries(STORY_MARKERS_BY_FILE)) {
      const source = readFileSync(resolve(import.meta.dirname, '..', file), 'utf8')
      for (const marker of markers) expect(source, file).toContain(marker)
    }
  })
  it('物語の文や書体・絵が抜けていれば落とす', () => {
    const run = (content: string, allFiles: readonly string[]) =>
      checkDist({
        ...base,
        files: [{ path: 'assets/index-abc.js', content }],
        questionSample: null,
        storyMarkers: STORY_MARKERS,
        pwa: { swContent: '', hasManifest: true, allFiles },
      }).errors.filter((e) => e.includes('物語'))
    const all = STORY_MARKERS.join(' ')
    const storyFiles = ['assets/letter-x1.woff2', 'assets/prologue-1-x1.webp']
    expect(run(all, storyFiles)).toEqual([])
    expect(run('', storyFiles)).toHaveLength(STORY_MARKERS.length)
    expect(run(all, ['assets/index-abc.js'])).toHaveLength(1)
  })
})

describe('entryChunkPaths', () => {
  it('index.html の module の script を読む', () => {
    expect(entryChunkPaths(INDEX)).toEqual(['assets/index-abc.js'])
  })

  it('先読みする依存のチャンク（modulepreload）も、最初に読むチャンクに数える', () => {
    const html = `${INDEX}<link rel="modulepreload" crossorigin href="/assets/vendor-1.js">`
    expect(entryChunkPaths(html)).toEqual(['assets/index-abc.js', 'assets/vendor-1.js'])
  })
})

describe('hasNoindex', () => {
  it('robots の noindex の meta を見つける', () => {
    expect(hasNoindex(NOINDEX)).toBe(true)
    expect(hasNoindex('<meta name="robots" content="index">')).toBe(false)
    expect(hasNoindex('<title>noindex</title>')).toBe(false)
  })
})

describe('checkDist', () => {
  it('fixtures と開発用のコードがなく、問題が別のチャンクにあれば、エラーなし', () => {
    const report = checkDist({
      ...base,
      files: [
        { path: 'assets/index-abc.js', content: 'main' },
        { path: 'assets/ikimono-1.js', content: '"もりの もんだい"' },
      ],
      questionSample: 'もりの もんだい',
    })
    expect(report.errors).toEqual([])
    expect(report.notes.join()).toContain('assets/ikimono-1.js')
  })

  it('fixtures の問題と開発用のコードを見つける', () => {
    const report = checkDist({
      ...base,
      files: [
        { path: 'assets/index-abc.js', content: 'てすと：いきもの' },
        { path: 'assets/DebugPanel-1.js', content: 'じぶんの HP を 1' },
      ],
      questionSample: null,
    })
    expect(report.errors).toHaveLength(2)
  })

  it('問題がエントリーのチャンクにあればエラー', () => {
    const report = checkDist({
      ...base,
      files: [{ path: 'assets/index-abc.js', content: 'もりの もんだい' }],
      questionSample: 'もりの もんだい',
    })
    expect(report.errors.join()).toContain('エントリー')
  })

  it('問題が、先読みする依存のチャンクに入っていてもエラー', () => {
    const report = checkDist({
      ...base,
      indexHtml: `${INDEX}<link rel="modulepreload" href="/assets/vendor-1.js">`,
      files: [
        { path: 'assets/index-abc.js', content: 'main' },
        { path: 'assets/vendor-1.js', content: 'もりの もんだい' },
      ],
      questionSample: 'もりの もんだい',
    })
    expect(report.errors.join()).toContain('assets/vendor-1.js')
  })

  it('JS のチャンクが上限を超えたらエラー（CSS などは数えない）', () => {
    const big = 'a'.repeat(MAX_CHUNK_BYTES + 1)
    const report = checkDist({
      ...base,
      files: [
        { path: 'assets/index-abc.js', content: big },
        { path: 'index.html', content: big },
      ],
      questionSample: null,
    })
    expect(report.errors).toHaveLength(1)
    expect(report.errors.join()).toContain('assets/index-abc.js')
  })

  it('noindex の meta と _headers がなければエラー', () => {
    const report = checkDist({
      ...base,
      indexHtml: '<script type="module" src="/assets/index-abc.js"></script>',
      files: [{ path: 'assets/index-abc.js', content: '' }],
      questionSample: null,
      headersFile: null,
    })
    expect(report.errors.join()).toContain('noindex')
    expect(report.errors.join()).toContain('_headers')
  })

  it('_headers に /assets/* の長いキャッシュがなければエラー', () => {
    const report = checkDist({
      ...base,
      files: [{ path: 'assets/index-abc.js', content: '' }],
      questionSample: null,
      headersFile: '/*\n  X-Frame-Options: DENY\n',
    })
    expect(report.errors.join()).toContain('キャッシュ')
  })

  it('immutable が /assets/* の下になければエラー（ほかのパスの下にあっても数えない）', () => {
    expect(hasImmutableAssets(HEADERS)).toBe(true)
    expect(hasImmutableAssets(`# コメント\n${HEADERS}`)).toBe(true)
    expect(
      hasImmutableAssets(
        '/assets/*\n  X-Test: 1\n/other/*\n  Cache-Control: max-age=1, immutable\n',
      ),
    ).toBe(false)
  })

  it('問題が0件なら、確かめを省いたと知らせる', () => {
    const report = checkDist({
      ...base,
      files: [{ path: 'assets/index-abc.js', content: '' }],
      questionSample: null,
    })
    expect(report.errors).toEqual([])
    expect(report.notes.join()).toContain('省きました')
  })

  it('テスト用のライブラリ（fake-indexeddb）を見つける', () => {
    const report = checkDist({
      ...base,
      testOnlyMarkers: TEST_ONLY_MARKERS,
      files: [{ path: 'assets/index-abc.js', content: `x="${TEST_ONLY_MARKERS[0] ?? ''}"` }],
      questionSample: null,
    })
    expect(report.errors.join()).toContain('テスト用のライブラリ')
  })

  it('テスト用のライブラリの目印は、fake-indexeddb の中にある（目印が古くならないように）', () => {
    const errors = readFileSync(
      resolve(
        import.meta.dirname,
        '..',
        'node_modules',
        'fake-indexeddb',
        'build',
        'esm',
        'lib',
        'errors.js',
      ),
      'utf8',
    )
    for (const marker of TEST_ONLY_MARKERS) expect(errors).toContain(marker)
  })

  it('開発用の目印は、それぞれの開発用のファイルの中にある（目印が古くならないように。M8 の C11）', () => {
    for (const [file, markers] of Object.entries(DEV_MARKERS_BY_FILE)) {
      const text = readFileSync(resolve(import.meta.dirname, '..', file), 'utf8')
      for (const marker of markers) expect(text).toContain(marker)
    }
    expect(DEV_MARKERS.length).toBeGreaterThan(2)
  })

  it('画像と音：1つの上限、合計の上限、加工していない絵（M8 の C7）', () => {
    const media = {
      ...base,
      files: [{ path: 'assets/index-abc.js', content: 'main' }],
      questionSample: null,
      media: [{ path: 'assets/kinokon-a1.webp', bytes: 40_000 }],
    }
    expect(checkDist(media).errors).toEqual([])
    const big = checkDist({
      ...media,
      media: [{ path: 'assets/big-a1.webp', bytes: MAX_IMAGE_BYTES + 1 }],
    })
    expect(big.errors.join('\n')).toContain('big-a1.webp')
    const many = Array.from({ length: Math.ceil(MAX_MEDIA_TOTAL_BYTES / 200_000) + 1 }, (_, i) => ({
      path: `assets/a${i}.webp`,
      bytes: 200_000,
    }))
    expect(checkDist({ ...media, media: many }).errors.join('\n')).toContain('合計')
    const raw = checkDist({ ...media, media: [{ path: 'assets/kinokon-a1.jpg', bytes: 1000 }] })
    expect(raw.errors.join('\n')).toContain('加工していない絵')
  })

  it('地図のタイルだけ、1つの上限が大きい（M14 の D3）', () => {
    expect(isMapTilePath('assets/world-map-1-a1b2.webp')).toBe(true)
    expect(isMapTilePath('dist\\assets\\world-map-3@960-a1b2.webp')).toBe(true)
    expect(isMapTilePath('assets/kinokon-a1.webp')).toBe(false)
    const media = {
      ...base,
      files: [{ path: 'assets/index-abc.js', content: 'main' }],
      questionSample: null,
    }
    const tile = { path: 'assets/world-map-2-a1.webp', bytes: MAX_IMAGE_BYTES + 1 }
    expect(checkDist({ ...media, media: [tile] }).errors).toEqual([])
    const bigTile = { ...tile, bytes: MAX_MAP_TILE_BYTES + 1 }
    expect(checkDist({ ...media, media: [bigTile] }).errors.join('\n')).toContain('world-map-2')
  })
})

describe('PWA（M18 の D9）', () => {
  const sw = (urls: readonly string[]) =>
    `precacheAndRoute([${urls.map((u) => `{url:"${u}",revision:null}`).join(',')}],{})`
  const icons = ['pwa-192.png', 'pwa-512.png', 'maskable-512.png', 'apple-touch-icon.png']
  const served = [
    'index.html',
    'manifest.webmanifest',
    'assets/index-a1.js',
    'assets/f-a1.woff2',
    ...icons,
  ]
  const allFiles = [...served, '_headers', 'sw.js', 'workbox-a1b2.js', 'assets/f-a1.woff']

  it('Service Worker の一覧を読む', () => {
    expect(precacheUrls(sw(['index.html', 'assets/a.js']))).toEqual(['index.html', 'assets/a.js'])
  })

  it('配るファイルがすべて先に保存され、manifest とアイコンがあれば、エラーなし', () => {
    const report = checkPwa({ swContent: sw(served), hasManifest: true, allFiles })
    expect(report.errors).toEqual([])
    expect(isPrecacheExempt('_headers')).toBe(true)
    expect(isPrecacheExempt('assets/f-a1.woff')).toBe(true)
    expect(isPrecacheExempt('assets/f-a1.woff2')).toBe(false)
  })

  it('先に保存の一覧に、dist にないファイルがあればエラー', () => {
    const text = checkPwa({
      swContent: sw([...served, 'assets/gone-a1.js']),
      hasManifest: true,
      allFiles,
    }).errors.join('\n')
    expect(text).toContain('assets/gone-a1.js が先に保存の一覧にあるのに、dist にありません')
  })

  it('先に保存の一覧に、同じファイルが2回あればエラー', () => {
    const text = checkPwa({
      swContent: sw([...served, 'pwa-192.png']),
      hasManifest: true,
      allFiles,
    }).errors.join('\n')
    expect(text).toContain('pwa-192.png が先に保存の一覧に2回')
  })

  it('Service Worker・manifest・アイコンがなければエラー', () => {
    const files = allFiles.filter((f) => f !== 'apple-touch-icon.png')
    const text = checkPwa({ swContent: null, hasManifest: false, allFiles: files }).errors.join(
      '\n',
    )
    expect(text).toContain('sw.js')
    expect(text).toContain('manifest.webmanifest')
    expect(text).toContain('apple-touch-icon.png')
  })

  it('先に保存の一覧に、配るファイルが抜けている・_headers や woff が入っていればエラー', () => {
    const missing = served.filter((f) => f !== 'assets/f-a1.woff2')
    expect(
      checkPwa({ swContent: sw(missing), hasManifest: true, allFiles }).errors.join('\n'),
    ).toContain('assets/f-a1.woff2')
    const extra = [...served, '_headers', 'assets/f-a1.woff']
    const text = checkPwa({ swContent: sw(extra), hasManifest: true, allFiles }).errors.join('\n')
    expect(text).toContain('_headers')
    expect(text).toContain('assets/f-a1.woff')
  })

  it('アイコンの PNG は、加工していない絵の検査と合計から外し、別の上限で見る', () => {
    const media = {
      ...base,
      files: [{ path: 'assets/index-abc.js', content: 'main' }],
      questionSample: null,
    }
    const icon = { path: 'apple-touch-icon.png', bytes: 9000 }
    expect(checkDist({ ...media, media: [icon] }).errors).toEqual([])
    const big = { ...icon, bytes: MAX_PWA_ICON_BYTES + 1 }
    expect(checkDist({ ...media, media: [big] }).errors.join('\n')).toContain('アイコンの上限')
    // 決まった名前でなければ、今までどおり加工していない絵
    const other = { path: 'assets/icon.png', bytes: 9000 }
    expect(checkDist({ ...media, media: [other] }).errors.join('\n')).toContain('加工していない絵')
    // 合計の上限ぎりぎりでも、アイコンは数えない
    const full = { path: 'assets/a.webp', bytes: MAX_MEDIA_TOTAL_BYTES }
    expect(checkDist({ ...media, media: [full, icon] }).errors.join('\n')).not.toContain('合計')
  })
})

describe('先に保存しないエリアの背景（M25 の D5）', () => {
  const precache = (urls: readonly string[]) =>
    `precacheAndRoute([${urls.map((u) => `{url:"${u}",revision:null}`).join(',')}],{})`
  /** workbox の generateSW が書き出す形（vite.config.ts の runtimeCaching） */
  const route = `s.registerRoute(${DEFERRED_BACKDROP_URL},new s.CacheFirst({cacheName:"${AREA_BACKDROPS_CACHE}",plugins:[new s.ExpirationPlugin({maxEntries:${AREA_BACKDROPS_MAX_ENTRIES}})]}),"GET")`
  const icons = ['pwa-192.png', 'pwa-512.png', 'maskable-512.png', 'apple-touch-icon.png']
  const served = [
    'index.html',
    'manifest.webmanifest',
    'assets/index-a1.js',
    'assets/forest-battle-a1.webp',
    'assets/forest-field-1-a1.webp',
    'assets/sheet-cave-a1.webp',
    'assets/story-lair-evening-a1.webp',
    'assets/cave-kani-1-a1.webp',
    ...icons,
  ]
  const deferred = [
    'assets/cave-battle-a1.webp',
    'assets/cave-lair-B_2-x.webp',
    'assets/cave-field-1-a1.webp',
    'assets/snow-field-4-a1.webp',
  ]
  const allFiles = [...served, ...deferred, 'sw.js']
  const sw = `${precache(served)};${route}`

  it('外すのは、森より後のエリアの 戦闘・すみか・道 だけ（物語の絵・窓の絵・モンスター・森は外さない）', () => {
    for (const file of deferred) expect(deferredBackdropArea(file), file).not.toBeNull()
    expect(deferredBackdropArea('assets/cave-battle-a1.webp')).toBe('cave')
    expect(deferredBackdropArea('assets/festival-field-2-a1.webp')).toBe('festival')
    expect(deferredBackdropArea('assets/factory-lair-a1.webp')).toBe('factory')
    expect(deferredBackdropArea('assets/observatory-field-1-a1.webp')).toBe('observatory')
    expect(deferredBackdropArea('assets/library-lair-a1.webp')).toBe('library')
    for (const file of served) expect(deferredBackdropArea(file), file).toBeNull()
    expect(deferredBackdropArea('assets/story-lair-night-a1.webp')).toBeNull()
    expect(deferredBackdropArea('assets/story-lair-lit-a1.webp')).toBeNull()
  })

  it('並びは、areas.json の最初のエリア（森）以外の ID と合う（まだ無い festival は先に入れてよい）', () => {
    const areas: unknown = JSON.parse(
      readFileSync(resolve(import.meta.dirname, '../src/data/areas.json'), 'utf8'),
    )
    const list = (Array.isArray(areas) ? areas : []).flatMap((a: unknown) =>
      typeof a === 'object' && a !== null && 'id' in a && 'order' in a
        ? [{ id: String(a.id), order: Number(a.order) }]
        : [],
    )
    expect(list.length).toBeGreaterThan(1)
    const [first, ...rest] = [...list].sort((a, b) => a.order - b.order)
    expect(first?.id).toBe('forest')
    const ids = rest.map((a) => a.id)
    expect(new Set(DEFERRED_BACKDROP_AREA_IDS)).toEqual(new Set([...ids, 'festival']))
  })

  it('外した背景が先に保存になく、runtimeCaching の決まりに当たれば、エラーなし', () => {
    const report = checkPwa({ swContent: sw, hasManifest: true, allFiles })
    expect(report.errors).toEqual([])
    expect(areaBackdropRoute(sw)?.source).toBe(DEFERRED_BACKDROP_URL.source)
  })

  it('外す決まりに当たる物が先に保存に入っていればエラー', () => {
    const text = checkPwa({
      swContent: `${precache([...served, 'assets/cave-battle-a1.webp'])};${route}`,
      hasManifest: true,
      allFiles,
    }).errors.join('\n')
    expect(text).toContain('assets/cave-battle-a1.webp が先に保存の一覧に入っています')
  })

  it('それ以外（物語の部屋の絵 story-lair-* など）が先に保存に無ければエラー', () => {
    const text = checkPwa({
      swContent: `${precache(served.filter((f) => !f.startsWith('assets/story-lair')))};${route}`,
      hasManifest: true,
      allFiles,
    }).errors.join('\n')
    expect(text).toContain('assets/story-lair-evening-a1.webp が先に保存の一覧にありません')
  })

  it('runtimeCaching の決まりが無い・外した物に当たらなければエラー', () => {
    const none = checkPwa({ swContent: precache(served), hasManifest: true, allFiles })
    expect(none.errors.join('\n')).toContain(`${AREA_BACKDROPS_CACHE}）がありません`)
    const narrow = `${precache(served)};s.registerRoute(/\\/assets\\/cave-[\\w-]+\\.webp$/,new s.CacheFirst({cacheName:"${AREA_BACKDROPS_CACHE}"}),"GET")`
    expect(areaBackdropRoute(narrow)?.source).toBe('\\/assets\\/cave-[\\w-]+\\.webp$')
    const text = checkPwa({ swContent: narrow, hasManifest: true, allFiles }).errors.join('\n')
    expect(text).toContain('assets/snow-field-4-a1.webp が runtimeCaching')
    expect(text).not.toContain('assets/cave-battle-a1.webp が runtimeCaching')
  })

  it('先に保存する量の上限と、1エリアの背景の上限', () => {
    const sizes = (precached: number, cave: number) =>
      Object.fromEntries(
        allFiles.map((f) => [
          f,
          f === 'assets/index-a1.js'
            ? precached
            : f.startsWith('assets/cave-') && deferredBackdropArea(f)
              ? cave
              : 1,
        ]),
      )
    const ok = checkPwa({ swContent: sw, hasManifest: true, allFiles, bytes: sizes(1000, 1000) })
    expect(ok.errors).toEqual([])
    expect(ok.notes.join('\n')).toContain('先に保存しないエリアの背景 4 個')
    const big = checkPwa({
      swContent: sw,
      hasManifest: true,
      allFiles,
      bytes: sizes(MAX_PRECACHE_BYTES, MAX_AREA_BACKDROP_BYTES),
    }).errors.join('\n')
    expect(big).toContain('先に保存する量が')
    // 洞窟の背景は3枚（3倍の量）なので上限を越える。雪山の村は1枚（1バイト）なので越えない
    expect(big).toContain('cave の背景の合計が')
    expect(big).not.toContain('snow の背景の合計が')
  })
})
