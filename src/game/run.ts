// エリアの進行と戦闘の状態遷移（design.md 3.2・4章・8.8、M2 の 2.3・D1〜D10・D16・D18・D19、M7 の D1〜D5、M13 の D3）。
// エリアはステージ（ザコ数体のまとまり）に分かれる。ステージの頭で HP・MP 全快、最後のステージの奥にボス。
// step は保存データ（Save）を受け取り、新しい保存データを返す純粋関数。入力は書き換えない。
// 無効な行動では、受け取った save をそのまま（同じ参照で）返す。

import type {
  AreaRecord,
  BattleState,
  GameEvent,
  RecordField,
  RunState,
  Save,
  StageRecord,
} from '../data/saveSchema.ts'
import type { Area, Mission, Monster } from '../data/schema.ts'
import { at } from './array.ts'
import type { GameContext } from './context.ts'
import { attackDamage, attackKindOf } from './damage.ts'
import { fieldStopReasons } from './field.ts'
import { updateMissions } from './missions.ts'
import { learnedSpells, playerLevel, spellsLearnedBetween, unlockedAreaIds } from './progression.ts'
import {
  decideStars,
  makeGenreOptions,
  pickQuestion,
  recordCorrect,
  recordShown,
  shuffleChoices,
  type TutorialStars,
} from './questionPicker.ts'
import { nextFloat, nextInt, type RngState, seedRng, shuffle } from './random.ts'
import { floorByRate } from './rate.ts'
import { lossStreakOf, noticeTipsOnLevelUp, spellsLearnedIn } from './save.ts'
import { canCast, canPrepareSpecial, healAmount, pickRemovedChoices } from './spells.ts'
import { isLastStage, reachableStageIndex, stageAt, stageZakoDone } from './stages.ts'
import type { GenreId, SpellId } from './types.ts'

/** プレイヤーの行動。seq は、画面が見ていた save.eventSeq（D18） */
/** 行動の中身（seq を除いた部分） */
export type ActionBody =
  | {
      readonly type: 'startStage'
      readonly areaId: string
      readonly stageIndex: number
      readonly seed: number
    }
  | { readonly type: 'advance' }
  | { readonly type: 'exit' }
  | { readonly type: 'chooseGenre'; readonly genre: GenreId }
  | { readonly type: 'answer'; readonly choice: string }
  | { readonly type: 'castSpell'; readonly spell: SpellId }
  | { readonly type: 'prepareSpecial' }
  | { readonly type: 'next' }
  | { readonly type: 'retryBoss' }
  /** 今のステージの頭から（ザコに負けた後。ボスに負けた後の「さいごの ステージの はじめから」） */
  | { readonly type: 'restartStage' }
  /** ステージクリアの後、次のステージの頭へ */
  | { readonly type: 'nextStage' }

/** 行動。画面が見ていた eventSeq を seq に入れる（D18） */
export type Action = { readonly seq: number } & ActionBody

/** 行動の結果（events と eventSeq は step がまとめて入れる） */
type Outcome = { readonly save: Save; readonly events: readonly GameEvent[] }

/**
 * 状態遷移。有効な行動なら events を置き換えて eventSeq を +1 した新しい save を、
 * 無効な行動なら受け取った save をそのまま返す。
 */
export function step(save: Save, action: Action, ctx: GameContext): Save {
  if (action.seq !== save.eventSeq) return save
  const outcome = apply(save, action, ctx)
  if (outcome === null) return save
  return { ...outcome.save, events: [...outcome.events], eventSeq: save.eventSeq + 1 }
}

/**
 * エリアを出られるか（撤退。design.md 4.14、M3 の D32）。run があればいつでも出られる（戦闘中も）。
 * ただし、決着がついた結果表示（敵か主人公の HP が0）では出られない
 * （「次へ」で勝敗を反映する前に出ると、敗北の記録や勝利の経験値をすり抜けるため）。
 * 画面も同じ関数で［エリアを 出る］を出すかを決める。
 */
export function canExit(save: Save): boolean {
  const run = save.run
  if (run === null) return false
  const battle = run.battle
  return !(battle !== null && battle.phase === 'result' && (battle.enemyHp === 0 || run.hp === 0))
}

