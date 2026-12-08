// 戦闘画面の計測（M9 の C8・C10・C7）：新しいプレイヤー → チュートリアル戦の1体目を通し、
// 場面（ジャンル選択・出題中・結果表示・呪文のシート・ザコの勝利のまとめ）ごとに、
// スクロールがないこと・押せるものが縦56px以上であることを測る。ボス戦に飛んで、敵の箱の高さの比も測る。
// 最後にボスを倒して、クリアの画面もスクロールなしで収まるかを測る（画面の写しを test-results/ に残す）。
// 1ターンの長さ（回答 →［次へ］が押せるまで、［次へ］→ ジャンルが押せるまで）は記録として出す（合否にしない）。
// 正解は、開発用の fixtures の DB に保存された出題中の問題から読む。

import { expect, type Page, test } from '@playwright/test'

const VIEWPORTS = [
  { width: 375, height: 667 },
  { width: 375, height: 550 },
  { width: 1280, height: 800 },
] as const

/** 押せるものの高さの下限（design.md 6.3） */
const MIN_TAP = 56
/** ザコの絵の箱の高さの下限（375×550。M9 の C10） */
const MIN_ZAKO = 64
/** ボス:ザコ の高さの比（M8 でユーザーが決めた 1.5〜2:1） */
const RATIO_MIN = 1.5
const RATIO_MAX = 2

const DB_NAME = 'shitteru-quest-dev-fixtures-full'

/** 再生中の全面のボタン（タップで進む） */
const OVERLAY = 'button.fixed.inset-0'

/** 場面が切り替わった直後は入力を捨てる（useInputGuard）。押す前に待つ */
const GUARD_WAIT_MS = 600

async function settle(page: Page): Promise<void> {
  await page.waitForTimeout(GUARD_WAIT_MS)
}

async function idle(page: Page): Promise<void> {
  await expect(page.locator(OVERLAY)).toHaveCount(0, { timeout: 15_000 })
}

/** 出題中の問題の正解（ふりがな記法を外したもの） */
async function correctAnswer(page: Page): Promise<string> {
  return page.evaluate(async (dbName) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(dbName)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    const rows = await new Promise<unknown[]>((resolve, reject) => {
      const req = db.transaction('saves').objectStore('saves').getAll()
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    db.close()
    const text = JSON.stringify(rows)
    const match = /"current":\{"question":\{.*?"correct":"((?:[^"\\]|\\.)*)"/.exec(text)
    if (match?.[1] === undefined) throw new Error('出題中の問題が保存に見つからない')
    const raw: string = JSON.parse(`"${match[1]}"`)
    return raw.replace(/\{([^|}]+)\|[^}]+\}/g, '$1')
  }, DB_NAME)
}

/** ふりがなを除いたボタンの文字で、選択肢のボタンを押す */
async function clickChoice(page: Page, plain: string): Promise<void> {
  const index = await page.locator('.cmd .cbtn').evaluateAll((buttons, want) => {
    return buttons.findIndex((b) => {
      const copy = b.cloneNode(true) as HTMLElement
      for (const rt of copy.querySelectorAll('rt, .cbtn-mark')) rt.remove()
      return (copy.textContent ?? '').replace(/\s+/g, '') === want.replace(/\s+/g, '')
    })
  }, plain)
  expect(index, `選択肢「${plain}」`).toBeGreaterThanOrEqual(0)
  await page.locator('.cmd .cbtn').nth(index).click()
}

type Layout = {
  readonly scrollY: number
  readonly scrollX: number
  readonly small: readonly string[]
}

/** スクロールと、見えている押せるものの高さ（開発用パネルは除く） */
async function measure(page: Page): Promise<Layout> {
  return page.evaluate((minTap) => {
    const root = document.scrollingElement ?? document.documentElement
    const small = [...document.querySelectorAll<HTMLElement>('button, [role=button]')]
      .filter((b) => b.offsetParent !== null && b.closest('.fixed.right-1') === null)
      .filter((b) => !b.classList.contains('fixed'))
      .map((b) => ({
        text: (b.textContent ?? '').slice(0, 12),
        h: b.getBoundingClientRect().height,
      }))
      .filter((b) => b.h < minTap - 0.5)
      .map((b) => `${b.text}:${Math.round(b.h)}`)
    return {
      scrollY: root.scrollHeight - window.innerHeight,
      scrollX: root.scrollWidth - window.innerWidth,
      small,
    }
  }, MIN_TAP)
}

async function expectLayout(page: Page, scene: string): Promise<void> {
  const layout = await measure(page)
  expect(layout.scrollY, `${scene}：縦のスクロール`).toBeLessThanOrEqual(0)
  expect(layout.scrollX, `${scene}：横のスクロール`).toBeLessThanOrEqual(0)
  expect(layout.small, `${scene}：56px より低いボタン`).toEqual([])
}

async function stageHeight(page: Page): Promise<number> {
  return page.locator('.mon-stage').evaluate((el) => el.getBoundingClientRect().height)
}

