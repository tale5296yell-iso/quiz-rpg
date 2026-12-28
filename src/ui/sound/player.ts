// 効果音と BGM を Web Audio で鳴らす（M9 の D7、M11）。何を鳴らすかは sfx.ts・bgm/select.ts の純粋関数が決め、
// ここは音を作るだけ。AudioContext は効果音と BGM で1つを共有し、どちらかがオンのときだけ、
// BGM がオンなら起動時に再生を試し、制限されたときは操作（pointerup・click・keydown）で再開する
// （タッチの pointerdown はブラウザが「ユーザーの操作」とみなさず、iPhone で鳴らないため。M9 のエンジニア役の必須2）。
// BGM は「望む曲」と「今鳴っている曲」を別々に持ち、契機のたびに reconcile で合わせる（M11 の D9）。

import battle from '../../assets/bgm/battle.mp3'
import bond from '../../assets/bgm/bond.mp3'
import boss from '../../assets/bgm/boss.mp3'
import castle from '../../assets/bgm/castle.mp3'
import cave from '../../assets/bgm/cave.mp3'
import darkforest from '../../assets/bgm/darkforest.mp3'
import forest from '../../assets/bgm/forest.mp3'
import fruit from '../../assets/bgm/fruit.mp3'
import home from '../../assets/bgm/home.mp3'
import ice from '../../assets/bgm/ice.mp3'
import library from '../../assets/bgm/library.mp3'
import map from '../../assets/bgm/map.mp3'
import skytemple from '../../assets/bgm/skytemple.mp3'
import title from '../../assets/bgm/title.mp3'
import toyland from '../../assets/bgm/toyland.mp3'
import volcano from '../../assets/bgm/volcano.mp3'
import { recordingGain } from './bgm/level.ts'
import { planBgm, shouldRender } from './bgm/reconcile.ts'
import { prepareRecordingLoop } from './bgm/recordingLoop.ts'
import { renderTrack } from './bgm/render.ts'
import type { BgmChoice } from './bgm/select.ts'
import { BGM_SAMPLE_RATE } from './bgm/synth.ts'
import {
  AREA_TRACKS,
  introSeconds,
  NEXT_TRACKS,
  type RecordingId,
  type ScoreId,
  TRACKS,
  type TrackId,
} from './bgm/tracks.ts'
import { SFX, SFX_VOLUME, type SfxId, type Tone } from './sfx.ts'

/** BGM の全体の音量（効果音 SFX_VOLUME より小さく。ユーザーが聞いて決める。M11 の J1） */
export const BGM_VOLUME = 0.16
/** 曲を止めるときのフェードアウト・始めるときのフェードイン（秒。M11 の D3） */
const BGM_FADE_OUT = 0.6
const BGM_FADE_IN = 0.3
/** 結果の音の間、BGM を下げる割合と、戻すまでの時間（M11 の D5） */
const DUCK_LEVEL = 0.3
const DUCK_RAMP = 0.08
const DUCK_RELEASE = 0.4

let audio: AudioContext | null = null
let sfxOn = false
let bgmOn = false
let noiseBuffer: AudioBuffer | null = null

// ---- AudioContext ----

/**
 * iOS 17〜 の Safari で、音の扱いを「ambient」にする（無音スイッチで消え、ほかのアプリの音楽を止めない。M11 の D6）。
 * AudioContext を作る前に設定する。DOM の型にないので、in で絞り込む
 */
function preferAmbient(): void {
  try {
    const nav: object = navigator
    if (!('audioSession' in nav)) return
    const session = nav.audioSession
    if (typeof session === 'object' && session !== null && 'type' in session) {
      session.type = 'ambient'
    }
  } catch {
    // 設定できなくても鳴らせる
  }
}

let bgmBus: GainNode | null = null
let duckGain: GainNode | null = null

function createAudio(): AudioContext | null {
  const Ctor: typeof AudioContext | undefined = window.AudioContext
  if (Ctor === undefined) return null
  preferAmbient()
  const ctx = new Ctor()
  duckGain = ctx.createGain()
  duckGain.connect(ctx.destination)
  bgmBus = ctx.createGain()
  bgmBus.gain.value = BGM_VOLUME
  bgmBus.connect(duckGain)
  ctx.onstatechange = () => reconcile()
  return ctx
}

function isRunning(): boolean {
  return audio !== null && audio.state === 'running'
}

