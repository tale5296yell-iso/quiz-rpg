// e2e の共通部分（M9 の battle.spec から切り出した。M10 の adventure.spec と共有する）。
// 画面の大きさ、押せるものの高さの下限、再生の待ち方、出題中の問題の正解の読み方、スクロールと高さの計測。

import { expect, type Page } from '@playwright/test'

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

/** ふりがなを除いたボタンの文字で、選択肢のボタンを押す */
export async function clickChoice(page: Page, plain: string): Promise<void> {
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

export async function expectLayout(page: Page, scene: string): Promise<void> {
  const layout = await measure(page)
  expect(layout.scrollY, `${scene}：縦のスクロール`).toBeLessThanOrEqual(0)
  expect(layout.scrollX, `${scene}：横のスクロール`).toBeLessThanOrEqual(0)
  expect(layout.small, `${scene}：56px より低いボタン`).toEqual([])
}
