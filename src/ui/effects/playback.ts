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
  // 仲間の スキル（M19 の D7）：使った子が光る → 名前と スキル（読める長さ）。ため が きいた・消えた
  skill: 1400,
  preparedHit: 700,
  preparedLost: 800,
  // 敵の得意で「いまひとつ…」・得意が分かった（N13）
  resisted: 800,
  favoriteRevealed: 1100,
  // 知恵比べ（D9）：あと ○問・まいった・仲間に なった
  tutorialPoint: 900,
  tutorialGiveUp: 1200,
  joined: 1600,
  // 単発の通常攻撃
  attack: 900,
  // 旧来の単独演出。連撃では attackSequence の長さを使う
  attackNext: 550,
  weaknessHit: 900,
  weaknessRevealed: 1100,
  // 敵の一撃・強い攻撃・全体攻撃は、文字送りも含めた長さに enemyScale を掛ける
  enemyAttack: 1000,
  // ボスが ちからを ためる（赤い気が集まる）→ 次の番に つよい こうげき（大きなゆれ）。たてで防ぐ（M15 の D2）
  enemyCharge: 1300,
  enemyStrong: 1200,
  // 全体攻撃（全員の顔が揺れる）・かばった・気絶した（D5）
  sweep: 1200,
  // 全体攻撃の予告（読ませる。M19、いその決定 2026-12-11）
  sweepWarning: 1300,
  covered: 900,
  fainted: 1000,
  shieldBlock: 1200,
  shieldCast: 1000,
  yobinaoshi: 900,
  heal: 900,
  miyaburu: 1100,
  futatsukeshi: 800,
  betsunomichi: 900,
  // M24：あったか スープ・いろりばた で起きた・ふんばった（読める長さ）
  soup: 1000,
  revived: 1000,
  endured: 1100,
  // M25：サービス もんだい
  saabisu: 1000,
  // M26：こうたい（だれと だれが 入れ替わったかを読める長さ）
  koutai: 1200,
  // M27：えらびぼし（どの ジャンルを 何に 替えたかを読める長さ）
  erabiboshi: 1200,
  // M28：みとおし（だれに どれくらい 来るかを読める長さ）
  mitooshi: 1400,
  wakeai: 1000,
  shionoaizu: 1100,
  // ボスが つぶれて消える（ザコは結果表示で倒れている）
  playerDefeated: 1000,
}

/** 飛ばせるまでの最低時間（手応えの中心の cue。D10） */
export const MIN_MS: Readonly<Partial<Record<CueKind, number>>> = {
  weaknessHit: 600,
  weaknessRevealed: 600,
  preparedHit: 600,
  bossAppear: 600,
  // スキルの名前と、仲間になった知らせは、連打で読み飛ばさない
  skill: 800,
  joined: 1000,
  // つよい こうげき・全体攻撃の予告は、連打で読み飛ばさない
  enemyCharge: 700,
  sweepWarning: 700,
}

/**
 * 読ませる cue。prefers-reduced-motion でも長さを縮めない（縮めるのは動きだけ。M3 の T8）。
 * 手応えの中心（こうかばつぐん・ため の攻撃・ダメージの数）も縮めない（M9 の C3・D5。実装レビューの必須）
 */
const READING: ReadonlySet<CueKind> = new Set<CueKind>([
  // 道中は動きを止めても、絵と文を同じ長さで出す（M10 の D2）
  ...FIELD_CUES,
  // ボスの登場の「ため」（T3）
  'bossAppear',
  'weaknessHit',
  'weaknessRevealed',
  'preparedHit',
  'skill',
  'joined',
  // ためる攻撃・全体攻撃の予告（読ませる）
  'enemyCharge',
  'sweepWarning',
  // ダメージの数を出す
  'attack',
  'attackNext',
])

/** 再生が始まってから、タップを受け付けない時間（回答の連打で最初の手応えを消さない） */
export const SKIP_LOCK_MS = 500
/** 場面が切り替わった直後に、入力を捨てる時間（連打の2回目が次の画面のボタンに当たらないように） */
export const INPUT_GUARD_MS = 400
/** prefers-reduced-motion のときの、長さの倍率 */
const REDUCED_RATE = 0.6

/** 文字送りの cue で、全文が出てから読む時間の下限 */
const AFTER_TYPED_MS = 300

/** ため（2ばい・ほしあげ）の乗った攻撃（大きな斬り線 → 大きなダメージの数）。ふつうの攻撃より長い */
export const PREPARED_ATTACK_MS = 1200
/** ため の乗った攻撃の、2匹目から */
export const PREPARED_NEXT_MS = 800

/** cue の長さ。文字送りの cue は、全文が出てから少し読める長さより短くしない（M9 の D3） */
export function cueDuration(
  kind: CueKind,
  reducedMotion: boolean,
  text?: string,
  attackKind?: AttackKind | null,
): number {
  const strong = attackKind !== undefined && attackKind !== null && attackKind !== 'normal'
  const ms =
    kind === 'attack' && strong
      ? PREPARED_ATTACK_MS
      : kind === 'attackNext' && strong
        ? PREPARED_NEXT_MS
        : CUE_MS[kind]
  const base = reducedMotion && !READING.has(kind) ? Math.round(ms * REDUCED_RATE) : ms
  if (text === undefined) return base
  return Math.max(base, typeDurationMs(text, reducedMotion) + AFTER_TYPED_MS)
}

