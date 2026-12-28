// 冒険の画面の計測（M10 の D8・C5）。
// fixtures（地図と道の絵がない）で、タイトル → 作成 → 地図（並べた形）→ エリアの窓 → ステータス → 図鑑 →［行く！］→
// 歩く・出会う → 戦闘（1体目は知恵比べ。M19 の D9）→ 道中の再開（開発用の「ボスの まえへ」。仲間はまだ0匹なので、
// 再開の窓に仲間の HP の行は出ない）→ ステージをやめる → 図鑑の詳細 を通し、
// スクロールなし・押せるもの 56px 以上を測る。上の帯とメッセージの窓の実際の高さが、TS の定数以下であることも測る。
// 本番のコンテンツ（絵と座標あり）では、地図の画面で、入り口16・開いたときの見え方・ドラッグ・［いまここへ］・焦点での寄せ・タップを確かめる（M14 の D9）。

import { expect, type Page, test } from '@playwright/test'
import {
  atEachViewport,
  DEBUG_TOGGLE,
  expectLayout,
  expectLayoutEverywhere,
  idle,
  MIN_TAP,
  settle,
  transitionDone,
  VIEWPORTS,
} from './helpers.ts'

/** src/ui/view/mapView.ts の MAP_INSETS.top・fieldView.ts の FIELD_INSETS と同じ値 */
/** 地図の下の帯の高さ（mapView.MAP_INSETS.bottom。2026-12-12 に上の帯から下の帯へ移した） */
const MAP_BOTTOM = 76
const FIELD_TOP = 64
const FIELD_BOTTOM = 150

async function debugAction(page: Page, name: string): Promise<void> {
  await page.locator(DEBUG_TOGGLE).first().click()
  await page.getByRole('button', { name }).click()
  await page.locator(DEBUG_TOGGLE).first().click()
  await settle(page)
}

/** 新しいプレイヤーを作って地図まで（作成の画面は、窓の中のスクロールを許す。押すものだけ測る） */
async function createPlayer(page: Page): Promise<void> {
  await settle(page)
  await expectLayout(page, 'タイトル')
  await page.locator('main button').first().click()
  await settle(page)
  const small = await page
    .locator('main button, main label.cbtn')
    .evaluateAll(
      (els, min) =>
        els
          .map((e) => Math.round(e.getBoundingClientRect().height))
          .filter((h) => h > 0 && h < min - 0.5),
      MIN_TAP,
    )
  expect(small, '作成：56px より低いボタン').toEqual([])
  await page.locator('input').first().fill('テスト')
  await settle(page)
  await page.locator('main button').filter({ hasText: 'これで' }).click()
  await expect(page.locator('.map-screen')).toBeVisible()
  await settle(page)
}

