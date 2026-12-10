// アプリ（PWA）の e2e（M18 の D9）：本番のビルド（vite preview）で、1回開いて Service Worker が先に保存し終えたら、
// 電波を切って読み込み直しても、タイトルの［始める］が押せて、プレイヤーを作って地図まで進める。
// ほかの本番の e2e（clear・perf）は Service Worker を止めて回す（playwright.config.ts）。この spec だけ許す。
// Cloudflare に固有の動き（_headers が配られない など）は、仮公開の後に公開版で確かめる（M18 の D9 の 8）。

import { expect, test } from '@playwright/test'
import { createPlayer } from './helpers.ts'

test.use({ serviceWorkers: 'allow', viewport: { width: 375, height: 667 } })

test('1回開いた後は、電波を切っても遊び始められる', async ({ page, context }) => {
  test.setTimeout(3 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))

  await page.goto('/')
  // Service Worker が動き出す（install で先に保存し終えてから active になる）
  const cached = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    const names = await caches.keys()
    let count = 0
    for (const name of names) count += (await (await caches.open(name)).keys()).length
    return { active: registration.active !== null, count }
  })
  expect(cached.active, 'Service Worker が動いている').toBe(true)
  expect(cached.count, '先に保存したファイルの数').toBeGreaterThan(100)

  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('main .cbtn-primary')).toBeEnabled({ timeout: 30_000 })
  await createPlayer(page)
  await expect(page.locator('.map-screen')).toBeVisible()
  await page.screenshot({ path: 'test-results/pwa/offline-map.png' })
  await context.setOffline(false)
  expect(errors, 'ページの例外').toEqual([])
})