/** 鳴らせる状態か（作ってあり、動いている） */
export function isAudioRunning(): boolean {
  return isRunning()
}

function anyOn(): boolean {
  return sfxOn || bgmOn
}

/** 起動・表示復帰・操作時に試す。自動再生の許可待ちでも画面や次の操作を待たせない。 */
export function unlockAudio(): void {
  if (!anyOn()) return
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
  try {
    if (audio === null) audio = createAudio()
    if (audio !== null && audio.state !== 'running') void audio.resume().catch(() => undefined)
  } catch {
    // ブラウザーが生成や再開を拒んだら、次の操作で再試行する。
  }
}

/** 両方オフなら、鳴っている曲を止めてから休ませる（フェードの途中で時間が止まって残らないように） */
function sleepIfIdle(): void {
  if (anyOn()) return
  stopCurrent(true)
  if (isRunning()) void audio?.suspend()
}

export function setSoundEnabled(on: boolean): void {
  sfxOn = on
  sleepIfIdle()
}

export function setBgmEnabled(on: boolean): void {
  bgmOn = on
  if (!on) fieldResume = null
  if (on) unlockAudio()
  else sleepIfIdle()
  reconcile()
}

/** 画面が隠れた・見えた（M11 の D6） */
export function setPageHidden(hidden: boolean): void {
  if (!hidden) {
    // 裏で起動した場合は、ここで初めて作る。効果音だけなら最初の操作まで待つ。
    if (bgmOn || audio !== null) unlockAudio()
    reconcile()
    return
  }
  fieldResume = null
  if (audio !== null) {
    stopCurrent(true)
    // 再開の途中で隠れたときも止める（state を見ずに suspend。閉じたものは除く）
    if (audio.state !== 'closed') void audio.suspend().catch(() => undefined)
  }
}

// ---- 効果音 ----

function noise(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer !== null) return noiseBuffer
  // 最長の炎（0.68秒）まで、全てのノイズ音で同じ波形を使い回す
  const length = Math.floor(ctx.sampleRate * 0.7)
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
  gain.gain.exponentialRampToValueAtTime(peak, t0 + (tone.wave === 'air' ? 0.032 : 0.008))
  gain.gain.exponentialRampToValueAtTime(0.0001, t1)
  gain.connect(ctx.destination)
  if (tone.wave === 'noise' || tone.wave === 'air') {
    const src = ctx.createBufferSource()
    src.buffer = noise(ctx)
    if (tone.wave === 'air') {
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = 0.8
      filter.frequency.setValueAtTime(tone.from, t0)
      if (tone.to !== undefined) filter.frequency.exponentialRampToValueAtTime(tone.to, t1)
      src.connect(filter)
      filter.connect(gain)
    } else {
      src.connect(gain)
    }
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
  if (!sfxOn || audio === null || audio.state !== 'running') return
  const start = audio.currentTime + delayMs / 1000
  for (const tone of SFX[id]) playTone(audio, tone, start)
}

/** 効果音を鳴らしてよいときの AudioContext（物語の場面の音が使う。M22）。音がオフ・まだ鳴らせないなら null */
export function sfxAudio(): AudioContext | null {
  return sfxOn && audio !== null && audio.state === 'running' ? audio : null
}

// ---- BGM ----

type Playing = {
  readonly id: TrackId
  readonly source: AudioBufferSourceNode
  readonly gain: GainNode
  readonly fieldStart: number | null
  readonly offset: number
}

let fieldResume: { id: TrackId; offset: number } | null = null
let desired: BgmChoice = null
/** 開発用のパネルで聞く曲（undefined なら使わない。null なら無音） */
let override: TrackId | null | undefined
/** 物語の場面の曲（null なら無音。undefined なら画面の曲のまま） */
let sceneBgm: TrackId | null | undefined
type SceneMix = 'garden' | 'soft'
let sceneMix: SceneMix | undefined
let current: Playing | null = null
/** 読み込み中に前の曲が消え始めたときも、会話の曲は消え終わるまで待つ。 */
let fadeOutEnd = 0
/** 書き出した波形（AudioContext ができる前にも作れるよう、波形のまま持つ） */
const samples = new Map<ScoreId, Float32Array>()
/** 鳴らすときに波形から作った音（作ったら波形は捨てる） */
type PreparedTrack = { buffer: AudioBuffer; loopStart: number; loopEnd: number }
const buffers = new Map<TrackId, PreparedTrack>()
/** 書き出し中・書き出した曲（失敗した曲も残し、何度も書き出し直さない） */
const renders = new Map<ScoreId, Promise<boolean>>()