test('冒険の画面（3つの画面の大きさで測る）', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS[0])
  await page.goto('/?content=fixtures&seed=1&debug')
  await createPlayer(page)

  // 地図（並べた形）
  await expectLayoutEverywhere(page, '地図')
  // 下の帯：画面の下の端に、高さ MAP_BOTTOM ほど
  await atEachViewport(page, async (viewport, label) => {
    const tabs = await page.locator('.map-tabs').evaluate((el) => el.getBoundingClientRect())
    expect(tabs.top, `地図の下の帯（${label}）`).toBeGreaterThanOrEqual(
      viewport.height - MAP_BOTTOM - 1,
    )
  })

  // ステージ一覧（地図の入り口から窓を出さずに切り替える。M13）→［地図へ］
  await page.locator('.map-list button').first().click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await expectLayoutEverywhere(page, 'ステージ一覧')
  await page.locator('.stage-btns .cbtn').first().click()
  await expect(page.locator('.map-screen')).toBeVisible()
  await settle(page)

  // ステータス
  await page.locator('.mtab-me').click()
  await expect(page.locator('.st-win').first()).toBeVisible()
  await settle(page)
  await expectLayoutEverywhere(page, 'ステータス')
  await page.locator('.menu-foot .cbtn').click()
  await settle(page)

  // 図鑑（まだ だれにも 出会っていない）
  await page.locator('.mtab').filter({ hasText: '図鑑' }).click()
  await expect(page.locator('.zk-grid')).toBeVisible()
  await settle(page)
  await page.locator('.zk-tile').first().click()
  await expect(page.locator('.zk-note')).toBeVisible()
  await expectLayoutEverywhere(page, '図鑑')
  await page.locator('.menu-foot .cbtn').click()
  await settle(page)

  // 光っているカードを押し、札の［スタート！］→ 歩く・出会う（上の帯とメッセージの窓の高さを測る）
  await page.locator('.map-list button').first().click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  const goAt = Date.now()
  // 光っているカード（最初は一番奥）を押すと札が開き、［スタート！］で始まる（M13 の 7.2）
  await page.locator('[data-stage][aria-pressed="true"]').click()
  await page.locator('.msheet .cbtn-primary').click()
  await expect(page.locator('.field-walk')).toBeVisible()
  await transitionDone(page)
  await atEachViewport(page, async (_, label) => {
    const top = await page
      .locator('.field-plate')
      .evaluate((el) => el.getBoundingClientRect().bottom)
    expect(top, `道の上の帯（${label}）`).toBeLessThanOrEqual(FIELD_TOP)
    const hud = await page.locator('.field-walk .field-hud').evaluate((el) => {
      // 窓の角の飾りは外にはみ出す（scrollHeight に入る）ので、文の下端を窓の下端と比べる
      const msg = el.querySelector<HTMLElement>('.field-msg')
      const body = el.querySelector<HTMLElement>('.field-msg .msg-body')
      return {
        height: el.getBoundingClientRect().height,
        overflow:
          msg === null || body === null
            ? 0
            : body.getBoundingClientRect().bottom - msg.getBoundingClientRect().bottom,
      }
    })
    expect(hud.height, `道のメッセージの窓（${label}）`).toBeLessThanOrEqual(FIELD_BOTTOM)
    expect(hud.overflow, `道のメッセージがあふれない（${label}）`).toBeLessThanOrEqual(1)
  })
  await idle(page)
  await expect(page.locator('.battle')).toBeVisible()
  // 記録（合否にしない。M10 の D3・C4）：［行く！］→ 1体目のジャンルが押せるまで（道の cue を飛ばさない）
  await expect(page.locator('.gbtn').first()).toBeEnabled()
  console.log(JSON.stringify({ goToGenreMs: Date.now() - goAt }))

  // 道中の再開の画面（ふだんは止まらないので、保存に道中が残るのは古い保存だけ。開発用の「ボスの まえへ」で道中に置く）
  await settle(page)
  await debugAction(page, 'ボスの まえへ')
  await expect(page.locator('.field-screen')).toBeVisible()
  await settle(page)
  await expectLayoutEverywhere(page, '道中の再開')

  // 設定 → ステージをやめる → 地図 → 図鑑の詳細（1体目に出会った）
  await page.locator('.field-cmds .cbtn').first().click()
  await settle(page)
  await page.locator('.menu-action-exit').click()
  await settle(page)
  await page.locator('.qmodal-top .cbtn').last().click()
  await expect(page.locator('.map-screen')).toBeVisible()
  await settle(page)
  await page.locator('.mtab').filter({ hasText: '図鑑' }).click()
  await settle(page)
  await page.locator('.zk-tile:not(.zk-tile-unseen)').first().click()
  await expect(page.locator('.zk-detail')).toBeVisible()
  await settle(page)
  await expectLayoutEverywhere(page, '図鑑の詳細')
})

