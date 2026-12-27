// 全スキルが並ぶときも、使用回数が長い札や仲間の顔が枠からはみ出さないこと。
import { expect, test } from '@playwright/test'
import {
  addCompanions,
  closeSheets,
  createPlayer,
  debugPress,
  expectLayout,
  settle,
} from './helpers.ts'

test('ステータスで全スキルの条件と仲間を見て、地図に戻れる', async ({ page }) => {
  await page.setViewportSize({ width: 394, height: 763 })
  await page.goto('/?seed=1&debug')
  await createPlayer(page)
  await addCompanions(page, 3)
  await debugPress(page, 'つぎの エリアを クリアずみに', 11)
  await closeSheets(page)
  await page.locator('.mtab-me').click()
  const skills = page.locator('.st-spells button')
  await expect(skills).toHaveCount(13)
  await settle(page)
  for (const width of [320, 394, 768]) {
    await page.setViewportSize({ width, height: width === 768 ? 1024 : 763 })
    await settle(page)
    await expectLayout(page, '全スキル')
    const overflow = await page
      .locator('.menu-content, .st-recs > div, .st-spells, .st-spells button')
      .evaluateAll((parts) =>
        parts.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
      )
    expect(overflow).toEqual([])
  }
  await skills.last().click()
  await expect(page.getByRole('dialog')).toContainText('1ステージ')
  await page.locator('.qmodal .cbtn').click()
  await expect(skills.last()).toBeFocused()
  await page.setViewportSize({ width: 320, height: 568 })
  await settle(page)
  await page.locator('.st-switch button').last().click()
  await expect(page.locator('.st-member')).toHaveCount(3)
  const portrait = page.locator('.st-member-pic .face-art').first()
  await expect(portrait).toBeVisible()
  expect(await portrait.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(40)
  await expectLayout(page, '仲間')
  await page.locator('.st-switch button').first().click()
  await expect(skills.first()).toBeVisible()
  await page.locator('.menu-foot .cbtn').click()
  await expect(page.locator('.map-screen')).toBeVisible()
})
