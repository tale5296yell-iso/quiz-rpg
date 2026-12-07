// ゲーム全体で使う値の一覧と、そこから作る型。
// 値の一覧（as const）を正とし、Zod のスキーマ（M1 以降）も z.enum(GENRE_IDS) のようにここから作る。

/** ジャンル（design.md 5.1） */
export const GENRE_IDS = [
  'ikimono',
  'rika',
  'chiri',
  'rekishi',
  'sansu',
  'kotoba',
  'eigo',
  'tabemono',
  'sports',
  'norimono',
  'geijutsu',
  'nazonazo',
] as const
export type GenreId = (typeof GENRE_IDS)[number]

/** 問題の難しさ（design.md 4.2） */
export const STARS = [1, 2, 3, 4, 5] as const
export type Stars = (typeof STARS)[number]

/** 難易度。表示名は のんびり／ふつう／ちょうせん（design.md 4.2） */
export const DIFFICULTIES = ['relaxed', 'normal', 'challenge'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

/** 表示モード（design.md 4.12） */
export const DISPLAY_MODES = ['kanji', 'furigana'] as const
export type DisplayMode = (typeof DISPLAY_MODES)[number]

/** 呪文。名前はすべて仮（design.md 4.8） */
export const SPELL_IDS = [
  'iyashi',
  'miyaburu',
  'futatsukeshi',
  'yobinaoshi',
  'mamorinotate',
] as const
export type SpellId = (typeof SPELL_IDS)[number]
