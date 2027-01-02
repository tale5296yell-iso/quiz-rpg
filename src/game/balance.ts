// バランスの数値は、すべてここに集める（design.md 8.4）。
// 例外：モンスターの HP・攻撃力・経験値は、コンテンツの JSON（src/data/）に書く。
// 値を変えたら、design.md の該当の節（4.2・4.5・4.8・4.10・7章・8.4）と15章、
// docs/PROGRESS.md も同じ作業の中で直す。
// ロジックはこの BALANCE を直接 import せず、Balance 型の値を ctx などで受け取る（tests/architecture.test.ts が検査する）。

import type {
  BondStar2Kind,
  CompanionSkillId,
  Difficulty,
  HpType,
  SpellId,
  StarCounts,
  Stars,
} from './types.ts'

/** ★1〜★5 の出現の重み（合計100） */
export type StarWeights = readonly [number, number, number, number, number]

export type SpellBalance = {
  /** 使った後に待つ回数（答えるたびに 1 戻る。M19 の D6） */
  readonly cooldown: number
  /** ぬしを何匹 倒したら覚えるか（clearedAreaIds の数。0 は はじめから。M19 の N7・K2） */
  readonly learnAfterClears: number
  /**
   * 1ステージに1回だけ（M26 の こうたい。いその決定 2026-12-17）。cooldown は「使った」の印（1）で、
   * 答えても・はやよみ・なおしや でも減らない。ステージの頭と［もう一度 ボスへ］で空になって、また使える
   */
  readonly perStage?: true
}

/** 使った後に要る正解の数（得意のジャンルの正解は 2 つ進む）と、進化（Lv10）の後の数 */
type SkillCooldown = { readonly cooldown: number; readonly evolvedCooldown: number }

/**
 * 段ごとの値（M24 の D3）。段 ＝ ランク ＋ 進化（0 か 1）。tiers[0] が段 fromTier の値で、1つずつ上の段。
 * ランク2から出る型は fromTier が 2。段が fromTier より下なら tiers[0]、上に足りなければ最後の値を使う（party.ts の tierValue）。
 * 決まり（計画レビュー G1）：段が1つ上がるたびに、必ず数字が1つ以上変わる（balance.test.ts）
 */
export type Tiered<T> = { readonly fromTier: number; readonly tiers: readonly [T, ...T[]] }

/** 段ごとの クールタイム（使った後に要る正解の数） */
type TierCooldown = { readonly cooldown: number }

/**
 * 仲間のスキルの数値（M19 の D7、docs/monster-roster.md の 3章・4.1・5章）。
 * ランクの型（2ばい〜ふんばり）は段（Tiered）、ぬしの技とレアの型は今の形（進化で変わるだけ。段を数えない。M24 の D3）
 */
export type CompanionSkillsBalance = {
  /** 2ばい：次の正解のダメージ × power（ため の枠）。uses 回の正解まで効く（段4 で 2。M28 の D2） */
  readonly double: Tiered<TierCooldown & { readonly uses: number }> & { readonly power: number }
  /** ほしあげ：次の正解の★を ＋power（★5 まで）。uses 回の正解まで効く（ため の枠） */
  readonly starUp: Tiered<TierCooldown & { readonly uses: number }> & { readonly power: number }
  /**
   * とくいよび：候補の1つを得意のジャンルに。候補に得意があれば、その★を ＋starBoost。
   * replaceBoost は、得意に入れ替えた候補の★に足す数（0 なら足さない。段3 で ＋1。みちしお と同じ形）。
   * slots は入れ替える枠の数（段4 で 2。M28 の D2）
   */
  readonly favoriteCall: Tiered<
    TierCooldown & { readonly replaceBoost: number; readonly slots: number }
  > & {
    readonly starBoost: number
  }
  /** はやよみ：いそ の スキルの残りを amount ずつ へらす */
  readonly quickRead: Tiered<TierCooldown & { readonly amount: number }>
  /** かばう：次の敵の攻撃を times 回、この子が代わりに受ける */
  readonly cover: Tiered<TierCooldown & { readonly times: number }>
  /**
   * れんけい（ランク2。M24 の D2）：次の正解で、答えたジャンルを得意にしている仲間（気絶していない子）の数だけ、
   * 攻撃した全員に ＋1 ずつ（cap まで）。弱点の倍率・敵の得意の引き算の後に足す。ため の枠。まちがえたら消える
   */
  readonly chain: Tiered<TierCooldown & { readonly cap: number }>
  /** おうえん（ランク2）：ほかの仲間（気絶していない子）の クールタイムを amount ずつ へらす（戻す技を持つ子には効かない） */
  readonly cheer: Tiered<TierCooldown & { readonly amount: number }>
  /** ふんばり（ランク2）：このターンの敵の番、仲間は HP 0 にならず 1 で残る（新しい欄なし。battle.skillUsers から読む） */
  readonly endure: Tiered<TierCooldown & { readonly floor?: number }>
  /**
   * まけない2ばい（ランク3。M28 の D2）：次の正解 × power。まちがえても消えず、正解するまで残る。
   * uses 回の正解まで効く。2ばい より クールタイムを1つ重くして「消えない」の分を払う
   */
  readonly steadyDouble: Tiered<TierCooldown & { readonly uses: number }> & {
    readonly power: number
  }
  /**
   * おこす（ランク3。M28 の D2）：気絶している仲間を1匹、最大HP × healRate（切り上げ）で起こす。
   * 起こすのは、最大HP の いちばん高い子（同じなら顔ぶれの並びの先）
   */
  readonly revive: Tiered<TierCooldown & { readonly healRate: number }>
  /**
   * ひらくほん（ショカン。M28 の D3）：候補のうち、つれている子の得意でない物（分かっている弱点の枠は除く）を、
   * 全部 得意のジャンルに入れ替え、入れ替えた枠の★を ＋starBoost
   */
  readonly openBook: SkillCooldown & { readonly starBoost: number }
  /** なんどでも（クマゴン）：次の正解 × power。まちがえても消えず、正解するまで残る */
  readonly persistDouble: SkillCooldown & { readonly power: number }
  readonly guardCircle: Tiered<TierCooldown & { readonly times: number }>
  readonly tailwind: SkillCooldown & { readonly uses: number; readonly evolvedUses: number }
  readonly iceHeart: SkillCooldown & { readonly uses: number; readonly evolvedUses: number }
  readonly shadowHide: SkillCooldown & { readonly uses: number; readonly evolvedUses: number }
  readonly surpriseBox: SkillCooldown
  /** 波の壁はかばうと同じ枠で、受け手を変えずに1匹ごとのダメージを抑える。 */
  readonly waveWall: SkillCooldown & {
    readonly uses: number
    readonly evolvedUses: number
    readonly damage: number
  }
  /** ほんき（ゴウエン）：次の1問に正解すると × power。誤答でも消える */
  readonly honki: SkillCooldown & { readonly power: number }
  /** みちしお（エイゴン）：候補の1つを得意のジャンルにし、その★を ＋starBoost */
  readonly favoriteStar: SkillCooldown & { readonly starBoost: number }
  /** ちえのおしえ（シシオウ）：ほかの仲間の クールタイムを 0 に（戻す技を持つ子には効かない） */
  readonly resetAllies: SkillCooldown
  /**
   * みのりの うた（トロピケラ。M23 の D2）：uses 回の正解まで、仲間1匹ずつの攻撃に ＋power（進化で evolvedUses。ため の枠）。
   * 弱点の倍率・敵の得意の引き算の後に足す。keepOnMiss なら、まちがえても消えない（正解でだけ減る）
   */
  readonly harvest: SkillCooldown & {
    readonly power: number
    readonly uses: number
    readonly evolvedUses: number
    readonly keepOnMiss: boolean
  }
  /** いろりばた（ユキオサ。M24 の D2）：気絶している仲間を全員、最大HP × healRate（切り上げ）で起こす */
  readonly hearth: SkillCooldown & { readonly healRate: number }
  /**
   * おおにぎわい（ミケオンド。M25 の D2 の案 A）：押した後の正解で、攻撃した全員に ＋k（k 回目の正解。cap まで）。
   * uses 回の正解で終わる。まちがえたら消える。弱点の倍率・敵の得意の引き算の後に足す（ため の枠）。run.combo は使わない
   */
  readonly oonigiwai: SkillCooldown & { readonly cap: number; readonly uses: number }
  /**
   * なおしや（タクミン。M26 の D2）：いそ の スキルの クールタイムを全部 0 にする（ため の枠を使わない）。
   * 戻す技なので、ちえのおしえ・おうえん の対象にならない（docs/monster-roster.md 3章）
   */
  readonly resetSpells: SkillCooldown
  /**
   * ほしよみ（テンモン。M27 の D2・Q9）：次の正解の★を ＋power（★5 まで）。uses 回の正解まで効く（進化で evolvedUses）。
   * ため の枠（kind は ほしあげ と同じ starUp）。まちがえたら消える。＋2 は「★の上げ幅は上げない」の例外（ぬしだけ）
   */
  readonly starRead: SkillCooldown & {
    readonly power: number
    readonly uses: number
    readonly evolvedUses: number
  }
  /** かけらあつめ（レア）：ステージをクリアしたら、ほしのかけら ＋amount（かけらは M20。M19 では効かない） */
  readonly shards: { readonly amount: number; readonly evolvedAmount: number }
  /** けいけんアップ（レア）：ステージで仲間がもらう経験値 × rate（進化で evolvedRate。切り捨て） */
  readonly expUp: { readonly rate: number; readonly evolvedRate: number }
}