const recordings: Readonly<Record<RecordingId, string>> = {
  title,
  map,
  battle,
  boss,
  forest,
  cave,
  fruit,
  library,
  volcano,
  toyland,
  skytemple,
  ice,
  darkforest,
  castle,
  home,
  bond,
}
function isRecording(id: TrackId): id is RecordingId {
  return Object.hasOwn(recordings, id)
}

// 展開した録音は2曲まで。道中と戦闘、主題や会話と家の回想は、それぞれ行き来するので別の枠に置く。
function recordingSlot(id: RecordingId): 'main' | 'alternate' {
  return id === 'battle' || id === 'boss' || id === 'home' ? 'alternate' : 'main'
}
const loaded: Partial<Record<ReturnType<typeof recordingSlot>, RecordingId>> = {}
let loading: { id: RecordingId; controller: AbortController; next?: RecordingId } | null = null

async function loadRecording(ctx: AudioContext, id: RecordingId): Promise<void> {
  if (buffers.has(id) || loading?.id === id) return
  const controller = new AbortController()
  loading = { id, controller }
  try {
    const response = await fetch(recordings[id], { signal: controller.signal })
    if (!response.ok) return
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
    // デコードの途中で別の曲に移った場合、遅れて届いた音で新しい曲を上書きしない。
    if (controller.signal.aborted) return
    const prepared = { buffer, ...prepareRecordingLoop(id, buffer) }
    const slot = recordingSlot(id)
    const previous = loaded[slot]
    if (previous !== undefined) buffers.delete(previous)
    buffers.set(id, prepared)
    loaded[slot] = id
    if (wanted()?.id === id) reconcile()
  } catch {
    // 通信できない場合もゲームを続ける。次にこの曲を選んだときに再試行する。
  } finally {
    if (loading?.controller === controller) {
      const next = loading.next
      loading = null
      if (next !== undefined && wanted()?.id === id) prepareBgm(next)
    }
  }
}

/** 1回だけ鳴らす曲（once）が鳴り終わった（望む曲が変わったら消す） */
let onceDone: TrackId | null = null

function wanted(): BgmChoice {
  const fixed = override === undefined ? sceneBgm : override
  if (fixed === undefined) {
    // 短い曲が鳴り終わったら、続ける曲へ
    if (desired !== null && desired.after !== undefined && onceDone === desired.id) {
      return { id: desired.after, delayMs: 0 }
    }
    return desired
  }
  return fixed === null ? null : { id: fixed, delayMs: 0 }
}

function isReady(id: TrackId): boolean {
  return buffers.has(id) || (!isRecording(id) && samples.has(id))
}

function render(id: ScoreId): Promise<boolean> {
  const known = renders.get(id)
  if (known !== undefined) return known
  const promise = renderTrack(id)
    .then((wave) => {
      if (wave === null) return false
      samples.set(id, wave)
      // 先読み中にその曲の出番が来ても、次の操作を待たずに鳴らす
      if (wanted()?.id === id) reconcile()
      return true
    })
    .catch(() => false)
  renders.set(id, promise)
  return promise
}

function bufferOf(ctx: AudioContext, id: TrackId): PreparedTrack | null {
  const made = buffers.get(id)
  if (made !== undefined) return made
  if (isRecording(id)) return null
  const wave = samples.get(id)
  if (wave === undefined) return null
  try {
    const buffer = ctx.createBuffer(1, wave.length, BGM_SAMPLE_RATE)
    buffer.getChannelData(0).set(wave)
    // 前奏の後をくり返す。synth.ts と同じ標本の位置に丸める。
    const loopStart = Math.round(introSeconds(TRACKS[id]) * BGM_SAMPLE_RATE) / BGM_SAMPLE_RATE
    const prepared = { buffer, loopStart, loopEnd: buffer.duration }
    buffers.set(id, prepared)
    samples.delete(id)
    return prepared
  } catch {
    return null
  }
}

