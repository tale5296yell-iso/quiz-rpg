// 砂漠の遺跡のステージ1（M17 の D7）：開発サーバー・本番のコンテンツで、開発用パネルから森と洞窟をクリア済みにし、
// 経験値を足して（遺跡のボスに着くころの手前の Lv11）から、地図の「行けるように なった！」→ 呪文の知らせを閉じ、
// 遺跡の入り口 → ステージ一覧 → ステージ1 を通してステージクリアまで進める。cave.spec.ts を写した。
// 乱数は ?seed=1 で固める。レアは単体テストで確かめ、ここでは扱わない（出ても同じ手順で進む）。
// 開発用パネルにボタンは足さない（「けいけんち +100」を足すと cave.spec.ts の /けいけんち \+/ が2つに当たる。M17 の計画レビュー）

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
/** Lv11 まで。けいけんち +10 を押す回数（累計 380 で Lv11。Lv1 のままだと遺跡のザコで倒れうる） */
const EXP_CLICKS = 38
/** 1手ずつ進める回数の上限（ザコ3体のステージ1。ふつうは 60 手ほど） */
const MAX_STEPS = 400
/** 開いた知らせの窓を閉じる上限（エリアの知らせ・呪文とレベルの知らせ） */
const MAX_SHEETS = 10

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

/** 地図の上の知らせの窓を、なくなるまで閉じる */
async function closeSheets(page: Page): Promise<void> {
  for (let i = 0; i < MAX_SHEETS && (await page.locator('.sheetm').count()) > 0; i++) {
    await page.locator('.sheetm .cbtn').last().click()
    await settle(page)
  }
  await expect(page.locator('.sheetm')).toHaveCount(0)
}

test('砂漠の遺跡のステージ1 375×667', async ({ page }) => {
  test.setTimeout(5 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/?seed=1&debug')
  await createPlayer(page)

  // 新しいプレイヤーには、遺跡は ？？？（M14 のまま）
  await expect(page.locator('[data-spot="ruins"]')).toContainText('？？？')

  // 森と洞窟をクリア済みにして、経験値を足す
  await debugPress(page, 'つぎの エリアを クリアずみに', 2)
  await debugPress(page, /けいけんち \+/, EXP_CLICKS)

  // 前から洞窟をクリアしていたプレイヤーへの知らせ（M16 の D4。M17 の D4）→ 呪文の知らせ（何枚でも）
  const opened = page.locator('.sheetm').filter({ hasText: '行けるように' })
  await expect(opened).toBeVisible()
  await expect(opened).toContainText('遺跡')
  await page.screenshot({ path: 'test-results/ruins/01-area-open.png' })
  await closeSheets(page)

  // 遺跡の入り口（名前が見える）→ ステージ一覧 → ステージ1
  const ruins = page.locator('[data-spot="ruins"]')
  await expect(ruins).toContainText('遺跡')
  await ruins.scrollIntoViewIfNeeded()
  await ruins.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await page.screenshot({ path: 'test-results/ruins/02-stages.png' })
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
      await page.screenshot({ path: 'test-results/ruins/04-stage-clear.png' })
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
      await page.screenshot({ path: 'test-results/ruins/03-battle.png' })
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
  expect(cleared, `遺跡のステージ1をクリアする（${MAX_STEPS} 手以内）`).toBe(true)
  expect(errors, 'ページの例外').toEqual([])
})

for (const viewport of VIEWPORTS) {
  test(`遺跡の入り口が押せる ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/?seed=1&debug')
    await createPlayer(page)
    await debugPress(page, 'つぎの エリアを クリアずみに', 2)
    await closeSheets(page)
    const ruins = page.locator('[data-spot="ruins"]')
    await ruins.scrollIntoViewIfNeeded()
    await ruins.click()
    await expect(page.locator('.stage-screen')).toBeVisible()
  })
}
