// pnpm sim の設定（design.md 7.3、M2 の 2.8・D14・D21）。
// 想定プレイヤーと合格の目安は、ゲームの数値ではないので BALANCE には入れず、ここに置く。

import type { Balance } from '../../src/game/balance.ts'
import type { Knowledge, SimPolicy } from '../../src/game/simulate.ts'
import type { CompanionSkillId, Difficulty, StarCounts, Stars } from '../../src/game/types.ts'

/** 想定するプレイヤー（★1〜★5 を「知っている」割合。design.md 7.3） */
export const PLAYERS = {
  low: { label: '低学年', rates: [0.6, 0.25, 0, 0, 0] },
  mid: { label: '中学年', rates: [0.8, 0.45, 0.15, 0, 0] },
  adult: { label: '大人', rates: [0.97, 0.93, 0.8, 0.55, 0.3] },
} as const satisfies Record<string, { label: string; rates: StarCounts }>
export type PlayerId = keyof typeof PLAYERS

export const DIFFICULTY_LABELS: Readonly<Record<Difficulty, string>> = {
  relaxed: 'のんびり',
  normal: 'ふつう',
  challenge: 'ちょうせん',
}

export function knowledgeOf(player: PlayerId): Knowledge {
  const rates: readonly number[] = PLAYERS[player].rates
  return ({ stars }: { stars: Stars }) => rates[stars - 1] ?? 0
}

/**
 * 問題の組（D21）
 * - playtest1：森の弱点の手作業ジャンル（モンスターのデータから求める）＋さんすう。1回目のプレイテストと同じ形
 * - v01：手作業の11ジャンル＋さんすう。v0.1 の完成形
 * - production：本番の問題（src/data/questions）
 */
export type GenreSet = 'playtest1' | 'v01' | 'production'
/**
 * 合成の問題の在庫（D21）
 * - target：★ごとに contentTargets.starCounts（5/4/4/3/2）。実際の在庫と同じ
 * - deep：各枠 DEEP_STOCK 問。在庫が尽きない場合の参考
 */
export type Stock = 'target' | 'deep'
export const DEEP_STOCK = 200

/**
 * 合格の目安を判定する組（v2.4 の決定）。1回目のプレイテストの形（playtest1）は、
 * ジャンルが少なく弱点が候補に出やすいので、判定せずに参考として表だけ出す
 */
export const JUDGED_SETS: readonly GenreSet[] = ['v01', 'production']

export const GENRE_SET_LABELS: Readonly<Record<GenreSet, string>> = {
  playtest1: '森の弱点6ジャンル＋さんすう（1回目のプレイテスト）',
  v01: '手作業11ジャンル＋さんすう（v0.1）',
  production: '本番の問題',
}

export type Scenario = {
  readonly group: 'judge' | 'reference'
  /** 参考のシナリオの説明 */
  readonly note: string
  readonly player: PlayerId
  readonly difficulty: Difficulty
  readonly genreSet: GenreSet
  readonly stock: Stock
  readonly policy: Omit<SimPolicy, 'knowledge'>
  /**
   * 顔ぶれ（M19 の D13・N17）。first＝実態の顔ぶれ（知恵比べから森 → 洞窟 → 遺跡と続けて遊び、エリアの頭で
   * PARTY_SIZE_BY_AREA の数まで仲間を足す。呼び笛（M20）で序盤から仲間が増える前提。判定に使う）。
   * best＝BEST_GROUPS のうち、ボス初挑戦の勝率がいちばん高い3匹（エリアごとに開始の save を作る。参考）
   */
  readonly party?: PartyKind
  /** BALANCE を差し替える項目（ボス敗北時の経験値なし、★の先出しなど） */
  readonly balance?: Partial<Pick<Balance, 'bossDefeatExpRate' | 'starPreview' | 'rare'>>
  /** ボスの ためる攻撃を外す（参考の行「ためる攻撃なし」。M15 の D9） */
  readonly noCharge?: boolean
  /** 金の はねを ぜんぶ修行に使う（参考の行「修行を ぜんぶ」。M21 の D8） */
  readonly training?: boolean
}

