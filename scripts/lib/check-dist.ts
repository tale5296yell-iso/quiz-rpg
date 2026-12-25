// ビルド結果（dist）の検査の判定（M3 の 2.10・C4・C13）。純粋関数（ファイルの読み込みは scripts/check-dist.ts）。
// - 本番のビルドに、fixtures の問題と、開発用（src/dev）のコードが入っていない
// - 本番の問題が、index.html から読むエントリーのチャンクではなく、別のチャンクにある（design.md 9.4）
// - JS のチャンクが大きすぎない。検索よけの meta と、キャッシュのヘッダー（_headers）がある（M6 の D4・D5）

import { RECORDING_IDS } from '../../src/ui/sound/bgm/tracks.ts'
import {
  MAP_TILE_PREFIX,
  MAX_AREA_BACKDROP_BYTES,
  MAX_AREA_MONSTER_BYTES,
  MAX_BGM_BYTES,
  MAX_IMAGE_BYTES,
  MAX_MAP_TILE_BYTES,
  MAX_MEDIA_TOTAL_BYTES,
  MAX_PRECACHE_BYTES,
} from './art-limits.ts'
import {
  AREA_BACKDROPS_CACHE,
  AREA_BGM_CACHE,
  AREA_MONSTERS_CACHE,
  AREA_ROUTES_CACHE,
  assetPathMatcher,
  deferredBackdropArea,
  isPrecacheExempt,
  isPwaIcon,
  MAX_PWA_ICON_BYTES,
  PWA_ICONS,
  PWA_MANIFEST_FILE,
  PWA_SW_FILE,
  STORY_PICTURES_CACHE,
} from './pwa-files.ts'

const recordingName = assetPathMatcher(RECORDING_IDS, 'mp3')

export type DistFile = { readonly path: string; readonly content: string }
/** dist の画像・音のファイル（パスは dist からの相対、区切りは /） */
export type DistMedia = { readonly path: string; readonly bytes: number }

/** 画像・音として数える拡張子（M8 の D5。M11 で音を足す） */
export const MEDIA_EXTENSIONS: readonly string[] = [
  '.webp',
  '.png',
  '.jpg',
  '.jpeg',
  '.mp3',
  '.m4a',
  '.aac',
]
/** 元の絵（content/art/raw）の形式。加工した絵は WebP なので、dist にあれば元の絵が入っている */
const RAW_ART_EXTENSIONS: readonly string[] = ['.png', '.jpg', '.jpeg']

/**
 * 開発用のコードにしかない文字列。check-dist.test.ts が、それぞれのファイルにあることを確かめる。
 * DebugPanel（?debug）と、絵の確認の画面 ArtGallery（?art。M8 の C11）
 */
export const DEV_MARKERS_BY_FILE: Readonly<Record<string, readonly string[]>> = {
  'src/dev/DebugPanel.tsx': ['なかまの HP を 1', 'ボスの まえへ'],
  'src/dev/ArtGallery.tsx': ['座標を 重ねる'],
}
export const DEV_MARKERS: readonly string[] = Object.values(DEV_MARKERS_BY_FILE).flat()

/**
 * 物語（M22）にしかない文字列。物語は本番にも出す（M22 の Q7。いその決定 2026-12-15）ので、本番の dist に
 * 1つでも見つからなければ落とす（物語の抜けた版を公開しないように）。
 * check-dist.test.ts が、それぞれのファイルにあることを確かめる
 */
export const STORY_MARKERS_BY_FILE: Readonly<Record<string, readonly string[]>> = {
  'src/text/story.ts': ['てっぺんで まってる'],
  'src/text/storyZukan.ts': ['ぴょんぴょん {跳|は}ねて'],
  'src/story/LetterPaper.tsx': ['lt-ink-'],
}
export const STORY_MARKERS: readonly string[] = Object.values(STORY_MARKERS_BY_FILE).flat()
/** 物語の書体と1枚絵のファイル（assets/letter-xxxx.woff2・assets/prologue-1-xxxx.webp） */
const STORY_FILE = /(?:^|\/)(?:letter|prologue|story)-[^/]*\.(?:woff2|webp)$/

/** テストでしか使わないライブラリ（fake-indexeddb）にしかない文字列（M4 の C13） */
export const TEST_ONLY_MARKERS: readonly string[] = ['internal structured cloning algorithm']

/** fixtures のパス（import.meta.glob が本番に残ると、チャンクの中にパスが残る） */
export const FIXTURE_PATH_MARKER = 'tests/fixtures/'

