// 海辺の洞窟のステージ1（M16 の D7）：開発サーバー・本番のコンテンツで、開発用パネルから森をクリア済みにし、
// 経験値を足して（森のボスに着くころの Lv）から、地図の「行けるように なった！」→「おぼえた！」の窓を閉じ、
// 洞窟の入り口 → ステージ一覧 → ステージ1 を通してステージクリアまで進める。
// 乱数は ?seed=1 で固める。レアは単体テストで確かめ、ここでは扱わない（出ても同じ手順で進む）。

import { expect, test } from '@playwright/test'
import {
  createPlayer,
  debugPress,
  playUntil,
  settle,
  transitionDone,
  VIEWPORTS,
} from './helpers.ts'

/** 森のボスに着くころの Lv（6）まで。けいけんち +10 を押す回数（累計 100 で Lv6） */
const EXP_CLICKS = 10
/** 1手ずつ進める回数の上限（ザコ2体のステージ1。ふつうは 40 手ほど） */
const MAX_STEPS = 300

test('海辺の洞窟のステージ1 375×667', async ({ page }) => {
  test.setTimeout(5 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/?seed=1&debug')
  await createPlayer(page)

  // 新しいプレイヤーには、洞窟は ？？？（M14 のまま）
  await expect(page.locator('[data-spot="cave"]')).toContainText('？？？')

  // 森をクリア済みにして、経験値を足す
  await debugPress(page, 'つぎの エリアを クリアずみに')
  await debugPress(page, /けいけんち \+/, EXP_CLICKS)

  // 前から森をクリアしていたプレイヤーへの知らせ（M16 の D4）→ 呪文の知らせ（M15 の D4）の順に閉じる
  const opened = page.locator('.sheetm').filter({ hasText: '行けるように' })
  await expect(opened).toBeVisible()
  await expect(opened).toContainText('洞窟')
  await page.screenshot({ path: 'test-results/cave/01-area-open.png' })
  await opened.locator('.cbtn').last().click()
  await settle(page)
  const spell = page.locator('.sheetm').filter({ hasText: '覚えた' })
  if ((await spell.count()) > 0) {
    await spell.locator('.cbtn').last().click()
    await settle(page)
  }
  // 閉じた知らせは2回出ない（1回だけの判断は mapView.test.ts で確かめる）
  await expect(page.locator('.sheetm')).toHaveCount(0)

  // 洞窟の入り口（名前が見える）→ ステージ一覧 → ステージ1
  const cave = page.locator('[data-spot="cave"]')
  await expect(cave).toContainText('洞窟')
  await cave.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await page.screenshot({ path: 'test-results/cave/02-stages.png' })
  await page.locator('.stage-card').first().click()
  await page.locator('.msheet .cbtn-primary').click()

  const cleared = await playUntil(page, {
    until: '.stc-btns',
    maxSteps: MAX_STEPS,
    battleShot: 'test-results/cave/03-battle.png',
  })
  if (cleared) await page.screenshot({ path: 'test-results/cave/04-stage-clear.png' })
  expect(cleared, `洞窟のステージ1をクリアする（${MAX_STEPS} 手以内）`).toBe(true)
  expect(errors, 'ページの例外').toEqual([])
})

for (const viewport of VIEWPORTS) {
  test(`洞窟の入り口が押せる ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/?seed=1&debug')
    await createPlayer(page)
    await debugPress(page, 'つぎの エリアを クリアずみに')
    await page.locator('.sheetm .cbtn').last().click()
    await settle(page)
    const cave = page.locator('[data-spot="cave"]')
    await cave.scrollIntoViewIfNeeded()
    await cave.click()
    await expect(page.locator('.stage-screen')).toBeVisible()
  })
}