/** sim で遊ばせるエリア（森 → 洞窟 → 遺跡 → 果物の島 → 雪山の村 → お祭りの町 → からくり工場 → 星の天文台 → 魔法の図書館 → 火山の谷 → 海の底の神殿 → おもちゃの国 → 空の神殿 → 氷の城塞 → 闇の森 と続けて遊ぶ。M15 の D9。本物の値は M16・M17・M23〜M34） */
export const SIM_AREA_IDS = [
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
  'skytemple',
  'ice',
  'darkforest',
  'castle',
] as const
export type SimAreaId = (typeof SIM_AREA_IDS)[number]
export const SIM_AREA_LABELS: Readonly<Record<SimAreaId, string>> = {
  forest: '森',
  cave: 'エリア2（海辺の洞窟）',
  ruins: 'エリア3（砂漠の遺跡）',
  fruit: 'エリア4（果物の島）',
  snow: 'エリア5（雪山の村）',
  festival: 'エリア6（お祭りの町）',
  factory: 'エリア7（からくり工場）',
  observatory: 'エリア8（星の天文台）',
  library: 'エリア9（魔法の図書館）',
  volcano: 'エリア10（火山の谷）',
  seatemple: 'エリア11（海の底の神殿）',
  toyland: 'エリア12（おもちゃの国）',
  skytemple: 'エリア13（空の神殿）',
  ice: 'エリア14（氷の城塞）',
  darkforest: 'エリア15（闇の森）',
  castle: 'エリア16（魔王の城）',
}

/**
 * 子どもの素朴な方針（M7 の D11・M19 の D13）：★がいちばん低い候補、仲間の スキルは使えたら すぐ使う
 */
export const KID_POLICY: Omit<SimPolicy, 'knowledge'> = {
  genreChoice: 'lowestStar',
  spells: 'use',
  afterBossLoss: 'retry',
  skills: 'asap',
  // M15：ボスが ためたら たて、候補がどれも★3 以上なら よびなおし
  shield: 'whenCharging',
  reroll: 'noEasy',
  // M27 の D5：こうたい を覚えたら（からくり工場の後）、気絶した子を控えと入れ替える（星の天文台は こうたい ありで遊ぶ）
  koutai: 'fainted',
}

/** 低学年：仲間の スキルは、顔が光ってから使う（3ターン遅れ。M19 の D13） */
export const LOW_POLICY: Omit<SimPolicy, 'knowledge'> = { ...KID_POLICY, skills: 'late' }

/** 大人の方針：知っている中で最大の★（期待ダメージが最大）、仲間の スキルは使えたら すぐ使う */
export const ADULT_POLICY: Omit<SimPolicy, 'knowledge'> = {
  genreChoice: 'bestExpected',
  spells: 'use',
  afterBossLoss: 'retry',
  skills: 'asap',
  // M15：ボスが ためたら たて、弱点が判明していて候補にないなら よびなおし
  shield: 'whenCharging',
  reroll: 'noWeakness',
  // M27 の D5：こうたい を覚えたら、気絶した子を控えと入れ替える
  koutai: 'fainted',
}

export const policyOf = (player: PlayerId) =>
  player === 'adult' ? ADULT_POLICY : player === 'low' ? LOW_POLICY : KID_POLICY

/**
 * こうたい の控え（M27 の D5）：こうたい を覚えた後のエリアの頭で、前のエリアのザコから足す仲間の数（顔ぶれには入れない）。
 * ボットは気絶した子を、控えの いちばん経験値の多い子と入れ替える（SimPolicy の koutai: 'fainted'）
 */
export const KOUTAI_RESERVE_SIZE = 3

/** whistle＝顔ぶれを笛で決める（M20 の D12。歯ごたえを見る行。合否に使わない） */
export type PartyKind = 'first' | 'best' | 'whistle'

/**
 * 判定（first）の顔ぶれの数（M19 の N17。いその決定 2026-12-11：「森も序盤で笛を吹ける。少なくとも2匹で進める前提」）。
 * キノコン1匹だけの sim はやめた（呼び笛のある遊び方と合わない）
 */
export const PARTY_SIZE_BY_AREA: Readonly<Record<SimAreaId, number>> = {
  forest: 2,
  cave: 3,
  ruins: 3,
  fruit: 3,
  snow: 3,
  festival: 3,
  factory: 3,
  observatory: 3,
  library: 3,
  volcano: 3,
  seatemple: 3,
  toyland: 3,
  skytemple: 3,
  ice: 3,
  darkforest: 3,
  castle: 3,
}
/** 足す仲間のスキルの順（そのエリアまでのザコから、まだ仲間でない子を、この順に選ぶ。ありがちな「混ぜ」の組） */
export const ADDED_SKILL_ORDER: readonly CompanionSkillId[] = [
  'cover',
  'starUp',
  'favoriteCall',
  'double',
]

