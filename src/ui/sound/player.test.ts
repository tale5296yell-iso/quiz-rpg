import { afterEach, describe, expect, it, vi } from 'vitest'
import { recordingGain } from './bgm/level.ts'
import { BOSS_BGM_DELAY_MS } from './bgm/select.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.doUnmock('./bgm/render.ts')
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

// 音源そのものは作らず、読込完了と画面の切替順を変えて再生先を調べる。
function recordedBrowser() {
  vi.doMock('./bgm/render.ts', () => ({ renderTrack: async () => null }))
  const page = { visibilityState: 'visible' }
  const start = vi.fn()
  const decode = vi.fn(async () => ({ duration: 30 }))
  const fetchAudio = vi.fn(async () => new Response(new ArrayBuffer(1)))
  const source = () => ({ start, connect: vi.fn(), stop: vi.fn(), disconnect: vi.fn() })
  const createBufferSource = vi.fn(source)
  const ramp = vi.fn()
  class Gain {
    gain = {
      value: 1,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: ramp,
      cancelScheduledValues: vi.fn(),
    }
    connect = vi.fn()
  }
  class Context {
    state = 'running'
    currentTime = 0
    createGain = () => new Gain()
    createBufferSource = createBufferSource
    decodeAudioData = decode
    suspend = async () => {}
  }
  vi.stubGlobal('window', { AudioContext: Context })
  vi.stubGlobal('GainNode', Gain)
  vi.stubGlobal('document', page)
  vi.stubGlobal('fetch', fetchAudio)
  return { page, fetchAudio, start, decode, createBufferSource, ramp }
}