/** 進化別の技。元の型は既存セーブの戦闘と仲よし特典・演出に使う。 */
const artFamily = {
  '2倍': 'double',
  受け流し: 'cover',
  星上げ: 'starUp',
  得意呼び: 'favoriteCall',
  道しるべ: 'favoriteCall',
  何度でも: 'persistDouble',
  先駆け: 'double',
  傘のしずく: 'quickRead',
  かばう: 'cover',
  満ち潮: 'favoriteStar',
  かけら集め: 'shards',
  経験アップ: 'expUp',
  星拾い: 'starUp',
  聞き耳: 'quickRead',
  知恵の教え: 'resetAllies',
  早読み: 'quickRead',
  追い打ち: 'double',
  実りの歌: 'harvest',
  巣立ち: 'expUp',
  湯けむり: 'cheer',
  連携: 'chain',
  雪の砦: 'endure',
  囲炉裏端: 'hearth',
  小さな扉: 'favoriteCall',
  星火: 'starUp',
  踏ん張り: 'endure',
  大にぎわい: 'oonigiwai',
  もう一押し: 'cheer',
  星の守り: 'starUp',
  直し屋: 'resetSpells',
  応援: 'cheer',
  星読み: 'starRead',
  流れ星: 'expUp',
  負けない2倍: 'steadyDouble',
  引き比べ: 'chain',
  起こす: 'revive',
  大きな傘: 'cover',
  開く本: 'openBook',
  遠吠え: 'steadyDouble',
  本気: 'honki',
  波の壁: 'waveWall',
  びっくり箱: 'surpriseBox',
  守りの輪: 'guardCircle',
  追い風: 'tailwind',
  氷の心: 'iceHeart',
  闇隠れ: 'shadowHide',
} as const satisfies Readonly<Record<string, CompanionSkillId>>

export type AllyArt = {
  readonly n: keyof typeof artFamily
  /** 仲よし適用前の必要正解数。常時発動は 0 */
  readonly ct: number
  /** 強化・肩代わりの回数 */
  readonly turns: number
  /** 技ごとの効果量。回復・軽減は百分率 */
  readonly amt: number
  /** 追加の効果量。連携の加算、得意札の★、特定の技の短縮など */
  readonly extra: number
}

type ArtPair = {
  readonly family: CompanionSkillId
  readonly before: AllyArt
  readonly after: AllyArt
}

type ArtStage = Pick<AllyArt, 'ct'> & Partial<Pick<AllyArt, 'turns' | 'amt' | 'extra'>>

/** 数字が進化前後とも同じ仲間はまとめて指定する。戦闘時の参照は仲間の ID から直接行う。 */
function arts(
  ids: readonly string[],
  n: AllyArt['n'],
  before: ArtStage,
  after: ArtStage,
): Readonly<Record<string, ArtPair>> {
  const stage = (s: ArtStage): AllyArt => ({ n, turns: 1, amt: 0, extra: 0, ...s })
  const pair = { family: artFamily[n], before: stage(before), after: stage(after) }
  return Object.fromEntries(ids.map((id) => [id, pair]))
}

