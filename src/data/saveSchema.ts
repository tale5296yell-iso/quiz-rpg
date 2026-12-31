// 保存データ（1プレイヤー1ドキュメント）の Zod スキーマ（design.md 8.5、M2 の D2・D3・D20）。
// 型は z.infer を正にする。ゲームのロジック（src/game）は、ここから型だけを import する。
// 状態は JSON にできる値だけで作る。値が undefined のキーは作らない（JSON の往復で形が変わらないように）。

import { z } from 'zod'
import {
  ATTACK_KINDS,
  BATTLE_PHASES,
  BESTIARY_STATUSES,
  COMPANION_SKILL_IDS,
  DIFFICULTIES,
  DISPLAY_MODES,
  FIELD_STOP_REASONS,
  PARTY_SIZE_MAX,
  PREPARED_KINDS,
  RUN_MODES,
  SPELL_IDS,
  TIP_IDS,
  WHISTLE_KINDS,
} from '../game/types.ts'
import { GenreIdSchema, QuestionSchema, StarsSchema } from './schema.ts'

const count = z.int().min(0)
const nonEmpty = z.string().min(1)

export const DifficultySchema = z.enum(DIFFICULTIES)
export const SpellIdSchema = z.enum(SPELL_IDS)

const PreparedKindSchema = z.enum(PREPARED_KINDS)
const unique = (ids: readonly string[]) => new Set(ids).size === ids.length

/** 記録の項目（4.15） */
export const RECORD_FIELDS = ['bestCombo', 'fewestQuestions', 'noDamageClear'] as const
export type RecordField = (typeof RECORD_FIELDS)[number]
const RecordFieldSchema = z.enum(RECORD_FIELDS)