function stopCurrent(immediate: boolean): void {
  if (current === null || audio === null) return
  const { source, gain, id, fieldStart, offset } = current
  current = null
  if (immediate) {
    try {
      source.stop()
    } catch {
      // すでに止まっている
    }
    source.disconnect()
    return
  }
  const now = audio.currentTime
  // 戦闘中や読み込み待ちの時間を数えないよう、道中曲が消え始める時点を覚える。
  const next = wanted()
  if (
    fieldStart !== null &&
    bgmOn &&
    override === undefined &&
    audio.state === 'running' &&
    (!next || next.id === 'battle' || next.id === 'boss' || next.after === id)
  ) {
    const pos = offset + Math.max(0, now - fieldStart)
    const { loopStart, loopEnd } = source
    fieldResume = {
      id,
      offset: pos < loopEnd ? pos : loopStart + ((pos - loopStart) % (loopEnd - loopStart)),
    }
  }
  fadeOutEnd = now + BGM_FADE_OUT
  gain.gain.cancelScheduledValues(now)
  gain.gain.setValueAtTime(gain.gain.value, now)
  gain.gain.linearRampToValueAtTime(0, fadeOutEnd)
  source.stop(fadeOutEnd + 0.05)
}

// 静かな場面は以前の楽譜と同じ間と長さで入る。主題と戦闘は旋律の出だしを残す。
const recordingIntro: Partial<Record<RecordingId, { fadeIn: number; afterPrevious?: boolean }>> = {
  title: { fadeIn: 0.04 },
  battle: { fadeIn: 0.04 },
  boss: { fadeIn: 0.04 },
  home: { fadeIn: 1.4, afterPrevious: true },
  bond: { fadeIn: 1.2, afterPrevious: true },
}

function startTrack(choice: NonNullable<BgmChoice>): void {
  if (audio === null || bgmBus === null) return
  const prepared = bufferOf(audio, choice.id)
  if (prepared === null) return
  const source = audio.createBufferSource()
  source.buffer = prepared.buffer
  source.loopStart = prepared.loopStart
  source.loopEnd = prepared.loopEnd
  const track = isRecording(choice.id) ? null : TRACKS[choice.id]
  const once = track?.once === true
  source.loop = !once
  if (once) {
    // 鳴り終わったら、続ける曲に合わせる（止めた・ほかの曲に替えたときは current が変わっているので何もしない）
    source.onended = () => {
      if (current?.source !== source) return
      current = null
      onceDone = choice.id
      reconcile()
    }
  }
  // はじめから 0 で作る（作った直後に止めたとき、初期値の 1 を読んで大きく鳴らないように）
  const gain = new GainNode(audio, { gain: 0 })
  const now = audio.currentTime
  const intro = isRecording(choice.id) ? recordingIntro[choice.id] : track
  const start = (intro?.afterPrevious ? Math.max(now, fadeOutEnd) : now) + choice.delayMs / 1000
  // まっすぐ上げる（指数で上げると、頭の約0.25秒がほぼ無音のまま、最後に一気に開いてドンと聞こえる。2026-12-14）
  gain.gain.setValueAtTime(0, now)
  gain.gain.setValueAtTime(0, start)
  const garden = override === undefined && sceneMix === 'garden' && choice.id === 'bond'
  const soft = override === undefined && sceneMix === 'soft'
  const fadeIn = garden ? 6 : soft ? 3.8 : (intro?.fadeIn ?? BGM_FADE_IN)
  const level = isRecording(choice.id) ? recordingGain(choice.id) : 1
  gain.gain.linearRampToValueAtTime(
    garden ? level * 0.38 : soft ? level * 0.43 : level,
    start + fadeIn,
  )
  source.connect(gain)
  gain.connect(bgmBus)
  let offset = 0
  // 道中の会話も同じエリアの曲。開発用の試聴は再開の対象外。
  const field = override === undefined && Object.values(AREA_TRACKS).includes(choice.id)
  if (field && fieldResume?.id === choice.id) {
    offset = fieldResume.offset
    fieldResume = null
  }
  if (offset > 0) source.start(start, offset)
  else source.start(start)
  current = { id: choice.id, source, gain, fieldStart: field ? start : null, offset }
}