function apply(save: Save, action: Action, ctx: GameContext): Outcome | null {
  const run = save.run
  if (action.type === 'startStage') {
    return run === null
      ? startStage(save, action.areaId, action.stageIndex, action.seed, ctx)
      : null
  }
  if (run === null) return null
  // 撤退はエリアやモンスターを引く前に判定する（参照切れの run からも出られるように）
  if (action.type === 'exit') {
    return canExit(save) ? { save: { ...save, run: null }, events: [] } : null
  }
  const area = ctx.index.areaById.get(run.areaId)
  if (area === undefined) return null
  const battle = run.battle

  // フィールド：次の戦闘へ進むか、いやし を唱える（M7 の D4・D5）
  if (battle === null) {
    if (action.type === 'advance') return advance(save, run, area, ctx)
    if (action.type === 'castSpell') return castInField(save, run, action.spell, ctx)
    return null
  }
  const monster = ctx.index.monsterById.get(battle.monsterId)
  if (monster === undefined) return null
  const c: BattleCtx = { save, run, battle, area, monster, ctx }

  switch (battle.phase) {
    case 'selectGenre':
      if (action.type === 'chooseGenre') return chooseGenre(c, action.genre)
      if (action.type === 'castSpell') return castSpell(c, action.spell)
      if (action.type === 'prepareSpecial') return prepareSpecial(c)
      return null
    case 'question':
      if (action.type === 'answer') return answer(c, action.choice)
      if (action.type === 'castSpell') return castSpell(c, action.spell)
      return null
    case 'result':
      return action.type === 'next' ? resolveResult(c) : null
    case 'won': {
      // ステージクリア（ボスのいないステージの最後のザコ）：［つぎの ステージへ］か、出る（exit）だけ
      const stageClear =
        !battle.isBoss &&
        !isLastStage(area, run.stageIndex) &&
        stageZakoDone(area, run.stageIndex, run.defeatedCount)
      if (stageClear) return action.type === 'nextStage' ? nextStage(c) : null
      if (action.type !== 'next') return null
      // ザコならフィールド、ボスならエリアを終える（クリアの反映は won に入るときに済んでいる）
      return battle.isBoss
        ? { save: { ...save, run: null }, events: [] }
        : enterField(save, run, spellsLearnedIn(save.events), ctx)
    }
    case 'lost':
      if (action.type === 'retryBoss' && battle.isBoss) return retryBoss(c)
      if (action.type === 'restartStage') return restartStage(c)
      return null
  }
}

type BattleCtx = {
  readonly save: Save
  readonly run: RunState
  readonly battle: BattleState
  readonly area: Area
  readonly monster: Monster
  readonly ctx: GameContext
}

// ── ステージの開始と、挑戦の作り直し ──

/**
 * ステージに入る（地図のステージ一覧から）。エリアが解放済みで、たどり着いたステージまで
 * （クリア済みのエリアは全部）入れる（M13 の D3）
 */
function startStage(
  save: Save,
  areaId: string,
  stageIndex: number,
  seed: number,
  ctx: GameContext,
): Outcome | null {
  const area = ctx.index.areaById.get(areaId)
  if (area === undefined) return null
  if (!unlockedAreaIds(ctx.content.areas, save.progress.clearedAreaIds).includes(areaId)) {
    return null
  }
  if (stageAt(area, stageIndex) === undefined) return null
  if (stageIndex > reachableStageIndex(save, area)) return null
  if (!Number.isFinite(seed)) return null
  // 最後に入ったエリア（地図の いまここ。M16 の実機の指摘）
  const entered: Save =
    save.progress.lastAreaId === areaId
      ? save
      : { ...save, progress: { ...save.progress, lastAreaId: areaId } }
  return beginStage(entered, area, stageIndex, seedRng(seed), [], [], ctx)
}

/**
 * ステージの頭からの新しい挑戦（HP・MP 全快、コンボ・ゲージ 0、記録用の数 0、
 * ザコの並びを決め、フィールドから始める。M13 の D3 のリセットの表）
 */
function beginStage(
  save: Save,
  area: Area,
  stageIndex: number,
  rng: RngState,
  recentQuestionIds: readonly string[],
  learned: readonly SpellId[],
  ctx: GameContext,
): Outcome | null {
  const [zakoIds, r1] = pickZakoIds(rng, save, area, stageIndex, ctx)
  const { maxHp, maxMp } = playerLevel(save.progress.exp, ctx.balance)
  if (zakoIds[0] === undefined) return null
  const run: RunState = {
    areaId: area.id,
    stageIndex,
    zakoIds,
    defeatedCount: 0,
    hp: maxHp,
    mp: maxMp,
    combo: 0,
    gauge: 0,
    recentQuestionIds: [...recentQuestionIds],
    questionsAnswered: 0,
    damageTaken: 0,
    bestComboInRun: 0,
    stageAnswers: [],
    battle: null,
    rngState: r1,
  }
  return enterField(save, run, learned, ctx)
}

/**
 * フィールドに入る（run.battle を null に）。止まる理由は fieldEntered で画面と sim に伝える（M7 の D5）。
 * learned は直前の決着（勝利・ボスへの敗北）で覚えた呪文
 */
function enterField(
  save: Save,
  run: RunState,
  learned: readonly SpellId[],
  ctx: GameContext,
): Outcome {
  const next: Save = { ...save, run: { ...run, battle: null } }
  return {
    save: next,
    events: [
      {
        type: 'fieldEntered',
        reasons: fieldStopReasons(next, learned, ctx),
        learned: [...learned],
      },
    ],
  }
}

/**
 * ステージのザコの並び（M2 の D5 をステージの中で行う。M13 の D3）。チュートリアル戦がまだで、
 * ステージ1なら、1体目はチュートリアルのザコ。残りは、そのステージに出るザコから、図鑑で未遭遇のザコを
 * 優先して、重複なしで選ぶ（種類が足りなければ重複を許す）。
 */
