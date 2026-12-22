import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

function browser() {
  const page = { visibilityState: 'visible' }
  const resume = vi.fn(async () => {})
  const created = vi.fn()
  class Context {
    state = 'suspended'
    resume = resume
    constructor() {
      created()
    }
    createGain() {
      return { connect: vi.fn(), gain: { value: 0 } }
    }
  }
  vi.stubGlobal('window', { AudioContext: Context })
  vi.stubGlobal('document', page)
  return { page, created, resume }
}

describe('音楽の開始', () => {
  it('音楽がオンならタップ前に試し、拒否されたら同じ再生先を操作時に再開する', async () => {
    const { created, resume } = browser()
    resume.mockRejectedValueOnce(new Error('自動再生の制限'))
    const player = await import('./player.ts')
    player.setBgmEnabled(true)
    expect(resume).toHaveBeenCalledTimes(1)
    player.unlockAudio()
    expect(resume).toHaveBeenCalledTimes(2)
    expect(created).toHaveBeenCalledTimes(1)
  })

  it('音楽がオフなら起動時には作らず、両方オフから音楽をオンにすると再生を試す', async () => {
    const { created, resume } = browser()
    const player = await import('./player.ts')
    player.setSoundEnabled(false)
    player.setBgmEnabled(false)
    player.unlockAudio()
    expect(created).not.toHaveBeenCalled()
    player.setBgmEnabled(true)
    expect(resume).toHaveBeenCalledTimes(1)
  })

  it('非表示で起動したときは表示復帰まで待つ', async () => {
    const { page, created, resume } = browser()
    const player = await import('./player.ts')
    page.visibilityState = 'hidden'
    player.setBgmEnabled(true)
    expect(created).not.toHaveBeenCalled()
    page.visibilityState = 'visible'
    player.setPageHidden(false)
    expect(resume).toHaveBeenCalledTimes(1)
  })

  it('音の準備で例外が起きてもゲームを止めず、次の操作で作り直す', async () => {
    const { created, resume } = browser()
    created.mockImplementationOnce(() => {
      throw new Error('音を使用できない')
    })
    const player = await import('./player.ts')
    player.setBgmEnabled(true)
    player.unlockAudio()
    expect(created).toHaveBeenCalledTimes(2)
    expect(resume).toHaveBeenCalledTimes(1)
  })
})
