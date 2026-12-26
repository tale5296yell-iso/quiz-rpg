import { expect, test } from '@playwright/test'
import { atEachViewport, settle } from './helpers.ts'

test('設定とクラウドセーブで窓を下まで送っても角飾りが操作に重ならない', async ({ page }) => {
  await page.goto('/?content=fixtures&seed=1')
  await settle(page)
  await page.locator('.title-foot .cbtn-primary').click()
  await page.locator('input').first().fill('テスト')
  await settle(page)
  await page.locator('main button').filter({ hasText: 'これで' }).click()
  await expect(page.locator('.map-screen')).toBeVisible()
  await settle(page)
  await page.locator('.mtab').last().click()
  const dialog = page.locator('.qmodal-win').last()
  for (const cloud of [false, true]) {
    if (cloud) await dialog.getByRole('button', { name: /クラウドセーブ/ }).click()
    await settle(page)
    await atEachViewport(
      page,
      async (_, label) => {
        await dialog.evaluate((el) => {
          el.scrollTop = el.scrollHeight
        })
        const back = dialog.locator(':scope > .cbtn-primary').last()
        await expect(back, label).toBeInViewport({ ratio: 0.99 })
        await expect(dialog.locator(':scope > .win-corner:visible'), label).toHaveCount(0)
        await expect(dialog.locator('.qmodal-x'), label).toBeInViewport()
      },
      [
        { width: 320, height: 568 },
        { width: 394, height: 763 },
        { width: 430, height: 932 },
      ],
    )
  }
})