function pickZakoIds(
  rng: RngState,
  save: Save,
  area: Area,
  stageIndex: number,
  ctx: GameContext,
): [string[], RngState] {
  const stage = stageAt(area, stageIndex)
  if (stage === undefined) return [[], rng]
  const tutorialId =
    !save.tutorial.firstBattleDone &&
    stageIndex === 0 &&
    area.tutorialMonsterId !== undefined &&
    stage.monsterIds.includes(area.tutorialMonsterId)
      ? area.tutorialMonsterId
      : null
  const rest = stage.monsterIds.filter((id) => id !== tutorialId && ctx.index.monsterById.has(id))
  const [unmet, r1] = shuffle(
    rng,
    rest.filter((id) => save.bestiary[id] === undefined),
  )
  const [met, r2] = shuffle(
    r1,
    rest.filter((id) => save.bestiary[id] !== undefined),
  )
  const needed = stage.zakoCount - (tutorialId === null ? 0 : 1)
  const [chosen, r3] = shuffle(r2, [...unmet, ...met].slice(0, needed))
  let state = r3
  const all = tutorialId === null ? rest : [tutorialId, ...rest]
  while (chosen.length < needed && all.length > 0) {
    const [index, next] = nextInt(state, 0, all.length - 1)
    state = next
    chosen.push(at(all, index))
  }
  // レアモンスター（M16 の D3）：レアがあり、コンテンツにあるエリアだけ乱数を引く（ほかのエリアの乱数の流れを変えない）。
  // 当たれば、チュートリアルのザコ以外の1体（ランダムな位置）と入れ替える。1ステージに多くて1体
  const rareId = area.rareMonsterId
  if (rareId !== undefined && ctx.index.monsterById.has(rareId) && chosen.length > 0) {
    const [roll, r4] = nextFloat(state)
    state = r4
    if (roll < ctx.balance.rare.chancePerStage) {
      const [slot, r5] = nextInt(state, 0, chosen.length - 1)
      state = r5
      chosen[slot] = rareId
    }
  }
  return [tutorialId === null ? chosen : [tutorialId, ...chosen], state]
}

function advance(save: Save, run: RunState, area: Area, ctx: GameContext): Outcome | null {
  if (stageZakoDone(area, run.stageIndex, run.defeatedCount)) {
    // 最後のステージならボス。ほかのステージはステージクリアで止まっている（ここには来ない）
    return isLastStage(area, run.stageIndex)
      ? startBattle(save, run, area, area.bossId, true, ctx)
      : null
  }
  const next = run.zakoIds[run.defeatedCount]
  if (next === undefined) return null
  return startBattle(save, run, area, next, false, ctx)
}

/** ボスに再挑戦（HP・MP 全快、コンボ 0。ゲージは残す（救済。R3）。ボスの手前のフィールドから） */
function retryBoss(c: BattleCtx): Outcome {
  const { maxHp, maxMp } = playerLevel(c.save.progress.exp, c.ctx.balance)
  const run: RunState = { ...c.run, hp: maxHp, mp: maxMp, combo: 0 }
  return enterField(c.save, run, spellsLearnedIn(c.save.events), c.ctx)
}

/** 今のステージの頭から（負けた後） */
function restartStage(c: BattleCtx): Outcome | null {
  return beginStage(
    c.save,
    c.area,
    c.run.stageIndex,
    c.run.rngState,
    c.run.recentQuestionIds,
    spellsLearnedIn(c.save.events),
    c.ctx,
  )
}

/**
 * ステージクリアの後、次のステージの頭へ。直近の問題は引き継ぐ（同じ問題が続かないように）。
 * 覚えた呪文はステージクリアの画面で知らせたので、フィールドでは止めない
 */
function nextStage(c: BattleCtx): Outcome | null {
  return beginStage(
    c.save,
    c.area,
    c.run.stageIndex + 1,
    c.run.rngState,
    c.run.recentQuestionIds,
    [],
    c.ctx,
  )
}

// ── 戦闘 ──

function tutorialStarsOf(battle: BattleState, monster: Monster): TutorialStars | null {
  if (!battle.isTutorial) return null
  return {
    weakness: monster.weakness,
    firstQuestion: battle.questionCount === 0,
    weaknessHit: battle.weaknessHit,
  }
}