/** 直前の行動で起きたこと。画面はこれを順に再生する（design.md 8.8） */
export const GameEventSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('battleStart'),
    monsterId: nonEmpty,
    isBoss: z.boolean(),
    isTutorial: z.boolean(),
    weaknessKnown: z.boolean(),
  }),
  z.strictObject({
    type: z.literal('questionShown'),
    genre: GenreIdSchema,
    drawnStars: StarsSchema,
    stars: StarsSchema,
  }),
  z.strictObject({
    type: z.literal('answered'),
    correct: z.boolean(),
    choice: nonEmpty,
    correctChoice: nonEmpty,
    comboAfter: count,
  }),
  z.strictObject({
    type: z.literal('playerAttack'),
    damage: count,
    kind: z.enum(ATTACK_KINDS),
    /** ため を使った仲間（ため がなければ null。M19 の D2） */
    by: nonEmpty.nullable(),
    /** 本当の弱点に当たったか */
    weakness: z.boolean(),
    /** 答えたジャンルが、攻撃した子の誰かの得意だった（その子だけ ＋1。M19 の D8・N17） */
    favorite: z.boolean(),
    /** 1匹ずつの攻撃（攻撃した順。damage はこの合計。M19 の N17） */
    hits: z.array(z.strictObject({ by: nonEmpty, damage: count, favorite: z.boolean() })),
    /** 答えたジャンルが、敵の得意だった（−1。M19 の N13） */
    resisted: z.boolean(),
    enemyHpAfter: count,
    finishing: z.boolean(),
  }),
  /** 知恵比べで正解した（「あと ○問」が減った。M19 の D9） */
  z.strictObject({ type: z.literal('tutorialPoint'), left: count }),
  z.strictObject({ type: z.literal('weaknessRevealed'), by: z.enum(['answer', 'spell']) }),
  /** 敵の得意が分かった（その得意で正解したか、みやぶる。M19 の K13） */
  z.strictObject({ type: z.literal('favoriteRevealed'), by: z.enum(['answer', 'spell']) }),
  z.strictObject({
    type: z.literal('enemyAttack'),
    /**
     * 当たった仲間と、受けたダメージ・受けた後の HP・気絶したか（ふつうは1匹。全体攻撃なら気絶していない全員。M19 の D5）。
     * ダメージは1匹ずつ ゆれを引く（いその決定 2026-12-11「全体攻撃は それぞれで乱数」）
     */
    hits: z
      .array(
        z.strictObject({
          targetId: nonEmpty,
          damage: count,
          hpAfter: count,
          fainted: z.boolean(),
        }),
      )
      .min(1),
    /** 全体攻撃だった */
    sweep: z.boolean(),
    /** かばう で、この子が代わりに受けた */
    covered: z.boolean(),
    /** 受けたダメージの いちばん大きい値（1匹ずつは hits の damage。たてで防いだら 0） */
    damage: count,
    /** 全員 気絶した（負け） */
    fatal: z.boolean(),
    /** ボスの つよい こうげき（ためた次の番。M15 の D2） */
    charged: z.boolean(),
    /** まもりのたて で防いだ */
    shielded: z.boolean(),
    /** たてで防いだ量（防がなければ 0） */
    blocked: count,
  }),
  /** ボスが ちからを ためた（この番は攻撃しない。次の番に つよい こうげき。M15 の D2） */
  z.strictObject({ type: z.literal('enemyCharge') }),
  /** 次の番は全体攻撃（予告。M19、いその決定 2026-12-11） */
  z.strictObject({ type: z.literal('sweepWarning') }),
  z.strictObject({ type: z.literal('comboReset'), previous: count }),
  /** ためて外した（ため は消える。スキルの クールタイムは戻らない） */
  z.strictObject({ type: z.literal('preparedLost'), prepared: PreparedKindSchema }),
  /** 仲間が スキルを 使った（M19 の D7） */
  z.strictObject({
    type: z.literal('companionSkill'),
    companionId: nonEmpty,
    skill: z.enum(COMPANION_SKILL_IDS),
  }),
  /** 知恵比べに勝って、はじめて仲間に なった（M19 の D9） */
  z.strictObject({ type: z.literal('companionJoined'), companionId: nonEmpty }),
  /**
   * 呼び笛を吹いた（M20 の D3・D7）。来た子・新しい子か・ダブりの経験値・上がった Lv・仲よし★の変化・もらった かけら。
   * first は1回目の笛（母の窓から。かけらを使わない）
   */
  z.strictObject({
    type: z.literal('whistleBlown'),
    areaId: nonEmpty,
    companionId: nonEmpty,
    kind: z.enum(WHISTLE_KINDS),
    first: z.boolean(),
    isNew: z.boolean(),
    expGained: count,
    shardsGained: count,
    levelFrom: z.int().min(1),
    levelTo: z.int().min(1),
    bondFrom: z.int().min(1),
    bondTo: z.int().min(1),
  }),
  /** ほしのかけらを もらった（王冠の はじめて・レアに勝った・かけらあつめ。正解の分は battle.shardsGained で数える。M20 の D2） */
  z.strictObject({
    type: z.literal('shardsGained'),
    amount: z.int().min(1),
    reason: z.enum(['mission', 'rare', 'collector']),
  }),
  /** 金の はねを もらった（ステージのクリア。M21 の D4） */
  z.strictObject({ type: z.literal('featherGained'), amount: z.int().min(1) }),
  /** 修行の最後の相手に勝った（M21 の D2） */
  z.strictObject({ type: z.literal('trainingCleared'), areaId: nonEmpty }),
  /** フィールドに入った。reasons が空なら、画面は止まらずに次の戦闘へ進む（M7 の D5） */
  z.strictObject({
    type: z.literal('fieldEntered'),
    reasons: z.array(z.enum(FIELD_STOP_REASONS)),
  }),
  z.strictObject({ type: z.literal('tip'), tip: z.enum(TIP_IDS) }),
  z.discriminatedUnion('spell', [
    z.strictObject({ type: z.literal('spellCast'), spell: z.literal('iyashi'), healed: count }),
    z.strictObject({
      type: z.literal('spellCast'),
      spell: z.literal('miyaburu'),
      genre: GenreIdSchema,
    }),
    z.strictObject({
      type: z.literal('spellCast'),
      spell: z.literal('futatsukeshi'),
      removed: z.array(nonEmpty),
    }),
    z.strictObject({ type: z.literal('spellCast'), spell: z.literal('yobinaoshi') }),
    z.strictObject({ type: z.literal('spellCast'), spell: z.literal('wakeai') }),
    z.strictObject({ type: z.literal('spellCast'), spell: z.literal('shionoaizu') }),
    z.strictObject({ type: z.literal('spellCast'), spell: z.literal('mamorinotate') }),
    /** べつのみち：今の問題を、同じジャンル・同じ★の別の問題に替えた（M23） */
    z.strictObject({ type: z.literal('spellCast'), spell: z.literal('betsunomichi') }),
    /** あったか スープ：targetId の子を最大HP まで回復した（healed は回復した量。M24 の D6。形を足すだけで版は上げない） */
    z.strictObject({
      type: z.literal('spellCast'),
      spell: z.literal('attakasupu'),
      targetId: nonEmpty,
      healed: count,
    }),
    /** サービス もんだい：ジャンルの候補の★を1つ下げた（lowered は下げた候補の数。M25 の D3。形を足すだけで版は上げない） */
    z.strictObject({
      type: z.literal('spellCast'),
      spell: z.literal('saabisu'),
      lowered: z.int().min(1),
    }),
    /** こうたい：顔ぶれの out の子を、連れていなかった in の子と入れ替えた（M26 の D3。形を足すだけで版は上げない） */
    z.strictObject({
      type: z.literal('spellCast'),
      spell: z.literal('koutai'),
      out: nonEmpty,
      in: nonEmpty,
    }),
    /** えらびぼし：候補の from の枠を genre に替えた（★は その枠のまま。M27 の D3。形を足すだけで版は上げない） */
    z.strictObject({
      type: z.literal('spellCast'),
      spell: z.literal('erabiboshi'),
      from: GenreIdSchema.nullable(),
      genre: GenreIdSchema,
    }),
    /**
     * みとおし：敵の次の番（intent が attack なら、当たる子・1匹が受ける量の幅・全体攻撃・ためた攻撃・たて・かばう）。
     * M28 の D4。形を足すだけで版は上げない
     */
    z.strictObject({
      type: z.literal('spellCast'),
      spell: z.literal('mitooshi'),
      intent: z.enum(['attack', 'charge', 'none']),
      targetIds: z.array(nonEmpty),
      low: count,
      high: count,
      sweep: z.boolean(),
      charged: z.boolean(),
      shielded: z.boolean(),
      covered: z.boolean(),
    }),
  ]),
  z.strictObject({ type: z.literal('genreOptionsRefreshed') }),
  z.strictObject({ type: z.literal('enemyDefeated'), monsterId: nonEmpty }),
  z.strictObject({ type: z.literal('playerDefeated') }),
  z.strictObject({
    type: z.literal('expGained'),
    amount: count,
    reason: z.enum(['victory', 'bossDefeat']),
  }),
  z.strictObject({
    type: z.literal('levelUp'),
    companionId: nonEmpty,
    from: z.int().min(1),
    to: z.int().min(1),
    maxHpGain: count,
    /** スキルが進化した（Lv が evolveLevel に届いた。M19 の N12） */
    evolved: z.boolean(),
  }),
  z.strictObject({ type: z.literal('spellLearned'), spell: SpellIdSchema }),
  z.strictObject({
    type: z.literal('areaCleared'),
    areaId: nonEmpty,
    /** 今回はじめてエリアをクリアした（clearedAreaIds に新しく入った） */
    firstClear: z.boolean(),
    /** 更新した記録の項目（ボスのステージの記録。「しんきろく！」の表示に使う） */
    newRecords: z.array(RecordFieldSchema),
    /** 今回 新しく取ったミッションの王冠（ステージの missions の番号） */
    newMissions: z.array(count),
  }),
  /** ボスのいないステージをクリアした（M13 の D3） */
  z.strictObject({
    type: z.literal('stageCleared'),
    areaId: nonEmpty,
    stageIndex: count,
    /** このステージをはじめてクリアした */
    firstClear: z.boolean(),
    newRecords: z.array(RecordFieldSchema),
    newMissions: z.array(count),
  }),
])
export type GameEvent = z.infer<typeof GameEventSchema>

