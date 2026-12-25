import { readFileSync } from 'node:fs'
import { matchesGlob, resolve } from 'node:path'
import { assert, describe, expect, it } from 'vitest'
import { talkPictures } from '../src/story/pictureGroups.ts'
import { LATER_RECORDING_IDS } from '../src/ui/sound/bgm/tracks.ts'
import { webpSize } from './lib/art-image.ts'
import {
  ASPECT_TOLERANCE,
  MAX_AREA_BACKDROP_BYTES,
  MAX_AREA_MONSTER_BYTES,
  MAX_BGM_BYTES,
  MAX_IMAGE_BYTES,
  MAX_MAP_TILE_BYTES,
  MAX_MEDIA_TOTAL_BYTES,
  MAX_PRECACHE_BYTES,
} from './lib/art-limits.ts'
import {
  areaBackdropRoute,
  areaMonsterRoute,
  cacheMaxEntries,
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
  AREA_BGM_CACHE,
  AREA_BGM_MAX_ENTRIES,
  AREA_MONSTERS_CACHE,
  AREA_MONSTERS_MAX_ENTRIES,
  AREA_ROUTES_CACHE,
  AREA_ROUTES_MAX_ENTRIES,
  DEFERRED_BACKDROP_AREA_IDS,
  DEFERRED_BACKDROP_URL,
  DEFERRED_BGM_BASENAMES,
  DEFERRED_BGM_GLOBS,
  DEFERRED_BGM_URL,
  DEFERRED_MONSTER_BASENAMES,
  DEFERRED_MONSTER_GLOBS,
  DEFERRED_MONSTER_URL,
  DEFERRED_ROUTE_BASENAMES,
  DEFERRED_ROUTE_GLOBS,
  DEFERRED_ROUTE_URL,
  DEFERRED_STORY_BASENAMES,
  DEFERRED_STORY_GLOBS,
  DEFERRED_STORY_URL,
  deferredBackdropArea,
  deferredMonsterArea,
  isPrecacheExempt,
  MAX_PWA_ICON_BYTES,
  PWA_PRECACHE_GLOBS,
  STORY_PICTURES_CACHE,
  STORY_PICTURES_MAX_ENTRIES,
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
  it.each(Object.entries(talkPictures))(
    '%s の会話の立ち絵は指定の縦横比で、閉じ目も同寸',
    (id, pose) => {
      const size = (name: string) =>
        webpSize(
          readFileSync(resolve(import.meta.dirname, '../src/story/assets', `talk-${name}.webp`)),
        )
      const body = size(id)
      assert(body !== null)
      const actual = body.width / body.height
      expect(Math.abs(actual - pose.aspect) / actual).toBeLessThanOrEqual(ASPECT_TOLERANCE)
      if (pose.blink) expect(size(`${id}-blink`)).toEqual(body)
    },
  )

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
    const bgm = { path: 'assets/home-AbCdEfGh.mp3', bytes: MAX_BGM_BYTES }
    expect(checkDist({ ...media, media: [bgm] }).errors).toEqual([])
    for (const file of [
      { ...bgm, bytes: MAX_BGM_BYTES + 1 },
      { ...bgm, path: 'assets/click-AbCdEfGh.mp3' },
      { ...bgm, path: 'assets/home-AbCdEfGh.webp' },
    ]) {
      expect(checkDist({ ...media, media: [file] }).errors.join('\n')).toContain(file.path)
    }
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
    expect(precacheUrls('precacheAndRoute([{ "url": "/index.html" }])')).toEqual(['index.html'])
    expect(precacheUrls(sw(['index.html', 'assets/a.js']))).toEqual(['index.html', 'assets/a.js'])
  })

  it('物語の効果音も先に保存し、オフラインで再生できるようにする', () => {
    const sound = 'assets/click-BbQgPSfF.mp3'
    expect(PWA_PRECACHE_GLOBS.some((glob) => matchesGlob(sound, glob))).toBe(true)
    expect(isPrecacheExempt(sound)).toBe(false)
    const files = [...allFiles, sound]
    expect(
      checkPwa({ swContent: sw(served), hasManifest: true, allFiles: files }).errors.join('\n'),
    ).toContain(sound)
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
    expect(deferredBackdropArea('assets/volcano-field-4-a1.webp')).toBe('volcano')
    expect(deferredBackdropArea('assets/volcano-lair-a1.webp')).toBe('volcano')
    expect(deferredBackdropArea('assets/story-volcano-marks-a1.webp')).toBeNull()
    expect(deferredBackdropArea('assets/seatemple-field-4-a1.webp')).toBe('seatemple')
    expect(deferredBackdropArea('assets/seatemple-lair-a1.webp')).toBe('seatemple')
    expect(deferredBackdropArea('assets/sheet-seatemple-a1.webp')).toBeNull()
    expect(deferredBackdropArea('assets/toyland-field-4-a1.webp')).toBe('toyland')
    expect(deferredBackdropArea('assets/toyland-lair-a1.webp')).toBe('toyland')
    expect(deferredBackdropArea('assets/sheet-toyland-a1.webp')).toBeNull()
    expect(deferredBackdropArea('assets/story-toyland-top-a1.webp')).toBeNull()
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

describe('先に保存しないモンスターの絵（M28 の前の案B）', () => {
  const precache = (urls: readonly string[]) =>
    `precacheAndRoute([${urls.map((u) => `{url:"${u}",revision:null}`).join(',')}],{})`
  const basenames = ['eigon', 'eigon-blink', 'taki']
  const areaOf = (base: string) => (base.startsWith('eigon') ? 'cave' : 'ruins')
  const monsters = { basenames, areaOf }
  const routeOf = (maxEntries: number) =>
    `s.registerRoute(/\\/assets\\/(?:eigon|eigon-blink|taki)-[\\w-]{8}\\.webp$/,new s.CacheFirst({cacheName:"${AREA_MONSTERS_CACHE}",plugins:[new s.ExpirationPlugin({maxEntries:${maxEntries}})]}),"GET")`
  const icons = ['pwa-192.png', 'pwa-512.png', 'maskable-512.png', 'apple-touch-icon.png']
  const served = [
    'index.html',
    'manifest.webmanifest',
    'assets/index-a1.js',
    'assets/kinokon-8UkieRjj.webp',
    'assets/training1-AbCdEfGh.webp',
    // 名前の頭が同じでも、別の絵は外さない
    'assets/eigonx-AbCdEfGh.webp',
    'assets/eigon-blinky-AbCdEfGh.webp',
    ...icons,
  ]
  const deferred = [
    'assets/eigon-AbCdEfGh.webp',
    'assets/eigon-blink-Ab_d-fGh.webp',
    'assets/taki-AbCdEfGh.webp',
  ]
  const allFiles = [...served, ...deferred, 'sw.js']
  const sw = `${precache(served)};${routeOf(6)}`

  it('外した絵が先に保存になく、area-monsters の決まりに当たれば、エラーなし', () => {
    const report = checkPwa({ swContent: sw, hasManifest: true, allFiles, monsters })
    expect(report.errors).toEqual([])
    expect(areaMonsterRoute(sw)?.test('/assets/taki-AbCdEfGh.webp')).toBe(true)
    expect(cacheMaxEntries(sw, AREA_MONSTERS_CACHE)).toBe(6)
  })

  it('外す絵が先に保存に入っている・名前の頭が同じ別の絵が先に保存に無ければエラー', () => {
    const inside = checkPwa({
      swContent: `${precache([...served, 'assets/taki-AbCdEfGh.webp'])};${routeOf(6)}`,
      hasManifest: true,
      allFiles,
      monsters,
    }).errors.join('\n')
    expect(inside).toContain('assets/taki-AbCdEfGh.webp が先に保存の一覧に入っています')
    const missing = checkPwa({
      swContent: `${precache(served.filter((f) => !f.startsWith('assets/eigonx')))};${routeOf(6)}`,
      hasManifest: true,
      allFiles,
      monsters,
    }).errors.join('\n')
    expect(missing).toContain('assets/eigonx-AbCdEfGh.webp が先に保存の一覧にありません')
  })

  it('決まりが無い・戻したのに決まりが残る・maxEntries が足りなければエラー', () => {
    const none = checkPwa({ swContent: precache(served), hasManifest: true, allFiles, monsters })
    expect(none.errors.join('\n')).toContain(`${AREA_MONSTERS_CACHE}）がありません`)
    const small = checkPwa({
      swContent: `${precache(served)};${routeOf(5)}`,
      hasManifest: true,
      allFiles,
      monsters,
    })
    expect(small.errors.join('\n')).toContain('maxEntries（5）')
    // 戻したとき（外す一覧が空）：全件が先に保存にあり、ルートは無い
    const all = [...served, ...deferred]
    const back = { basenames: [], areaOf }
    expect(
      checkPwa({ swContent: precache(all), hasManifest: true, allFiles, monsters: back }).errors,
    ).toEqual([])
    expect(
      checkPwa({
        swContent: `${precache(all)};${routeOf(6)}`,
        hasManifest: true,
        allFiles,
        monsters: back,
      }).errors.join('\n'),
    ).toContain('外すモンスターの絵が無いのに')
  })

  it('外す各ファイルは dist にちょうど1件（ハッシュの長さが変われば、漏れずに落ちる）', () => {
    const odd = allFiles
      .filter((f) => f !== 'assets/taki-AbCdEfGh.webp')
      .concat('assets/taki-AbCdEfGhI.webp')
    const text = checkPwa({
      swContent: sw,
      hasManifest: true,
      allFiles: odd,
      monsters,
    }).errors.join('\n')
    expect(text).toContain('taki が dist に 0 件')
    expect(text).toContain('assets/taki-AbCdEfGhI.webp が先に保存の一覧にありません')
  })

  it('1エリアのモンスターの絵の上限', () => {
    const bytes = Object.fromEntries(
      allFiles.map((f) => [f, f.startsWith('assets/eigon-') ? MAX_AREA_MONSTER_BYTES : 1]),
    )
    const report = checkPwa({ swContent: sw, hasManifest: true, allFiles, bytes, monsters })
    const text = report.errors.join('\n')
    // 洞窟は2枚（上限の2倍）で越える。遺跡は1枚（1バイト）で越えない
    expect(text).toContain('cave のモンスターの絵の合計が')
    expect(text).not.toContain('ruins のモンスターの絵の合計が')
    expect(report.notes.join('\n')).toContain('先に保存しないモンスターの絵 3 個')
  })

  it('本番のデータ：森の子・修行の子の絵は外さず、森より後のぬしの絵は外す（共有の関数を使わずに並べて確かめる。E3）', () => {
    const read = (name: string): unknown =>
      JSON.parse(readFileSync(resolve(import.meta.dirname, `../src/data/${name}`), 'utf8'))
    type RawArea = {
      id: string
      order: number
      bossId?: string
      rareMonsterId?: string
      tutorialMonsterId?: string
      trainingMonsterIds?: string[]
      stages: { monsterIds?: string[] }[]
    }
    const areas = read('areas.json') as RawArea[]
    const monsterList = read('monsters.json') as { id: string; art: { image?: string } }[]
    const imageOf = new Map(monsterList.map((m) => [m.id, m.art.image]))
    const sorted = [...areas].sort((a, b) => a.order - b.order)
    const [forest, ...later] = sorted
    expect(forest?.id).toBe('forest')
    const idsOf = (a: RawArea) => [
      ...a.stages.flatMap((s) => s.monsterIds ?? []),
      ...(a.bossId === undefined ? [] : [a.bossId]),
      ...(a.rareMonsterId === undefined ? [] : [a.rareMonsterId]),
      ...(a.tutorialMonsterId === undefined ? [] : [a.tutorialMonsterId]),
    ]
    const keepIds = [
      ...(forest === undefined ? [] : idsOf(forest)),
      ...sorted.flatMap((a) => a.trainingMonsterIds ?? []),
    ]
    const keep = keepIds.flatMap((id) => {
      const image = imageOf.get(id)
      return image === undefined ? [] : [image]
    })
    expect(keep.length).toBeGreaterThan(10)
    for (const image of keep) {
      for (const suffix of ['', '-blink', '-noarms', '-defeated'])
        expect(DEFERRED_MONSTER_BASENAMES, `${image}${suffix}`).not.toContain(`${image}${suffix}`)
    }
    for (const area of later) {
      const boss = area.bossId === undefined ? undefined : imageOf.get(area.bossId)
      if (boss !== undefined) {
        expect(DEFERRED_MONSTER_BASENAMES, boss).toContain(boss)
        expect(deferredMonsterArea(`assets/${boss}-AbCdEfGh.webp`)).toBe(area.id)
      }
    }
    expect(DEFERRED_MONSTER_GLOBS.length).toBe(DEFERRED_MONSTER_BASENAMES.length)
    expect(AREA_MONSTERS_MAX_ENTRIES).toBe(DEFERRED_MONSTER_BASENAMES.length * 2)
    expect(
      DEFERRED_MONSTER_URL?.test(`/assets/${DEFERRED_MONSTER_BASENAMES[0]}-AbCdEfGh.webp`),
    ).toBe(true)
  })
})

describe('章ごとに保存する物語の挿絵', () => {
  const served = [
    'pwa-192.png',
    'pwa-512.png',
    'maskable-512.png',
    'apple-touch-icon.png',
    'assets/stars-night-AbCdEfGh.webp',
  ]
  const deferred = ['assets/stars-AbCdEfGh.webp', 'assets/story-festival-tags-Ab_d-fGh.webp']
  const files = [...served, ...deferred]
  const precache = served.map((url) => `{url:"${url}"}`).join(',')
  const pattern = /\/assets\/(?:stars|story-festival-tags)-[\w-]{8}\.webp$/
  const route = `s.registerRoute(${pattern},new s.CacheFirst({cacheName:"${STORY_PICTURES_CACHE}",plugins:[new s.ExpirationPlugin({maxEntries:4})]}),"GET")`
  const swContent = `precacheAndRoute([${precache}]);${route}`
  const input = {
    swContent,
    hasManifest: true,
    allFiles: files,
    storyPictures: ['stars', 'story-festival-tags'],
    bytes: Object.fromEntries(files.map((f) => [f, deferred.includes(f) ? 1000 : 0])),
  }

  it('対象の挿絵だけを初回保存から外し、章ごとに保存する量を別に数える', () => {
    const report = checkPwa(input)
    expect(report.errors).toEqual([])
    expect(report.notes.join('\n')).toContain('先に保存しない物語の挿絵 2 個、合計 2kB')
    expect(report.notes.join('\n')).toContain('先に保存する量 0kB')
  })

  it('初回保存への混入、保存先の漏れや巻き込み、保存数の不足を検出する', () => {
    for (const [content, message] of [
      [`${swContent};{url:"${deferred[0]}"}`, 'が先に保存の一覧に入っています'],
      [precache, 'story-pictures）がありません'],
      [swContent.replace('stars|', ''), 'story-pictures の決まりに当たりません'],
      [swContent.replace('stars|', 'stars|stars-night|'), 'story-pictures の対象外'],
      [swContent.replace('maxEntries:4', 'maxEntries:3'), 'maxEntries（3）'],
    ] as const) {
      expect(checkPwa({ ...input, swContent: content }).errors.join('\n')).toContain(message)
    }
  })

  it('ハッシュが8文字でない場合や同名の挿絵が重複した場合に検出する', () => {
    const bad = [
      ...served,
      'assets/stars-AbCdEfG.webp',
      'assets/story-festival-tags-Ab_d-fGh.webp',
      'assets/story-festival-tags-12345678.webp',
    ]
    const errors = checkPwa({ ...input, allFiles: bad }).errors.join('\n')
    expect(errors).toContain('stars が dist に 0 件')
    expect(errors).toContain('story-festival-tags が dist に 2 件')
  })

  it('実データの全件で保存先と除外の対象が一致し、似た名前の画像には当たらない', () => {
    expect(new Set(DEFERRED_STORY_BASENAMES).size).toBe(DEFERRED_STORY_BASENAMES.length)
    expect(STORY_PICTURES_MAX_ENTRIES).toBe(DEFERRED_STORY_BASENAMES.length * 2)
    for (const base of DEFERRED_STORY_BASENAMES) {
      const file = `assets/${base}-Ab_d-fGh.webp`
      expect(DEFERRED_STORY_GLOBS.filter((glob) => matchesGlob(file, glob))).toHaveLength(1)
      expect(DEFERRED_STORY_URL?.test(`/${file}`)).toBe(true)
      expect(DEFERRED_MONSTER_URL?.test(`/${file}`)).toBe(false)
      expect(DEFERRED_BACKDROP_URL.test(`/${file}`)).toBe(false)
    }
    for (const path of [
      ...served,
      'assets/hat-123456789.webp',
      'assets/story-festival-12345678.webp',
    ]) {
      expect(DEFERRED_STORY_URL?.test(`/${path}`)).toBe(false)
      expect(DEFERRED_STORY_GLOBS.some((glob) => matchesGlob(path, glob))).toBe(false)
    }
  })
})

describe('エリア別に保存するステージ地図・木札', () => {
  const served = [
    'pwa-192.png',
    'pwa-512.png',
    'maskable-512.png',
    'apple-touch-icon.png',
    'assets/world-map-1-AbCdEfGh.webp',
    'assets/forest-route-AbCdEfGh.webp',
    'assets/forest-sign-AbCdEfGh.webp',
    'assets/sheet-cave-AbCdEfGh.webp',
  ]
  const deferred = DEFERRED_BACKDROP_AREA_IDS.flatMap((id) => [
    `assets/${id}-route-Ab_d-fGh.webp`,
    `assets/${id}-sign-Ab_d-fGh.webp`,
  ])
  const precache = served.map((url) => `{url:"${url}"}`).join(',')
  const route = `s.registerRoute(${DEFERRED_ROUTE_URL},new s.CacheFirst({cacheName:"${AREA_ROUTES_CACHE}",plugins:[new s.ExpirationPlugin({maxEntries:${AREA_ROUTES_MAX_ENTRIES}})]}),"GET")`
  const input = {
    swContent: `precacheAndRoute([${precache}]);${route}`,
    hasManifest: true,
    allFiles: [...served, ...deferred],
    areaRoutes: DEFERRED_ROUTE_BASENAMES,
    bytes: Object.fromEntries(deferred.map((file) => [file, 1000])),
  }

  it('世界地図と森を初回に残し、以降の15エリア分は2世代を別に保存する', () => {
    for (const file of input.allFiles) {
      expect(DEFERRED_ROUTE_GLOBS.some((glob) => matchesGlob(file, glob))).toBe(
        deferred.includes(file),
      )
    }
    expect(AREA_ROUTES_MAX_ENTRIES).toBe(60)
    const report = checkPwa(input)
    expect(report.errors).toEqual([])
    expect(report.notes.join('\n')).toContain('ステージ地図・木札 30 個、合計 30kB')
    expect(report.notes.join('\n')).toContain('先に保存する量 0kB')
  })

  it('地図の欠落・木札の初回保存への混入・取得時の保存先の漏れを検出する', () => {
    const missing = checkPwa({ ...input, allFiles: [...served, ...deferred.slice(1)] })
    expect(missing.errors.join('\n')).toContain('ステージ地図・木札 cave-route が dist に 0 件')
    const early = checkPwa({ ...input, swContent: `${input.swContent};{url:"${deferred[1]}"}` })
    expect(early.errors.join('\n')).toContain('が先に保存の一覧に入っています')
    expect(checkPwa({ ...input, swContent: precache }).errors.join('\n')).toContain(
      'area-routes）がありません',
    )
  })
})

describe('必要な場面で保存する道中・物語の曲', () => {
  const served = [
    'pwa-192.png',
    'pwa-512.png',
    'maskable-512.png',
    'apple-touch-icon.png',
    'assets/title-AbCdEfGh.mp3',
    'assets/map-AbCdEfGh.mp3',
    'assets/forest-AbCdEfGh.mp3',
    'assets/battle-AbCdEfGh.mp3',
    'assets/boss-AbCdEfGh.mp3',
    'assets/steps-AbCdEfGh.mp3',
    'assets/ice-AbCdEfGh.webp',
    'assets/home-AbCdEfGh.webp',
    'assets/castle-bell-AbCdEfGh.mp3',
  ]
  const deferred = DEFERRED_BGM_BASENAMES.map((area) => `assets/${area}-Ab_d-fGh.mp3`)
  const precache = served.map((url) => `{url:"${url}"}`).join(',')
  const route = `s.registerRoute(${DEFERRED_BGM_URL},new s.CacheFirst({cacheName:"${AREA_BGM_CACHE}",plugins:[new s.ExpirationPlugin({maxEntries:${AREA_BGM_MAX_ENTRIES}})]}),"GET")`
  const input = {
    swContent: `precacheAndRoute([${precache}]);${route}`,
    hasManifest: true,
    allFiles: [...served, ...deferred],
    areaBgm: DEFERRED_BGM_BASENAMES,
    bytes: Object.fromEntries(deferred.map((file) => [file, 200_000])),
  }

  it('11曲を後から保存し、主題・地図・通常戦・ぬし戦・森・効果音と同名の絵は初回保存に残す', () => {
    expect(new Set(DEFERRED_BGM_BASENAMES)).toEqual(new Set(LATER_RECORDING_IDS))
    for (const file of input.allFiles) {
      expect(DEFERRED_BGM_GLOBS.some((glob) => matchesGlob(file, glob))).toBe(
        deferred.includes(file),
      )
    }
    const report = checkPwa(input)
    expect(report.errors).toEqual([])
    expect(report.notes.join('\n')).toContain('道中・物語の曲 11 曲、合計 2200kB')
    expect(report.notes.join('\n')).toContain('先に保存する量 0kB')
  })

  it('曲の欠落、初回保存への混入、取得時に保存する決まりの漏れを検出する', () => {
    const missing = checkPwa({ ...input, allFiles: [...served, ...deferred.slice(1)] })
    expect(missing.errors.join('\n')).toContain('道中・物語の曲 cave が dist に 0 件')
    const early = checkPwa({ ...input, swContent: `${input.swContent};{url:"${deferred[0]}"}` })
    expect(early.errors.join('\n')).toContain('が先に保存の一覧に入っています')
    expect(checkPwa({ ...input, swContent: precache }).errors.join('\n')).toContain(
      'area-bgm）がありません',
    )
  })
})
