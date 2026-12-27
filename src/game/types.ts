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

/** 旧セーブ・取り込み台帳ではなぞなぞの ID を読めるままにし、遊べる一覧から外す。 */
export const PLAYABLE_GENRE_IDS: readonly GenreId[] = GENRE_IDS.filter((g) => g !== 'nazonazo')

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

/**
 * いそ の スキル（v0.3 までの呪文。名前はすべて仮。design.md 4.8、M19 の D6）。
 * MP はなく、使うと クールタイム（答えた回数）を待つ。いそは攻撃のスキルを持たない（ひのたま は仲間のスキルへ。M19 の K2）
 */
export const SPELL_IDS = [
  'iyashi',
  'miyaburu',
  'futatsukeshi',
  'yobinaoshi',
  'mamorinotate',
  'betsunomichi',
  'attakasupu',
  'saabisu',
  'koutai',
  'erabiboshi',
  'mitooshi',
  'wakeai',
  'shionoaizu',
] as const
export type SpellId = (typeof SPELL_IDS)[number]

/**
 * 仲間のスキル（M19 の D7、docs/monster-roster.md の 3章・5章。ランク1の型と、ぬし3種の技、レアの2つ）。
 * - double：2ばい／starUp：ほしあげ／favoriteCall：とくいよび／quickRead：はやよみ／cover：かばう
 * - persistDouble：なんどでも（クマゴン）／favoriteStar：みちしお（エイゴン）／resetAllies：ちえのおしえ（シシオウ）
 * - harvest：みのりの うた（トロピケラ。M23）
 * - chain：れんけい／cheer：おうえん／endure：ふんばり（ランク2の型。M24 の D2）
 * - hearth：いろりばた（ユキオサ。M24）
 * - oonigiwai：おおにぎわい（ミケオンド。M25 の D2）
 * - resetSpells：なおしや（タクミン。いそのスキルのクールタイムを全部 0 にする。M26 の D2）
 * - starRead：ほしよみ（テンモン。次の正解の★を ＋2。2回、進化で3回。ため の枠は ほしあげ と同じ starUp。M27 の D2）
 * - steadyDouble：まけない2ばい／revive：おこす（ランク3の型。M28 の D2）
 * - openBook：ひらくほん（ショカン。得意でない候補を全部 得意のジャンルに替え、その★を ＋1。M28 の D3）
 * - shards：かけらあつめ／expUp：けいけんアップ（レア。ボタンにせず、つれているだけで効く）
 */
export const COMPANION_SKILL_IDS = [
  'double',
  'starUp',
  'favoriteCall',
  'quickRead',
  'cover',
  'persistDouble',
  'honki',
  'waveWall',
  'surpriseBox',
  'tailwind',
  'iceHeart',
  'shadowHide',
  'guardCircle',
  'favoriteStar',
  'resetAllies',
  'harvest',
  'chain',
  'cheer',
  'endure',
  'hearth',
  'oonigiwai',
  'resetSpells',
  'starRead',
  'steadyDouble',
  'revive',
  'openBook',
  'shards',
  'expUp',
] as const
export type CompanionSkillId = (typeof COMPANION_SKILL_IDS)[number]

/**
 * ランクの型（段で値が変わる。M24 の D3）。ぬしの技・レアの型は段を数えない（進化で変わるだけ）。
 * chain・cheer・endure は ランク2 から、steadyDouble・revive は ランク3 から出る型（M28 の D2）
 */
export const TIERED_SKILL_IDS = [
  'double',
  'starUp',
  'favoriteCall',
  'quickRead',
  'cover',
  'chain',
  'cheer',
  'endure',
  'steadyDouble',
  'revive',
  'guardCircle',
] as const satisfies readonly CompanionSkillId[]
export type TieredSkillId = (typeof TIERED_SKILL_IDS)[number]

/** つれているだけで効くスキル（ボタンにしない。クールタイムなし） */
export const PASSIVE_SKILL_IDS = ['shards', 'expUp'] as const satisfies readonly CompanionSkillId[]
export type PassiveSkillId = (typeof PASSIVE_SKILL_IDS)[number]
export type ActiveSkillId = Exclude<CompanionSkillId, PassiveSkillId>

/**
 * 仲よし★2 の効き目の種類（M20 の D4・K1。型で決める）
 * - cooldown：クールタイムが短くなる／maxHp：最大HP が上がる（★2 で −1 すると下限を割る型）
 * - shards：かけらあつめ の量が増える／expRate：けいけんアップ の倍率が上がる
 */
export const BOND_STAR2_KINDS = ['cooldown', 'maxHp', 'shards', 'expRate'] as const
export type BondStar2Kind = (typeof BOND_STAR2_KINDS)[number]

/** 笛で来た子の種類（M20 の D3） */
export const WHISTLE_KINDS = ['zako', 'rare', 'boss'] as const
export type WhistleKind = (typeof WHISTLE_KINDS)[number]

/** 仲間の HP の伸び方の型（じょうぶ・ふつう・きゃしゃ。M19 の N2・D4） */
export const HP_TYPES = ['sturdy', 'normal', 'frail'] as const
export type HpType = (typeof HP_TYPES)[number]

/** 仲間の攻撃の演出の種類（M19 の N17。斬る・打つ・火・水・風・草花・雷・光） */
export const ATTACK_STYLES = [
  'slash',
  'strike',
  'fire',
  'water',
  'wind',
  'leaf',
  'spark',
  'light',
] as const
export type AttackStyle = (typeof ATTACK_STYLES)[number]

/**
 * ため（次の正解に乗せる強化）の種類。枠は1つで、どれも仲間のスキル（M19 の D2・D8）。
 * chain：れんけい（答えたジャンルを得意にしている仲間の数だけ、攻撃した全員に ＋1 ずつ。power は上限。M24 の D2）
 * oonigiwai：おおにぎわい（押した後の正解で、攻撃した全員に ＋power。正解のたびに power が1つ育つ。まちがえたら消える。M25 の D2）
 */
export const PREPARED_KINDS = ['double', 'starUp', 'plus', 'chain', 'oonigiwai'] as const
export type PreparedKind = (typeof PREPARED_KINDS)[number]

/** 正解したときの攻撃の種類（ため がなければ normal） */
export const ATTACK_KINDS = ['normal', 'double', 'starUp', 'plus', 'chain', 'oonigiwai'] as const
export type AttackKind = (typeof ATTACK_KINDS)[number]

/** フィールドで止まる理由（この順に並べる。M7 の D5） */
export const FIELD_STOP_REASONS = [
  /** 仲間の HP が減っていて、いやし を使える */
  'hurt',
  /** 次がボス */
  'boss',
] as const
export type FieldStopReason = (typeof FIELD_STOP_REASONS)[number]

/** run の種類：エリアのステージか、修行（M21 の D2。2周目は、ここに足せる） */
export const RUN_MODES = ['stage', 'training'] as const
export type RunMode = (typeof RUN_MODES)[number]

/** 修行の子の段の数（タマゴン・ヒナゴン・キンオウ。M21 の D1） */
export const TRAINING_FORMS = 3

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

/** つれていける仲間の数の上限（保存の形の決まりでもあるので、BALANCE ではなくここに置く。M19 の D2） */
export const PARTY_SIZE_MAX = 3
