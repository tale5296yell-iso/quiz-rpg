import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { veteran } from '../../tests/fixtures/play.ts'
import { CloudError, cloudCreate, cloudDelete, cloudWrite, newCloudCode } from './cloudApi.ts'
import {
  cloudCode,
  cloudStatus,
  deleteCloud,
  disconnectCloud,
  enableCloud,
  prepareCloudWrite,
  retryCloud,
  stageCloudRestore,
  stageFileImport,
  stageLocalRestore,
  startCloud,
} from './cloudSync.ts'

vi.mock('./cloudApi.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./cloudApi.ts')>()),
  cloudCreate: vi.fn(),
  cloudWrite: vi.fn(),
  cloudDelete: vi.fn(),
}))
const save = veteran(10)
const newer = { ...save, updatedAt: save.updatedAt + 1 }
const code = newCloudCode()
const id = save.id
let finish: () => void
let data: Map<string, string>
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('document', new EventTarget())
  data = new Map()
  vi.stubGlobal('localStorage', {
    get length() {
      return data.size
    },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  })
  finish = startCloud([save])
  vi.mocked(cloudCreate).mockResolvedValue(1)
  vi.mocked(cloudWrite).mockResolvedValue(2)
})
afterEach(() => {
  finish()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})
it('明示的に登録するまで端末の記録を送らず、登録後は最後の変更をまとめて送る', async () => {
  await prepareCloudWrite(save)()
  expect(cloudCreate).not.toHaveBeenCalled()
  await enableCloud(save, code)
  expect(cloudStatus(id)).toBe('saved')
  await prepareCloudWrite(newer)()
  const third = { ...newer, updatedAt: 30 }
  await prepareCloudWrite(third)()
  expect(cloudStatus(id)).toBe('pending')
  await vi.advanceTimersByTimeAsync(1600)
  expect(cloudWrite).toHaveBeenCalledExactlyOnceWith(code, 1, third, expect.any(Function))
  expect(cloudStatus(id)).toBe('saved')
  await deleteCloud(id)
  expect(cloudDelete).toHaveBeenCalledWith(code, 2)
  expect(cloudCode(id)).toBeNull()
})
it('復元の取消と上書き確認では連携を変えず、確定後は端末書込成功を待つ', async () => {
  await enableCloud(save, code)
  const second = newCloudCode()
  stageCloudRestore(newer, second, 4)
  expect(cloudCode(id)).toBe(code)
  const done = prepareCloudWrite(newer)
  expect(cloudCode(id)).toBeNull()
  await done()
  expect(cloudCode(id)).toBe(second)
  expect(cloudWrite).not.toHaveBeenCalled()
  stageFileImport(save)
  prepareCloudWrite(save)
  expect(cloudCode(id)).toBeNull()
  expect(data.size).toBe(0)
})
it('競合したら再送や削除をせず、端末解除時もクラウドを消さない', async () => {
  await enableCloud(save, code)
  vi.mocked(cloudWrite).mockRejectedValueOnce(new CloudError(409))
  await retryCloud(newer)
  expect(cloudStatus(id)).toBe('conflict')
  await prepareCloudWrite(save)()
  window.dispatchEvent(new Event('online'))
  await vi.advanceTimersByTimeAsync(2500)
  expect(cloudWrite).toHaveBeenCalledTimes(1)
  await expect(deleteCloud(id)).rejects.toThrow()
  disconnectCloud(id)
  expect(cloudDelete).not.toHaveBeenCalled()
})
it('別タブが連携を解除した後に通信が完了しても復活させない', async () => {
  await enableCloud(save, code)
  vi.mocked(cloudWrite).mockImplementationOnce(async () => {
    data.clear()
    return 2
  })
  await retryCloud(newer)
  expect(cloudStatus(id)).toBe('unavailable')
  expect(data.size).toBe(0)
})
it('通信失敗はオンライン復帰で再試行。クラウドに無ければ再作成しない', async () => {
  await enableCloud(save, code)
  vi.mocked(cloudWrite)
    .mockRejectedValueOnce(new CloudError())
    .mockRejectedValueOnce(new CloudError(404))
  await retryCloud(newer)
  expect(cloudStatus(id)).toBe('failed')
  window.dispatchEvent(new Event('online'))
  await vi.advanceTimersByTimeAsync(10)
  expect(cloudStatus(id)).toBe('missing')
  expect(cloudCreate).toHaveBeenCalledOnce()
})
it('起動時に送信待ちと記録が一致したときだけ再送', async () => {
  vi.useRealTimers()
  await enableCloud(save, code)
  await prepareCloudWrite(newer)()
  finish()
  finish = startCloud([save])
  await vi.waitFor(() => expect(cloudStatus(id)).toBe('conflict'))
  expect(cloudWrite).not.toHaveBeenCalled()
  finish()
  finish = startCloud([newer])
  await vi.waitFor(() => expect(cloudStatus(id)).toBe('saved'), { timeout: 4000 })
  expect(cloudWrite).toHaveBeenCalledExactlyOnceWith(code, 1, newer, expect.any(Function))
})
it('別タブで新しく連携した人を取り込む前に止め、端末の連携を消さない', () => {
  const imported = { ...save, id: 'another' }
  data.set('shitteru-quest:cloud:v1:another', 'new-link')
  stageFileImport(imported)
  expect(() => prepareCloudWrite(imported)).toThrow()
  expect(data.size).toBe(1)
})
it('連携情報の保存先が使えなくても新しい人のファイル移行は妨げない', async () => {
  vi.stubGlobal('localStorage', {
    getItem: () => {
      throw Error()
    },
  })
  const imported = { ...save, id: 'new' }
  stageFileImport(imported)
  await prepareCloudWrite(imported)()
  expect(cloudCode(imported.id)).toBeNull()
})
it('読めない記録に残る連携は送信せず、確認済みの復元でだけ置き換える', async () => {
  await enableCloud(save, code)
  finish()
  finish = startCloud([], [id])
  const replacement = newCloudCode()
  stageCloudRestore(newer, replacement, 2)
  expect(data.size).toBe(1)
  const commit = prepareCloudWrite(newer)
  expect(data.size).toBe(0)
  await commit()
  expect(cloudCode(id)).toBe(replacement)
  expect(cloudWrite).not.toHaveBeenCalled()
})
it('復元した端末で連携情報を保存できないときは端末のみの成功として返す', async () => {
  stageCloudRestore(save, code, 1)
  const commit = prepareCloudWrite(save)
  vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
    throw new Error('容量不足')
  })
  expect(await commit()).toBe('localOnly')
  expect(cloudStatus(id)).toBe('unavailable')
})

