import { afterEach, expect, it, vi } from 'vitest'
import { afterVisible } from './visibleTimer.ts'

function setup(hidden = false) {
  vi.useFakeTimers()
  const doc = Object.assign(new EventTarget(), { hidden })
  vi.stubGlobal('document', doc)
  vi.stubGlobal('window', { setTimeout, clearTimeout })
  return (hidden: boolean) => {
    doc.hidden = hidden
    doc.dispatchEvent(new Event('visibilitychange'))
  }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('非表示中はうなりや勝負の時間を使わず、残った時間の後に一度だけ進む', () => {
  const hide = setup()
  const growl = vi.fn()
  const battle = vi.fn()
  afterVisible(250, growl)
  afterVisible(1500, battle)
  vi.advanceTimersByTime(100)
  hide(true)
  vi.advanceTimersByTime(2000)
  expect(growl).not.toHaveBeenCalled()
  expect(battle).not.toHaveBeenCalled()
  hide(false)
  vi.advanceTimersByTime(149)
  expect(growl).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(growl).toHaveBeenCalledOnce()
  hide(true)
  vi.advanceTimersByTime(5000)
  hide(false)
  vi.advanceTimersByTime(1249)
  expect(battle).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(battle).toHaveBeenCalledOnce()
  expect(growl).toHaveBeenCalledOnce()
})

it('非表示で始まったときは復帰後に待ち始め、場面を閉じた後は再開しない', () => {
  const hide = setup(true)
  const play = vi.fn()
  const cancel = afterVisible(830, play)
  vi.advanceTimersByTime(5000)
  hide(false)
  vi.advanceTimersByTime(800)
  expect(play).not.toHaveBeenCalled()
  hide(true)
  cancel()
  hide(false)
  vi.advanceTimersByTime(5000)
  expect(play).not.toHaveBeenCalled()
})

it('ログを開くときに、裏にいた時間を除いた残り時間を返す', () => {
  const hide = setup()
  const advance = vi.fn()
  const paused = vi.fn()
  const stop = afterVisible(8200, advance, paused)
  vi.advanceTimersByTime(1200)
  hide(true)
  vi.advanceTimersByTime(5000)
  hide(false)
  vi.advanceTimersByTime(2000)
  stop()
  expect(paused).toHaveBeenCalledWith(5000)
  vi.advanceTimersByTime(8000)
  expect(advance).not.toHaveBeenCalled()
})
