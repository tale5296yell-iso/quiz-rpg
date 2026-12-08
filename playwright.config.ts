// Playwright（M9 の D12）。`pnpm e2e` で開発サーバー（5173）に当てる。`pnpm check` には入れない。
// 開発サーバーが動いていれば、それを使う（Vite は同じプロジェクトで2つ目を起こせない）。

import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  // 画面の大きさごとに新しいプレイヤーで1戦するので、1本ずつ順に
  workers: 1,
  timeout: 120_000,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm dev --port 5173 --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
