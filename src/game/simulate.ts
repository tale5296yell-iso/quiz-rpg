// 1エリアを自動で遊ぶ（design.md 7.3・10章、M2 の 2.8）。テストと pnpm sim で共用する。
// 新しいプレイヤー（またはテストが渡した save）から始め、エリアを初めてクリアするまで、step を呼び続ける。
// プレイヤーの動きは、ゲームの乱数とは別の乱数で決める（ゲームの展開を変えないように）。

import type { SaveV1 } from '../data/saveSchema.ts'
import type { Monster } from '../data/schema.ts'
import { at } from './array.ts'
import type { GameContext } from './context.ts'
import { playerLevel } from './progression.ts'
import { nextFloat, nextInt, type RngState, seedRng } from './random.ts'
import { type ActionBody, step } from './run.ts'
import { isHpDanger, isWeaknessKnown, lossStreakOf, newSave } from './save.ts'
import { canCast } from './spells.ts'
import type { GenreId, SpellId, Stars } from './types.ts'

/** 出題された問題を「知っている」確率（知らなければ、残っている選択肢から当てずっぽう） */
export type Knowledge = (question: { readonly stars: Stars; readonly isBoss: boolean }) => number

export type SimPolicy = {
  readonly knowledge: Knowledge
  /**
   * ジャンルの選び方（チュートリアル戦では、案内に従って弱点のジャンルを選ぶ）
   * - weaknessIfKnown：弱点が判明していて候補にあれば選ぶ。なければランダム
   * - random：いつもランダム
   * - lowestStar：★の先出しのとき、★がいちばん低い候補（先出しでなければ weaknessIfKnown）
   * - bestExpected：★の先出しのとき、「知っている確率 × ★ × 弱点倍率」が最大の候補（同上）
   */
  readonly genreChoice: 'weaknessIfKnown' | 'random' | 'lowestStar' | 'bestExpected'
  /**
   * - use：HP が危なければいやし、弱点が未判明ならみやぶる、知らない問題ならふたつけし。
   *   みやぶる・ふたつけしは、唱えた後にいやしの分の MP が残るときだけ
   * - healOnly：いやしだけ
   * - none：使わない
   */
  readonly spells: 'use' | 'healOnly' | 'none'
  /**
   * ボスに負けたとき：もういちど（4.10 のおすすめ）／連敗が recommendRetryAfterBossLosses に達したら入口から
   * （v2.3 までのおすすめ。比べるために残す）
   */
  readonly afterBossLoss: 'retry' | 'walkAfterStreak'
  /** 知らない問題の答え方（省略すると random。wrong は通しテストで「いつも不正解」を作るため） */
  readonly guess?: 'random' | 'wrong'
}

export type BossBattle = { readonly level: number; readonly won: boolean }

export type SimResult = {
  readonly cleared: boolean
  /** 一度も負けずに（ザコにもボスにも）クリアした */
  readonly firstTryClear: boolean
  readonly bossLosses: number
  readonly zakoLosses: number
  /** 初クリアまでに答えた問題の数（すべての挑戦の合計。チュートリアル戦を含み、呪文は含めない） */
  readonly questions: number
  readonly firstBossLevel: number | null
  readonly clearLevel: number | null
  readonly bossBattles: readonly BossBattle[]
  readonly spellsCast: Readonly<Record<'iyashi' | 'miyaburu' | 'futatsukeshi', number>>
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
  readonly finalSave: SaveV1
}

