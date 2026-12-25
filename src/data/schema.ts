// コンテンツ（問題・モンスター・エリア）と、問題の制作パイプラインの Zod スキーマ（design.md 8.5）。
// 型は z.infer を正にする。値の一覧（ジャンル、★など）は src/game/types.ts の定数から作る。
// 本番の問題だけの決まり（ID の形式、ファイルとジャンルの一致など）は parseContent.ts が検査する。

import { z } from 'zod'
import {
  ATTACK_STYLES,
  COMPANION_SKILL_IDS,
  GENRE_IDS,
  HP_TYPES,
  MONSTER_LOOKS,
  QUESTION_FLAGS,
  STARS,
  TRAINING_FORMS,
} from '../game/types.ts'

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

/** 絵の座標（絵の幅・高さに対する 0〜1 の割合。M8 の D3） */
const ratio = z.number().min(0).max(1)
const point = z.tuple([ratio, ratio])

/**
 * 絵の見た目の大きさ（scale）の範囲。小さなモンスターを小さく見せる（M8 の D6）。
 * 持ち物や体格、描き込みに合わせて大きくする。戦闘以外は 1.3 で止める（monsterArt.css）
 */
export const ART_SCALE_MIN = 0.3
export const ART_SCALE_MAX = 1.6
/** 看板の傾きの範囲（度） */
const SIGN_ROTATION_LIMIT = 45

/**
 * モンスターの絵（design.md 5.6・8.5、M8 の D3）。
 * emoji は画像がないとき・読めなかったときの絵。image は絵の組の名前（art.json の monsters のキー）
 */
export const MonsterArtSchema = z.strictObject({
  emoji: nonEmpty,
  hue: z.int().min(0).max(359).optional(),
  image: slug.optional(),
})
export type MonsterArt = z.infer<typeof MonsterArtSchema>

/** 目のだ円（まばたきで、目を閉じた絵を重ねる範囲） */
export const ArtEyesSchema = z.strictObject({
  x: ratio,
  y: ratio,
  rx: ratio.refine((v) => v > 0, '0 より大きくします'),
  ry: ratio.refine((v) => v > 0, '0 より大きくします'),
})

/** ボスの腕：元の絵から多角形で切り抜き、pivot（肩）を軸に回す */
export const ArtArmSchema = z.strictObject({
  side: z.enum(['l', 'r']),
  pivot: point,
  poly: z.array(point).min(3),
})
export type ArtArm = z.infer<typeof ArtArmSchema>

/**
 * 絵の組（art.json の monsters の値）。組の絵はすべて同じ大きさ（pnpm art が同じ範囲で切る）。
 * aspect は pnpm art が書く（幅÷高さ。validate-content が WebP と照らす）
 */
export const ArtSetSchema = z.strictObject({
  aspect: z.number().positive(),
  scale: z.number().min(ART_SCALE_MIN).max(ART_SCALE_MAX).optional(),
  /** 戦闘の敵だけに使う倍率。図鑑・仲間・物語は scale のまま */
  battleScale: z.number().min(ART_SCALE_MIN).max(ART_SCALE_MAX).optional(),
  eyes: ArtEyesSchema.optional(),
  arms: z.array(ArtArmSchema).min(1).optional(),
  defeated: z.boolean().optional(),
  /**
   * 待機の動きを「ゆっくり息をする」にする（伏せた ぬし など。立っている子の弾む動きだと、体ごと上下に浮いて見える。
   * M27、いその指摘 2026-12-18）
   */
  calm: z.boolean().optional(),
})
export type ArtSet = z.infer<typeof ArtSetSchema>

/** 背景の縦横の比（幅÷高さ）。pnpm art が書き、validate-content が WebP と照らす（M10 の D1） */
const aspect = z.number().positive()

/** 地図のタイルの中の点（tile は下から 0 始まり。x・y はそのタイルの中の 0〜1。M14 の D2） */
export const MapPointSchema = z.strictObject({ tile: z.int().min(0), x: ratio, y: ratio })
export type MapPoint = z.infer<typeof MapPointSchema>

/** 入り口のそばで跳ねるモンスターの数の上限（M14 の D15） */
export const MAP_CRITTERS_MAX = 4

