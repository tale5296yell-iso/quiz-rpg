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

/** 自動生成するジャンル（問題のファイルを持たない。design.md 5.4） */
export const GENERATED_GENRE_IDS = ['sansu'] as const satisfies readonly GenreId[]
export type GeneratedGenreId = (typeof GENERATED_GENRE_IDS)[number]

/** 手作業で作って確認するジャンル（GENRE_IDS の順） */
export const HANDMADE_GENRE_IDS = [
  'ikimono',
  'rika',
  'chiri',
  'rekishi',
  'kotoba',
  'eigo',
  'tabemono',
  'sports',
  'norimono',
  'geijutsu',
  'nazonazo',
] as const satisfies readonly Exclude<GenreId, GeneratedGenreId>[]
export type HandmadeGenreId = (typeof HANDMADE_GENRE_IDS)[number]

/** 問題の難しさ（design.md 4.2） */
export const STARS = [1, 2, 3, 4, 5] as const
export type Stars = (typeof STARS)[number]

/** ★1〜★5 ごとの数（index = ★ - 1） */
export type StarCounts = readonly [number, number, number, number, number]

/** 問題のフラグ（design.md 8.5） */
export const QUESTION_FLAGS = [
  /** 書き取り問題：選択肢にふりがなを付けない（付いていたらエラー） */
  'noRubyInChoices',
  /** 読み方問題など：記法の外の漢字を警告しない */
  'allowBareKanji',
] as const
export type QuestionFlag = (typeof QUESTION_FLAGS)[number]

/** モンスターの見た目の傾向（design.md 5.5） */
export const MONSTER_LOOKS = ['cute', 'mid', 'cool'] as const
export type MonsterLook = (typeof MONSTER_LOOKS)[number]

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
  'hinotama',
  'yobinaoshi',
  'mamorinotate',
] as const
export type SpellId = (typeof SPELL_IDS)[number]

/** たすける呪文（［じゅもん］の上の段。design.md 4.8） */
export const SUPPORT_SPELL_IDS = [
  'iyashi',
  'miyaburu',
  'futatsukeshi',
  'yobinaoshi',
  'mamorinotate',
] as const satisfies readonly SpellId[]

/** こうげきの呪文（次の正解を強くする。ため の枠を ひっさつ と取り合う。M7 の D4） */
export const ATTACK_SPELL_IDS = ['hinotama'] as const satisfies readonly SpellId[]
export type AttackSpellId = (typeof ATTACK_SPELL_IDS)[number]

/** ため（次の答えで使う準備）の種類。枠は1つ（M7 の D1） */
export const PREPARED_KINDS = ['special', 'hinotama'] as const
export type PreparedKind = (typeof PREPARED_KINDS)[number]

/** 正解したときの攻撃の種類 */
export const ATTACK_KINDS = ['normal', 'special', 'hinotama'] as const
export type AttackKind = (typeof ATTACK_KINDS)[number]

/** フィールドで止まる理由（この順に並べる。M7 の D5） */
export const FIELD_STOP_REASONS = [
  /** HP が減っていて、いやし を唱えられる */
  'hurt',
  /** 直前の決着で呪文を覚えた */
  'learned',
  /** 次がボス */
  'boss',
] as const
export type FieldStopReason = (typeof FIELD_STOP_REASONS)[number]

/** 戦闘の場面（design.md 8.8） */
export const BATTLE_PHASES = ['selectGenre', 'question', 'result', 'won', 'lost'] as const
export type BattlePhase = (typeof BATTLE_PHASES)[number]

/** 図鑑の記録の段階（design.md 4.9） */
export const BESTIARY_STATUSES = ['met', 'weaknessKnown'] as const
export type BestiaryStatus = (typeof BESTIARY_STATUSES)[number]

/**
 * ロジックが「説明を出すきっかけ」をイベントで知らせる説明（M2 の D19）。
 * 文言と、一度見たかどうかの扱いは画面（M3）が決める。
 */
export const TIP_IDS = [
  /** チュートリアル戦で初めてダメージを受けたとき：いやしの説明 */
  'healIntro',
] as const
export type TipId = (typeof TIP_IDS)[number]
