// 物語の場面の音を作る（M22。docs/story-text-v4.md の【演出】）。純粋関数：同じ名前なら、いつも同じ波形。
// 背景の音（AMBIENCE）は、つなぎ目なくくり返せる。1回だけの音（CUES）は、始まりも終わりも無音に近い。
// 鳴らすのは sound.ts。音のファイルは使わない（効果音と同じ。M9 の V8）。

import { nextFloat, seedRng } from '../game/random.ts'
import type { StoryCue, StorySound } from '../text/story.ts'

export const STORY_SOUND_RATE = 22050

/** くり返しのつなぎ目を、前後を重ねて消す長さ（秒） */
const SEAM = 0.5
const TAU = Math.PI * 2

/** -1〜1 の雑音 */
function noise(seed: number): () => number {
  let state = seedRng(seed)
  return () => {
    const [value, next] = nextFloat(state)
    state = next
    return value * 2 - 1
  }
}

/** 高い音を落とす（hz より上を弱める）。返した関数に1標本ずつ入れる */
function lowPass(hz: number): (x: number) => number {
  const a = 1 - Math.exp((-TAU * hz) / STORY_SOUND_RATE)
  let y = 0
  return (x) => {
    y += a * (x - y)
    return y
  }
}

/** hz のまわりだけを残す。hz は途中で変えられる（風の音の高さ） */
function band(q: number): (x: number, hz: number) => number {
  let low = 0
  let mid = 0
  return (x, hz) => {
    const f = 2 * Math.sin((Math.PI * hz) / STORY_SOUND_RATE)
    low += f * mid
    mid += f * (x - low - mid / q)
    return mid
  }
}

const build = (seconds: number, at: (t: number) => number): Float32Array =>
  Float32Array.from({ length: Math.round(seconds * STORY_SOUND_RATE) }, (_, i) =>
    at(i / STORY_SOUND_RATE),
  )

/** 前後を重ねて、つなぎ目なくくり返せるようにする */
function loop(seconds: number, at: (t: number) => number): Float32Array {
  const wave = build(seconds + SEAM, at)
  const size = Math.round(seconds * STORY_SOUND_RATE)
  const seam = wave.length - size
  return wave.slice(0, size).map((x, i) => {
    if (i >= seam) return x
    const k = (i / seam) * (Math.PI / 2)
    return x * Math.sin(k) + (wave[size + i] ?? 0) * Math.cos(k)
  })
}

/** at から始まり、decay 秒で消えていく */
const fall = (t: number, at: number, decay: number) => (t < at ? 0 : Math.exp(-(t - at) / decay))
/** center を真ん中に、width 秒でふくらんで消える山 */
const bump = (t: number, center: number, width: number) => Math.exp(-(((t - center) / width) ** 2))

/** ざざーん：2回の波が、長さを変えて寄せて引く */
function waves(): Float32Array {
  const raw = noise(11)
  const body = lowPass(420)
  const foam = lowPass(2600)
  const swell = (t: number, at: number, size: number) => {
    const p = (((t - at) % 11) + 11) % 11
    return size * (p < 1.7 ? (p / 1.7) ** 2 : Math.exp(-(p - 1.7) / 1.5))
  }
  return loop(11, (t) => {
    const x = raw()
    const s = swell(t, 0.4, 1) + swell(t, 5.9, 0.72)
    return body(x) * (0.35 + 1.5 * s) + foam(x) * 0.42 * s * s
  })
}

/** ひゅう、と高さと強さが変わる風 */
function wind(): Float32Array {
  const raw = noise(23)
  const tone = band(2.4)
  const base = lowPass(240)
  return loop(13, (t) => {
    const p = (t / 13) * TAU
    const hz = 430 + 150 * Math.sin(p) + 80 * Math.sin(3 * p + 1)
    const x = raw()
    const strength = 0.55 + 0.3 * Math.sin(p - 0.6) + 0.15 * Math.sin(2 * p + 2)
    return tone(x, hz) * 0.5 * strength + base(x) * 0.5
  })
}

/**
 * たき火：低い音の上に、小さく ぱちぱち。ときどき遠くのフクロウ（ホー、ホー）。
 * 弾ける音は高い所を落とし、ふくらむように始めて、まわりより飛び出させない
 * （前は平均の10倍の大きさで、静かな所で爆発のように聞こえた。いその指摘 2026-12-14）
 */
function fire(): Float32Array {
  const raw = noise(37)
  const dice = noise(41)
  const low = lowPass(190)
  const wood = lowPass(2400)
  const swell = lowPass(90)
  let pop = 0
  const hoot = (t: number, at: number, dur: number) =>
    t < at || t > at + dur ? 0 : Math.sin(((t - at) / dur) * Math.PI) ** 1.5
  return loop(15, (t) => {
    const x = raw()
    if (dice() > 1 - 12 / STORY_SOUND_RATE) pop = 0.35 + 0.65 * Math.abs(dice()) ** 2
    pop *= 0.9955
    const owl = Math.sin(TAU * 375 * t) * (hoot(t, 8, 0.28) * 0.7 + hoot(t, 8.5, 0.6))
    return low(x) * 0.9 + wood(x) * swell(pop) * 0.42 + owl * 0.03
  })
}

