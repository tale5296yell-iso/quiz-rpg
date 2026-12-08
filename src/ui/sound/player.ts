// 効果音を Web Audio で鳴らす（M9 の D7）。何を鳴らすかは sfx.ts の純粋関数が決め、ここは音を作るだけ。
// AudioContext は、音がオンのときだけ、ユーザーの操作（pointerup・click・keydown）の中で作り・再開する
// （タッチの pointerdown はブラウザが「ユーザーの操作」とみなさず、iPhone で鳴らないため。エンジニア役の必須2）。

import { SFX, SFX_VOLUME, type SfxId, type Tone } from './sfx.ts'

let audio: AudioContext | null = null
let enabled = false
let noiseBuffer: AudioBuffer | null = null

export function setSoundEnabled(on: boolean): void {
  enabled = on
  if (!on && audio !== null && audio.state === 'running') void audio.suspend()
}

/** 鳴らせる状態か（作ってあり、動いている） */
export function isAudioRunning(): boolean {
  return audio !== null && audio.state === 'running'
}

/** ユーザーの操作の中で呼ぶ：なければ作り、止まっていれば再開する。音がオフなら何もしない */
export function unlockAudio(): void {
  if (!enabled) return
  if (audio === null) {
    const Ctor: typeof AudioContext | undefined = window.AudioContext
    if (Ctor === undefined) return
    audio = new Ctor()
  }
  if (audio.state !== 'running') void audio.resume()
}

function noise(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer !== null) return noiseBuffer
  const length = Math.floor(ctx.sampleRate * 0.5)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  noiseBuffer = buffer
  return buffer
}

function playTone(ctx: AudioContext, tone: Tone, start: number): void {
  const t0 = start + tone.at
  const t1 = t0 + tone.dur
  const gain = ctx.createGain()
  const peak = tone.gain * SFX_VOLUME
  // 立ち上がりを短く、終わりは指数で消す（プツッという音を防ぐ）
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, t1)
  gain.connect(ctx.destination)
  if (tone.wave === 'noise') {
    const src = ctx.createBufferSource()
    src.buffer = noise(ctx)
    src.connect(gain)
    src.start(t0)
    src.stop(t1 + 0.02)
    return
  }
  const osc = ctx.createOscillator()
  osc.type = tone.wave
  osc.frequency.setValueAtTime(tone.from, t0)
  if (tone.to !== undefined) osc.frequency.exponentialRampToValueAtTime(tone.to, t1)
  osc.connect(gain)
  osc.start(t0)
  osc.stop(t1 + 0.02)
}

/** 効果音を鳴らす。音がオフ・まだ鳴らせない（最初の操作の前）なら何もしない */
export function playSfx(id: SfxId, delayMs = 0): void {
  if (!enabled || audio === null || audio.state !== 'running') return
  const start = audio.currentTime + delayMs / 1000
  for (const tone of SFX[id]) playTone(audio, tone, start)
}