/** 地図の絵の上の小さな動きの種類（M14 の D15）：煙・きらめき・灯り・鳥 */
/**
 * 絵の上の小さな動きの種類（M14 の D15）。smoke〜birds は1か所の動き、
 * snow 以降はエリアに粒を舞わせる動き（雪・火の粉・葉・花びら・泡・紙ふぶき・ほたる・光の粒。M14 の実機の指摘）
 */
export const MAP_AMBIENT_KINDS = [
  'smoke',
  'sparkle',
  'glow',
  'birds',
  'snow',
  'embers',
  'leaves',
  'petals',
  'bubbles',
  'confetti',
  'fireflies',
  'motes',
] as const
export const MapAmbientSchema = z.strictObject({
  kind: z.enum(MAP_AMBIENT_KINDS),
  tile: z.int().min(0),
  x: ratio,
  y: ratio,
})
export type MapAmbient = z.infer<typeof MapAmbientSchema>

/** 地図の入り口（area はエリアの ID。まだ作っていないエリアの仮の ID も書く。M10 の D1・M14 の D2） */
export const MapSpotSchema = z.strictObject({
  area: slug,
  tile: z.int().min(0),
  x: ratio,
  y: ratio,
  /** 出会ったモンスターが跳ねる点（M14 の D15。なければ出さない） */
  critters: z.array(MapPointSchema).max(MAP_CRITTERS_MAX).optional(),
  /** エリアの紋章の絵（mapEmblem の背景。M14 の D16。なければ SVG の紋章） */
  emblem: slug.optional(),
})
export type MapSpot = z.infer<typeof MapSpotSchema>

/** タイルを重ねる割合の上限（タイルの高さに対する。M14 の D2） */
export const MAP_OVERLAP_MAX = 0.3
/** 画像の書き出しの幅（px） */
const artWidth = z.int().min(64)

/**
 * 背景。戦闘（focusY：たての見せる位置）と、一人称のフィールド（消失点・看板・出会いの位置）と、
 * 冒険の地図（入り口を道の順に並べる。配列の順が「前のエリア・次のエリア」を決める。M10 の D1）
 */
export const BackdropSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('battle'), aspect, focusY: ratio }),
  /** タイトルの1枚絵（M10 の D7）。focusY は狭い画面で見せる位置 */
  z.strictObject({ kind: z.literal('title'), aspect, focusY: ratio }),
  /** ゲーム名のロゴ（M10。透明な背景。タイトルの空に重ねる） */
  z.strictObject({ kind: z.literal('logo'), aspect }),
  /** 呼び笛の絵（M20 の K7。透明な背景。ボタン・母の窓・笛の演出に出す。なければ SVG） */
  z.strictObject({ kind: z.literal('whistle'), aspect }),
  /** エリアの窓の絵（M10。透明な背景の枠と地。地図で入り口を押したときの窓に敷き、文字とボタンは上に重ねる） */
  z.strictObject({ kind: z.literal('sheet'), aspect }),
  /**
   * 冒険の地図（M14 の D2）：タイル（mapTile の背景）を下から順に積む。絵のファイルは持たない。
   * 上のタイルを下のタイルの上に overlap（タイルの高さに対する割合）だけ重ねる。
   * road[i] は入り口 i から i+1 への道の点（入り口の数 − 1 本）
   */
  z.strictObject({
    kind: z.literal('map'),
    tiles: z.array(slug).min(1),
    overlap: z.number().min(0).max(MAP_OVERLAP_MAX),
    spots: z
      .array(MapSpotSchema)
      .min(1)
      .refine((spots) => unique(spots.map((s) => s.area)), '入り口のエリアが重複しています'),
    /** 入り口 i から i+1 への道の点（本数は入り口の数 − 1） */
    road: z.array(z.array(MapPointSchema).min(1)),
    ambient: z.array(MapAmbientSchema).optional(),
    /** 行けないエリアの目印を覆う雲の絵（mapCloud の背景。入り口の順に使い回す。なければ SVG の雲。M14 の D13） */
    clouds: z.array(slug).optional(),
    /** まだ行けないエリアの紋章に重ねる錠の絵（mapEmblem の背景。なければ SVG の錠。M14 の D16） */
    lock: slug.optional(),
  }),
  /** 地図の雲の絵（M14 の D13。青い背景を切り抜く） */
  z.strictObject({ kind: z.literal('mapCloud'), aspect }),
  /** 地図の印の絵：エリアの紋章と錠（M14 の D16。青い背景を切り抜く） */
  z.strictObject({ kind: z.literal('mapEmblem'), aspect }),
  /** 地図のタイル1枚（M14 の D3）。widths は書き出した幅（大きい順。pnpm art が書く） */
  z.strictObject({
    kind: z.literal('mapTile'),
    aspect,
    widths: z
      .array(artWidth)
      .min(1)
      .refine((w) => w.every((v, i) => i === 0 || v < (w[i - 1] ?? 0)), '幅は大きい順に書きます'),
  }),
  z.strictObject({
    kind: z.literal('field'),
    aspect,
    vanish: point,
    sign: z
      .strictObject({
        x: ratio,
        y: ratio,
        w: ratio,
        rot: z.number().min(-SIGN_ROTATION_LIMIT).max(SIGN_ROTATION_LIMIT),
      })
      .optional(),
    encounter: point,
  }),
])
export type Backdrop = z.infer<typeof BackdropSchema>

