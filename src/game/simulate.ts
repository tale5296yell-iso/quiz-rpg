// 1エリアを自動で遊ぶ（design.md 7.3・10章、M2 の 2.8）。テストと pnpm sim で共用する。
// 新しいプレイヤー（またはテストが渡した save）から始め、エリアを初めてクリアするまで、step を呼び続ける。
// 戦うのは仲間（M19）。新しいプレイヤーは知恵比べでキノコンを仲間にして進む（顔ぶれ first）。
// ステージ制（M13 の D6）：ステージ1から順に［つぎの ステージへ］で進む。ザコに負けたら同じステージの頭から。
// プレイヤーの動きは、ゲームの乱数とは別の乱数で決める（ゲームの展開を変えないように）。

import type { Save } from '../data/saveSchema.ts'
import type { Monster } from '../data/schema.ts'
import { at } from './array.ts'
import type { GameContext } from './context.ts'
import { attackForTurn, chainBonus } from './damage.ts'
import { sweepComing } from './enemy.ts'
import { activeFavorites, activeMembers, companionInfo, highestCompanionLevel } from './party.ts'
import { nextFloat, nextInt, type RngState, seedRng } from './random.ts'
import { type ActionBody, step } from './run.ts'
import { isFavoriteKnown, isHpDanger, isWeaknessKnown, lossStreakOf, newSave } from './save.ts'
import { visiblePanels } from './shufflePanel.ts'
import { skillStatus } from './skills.ts'
import {
  canCast,
  erabiboshiGenres,
  healAmount,
  koutaiCandidates,
  lowestOptionStars,
  shieldAdvised,
} from './spells.ts'
import { isStageClearScene, isTrainingClearScene, stageNumber } from './stages.ts'
import { trainingBlock } from './training.ts'
import type { GenreId, SpellId, Stars } from './types.ts'
import { PARTY_SIZE_MAX, STARS } from './types.ts'
import { firstWhistleReady, whistleBlock } from './whistle.ts'

/** ★の上限（★を足す ため の記録で、上限で止まった分を数えないため） */
const MAX_SIM_STARS: number = STARS[STARS.length - 1] ?? 5

/** 笛の行の顔ぶれ：経験値の多い順に3匹（M20 の D12） */
export function topParty(save: Save): string[] {
  return [...save.progress.companions]
    .sort((a, b) => b.exp - a.exp)
    .slice(0, PARTY_SIZE_MAX)
    .map((c) => c.id)
}

/** 出題された問題を「知っている」確率（知らなければ、残っている選択肢から当てずっぽう） */
export type Knowledge = (question: {
  readonly genre: GenreId
  readonly stars: Stars
  readonly isBoss: boolean
}) => number

