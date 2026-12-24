// BGM の曲（M11 の D2・D4）。純粋なデータ。
// 第13〜16章の道中は専用の録音。以下の楽譜はこのリポジトリで新しく書いた。
// 雰囲気は王道のファンタジー RPG（ユーザーの指示）：旅立ちのファンファーレのタイトル、行進の地図、はずむ森（道中）、
// 速い刻みの戦闘、激しいボス、達成感のクリア。すべて 4/4 拍子。

import type { InstrumentId } from './instruments.ts'
import { chordPart, joinParts, stretch, thirdBelow, transpose } from './score.ts'

export const SCORE_IDS = [
  'title',
  'map',
  'forest',
  'cave',
  'ruins',
  'fruit',
  'snow',
  'festival',
  'factory',
  'observatory',
  'library',
  'volcano',
  'seatemple',
  'toyland',
  'battle',
  'boss',
  'clear',
  'stageClear',
  'home',
  'meet',
  'bond',
] as const
export type ScoreId = (typeof SCORE_IDS)[number]
export const RECORDING_IDS = ['skytemple', 'ice', 'darkforest', 'castle'] as const
export type RecordingId = (typeof RECORDING_IDS)[number]
export const TRACK_IDS = [...SCORE_IDS, ...RECORDING_IDS] as const
export type TrackId = (typeof TRACK_IDS)[number]

export type PartDef = {
  readonly inst: InstrumentId
  /** 音量（0〜1。曲の中での釣り合い） */
  readonly gain: number
  readonly notes: string
}

export type TrackDef = {
  /** 1分あたりの拍（4分音符）の数 */
  readonly bpm: number
  /** 1小節の刻みの数（8 なら 8分音符） */
  readonly stepsPerBar: number
  /** 小節の数（前奏を含む） */
  readonly bars: number
  /** 前奏の小節の数（最初の1回だけ鳴り、2周目からはその後をくり返す。なければ 0） */
  readonly introBars?: number
  /** ほかの曲と比べた大きさ（なければ 1。物語の後ろで控えめに鳴らす曲だけ下げる） */
  readonly level?: number
  /** 入りの長さ（秒。なければ player.ts の決まり）。画面と同時に頭から鳴らす曲は短く、静かな曲は長く */
  readonly fadeIn?: number
  /** 前の曲が消えてから入る（静かな場面の曲。前の曲の尾と和音が重なって、ドンと聞こえないように） */
  readonly afterPrevious?: boolean
  /** 1回だけ鳴らす短い曲（くり返さない。余韻は頭に重ねず、後ろに残す。鳴り終わったら BgmChoice の after の曲へ） */
  readonly once?: boolean
  readonly parts: readonly PartDef[]
}

/** 1小節の拍の数（4/4） */
export const BEATS_PER_BAR = 4

function barSeconds(track: TrackDef): number {
  return (BEATS_PER_BAR * 60) / track.bpm
}

/** 前奏の長さ（秒。ループの頭の位置） */
export function introSeconds(track: TrackDef): number {
  return (track.introBars ?? 0) * barSeconds(track)
}

/** くり返す部分の長さ（秒） */
export function loopSeconds(track: TrackDef): number {
  return (track.bars - (track.introBars ?? 0)) * barSeconds(track)
}

/** 前奏とくり返す部分を合わせた長さ（秒） */
export function totalSeconds(track: TrackDef): number {
  return track.bars * barSeconds(track)
}

/** 1刻みの長さ（秒） */
export function stepSeconds(track: TrackDef): number {
  return (BEATS_PER_BAR * 60) / track.bpm / track.stepsPerBar
}

/** n 小節の休み */
function rest(bars: number, stepsPerBar: number): string {
  return Array.from({ length: bars }, () => Array(stepsPerBar).fill('.').join(' ')).join(' | ')
}

const S = 8

// ---- タイトル：はじまりの大地（ニ長調・116bpm）。壮大さを軸に（M11 でユーザーの指示で書き直した 4回目）：
// 旋律は長くのばす大きな音と大きな跳躍。ホルンと金管に、弦を1オクターブ下で重ねる。16分音符のハープが上下に流れ続ける。
// 長調の外の和音（B♭ → C）を経て主和音（D）に戻るところが見せ場（最高音、シンバル、金管の和音、ティンパニの連打）。
// 前奏の2小節（付点の呼びかけとティンパニの連打）は最初の1回だけ。参考の作品の旋律は写していない ----
const T = 16
const TITLE_PROG = 'D | A | D | Bm | G | A | D | F#m | G | A | Bb | C | D | Bm | Em | G | A | A'
const TITLE_LEAD = joinParts(
  // 前奏：堂々とした付点の呼びかけ → 属和音へ
  'A4 - - A4 D5 - - - F#5 - - F#5 A5 - - -',
  'E6 - - - C#6 - - - A5 - - - - - - -',
  // 主題（8分音符で書いて16分の格子に広げる）
  stretch(
    joinParts(
      'D5 - - - A5 - F#5 A5',
      'D6 - - - - - C#6 B5',
      'B5 - - A5 G5 - D5 -',
      'E5 - - - - - . .',
      'F#5 - - - A5 - D6 -',
      'C#6 - - - - - B5 A5',
      'B5 - - - D6 - - B5',
      'A5 - - - - - . .',
      'D6 - - - F6 - - D6',
      'E6 - - - - - C6 -',
      'F#6 - - - - - - -',
      'D6 - - - B5 - - -',
      'G5 - - - B5 - E6 -',
      'D6 - - - - - B5 -',
      'C#6 - - - E6 - - -',
      'A5 - - - - - . .',
    ),
    2,
  ),
)
const TITLE: TrackDef = {
  bpm: 116,
  stepsPerBar: T,
  bars: 18,
  introBars: 2,
  parts: [
    { inst: 'horn', gain: 0.4, notes: TITLE_LEAD },
    { inst: 'brass', gain: 0.26, notes: TITLE_LEAD },
    // 弦が1オクターブ下で旋律を支える
    { inst: 'strings', gain: 0.22, notes: transpose(TITLE_LEAD, -12) },
    {
      inst: 'strings',
      gain: 0.14,
      notes: chordPart(TITLE_PROG, T, 'chord - - - - - - - - - - - - - - -', 3),
    },
    // 16分音符のハープが上下に流れる
    {
      inst: 'harp',
      gain: 0.17,
      notes: chordPart(TITLE_PROG, T, '1 3 5 8 10 12 10 8 5 8 10 12 10 8 5 3', 3),
    },
    {
      inst: 'bass',
      gain: 0.38,
      notes: chordPart(TITLE_PROG, T, '1 - - - - - - - 1 - - - 5 - - -', 2),
    },
    // 見せ場の金管の和音（B♭ → C → D）
    {
      inst: 'brass',
      gain: 0.18,
      notes: joinParts(
        rest(10, T),
        chordPart('Bb | C | D', T, 'chord - - - - - - - chord - - - - - - -', 3),
        rest(5, T),
      ),
    },
    {
      inst: 'timpani',
      gain: 0.45,
      notes: joinParts(
        'D2 - - D2 D2 - - - D2 - - D2 D2 - - -',
        'A1 A1 A1 A1 A1 A1 A1 A1 A1 A1 A1 A1 A1 A1 - -',
        'D2 - - - - - - - . . . . . . . .',
        rest(2, T),
        '. . . . . . . . A1 A1 A1 A1 A1 A1 A1 A1',
        'D2 - - - - - - - . . . . . . . .',
        rest(2, T),
        '. . . . . . . . A1 A1 A1 A1 A1 A1 A1 A1',
        'Bb1 - - - - - - - . . . . . . . .',
        'C2 - - - - - - - C2 C2 C2 C2 C2 C2 C2 C2',
        'D2 - - - - - - - . . . . . . . .',
        rest(4, T),
        'A1 A1 A1 A1 A1 A1 A1 A1 A1 A1 A1 A1 A1 A1 - -',
      ),
    },
    {
      inst: 'drums',
      gain: 0.28,
      notes: joinParts(
        'c . . . . . . . . . . . . . . .',
        '. . . . . . . . s s s s s s s s',
        'c . . . . . . . k . . . . . . .',
        repeatBar('k . . . . . . . k . . . . . s .', 2),
        'k . . . . . . . s s s s s s s s',
        'c . . . . . . . k . . . . . . .',
        repeatBar('k . . . . . . . k . . . . . s .', 2),
        'k . . . . . . . s s s s s s s s',
        'c . . . . . . . k . . . . . . .',
        'k . . . . . . . s s s s s s s s',
        'c . . . . . . . k . . . . . . .',
        repeatBar('k . . . . . . . k . . . . . s .', 4),
        'k . . . . . . . s s s s s s s s',
      ),
    },
    {
      inst: 'celesta',
      gain: 0.12,
      notes: joinParts(
        rest(5, T),
        '. . . . . . . . A5 . C#6 . E6 . A6 .',
        rest(3, T),
        '. . . . . . . . A5 . C#6 . E6 . A6 .',
        rest(8, T),
      ),
    },
  ],
}

