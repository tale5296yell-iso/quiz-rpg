// 絵を先に読む（M8 の D7）。同じ URL は1回だけ読む。読めなかった URL を覚え、MonsterArt は絵文字で出す。
// M28 の前の案B（docs/plans/M28-precache.md の 4.4・4.5）：
// - 読めなかった URL の一覧は、ここだけが持つ（部品はそれぞれに持たない）。部品は subscribeArt で変わったことを知る
// - decode まで済んだ URL の集合（decodedArtUrls。戦闘の写しに使う）
// - 電波が戻ったら世代を進める（retryFailedArt）：失敗した URL を一覧から外し、決着していない古い試行も使い回さない。
//   古い世代の試行の結果は、後から届いても捨てる（新しい世代の結果を上書きしない）

/** URL ごとの、今の世代の試行 */
const loading = new Map<string, { readonly gen: number; readonly done: Promise<boolean> }>()
let failed: readonly string[] = []
const decoded = new Set<string>()
let generation = 0
const listeners = new Set<() => void>()

function notify(): void {
  for (const listener of listeners) listener()
}

/** 失敗の一覧が変わったら呼ばれる（useSyncExternalStore 用）。戻り値で外す */
export function subscribeArt(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** 読めなかった URL（MonsterArt が絵文字に戻すのに使う）。変わるまで同じ配列を返す */
export function failedArtUrls(): readonly string[] {
  return failed
}

/** decode まで済んだ URL（戦闘の写しを取るときの材料。変えないこと） */
export function decodedArtUrls(): ReadonlySet<string> {
  return decoded
}

/** 読めなかったことを記録する（img の onError から） */
export function markArtFailed(url: string): void {
  if (failed.includes(url)) return
  failed = [...failed, url]
  decoded.delete(url)
  notify()
}

/** 読めたことを記録する（裏の先読みで読めた URL を、失敗の一覧から外す） */
export function markArtLoaded(url: string): void {
  if (!failed.includes(url)) return
  failed = failed.filter((u) => u !== url)
  loading.delete(url)
  notify()
}

/**
 * 電波が戻ったとき：世代を進め、失敗した URL を一覧から外し、決着していない試行も含めて使い回しをやめる
 * （次に preloadImage を呼んだら読み直す）。decode できた集合はそのまま
 */
export function retryFailedArt(): void {
  generation += 1
  loading.clear()
  if (failed.length === 0) return
  failed = []
  notify()
}

/** 画像を先に読む。読めたら true（デコードまで済ませ、出すときに引っかからないようにする） */
export function preloadImage(url: string): Promise<boolean> {
  const known = loading.get(url)
  if (known !== undefined && known.gen === generation) return known.done
  const gen = generation
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  const done = image.decode().then(
    () => {
      // 古い世代の結果は捨てる（電波が戻った後の新しい試行の結果を上書きしない）
      if (gen !== generation) return true
      decoded.add(url)
      markArtLoaded(url)
      return true
    },
    () => {
      if (gen !== generation) return false
      markArtFailed(url)
      return false
    },
  )
  loading.set(url, { gen, done })
  return done
}

export function preloadImages(urls: readonly string[]): Promise<boolean[]> {
  return Promise.all(urls.map(preloadImage))
}