it('端末の記録だけ消えて連携が残った場合にもコードから復元できる', async () => {
  await enableCloud(save, code)
  finish()
  finish = startCloud([])
  stageCloudRestore(newer, code, 2)
  await prepareCloudWrite(newer)()
  expect(cloudStatus(id)).toBe('saved')
  expect(cloudCode(id)).toBe(code)
  expect(cloudWrite).not.toHaveBeenCalled()
})

it('既存の人でも連携情報が読めないときはファイルを端末だけに復元し、旧連携に送らない', async () => {
  vi.useRealTimers()
  await enableCloud(save, code)
  finish()
  const read = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
    throw new Error('読み取り不可')
  })
  finish = startCloud([save])
  expect(cloudStatus(id)).toBe('unavailable')
  stageFileImport(newer)
  await prepareCloudWrite(newer)()
  expect(cloudCode(id)).toBeNull()
  read.mockRestore()
  finish()
  finish = startCloud([newer])
  await vi.waitFor(() => expect(cloudStatus(id)).toBe('conflict'))
  expect(cloudWrite).not.toHaveBeenCalled()
})

it('既存の人のファイル復元時も他タブの新しい連携は上書きしない', () => {
  const key = `shitteru-quest:cloud:v1:${id}`
  data.set(key, 'another-tab')
  stageFileImport(newer)
  expect(() => prepareCloudWrite(newer)).toThrow()
  expect(data.get(key)).toBe('another-tab')
})

it.each(['new', id])('連携を読めないときもコードから端末だけに復元できる（%s）', async (player) => {
  finish()
  const read = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
    throw new Error('読み取り不可')
  })
  finish = startCloud([save])
  const restored = { ...newer, id: player }
  stageCloudRestore(restored, code, 1)
  const commit = prepareCloudWrite(restored)
  read.mockRestore()
  expect(await commit()).toBe('localOnly')
  expect(cloudCode(player)).toBeNull()
  expect(cloudStatus(player)).toBe('unavailable')
  expect(cloudWrite).not.toHaveBeenCalled()
  expect(data.size).toBe(0)
})

it('コード復元でも別タブで始めた連携を消さない', () => {
  const key = `shitteru-quest:cloud:v1:${id}`
  data.set(key, 'another-tab')
  stageCloudRestore(newer, code, 1)
  expect(() => prepareCloudWrite(newer)).toThrow()
  expect(data.get(key)).toBe('another-tab')
})

it('端末限定復元は連携が読めなければ中止し、同じ記録を再度復元しても旧連携が復活しない', async () => {
  await enableCloud(save, code)
  const copy = { ...save }
  stageLocalRestore(copy)
  vi.spyOn(localStorage, 'getItem').mockImplementationOnce(() => {
    throw new Error('一時的な読み取り失敗')
  })
  expect(() => prepareCloudWrite(copy)).toThrow(CloudError)
  expect(cloudCode(id)).toBe(code)
  expect(data.size).toBe(1)
  stageLocalRestore(copy)
  await prepareCloudWrite(copy)()
  expect(data.size).toBe(0)
  finish()
  finish = startCloud([copy])
  expect(cloudStatus(id)).toBe('off')
  expect(cloudCode(id)).toBeNull()
  expect(cloudWrite).not.toHaveBeenCalled()
})