// ---- 地図：旅の途中（ト長調。軽い行進） ----
const MAP_PROG = 'G | Em | C | D | G | Em | Am D | G | C | D | Bm | Em | C | D | Am | D7'
const MAP: TrackDef = {
  bpm: 108,
  stepsPerBar: S,
  bars: 16,
  parts: [
    {
      inst: 'oboe',
      gain: 0.45,
      notes: joinParts(
        'D5 - G5 - B5 - A5 G5',
        'E5 - - - G5 - - -',
        'E5 - G5 - C6 - B5 A5',
        'A5 - - - F#5 - - -',
        'D5 - G5 - B5 - G5 -',
        'E6 - D6 - B5 - G5 -',
        'A5 - C6 - F#5 - A5 -',
        'G5 - - - - - . .',
        rest(8, S),
      ),
    },
    {
      inst: 'flute',
      gain: 0.48,
      notes: joinParts(
        rest(8, S),
        'E5 - - G5 C6 - - -',
        'D6 - - C6 A5 - - -',
        'B5 - - A5 F#5 - D5 -',
        'G5 - - F#5 E5 - - -',
        'C6 - B5 - A5 - G5 -',
        'F#5 - G5 - A5 - D5 -',
        'C6 - - - A5 - E5 -',
        'A5 - - - F#5 - E5 -',
      ),
    },
    { inst: 'pizz', gain: 0.32, notes: chordPart(MAP_PROG, S, '1 . 5 . 8 . 5 .', 3) },
    { inst: 'bass', gain: 0.36, notes: chordPart(MAP_PROG, S, '1 - - - 5 - - -', 2) },
    { inst: 'strings', gain: 0.12, notes: chordPart(MAP_PROG, S, 'chord - - - chord - - -', 3) },
    { inst: 'drums', gain: 0.28, notes: repeatBar('k . h . s . h .', 16) },
  ],
}

// ---- 森：森の冒険（イ短調。はずむが、急かさない中くらいのテンポ。問題を考える間ずっと流れる） ----
const FOREST_PROG = 'Am | F | G | C | Am | F | G | E | F | G | Em | Am | Dm | G | C | E'
const FOREST: TrackDef = {
  bpm: 104,
  stepsPerBar: S,
  bars: 16,
  parts: [
    {
      inst: 'flute',
      gain: 0.48,
      notes: joinParts(
        'A4 - C5 E5 - - D5 C5',
        'D5 - C5 A4 - - . .',
        'B4 - D5 G5 - - F5 E5',
        'E5 - - D5 C5 - - -',
        'A4 - C5 E5 - - A5 G5',
        'F5 - E5 C5 - - A4 C5',
        'D5 - - - G5 - F5 D5',
        'E5 - - - G#4 - B4 -',
        'C5 - - A4 F5 - - -',
        'D5 - - B4 G5 - - -',
        'E5 - G5 - B5 - A5 G5',
        'A5 - - - E5 - - -',
        'F5 - E5 - D5 - A4 -',
        'B4 - C5 - D5 - G5 -',
        'E5 - - - C5 - E5 G5',
        'B4 - - - G#4 - - -',
      ),
    },
    { inst: 'harp', gain: 0.18, notes: chordPart(FOREST_PROG, S, '1 5 8 5 10 5 8 5', 3) },
    { inst: 'bass', gain: 0.38, notes: chordPart(FOREST_PROG, S, '1 . . 1 . . 5 .', 2) },
    { inst: 'strings', gain: 0.11, notes: chordPart(FOREST_PROG, S, 'chord - - - - - - -', 3) },
    { inst: 'drums', gain: 0.26, notes: repeatBar('k . h k s . h .', 16) },
  ],
}

// ---- 洞窟：海辺のほら穴（ニ短調・96bpm。M16 の D5）。ゆったりした波のうねり（ハープの上り下りの分散和音）、
// ときどき落ちるしずく（チェレスタの高い1音）。ソの和音（長調）で、短調の中に少しふしぎな明るさ。
// 森（イ短調・104bpm・はずむ）より遅く、刻みを減らして、考える間の邪魔をしない ----
const CAVE_PROG = 'Dm | Bb | C | Dm | Dm | G | Bb | A | F | C | Dm | Bb | Gm | C | A | A'
const CAVE: TrackDef = {
  bpm: 96,
  stepsPerBar: S,
  bars: 16,
  parts: [
    {
      inst: 'flute',
      gain: 0.44,
      notes: joinParts(
        'A4 - - D5 F5 - E5 D5',
        'D5 - - - F5 - - -',
        'E5 - - G5 - - E5 C5',
        'D5 - - - - - . .',
        'A4 - - D5 F5 - A5 -',
        'B5 - - - G5 - D5 -',
        'F5 - - D5 Bb4 - D5 -',
        'E5 - - - C#5 - - -',
        'C5 - - F5 A5 - - -',
        'G5 - - E5 C5 - - -',
        'F5 - - E5 D5 - A4 -',
        'D5 - - - Bb4 - - -',
        'G4 - Bb4 - D5 - G5 -',
        'E5 - - - G5 - - -',
        'A5 - - - E5 - C#5 -',
        'A4 - - - - - . .',
      ),
    },
    {
      // しずく：小節の後ろの方に、ときどき高い1音
      inst: 'celesta',
      gain: 0.2,
      notes: joinParts(
        '. . . . . . A6 .',
        rest(1, S),
        '. . . . . . G6 .',
        rest(1, S),
        '. . . . . . D6 .',
        '. . . . . B6 . .',
        rest(1, S),
        '. . . . . . E6 .',
        '. . . . . . C6 .',
        rest(1, S),
        '. . . . . . A6 .',
        '. . . . F6 . . .',
        rest(1, S),
        '. . . . . . G6 .',
        rest(1, S),
        '. . . . . . E6 .',
      ),
    },
    { inst: 'harp', gain: 0.2, notes: chordPart(CAVE_PROG, S, '1 5 8 10 12 10 8 5', 3) },
    { inst: 'bass', gain: 0.36, notes: chordPart(CAVE_PROG, S, '1 - - - - - 5 -', 2) },
    { inst: 'strings', gain: 0.13, notes: chordPart(CAVE_PROG, S, 'chord - - - - - - -', 3) },
    { inst: 'drums', gain: 0.18, notes: repeatBar('k . . . h . . .', 16) },
  ],
}

