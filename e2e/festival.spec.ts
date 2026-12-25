// お祭りの町のステージ1（M25 の D7）：開発サーバー・本番のコンテンツで、開発用パネルから森・洞窟・遺跡・果物の島・雪山の村をクリア済みにし、
// 仲間を3匹（顔ぶれの上限）足して、経験値を足して（お祭りの町の入口の Lv17 の次の Lv18）から、地図の「行けるように なった！」を閉じ、
// お祭りの町の入り口 → ステージ地図 → ステージ1 を通してステージクリアまで進める。snow.spec.ts を写した。
// M19 から主人公は戦わず、仲間0匹では知恵比べのないステージを始められない（D9）ので、先に［なかまを たす］を押す。
// 乱数は ?seed=1 で固める。レアは単体テストで確かめ、ここでは扱わない（出ても同じ手順で進む）。
// 開発用パネルにボタンは足さない（「けいけんち +100」を足すと cave.spec.ts の /けいけんち \+/ が2つに当たる。M17 の計画レビュー）

import { expect, test } from '@playwright/test'
import {
  addCompanions,
  atEachViewport,
  closeSheets,
  createPlayer,
  debugPress,
  playUntil,
  settle,
  transitionDone,
  VIEWPORTS,
} from './helpers.ts'

/** 仲間を Lv18 まで。なかまに けいけんち +10 を押す回数（累計 1390 で Lv18） */
const EXP_CLICKS = 139
/** 1手ずつ進める回数の上限（ザコ4体のステージ1。ふつうは 80 手ほど） */
/** 足す仲間の数（顔ぶれの上限） */
const PARTY = 3
const MAX_STEPS = 400

test('お祭りの町のステージ1 375×667', async ({ page }) => {
  test.setTimeout(5 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/?seed=1&debug')
  await createPlayer(page)

  // 新しいプレイヤーには、お祭りの町は ？？？（M14 のまま）
  await expect(page.locator('[data-spot="festival"]')).toContainText('？？？')

  // 森・洞窟・遺跡・果物の島・雪山の村をクリア済みにして、仲間を3匹足し、経験値を足す（経験値は仲間にだけ付くので、仲間が先）
  await debugPress(page, 'つぎの エリアを クリアずみに', 5)
  await addCompanions(page, PARTY)
  await debugPress(page, /けいけんち \+/, EXP_CLICKS)

  // 前から雪山の村をクリアしていたプレイヤーへの知らせ（M16 の D4）
  const opened = page.locator('.sheetm').filter({ hasText: '行けるように' })
  await expect(opened).toBeVisible()
  await expect(opened).toContainText('祭')
  await page.screenshot({ path: 'test-results/festival/01-area-open.png' })
  await closeSheets(page)

  // お祭りの町の入り口（名前が見える）→ ステージ地図 → ステージ1
  const festival = page.locator('[data-spot="festival"]')
  await expect(festival).toContainText('祭')
  await festival.scrollIntoViewIfNeeded()
  await festival.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await page.screenshot({ path: 'test-results/festival/02-stages.png' })
  await page.locator('.route-marker').first().click()
  await page.locator('.msheet .cbtn-primary').click()

  const cleared = await playUntil(page, {
    until: '.stc-btns',
    maxSteps: MAX_STEPS,
    battleShot: 'test-results/festival/03-battle.png',
  })
  if (cleared) await page.screenshot({ path: 'test-results/festival/04-stage-clear.png' })
  expect(cleared, `お祭りの町のステージ1をクリアする（${MAX_STEPS} 手以内）`).toBe(true)
  expect(errors, 'ページの例外').toEqual([])
})

test('お祭りの町の入り口が押せる（3つの画面の大きさ）', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS[0])
  await page.goto('/?seed=1&debug')
  await createPlayer(page)
  await debugPress(page, 'つぎの エリアを クリアずみに', 5)
  await closeSheets(page)
  await atEachViewport(page, async () => {
    const festival = page.locator('[data-spot="festival"]')
    await festival.scrollIntoViewIfNeeded()
    await festival.click()
    await expect(page.locator('.stage-screen')).toBeVisible()
    await settle(page)
    await page.locator('.stage-btns .cbtn').first().click()
    await expect(page.locator('.map-screen')).toBeVisible()
    await settle(page)
  })
})
