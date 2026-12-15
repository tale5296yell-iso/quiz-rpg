// Playwright（M9 の D12）。`pnpm e2e` で開発サーバー（5173）に当てる。`pnpm check` には入れない。
// 開発サーバーが動いていれば、それを使う（Vite は同じプロジェクトで2つ目を起こせない）。
// 森のクリアの通し（e2e/clear.spec.ts。M12 の D2）と、起動と地図の重さ（e2e/perf.spec.ts。M18 の D2）と、
// アプリ（PWA）の電波なしの起動（e2e/pwa.spec.ts。M18 の D9）だけは、本番のビルドを vite preview（4173）で配って当てる。
// dist が要るので、手元では先に `pnpm build:e2e`（物語を外した本番のビルド。`pnpm build` の dist は物語が入り、
// 森のクリアの通しがプロローグで止まる。M22 の Q7）。dist がなければ（CI を除き）本番の project を外す。

import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

const DEV_URL = 'http://localhost:5173'
const PROD_URL = 'http://localhost:4173'
/** 物語を入れた版（pnpm build:story の dist-story。M22 の D10） */
const STORY_URL = 'http://localhost:4174'
/** 本番のビルドに当てる spec。開発サーバーの project からは外す（両方で同じ正規表現を使う。M18 の計画レビュー） */
const PROD_SPECS = /(clear|perf|pwa)\.spec\.ts/
const STORY_SPECS = /story\.spec\.ts/
/** 1つの操作の上限。止まったときに、テスト全体の時間切れ（5〜10分）まで待たず、止まった操作で落ちるように */
const ACTION_TIMEOUT_MS = 15_000
const withProduction = process.env.CI !== undefined || existsSync('dist/index.html')
const withStory = process.env.CI !== undefined || existsSync('dist-story/index.html')
/**
 * 使うブラウザ。クラウドのセッションは Playwright のブラウザを落とせないので、入っている Chrome を使う
 * （`PW_CHANNEL=chrome`。.claude/hooks/cloud-setup.sh が入れる。2026-12-15、dev-kit のクラウド移行）。空なら Playwright の Chromium
 */
const CHANNEL = process.env.PW_CHANNEL || undefined

/**
 * 端末の設定。BGM は切っておく（曲の書き出しが CPU を使い、時間を測るテストが揺れないように。M11 の 3.1）。
 * ★の先出しはオン（clear.spec は★がいちばん多いジャンルを選ぶ）。
 * キーと形は src/ui/device/ の deviceStorage.ts・deviceSettings.ts と同じ
 */
function deviceState(origin: string) {
  return {
    cookies: [],
    origins: [
      {
        origin,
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
  }
}

export default defineConfig({
  testDir: './e2e',
  // 画面の大きさごとに新しいプレイヤーで1戦するので、1本ずつ順に
  workers: 1,
  timeout: 120_000,
  reporter: 'list',
  use: { trace: 'off' },
  projects: [
    {
      name: 'chromium',
      testIgnore: [PROD_SPECS, STORY_SPECS],
      use: {
        ...devices['Desktop Chrome'],
        channel: CHANNEL,
        baseURL: DEV_URL,
        storageState: deviceState(DEV_URL),
        actionTimeout: ACTION_TIMEOUT_MS,
      },
    },
    ...(withProduction
      ? [
          {
            name: 'production',
            testMatch: PROD_SPECS,
            use: {
              ...devices['Desktop Chrome'],
              channel: CHANNEL,
              baseURL: PROD_URL,
              storageState: deviceState(PROD_URL),
              actionTimeout: ACTION_TIMEOUT_MS,
              // Service Worker を止める（先に保存する約15MB の通信が、時間の測りと操作に混ざらないように。
              // M18 の D9）。pwa.spec.ts だけ test.use で許す
              serviceWorkers: 'block' as const,
            },
          },
        ]
      : []),
    ...(withStory
      ? [
          {
            name: 'story',
            testMatch: STORY_SPECS,
            use: {
              ...devices['Desktop Chrome'],
              channel: CHANNEL,
              baseURL: STORY_URL,
              storageState: deviceState(STORY_URL),
              actionTimeout: ACTION_TIMEOUT_MS,
              serviceWorkers: 'block' as const,
            },
          },
        ]
      : []),
  ],
  webServer: [
    {
      command: 'pnpm dev --port 5173 --strictPort',
      url: DEV_URL,
      reuseExistingServer: true,
      timeout: 60_000,
    },
    ...(withProduction
      ? [
          {
            command: 'pnpm preview --port 4173 --strictPort --bypass-lock',
            url: PROD_URL,
            reuseExistingServer: true,
            timeout: 60_000,
          },
        ]
      : []),
    ...(withStory
      ? [
          {
            // 本番（4173）と並べて、わざと2つ目を立てる。Vite の二重起動の見張りを外す
            command: 'pnpm preview --outDir dist-story --port 4174 --strictPort --bypass-lock',
            url: STORY_URL,
            reuseExistingServer: true,
            timeout: 60_000,
          },
        ]
      : []),
  ],
})
