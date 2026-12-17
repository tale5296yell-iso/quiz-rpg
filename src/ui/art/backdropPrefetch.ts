// エリアの背景を、手が空いたときに裏で読む（M25 の D5。M24 の Q6）。
// 森より後のエリアの背景は Service Worker が先に保存しないので、地図で行けるようになったとき・アプリを開いたときに、
// 1枚ずつ fetch して、Service Worker の runtimeCaching（area-backdrops）にしまわせる。どれを読むかは
// src/ui/view/artView.ts の prefetchBackdropUrls。絵を開く（decode する）わけではないので、端末のメモリは使わない。
// 電波が無いときは読まずにやめ、次に呼ばれたとき（電波が戻ったとき・画面が変わったとき）に読み直す。

/** 読み終わった URL */
const done = new Set<string>()
/** これから読む URL（順に1枚ずつ） */
let queue: string[] = []
let running = false

/** 手が空くまで待つ上限（ミリ秒）。requestIdleCallback の無いブラウザ（Safari）は、この時間の後に読む */
const IDLE_TIMEOUT_MS = 2000

function whenIdle(run: () => void): void {
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: IDLE_TIMEOUT_MS })
  } else {
    window.setTimeout(run, IDLE_TIMEOUT_MS)
  }
}

function offline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

function pump(): void {
  if (running) return
  const next = queue.shift()
  if (next === undefined) return
  running = true
  whenIdle(() => {
    if (offline()) {
      queue = []
      running = false
      return
    }
    fetch(next)
      .then(async (response) => {
        // 中身まで読み切る（Service Worker の無い初回も、ブラウザのキャッシュに残るように）
        await response.arrayBuffer()
        if (response.ok) done.add(next)
      })
      .catch(() => undefined)
      .finally(() => {
        running = false
        pump()
      })
  })
}

/** URL を、まだ読んでいない物だけ、順に裏で読む */
export function prefetchBackdrops(urls: readonly string[]): void {
  if (offline()) return
  for (const url of urls) {
    if (!done.has(url) && !queue.includes(url)) queue.push(url)
  }
  pump()
}
