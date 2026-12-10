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
