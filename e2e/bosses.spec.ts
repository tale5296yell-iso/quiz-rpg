// 洞窟と遺跡のボス（M18 の D1）：開発サーバー・本番のコンテンツで、開発用パネルから前のエリアをクリア済みにし、
// 仲間を3匹（顔ぶれの上限。キノコン・モコモコ・…）足して、ボスに着くころの Lv まで経験値を足し、ステージ1から［ボスの まえへ］でボスの直前に飛び、
// ボスを倒してエリアをクリアする。M19 から主人公は戦わず、仲間0匹では知恵比べのないステージを始められない（D9）。
// クリアの後の地図で、次のエリアへの流れ（洞窟）と、遊べるエリアをすべてクリアした後の「準備中」（遺跡）を確かめる。
// 森のボスは clear.spec.ts（本番のビルド、知恵比べから）。乱数は ?seed=1 で固める。
// 答えは正解だけ。仲間の スキル・いその スキルは使わない。M19 で ぬしを強くしたので、仲間1匹では ぬしに負けて
// ［もう一度］を繰り返し、上限の手数で終わらなかった（2026-12-11 の e2e）。ぬしに着くころの顔ぶれ（3匹）で戦う。
// 難しさは「のんびり」なので、敵の強さの倍率は 1（balance.ts の enemyScale）

import { expect, type Page, test } from '@playwright/test'
import {
  addCompanions,
  closeSheets,
  createPlayer,
  debugPress,
  playUntil,
  settle,
  transitionDone,
} from './helpers.ts'

/** 1手ずつ進める回数の上限（ボス1体。ふつうは 60 手ほど） */
/** 足す仲間の数（顔ぶれの上限） */
const PARTY = 3
const MAX_STEPS = 400
/** 勝利・敗北の画面は入力を捨てる時間が長い（playback.ts の LONG_INPUT_GUARD_MS） */
const LONG_GUARD_MS = 1300
/** クリアの画面の行が出そろうまで（clear.spec.ts と同じ） */
const CLEAR_ROWS_MS = 2500

type BossCase = {
  readonly area: string
  /** 地図の入り口の名前（漢字だけの表示） */
  readonly name: string
  /** ［つぎの エリアを クリアずみに］を押す回数 */
  readonly clearBefore: number
  /** なかまに けいけんち +10 を押す回数（洞窟 Lv10・累計 300、遺跡 Lv12・累計 470。M17.md 11章のボスに着く Lv） */
  readonly expClicks: number
}

const CAVE: BossCase = { area: 'cave', name: '洞窟', clearBefore: 1, expClicks: 30 }
const RUINS: BossCase = { area: 'ruins', name: '遺跡', clearBefore: 2, expClicks: 47 }

/**
 * 新しいプレイヤー → 前のエリアをクリア済みに・仲間3匹・経験値 → エリアのステージ1 → ボスの直前 →
 * ボスを倒してクリアの画面 → 地図
 */
async function clearArea(page: Page, c: BossCase): Promise<void> {
  const shots = `test-results/bosses/${c.area}`
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/?seed=1&debug')
  await createPlayer(page)
  await debugPress(page, 'つぎの エリアを クリアずみに', c.clearBefore)
  // 経験値は仲間にだけ付くので、仲間が先（3匹とも顔ぶれに入る。経験値は仲間みんなに付く）
  await addCompanions(page, PARTY)
  await debugPress(page, /けいけんち \+/, c.expClicks)
  await closeSheets(page)

  const spot = page.locator(`[data-spot="${c.area}"]`)
  await spot.scrollIntoViewIfNeeded()
  await spot.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await page.locator('.stage-card').first().click()
  await page.locator('.msheet .cbtn-primary').click()

  // ステージ1の最初のザコのジャンル選択まで進めてから、ボスの直前（道中の再開の画面）へ飛ぶ
  expect(await playUntil(page, { until: '.gbtn:enabled', maxSteps: MAX_STEPS })).toBe(true)
  await settle(page)
  await debugPress(page, 'ボスの まえへ')
  await expect(page.locator('.field-screen')).toBeVisible()

  // ［進む］→ すみか → ボス戦 → クリアの画面
  const cleared = await playUntil(page, {
    until: '.clr:not(.stc)',
    maxSteps: MAX_STEPS,
    battleShot: `${shots}-01-boss.png`,
  })
  expect(cleared, `${c.name}のボスを倒してクリアの画面（${MAX_STEPS} 手以内）`).toBe(true)
  await page.waitForTimeout(CLEAR_ROWS_MS)
  await page.screenshot({ path: `${shots}-02-clear.png` })
  await page.locator('.over-screen .cbtn-primary').last().click()
  await expect(page.locator('.map-screen')).toBeVisible({ timeout: 15_000 })
  await transitionDone(page)
  await settle(page)
  await page.waitForTimeout(LONG_GUARD_MS)
  await page.screenshot({ path: `${shots}-03-map-after.png` })
}