/** 文字列を JavaScript の \uXXXX の形に逃がしたもの（非 ASCII の文字だけ。大文字・小文字の両方） */
function escapeNonAscii(text: string, upper: boolean): string {
  return [...text]
    .map((ch) => {
      const code = ch.codePointAt(0) ?? 0
      if (code < 0x80) return ch
      // サロゲートペアを含めて UTF-16 の単位ごとに逃がす
      return [...ch]
        .flatMap((c) => Array.from({ length: c.length }, (_, i) => c.charCodeAt(i)))
        .map((unit) => {
          const hex = unit.toString(16).padStart(4, '0')
          return `\\u${upper ? hex.toUpperCase() : hex}`
        })
        .join('')
    })
    .join('')
}

/** ファイルの中に、その文字列がそのままか、\uXXXX に逃がした形であるか */
export function containsText(content: string, text: string): boolean {
  return (
    content.includes(text) ||
    content.includes(escapeNonAscii(text, false)) ||
    content.includes(escapeNonAscii(text, true))
  )
}

/** JS のチャンクの大きさの上限（バイト。Vite の警告と同じく 1kB＝1000バイトで 500kB。M6 の D5） */
export const MAX_CHUNK_BYTES = 500_000

/**
 * index.html が最初に読むチャンクのパス（先頭の / を外す）。
 * エントリー（<script type="module" src>）と、一緒に先読みする依存のチャンク（<link rel="modulepreload" href>）
 */
export function entryChunkPaths(indexHtml: string): string[] {
  const patterns = [
    /<script\b[^>]*\btype="module"[^>]*\bsrc="([^"]+)"/g,
    /<link\b[^>]*\brel="modulepreload"[^>]*\bhref="([^"]+)"/g,
  ]
  const paths: string[] = []
  for (const pattern of patterns) {
    for (const match of indexHtml.matchAll(pattern)) {
      const src = match[1]
      if (src !== undefined) paths.push(src.replace(/^\.?\//, ''))
    }
  }
  return paths
}

/**
 * _headers で、/assets/* の下（字下げした行）に immutable のキャッシュの指定があるか（M6 の D5）。
 * 書式：パスの行の後に、字下げした「名前: 値」の行が続く
 */
export function hasImmutableAssets(headersFile: string): boolean {
  let inAssets = false
  for (const line of headersFile.split(/\r?\n/)) {
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue
    if (!/^\s/.test(line)) {
      inAssets = line.trim() === '/assets/*'
      continue
    }
    if (inAssets && /cache-control:.*\bimmutable\b/i.test(line)) return true
  }
  return false
}

/** index.html に、検索エンジンに載せない meta があるか（M6 の D4） */
export function hasNoindex(indexHtml: string): boolean {
  return /<meta\b[^>]*\bname="robots"[^>]*\bcontent="[^"]*\bnoindex\b/.test(indexHtml)
}

export type DistCheckInput = {
  readonly indexHtml: string
  /** dist の中の JavaScript（パスは dist からの相対、区切りは /） */
  readonly files: readonly DistFile[]
  /** fixtures の問題にしかない文字列 */
  readonly fixtureMarkers: readonly string[]
  readonly devMarkers: readonly string[]
  /** 物語にしかない文字列（本番の dist に入れない） */
  readonly storyMarkers?: readonly string[]
  /** テストでしか使わないライブラリにしかない文字列 */
  readonly testOnlyMarkers?: readonly string[]
  /** 本番の問題の問題文（問題が0件なら null） */
  readonly questionSample: string | null
  /** dist/_headers の中身（なければ null） */
  readonly headersFile: string | null
  /** 画像・音のファイル（M8 の D5） */
  readonly media?: readonly DistMedia[]
  /** PWA（M18 の D9）。なければ PWA の検査を省く（古いテストの入力のため） */
  readonly pwa?: PwaInput
}

