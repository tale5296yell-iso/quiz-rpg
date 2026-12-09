// pnpm sim の設定（design.md 7.3、M2 の 2.8・D14・D21）。
// 想定プレイヤーと合格の目安は、ゲームの数値ではないので BALANCE には入れず、ここに置く。

import type { Balance } from '../../src/game/balance.ts'
import type { Knowledge, SimPolicy } from '../../src/game/simulate.ts'
import type { Difficulty, StarCounts, Stars } from '../../src/game/types.ts'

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
  /** BALANCE を差し替える項目（ボス敗北時の経験値なし、★の先出しなど） */
  readonly balance?: Partial<Pick<Balance, 'bossDefeatExpRate' | 'starPreview'>>
}

/**
 * 子どもの素朴な方針（M7 の D11）：★がいちばん低い候補、満タンですぐ ひっさつ、MP があれば ひのたま を先に
 */
export const KID_POLICY: Omit<SimPolicy, 'knowledge'> = {
  genreChoice: 'lowestStar',
  spells: 'use',
  afterBossLoss: 'retry',
  special: 'whenFull',
  attackSpell: 'whenever',
}

/** 大人の方針：知っている中で最大の★（期待ダメージが最大）、★3 以上で ひっさつ、ひのたま は使わない */
export const ADULT_POLICY: Omit<SimPolicy, 'knowledge'> = {
  genreChoice: 'bestExpected',
  spells: 'use',
  afterBossLoss: 'retry',
  special: 'whenFullStar3',
  attackSpell: 'none',
}

export const policyOf = (player: PlayerId) => (player === 'adult' ? ADULT_POLICY : KID_POLICY)

/** 参考の行の名前（救済の基準・ひのたま の基準が、この名前で行を探す） */
export const REF = {
  noHinotama: '救済の比較：ひのたまなし',
  noSpecial: 'ひっさつを使わない',
  weaknessFirst: '弱点が分かれば弱点',
  lowestHinotama: '★最小＋ひのたま',
  bestHinotama: '最善＋ひのたま',
  reserveHeal: 'ひのたまは いやし分を残す',
  previewOff: '★の先出しオフ',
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
    ...(['low', 'mid'] as const).flatMap((p) => [
      ref(REF.noHinotama, p, { policy: { ...KID_POLICY, attackSpell: 'none' } }),
      ref(REF.weaknessFirst, p, { policy: { ...KID_POLICY, genreChoice: 'weaknessElseLowest' } }),
    ]),
    ref(REF.noSpecial, 'mid', { policy: { ...KID_POLICY, special: 'none' } }),
    ref(REF.reserveHeal, 'mid', { policy: { ...KID_POLICY, attackSpell: 'reserveHeal' } }),
    ...(['relaxed', 'challenge'] as const).flatMap((difficulty) => [
      ref(REF.lowestHinotama, 'adult', {
        difficulty,
        policy: { ...ADULT_POLICY, genreChoice: 'lowestStar', attackSpell: 'whenever' },
      }),
      ref(REF.bestHinotama, 'adult', {
        difficulty,
        policy: { ...ADULT_POLICY, attackSpell: 'whenever' },
      }),
    ]),
    ...PLAYER_IDS.map((p) =>
      ref(REF.previewOff, p, {
        policy: { ...policyOf(p), genreChoice: 'weaknessIfKnown' },
        balance: { starPreview: false },
      }),
    ),
    ...(['low', 'mid'] as const).flatMap((p) => [
      ref('2連敗したら入口から（v2.3）', p, {
        policy: { ...KID_POLICY, afterBossLoss: 'walkAfterStreak' },
      }),
      ref('ボス敗北時の経験値なし', p, { balance: { bossDefeatExpRate: 0 } }),
    ]),
    ref('ジャンルをランダムに選ぶ', 'mid', { policy: { ...KID_POLICY, genreChoice: 'random' } }),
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
  readonly min?: number
  readonly max?: number
}

// ステージ制の合格の目安（M13 の D6。design.md 7.3）
export const TARGETS: readonly Target[] = [
  {
    // 今までの「初見クリア率」を、ステージ制でいちばん近い所（ボスへの初挑戦）に移した
    // 下限 50% から下げた（2026-12-09、ユーザーの指示：ボスの前のステージはザコ4匹のまま。子どものクリア率は
    // 低めでよい。結局は問題の難しさ次第）。3回以上負ける割合（下の目安）で、やり直しが続きすぎないかを見る
    label: 'ボスへの初挑戦で勝つ割合',
    player: 'mid',
    difficulty: 'relaxed',
    metric: 'bossFirstTryWin',
    min: 0.2,
    max: 0.7,
  },
  {
    label: 'ボスに3回以上負ける割合',
    player: 'mid',
    difficulty: 'relaxed',
    metric: 'bossLoss3Plus',
    max: 0.1,
  },
  {
    label: 'ボスに3回以上負ける割合',
    player: 'low',
    difficulty: 'relaxed',
    metric: 'bossLoss3Plus',
    max: 0.15,
  },
  {
    label: 'ステージ1を はじめての挑戦で クリアする割合',
    player: 'low',
    difficulty: 'relaxed',
    metric: 'stage1FirstTry',
    min: 0.9,
  },
  {
    label: 'ザコに負ける回数（平均。チュートリアル戦を除く）',
    player: 'low',
    difficulty: 'relaxed',
    metric: 'zakoLossMean',
    max: 1,
  },
  {
    // v2.4 の決定で上限をなくした。森では大人は負けなくてよく、手応えは記録（ノーダメージなど）で作る
    label: 'ボスへの初挑戦で勝つ割合',
    player: 'adult',
    difficulty: 'challenge',
    metric: 'bossFirstTryWin',
    min: 0.85,
  },
  {
    // 14体＋ボス。1問20秒として 30分（M13 の D6）
    label: 'クリアまでの問題数（平均）',
    player: 'mid',
    difficulty: 'relaxed',
    metric: 'questionsMean',
    max: 90,
  },
]

export const SIM_DEFAULTS = {
  runs: 1000,
  seed: 1,
  /** これだけ答えてもクリアできなければ打ち切る */
  maxQuestions: 500,
} as const