/** 地図と戦闘は同じ幅を使う。縦のタブレットに左右の帯を残さず、横長のPCは中央の1列に収める。 */
async function expectScreenWidth(page: Page, selector: string): Promise<void> {
  await atEachViewport(
    page,
    async ({ width, height }, label) => {
      const bounds = await page.locator(selector).evaluate((el) => el.getBoundingClientRect())
      const expected = width <= height ? width : 480
      expect(bounds.width, `${selector}の幅（${label}）`).toBe(expected)
      expect(bounds.left, `${selector}の左端（${label}）`).toBe((width - expected) / 2)
      if (selector === '.battle') {
        const name = page.locator('.party .face-name').first()
        await expect(name).toBeAttached()
        await expect(name).toBeVisible({ visible: width >= 600 && width <= height })
      }
    },
    [
      ...VIEWPORTS,
      { width: 768, height: 1024 },
      { width: 1024, height: 1366 },
      { width: 1024, height: 1050 },
    ],
  )
}

test('図書館の手帳を閉じても8面の案内と隣のボスの印が重ならない', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 660 })
  await page.goto('/?debug&route=library&seed=1')
  await page.getByRole('button', { name: /^9\s/ }).click()
  const eighth = page.locator('.route-marker[data-stage="7"]')
  const boss = page.locator('.route-boss')
  await expect(boss).toHaveAttribute('aria-pressed', 'true')
  await settle(page)
  await eighth.click()
  await page.locator('.msheet-x').click()
  const sign = eighth.locator('.route-sign')
  const next = boss.locator('.route-badge')
  await expect(next).toHaveText('次は ここ')
  await expect(sign).toBeVisible()
  await settle(page)
  const a = await sign.boundingBox()
  const b = await next.boundingBox()
  if (!a || !b) throw new Error('案内札と印の位置が取れません')
  expect(a.x + a.width).toBeLessThanOrEqual(b.x)
  await sign.click({ position: { x: a.width - 8, y: a.height / 2 } })
  await expect(eighth).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.journal')).toBeVisible()
})

test('戦闘の設定から地図に戻り、別のステージを始める前に確認する', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS[0])
  await page.goto('/?debug&route=forest&seed=1')
  await page.getByRole('button', { name: /^2\s/ }).click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await settle(page)
  await expectScreenWidth(page, '.stage-body')
  const start = page.locator('.journal .cbtn-primary')
  const second = page.locator('.route-marker[data-stage="1"]')
  const badge = second.locator('.route-badge')
  const confirm = page.getByRole('dialog', { name: 'ステージを 変える？' })
  await expect(second).toHaveAttribute('aria-pressed', 'true')
  await expect(badge).toHaveText('次は ここ')
  await second.click()
  await start.click()

  async function tryFirstStage() {
    await expect(page.locator('.gbtn').first()).toBeEnabled({ timeout: 15_000 })
    await settle(page)
    await expectScreenWidth(page, '.battle')
    await page.locator('.scene-gear').click()
    await settle(page)
    await page.locator('.menu-action-normal').click()
    await expect(page.locator('.map-screen')).toBeVisible()
    await settle(page)
    await expectScreenWidth(page, '.map-world')
    await page.locator('[data-spot="forest"]').click()
    await expect(page.locator('.stage-screen')).toBeVisible()
    await settle(page)
    await expect(second).toHaveAttribute('aria-pressed', 'true')
    await expect(badge).toHaveText('続き')
    await page.locator('.route-marker[data-stage="0"]').click()
    await expect(start).toContainText('スタート')
    await start.click()
    await expect(confirm).toContainText('はじまりの森 ステージ 2')
    await expect(confirm).toContainText('木もれ日の小道')
    await settle(page)
  }

  await tryFirstStage()
  await confirm.getByRole('button', { name: '戻る' }).click()
  await page.locator('.msheet-x').click()
  await expect(badge).toHaveText('続き')
  await second.click()
  await expect(start).toContainText('続きから')
  await start.click()

  await tryFirstStage()
  await confirm.getByRole('button', { name: '変えて 始める' }).click()
  await expect(page.locator('.fw-stage-card-no')).toHaveText('ステージ 1')
})

