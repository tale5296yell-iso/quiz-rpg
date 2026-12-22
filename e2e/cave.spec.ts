// 海辺の洞窟のステージ1（M16 の D7）：開発サーバー・本番のコンテンツで、開発用パネルから森をクリア済みにし、
// 仲間3匹を足して、経験値を足して（森のボスに着くころの Lv）から、地図の「行けるように なった！」の窓を閉じ、
// 洞窟の入り口 → ステージ一覧 → ステージ1 を通してステージクリアまで進める。
// M19 から主人公は戦わず、仲間0匹では知恵比べのないステージを始められない（D9）ので、先に［なかまを たす］を押す。
// ステージの札で つれていく 仲間を選ぶ所（M19 の D10・D18）も、ここで確かめる。
// 乱数は ?seed=1 で固める。レアは単体テストで確かめ、ここでは扱わない（出ても同じ手順で進む）。

import { expect, test } from '@playwright/test'
import {
  addCompanions,
  atEachViewport,
  closeSheets,
  createPlayer,
  debugPress,
  PARTY_FACE,
  playUntil,
  settle,
  transitionDone,
  VIEWPORTS,
} from './helpers.ts'

/** 森のボスに着くころの Lv（6）まで。なかまに けいけんち +10 を押す回数（累計 100 で Lv6） */
const EXP_CLICKS = 10
/** 1手ずつ進める回数の上限（ザコ2体のステージ1。ふつうは 40 手ほど） */
const MAX_STEPS = 300
/** ステージ1に挑む仲間の数（顔ぶれの上限。洞窟のザコは3匹で挑む強さ。M20 で攻撃力を ×1.4 にした） */
const PARTY = 3
/** 顔ぶれを選ぶテストで足す仲間の数（顔ぶれの上限 3 より1匹多い） */
const COMPANIONS = 4