export const GenreOptionSchema = z.strictObject({
  genre: GenreIdSchema,
  /** ★の先出し（starPreview）のときだけ持つ */
  stars: StarsSchema.optional(),
})
export type GenreOption = z.infer<typeof GenreOptionSchema>

export const CurrentQuestionSchema = z.strictObject({
  /** 出題中の問題の丸ごとの写し（さんすうの生成問題もここに入る） */
  question: QuestionSchema,
  /** 抽選した★（在庫がなく近い★の問題を出したときは、question.stars と違う） */
  drawnStars: StarsSchema,
  /** シャッフル札から出した未回答の問題だけに付ける */
  shuffleBonus: z.literal(true).optional(),
  /** 選択肢を並べ替えた順序 */
  choiceOrder: z.array(nonEmpty).length(4),
  /** ふたつけしで消した選択肢 */
  removed: z.array(nonEmpty),
  /** 選んだ選択肢（回答の前は null） */
  answered: nonEmpty.nullable(),
})
export type CurrentQuestion = z.infer<typeof CurrentQuestionSchema>

const timedEffect = (max: number) =>
  z.strictObject({ by: nonEmpty, left: z.int().min(1).max(max) }).nullable()

export const BattleStateSchema = z.strictObject({
  monsterId: nonEmpty,
  isBoss: z.boolean(),
  isTutorial: z.boolean(),
  enemyHp: count,
  /** この戦闘で与えたダメージの合計（ボス敗北時の経験値に使う） */
  damageDealt: count,
  /** v9 のぬし戦で全滅し［次へ］を押す前の保存だけ。配分と経験値補正の前の整数 */
  legacyDefeatExp: count.optional(),
  /** この戦闘で弱点に正解したか（チュートリアルの★の固定に使う） */
  weaknessHit: z.boolean(),
  /** 戦闘開始時の難易度（途中で変えても、次の戦闘から反映） */
  difficulty: DifficultySchema,
  phase: z.enum(BATTLE_PHASES),
  genreOptions: z.array(GenreOptionSchema),
  /** シャッフル札の位置。genreOptions には通常札に戻すための元の4枚を残す */
  shuffleIndex: z.int().min(0).max(3).optional(),
  /** この戦闘で出した問題の数 */
  questionCount: count,
  current: CurrentQuestionSchema.nullable(),
  /**
   * 次の答えで使う ため（仲間のスキル。枠は1つ。M19 の D2）。by は ためた子、power は倍率か★の足し、
   * left は効く残りの正解の数（正解で 1 減り、0 で消える）。まちがえたら消える（keepOnMiss なら残る。なんどでも）
   */
  prepared: z
    .strictObject({
      kind: PreparedKindSchema,
      by: nonEmpty,
      power: z.int().min(1),
      left: z.int().min(1),
      keepOnMiss: z.boolean(),
    })
    .nullable(),
  /** かばう・波の壁の発動元と残り回数（波の壁は肩代わりせずに軽減） */
  cover: z.strictObject({ by: nonEmpty, left: z.int().min(1) }).nullable(),
  /** 追い風の残り問題数、氷の心の誤答を防げる回数、闇隠れで飛ばせる敵の番 */
  tailwind: timedEffect(5),
  iceHeart: timedEffect(2),
  shadowHide: timedEffect(2),
  /** このターンに スキルを使った仲間と潮の合図の印（1匹1ターン1回。答えると空。docs/monster-roster.md 3章） */
  skillUsers: z.array(nonEmpty),
  /** まもりのたて が立っている（次の敵の攻撃を1回 0 に。M15 の D2） */
  shield: z.boolean(),
  /** このターンに よびなおし を使った（1ターンに1回。答えると false。M15 の D1） */
  rerolled: z.boolean(),
  /** この戦闘で来た敵の番の数（ためる攻撃の間隔を数える） */
  enemyTurns: count,
  /** ボスが ちからを ためている（次の敵の番が つよい こうげき） */
  charging: z.boolean(),
  /** この戦闘の正解で もらった ほしのかけら（勝ち・負けの画面に1戦ごとにまとめて出す。M20 の D2） */
  shardsGained: count,
})
export type BattleState = z.infer<typeof BattleStateSchema>