// ---- 遺跡：照りつける砂漠の古い遺跡（ホ短調・100bpm。M17 の D5）。和声的短音階のレ♯と、半音上のファの和音で
// 少し異国ふうに。旋律はオーボエ、伴奏は乾いたピチカートと軽い打楽器（はずむが乾いた音）、4小節ごとに遠くで
// チェレスタが光る（古い遺跡の神秘）。森（イ短調・104bpm・フルート）・洞窟（ニ短調・96bpm・ハープ）と音色と調を変えた ----
const RUINS_PROG = 'Em | C | B | Em | Am | Em | F | B | Em | D | C | B | Am | F | B | B'
const RUINS: TrackDef = {
  bpm: 100,
  stepsPerBar: S,
  bars: 16,
  parts: [
    {
      inst: 'oboe',
      gain: 0.42,
      notes: joinParts(
        'E5 - - F5 E5 - D#5 E5',
        'G5 - - F5 E5 - - -',
        'D#5 - - E5 F#5 - - -',
        'E5 - - - B4 - - -',
        'A4 - C5 - E5 - - D5',
        'C5 - B4 - G4 - - -',
        'F4 - A4 - C5 - B4 A4',
        'B4 - - - - - . .',
        'B4 - E5 - G5 - - F#5',
        'F#5 - - E5 D5 - - -',
        'E5 - G5 - E5 - C5 -',
        'D#5 - - - F#5 - - -',
        'A5 - - G5 F5 - E5 -',
        'F5 - - E5 C5 - A4 -',
        'B4 - C5 - D#5 - F#5 -',
        'E5 - - - D#5 - - -',
      ),
    },
    {
      // 遠くの光：4小節ごとに、高い音が2つ
      inst: 'celesta',
      gain: 0.16,
      notes: joinParts(
        rest(3, S),
        '. . . . B6 . E6 .',
        rest(3, S),
        '. . . . F6 . D#6 .',
        rest(3, S),
        '. . . . G6 . B6 .',
        rest(3, S),
        '. . . . F#6 . D#6 .',
      ),
    },
    { inst: 'pizz', gain: 0.22, notes: chordPart(RUINS_PROG, S, '1 . 5 . 8 . 5 3', 3) },
    { inst: 'bass', gain: 0.36, notes: chordPart(RUINS_PROG, S, '1 - . 1 . . 5 .', 2) },
    { inst: 'strings', gain: 0.1, notes: chordPart(RUINS_PROG, S, 'chord - - - - - - -', 3) },
    { inst: 'drums', gain: 0.22, notes: repeatBar('k . h k . h s h', 16) },
  ],
}

// ---- 果物の島：明るい南の島（ヘ長調・108bpm。M23 の D6）。旋律はフルート、1オクターブ上にチェレスタを重ねて
// スチールパンのような きらきらした音に。伴奏は裏拍で鳴るハープと、はずむベース、軽い打楽器。
// 森（イ短調）・洞窟（ニ短調）・遺跡（ホ短調）と違って、はじめての長調の道中。ソ（G）の和音で少し晴れやかに ----
const FRUIT_PROG = 'F | Bb | C | F | Dm | Bb | G | C | F | Am | Bb | F | Dm | G | C | C'
const FRUIT_MELODY = joinParts(
  'A4 - C5 F5 - - A5 -',
  'G5 - F5 D5 - - Bb4 -',
  'C5 - E5 G5 - - C6 -',
  'A5 - - G5 F5 - - -',
  'F5 - A5 - D5 - F5 -',
  'D5 - F5 - Bb5 - A5 G5',
  'B4 - D5 - G5 - F5 E5',
  'E5 - - - G5 - . .',
  'C6 - - A5 F5 - A5 -',
  'E5 - - C5 A4 - C5 E5',
  'D5 - F5 - Bb5 - - A5',
  'A5 - - - F5 - - -',
  'D5 - F5 A5 - - C6 -',
  'B5 - - G5 D5 - - -',
  'C5 - E5 - G5 - Bb5 -',
  'C6 - - - - - . .',
)
const FRUIT: TrackDef = {
  bpm: 108,
  stepsPerBar: S,
  bars: 16,
  parts: [
    { inst: 'flute', gain: 0.4, notes: FRUIT_MELODY },
    { inst: 'celesta', gain: 0.14, notes: transpose(FRUIT_MELODY, 12) },
    { inst: 'harp', gain: 0.2, notes: chordPart(FRUIT_PROG, S, '. 5 8 . 10 . 8 5', 3) },
    { inst: 'bass', gain: 0.38, notes: chordPart(FRUIT_PROG, S, '1 . . 5 1 . 5 .', 2) },
    { inst: 'strings', gain: 0.09, notes: chordPart(FRUIT_PROG, S, 'chord - - - - - - -', 3) },
    { inst: 'drums', gain: 0.22, notes: repeatBar('k . h s . k s h', 16) },
  ],
}

// ---- 雪山の村：雪の夜の あたたかい村（ト長調・100bpm。M24 の D6）。旋律はオーボエ、1オクターブ上にチェレスタを重ねて
// 雪の結晶のような きらきらした音に。伴奏はピチカートの分散和音と、ゆったりした弦、そりの鈴（ハイハットの刻み）。
// 果物の島（ヘ長調）の明るさより、しっとり あたたかく。くり返しは 16小節で 38.4 秒 ----
const SNOW_PROG = 'G | D | Em | C | G | Bm | C | D | Em | C | G | D | C | Am | D7 | D'
const SNOW_MELODY = joinParts(
  'D5 - G5 - B5 - A5 G5',
  'F#5 - - - A5 - D5 -',
  'E5 - G5 - B5 - - A5',
  'G5 - - E5 C5 - - -',
  'D5 - G5 - B5 - G5 -',
  'B5 - - A5 F#5 - D5 -',
  'E5 - G5 - C6 - B5 A5',
  'A5 - - - - - . .',
  'G5 - - F#5 E5 - B4 -',
  'C5 - E5 - G5 - - E5',
  'D5 - - B4 G4 - B4 D5',
  'A4 - - - F#5 - - -',
  'E5 - G5 - C6 - - B5',
  'A5 - - E5 C5 - A4 -',
  'D5 - F#5 - A5 - C6 -',
  'B5 - - - A5 - . .',
)
const SNOW: TrackDef = {
  bpm: 100,
  stepsPerBar: S,
  bars: 16,
  parts: [
    { inst: 'oboe', gain: 0.36, notes: SNOW_MELODY },
    { inst: 'celesta', gain: 0.16, notes: transpose(SNOW_MELODY, 12) },
    { inst: 'pizz', gain: 0.22, notes: chordPart(SNOW_PROG, S, '1 5 8 5 10 5 8 5', 3) },
    { inst: 'bass', gain: 0.32, notes: chordPart(SNOW_PROG, S, '1 - - - 5 - - -', 2) },
    { inst: 'strings', gain: 0.12, notes: chordPart(SNOW_PROG, S, 'chord - - - - - - -', 3) },
    { inst: 'drums', gain: 0.16, notes: repeatBar('k h h h . h h h', 16) },
  ],
}

