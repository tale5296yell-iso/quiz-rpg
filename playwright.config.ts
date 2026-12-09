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
    // BGM は切っておく（曲の書き出しが CPU を使い、時間を測るテストが揺れないように。M11 の 3.1）。
    // 端末の設定のキーと形は src/ui/device/ の deviceStorage.ts・deviceSettings.ts と同じ
    storageState: {
      cookies: [],
      origins: [
        {
          origin: 'http://localhost:5173',
          localStorage: [
            {
              name: 'shitteru-quest:device:v1',
              value: JSON.stringify({
                v: 2,
                starPreview: true,
                showQuestionId: false,
                sound: true,
                bgm: false,
              }),
            },
          ],
        },
      ],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm dev --port 5173 --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