/** ステージで答えた1問（ミッションの判定用。M13 の 7.2） */
export const StageAnswerSchema = z.strictObject({
  genre: GenreIdSchema,
  stars: StarsSchema,
  correct: z.boolean(),
  /** 相手の弱点のジャンルだった */
  weakness: z.boolean(),
})
export type StageAnswer = z.infer<typeof StageAnswerSchema>

const RunFields = z.strictObject({
  areaId: nonEmpty,
  /** エリアのステージか、修行か（M21 の D2） */
  mode: z.enum(RUN_MODES),
  /**
   * 今いるステージ（0 始まり。M13 の D2）。修行では 0 のままで、番号としては使わない。
   * 読むのは stages.ts の stageNumber だけ（修行なら null。tests/architecture.test.ts が検査する）
   */
  stageIndex: count,
  /** このステージで戦うザコの並び（長さ zakoCount） */
  zakoIds: z.array(nonEmpty),
  /** このステージで倒したザコの数。zakoCount と等しければ、ステージクリアか（最後のステージなら）次はボス */
  defeatedCount: count,
  /**
   * このステージの顔ぶれ（ステージの頭で progress.party から写す。M19 の D2）。hp が 0 の子は気絶。
   * cooldown は、その子のスキルが使えるまでに要る正解の数（0 で使える）
   */
  members: z
    .array(z.strictObject({ id: nonEmpty, hp: count, cooldown: count }))
    .max(PARTY_SIZE_MAX)
    .refine((ms) => unique(ms.map((m) => m.id)), '顔ぶれが重複しています'),
  /**
   * ステージの頭の、仲間ごとの経験値（ステージクリアの画面で、このステージで上がったレベルを出す。いその指摘）。
   * 欄の無い保存は空として読む
   */
  startExp: z.array(z.strictObject({ id: nonEmpty, exp: count })).default([]),
  /** いそ の スキルの残り（答えた回数。ないキーは使える。M19 の D6） */
  spellCooldowns: z.partialRecord(SpellIdSchema, count),
  /** v10以前に始めたステージ・修行だけに付く印。新しい挑戦には引き継がない */
  legacySkills: z.literal(true).optional(),
  /** 92面版より前に始めたステージの戦闘数を引き継ぐ。次の開始時には外す。 */
  legacyZakoCount: z.literal(true).optional(),
  /** v11の保存範囲は各0〜4問。いその技を最後に使ってから仲間が短縮した実数だけを残す */
  spellCuts: z
    .partialRecord(SpellIdSchema.extract(['iyashi', 'mamorinotate', 'attakasupu']), count.max(4))
    .optional(),
  /** このステージで仲間の スキルを使った回数（ミッション。M19 の D14） */
  skillUses: count,
  /** 使える仲間のスキルを使わずに過ぎた ジャンル選択の数（光らせる案内。M19 の D12） */
  readyIdle: count,
  /** 連続正解の数（記録と ほめる表示だけに使う。ダメージには効かない） */
  combo: count,
  /** 直近に出した問題（重複回避。［つぎの ステージへ］では引き継ぐ） */
  recentQuestionIds: z.array(nonEmpty),
  /** 記録用（ステージの頭からの1回の挑戦ごと） */
  questionsAnswered: count,
  damageTaken: count,
  bestComboInRun: count,
  /** このステージで答えた問題（ミッションの判定に使う。ステージの頭で空。M13 の 7.2） */
  stageAnswers: z.array(StageAnswerSchema),
  /** このステージで もらった ほしのかけら（正解・レア・王冠・かけらあつめ）。クリア・負けの画面に出す（M20 の D2） */
  // 仮公開1回目（v8 で この欄がなかった）の、ステージの途中の保存も読めるように、なければ 0
  stageShards: count.default(0),
  /** 戦闘中なら、その状態。null はフィールド（v0.1 の「戦闘の間」） */
  battle: BattleStateSchema.nullable(),
  rngState: z.int().min(0).max(0xffffffff),
})
export const RunStateSchema = RunFields.refine(
  (run) => !run.legacySkills || run.spellCuts === undefined,
  '旧ステージに仲間の短縮累計はありません',
)
export type RunState = z.infer<typeof RunStateSchema>

