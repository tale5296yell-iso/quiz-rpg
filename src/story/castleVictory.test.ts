import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { waitForHand } from './castleVictory.ts'

const delayedImage = (ms: number) => ({
  decode: () => new Promise<void>((resolve) => setTimeout(resolve, ms)),
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false }))
  vi.stubGlobal('window', { setTimeout, clearTimeout })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('絵が描けるまでは広間を残し、読めたら一度だけ手元に移る', async () => {
  const show = vi.fn()
  waitForHand(delayedImage(1800), show)
  vi.advanceTimersByTime(1500)
  expect(show).not.toHaveBeenCalled()
  await vi.runAllTimersAsync()
  expect(show.mock.calls).toEqual([[true]])
})

it('通信が切れたり時間を超えたりしても広間で続き、遅れて読めた場合も絵が跳ばない', async () => {
  const timeout = vi.fn()
  const offline = vi.fn()
  waitForHand(delayedImage(4500), timeout)
  waitForHand({ decode: () => Promise.reject() }, offline)
  await vi.advanceTimersByTimeAsync(0)
  expect(offline.mock.calls).toEqual([[false]])
  await vi.advanceTimersByTimeAsync(3100)
  expect(timeout.mock.calls).toEqual([[false]])
  await vi.runAllTimersAsync()
  expect(timeout).toHaveBeenCalledOnce()
  expect(offline).toHaveBeenCalledOnce()
})

it('画面を離れた後は手元を開かない', async () => {
  const show = vi.fn()
  const stop = waitForHand({ decode: () => Promise.resolve() }, show)
  stop()
  await vi.runAllTimersAsync()
  expect(show).not.toHaveBeenCalled()
})
