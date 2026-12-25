// PWA（M18 の D9）のファイルの決まり。vite.config.ts と check-dist の両方が読む（ずれないように1か所に）。

import areasJson from '../../src/data/areas.json' with { type: 'json' }
import artJson from '../../src/data/art.json' with { type: 'json' }
import monstersJson from '../../src/data/monsters.json' with { type: 'json' }
import { AreasFileSchema, ArtCatalogSchema, MonstersFileSchema } from '../../src/data/schema.ts'
import { castlePictures, chapterPictures, talkPictures } from '../../src/story/pictureGroups.ts'
import { deferredMonsterFiles, deferredMonsterImages } from '../../src/ui/view/deferredArt.ts'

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
export const PWA_PRECACHE_GLOBS = ['**/*.{js,css,html,webp,woff2,mp3}'] as const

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
 * 森（最初のエリア）より後のエリアの「戦闘・すみか・道」。窓の絵・世界地図・効果音・書体は先に保存。
 * ステージ地図・木札、モンスターの絵と後半の挿絵・道中曲は、別の一覧を使う。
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
  'volcano',
  'seatemple',
  'toyland',
  'skytemple',
  'ice',
  'darkforest',
  'castle',
] as const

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
export const AREA_BACKDROPS_MAX_ENTRIES =
  Object.keys(artJson.backdrops).filter(
    (name) => deferredBackdropArea(`assets/${name}-hash.webp`) !== null,
  ).length * 2

/** 先に保存しない背景なら、そのエリアの ID（そうでなければ null） */
export function deferredBackdropArea(relPath: string): string | null {
  return DEFERRED_BACKDROP_PATH.exec(relPath)?.[1] ?? null
}

/*
 * 先に保存しないモンスターの絵（M28 の前の案B。docs/plans/M28-precache.md の 4.1・4.2）。
 * 森（最初のエリア）より後のエリアに出るザコ・ぬし・レアの絵（目閉じ・腕なし・やられ顔を含む）。修行の子と森の子は外さない。
 * どれを外すかは、アプリ（戦闘の写し・先読み）と同じ関数 src/ui/view/deferredArt.ts で、JSON から作る
 * （load.ts・import.meta.glob を通さない）。ファイル名の形（zako- など）では決めない。
 * dist のファイルは assets/<名前>-<8文字のハッシュ>.webp。名前ごとに並べ、ハッシュを8文字に限る
 * （<名前>-* のような広い決まりにしない。ほかの子の絵を巻き込まないように）。
 * 戻すとき（4.9）：DEFERRED_MONSTER_BASENAMES を空にすると、ルートは省かれ（vite.config.ts）、check-dist は全件が
 * 先に保存にあることを確かめる。そのときは MAX_PRECACHE_BYTES を全件の実測 ＋ 余裕にする（32MB には戻せない）
 */
const parsedAreas = AreasFileSchema.parse(areasJson)
const parsedMonsters = MonstersFileSchema.parse(monstersJson)
const parsedArt = ArtCatalogSchema.parse(artJson)
const monsterById = new Map(parsedMonsters.map((m) => [m.id, m]))

/** 外す絵の組の名前（art.json の monsters のキー） */
export const DEFERRED_MONSTER_IMAGES: readonly string[] = deferredMonsterImages(
  parsedAreas,
  monsterById,
)

/** 外すファイルの名前（ハッシュの前。"eigon"・"eigon-blink" など。art.json にある差分だけ） */
export const DEFERRED_MONSTER_BASENAMES: readonly string[] = deferredMonsterFiles(
  DEFERRED_MONSTER_IMAGES,
  parsedArt,
).map((file) => file.split('/').at(-1) ?? file)

/** 外すファイルの名前 → いちばん先に出るエリアの ID（1エリアの上限を数えるため） */
const MONSTER_AREA_BY_BASENAME: ReadonlyMap<string, string> = (() => {
  const map = new Map<string, string>()
  const sorted = [...parsedAreas].sort((a, b) => a.order - b.order)
  for (const area of sorted.slice(1)) {
    const images = deferredMonsterImages([sorted[0] ?? area, area], monsterById)
    for (const file of deferredMonsterFiles(images, parsedArt)) {
      const base = file.split('/').at(-1) ?? file
      if (!map.has(base)) map.set(base, area.id)
    }
  }
  return map
})()

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 外すファイルのハッシュの長さ（vite の出力。check-dist が、期待する各ファイルがちょうど1件に当たることも確かめる） */
const HASH = '[\\w-]{8}'

/**
 * 外すファイルの名前の一覧から、dist からの相対パス（assets/eigon-blink-xxxxxxxx.webp）を見分ける関数を作る。
 * 当たれば、そのファイルの名前（ハッシュの前）。一覧が空なら、いつも null
 */
