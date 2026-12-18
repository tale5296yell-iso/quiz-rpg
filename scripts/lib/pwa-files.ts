// PWA（M18 の D9）のファイルの決まり。vite.config.ts と check-dist の両方が読む（ずれないように1か所に）。

/** アイコン（public/ の直下に置き、dist の直下に配る。ハッシュは付かない） */
export const PWA_ICONS = {
  icon192: 'pwa-192.png',
  icon512: 'pwa-512.png',
  maskable512: 'maskable-512.png',
  /** iPhone のホーム画面（iOS は manifest のアイコンを使わない） */
  appleTouch: 'apple-touch-icon.png',
} as const

/** アイコン1枚の大きさの上限（加工していない絵の検査と、画像と音の合計の上限からは外す） */
export const MAX_PWA_ICON_BYTES = 100_000

/**
 * Service Worker が先に保存するもの（workbox の globPatterns）。manifest と、manifest のアイコンは vite-plugin-pwa が
 * 自分で足すので入れない（入れると一覧に2回ずつ入る）。iPhone のアイコンは vite.config.ts の includeAssets で足す
 */
export const PWA_PRECACHE_GLOBS = ['**/*.{js,css,html,webp,woff2}'] as const

/** Service Worker と manifest のファイル（dist の直下） */
export const PWA_SW_FILE = 'sw.js'
export const PWA_MANIFEST_FILE = 'manifest.webmanifest'

/**
 * 先に保存しなくてよい・してはいけない、dist のファイル。_headers は wrangler が配らない（一覧に入ると本番で 404 になり、
 * 先に保存が全部失敗する）。woff は woff2 を読めない古いブラウザ用。Service Worker 自身と workbox は保存の対象外
 */
export function isPrecacheExempt(relPath: string): boolean {
  const name = relPath.split('/').at(-1) ?? relPath
  return (
    name === '_headers' ||
    name === PWA_SW_FILE ||
    name === 'registerSW.js' ||
    /^workbox-[\w-]+\.js$/.test(name) ||
    name.endsWith('.woff') ||
    name.endsWith('.map')
  )
}

/** PWA のアイコンか（dist の直下の決まった名前だけ） */
export function isPwaIcon(relPath: string): boolean {
  return (Object.values(PWA_ICONS) as string[]).includes(relPath)
}

/**
 * 先に保存しない、エリアの背景（M25 の D5。M24 の Q6 で いそが決めた：エリアの背景は、初めて入ったときに読む）。
 * 森（最初のエリア）より後のエリアの「戦闘・すみか・道1〜4」。窓の絵（sheet-<area>）・モンスター・地図・物語の絵
 * （story-lair-* など）・音・書体は今までどおり先に保存する。
 * 決まりはエリアの ID で頭を固定する（`*-lair-*` のように書くと、物語の部屋の絵 story-lair-evening にも当たる。計画レビュー E2）。
 * 並びは「areas.json の最初のエリア以外の ID」と一致する（check-dist.test.ts が確かめる）。festival は M25 の PR A で足す
 */
export const DEFERRED_BACKDROP_AREA_IDS = [
  'cave',
  'ruins',
  'fruit',
  'snow',
  'festival',
  'factory',
  'observatory',
  'library',
] as const

/** 1エリアの背景の枚数（戦闘・すみか・道1〜4） */
const BACKDROPS_PER_AREA = 6

const DEFERRED_ALT = DEFERRED_BACKDROP_AREA_IDS.join('|')
/** dist からの相対パス（assets/cave-field-1-xxxx.webp）で、先に保存しない背景か */
const DEFERRED_BACKDROP_PATH = new RegExp(
  `^assets/(${DEFERRED_ALT})-(?:battle|lair|field-\\d+)-[\\w-]+\\.webp$`,
)

/**
 * Service Worker の runtimeCaching で当てる URL の決まり（同じオリジンの URL の途中に当たればよい。workbox の RegExpRoute）。
 * 先に保存しない背景（DEFERRED_BACKDROP_PATH）と同じ形
 */
export const DEFERRED_BACKDROP_URL = new RegExp(
  `/assets/(?:${DEFERRED_ALT})-(?:battle|lair|field-\\d+)-[\\w-]+\\.webp$`,
)

/** workbox の globIgnores（先に保存の一覧から外す。check-dist が DEFERRED_BACKDROP_PATH と食い違わないことを確かめる） */
export const DEFERRED_BACKDROP_GLOBS: readonly string[] = DEFERRED_BACKDROP_AREA_IDS.flatMap(
  (id) => [
    `assets/${id}-battle-*.webp`,
    `assets/${id}-lair-*.webp`,
    `assets/${id}-field-[0-9]*-*.webp`,
  ],
)

/** 外した背景を、初めて読んだときにしまうキャッシュの名前 */
export const AREA_BACKDROPS_CACHE = 'area-backdrops'

/**
 * area-backdrops に残す枚数の上限（背景の枚数の2倍。描き直して名前のハッシュが変わったときに、古いファイルが溜まり続けない。
 * 計画レビュー E8）
 */
export const AREA_BACKDROPS_MAX_ENTRIES = DEFERRED_BACKDROP_AREA_IDS.length * BACKDROPS_PER_AREA * 2

/** 先に保存しない背景なら、そのエリアの ID（そうでなければ null） */
export function deferredBackdropArea(relPath: string): string | null {
  return DEFERRED_BACKDROP_PATH.exec(relPath)?.[1] ?? null
}
