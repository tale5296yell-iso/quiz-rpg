// 絵を先に読む（M8 の D7）。同じ URL は1回だけ読む。読めなかった URL を覚え、MonsterArt は絵文字で出す。

const loading = new Map<string, Promise<boolean>>()
const failed: string[] = []

/** 読めなかった URL（MonsterArt が絵文字に戻すのに使う） */
export function failedArtUrls(): readonly string[] {
  return failed
}

/** 読めなかったことを記録する（img の onError から） */
export function markArtFailed(url: string): void {
  if (!failed.includes(url)) failed.push(url)
}

/** 画像を先に読む。読めたら true（デコードまで済ませ、出すときに引っかからないようにする） */
export function preloadImage(url: string): Promise<boolean> {
  const known = loading.get(url)
  if (known !== undefined) return known
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  const done = image.decode().then(
    () => true,
    () => {
      markArtFailed(url)
      return false
    },
  )
  loading.set(url, done)
  return done
}

export function preloadImages(urls: readonly string[]): Promise<boolean[]> {
  return Promise.all(urls.map(preloadImage))
}
