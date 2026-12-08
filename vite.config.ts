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
