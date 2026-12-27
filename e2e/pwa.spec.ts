// アプリ（PWA）の e2e（M18 の D9）：本番のビルド（vite preview）で、1回開いて Service Worker が先に保存し終えたら、
// 電波を切って読み込み直しても、タイトルの［始める］が押せて、プレイヤーを作って地図まで進める。
// ほかの本番の e2e（clear・perf）は Service Worker を止めて回す（playwright.config.ts）。この spec だけ許す。
// Cloudflare に固有の動き（_headers が配られない など）は、仮公開の後に公開版で確かめる（M18 の D9 の 8）。
// M25 の D5：森より後のエリアの背景は先に保存せず、行けるエリアの分を裏で読む。電波が無くて読めない背景は隠す。
// M28 の前の案B：森より後のエリアのモンスターの絵も先に保存せず（area-monsters）、読めない絵は絵文字で出す。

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
  /\/assets\/(?:cave|ruins|fruit|snow|festival|factory|observatory|library|volcano)-(?:battle|lair|field-\d+)-[\w-]+\.webp$/
/** 外した背景をしまうキャッシュ（AREA_BACKDROPS_CACHE） */
const AREA_CACHE = 'area-backdrops'
/** 外したモンスターの絵をしまうキャッシュ（AREA_MONSTERS_CACHE） */
const MONSTER_CACHE = 'area-monsters'
const ROUTE_CACHE = 'area-routes'
/** 森より後のぬしの絵（先に保存しない物の例。洞窟のエイゴン・遺跡のシシオウ・果物の島のカバロン・火山の谷のゴウエン） */
const LATER_BOSS = /\/assets\/(?:eigon|shishiou|kabaron|gouen)-[\w-]{8}\.webp$/

/** 先に保存した物と、エリアごとに保存した絵の URL（パスだけ） */
async function cachedPaths(
  page: Page,
): Promise<{ precache: string[]; area: string[]; monsters: string[]; routes: string[] }> {
  return page.evaluate(
    async ([areaCache, monsterCache, routeCache]) => {
      const precache: string[] = []
      const area: string[] = []
      const monsters: string[] = []
      const routes: string[] = []
      for (const name of await caches.keys()) {
        const keys = await (await caches.open(name)).keys()
        const paths = keys.map((r) => new URL(r.url).pathname)
        if (name === areaCache) area.push(...paths)
        else if (name === monsterCache) monsters.push(...paths)
        else if (name === routeCache) routes.push(...paths)
        else if (name.startsWith('workbox-precache-')) precache.push(...paths)
      }
      return { precache, area, monsters, routes }
    },
    [AREA_CACHE, MONSTER_CACHE, ROUTE_CACHE] as const,
  )
}

