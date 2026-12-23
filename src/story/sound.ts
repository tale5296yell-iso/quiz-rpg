// 物語の場面の音を鳴らす（M22）。背景の音は1つだけで、替わるときは重ねて入れかえる。
// 効果音の設定に従う（音がオフ・まだ鳴らせないなら何もしない）。波形は ambience.ts が作る。

import type { StoryCue, StorySound } from '../text/story.ts'
import { sfxAudio } from '../ui/sound/player.ts'
import { STORY_SOUND_RATE, storyWave } from './ambience.ts'

/** 音の大きさ（いちばん大きい所。曲より小さく、聞こえるか聞こえないか。いそが聞いて決める） */
const VOLUME: Readonly<Record<StorySound | StoryCue, number>> = {
  waves: 0.13,
  wind: 0.1,
  birds: 0.05,
  fireworks: 0.13,
  laugh: 0.075,
  fire: 0.06,
  paper: 0.12,
  snap: 0.16,
  splash: 0.1,
  glint: 0.06,
}
const FADE_IN = 1.6
const FADE_OUT = 1.1

const buffers = new Map<StorySound | StoryCue, AudioBuffer>()
let current: {
  readonly id: StorySound
  readonly source: AudioBufferSourceNode
  readonly gain: GainNode
} | null = null

function bufferOf(ctx: AudioContext, id: StorySound | StoryCue): AudioBuffer {
  const made = buffers.get(id)
  if (made !== undefined) return made
  const wave = storyWave(id)
  const buffer = ctx.createBuffer(1, wave.length, STORY_SOUND_RATE)
  buffer.getChannelData(0).set(wave)
  buffers.set(id, buffer)
  return buffer
}

/** もうすぐ要る背景の音を、先に作っておく */
export function prepareSounds(steps: readonly { readonly sound?: StorySound }[]): void {
  const ctx = sfxAudio()
  if (ctx === null) return
  for (const { sound } of steps) if (sound !== undefined) bufferOf(ctx, sound)
}

/** 背景の音を替える（null で消す）。同じ音なら鳴らし続ける */
export function setAmbience(id: StorySound | null): void {
  if (current?.id === id) return
  if (current !== null) {
    const { source, gain } = current
    const now = source.context.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    gain.gain.linearRampToValueAtTime(0, now + FADE_OUT)
    source.stop(now + FADE_OUT + 0.05)
    current = null
  }
  const ctx = sfxAudio()
  if (id === null || ctx === null) return
  const source = ctx.createBufferSource()
  source.buffer = bufferOf(ctx, id)
  source.loop = true
  // はじめから 0 で作る。作った直後に止めると、音量を読んでも初期値の 1 が返り、最大の音から消えていく
  // （場面の替わり目に1回だけ「バーン」と鳴っていた。いその指摘 2026-12-14）
  const gain = new GainNode(ctx, { gain: 0 })
  gain.gain.setValueAtTime(0, ctx.currentTime)
  gain.gain.linearRampToValueAtTime(VOLUME[id], ctx.currentTime + FADE_IN)
  source.connect(gain).connect(ctx.destination)
  source.start()
  current = { id, source, gain }
}

/** もうすぐ要る1回だけの音を、先に作っておく */
export function prepareCues(cues: readonly StoryCue[]): void {
  const ctx = sfxAudio()
  if (ctx === null) return
  for (const id of cues) bufferOf(ctx, id)
}

/** 1回だけの音を鳴らす */
export function playCue(id: StoryCue): void {
  const ctx = sfxAudio()
  if (ctx === null) return
  const source = ctx.createBufferSource()
  source.buffer = bufferOf(ctx, id)
  const gain = ctx.createGain()
  gain.gain.value = VOLUME[id]
  source.connect(gain).connect(ctx.destination)
  source.start()
}