// ---- お祭りの町：祭りばやし（ニ長調・120bpm。M25）。旋律は D・E・F#・A・B の5つの音だけで書き（祭りの笛の音階に寄せる）、
// フルートが篠笛のように細かく動く。伴奏はピチカートの刻み、大太鼓と小太鼓で「ドン ドン カッ」、ハイハットを鉦のように。
// 雪山の村のしっとりした曲から、にぎやかに明るく。くり返しは 16小節で 32 秒 ----
const FESTIVAL_PROG = 'D | D | G | D | Bm | G | A | A | D | D | G | Em | Bm | G | A | D'
const FESTIVAL_MELODY = joinParts(
  'D5 E5 F#5 A5 - B5 A5 F#5',
  'A5 - B5 A5 F#5 E5 D5 -',
  'B4 D5 E5 - D5 B4 D5 E5',
  'F#5 - - E5 D5 - . .',
  'B5 - A5 B5 D6 - B5 A5',
  'B5 A5 F#5 - E5 D5 E5 -',
  'E5 - F#5 A5 - E5 F#5 E5',
  'A5 - - - - - . .',
  'D6 - B5 A5 - B5 D6 -',
  'E6 - D6 B5 A5 - F#5 A5',
  'B5 - D6 - B5 A5 B5 -',
  'E5 - F#5 E5 D5 - B4 -',
  'D5 - F#5 - B5 - A5 F#5',
  'B5 - - A5 B5 - D6 -',
  'E6 - D6 - B5 A5 F#5 E5',
  'D5 - - - - - . .',
)
const FESTIVAL: TrackDef = {
  bpm: 120,
  stepsPerBar: S,
  bars: 16,
  parts: [
    { inst: 'flute', gain: 0.42, notes: FESTIVAL_MELODY },
    { inst: 'pizz', gain: 0.2, notes: chordPart(FESTIVAL_PROG, S, '1 . 8 . 5 . 8 .', 3) },
    { inst: 'bass', gain: 0.36, notes: chordPart(FESTIVAL_PROG, S, '1 . 1 . 5 . 1 .', 2) },
    { inst: 'strings', gain: 0.08, notes: chordPart(FESTIVAL_PROG, S, 'chord - - - - - - -', 3) },
    { inst: 'drums', gain: 0.3, notes: repeatBar('k . k h s . k h', 16) },
  ],
}

// ---- からくり工場：歯車と蒸気の工場（ニ短調・ドリア寄り・100bpm。M26）。いその指摘（2026-12-17）で書き直した：
// 前の版（変ロ長調・チェレスタの刻み・はずむ付点の旋律）は「子どもっぽい・遊園地のよう」だった。
// 低いチェロの8分の刻みをピストンのように休まず鳴らし、ティンパニを1拍目と3拍目に打ってハンマーに、ピチカートの裏の刻みを
// 歯車に、ハイハットを蒸気に寄せる。旋律は金管で低めに、どっしりと。Dm と G（ドリアの明るい和音）の行き来で、暗すぎない
// 働く場所の力強さを出す。くり返しは 16小節で 約38 秒 ----
const FACTORY_PROG = 'Dm | G | Dm | G | Bb | C | Dm | Dm | F | C | Gm | Dm | Bb | C | A | Dm'
const FACTORY_MELODY = joinParts(
  'D5 - - A4 D5 - F5 -',
  'E5 - D5 - B4 - G4 -',
  'A4 - - D5 F5 - A5 -',
  'G5 - - - - - . .',
  'F5 - D5 - Bb4 - D5 -',
  'E5 - G5 - C5 - E5 -',
  'D5 - - - A4 - D5 -',
  'D5 - - - - - . .',
  'C5 - - F5 A5 - G5 F5',
  'E5 - - - G5 - - -',
  'D5 - - G4 Bb4 - D5 -',
  'F5 - E5 - D5 - - -',
  'F5 - - D5 F5 - Bb5 -',
  'G5 - - E5 G5 - C6 -',
  'C#6 - - - A5 - E5 -',
  'D5 - - - - - . .',
)
const FACTORY: TrackDef = {
  bpm: 100,
  stepsPerBar: S,
  bars: 16,
  parts: [
    { inst: 'brass', gain: 0.36, notes: FACTORY_MELODY },
    { inst: 'cello', gain: 0.32, notes: chordPart(FACTORY_PROG, S, '1 1 5 1 1 1 5 1', 2) },
    { inst: 'pizz', gain: 0.16, notes: chordPart(FACTORY_PROG, S, '. 8 . 5 . 8 . 5', 3) },
    { inst: 'timpani', gain: 0.36, notes: chordPart(FACTORY_PROG, S, '1 . . . 1 . . .', 2) },
    { inst: 'strings', gain: 0.08, notes: chordPart(FACTORY_PROG, S, 'chord - - - - - - -', 3) },
    { inst: 'drums', gain: 0.3, notes: repeatBar('k . s h k . s h', 16) },
  ],
}

// ---- 星の天文台：静かで広い夜空（変ホ長調・100bpm。M27 の D7）。打楽器は入れない。
// ハープとチェレスタの高い分散和音を星のまたたきに、チェロの低い長い音を夜の広さに、旋律はホルンで2分音符を中心にゆったりと。
// ヘ（F）の長和音（変ホ長調の中では外の A の音）で、夜空の澄んだ明るさを出す。工場（刻み・金管）・お祭り（太鼓・笛）と分け、
// はずむ音型を使わない。くり返しは 16小節で 38.4 秒 ----
const OBSERVATORY_PROG =
  'Eb | F | Cm | Ab | Eb | F | Gm | Bb | Ab | Bb | Gm | Cm | Ab | F | Bbsus4 | Bb'
const OBSERVATORY_MELODY = joinParts(
  'G4 - - - Bb4 - - -',
  'A4 - - - C5 - - -',
  'G4 - - - - - Eb5 -',
  'C5 - - - - - . .',
  'Bb4 - - - Eb5 - - -',
  'F5 - - - A4 - C5 -',
  'D5 - - - Bb4 - - -',
  'F4 - - - - - . .',
  'Eb5 - - - C5 - - -',
  'D5 - - - F5 - - -',
  'G5 - - - D5 - Bb4 -',
  'C5 - - - - - . .',
  'Ab4 - - - C5 - Eb5 -',
  'F5 - - - A5 - - -',
  'G5 - - - F5 - Eb5 -',
  'D5 - - - - - . .',
)
const OBSERVATORY: TrackDef = {
  bpm: 100,
  stepsPerBar: S,
  bars: 16,
  fadeIn: 2.5,
  parts: [
    { inst: 'horn', gain: 0.3, notes: OBSERVATORY_MELODY },
    { inst: 'harp', gain: 0.2, notes: chordPart(OBSERVATORY_PROG, S, '1 5 8 10 12 10 8 5', 4) },
    { inst: 'celesta', gain: 0.09, notes: chordPart(OBSERVATORY_PROG, S, '. 10 . 12 . 10 . 8', 4) },
    { inst: 'cello', gain: 0.3, notes: chordPart(OBSERVATORY_PROG, S, '1 - - - - - - -', 2) },
    { inst: 'strings', gain: 0.1, notes: chordPart(OBSERVATORY_PROG, S, 'chord - - - - - - -', 3) },
  ],
}

// ---- 魔法の図書館：静かで知的、少し不思議（ニ短調。オーボエの旋律、ピチカートの低音はページをめくる足取り、
// チェレスタの きらめき。M28。天文台〔変ホ長調・ホルンとハープの広い響き〕と分けて、短調・木管・はじく音にした） ----
const LIBRARY_PROG =
  'Dm | Bb | Gm | A | Dm | F | Gm7 | A | Bb | C | Am | Dm | Gm | Bbmaj7 | Asus4 | A'
const LIBRARY_MELODY = joinParts(
  'A4 - - - D5 - F5 -',
  'E5 - D5 - - - . .',
  'Bb4 - - - D5 - G5 -',
  'F5 - E5 - C#5 - - -',
  'D5 - - - F5 - A5 -',
  'G5 - F5 - C5 - - -',
  'D5 - - - F5 - E5 -',
  'C#5 - - - - - . .',
  'D5 - - - F5 - Bb5 -',
  'A5 - G5 - E5 - - -',
  'C5 - - - E5 - A5 -',
  'F5 - - - - - . .',
  'G5 - - - Bb5 - A5 -',
  'F5 - - - D5 - A4 -',
  'D5 - - - E5 - - -',
  'C#5 - - - - - . .',
)
const LIBRARY: TrackDef = {
  bpm: 104,
  stepsPerBar: S,
  bars: 16,
  fadeIn: 2.5,
  parts: [
    { inst: 'oboe', gain: 0.26, notes: LIBRARY_MELODY },
    { inst: 'pizz', gain: 0.24, notes: chordPart(LIBRARY_PROG, S, '1 . 5 . 8 . 5 .', 2) },
    { inst: 'celesta', gain: 0.08, notes: chordPart(LIBRARY_PROG, S, '. . 10 . . 12 . 10', 4) },
    { inst: 'strings', gain: 0.1, notes: chordPart(LIBRARY_PROG, S, 'chord - - - - - - -', 3) },
  ],
}

