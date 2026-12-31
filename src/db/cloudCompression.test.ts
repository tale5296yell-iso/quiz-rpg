import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fixtureContext } from '../../tests/fixtures/content.ts'
import { enter, veteran } from '../../tests/fixtures/play.ts'
import { cloudCreate, cloudRead, cloudWrite, newCloudCode } from './cloudApi.ts'
import {
  cloudStatus,
  deleteCloud,
  disconnectCloud,
  enableCloud,
  prepareCloudWrite,
  retryCloud,
  startCloud,
} from './cloudSync.ts'
import { exportSave } from './exportImport.ts'

vi.mock('./cloudCompression.ts', async (original) => {
  const real = await original<typeof import('./cloudCompression.ts')>()
  return { ...real, canCompressCloud: () => real.canCompressCloud(true) }
})

const ctx = fixtureContext('full')
const save = enter(veteran(), ctx)
const code = newCloudCode()
const limit = 512 * 1024 - 28
const meta = { exportedAt: 1798654321000, dateLabel: '' }
function sized(bytes: number) {
  const base = { ...save, profile: { ...save.profile, name: '' } }
  const text = JSON.stringify(JSON.parse(exportSave(base, meta).text))
  return {
    ...base,
    profile: { ...base.profile, name: 'a'.repeat(bytes - new TextEncoder().encode(text).length) },
  }
}
const large = sized(limit + 1)
let payload = ''
const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
  if (url.endsWith('read')) return Response.json({ revision: 2, payload })
  const body = JSON.parse(String(init.body))
  payload = body.payload
  return Response.json({ revision: (body.revision ?? 0) + 1 })
})
let finish: () => void
const storage = new Map<string, string>()
beforeEach(() => {
  payload = ''
  storage.clear()
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('document', new EventTarget())
  vi.stubGlobal('localStorage', {
    get length() {
      return storage.size
    },
    key: (i: number) => [...storage.keys()][i] ?? null,
    getItem: (k: string) => storage.get(k) ?? null,
    removeItem: (k: string) => storage.delete(k),
    setItem: (k: string, v: string) => storage.set(k, v),
  })
  finish = startCloud([save])
})
afterEach(() => {
  finish()
  fetchMock.mockReset()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it.each([limit - 1, limit, limit + 1, 3 * 1024 * 1024])(
  'JSON %i バイトの作成・更新で上限を守り、復元したバイト列が元と一致する',
  async (size) => {
    vi.spyOn(Date, 'now').mockReturnValue(meta.exportedAt)
    const active = sized(size)
    const expected = JSON.stringify(JSON.parse(exportSave(active, meta).text))
    expect(await cloudCreate(code, active)).toBe(1)
    expect(atob(payload).length).toBeLessThanOrEqual(limit + 28)
    if (size <= limit) expect(atob(payload).length).toBe(size + 28)
    const created = await cloudRead(code)
    expect(!!created.compressed).toBe(size > limit)
    expect(created.text === expected).toBe(true)
    expect(await cloudWrite(code, 1, active)).toBe(2)
    expect(atob(payload).length).toBeLessThanOrEqual(limit + 28)
    expect((await cloudRead(code)).text === expected).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(4)
  },
)

it('3 MiB超過・圧縮後も超過・圧縮しても元に戻せない場合は送信しない', async () => {
  await expect(cloudCreate(code, sized(3 * 1024 * 1024 + 1))).rejects.toMatchObject({ status: 413 })
  const random = Array.from({ length: 14 }, () =>
    btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(45000)))),
  ).join('')
  await expect(
    cloudWrite(code, 1, { ...save, profile: { ...save.profile, name: random } }),
  ).rejects.toMatchObject({ status: 413 })
  vi.stubGlobal(
    'CompressionStream',
    class extends TransformStream {
      constructor() {
        super({
          transform(_chunk, controller) {
            controller.enqueue(new Uint8Array([1, 2]))
          },
        })
      }
    },
  )
  await expect(cloudCreate(code, large)).rejects.toMatchObject({ status: 413 })
  expect(fetchMock).not.toHaveBeenCalled()
})

it.each(['CompressionStream', 'DecompressionStream'])(
  '%s未対応でも通常サイズを維持し、大きな記録は送らない',
  async (api) => {
    vi.stubGlobal(api, undefined)
    expect(await cloudCreate(code, save)).toBe(1)
    await expect(cloudWrite(code, 1, large)).rejects.toMatchObject({ status: 413 })
    expect(fetchMock).toHaveBeenCalledOnce()
  },
)

it('別タブや端末の連携変更が送信直前に分かったら作成・更新しない', async () => {
  const stale = vi.fn(() => false)
  await expect(cloudCreate(code, large, stale)).rejects.toThrow()
  await expect(cloudWrite(code, 3, large, stale)).rejects.toThrow()
  expect(stale).toHaveBeenCalledTimes(2)
  expect(fetchMock).not.toHaveBeenCalled()
})