export type SimulateParams = {
  readonly ctx: GameContext
  readonly policy: SimPolicy
  readonly seed: number
  readonly areaId: string
  /** これだけ答えてもクリアできなければ止める */
  readonly maxQuestions: number
  /** 始める save（省略すると新しいプレイヤー） */
  readonly save?: SaveV1
  /** step のたびに呼ぶ（テストで、途中の状態を確かめるため） */
  readonly onStep?: (save: SaveV1) => SaveV1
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
    const next = step(save, { ...action, seq: save.eventSeq }, ctx)
    if (next === save) throw new Error(`sim の行動が無効でした: ${JSON.stringify(action)}`)
    save = params.onStep === undefined ? next : params.onStep(next)
    for (const event of save.events) {
      // ボス戦の開始時のレベル（レベル別の勝率に使う）
      if (event.type === 'battleStart' && event.isBoss) {
        levelAtBattleStart = playerLevel(save.progress.exp, balance).level
        firstBossLevel ??= levelAtBattleStart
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
  let questions = 0
  let clearLevel: number | null = null
  const bossBattles: BossBattle[] = []
  const spellsCast = { iyashi: 0, miyaburu: 0, futatsukeshi: 0 }
  let tutorialWeaknessHit = false
  let tutorialLosses = 0
  const stars = { drawnSum: 0, shownSum: 0, mismatches: 0, count: 0 }
  const weaknessOffered = { turns: 0, offered: 0 }
  let cleared = false

  const level = () => playerLevel(save.progress.exp, balance).level
  const cast = (spell: SpellId): boolean => {
    if (!canCast(save, spell, ctx)) return false
    const run = save.run
    const reserve = balance.spells.iyashi.mpCost
    if (spell !== 'iyashi' && run !== null && run.mp - balance.spells[spell].mpCost < reserve) {
      return false
    }
    doStep({ type: 'castSpell', spell })
    if (spell === 'iyashi' || spell === 'miyaburu' || spell === 'futatsukeshi')
      spellsCast[spell] += 1
    return true
  }

  doStep({ type: 'startArea', areaId, seed: params.seed })

  while (!cleared && questions < maxQuestions) {
    const run = save.run
    if (run === null) break
    const battle = run.battle
    if (battle === null) {
      doStep({ type: 'advance' })
      continue
    }
    const monster = ctx.index.monsterById.get(battle.monsterId)
    if (monster === undefined) throw new Error(`モンスターがありません: ${battle.monsterId}`)

    switch (battle.phase) {
      case 'selectGenre': {
        if (policy.spells !== 'none' && isHpDanger(save, ctx) && cast('iyashi')) continue
        if (policy.spells === 'use' && !isWeaknessKnown(save, monster.id) && cast('miyaburu')) {
          continue
        }
        const options = battle.genreOptions
        // チュートリアル戦は弱点が必ず候補にあるので数えない
        if (!battle.isTutorial) {
          weaknessOffered.turns += 1
          if (options.some((o) => o.genre === monster.weakness)) weaknessOffered.offered += 1
        }
        const genre = chooseGenre(options, monster, battle.isTutorial, battle.isBoss)
        doStep({ type: 'chooseGenre', genre })
        break
      }
      case 'question': {
        const current = battle.current
        if (current === null) throw new Error('出題中なのに問題がありません')
        if (policy.spells !== 'none' && isHpDanger(save, ctx) && cast('iyashi')) continue
        const knows =
          random() < policy.knowledge({ stars: current.question.stars, isBoss: battle.isBoss })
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
        questions += 1
        if (battle.isTutorial && save.events.some((e) => e.type === 'playerAttack' && e.weakness)) {
          tutorialWeaknessHit = true
        }
        break
      }
      case 'result':
        doStep({ type: 'next' })
        break
      case 'won':
        if (battle.isBoss) {
          bossBattles.push({ level: levelAtBattleStart, won: true })
          clearLevel = level()
          cleared = true
        }
        doStep({ type: 'next' })
        break
      case 'lost':
        if (battle.isTutorial) tutorialLosses += 1
        if (battle.isBoss) {
          bossLosses += 1
          bossBattles.push({ level: levelAtBattleStart, won: false })
          const walk =
            policy.afterBossLoss === 'walkAfterStreak' &&
            lossStreakOf(save, areaId).boss >= balance.relief.recommendRetryAfterBossLosses
          doStep({ type: walk ? 'restartArea' : 'retryBoss' })
        } else {
          zakoLosses += 1
          doStep({ type: 'restartArea' })
        }
        break
    }
  }

  return {
    cleared,
    firstTryClear: cleared && bossLosses === 0 && zakoLosses === 0,
    bossLosses,
    zakoLosses,
    questions,
    firstBossLevel,
    clearLevel,
    bossBattles,
    spellsCast,
    tutorial: { weaknessHit: tutorialWeaknessHit, losses: tutorialLosses },
    stars,
    weaknessOffered,
    capped: !cleared,
    finalSave: save,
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
    switch (policy.genreChoice) {
      case 'random':
        return pick(genres)
      case 'weaknessIfKnown':
        return byWeakness()
      case 'lowestStar': {
        if (withStars.length !== options.length) return byWeakness()
        const lowest = Math.min(...withStars.map((o) => o.stars))
        return pick(withStars.filter((o) => o.stars === lowest).map((o) => o.genre))
      }
      case 'bestExpected': {
        if (withStars.length !== options.length) return byWeakness()
        const value = (o: { genre: GenreId; stars: Stars }) =>
          policy.knowledge({ stars: o.stars, isBoss }) *
          o.stars *
          (known && o.genre === monster.weakness ? balance.weaknessMultiplier : 1)
        const best = Math.max(...withStars.map(value))
        return pick(withStars.filter((o) => value(o) === best).map((o) => o.genre))
      }
    }
  }
}
