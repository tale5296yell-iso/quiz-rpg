import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { PWA_ICONS, PWA_PRECACHE_GLOBS } from './scripts/lib/pwa-files.ts'

/** 画面の地の色（src/index.css の body）。manifest とアドレスバーの色にも使う */
const GROUND = '#08131b'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  // 物語を入れた版の印（M22 の D1。pnpm dev:story・build:story だけ '1'）。空なら、物語の動的 import ごと消える。
  // 読むのは App.tsx だけ。.env.story を使わないのは、.gitignore が .env.* を除いているため
  // VITE_COMMIT：ビルドしたコミットの番号（GitHub Actions の GITHUB_SHA）。タイトル画面の隅に短く出す
  define: {
    'import.meta.env.VITE_STORY': JSON.stringify(mode === 'story' ? '1' : ''),
    'import.meta.env.VITE_COMMIT': JSON.stringify(process.env.GITHUB_SHA ?? ''),
  },
  plugins: [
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
      workbox: {
        // 拡張子ではっきり書く。_headers（Cloudflare に上がらない）と woff（woff2 で足りる）を入れない（M18 の計画レビュー）
        globPatterns: [...PWA_PRECACHE_GLOBS],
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
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'vendor', test: /node_modules[\\/](dexie|zod)[\\/]/ },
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
