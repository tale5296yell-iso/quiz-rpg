// 演出の再生の状態遷移と、入力を受け付けるかの判定（M3 の 2.6・D10・D23）。純粋関数。
// 時刻は引数で受け取る（タイマーと matchMedia は usePlayback が扱う）。
// 長さは画面の定数で、ゲームのバランスではないので BALANCE に入れない。

import { toPlainText } from '../../data/furigana.ts'
import type { Cue, CueKind } from './timeline.ts'

/** cue ごとの長さ（ミリ秒） */
const CUE_MS: Readonly<Record<CueKind, number>> = {
  appear: 900,
  bossAppear: 1500,
  themeHint: 1600,
  openingReady: 1600,
  correct: 600,
  wrong: 700,
  special: 700,
  super: 900,
  opening: 700,
  attack: 800,
  weaknessHit: 900,
  weaknessRevealed: 1100,
  enemyAttack: 800,
  comboReset: 600,
  heal: 900,
  miyaburu: 1100,
  futatsukeshi: 800,
  // とどめの結果表示で「倒した」は見せているので短め（M3 の T2）
  defeated: 700,
  expGained: 1500,
  levelUp: 1600,
  // 説明文は字数で長さを決める（monsterNoteDuration）。これは最低の長さ
  monsterNote: 3000,
  bossAhead: 1100,
  playerDefeated: 1000,
}

/** 飛ばせるまでの最低時間（手応えの中心の cue。D10） */
const MIN_MS: Readonly<Partial<Record<CueKind, number>>> = {
  weaknessHit: 600,
  special: 500,
  super: 600,
  opening: 500,
  levelUp: 650,
  monsterNote: 800,
  bossAppear: 600,
}

/** 読ませる cue。prefers-reduced-motion でも長さを縮めない（縮めるのは動きだけ。M3 の T8） */
const READING: ReadonlySet<CueKind> = new Set<CueKind>([
  'themeHint',
  'openingReady',
  // ボスの前の「ため」（戦闘の間の画面の代わり。T3）
  'bossAppear',
  'monsterNote',
  'expGained',
  'levelUp',
  'bossAhead',
])

/** 再生が始まってから、タップを受け付けない時間（回答の連打で最初の手応えを消さない） */
export const SKIP_LOCK_MS = 500
/** 場面が切り替わった直後に、入力を捨てる時間（連打の2回目が次の画面のボタンに当たらないように） */
export const INPUT_GUARD_MS = 400
/** prefers-reduced-motion のときの、長さの倍率 */
const REDUCED_RATE = 0.6

/** 説明文の cue の長さ：最低の長さと、字数に比例する長さの大きい方（45字＋弱点で約7秒） */
const NOTE_BASE_MS = 1200
const NOTE_MS_PER_CHAR = 120

export function cueDuration(
  cue: Pick<Cue, 'kind' | 'text' | 'sub'>,
  reducedMotion: boolean,
): number {
  const ms =
    cue.kind === 'monsterNote'
      ? Math.max(
          CUE_MS.monsterNote,
          NOTE_BASE_MS + NOTE_MS_PER_CHAR * readingLength(cue.text, cue.sub),
        )
      : CUE_MS[cue.kind]
  return reducedMotion && !READING.has(cue.kind) ? Math.round(ms * REDUCED_RATE) : ms
}

/** 読む字数（ふりがな記法の読みと記号を除いた、表示される文字の数） */
function readingLength(text: string, sub: string | null): number {
  const plain = (s: string) => toPlainText(s).replace(/\s/g, '')
  return [...plain(text)].length + (sub === null ? 0 : [...plain(sub)].length)
}

export type PlaybackState = {
  /** 再生している演出の key */
  readonly key: string
  readonly index: number
  /** 再生を始めた時刻 */
  readonly startedAt: number
  /** 今の cue を出し始めた時刻 */
  readonly cueStartedAt: number
}

export function startPlayback(key: string, now: number): PlaybackState {
  return { key, index: 0, startedAt: now, cueStartedAt: now }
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
  input: { readonly type: 'tick' | 'tap'; readonly now: number },
): PlaybackStep {
  const cue = cues[state.index]
  if (cue === undefined) return { state, done: true, skipped: null }
  if (input.type === 'tap' && !canSkip(state, cues, input.now)) {
    return { state, done: false, skipped: null }
  }
  const next: PlaybackState = { ...state, index: state.index + 1, cueStartedAt: input.now }
  return {
    state: next,
    done: next.index >= cues.length,
    skipped: input.type === 'tap' ? cue.kind : null,
  }
}

/** 読ませたい止まる場面（呪文を覚えた戦闘の間）で、入力を捨てる時間（M3 の T4） */
export const LONG_INPUT_GUARD_MS = 1200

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