/** かさ、と紙を開く */
function paper(): Float32Array {
  const raw = noise(61)
  const dull = lowPass(1500)
  return build(0.9, (t) => {
    const x = raw()
    const rub = bump(t, 0.16, 0.06) * 0.7 + bump(t, 0.36, 0.05) + bump(t, 0.58, 0.09) * 0.45
    return (x - dull(x)) * rub
  })
}

/** とん、と紙と紙が合わさる（低く短い音に、紙のこすれを少し） */
function snap(): Float32Array {
  const raw = noise(97)
  const dull = lowPass(1800)
  return build(0.3, (t) => {
    const x = raw()
    const knock = Math.sin(TAU * (150 - 120 * t) * t) * fall(t, 0, 0.045)
    return Math.min(1, t / 0.003) * (knock + (x - dull(x)) * fall(t, 0, 0.03) * 0.5)
  })
}

/** エイゴンが跳ぶ、ざばーん */
function splash(): Float32Array {
  const raw = noise(83)
  const body = lowPass(700)
  const spray = lowPass(4200)
  return build(2.6, (t) => {
    const x = raw()
    const rise = Math.min(1, t / 0.35) ** 2
    return rise * (body(x) * 2.2 * fall(t, 0, 0.5) + spray(x) * 0.5 * fall(t, 0, 0.75))
  })
}

/** かけらが手もとに着く、きらり */
function glint(): Float32Array {
  return build(
    0.7,
    (t) =>
      Math.min(1, t / 0.004) * Math.sin(TAU * 2093 * t) * fall(t, 0, 0.05) * 0.7 +
      Math.min(1, Math.max(0, t - 0.07) / 0.004) * Math.sin(TAU * 3136 * t) * fall(t, 0.07, 0.14),
  )
}

/** いちばん大きい所を 1 にそろえる（大きさは sound.ts が決める） */
function level(wave: Float32Array): Float32Array {
  const peak = wave.reduce((max, x) => Math.max(max, Math.abs(x)), 0)
  return peak === 0 ? wave : wave.map((x) => x / peak)
}

/** 朝の葉ずれに小鳥の声が混じる。短い鳴き声にも前後に余白を置く */
function birds(): Float32Array {
  const rustle = noise(107)
  const soft = lowPass(900)
  const calls = [1.1, 1.43, 4.4, 6.7, 7.05, 7.45]
  return loop(10, (t) => {
    let x = soft(rustle())
    for (const start of calls) {
      const u = t - start
      if (u < 0 || u > 0.26) continue
      x +=
        0.42 *
        Math.sin((Math.PI * u) / 0.26) ** 2 *
        Math.sin(TAU * (2050 + start * 70 - 1200 * u) * u)
    }
    return x
  })
}

/** 遠くで上がる花火が一発、余韻を残す */
function fireworks(): Float32Array {
  const raw = noise(108)
  const boom = lowPass(160)
  return build(2.5, (t) => Math.min(1, t / 0.028) * boom(raw()) * fall(t, 0, 0.46))
}

// 二人の短い笑い声。息に「ア」の響きを重ね、高い声が少し遅れてつられる。
function laugh(): Float32Array {
  const breath = noise(121)
  const voice = (pitch: number, starts: readonly number[]) => {
    const low = band(4)
    const high = band(5)
    let phase = 0
    return (t: number) => {
      const start = starts.findLast((s) => s <= t)
      if (start === undefined) return 0
      const u = (t - start) / 0.18
      if (u > 1) return 0
      phase += (TAU * pitch * (1.1 - 0.28 * u + 0.07 * Math.sin(9 * t))) / STORY_SOUND_RATE
      const air = breath() * (0.25 + Math.exp(-9 * u))
      const tone = Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.24 * Math.sin(3 * phase)
      const x = air + tone * Math.min(1, 6 * u)
      return Math.sin(Math.PI * u) ** 2 * (0.5 * tone + low(x, 780) + 0.45 * high(x, 1240))
    }
  }
  const bear = voice(205, [0, 0.19, 0.38, 0.63, 0.85])
  const iso = voice(340, [0.21, 0.39, 0.58, 0.82, 1.05])
  return build(1.3, (t) => (bear(t) + iso(t)) * Math.min(1, (1.3 - t) ** 2))
}

const MAKERS: Readonly<Record<StorySound | StoryCue, () => Float32Array>> = {
  birds,
  laugh,
  fireworks,
  waves,
  wind,
  fire,
  paper,
  snap,
  splash,
  glint,
}

export const storyWave = (id: StorySound | StoryCue): Float32Array => level(MAKERS[id]())