/** ステージの記録（4.15。M13 の D2） */
export const StageRecordSchema = z.strictObject({
  clears: count,
  bestCombo: count,
  fewestQuestions: count.nullable(),
  noDamageClear: z.boolean(),
  /**
   * ミッションの王冠（ステージの missions と同じ並び。true は取った。一度 取った王冠は消えない。M13 の 7.2）。
   * 短ければ、足りない分は まだ
   */
  missions: z.array(z.boolean()),
})
export type StageRecord = z.infer<typeof StageRecordSchema>

/** エリアの記録（M13 の D2）。ボスのステージの記録は、位置によらない boss の枠に置く */
export const AreaRecordSchema = z.strictObject({
  /** エリアのクリア回数（ボスを倒した回数） */
  clears: count,
  /** ボスのいないステージの記録。キーはステージの番号（"0"〜）。まだクリアしていなければキーなし */
  stages: z.record(z.string(), StageRecordSchema),
  /** 最後のステージ（ボスのステージ）の記録 */
  boss: StageRecordSchema.nullable(),
})
export type AreaRecord = z.infer<typeof AreaRecordSchema>

export const LossStreakSchema = z.strictObject({
  /** このエリアでの連続敗北数（ザコ・ボス）。クリアで0 */
  area: count,
  /** このエリアのボスへの連続敗北数。クリアで0 */
  boss: count,
})
export type LossStreak = z.infer<typeof LossStreakSchema>

