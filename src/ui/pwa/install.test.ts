import { afterEach, describe, expect, it, vi } from 'vitest'
import { findBareKanji, parseFurigana } from '../../data/furigana.ts'
import { say } from '../../text/entry.ts'
import { INSTALL } from '../../text/install.ts'
import { countLines, TEXT_LAYOUT } from '../../text/layout.ts'
import { installSteps } from '../view/installView.ts'
import { createInstall } from './install.ts'

function setup(standalone = false, ios = false) {
  vi.stubGlobal(
    'window',
    Object.assign(new EventTarget(), { matchMedia: () => ({ matches: standalone }) }),
  )
  vi.stubGlobal('navigator', { standalone: ios })
  const app = createInstall()
  app.start(window)
  return app
}
function offer(outcome: 'accepted' | 'dismissed') {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn(async () => {}),
    userChoice: Promise.resolve({ outcome }),
  })
  window.dispatchEvent(event)
  return event
}
afterEach(() => vi.unstubAllGlobals())

describe('ホーム画面に追加', () => {
  it('起動直後の通知を保ち、連打でも一度だけ尋ね、受諾したら隠す', async () => {
    const app = setup()
    const event = offer('accepted')
    expect(event.defaultPrevented).toBe(true)
    expect(app.status()).toBe('ready')
    const changed = vi.fn()
    app.subscribe(changed)
    await Promise.all([app.request(), app.request()])
    expect(event.prompt).toHaveBeenCalledTimes(1)
    expect(changed).toHaveBeenCalled()
    expect(app.status()).toBe('hidden')
  })
  it('取り消しと起動失敗は手順を案内、改めて通知が来れば再度尋ねられる', async () => {
    const app = setup()
    offer('dismissed')
    await app.request()
    expect(app.status()).toBe('manual')
    const failed = vi.fn()
    offer('accepted').prompt.mockRejectedValue(new Error())
    await app.request(failed)
    expect(failed).toHaveBeenCalledTimes(1)
    expect(app.status()).toBe('manual')
    offer('accepted')
    expect(app.status()).toBe('ready')
    window.dispatchEvent(new Event('appinstalled'))
    expect(app.status()).toBe('hidden')
  })
  it('アプリから開くと出さない', () => {
    expect(setup(true).status()).toBe('hidden')
    expect(setup(false, true).status()).toBe('hidden')
  })
  it('端末に合った案内を選び、iPhoneでは記録の復元まで説明する', () => {
    for (const ua of ['iPhone', 'iPad', 'Macintosh']) {
      expect(installSteps(ua, 5)).toContain(INSTALL.restore)
    }
    expect(installSteps('Android', 5)).toContain(INSTALL.chrome)
    expect(installSteps('Android', 5)).toContain(INSTALL.restore)
    expect(installSteps('Macintosh', 0)).toContain(INSTALL.desktop)
  })
  it('文言のふりがな・行数を守る', () => {
    for (const entry of Object.values(INSTALL)) {
      const text = say(entry)
      const parsed = parseFurigana(text)
      if (!parsed.ok) throw parsed.error
      expect(findBareKanji(parsed.segs)).toEqual([])
      const { perLine, maxLines } = TEXT_LAYOUT[entry.kind]
      expect(countLines(text, perLine, 'kanji'), text).toBeLessThanOrEqual(maxLines)
    }
  })
})
