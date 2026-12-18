// アプリ（PWA）の e2e（M18 の D9）：本番のビルド（vite preview）で、1回開いて Service Worker が先に保存し終えたら、
// 電波を切って読み込み直しても、タイトルの［始める］が押せて、プレイヤーを作って地図まで進める。
// ほかの本番の e2e（clear・perf）は Service Worker を止めて回す（playwright.config.ts）。この spec だけ許す。
// Cloudflare に固有の動き（_headers が配られない など）は、仮公開の後に公開版で確かめる（M18 の D9 の 8）。
// M25 の D5：森より後のエリアの背景は先に保存せず、行けるエリアの分を裏で読む。電波が無くて読めない背景は隠す。

import { expect, type Page, test } from '@playwright/test'
import { closeSheets, createPlayer, PROD_DB_NAME, settle, transitionDone } from './helpers.ts'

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

/** 先に保存しない背景（scripts/lib/pwa-files.ts の DEFERRED_BACKDROP_URL と同じ形） */
const DEFERRED =
  /\/assets\/(?:cave|ruins|fruit|snow|festival|factory|observatory|library)-(?:battle|lair|field-\d+)-[\w-]+\.webp$/
/** 外した背景をしまうキャッシュ（AREA_BACKDROPS_CACHE） */
const AREA_CACHE = 'area-backdrops'

/** 先に保存のキャッシュ（workbox-precache-…）と area-backdrops の URL（パスだけ） */
async function cachedPaths(page: Page): Promise<{ precache: string[]; area: string[] }> {
  return page.evaluate(async (areaCache) => {
    const precache: string[] = []
    const area: string[] = []
    for (const name of await caches.keys()) {
      const keys = await (await caches.open(name)).keys()
      const paths = keys.map((r) => new URL(r.url).pathname)
      if (name === areaCache) area.push(...paths)
      else precache.push(...paths)
    }
    return { precache, area }
  }, AREA_CACHE)
}

/** 読めなかった img（壊れた絵）のうち、隠していない物の数と、読めなかった img の数 */
async function brokenImages(page: Page): Promise<{ shown: number; broken: number }> {
  return page.evaluate(() => {
    const broken = [...document.images].filter((img) => img.complete && img.naturalWidth === 0)
    const shown = broken.filter((img) => getComputedStyle(img).visibility !== 'hidden')
    return { shown: shown.length, broken: broken.length }
  })
}

/** タイトル → プレイヤーを選ぶ → 地図（知らせの窓を閉じる） */
async function continuePlayer(page: Page): Promise<void> {
  await expect(page.locator('main .cbtn-primary')).toBeEnabled({ timeout: 30_000 })
  await settle(page)
  await page.locator('main .cbtn-primary').click()
  await expect(page.locator('.sel-row').first()).toBeVisible()
  await settle(page)
  await page.locator('.sel-row').first().click()
  await expect(page.locator('.map-screen')).toBeVisible()
  await settle(page)
  await closeSheets(page)
}

/** 地図 → 遺跡のステージ一覧 */
async function openRuins(page: Page): Promise<void> {
  await page.locator('[data-spot="ruins"]').click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
}

test('森より後のエリアの背景は先に保存せず、行けるようになったら裏で読む。電波が無くても壊れない', async ({
  page,
  context,
}) => {
  test.setTimeout(4 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))

  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  // 先に保存に、外した背景は無い。森の背景と、窓の絵（sheet-cave）は入っている
  const first = await cachedPaths(page)
  expect(
    first.precache.filter((p) => DEFERRED.test(p)),
    '先に保存に外した背景',
  ).toEqual([])
  expect(
    first.precache.some((p) => /\/assets\/forest-battle-/.test(p)),
    '森の戦闘の背景',
  ).toBe(true)
  expect(
    first.precache.some((p) => /\/assets\/sheet-cave-/.test(p)),
    '洞窟の窓の絵',
  ).toBe(true)

  // プレイヤーを作り、森と洞窟をクリアしたことにする（洞窟・遺跡が行ける。本番のビルドには開発用パネルが無いので、保存を直す）
  await createPlayer(page)
  await page.evaluate(async (dbName) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(dbName)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('saves', 'readwrite')
      const store = tx.objectStore('saves')
      const all = store.getAll()
      all.onsuccess = () => {
        for (const save of all.result) {
          save.progress.clearedAreaIds = ['forest', 'cave']
          store.put(save)
        }
      }
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  }, PROD_DB_NAME)

  // 電波を切って開き直す：まだ読んでいない遺跡の背景のステージ一覧を開いても、壊れた絵の印が出ない
  await context.setOffline(true)
  await page.reload()
  await continuePlayer(page)
  await openRuins(page)
  await page.screenshot({ path: 'test-results/pwa/offline-ruins.png' })
  const offline = await brokenImages(page)
  expect(offline.broken, '読めなかった背景がある（まだ端末に無い）').toBeGreaterThan(0)
  expect(offline.shown, '読めなかった絵を隠している').toBe(0)

  // 電波を戻して開き直す：行ける洞窟・遺跡の背景（各6枚）を、手が空いたときに裏で読む
  await context.setOffline(false)
  await page.reload()
  await continuePlayer(page)
  await expect.poll(async () => (await cachedPaths(page)).area.length, { timeout: 60_000 }).toBe(12)
  const area = (await cachedPaths(page)).area
  expect(area.every((p) => DEFERRED.test(p))).toBe(true)
  expect(area.filter((p) => p.includes('/assets/ruins-')).length).toBe(6)
  expect(area.filter((p) => p.includes('/assets/cave-')).length).toBe(6)
  // 果物の島（まだ行けない）は読まない
  expect(area.some((p) => p.includes('/assets/fruit-'))).toBe(false)

  // もう一度電波を切っても、一度読んだ背景は出る
  await context.setOffline(true)
  await openRuins(page)
  const again = await brokenImages(page)
  await page.screenshot({ path: 'test-results/pwa/offline-ruins-cached.png' })
  expect(again.broken, '一度読んだ背景は電波が無くても出る').toBe(0)
  await context.setOffline(false)
  expect(errors, 'ページの例外').toEqual([])
})