// ---- 火山の谷：チェロの低い刻みとティンパニで岩場を踏みしめる足取りを作る（ト短調、M29）。
// 前半のホルンの呼びかけに、後半は高い音から答える。4小節ごとの切れ目は太鼓が次の一歩を促す ----
const VOLCANO_PROG = 'Gm | Eb | Cm | D | Gm | Bb | F | D | Eb | F | Gm | Bb | Cm | Eb | Dsus4 | D'
const VOLCANO_MELODY = joinParts(
  'G4 - . D4 G4 - Bb4 -',
  'G4 - - - . Eb4 F4 G4',
  'C5 - . G4 Eb4 - C4 -',
  'D4 - - - . . D4 F#4',
  'G4 - . D4 G4 - Bb4 -',
  'D5 - - - C5 Bb4 - -',
  'A4 - F4 - C5 - A4 -',
  'F#4 - - - . . . .',
  'G5 - - - F5 Eb5 - -',
  'C5 - . A4 C5 - F5 -',
  'D5 - - Bb4 G4 - A4 -',
  'Bb4 - - - . F4 G4 Bb4',
  'C5 - . G4 C5 - Eb5 -',
  'Bb4 - G4 - Eb4 - G4 -',
  'A4 - - - G4 - A4 -',
  'F#4 - - - . . D4 -',
)
const VOLCANO: TrackDef = {
  bpm: 112,
  stepsPerBar: S,
  bars: 16,
  parts: [
    { inst: 'horn', gain: 0.3, notes: VOLCANO_MELODY },
    { inst: 'cello', gain: 0.38, notes: chordPart(VOLCANO_PROG, S, '1 - . 5 8 - 5 .', 2) },
    { inst: 'strings', gain: 0.1, notes: chordPart(VOLCANO_PROG, S, '. . chord - - - chord -', 3) },
    { inst: 'timpani', gain: 0.32, notes: chordPart(VOLCANO_PROG, S, '1 . . . 5 . . .', 2) },
    {
      inst: 'drums',
      gain: 0.26,
      notes: repeatBar('k . h . s . h . | k . h k s . h . | k . h . s . h . | k . . k s . s s', 4),
    },
  ],
}

// おもちゃの国。ぜんまいの拍に合わせて行進する笛に、オルゴールが裏拍から答える。
const TOY_PROG = 'G | D | Em | Bm | C | G | Am | D | G | Bm | C | D | Em | C | Am | D'
const TOYLAND: TrackDef = {
  bpm: 120,
  stepsPerBar: S,
  bars: 16,
  parts: [
    {
      inst: 'oboe',
      gain: 0.26,
      notes: joinParts(
        'B4 . D5 B4 G4 - . A4',
        'F#4 A4 . D5 A4 - . .',
        'B4 . E5 B4 G4 - . A4',
        'F#4 - D4 - . . . .',
        'E4 G4 . C5 B4 - A4 .',
        'G4 . B4 D5 G5 - . .',
        'E5 - C5 A4 . E5 D5 C5',
        'A4 - - . . . . .',
        'B4 . D5 B4 G4 - A4 B4',
        'F#5 - D5 . . . . .',
        'E5 . C5 G4 E4 G4 A4 C5',
        'D5 - A4 - . . . .',
        'G4 B4 E5 . . B4 G4 .',
        'E4 G4 C5 . . E5 C5 .',
        'A4 - E5 C5 B4 A4 G4 .',
        'F#4 - A4 - . . D4 F#4',
      ),
    },
    {
      inst: 'celesta',
      gain: 0.21,
      notes: joinParts(
        rest(1, S),
        '. . . . . F#5 A5 D6',
        rest(1, S),
        '. . . . D5 F#5 B5 .',
        rest(1, S),
        '. . . . . D6 B5 G5',
        rest(1, S),
        '. . . A5 F#5 . D5 .',
        rest(1, S),
        '. . . F#5 B5 - D6 .',
        rest(1, S),
        '. . . . A5 F#5 D5 .',
        '. . . G5 E5 . . B4',
        '. . . G5 E5 . . C5',
        '. C5 . E5 . . . .',
        'D5 . F#5 A5 D6 - . .',
      ),
    },
    { inst: 'pizz', gain: 0.24, notes: chordPart(TOY_PROG, S, '1 . chord . -5 . chord .', 3) },
    { inst: 'drums', gain: 0.15, notes: repeatBar('k . h . s . h h', 16) },
  ],
}

// 海の底の神殿。ハープのうねりの上で、笛が途切れるたびに遠くからチェレスタが答える。
const TEMPLE_PROG = 'Dm | C | G | Dm | Bb | F | Gm | A | Dm | Am | G | C | Bb | Gm | A | A'
const SEATEMPLE: TrackDef = {
  bpm: 100,
  stepsPerBar: S,
  bars: 16,
  parts: [
    {
      inst: 'flute',
      gain: 0.34,
      notes: joinParts(
        '. A4 D5 - - E5 F5 -',
        'E5 - - G4 C5 - - -',
        'B4 - A4 - G4 - . .',
        '. . . . . . . .',
        '. F4 Bb4 - - C5 D5 -',
        'C5 - - A4 F4 - - -',
        '. G4 Bb4 D5 A4 - G4 -',
        '. . . . . . . .',
        'F5 - E5 D5 A4 - . .',
        'C5 - - B4 A4 - - -',
        'D5 - - G4 B4 - D5 -',
        '. . . . . . . .',
        'F5 - D5 - Bb4 - . .',
        'D5 - - C5 Bb4 - G4 -',
        'A4 - E5 - C#5 - - -',
        '. . . . . . . .',
      ),
    },
    {
      inst: 'celesta',
      gain: 0.23,
      notes: joinParts(
        ...[
          'A5 - F5 E5 D5 - . .',
          'E5 - C#5 - A4 - . .',
          'G5 - E5 D5 C5 - . .',
          'E5 - C#5 - . A4 C#5 -',
        ].flatMap((answer) => ['. . . . . . . .', '. . . . . . . .', '. . . . . . . .', answer]),
      ),
    },
    { inst: 'harp', gain: 0.24, notes: chordPart(TEMPLE_PROG, S, '1 5 10 . 8 5 10 12', 3) },
    { inst: 'strings', gain: 0.085, notes: chordPart(TEMPLE_PROG, S, 'chord - - - - - - .', 3) },
  ],
}