export type SimPolicy = {
  readonly knowledge: Knowledge
  /** ？が残れば毎回選ぶ／判明した弱点がないときだけ選ぶ。省略時は通常札だけを選ぶ */
  readonly shuffle?: 'always' | 'noWeakness' | 'none'
  /**
   * ジャンルの選び方（チュートリアル戦では、案内に従って弱点のジャンルを選ぶ）
   * - weaknessIfKnown：弱点が判明していて候補にあれば選ぶ。なければランダム
   * - random：いつもランダム
   * - lowestStar：★の先出しのとき、★がいちばん低い候補。同じ★なら判明済みの弱点（先出しでなければ weaknessIfKnown）
   * - weaknessElseLowest：弱点が判明していて候補にあれば弱点、なければ lowestStar
   * - bestExpected：★の先出しのとき、「知っている確率 × 与ダメージ（ため の効果込み）」が最大の候補（同上）
   */
  readonly genreChoice:
    | 'weaknessIfKnown'
    | 'random'
    | 'lowestStar'
    | 'weaknessElseLowest'
    | 'bestExpected'
  /**
   * いそ の スキル
   * - use：HP が危なければいやし、弱点が未判明ならみやぶる、知らない問題ならふたつけし
   * - healOnly：いやしだけ
   * - none：使わない
   */
  readonly spells: 'use' | 'healOnly' | 'none'
  /**
   * ボスに負けたとき：もういちど（4.10 のおすすめ）／連敗が recommendRetryAfterBossLosses に達したら
   * さいごの ステージの はじめから（v2.3 までのおすすめ「入口から」の読み替え。比べるために残す）
   */
  readonly afterBossLoss: 'retry' | 'walkAfterStreak'
  /**
   * 仲間の スキル（M19 の D13。省略すると asap）
   * - asap：使えたら すぐ使う（大人・中学年）
   * - late：使えるのに idleGlowTurns 回 放っておいてから使う（低学年）
   * - none：使わない
   */
  readonly skills?: 'asap' | 'late' | 'none'
  /**
   * まもりのたて（spells が use のときだけ。省略すると none。M15 の D2）
   * - whenCharging：ボスが ためていて、いやし も すぐ使えるとき
   * - always：唱えられれば毎回（参考の行「毎回たて」）
   */
  readonly shield?: 'none' | 'whenCharging' | 'always'
  /**
   * よびなおし（spells が use のときだけ。省略すると none。M15 の D1）
   * - noWeakness：弱点が判明していて、候補にないとき（大人の悪用の見積もり）
   * - noEasy：★が見えて、候補の★がどれも3以上のとき（子どもの素朴な使い方）
   */
  readonly reroll?: 'none' | 'noWeakness' | 'noEasy'
  /**
   * ボスが ためたら、いやし が むだなく効く HP（最大HP − 回復量 以下）なら いやし（spells が use のとき。省略すると false）。
   * 画面の ためる攻撃の案内（battleView の chargeIntro）に従う子の参考の行（M16 の D6）
   */
  readonly chargeHeal?: boolean
  /** 知らない問題の答え方（省略すると random。wrong は通しテストで「いつも不正解」を作るため） */
  readonly guess?: 'random' | 'wrong'
  /**
   * サービス もんだい（spells が use のときだけ。省略すると hard。M25 の D3）
   * - hard：候補の いちばん低い★が BALANCE.spells.saabisu.botMinStars 以上（簡単な候補が無い）なら使う
   * - none：使わない（参考の行）
   */
  readonly saabisu?: 'hard' | 'none'
  /**
   * こうたい（spells が use のときだけ。省略すると none。M26 の D3・D5）
   * - fainted：気絶した子が1匹以上いて、来られる子がいれば、気絶した子を 経験値のいちばん多い子と入れ替える
   * - none：使わない（からくり工場の値と目安 Lv は スキル8つで出す。計画レビュー G3。使うのは参考の行だけ）
   */
  readonly koutai?: 'fainted' | 'none'
  /**
   * えらびぼし（spells が use のときだけ。省略すると none。M27 の D3・D5）
   * - smart：弱点が分かっていて候補に無ければ弱点を、無ければ（候補に得意が無いとき）つれている子の得意を呼ぶ。
   *   替えるのは、得意も弱点も合わない枠の★の高いもの（無ければ★の高い枠）
   * - none：使わない（星の天文台の値と目安 Lv は スキル9つで出す。使うのは参考の行だけ）
   */
  readonly erabiboshi?: 'smart' | 'none'
}

/** ため の上乗せの記録（M25 の D2：おおにぎわい と みのりの うた を比べる参考の行） */
export type BoostRecord = {
  /** 使った回数 */
  readonly uses: number
  /** 基礎値に足した上乗せの合計（Lv・連敗補正前の ＋ を全員分。ほしあげは★の増加分） */
  readonly bonus: number
}

export type BossBattle = { readonly level: number; readonly won: boolean }

