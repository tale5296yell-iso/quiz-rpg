import { expect, test } from '@playwright/test'
import { DEBUG_TOGGLE, settle } from './helpers.ts'

test('呼び笛で同じ子を続けて呼んでも、ぬしを呼んでも影絵は道の中央から現れる', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 394, height: 763 })
  await page.goto('/?debug&route=forest&seed=6')
  await page.getByRole('button', { name: /^2\s/ }).first().click()
  await expect(page.locator('.stage-head')).toBeVisible()
  const panel = page.locator(DEBUG_TOGGLE).first()
  for (const id of ['nossori', 'nossori', 'kumagon']) {
    await settle(page)
    await panel.click()
    await page.locator('[data-debug-panel] select').selectOption(`${id}-forest`)
    await page.getByRole('button', { name: 'よぶ', exact: true }).click()
    await panel.click()
    // 描画速度によらず、近づく動きの先頭で座標を比べる。
    const position = await page.waitForFunction(() => {
      const el = document.querySelector('.wh-p-approach .wh-mon-shadow')
      const animation = el?.getAnimations()[0]
      if (!el || !animation) return null
      animation.pause()
      animation.currentTime = 0
      const box = el.getBoundingClientRect()
      return {
        offset: Math.hypot(
          box.x + box.width / 2 - innerWidth / 2,
          box.y + box.height / 2 - innerHeight / 2,
        ),
      }
    })
    expect((await position.jsonValue())?.offset, id).toBeLessThan(2)
    await page.locator('.wh-skip').click()
    await expect(page.locator('.wh-stage[data-area="forest"] .wh-ribbon')).toBeVisible()
    await expect(page.locator('.wh-magic')).toHaveCount(0)
    await page.locator('.wh-card .cbtn-primary').click()
    await expect(page.locator('.wh-overlay')).toHaveCount(0)
  }
})

test('笛のアマツバサは影絵から仲間の窓まで、会話・戦闘と同じ向きに胸を起こす', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 394, height: 763 })
  await page.goto('/?debug&route=skytemple&seed=6')
  await page.getByRole('button', { name: /^2\s/ }).first().click()
  await expect(page.locator('.stage-head')).toBeVisible()
  await settle(page)
  await page.locator(DEBUG_TOGGLE).first().click()
  await page.locator('[data-debug-panel] select').selectOption('amatsubasa-skytemple')
  await page.getByRole('button', { name: 'よぶ', exact: true }).click()
  for (const phase of ['approach', 'result']) {
    const pic = page.locator(`.wh-p-${phase} [data-sprite="amatsubasa"] .monster-art-pic`)
    await expect(pic).toHaveCSS('rotate', '-8deg', { timeout: 15000 })
    await expect(pic).toHaveCSS('translate', '7%')
  }
})

test('開眼したカイガライカは小柄なまま光の中心に現れる', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 394, height: 763 })
  await page.goto('/?debug&route=seatemple&seed=6')
  await page.getByRole('button', { name: /^2\s/ }).first().click()
  await expect(page.locator('.stage-head')).toBeVisible()
  await settle(page)
  await page.locator(DEBUG_TOGGLE).first().click()
  await page.locator('[data-debug-panel] select').selectOption('kaigaraika-seatemple')
  await page.getByRole('button', { name: 'よぶ', exact: true }).click()
  const width = await page.waitForFunction(() => {
    const art = document.querySelector('.wh-p-open [data-sprite="kaigaraika"] .monster-art-frame')
    if (!art) return null
    const box = art.getBoundingClientRect()
    return { ratio: box.width / innerWidth, center: box.x + box.width / 2 }
  })
  const size = await width.jsonValue()
  expect(size?.ratio).toBeGreaterThan(0.5)
  expect(size?.ratio).toBeLessThan(0.65)
  expect(size?.center).toBeCloseTo(197, 0)
})