// ---- 戦闘：ザコとの戦い（ホ短調。速い刻みと金管の旋律。全エリアで共通。M11 でユーザーの指示で道中の曲と分けた） ----
const BATTLE_PROG = 'Em | C | D | Em | Em | C | Am | B | C | D | Bm | Em | Am | C | D | B'
const BATTLE: TrackDef = {
  bpm: 150,
  stepsPerBar: S,
  bars: 16,
  parts: [
    {
      inst: 'brass',
      gain: 0.36,
      notes: joinParts(
        'E5 - - B4 E5 - G5 -',
        'G5 - E5 - C5 - E5 -',
        'F#5 - - D5 A5 - - -',
        'G5 - F#5 - E5 - - -',
        'B5 - - G5 E5 - B4 -',
        'C5 - E5 - G5 - C6 -',
        'B5 - A5 - E5 - C5 -',
        'D#5 - - - F#5 - - -',
        'E5 - - - G5 - - E5',
        'F#5 - - - A5 - - F#5',
        'D5 - F#5 - B5 - A5 -',
        'G5 - - - E5 - - -',
        'A4 - C5 - E5 - A5 -',
        'G5 - E5 - C5 - G4 -',
        'F#4 - A4 - D5 - F#5 -',
        'B5 - - - D#5 - F#5 -',
      ),
    },
    { inst: 'cello', gain: 0.32, notes: chordPart(BATTLE_PROG, S, '1 1 8 1 1 1 8 1', 2) },
    { inst: 'strings', gain: 0.12, notes: chordPart(BATTLE_PROG, S, 'chord - - - chord - - -', 3) },
    {
      inst: 'timpani',
      gain: 0.45,
      notes: chordPart(BATTLE_PROG, S, '1 . . . . . . .', 2),
    },
    { inst: 'drums', gain: 0.32, notes: repeatBar('k h s h k k s h', 16) },
  ],
}

// ---- ボス：ぬしとの戦い（ニ短調。16分音符の低い弦の刻み、裏で打つ金管、太鼓の連打で激しく。M11 でユーザーの指示で激しくした） ----
const B16 = 16
const BOSS_PROG = 'Dm | Dm | Bb | C | Dm | Dm | Eb | A | Gm | Gm | Bb | A | Dm | Bb | Eb | A'
const BOSS: TrackDef = {
  bpm: 168,
  stepsPerBar: B16,
  bars: 16,
  parts: [
    {
      inst: 'horn',
      gain: 0.5,
      notes: stretch(
        joinParts(
          'D5 - - D5 F5 - A5 -',
          'C#6 - D6 - A5 - - -',
          'Bb5 - A5 - G5 - F5 -',
          'E5 - - - G5 - - -',
          'D5 - - D5 F5 - A5 -',
          'D6 - C6 - A5 - F5 -',
          'G5 - - - Bb5 - - -',
          'A5 - - - C#6 - E6 -',
          'D6 - - Bb5 G5 - - -',
          'A5 - Bb5 - C6 - D6 -',
          'F6 - - D6 Bb5 - - -',
          'E6 - - C#6 A5 - - -',
          'F6 - E6 - D6 - A5 -',
          'Bb5 - A5 - G5 - F5 -',
          'G5 - Bb5 - Eb6 - - -',
          'C#6 - - - E6 - - -',
        ),
        2,
      ),
    },
    {
      inst: 'cello',
      gain: 0.3,
      notes: chordPart(BOSS_PROG, B16, '1 1 8 1 1 1 8 1 1 1 8 1 5 1 8 1', 2),
    },
    {
      inst: 'brass',
      gain: 0.12,
      notes: chordPart(BOSS_PROG, B16, 'chord . . chord . . chord . . . chord . chord . . .', 4),
    },
    {
      inst: 'strings',
      gain: 0.1,
      notes: chordPart(BOSS_PROG, B16, 'chord - - - - - - - chord - - - - - - -', 3),
    },
    {
      inst: 'timpani',
      gain: 0.42,
      notes: chordPart(BOSS_PROG, B16, '1 . . . . . . . 1 . . . 1 . 1 .', 2),
    },
    { inst: 'drums', gain: 0.34, notes: repeatBar('k h k h s h k h k h k h s h s s', 16) },
  ],
}

// ---- クリア：勝利のファンファーレ（ハ長調・144bpm・3連符の格子）。
// 前奏の4小節は最初の1回だけ：駆け上がる金管 → 高い音へ → 主和音を長くのばす「到達の瞬間」（シンバル＋ティンパニの連打）。
// 主題は はずむ行進で、金管とホルンの3度の重ね、句の頭ごとにシンバル、高い音で終止。
// M11 でユーザーの指示で「クリアした感」が出るように書き直した。有名な勝利の曲の旋律やリズムの型は写さず、新しく書いた ----
const V = 12
const CLEAR_PROG = 'C | F G | G | C | C | F | G | C | Am | Dm | G | C | F | G | Em Am | Dm G'
const CLEAR_LEAD = joinParts(
  // 前奏
  'G4 C5 E5 G5 - - E5 G5 - C6 - -',
  'A5 - - C6 - - B5 - - D6 - -',
  'B5 - - D6 - - G6 - - F6 - -',
  'E6 - - - - - - - - - - -',
  // 主題
  'E5 - G5 C6 - - G5 - C6 E6 - -',
  'F6 - - E6 - D6 C6 - - A5 - -',
  'B5 - - G5 - B5 D6 - - G6 - -',
  'E6 - - - - - C6 - - . . .',
  'C6 - B5 A5 - - E5 - A5 C6 - -',
  'F6 - - E6 - - D6 - - A5 - -',
  'B5 - C6 D6 - - G5 - B5 D6 - -',
  'C6 - - - - - E6 - - G6 - -',
  'A6 - - G6 - F6 E6 - - C6 - -',
  'D6 - - B5 - D6 G6 - - F6 - -',
  'E6 - - B5 - - C6 - - E6 - -',
  'D6 - - F6 - - G6 - - B5 - -',
)
const CLEAR: TrackDef = {
  bpm: 144,
  // 前奏の駆け上がりを、頭の音から聞かせる
  fadeIn: 0.02,
  stepsPerBar: V,
  bars: 16,
  introBars: 4,
  parts: [
    { inst: 'brass', gain: 0.38, notes: CLEAR_LEAD },
    // 3度下の重ね（祝う感じ）
    { inst: 'horn', gain: 0.3, notes: thirdBelow(CLEAR_LEAD) },
    // 裏で打つ和音（2拍目と4拍目、跳ねて）。前奏の終わりは のばす
    {
      inst: 'brass',
      gain: 0.14,
      notes: joinParts(
        chordPart('C | F G | G', V, '. . . chord - . . . . chord . chord', 4),
        'C4+E4+G4+C5 - - - - - - - - - - -',
        chordPart(
          'C | F | G | C | Am | Dm | G | C | F | G | Em Am | Dm G',
          V,
          '. . . chord - . . . . chord . chord',
          4,
        ),
      ),
    },
    { inst: 'pizz', gain: 0.32, notes: chordPart(CLEAR_PROG, V, '1 . . 8 . -5 5 . . 8 . 5', 2) },
    { inst: 'bass', gain: 0.3, notes: chordPart(CLEAR_PROG, V, '1 - . . . . 5 - . . . .', 2) },
    {
      inst: 'strings',
      gain: 0.14,
      notes: chordPart(CLEAR_PROG, V, 'chord - - - - - chord - - - - -', 3),
    },
    {
      inst: 'timpani',
      gain: 0.45,
      notes: joinParts(
        'C2 . . . . . C2 . C2 C2 - -',
        'F1 - - - - - G1 . G1 G1 - -',
        'G1 . . G1 . . G1 G1 G1 G1 G1 G1',
        'C2 C2 C2 C2 C2 C2 C2 C2 C2 C2 - -',
        rest(3, V),
        'C2 . . . . . . . . . . .',
        rest(3, V),
        'C2 . . . . . . . . . . .',
        rest(3, V),
        '. . . . . . G1 . G1 G1 G1 G1',
      ),
    },
    {
      inst: 'drums',
      gain: 0.3,
      notes: joinParts(
        'c . . s . s k . . s s s',
        'k . . s . s k . . s . s',
        'k . . s . s s s s s s s',
        'c . . . . . . . . s s s',
        'c . h s . h k . h s . h',
        repeatBar('k . h s . h k . h s . h', 2),
        'c . h s . h k . s s s s',
        'c . h s . h k . h s . h',
        repeatBar('k . h s . h k . h s . h', 2),
        'c . h s . h k . s s s s',
        'c . h s . h k . h s . h',
        repeatBar('k . h s . h k . h s . h', 2),
        'k . h s . h k . s s s s',
      ),
    },
    {
      inst: 'celesta',
      gain: 0.13,
      notes: joinParts(
        rest(3, V),
        '. . . G6 . . C7 . . . . .',
        rest(3, V),
        '. . . . . . G6 . . C7 . .',
        rest(3, V),
        '. . . . . . G6 . . C7 . .',
        rest(4, V),
      ),
    },
  ],
}

