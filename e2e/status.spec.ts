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

test('ステータスで全スキルを確認し、仲間は地図から開いて詳細と絵を見られる', async ({ page }) => {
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
  await expect(page.locator('.st-switch, .st-member')).toHaveCount(0)
  await page.locator('.menu-foot .cbtn').click()
  await expect(page.locator('.mtab-party .mtab-badge')).toHaveCount(0)
  await page.locator('.mtab-party').click()
  await settle(page)
  const cards = page.locator('.cp-card')
  await expect(cards).toHaveCount(3)
  await expect(page.locator('.cp-heading h1 small')).toContainText('3')
  const portrait = cards.first().locator('.face-art')
  await expect(portrait).toBeVisible()
  expect(await portrait.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(40)
  await expectLayout(page, '仲間')
  const team = page.locator('.cp-team .cp-card')
  const initial = await team.allTextContents()
  await expect(page.locator('.cp-formats button').first()).toHaveAttribute('aria-pressed', 'true')
  await page.locator('.cp-formats button').last().click()
  await page.locator('.pp-order-btn').last().click()
  expect(await team.allTextContents()).toEqual(initial)
  await expect(page.locator('.cp-formats button').last()).toHaveAttribute('aria-pressed', 'true')
  await cards.first().click()
  const detail = page.locator('.cp-detail')
  await expect(detail.locator('.cp-skills')).toBeVisible()
  await expect(detail.locator('.cp-evolution')).toContainText('Lv25')
  await detail.locator('.cp-switch button').nth(1).click()
  await expect(detail.locator('.cp-talent')).toBeVisible()
  await detail.locator('.cp-switch button').last().click()
  await expect(detail.locator('.cp-bond-steps li')).toHaveCount(3)
  const art = detail.locator('.zk-detail-art')
  const normalHeight = await art.evaluate((el) => el.clientHeight)
  await detail.locator('.cp-portrait').click()
  await expect(detail.locator('.cp-portrait')).toHaveAttribute('aria-expanded', 'true')
  expect(await art.evaluate((el) => el.clientHeight)).toBeGreaterThan(normalHeight)
  await detail.locator('.cbtn').click()
  await expect(detail.locator('.cp-bond-steps')).toBeVisible()
  await settle(page)
  await detail.locator('.cbtn').click()
  await expect(cards.first()).toBeVisible()
  await settle(page)
  await page.locator('.menu-foot .cbtn-primary').click()
  await expect(page.locator('.map-screen')).toBeVisible()
})