/** 表示のデータ（src/data/art.json） */
export const ArtCatalogSchema = z.strictObject({
  monsters: z.record(slug, ArtSetSchema),
  backdrops: z.record(slug, BackdropSchema),
})
export type ArtCatalog = z.infer<typeof ArtCatalogSchema>

export const EMPTY_ART_CATALOG: ArtCatalog = { monsters: {}, backdrops: {} }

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
  /**
   * 得意ジャンル（M19 の D3・N13）。仲間のときは、このジャンルの正解で ＋1。敵のときは、このジャンルの正解で −1。
   * 弱点と同じジャンルにはしない（parseContent がエラーにする）
   */
  favorite: GenreIdSchema,
  /** 仲間のときのスキル（M19 の D7） */
  skill: z.enum(COMPANION_SKILL_IDS),
  /** 仲間のときの HP の伸び方の型（M19 の N2） */
  hpType: z.enum(HP_TYPES),
  /** 仲間のときの攻撃の演出（M19 の N17。キャラの特徴に合わせる） */
  attackStyle: z.enum(ATTACK_STYLES),
  art: MonsterArtSchema,
  /** 図鑑の説明文（ふりがな記法つき） */
  description: nonEmpty,
  /** ためる攻撃をする（ボスだけ。間隔と強さは BALANCE.bossCharge。M15 の D2） */
  charge: z.literal(true).optional(),
  /**
   * 全体攻撃（強敵だけ）：攻撃が、気絶していない仲間の全員に当たる（M19、いその決定 2026-12-11「強敵は全体攻撃してくるのは全然あり」）。
   * 1匹のときは今までと同じで、つれている数が多いほど受ける量の合計が増える
   */
  sweep: z.literal(true).optional(),
})
export type Monster = z.infer<typeof MonsterSchema>

/** エリアの中のステージ（M13 の D1） */
/**
 * ステージのミッション（M13 の 7.2。王冠1つずつ）。テーマを9つ決めておき、ステージごとに合うものを3つ当てはめる
 * （ユーザーの指摘：全ステージで同じ3つにしない。クリアそのものは王冠にしない）。判定は src/game/missions.ts
 */
export const MissionSchema = z.discriminatedUnion('kind', [
  /** 間違えずに クリア */
  z.strictObject({ kind: z.literal('noMiss') }),
  /** questions 問 以内で クリア（ボスのステージはボス戦を含む） */
  z.strictObject({ kind: z.literal('quick'), questions: positiveInt }),
  /** コンボ combo を 出す */
  z.strictObject({ kind: z.literal('combo'), combo: positiveInt }),
  /** 弱点で count 回 攻撃 */
  z.strictObject({ kind: z.literal('weakness'), count: positiveInt }),
  /** ★stars 以上に count 問 正解 */
  z.strictObject({ kind: z.literal('stars'), stars: StarsSchema, count: positiveInt }),
  /** genre に count 問 正解 */
  z.strictObject({ kind: z.literal('genre'), genre: GenreIdSchema, count: positiveInt }),
  /** count 種類の ジャンルで 正解 */
  z.strictObject({ kind: z.literal('variety'), count: positiveInt }),
  /** 仲間の スキルを count 回 使う（M19 の D14。v0.3 までの「大技で ○回」の位置） */
  z.strictObject({ kind: z.literal('skill'), count: positiveInt }),
  /** 仲間の HP の合計を、最大HP の合計の 半分 以上 残して クリア */
  z.strictObject({ kind: z.literal('keepHp') }),
])
export type Mission = z.infer<typeof MissionSchema>