// ---- 家：プロローグ（M22。ニ長調・72bpm）。タイトルの主題を、オルゴールのようなチェレスタ（前半）と、低めの笛（後半）で
// ゆっくり奏でる。太鼓も金管もない。家で聞こえていた小さな旋律が、丘の上の題の所で、タイトルの曲として大きく鳴る ----
const HOME_PROG = 'D | Bm | G | A | D | F#m | G | A | Bb | C | D | Bm | Em | G | A | A'
const HOME_FIRST = joinParts(
  'D5 - - - A5 - F#5 A5',
  'D6 - - - - - C#6 B5',
  'B5 - - A5 G5 - D5 -',
  'E5 - - - - - . .',
  'F#5 - - - A5 - D6 -',
  'C#6 - - - - - B5 A5',
  'B5 - - - D6 - - B5',
  'A5 - - - - - . .',
)
const HOME_SECOND = joinParts(
  'D6 - - - F6 - - D6',
  'E6 - - - - - C6 -',
  'F#6 - - - - - - -',
  'D6 - - - B5 - - -',
  'G5 - - - B5 - E6 -',
  'D6 - - - - - B5 -',
  'C#6 - - - E6 - - -',
  'A5 - - - - - . .',
)
const HOME: TrackDef = {
  bpm: 72,
  // 章の終わりの焚き火などへ、静かに入る（いその指摘 2026-12-14「切り替わるタイミングでバーンと鳴る」）
  fadeIn: 1.4,
  afterPrevious: true,
  // いその指摘 2026-12-14「少し音大きいかな」。0.6 は約 -4.4dB
  level: 0.6,
  stepsPerBar: S,
  bars: 16,
  parts: [
    { inst: 'celesta', gain: 0.34, notes: joinParts(HOME_FIRST, rest(8, S)) },
    { inst: 'flute', gain: 0.36, notes: joinParts(rest(8, S), transpose(HOME_SECOND, -12)) },
    { inst: 'celesta', gain: 0.12, notes: joinParts(rest(8, S), HOME_SECOND) },
    { inst: 'harp', gain: 0.2, notes: chordPart(HOME_PROG, S, '1 5 8 10 12 10 8 5', 3) },
    { inst: 'strings', gain: 0.09, notes: chordPart(HOME_PROG, S, 'chord - - - - - - -', 3) },
    { inst: 'bass', gain: 0.22, notes: chordPart(HOME_PROG, S, '1 - - - - - - -', 2) },
  ],
}

// ---- 対面：ぬしと初めて会って話す間（M22。ニ短調・84bpm。いそが3案から選んだ 2026-12-14）。
// ボスの曲の旋律の型と調を、半分の速さで低いホルンに置く（同じ旋律が、勝負の始まりで激しくなる）。前奏の1小節は
// ホルンの呼びかけと遠いティンパニ。後半は木管とハープで温かくし、昔話を受ける。会話を読む邪魔をしないよう、太鼓の刻みはない ----
const MEET_FIRST_PROG = 'Dm | Dm | Bb | C | Dm | Gm | Eb | A'
const MEET_SECOND_PROG = 'F | C | Gm | Dm | Bb | C | Dm | A'
const MEET_PROG = joinParts('Dm', MEET_FIRST_PROG, MEET_SECOND_PROG)
const MEET_FIRST = joinParts(
  'D4 - - D4 F4 - A4 -',
  'C#5 - D5 - A4 - - -',
  'Bb4 - A4 - G4 - F4 -',
  'E4 - - - G4 - - -',
  'D4 - - D4 F4 - A4 -',
  'D5 - C5 - Bb4 - G4 -',
  'G4 - - - Bb4 - - -',
  'A4 - - - - - . .',
)
const MEET_SECOND = joinParts(
  'C5 - - A4 F5 - - -',
  'E5 - - D5 C5 - - -',
  'D5 - - Bb4 G4 - Bb4 -',
  'A4 - - - - - . .',
  'F5 - - D5 Bb4 - D5 -',
  'E5 - - - G5 - - -',
  'F5 - E5 - D5 - A4 -',
  'C#5 - - - E5 - . .',
)
const MEET: TrackDef = {
  bpm: 84,
  // ホルンの呼びかけを、頭の音から聞かせる
  fadeIn: 0.05,
  afterPrevious: true,
  level: 0.75,
  stepsPerBar: S,
  bars: 17,
  introBars: 1,
  parts: [
    { inst: 'horn', gain: 0.46, notes: joinParts('D4 - - - A4 - - -', MEET_FIRST, rest(8, S)) },
    { inst: 'oboe', gain: 0.36, notes: joinParts(rest(9, S), MEET_SECOND) },
    { inst: 'horn', gain: 0.2, notes: joinParts(rest(9, S), transpose(MEET_SECOND, -12)) },
    { inst: 'strings', gain: 0.17, notes: chordPart(MEET_PROG, S, 'chord - - - - - - -', 3) },
    {
      inst: 'pizz',
      gain: 0.3,
      notes: joinParts(
        rest(1, S),
        chordPart(joinParts(MEET_FIRST_PROG, MEET_SECOND_PROG), S, '1 . 5 . 8 . 5 .', 2),
      ),
    },
    {
      inst: 'harp',
      gain: 0.15,
      notes: joinParts(rest(9, S), chordPart(MEET_SECOND_PROG, S, '1 5 8 10 12 10 8 5', 3)),
    },
    { inst: 'bass', gain: 0.34, notes: chordPart(MEET_PROG, S, '1 - - - - - - -', 2) },
    {
      inst: 'timpani',
      gain: 0.3,
      notes: joinParts(
        'D2 . . D2 D2 . D2 D2',
        'D2 . . D2 . . . .',
        'D2 . . D2 . . . .',
        'Bb1 . . Bb1 . . . .',
        'C2 . . C2 . . . .',
        'D2 . . D2 . . . .',
        'G1 . . G1 . . . .',
        'Eb2 . . Eb2 . . . .',
        'A1 . . . A1 . A1 A1',
        'F2 . . . . . . .',
        rest(3, S),
        'Bb1 . . . . . . .',
        'C2 . . . . . . .',
        'D2 . . D2 . . . .',
        'A1 . . . A1 . A1 A1',
      ),
    },
  ],
}