describe('録音した曲', () => {
  it('タイトルと序章の題で同じ録音を頭から鳴らし、選択画面では弾き直さない', async () => {
    const { start, fetchAudio, createBufferSource } = recordedBrowser()
    const player = await import('./player.ts')
    player.setBgmEnabled(true)
    player.setBgm({ id: 'title', delayMs: 0 })
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('title'))
    player.setBgm({ id: 'title', delayMs: 0 })
    expect(start).toHaveBeenCalledTimes(1)
    player.setSceneBgm(null)
    expect(player.currentBgmId()).toBeNull()
    player.setSceneBgm('title')
    expect(start).toHaveBeenCalledTimes(2)
    expect(fetchAudio).toHaveBeenCalledTimes(1)
    expect(fetchAudio).toHaveBeenCalledWith(expect.stringContaining('title.mp3'), expect.anything())
    expect(createBufferSource.mock.results[1]?.value).toMatchObject({
      loop: true,
      loopStart: 0,
      loopEnd: 30,
    })
  })

  it('地図曲を使う画面の間は同じ録音を止めずにくり返す', async () => {
    const { start, fetchAudio, createBufferSource } = recordedBrowser()
    const player = await import('./player.ts')
    const { bgmOf } = await import('./bgm/select.ts')
    player.setBgmEnabled(true)
    for (const screen of ['map', 'status', 'companions', 'zukan', 'afterClear', 'map'] as const) {
      player.setBgm(bgmOf(screen, null, null))
      await vi.waitFor(() => expect(player.currentBgmId()).toBe('map'))
    }
    expect(start).toHaveBeenCalledTimes(1)
    expect(fetchAudio).toHaveBeenCalledTimes(1)
    expect(fetchAudio).toHaveBeenCalledWith(expect.stringContaining('map.mp3'), expect.anything())
    expect(createBufferSource.mock.results[0]?.value).toMatchObject({
      loop: true,
      loopStart: 0,
      loopEnd: 30,
    })
  })

  it.each(['forest', 'cave', 'fruit', 'library', 'volcano', 'toyland'] as const)(
    '%s の一覧から道中まで録音を続ける',
    async (id) => {
      const { start, fetchAudio } = recordedBrowser()
      const player = await import('./player.ts')
      player.setBgmEnabled(true)
      player.setBgm({ id, delayMs: 0 })
      await vi.waitFor(() => expect(player.currentBgmId()).toBe(id))
      player.setBgm({ id, delayMs: 0 })
      expect(fetchAudio).toHaveBeenCalledWith(
        expect.stringContaining(`${id}.mp3`),
        expect.anything(),
      )
      expect(start).toHaveBeenCalledTimes(1)
    },
  )

  it('作成画面でタイトルが読み込み中でも、主題に続いて序章の家を先読みする', async () => {
    const { start, fetchAudio, decode, ramp } = recordedBrowser()
    const player = await import('./player.ts')
    player.prepareBgm('home')
    expect(fetchAudio).not.toHaveBeenCalled()
    player.setBgmEnabled(true)
    player.setBgm({ id: 'title', delayMs: 0 })
    player.prepareBgm('home')
    expect(fetchAudio).toHaveBeenCalledOnce()
    await vi.waitFor(() => expect(decode).toHaveBeenCalledTimes(2))
    expect(fetchAudio).toHaveBeenLastCalledWith(
      expect.stringContaining('home.mp3'),
      expect.anything(),
    )
    expect(player.currentBgmId()).toBe('title')
    player.setBgm({ id: 'title', delayMs: 0 })
    expect(start).toHaveBeenCalledOnce()
    player.setSceneBgm('home')
    expect(player.currentBgmId()).toBe('home')
    expect(start).toHaveBeenLastCalledWith(0.6)
    expect(ramp).toHaveBeenLastCalledWith(recordingGain('home'), 2)
    player.setSceneBgm('title')
    expect(player.currentBgmId()).toBe('title')
    expect(fetchAudio).toHaveBeenCalledTimes(2)
  })

  it('回想を先読み中に画面を隠しても、復帰後の会話と手紙の後に続く家の録音を残す', async () => {
    const { page, fetchAudio, decode } = recordedBrowser()
    const player = await import('./player.ts')
    player.setBgmEnabled(true)
    player.setSceneBgm('bond')
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('bond'))
    player.prepareBgm('home')
    page.visibilityState = 'hidden'
    player.setPageHidden(true)
    page.visibilityState = 'visible'
    player.setPageHidden(false)
    expect(player.currentBgmId()).toBe('bond')
    await vi.waitFor(() => expect(decode).toHaveBeenCalledTimes(2))
    player.setSceneBgm(null)
    player.setSceneBgm('bond')
    expect(player.currentBgmId()).toBe('bond')
    player.setSceneBgm('home')
    expect(player.currentBgmId()).toBe('home')
    expect(fetchAudio).toHaveBeenCalledTimes(2)
  })

  it('勝利後の会話は読み込み中に消え始めた前曲を待ち、手紙を閉じて録音を再開する', async () => {
    const { start, fetchAudio, ramp } = recordedBrowser()
    const player = await import('./player.ts')
    player.setBgmEnabled(true)
    player.setSceneBgm('boss')
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('boss'))
    player.setSceneBgm('bond')
    expect(player.currentBgmId()).toBeNull()
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('bond'))
    expect(fetchAudio).toHaveBeenLastCalledWith(
      expect.stringContaining('bond.mp3'),
      expect.anything(),
    )
    expect(start).toHaveBeenLastCalledWith(0.6)
    expect(ramp).toHaveBeenLastCalledWith(recordingGain('bond'), 0.6 + 1.2)
    player.setSceneBgm(null)
    expect(player.currentBgmId()).toBeNull()
    player.setSceneBgm('bond')
    expect(player.currentBgmId()).toBe('bond')
    expect(fetchAudio).toHaveBeenCalledTimes(2)
  })

  it('道中と通常戦は往復しても読み直さず、ぬし戦に替わると通常戦の録音だけを手放す', async () => {
    const { fetchAudio, decode, createBufferSource, start, ramp } = recordedBrowser()
    const player = await import('./player.ts')
    player.setBgmEnabled(true)
    player.setBgm({ id: 'toyland', delayMs: 0 })
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('toyland'))
    expect(ramp).toHaveBeenLastCalledWith(recordingGain('toyland'), 0.3)
    expect(fetchAudio).toHaveBeenCalledOnce()
    player.setBgm({ id: 'battle', delayMs: 0 })
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('battle'))
    expect(ramp).toHaveBeenLastCalledWith(1, 0.04)
    expect(createBufferSource.mock.results[1]?.value).toMatchObject({
      loop: true,
      loopStart: 0,
      loopEnd: 30,
    })
    for (const id of ['toyland', 'battle', 'toyland'] as const) {
      player.setBgm({ id, delayMs: 0 })
      expect(player.currentBgmId()).toBe(id)
    }
    expect(decode).toHaveBeenCalledTimes(2)
    player.setBgm({ id: 'boss', delayMs: BOSS_BGM_DELAY_MS })
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('boss'))
    expect(ramp).toHaveBeenLastCalledWith(recordingGain('boss'), BOSS_BGM_DELAY_MS / 1000 + 0.04)
    expect(start).toHaveBeenLastCalledWith(BOSS_BGM_DELAY_MS / 1000)
    expect(createBufferSource.mock.results.at(-1)?.value).toMatchObject({
      loop: true,
      loopStart: 0,
      loopEnd: 30,
    })
    player.setBgm({ id: 'toyland', delayMs: 0 })
    expect(player.currentBgmId()).toBe('toyland')
    player.setBgm({ id: 'battle', delayMs: 0 })
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('battle'))
    expect(fetchAudio).toHaveBeenCalledTimes(4)
    for (const [i, id] of ['toyland', 'battle', 'boss', 'battle'].entries()) {
      expect(fetchAudio).toHaveBeenNthCalledWith(
        i + 1,
        expect.stringContaining(`${id}.mp3`),
        expect.anything(),
      )
    }
  })

  it('ぬしとの会話で準備した戦闘曲は、指定されるまで鳴らさない', async () => {
    const { fetchAudio, decode, start } = recordedBrowser()
    const player = await import('./player.ts')
    player.setBgmEnabled(true)
    player.setSceneBgm('meet')
    player.prepareBgm('boss')
    await vi.waitFor(() => expect(decode).toHaveBeenCalledOnce())
    expect(start).not.toHaveBeenCalled()
    player.setSceneBgm('boss')
    expect(player.currentBgmId()).toBe('boss')
    expect(fetchAudio).toHaveBeenCalledOnce()
  })

  it('オンのときだけ選んだ1曲を読み、復帰後も同じ音をくり返す', async () => {
    const { page, fetchAudio, start, createBufferSource } = recordedBrowser()
    const player = await import('./player.ts')
    player.setBgm({ id: 'skytemple', delayMs: 0 })
    expect(fetchAudio).not.toHaveBeenCalled()
    player.setBgmEnabled(true)
    player.setBgm({ id: 'skytemple', delayMs: 0 })
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('skytemple'))
    expect(createBufferSource.mock.results[0]?.value).toMatchObject({
      loop: true,
      loopStart: 0,
      loopEnd: 30,
    })
    page.visibilityState = 'hidden'
    player.setPageHidden(true)
    expect(player.currentBgmId()).toBeNull()
    page.visibilityState = 'visible'
    player.setPageHidden(false)
    expect(player.currentBgmId()).toBe('skytemple')
    expect(start).toHaveBeenCalledTimes(2)
    expect(fetchAudio).toHaveBeenCalledTimes(1)
    expect(fetchAudio).toHaveBeenCalledWith(
      expect.stringContaining('skytemple.mp3'),
      expect.anything(),
    )
  })

  it('遅れた前のエリアの曲を再生せず、今の曲のキャッシュも消さない', async () => {
    const { decode, start, fetchAudio } = recordedBrowser()
    const player = await import('./player.ts')
    let finish: () => void = () => {}
    decode.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = () => resolve({ duration: 25 })
        }),
    )
    player.setBgmEnabled(true)
    player.setBgmOverride('ice')
    await vi.waitFor(() => expect(decode).toHaveBeenCalledOnce())
    player.setBgmOverride('castle')
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('castle'))
    finish()
    await Promise.resolve()
    expect(start).toHaveBeenCalledOnce()
    player.setBgmOverride(null)
    player.setBgmOverride('castle')
    expect(player.currentBgmId()).toBe('castle')
    expect(fetchAudio).toHaveBeenCalledTimes(2)
  })

  it('取得中にオフなら鳴らさず、通信が戻ると同じエリアの曲を選び直せる', async () => {
    const { start, fetchAudio } = recordedBrowser()
    const player = await import('./player.ts')
    player.setBgmEnabled(true)
    player.setSceneBgm('darkforest')
    player.setBgmEnabled(false)
    fetchAudio.mockResolvedValueOnce(new Response(null, { status: 503 }))
    player.setBgmEnabled(true)
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(start).not.toHaveBeenCalled()
    player.setSceneBgm(null)
    player.setSceneBgm('darkforest')
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('darkforest'))
    expect(start).toHaveBeenCalledOnce()
    expect(fetchAudio).toHaveBeenCalledTimes(3)
  })
})
