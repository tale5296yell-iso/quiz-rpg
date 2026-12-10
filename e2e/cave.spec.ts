// 海辺の洞窟のステージ1（M16 の D7）：開発サーバー・本番のコンテンツで、開発用パネルから森をクリア済みにし、
// 経験値を足して（森のボスに着くころの Lv）から、地図の「行けるように なった！」→「おぼえた！」の窓を閉じ、
// 洞窟の入り口 → ステージ一覧 → ステージ1 を通してステージクリアまで進める。
// 乱数は ?seed=1 で固める。レアは単体テストで確かめ、ここでは扱わない（出ても同じ手順で進む）。

import { expect, type Page, test } from '@playwright/test'
import {
  clickChoice,
  correctAnswer,
  OVERLAY,
  PROD_DB_NAME,
  settle,
  transitionDone,
  VIEWPORTS,
} from './helpers.ts'

const DEBUG_TOGGLE = '.fixed.right-1 button'
/** 森のボスに着くころの Lv（6）まで。けいけんち +10 を押す回数（累計 100 で Lv6） */
const EXP_CLICKS = 10
/** 1手ずつ進める回数の上限（ザコ2体のステージ1。ふつうは 40 手ほど） */
const MAX_STEPS = 300

async function createPlayer(page: Page): Promise<void> {
  await settle(page)
  await page.locator('main button').first().click()
  await settle(page)
  await page.locator('input').first().fill('テスト')
  await settle(page)
  await page.locator('main button').filter({ hasText: 'これで' }).click()
  await expect(page.locator('.map-screen')).toBeVisible()
  await settle(page)
}

/** 開発用パネルを開き、ボタンを n 回押して閉じる */
async function debugPress(page: Page, name: string | RegExp, times = 1): Promise<void> {
  await page.locator(DEBUG_TOGGLE).first().click()
  for (let i = 0; i < times; i++) await page.getByRole('button', { name }).click()
  await page.locator(DEBUG_TOGGLE).first().click()
  await settle(page)
}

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

  let cleared = false
  for (let step = 0; step < MAX_STEPS && !cleared; step++) {
    if ((await page.locator(OVERLAY).count()) > 0) {
      await page
        .locator(OVERLAY)
        .first()
        .click({ timeout: 1000 })
        .catch(() => undefined)
      await page.waitForTimeout(150)
      continue
    }
    if (await page.locator('.stc-btns').isVisible()) {
      await page.screenshot({ path: 'test-results/cave/04-stage-clear.png' })
      cleared = true
      break
    }
    if (await page.locator('.over-screen').isVisible()) {
      await page.waitForTimeout(1300)
      await page.locator('.over-screen .cbtn-primary').last().click()
      await settle(page)
      continue
    }
    if (!(await page.locator('.battle').isVisible())) {
      await page.waitForTimeout(200)
      continue
    }
    if ((await page.locator('.gbtn:enabled').count()) > 0) {
      await page.screenshot({ path: 'test-results/cave/03-battle.png' })
      const glowing = page.locator('.gbtn.q-glow:enabled')
      await ((await glowing.count()) > 0 ? glowing.first() : page.locator('.gbtn').first()).click()
      await settle(page)
      continue
    }
    if ((await page.locator('.cmd .cbtn:enabled').count()) > 0) {
      await clickChoice(page, await correctAnswer(page, PROD_DB_NAME))
      await settle(page)
      continue
    }
    const next = page.locator('.msg-has-next .msg-body')
    if (await next.isVisible()) {
      await next.click()
      await settle(page)
      continue
    }
    await page.waitForTimeout(200)
  }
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