for (const viewport of VIEWPORTS) {
  test(`戦闘画面 ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/?content=fixtures&seed=1&debug')

    // タイトル → 新しいプレイヤー → 地図 → 森
    await settle(page)
    await page.locator('main button').first().click()
    await page.locator('input').first().fill('テスト')
    await settle(page)
    await page.locator('main button').filter({ hasText: 'これで' }).click()
    await settle(page)
    await page.locator('main button').filter({ hasText: '入' }).first().click()

    await expect(page.locator('.battle')).toBeVisible()
    await idle(page)
    const zako = await stageHeight(page)

    const turns: { answerToNext: number; nextToGenre: number }[] = []
    let sheetChecked = false
    for (let turn = 0; turn < 12; turn++) {
      await idle(page)
      if (await page.locator('.msg .rw').isVisible()) break
      // ジャンル選択
      await expect(page.locator('.gbtn').first()).toBeEnabled()
      await expectLayout(page, 'ジャンル選択')
      await settle(page)
      if (!sheetChecked) {
        await page.locator('.status-btns .abtn').first().click()
        await expect(page.locator('.sheet')).toBeVisible()
        await settle(page)
        await expectLayout(page, '呪文のシート')
        await page.locator('.sheet .cbtn').last().click()
        await expect(page.locator('.sheet')).toHaveCount(0)
        await settle(page)
        sheetChecked = true
      }
      // 光っているジャンル（チュートリアルの弱点）があれば、それを選ぶ
      const glowing = page.locator('.gbtn.q-glow')
      await ((await glowing.count()) > 0 ? glowing.first() : page.locator('.gbtn').first()).click()
      await idle(page)
      await expectLayout(page, '出題中')
      await settle(page)

      const answer = await correctAnswer(page)
      const answeredAt = Date.now()
      await clickChoice(page, answer)
      await idle(page)
      const next = page.locator('.cmd .cbtn-primary')
      await expect(next).toBeVisible()
      const answerToNext = Date.now() - answeredAt
      await expectLayout(page, '結果表示')
      if (await page.locator('.msg .rw').isVisible()) {
        turns.push({ answerToNext, nextToGenre: 0 })
        break
      }
      await settle(page)
      const nextAt = Date.now()
      await next.click()
      await idle(page)
      // とどめの後は、倒れる演出の後にザコの勝利のまとめ
      if (await page.locator('.msg .rw').isVisible()) {
        turns.push({ answerToNext, nextToGenre: 0 })
        break
      }
      await expect(page.locator('.gbtn').first()).toBeEnabled()
      turns.push({ answerToNext, nextToGenre: Date.now() - nextAt })
    }

    // ザコの勝利のまとめ
    await expect(page.locator('.msg .rw')).toBeVisible()
    await expectLayout(page, 'ザコの勝利のまとめ')
    await settle(page)

    // ボス戦へ飛んで、敵の箱の高さを測る
    await page.locator('.fixed.right-1 button').first().click()
    await page.getByRole('button', { name: 'ボスの まえへ' }).click()
    await page.locator('.fixed.right-1 button').first().click()
    await settle(page)
    await page.locator('.cbtn-primary').first().click()
    await expect(page.locator('.mon-stage-boss')).toBeVisible()
    await idle(page)
    const boss = await stageHeight(page)
    await expectLayout(page, 'ボス戦のジャンル選択')

    const ratio = boss / zako
    console.log(
      JSON.stringify({
        viewport: `${viewport.width}x${viewport.height}`,
        zako: Math.round(zako),
        boss: Math.round(boss),
        ratio: Math.round(ratio * 100) / 100,
        turns,
      }),
    )
    if (viewport.height <= 550) expect(zako).toBeGreaterThanOrEqual(MIN_ZAKO)
    expect(ratio).toBeGreaterThanOrEqual(RATIO_MIN)
    expect(ratio).toBeLessThanOrEqual(RATIO_MAX)

    // ボスの HP を 1 にして倒し、クリアの画面がスクロールなしで収まるかを測る（ユーザーの指摘で作り直した画面）
    await settle(page)
    await page.locator('.fixed.right-1 button').first().click()
    await page.getByRole('button', { name: 'てきの HP を 1' }).click()
    await page.locator('.fixed.right-1 button').first().click()
    await settle(page)
    await page.locator('.gbtn').first().click()
    await idle(page)
    await settle(page)
    await clickChoice(page, await correctAnswer(page))
    await idle(page)
    // 「倒した！」の結果表示 →［次へ］→ ボスが消える演出 → クリアの画面
    await settle(page)
    await page.locator('.cmd .cbtn-primary').click()
    await idle(page)
    await expect(page.locator('.clr')).toBeVisible({ timeout: 15_000 })
    // 行が順に出る演出を待つ
    await page.waitForTimeout(2500)
    await page.screenshot({
      path: `test-results/clear-${viewport.width}x${viewport.height}.png`,
    })
    await expectLayout(page, 'クリアの画面')
  })
}