/** 入り口の画面の上の位置（px）。上の端は見えている紋章の上（ボタンは紋章の上に透明な押せる余白を持つ。M14 の D16） */
async function spotRect(page: Page, area: string) {
  return page.locator(`[data-spot="${area}"]`).evaluate((el) => {
    const r = el.getBoundingClientRect()
    const medal = el.querySelector('.spot-medal')?.getBoundingClientRect() ?? r
    return { top: medal.top, bottom: r.bottom, left: r.left, right: r.right }
  })
}

/** 地図の窓（.map-view）の中に収まり、下の帯と重ならない */
async function expectInView(page: Page, area: string, what: string): Promise<void> {
  const r = await spotRect(page, area)
  const box = await page.locator('.map-view').evaluate((el) => el.getBoundingClientRect())
  expect(r.top, `${what}：上`).toBeGreaterThanOrEqual(box.top)
  expect(r.bottom, `${what}：下の帯と重ならない`).toBeLessThanOrEqual(box.bottom - MAP_BOTTOM)
  expect(r.left, `${what}：左`).toBeGreaterThanOrEqual(box.left)
  expect(r.right, `${what}：右`).toBeLessThanOrEqual(box.right)
}

/** 地図（.map-world）の transform の縦の値 */
async function worldY(page: Page): Promise<number> {
  return page
    .locator('.map-world')
    .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42)
}

for (const viewport of VIEWPORTS) {
  test(`地図（本番の絵） ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    // Playwright の新しい保存先なので、家族のデータとは無関係
    await page.goto('/?seed=1&debug')
    await createPlayer(page)
    await expectLayout(page, '地図（本番の絵）')
    await expect(page.locator('[data-spot]')).toHaveCount(16)
    // 入り口はすべて紋章を持つ。行けないエリアは名前を伏せる（M14 の D16・実機の指摘）
    await expect(page.locator('.spot-medal')).toHaveCount(16)
    await expect(page.locator('[data-spot="cave"]')).toContainText('？？？')
    // 開くと いまここ（森）と次の入り口（洞窟）が窓の中に見える（M14 の D3）
    await expectInView(page, 'forest', 'いまここ（森）')
    await expectInView(page, 'cave', '次の入り口（洞窟）')
    await page.screenshot({ path: `test-results/map-${viewport.width}x${viewport.height}.png` })

    // ドラッグで地図が動く。森の入り口の上から始めても、離した後にステージ一覧へは切り替わらない
    const forest = await spotRect(page, 'forest')
    const x = (forest.left + forest.right) / 2
    const y = (forest.top + forest.bottom) / 2
    const before = await worldY(page)
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + 60, { steps: 6 })
    await page.mouse.move(x, y + 160, { steps: 6 })
    await page.mouse.up()
    await settle(page)
    expect(await worldY(page), 'ドラッグで地図が動く').toBeGreaterThan(before + 50)
    await expect(page.locator('.stage-screen'), 'ドラッグの後に入り口が押されていない').toHaveCount(
      0,
    )
    await expect(page.locator('.map-world')).toBeVisible()

    // ［いまここへ］で森が窓の中に戻る
    await page.getByRole('button', { name: '今ここへ' }).click()
    await settle(page)
    await expectInView(page, 'forest', '［いまここへ］の後の森')

    // Tab で画面の外の入り口（魔王の城）に焦点を移すと、地図が寄り、窓はスクロールしない
    await page.locator('[data-spot="castle"]').focus()
    await settle(page)
    await expectInView(page, 'castle', '焦点を移した城')
    const scroll = await page.evaluate(() => ({
      view: document.querySelector('.map-view')?.scrollTop ?? -1,
      screen: document.querySelector('.map-screen')?.scrollTop ?? -1,
    }))
    expect(scroll, '地図の窓はスクロールしない').toEqual({ view: 0, screen: 0 })

    // タップで森のステージ一覧へ
    await page.getByRole('button', { name: '今ここへ' }).click()
    await settle(page)
    await page.locator('[data-spot="forest"]').click()
    await expect(page.locator('.stage-screen')).toBeVisible()
  })
}