test('洞窟のボスを倒して、遺跡に行けるようになる 375×667', async ({ page }) => {
  test.setTimeout(5 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await clearArea(page, CAVE)

  // クリアの窓：「海辺の 洞窟 クリア！」と「次の エリアに 行けるように なったよ」（clearedBodyOpen）。
  // 窓が出ている間は、晴れる予定の遺跡は雲の下のまま（holdReveal）
  const sheet = page.locator('.sheetm').filter({ hasText: 'クリア' })
  await expect(sheet).toBeVisible()
  await expect(sheet).toContainText('洞窟')
  await expect(sheet).toContainText(/行けるように\s*なったよ/)
  await expect(page.locator('[data-spot="ruins"]')).toContainText('？？？')
  await sheet.locator('.cbtn').last().click()
  await expect(page.locator('.sheetm')).toHaveCount(0)
  await settle(page)

  // 洞窟にクリアの印、遺跡は錠が外れて名前が見える
  await expect(page.locator('[data-spot="cave"].spot-flag')).toBeVisible()
  const ruins = page.locator('[data-spot="ruins"]')
  await expect(ruins).toContainText('遺跡')
  await expect(ruins).not.toHaveClass(/spot-locked/)
  await ruins.scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'test-results/bosses/cave-04-ruins-open.png' })

  // 遺跡のステージ1に入れる（札に［スタート！］）→ 札を閉じて地図へ
  await ruins.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await page.locator('.stage-card').first().click()
  await expect(page.locator('.msheet .cbtn-primary')).toContainText('スタート')
  await page.locator('.msheet-x').click()
  await expect(page.locator('.msheet')).toHaveCount(0)
  await settle(page)
  await page.locator('.stage-btns .cbtn').first().click()
  await expect(page.locator('.map-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await page.waitForTimeout(LONG_GUARD_MS)

  // 前からクリアしていた人への「〜に 行けるように なった！」（areaOpenTitle）は、重ねて出ない（openedByClear の印）
  await expect(page.locator('.sheetm')).toHaveCount(0)
  expect(errors, 'ページの例外').toEqual([])
})

test('遺跡のボスを倒すと、次のエリアは準備中 375×667', async ({ page }) => {
  test.setTimeout(5 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await clearArea(page, RUINS)

  // クリアの窓：「砂漠の 遺跡 クリア！」と「次の エリアは 準備中だよ」（clearedBody）
  const sheet = page.locator('.sheetm').filter({ hasText: 'クリア' })
  await expect(sheet).toBeVisible()
  await expect(sheet).toContainText('遺跡')
  await expect(sheet).toContainText(/準備中だよ/)
  await sheet.locator('.cbtn').last().click()
  await expect(page.locator('.sheetm')).toHaveCount(0)
  await settle(page)

  // 遺跡にクリアの印。くだものの島に「準備中」の札（soonId。窓を閉じた後に付く）
  await expect(page.locator('[data-spot="ruins"].spot-flag')).toBeVisible()
  const fruit = page.locator('[data-spot="fruit"]')
  await fruit.scrollIntoViewIfNeeded()
  await expect(fruit).toContainText('準備中')
  await page.screenshot({ path: 'test-results/bosses/ruins-04-soon.png' })

  // 押すと「続きは 準備中！」の一言の窓で、ステージ一覧には切り替わらない
  await fruit.click()
  const soon = page.locator('.sheetm')
  await expect(soon).toBeVisible()
  await expect(soon).toContainText(/続きは\s*準備中/)
  await expect(page.locator('.stage-screen')).toHaveCount(0)
  await soon.locator('.cbtn').last().click()
  await expect(page.locator('.sheetm')).toHaveCount(0)
  await settle(page)

  // 遊べるエリアをすべてクリアした後も、遺跡で遊び直せる
  const ruins = page.locator('[data-spot="ruins"]')
  await ruins.scrollIntoViewIfNeeded()
  await ruins.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  expect(errors, 'ページの例外').toEqual([])
})
