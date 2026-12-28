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
function recordedBrowser(withScores = false) {
  vi.doMock('./bgm/render.ts', () => ({
    renderTrack: async () => (withScores ? new Float32Array(1) : null),
  }))
  const clock = { now: 0 }
  const page = { visibilityState: 'visible' }
  const start = vi.fn()
  const decode = vi.fn(async () => ({ duration: 30 }))
  const fetchAudio = vi.fn(async () => new Response(new ArrayBuffer(1)))
  const source = () => ({
    start,
    connect: vi.fn(),
    stop: vi.fn(),
    disconnect: vi.fn(),
    onended: () => {},
  })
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
    get currentTime() {
      return clock.now
    }
    createBuffer = () => ({ duration: 30, getChannelData: () => ({ set: vi.fn() }) })
    createGain = () => new Gain()
    createBufferSource = createBufferSource
    decodeAudioData = decode
    suspend = async () => {}
  }
  vi.stubGlobal('window', { AudioContext: Context })
  vi.stubGlobal('GainNode', Gain)
  vi.stubGlobal('document', page)
  vi.stubGlobal('fetch', fetchAudio)
  return { page, fetchAudio, start, decode, createBufferSource, ramp, clock }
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

  it('庭で小袋を見つけてから6秒かけて控えめに曲を戻し、他の場面に音量を残さない', async () => {
    const { ramp } = recordedBrowser()
    const player = await import('./player.ts')
    player.setBgmEnabled(true)
    player.setSceneBgm('bond', 'garden')
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('bond'))
    expect(ramp).toHaveBeenLastCalledWith(recordingGain('bond') * 0.38, 6)
    player.setSceneBgm(null)
    player.setSceneBgm('bond')
    expect(ramp).toHaveBeenLastCalledWith(recordingGain('bond'), 0.6 + 1.2)
  })

  it('帰り道は小さく入れ、呼び声を聴く間は止める。通常の雪山には持ち越さない', async () => {
    const { ramp } = recordedBrowser(true)
    const player = await import('./player.ts')
    player.setBgmEnabled(true)
    player.setSceneBgm('snow', 'soft')
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('snow'))
    expect(ramp).toHaveBeenLastCalledWith(0.43, 3.8)
    player.setSceneBgm(null)
    expect(player.currentBgmId()).toBeNull()
    player.setSceneBgm('snow')
    expect(ramp.mock.lastCall?.[0]).toBe(1)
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

  it('氷の城塞を頭から鳴らし、2周した後の戦闘からは補正後の位置に戻る', async () => {
    const { clock, start, decode, createBufferSource } = recordedBrowser()
    const getChannelData = vi.fn(() => new Float32Array(48000 * 36))
    const ice = { duration: 36, sampleRate: 48000, numberOfChannels: 1, getChannelData }
    decode.mockResolvedValueOnce(ice)
    const player = await import('./player.ts')
    player.setBgmEnabled(true)
    player.setBgm({ id: 'ice', delayMs: 0 })
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('ice'))
    expect(start).toHaveBeenLastCalledWith(0)
    const loopStart = 0.085
    const period = Math.round(33.48612 * 48000) / 48000
    const bounds = { loop: true, loopStart, loopEnd: loopStart + period }
    expect(createBufferSource.mock.results[0]?.value).toMatchObject(bounds)
    clock.now = 2 * period + 1
    player.setBgm({ id: 'battle', delayMs: 0 })
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('battle'))
    clock.now = 80
    player.setBgm({ id: 'ice', delayMs: 0 })
    expect(start).toHaveBeenLastCalledWith(80, expect.closeTo(1, 6))
    expect(createBufferSource.mock.results.at(-1)?.value).toMatchObject(bounds)
    expect(getChannelData).toHaveBeenCalledOnce()
  })

  it('道中だけを積算し、戦闘・無音を挟んで曲の終わりを越えたら折り返す', async () => {
    const { clock, start } = recordedBrowser()
    const player = await import('./player.ts')
    const walk = () => player.setBgm({ id: 'forest', delayMs: 0 })
    const battle = () => player.setBgm({ id: 'battle', delayMs: 0 })
    player.setBgmEnabled(true)
    walk()
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('forest'))
    clock.now = 3
    battle()
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('battle'))
    clock.now = 23
    walk()
    expect(start).toHaveBeenLastCalledWith(23, 3)
    clock.now = 26
    player.setBgm(null)
    clock.now = 27
    battle()
    expect(start).toHaveBeenLastCalledWith(27)
    clock.now = 43
    walk()
    expect(start).toHaveBeenLastCalledWith(43, 6)
    clock.now = 69
    battle()
    clock.now = 79
    walk()
    expect(start).toHaveBeenLastCalledWith(79, 2)
    clock.now = 81
    battle()
    player.setBgm({ id: 'map', delayMs: 0 })
    walk()
    expect(start).toHaveBeenLastCalledWith(81)
  })

  it.each(['別エリア', '音楽オフ', '非表示'])(
    '%s にすると途中の再生位置を忘れる',
    async (action) => {
      const { clock, start } = recordedBrowser()
      const player = await import('./player.ts')
      player.setBgmEnabled(true)
      player.setBgm({ id: 'forest', delayMs: 0 })
      await vi.waitFor(() => expect(player.currentBgmId()).toBe('forest'))
      clock.now = 5
      player.setBgm({ id: 'battle', delayMs: 0 })
      await vi.waitFor(() => expect(player.currentBgmId()).toBe('battle'))
      if (action === '別エリア') player.setBgm({ id: 'cave', delayMs: 0 })
      if (action === '音楽オフ') {
        player.setBgmEnabled(false)
        player.setBgmEnabled(true)
      }
      if (action === '非表示') {
        player.setPageHidden(true)
        player.setPageHidden(false)
      }
      clock.now = 13
      player.setBgm({ id: 'forest', delayMs: 0 })
      await vi.waitFor(() => expect(player.currentBgmId()).toBe('forest'))
      expect(start).toHaveBeenLastCalledWith(13)
    },
  )

  it('楽譜の道中曲もクリア曲の終了後に続きから鳴らす', async () => {
    const { clock, start, createBufferSource } = recordedBrowser(true)
    const player = await import('./player.ts')
    player.setBgmEnabled(true)
    player.setBgm({ id: 'ruins', delayMs: 0 })
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('ruins'))
    clock.now = 4
    player.setBgm({ id: 'battle', delayMs: 0 })
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('battle'))
    clock.now = 20
    player.setBgm({ id: 'stageClear', delayMs: 0, after: 'ruins' })
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('stageClear'))
    expect(start).toHaveBeenLastCalledWith(20)
    clock.now = 23
    createBufferSource.mock.results.at(-1)?.value.onended()
    expect(player.currentBgmId()).toBe('ruins')
    expect(start).toHaveBeenLastCalledWith(23, 4)
  })

  it('同じエリアの道中会話は続きを鳴らし、試聴の時間は含めない', async () => {
    const { clock, start } = recordedBrowser()
    const player = await import('./player.ts')
    player.setBgmEnabled(true)
    player.setBgm({ id: 'forest', delayMs: 0 })
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('forest'))
    clock.now = 3
    player.setBgm({ id: 'battle', delayMs: 0 })
    await vi.waitFor(() => expect(player.currentBgmId()).toBe('battle'))
    clock.now = 13
    player.setBgmOverride('forest')
    expect(start).toHaveBeenLastCalledWith(13)
    clock.now = 15
    player.setBgmOverride(undefined)
    player.setSceneBgm('forest')
    expect(start).toHaveBeenLastCalledWith(15, 3)
    clock.now = 19
    player.setSceneBgm(undefined)
    await Promise.resolve()
    expect(player.currentBgmId()).toBe('battle')
    clock.now = 23
    player.setBgm({ id: 'forest', delayMs: 0 })
    expect(start).toHaveBeenLastCalledWith(23, 7)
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
