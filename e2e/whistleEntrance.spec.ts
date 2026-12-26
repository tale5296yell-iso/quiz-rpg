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
    const offset = await page.locator('.wh-p-approach .wh-mon-shadow').evaluate((el) => {
      const animation = el.getAnimations()[0]
      if (!animation) throw new Error('登場の動きがありません')
      animation.pause()
      animation.currentTime = 0
      const box = el.getBoundingClientRect()
      return Math.hypot(
        box.x + box.width / 2 - innerWidth / 2,
        box.y + box.height / 2 - innerHeight / 2,
      )
    })
    expect(offset, id).toBeLessThan(2)
    await page.locator('.wh-skip').click()
    await page.locator('.wh-card .cbtn-primary').click()
    await expect(page.locator('.wh-overlay')).toHaveCount(0)
  }
})
