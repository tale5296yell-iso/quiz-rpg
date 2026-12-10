// バランスの数値は、すべてここに集める（design.md 8.4）。
// 例外：モンスターの HP・攻撃力・経験値は、コンテンツの JSON（src/data/）に書く。
// 値を変えたら、design.md の該当の節（4.2・4.5・4.8・4.10・7章・8.4）と15章、
// docs/PROGRESS.md も同じ作業の中で直す。
// ロジックはこの BALANCE を直接 import せず、Balance 型の値を ctx などで受け取る（tests/architecture.test.ts が検査する）。

import type { Difficulty, SpellId, StarCounts, Stars } from './types.ts'

/** ★1〜★5 の出現の重み（合計100） */
export type StarWeights = readonly [number, number, number, number, number]

export type SpellBalance = {
  /** 習得するレベル */
  readonly learnLevel: number
  /** 消費MP */
  readonly mpCost: number
  /**
   * 最初に入る版。M15 で v0.3 の呪文も実装した（M2 の D12 の「v0.3 は習得しない」はなくした）。
   * 'v0.3' の呪文は、M15 の前に習得 Lv を越えていたプレイヤーに地図で知らせる（M15 の D4）
   */
  readonly since: 'v0.1' | 'v0.2' | 'v0.3'
}

/** ゲームのロジックが受け取るバランス設定の型（テストでは値を差し替えて渡せる） */
export type Balance = {
  readonly difficultyWeights: Readonly<Record<Difficulty, StarWeights>>
  /** 毎ターン表示するジャンルの候補の数 */
  readonly genreChoicesPerTurn: number
  /** ★の先出し（design.md 4.3。v0.2 から初期値オン。画面では端末の設定で上書きする） */
  readonly starPreview: boolean
  /** 弱点を突いたときの倍率 */
  readonly weaknessMultiplier: number
  /** ひっさつ（design.md 4.5、M7 の D1〜D3） */
  readonly special: {
    /** ゲージの長さ（正解で +1。満タンで ためられる） */
    readonly gaugeMax: number
    /** ためて正解したときの倍率 */
    readonly multiplier: number
  }
  readonly player: {
    readonly baseHp: number
    readonly hpPerLevel: number
    readonly baseMp: number
    readonly mpPerLevel: number
  }
  /** 累計の必要経験値。index = レベル - 1。レベルの上限は、この配列の長さ */
  readonly expTable: readonly number[]
  /**
   * M14 までのレベルの上限（表が Lv10 までだった）。これを越えたプレイヤーには、地図で「レベルが 上がった」を
   * 1回知らせる（表を伸ばして、貯まっていた経験値がレベルに変わるため。M15 の D4）
   */
  readonly previousMaxLevel: number
  /**
   * ボスの ためる攻撃（monsters.json の charge が true のボスだけ。M15 の D2）。
   * 敵の番を数え、every 回ごとに1回 ためて（その番は攻撃しない）、次の番に 攻撃力 × multiplier
   */
  readonly bossCharge: {
    readonly every: number
    readonly multiplier: number
  }
  /**
   * レアモンスター（M16 の D3）。ステージの頭でザコの並びを決めるとき、この割合で1体をエリアのレアに入れ替える
   * （1ステージに多くて1体。いその決定：いつも約5%、エリアをクリアした後も変えない）
   */
  readonly rare: {
    readonly chancePerStage: number
  }
  /** ボス敗北時の経験値 = ボスの経験値 × 与ダメ ÷ 最大HP × この値（切り捨て） */
  readonly bossDefeatExpRate: number
  /** エリア内で同じ問題を出さない、直近の問題数 */
  readonly recentQuestionWindow: number
  /** さんすうの選択肢を作り直す回数の上限 */
  readonly sansuMaxRetries: number
  readonly spells: Readonly<Record<SpellId, SpellBalance>> & {
    readonly iyashi: SpellBalance & {
      /** 最大HPに対する回復の割合（切り上げ） */
      readonly healRate: number
    }
    readonly futatsukeshi: SpellBalance & {
      /** 消すまちがいの数 */
      readonly removeCount: number
    }
    readonly hinotama: SpellBalance & {
      /** 次の正解の強め方（M7 の D3）。plus：★×弱点 ＋ plus。double：★ × multiplier（弱点と重ならない） */
      readonly effect: 'plus' | 'double'
      readonly plus: number
      readonly multiplier: number
    }
  }
  readonly relief: {
    /** 同じエリアでこの回数続けて負けたら「のんびり」を提案する */
    readonly suggestRelaxedAfterLosses: number
    /** ボスにこの回数続けて負けたら「もういちど ボスへ」を強調する（v2.4 の決定。入口からより挑み直す方が越えやすい） */
    readonly recommendRetryAfterBossLosses: number
  }
  readonly danger: {
    /** HP がこの値 × 敵の攻撃力 以下になったら、危険時の案内を出す */
    readonly hpAtOrBelowEnemyAttackTimes: number
  }
  readonly tutorial: {
    /** チュートリアル戦の1問目の★ */
    readonly firstQuestionStars: Stars
  }
  /** コンテンツの文字数の上限（超えたら validate-content が警告する） */
  readonly contentLimits: {
    readonly questionText: number
    readonly choice: number
    readonly explanation: number
    /** モンスターの名前（表示文字の数） */
    readonly monsterName: number
    /** モンスターの説明文（表示文字の数。倒したときの cue の欄に収まる長さ。M3 の D31） */
    readonly monsterDescription: number
  }
  /** 問題数の目標（design.md 5.2。validate-content と approve が不足を表示する） */
  readonly contentTargets: {
    /** 手作業のジャンル1つあたりの、★ごとの目標数（v0.1） */
    readonly starCounts: StarCounts
  }
  /** コンテンツの作り方の決まり（validate-content が警告する） */
  readonly contentRules: {
    /** ザコのうち、エリアのテーマのジャンルを弱点にするものの割合（design.md 4.9「約4割」） */
    readonly themeWeaknessRatio: { readonly min: number; readonly max: number }
  }
}

