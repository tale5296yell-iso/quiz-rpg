import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import {
  AREA_BACKDROPS_CACHE,
  AREA_BACKDROPS_MAX_ENTRIES,
  AREA_BGM_CACHE,
  AREA_BGM_MAX_ENTRIES,
  AREA_MONSTERS_CACHE,
  AREA_MONSTERS_MAX_ENTRIES,
  AREA_ROUTES_CACHE,
  AREA_ROUTES_MAX_ENTRIES,
  DEFERRED_BACKDROP_GLOBS,
  DEFERRED_BACKDROP_URL,
  DEFERRED_BGM_GLOBS,
  DEFERRED_BGM_URL,
  DEFERRED_MONSTER_GLOBS,
  DEFERRED_MONSTER_URL,
  DEFERRED_ROUTE_GLOBS,
  DEFERRED_ROUTE_URL,
  DEFERRED_STORY_GLOBS,
  DEFERRED_STORY_URL,
  PWA_ICONS,
  PWA_PRECACHE_GLOBS,
  STORY_PICTURES_CACHE,
  STORY_PICTURES_MAX_ENTRIES,
} from './scripts/lib/pwa-files.ts'
import { packQuestions } from './scripts/lib/question-pack.ts'

/** 画面の地の色（src/index.css の body）。manifest とアドレスバーの色にも使う */
const GROUND = '#08131b'

// https://vite.dev/config/
function withStory(mode: string): boolean {
  return mode === 'story' || mode === 'production'
}