// ---- また、勝負しよう：ぬしと勝負の後で話す間（ニ長調・76bpm）。
// 対面で短調だった「レ・ファ・ラ」を長調に開く。笛が息を継ぐところでチェレスタが答える。
// 後半に一度だけ短調の下属和音を挟み、お父さんの話に少し懐かしさを残す ----
const BOND_FIRST = 'Dmaj7 | F#m7 | Gmaj7 | Asus4 A | Bm7 | F#m7 | Em7 | Asus4 A'
const BOND_SECOND = 'Gmaj7 | D | Em7 | Bm7 | G | Gm | D | Asus4 A'
const BOND_PROG = joinParts(BOND_FIRST, BOND_SECOND)
const BOND: TrackDef = {
  bpm: 76,
  stepsPerBar: S,
  bars: 16,
  fadeIn: 1.2,
  afterPrevious: true,
  level: 0.75,
  parts: [
    {
      inst: 'flute',
      gain: 0.31,
      notes: joinParts(
        '. . D4 F#4 A4 - - -',
        'C#5 - - B4 A4 - . .',
        'B4 - A4 - F#4 - G4 -',
        'E4 - - - . . . .',
        '. . D4 F#4 A4 - B4 -',
        'C#5 - E5 - C#5 - . .',
        'B4 - - A4 G4 - E4 -',
        'D4 - - - E4 - . .',
        rest(2, S),
        '. . G4 A4 B4 - D5 -',
        'F#5 - - E5 D5 - . .',
        'B4 - D5 - A4 - G4 -',
        'Bb4 - - A4 G4 - . .',
        'F#4 - A4 - D4 - - -',
        rest(1, S),
      ),
    },
    {
      inst: 'celesta',
      gain: 0.22,
      notes: joinParts(
        rest(1, S),
        '. . . . . . E5 -',
        rest(1, S),
        '. . . . A5 - E5 -',
        rest(1, S),
        '. . . . . . A5 -',
        rest(1, S),
        '. . . . . . E5 F#5',
        'G5 - - D5 B5 - A5 -',
        'F#5 - - E5 D5 - A4 -',
        rest(1, S),
        '. . . . . . F#5 -',
        rest(1, S),
        '. . . . . . D5 -',
        rest(1, S),
        'E5 - D5 - C#5 - . .',
      ),
    },
    {
      inst: 'harp',
      gain: 0.21,
      notes: joinParts(
        chordPart(BOND_FIRST, S, '1 5 7 - 3 - 5 -', 3),
        chordPart(BOND_SECOND, S, '1 - 5 8 10 - 5 -', 3),
      ),
    },
    { inst: 'strings', gain: 0.1, notes: chordPart(BOND_PROG, S, 'chord - - - chord - - -', 3) },
    { inst: 'bass', gain: 0.17, notes: chordPart(BOND_PROG, S, '1 - - - - - . .', 2) },
  ],
}

/** 同じ1小節を n 回くり返す */
// ---- ステージクリア：短い勝ちどき（ト長調・136bpm・3小節で約5秒。1回だけ鳴らし、エリアの曲に戻る。M25、いその依頼）。
// 16分音符で駆け上がって高い音をのばし、属七の和音（D7）で ためて、主和音の高いソ（G6）で終わる。
// ぬしに勝ったときのクリアの曲（ハ長調・3連符の行進）より短く軽く。既存の作品の旋律やリズムの型は写さず、新しく書いた ----
const W = 16
const STAGE_CLEAR_PROG = 'G C | D7 | G'
const STAGE_CLEAR: TrackDef = {
  bpm: 136,
  // 画面が出るのと同時に、頭の駆け上がりから聞かせる
  fadeIn: 0.02,
  stepsPerBar: W,
  bars: 3,
  once: true,
  parts: [
    {
      inst: 'brass',
      gain: 0.38,
      notes: joinParts(
        'D5 G5 B5 D6 - - - - E6 - D6 - C6 - E6 -',
        'F#6 - - - D6 - A5 - C6 - - - B5 - A5 -',
        'G5 - B5 - D6 - G6 - - - - - - - - -',
      ),
    },
    // 3度・6度下の重ね
    {
      inst: 'horn',
      gain: 0.3,
      notes: joinParts(
        '. . . B5 - - - - C6 - B5 - A5 - C6 -',
        'D6 - - - A5 - F#5 - A5 - - - G5 - F#5 -',
        'D5 - G5 - B5 - D6 - - - - - - - - -',
      ),
    },
    {
      inst: 'strings',
      gain: 0.16,
      notes: chordPart(STAGE_CLEAR_PROG, W, 'chord - - - - - - - chord - - - - - - -', 4),
    },
    {
      inst: 'bass',
      gain: 0.3,
      notes: chordPart(STAGE_CLEAR_PROG, W, '1 - - - - - - - 1 - - - 5 - - -', 2),
    },
    {
      inst: 'timpani',
      gain: 0.45,
      notes: joinParts(
        'G1 . . . . . . . C2 . . . . . . .',
        'D2 . . . . . . . D2 . D2 D2 D2 D2 D2 D2',
        'G1 - - - - - - - . . . . . . . .',
      ),
    },
    {
      inst: 'drums',
      gain: 0.3,
      notes: joinParts(
        'c . . . k . . . s . . . k . s .',
        'k . . . s . . . k . . . s s s s',
        'c . . . . . . . . . . . . . . .',
      ),
    },
    // 終わりの高い音に、きらきら
    {
      inst: 'celesta',
      gain: 0.13,
      notes: joinParts(rest(2, W), '. . . . . . . . D6 . G6 . B6 . . .'),
    },
  ],
}

function repeatBar(bar: string, bars: number): string {
  return Array.from({ length: bars }, () => bar).join(' | ')
}

export const TRACKS: Readonly<Record<ScoreId, TrackDef>> = {
  title: TITLE,
  map: MAP,
  forest: FOREST,
  cave: CAVE,
  ruins: RUINS,
  fruit: FRUIT,
  snow: SNOW,
  festival: FESTIVAL,
  factory: FACTORY,
  observatory: OBSERVATORY,
  library: LIBRARY,
  volcano: VOLCANO,
  seatemple: SEATEMPLE,
  toyland: TOYLAND,
  battle: BATTLE,
  boss: BOSS,
  clear: CLEAR,
  stageClear: STAGE_CLEAR,
  home: HOME,
  meet: MEET,
  bond: BOND,
}

/** エリアの曲（エリアの ID から引く。森以外のエリアは、そのエリアを作るときに足す） */
export const AREA_TRACKS: Readonly<Record<string, TrackId>> = {
  forest: 'forest',
  cave: 'cave',
  ruins: 'ruins',
  fruit: 'fruit',
  snow: 'snow',
  festival: 'festival',
  factory: 'factory',
  observatory: 'observatory',
  library: 'library',
  volcano: 'volcano',
  seatemple: 'seatemple',
  toyland: 'toyland',
  skytemple: 'skytemple',
  ice: 'ice',
  darkforest: 'darkforest',
  castle: 'castle',
}

/** 次に要りそうな曲（先に書き出しておく。D1）。エリアに入ると 3 秒で戦闘の曲に変わるので、地図で両方を作っておく */
export const NEXT_TRACKS: Readonly<Record<TrackId, readonly ScoreId[]>> = {
  title: ['map'],
  // 地図で楽譜の曲を先に作る。録音は通信・メモリを節約するため選んだエリアだけを読む。
  map: [
    'forest',
    'cave',
    'ruins',
    'fruit',
    'snow',
    'festival',
    'factory',
    'observatory',
    'library',
    'volcano',
    'seatemple',
    'toyland',
    'battle',
  ],
  forest: ['battle', 'boss'],
  cave: ['battle', 'boss'],
  ruins: ['battle', 'boss'],
  fruit: ['battle', 'boss'],
  snow: ['battle', 'boss'],
  festival: ['battle', 'boss'],
  factory: ['battle', 'boss'],
  observatory: ['battle', 'boss'],
  library: ['battle', 'boss'],
  volcano: ['battle', 'boss'],
  seatemple: ['battle', 'boss'],
  toyland: ['battle', 'boss'],
  skytemple: ['battle', 'boss'],
  ice: ['battle', 'boss'],
  darkforest: ['battle', 'boss'],
  castle: ['battle', 'boss'],
  // ステージクリアの短い曲も、戦いの間に作っておく（画面が出たときに頭から鳴らすため）
  battle: ['boss', 'stageClear'],
  boss: ['clear'],
  clear: [],
  stageClear: [],
  home: [],
  meet: ['boss'],
  bond: ['clear'],
}
