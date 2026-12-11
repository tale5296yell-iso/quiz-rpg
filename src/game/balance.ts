// バランスの数値は、すべてここに集める（design.md 8.4）。
// 例外：モンスターの HP・攻撃力・経験値は、コンテンツの JSON（src/data/）に書く。
// 値を変えたら、design.md の該当の節（4.2・4.5・4.8・4.10・7章・8.4）と15章、
// docs/PROGRESS.md も同じ作業の中で直す。
// ロジックはこの BALANCE を直接 import せず、Balance 型の値を ctx などで受け取る（tests/architecture.test.ts が検査する）。

import type { Difficulty, HpType, SpellId, StarCounts, Stars } from './types.ts'

/** ★1〜★5 の出現の重み（合計100） */
export type StarWeights = readonly [number, number, number, number, number]

export type SpellBalance = {
  /** 使った後に待つ回数（答えるたびに 1 戻る。M19 の D6） */
  readonly cooldown: number
  /** ぬしを何匹 倒したら覚えるか（clearedAreaIds の数。0 は はじめから。M19 の N7・K2） */
  readonly learnAfterClears: number
}

/** 使った後に要る正解の数（得意のジャンルの正解は 2 つ進む）と、進化（Lv10）の後の数 */
type SkillCooldown = { readonly cooldown: number; readonly evolvedCooldown: number }