export type PwaInput = {
  /** dist/sw.js の中身（なければ null） */
  readonly swContent: string | null
  /** dist/manifest.webmanifest があるか */
  readonly hasManifest: boolean
  /** dist の全部のファイル（パスは dist からの相対、区切りは /） */
  readonly allFiles: readonly string[]
  /** ファイルの大きさ（バイト。キーは allFiles と同じパス）。なければ量の上限の検査を省く */
  readonly bytes?: Readonly<Record<string, number>>
  /**
   * 先に保存しないモンスターの絵（M28 の前の案B）。basenames は外すファイルの名前（ハッシュの前）、areaOf はそのエリア。
   * なければモンスターの絵の検査を省く（古いテストの入力のため。scripts/check-dist.ts は必ず渡す）
   */
  readonly monsters?: {
    readonly basenames: readonly string[]
    readonly areaOf: (basename: string) => string | null
  }
  /** 章ごとに読む挿絵のファイル名（ハッシュの前）。本番の検査では必ず指定する。 */
  readonly storyPictures?: readonly string[]
  /** はじまりの森以外のステージ地図・木札のファイル名（ハッシュの前）。 */
  readonly areaRoutes?: readonly string[]
  /** 必要な場面で読む道中・物語の曲のファイル名（ハッシュの前）。 */
  readonly areaBgm?: readonly string[]
}

/**
 * Service Worker の runtimeCaching のうち、エリアの背景（キャッシュ名 area-backdrops）を CacheFirst で当てる決まり。
 * workbox の generateSW は `registerRoute(/…/,new x.CacheFirst({cacheName:"area-backdrops",…` と書き出す。なければ null
 */
export function areaBackdropRoute(swContent: string): RegExp | null {
  return cacheFirstRoute(swContent, AREA_BACKDROPS_CACHE)
}

/** 先に保存しないモンスターの絵（キャッシュ名 area-monsters）の決まり。なければ null */
export function areaMonsterRoute(swContent: string): RegExp | null {
  return cacheFirstRoute(swContent, AREA_MONSTERS_CACHE)
}

/** runtimeCaching のうち、cacheName の CacheFirst の決まり（なければ null） */
function cacheFirstRoute(swContent: string, cacheName: string): RegExp | null {
  const pattern = new RegExp(
    String.raw`registerRoute\(\s*\/((?:\\.|[^/\\\n])+)\/([a-z]*)\s*,\s*new\s+[\w$.]*CacheFirst\(\s*\{\s*cacheName:\s*"${cacheName}"`,
  )
  const match = pattern.exec(swContent)
  if (match?.[1] === undefined) return null
  return new RegExp(match[1], match[2] ?? '')
}

/** runtimeCaching の cacheName の maxEntries（なければ null） */
export function cacheMaxEntries(swContent: string, cacheName: string): number | null {
  const pattern = new RegExp(String.raw`cacheName:\s*"${cacheName}"[^)]*?maxEntries:\s*(\d+)`)
  const found = pattern.exec(swContent)?.[1]
  return found === undefined ? null : Number(found)
}