export const QuestionStatSchema = z
  .strictObject({ shown: count, correct: count })
  .refine((s) => s.correct <= s.shown, '正解数が出題数より多くなっています')

export const SaveSchema = z.strictObject({
  /** crypto.randomUUID()（作るのは画面の側。ロジックは引数で受け取る） */
  id: nonEmpty,
  schemaVersion: z.literal(14),
  updatedAt: count,
  profile: z.strictObject({
    name: nonEmpty,
    difficulty: DifficultySchema,
    display: z.enum(DISPLAY_MODES),
    createdAt: count,
  }),
  progress: z.strictObject({
    /**
     * 仲間（来た順）。レベル・最大HP は保存せず、exp から計算する（M19 の D2・D4）
     */
    companions: z
      .array(
        z.strictObject({
          id: nonEmpty,
          exp: count,
          /** 来た回数（笛のダブりで増える。仲よし★。M20 の D4） */
          visits: z.int().min(1),
        }),
      )
      .refine((cs) => unique(cs.map((c) => c.id)), '仲間が重複しています'),
    /** つれていく仲間（前回の顔ぶれ。3匹以下・重複なし） */
    party: z.array(nonEmpty).max(PARTY_SIZE_MAX).refine(unique, '顔ぶれが重複しています'),
    /** 解放済みのエリアは、クリア済みから計算する。いその スキルも、ここの数から計算する（M19 の N7） */
    clearedAreaIds: z.array(nonEmpty),
    /** キーはエリアID */
    lossStreaks: z.record(z.string(), LossStreakSchema),
    /**
     * キーはエリアID。たどり着いた一番奥のステージの番号（0 始まり）。ない＝ステージ1だけ。
     * クリア済みのエリアは、これを見ずに全ステージを選べる（M13 の D2）
     */
    reachedStage: z.record(z.string(), count),
    /** 最後にステージを始めたエリア（地図の いまここ。M16 の実機の指摘、v6）。まだなければ null */
    lastAreaId: nonEmpty.nullable(),
    /** ほしのかけら（M20 の D2。上限なし） */
    shards: count,
    /** 金の はね（M21 の D4。ステージのクリアで1まい、修行1回で1まい使う。上限なし） */
    feathers: count,
    /**
     * 呼び笛（M20 の D3・D7）。given は1回目の笛を吹いた（母から笛をもらった）。
     * pity はエリアごとの、ぬしに勝った後 ぬしが来なかった回数（天井）
     */
    whistle: z.strictObject({
      given: z.boolean(),
      pity: z.record(z.string(), count),
    }),
  }),
  run: RunStateSchema.nullable(),
  bestiary: z.record(
    z.string(),
    z.strictObject({
      status: z.enum(BESTIARY_STATUSES),
      defeated: count,
      /** 敵の得意が分かった（M19 の N13・K13） */
      favoriteKnown: z.boolean(),
    }),
  ),
  questions: z.strictObject({
    /** 今の周回で出題済みの問題（ジャンルごとにリセットされる） */
    seenIds: z.array(nonEmpty),
    /** 累計の出題数と正解数（★の見直しに使う） */
    stats: z.record(z.string(), QuestionStatSchema),
  }),
  /** キーはエリアID */
  records: z.record(z.string(), AreaRecordSchema),
  tutorial: z.strictObject({
    firstBattleDone: z.boolean(),
    /** 一度見た説明（画面が決める ID。TIP_IDS を含む） */
    seenTips: z.array(nonEmpty),
  }),
  /** 直前の行動で起きたこと */
  events: z.array(GameEventSchema),
  /** 有効な行動ごとに +1。プレイヤー単位で単調に増える */
  eventSeq: count,
})
export type Save = z.infer<typeof SaveSchema>