function startBattle(
  save: Save,
  run: RunState,
  area: Area,
  monsterId: string,
  isBoss: boolean,
  ctx: GameContext,
): Outcome | null {
  const monster = ctx.index.monsterById.get(monsterId)
  if (monster === undefined) return null
  const isTutorial =
    !isBoss &&
    !save.tutorial.firstBattleDone &&
    run.stageIndex === 0 &&
    run.defeatedCount === 0 &&
    area.tutorialMonsterId === monsterId
  const difficulty = save.profile.difficulty
  const battle: BattleState = {
    monsterId,
    isBoss,
    isTutorial,
    enemyHp: monster.hp,
    damageDealt: 0,
    weaknessHit: false,
    difficulty,
    phase: 'selectGenre',
    genreOptions: [],
    questionCount: 0,
    current: null,
    prepared: null,
    shield: false,
    rerolled: false,
    enemyTurns: 0,
    charging: false,
  }
  const [genreOptions, rng] = makeGenreOptions(
    run.rngState,
    difficulty,
    tutorialStarsOf(battle, monster),
    { seenIds: save.questions.seenIds, recentIds: run.recentQuestionIds },
    ctx,
  )
  const known = save.bestiary[monsterId]
  return {
    save: {
      ...save,
      bestiary:
        known === undefined
          ? { ...save.bestiary, [monsterId]: { status: 'met', defeated: 0 } }
          : save.bestiary,
      run: { ...run, rngState: rng, battle: { ...battle, genreOptions } },
    },
    events: [
      {
        type: 'battleStart',
        monsterId,
        isBoss,
        isTutorial,
        weaknessKnown: known?.status === 'weaknessKnown',
      },
    ],
  }
}

/** ジャンルの候補を作り直す（問題が0件になったジャンルを選んだとき。D16） */
function refreshOptions(c: BattleCtx): Outcome {
  const [genreOptions, rng] = makeGenreOptions(
    c.run.rngState,
    c.battle.difficulty,
    tutorialStarsOf(c.battle, c.monster),
    { seenIds: c.save.questions.seenIds, recentIds: c.run.recentQuestionIds },
    c.ctx,
  )
  return {
    save: { ...c.save, run: { ...c.run, rngState: rng, battle: { ...c.battle, genreOptions } } },
    events: [{ type: 'genreOptionsRefreshed' }],
  }
}

function chooseGenre(c: BattleCtx, genre: GenreId): Outcome | null {
  const option = c.battle.genreOptions.find((o) => o.genre === genre)
  if (option === undefined) return null
  if (!c.ctx.index.availableGenres.includes(genre)) return refreshOptions(c)

  let rng = c.run.rngState
  let drawnStars = option.stars
  if (drawnStars === undefined) {
    const [stars, next] = decideStars(
      rng,
      genre,
      c.battle.difficulty,
      tutorialStarsOf(c.battle, c.monster),
      c.ctx.balance,
    )
    drawnStars = stars
    rng = next
  }
  const [picked, r1] = pickQuestion(
    rng,
    genre,
    drawnStars,
    c.save.questions.seenIds,
    c.run.recentQuestionIds,
    c.ctx,
  )
  if (picked === null) return refreshOptions(c)
  const [choiceOrder, r2] = shuffleChoices(r1, picked.question)
  const recorded = recordShown(
    { ...c.save.questions, seenIds: [...picked.seenIds] },
    c.run.recentQuestionIds,
    picked.question,
    c.ctx.balance.recentQuestionWindow,
  )
  return {
    save: {
      ...c.save,
      questions: recorded.questions,
      run: {
        ...c.run,
        rngState: r2,
        recentQuestionIds: recorded.recentIds,
        battle: {
          ...c.battle,
          phase: 'question',
          questionCount: c.battle.questionCount + 1,
          current: {
            question: picked.question,
            drawnStars,
            choiceOrder,
            removed: [],
            answered: null,
          },
        },
      },
    },
    events: [{ type: 'questionShown', genre, drawnStars, stars: picked.question.stars }],
  }
}