/**
 * best の顔ぶれの候補（M19 の D13。スキルの型で組を作る）。boss は前のエリアの ぬし。
 * そのエリアまでのザコ（と前の ぬし）から、型の合う最初の子を選ぶ。そろわない組は回さない
 */
export const BEST_GROUPS: readonly {
  readonly label: string
  readonly slots: readonly (CompanionSkillId | 'boss')[]
}[] = [
  { label: '攻め', slots: ['double', 'starUp', 'favoriteCall'] },
  { label: '支え', slots: ['double', 'quickRead', 'cover'] },
  { label: '混ぜ', slots: ['double', 'starUp', 'cover'] },
  { label: 'ぬし入り', slots: ['boss', 'double', 'starUp'] },
]

/** best の開始の経験値を求めるために、first を回す回数（runs より少なければ runs） */
export const BEST_EXP_RUNS = 30

/** 参考の行の名前（基準の行が、この名前で行を探す） */
export const REF = {
  best: '3匹（best）',
  noSkills: '仲間の スキルを使わない',
  weaknessFirst: '弱点が分かれば弱点',
  previewOff: '★の先出しオフ',
  noShield: '救済の比較：たてなし',
  alwaysShield: '毎回たて',
  noReroll: 'よびなおしなし',
  noCharge: 'ためる攻撃なし',
  chargeHeal: 'ためたら いやし（案内に従う）',
  noRare: 'レアなし',
  whistle: '笛で仲間（whistle）',
  training: '修行を ぜんぶ',
} as const

const PLAYER_IDS: readonly PlayerId[] = ['low', 'mid', 'adult']
const DIFFICULTY_IDS: readonly Difficulty[] = ['relaxed', 'normal', 'challenge']