/** 一度読んだ地図と木札を電波なしで表示できる。 */
async function expectRoute(page: Page, id: string): Promise<void> {
  const map = page.locator('.stage-route-art > img:not([hidden])')
  await expect(map).toBeVisible()
  await expect(map).toHaveAttribute('src', new RegExp(`/assets/${id}-route-`))
  await expect
    .poll(() => map.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
  const sign = page.locator('.route-medal').first()
  await expect(sign).toBeVisible()
  await expect(sign).toHaveCSS('background-image', new RegExp(`/assets/${id}-sign-`))
  // CSS の背景は URL が合っていても、通信の切れ目で未保存のことがある。
  await decodeCachedImage(page, (await cachedPaths(page)).routes, `${id}-sign`)
}

/** 画面には直接出ない道・ぬしや、CSS の木札も実際の URL で開けるかを確かめる。 */
async function decodeCachedImage(page: Page, paths: string[], name: string): Promise<void> {
  const asset = new RegExp(`/assets/${name}-[\\w-]{8}\\.webp$`)
  const url = paths.find((path) => asset.test(path))
  if (!url) throw new Error(`${name} の画像が保存されていません`)
  await page.evaluate(async (src) => {
    const image = new Image()
    image.src = src
    await image.decode()
  }, url)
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

/** 本番ビルドには開発用パネルがないので、テスト用プレイヤーの進行だけを変える */
async function setCleared(page: Page, ids: string[]): Promise<void> {
  await page.evaluate(
    async ({ dbName, ids }) => {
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
            save.progress.clearedAreaIds = ids
            store.put(save)
          }
        }
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    },
    { dbName: PROD_DB_NAME, ids },
  )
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
  expect(first.routes).toEqual([])
  expect(
    first.precache.filter((path) => /-(?:route|sign)-[\w-]{8}\.webp$/.test(path)).sort(),
  ).toEqual([expect.stringContaining('/forest-route-'), expect.stringContaining('/forest-sign-')])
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
  expect(
    first.precache.some((p) => p.includes('/assets/sheet-volcano-')),
    '火山の窓の絵',
  ).toBe(true)
  // 森より後のモンスターの絵も先に保存に無い。森の子（キノコン）・修行の子は入っている（案B）
  expect(
    first.precache.filter((p) => LATER_BOSS.test(p)),
    '先に保存に森より後のぬしの絵',
  ).toEqual([])
  expect(
    first.precache.some((p) => /\/assets\/kinokon-[\w-]{8}\.webp$/.test(p)),
    '森の子の絵',
  ).toBe(true)
  expect(
    first.precache.some((p) => /\/assets\/training1-[\w-]{8}\.webp$/.test(p)),
    '修行の子の絵',
  ).toBe(true)

  // プレイヤーを作り、森と洞窟をクリアしたことにする（洞窟・遺跡が行ける。本番のビルドには開発用パネルが無いので、保存を直す）
  await createPlayer(page)
  await setCleared(page, ['forest', 'cave'])

  // 電波を切って開き直す：まだ読んでいない遺跡の背景のステージ一覧を開いても、壊れた絵の印が出ない
  await context.setOffline(true)
  await page.reload()
  await continuePlayer(page)
  // 図鑑：まだ読んでいない森より後の子の影絵は、空の枠でなく絵文字の影で出る（M28 の前の案B の 4.5）
  await page.locator('.mtab').filter({ hasText: '図鑑' }).click()
  await expect(page.locator('.zk-grid').first()).toBeVisible()
  await settle(page)
  await expect
    .poll(async () => page.locator('.zk-shadow-emoji').count(), { timeout: 10_000 })
    .toBeGreaterThan(0)
  await page.screenshot({ path: 'test-results/pwa/offline-zukan.png' })
  expect((await brokenImages(page)).shown, '図鑑に壊れた絵が出ていない').toBe(0)
  await page.locator('.menu-foot .cbtn').click()
  await expect(page.locator('.map-screen')).toBeVisible()
  await settle(page)
  await openRuins(page)
  await expect(page.locator('.stage-list')).toBeVisible()
  await page.screenshot({ path: 'test-results/pwa/offline-ruins.png' })
  const offline = await brokenImages(page)
  expect(offline.broken, '読めなかった背景がある（まだ端末に無い）').toBeGreaterThan(0)
  expect(offline.shown, '読めなかった絵を隠している').toBe(0)

  // 電波を戻して開き直す：行ける洞窟・遺跡の背景（道6枚・戦闘・すみかの各8枚）を、手が空いたときに裏で読む
  await context.setOffline(false)
  await page.reload()
  await continuePlayer(page)
  await expect
    .poll(async () => (await cachedPaths(page)).routes.sort(), { timeout: 60_000 })
    .toEqual([
      expect.stringContaining('/cave-route-'),
      expect.stringContaining('/cave-sign-'),
      expect.stringContaining('/ruins-route-'),
      expect.stringContaining('/ruins-sign-'),
    ])
  await expect.poll(async () => (await cachedPaths(page)).area.length, { timeout: 60_000 }).toBe(16)
  const area = (await cachedPaths(page)).area
  expect(area.every((p) => DEFERRED.test(p))).toBe(true)
  expect(area.filter((p) => p.includes('/assets/ruins-')).length).toBe(8)
  expect(area.filter((p) => p.includes('/assets/cave-')).length).toBe(8)
  // 果物の島（まだ行けない）は読まない
  expect(area.some((p) => p.includes('/assets/fruit-'))).toBe(false)
  // 行ける洞窟・遺跡のモンスターの絵も裏で読む（area-monsters）。行けない果物の島のぬしは読まない
  await expect
    .poll(
      async () => {
        const got = (await cachedPaths(page)).monsters
        return ['eigon', 'shishiou'].every((name) =>
          got.some((p) => new RegExp(`/assets/${name}-[\\w-]{8}\\.webp$`).test(p)),
        )
      },
      { timeout: 60_000 },
    )
    .toBe(true)
  expect(
    (await cachedPaths(page)).monsters.some((p) => /\/assets\/kabaron-/.test(p)),
    '行けない果物の島のぬし',
  ).toBe(false)

  expect((await cachedPaths(page)).monsters.some((p) => p.includes('/assets/gouen-'))).toBe(false)
  // もう一度電波を切っても、一度読んだ背景は出る
  await context.setOffline(true)
  await openRuins(page)
  await expectRoute(page, 'ruins')
  const again = await brokenImages(page)
  await page.screenshot({ path: 'test-results/pwa/offline-ruins-cached.png' })
  expect(again.broken, '一度読んだ背景は電波が無くても出る').toBe(0)
  await context.setOffline(false)
  expect(errors, 'ページの例外').toEqual([])
})