it('非同期の初回作成中に解除しても送らず連携を復活させない', async () => {
  const creating = enableCloud(large, code)
  disconnectCloud(save.id)
  await expect(creating).rejects.toThrow()
  expect(cloudStatus(save.id)).toBe('off')
  expect(fetchMock).not.toHaveBeenCalled()
})

it('圧縮時に別タブの版が進んでいたら送信せず、古い版で上書きしない', async () => {
  await enableCloud(save, code)
  const original = CompressionStream
  vi.stubGlobal(
    'CompressionStream',
    class extends original {
      constructor() {
        super('gzip')
        storage.set(`shitteru-quest:cloud:v1:${save.id}`, 'other')
      }
    },
  )
  await retryCloud(large)
  expect(cloudStatus(save.id)).toBe('unavailable')
  expect(fetchMock).toHaveBeenCalledOnce()
})

it('超過停止後の自動再送はなく、一致する保存からの手動再送でのみ再開する', async () => {
  await enableCloud(save, code)
  const original = CompressionStream
  vi.stubGlobal('CompressionStream', undefined)
  await retryCloud(large)
  expect(cloudStatus(save.id)).toBe('oversize')
  vi.stubGlobal('CompressionStream', original)
  const next = { ...large, updatedAt: large.updatedAt + 1 }
  await prepareCloudWrite(next)()
  window.dispatchEvent(new Event('online'))
  await expect(retryCloud(large)).rejects.toThrow()
  expect(cloudStatus(save.id)).toBe('oversize')
  expect(fetchMock).toHaveBeenCalledOnce()
  await retryCloud(next)
  expect(cloudStatus(save.id)).toBe('saved')
  expect(fetchMock).toHaveBeenCalledTimes(2)
  expect((await cloudRead(code)).compressed).toBe(true)
})

it('更新競合ではクラウドの記録を上書きせず、同じ版で再送しない', async () => {
  await enableCloud(save, code)
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 409 }))
  await retryCloud(large)
  expect(cloudStatus(save.id)).toBe('conflict')
  await expect(retryCloud(large)).rejects.toThrow()
  window.dispatchEvent(new Event('online'))
  expect(fetchMock).toHaveBeenCalledTimes(2)
})

it('圧縮の途中で新しい記録が来たら、古い記録は送らず最後の一件だけにする', async () => {
  await enableCloud(save, code)
  const next = { ...large, updatedAt: large.updatedAt + 73 }
  const original = CompressionStream
  let update: Promise<unknown> | undefined
  vi.stubGlobal(
    'CompressionStream',
    class extends original {
      constructor() {
        super('gzip')
        update ??= prepareCloudWrite(next)()
      }
    },
  )
  await retryCloud(large)
  await update
  expect(fetchMock).toHaveBeenCalledOnce()
  expect(cloudStatus(save.id)).toBe('pending')
  window.dispatchEvent(new Event('online'))
  await vi.waitFor(() => expect(cloudStatus(save.id)).toBe('saved'), { timeout: 3000 })
  expect(fetchMock).toHaveBeenCalledTimes(2)
  expect(JSON.parse((await cloudRead(code)).text).save.updatedAt).toBe(next.updatedAt)
})

it('圧縮中に通信期限を過ぎたときは送信せず、以前のバックアップを維持する', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const original = CompressionStream
  vi.stubGlobal(
    'CompressionStream',
    class extends original {
      constructor() {
        super('gzip')
        vi.advanceTimersByTime(16000)
      }
    },
  )
  await expect(cloudWrite(code, 1, large)).rejects.toMatchObject({ status: 0 })
  expect(fetchMock).not.toHaveBeenCalled()
})

it.each([
  [503, 'oversize'],
  [404, 'missing'],
  [409, 'conflict'],
] as const)(
  '容量超過後の削除が %i で失敗しても再接続だけで書き込まない',
  async (status, expected) => {
    await enableCloud(save, code)
    const original = CompressionStream
    vi.stubGlobal('CompressionStream', undefined)
    await retryCloud(large)
    expect(cloudStatus(save.id)).toBe('oversize')
    vi.stubGlobal('CompressionStream', original)
    finish()
    finish = startCloud([large])
    await vi.waitFor(() => expect(cloudStatus(save.id)).toBe('oversize'))
    fetchMock.mockResolvedValueOnce(new Response(null, { status }))
    await expect(deleteCloud(save.id)).rejects.toThrow()
    window.dispatchEvent(new Event('online'))
    expect(cloudStatus(save.id)).toBe(expected)
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/cloud/create',
      '/api/cloud/delete',
    ])
  },
)