function answer(c: BattleCtx, choice: string): Outcome | null {
  const current = c.battle.current
  if (current === null || current.answered !== null) return null
  if (!current.choiceOrder.includes(choice) || current.removed.includes(choice)) return null
  const { question } = current
  const correct = choice === question.correct
  const base: RunState = {
    ...c.run,
    questionsAnswered: c.run.questionsAnswered + 1,
    // ミッションの判定用の記録（M13 の 7.2）
    stageAnswers: [
      ...c.run.stageAnswers,
      {
        genre: question.genre,
        stars: question.stars,
        correct,
        weakness: question.genre === c.monster.weakness,
        special: c.battle.prepared === 'special',
      },
    ],
  }
  const answeredCurrent = { ...current, answered: choice }

  // ため は答えで必ず使い切る（正解なら効き、不正解なら消える。R2）
  const prepared = c.battle.prepared
  const gaugeMax = c.ctx.balance.special.gaugeMax

  if (correct) {
    const comboAfter = c.run.combo + 1
    const weakness = question.genre === c.monster.weakness
    const damage = attackDamage({ stars: question.stars, weakness, prepared }, c.ctx.balance)
    // ひっさつ を使ったら 0、それ以外は +1（上限 gaugeMax）
    const gauge = prepared === 'special' ? 0 : Math.min(gaugeMax, c.run.gauge + 1)
    const enemyHp = Math.max(0, c.battle.enemyHp - damage)
    const entry = c.save.bestiary[c.monster.id] ?? { status: 'met', defeated: 0 }
    const reveal = weakness && entry.status !== 'weaknessKnown'
    const events: GameEvent[] = [
      { type: 'answered', correct, choice, correctChoice: question.correct, comboAfter },
      {
        type: 'playerAttack',
        damage,
        kind: attackKindOf(prepared),
        weakness,
        enemyHpAfter: enemyHp,
        finishing: enemyHp === 0,
      },
    ]
    if (reveal) events.push({ type: 'weaknessRevealed', by: 'answer' })
    if (gauge !== c.run.gauge) events.push({ type: 'gaugeChanged', from: c.run.gauge, to: gauge })
    // 交代制：とどめを刺さなければ、相手の番が来る（M7 の D15）
    const turn = enemyHp === 0 ? null : enemyTurn(c)
    if (turn !== null) events.push(...turn.events)
    return {
      save: {
        ...c.save,
        questions: recordCorrect(c.save.questions, question),
        bestiary: reveal
          ? { ...c.save.bestiary, [c.monster.id]: { ...entry, status: 'weaknessKnown' } }
          : c.save.bestiary,
        tutorial: turn?.tutorial ?? c.save.tutorial,
        run: {
          ...base,
          hp: turn?.hpAfter ?? base.hp,
          damageTaken: base.damageTaken + (turn?.taken ?? 0),
          combo: comboAfter,
          gauge,
          bestComboInRun: Math.max(base.bestComboInRun, comboAfter),
          battle: {
            ...c.battle,
            ...turn?.battle,
            phase: 'result',
            current: answeredCurrent,
            enemyHp,
            damageDealt: c.battle.damageDealt + damage,
            weaknessHit: c.battle.weaknessHit || weakness,
            prepared: null,
          },
        },
      },
      events,
    }
  }

  // 不正解は こちらの攻撃が外れる。相手の番は正解のときと同じ（M7 の D15）
  const events: GameEvent[] = [
    { type: 'answered', correct, choice, correctChoice: question.correct, comboAfter: 0 },
  ]
  if (c.run.combo > 0) events.push({ type: 'comboReset', previous: c.run.combo })
  // ゲージは不正解では減らない。ひっさつ を ためて外したときだけ 0（R3）
  const gauge = prepared === 'special' ? 0 : c.run.gauge
  if (prepared !== null) events.push({ type: 'preparedLost', prepared })
  if (gauge !== c.run.gauge) events.push({ type: 'gaugeChanged', from: c.run.gauge, to: gauge })
  const turn = enemyTurn(c)
  events.push(...turn.events)
  const save: Save = {
    ...c.save,
    tutorial: turn.tutorial,
    run: {
      ...base,
      hp: turn.hpAfter,
      combo: 0,
      gauge,
      damageTaken: base.damageTaken + turn.taken,
      battle: {
        ...c.battle,
        ...turn.battle,
        phase: 'result',
        current: answeredCurrent,
        prepared: null,
      },
    },
  }
  return { save, events }
}

/**
 * 相手の番（交代制。M7 の D15）：相手の攻撃と、いやしの説明のきっかけ。
 * 答えの後、相手が生きていれば正解・不正解にかかわらず呼ぶ。
 * ためる攻撃のボス（M15 の D2）は、every 回ごとに1回 ためて（その番は攻撃しない）、次の番に 攻撃力 × multiplier。
 * まもりのたて が立っていれば、次の攻撃を1回 0 にして消える（ためる番では消えない）。
 * taken は「受けた攻撃の量」（たてで防いだ分も数える。ノーダメージの記録を MP で買えないように）
 */
function enemyTurn(c: BattleCtx): {
  hpAfter: number
  taken: number
  events: GameEvent[]
  tutorial: Save['tutorial']
  battle: Pick<BattleState, 'enemyTurns' | 'charging' | 'shield'>
} {
  const enemyTurns = c.battle.enemyTurns + 1
  const { every, multiplier } = c.ctx.balance.bossCharge
  const chargeNow =
    c.monster.charge === true && !c.battle.charging && enemyTurns % every === every - 1
  if (chargeNow) {
    return {
      hpAfter: c.run.hp,
      taken: 0,
      events: [{ type: 'enemyCharge' }],
      tutorial: c.save.tutorial,
      battle: { enemyTurns, charging: true, shield: c.battle.shield },
    }
  }
  const charged = c.battle.charging
  const raw = c.monster.attack * (charged ? multiplier : 1)
  const shielded = c.battle.shield
  const damage = shielded ? 0 : raw
  const hpAfter = Math.max(0, c.run.hp - damage)
  const events: GameEvent[] = [
    {
      type: 'enemyAttack',
      damage,
      hpAfter,
      fatal: hpAfter === 0,
      charged,
      shielded,
      blocked: shielded ? raw : 0,
    },
  ]
  const showHealIntro = shouldShowHealIntro(c, hpAfter)
  if (showHealIntro) events.push({ type: 'tip', tip: 'healIntro' })
  return {
    hpAfter,
    taken: Math.min(c.run.hp, raw),
    events,
    tutorial: showHealIntro
      ? { ...c.save.tutorial, seenTips: [...c.save.tutorial.seenTips, 'healIntro'] }
      : c.save.tutorial,
    battle: { enemyTurns, charging: false, shield: false },
  }
}

