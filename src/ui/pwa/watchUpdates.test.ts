import { afterEach, describe, expect, it, vi } from 'vitest'
import { watchUpdates } from './watchUpdates.ts'

function setup() {
  vi.useFakeTimers()
  const win = Object.assign(new EventTarget(), { setInterval, clearInterval })
  const doc = Object.assign(new EventTarget(), { hidden: false })
  const network = { onLine: true }
  vi.stubGlobal('window', win)
  vi.stubGlobal('document', doc)
  vi.stubGlobal('navigator', network)
  const registration = Object.assign(new EventTarget(), {
    active: new EventTarget() as EventTarget | null,
    waiting: null as EventTarget | null,
    installing: null as EventTarget | null,
    update: vi.fn(async () => {}),
  })
  const report = vi.fn()
  const resume = vi.fn()
  const start = () =>
    watchUpdates(registration as unknown as ServiceWorkerRegistration, report, resume)
  return { win, doc, network, registration, report, resume, start }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('アプリの新版を探す', () => {
  it('登録時・復帰時・表示中の定期確認。復帰直後の連続イベントや非表示中の確認を省く', async () => {
    const { win, doc, registration, report, resume, start } = setup()
    const watcher = start()
    await vi.advanceTimersByTimeAsync(0)
    expect(report).toHaveBeenLastCalledWith('current')
    expect(registration.update).toHaveBeenCalledTimes(1)
    doc.hidden = true
    doc.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(60000)
    expect(registration.update).toHaveBeenCalledTimes(1)
    doc.hidden = false
    doc.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(100)
    win.dispatchEvent(new Event('focus'))
    expect(resume).toHaveBeenCalledTimes(1)
    expect(registration.update).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(60000)
    expect(registration.update).toHaveBeenCalledTimes(3)
    watcher.stop()
    win.dispatchEvent(new Event('online'))
    doc.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(60000)
    expect(registration.update).toHaveBeenCalledTimes(3)
  })

  it('初回インストール中は更新を案内しない。別の画面で見つかった新版の待機も検知する', () => {
    const { registration, report, start } = setup()
    registration.active = null
    const first = new EventTarget()
    registration.installing = first
    const watcher = start()
    registration.installing = null
    registration.active = first
    first.dispatchEvent(new Event('statechange'))
    expect(report).not.toHaveBeenCalledWith('ready')
    const next = new EventTarget()
    registration.installing = next
    registration.dispatchEvent(new Event('updatefound'))
    expect(report).toHaveBeenLastCalledWith('preparing')
    registration.waiting = next
    registration.installing = null
    next.dispatchEvent(new Event('statechange'))
    expect(report).toHaveBeenLastCalledWith('ready')
    watcher.stop()
  })

  it('起動時から待機中ならオフラインでもすぐ知らせ、後でを選んでも復帰時に再表示できる', () => {
    const { registration, network, report, win, start, resume } = setup()
    network.onLine = false
    registration.waiting = new EventTarget()
    const watcher = start()
    expect(report).toHaveBeenLastCalledWith('ready')
    win.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
    expect(resume).toHaveBeenCalledTimes(1)
    expect(registration.update).not.toHaveBeenCalled()
    watcher.stop()
  })

  it('通信復帰時は即再試行し、失敗しても手動確認できる。重複要求は送らない', async () => {
    const { registration, network, report, win, start } = setup()
    network.onLine = false
    const watcher = start()
    expect(registration.update).not.toHaveBeenCalled()
    network.onLine = true
    registration.update.mockRejectedValueOnce(new Error('通信失敗'))
    win.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(0)
    expect(report).toHaveBeenLastCalledWith('failed')
    watcher.check()
    watcher.check()
    expect(registration.update).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(0)
    expect(report).toHaveBeenLastCalledWith('current')
    watcher.stop()
  })
})