/** Service Worker（workbox の generateSW）が先に保存するファイルの一覧（`url:"..."` を拾う） */
export function precacheUrls(swContent: string): string[] {
  return [...swContent.matchAll(/(?:\burl|"url"):\s*"([^"]+)"/g)].flatMap((m) =>
    m[1] === undefined ? [] : [m[1].replace(/^\.?\//, '')],
  )
}

/** 初回保存から外す素材の一覧と、実際の出力・取得時の保存先を照合する。出力パスから元の名前を引けるようにする。 */
function checkDeferredAssets(
  allFiles: readonly string[],
  sw: string,
  cached: ReadonlySet<string>,
  basenames: readonly string[] | undefined,
  cacheName: string,
  label: string,
  errors: string[],
  extension: 'webp' | 'mp3' = 'webp',
): ReadonlyMap<string, string> {
  const files = new Map<string, string>()
  if (basenames === undefined) return files
  const match = assetPathMatcher(basenames, extension)
  const route = cacheFirstRoute(sw, cacheName)
  if (basenames.length > 0 && route === null)
    errors.push(
      `dist/${PWA_SW_FILE} に、${label}をしまう決まり（runtimeCaching の ${cacheName}）がありません`,
    )
  if (basenames.length === 0 && route !== null)
    errors.push(
      `外す${label}が無いのに、runtimeCaching の ${cacheName} があります（vite.config.ts）`,
    )
  const counts = new Map<string, number>()
  for (const file of allFiles) {
    const base = match(file)
    const routed = route?.test(`/${file}`)
    if (base === null) {
      if (routed)
        errors.push(`${file} は ${cacheName} の対象外ですが、runtimeCaching の決まりに当たります`)
      continue
    }
    files.set(file, base)
    counts.set(base, (counts.get(base) ?? 0) + 1)
    if (cached.has(file))
      errors.push(`${file} が先に保存の一覧に入っています（${label}は裏で読む。globIgnores）`)
    if (routed === false)
      errors.push(`${file} が runtimeCaching の ${cacheName} の決まりに当たりません`)
  }
  // ハッシュの形式が変わって対象が漏れたり、別の素材と同名になったりしても検出する。
  for (const base of basenames) {
    const count = counts.get(base) ?? 0
    if (count !== 1)
      errors.push(
        `外す${label} ${base} が dist に ${count} 件あります（ちょうど1件のはず。ハッシュの形が変わった？）`,
      )
  }
  const maxEntries = cacheMaxEntries(sw, cacheName)
  if (route !== null && maxEntries !== basenames.length * 2)
    errors.push(
      `${cacheName} の maxEntries（${maxEntries ?? 'なし'}）は外したファイルの数の2倍（${basenames.length * 2}）にしてください`,
    )
  return files
}

/** PWA の検査：Service Worker と manifest がある、配るファイルがすべて先に保存され、配らないものは入っていない */
export function checkPwa(input: PwaInput): DistReport {
  const errors: string[] = []
  const notes: string[] = []
  if (!input.hasManifest) errors.push(`dist/${PWA_MANIFEST_FILE} がありません（vite-plugin-pwa）`)
  for (const icon of Object.values(PWA_ICONS)) {
    if (!input.allFiles.includes(icon)) errors.push(`dist/${icon} がありません（pnpm pwa-icons）`)
  }
  if (input.swContent === null) {
    errors.push(`dist/${PWA_SW_FILE} がありません（vite-plugin-pwa）`)
    return { errors, notes }
  }
  const urls = precacheUrls(input.swContent)
  const cached = new Set(urls)
  // 同じファイルが2回あると、版の値が食い違ったときに Service Worker の登録が止まる（workbox）。重なりもなくしておく
  const twice = urls.filter((url, i) => urls.indexOf(url) !== i)
  for (const url of new Set(twice)) errors.push(`${url} が先に保存の一覧に2回あります`)
  if (cached.size === 0) errors.push(`dist/${PWA_SW_FILE} に先に保存するファイルの一覧がありません`)
  // 森より後のエリアの背景は先に保存しない（M25 の D5）。外した物は runtimeCaching で、初めて読んだときにしまう
  const deferred = input.allFiles.filter((f) => deferredBackdropArea(f) !== null)
  const route = areaBackdropRoute(input.swContent)
  if (deferred.length > 0 && route === null)
    errors.push(
      `dist/${PWA_SW_FILE} に、エリアの背景をしまう決まり（runtimeCaching の ${AREA_BACKDROPS_CACHE}）がありません`,
    )
  for (const file of deferred) {
    if (cached.has(file))
      errors.push(
        `${file} が先に保存の一覧に入っています（エリアの背景は初めて入ったときに読む。globIgnores）`,
      )
    if (route !== null && !route.test(`/${file}`))
      errors.push(`${file} が runtimeCaching の ${AREA_BACKDROPS_CACHE} の決まりに当たりません`)
  }
  const monsters = input.monsters
  const deferredMonsters = checkDeferredAssets(
    input.allFiles,
    input.swContent,
    cached,
    monsters?.basenames,
    AREA_MONSTERS_CACHE,
    'モンスターの絵',
    errors,
  )
  const deferredStory = checkDeferredAssets(
    input.allFiles,
    input.swContent,
    cached,
    input.storyPictures,
    STORY_PICTURES_CACHE,
    '物語の挿絵',
    errors,
  )
  const deferredRoutes = checkDeferredAssets(
    input.allFiles,
    input.swContent,
    cached,
    input.areaRoutes,
    AREA_ROUTES_CACHE,
    'ステージ地図・木札',
    errors,
  )
  const deferredBgm = checkDeferredAssets(
    input.allFiles,
    input.swContent,
    cached,
    input.areaBgm,
    AREA_BGM_CACHE,
    '道中・物語の曲',
    errors,
    'mp3',
  )
  const missing = input.allFiles.filter(
    (f) =>
      !isPrecacheExempt(f) &&
      deferredBackdropArea(f) === null &&
      !deferredMonsters.has(f) &&
      !deferredStory.has(f) &&
      !deferredRoutes.has(f) &&
      !deferredBgm.has(f) &&
      !cached.has(f),
  )
  for (const file of missing.slice(0, 10))
    errors.push(`${file} が先に保存の一覧にありません（vite.config.ts の globPatterns）`)
  if (missing.length > 10)
    errors.push(`ほかに ${missing.length - 10} 個が先に保存の一覧にありません`)
  for (const url of cached) {
    if (isPrecacheExempt(url))
      errors.push(`${url} が先に保存の一覧に入っています（配らない・要らないもの）`)
    // dist にないものが1つでも入ると、本番で 404 になり、先に保存が全部失敗して Service Worker が入らない
    else if (!input.allFiles.includes(url))
      errors.push(`${url} が先に保存の一覧にあるのに、dist にありません`)
  }
  notes.push(`PWA：先に保存するファイル ${cached.size} 個`)
  const bytes = input.bytes
  if (bytes !== undefined) {
    const precached = [...cached].reduce((sum, url) => sum + (bytes[url] ?? 0), 0)
    if (precached > MAX_PRECACHE_BYTES)
      errors.push(
        `先に保存する量が ${Math.round(precached / 1000)}kB あります（上限 ${MAX_PRECACHE_BYTES / 1000}kB。art-limits.ts）`,
      )
    notes.push(`PWA：先に保存する量 ${Math.round(precached / 1000)}kB`)
    const byArea = new Map<string, number>()
    for (const file of deferred) {
      const area = deferredBackdropArea(file) ?? ''
      byArea.set(area, (byArea.get(area) ?? 0) + (bytes[file] ?? 0))
    }
    for (const [area, total] of byArea) {
      if (total > MAX_AREA_BACKDROP_BYTES)
        errors.push(
          `${area} の背景の合計が ${Math.round(total / 1000)}kB あります（1エリアの上限 ${MAX_AREA_BACKDROP_BYTES / 1000}kB）`,
        )
    }
    const deferredTotal = [...byArea.values()].reduce((sum, n) => sum + n, 0)
    notes.push(
      `PWA：先に保存しないエリアの背景 ${deferred.length} 個、合計 ${Math.round(deferredTotal / 1000)}kB`,
    )
    if (input.areaRoutes !== undefined) {
      const total = [...deferredRoutes.keys()].reduce((sum, file) => sum + (bytes[file] ?? 0), 0)
      notes.push(
        `PWA：先に保存しないステージ地図・木札 ${deferredRoutes.size} 個、合計 ${Math.round(total / 1000)}kB`,
      )
    }
    if (input.areaBgm !== undefined) {
      const total = [...deferredBgm.keys()].reduce((sum, file) => sum + (bytes[file] ?? 0), 0)
      notes.push(
        `PWA：先に保存しない道中・物語の曲 ${deferredBgm.size} 曲、合計 ${Math.round(total / 1000)}kB`,
      )
    }
    if (input.storyPictures !== undefined) {
      const total = [...deferredStory.keys()].reduce((sum, file) => sum + (bytes[file] ?? 0), 0)
      notes.push(
        `PWA：先に保存しない物語の挿絵 ${deferredStory.size} 個、合計 ${Math.round(total / 1000)}kB`,
      )
    }
    if (monsters !== undefined) {
      const monsterByArea = new Map<string, number>()
      for (const [file, base] of deferredMonsters) {
        const area = monsters.areaOf(base) ?? '?'
        monsterByArea.set(area, (monsterByArea.get(area) ?? 0) + (bytes[file] ?? 0))
      }
      for (const [area, total] of monsterByArea) {
        if (total > MAX_AREA_MONSTER_BYTES)
          errors.push(
            `${area} のモンスターの絵の合計が ${Math.round(total / 1000)}kB あります（1エリアの上限 ${MAX_AREA_MONSTER_BYTES / 1000}kB）`,
          )
      }
      const monsterTotal = [...monsterByArea.values()].reduce((sum, n) => sum + n, 0)
      notes.push(
        `PWA：先に保存しないモンスターの絵 ${deferredMonsters.size} 個、合計 ${Math.round(monsterTotal / 1000)}kB`,
      )
    }
  }
  return { errors, notes }
}

export type DistReport = {
  readonly errors: readonly string[]
  readonly notes: readonly string[]
}

/** dist の地図のタイル（assets/world-map-1-xxxx.webp・assets/world-map-1@960-xxxx.webp。M14 の D3） */
export function isMapTilePath(path: string): boolean {
  const file = path.replaceAll('\\', '/').split('/').pop() ?? ''
  return file.startsWith(MAP_TILE_PREFIX)
}

export function checkDist(input: DistCheckInput): DistReport {
  const errors: string[] = []
  const notes: string[] = []
  const found = (marker: string) => input.files.filter((f) => containsText(f.content, marker))

  for (const marker of input.fixtureMarkers) {
    for (const file of found(marker))
      errors.push(`${file.path} に fixtures の問題（${marker}）が入っています`)
  }
  for (const marker of input.devMarkers) {
    for (const file of found(marker))
      errors.push(`${file.path} に開発用のコード（${marker}）が入っています`)
  }
  for (const marker of input.storyMarkers ?? []) {
    if (found(marker).length === 0) errors.push(`物語（${marker}）が入っていません（M22 の Q7）`)
  }
  if (input.storyMarkers !== undefined) {
    const files = input.pwa?.allFiles ?? []
    if (!files.some((path) => STORY_FILE.test(path)))
      errors.push('物語の書体と絵のファイルが入っていません（M22 の Q7）')
  }
  for (const marker of input.testOnlyMarkers ?? []) {
    for (const file of found(marker))
      errors.push(`${file.path} にテスト用のライブラリ（${marker}）が入っています`)
  }

  const entries = entryChunkPaths(input.indexHtml)
  if (entries.length === 0) errors.push('index.html にエントリーのチャンクが見つかりません')

  const encoder = new TextEncoder()
  for (const file of input.files) {
    if (!file.path.endsWith('.js')) continue
    const bytes = encoder.encode(file.content).length
    if (bytes > MAX_CHUNK_BYTES)
      errors.push(
        `${file.path} が ${Math.round(bytes / 1000)}kB あります（上限 ${MAX_CHUNK_BYTES / 1000}kB。vite.config.ts の codeSplitting で分ける）`,
      )
  }
  if (!hasNoindex(input.indexHtml))
    errors.push('index.html に検索よけの meta（robots の noindex）がありません')
  if (input.headersFile === null) {
    errors.push('dist/_headers がありません（public/_headers）')
  } else if (!hasImmutableAssets(input.headersFile)) {
    errors.push('dist/_headers に /assets/* の長いキャッシュの指定がありません')
  }

  const media = input.media ?? []
  let mediaTotal = 0
  for (const file of media) {
    // PWA のアイコン（dist の直下の決まった名前の PNG）は、加工していない絵の検査と合計から外し、別の上限で見る（M18 の D9）
    if (isPwaIcon(file.path)) {
      if (file.bytes > MAX_PWA_ICON_BYTES)
        errors.push(
          `${file.path} が ${Math.round(file.bytes / 1000)}kB あります（アイコンの上限 ${MAX_PWA_ICON_BYTES / 1000}kB）`,
        )
      continue
    }
    mediaTotal += file.bytes
    const limit =
      recordingName(file.path) !== null
        ? MAX_BGM_BYTES
        : isMapTilePath(file.path)
          ? MAX_MAP_TILE_BYTES
          : MAX_IMAGE_BYTES
    if (file.bytes > limit)
      errors.push(
        `${file.path} が ${Math.round(file.bytes / 1000)}kB あります（1つの上限 ${limit / 1000}kB）`,
      )
    if (RAW_ART_EXTENSIONS.some((ext) => file.path.toLowerCase().endsWith(ext)))
      errors.push(
        `${file.path} は加工していない絵です（絵は pnpm art で WebP にして src/assets/art に置く）`,
      )
  }
  if (mediaTotal > MAX_MEDIA_TOTAL_BYTES)
    errors.push(
      `画像と音の合計が ${Math.round(mediaTotal / 1000)}kB あります（上限 ${MAX_MEDIA_TOTAL_BYTES / 1000}kB）`,
    )
  if (media.length > 0)
    notes.push(`画像と音：${media.length} 個、合計 ${Math.round(mediaTotal / 1000)}kB`)

  if (input.questionSample === null) {
    notes.push('本番の問題が0件なので、問題のチャンクの確かめを省きました')
  } else {
    const holders = found(input.questionSample).map((f) => f.path)
    const inEntry = holders.filter((p) => entries.includes(p))
    if (inEntry.length > 0) {
      errors.push(
        `問題がエントリーのチャンク（${inEntry.join('、')}）に入っています（別のチャンクに分ける）`,
      )
    } else if (holders.length === 0) {
      errors.push('本番の問題が、どのチャンクにも見つかりません')
    } else {
      notes.push(`問題は別のチャンク（${holders.join('、')}）にあります`)
    }
  }
  if (input.pwa !== undefined) {
    const pwa = checkPwa(input.pwa)
    errors.push(...pwa.errors)
    notes.push(...pwa.notes)
  }
  return { errors, notes }
}