/** シナリオの一覧。questions が production のときは、判定の組を本番の問題だけにする */
export function scenarios(questions: 'synthetic' | 'production'): Scenario[] {
  const judgeSets: readonly GenreSet[] =
    questions === 'production' ? ['production'] : ['playtest1', 'v01']
  // 判定は★の先出しオン（BALANCE の既定。M7 の D11）
  const judge: Scenario[] = judgeSets.flatMap((genreSet) =>
    PLAYER_IDS.flatMap((player) =>
      DIFFICULTY_IDS.flatMap((difficulty) =>
        (['use', 'healOnly', 'none'] as const).map(
          (spells): Scenario => ({
            group: 'judge',
            note: '',
            player,
            difficulty,
            genreSet,
            stock: 'target',
            policy: { ...policyOf(player), spells },
          }),
        ),
      ),
    ),
  )
  const refSet: GenreSet = questions === 'production' ? 'production' : 'v01'
  const ref = (
    note: string,
    player: PlayerId,
    overrides: Partial<Omit<Scenario, 'group' | 'note' | 'player'>> = {},
  ): Scenario => ({
    group: 'reference',
    note,
    player,
    difficulty: 'relaxed',
    genreSet: refSet,
    stock: 'target',
    policy: policyOf(player),
    ...overrides,
  })
  const reference: Scenario[] = [
    // N16：3匹なら ある程度 簡単でよい。上限（K8 の 50〜75%）は参考として出し、合否に使わない
    ref(REF.best, 'adult', { difficulty: 'challenge', party: 'best' }),
    ref(REF.best, 'mid', { party: 'best' }),
    // M20 の D12：笛で顔ぶれを決める（エリアの頭で吹けるだけ吹き、Lv の高い3匹）
    ...(['low', 'mid'] as const).map((p) => ref(REF.whistle, p, { party: 'whistle' })),
    ref(REF.whistle, 'adult', { difficulty: 'challenge', party: 'whistle' }),
    // M21 の D8：はねを もらうたびに修行（ぬしに着く Lv・ぬし初挑戦の勝率を、修行なしと比べる）
    ref(REF.training, 'mid', { training: true }),
    ref(REF.training, 'adult', { difficulty: 'normal', training: true }),
    ref(REF.training, 'adult', { difficulty: 'challenge', training: true }),
    ref(REF.noSkills, 'mid', { policy: { ...KID_POLICY, skills: 'none' } }),
    ...(['low', 'mid'] as const).map((p) =>
      ref(REF.weaknessFirst, p, {
        policy: { ...policyOf(p), genreChoice: 'weaknessElseLowest' },
      }),
    ),
    ...PLAYER_IDS.map((p) =>
      ref(REF.previewOff, p, {
        policy: { ...policyOf(p), genreChoice: 'weaknessIfKnown' },
        balance: { starPreview: false },
      }),
    ),
    ...(['low', 'mid'] as const).flatMap((p) => [
      ref('2連敗したら入口から（v2.3）', p, {
        policy: { ...policyOf(p), afterBossLoss: 'walkAfterStreak' },
      }),
      ref('ボス敗北時の経験値なし', p, { balance: { bossDefeatExpRate: 0 } }),
    ]),
    ref('ジャンルをランダムに選ぶ', 'mid', { policy: { ...KID_POLICY, genreChoice: 'random' } }),
    // M15：まもりのたて・よびなおし・ためる攻撃（エリア2・3 で意味がある。D9）
    ...(['low', 'mid'] as const).map((p) =>
      ref(REF.noShield, p, { policy: { ...policyOf(p), shield: 'none' } }),
    ),
    ref(REF.alwaysShield, 'mid', { policy: { ...KID_POLICY, shield: 'always' } }),
    ref(REF.noCharge, 'mid', { noCharge: true }),
    // M16 の D6：直した ためる攻撃の案内に従う子と、レアの経験値の効き目（ボスに着く Lv を比べる）
    ref(REF.chargeHeal, 'mid', { policy: { ...KID_POLICY, chargeHeal: true } }),
    ...(['low', 'mid'] as const).map((p) =>
      ref(REF.noRare, p, { balance: { rare: { chancePerStage: 0 } } }),
    ),
    ref(REF.noReroll, 'mid', { policy: { ...KID_POLICY, reroll: 'none' } }),
    ref(REF.noReroll, 'adult', {
      difficulty: 'challenge',
      policy: { ...ADULT_POLICY, reroll: 'none' },
    }),
    ref('よびなおしあり（大人・ちょうせん）', 'adult', { difficulty: 'challenge' }),
  ]
  if (questions === 'synthetic') {
    reference.push(
      ref('在庫が尽きない（各枠200問）', 'low', { stock: 'deep' }),
      ref('在庫が尽きない（各枠200問）', 'mid', { stock: 'deep' }),
    )
  }
  return [...judge, ...reference]
}

/** 合格の目安（design.md 7.3）。呪文 use で判定し、いやしだけの値も並べて出す */
export type Target = {
  readonly label: string
  readonly player: PlayerId
  readonly difficulty: Difficulty
  readonly metric:
    | 'bossFirstTryWin'
    | 'bossLoss3Plus'
    | 'questionsMean'
    | 'stage1FirstTry'
    | 'zakoLossMean'
    | 'zakoBattleQuestionsMean'
    | 'stageQuestionsMean'
    | 'firstBossLevelMean'
  readonly min?: number
  readonly max?: number
  /** どのエリアの目安か（省略すると森。M15 の D9） */
  readonly area?: SimAreaId
}

