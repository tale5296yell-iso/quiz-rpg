// 先に保存しない絵を、裏で読む（M25 の D5 の背景。M28 の前の案B でモンスターの絵も。docs/plans/M28-precache.md の 4.3）。
// 1枚ずつ fetch して、Service Worker の runtimeCaching にしまわせる。どれを・どの順で読むかは
// src/ui/view/artLoadView.ts の artPrefetchUrls。絵を開く（decode する）わけではないので、端末のメモリは使わない。
// 行列は呼ぶたびに、処理中の1件を除いて まるごと作り直す（家族を切り替えても、前の人の分が先にならない）。
// 電波が無いときは読まずにやめ、次に呼ばれたとき（電波が戻ったとき・画面が変わったとき）に読み直す。

import { markArtLoaded } from './preload.ts'

/** 読み終わった URL */
let done = new Set<string>()
let controller: ServiceWorker | null = null
/** これから読む URL（順に1枚ずつ） */
let queue: string[] = []
/** 手が空くのを待たずに続けて読む URL（モンスターの絵。159枚を2秒ずつ待つと長すぎる） */
let quick: ReadonlySet<string> = new Set()
let running: string | null = null

/** 手が空くまで待つ上限（ミリ秒）。requestIdleCallback の無いブラウザ（Safari）は、この時間の後に読む */
const IDLE_TIMEOUT_MS = 2000

function whenIdle(url: string, run: () => void): void {
  if (quick.has(url)) {
    window.setTimeout(run, 0)
  } else if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: IDLE_TIMEOUT_MS })
  } else {
    window.setTimeout(run, IDLE_TIMEOUT_MS)
  }
}

function offline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

function pump(): void {
  if (running !== null) return
  const next = queue.shift()
  if (next === undefined) return
  running = next
  whenIdle(next, () => {
    if (offline()) {
      queue = []
      running = null
      return
    }
    const started = done
    fetch(next)
      .then(async (response) => {
        // 中身まで読み切る（Service Worker の無い初回も、ブラウザのキャッシュに残るように）
        await response.arrayBuffer()
        if (response.ok) {
          started.add(next)
          // 前に読めなかった絵なら、戦闘の外の絵は描き直して戻す
          markArtLoaded(next)
        }
      })
      .catch(() => undefined)
      .finally(() => {
        running = null
        pump()
      })
  })
}

/**
 * URL を、まだ読んでいない物だけ、この順に裏で読む。前に渡した行列は捨てて作り直す（処理中の1件は続ける）。
 * quickUrls は、手が空くのを待たずに読む URL
 */
export function prefetchArt(urls: readonly string[], quickUrls: ReadonlySet<string>): void {
  const active = navigator.serviceWorker?.controller ?? null
  const changed = active !== controller
  if (changed) {
    controller = active
    done = new Set()
  }
  if (offline()) return
  quick = quickUrls
  queue = [...new Set(urls)].filter((url) => !done.has(url) && (changed || url !== running))
  pump()
}