// 図書館まで遊んだ端末が、更新後に初めて火山の絵を読む。通信の復帰時は画面を移動しない。
test('火山の道とすみか、ゴウエンは通信復帰で保存され、次の起動から電波なしでも見える', async ({
  page,
  context,
}) => {
  test.setTimeout(3 * 60_000)
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await createPlayer(page)
  await setCleared(page, [
    'forest',
    'cave',
    'ruins',
    'fruit',
    'snow',
    'festival',
    'factory',
    'observatory',
    'library',
  ])
  await context.setOffline(true)
  await page.reload()
  await continuePlayer(page)
  const volcano = page.locator('[data-spot="volcano"]')
  await expect(volcano).toContainText('火山')
  const files = async () => {
    const { area, monsters, routes } = await cachedPaths(page)
    return [
      ...area.filter((p) => p.includes('/assets/volcano-')),
      ...routes.filter((p) => p.includes('/assets/volcano-')),
      ...monsters.filter((p) => p.includes('/assets/gouen-')),
    ]
      .map((p) => p.replace(/^.*\//, '').replace(/-[\w-]{8}\.webp$/, ''))
      .sort()
  }
  expect(await files()).toEqual([])
  await context.setOffline(false)
  await expect.poll(files, { timeout: 60_000 }).toEqual([
    'gouen', // 戦闘と会話のまぶたは共通で lids.ts から描画。
    'volcano-field-1',
    'volcano-field-2',
    'volcano-field-3',
    'volcano-field-4',
    'volcano-field-5',
    'volcano-field-6',
    'volcano-field-7',
    'volcano-field-8',
    'volcano-field-9',
    'volcano-lair',
    'volcano-route',
    'volcano-sign',
  ])
  await context.setOffline(true)
  await page.reload()
  await continuePlayer(page)
  await volcano.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await settle(page)
  await expectRoute(page, 'volcano')
  await expect(page.locator('.route-marker')).toHaveCount(9)
  const { area, monsters } = await cachedPaths(page)
  for (const name of ['volcano-field-1', 'volcano-field-9', 'gouen']) {
    await decodeCachedImage(page, [...area, ...monsters], name)
  }
  expect((await brokenImages(page)).shown).toBe(0)
  await page.screenshot({ path: 'test-results/pwa/offline-volcano.png' })
  await context.setOffline(false)
})

test('更新を選んだら旧画面に残らず、一度で新しい版に切り替わる', async ({ page }) => {
  test.setTimeout(3 * 60_000)
  await page.goto('/')
  // ダイアログ表示後のタップでタブの絵を取り直すと、停止中の旧版が再起動してしまう。
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /^data:image\/png;/)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await expect(page.locator('.title-foot .cbtn-primary')).toBeEnabled({ timeout: 30_000 })
  // URL だけを変えて、同じ配信内容で実際の待機・切り替えを起こす。
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw.js?update-test')
  })
  const update = page.locator('[role=alertdialog] .cbtn-primary')
  await expect(update).toBeVisible({ timeout: 60_000 })
  await settle(page)
  const navigation = page.waitForEvent('framenavigated', {
    predicate: (frame) => frame === page.mainFrame(),
    timeout: 15_000,
  })
  await update.click()
  await navigation
  await expect(page.locator('.title-foot .cbtn-primary')).toBeEnabled({ timeout: 30_000 })
  const controller = await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)
  expect(controller).toMatch(/\/sw\.js\?update-test$/)
})
