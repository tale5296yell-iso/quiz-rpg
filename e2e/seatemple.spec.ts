// M30。仮公開の試遊用プレイヤーを作り、地図からステージ1を遊ぶ。
import { expect, test } from '@playwright/test'
import { closeSheets, playUntil, settle, transitionDone } from './helpers.ts'

test('神殿の入口からステージ1をクリアする', async ({ page }) => {
  test.setTimeout(5 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/?seed=1&debug&seatemple')
  await page.getByRole('button', { name: /神殿の入口から/ }).click()
  const opened = page.locator('.sheetm').filter({ hasText: '行けるように' })
  await expect(opened).toContainText('神殿')
  await page.screenshot({ path: 'test-results/seatemple/01-area-open.png' })
  await closeSheets(page)
  const temple = page.locator('[data-spot="seatemple"]')
  await expect(temple).toContainText('神殿')
  await temple.scrollIntoViewIfNeeded()
  await temple.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await page.screenshot({ path: 'test-results/seatemple/02-stages.png' })
  await page.locator('.stage-card').first().click()
  await page.locator('.msheet .cbtn-primary').click()
  const cleared = await playUntil(page, {
    until: '.stc-btns',
    maxSteps: 400,
    battleShot: 'test-results/seatemple/03-battle.png',
  })
  expect(cleared).toBe(true)
  await page.screenshot({ path: 'test-results/seatemple/04-stage-clear.png' })
  expect(errors).toEqual([])
})
