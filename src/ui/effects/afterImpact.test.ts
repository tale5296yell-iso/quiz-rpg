import { afterEach, expect, it, vi } from 'vitest'
import { afterImpact } from './afterImpact.ts'

function setup() {
  vi.useFakeTimers()
  vi.stubGlobal('window', {
    setTimeout,
    clearTimeout,
    requestAnimationFrame: (draw: () => void) => setTimeout(draw, 16),
    cancelAnimationFrame: clearTimeout,
  })
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it.each([150, 300, 660])(
  '飛行中と着弾するコマではHPを変えず、その後に一度だけ反映する（%i ms）',
  (wait) => {
    setup()
    const update = vi.fn()
    afterImpact(wait, update)
    vi.advanceTimersByTime(wait + 16)
    expect(update).not.toHaveBeenCalled()
    vi.advanceTimersByTime(16)
    expect(update).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  },
)

it.each([100, 300, 316])('演出を飛ばしても前の攻撃のHP更新が残らない（%i ms）', (elapsed) => {
  setup()
  const update = vi.fn()
  const cancel = afterImpact(300, update)
  vi.advanceTimersByTime(elapsed)
  cancel()
  vi.runAllTimers()
  expect(update).not.toHaveBeenCalled()
})