export function assetPathMatcher(
  basenames: readonly string[],
  extension: 'webp' | 'mp3' = 'webp',
): (relPath: string) => string | null {
  if (basenames.length === 0) return () => null
  const pattern = new RegExp(
    `^assets/(${basenames.map(escapeRegExp).join('|')})-${HASH}\\.${extension}$`,
  )
  return (relPath) => pattern.exec(relPath)?.[1] ?? null
}

/** 外す素材をファイル名で厳密に指定する。ハッシュ部分は glob でも8文字に限る。 */
function deferredAssetsRule(basenames: readonly string[], extension: 'webp' | 'mp3' = 'webp') {
  const names = basenames.map(escapeRegExp).join('|')
  return {
    url: names.length === 0 ? null : new RegExp(`/assets/(?:${names})-${HASH}\\.${extension}$`),
    globs: basenames.map((base) => `assets/${base}-????????.${extension}`),
  }
}

/** はじまりの森以外のステージ地図と木札。世界地図はすべて初回保存に残す。 */
export const DEFERRED_ROUTE_BASENAMES = DEFERRED_BACKDROP_AREA_IDS.flatMap((id) => [
  `${id}-route`,
  `${id}-sign`,
])
export const { url: DEFERRED_ROUTE_URL, globs: DEFERRED_ROUTE_GLOBS } =
  deferredAssetsRule(DEFERRED_ROUTE_BASENAMES)
export const AREA_ROUTES_CACHE = 'area-routes'
export const AREA_ROUTES_MAX_ENTRIES = DEFERRED_ROUTE_BASENAMES.length * 2

/** タイトル・地図・通常戦・ぬし戦・はじまりの森は初回保存。ほかの道中と物語の録音は必要な場面で保存する。 */
export const DEFERRED_BGM_BASENAMES = [
  'cave',
  'fruit',
  'library',
  'volcano',
  'toyland',
  'skytemple',
  'ice',
  'darkforest',
  'castle',
  'home',
  'bond',
] as const
export const { url: DEFERRED_BGM_URL, globs: DEFERRED_BGM_GLOBS } = deferredAssetsRule(
  DEFERRED_BGM_BASENAMES,
  'mp3',
)
export const AREA_BGM_CACHE = 'area-bgm'
export const AREA_BGM_MAX_ENTRIES = DEFERRED_BGM_BASENAMES.length * 2

const matchDeferredMonster = assetPathMatcher(DEFERRED_MONSTER_BASENAMES)
export const { url: DEFERRED_MONSTER_URL, globs: DEFERRED_MONSTER_GLOBS } = deferredAssetsRule(
  DEFERRED_MONSTER_BASENAMES,
)

/** 物語の先読みと同じ一覧。短い名前の挿絵もあるので、接頭辞では判定しない。 */
export const DEFERRED_STORY_BASENAMES: readonly string[] = [
  ...Object.entries(talkPictures).flatMap(([id, { blink }]) =>
    blink ? [`talk-${id}`, `talk-${id}-blink`] : [`talk-${id}`],
  ),
  ...Object.values(chapterPictures)
    .flat()
    .map((key) => `story-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`),
  ...castlePictures.map((key) =>
    ['eigon', 'kumagon', 'mother', 'shishiou'].includes(key) ? `castle-${key}` : key,
  ),
]
export const { url: DEFERRED_STORY_URL, globs: DEFERRED_STORY_GLOBS } =
  deferredAssetsRule(DEFERRED_STORY_BASENAMES)
export const STORY_PICTURES_CACHE = 'story-pictures'
export const STORY_PICTURES_MAX_ENTRIES = DEFERRED_STORY_BASENAMES.length * 2

/** 外したモンスターの絵を、初めて読んだときにしまうキャッシュの名前 */
export const AREA_MONSTERS_CACHE = 'area-monsters'

/** area-monsters に残す数の上限（外すファイルの数の2倍。描き直してハッシュが変わったときに溜まり続けない。4.2） */
export const AREA_MONSTERS_MAX_ENTRIES = DEFERRED_MONSTER_BASENAMES.length * 2

/** dist からの相対パスが、先に保存しないモンスターの絵なら、ファイルの名前（ハッシュの前）。そうでなければ null */
export function deferredMonsterBasename(relPath: string): string | null {
  return matchDeferredMonster(relPath)
}

/** 先に保存しないモンスターの絵なら、そのエリアの ID（そうでなければ null） */
export function deferredMonsterArea(relPath: string): string | null {
  const base = deferredMonsterBasename(relPath)
  return base === null ? null : (MONSTER_AREA_BY_BASENAME.get(base) ?? null)
}

/** 外すファイルの名前（ハッシュの前）の、いちばん先に出るエリアの ID */
export function deferredMonsterAreaOf(basename: string): string | null {
  return MONSTER_AREA_BY_BASENAME.get(basename) ?? null
}
