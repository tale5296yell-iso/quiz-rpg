// e2e の共通部分（M9 の battle.spec から切り出した。M10 の adventure.spec と共有する）。
// 画面の大きさ、押せるものの高さの下限、再生の待ち方、出題中の問題の正解の読み方、スクロールと高さの計測。

import { expect, type Page } from '@playwright/test'

export type Viewport = { readonly width: number; readonly height: number }

/** 測る画面の大きさ。先頭が、遊び進めるときの大きさ */
export const VIEWPORTS = [
  { width: 375, height: 667 },
  { width: 375, height: 550 },
  { width: 1280, height: 800 },
] as const

/** 押せるものの高さの下限（design.md 6.3） */
export const MIN_TAP = 56

export const DB_NAME = 'shitteru-quest-dev-fixtures-full'

/** 本番の保存先の名前（src/db/db.ts の SAVE_DB_NAME と同じ。M12 の clear.spec が本番のビルドで読む） */
export const PROD_DB_NAME = 'shitteru-quest'

/** 再生中の全面のボタン（タップで進む） */
export const OVERLAY = 'button.fixed.inset-0'

/** 場面が切り替わった直後は入力を捨てる（useInputGuard）。押す前に待つ */
const GUARD_WAIT_MS = 600
/** ぬしのクリアの画面：1枚が出そろうまで待つ時間と、枚数の上限 */
const CLEAR_PAGE_MS = 2500
const MAX_CLEAR_PAGES = 4
/** ぬしに勝った瞬間の画面（BossWin）：押せるようになるまで待つ時間 */
const BOSS_WIN_MS = 2200

/** ぬしに勝った瞬間の画面が出ていれば、待ってから押して進む。出ていなければ false */
export async function passBossWin(page: Page): Promise<boolean> {
  const tap = page.locator('.bw-tap')
  if (!(await tap.isVisible())) return false
  await page.waitForTimeout(BOSS_WIN_MS)
  await tap.press('Enter')
  await expect(tap).toHaveCount(0, { timeout: 15_000 })
  return true
}

/**
 * ぬしのクリアの画面を［次へ］で最後の枚まで送り、地図へ出る（M20：はじめては もらった もの → 新しい スキル、
 * 2回目からは1枚）。行が順に出る間に押すと全部出るだけなので、出そろうのを待ってから押す。shot は枚ごとに呼ぶ
 */
export async function passBossClear(
  page: Page,
  shot: (index: number) => Promise<unknown>,
): Promise<void> {
  for (let i = 0; i < MAX_CLEAR_PAGES; i++) {
    await page.waitForTimeout(CLEAR_PAGE_MS)
    await shot(i)
    const last = (await page.locator('.bc .msg-next-label').innerText()).includes('地図')
    const next = page.locator('.bc .clr-next')
    // 開発用の版では、パネルのボタンが右下の［次へ］に重なるので、キーで押す。本番の版（clear.spec）は指で押す
    if ((await page.locator(DEBUG_TOGGLE).count()) > 0) await next.press('Enter')
    else await next.click()
    if (last) break
  }
  await expect(page.locator('.map-screen')).toBeVisible({ timeout: 15_000 })
}

export async function settle(page: Page): Promise<void> {
  await transitionDone(page)
  await page.waitForTimeout(GUARD_WAIT_MS)
}

/**
 * 画面の切り替えの演出（useScreenTransition）が終わるまで待つ。演出の間は画面が拡大・縮小されているので、
 * 大きさを測る前に待つ（拡大の途中に測ると、高さが大きく出る）
 */
export async function transitionDone(page: Page): Promise<void> {
  await expect(page.locator('.tx')).toHaveCount(0, { timeout: 15_000 })
}

export async function idle(page: Page): Promise<void> {
  await expect(page.locator(OVERLAY)).toHaveCount(0, { timeout: 15_000 })
}

/** 出題中の問題の正解（ふりがな記法を外したもの）。dbName は本番のビルドなら PROD_DB_NAME */
export async function correctAnswer(page: Page, dbName: string = DB_NAME): Promise<string> {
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
  }, dbName)
}

/** 答えの4択が押せるようになるまで待つ（出てから約0.45秒は押せない。ジャンルの2回押しで誤答しないように。M19） */
async function waitArmed(page: Page): Promise<void> {
  await page.locator('.cmd[data-armed="true"]').waitFor()
}

