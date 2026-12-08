// 保存データ（1プレイヤー1ドキュメント）の Zod スキーマ（design.md 8.5、M2 の D2・D3・D20）。
// 型は z.infer を正にする。ゲームのロジック（src/game）は、ここから型だけを import する。
// 状態は JSON にできる値だけで作る。値が undefined のキーは作らない（JSON の往復で形が変わらないように）。

import { z } from 'zod'
import {
  BATTLE_PHASES,
  BESTIARY_STATUSES,
  DIFFICULTIES,
  DISPLAY_MODES,
  SPELL_IDS,
  TIP_IDS,
} from '../game/types.ts'
import { GenreIdSchema, QuestionSchema, StarsSchema } from './schema.ts'

const count = z.int().min(0)
const nonEmpty = z.string().min(1)

export const DifficultySchema = z.enum(DIFFICULTIES)
export const SpellIdSchema = z.enum(SPELL_IDS)

const attackKind = z.enum(['normal', 'special', 'super'])

/** 直前の行動で起きたこと。画面はこれを順に再生する（design.md 8.8） */
export const GameEventSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('battleStart'),
    monsterId: nonEmpty,
    isBoss: z.boolean(),
    isTutorial: z.boolean(),
    weaknessKnown: z.boolean(),
    openingSpecial: z.boolean(),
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
    kind: attackKind,
    weakness: z.boolean(),
    opening: z.boolean(),
    enemyHpAfter: count,
    finishing: z.boolean(),
  }),
  z.strictObject({ type: z.literal('weaknessRevealed'), by: z.enum(['answer', 'spell']) }),
  z.strictObject({
    type: z.literal('enemyAttack'),
    damage: count,
    hpAfter: count,
    fatal: z.boolean(),
  }),
  z.strictObject({ type: z.literal('comboReset'), previous: count }),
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
    from: z.int().min(1),
    to: z.int().min(1),
    maxHpGain: count,
    maxMpGain: count,
  }),
  z.strictObject({ type: z.literal('spellLearned'), spell: SpellIdSchema }),
  z.strictObject({
    type: z.literal('areaCleared'),
    areaId: nonEmpty,
    firstClear: z.boolean(),
    /** 更新した記録の項目（「しんきろく！」の表示に使う） */
    newRecords: z.array(z.enum(['bestCombo', 'fewestQuestions', 'noDamageClear'])),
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
  /** シャッフル後の並び */
  choiceOrder: z.array(nonEmpty).length(4),
  /** ふたつけしで消した選択肢 */
  removed: z.array(nonEmpty),
  /** 選んだ選択肢（回答の前は null） */
  answered: nonEmpty.nullable(),
})
export type CurrentQuestion = z.infer<typeof CurrentQuestionSchema>

export const BattleStateSchema = z.strictObject({
  monsterId: nonEmpty,
  isBoss: z.boolean(),
  isTutorial: z.boolean(),
  enemyHp: count,
  /** この戦闘で与えたダメージの合計（ボス敗北時の経験値に使う） */
  damageDealt: count,
  /** この戦闘で弱点に正解したか（チュートリアルの★の固定に使う） */
  weaknessHit: z.boolean(),
  /** 戦闘開始時の難易度（途中で変えても、次の戦闘から反映） */
  difficulty: DifficultySchema,
  phase: z.enum(BATTLE_PHASES),
  genreOptions: z.array(GenreOptionSchema),
  /** この戦闘で出した問題の数 */
  questionCount: count,
  current: CurrentQuestionSchema.nullable(),
  /** 先制必殺技がまだ残っているか */
  openingSpecialPending: z.boolean(),
})
export type BattleState = z.infer<typeof BattleStateSchema>

export const RunStateSchema = z.strictObject({
  areaId: nonEmpty,
  /** この挑戦で戦うザコの並び（長さ stageCount） */
  zakoIds: z.array(nonEmpty),
  /** 倒したザコの数。stageCount と等しければ次はボス */
  defeatedCount: count,
  hp: count,
  mp: count,
  combo: count,
  /** エリア内で直近に出した問題（重複回避） */
  recentQuestionIds: z.array(nonEmpty),
  /** 記録用（入口からの1回の挑戦ごと） */
  questionsAnswered: count,
  damageTaken: count,
  bestComboInRun: count,
  /** 戦闘中なら、その状態。null は「戦闘の間」 */
  battle: BattleStateSchema.nullable(),
  rngState: z.int().min(0).max(0xffffffff),
})
export type RunState = z.infer<typeof RunStateSchema>

export const AreaRecordSchema = z.strictObject({
  clears: count,
  bestCombo: count,
  fewestQuestions: count.nullable(),
  noDamageClear: z.boolean(),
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

export const SaveV1Schema = z.strictObject({
  /** crypto.randomUUID()（作るのは画面の側。ロジックは引数で受け取る） */
  id: nonEmpty,
  schemaVersion: z.literal(1),
  updatedAt: count,
  profile: z.strictObject({
    name: nonEmpty,
    difficulty: DifficultySchema,
    display: z.enum(DISPLAY_MODES),
    createdAt: count,
  }),
  progress: z.strictObject({
    /** レベル・最大HP/MP・呪文は保存せず、exp から計算する */
    exp: count,
    /** 解放済みのエリアは、クリア済みから計算する */
    clearedAreaIds: z.array(nonEmpty),
    /** キーはエリアID */
    lossStreaks: z.record(z.string(), LossStreakSchema),
  }),
  run: RunStateSchema.nullable(),
  bestiary: z.record(
    z.string(),
    z.strictObject({ status: z.enum(BESTIARY_STATUSES), defeated: count }),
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
export type SaveV1 = z.infer<typeof SaveV1Schema>
