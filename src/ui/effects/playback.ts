// 演出の再生の状態遷移と、入力を受け付けるかの判定（M3 の 2.6・D10・D23）。純粋関数。
// 時刻は引数で受け取る（タイマーと matchMedia は usePlayback が扱う）。
// 長さは画面の定数で、ゲームのバランスではないので BALANCE に入れない。

import type { AttackKind } from '../../game/types.ts'
import { typeDurationMs } from '../view/typewriter.ts'
import { type Cue, type CueKind, FIELD_CUES, isFieldCue } from './timeline.ts'

/** cue ごとの長さ（ミリ秒。M9 の D5・D6 で演出に合わせて見直した） */
export const CUE_MS: Readonly<Record<CueKind, number>> = {
  // 道中（M10 の D3）。M11 でユーザーの指示により、歩きを 3 秒に延ばした（道中の曲から戦闘の曲へ切り替えても
  // 違和感がないように。タップで飛ばせる）。ボスの手前の walkBoss も道中の曲を流すので同じ長さ（ユーザーの指摘）
  walkIn: 3000,
  walk: 3000,
  walkBoss: 3000,
  // しげみが ゆれて「！」→ 白い光 → 丸く閉じる
  encounter: 1100,
  // ぬしの すみかに ふみこむ（ボスの登場の前の「ため」）
  lair: 1600,
  appear: 900,
  // 暗くなる → 「ボスが くる！」の帯 → 姿を現す（読ませる）
  bossAppear: 2000,
  correct: 500,
  wrong: 700,
  // カットイン「ひっさつわざ！」（暗転 → 帯と光の筋 → 文字が1字ずつ叩きつけられる → 金の光。ユーザーの指摘で派手に、2026-12-09）
  special: 1400,
  // 火の玉が飛ぶ
  hinotamaHit: 600,
  // 「ひっさつを ためた！ 正解で 2倍！」を読める長さ（ユーザーの指摘「一瞬すぎて読めない」、2026-12-09）
  specialPrepared: 1800,
  hinotamaCast: 1400,
  preparedLost: 800,
  // 斬り線 → 敵がはねる → ダメージの数
  attack: 900,
  weaknessHit: 900,
  weaknessRevealed: 1100,
  // 0.25 秒の間 → 敵が前に出る → 赤いふちとゆれ → ダメージの数（M9 の D6）
  enemyAttack: 1000,
  // ボスが ちからを ためる（赤い気が集まる）→ 次の番に つよい こうげき（大きなゆれ）。たてで防ぐ（M15 の D2）
  enemyCharge: 1300,
  enemyStrong: 1200,
  shieldBlock: 1200,
  shieldCast: 1000,
  yobinaoshi: 900,
  heal: 900,
  miyaburu: 1100,
  futatsukeshi: 800,
  // ボスが つぶれて消える（ザコは結果表示で倒れている）
  defeated: 900,
  playerDefeated: 1000,
}

/** 飛ばせるまでの最低時間（手応えの中心の cue。D10） */
export const MIN_MS: Readonly<Partial<Record<CueKind, number>>> = {
  weaknessHit: 600,
  special: 500,
  bossAppear: 600,
  // ため の文は、連打で読み飛ばさない
  specialPrepared: 1000,
  hinotamaCast: 800,
  // つよい こうげき の予告は、連打で読み飛ばさない
  enemyCharge: 700,
}

/**
 * 読ませる cue。prefers-reduced-motion でも長さを縮めない（縮めるのは動きだけ。M3 の T8）。
 * 手応えの中心（こうかばつぐん・ひっさつわざ・ダメージの数）も縮めない（M9 の C3・D5。実装レビューの必須）
 */
const READING: ReadonlySet<CueKind> = new Set<CueKind>([
  // 道中は動きを止めても、絵と文を同じ長さで出す（M10 の D2）
  ...FIELD_CUES,
  // ボスの登場の「ため」（T3）
  'bossAppear',
  'weaknessHit',
  'special',
  'specialPrepared',
  'hinotamaCast',
  'hinotamaHit',
  // ためる攻撃の予告（読ませる）
  'enemyCharge',
  // ダメージの数を出す
  'attack',
])

/** 再生が始まってから、タップを受け付けない時間（回答の連打で最初の手応えを消さない） */
export const SKIP_LOCK_MS = 500
/** 場面が切り替わった直後に、入力を捨てる時間（連打の2回目が次の画面のボタンに当たらないように） */
export const INPUT_GUARD_MS = 400
/** prefers-reduced-motion のときの、長さの倍率 */
const REDUCED_RATE = 0.6

/** 文字送りの cue で、全文が出てから読む時間の下限 */
const AFTER_TYPED_MS = 300

/** ひっさつ の攻撃（斬り線5本 → 衝撃の輪・光の筋 → 大きなダメージの数）。ふつうの攻撃より長い */
export const SPECIAL_ATTACK_MS = 1300

/** cue の長さ。文字送りの cue は、全文が出てから少し読める長さより短くしない（M9 の D3） */
export function cueDuration(
  kind: CueKind,
  reducedMotion: boolean,
  text?: string,
  attackKind?: AttackKind | null,
): number {
  const ms = kind === 'attack' && attackKind === 'special' ? SPECIAL_ATTACK_MS : CUE_MS[kind]
  const base = reducedMotion && !READING.has(kind) ? Math.round(ms * REDUCED_RATE) : ms
  if (text === undefined) return base
  return Math.max(base, typeDurationMs(text, reducedMotion) + AFTER_TYPED_MS)
}

