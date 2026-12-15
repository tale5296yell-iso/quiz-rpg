// ビルド結果（dist）の検査の判定（M3 の 2.10・C4・C13）。純粋関数（ファイルの読み込みは scripts/check-dist.ts）。
// - 本番のビルドに、fixtures の問題と、開発用（src/dev）のコードが入っていない
// - 本番の問題が、index.html から読むエントリーのチャンクではなく、別のチャンクにある（design.md 9.4）
// - JS のチャンクが大きすぎない。検索よけの meta と、キャッシュのヘッダー（_headers）がある（M6 の D4・D5）

import {
  MAP_TILE_PREFIX,
  MAX_IMAGE_BYTES,
  MAX_MAP_TILE_BYTES,
  MAX_MEDIA_TOTAL_BYTES,
} from './art-limits.ts'
import {
  isPrecacheExempt,
  isPwaIcon,
  MAX_PWA_ICON_BYTES,
  PWA_ICONS,
  PWA_MANIFEST_FILE,
  PWA_SW_FILE,
} from './pwa-files.ts'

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
}

/** Service Worker（workbox の generateSW）が先に保存するファイルの一覧（`url:"..."` を拾う） */
export function precacheUrls(swContent: string): string[] {
  return [...swContent.matchAll(/\burl:\s*"([^"]+)"/g)].flatMap((m) =>
    m[1] === undefined ? [] : [m[1].replace(/^\.?\//, '')],
  )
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
  const missing = input.allFiles.filter((f) => !isPrecacheExempt(f) && !cached.has(f))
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
    const limit = isMapTilePath(file.path) ? MAX_MAP_TILE_BYTES : MAX_IMAGE_BYTES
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