/** ゲームのロジックが受け取るバランス設定の型（テストでは値を差し替えて渡せる） */
export type Balance = {
  readonly allyArts: Readonly<Record<string, ArtPair>>
  readonly allyRules: {
    /** 盾・癒し・スープの再使用までに仲間が縮められる問数 */
    readonly cutLimit: number
    readonly dropsHeal: number
    /** 進化前・進化後の順 */
    readonly earSwap: readonly [number, number]
    readonly steamCut: number
    readonly lowStar: Stars
    readonly hiddenPower: number
    readonly fireStar: Stars
    readonly firePower: number
    readonly halfBonus: number
    readonly howlMax: number
    readonly coverRate: number
    /** 大きな傘の全体攻撃軽減率（百分率）。進化前・進化後の順 */
    readonly sweepPercent: readonly [number, number]
    readonly fortRate: number
    readonly fledgling: CompanionSkillsBalance['expUp']
    readonly shootingStar: CompanionSkillsBalance['expUp']
  }
  readonly difficultyWeights: Readonly<Record<Difficulty, StarWeights>>
  /** 毎ターン表示するジャンルの候補の数 */
  readonly genreChoicesPerTurn: number
  /** 普通・挑戦のぬし戦のみ。満タン後の次の正解で消費 */
  readonly bossBreak: {
    readonly limit: number
    readonly limitByArea: Readonly<Partial<Record<string, number>>>
    readonly highStar: Stars
    readonly regular: number
    readonly bonus: number
    readonly multiplier: number
  }
  /** 道中の新しい配札でシャッフルを試す確率 */
  readonly shuffleChance: number
  readonly shuffleMultiplier: number
  readonly shuffleLowPlayWeight: number
  /** ★の先出し（design.md 4.3。v0.2 から初期値オン。画面では端末の設定で上書きする） */
  readonly starPreview: boolean
  /** 弱点を突いたときの倍率 */
  readonly weaknessMultiplier: number
  /** 答えたジャンルが敵の得意なら、攻撃の基礎値から引く量（下限 0。M19 の N13・K12） */
  readonly enemyFavoriteResist: number
  /**
   * 難易度ごとの敵の強さの倍率（HP・攻撃力。M19 の D13 の A）。経験値には掛けない。
   * 掛けた値は enemy.ts の enemyStats 1つから読む
   */
  readonly enemyScale: Readonly<
    Record<Difficulty, { readonly hp: number; readonly attack: number }>
  >
  /** 調整前から続くのんびりの戦闘で、残HPと累積ダメージの合計を照合する。 */
  readonly previousRelaxedHpScale: number
  /** 案B。通常・レア・修行のHPをエリアごとに引き上げる百分率。難易度倍率の前に四捨五入する */
  readonly enemyHpPercent: Readonly<
    Record<string, { readonly base: number; readonly relaxed?: number }>
  >
  /** ぬしの最終HPと、反撃の例外。難易度補正済み */
  readonly bossStats: Readonly<
    Record<
      string,
      {
        readonly previousRelaxedHp?: number
        readonly hp: Readonly<Record<Difficulty, number>>
        readonly attack: Readonly<Partial<Record<Difficulty, number>>>
      }
    >
  >
  /** 仲間（M19 の D3〜D7） */
  readonly party: {
    /** 最大HP ＝ base ＋ perLevel ×（Lv − 1）（N2） */
    readonly hpTypes: Readonly<Record<HpType, { readonly base: number; readonly perLevel: number }>>
    /** Lv ごとの攻撃倍率（百分率、添字は Lv − 1） */
    readonly attackPercents: readonly number[]
    /** 答えたジャンルが本人の得意なら基礎値に足す量 */
    readonly favoriteBonus: number
    /** つれていかなかった仲間がもらう経験値の割合（切り捨て。N4） */
    readonly notTakenExpRate: number
    /** この Lv に届くと、仲間のスキルが進化する（クールタイムが短くなる。N12） */
    readonly evolveLevel: number
    /** スキルを使い忘れる人の目安：使えてから、この回数のジャンル選択は使わない（シミュレーションの late だけ。画面の合図は 2026-12-14 になくした） */
    readonly idleGlowTurns: number
    /**
     * ランク（M24 の D3。roster 4章の いその決定 B）：その子のふるさとのエリアの順から ⌈order ÷ rankAreaSpan⌉。
     * データには持たせない（context.ts の rankById）
     */
    readonly rankAreaSpan: number
    /** ランクごとの最大HP の上乗せの割合（index ＝ ランク − 1。仲よし★3 の上乗せと足す。切り上げ。足りなければ最後の値） */
    readonly rankHpBonus: readonly number[]
    readonly skills: CompanionSkillsBalance
  }
  /**
   * 累計の必要経験値（仲間ごと）。index = レベル - 1。レベルの上限は、この配列の長さ（M20 の P4 で Lv60）。
   * Lv15 までは M19 の値。Lv16 から先は scripts/lib/exp-table.ts の計算で作った（M20 の D6）
   */
  readonly expTable: readonly number[]
  /** 呼び笛と ほしのかけら（M20 の D2・D3） */
  readonly whistle: {
    /** 笛1回に使う かけら */
    readonly cost: number
    /** 正解1つの かけら（★によらない） */
    readonly shardsPerCorrect: number
    /** ミッションの王冠を はじめて取ったときの かけら（1つにつき） */
    readonly shardsFirstMission: number
    /** レアに勝ったときの かけら */
    readonly shardsRareWin: number
    /** ぬしに勝った後、笛で ぬしが来る確率 */
    readonly bossChance: number
    /** ぬしが来ないまま この回数 吹いたら、次は必ず ぬし（来ないまま10回 → 11回目） */
    readonly pityLimit: number
    /** 来る子の重み（ザコ1匹あたり・レア1匹あたり） */
    readonly zakoWeight: number
    readonly rareWeight: number
    /** 来た回数ごとに重みに掛ける倍率（0 は未加入。表の先は最後の倍率） */
    readonly visitWeights: readonly number[]
    /** まだ仲間でないレアの確率の上限（来た回数で重みを変える前の何倍か） */
    readonly newRareCapMultiplier: number
    /**
     * 新しく来た子の Lv（エリアの並びの順。そのエリアの入口の Lv。いその決定 2026-12-11）。
     * scripts/lib/exp-table.ts の joinLevels で計算する（テストが一致を確かめる）。並びより先のエリアは最後の値
     */
    readonly joinLevels: readonly number[]
  }
  /** 仲間の育ち（M20 の D4・D5） */
  readonly growth: {
    /** レアに勝ったときの経験値に掛ける倍率（コンテンツの exp はザコの約3倍。掛けて約5倍。P7） */
    readonly rareExpMultiplier: number
    /** ダブりの経験値 ＝ 笛を吹いたエリアのザコの経験値の平均 × この数（切り捨て。K3） */
    readonly duplicateBattles: number
    /** レベルの上限の子にダブりが来たときの かけら */
    readonly maxLevelDuplicateShards: number
  }
  /** 修行（M21 の D3）。相手の HP・攻撃力・経験値は monsters.json */
  readonly training: {
    /** 修行1回（金の はね1まい）の相手の数 */
    readonly battles: number
    /** ステージを1つクリアするごとに もらう 金の はね */
    readonly feathersPerClear: number
    /** 姿（1段目・2段目・3段目）の出る重み。エリアの並びの順。並びより先のエリアは最後の行 */
    readonly formWeights: readonly (readonly [number, number, number])[]
  }
  /** 仲よし★（来た回数。M20 の D4） */
  readonly bond: {
    /** ★2・★3 になる来た回数 */
    readonly star2Visits: number
    readonly star3Visits: number
    /** ★3 の子が また来たときの かけら */
    readonly star3DuplicateShards: number
    /** ★2 の cooldown：クールタイムを この数 短くし、この下限より短くしない */
    readonly cooldownCut: number
    readonly cooldownMin: number
    /** ★3 の最大HP の上乗せの割合（★2 が maxHp の型は ★2 でも。切り上げ） */
    readonly maxHpRate: number
    /** ★2 の shards：かけらあつめ の量に足す数 */
    readonly shardsBonus: number
    /** ★2 の expRate：けいけんアップ の倍率に足す数 */
    readonly expRateBonus: number
    /**
     * ★2 の効き目（型で決める。K1）。ランクで変わる型は配列（index ＝ ランク − 1。足りなければ最後の値。M24 の D3）。
     * 決まり（計画レビュー G1）：cooldown の型は、その子が届くいちばん上の段でも クールタイムが 3 以上（空振りしない）
     */
    readonly star2: Readonly<
      Record<CompanionSkillId, BondStar2Kind | readonly [BondStar2Kind, ...BondStar2Kind[]]>
    >
  }
  /**
   * ボスの ためる攻撃（monsters.json の charge が true のモンスター。M15 の D2）。
   * 敵の番を数え、every 回ごとに1回 ためて（その番は攻撃しない）、次の番に 攻撃力 × multiplier。
   * M28 の Q4（いその決定 2026-12-18「そろそろザコにも」）：ランクが zakoFromRank 以上のエリアのザコにも付けてよい
   */
  readonly bossCharge: {
    readonly every: number
    readonly multiplier: number
    /** ザコに charge を付けてよい、いちばん低いエリアのランク（それより前のエリアのザコに付けると内容の検査がエラー） */
    readonly zakoFromRank: number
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
  /** 未表示、表示済みで正解なし、正解1回、正解2回以上の順 */
  readonly questionWeights: readonly [number, number, number, number]
  /** さんすうの選択肢を作り直す回数の上限 */
  readonly sansuMaxRetries: number
  readonly spells: Readonly<Record<SpellId, SpellBalance>> & {
    readonly iyashi: SpellBalance & {
      /** 最大HPに対する回復の割合（切り上げ） */
      readonly healRate: number
    }
    readonly shionoaizu: SpellBalance & { readonly amount: number }
    readonly yobinaoshi: SpellBalance & {
      readonly evolveArea: string
      readonly evolvedCooldown: number
    }
    readonly betsunomichi: SpellBalance & {
      readonly evolveArea: string
      readonly evolvedCooldown: number
    }
    readonly erabiboshi: SpellBalance & {
      readonly evolveArea: string
      readonly evolvedCooldown: number
    }
    readonly mitooshi: SpellBalance & {
      readonly evolveArea: string
      readonly evolvedCooldown: number
    }
    readonly futatsukeshi: SpellBalance & {
      /** 消すまちがいの数 */
      readonly removeCount: number
    }
    /** サービス もんだい（M25 の D3） */
    readonly saabisu: SpellBalance & {
      /** はじめて使える場面の案内を出すのは、候補の いちばん低い★が これ以上のとき（簡単な候補が無い） */
      readonly hintMinStars: number
      /** sim のボットが使うのは、候補の いちばん低い★が これ以上のとき */
      readonly botMinStars: number
    }
  }
  readonly relief: {
    /** 同じエリアでこの回数続けて負けたら「のんびり」を提案する */
    readonly suggestRelaxedAfterLosses: number
    /** ボスにこの回数続けて負けたら「もういちど ボスへ」を強調する（v2.4 の決定。入口からより挑み直す方が越えやすい） */
    readonly recommendRetryAfterBossLosses: number
    /** 初クリア前のぬしにこの回数負けたら、次のぬし戦から攻撃を強化する（のんびりを除く） */
    readonly boostAfterBossLosses: number
    /** 連敗後の攻撃倍率（百分率） */
    readonly retryAttackPercent: number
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
    /** ぬしは名札の上段に7文字まで収まる（幅320pxのヒョウガリュウで確認）。 */
    readonly bossName: number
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
  allyRules: {
    cutLimit: 4,
    dropsHeal: 0.1,
    earSwap: [4, 5],
    steamCut: 2,
    lowStar: 2,
    hiddenPower: 2,
    fireStar: 4,
    firePower: 3,
    halfBonus: 2,
    howlMax: 6,
    coverRate: 0.2,
    sweepPercent: [40, 50],
    fortRate: 0.25,
    fledgling: { rate: 1.5, evolvedRate: 1.8 },
    shootingStar: { rate: 1.3, evolvedRate: 1.6 },
  },
  allyArts: {
    ...arts(
      [
        'kinokon-forest',
        'piyokoro-forest',
        'yorupata-cave',
        'makimaki-ruins',
        'shikigame-ruins',
        'sasorin-ruins',
      ],
      '2倍',
      { ct: 3 },
      { ct: 3, turns: 2 },
    ),
    ...arts(
      [
        'mokomoko-forest',
        'maimain-forest',
        'shibukichi-forest',
        'yadorin-cave',
        'kinchapo-cave',
        'togepon-ruins',
        'shishimee-festival',
      ],
      '受け流し',
      { ct: 3, amt: 35 },
      { ct: 3, amt: 50 },
    ),
    ...arts(
      [
        'donguri-forest',
        'nossori-forest',
        'hitoden-cave',
        'amefura-cave',
        'yashizaru-fruit',
        'doribu-fruit',
        'fuyubane-snow',
      ],
      '星上げ',
      { ct: 3, turns: 2 },
      { ct: 3, turns: 3 },
    ),
    ...arts(
      [
        'hanapyon-forest',
        'fukuron-forest',
        'pukapuka-cave',
        'sunapyon-ruins',
        'tsubotto-ruins',
        'cheris-fruit',
      ],
      '得意呼び',
      { ct: 3, amt: 1 },
      { ct: 2, amt: 1 },
    ),
    ...arts(
      ['bunbun-forest', 'chouchin-cave', 'oumun-fruit'],
      '道しるべ',
      { ct: 3 },
      { ct: 2, extra: 1 },
    ),
    ...arts(['kumagon-forest'], '何度でも', { ct: 3 }, { ct: 2 }),
    ...arts(
      ['fugutto-cave', 'momonja-fruit', 'mitsujiro-fruit'],
      '先駆け',
      { ct: 3, amt: 2 },
      { ct: 3, amt: 3 },
    ),
    ...arts(
      ['kasakurage-cave'],
      '傘のしずく',
      { ct: 3, amt: 2, extra: 4 },
      { ct: 2, amt: 2, extra: 4 },
    ),
    ...arts(
      ['hasamin-cave', 'kobukobu-ruins', 'mikankoro-fruit', 'suikame-fruit'],
      'かばう',
      { ct: 3 },
      { ct: 3, turns: 2 },
    ),
    ...arts(['oodakon-cave'], '満ち潮', { ct: 4, amt: 1, extra: 1 }, { ct: 3, amt: 2, extra: 1 }),
    ...arts(
      [
        'yotsuban-forest',
        'kirariza-ruins',
        'ginmimi-snow',
        'orugori-factory',
        'lumifere-library',
        'hikariruka-seatemple',
      ],
      'かけら集め',
      { ct: 0 },
      { ct: 0 },
    ),
    ...arts(
      ['shinjun-cave', 'kingyon-festival', 'honoodori-volcano', 'merigo-toyland'],
      '経験アップ',
      { ct: 0 },
      { ct: 0 },
    ),
    ...arts(
      [
        'korogashi-ruins',
        'sekizou-ruins',
        'namakeboshi-observatory',
        'hoshimonga-observatory',
        'hoshiwatari-observatory',
      ],
      '星拾い',
      { ct: 3, amt: 3 },
      { ct: 3, amt: 4 },
    ),
    ...arts(
      ['nagamimi-ruins', 'otoshigon-seatemple'],
      '聞き耳',
      { ct: 3, amt: 2, extra: 3 },
      { ct: 3, amt: 2, extra: 3 },
    ),
    ...arts(['shishiou-ruins'], '知恵の教え', { ct: 5 }, { ct: 4 }),
    ...arts(['paihari-fruit'], '早読み', { ct: 4, amt: 2 }, { ct: 4, amt: 3 }),
    ...arts(['goringo-fruit'], '追い打ち', { ct: 3, amt: 2 }, { ct: 3, amt: 3 }),
    ...arts(
      ['kabaron-fruit'],
      '実りの歌',
      { ct: 5, turns: 3, amt: 1 },
      { ct: 5, turns: 4, amt: 1 },
    ),
    ...arts(['hanadori-fruit'], '巣立ち', { ct: 0 }, { ct: 0 }),
    ...arts(['yukikko-snow'], '得意呼び', { ct: 2, amt: 1 }, { ct: 2, amt: 1, extra: 1 }),
    ...arts(
      [
        'minotanu-snow',
        'kanjiro-snow',
        'konmen-festival',
        'spanabi-factory',
        'furikochi-factory',
        'miastar-observatory',
        'yumebaku-observatory',
      ],
      '早読み',
      { ct: 4, amt: 3 },
      { ct: 3, amt: 3 },
    ),
    ...arts(
      ['yuzaru-snow', 'happinu-festival'],
      '湯けむり',
      { ct: 4, amt: 20 },
      { ct: 4, amt: 30 },
    ),
    ...arts(
      [
        'yamaneru-snow',
        'yukemaru-snow',
        'sukuio-festival',
        'karakurinu-factory',
        'tsukikujira-observatory',
        'ringupen-observatory',
        'magutora-volcano',
      ],
      '連携',
      { ct: 3, amt: 3 },
      { ct: 3, amt: 3, extra: 1 },
    ),
    ...arts(
      ['tsunoshika-snow', 'kantsutsuki-factory', 'joukisai-factory', 'tsukiboe-observatory'],
      '2倍',
      { ct: 3 },
      { ct: 2 },
    ),
    ...arts(['sorikuzuri-snow', 'hisashimaru-snow'], '雪の砦', { ct: 4 }, { ct: 3 }),
    ...arts(
      ['mochiyaku-snow', 'horimogu-factory', 'tetsugyu-factory', 'tsukinowa-observatory'],
      'かばう',
      { ct: 3, turns: 2 },
      { ct: 3, turns: 3 },
    ),
    ...arts(
      ['yukihyon-snow', 'wasshoi-festival'],
      '追い打ち',
      { ct: 3, amt: 2 },
      { ct: 2, amt: 3 },
    ),
    ...arts(['yukiosa-snow'], '囲炉裏端', { ct: 5 }, { ct: 4 }),
    ...arts(
      ['watapaka-festival', 'tsukimin-observatory', 'shiorin-library', 'chinana-seatemple'],
      '小さな扉',
      { ct: 2, amt: 1 },
      { ct: 2, amt: 2 },
    ),
    ...arts(['yoyon-festival'], '星火', { ct: 3 }, { ct: 2 }),
    ...arts(['hanabiguma-festival'], '先駆け', { ct: 3, amt: 2 }, { ct: 2, amt: 3 }),
    ...arts(
      [
        'fuezuru-festival',
        'kurekirin-factory',
        'hankogani-factory',
        'hoshiuma-observatory',
        'tanahebi-library',
        'gotsutokage-volcano',
        'mozahirame-seatemple',
        'burikinaito-toyland',
        'achibashi-toyland',
      ],
      '踏ん張り',
      { ct: 3 },
      { ct: 2 },
    ),
    ...arts(['mikeondo-festival'], '大にぎわい', { ct: 5, turns: 3 }, { ct: 4, turns: 3 }),
    ...arts(
      ['hatahari-festival', 'wanagedako-festival', 'torokkapi-factory'],
      'もう一押し',
      { ct: 4 },
      { ct: 3 },
    ),
    ...arts(['akarisabi-festival', 'nejichu-factory'], '道しるべ', { ct: 2 }, { ct: 2, extra: 1 }),
    ...arts(
      ['hamugia-factory', 'pendori-library', 'kurozuno-volcano'],
      '星の守り',
      { ct: 3, amt: 35 },
      { ct: 3, amt: 50 },
    ),
    ...arts(['takumin-factory'], '直し屋', { ct: 6 }, { ct: 5 }),
    ...arts(['hoshikujaku-observatory'], '応援', { ct: 4, amt: 2 }, { ct: 4, amt: 3 }),
    ...arts(['tenmon-observatory'], '星読み', { ct: 4, turns: 2 }, { ct: 4, turns: 3 }),
    ...arts(['nagarerisu-observatory'], '流れ星', { ct: 0 }, { ct: 0 }),
    ...arts(
      [
        'mahorou-library',
        'yomimi-library',
        'iwapyon-volcano',
        'ahiruppu-toyland',
        'kurumimi-toyland',
      ],
      '早読み',
      { ct: 3, amt: 3 },
      { ct: 3, amt: 4 },
    ),
    ...arts(
      ['nazofin-library', 'tojitsubasa-library', 'pazushima-toyland'],
      '負けない2倍',
      { ct: 3 },
      { ct: 3, turns: 2 },
    ),
    ...arts(['jishoreon-library'], '引き比べ', { ct: 3, amt: 2 }, { ct: 3, amt: 3 }),
    ...arts(
      ['fudeimori-library', 'houkin-library', 'hibayabusa-volcano'],
      '2倍',
      { ct: 2 },
      { ct: 2, turns: 2 },
    ),
    ...arts(
      ['mojikui-library', 'ifrit-volcano', 'kadoban-seatemple', 'kendawani-toyland'],
      '起こす',
      { ct: 5 },
      { ct: 5 },
    ),
    ...arts(
      ['runkusu-library', 'kazandon-volcano', 'kishabu-toyland', 'yuragon-seatemple'],
      '応援',
      { ct: 4, amt: 3 },
      { ct: 3, amt: 3 },
    ),
    ...arts(
      ['zousho-library', 'hinotoge-volcano', 'shachigane-seatemple'],
      '大きな傘',
      { ct: 3, amt: 15 },
      { ct: 3, amt: 20 },
    ),
    ...arts(['shokan-library'], '開く本', { ct: 5, amt: 4, extra: 1 }, { ct: 4, amt: 4, extra: 1 }),
    ...arts(
      ['hiimori-volcano', 'pandama-toyland'],
      '得意呼び',
      { ct: 2, amt: 1, extra: 1 },
      { ct: 2, amt: 2, extra: 1 },
    ),
    ...arts(
      ['yoroiwani-volcano', 'tsugihagi-toyland'],
      'かばう',
      { ct: 3, turns: 3 },
      { ct: 3, turns: 4 },
    ),
    ...arts(['hinokiba-volcano'], '遠吠え', { ct: 3, amt: 3 }, { ct: 3, amt: 4 }),
    ...arts(['gouen-volcano'], '本気', { ct: 6 }, { ct: 5 }),
    ...arts(
      ['eimon-seatemple', 'tsumikoara-toyland', 'tekagezaru-toyland'],
      '連携',
      { ct: 3, amt: 3 },
      { ct: 2, amt: 3 },
    ),
    ...arts(
      ['ammonan-seatemple', 'namiuroko-volcano'],
      '受け流し',
      { ct: 3, amt: 50 },
      { ct: 3, amt: 60 },
    ),
    ...arts(
      ['kaigaraika-seatemple', 'akatosaka-volcano'],
      '先駆け',
      { ct: 2, amt: 2 },
      { ct: 2, amt: 3 },
    ),
    ...arts(
      ['kabutozame-seatemple', 'mobakajiki-seatemple', 'banegaeru-toyland'],
      '2倍',
      { ct: 2 },
      { ct: 2, turns: 2 },
    ),
    ...arts(['ryugu-seatemple'], '負けない2倍', { ct: 3 }, { ct: 2 }),
    ...arts(['tamategame-seatemple'], '波の壁', { ct: 7, turns: 2 }, { ct: 7, turns: 3 }),
    ...arts(
      ['shionone-seatemple', 'komarisu-toyland'],
      '星上げ',
      { ct: 3, turns: 3 },
      { ct: 3, turns: 4 },
    ),
    ...arts(['nikoperi-toyland'], 'びっくり箱', { ct: 6, amt: 2 }, { ct: 6, turns: 2, amt: 2 }),
    // ランク4。既存の仲間は変更せず、加入時から段5になる仲間にも進化前の値を用意する。
    ...arts(
      ['soratsubame-skytemple', 'yoroipen-ice', 'yamineko-darkforest', 'rappagaeru-castle'],
      '得意呼び',
      { ct: 2, amt: 2, extra: 1 },
      { ct: 2, amt: 3, extra: 1 },
    ),
    ...arts(
      ['tsubasaneko-skytemple', 'shimotsubasa-ice', 'kuromimi-darkforest', 'tomoshingo-castle'],
      '星上げ',
      { ct: 3, turns: 4 },
      { ct: 3, turns: 5 },
    ),
    ...arts(
      ['haneuma-skytemple', 'gizapafi-ice', 'kagebishin-darkforest', 'urokohei-castle'],
      '連携',
      { ct: 3, amt: 3, extra: 1 },
      { ct: 3, amt: 3, extra: 2 },
    ),
    ...arts(
      ['guriffu-skytemple', 'tsuraratego-ice', 'kagehyou-darkforest', 'shirozou-castle'],
      '起こす',
      { ct: 5 },
      { ct: 4 },
    ),
    ...arts(
      ['hakucho-skytemple', 'koorigitsune-ice', 'yorume-darkforest', 'gagoyagi-castle'],
      '早読み',
      { ct: 3, amt: 4 },
      { ct: 3, amt: 5 },
    ),
    ...arts(
      [
        'kondoru-skytemple',
        'hanebashiri-skytemple',
        'hyougaguma-ice',
        'kokejika-darkforest',
        'kanmurijishi-castle',
        'shikigorira-castle',
      ],
      '守りの輪',
      { ct: 5, turns: 2 },
      { ct: 5, turns: 3 },
    ),
    ...arts(
      ['gorotachi-skytemple', 'fubukizuno-ice', 'yamikiba-darkforest', 'hatanoshishi-castle'],
      '2倍',
      { ct: 2, turns: 2 },
      { ct: 2, turns: 3 },
    ),
    ...arts(
      ['kinwashi-skytemple', 'kachikochin-ice', 'tanemajiro-darkforest', 'tatesai-castle'],
      '踏ん張り',
      { ct: 2, amt: 1 },
      { ct: 2, amt: 2 },
    ),
    ...arts(
      [
        'kumoryu-skytemple',
        'tateazarashi-ice',
        'ookiba-ice',
        'kinoshishi-darkforest',
        'hihiban-castle',
      ],
      'かばう',
      { ct: 3, turns: 4 },
      { ct: 3, turns: 5 },
    ),
    ...arts(['tenshiro-skytemple', 'hikarimonga-darkforest'], 'かけら集め', { ct: 0 }, { ct: 0 }),
    ...arts(
      [
        'nijibire-skytemple',
        'yumiten-ice',
        'kitsunebi-darkforest',
        'tsukikage-darkforest',
        'mantowashi-castle',
      ],
      '負けない2倍',
      { ct: 3, turns: 2 },
      { ct: 3, turns: 3 },
    ),
    // ★2でも闇隠れの2問だけで次の応援がたまらないようにする。
    ...arts(
      ['rinkomori-skytemple', 'tsunonaito-ice', 'tsuyuhada-darkforest', 'kazemia-castle'],
      '応援',
      { ct: 3, amt: 3 },
      { ct: 3, amt: 4 },
    ),
    ...arts(['kiraoko-ice', 'kinyuni-castle'], '経験アップ', { ct: 0 }, { ct: 0 }),
    ...arts(['amatsubasa-skytemple'], '追い風', { ct: 6, turns: 3 }, { ct: 6, turns: 5 }),
    ...arts(['shizukazuno-ice'], '氷の心', { ct: 6 }, { ct: 6, turns: 2 }),
    ...arts(['maou-castle'], '本気', { ct: 5 }, { ct: 4 }),
    ...arts(['shizumori-darkforest'], '闇隠れ', { ct: 6, turns: 2 }, { ct: 5, turns: 2 }),
  },
  difficultyWeights: {
    relaxed: [70, 20, 7, 2, 1],
    normal: [15, 25, 30, 20, 10],
    challenge: [2, 8, 20, 30, 40],
  },
  genreChoicesPerTurn: 4,
  bossBreak: {
    limit: 6,
    limitByArea: {
      fruit: 8,
      snow: 8,
      festival: 10,
      factory: 10,
      observatory: 12,
      library: 12,
      volcano: 12,
      seatemple: 14,
      toyland: 14,
      skytemple: 14,
      ice: 14,
      darkforest: 14,
      castle: 14,
    },
    highStar: 4,
    regular: 1,
    bonus: 2,
    multiplier: 2,
  },
  shuffleChance: 0.2,
  shuffleMultiplier: 1.3,
  shuffleLowPlayWeight: 2,
  starPreview: true,
  weaknessMultiplier: 2,
  enemyFavoriteResist: 1,
  enemyScale: {
    // のんびりは HP・攻撃とも従来より約5%増。小さな反撃は四捨五入で据え置く。
    relaxed: { hp: 0.82, attack: 1.05 },
    // ふつう・ちょうせん は大人向け（いその決定 2026-12-11）。歯ごたえは攻撃の痛さで出し、HP は控えめ（戦いを長くしない）
    normal: { hp: 1.5, attack: 2.2 },
    challenge: { hp: 1.8, attack: 2.4 },
  },
  previousRelaxedHpScale: 0.78,
  enemyHpPercent: {
    forest: { base: 105, relaxed: 94 },
    cave: { base: 148 },
    ruins: { base: 187 },
    fruit: { base: 225 },
    snow: { base: 258 },
    festival: { base: 300 },
    factory: { base: 345 },
    observatory: { base: 390 },
    library: { base: 450 },
    volcano: { base: 520 },
    seatemple: { base: 600 },
    toyland: { base: 690 },
    skytemple: { base: 660 },
    ice: { base: 700 },
    darkforest: { base: 760 },
    castle: { base: 835 },
  },
  bossStats: {
    'kumagon-forest': { hp: { relaxed: 22, normal: 86, challenge: 96 }, attack: { relaxed: 5 } },
    'oodakon-cave': {
      previousRelaxedHp: 102,
      hp: { relaxed: 107, normal: 263, challenge: 284 },
      attack: { relaxed: 7, normal: 15, challenge: 16 },
    },
    'shishiou-ruins': {
      previousRelaxedHp: 109,
      hp: { relaxed: 114, normal: 328, challenge: 341 },
      attack: { relaxed: 9, normal: 20, challenge: 21 },
    },
    'kabaron-fruit': {
      previousRelaxedHp: 166,
      hp: { relaxed: 174, normal: 474, challenge: 507 },
      attack: { relaxed: 11, normal: 21, challenge: 23 },
    },
    'yukiosa-snow': {
      previousRelaxedHp: 183,
      hp: { relaxed: 192, normal: 551, challenge: 612 },
      attack: { relaxed: 12, normal: 23, challenge: 25 },
    },
    'mikeondo-festival': {
      previousRelaxedHp: 275,
      hp: { relaxed: 289, normal: 911, challenge: 1050 },
      attack: { relaxed: 18, normal: 30, challenge: 32 },
    },
    'takumin-factory': {
      previousRelaxedHp: 341,
      hp: { relaxed: 358, normal: 1132, challenge: 1298 },
      attack: { relaxed: 19, normal: 31, challenge: 33 },
    },
    'tenmon-observatory': {
      previousRelaxedHp: 468,
      hp: { relaxed: 536, normal: 1696, challenge: 1840 },
      attack: { relaxed: 26, normal: 38, challenge: 39 },
    },
    'shokan-library': {
      previousRelaxedHp: 562,
      hp: { relaxed: 680, normal: 2162, challenge: 2343 },
      attack: { relaxed: 28, normal: 38, challenge: 39 },
    },
    'gouen-volcano': {
      previousRelaxedHp: 706,
      hp: { relaxed: 870, normal: 2563, challenge: 3018 },
      attack: { relaxed: 30, normal: 39 },
    },
    'tamategame-seatemple': {
      previousRelaxedHp: 786,
      hp: { relaxed: 995, normal: 2750, challenge: 3300 },
      attack: { relaxed: 33, normal: 44, challenge: 45 },
    },
    'nikoperi-toyland': {
      previousRelaxedHp: 858,
      hp: { relaxed: 1080, normal: 3200, challenge: 3720 },
      attack: { relaxed: 35, normal: 46, challenge: 48 },
    },
    'amatsubasa-skytemple': {
      previousRelaxedHp: 972,
      hp: { relaxed: 1170, normal: 3660, challenge: 4230 },
      attack: { relaxed: 38, normal: 51, challenge: 53 },
    },
    'shizukazuno-ice': {
      previousRelaxedHp: 1110,
      hp: { relaxed: 1320, normal: 4130, challenge: 4820 },
      attack: { relaxed: 39, normal: 54, challenge: 56 },
    },
    // 魔王だけは、ふつう・ちょうせんの初戦で Lv46・48 前後を目安にする。
    // 2敗後の攻撃補正はそのまま。補正がないのんびりは、前章の HP×攻撃力の 1.5 倍以内。
    'maou-castle': {
      previousRelaxedHp: 1650,
      hp: { relaxed: 1733, normal: 8400, challenge: 10800 },
      attack: { relaxed: 41, normal: 68, challenge: 70 },
    },
    'shizumori-darkforest': {
      previousRelaxedHp: 1272,
      hp: { relaxed: 1520, normal: 4700, challenge: 5500 },
      attack: { relaxed: 40, normal: 57, challenge: 59 },
    },
  },
  party: {
    // 最初の仲間 キノコン（ふつう。docs/monster-roster.md）1匹で、v0.3 までの いその HP（24 ＋6/Lv）から始める。
    // じょうぶ・きゃしゃ は、その上下に段を付ける（M19 の D4。下限の sim で決める）
    hpTypes: {
      sturdy: { base: 30, perLevel: 7 },
      normal: { base: 24, perLevel: 6 },
      frail: { base: 17, perLevel: 4 },
    },
    // 案B。Lv1 で等倍、Lv10 で2倍、以降10レベルごとに倍。攻撃時と倍率表示で同じ整数を使う
    attackPercents: Array.from({ length: 60 }, (_, i) => {
      const level = i + 1
      const exponent = level <= 10 ? i / 9 : level / 10
      return Math.round(100 * 2 ** exponent)
    }),
    favoriteBonus: 1,
    notTakenExpRate: 0.5,
    evolveLevel: 25,
    idleGlowTurns: 3,
    // ランク（M24 の D3）：森〜果物の島 1、雪山〜 2。HP の上乗せは roster 4章の例のまま（仮）
    rankAreaSpan: 4,
    rankHpBonus: [0, 0.1, 0.2, 0.3],
    skills: {
      // ランクの型は段1〜3（M24 の D3。段1 ＝ M23 までの値、段2 ＝ M23 までの進化の値。段3 は仮）
      // 段4（ランク3 の進化）は M28 の D2：CT2 の型は CT を下げず、効く回数・枠を増やす（CT1 だと毎ターン使える）
      double: {
        fromTier: 1,
        tiers: [
          { cooldown: 4, uses: 1 },
          { cooldown: 3, uses: 1 },
          { cooldown: 2, uses: 1 },
          { cooldown: 2, uses: 2 },
          { cooldown: 2, uses: 3 },
        ],
        power: 2,
      },
      starUp: {
        fromTier: 1,
        tiers: [
          { cooldown: 3, uses: 1 },
          { cooldown: 3, uses: 2 },
          { cooldown: 3, uses: 3 },
          { cooldown: 3, uses: 4 },
          { cooldown: 3, uses: 5 },
        ],
        power: 1,
      },
      favoriteCall: {
        fromTier: 1,
        tiers: [
          { cooldown: 3, replaceBoost: 0, slots: 1 },
          { cooldown: 2, replaceBoost: 0, slots: 1 },
          { cooldown: 2, replaceBoost: 1, slots: 1 },
          { cooldown: 2, replaceBoost: 1, slots: 2 },
          { cooldown: 2, replaceBoost: 1, slots: 3 },
        ],
        starBoost: 1,
      },
      quickRead: {
        fromTier: 1,
        tiers: [
          { cooldown: 4, amount: 2 },
          { cooldown: 4, amount: 3 },
          { cooldown: 3, amount: 3 },
          { cooldown: 3, amount: 4 },
          { cooldown: 3, amount: 5 },
        ],
      },
      cover: {
        fromTier: 1,
        tiers: [
          { cooldown: 3, times: 1 },
          { cooldown: 3, times: 2 },
          { cooldown: 3, times: 3 },
          { cooldown: 3, times: 4 },
          { cooldown: 3, times: 5 },
        ],
      },
      // ランク2の型（M24 の D2。値は仮。雪山の sim と いそが触って決める）
      chain: {
        fromTier: 2,
        tiers: [
          { cooldown: 3, cap: 2 },
          { cooldown: 3, cap: 3 },
          { cooldown: 3, cap: 4 },
          { cooldown: 3, cap: 5 },
        ],
      },
      cheer: {
        fromTier: 2,
        tiers: [
          { cooldown: 4, amount: 2 },
          { cooldown: 4, amount: 3 },
          { cooldown: 3, amount: 3 },
          { cooldown: 3, amount: 4 },
        ],
      },
      // ふんばり の段4 は CT2（★2 は ランク3 から最大HP。CT2 を ★2 で下げると空振りになるため）
      endure: {
        fromTier: 2,
        tiers: [{ cooldown: 4 }, { cooldown: 3 }, { cooldown: 2 }, { cooldown: 2, floor: 2 }],
      },
      // ランク3の型（M28 の D2。値は仮。図書館の sim と いそが触って決める）
      steadyDouble: {
        fromTier: 3,
        tiers: [
          { cooldown: 3, uses: 1 },
          { cooldown: 3, uses: 2 },
          { cooldown: 3, uses: 3 },
        ],
        power: 2,
      },
      revive: {
        fromTier: 3,
        tiers: [
          { cooldown: 6, healRate: 0.5 },
          { cooldown: 5, healRate: 1 },
          { cooldown: 4, healRate: 1 },
        ],
      },
      // ひらくほん（ショカン。M28 の D3。仮）
      openBook: { cooldown: 6, evolvedCooldown: 5, starBoost: 1 },
      persistDouble: { cooldown: 6, evolvedCooldown: 5, power: 2 },
      guardCircle: {
        fromTier: 4,
        tiers: [
          { cooldown: 5, times: 2 },
          { cooldown: 5, times: 3 },
        ],
      },
      tailwind: { cooldown: 6, evolvedCooldown: 6, uses: 3, evolvedUses: 5 },
      iceHeart: { cooldown: 6, evolvedCooldown: 6, uses: 1, evolvedUses: 2 },
      shadowHide: { cooldown: 6, evolvedCooldown: 5, uses: 2, evolvedUses: 2 },
      surpriseBox: { cooldown: 6, evolvedCooldown: 6 },
      waveWall: { cooldown: 7, evolvedCooldown: 7, uses: 2, evolvedUses: 3, damage: 1 },
      honki: { cooldown: 6, evolvedCooldown: 5, power: 3 },
      favoriteStar: { cooldown: 6, evolvedCooldown: 5, starBoost: 1 },
      resetAllies: { cooldown: 6, evolvedCooldown: 5 },
      // 仮（M23。本当に使うのはエリア5から。M24 の sim と いそが触って決める）
      harvest: {
        cooldown: 6,
        evolvedCooldown: 6,
        power: 1,
        uses: 3,
        evolvedUses: 4,
        keepOnMiss: false,
      },
      // いろりばた（ユキオサ。M24 の D2。仮）
      hearth: { cooldown: 6, evolvedCooldown: 5, healRate: 0.5 },
      // おおにぎわい（ミケオンド。M25 の D2。仮。お祭りの町の次のエリアの sim で決める）
      oonigiwai: { cooldown: 6, evolvedCooldown: 5, cap: 3, uses: 3 },
      // なおしや（タクミン。M26 の D2。仮。からくり工場の次のエリアの sim で決める）
      resetSpells: { cooldown: 6, evolvedCooldown: 5 },
      // ほしよみ（テンモン。M27 の D2・Q9。いその決定 2026-12-17：強めた形）。CT は進化しても 4（進化で効く回数が増える）
      starRead: { cooldown: 4, evolvedCooldown: 4, power: 2, uses: 2, evolvedUses: 3 },
      shards: { amount: 5, evolvedAmount: 10 },
      expUp: { rate: 1.2, evolvedRate: 1.5 },
    },
  },
  // Lv15 までは M19。Lv16〜60 は scripts/lib/exp-table.ts（EXP_TABLE_PLAN。エリア16 のぬしに1周ずつで Lv37、6周で Lv47。仮。K15）
  expTable: [
    0, 8, 24, 45, 70, 98, 135, 180, 235, 300, 380, 470, 570, 680, 800, 970, 1170, 1390, 1630, 1890,
    2180, 2500, 2850, 3250, 3670, 4150, 4670, 5260, 5890, 6600, 7380, 8240, 9190, 10240, 11400,
    12670, 14080, 15520, 16990, 18490, 20020, 21580, 23170, 24790, 26440, 28120, 29840, 31590,
    33370, 35190, 37050, 38940, 40870, 42840, 44850, 46900, 48990, 51120, 53290, 55510,
  ],
  whistle: {
    // 森の初クリアで約3回（M20 の sim：30 だと約4回。いその決定 2026-12-11）
    cost: 40,
    shardsPerCorrect: 1,
    shardsFirstMission: 5,
    shardsRareWin: 10,
    bossChance: 0.03,
    pityLimit: 10,
    zakoWeight: 2,
    rareWeight: 1,
    visitWeights: [1, 0.65, 0.55, 0.5, 0.15],
    newRareCapMultiplier: 1.4,
    joinLevels: [1, 6, 10, 12, 15, 17, 19, 20, 22, 24, 26, 28, 30, 31, 33, 35],
  },
  growth: {
    // レアの exp（ザコの平均の約2.7〜2.9倍）× 1.75 ≒ ザコの約5倍（P7）
    rareExpMultiplier: 1.75,
    // ザコ5戦分（いその決定 2026-12-11）
    duplicateBattles: 5,
    maxLevelDuplicateShards: 10,
  },
  training: {
    battles: 3,
    feathersPerClear: 1,
    // 奥のエリアほど、進化した姿が出やすい（いその決定 Q2b。値は仮。K3）
    formWeights: [
      [94, 5, 1],
      [94, 5, 1],
      [88, 10, 2],
      [88, 10, 2],
      [75, 20, 5],
      [75, 20, 5],
      [60, 30, 10],
      [60, 30, 10],
      [45, 40, 15],
      [45, 40, 15],
      [30, 45, 25],
      [30, 45, 25],
      [20, 45, 35],
      [20, 45, 35],
      [10, 40, 50],
      [10, 40, 50],
    ],
  },
  bond: {
    star2Visits: 2,
    star3Visits: 4,
    star3DuplicateShards: 10,
    cooldownCut: 1,
    cooldownMin: 2,
    maxHpRate: 0.1,
    shardsBonus: 1,
    expRateBonus: 0.1,
    // とくいよび は進化で 2 になり、★2 の −1 で下限を割るので、初めから最大HP（K1 の たたき台）。
    // 2ばい は ランク2 の子が進化すると 2 になるので、ランク2 は最大HP（M24 の D3）。
    // ふんばり は段3 で 3 → ★2 で 2（空振りではない。仮に cooldown にして sim で見る。M24 の D3）。段4 は CT2 なので、ランク3 から最大HP（M28 の D2）
    star2: {
      double: ['cooldown', 'maxHp'],
      starUp: 'cooldown',
      favoriteCall: 'maxHp',
      quickRead: 'cooldown',
      cover: 'cooldown',
      persistDouble: 'cooldown',
      honki: 'cooldown',
      waveWall: 'cooldown',
      guardCircle: 'cooldown',
      tailwind: 'cooldown',
      iceHeart: 'cooldown',
      shadowHide: 'cooldown',
      surpriseBox: 'cooldown',
      favoriteStar: 'cooldown',
      resetAllies: 'cooldown',
      harvest: 'cooldown',
      chain: 'cooldown',
      cheer: ['cooldown', 'cooldown', 'cooldown', 'maxHp'],
      endure: ['cooldown', 'cooldown', 'maxHp'],
      hearth: 'cooldown',
      oonigiwai: 'cooldown',
      resetSpells: 'cooldown',
      starRead: 'cooldown',
      steadyDouble: 'cooldown',
      revive: 'cooldown',
      openBook: 'cooldown',
      shards: 'shards',
      expUp: 'expRate',
    },
  },
  bossCharge: { every: 4, multiplier: 3, zakoFromRank: 3 },
  bossSweep: { every: 3, multiplier: 1.5 },
  enemyDamageSpread: 0.2,
  rare: { chancePerStage: 0.05 },
  bossDefeatExpRate: 1,
  recentQuestionWindow: 20,
  questionWeights: [4, 3, 2, 1],
  sansuMaxRetries: 20,
  spells: {
    // 覚える順は M19 の K2（いその決定）：はじめ いやし・みやぶる、森 まもりのたて、洞窟 ふたつけし、遺跡 よびなおし、
    // 果物の島 べつのみち（M23 の Q1。クールタイムは仮。本当に使うのはエリア5から）、雪山 あったか スープ
    iyashi: { cooldown: 8, learnAfterClears: 0, healRate: 0.35 },
    miyaburu: { cooldown: 4, learnAfterClears: 0 },
    mamorinotate: { cooldown: 6, learnAfterClears: 1 },
    futatsukeshi: { cooldown: 4, learnAfterClears: 2, removeCount: 2 },
    yobinaoshi: { cooldown: 3, learnAfterClears: 3, evolveArea: 'toyland', evolvedCooldown: 2 },
    betsunomichi: {
      cooldown: 6,
      learnAfterClears: 4,
      evolveArea: 'darkforest',
      evolvedCooldown: 5,
    },
    // あったか スープ（M24 の Q1・D6。ユキオサに勝つと覚える。クールタイムは仮。雪山の sim で決める）
    attakasupu: { cooldown: 10, learnAfterClears: 5 },
    // サービス もんだい（M25 の Q1・D3 の案 A。ミケオンドに勝つと覚える。クールタイムは仮）
    saabisu: { cooldown: 6, learnAfterClears: 6, hintMinStars: 2, botMinStars: 4 },
    // こうたい（M26 の Q2・D3 の案 A。タクミンに勝つと覚える）。1ステージに1回だけ（いその決定 2026-12-17：
    // 下げた子を次の こうたい で満タンで戻せ、なおしや と組むと いやし より強い回復になっていた）。cooldown 1 は「使った」の印
    koutai: { cooldown: 1, learnAfterClears: 7, perStage: true },
    // えらびぼし（M27 の Q2・D3 の案 D。テンモンに勝つと覚える。クールタイムは仮）
    erabiboshi: { cooldown: 6, learnAfterClears: 8, evolveArea: 'skytemple', evolvedCooldown: 5 },
    // みとおし（M28 の D4・Q1）：敵の次の番（ねらう仲間とダメージの幅）を先に見せる。ショカンに勝って覚える
    mitooshi: { cooldown: 5, learnAfterClears: 9, evolveArea: 'ice', evolvedCooldown: 4 },
    // わけあい（M29）：HPを移す。こうたいと別に1ステージ1回
    wakeai: { cooldown: 1, learnAfterClears: 10, perStage: true },
    shionoaizu: { cooldown: 1, learnAfterClears: 11, perStage: true, amount: 1 },
  },
  relief: {
    suggestRelaxedAfterLosses: 2,
    recommendRetryAfterBossLosses: 2,
    boostAfterBossLosses: 2,
    retryAttackPercent: 135,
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
    bossName: 7,
    monsterDescription: 45,
  },
  contentTargets: {
    starCounts: [5, 4, 4, 3, 2],
  },
  contentRules: {
    themeWeaknessRatio: { min: 0.3, max: 0.5 },
  },
} as const satisfies Balance
