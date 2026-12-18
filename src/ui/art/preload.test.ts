import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// decode の結果を、試験の側から決める Image
type Pending = { readonly src: string; resolve: () => void; reject: () => void }
let pending: Pending[] = []

class FakeImage {
  decoding = ''
  src = ''
  decode(): Promise<void> {
    return new Promise((resolve, reject) => {
      pending.push({ src: this.src, resolve, reject })
    })
  }
}

async function load() {
  vi.resetModules()
  return await import('./preload.ts')
}

const flush = () => new Promise((r) => setTimeout(r, 0))

beforeEach(() => {
  pending = []
  vi.stubGlobal('Image', FakeImage)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('preload.ts（案B の 4.5）', () => {
  it('読めたら decode した集合に入り、失敗したら失敗の一覧に入って知らせる', async () => {
    const p = await load()
    const seen: number[] = []
    p.subscribeArt(() => seen.push(p.failedArtUrls().length))
    void p.preloadImages(['/a.webp', '/b.webp'])
    pending[0]?.resolve()
    pending[1]?.reject()
    await flush()
    expect(p.decodedArtUrls().has('/a.webp')).toBe(true)
    expect(p.failedArtUrls()).toEqual(['/b.webp'])
    expect(seen).toEqual([1])
  })

  it('決着前に電波が戻ると読み直し、古い試行の失敗は新しい成功を上書きしない', async () => {
    const p = await load()
    void p.preloadImage('/a.webp')
    const old = pending[0]
    p.retryFailedArt()
    // 同じ URL をもう一度：古い試行を使い回さず、新しく読む
    void p.preloadImage('/a.webp')
    expect(pending).toHaveLength(2)
    pending[1]?.resolve()
    await flush()
    old?.reject()
    await flush()
    expect(p.failedArtUrls()).toEqual([])
    expect(p.decodedArtUrls().has('/a.webp')).toBe(true)
  })

  it('電波が戻ると失敗の一覧を空にして知らせ、次は読み直す', async () => {
    const p = await load()
    void p.preloadImage('/a.webp')
    pending[0]?.reject()
    await flush()
    expect(p.failedArtUrls()).toEqual(['/a.webp'])
    // 失敗の結果は同じ世代では使い回す
    void p.preloadImage('/a.webp')
    expect(pending).toHaveLength(1)
    let told = 0
    p.subscribeArt(() => {
      told += 1
    })
    p.retryFailedArt()
    expect(told).toBe(1)
    expect(p.failedArtUrls()).toEqual([])
    void p.preloadImage('/a.webp')
    expect(pending).toHaveLength(2)
  })

  it('markArtLoaded で失敗の一覧から外れる・失敗の一覧は変わるまで同じ配列', async () => {
    const p = await load()
    p.markArtFailed('/a.webp')
    const before = p.failedArtUrls()
    p.markArtFailed('/a.webp')
    expect(p.failedArtUrls()).toBe(before)
    p.markArtLoaded('/a.webp')
    expect(p.failedArtUrls()).toEqual([])
  })
})
