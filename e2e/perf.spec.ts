// 起動と地図の重さ（M18 の D2）：本番のビルド（vite preview）に当て、CPU を4倍遅くして（古めの端末の代わり）測る。
// 数値は記録用（test-results/perf/ とテストの出力）。合否はゆるい上限だけ（CI の揺れで落ちないように）。
//   ⓪起動：ページを開いてから、タイトルの［はじめる］が押せるまで（起動のときに全ジャンルの問題を読んで検査する。load.ts）。
//      はじめて開くとき（キャッシュなし）と、読み込み直したとき（キャッシュあり）
//   ①地図を開く：作成の［これで］を押してから、先に読む地図の絵（fetchpriority=high）がすべて描ける（decode）まで
//   ②動かしたときの引っかかり：地図を指のドラッグ（マウス）で上へ下へ動かす間の、requestAnimationFrame の間隔
//   ③転送量：最初の画面までに読んだ JS・CSS・絵のバイト。vite preview は圧縮しないので「圧縮前」（公開版の JS はもっと小さい）
// 画面は 375×667。DPR 3（iPhone。地図の 1530px の絵が選ばれる）と DPR 2（960px）の両方で測る。
// 手元で回すときは先に `pnpm build`（本番の project。playwright.config.ts）。

import { mkdirSync, writeFileSync } from 'node:fs'
import { expect, type Page, test } from '@playwright/test'
import { settle } from './helpers.ts'

/** CPU を何倍遅くするか（Chromium の CDP） */
const CPU_SLOWDOWN = 4
/** 合否のゆるい上限（越えたら直すかを いそと決める。M18 の D2） */
const MAP_OPEN_LIMIT_MS = 10_000
const LONGEST_FRAME_LIMIT_MS = 1_000
/** 引っかかりとして数えるフレームの間隔 */
const JANK_MS = 50
/** ドラッグ：1回の距離・刻み・回数（上へ、下へを交互に） */
const DRAG_PX = 450
const DRAG_STEPS = 30
const DRAG_ROUNDS = 6

type Resource = { readonly name: string; readonly bytes: number }

async function slowCpu(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN })
}

/** ページを開いた時点から、タイトルの［はじめる］が押せるまでの ms（performance.now の基準はページを開いた時） */
async function startupMs(page: Page): Promise<number> {
  const handle = await page.waitForFunction(
    () => {
      const button = document.querySelector<HTMLButtonElement>('main .cbtn-primary')
      return button !== null && !button.disabled ? performance.now() : false
    },
    undefined,
    { polling: 'raf', timeout: 60_000 },
  )
  return Math.round(Number(await handle.jsonValue()))
}

/** 読んだもの（圧縮前のバイト） */
async function resources(page: Page): Promise<Resource[]> {
  return page.evaluate(() =>
    performance.getEntriesByType('resource').map((e) => {
      const r = e as PerformanceResourceTiming
      return { name: new URL(r.name).pathname, bytes: r.decodedBodySize }
    }),
  )
}

function sumBytes(list: readonly Resource[], test: (name: string) => boolean): number {
  return list.filter((r) => test(r.name)).reduce((sum, r) => sum + r.bytes, 0)
}

