// 魔法の図書館のステージ1（M28 の A2）：開発サーバー・本番のコンテンツで、開発用パネルから森〜星の天文台をクリア済みにし、
// 仲間を3匹（顔ぶれの上限）足して、経験値を足して（魔法の図書館の目安 Lv23）から、地図の「行けるように なった！」を閉じ、
// 魔法の図書館の入り口 → ステージ地図 → ステージ1 を通してステージクリアまで進める。星の天文台の spec を写した。
// 戦闘の背景を作らないエリア（M26 の D12）なので、ステージクリアの画面の下敷きは道の絵（写真で見る）。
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

/** 仲間を Lv23 まで。なかまに けいけんち +10 を押す回数（累計 2850 で Lv23） */
const EXP_CLICKS = 285
/** 1手ずつ進める回数の上限（ザコ4体のステージ1。ふつうは 80 手ほど） */
/** 足す仲間の数（顔ぶれの上限） */
const PARTY = 3
const MAX_STEPS = 400

test('魔法の図書館のステージ1 375×667', async ({ page }) => {
  test.setTimeout(5 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/?seed=1&debug')
  await createPlayer(page)

  // 新しいプレイヤーには、魔法の図書館は ？？？（M14 のまま）
  await expect(page.locator('[data-spot="library"]')).toContainText('？？？')

  // 森〜星の天文台をクリア済みにして、仲間を3匹足し、経験値を足す（経験値は仲間にだけ付くので、仲間が先）
  await debugPress(page, 'つぎの エリアを クリアずみに', 8)
  await addCompanions(page, PARTY)
  await debugPress(page, /けいけんち \+/, EXP_CLICKS)

  // 前から星の天文台をクリアしていたプレイヤーへの知らせ（M16 の D4）
  const opened = page.locator('.sheetm').filter({ hasText: '行けるように' })
  await expect(opened).toBeVisible()
  await expect(opened).toContainText('図書館')
  await page.screenshot({ path: 'test-results/library/01-area-open.png' })
  await closeSheets(page)

  // 魔法の図書館の入り口（名前が見える）→ ステージ地図 → ステージ1
  const library = page.locator('[data-spot="library"]')
  await expect(library).toContainText('図書館')
  await library.scrollIntoViewIfNeeded()
  await library.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await expect(page.locator('.stage-head.at-library')).toHaveCSS(
    'border-image-source',
    /sheet-library[-.]/,
  )
  await page.screenshot({ path: 'test-results/library/02-stages.png' })
  await page.locator('.route-marker').first().click()
  await page.locator('.msheet .cbtn-primary').click()
  // 道中（図書館の道1）
  await page.waitForTimeout(1500)
  await page.screenshot({ path: 'test-results/library/02b-field.png' })

  const cleared = await playUntil(page, {
    until: '.stc-btns',
    maxSteps: MAX_STEPS,
    battleShot: 'test-results/library/03-battle.png',
  })
  if (cleared) await page.screenshot({ path: 'test-results/library/04-stage-clear.png' })
  // 戦闘の背景がないエリア（M26 の D12）：ステージクリアの画面の下敷きは、そのステージの最後の道の絵（ステージ1は道1）
  if (cleared)
    await expect(page.locator('.over-bg img')).toHaveAttribute('src', /library-field-1[-.]/)
  expect(cleared, `魔法の図書館のステージ1をクリアする（${MAX_STEPS} 手以内）`).toBe(true)
  expect(errors, 'ページの例外').toEqual([])
})

test('魔法の図書館の入り口が押せる（3つの画面の大きさ）', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS[0])
  await page.goto('/?seed=1&debug')
  await createPlayer(page)
  await debugPress(page, 'つぎの エリアを クリアずみに', 8)
  await closeSheets(page)
  await atEachViewport(page, async () => {
    const library = page.locator('[data-spot="library"]')
    await library.scrollIntoViewIfNeeded()
    await library.click()
    await expect(page.locator('.stage-screen')).toBeVisible()
    await settle(page)
    await page.locator('.stage-btns .cbtn').first().click()
    await expect(page.locator('.map-screen')).toBeVisible()
    await settle(page)
  })
})