/** 望む状態に合わせる（契機：曲の指定・オンオフ・書き出しの完了・AudioContext の状態の変化） */
function reconcile(): void {
  const want = wanted()
  const wantId = want?.id ?? null
  const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden'
  // 再生に必要な曲を追い出さず、読み込みも邪魔しない先読みだけ続ける。
  const conflict =
    loading !== null &&
    wantId !== null &&
    isRecording(wantId) &&
    loading.id !== wantId &&
    (!buffers.has(wantId) || recordingSlot(wantId) === recordingSlot(loading.id))
  if (loading !== null && (!bgmOn || conflict)) {
    loading.controller.abort()
    loading = null
  }
  if (wantId !== null && isRecording(wantId)) {
    if (bgmOn && !hidden && audio !== null) {
      void loadRecording(audio, wantId)
      for (const next of NEXT_TRACKS[wantId]) void render(next)
    }
  } else if (wantId !== null && shouldRender(bgmOn, wantId, renders.has(wantId))) {
    void render(wantId).then((ok) => {
      // 望む曲が書き出せたら、次に要りそうな曲を先に書き出す（D1。Worker が1つずつ順に作る）
      if (ok && bgmOn && wanted()?.id === wantId)
        for (const next of NEXT_TRACKS[wantId]) void render(next)
    })
  }
  const plan = planBgm({
    enabled: bgmOn,
    // 隠れている間は鳴らさない（再開が隠れた後に終わっても、裏で曲が鳴り出さないように）
    running: isRunning() && !hidden,
    desired: wantId,
    ready: wantId !== null && isReady(wantId),
    current: current?.id ?? null,
  })
  switch (plan) {
    case 'none':
      return
    case 'stop':
      stopCurrent(false)
      return
    case 'start':
    case 'switch':
      stopCurrent(false)
      if (want !== null) startTrack(want)
      return
  }
}

/** 今の場面の曲を指定する（useBgm から） */
export function setBgm(choice: BgmChoice): void {
  // 戦闘・無音・同じエリアのクリア曲を挟んでも続ける。地図や別エリアへ出たら忘れる。
  const next = choice?.after ?? choice?.id
  if (next && next !== 'battle' && next !== 'boss' && next !== fieldResume?.id) fieldResume = null
  if (choice?.id !== desired?.id) onceDone = null
  desired = choice
  reconcile()
}

/** 今鳴っている曲（開発用のパネルと確かめに使う） */
export function currentBgmId(): TrackId | null {
  return current?.id ?? null
}

/** 開発用：曲を選んで聞く（undefined で元に戻す）。本番の画面からは呼ばない */
export function setBgmOverride(id: TrackId | null | undefined): void {
  override = id
  reconcile()
}

/** 物語の場面の曲を決める（M22）。null で止める。場面が終わったら必ず undefined に戻す（画面の曲に戻る） */
export function setSceneBgm(id: TrackId | null | undefined, mix?: SceneMix): void {
  sceneMix = mix
  sceneBgm = id
  // 入りの遅れは、画面の出だしの音（勝ったときのファンファーレなど）の後に曲を入れるため。場面を見ている間に
  // 鳴り終わっているので、場面の後は待たずに、画面が見えるのと同時に入れる（いその指摘 2026-12-14）
  if (id === undefined && desired !== null) desired = { ...desired, delayMs: 0 }
  // 場面を閉じるときは、次の画面の曲（setBgm）が同じ更新の中で決まってから合わせる。すぐ合わせると、
  // 一瞬だけ前の画面の曲に戻り、続くはずのエリアの曲が頭から鳴り直す
  if (id === undefined) queueMicrotask(reconcile)
  else reconcile()
}

/** 物語でこの後に使う曲を準備する。再生用の読み込みを優先し、先読みはその後に行う。 */
export function prepareBgm(id: TrackId): void {
  if (!bgmOn) return
  if (!isRecording(id)) {
    void render(id)
    return
  }
  if (audio === null || document.visibilityState === 'hidden' || buffers.has(id)) return
  if (loading === null) void loadRecording(audio, id)
  else if (loading.id !== id && loading.id === wanted()?.id) loading.next = id
}

/** 結果の音（勝利・レベルアップ・敗北）の間、BGM を下げる（M11 の D5） */
export function duckBgm(ms: number): void {
  if (audio === null || duckGain === null || !isRunning()) return
  const now = audio.currentTime
  const g = duckGain.gain
  g.cancelScheduledValues(now)
  g.setValueAtTime(g.value, now)
  g.linearRampToValueAtTime(DUCK_LEVEL, now + DUCK_RAMP)
  g.setValueAtTime(DUCK_LEVEL, now + ms / 1000)
  g.linearRampToValueAtTime(1, now + ms / 1000 + DUCK_RELEASE)
}