/**
 * いやしの説明のきっかけを出すか（D19）。いやしが回復量どおりに効く HP まで初めて減ったときに1回だけ出す
 * （満タン近くで唱えて MP をむだにする使い方を教えないため）。危険時の案内（4.13）が出る場面では、
 * そちらがいやしを勧めるので出さない。出したら seenTips に記録する
 */
function shouldShowHealIntro(c: BattleCtx, hpAfter: number): boolean {
  const { balance } = c.ctx
  if (c.save.tutorial.seenTips.includes('healIntro')) return false
  const { level, maxHp } = playerLevel(c.save.progress.exp, balance)
  if (!learnedSpells(level, balance).includes('iyashi')) return false
  if (c.run.mp < balance.spells.iyashi.mpCost) return false
  const danger = c.monster.attack * balance.danger.hpAtOrBelowEnemyAttackTimes
  return hpAfter > danger && hpAfter <= maxHp - healAmount(maxHp, balance)
}

/** 経験値を足す。heal なら、レベルアップで増えた最大HP・MP の分だけ回復する（4.7） */
function gainExp(
  save: Save,
  run: RunState,
  amount: number,
  reason: 'victory' | 'bossDefeat',
  heal: boolean,
  ctx: GameContext,
): { save: Save; run: RunState; events: GameEvent[] } {
  const before = playerLevel(save.progress.exp, ctx.balance)
  const exp = save.progress.exp + amount
  const after = playerLevel(exp, ctx.balance)
  const events: GameEvent[] = [{ type: 'expGained', amount, reason }]
  const hpGain = after.maxHp - before.maxHp
  const mpGain = after.maxMp - before.maxMp
  let tutorial = save.tutorial
  if (after.level > before.level) {
    events.push({
      type: 'levelUp',
      from: before.level,
      to: after.level,
      maxHpGain: hpGain,
      maxMpGain: mpGain,
    })
    const learned = spellsLearnedBetween(before.level, after.level, ctx.balance)
    for (const spell of learned) {
      events.push({ type: 'spellLearned', spell })
    }
    // 勝利の画面で知らせるので、地図の「おぼえた！」には出さない（M15 の D4）
    const tips = noticeTipsOnLevelUp(learned, after.level, ctx.balance).filter(
      (id) => !tutorial.seenTips.includes(id),
    )
    if (tips.length > 0) tutorial = { ...tutorial, seenTips: [...tutorial.seenTips, ...tips] }
  }
  return {
    save: { ...save, tutorial, progress: { ...save.progress, exp } },
    run: heal ? { ...run, hp: run.hp + hpGain, mp: run.mp + mpGain } : run,
    events,
  }
}

/** 結果表示の次へ：決着がついていれば反映し、ついていなければ次のターン */
function resolveResult(c: BattleCtx): Outcome | null {
  if (c.battle.enemyHp === 0) return win(c)
  if (c.run.hp === 0) return lose(c)
  const [genreOptions, rng] = makeGenreOptions(
    c.run.rngState,
    c.battle.difficulty,
    tutorialStarsOf(c.battle, c.monster),
    { seenIds: c.save.questions.seenIds, recentIds: c.run.recentQuestionIds },
    c.ctx,
  )
  return {
    save: {
      ...c.save,
      run: {
        ...c.run,
        rngState: rng,
        // よびなおし は1ターンに1回（新しいターンで、また使える。M15 の D1）
        battle: {
          ...c.battle,
          phase: 'selectGenre',
          genreOptions,
          current: null,
          rerolled: false,
        },
      },
    },
    events: [],
  }
}