export type PlaybackState = {
  /** 再生している演出の key */
  readonly key: string
  readonly index: number
  /** 再生を始めた時刻 */
  readonly startedAt: number
  /** 今の cue を出し始めた時刻 */
  readonly cueStartedAt: number
  /** 今の cue の文を、タップで全文出した（cue が変わると false。M9 の D3） */
  readonly revealed: boolean
}

export function startPlayback(key: string, now: number): PlaybackState {
  return { key, index: 0, startedAt: now, cueStartedAt: now, revealed: false }
}

/** 今の cue を飛ばしてよいか */
export function canSkip(state: PlaybackState, cues: readonly Cue[], now: number): boolean {
  const cue = cues[state.index]
  if (cue === undefined) return false
  if (now - state.startedAt < SKIP_LOCK_MS) return false
  return now - state.cueStartedAt >= (MIN_MS[cue.kind] ?? 0)
}

export type PlaybackStep = {
  readonly state: PlaybackState
  /** すべての cue を出し終えた */
  readonly done: boolean
  /** タップで飛ばした cue（記録に使う） */
  readonly skipped: CueKind | null
}

/**
 * 時間が来た（tick）、またはタップした（tap）ときの遷移。タップは次の cue へ進めるだけ（最後まで一気には飛ばさない）。
 * 飛ばせないときのタップは何もしない。
 */
export function advancePlayback(
  state: PlaybackState,
  cues: readonly Cue[],
  input: { readonly type: 'tick' | 'tap'; readonly now: number; readonly reduced?: boolean },
): PlaybackStep {
  const cue = cues[state.index]
  if (cue === undefined) return { state, done: true, skipped: null }
  if (input.type === 'tap') {
    if (!canSkip(state, cues, input.now)) return { state, done: false, skipped: null }
    // 文字送りの途中なら、まず全文を出すだけ（次のタップで次の cue。M9 の D3）
    const typing =
      cue.typed &&
      !state.revealed &&
      input.now - state.cueStartedAt < typeDurationMs(cue.text, input.reduced ?? false)
    if (typing) return { state: { ...state, revealed: true }, done: false, skipped: null }
  }
  // 道の cue は、1回のタップでまとめて飛ばし、敵の登場へ（M10 の D3）
  let nextIndex = state.index + 1
  if (input.type === 'tap' && isFieldCue(cue.kind)) {
    while (nextIndex < cues.length && isFieldCue(cues[nextIndex]?.kind ?? 'appear')) nextIndex += 1
  }
  const next: PlaybackState = {
    ...state,
    index: nextIndex,
    cueStartedAt: input.now,
    revealed: false,
  }
  return {
    state: next,
    done: next.index >= cues.length,
    skipped: input.type === 'tap' ? cue.kind : null,
  }
}

/** 読ませたい止まる場面（呪文を覚えた戦闘の間）で、入力を捨てる時間（M3 の T4） */
export const LONG_INPUT_GUARD_MS = 1200
/** ザコに勝った結果（メッセージ欄のまとめ）で、入力を捨てる時間（とどめの［次へ］の連打で読み飛ばさないように。M3 の 10.10） */
export const WIN_INPUT_GUARD_MS = 700

/**
 * 入力を受け付けるか。再生中は受け付けない。場面が切り替わった直後（shownAt から guardMs の間）も捨てる。
 * shownAt が null（その場面をまだ描いた記録がない）なら、切り替わった直後とみなす。
 */
export function acceptInput(
  now: number,
  shownAt: number | null,
  playing: boolean,
  guardMs: number = INPUT_GUARD_MS,
): boolean {
  if (playing || shownAt === null) return false
  return now - shownAt >= guardMs
}

/** 1回のタップにかかるとみなす時間（大人が演出を飛ばすときの見積もり。M9 の D14） */
export const TAP_INTERVAL_MS = 150

/**
 * 1ターンの演出の長さ（M9 の D14）。skip が false なら cue の長さの合計。
 * true なら、大人がタップで飛ばしたときの見積もり：cue ごとに、飛ばせるまでの時間（最初の cue は SKIP_LOCK_MS、
 * 手応えの中心は最低時間）と、タップの回数（文字送りの cue は、全文を出すタップを含めて2回）× TAP_INTERVAL_MS の大きい方
 */
export function turnDurationMs(
  cues: readonly Cue[],
  options: { readonly skip: boolean; readonly reduced: boolean },
): number {
  return cues.reduce((sum, cue, i) => {
    if (!options.skip) return sum + cueDuration(cue.kind, options.reduced, cue.text, cue.attackKind)
    // 道の cue は、まとめて1回のタップで飛ばす（2つ目からは0）
    const prev = cues[i - 1]
    if (isFieldCue(cue.kind) && prev !== undefined && isFieldCue(prev.kind)) return sum
    const lock = Math.max(i === 0 ? SKIP_LOCK_MS : 0, MIN_MS[cue.kind] ?? 0)
    const typing = cue.typed && typeDurationMs(cue.text, options.reduced) > 0
    const taps = (typing ? 2 : 1) * TAP_INTERVAL_MS
    return sum + Math.max(lock, taps)
  }, 0)
}
