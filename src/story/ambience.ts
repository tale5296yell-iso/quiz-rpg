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

/** たき火：低い音の上に、ぱちぱち。ときどき遠くのフクロウ（ホー、ホー） */
function fire(): Float32Array {
  const raw = noise(37)
  const dice = noise(41)
  const low = lowPass(150)
  let pop = 0
  let decay = 0.99
  const hoot = (t: number, at: number, dur: number) =>
    t < at || t > at + dur ? 0 : Math.sin(((t - at) / dur) * Math.PI) ** 1.5
  return loop(15, (t) => {
    const x = raw()
    if (dice() > 1 - 14 / STORY_SOUND_RATE) {
      pop = 0.15 + 0.85 * Math.abs(dice()) ** 3
      decay = 0.975 + 0.015 * Math.abs(dice())
    }
    pop *= decay
    const owl = Math.sin(TAU * 375 * t) * (hoot(t, 8, 0.28) * 0.7 + hoot(t, 8.5, 0.6))
    return low(x) * 0.9 + x * pop * 0.8 + owl * 0.045
  })
}

/** 時計の針：こつ、こつ */
function clock(): Float32Array {
  const raw = noise(53)
  const tick = band(6)
  return loop(2, (t) => {
    // つなぎ目の重なりで2重に鳴らないよう、鳴る所をつなぎ目の後に置く
    const p = t - 0.55
    const second = p >= 1 ? 1 : 0
    return tick(raw() * fall(p, second, 0.006), second === 0 ? 2300 : 1800)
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

/** ぽたん：屋根から落ちる、雪どけの水 */
function drip(): Float32Array {
  const drop = (t: number, at: number, hz: number) => {
    const s = t - at
    return s < 0 ? 0 : Math.sin(TAU * (hz * s + hz * 4 * s * s)) * Math.exp(-s / 0.045)
  }
  return build(1.8, (t) => drop(t, 0.1, 760) + drop(t, 0.28, 620) * 0.28 + drop(t, 1.2, 840) * 0.6)
}

/** 落ち葉が風に転がって、雪の静けさに消えていく */
function leaves(): Float32Array {
  const raw = noise(71)
  const dull = lowPass(1200)
  const rolls: readonly (readonly [number, number, number])[] = [
    [0.5, 0.22, 1],
    [1.1, 0.12, 0.6],
    [1.5, 0.16, 0.8],
    [2.4, 0.25, 0.5],
    [3.3, 0.2, 0.22],
  ]
  return build(4.4, (t) => {
    const x = raw()
    const crisp = 0.6 + 0.4 * Math.sin(TAU * 23 * t) * Math.sin(TAU * 7.3 * t)
    return (x - dull(x)) * crisp * rolls.reduce((sum, [at, w, g]) => sum + bump(t, at, w) * g, 0)
  })
}

/** エイゴンが跳ぶ、ざばーん */
function splash(): Float32Array {
  const raw = noise(83)
  const body = lowPass(700)
  const spray = lowPass(4200)
  return build(2.6, (t) => {
    const x = raw()
    const rise = Math.min(1, t / 0.12)
    return rise * (body(x) * 2.2 * fall(t, 0, 0.5) + spray(x) * 0.5 * fall(t, 0, 0.75))
  })
}

/** ぱちり：かがり火がひとつはぜる */
function spark(): Float32Array {
  const raw = noise(97)
  return build(0.7, (t) => {
    const x = raw()
    return x * (fall(t, 0.02, 0.012) + fall(t, 0.11, 0.006) * 0.5 + fall(t, 0.17, 0.01) * 0.25)
  })
}

/** いちばん大きい所を 1 にそろえる（大きさは sound.ts が決める） */
function level(wave: Float32Array): Float32Array {
  const peak = wave.reduce((max, x) => Math.max(max, Math.abs(x)), 0)
  return peak === 0 ? wave : wave.map((x) => x / peak)
}

const MAKERS: Readonly<Record<StorySound | StoryCue, () => Float32Array>> = {
  waves,
  wind,
  fire,
  clock,
  paper,
  drip,
  leaves,
  splash,
  spark,
}

export const storyWave = (id: StorySound | StoryCue): Float32Array => level(MAKERS[id]())