/** 勝利の反映（経験値はここで1回だけ付く。D4） */
function win(c: BattleCtx): Outcome {
  const entry = c.save.bestiary[c.monster.id] ?? { status: 'met', defeated: 0 }
  const withBestiary: Save = {
    ...c.save,
    bestiary: { ...c.save.bestiary, [c.monster.id]: { ...entry, defeated: entry.defeated + 1 } },
  }
  const gained = gainExp(withBestiary, c.run, c.monster.exp, 'victory', true, c.ctx)
  const events: GameEvent[] = [{ type: 'enemyDefeated', monsterId: c.monster.id }, ...gained.events]
  const battle: BattleState = { ...c.battle, phase: 'won' }

  const areaId = c.area.id
  const areaRecord: AreaRecord = gained.save.records[areaId] ?? {
    clears: 0,
    stages: {},
    boss: null,
  }

  if (!c.battle.isBoss) {
    const defeatedCount = gained.run.defeatedCount + 1
    const base: Save = {
      ...gained.save,
      tutorial: c.battle.isTutorial
        ? { ...gained.save.tutorial, firstBattleDone: true }
        : gained.save.tutorial,
      run: { ...gained.run, defeatedCount, battle },
    }
    const stageIndex = gained.run.stageIndex
    if (isLastStage(c.area, stageIndex) || !stageZakoDone(c.area, stageIndex, defeatedCount)) {
      return { save: base, events }
    }
    // ステージクリア（M13 の D3）：たどり着いたステージを進め、ステージの記録を更新する
    const key = String(stageIndex)
    const previous = areaRecord.stages[key]
    const { record, newRecords, newMissions } = updateRecord(
      previous ?? null,
      gained.run,
      stageAt(c.area, stageIndex)?.missions ?? [],
      playerLevel(gained.save.progress.exp, c.ctx.balance).maxHp,
    )
    const reached = base.progress.reachedStage[areaId] ?? 0
    events.push({
      type: 'stageCleared',
      areaId,
      stageIndex,
      // 初めてのクリア：まだ たどり着いていないステージで、エリアもクリアしていない
      // （v2 から移したクリア済みのプレイヤーは、ステージの記録がなくても初めてではない）
      firstClear: stageIndex >= reached && !base.progress.clearedAreaIds.includes(areaId),
      newRecords,
      newMissions,
    })
    return {
      save: {
        ...base,
        progress: {
          ...base.progress,
          reachedStage: {
            ...base.progress.reachedStage,
            [areaId]: Math.max(reached, stageIndex + 1),
          },
        },
        records: {
          ...base.records,
          [areaId]: { ...areaRecord, stages: { ...areaRecord.stages, [key]: record } },
        },
      },
      events,
    }
  }

  // ボス：エリアクリア（ボスのステージの記録、クリア回数、クリア済み、連続敗北数を0に）
  const { record, newRecords, newMissions } = updateRecord(
    areaRecord.boss,
    gained.run,
    stageAt(c.area, gained.run.stageIndex)?.missions ?? [],
    playerLevel(gained.save.progress.exp, c.ctx.balance).maxHp,
  )
  const otherStreaks = Object.fromEntries(
    Object.entries(gained.save.progress.lossStreaks).filter(([id]) => id !== areaId),
  )
  const cleared = gained.save.progress.clearedAreaIds
  // はじめてのクリアは「今回 clearedAreaIds に新しく入ったか」（記録はステージ1のクリアでできるため）
  const firstClear = !cleared.includes(areaId)
  events.push({ type: 'areaCleared', areaId, firstClear, newRecords, newMissions })
  return {
    save: {
      ...gained.save,
      progress: {
        ...gained.save.progress,
        clearedAreaIds: firstClear ? [...cleared, areaId] : cleared,
        lossStreaks: otherStreaks,
      },
      records: {
        ...gained.save.records,
        [areaId]: { ...areaRecord, clears: areaRecord.clears + 1, boss: record },
      },
      run: { ...gained.run, battle },
    },
    events,
  }
}

/**
 * ステージの記録の更新（4.15。カウンタはステージの頭からの1回の挑戦ごと。M2 の D10・M13 の D2）。
 * ミッションの王冠も、ここで取る。一度 取った王冠は消えない（M13 の 7.2。判定は missions.ts）
 */
function updateRecord(
  previous: StageRecord | null,
  run: RunState,
  missions: readonly Mission[],
  maxHp: number,
): { record: StageRecord; newRecords: RecordField[]; newMissions: number[] } {
  const prev: StageRecord = previous ?? {
    clears: 0,
    bestCombo: 0,
    fewestQuestions: null,
    noDamageClear: false,
    missions: [],
  }
  const newRecords: RecordField[] = []
  if (run.bestComboInRun > prev.bestCombo) newRecords.push('bestCombo')
  if (prev.fewestQuestions === null || run.questionsAnswered < prev.fewestQuestions) {
    newRecords.push('fewestQuestions')
  }
  const noDamage = run.damageTaken === 0
  if (noDamage && !prev.noDamageClear) newRecords.push('noDamageClear')
  const crowns = updateMissions(prev.missions, missions, run, maxHp)
  return {
    record: {
      clears: prev.clears + 1,
      bestCombo: Math.max(prev.bestCombo, run.bestComboInRun),
      fewestQuestions:
        prev.fewestQuestions === null
          ? run.questionsAnswered
          : Math.min(prev.fewestQuestions, run.questionsAnswered),
      noDamageClear: prev.noDamageClear || noDamage,
      missions: crowns.done,
    },
    newRecords,
    newMissions: crowns.newMissions,
  }
}