export const StageSchema = z.strictObject({
  /**
   * ステージの名前（ふりがな記法つき。道中の札・ステージの札。M16 の実機の指摘）。
   * 本番のデータでは全部のステージに書く（text.test.ts が確かめる）。テスト用のデータでは省いてよい
   */
  name: nonEmpty.optional(),
  /** このステージで戦うザコの数 */
  zakoCount: positiveInt,
  /** このステージに出るザコ（ステージに入るとき、ここから zakoCount 体を選ぶ） */
  monsterIds: z.array(slug).min(1).refine(unique, 'monsterIds が重複しています'),
  /**
   * 道の絵（art.json の backdrops のキー）の並び。i 体目の前の道は fields[floor(i × 枚数 ÷ zakoCount)]、
   * ボスの手前は最後の絵（倒すたびに道が進む。M15 の D7）
   */
  fields: z.array(slug).min(1).optional(),
  /** ミッション（3つ。M13 の 7.2） */
  missions: z.array(MissionSchema).length(3),
  /**
   * 目安 Lv（M25 の D6）：難易度ごとの、仲間の顔ぶれの平均 Lv の目安（ステージ一覧のカードに出す）。
   * ザコのステージは初めて始めるとき、ぬしのいる最後のステージは初めて勝ったときの値（pnpm sim --guide）。
   * テストの fixtures を壊さないよう省いてよい。値の範囲と「奥ほど下がらない」は parseContent が検査する
   */
  guide: z
    .strictObject({ relaxed: positiveInt, normal: positiveInt, challenge: positiveInt })
    .optional(),
})
export type Stage = z.infer<typeof StageSchema>

export const AreaSchema = z
  .strictObject({
    id: slug,
    order: positiveInt,
    /** ふりがな記法つき */
    name: nonEmpty,
    /** 弱点の傾向（説明・ヒント用） */
    theme: z.array(GenreIdSchema).refine(unique, 'theme が重複しています'),
    /**
     * ステージ（ザコ数体のまとまり。M13 の D1）。最後のステージの奥にボス。
     * エリアのザコの一覧は、ステージの monsterIds の和（areaZakoIds）
     */
    stages: z.array(StageSchema).min(1),
    bossId: slug,
    /** チュートリアル戦で使うザコ（最初のエリアだけ） */
    tutorialMonsterId: slug.optional(),
    /**
     * レアモンスター（M16 の D3）。ステージの頭でザコを選ぶとき、BALANCE.rare.chancePerStage の割合で1体と入れ替わる。
     * ステージの monsterIds には入れない。図鑑のエリア・全体の数には数えず、「レア n/M」と別に数える
     */
    rareMonsterId: slug.optional(),
    /**
     * 修行の子（M21 の D1）。1段目・2段目・3段目の順。ぬしに勝った後の「修行」にだけ出る。
     * 図鑑の数・笛の候補・仲間の一覧には入れない（areaMonsterIds に入らない）
     */
    trainingMonsterIds: z
      .array(slug)
      .length(TRAINING_FORMS)
      .refine(unique, 'trainingMonsterIds が重複しています')
      .optional(),
    /** 再挑戦時にまれに出る隠しモンスター（v1.0。レアとは別の枠） */
    hiddenMonsterIds: z.array(slug).refine(unique, 'hiddenMonsterIds が重複しています').optional(),
    /** 背景（art.json の backdrops のキー）。道の絵はステージの field（M13 の D1） */
    art: z
      .strictObject({
        battle: slug.optional(),
        boss: slug.optional(),
        /** 地図のエリアの窓の絵（M10。なければ CSS の窓） */
        sheet: slug.optional(),
      })
      .optional(),
  })
  .refine((a) => a.theme.length > 0 || a.id === 'darkforest' || a.id === 'castle', {
    message: 'テーマを指定してください',
    path: ['theme'],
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
  /** 絵の表示のデータ（art.json） */
  art: ArtCatalog
}>
