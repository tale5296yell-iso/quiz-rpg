// 修行を1回（M21 の完了条件 10・11）：開発サーバー・本番のコンテンツで、開発用パネルから森をクリア済みにし、仲間3匹と
// 金の はねを足して、地図の案内 → 森のステージ一覧の修行のカード → 札 → 修行の3匹 → 修行クリア → 一覧 → 図鑑の金の ひな を通す。
// 一覧・札・修行クリアは、小さい画面でも主なボタンが見えることを、1回のプレイの中で測る（atEachViewport）。
// 段の出方・始められない条件・負けたときの続きは、単体テスト（tests/training.test.ts・training-view.test.ts）で確かめる。

import { expect, type Locator, test } from '@playwright/test'
import {
  addCompanions,
  atEachViewport,
  closeSheets,
  createPlayer,
  debugPress,
  expectInside,
  playUntil,
  settle,
  transitionDone,
} from './helpers.ts'

const PARTY = 3
/** 森のボスに着くころの Lv（6）まで。なかまに けいけんち +10 を押す回数 */
const EXP_CLICKS = 10
/** 1手ずつ進める回数の上限（相手3匹。負けても、負けた相手から続く） */
const MAX_STEPS = 500
const SHOTS = 'test-results/training'

test('修行を1回クリアする 375×667', async ({ page }) => {
  test.setTimeout(6 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/?seed=1&debug')
  await createPlayer(page)
  await debugPress(page, 'つぎの エリアを クリアずみに')
  await addCompanions(page, PARTY)
  await debugPress(page, /けいけんち \+/, EXP_CLICKS)
  await debugPress(page, /金の はね \+5/)

  // 「行けるように なった！」の後に、修行の案内（1回だけ）。閉じると、森の入り口に はねの印が残る
  await page.locator('.sheetm .cbtn').last().click()
  await settle(page)
  await expect(page.locator('.tr-open')).toContainText('修行')
  await page.screenshot({ path: `${SHOTS}/01-open.png` })
  await closeSheets(page)
  const forest = page.locator('[data-spot="forest"]')
  await expect(forest.locator('.spot-training')).toBeVisible()

  // ステージ一覧：入りきらなければ一覧だけがスクロールし、どのカードにも届く（いその指摘 2026-12-16：
  // 6ステージのエリアで、ステージ1がスクロールしても見えなかった）。カードは縦 78px 以上
  await forest.scrollIntoViewIfNeeded()
  await forest.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  // 光っているカードは、開いたときから見えている（開いたときの画面の大きさで1回だけ。下の画面の大きさごとの確かめは
  // 一覧を端まで送るので、その後の大きさでは送った位置のまま。M25 でボスの札の高さを決めた値にして、550px で表に出た）
  await expectWithin(
    page.locator('.stage-card-selected'),
    page.locator('.stage-list'),
    '開いたとき',
  )
  await atEachViewport(page, async (_, label) => {
    const list = page.locator('.stage-list')
    for (const li of [list.locator('> li').first(), list.locator('> li').last()]) {
      await li.evaluate((el) => el.scrollIntoView({ block: 'nearest' }))
      await expectWithin(li, list, label)
      const box = await li.boundingBox()
      expect(box?.height ?? 0, `カードの高さ（${label}）`).toBeGreaterThanOrEqual(78)
    }
    await expectInside(page, '.tr-card', label)
    await page.screenshot({ path: `${SHOTS}/02-list-${label.replace('×', 'x')}.png` })
  })

  // 修行の札：3つの姿は影、顔ぶれ3匹、［スタート！］
  await page.locator('.tr-card').click()
  await settle(page)
  await expect(page.locator('.tr-forms .tr-form-unseen')).toHaveCount(3)
  await expect(page.locator('.msheet .pp-slots-sheet .pick-on')).toHaveCount(PARTY)
  await atEachViewport(page, async (_, label) => {
    await expectInside(page, '.msheet .cbtn-primary', label)
    await page.screenshot({ path: `${SHOTS}/03-sheet-${label.replace('×', 'x')}.png` })
  })
  await page.locator('.msheet .cbtn-primary').click()

  const cleared = await playUntil(page, {
    until: '.stc-btns',
    maxSteps: MAX_STEPS,
    battleShot: `${SHOTS}/04-battle.png`,
  })
  expect(cleared, `修行をクリアする（${MAX_STEPS} 手以内）`).toBe(true)
  await page.waitForTimeout(1300)
  await expect(page.locator('.stc')).toContainText('修行')
  await expect(page.locator('.tr-again')).toContainText('4')
  await atEachViewport(page, async (_, label) => {
    await expectInside(page, '.stc-btns .cbtn-primary', label)
  })
  await page.screenshot({ path: `${SHOTS}/05-clear.png` })

  // ステージ一覧へ → 地図 → 図鑑の最後に 金の ひな
  await page.locator('.stc-to-list').click()
  await expect(page.locator('.tr-card')).toContainText('4')
  await settle(page)
  await page.locator('.stage-btns .cbtn').first().click()
  await settle(page)
  await page.locator('.map-tabs .mtab').filter({ hasText: '図鑑' }).click()
  await expect(page.locator('.zk-training')).toBeVisible()
  await page.locator('.zk-training').scrollIntoViewIfNeeded()
  await page.screenshot({ path: `${SHOTS}/06-zukan.png` })
  expect(errors, 'ページの例外').toEqual([])
})

/** el が、スクロールする一覧 box の見えている範囲に収まっているか */
async function expectWithin(el: Locator, box: Locator, label: string): Promise<void> {
  const [a, b] = await Promise.all([el.boundingBox(), box.boundingBox()])
  expect(a, label).not.toBeNull()
  expect(b, label).not.toBeNull()
  if (a === null || b === null) return
  expect(a.y, `上が見える（${label}）`).toBeGreaterThanOrEqual(b.y - 1)
  expect(a.y + a.height, `下が見える（${label}）`).toBeLessThanOrEqual(b.y + b.height + 1)
}