/** 敗北の反映（連続敗北数。ボスなら、与えたダメージに応じた経験値。回復はしない） */
function lose(c: BattleCtx): Outcome {
  const areaId = c.area.id
  const streak = lossStreakOf(c.save, areaId)
  const withStreak: Save = {
    ...c.save,
    progress: {
      ...c.save.progress,
      lossStreaks: {
        ...c.save.progress.lossStreaks,
        [areaId]: { area: streak.area + 1, boss: streak.boss + (c.battle.isBoss ? 1 : 0) },
      },
    },
  }
  const battle: BattleState = { ...c.battle, phase: 'lost' }
  const events: GameEvent[] = [{ type: 'playerDefeated' }]
  const amount = c.battle.isBoss
    ? floorByRate(
        c.monster.exp * c.battle.damageDealt,
        c.ctx.balance.bossDefeatExpRate,
        c.monster.hp,
      )
    : 0
  // 経験値が0なら expGained を出さない（画面に「0 けいけんち」と出さないため）
  if (amount === 0) {
    return { save: { ...withStreak, run: { ...c.run, battle } }, events }
  }
  const gained = gainExp(withStreak, c.run, amount, 'bossDefeat', false, c.ctx)
  return {
    save: { ...gained.save, run: { ...gained.run, battle } },
    events: [...events, ...gained.events],
  }
}

// ── ひっさつ と 呪文 ──

/** ひっさつ を ためる（ジャンル選択のとき、ゲージが満タン、枠が空いているとき。R1〜R3） */
function prepareSpecial(c: BattleCtx): Outcome | null {
  if (!canPrepareSpecial(c.save, c.ctx)) return null
  return {
    save: { ...c.save, run: { ...c.run, battle: { ...c.battle, prepared: 'special' } } },
    events: [{ type: 'specialPrepared' }],
  }
}

/** いやし（HP を最大HP の healRate だけ回復。最大HP で止める） */
function heal(save: Save, run: RunState, ctx: GameContext): Outcome {
  const { maxHp } = playerLevel(save.progress.exp, ctx.balance)
  const hp = Math.min(maxHp, run.hp + healAmount(maxHp, ctx.balance))
  const mp = run.mp - ctx.balance.spells.iyashi.mpCost
  return {
    save: { ...save, run: { ...run, mp, hp } },
    events: [{ type: 'spellCast', spell: 'iyashi', healed: hp - run.hp }],
  }
}

/** フィールドで唱える（いやし だけ。M7 の D4） */
function castInField(save: Save, run: RunState, spell: SpellId, ctx: GameContext): Outcome | null {
  if (spell !== 'iyashi' || !canCast(save, spell, ctx)) return null
  return heal(save, run, ctx)
}

function castSpell(c: BattleCtx, spell: SpellId): Outcome | null {
  if (!canCast(c.save, spell, c.ctx)) return null
  const mp = c.run.mp - c.ctx.balance.spells[spell].mpCost
  switch (spell) {
    case 'iyashi':
      return heal(c.save, c.run, c.ctx)
    case 'hinotama':
      // 次の正解を強くする（ため の枠を使う。外すと消え、MP は戻らない。R2）
      return {
        save: {
          ...c.save,
          run: { ...c.run, mp, battle: { ...c.battle, prepared: 'hinotama' } },
        },
        events: [{ type: 'spellCast', spell }],
      }
    case 'miyaburu': {
      const entry = c.save.bestiary[c.monster.id] ?? { status: 'met', defeated: 0 }
      return {
        save: {
          ...c.save,
          bestiary: { ...c.save.bestiary, [c.monster.id]: { ...entry, status: 'weaknessKnown' } },
          run: { ...c.run, mp },
        },
        events: [
          { type: 'spellCast', spell, genre: c.monster.weakness },
          { type: 'weaknessRevealed', by: 'spell' },
        ],
      }
    }
    case 'futatsukeshi': {
      const current = c.battle.current
      if (current === null) return null
      const [removed, rng] = pickRemovedChoices(c.run.rngState, c.save, c.ctx.balance)
      return {
        save: {
          ...c.save,
          run: {
            ...c.run,
            mp,
            rngState: rng,
            battle: { ...c.battle, current: { ...current, removed } },
          },
        },
        events: [{ type: 'spellCast', spell, removed }],
      }
    }
    case 'yobinaoshi': {
      // ジャンルの候補を、今の4つ以外から引き直す（足りなければ今のジャンルも。M15 の D1）
      const [genreOptions, rng] = makeGenreOptions(
        c.run.rngState,
        c.battle.difficulty,
        tutorialStarsOf(c.battle, c.monster),
        { seenIds: c.save.questions.seenIds, recentIds: c.run.recentQuestionIds },
        c.ctx,
        c.battle.genreOptions.map((o) => o.genre),
      )
      return {
        save: {
          ...c.save,
          run: {
            ...c.run,
            mp,
            rngState: rng,
            battle: { ...c.battle, genreOptions, rerolled: true },
          },
        },
        events: [{ type: 'spellCast', spell }, { type: 'genreOptionsRefreshed' }],
      }
    }
    case 'mamorinotate':
      // 次の敵の攻撃を1回 0 にする（ためる番では消えない。M15 の D2）
      return {
        save: { ...c.save, run: { ...c.run, mp, battle: { ...c.battle, shield: true } } },
        events: [{ type: 'spellCast', spell }],
      }
  }
}