/** 仲間のスキルの数値（M19 の D7、docs/monster-roster.md の 3章・5章） */
export type CompanionSkillsBalance = {
  /** 2ばい：次の正解のダメージ × power（ため の枠） */
  readonly double: SkillCooldown & { readonly power: number }
  /** ほしあげ：次の正解の★を ＋power（★5 まで）。uses 回の正解まで効く（進化で evolvedUses。ため の枠） */
  readonly starUp: SkillCooldown & {
    readonly power: number
    readonly uses: number
    readonly evolvedUses: number
  }
  /** とくいよび：候補の1つを得意のジャンルに。候補に得意があれば、その★を ＋starBoost */
  readonly favoriteCall: SkillCooldown & { readonly starBoost: number }
  /** はやよみ：いそ の スキルの残りを amount ずつ へらす（進化で evolvedAmount） */
  readonly quickRead: SkillCooldown & { readonly amount: number; readonly evolvedAmount: number }
  /** かばう：次の敵の攻撃を times 回、この子が代わりに受ける（進化で evolvedTimes） */
  readonly cover: SkillCooldown & { readonly times: number; readonly evolvedTimes: number }
  /** なんどでも（クマゴン）：次の正解 × power。まちがえても消えず、正解するまで残る */
  readonly persistDouble: SkillCooldown & { readonly power: number }
  /** 8ほんあし（オオダコン）：候補の1つを得意のジャンルにし、その★を ＋starBoost */
  readonly favoriteStar: SkillCooldown & { readonly starBoost: number }
  /** ちえのおしえ（シシオウ）：ほかの仲間の クールタイムを 0 に（戻す技を持つ子には効かない） */
  readonly resetAllies: SkillCooldown
  /** かけらあつめ（レア）：ステージをクリアしたら、ほしのかけら ＋amount（かけらは M20。M19 では効かない） */
  readonly shards: { readonly amount: number; readonly evolvedAmount: number }
  /** けいけんアップ（レア）：ステージで仲間がもらう経験値 × rate（進化で evolvedRate。切り捨て） */
  readonly expUp: { readonly rate: number; readonly evolvedRate: number }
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
  /** 答えたジャンルが敵の得意なら、与ダメージから引く量（下限 0。M19 の N13・K12） */
  readonly enemyFavoriteResist: number
  /**
   * 難易度ごとの敵の強さの倍率（HP・攻撃力。M19 の D13 の A）。経験値には掛けない。
   * 掛けた値は enemy.ts の enemyStats 1つから読む
   */
  readonly enemyScale: Readonly<
    Record<Difficulty, { readonly hp: number; readonly attack: number }>
  >
  /** 仲間（M19 の D3〜D7） */
  readonly party: {
    /** 最大HP ＝ base ＋ perLevel ×（Lv − 1）（N2） */
    readonly hpTypes: Readonly<Record<HpType, { readonly base: number; readonly perLevel: number }>>
    /** 答えたジャンルが、気絶していない つれている子の誰かの得意なら足す量（何匹合っても1回） */
    readonly favoriteBonus: number
    /** つれていかなかった仲間がもらう経験値の割合（切り捨て。N4） */
    readonly notTakenExpRate: number
    /** この Lv に届くと、仲間のスキルが進化する（クールタイムが短くなる。N12） */
    readonly evolveLevel: number
    /** 使えるスキルを、この回数のジャンル選択で使わなければ、顔を そっと光らせる（D12） */
    readonly idleGlowTurns: number
    readonly skills: CompanionSkillsBalance
  }
  /** 累計の必要経験値（仲間ごと）。index = レベル - 1。レベルの上限は、この配列の長さ */
  readonly expTable: readonly number[]
  /**
   * ボスの ためる攻撃（monsters.json の charge が true のボスだけ。M15 の D2）。
   * 敵の番を数え、every 回ごとに1回 ためて（その番は攻撃しない）、次の番に 攻撃力 × multiplier
   */
  readonly bossCharge: {
    readonly every: number
    readonly multiplier: number
  }
  /**
   * ぬしの全体攻撃（monsters.json の sweep が true のボスだけ。M19、いその決定 2026-12-11「ふつうは1匹に当て、ときどき全体攻撃」）。
   * 敵の番を数え、every 回ごとに1回 全体攻撃。ためる番と、ためた後の強い攻撃の番には重ねない。1つ前の番の終わりに予告する。
   * 1匹ぶんは 攻撃力 × multiplier（切り上げ。予告があるので強めにする。いその決定 2026-12-11「全体攻撃もっと激しくても」）
   */
  readonly bossSweep: {
    readonly every: number
    readonly multiplier: number
  }
  /**
   * 敵の攻撃の ゆれ（割合。いその決定 2026-12-11「毎回同じ数だと つまらない」）。
   * 1回の攻撃ごとに、量 ×（1 − spread）〜 量 ×（1 ＋ spread）（それぞれ四捨五入）の整数を同じ重みで引く。平均は変えない
   */
  readonly enemyDamageSpread: number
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
    /** 知恵比べ（最初のザコ戦）で勝つのに要る正解の数（M19 の N8・D9） */
    readonly correctToWin: number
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
  enemyFavoriteResist: 1,
  enemyScale: {
    relaxed: { hp: 1, attack: 1 },
    // ふつう・ちょうせん は大人向け（いその決定 2026-12-11）。歯ごたえは攻撃の痛さで出し、HP は控えめ（戦いを長くしない）
    normal: { hp: 1.5, attack: 2.2 },
    challenge: { hp: 1.8, attack: 2.4 },
  },
  party: {
    // 最初の仲間 キノコン（ふつう。docs/monster-roster.md）1匹で、v0.3 までの いその HP（24 ＋6/Lv）から始める。
    // じょうぶ・きゃしゃ は、その上下に段を付ける（M19 の D4。下限の sim で決める）
    hpTypes: {
      sturdy: { base: 30, perLevel: 7 },
      normal: { base: 24, perLevel: 6 },
      frail: { base: 17, perLevel: 4 },
    },
    favoriteBonus: 1,
    notTakenExpRate: 0.5,
    evolveLevel: 10,
    idleGlowTurns: 3,
    skills: {
      double: { cooldown: 4, evolvedCooldown: 3, power: 2 },
      starUp: { cooldown: 3, evolvedCooldown: 3, power: 1, uses: 1, evolvedUses: 2 },
      favoriteCall: { cooldown: 3, evolvedCooldown: 2, starBoost: 1 },
      quickRead: { cooldown: 4, evolvedCooldown: 4, amount: 2, evolvedAmount: 3 },
      cover: { cooldown: 3, evolvedCooldown: 3, times: 1, evolvedTimes: 2 },
      persistDouble: { cooldown: 6, evolvedCooldown: 5, power: 2 },
      favoriteStar: { cooldown: 6, evolvedCooldown: 5, starBoost: 1 },
      resetAllies: { cooldown: 6, evolvedCooldown: 5 },
      shards: { amount: 5, evolvedAmount: 10 },
      expUp: { rate: 1.2, evolvedRate: 1.5 },
    },
  },
  expTable: [0, 8, 24, 45, 70, 98, 135, 180, 235, 300, 380, 470, 570, 680, 800],
  bossCharge: { every: 4, multiplier: 3 },
  bossSweep: { every: 3, multiplier: 1.5 },
  enemyDamageSpread: 0.2,
  rare: { chancePerStage: 0.05 },
  bossDefeatExpRate: 1,
  recentQuestionWindow: 20,
  sansuMaxRetries: 20,
  spells: {
    // 覚える順は M19 の K2（いその決定）：はじめ いやし・みやぶる、森 まもりのたて、洞窟 ふたつけし、遺跡 よびなおし
    iyashi: { cooldown: 8, learnAfterClears: 0, healRate: 0.35 },
    miyaburu: { cooldown: 4, learnAfterClears: 0 },
    mamorinotate: { cooldown: 6, learnAfterClears: 1 },
    futatsukeshi: { cooldown: 4, learnAfterClears: 2, removeCount: 2 },
    yobinaoshi: { cooldown: 3, learnAfterClears: 3 },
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
    correctToWin: 3,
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
