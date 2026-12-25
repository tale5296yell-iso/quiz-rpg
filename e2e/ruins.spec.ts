// 砂漠の遺跡のステージ1（M17 の D7）：開発サーバー・本番のコンテンツで、開発用パネルから森と洞窟をクリア済みにし、
// 仲間を3匹（顔ぶれの上限）足して、経験値を足して（遺跡のボスに着くころの手前の Lv11）から、地図の「行けるように なった！」を閉じ、
// 遺跡の入り口 → ステージ地図 → ステージ1 を通してステージクリアまで進める。cave.spec.ts を写した。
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

/** 仲間を Lv11 まで。なかまに けいけんち +10 を押す回数（累計 380 で Lv11。Lv1 のままだと遺跡のザコで気絶しうる） */
const EXP_CLICKS = 38
/** 1手ずつ進める回数の上限（ザコ3体のステージ1。ふつうは 60 手ほど） */
/** 足す仲間の数（顔ぶれの上限） */
const PARTY = 3
const MAX_STEPS = 400

test('砂漠の遺跡のステージ1 375×667', async ({ page }) => {
  test.setTimeout(5 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/?seed=1&debug')
  await createPlayer(page)

  // 新しいプレイヤーには、遺跡は ？？？（M14 のまま）
  await expect(page.locator('[data-spot="ruins"]')).toContainText('？？？')

  // 森と洞窟をクリア済みにして、仲間を3匹足し、経験値を足す（経験値は仲間にだけ付くので、仲間が先）。
  // M19 で敵を強くしたので、仲間1匹では遺跡のザコに負けて、やり直しを繰り返した（2026-12-11 の e2e）
  await debugPress(page, 'つぎの エリアを クリアずみに', 2)
  await addCompanions(page, PARTY)
  await debugPress(page, /けいけんち \+/, EXP_CLICKS)

  // 前から洞窟をクリアしていたプレイヤーへの知らせ（M16 の D4。M17 の D4）
  const opened = page.locator('.sheetm').filter({ hasText: '行けるように' })
  await expect(opened).toBeVisible()
  await expect(opened).toContainText('遺跡')
  await page.screenshot({ path: 'test-results/ruins/01-area-open.png' })
  await closeSheets(page)

  // 遺跡の入り口（名前が見える）→ ステージ地図 → ステージ1
  const ruins = page.locator('[data-spot="ruins"]')
  await expect(ruins).toContainText('遺跡')
  await ruins.scrollIntoViewIfNeeded()
  await ruins.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await page.screenshot({ path: 'test-results/ruins/02-stages.png' })
  await page.locator('.route-marker').first().click()
  await page.locator('.msheet .cbtn-primary').click()

  const cleared = await playUntil(page, {
    until: '.stc-btns',
    maxSteps: MAX_STEPS,
    battleShot: 'test-results/ruins/03-battle.png',
  })
  if (cleared) await page.screenshot({ path: 'test-results/ruins/04-stage-clear.png' })
  expect(cleared, `遺跡のステージ1をクリアする（${MAX_STEPS} 手以内）`).toBe(true)
  expect(errors, 'ページの例外').toEqual([])
})

test('遺跡の入り口が押せる（3つの画面の大きさ）', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS[0])
  await page.goto('/?seed=1&debug')
  await createPlayer(page)
  await debugPress(page, 'つぎの エリアを クリアずみに', 2)
  await closeSheets(page)
  await atEachViewport(page, async () => {
    const ruins = page.locator('[data-spot="ruins"]')
    await ruins.scrollIntoViewIfNeeded()
    await ruins.click()
    await expect(page.locator('.stage-screen')).toBeVisible()
    await settle(page)
    await page.locator('.stage-btns .cbtn').first().click()
    await expect(page.locator('.map-screen')).toBeVisible()
    await settle(page)
  })
})
