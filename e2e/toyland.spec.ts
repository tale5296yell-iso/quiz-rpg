// M31。仮公開の試遊用プレイヤーを作り、地図からステージ1を遊ぶ。
import { expect, test } from '@playwright/test'
import { closeSheets, playUntil, settle, transitionDone } from './helpers.ts'

test('おもちゃの国の入口からステージ1をクリアする', async ({ page }) => {
  test.setTimeout(10 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/?seed=1&debug&toyland')
  await page.getByRole('button', { name: /おもちゃの国の入口から/ }).click()
  const opened = page.locator('.sheetm').filter({ hasText: '行けるように' })
  await expect(opened).toContainText('おもちゃ')
  await page.screenshot({ path: 'test-results/toyland/01-area-open.png' })
  await closeSheets(page)
  const toyland = page.locator('[data-spot="toyland"]')
  await expect(toyland).toContainText('おもちゃ')
  await toyland.scrollIntoViewIfNeeded()
  await toyland.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await page.screenshot({ path: 'test-results/toyland/02-stages.png' })
  await page.locator('.route-marker').first().click()
  await page.locator('.msheet .cbtn-primary').click()
  const cleared = await playUntil(page, {
    until: '.stc-btns',
    battleShot: 'test-results/toyland/03-battle.png',
    maxSteps: 400,
  })
  expect(cleared).toBe(true)
  await page.screenshot({ path: 'test-results/toyland/04-stage-clear.png' })
  expect(errors).toEqual([])
})