/** ふりがなを除いたボタンの文字で、選択肢のボタンを押す */
export async function clickChoice(page: Page, plain: string): Promise<void> {
  await waitArmed(page)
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

/** 正解でない選択肢を1つ押す（わざと外す。M12 の clear.spec でボスに負けるため） */
export async function clickWrongChoice(page: Page, correct: string): Promise<void> {
  await waitArmed(page)
  const index = await page.locator('.cmd .cbtn').evaluateAll((buttons, want) => {
    return buttons.findIndex((b) => {
      if ((b as HTMLButtonElement).disabled) return false
      const copy = b.cloneNode(true) as HTMLElement
      for (const rt of copy.querySelectorAll('rt, .cbtn-mark')) rt.remove()
      return (copy.textContent ?? '').replace(/\s+/g, '') !== want.replace(/\s+/g, '')
    })
  }, correct)
  expect(index, `正解「${correct}」でない選択肢`).toBeGreaterThanOrEqual(0)
  await page.locator('.cmd .cbtn').nth(index).click()
}

export type Layout = {
  readonly scrollY: number
  readonly scrollX: number
  readonly small: readonly string[]
}

/** スクロールと、見えている押せるものの高さ（開発用パネルは除く） */
export async function measure(page: Page): Promise<Layout> {
  return page.evaluate((minTap) => {
    const root = document.scrollingElement ?? document.documentElement
    const small = [...document.querySelectorAll<HTMLElement>('button, [role=button]')]
      .filter((b) => b.offsetParent !== null && b.closest('[data-debug-panel]') === null)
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

export async function expectLayout(page: Page, scene: string): Promise<void> {
  const layout = await measure(page)
  expect(layout.scrollY, `${scene}：縦のスクロール`).toBeLessThanOrEqual(0)
  expect(layout.scrollX, `${scene}：横のスクロール`).toBeLessThanOrEqual(0)
  expect(layout.small, `${scene}：56px より低いボタン`).toEqual([])
}

/** 画面の大きさを変えた後、配置が落ち着くまでの時間 */
const RESIZE_MS = 150

/**
 * 今の場面のまま、画面の大きさを順に変えて調べ、先頭の大きさに戻す。大きさごとに初めから遊び直さずに済むので、
 * 調べる中身は同じで時間が約3分の1になる（2026-12-12、テストを短くするため）
 */
export async function atEachViewport(
  page: Page,
  check: (viewport: Viewport, label: string) => Promise<void>,
  viewports: readonly [Viewport, ...Viewport[]] = VIEWPORTS,
): Promise<void> {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    await page.waitForTimeout(RESIZE_MS)
    await check(viewport, `${viewport.width}×${viewport.height}`)
  }
  await page.setViewportSize(viewports[0])
  await page.waitForTimeout(RESIZE_MS)
}

/** 3つの画面の大きさで、スクロールなし・押せるもの 56px 以上を確かめる */
export async function expectLayoutEverywhere(page: Page, scene: string): Promise<void> {
  await atEachViewport(page, (_, label) => expectLayout(page, `${scene}（${label}）`))
}

// ---- 開発サーバー・本番のコンテンツで、開発用パネルを使う e2e（cave・ruins・bosses）の共通部分（M18 で移した） ----

/** 開発用パネルの開け閉めのボタン */
export const DEBUG_TOGGLE = '[data-debug-panel] > button'
/** 開いた知らせの窓を閉じる上限（エリアの知らせなど。M19 で「おぼえた！」の知らせはなくなった） */
const MAX_SHEETS = 10

/** なかまの帯の顔（src/ui/screens/battle/PartyRow.tsx。M19 の D11） */
export const PARTY_FACE = '.party .face'

/** タイトル → 作成（名前「テスト」、ほかは初期値）→ 地図 */
export async function createPlayer(page: Page): Promise<void> {
  await settle(page)
  await page.locator('main button').first().click()
  await settle(page)
  await page.locator('input').first().fill('テスト')
  await settle(page)
  await page.locator('main button').filter({ hasText: 'これで' }).click()
  await expect(page.locator('.map-screen')).toBeVisible()
  await settle(page)
}

/** 開発用パネルを開き、ボタンを n 回押して閉じる */
export async function debugPress(page: Page, name: string | RegExp, times = 1): Promise<void> {
  await page.locator(DEBUG_TOGGLE).first().click()
  for (let i = 0; i < times; i++) await page.getByRole('button', { name }).click()
  await page.locator(DEBUG_TOGGLE).first().click()
  await settle(page)
}

/**
 * 開発用パネルの［なかまを たす］を n 回押す（M19 の D16）。ぬし でないモンスターを、コンテンツの並び順に
 * まだ仲間でない子から1匹ずつ足し、顔ぶれに空きがあれば入れる（本番のコンテンツでは キノコン → モコモコ → …）。
 * 仲間が0匹だと、知恵比べのないステージは始められない（M19 の D9）ので、洞窟・遺跡の e2e は先にこれを押す。
 * ［なかまに けいけんち +10］は仲間にだけ足すので、経験値より先に押す
 */
export async function addCompanions(page: Page, n = 1): Promise<void> {
  await debugPress(page, 'なかまを たす', n)
}

/**
 * 母の窓（笛をもらう）が出ていれば、［吹いてみる］→ 1回目の笛の演出（飛ばせない）→ 結果の［よろしくね！］まで進める（M20 の D7）。
 * 森のステージ1のクリアで［次の ステージへ］などを押した後に出る。出ていなければ何もしないで false
 */
export async function blowFirstWhistle(page: Page): Promise<boolean> {
  const gift = page.locator('.wh-gift')
  if (!(await gift.isVisible())) return false
  await page.waitForTimeout(GUARD_WAIT_MS)
  await gift.locator('.cbtn-primary').click()
  const ok = page.locator('.wh-card .cbtn-primary')
  await expect(ok).toBeVisible({ timeout: 20_000 })
  await page.waitForTimeout(GUARD_WAIT_MS)
  await ok.click()
  await expect(page.locator('.wh-overlay')).toHaveCount(0)
  await settle(page)
  return true
}

/** 地図の上の知らせの窓を、なくなるまで閉じる */
export async function closeSheets(page: Page): Promise<void> {
  for (let i = 0; i < MAX_SHEETS && (await page.locator('.sheetm').count()) > 0; i++) {
    await page.locator('.sheetm .cbtn').last().click()
    await settle(page)
  }
  await expect(page.locator('.sheetm')).toHaveCount(0)
}

/** ぬしに勝った後の地図：雲が晴れた後に1回だけ出る修行の案内（M21 の D4）を待って、［分かった！］で閉じる */
export async function closeTrainingOpen(page: Page): Promise<void> {
  const open = page.locator('.tr-open')
  await expect(open).toContainText('修行')
  await settle(page)
  await open.locator('.cbtn').last().click()
  await expect(page.locator('.sheetm')).toHaveCount(0)
  await settle(page)
}

/** 指すものが、画面の中に全部入っている */
export async function expectInside(page: Page, selector: string, scene: string): Promise<void> {
  const box = await page.locator(selector).first().boundingBox()
  const size = page.viewportSize()
  if (box === null || size === null) throw new Error(`${scene}：${selector} がない`)
  expect(box.y, `${scene}：${selector} の上`).toBeGreaterThanOrEqual(-0.5)
  expect(box.y + box.height, `${scene}：${selector} の下`).toBeLessThanOrEqual(size.height + 0.5)
}

export type PlayOptions = {
  /** 着いたら止める画面（例：ステージクリアの `.stc-btns`） */
  readonly until: string
  /** 1手ずつ進める回数の上限 */
  readonly maxSteps: number
  /** ジャンル選択のたびに上書きで撮る画面写真のパス（なければ撮らない） */
  readonly battleShot?: string
}

/**
 * 1手ずつ進める：演出はタップで飛ばし、ジャンルは光っているもの（なければ1つ目）、答えは正解。
 * 仲間の スキル・いその スキルは使わない。
 * 勝利・敗北の画面は［次へ］・［もう一度］、道中の再開の画面（開発用パネルの［ボスの まえへ］の後など）は［進む］。
 * `until` の画面が出たら true、上限まで出なければ false
 */
export async function playUntil(page: Page, options: PlayOptions): Promise<boolean> {
  for (let step = 0; step < options.maxSteps; step++) {
    if (await blowFirstWhistle(page)) continue
    if ((await page.locator(OVERLAY).count()) > 0) {
      await page
        .locator(OVERLAY)
        .first()
        .click({ timeout: 1000 })
        .catch(() => undefined)
      await page.waitForTimeout(150)
      continue
    }
    // いくつ当たってもよいように first（ジャンルのボタンは4つ当たる。isVisible は2つ以上で例外になる）
    if (await page.locator(options.until).first().isVisible()) return true
    if (await page.locator('.over-screen').isVisible()) {
      await page.waitForTimeout(1300)
      // 画面が切り替わる演出の間は、前の画面（ステージクリアなど）が一瞬残る。ボタンが消えていたら押さずに次の1手へ
      await page
        .locator('.over-screen .cbtn-primary')
        .last()
        .click({ timeout: 3000 })
        .catch(() => undefined)
      await settle(page)
      continue
    }
    const go = page.locator('.field-screen .field-go')
    if (await go.isVisible()) {
      await idle(page)
      await settle(page)
      await go.click()
      await settle(page)
      continue
    }
    if (!(await page.locator('.battle').isVisible())) {
      await page.waitForTimeout(200)
      continue
    }
    if ((await page.locator('.gbtn:enabled').count()) > 0) {
      if (options.battleShot !== undefined) await page.screenshot({ path: options.battleShot })
      const glowing = page.locator('.gbtn.q-glow:enabled')
      await ((await glowing.count()) > 0 ? glowing.first() : page.locator('.gbtn').first()).click()
      await settle(page)
      continue
    }
    if ((await page.locator('.cmd .cbtn:enabled').count()) > 0) {
      await clickChoice(page, await correctAnswer(page, PROD_DB_NAME))
      await settle(page)
      continue
    }
    if (await passBossWin(page)) continue
    const next = page.locator('.msg-has-next .msg-body')
    if (await next.isVisible()) {
      await next.click()
      await settle(page)
      continue
    }
    await page.waitForTimeout(200)
  }
  return false
}
