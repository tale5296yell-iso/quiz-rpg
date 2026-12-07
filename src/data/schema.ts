// コンテンツ（問題・モンスター・エリア）と、問題の制作パイプラインの Zod スキーマ（design.md 8.5）。
// 型は z.infer を正にする。値の一覧（ジャンル、★など）は src/game/types.ts の定数から作る。
// 本番の問題だけの決まり（ID の形式、ファイルとジャンルの一致など）は parseContent.ts が検査する。

import { z } from 'zod'
import { GENRE_IDS, MONSTER_LOOKS, QUESTION_FLAGS, STARS } from '../game/types.ts'

// 検証のメッセージを日本語にする（validate-content・approve の表示のため）
z.config(z.locales.ja())

const nonEmpty = z.string().min(1)
const positiveInt = z.int().min(1)
/** モンスター・エリアの ID（図鑑のキーにもなる） */
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, '英小文字・数字・ハイフンで書きます')

function unique<T>(items: readonly T[]): boolean {
  return new Set(items).size === items.length
}

export const GenreIdSchema = z.enum(GENRE_IDS)
export const StarsSchema = z.literal([...STARS])
export const QuestionFlagSchema = z.enum(QUESTION_FLAGS)

const questionFields = {
  genre: GenreIdSchema,
  stars: StarsSchema,
  /** ふりがな記法つき */
  text: nonEmpty,
  /** 正解（ふりがな記法つき） */
  correct: nonEmpty,
  /** まちがいの選択肢（ふりがな記法つき） */
  wrong: z.tuple([nonEmpty, nonEmpty, nonEmpty]),
  /** 解説（ふりがな記法つき） */
  explanation: nonEmpty,
  flags: z.array(QuestionFlagSchema).refine(unique, 'flags が重複しています').optional(),
}

/**
 * 問題。本番の問題、さんすうの生成問題、保存データの出題中の問題に共通の形。
 * id の形式（"ikimono-0001" など）は、本番の問題についてだけ parseContent が検査する。
 */
export const QuestionSchema = z.strictObject({
  id: nonEmpty,
  ...questionFields,
})
export type Question = z.infer<typeof QuestionSchema>

/** 問題の中身（ID を除いたもの）。checkQuestion が受け取る */
export type QuestionBody = Omit<Question, 'id'>

/** 問題の下書き（content/drafts/）。Claude が作り、確認の前の状態 */
export const DraftQuestionSchema = z.strictObject({
  draftId: z.string().regex(/^draft-[a-z0-9]+(?:-[a-z0-9]+)*$/, 'draft- で始めます'),
  ...questionFields,
  /** Claude の注記（正解に自信がない、など） */
  warn: z.string().optional(),
})
export type DraftQuestion = z.infer<typeof DraftQuestionSchema>

/** v0.1 の仮絵（絵文字）。SVG（v0.2〜）は、使うときに加える */
export const MonsterArtSchema = z.strictObject({
  kind: z.literal('emoji'),
  emoji: nonEmpty,
  hue: z.int().min(0).max(359).optional(),
})

export const MonsterSchema = z.strictObject({
  id: slug,
  baseId: slug,
  /** ふりがな記法つき */
  name: nonEmpty,
  look: z.enum(MONSTER_LOOKS),
  hp: positiveInt,
  attack: positiveInt,
  exp: positiveInt,
  weakness: GenreIdSchema,
  art: MonsterArtSchema,
  /** 図鑑の説明文（ふりがな記法つき） */
  description: nonEmpty,
})
export type Monster = z.infer<typeof MonsterSchema>

export const AreaSchema = z.strictObject({
  id: slug,
  order: positiveInt,
  /** ふりがな記法つき */
  name: nonEmpty,
  /** 弱点の傾向（説明・ヒント用） */
  theme: z.array(GenreIdSchema).min(1).refine(unique, 'theme が重複しています'),
  /** ザコの数 */
  stageCount: positiveInt,
  /** 回復の泉を置く位置（v0.3〜） */
  springAfter: positiveInt.optional(),
  /** 出現するザコ */
  monsterIds: z.array(slug).min(1).refine(unique, 'monsterIds が重複しています'),
  bossId: slug,
  /** チュートリアル戦で使うザコ（最初のエリアだけ） */
  tutorialMonsterId: slug.optional(),
  /** 再挑戦時にまれに出る隠しモンスター（v1.0） */
  hiddenMonsterIds: z.array(slug).refine(unique, 'hiddenMonsterIds が重複しています').optional(),
})
export type Area = z.infer<typeof AreaSchema>

export const QuestionFileSchema = z.array(QuestionSchema)
export const MonstersFileSchema = z.array(MonsterSchema)
export const AreasFileSchema = z.array(AreaSchema)
export const DraftFileSchema = z.array(DraftQuestionSchema)
/** 削除した問題の ID（再利用を防ぐ） */
export const RetiredIdsSchema = z.array(nonEmpty)

const ledgerCommon = {
  /** 確認に使った TSV のファイル名 */
  tsv: z.string(),
  /** 確認者のメモ */
  note: z.string(),
}

/** 取り込み台帳（content/approved.json）。どの下書きを、どの ID で取り込んだか（NG は id が null） */
export const LedgerSchema = z.record(
  z.string(),
  z.discriminatedUnion('status', [
    z.strictObject({ status: z.enum(['OK', 'FIX']), id: nonEmpty, ...ledgerCommon }),
    z.strictObject({ status: z.literal('NG'), id: z.null(), ...ledgerCommon }),
  ]),
)
export type Ledger = z.infer<typeof LedgerSchema>

/** ゲームのロジックが ctx.content で受け取るコンテンツ（読み取り専用） */
export type Content = Readonly<{
  questions: readonly Question[]
  monsters: readonly Monster[]
  areas: readonly Area[]
  retiredIds: readonly string[]
}>