/**
 * 途中でジャンル・答えを押してよい cue（スキル・呪文を使った知らせだけ。押したら残りを飛ばして行動を送る）。
 * 答えの二重送りの心配がないので、待たせない（いその指摘 2026-12-11「ボタンが反応しないのは地味にストレス」）
 */
const INTERRUPTIBLE: ReadonlySet<CueKind> = new Set<CueKind>([
  'skill',
  'heal',
  'miyaburu',
  'shieldCast',
  'yobinaoshi',
  'futatsukeshi',
  'betsunomichi',
  'soup',
  'saabisu',
  'koutai',
  'erabiboshi',
  'mitooshi',
  'wakeai',
  'shionoaizu',
])

/** index から後の cue が、どれも途中で押してよいものか */
export function canInterrupt(cues: readonly Cue[], index: number): boolean {
  return index < cues.length && cues.slice(index).every((c) => INTERRUPTIBLE.has(c.kind))
}

export type PlaybackState = {
  /** 再生している演出の key */
  readonly key: string
  readonly index: number
  /** 再生を始めた時刻 */
  readonly startedAt: number
  /** 今の cue を出し始めた時刻 */
  readonly cueStartedAt: number
  /** 今の攻撃で着弾した数。HP 表示だけを進め、cue の起点は変えない */
  readonly landed: number
  /** 今の cue の文を、タップで全文出した（cue が変わると false。M9 の D3） */
  readonly revealed: boolean
}

export function startPlayback(key: string, now: number): PlaybackState {
  return { key, index: 0, startedAt: now, cueStartedAt: now, landed: 0, revealed: false }
}

function durationOf(cue: Cue, reduced: boolean): number {
  if (cue.attack) return cue.attack.durationMs
  // 技の絵は倍速に合わせ、名前の文字送りと読み終える時間は守る。
  if (cue.ally)
    return Math.max(cue.ally.durationMs, typeDurationMs(cue.text, reduced) + AFTER_TYPED_MS)
  const ms = cueDuration(cue.kind, reduced, cue.text, cue.attackKind)
  // 魔王の星が着弾したあとも、余波と被弾の数字が見える長さを残す。
  const end = cue.enemyHitMs ? cue.enemyHitMs * (reduced ? 1.5 : 2) : 0
  return Math.round(Math.max(ms, end) * (cue.enemyScale ?? 1))
}

/** 着弾または cue の終わりまでの、cue の始まりからの時間 */
export function nextTickMs(state: PlaybackState, cue: Cue, reduced: boolean): number {
  if (cue.attack !== undefined)
    return cue.attack.hits[state.landed]?.impactMs ?? cue.attack.durationMs
  return durationOf(cue, reduced)
}

/** 弱点は正解や技名を出した時刻ではなく「効果抜群！」を重ねる攻撃の頭から保護する */
function minimumMs(cue: Cue): number {
  if (cue.enemyHitMs) return Math.round((cue.enemyHitMs + 120) * (cue.enemyScale ?? 1))
  return MIN_MS[cue.attack?.weakness ? 'weaknessHit' : cue.kind] ?? 0
}

/** 今の cue を飛ばしてよいか */
export function canSkip(state: PlaybackState, cues: readonly Cue[], now: number): boolean {
  const cue = cues[state.index]
  if (cue === undefined) return false
  if (now - state.startedAt < SKIP_LOCK_MS) return false
  return now - state.cueStartedAt >= minimumMs(cue)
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
  if (input.type === 'tick' && cue.attack !== undefined) {
    const elapsed = input.now - state.cueStartedAt
    if (elapsed < cue.attack.durationMs) {
      // 復帰時は既に経過した着弾まで一度で追いつく。タップならそのまま次の cue へ。
      const landed = cue.attack.hits.filter((hit) => hit.impactMs <= elapsed).length
      return { state: { ...state, landed }, done: false, skipped: null }
    }
  }
  if (input.type === 'tap') {
    if (!canSkip(state, cues, input.now)) return { state, done: false, skipped: null }
    // 文字送りの途中なら、まず全文を出すだけ（次のタップで次の cue。M9 の D3）
    const typing =
      cue.typed &&
      !state.revealed &&
      input.now - state.cueStartedAt <
        typeDurationMs(cue.text, input.reduced ?? false) * (cue.enemyScale ?? 1)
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
    // 再生済みになるまで最後の cue を残す1フレームでも、HP を攻撃前に戻さない。
    landed: nextIndex >= cues.length ? (cue.attack?.hits.length ?? 0) : 0,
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
    if (!options.skip) return sum + durationOf(cue, options.reduced)
    // 道の cue は、まとめて1回のタップで飛ばす（2つ目からは0）
    const prev = cues[i - 1]
    if (isFieldCue(cue.kind) && prev !== undefined && isFieldCue(prev.kind)) return sum
    const lock = Math.max(i === 0 ? SKIP_LOCK_MS : 0, minimumMs(cue))
    const typing = cue.typed && typeDurationMs(cue.text, options.reduced) > 0
    const taps = (typing ? 2 : 1) * TAP_INTERVAL_MS
    return sum + Math.max(lock, taps)
  }, 0)
}