test('海辺の洞窟のステージ1 375×667', async ({ page }) => {
  test.setTimeout(5 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/?seed=1&debug')
  await createPlayer(page)

  // 新しいプレイヤーには、洞窟は ？？？（M14 のまま）
  await expect(page.locator('[data-spot="cave"]')).toContainText('？？？')

  // 森をクリア済みにして、仲間3匹を足し、経験値を足す（経験値は仲間にだけ付くので、仲間が先）
  await debugPress(page, 'つぎの エリアを クリアずみに')
  await addCompanions(page, PARTY)
  await debugPress(page, /けいけんち \+/, EXP_CLICKS)

  // 前から森をクリアしていたプレイヤーへの知らせ（M16 の D4）を閉じる
  const opened = page.locator('.sheetm').filter({ hasText: '行けるように' })
  await expect(opened).toBeVisible()
  await expect(opened).toContainText('洞窟')
  await page.screenshot({ path: 'test-results/cave/01-area-open.png' })
  // 閉じた知らせは2回出ない（1回だけの判断は mapView.test.ts で確かめる）
  await closeSheets(page)

  // 洞窟の入り口（名前が見える）→ ステージ一覧 → ステージ1（札で選ばなくても、空きのある顔ぶれに3匹とも入っている）
  const cave = page.locator('[data-spot="cave"]')
  await expect(cave).toContainText('洞窟')
  await cave.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await page.screenshot({ path: 'test-results/cave/02-stages.png' })
  await page.locator('.stage-card').first().click()
  await expect(page.locator('.msheet .pp-slots-sheet .pick-on')).toHaveCount(PARTY)
  await page.locator('.msheet .cbtn-primary').click()

  const cleared = await playUntil(page, {
    until: '.stc-btns',
    maxSteps: MAX_STEPS,
    battleShot: 'test-results/cave/03-battle.png',
  })
  if (cleared) await page.screenshot({ path: 'test-results/cave/04-stage-clear.png' })
  expect(cleared, `洞窟のステージ1をクリアする（${MAX_STEPS} 手以内）`).toBe(true)
  expect(errors, 'ページの例外').toEqual([])
})

test('ステージの札で つれていく 仲間を選ぶ 375×667', async ({ page }) => {
  test.setTimeout(3 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/?seed=1&debug')
  await createPlayer(page)

  // 森をクリア済みにして、仲間を4匹足す（はじめの3匹が顔ぶれに入り、4匹目は入らない。debugOps.ts の addCompanion）
  await debugPress(page, 'つぎの エリアを クリアずみに')
  await addCompanions(page, COMPANIONS)
  await closeSheets(page)

  const cave = page.locator('[data-spot="cave"]')
  await cave.scrollIntoViewIfNeeded()
  await cave.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await page.locator('.stage-card').first().click()

  // 札の「つれていく なかま」は、選んだ3匹の枠だけ（M20 の D8）。どれを押しても、選ぶ窓が開く
  const sheet = page.locator('.msheet')
  await expect(sheet.locator('.pp-slots-sheet .pick')).toHaveCount(3)
  await sheet.locator('.pp-slots-sheet .pick').first().click()
  const picker = page.locator('.pp-modal')
  await expect(picker).toBeVisible()

  // 選ぶ窓：4匹の顔。前回の顔ぶれ（はじめの3匹）にチェックの印
  const picks = picker.locator('.pp-list .pick')
  const on = picker.locator('.pp-list .pick-on')
  const back = picker.locator('.pp-win > .cbtn')
  await expect(picks).toHaveCount(COMPANIONS)
  await expect(on).toHaveCount(3)
  const fourth = picks.nth(3)
  await expect(fourth).toHaveAttribute('aria-pressed', 'false')
  await expect(fourth).toHaveAttribute('data-selection', 'full')
  await expect(picker.locator('.crew-remove')).toHaveCount(3)
  await expect(picker.locator('[data-selection="add"]')).toHaveCount(0)
  await page.screenshot({ path: 'test-results/cave/05-pick.png' })

  // 満員で4匹目を押すと、入らずに「3匹まで！」の知らせ（押した子に橙の枠）
  await fourth.click()
  await expect(picker.locator('.pick-full')).toBeVisible()
  await expect(fourth).toHaveClass(/pick-refused/)
  await expect(on).toHaveCount(3)
  await page.screenshot({ path: 'test-results/cave/06-pick-full.png' })

  // 1匹目を外すと知らせが消え、4匹目を入れられる
  await picks.nth(0).click()
  await expect(on).toHaveCount(2)
  await expect(picker.locator('.pick-full')).toHaveCount(0)
  await expect(picker.locator('.pp-slot-empty')).toHaveCount(1)
  await expect(fourth).toHaveAttribute('data-selection', 'add')
  await fourth.click()
  await expect(on).toHaveCount(3)
  await expect(picks.nth(0)).toHaveAttribute('aria-pressed', 'false')
  await expect(fourth).toHaveAttribute('aria-pressed', 'true')

  // 選び直した顔ぶれは、すぐ保存される（始めずに地図へ戻って、また入っても残る。M25 の いその指摘）
  await back.click()
  await expect(picker).toHaveCount(0)
  await sheet.locator('.msheet-x').click()
  await expect(sheet).toHaveCount(0)
  await settle(page)
  await page.getByRole('button', { name: /地図へ/ }).click()
  await transitionDone(page)
  await settle(page)
  await cave.scrollIntoViewIfNeeded()
  await cave.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await page.locator('.stage-card').first().click()
  await sheet.locator('.pp-slots-sheet .pick').first().click()
  await expect(picker).toBeVisible()
  await expect(on).toHaveCount(3)
  await expect(picks.nth(0)).toHaveAttribute('aria-pressed', 'false')
  await expect(fourth).toHaveAttribute('aria-pressed', 'true')

  // 全員外して窓を閉じると、札は［スタート！］の代わりに「仲間を 選んでね」
  for (const i of [1, 2, 3]) await picks.nth(i).click()
  await expect(on).toHaveCount(0)
  await back.click()
  await expect(picker).toHaveCount(0)
  await expect(sheet.locator('.cbtn-primary')).toHaveCount(0)
  await expect(sheet.locator('.msheet-note')).toContainText('選んでね')

  // 2匹を選んで始めると、なかまの帯に その2匹の顔が出る
  await sheet.locator('.pp-slots-sheet .pp-slot-empty').first().click()
  await picks.nth(1).click()
  await picks.nth(3).click()
  await expect(on).toHaveCount(2)
  await back.click()
  await expect(picker).toHaveCount(0)
  await sheet.locator('.cbtn-primary').click()
  expect(await playUntil(page, { until: '.gbtn:enabled', maxSteps: MAX_STEPS })).toBe(true)
  await expect(page.locator(PARTY_FACE)).toHaveCount(2)
  await page.screenshot({ path: 'test-results/cave/07-party-battle.png' })
  expect(errors, 'ページの例外').toEqual([])
})

test('洞窟の入り口が押せる（3つの画面の大きさ）', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS[0])
  await page.goto('/?seed=1&debug')
  await createPlayer(page)
  await debugPress(page, 'つぎの エリアを クリアずみに')
  await page.locator('.sheetm .cbtn').last().click()
  await settle(page)
  await atEachViewport(page, async () => {
    const cave = page.locator('[data-spot="cave"]')
    await cave.scrollIntoViewIfNeeded()
    await cave.click()
    await expect(page.locator('.stage-screen')).toBeVisible()
    await settle(page)
    await page.locator('.stage-btns .cbtn').first().click()
    await expect(page.locator('.map-screen')).toBeVisible()
    await settle(page)
  })
})