export type SimResult = {
  readonly cleared: boolean
  /** 一度も負けずに（ザコにもボスにも）クリアした */
  readonly firstTryClear: boolean
  readonly bossLosses: number
  readonly zakoLosses: number
  /** ステージごとの、ザコに負けた回数（index = ステージの番号。最後のステージはボスの前のザコだけ） */
  readonly zakoLossesByStage: readonly number[]
  /** ボスへの初挑戦で勝った */
  readonly bossFirstTryWin: boolean
  /** 初クリアまでに答えた問題の数（すべての挑戦の合計。チュートリアル戦を含み、スキルは含めない） */
  readonly questions: number
  /** ボスに着いたときの、仲間の いちばん高い Lv（M19 の D13 の B：キノコンの Lv で読む） */
  readonly firstBossLevel: number | null
  readonly clearLevel: number | null
  readonly bossBattles: readonly BossBattle[]
  readonly spellsCast: Readonly<Record<SpellId, number>>
  /** ザコ戦ごとの問題数（チュートリアル戦を除く。テンポの目安。M15 の D9） */
  readonly zakoBattleQuestions: readonly number[]
  /** ステージごとの、初クリアまでに答えた問題の数（負けてやり直した分を含む。最後のステージはボス戦を含む） */
  readonly questionsByStage: readonly number[]
  /** たてで防いだ回数（M15 の D2） */
  readonly shieldBlocks: number
  /**
   * ステージごとの、初めてクリアしたときに取ったミッションの王冠（index = ステージの番号。最後はボスのステージ）。
   * sim のボットはミッションをねらわないので、達成率は低めの見積もり
   */
  readonly missionsByStage: readonly (readonly boolean[])[]
  /** 仲間の スキルを使った回数と、ため を外して失った回数（total は ため を乗せて答えた数） */
  readonly skills: { readonly used: number; readonly lost: number; readonly total: number }
  /** 選んだ候補の★の数（index = ★ - 1。★が見えるときだけ数える） */
  readonly chosenStars: readonly [number, number, number, number, number]
  /** 勝ったボス戦の問題数（クリアしなければ null） */
  readonly bossWinQuestions: number | null
  readonly tutorial: { readonly weaknessHit: boolean; readonly losses: number }
  /** 抽選した★と、実際に出した★ */
  readonly stars: {
    readonly drawnSum: number
    readonly shownSum: number
    readonly mismatches: number
    readonly count: number
  }
  /** ジャンル選択のターン数と、そのうち敵の弱点のジャンルが候補にあった数 */
  readonly weaknessOffered: { readonly turns: number; readonly offered: number }
  /** maxQuestions に達して止めた */
  readonly capped: boolean
  /** 笛の行：エリアの途中（ステージ一覧へ戻って）吹いた回数 */
  readonly whistleBlows: number
  /** ため の上乗せ（おおにぎわい・みのりの うた。M25 の D2） */
  readonly boosts: {
    readonly oonigiwai: BoostRecord
    readonly harvest: BoostRecord
    /** ★を足す ため（ほしあげ・ほしよみ。M27 の D5）：使った回数と、正解で足した★の合計（★5 で止まった分は数えない） */
    readonly starUp: BoostRecord
  }
  /** 修行の行（M21 の D8）：修行をした回数、答えた問題の数（ほかの問題の数には入れない）、負けた回数 */
  readonly training: {
    readonly runs: number
    readonly questions: number
    readonly losses: number
  }
  readonly finalSave: Save
}

export type SimulateParams = {
  readonly ctx: GameContext
  readonly policy: SimPolicy
  readonly seed: number
  readonly areaId: string
  /** これだけ答えてもクリアできなければ止める */
  readonly maxQuestions: number
  /** 始める save（省略すると新しいプレイヤー） */
  readonly save?: Save
  /** つれていく仲間（省略すると save の前回の顔ぶれ。仲間がまだいなければ空＝知恵比べから） */
  readonly party?: readonly string[]
  /**
   * 笛の行（M20 の D12）：ステージクリアの場面で1回目の笛を出せるなら吹く（来た子は顔ぶれに空きがあれば入る）。
   * その後、かけらが足りれば ステージ一覧へ戻って（exit）今のエリアで吹けるだけ吹き、経験値の多い3匹で次のステージへ。
   * seed は policy の乱数から引く
   */
  readonly whistle?: boolean
  /**
   * 修行の行（M21 の D8）：金の はねがあれば、次のステージの前に、ぬしに勝った いちばん奥のエリアで
   * ぜんぶ使う（顔ぶれは同じ）
   */
  readonly training?: boolean
  /** step のたびに呼ぶ（テストで、途中の状態を確かめるため） */
  readonly onStep?: (save: Save) => Save
}

/** policy の乱数のシードを、ゲームのシードからずらす値 */
const POLICY_SEED_SALT = 0x9e3779b9

