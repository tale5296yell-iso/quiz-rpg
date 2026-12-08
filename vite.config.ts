import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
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