export default defineConfig(({ mode }) => ({
  // 大きい問題集もオブジェクト形式で圧縮し、初回保存を約71kB減らす。
  json: { stringify: false },
  // 物語を入れた版の印（M22 の D1）。空なら、物語の動的 import ごと消える。読むのは App.tsx だけ。
  // 本番のビルド（production）にも入れる（M22 の Q7。いその決定 2026-12-15）。入れないのは、開発サーバー（今の e2e が
  // 物語なしで遊ぶ）・e2e 用のビルド（pnpm build:e2e）・テスト。.env.story を使わないのは、.gitignore が .env.* を除くため
  // JSX も配布用 React と同じランタイムにそろえる（開発版の jsxDEV は使えない）。
  oxc: mode === 'story' ? { jsx: { development: false } } : {},
  define: {
    // 開発パネルは import.meta.env.DEV で残し、配布する React は本番と共通にする。
    ...(mode === 'story' ? { 'process.env.NODE_ENV': JSON.stringify('production') } : {}),
    'import.meta.env.VITE_STORY': JSON.stringify(withStory(mode) ? '1' : ''),
  },
  plugins: [
    {
      name: 'pack-questions',
      apply: 'build',
      enforce: 'pre',
      transform(source, id) {
        const genre = /\/src\/data\/questions\/([a-z]+)\.json$/.exec(id)?.[1]
        if (!genre) return
        return { code: JSON.stringify(packQuestions(source, genre)), map: null }
      },
    },
    react(),
    tailwindcss(),
    // PWA（M18 の D9。design.md 8.10）：ホーム画面に追加して全画面で開き、1回開いたら電波がなくても遊べる。
    // 新しい版は自動で切り替えず、知らせてから（registerType: 'prompt'。src/ui/pwa/）。開発サーバーでは入れない
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      // manifest のアイコンはプラグインが先に保存の一覧に足す。iPhone のアイコンは manifest にないので、ここで足す
      includeAssets: [PWA_ICONS.appleTouch],
      manifest: {
        // 仮公開の版（物語入り）は、ホーム画面に入れてもデバッグの札が出るように、?debug 付きで始める。
        // 本番のアプリと見分けがつくように、名前も変える（いその依頼 2026-12-14）
        name: mode === 'story' ? 'ISO QUEST 開発版' : 'ISO QUEST',
        short_name: mode === 'story' ? 'ISO開発版' : 'ISO QUEST',
        lang: 'ja',
        start_url: mode === 'story' ? '/?debug' : '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: GROUND,
        background_color: GROUND,
        icons: [
          { src: PWA_ICONS.icon192, sizes: '192x192', type: 'image/png' },
          { src: PWA_ICONS.icon512, sizes: '512x512', type: 'image/png' },
          { src: PWA_ICONS.maskable512, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      integration: {
        beforeBuildServiceWorker({ workbox }) {
          // 配信切り替え中に旧 HTML が返っても、新版の入口として保存しない。
          // 旧形式のキーに残った不一致の HTML も再利用しないよう、キーにも同じ値を使う。
          if (!workbox.globDirectory) throw new Error('ビルドの出力先がありません')
          const html = readFileSync(join(workbox.globDirectory, 'index.html'))
          const integrity = `sha256-${createHash('sha256').update(html).digest('base64')}`
          workbox.manifestTransforms = [
            ...(workbox.manifestTransforms ?? []),
            (manifest) => {
              const entry = manifest.find((file) => file.url === 'index.html')
              if (!entry) throw new Error('初回保存の一覧に起動ページがありません')
              entry.integrity = integrity
              entry.revision = integrity
              return { manifest, warnings: [] }
            },
          ]
        },
      },
      workbox: {
        // 初回も登録直後から絵の先読みをキャッシュする。更新時は今までどおり、切り替えの操作を待つ。
        clientsClaim: true,
        // 拡張子ではっきり書く。_headers（Cloudflare に上がらない）と woff（woff2 で足りる）を入れない（M18 の計画レビュー）
        globPatterns: [...PWA_PRECACHE_GLOBS],
        // 森より後のエリアの背景は先に保存しない（M25 の D5。M24 の Q6：初めて入ったときに読む）。
        // 地図で行けるエリアの背景は、手が空いたときに裏で読む（src/ui/art/backdropPrefetch.ts）
        // 森より後のエリアのモンスターの絵も先に保存しない（M28 の前の案B。docs/plans/M28-precache.md）。
        // 地図で行けるエリア・家族の仲間の顔は、裏で読む（src/ui/art/backdropPrefetch.ts の prefetchArt）
        globIgnores: [
          '**/node_modules/**/*',
          ...DEFERRED_BACKDROP_GLOBS,
          ...DEFERRED_ROUTE_GLOBS,
          ...DEFERRED_MONSTER_GLOBS,
          ...DEFERRED_BGM_GLOBS,
          ...(withStory(mode) ? DEFERRED_STORY_GLOBS : []),
        ],
        // 種類ごとに2世代分まで残す。対象が空ならルートを作らない。
        runtimeCaching: [
          {
            urlPattern: DEFERRED_BACKDROP_URL,
            cacheName: AREA_BACKDROPS_CACHE,
            maxEntries: AREA_BACKDROPS_MAX_ENTRIES,
          },
          {
            urlPattern: DEFERRED_ROUTE_URL,
            cacheName: AREA_ROUTES_CACHE,
            maxEntries: AREA_ROUTES_MAX_ENTRIES,
          },
          {
            urlPattern: DEFERRED_MONSTER_URL,
            cacheName: AREA_MONSTERS_CACHE,
            maxEntries: AREA_MONSTERS_MAX_ENTRIES,
          },
          {
            urlPattern: DEFERRED_BGM_URL,
            cacheName: AREA_BGM_CACHE,
            maxEntries: AREA_BGM_MAX_ENTRIES,
          },
          {
            urlPattern: withStory(mode) ? DEFERRED_STORY_URL : null,
            cacheName: STORY_PICTURES_CACHE,
            maxEntries: STORY_PICTURES_MAX_ENTRIES,
          },
        ].flatMap(({ urlPattern, cacheName, maxEntries }) =>
          urlPattern === null
            ? []
            : [
                {
                  urlPattern,
                  handler: 'CacheFirst' as const,
                  options: {
                    cacheName,
                    expiration: { maxEntries },
                    cacheableResponse: { statuses: [200] },
                  },
                },
              ],
        ),
        // いちばん大きいファイル（地図の絵・入口の JS）が入るように。check-dist が「配るファイルがすべて入った」を確かめる
        maximumFileSizeToCacheInBytes: 5_000_000,
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // 依存パッケージを入口のチャンクから分ける（M6 の D5）。Vite 8（rolldown）では manualChunks ではなく codeSplitting.groups で書く。
  // パスの区切りは Windows の \ にも合わせる。問題（src/data）は今までどおり別のチャンク（check-dist が確かめる）
  build: {
    // 小さなフォントも別ファイルで配信する。CSSへのbase64埋め込みと旧端末用woffの初回保存を避ける。
    assetsInlineLimit: (path) => (/\.woff2?$/.test(path) ? false : undefined),
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // 全エリアのステージ地図の座標と素材の一覧を入口から分ける。
            { name: 'stage-routes', test: /src[\\/]ui[\\/]view[\\/](stageRoute|routeArt)\.ts$/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'vendor', test: /node_modules[\\/](dexie|zod)[\\/]/ },
            // 初回保存用の入口に画像の先読み処理をまとめて埋め込まない。
            { name: 'art-prefetch', test: /src[\\/]ui[\\/]art[\\/]backdropPrefetch\.ts$/ },
            // 各画面に共通のアイコンをまとめ、入口の JavaScript を 500kB 以内に保つ。
            { name: 'ui-icons', test: /src[\\/]ui[\\/]components[\\/]Icon\.tsx$/ },
            // 技の作画は独立した描画関数のみ。ゲーム本体の入口と分ける。
            {
              name: 'battle-art',
              test: /src[\\/]ui[\\/]effects[\\/](spellPaint|maouMagic|maouPaint|enemyPaint|isoBrush|isoCards)\.ts$/,
            },
            // 旧セーブを換算するコードと固定表。現行のゲーム設定に依存せず、入口の肥大化を防ぐ。
            { name: 'save-migration', test: /src[\\/]db[\\/](migrateV9|migrationStatsV9)\.ts$/ },
            // 画面の文言・技の説明・名前と共通の文言処理をまとめ、入口のサイズを抑える。
            {
              name: 'skill-text',
              test: /src[\\/]text[\\/](allyArts|skillGrowth|partySkills|battle|names|entry|sentences|companions|field|screens)\.ts$/,
            },
            // ゲームのロジック（M24 で仲間の仕組みが増え、入口のチャンクが 500kB を越えたため分けた）
            { name: 'game', test: /src[\\/]game[\\/]/ },
          ],
        },
      },
    },
  },
  // pnpm playtest（vite --mode playtest）：プレイテストの間、ファイルの変更を見張らず、HMR とページの読み込み直しをしない。
  // M5 の作業でファイルが変わっても、メモリ上のプレイヤーが消えないように（M3 の D18）
  server:
    mode === 'playtest'
      ? {
          watch: null,
          hmr: false,
        }
      : {},
}))
