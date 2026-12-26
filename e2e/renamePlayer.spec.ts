import { expect, test } from '@playwright/test'
import { createPlayer, MIN_TAP, settle } from './helpers.ts'

test('小さい画面でも名前を編集でき、確定した名前だけ次の起動に残る', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/?content=fixtures&seed=1')
  await createPlayer(page)
  await page.locator('.mtab').last().click()
  await settle(page)
  const menu = page.locator('.qmodal-win')
  const open = menu.getByRole('button', { name: /名前.*変/ })
  const input = menu.getByRole('textbox')
  const confirm = menu.getByRole('button', { name: /この.*名前/ })
  await open.click()
  await settle(page)
  await expect(input).toHaveValue('テスト')
  await expect(confirm).toBeDisabled()
  await input.fill('取り消す')
  await menu.locator('.qmodal-x').click()
  await settle(page)
  await expect(menu).toContainText('テスト')
  await menu.getByRole('button', { name: /ふりがな/ }).click()
  await open.click()
  await settle(page)
  await expect(input).toHaveValue('テスト')
  await expect(menu.locator('rt').first()).toBeVisible()
  for (const name of ['　', 'あいうえおかきくけ', 'あ|い']) {
    await input.fill(name)
    await expect(confirm).toBeDisabled()
    await expect(menu.getByRole('status')).toBeVisible()
  }
  await input.fill('  さくら🌸 ')
  await expect(confirm).toBeEnabled()
  expect(await menu.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  for (const item of [input, confirm]) {
    await expect(item).toBeInViewport({ ratio: 0.99 })
    expect(await item.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(
      MIN_TAP,
    )
  }
  await confirm.click()
  await settle(page)
  await expect(menu).toContainText('さくら🌸')
  await page.reload()
  await settle(page)
  await page.locator('.title-foot .cbtn-primary').click()
  await expect(page.locator('.sel-name')).toHaveText('さくら🌸')
})