for (const dpr of [3, 2] as const) {
  test.describe(`DPR ${dpr}`, () => {
    test.use({ viewport: { width: 375, height: 667 }, deviceScaleFactor: dpr })

    test(`起動と地図の重さ DPR ${dpr}`, async ({ page }) => {
      test.setTimeout(5 * 60_000)
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await slowCpu(page)

      // ⓪起動：はじめて（キャッシュなし）→ 読み込み直し（キャッシュあり）
      await page.goto('/')
      const startupColdMs = await startupMs(page)
      const firstResources = await resources(page)
      await page.reload()
      const startupWarmMs = await startupMs(page)

      // 作成 → ［これで］→ 地図
      await settle(page)
      await page.locator('main button').first().click()
      await settle(page)
      await page.locator('input').first().fill('テスト')
      await settle(page)
      const t0 = await page.evaluate(() => performance.now())
      await page.locator('main button').filter({ hasText: 'これで' }).click()
      await expect(page.locator('.map-screen')).toBeVisible()

      // ①地図を開く：先に読む絵がすべて読み終わるのを待ち（同期の判定。async の関数を渡すと1回目で抜けてしまう）、
      // それから描ける（decode）まで
      await page.waitForFunction(
        () => {
          const imgs = [...document.querySelectorAll<HTMLImageElement>('.map-tile img')]
          const eager = imgs.filter((img) => img.getAttribute('fetchpriority') === 'high')
          return eager.length > 0 && eager.every((img) => img.complete && img.naturalWidth > 0)
        },
        undefined,
        { polling: 'raf', timeout: 60_000 },
      )
      const decodedAt = await page.evaluate(async () => {
        const imgs = [...document.querySelectorAll<HTMLImageElement>('.map-tile img')]
        const eager = imgs.filter((img) => img.getAttribute('fetchpriority') === 'high')
        await Promise.all(eager.map((img) => img.decode()))
        return performance.now()
      })
      const mapOpenMs = Math.round(decodedAt - t0)
      expect(mapOpenMs, '①の測りが正しい').toBeGreaterThan(0)
      await settle(page)
      await page.screenshot({ path: `test-results/perf/map-dpr${dpr}.png` })

      // ②ドラッグの間の rAF の間隔
      await page.evaluate(() => {
        const w = window as unknown as { __frames: number[]; __stop: boolean }
        w.__frames = []
        w.__stop = false
        let last = performance.now()
        const tick = (now: number) => {
          w.__frames.push(now - last)
          last = now
          if (!w.__stop) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      })
      const box = await page.locator('.map-screen').boundingBox()
      expect(box, '地図の画面の大きさ').not.toBeNull()
      const x = (box?.x ?? 0) + (box?.width ?? 375) / 2
      const midY = (box?.y ?? 0) + (box?.height ?? 667) / 2
      for (let round = 0; round < DRAG_ROUNDS; round++) {
        // 偶数回は指を下へ（地図の上の方を見る）、奇数回は上へ
        const dir = round % 2 === 0 ? 1 : -1
        await page.mouse.move(x, midY - (dir * DRAG_PX) / 2)
        await page.mouse.down()
        await page.mouse.move(x, midY + (dir * DRAG_PX) / 2, { steps: DRAG_STEPS })
        await page.mouse.up()
        await page.waitForTimeout(400)
      }
      const frames = await page.evaluate(() => {
        const w = window as unknown as { __frames: number[]; __stop: boolean }
        w.__stop = true
        return w.__frames.slice(1)
      })
      const longestFrameMs = Math.round(Math.max(0, ...frames))
      const jankFrames = frames.filter((f) => f > JANK_MS).length

      // どちらの地図の絵が読まれたか（DPR 3 は 1530px、DPR 2 は 960px のはず）
      const mapSrc = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLImageElement>('.map-tile img')].map((img) =>
          new URL(img.currentSrc || img.src).pathname.replace(/^.*\//, ''),
        ),
      )
      const all = await resources(page)

      const result = {
        dpr,
        cpuSlowdown: CPU_SLOWDOWN,
        startupColdMs,
        startupWarmMs,
        mapOpenMs,
        frames: frames.length,
        jankFrames,
        longestFrameMs,
        mapSrc,
        // ③圧縮前のバイト（最初の画面まで：JS・CSS・絵。地図の絵は地図を開いた後まで）
        firstJsBytes: sumBytes(firstResources, (n) => n.endsWith('.js')),
        firstCssBytes: sumBytes(firstResources, (n) => n.endsWith('.css')),
        firstImageBytes: sumBytes(firstResources, (n) => /\.(webp|png|jpe?g|svg)$/.test(n)),
        mapTileBytes: sumBytes(all, (n) => n.includes('world-map')),
      }
      mkdirSync('test-results/perf', { recursive: true })
      writeFileSync(`test-results/perf/perf-dpr${dpr}.json`, `${JSON.stringify(result, null, 2)}\n`)
      console.log(JSON.stringify(result))

      expect(mapOpenMs, '①地図を開く時間（ゆるい上限）').toBeLessThanOrEqual(MAP_OPEN_LIMIT_MS)
      expect(longestFrameMs, '②いちばん長いフレーム（ゆるい上限）').toBeLessThanOrEqual(
        LONGEST_FRAME_LIMIT_MS,
      )
      expect(errors, 'ページの例外').toEqual([])
    })
  })
}