export const BALANCE = {
  difficultyWeights: {
    relaxed: [40, 30, 20, 8, 2],
    normal: [15, 25, 30, 20, 10],
    challenge: [2, 8, 20, 30, 40],
  },
  genreChoicesPerTurn: 4,
  starPreview: true,
  weaknessMultiplier: 2,
  special: {
    gaugeMax: 3,
    multiplier: 2,
  },
  player: {
    baseHp: 24,
    hpPerLevel: 6,
    baseMp: 5,
    mpPerLevel: 1,
  },
  expTable: [0, 8, 24, 45, 70, 98, 135, 180, 235, 300, 380, 470, 570, 680, 800],
  previousMaxLevel: 10,
  bossCharge: { every: 4, multiplier: 3 },
  rare: { chancePerStage: 0.05 },
  bossDefeatExpRate: 1,
  recentQuestionWindow: 20,
  sansuMaxRetries: 20,
  spells: {
    iyashi: { learnLevel: 1, mpCost: 3, since: 'v0.1', healRate: 0.5 },
    miyaburu: { learnLevel: 2, mpCost: 1, since: 'v0.1' },
    futatsukeshi: { learnLevel: 3, mpCost: 2, since: 'v0.1', removeCount: 2 },
    hinotama: { learnLevel: 4, mpCost: 2, since: 'v0.2', effect: 'plus', plus: 2, multiplier: 2 },
    yobinaoshi: { learnLevel: 6, mpCost: 1, since: 'v0.3' },
    mamorinotate: { learnLevel: 10, mpCost: 4, since: 'v0.3' },
  },
  relief: {
    suggestRelaxedAfterLosses: 2,
    recommendRetryAfterBossLosses: 2,
  },
  danger: {
    hpAtOrBelowEnemyAttackTimes: 1,
  },
  tutorial: {
    firstQuestionStars: 1,
  },
  contentLimits: {
    questionText: 60,
    choice: 12,
    explanation: 80,
    monsterName: 6,
    monsterDescription: 45,
  },
  contentTargets: {
    starCounts: [5, 4, 4, 3, 2],
  },
  contentRules: {
    themeWeaknessRatio: { min: 0.3, max: 0.5 },
  },
} as const satisfies Balance
