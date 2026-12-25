// 星の天文台のステージ1（M27 の D9）：開発サーバー・本番のコンテンツで、開発用パネルから森〜からくり工場をクリア済みにし、
// 仲間を3匹（顔ぶれの上限）足して、経験値を足して（星の天文台の目安 Lv22）から、地図の「行けるように なった！」を閉じ、
// 星の天文台の入り口 → ステージ地図 → ステージ1 を通してステージクリアまで進める。factory.spec.ts を写した。
// 戦闘の背景を作らないエリア（D12）なので、ステージクリアの画面の下敷きは道の絵（写真で見る）。
// M19 から主人公は戦わず、仲間0匹では知恵比べのないステージを始められない（D9）ので、先に［なかまを たす］を押す。
// 乱数は ?seed=1 で固める。レアは単体テストで確かめ、ここでは扱わない（出ても同じ手順で進む）。
// 開発用パネルにボタンは足さない（「けいけんち +100」を足すと cave.spec.ts の /けいけんち \+/ が2つに当たる。M17 の計画レビュー）

import { expect, test } from '@playwright/test'
import {
  addCompanions,
  atEachViewport,
  closeSheets,
  createPlayer,
  debugPress,
  playUntil,
  settle,
  transitionDone,
  VIEWPORTS,
} from './helpers.ts'

/** 仲間を Lv22 まで。なかまに けいけんち +10 を押す回数（累計 2500 で Lv22） */
const EXP_CLICKS = 250
/** 1手ずつ進める回数の上限（ザコ4体のステージ1。ふつうは 80 手ほど） */
/** 足す仲間の数（顔ぶれの上限） */
const PARTY = 3
const MAX_STEPS = 400

test('星の天文台のステージ1 375×667', async ({ page }) => {
  test.setTimeout(5 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  // 裏の fetch だけでは出会いの写しに入らない。実際に decode が成功した絵を記録する。
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode
    HTMLImageElement.prototype.decode = async function () {
      await decode.call(this)
      performance.mark(new URL(this.src).pathname)
    }
  })
  await page.goto('/?seed=1&debug')
  await createPlayer(page)

  // 新しいプレイヤーには、星の天文台は ？？？（M14 のまま）
  await expect(page.locator('[data-spot="observatory"]')).toContainText('？？？')

  // 森〜からくり工場をクリア済みにして、仲間を3匹足し、経験値を足す（経験値は仲間にだけ付くので、仲間が先）
  await debugPress(page, 'つぎの エリアを クリアずみに', 7)
  await addCompanions(page, PARTY)
  await debugPress(page, /けいけんち \+/, EXP_CLICKS)

  // 前からからくり工場をクリアしていたプレイヤーへの知らせ（M16 の D4）
  const opened = page.locator('.sheetm').filter({ hasText: '行けるように' })
  await expect(opened).toBeVisible()
  await expect(opened).toContainText('天文台')
  await page.screenshot({ path: 'test-results/observatory/01-area-open.png' })
  await closeSheets(page)

  // 星の天文台の入り口（名前が見える）→ ステージ地図 → ステージ1
  const observatory = page.locator('[data-spot="observatory"]')
  await expect(observatory).toContainText('天文台')
  await observatory.scrollIntoViewIfNeeded()
  await observatory.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  // スタートを押す前に、ステージ1の候補4体とステージ5のホシクジャクの通常と目閉じがそろう（M28 の前の案B 4.4）。
  await page.waitForFunction(() => {
    const decoded = performance.getEntriesByType('mark').map((entry) => entry.name)
    return ['tsukimin', 'namakeboshi', 'miastar', 'tsukiboe', 'hoshikujaku'].every((id) =>
      ['', '-blink'].every((suffix) => decoded.some((url) => url.endsWith(`/${id}${suffix}.webp`))),
    )
  })
  await page.screenshot({ path: 'test-results/observatory/02-stages.png' })
  await page.locator('.route-marker').first().click()
  await page.locator('.msheet .cbtn-primary').click()
  // 道中（夜の道。道の絵はまだ からくり工場の絵を仮に指す。M27 の D1）
  await page.waitForTimeout(1500)
  await page.screenshot({ path: 'test-results/observatory/02b-field.png' })

  // 初戦の立ち絵が絵文字で固定されず、通常と目閉じの画像が実際に読めている。
  const enemy = page.locator('.scene .monster-art-pic')
  await expect(enemy).toBeVisible()
  await expect(page.locator('.scene .monster-emoji')).toHaveCount(0)
  await expect(enemy.locator('img').first()).toHaveJSProperty('complete', true)
  await expect(enemy.locator('.monster-art-blink')).toHaveJSProperty('complete', true)
  expect(
    await enemy
      .locator('img')
      .evaluateAll((images) =>
        images.every((i) => i instanceof HTMLImageElement && i.naturalWidth > 0),
      ),
  ).toBe(true)

  const cleared = await playUntil(page, {
    until: '.stc-btns',
    maxSteps: MAX_STEPS,
    battleShot: 'test-results/observatory/03-battle.png',
  })
  if (cleared) await page.screenshot({ path: 'test-results/observatory/04-stage-clear.png' })
  // 戦闘の背景がないエリア（M26 の D12）：ステージクリアの画面の下敷きは、そのステージの最後の道の絵（ステージ1は道1）
  if (cleared) await expect(page.locator('.over-bg img')).toHaveAttribute('src', /-field-1[-.]/)
  expect(cleared, `星の天文台のステージ1をクリアする（${MAX_STEPS} 手以内）`).toBe(true)
  expect(errors, 'ページの例外').toEqual([])
})

test('星の天文台の入り口が押せる（3つの画面の大きさ）', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS[0])
  await page.goto('/?seed=1&debug')
  await createPlayer(page)
  await debugPress(page, 'つぎの エリアを クリアずみに', 7)
  await closeSheets(page)
  await atEachViewport(page, async () => {
    const observatory = page.locator('[data-spot="observatory"]')
    await observatory.scrollIntoViewIfNeeded()
    await observatory.click()
    await expect(page.locator('.stage-screen')).toBeVisible()
    await settle(page)
    await page.locator('.stage-btns .cbtn').first().click()
    await expect(page.locator('.map-screen')).toBeVisible()
    await settle(page)
  })
})