export function simulateArea(params: SimulateParams): SimResult {
  const { ctx, policy, areaId, maxQuestions } = params
  const balance = ctx.balance
  let rng: RngState = seedRng(params.seed ^ POLICY_SEED_SALT)
  const random = (): number => {
    const [value, next] = nextFloat(rng)
    rng = next
    return value
  }
  const pick = <T>(items: readonly T[]): T => {
    const [index, next] = nextInt(rng, 0, items.length - 1)
    rng = next
    return at(items, index)
  }

  let save =
    params.save ??
    newSave({ id: 'sim', now: 0, name: 'sim', difficulty: 'relaxed', display: 'kanji' })
  const doStep = (action: ActionBody) => {
    const preparedBefore = save.run?.battle?.prepared ?? null
    const starsBefore = save.run?.battle?.current?.question.stars ?? null
    const next = step(save, { ...action, seq: save.eventSeq }, ctx)
    if (next === save) throw new Error(`sim の行動が無効でした: ${JSON.stringify(action)}`)
    save = params.onStep === undefined ? next : params.onStep(next)
    for (const event of save.events) {
      // ボス戦の開始時のレベル（レベル別の勝率に使う）
      if (event.type === 'battleStart' && event.isBoss) {
        levelAtBattleStart = level()
        firstBossLevel ??= levelAtBattleStart
      }
      // ため の上乗せ（M25 の D2）：使った回数と、正解で全員に足した量
      if (event.type === 'companionSkill') {
        if (event.skill === 'oonigiwai') boosts.oonigiwai.uses += 1
        if (event.skill === 'harvest') boosts.harvest.uses += 1
        if (event.skill === 'starUp' || event.skill === 'starRead') boosts.starUp.uses += 1
      }
      if (
        event.type === 'playerAttack' &&
        event.kind === 'starUp' &&
        preparedBefore !== null &&
        starsBefore !== null
      ) {
        boosts.starUp.bonus +=
          Math.min(MAX_SIM_STARS, starsBefore + preparedBefore.power) - starsBefore
      }
      if (event.type === 'playerAttack' && preparedBefore !== null) {
        const added = event.hits.length * preparedBefore.power
        if (event.kind === 'oonigiwai') boosts.oonigiwai.bonus += added
        if (event.kind === 'plus') boosts.harvest.bonus += added
      }
      // 抽選した★と、実際に出した★（在庫による★のずれ）
      if (event.type === 'questionShown') {
        stars.count += 1
        stars.drawnSum += event.drawnStars
        stars.shownSum += event.stars
        if (event.drawnStars !== event.stars) stars.mismatches += 1
      }
    }
  }

  let levelAtBattleStart = 1
  let firstBossLevel: number | null = null
  let bossLosses = 0
  let zakoLosses = 0
  const zakoLossesByStage: number[] = []
  let questions = 0
  let clearLevel: number | null = null
  const bossBattles: BossBattle[] = []
  const spellsCast: Record<SpellId, number> = {
    iyashi: 0,
    miyaburu: 0,
    futatsukeshi: 0,
    yobinaoshi: 0,
    mamorinotate: 0,
    betsunomichi: 0,
    attakasupu: 0,
    saabisu: 0,
    koutai: 0,
    erabiboshi: 0,
    mitooshi: 0,
    wakeai: 0,
    shionoaizu: 0,
  }
  const zakoBattleQuestions: number[] = []
  const questionsByStage: number[] = []
  let shieldBlocks = 0
  const skills = { used: 0, lost: 0, total: 0 }
  const chosenStars: [number, number, number, number, number] = [0, 0, 0, 0, 0]
  let bossWinQuestions: number | null = null
  let tutorialWeaknessHit = false
  let tutorialLosses = 0
  const stars = { drawnSum: 0, shownSum: 0, mismatches: 0, count: 0 }
  const weaknessOffered = { turns: 0, offered: 0 }
  let cleared = false
  let whistleBlows = 0
  const training = { runs: 0, questions: 0, losses: 0 }
  const boosts = {
    oonigiwai: { uses: 0, bonus: 0 },
    harvest: { uses: 0, bonus: 0 },
    starUp: { uses: 0, bonus: 0 },
  }

  const level = () => highestCompanionLevel(save, balance) ?? 1
  const areaOf = () => {
    const found = ctx.index.areaById.get(areaId)
    if (found === undefined) throw new Error(`エリアがありません: ${areaId}`)
    return found
  }
  const area = areaOf
  const cast = (spell: SpellId): boolean => {
    if (!canCast(save, spell, ctx)) return false
    doStep({ type: 'castSpell', spell })
    spellsCast[spell] += 1
    return true
  }
  /** いやし が むだなく効く HP の子がいるか（battleView の healIsWorthIt と同じ判断） */
  const healWorthIt = (): boolean =>
    activeMembers(save.run?.members ?? []).some((m) => {
      const info = companionInfo(save, m.id, ctx)
      return info !== null && m.hp <= info.maxHp - healAmount(info.maxHp, balance)
    })
  /** こうたい：気絶した子（顔ぶれの順で最初）を、来られる子の 経験値のいちばん多い子と入れ替える（M26 の D5） */
  const tryKoutai = (): boolean => {
    if (policy.spells !== 'use' || (policy.koutai ?? 'none') !== 'fainted') return false
    if (!canCast(save, 'koutai', ctx)) return false
    const out = save.run?.members.find((m) => m.hp === 0)?.id
    const candidates = koutaiCandidates(save, ctx)
    const incoming = [...save.progress.companions]
      .filter((c) => candidates.includes(c.id))
      .sort((a, b) => b.exp - a.exp)[0]?.id
    if (out === undefined || incoming === undefined) return false
    doStep({ type: 'castSpell', spell: 'koutai', out, in: incoming })
    spellsCast.koutai += 1
    return true
  }
  /**
   * えらびぼし（M27 の D5）：弱点が分かっていて候補に無ければ弱点、無ければ（候補に得意が無いとき）つれている子の得意を呼ぶ。
   * 替えるのは、得意も弱点も合わない枠の★の高いもの（無ければ★の高い枠）
   */
  const tryErabiboshi = (monster: Monster): boolean => {
    if (policy.spells !== 'use' || (policy.erabiboshi ?? 'none') !== 'smart') return false
    const run = save.run
    const battle = run?.battle
    if (run === null || run === undefined || battle === null || battle === undefined) return false
    if (!canCast(save, 'erabiboshi', ctx)) return false
    const callable = erabiboshiGenres(save, ctx)
    const options = visiblePanels(battle)
    const weakness = isWeaknessKnown(save, monster.id) ? monster.weakness : null
    const favorites = activeFavorites(run.members, ctx)
    const target =
      weakness !== null && callable.includes(weakness)
        ? weakness
        : options.some((o) => o.genre !== null && favorites.includes(o.genre))
          ? undefined
          : callable.find((g) => favorites.includes(g))
    if (target === undefined) return false
    const ranked = options
      .map((o, index) => ({ o, index }))
      .sort((a, b) => (b.o.stars ?? 0) - (a.o.stars ?? 0))
    const slot =
      ranked.find(
        ({ o }) => o.genre === null || (o.genre !== weakness && !favorites.includes(o.genre)),
      ) ?? ranked[0]
    if (slot === undefined) return false
    doStep({ type: 'castSpell', spell: 'erabiboshi', index: slot.index, genre: target })
    spellsCast.erabiboshi += 1
    return true
  }
  const preparedNow = () => save.run?.battle?.prepared ?? null
  /** 仲間のスキルを、方針に合わせて使えるだけ使う（使ったら true） */
  const trySkills = (): boolean => {
    const mode = policy.skills ?? 'asap'
    const run = save.run
    if (mode === 'none' || run === null) return false
    if (mode === 'late' && run.readyIdle < balance.party.idleGlowTurns) return false
    for (const m of run.members) {
      if (!skillStatus(save, m.id, ctx).usable) continue
      doStep({ type: 'useSkill', companionId: m.id })
      skills.used += 1
      return true
    }
    return false
  }

  const startParty =
    params.party ?? (save.progress.companions.length === 0 ? [] : save.progress.party)
  /** 次のステージの前に、修行できれば修行へ（始めたら true） */
  const tryTraining = (): boolean => {
    if (params.training !== true) return false
    const found = [...ctx.content.areas]
      .sort((a, b) => b.order - a.order)
      .find((a) => trainingBlock(save, a, ctx) === null)
    if (found === undefined) return false
    const party = save.progress.party
    const seed = Math.floor(random() * 2 ** 31)
    doStep({ type: 'startTraining', areaId: found.id, seed, party })
    training.runs += 1
    return true
  }
  /** 修行の後に入るステージ */
  let resumeStage = 0
  if (!tryTraining())
    doStep({ type: 'startStage', areaId, stageIndex: 0, seed: params.seed, party: startParty })

  while (!cleared && questions + training.questions < maxQuestions) {
    const run = save.run
    if (run === null) break
    const battle = run.battle
    const stage = stageNumber(run)
    if (battle === null) {
      // フィールド：画面は止まらずに次の戦闘へ進む（M9 で改めた。回復は戦闘中の いやし だけ）
      doStep({ type: 'advance' })
      continue
    }
    const monster = ctx.index.monsterById.get(battle.monsterId)
    if (monster === undefined) throw new Error(`モンスターがありません: ${battle.monsterId}`)

    switch (battle.phase) {
      case 'selectGenre': {
        // まもりのたて：ボスが ためていたら張る（危険時の いやし より先。M15 の D2）
        const shieldPolicy = policy.spells === 'use' ? (policy.shield ?? 'none') : 'none'
        if (shieldPolicy === 'always' && canCast(save, 'mamorinotate', ctx)) {
          doStep({ type: 'castSpell', spell: 'mamorinotate' })
          spellsCast.mamorinotate += 1
          continue
        }
        // 全体攻撃の予告が出ているときも張る（M19、いその決定 2026-12-11）
        if (
          shieldPolicy === 'whenCharging' &&
          (battle.charging ||
            sweepComing(monster, battle.enemyTurns, battle.charging, ctx.balance)) &&
          shieldAdvised(save, ctx) &&
          cast('mamorinotate')
        )
          continue
        // 危ないときは いやし、使えなければ あったか スープ（M24 の D6）
        if (
          policy.spells !== 'none' &&
          isHpDanger(save, ctx) &&
          (cast('iyashi') || cast('attakasupu'))
        )
          continue
        if (
          policy.spells === 'use' &&
          policy.chargeHeal === true &&
          battle.charging &&
          healWorthIt() &&
          cast('iyashi')
        )
          continue
        if (policy.spells === 'use' && !isWeaknessKnown(save, monster.id) && cast('miyaburu')) {
          continue
        }
        // あったか スープ：使えるとき（HP の減った子がいる）に使う（M24 の D6。値を sim で見るため、ためらわない）
        if (policy.spells === 'use' && cast('attakasupu')) continue
        // こうたい（M26 の D3）：気絶した子がいれば、連れていない子と入れ替える（参考の行だけ）
        if (tryKoutai()) continue
        // えらびぼし（M27 の D3）：弱点か得意を呼ぶ（参考の行だけ）
        if (tryErabiboshi(monster)) continue
        // よびなおし（M15 の D1）
        const panels = visiblePanels(battle)
        const reroll = policy.spells === 'use' ? (policy.reroll ?? 'none') : 'none'
        if (reroll !== 'none') {
          const want =
            reroll === 'noWeakness'
              ? isWeaknessKnown(save, monster.id) &&
                !panels.some((o) => o.genre === monster.weakness)
              : panels.every((o) => o.stars !== undefined && o.stars >= 3)
          if (want && cast('yobinaoshi')) continue
        }
        // サービス もんだい（M25 の D3）：簡単な候補が無いとき
        if (
          policy.spells === 'use' &&
          (policy.saabisu ?? 'hard') === 'hard' &&
          (lowestOptionStars(save) ?? 0) >= balance.spells.saabisu.botMinStars &&
          cast('saabisu')
        )
          continue
        // 仲間のスキルで配札が変わったら、次の周回で選び直す。1問につき1回だけ集計する
        if (trySkills()) continue
        const options = panels.flatMap(({ genre, stars }) =>
          genre === null ? [] : [{ genre, stars }],
        )
        const hasWeakness = options.some((o) => o.genre === monster.weakness)
        // チュートリアル戦は弱点が必ず候補にあるので数えない
        if (!battle.isTutorial) {
          weaknessOffered.turns += 1
          if (hasWeakness) weaknessOffered.offered += 1
        }
        // 同じ配札なら方針を変えても、通常札の同点抽選で使う乱数の数をそろえる
        const genre = chooseGenre(chainOptions(options), monster, battle.isTutorial, battle.isBoss)
        const index = panels.findIndex((o) => o.genre === null)
        const useShuffle =
          index >= 0 &&
          (policy.shuffle === 'always' ||
            (policy.shuffle === 'noWeakness' &&
              !(hasWeakness && isWeaknessKnown(save, monster.id))))
        const chosen = useShuffle
          ? panels[index]?.stars
          : options.find((o) => o.genre === genre)?.stars
        if (chosen !== undefined) chosenStars[chosen - 1] = at(chosenStars, chosen - 1) + 1
        if (preparedNow() !== null) skills.total += 1
        doStep(useShuffle ? { type: 'chooseShuffle', index } : { type: 'chooseGenre', genre })
        break
      }
      case 'question': {
        const current = battle.current
        if (current === null) throw new Error('出題中なのに問題がありません')
        if (
          policy.spells !== 'none' &&
          isHpDanger(save, ctx) &&
          (cast('iyashi') || cast('attakasupu'))
        )
          continue
        if (trySkills()) continue
        const knows =
          random() <
          policy.knowledge({
            genre: current.question.genre,
            stars: current.question.stars,
            isBoss: battle.isBoss,
          })
        if (knows) {
          doStep({ type: 'answer', choice: current.question.correct })
        } else {
          if (policy.spells === 'use' && current.removed.length === 0) cast('futatsukeshi')
          // 知らなければ、残っている選択肢から当てずっぽう（guess が wrong なら必ずまちがえる）
          const latest = save.run?.battle?.current ?? current
          const remaining = latest.choiceOrder.filter(
            (c) =>
              !latest.removed.includes(c) &&
              (policy.guess !== 'wrong' || c !== latest.question.correct),
          )
          doStep({ type: 'answer', choice: pick(remaining) })
        }
        if (stage === null) {
          training.questions += 1
        } else {
          questions += 1
          questionsByStage[stage] = (questionsByStage[stage] ?? 0) + 1
        }
        if (save.events.some((e) => e.type === 'enemyAttack' && e.shielded)) shieldBlocks += 1
        if (save.events.some((e) => e.type === 'preparedLost')) skills.lost += 1
        if (
          battle.isTutorial &&
          current.question.genre === monster.weakness &&
          save.events.some((e) => e.type === 'tutorialPoint')
        ) {
          tutorialWeaknessHit = true
        }
        break
      }
      case 'result':
        doStep({ type: 'next' })
        break
      case 'won':
        // 修行の後（とステージクリアの後）：はねが残っていれば次の修行、なければ次のステージへ（M21 の D8）
        if (
          isTrainingClearScene(save) ||
          (params.training === true && isStageClearScene(save, area()))
        ) {
          if (stage !== null) {
            if (!battle.isTutorial) zakoBattleQuestions.push(battle.questionCount)
            resumeStage = stage + 1
          }
          doStep({ type: 'exit' })
          if (!tryTraining())
            doStep({
              type: 'startStage',
              areaId,
              stageIndex: resumeStage,
              seed: Math.floor(random() * 2 ** 31),
              party: save.progress.party,
            })
          break
        }
        if (stage === null) {
          doStep({ type: 'next' })
          break
        }
        if (!battle.isBoss && !battle.isTutorial) zakoBattleQuestions.push(battle.questionCount)
        if (battle.isBoss) {
          bossBattles.push({ level: levelAtBattleStart, won: true })
          bossWinQuestions = battle.questionCount
          clearLevel = level()
          cleared = true
        }
        if (params.whistle === true && firstWhistleReady(save, ctx)) {
          doStep({ type: 'firstWhistle', seed: Math.floor(random() * 2 ** 31) })
        }
        if (
          params.whistle === true &&
          !battle.isBoss &&
          isStageClearScene(save, area()) &&
          save.progress.shards >= balance.whistle.cost &&
          whistleBlock({ ...save, run: null }, area(), ctx) === null
        ) {
          const nextIndex = stage + 1
          doStep({ type: 'exit' })
          while (whistleBlock(save, area(), ctx) === null) {
            doStep({ type: 'blowWhistle', areaId, seed: Math.floor(random() * 2 ** 31) })
            whistleBlows += 1
          }
          doStep({
            type: 'startStage',
            areaId,
            stageIndex: nextIndex,
            seed: Math.floor(random() * 2 ** 31),
            party: topParty(save),
          })
          break
        }
        doStep({ type: isStageClearScene(save, area()) ? 'nextStage' : 'next' })
        break
      case 'lost':
        if (stage === null) {
          training.losses += 1
          doStep({ type: 'restartStage' })
          break
        }
        if (!battle.isBoss && !battle.isTutorial) zakoBattleQuestions.push(battle.questionCount)
        if (battle.isTutorial) tutorialLosses += 1
        if (battle.isBoss) {
          bossLosses += 1
          bossBattles.push({ level: levelAtBattleStart, won: false })
          const walk =
            policy.afterBossLoss === 'walkAfterStreak' &&
            lossStreakOf(save, areaId).boss >= balance.relief.recommendRetryAfterBossLosses
          doStep({ type: walk ? 'restartStage' : 'retryBoss' })
        } else {
          zakoLosses += 1
          zakoLossesByStage[stage] = (zakoLossesByStage[stage] ?? 0) + 1
          doStep({ type: 'restartStage' })
        }
        break
    }
  }

  return {
    cleared,
    firstTryClear: cleared && bossLosses === 0 && zakoLosses === 0,
    bossLosses,
    zakoLosses,
    zakoLossesByStage: Array.from(
      { length: areaOf().stages.length },
      (_, i) => zakoLossesByStage[i] ?? 0,
    ),
    bossFirstTryWin: bossBattles[0]?.won === true,
    questions,
    firstBossLevel,
    clearLevel,
    bossBattles,
    spellsCast,
    zakoBattleQuestions,
    questionsByStage: Array.from(
      { length: areaOf().stages.length },
      (_, i) => questionsByStage[i] ?? 0,
    ),
    shieldBlocks,
    missionsByStage: areaOf().stages.map((stage, i) => {
      const record = save.records[areaId]
      const rec = i === areaOf().stages.length - 1 ? record?.boss : record?.stages[String(i)]
      return stage.missions.map((_, k) => rec?.missions[k] ?? false)
    }),
    skills,
    chosenStars,
    bossWinQuestions,
    tutorial: { weaknessHit: tutorialWeaknessHit, losses: tutorialLosses },
    stars,
    weaknessOffered,
    capped: !cleared,
    whistleBlows,
    boosts,
    training,
    finalSave: save,
  }

  /**
   * れんけい を ためていたら、得意が合う仲間の数が いちばん多い候補に絞る（M24 の D2。その中から方針どおりに選ぶ）。
   * bestExpected は partyAttack で れんけい の足しを数えるので絞らない
   */
  function chainOptions<T extends { readonly genre: GenreId }>(
    options: readonly T[],
  ): readonly T[] {
    const prepared = preparedNow()
    if (prepared?.kind !== 'chain' || policy.genreChoice === 'bestExpected') return options
    const members = activeMembers(save.run?.members ?? [])
    const count = (g: GenreId) =>
      chainBonus(
        prepared,
        members.filter((m) => ctx.index.monsterById.get(m.id)?.favorite === g).length,
      )
    const best = Math.max(...options.map((o) => count(o.genre)))
    return options.filter((o) => count(o.genre) === best)
  }

  function chooseGenre(
    options: readonly { readonly genre: GenreId; readonly stars?: Stars }[],
    monster: Monster,
    isTutorial: boolean,
    isBoss: boolean,
  ): GenreId {
    const genres = options.map((o) => o.genre)
    const weaknessOption = genres.includes(monster.weakness) ? monster.weakness : null
    if (isTutorial && weaknessOption !== null) return weaknessOption
    const known = isWeaknessKnown(save, monster.id)
    const byWeakness = (): GenreId =>
      known && weaknessOption !== null ? weaknessOption : pick(genres)
    const withStars = options.flatMap((o) =>
      o.stars === undefined ? [] : [{ genre: o.genre, stars: o.stars }],
    )
    // ★がいちばん低い候補。同じ★なら判明済みの弱点を優先する
    const lowest = (): GenreId => {
      if (withStars.length !== options.length) return byWeakness()
      const min = Math.min(...withStars.map((o) => o.stars))
      const candidates = withStars.filter((o) => o.stars === min).map((o) => o.genre)
      if (known && weaknessOption !== null && candidates.includes(weaknessOption)) {
        return weaknessOption
      }
      return pick(candidates)
    }
    switch (policy.genreChoice) {
      case 'random':
        return pick(genres)
      case 'weaknessIfKnown':
        return byWeakness()
      case 'weaknessElseLowest':
        if (known && weaknessOption !== null) return weaknessOption
        return lowest()
      case 'lowestStar':
        return lowest()
      case 'bestExpected': {
        if (withStars.length !== options.length) return byWeakness()
        const attack = attackForTurn(save, ctx)
        const resistKnown = isFavoriteKnown(save, monster.id)
        // 仲間は1匹ずつ攻撃するので、合計の見込みで比べる（M19 の N17）
        const candidates = withStars.map(({ genre, stars }) => ({
          genre,
          value:
            policy.knowledge({ genre, stars, isBoss }) *
            attack({
              genre,
              stars,
              weakness: known && genre === monster.weakness,
              resisted: resistKnown && genre === monster.favorite,
            }).total,
        }))
        const best = Math.max(...candidates.map((o) => o.value))
        return pick(candidates.filter((o) => o.value === best).map((o) => o.genre))
      }
    }
  }
}