// ステージ制の合格の目安（M13 の D6。design.md 7.3）。M19 の D13 の B で、全体を少し厳しくした
// （2026-12-11 いその決定「わりと歯ごたえのある難易度にしたい」）。判定はどれも first（実態の顔ぶれ：森2匹・洞窟と遺跡3匹。N17）。
// 値は sim で仮決めしたもので、いそが触って決める（K6）
const baseTargets = (area: SimAreaId): Target[] => [
  {
    // 下限：森 20% → 10%（N16 で、エリアが進むほど 1匹では辛く。洞窟・遺跡は 5%）
    label: 'ボスへの初挑戦で勝つ割合',
    player: 'mid',
    difficulty: 'relaxed',
    metric: 'bossFirstTryWin',
    min: area === 'forest' ? 0.1 : 0.05,
    max: 0.7,
    area,
  },
  {
    label: 'ボスに3回以上負ける割合',
    player: 'mid',
    difficulty: 'relaxed',
    metric: 'bossLoss3Plus',
    max: 0.15,
    area,
  },
  {
    label: 'ボスに3回以上負ける割合',
    player: 'low',
    difficulty: 'relaxed',
    metric: 'bossLoss3Plus',
    max: 0.2,
    area,
  },
  {
    label: 'ステージ1を はじめての挑戦で クリアする割合',
    player: 'low',
    difficulty: 'relaxed',
    metric: 'stage1FirstTry',
    min: 0.85,
    area,
  },
  {
    label: 'ザコに負ける回数（平均。チュートリアル戦を除く）',
    player: 'low',
    difficulty: 'relaxed',
    metric: 'zakoLossMean',
    max: area === 'forest' ? 1.2 : 1.8,
    area,
  },
  // 詰まりすぎの下限を、実態の顔ぶれで ちょうせん・ふつう に挑む人でも置く（計画レビュー（GD）の必須1）。
  // 大人・ちょうせんの「ボス初挑戦 85% 以上」（v2.4 の決定）は外した（D13）
  {
    label: 'ボスに3回以上負ける割合',
    player: 'adult',
    difficulty: 'challenge',
    metric: 'bossLoss3Plus',
    max: 0.15,
    area,
  },
  // ふつう・ちょうせん は大人向け（いその決定 2026-12-11「案1：やさしい＝子ども、ふつう・ちょうせん＝大人」。
  // 遊ぶ家族は 7歳の娘が やさしい、ほかは高校生以上）。歯ごたえを出し、森は半分くらい、奥ほど辛く
  {
    label: 'ボスに3回以上負ける割合',
    player: 'adult',
    difficulty: 'normal',
    metric: 'bossLoss3Plus',
    max: 0.15,
    area,
  },
  {
    label: 'ボスへの初挑戦で勝つ割合',
    player: 'adult',
    difficulty: 'normal',
    metric: 'bossFirstTryWin',
    min: area === 'forest' ? 0.35 : 0.25,
    max: area === 'forest' ? 0.65 : 0.6,
    area,
  },
  {
    label: 'ボスへの初挑戦で勝つ割合',
    player: 'adult',
    difficulty: 'challenge',
    metric: 'bossFirstTryWin',
    min: 0.15,
    max: 0.5,
    area,
  },
  {
    // 森：14体＋ボス。1問20秒として 30分（M13 の D6）。お祭りの町・からくり工場・星の天文台は6ステージ（体数 24）なので ×6/5（M24 の Q12 の案。M25〜M27）。魔法の図書館・火山の谷・海の底の神殿・おもちゃの国は7ステージ（体数 28）なので ×7/5（M28〜M31）
    label: 'クリアまでの問題数（平均）',
    player: 'mid',
    difficulty: 'relaxed',
    metric: 'questionsMean',
    max:
      area === 'forest'
        ? 90
        : area === 'cave'
          ? 125
          : area === 'festival' || area === 'factory' || area === 'observatory'
            ? 192
            : SIM_AREA_IDS.indexOf(area) >= SIM_AREA_IDS.indexOf('library')
              ? 224
              : 160,
    area,
  },
  ...(area === 'forest'
    ? []
    : [
        {
          label: 'ザコ1戦の問題数（平均）',
          player: 'mid',
          difficulty: 'relaxed',
          metric: 'zakoBattleQuestionsMean',
          // ザコ戦のテンポ（docs/tempo-zako.md、いその決定 2026-12-11）：7 → 5.5
          max: 5.5,
          area,
        } as const,
        {
          // 大人のザコ1戦（docs/tempo-zako.md。見込み 3.0〜3.1）
          label: 'ザコ1戦の問題数（平均）',
          player: 'adult',
          difficulty: 'normal',
          metric: 'zakoBattleQuestionsMean',
          max: 3.5,
          area,
        } as const,
        {
          label: '1ステージの問題数（平均）',
          player: 'mid',
          difficulty: 'relaxed',
          metric: 'stageQuestionsMean',
          max: 30,
          area,
        } as const,
      ]),
]

export const TARGETS: readonly Target[] = SIM_AREA_IDS.flatMap(baseTargets)

export const SIM_DEFAULTS = {
  runs: 1000,
  seed: 1,
  /** これだけ答えてもクリアできなければ打ち切る */
  maxQuestions: 500,
} as const
