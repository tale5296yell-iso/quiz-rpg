import { prepareArt } from './allyAttack.ts'
import { guardState } from './allyGuard.ts'
import {
  canAdvance,
  limitedSpell,
  pausesOnBoost,
  TIDE_USER,
  tidePlan,
  usedSupport,
} from './allySupport.ts'
import { duration, isTimedEffect, remainingEffects, skippedBy } from './battleEffects.ts'
// エリアの進行と戦闘の状態遷移（design.md 3.2・4章・8.8、M2 の 2.3、M7 の D1〜D5、M13 の D3、M19 の D2〜D9）。
// エリアはステージ（ザコ数体のまとまり）に分かれる。ステージの頭で仲間は全快、最後のステージの奥にボス。
// 戦うのは仲間（つれていく3匹まで）。いそ は クイズに答え、スキルで支える（M19 の N1・N3）。
// step は保存データ（Save）を受け取り、新しい保存データを返す純粋関数。入力は書き換えない。
// 無効な行動では、受け取った save をそのまま（同じ参照で）返す。

import type {
  AreaRecord,
  BattleState,
  CurrentQuestion,
  GameEvent,
  RecordField,
  RunState,
  Save,
  StageRecord,
} from '../data/saveSchema.ts'
import type { Area, Mission, Monster } from '../data/schema.ts'
import { at } from './array.ts'
import { breakCharge, breakLimit } from './bossBreak.ts'
import type { GameContext } from './context.ts'
import { attackForTurn, attackKindOf, boostAttack, grownOonigiwai } from './damage.ts'
import {
  damageRange,
  enemyStats,
  isChargeTurn,
  isSweepTurn,
  sweepBase,
  sweepComing,
} from './enemy.ts'
import { aimIndex, enemyIntent } from './enemyIntent.ts'
import { fieldStopReasons } from './field.ts'
import { bossLossExp, defeatExp } from './growth.ts'
import { updateMissions } from './missions.ts'
import {
  activeMembers,
  allFainted,
  companionExp,
  companionInfo,
  freshMembers,
  healedMembers,
  isFainted,
  isPassiveSkill,
  type Member,
  partyHpTotals,
  tierValue,
  victoryRewards,
} from './party.ts'
import { spellsLearnedBetween, unlockedAreaIds } from './progression.ts'
import {
  decideStars,
  makeGenreOptions,
  pickQuestion,
  pickSwapQuestion,
  recordCorrect,
  recordShown,
  shuffleChoices,
  type TutorialStars,
} from './questionPicker.ts'
import { nextFloat, nextInt, type RngState, seedRng, shuffle } from './random.ts'
import { ceilByRate } from './rate.ts'
import { recordSansuAnswer } from './sansu/history.ts'
import { lossStreakOf } from './save.ts'
import {
  allyPanels,
  boostShuffle,
  changedPanels,
  dealPanels,
  drawShuffle,
  ordinaryPanels,
  shuffleAlternates,
  visiblePanels,
} from './shufflePanel.ts'
import { modernSkills } from './skillRules.ts'
import {
  applyFavoriteCall,
  applyOpenBook,
  resetTargets,
  reviveTarget,
  reviveTargets,
  skillPreview,
  skillStatus,
} from './skills.ts'
import {
  canCast,
  canSwapMember,
  erabiboshiOptions,
  healAmount,
  learnedSpellsOf,
  pickRemovedChoices,
  saabisuOptions,
  soupTarget,
  spellWaitAfterCast,
  tickSpellCooldowns,
  wakeaiTransfer,
} from './spells.ts'
import {
  isRareMonster,
  isStageClearScene,
  isTrainingClearScene,
  reachableStageIndex,
  runHasBoss,
  runZakoDone,
  stageAt,
  stageNumber,
  stageOfRun,
  stagePartyIds,
} from './stages.ts'
import { inheritedKnowledge, pickTrainingIds, trainingBlock } from './training.ts'
import { type GenreId, PARTY_SIZE_MAX, type SpellId } from './types.ts'
import {
  arrive,
  firstWhistleArea,
  firstWhistleReady,
  rollWhistle,
  whistleBlock,
} from './whistle.ts'

/** 行動の中身（seq を除いた部分） */
export type ActionBody =
  | {
      readonly type: 'startStage'
      readonly areaId: string
      readonly stageIndex: number
      readonly seed: number
      /** つれていく仲間（3匹まで。ステージの札で選ぶ。M19 の D10） */
      readonly party: readonly string[]
      /** 最初の相手（物語で、勝った後に話す子。M22）。そのステージの子でなければ、ないのと同じ */
      readonly firstZako?: string
    }
  /** 修行を始める（ステージ一覧から。run がなく、ぬしに勝っていて、金の はねがあるときだけ。M21 の D2） */
  | {
      readonly type: 'startTraining'
      readonly areaId: string
      readonly seed: number
      readonly party: readonly string[]
    }
  | { readonly type: 'advance' }
  | { readonly type: 'exit' }
  | { readonly type: 'chooseShuffle'; readonly index: number }
  | { readonly type: 'chooseGenre'; readonly genre: GenreId }
  | { readonly type: 'answer'; readonly choice: string }
  /**
   * いそ の スキルを使う。こうたい（M26 の D3）のときだけ、out（顔ぶれから出す子）と in（連れていない仲間から来る子）を
   * 持たせる。えらびぼし（M27 の D3）のときだけ、index（替える候補の番号）と genre（替えた後のジャンル）を持たせる。
   * ほかの スキルでは読まない。こうたい・えらびぼし で中身が無い・合わなければ無効
   */
  | {
      readonly type: 'castSpell'
      readonly spell: SpellId
      readonly out?: string
      readonly in?: string
      readonly index?: number
      readonly genre?: GenreId
    }
  /** 仲間の スキルを使う（M19 の D7） */
  | { readonly type: 'useSkill'; readonly companionId: string }
  | { readonly type: 'next' }
  | { readonly type: 'retryBoss' }
  /**
   * 今のステージの頭から（ザコに負けた後。ボスに負けた後の「さいごの ステージの はじめから」）。
   * 修行では、負けた相手から続ける（M21 の D2）
   */
  | { readonly type: 'restartStage'; readonly firstZako?: string }
  /** ステージクリアの後、次のステージの頭へ */
  | { readonly type: 'nextStage'; readonly firstZako?: string }
  /** 呼び笛を吹く（ステージ一覧から。中断した挑戦は残す。seed は画面が作る。M20 の D3） */
  | { readonly type: 'blowWhistle'; readonly areaId: string; readonly seed: number }
  /** 1回目の笛（母の窓から。かけらを使わない。森のステージ1のクリアの後。M20 の D7） */
  | { readonly type: 'firstWhistle'; readonly seed: number }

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
  // 同じ面の間だけ、笛で増えた経験値・レベル・仲よし★を今回の出来事より前に残す。
  // 控えも「こうたい」で参加できる。別の面や最初からのやり直しには引き継がない。
  const continuing =
    save.run &&
    outcome.save.run &&
    action.type !== 'blowWhistle' &&
    action.type !== 'nextStage' &&
    !(action.type === 'restartStage' && stageNumber(save.run) !== null)
  const history = continuing ? save.events.filter(whistleGrowth) : []
  return { ...outcome.save, events: [...history, ...outcome.events], eventSeq: save.eventSeq + 1 }
}

/**
 * エリアを出られるか（撤退。design.md 4.14、M3 の D32）。run があればいつでも出られる（戦闘中も）。
 * ただし、決着がついた結果表示（敵の HP が0か、仲間が全員 気絶）では出られない
 * （「次へ」で勝敗を反映する前に出ると、敗北の記録や勝利の経験値をすり抜けるため）。
 */
export function canExit(save: Save): boolean {
  const run = save.run
  if (run === null) return false
  const battle = run.battle
  return !(
    battle !== null &&
    battle.phase === 'result' &&
    (battle.enemyHp === 0 || allFainted(run.members))
  )
}

function apply(save: Save, action: Action, ctx: GameContext): Outcome | null {
  const run = save.run
  // 笛は run の有無より前に扱う（1回目の笛はステージクリアの場面でも受け付ける。M20 の D3・D7）
  if (action.type === 'blowWhistle') return blowWhistle(save, action.areaId, action.seed, ctx)
  if (action.type === 'firstWhistle') return firstWhistle(save, action.seed, ctx)
  if (action.type === 'startStage') {
    return run === null
      ? startStage(
          save,
          action.areaId,
          action.stageIndex,
          action.seed,
          action.party,
          action.firstZako,
          ctx,
        )
      : null
  }
  if (action.type === 'startTraining') {
    return startTraining(save, action.areaId, action.seed, action.party, ctx)
  }
  if (run === null) return null
  // 撤退はエリアやモンスターを引く前に判定する（参照切れの run からも出られるように）
  if (action.type === 'exit') {
    return canExit(save) ? { save: { ...save, run: null }, events: [] } : null
  }
  const area = ctx.index.areaById.get(run.areaId)
  if (area === undefined) return null
  const battle = run.battle

  // フィールド：次の戦闘へ進むか、いやし を使う（M7 の D4・D5）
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
      if (action.type === 'chooseShuffle') {
        if (battle.shuffleIndex === undefined || battle.shuffleIndex !== action.index) return null
        const q = drawShuffle(save, run, battle, ctx)
        return q
          ? showQuestion(c, q, q.stars, save.questions.seenIds, run.rngState, true)
          : refreshOptions(c)
      }
      if (action.type === 'chooseGenre') return chooseGenre(c, action.genre)
      if (action.type === 'castSpell') return castSpell(c, action.spell, action)
      if (action.type === 'useSkill') return applySkill(c, action.companionId)
      return null
    case 'question':
      if (action.type === 'answer') return answer(c, action.choice)
      if (action.type === 'castSpell') return castSpell(c, action.spell, action)
      if (action.type === 'useSkill') return applySkill(c, action.companionId)
      return null
    case 'result':
      return action.type === 'next' ? resolveResult(c) : null
    case 'won': {
      // ステージクリア（ボスのいないステージの最後のザコ）：［つぎの ステージへ］か、出る（exit）だけ
      const stageClear = isStageClearScene(save, area)
      // 修行クリア：出る（exit）だけ。next を通すと、相手のいないフィールドで行き止まりになる（M21 の D2）
      if (isTrainingClearScene(save)) return null
      if (stageClear) return action.type === 'nextStage' ? nextStage(c, action.firstZako) : null
      if (action.type !== 'next') return null
      // ザコならフィールド、ボスならエリアを終える（クリアの反映は won に入るときに済んでいる）
      return battle.isBoss
        ? { save: { ...save, run: null }, events: [] }
        : enterField(save, run, ctx)
    }
    case 'lost':
      if (action.type === 'retryBoss' && battle.isBoss) return retryBoss(c)
      if (action.type === 'restartStage') return restartStage(c, action.firstZako)
      return null
  }
}

// ── 呼び笛（M20 の D3・D7） ──

function whistleGrowth(e: GameEvent): boolean {
  return e.type === 'whistleBlown' && !e.first && !e.isNew
}

/** 笛を吹く。かけらを引き、来た子を仲間に入れる（1つの状態の変化。乱数は画面の seed。run の乱数は動かさない） */
function blowWhistle(save: Save, areaId: string, seed: number, ctx: GameContext): Outcome | null {
  const area = ctx.index.areaById.get(areaId)
  if (area === undefined || !Number.isFinite(seed)) return null
  if (whistleBlock(save, area, ctx) !== null) return null
  const rolled = rollWhistle(seedRng(seed), save, area, ctx, false)
  if (rolled === null) return null
  const paid: Save = {
    ...save,
    progress: { ...save.progress, shards: save.progress.shards - ctx.balance.whistle.cost },
  }
  const out = arrive(paid, area, rolled.id, rolled.kind, false, ctx)
  const run = save.run
  if (!run) return { save: out.save, events: [out.event] }

  // 笛で育った分（平均レベルへの追いつきも含む）は、面をクリアしたときの経験値に数えない。
  const id = rolled.id
  const exp = companionExp(out.save, id)
  const delta = exp - companionExp(save, id)
  const startExp = run.startExp.map((entry) =>
    entry.id === id ? { id, exp: entry.exp + delta } : entry,
  )
  if (startExp.length && !startExp.some((entry) => entry.id === id)) startExp.push({ id, exp })

  // 進化で必要な正解数が減った場合だけ、再読込時と同じ上限に揃える。気絶・残りHPはそのまま。
  const info = companionInfo(out.save, id, ctx)
  const members = run.members.map((m) =>
    m.id === id && info && m.cooldown > info.cooldown ? { ...m, cooldown: info.cooldown } : m,
  )
  // 結果の窓には末尾の一回だけを出す。成長の記録には追いつき分も含める。
  const events = save.events.filter((e) => e.type !== 'whistleBlown' || whistleGrowth(e))
  const whistle = out.event.isNew ? out.event : { ...out.event, expGained: delta }
  return {
    save: { ...out.save, run: { ...run, startExp, members } },
    events: [...events, whistle],
  }
}

/** 1回目の笛（かけらを使わず、天井も動かさない。まだ仲間でない子が来る） */
function firstWhistle(save: Save, seed: number, ctx: GameContext): Outcome | null {
  if (!Number.isFinite(seed) || !firstWhistleReady(save, ctx)) return null
  const area = firstWhistleArea(ctx)
  if (area === undefined) return null
  const rolled = rollWhistle(seedRng(seed), save, area, ctx, true)
  if (rolled === null) return null
  const out = arrive(save, area, rolled.id, rolled.kind, true, ctx)
  return { save: out.save, events: [out.event] }
}

/** かけらを足す */
function addShards(save: Save, amount: number): Save {
  return amount <= 0
    ? save
    : { ...save, progress: { ...save.progress, shards: save.progress.shards + amount } }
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
 * 知恵比べ（チュートリアル戦）のザコ。チュートリアル戦がまだで、ステージ1で、そのステージに出るザコなら、その ID
 */
export function tutorialZakoId(save: Save, area: Area, stageIndex: number): string | null {
  const stage = stageAt(area, stageIndex)
  if (stage === undefined) return null
  return !save.tutorial.firstBattleDone &&
    stageIndex === 0 &&
    area.tutorialMonsterId !== undefined &&
    stage.monsterIds.includes(area.tutorialMonsterId)
    ? area.tutorialMonsterId
    : null
}

/** 顔ぶれとして受け付けられるか（3匹以下・重複なし・仲間にいる子・コンテンツにいる子） */
function validParty(save: Save, party: readonly string[], ctx: GameContext): boolean {
  if (party.length > PARTY_SIZE_MAX) return false
  if (new Set(party).size !== party.length) return false
  const ids = save.progress.companions.map((c) => c.id)
  return party.every((id) => ids.includes(id) && ctx.index.monsterById.has(id))
}

/**
 * 顔ぶれが空のまま、そのステージを始められるか（仲間がまだいなくて、1体目が知恵比べのときだけ。M19 の D9）
 */
export function canStartWithoutParty(save: Save, area: Area, stageIndex: number): boolean {
  return save.progress.companions.length === 0 && tutorialZakoId(save, area, stageIndex) !== null
}

/**
 * ステージに入る（地図のステージ一覧から）。エリアが解放済みで、たどり着いたステージまで
 * （クリア済みのエリアは全部）入れる（M13 の D3）
 */
function startStage(
  save: Save,
  areaId: string,
  stageIndex: number,
  seed: number,
  party: readonly string[],
  firstZako: string | undefined,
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
  if (!validParty(save, party, ctx)) return null
  if (party.length === 0 && !canStartWithoutParty(save, area, stageIndex)) return null
  // 最後に入ったエリア（地図の いまここ）と、今回の顔ぶれ（次の札の初めの顔ぶれ）
  const entered: Save = {
    ...save,
    progress: { ...save.progress, lastAreaId: areaId, party: [...party] },
  }
  return beginStage(entered, area, stageIndex, seedRng(seed), [], firstZako, ctx)
}

/**
 * ステージの頭からの新しい挑戦（仲間は全快、スキルは要る正解の数から、いそ の スキルは すぐ使える、
 * コンボ 0、記録用の数 0、ザコの並びを決め、フィールドから始める。M13 の D3・M19 の D6）
 */
function beginStage(
  save: Save,
  area: Area,
  stageIndex: number,
  rng: RngState,
  recentQuestionIds: readonly string[],
  firstZako: string | undefined,
  ctx: GameContext,
): Outcome | null {
  const [picked, r1] = pickZakoIds(rng, save, area, stageIndex, ctx)
  const zakoIds = withFirstZako(picked, firstZako, save, area, stageIndex, ctx)
  if (zakoIds[0] === undefined) return null
  const memberIds = stagePartyIds(
    save.progress.party,
    save.progress.companions.map((c) => c.id),
    area,
    stageIndex,
  )
  const head = { areaId: area.id, mode: 'stage' as const, stageIndex, zakoIds }
  return enterField(save, newRun(save, head, memberIds, r1, recentQuestionIds, ctx), ctx)
}

/** 新しい挑戦の run（仲間は全快、記録用の数は 0、フィールドから） */
function newRun(
  save: Save,
  head: Pick<RunState, 'areaId' | 'mode' | 'stageIndex' | 'zakoIds'>,
  memberIds: readonly string[],
  rngState: RngState,
  recentQuestionIds: readonly string[],
  ctx: GameContext,
): RunState {
  return {
    ...head,
    defeatedCount: 0,
    members: freshMembers({ ...save, run: null }, memberIds, ctx),
    startExp: save.progress.companions.map((c) => ({ id: c.id, exp: c.exp })),
    spellCooldowns: {},
    skillUses: 0,
    readyIdle: 0,
    combo: 0,
    recentQuestionIds: [...recentQuestionIds],
    questionsAnswered: 0,
    damageTaken: 0,
    bestComboInRun: 0,
    stageAnswers: [],
    stageShards: 0,
    battle: null,
    rngState,
  }
}

/**
 * 修行を始める（M21 の D2）。金の はねを1まい引くのと run を作るのを、1つの状態の変化にする。
 * 顔ぶれは run にだけ入れ、いつもの顔ぶれ（progress.party）は変えない（育てたい子が次のステージに残らないように）
 */
function startTraining(
  save: Save,
  areaId: string,
  seed: number,
  party: readonly string[],
  ctx: GameContext,
): Outcome | null {
  const area = ctx.index.areaById.get(areaId)
  if (area === undefined || !Number.isFinite(seed)) return null
  if (trainingBlock(save, area, ctx) !== null) return null
  if (party.length === 0 || !validParty(save, party, ctx)) return null
  const [zakoIds, rng] = pickTrainingIds(seedRng(seed), area, ctx)
  if (zakoIds.length === 0) return null
  const entered: Save = {
    ...save,
    progress: { ...save.progress, lastAreaId: areaId, feathers: save.progress.feathers - 1 },
  }
  const head = { areaId, mode: 'training' as const, stageIndex: 0, zakoIds }
  return enterField(entered, newRun(entered, head, party, rng, [], ctx), ctx)
}

/** フィールドに入る（run.battle を null に）。止まる理由は fieldEntered で画面と sim に伝える（M7 の D5） */
function enterField(save: Save, run: RunState, ctx: GameContext): Outcome {
  const next: Save = { ...save, run: { ...run, battle: null } }
  return { save: next, events: [{ type: 'fieldEntered', reasons: fieldStopReasons(next, ctx) }] }
}

/**
 * ステージのザコの並び（M2 の D5 をステージの中で行う。M13 の D3）。知恵比べがまだで、
 * ステージ1なら、1体目は知恵比べのザコ。残りは、そのステージに出るザコから、図鑑で未遭遇のザコを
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
  const tutorialId = tutorialZakoId(save, area, stageIndex)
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
  // 当たれば、知恵比べのザコ以外の1体（ランダムな位置）と入れ替える。1ステージに多くて1体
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

/**
 * 決めた子を最初の相手にする（M22）。もう並びにいれば前へ、いなければ1体と入れ替える（レアモンスターは残す）。
 * 乱数は引かないので、指定がなければ並びも乱数の流れも変わらない。仲間になる知恵比べのあるステージでは何もしない
 */
function withFirstZako(
  zakoIds: readonly string[],
  first: string | undefined,
  save: Save,
  area: Area,
  stageIndex: number,
  ctx: GameContext,
): string[] {
  const here =
    first !== undefined &&
    ctx.index.monsterById.has(first) &&
    stageAt(area, stageIndex)?.monsterIds.includes(first) === true
  if (!here || zakoIds.length === 0 || tutorialZakoId(save, area, stageIndex) !== null)
    return [...zakoIds]
  // 場所をゆずるのは、その子自身か、レアでない最後の1体
  const own = zakoIds.indexOf(first)
  const common = zakoIds.findLastIndex((id) => id !== area.rareMonsterId)
  const slot = own >= 0 ? own : Math.max(0, common)
  return [first, ...zakoIds.filter((_, i) => i !== slot)]
}

function advance(save: Save, run: RunState, area: Area, ctx: GameContext): Outcome | null {
  if (runZakoDone(run)) {
    // 最後のステージならボス。ほかのステージ・修行はクリアで止まっている（ここには来ない）
    return runHasBoss(area, run) ? startBattle(save, run, area, area.bossId, true, ctx) : null
  }
  const next = run.zakoIds[run.defeatedCount]
  if (next === undefined) return null
  return startBattle(save, run, area, next, false, ctx)
}

/**
 * ボスに再挑戦（仲間は全快して気絶から戻る。いそ の スキルは すぐ使える。コンボ 0。
 * 仲間のスキルの貯まりは残す（救済。v0.3 までのゲージと同じ）。ボスの手前のフィールドから）。
 * 顔ぶれは、ステージを始めたときの顔ぶれ（progress.party）から作り直す（こうたい で入れ替えたままにしない。
 * M26 の D3・計画レビュー G2）。そのまま残る子は スキルの貯まりを残し、戻ってきた子は ステージの頭と同じ
 */
function retryBoss(c: BattleCtx): Outcome {
  const run: RunState = {
    ...c.run,
    members: retryMembers(c),
    spellCooldowns: {},
    ...(c.run.spellCuts ? { spellCuts: {} } : {}),
    combo: 0,
  }
  return enterField(c.save, run, c.ctx)
}

/** 負けた後の顔ぶれ（修行は progress.party に書かないので、今の顔ぶれのまま全快） */
function retryMembers(c: BattleCtx): Member[] {
  const index = stageNumber(c.run)
  if (index === null) return healedMembers(c.save, c.run.members, c.ctx)
  const ids = stagePartyIds(
    c.save.progress.party,
    c.save.progress.companions.map((co) => co.id),
    c.area,
    index,
  )
  return ids.flatMap((id) => {
    const kept = c.run.members.find((m) => m.id === id)
    return kept === undefined
      ? freshMembers(c.save, [id], c.ctx)
      : healedMembers(c.save, [kept], c.ctx)
  })
}

/**
 * 今のステージの頭から（負けた後）。修行では、負けた相手から続ける（倒した数・相手の並びはそのまま。
 * 頭からにすると、はね1まいで いくらでも経験値が取れるため。M21 の D2）
 */
function restartStage(c: BattleCtx, firstZako: string | undefined): Outcome | null {
  const index = stageNumber(c.run)
  if (index === null) return retryBoss(c)
  return beginStage(
    c.save,
    c.area,
    index,
    c.run.rngState,
    c.run.recentQuestionIds,
    firstZako,
    c.ctx,
  )
}

/** ステージクリアの後、次のステージの頭へ。直近の問題は引き継ぐ（同じ問題が続かないように） */
function nextStage(c: BattleCtx, firstZako: string | undefined): Outcome | null {
  const index = stageNumber(c.run)
  if (index === null) return null
  return beginStage(
    c.save,
    c.area,
    index + 1,
    c.run.rngState,
    c.run.recentQuestionIds,
    firstZako,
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
  const index = stageNumber(run)
  const isTutorial =
    !isBoss &&
    index !== null &&
    run.defeatedCount === 0 &&
    tutorialZakoId(save, area, index) === monsterId
  const difficulty = save.profile.difficulty
  const battle: BattleState = {
    monsterId,
    isBoss,
    isTutorial,
    // 知恵比べは HP の代わりに「あと ○問」（M19 の D9）
    enemyHp: isTutorial
      ? ctx.balance.tutorial.correctToWin
      : enemyStats(monster, difficulty, ctx.balance).hp,
    damageDealt: 0,
    weaknessHit: false,
    difficulty,
    phase: 'selectGenre',
    genreOptions: [],
    questionCount: 0,
    current: null,
    prepared: null,
    cover: null,
    tailwind: null,
    iceHeart: null,
    shadowHide: null,
    skillUsers: [],
    shield: false,
    rerolled: false,
    enemyTurns: 0,
    charging: false,
    shardsGained: 0,
  }
  const [genreOptions, rng] = makeGenreOptions(
    run.rngState,
    difficulty,
    tutorialStarsOf(battle, monster),
    { seenIds: save.questions.seenIds, recentIds: run.recentQuestionIds },
    ctx,
  )
  // 修行の子は、ほかのエリアで会った同じ姿の判明を引き継ぐ（M21 の D1）。記録がもうある子にも書く
  const known = inheritedKnowledge(save, area, monsterId, ctx)
  return {
    save: {
      ...save,
      bestiary: {
        ...save.bestiary,
        [monsterId]: known ?? { status: 'met', defeated: 0, favoriteKnown: false },
      },
      run: {
        ...run,
        rngState: rng,
        battle: dealPanels(save, run, { ...battle, genreOptions }, rng, ctx),
      },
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
    save: {
      ...c.save,
      run: { ...c.run, rngState: rng, battle: { ...ordinaryPanels(c.battle), genreOptions } },
    },
    events: [{ type: 'genreOptionsRefreshed' }],
  }
}

function chooseGenre(c: BattleCtx, genre: GenreId): Outcome | null {
  const option = visiblePanels(c.battle).find((o) => o.genre === genre)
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
    c.battle.difficulty,
    c.save.questions.stats,
  )
  if (picked === null) return refreshOptions(c)
  return showQuestion(c, picked.question, drawnStars, picked.seenIds, r1, false)
}

function showQuestion(
  c: BattleCtx,
  question: CurrentQuestion['question'],
  drawnStars: CurrentQuestion['drawnStars'],
  seenIds: readonly string[],
  rng: RngState,
  bonus: boolean,
): Outcome {
  const { genre } = question
  const [choiceOrder, r2] = shuffleChoices(rng, question)
  const recorded = recordShown(
    { ...c.save.questions, seenIds: [...seenIds] },
    c.run.recentQuestionIds,
    question,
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
          ...ordinaryPanels(c.battle),
          phase: 'question',
          questionCount: c.battle.questionCount + 1,
          current: {
            question,
            ...(bonus ? { shuffleBonus: true as const } : {}),
            drawnStars,
            choiceOrder,
            removed: [],
            answered: null,
          },
        },
      },
    },
    events: [{ type: 'questionShown', genre, drawnStars, stars: question.stars }],
  }
}

/** いそ の スキルの残りを by だけ戻す（0 になったものは消す。M19 の D6） */
/** 正解で、気絶していない子のスキルを進める（その子の得意のジャンルなら2つ。M19 の D7） */
function tickMembers(
  save: Save,
  members: readonly Member[],
  genre: GenreId,
  ctx: GameContext,
): Member[] {
  const battle = save.run?.battle
  const wind = battle?.tailwind && !usedSupport(battle, 'ally', ctx)
  return members.map((m) => {
    if (isFainted(m) || m.cooldown === 0 || pausesOnBoost(save, m.id, ctx)) return m
    const monster = ctx.index.monsterById.get(m.id)
    const extra = wind && canAdvance(monster?.skill) ? 1 : 0
    return {
      ...m,
      cooldown: Math.max(0, m.cooldown - (monster?.favorite === genre ? 2 : 1) - extra),
    }
  })
}

/** 使えるのに使わなかった ジャンル選択を数える（シミュレーションの late が読む。画面の合図はなくした） */
function nextReadyIdle(c: BattleCtx): number {
  const ready = c.run.members.some((m) => {
    if (isFainted(m) || m.cooldown > 0) return false
    const skill = c.ctx.index.monsterById.get(m.id)?.skill
    return skill !== undefined && !isPassiveSkill(skill)
  })
  return ready && c.battle.skillUsers.length === 0 ? c.run.readyIdle + 1 : 0
}

function answer(c: BattleCtx, choice: string): Outcome | null {
  const current = c.battle.current
  if (current === null || current.answered !== null) return null
  if (!current.choiceOrder.includes(choice) || current.removed.includes(choice)) return null
  const { question } = current
  const correct = choice === question.correct
  // 正誤や知恵比べの分岐に入る前に、実際に答えた問題だけを一度記録する。
  const questions =
    question.genre === 'sansu'
      ? recordSansuAnswer(c.save.questions, question, correct, c.ctx)
      : correct
        ? recordCorrect(c.save.questions, question)
        : c.save.questions
  return finishAnswer({ ...c, save: { ...c.save, questions } }, current, choice, correct)
}

function finishAnswer(
  c: BattleCtx,
  current: CurrentQuestion,
  choice: string,
  correct: boolean,
): Outcome {
  const { question } = current
  const weakness = question.genre === c.monster.weakness
  const base: RunState = {
    ...c.run,
    questionsAnswered: c.run.questionsAnswered + 1,
    spellCooldowns: tickSpellCooldowns(c.run.spellCooldowns, 1, c.ctx.balance),
    readyIdle: c.battle.isTutorial ? c.run.readyIdle : nextReadyIdle(c),
    // ミッションの判定用の記録（M13 の 7.2）
    stageAnswers: [
      ...c.run.stageAnswers,
      { genre: question.genre, stars: question.stars, correct, weakness },
    ],
  }
  const { shuffleBonus, ...ordinary } = current
  const answeredCurrent: CurrentQuestion = { ...ordinary, answered: choice }
  if (c.battle.isTutorial) {
    return answerTutorial(c, base, answeredCurrent, choice, correct, weakness)
  }

  const entry = c.save.bestiary[c.monster.id] ?? {
    status: 'met',
    defeated: 0,
    favoriteKnown: false,
  }

  if (correct) {
    const comboAfter = c.run.combo + 1
    const resisted = question.genre === c.monster.favorite
    const prepared = c.battle.prepared
    // 仲間は1匹ずつ攻撃する（M19 の N17）
    const calculate = attackForTurn(c.save, c.ctx)
    const normalAttack = calculate({
      genre: question.genre,
      stars: question.stars,
      weakness,
      resisted,
    })
    const { balance } = c.ctx
    const baseAttack = shuffleBonus ? boostShuffle(normalAttack, balance) : normalAttack
    const attack =
      breakCharge(c.run, balance) === breakLimit(c.run, balance)
        ? boostAttack(baseAttack, balance.bossBreak.multiplier, true)
        : baseAttack
    const damage = attack.total
    const favorite = attack.hits.some((h) => h.favorite)
    const enemyHp = Math.max(0, c.battle.enemyHp - damage)
    // ため は正解で1つ使う（2問とも効くものは残る。敵を倒したら消える）。
    // おおにぎわい は正解のたびに上乗せが1つ育つ（cap まで。M25 の D2）
    const preparedAfter =
      prepared === null || prepared.left <= 1 || enemyHp === 0
        ? null
        : {
            ...prepared,
            left: prepared.left - 1,
            power:
              prepared.kind === 'oonigiwai'
                ? grownOonigiwai(prepared.power, c.ctx.balance.party.skills.oonigiwai.cap)
                : prepared.power,
          }
    const revealWeakness = weakness && entry.status !== 'weaknessKnown'
    const revealFavorite = resisted && !entry.favoriteKnown
    const events: GameEvent[] = [
      { type: 'answered', correct, choice, correctChoice: question.correct, comboAfter },
      {
        type: 'playerAttack',
        damage,
        kind: attackKindOf(prepared),
        by: prepared?.by ?? null,
        weakness,
        favorite,
        resisted,
        hits: [...attack.hits],
        enemyHpAfter: enemyHp,
        finishing: enemyHp === 0,
      },
    ]
    if (revealWeakness) events.push({ type: 'weaknessRevealed', by: 'answer' })
    if (revealFavorite) events.push({ type: 'favoriteRevealed', by: 'answer' })
    const ticked: RunState = {
      ...base,
      members: tickMembers(c.save, c.run.members, question.genre, c.ctx),
    }
    // 交代制：とどめを刺さなければ、相手の番が来る（M7 の D15）
    const turn = enemyHp === 0 ? null : enemyTurn(c, ticked)
    if (turn !== null) events.push(...turn.events)
    const afterTurn = turn?.run ?? ticked
    const perCorrect = c.ctx.balance.whistle.shardsPerCorrect
    return {
      save: {
        ...addShards(c.save, perCorrect),
        bestiary:
          revealWeakness || revealFavorite
            ? {
                ...c.save.bestiary,
                [c.monster.id]: {
                  ...entry,
                  status: revealWeakness ? 'weaknessKnown' : entry.status,
                  favoriteKnown: entry.favoriteKnown || revealFavorite,
                },
              }
            : c.save.bestiary,
        tutorial: turn?.tutorial ?? c.save.tutorial,
        run: {
          ...afterTurn,
          stageShards: afterTurn.stageShards + perCorrect,
          damageTaken: afterTurn.damageTaken + (turn?.taken ?? 0),
          combo: comboAfter,
          bestComboInRun: Math.max(base.bestComboInRun, comboAfter),
          battle: {
            ...c.battle,
            cover: enemyHp === 0 ? null : c.battle.cover,
            ...turn?.battle,
            ...remainingEffects(c.battle, afterTurn.members, enemyHp === 0 ? 'win' : 'correct'),
            phase: 'result',
            current: answeredCurrent,
            enemyHp,
            // 攻撃イベントには全員の合計、累積には実際に削ったHPだけを残す
            damageDealt: c.battle.damageDealt + Math.min(damage, c.battle.enemyHp),
            weaknessHit: c.battle.weaknessHit || weakness,
            prepared: preparedAfter,
            shardsGained: c.battle.shardsGained + perCorrect,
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
  // ため は外すと消える（なんどでも は、正解するまで残る）
  const prepared = c.battle.prepared
  const keep = !!c.battle.iceHeart || prepared?.keepOnMiss === true
  if (prepared !== null && !keep) events.push({ type: 'preparedLost', prepared: prepared.kind })
  const turn = enemyTurn(c, base, true)
  events.push(...turn.events)
  return {
    save: {
      ...c.save,
      tutorial: turn.tutorial,
      run: {
        ...turn.run,
        combo: 0,
        damageTaken: turn.run.damageTaken + turn.taken,
        battle: {
          ...c.battle,
          ...turn.battle,
          ...remainingEffects(c.battle, turn.run.members, 'miss'),
          phase: 'result',
          current: answeredCurrent,
          prepared: keep ? prepared : null,
        },
      },
    },
    events,
  }
}

/**
 * 知恵比べの答え（M19 の D9）。正解で「あと ○問」が1つ減る（弱点でも1つ。弱点は図鑑に記録する）。
 * 敵の番はなく、負けもない
 */
function answerTutorial(
  c: BattleCtx,
  base: RunState,
  answeredCurrent: CurrentQuestion,
  choice: string,
  correct: boolean,
  weakness: boolean,
): Outcome {
  const question = answeredCurrent.question
  if (!correct) {
    const events: GameEvent[] = [
      { type: 'answered', correct, choice, correctChoice: question.correct, comboAfter: 0 },
    ]
    if (c.run.combo > 0) events.push({ type: 'comboReset', previous: c.run.combo })
    return {
      save: {
        ...c.save,
        run: {
          ...base,
          combo: 0,
          battle: { ...c.battle, phase: 'result', current: answeredCurrent },
        },
      },
      events,
    }
  }
  const comboAfter = c.run.combo + 1
  const left = Math.max(0, c.battle.enemyHp - 1)
  const entry = c.save.bestiary[c.monster.id] ?? {
    status: 'met',
    defeated: 0,
    favoriteKnown: false,
  }
  const reveal = weakness && entry.status !== 'weaknessKnown'
  const events: GameEvent[] = [
    { type: 'answered', correct, choice, correctChoice: question.correct, comboAfter },
    { type: 'tutorialPoint', left },
  ]
  if (reveal) events.push({ type: 'weaknessRevealed', by: 'answer' })
  const perCorrect = c.ctx.balance.whistle.shardsPerCorrect
  return {
    save: {
      ...addShards(c.save, perCorrect),
      bestiary: reveal
        ? { ...c.save.bestiary, [c.monster.id]: { ...entry, status: 'weaknessKnown' } }
        : c.save.bestiary,
      run: {
        ...base,
        stageShards: base.stageShards + perCorrect,
        combo: comboAfter,
        bestComboInRun: Math.max(base.bestComboInRun, comboAfter),
        battle: {
          ...c.battle,
          phase: 'result',
          current: answeredCurrent,
          enemyHp: left,
          weaknessHit: c.battle.weaknessHit || weakness,
          shardsGained: c.battle.shardsGained + perCorrect,
        },
      },
    },
    events,
  }
}

/**
 * 相手の番（交代制。M7 の D15・M19 の D5）：相手の攻撃と、いやしの説明のきっかけ。
 * 攻撃は、かばう が立っていれば その子に、なければ 気絶していない子の1匹に当てる（だれかは aimIndex。M28 の D4）。
 * 全体攻撃の強敵（monster.sweep）は、気絶していない全員に当てる（たては全員を守る）。かばう が立っていれば、
 * その子が全員の分をまとめて受ける（攻撃力 × 気絶していない数。いその決定 2026-12-11「それも含めて戦略」）。
 * ためる攻撃のボス（M15 の D2）は、every 回ごとに1回 ためて（その番は攻撃しない）、次の番に 攻撃力 × multiplier。
 * まもりのたて が立っていれば、次の攻撃を1回 0 にして消える（かばう は減らさない）。
 * taken は「受けた攻撃の量」（たてで防いだ分も数える。ノーダメージの記録を スキルで買えないように）
 */
function enemyTurn(
  c: BattleCtx,
  run: RunState,
  miss = false,
): {
  run: RunState
  taken: number
  events: GameEvent[]
  tutorial: Save['tutorial']
  battle: Pick<BattleState, 'enemyTurns' | 'charging' | 'shield' | 'cover'>
} {
  if (skippedBy(c.battle, miss)) {
    const { enemyTurns, charging, shield, cover } = c.battle
    return {
      run,
      taken: 0,
      events: [],
      tutorial: c.save.tutorial,
      battle: { enemyTurns, charging, shield, cover },
    }
  }
  const enemyTurns = c.battle.enemyTurns + 1
  const { multiplier } = c.ctx.balance.bossCharge
  const chargeNow = isChargeTurn(c.monster, enemyTurns, c.battle.charging, c.ctx.balance)
  const unchanged = {
    run,
    taken: 0,
    tutorial: c.save.tutorial,
    battle: { enemyTurns, charging: chargeNow, shield: c.battle.shield, cover: c.battle.cover },
  }
  if (chargeNow) return { ...unchanged, events: [{ type: 'enemyCharge' }] }
  const active = activeMembers(run.members)
  if (active.length === 0) return { ...unchanged, events: [] }

  const charged = c.battle.charging
  const attack = enemyStats(c.monster, c.battle.difficulty, c.ctx.balance).attack
  const raw = attack * (charged ? multiplier : 1)
  const shielded = c.battle.shield
  // 全体攻撃は ときどき（every 回ごと。いその決定 2026-12-11）
  const sweep = isSweepTurn(c.monster, enemyTurns, charged, c.ctx.balance)
  const guard = guardState(c.save, c.battle, sweep, c.ctx, miss)
  const cover = guard.skipCover ? null : c.battle.cover
  let rng = run.rngState
  let targets: Member[]
  let coverAfter: BattleState['cover'] = guard.skipCover ? c.battle.cover : null
  let covered = false
  // 全体攻撃を かばう で受けると、全員の分をまとめて受ける
  let times = 1
  const coverer = cover === null ? undefined : active.find((m) => m.id === cover.by)
  if (cover !== null && coverer !== undefined) {
    targets = [coverer]
    if (sweep) times = active.length
    // たてで防いだ番は、かばう を減らさない
    covered = !shielded
    coverAfter = cover
  } else if (sweep || guard.guardCircle) {
    targets = active
  } else {
    // ねらう仲間は戦闘の状態から決める（みとおし で先に見せた とおりに。M28 の D4。enemyIntent.ts）
    targets = [
      at(
        active,
        aimIndex(
          run,
          c.battle,
          active.map((m) => m.id),
          c.monster,
          c.ctx.balance,
        ),
      ),
    ]
  }
  // 全体攻撃でも1回だけ消費する。盾で防いだ番と、受け流しの待機中は残す。
  if (coverAfter && (covered || ((guard.guardCircle || guard.waveWall) && !shielded))) {
    coverAfter = coverAfter.left > 1 ? { ...coverAfter, left: coverAfter.left - 1 } : null
  }
  // 全体攻撃は1匹ぶんを強める（予告があるので。いその決定 2026-12-11）
  const base = sweep ? sweepBase(raw, c.ctx.balance) : raw
  // ゆれ：1匹ぶんずつ引く（全体攻撃は それぞれ別。かばう で まとめて受けたら、受けた分の数だけ引いて足す）
  const { low, high } = damageRange(base, c.ctx.balance)
  const rolled: number[] = []
  for (const _target of targets) {
    // 守りの輪は単体攻撃を一度だけ引き、同じ量を分けて受ける。
    if (guard.guardCircle && !sweep && rolled.length > 0) {
      rolled.push(at(rolled, 0))
      continue
    }
    let sum = 0
    for (let k = 0; k < times; k++) {
      const [v, next] = nextInt(rng, low, high)
      rng = next
      sum += guard.reduce(v)
    }
    rolled.push(sum)
  }
  // ふんばり（M24 の D2）：このターンに使っていれば、仲間は HP 0 にならず 1（段5は2）で残る（全体攻撃・ためた攻撃も）。
  // hits を作った直後、fatal などの判定の前にかける。damage は攻撃の量のまま（受けた量の記録を スキルで買えないように）
  const enduring = c.battle.skillUsers.find(
    (id) => c.ctx.index.monsterById.get(id)?.skill === 'endure',
  )
  const info = enduring ? companionInfo(c.save, enduring, c.ctx) : null
  const floor = info ? (tierValue(c.ctx.balance.party.skills.endure, info.tier).floor ?? 1) : 0
  const hits = targets.map((t, i) => {
    const damage = shielded ? 0 : at(rolled, i)
    const hpAfter =
      guard.fort && damage >= t.hp
        ? ceilByRate(
            companionInfo(c.save, t.id, c.ctx)?.maxHp ?? t.hp,
            c.ctx.balance.allyRules.fortRate,
          )
        : Math.max(Math.min(floor, t.hp), t.hp - damage)
    return { targetId: t.id, damage, hpAfter, fainted: hpAfter === 0 }
  })
  const damage = Math.max(0, ...hits.map((h) => h.damage))
  const members = run.members.map((m) => {
    const hit = hits.find((h) => h.targetId === m.id)
    return hit === undefined ? m : { ...m, hp: hit.hpAfter }
  })
  const events: GameEvent[] = [
    {
      type: 'enemyAttack',
      hits,
      sweep,
      covered,
      damage,
      fatal: allFainted(members),
      charged,
      shielded,
      blocked: shielded ? rolled.reduce((sum, v) => sum + v, 0) : 0,
    },
  ]
  // 次の番が全体攻撃なら予告する（かばう・たて を使う間をつくる）
  if (!allFainted(members) && sweepComing(c.monster, enemyTurns, false, c.ctx.balance)) {
    events.push({ type: 'sweepWarning' })
  }
  // 発動した子が気絶したら防御を解除し、ほかの子の技を使えるようにする。
  if (
    (modernSkills(c.save) || guard.waveWall) &&
    hits.some((h) => h.fainted && h.targetId === coverAfter?.by)
  )
    coverAfter = null
  const afterRun: RunState = { ...run, members, rngState: rng }
  const showHealIntro = hits.some((h) =>
    shouldShowHealIntro(c, afterRun, h.targetId, h.hpAfter, attack),
  )
  if (showHealIntro) events.push({ type: 'tip', tip: 'healIntro' })
  return {
    run: afterRun,
    taken: targets.reduce((sum, t, i) => sum + Math.min(t.hp, at(rolled, i)), 0),
    events,
    tutorial: showHealIntro
      ? { ...c.save.tutorial, seenTips: [...c.save.tutorial.seenTips, 'healIntro'] }
      : c.save.tutorial,
    battle: { enemyTurns, charging: false, shield: false, cover: coverAfter },
  }
}

/**
 * いやしの説明のきっかけを出すか（D19・M19 の D12）。いやしが回復量どおりに効く HP まで、誰かが初めて減ったときに1回だけ
 * （満タン近くで使って むだにする使い方を教えないため）。危険時の案内（4.13）が出る場面では、
 * そちらがいやしを勧めるので出さない。出したら seenTips に記録する
 */
function shouldShowHealIntro(
  c: BattleCtx,
  run: RunState,
  targetId: string,
  hpAfter: number,
  attack: number,
): boolean {
  const { balance } = c.ctx
  if (c.save.tutorial.seenTips.includes('healIntro')) return false
  if (hpAfter === 0) return false
  if (!learnedSpellsOf(c.save, balance).includes('iyashi')) return false
  if ((run.spellCooldowns.iyashi ?? 0) > 0) return false
  const info = companionInfo(c.save, targetId, c.ctx)
  if (info === null) return false
  const danger = attack * balance.danger.hpAtOrBelowEnemyAttackTimes
  return hpAfter > danger && hpAfter <= info.maxHp - healAmount(info.maxHp, balance)
}

/**
 * 経験値を足す（M19 の D4）。つれている子（気絶している子も）は全部、つれていない仲間は notTakenExpRate（切り捨て）。
 * けいけんアップ の子をつれていれば、先に倍にする。heal なら、レベルアップで増えた最大HP の分だけ回復する
 * （気絶している子は 0 のまま）。進化したら、スキルの残りを短い方に切り詰める
 */
function gainExp(
  save: Save,
  run: RunState,
  amount: number,
  reason: 'victory' | 'bossDefeat',
  heal: boolean,
  ctx: GameContext,
): { save: Save; run: RunState; events: GameEvent[] } {
  const rewards = victoryRewards(save, run.members, amount, ctx)
  const full = rewards.full
  // 経験値が0なら expGained を出さない（画面に「0 けいけんち」と出さないため）
  if (full === 0) return { save, run, events: [] }
  const events: GameEvent[] = [{ type: 'expGained', amount: full, reason }]
  const companions = save.progress.companions.map((c) => ({
    ...c,
    exp: c.exp + rewards.forId(c.id),
  }))
  const after: Save = { ...save, progress: { ...save.progress, companions } }
  let members = run.members
  for (const companion of save.progress.companions) {
    const beforeInfo = companionInfo(save, companion.id, ctx)
    const afterInfo = companionInfo(after, companion.id, ctx)
    if (beforeInfo === null || afterInfo === null || afterInfo.level <= beforeInfo.level) continue
    const gain = afterInfo.maxHp - beforeInfo.maxHp
    events.push({
      type: 'levelUp',
      companionId: companion.id,
      from: beforeInfo.level,
      to: afterInfo.level,
      maxHpGain: gain,
      evolved: afterInfo.evolved && !beforeInfo.evolved,
    })
    members = members.map((m) =>
      m.id !== companion.id
        ? m
        : {
            ...m,
            hp: heal && m.hp > 0 ? m.hp + gain : m.hp,
            cooldown: Math.min(m.cooldown, afterInfo.cooldown),
          },
    )
  }
  return { save: after, run: { ...run, members }, events }
}

/** 結果表示の次へ：決着がついていれば反映し、ついていなければ次のターン */
function resolveResult(c: BattleCtx): Outcome | null {
  if (c.battle.enemyHp === 0) return win(c)
  if (allFainted(c.run.members)) return lose(c)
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
        // よびなおし は1ターンに1回、仲間のスキルは1匹1ターン1回（新しいターンで、また使える）
        battle: dealPanels(
          c.save,
          c.run,
          {
            ...c.battle,
            phase: 'selectGenre',
            genreOptions,
            current: null,
            rerolled: false,
            skillUsers: [],
          },
          rng,
          c.ctx,
        ),
      },
    },
    events: [],
  }
}

/**
 * 知恵比べに勝った（M19 の D9）。はじめてなら キノコン が仲間に（companionJoined）。
 * 顔ぶれが空なら キノコン を足し、このステージの残りの並びから知恵比べのザコを外す（同じステージの別のザコで埋める）
 */
function joinTutorialMonster(c: BattleCtx): { save: Save; run: RunState; events: GameEvent[] } {
  const id = c.monster.id
  const events: GameEvent[] = []
  let save = c.save
  let run = c.run
  if (!save.progress.companions.some((x) => x.id === id)) {
    save = {
      ...save,
      progress: {
        ...save.progress,
        companions: [...save.progress.companions, { id, exp: 0, visits: 1 }],
      },
    }
    // 途中で加わった子も、最初の経験値から面全体の成長を振り返れるようにする。
    run = { ...run, startExp: [...run.startExp, { id, exp: 0 }] }
    events.push({ type: 'companionJoined', companionId: id })
  }
  if (run.members.length === 0) {
    if (save.progress.party.length === 0) {
      save = { ...save, progress: { ...save.progress, party: [id] } }
    }
    run = { ...run, members: freshMembers(save, [id], c.ctx) }
  }
  const stage = stageOfRun(c.area, run)
  const others = (stage?.monsterIds ?? []).filter((m) => m !== id && c.ctx.index.monsterById.has(m))
  let rng = run.rngState
  const zakoIds = run.zakoIds.map((z, i) => {
    if (i <= run.defeatedCount || z !== id || others.length === 0) return z
    const [index, next] = nextInt(rng, 0, others.length - 1)
    rng = next
    return at(others, index)
  })
  return { save, run: { ...run, zakoIds, rngState: rng }, events }
}

/** 勝利の反映（経験値はここで1回だけ付く。D4） */
function win(c: BattleCtx): Outcome {
  const joined = c.battle.isTutorial
    ? joinTutorialMonster(c)
    : { save: c.save, run: c.run, events: [] }
  const entry = joined.save.bestiary[c.monster.id] ?? {
    status: 'met',
    defeated: 0,
    favoriteKnown: false,
  }
  const withBestiary: Save = {
    ...joined.save,
    bestiary: {
      ...joined.save.bestiary,
      [c.monster.id]: { ...entry, defeated: entry.defeated + 1 },
    },
  }
  const amount = defeatExp(c.monster, c.area, c.ctx.balance)
  const rare = isRareMonster(c.area, c.monster.id)
  const rareShards = rare ? c.ctx.balance.whistle.shardsRareWin : 0
  const raw = gainExp(
    addShards(withBestiary, rareShards),
    joined.run,
    amount,
    'victory',
    true,
    c.ctx,
  )
  const events: GameEvent[] = [
    { type: 'enemyDefeated', monsterId: c.monster.id },
    ...joined.events,
    ...raw.events,
  ]
  if (rareShards > 0) events.push({ type: 'shardsGained', amount: rareShards, reason: 'rare' })
  const gained = { ...raw, run: { ...raw.run, stageShards: raw.run.stageShards + rareShards } }
  const battle: BattleState = { ...c.battle, phase: 'won' }

  const areaId = c.area.id
  const areaRecord: AreaRecord = gained.save.records[areaId] ?? {
    clears: 0,
    stages: {},
    boss: null,
  }
  const partyHp = partyHpTotals(gained.save, gained.run.members, c.ctx)

  if (!c.battle.isBoss) {
    const defeatedCount = gained.run.defeatedCount + 1
    const base: Save = {
      ...gained.save,
      tutorial: c.battle.isTutorial
        ? { ...gained.save.tutorial, firstBattleDone: true }
        : gained.save.tutorial,
      run: { ...gained.run, defeatedCount, battle },
    }
    const stageIndex = stageNumber(gained.run)
    const done = defeatedCount >= gained.run.zakoIds.length
    // 修行：記録・王冠・たどり着いたステージ・金の はね・かけらあつめ は付かない（M21 の D2）
    if (stageIndex === null) {
      if (done) events.push({ type: 'trainingCleared', areaId })
      return { save: base, events }
    }
    if (runHasBoss(c.area, gained.run) || !done) return { save: base, events }
    // ステージクリア（M13 の D3）：たどり着いたステージを進め、ステージの記録を更新する
    const key = String(stageIndex)
    const previous = areaRecord.stages[key]
    const { record, newRecords, newMissions } = updateRecord(
      previous ?? null,
      gained.run,
      stageAt(c.area, stageIndex)?.missions ?? [],
      partyHp,
    )
    const reached = base.progress.reachedStage[areaId] ?? 0
    const bonus = clearShards(c, gained.save, gained.run, newMissions.length)
    events.push(...bonus.events)
    const feathers = c.ctx.balance.training.feathersPerClear
    if (feathers > 0) events.push({ type: 'featherGained', amount: feathers })
    events.push({
      type: 'stageCleared',
      areaId,
      stageIndex,
      // 初めてのクリア：まだ たどり着いていないステージで、エリアもクリアしていない
      firstClear: stageIndex >= reached && !base.progress.clearedAreaIds.includes(areaId),
      newRecords,
      newMissions,
    })
    return {
      save: {
        ...base,
        progress: {
          ...base.progress,
          shards: base.progress.shards + bonus.amount,
          feathers: base.progress.feathers + feathers,
          reachedStage: {
            ...base.progress.reachedStage,
            [areaId]: Math.max(reached, stageIndex + 1),
          },
        },
        records: {
          ...base.records,
          [areaId]: { ...areaRecord, stages: { ...areaRecord.stages, [key]: record } },
        },
        run: {
          ...gained.run,
          defeatedCount,
          battle,
          stageShards: gained.run.stageShards + bonus.amount,
        },
      },
      events,
    }
  }

  // ボス：エリアクリア（ボスのステージの記録、クリア回数、クリア済み、連続敗北数を0に）
  const { record, newRecords, newMissions } = updateRecord(
    areaRecord.boss,
    gained.run,
    stageOfRun(c.area, gained.run)?.missions ?? [],
    partyHp,
  )
  const otherStreaks = Object.fromEntries(
    Object.entries(gained.save.progress.lossStreaks).filter(([id]) => id !== areaId),
  )
  const cleared = gained.save.progress.clearedAreaIds
  // はじめてのクリアは「今回 clearedAreaIds に新しく入ったか」（記録はステージ1のクリアでできるため）
  const firstClear = !cleared.includes(areaId)
  const bonus = clearShards(c, gained.save, gained.run, newMissions.length)
  events.push(...bonus.events)
  const feathers = c.ctx.balance.training.feathersPerClear
  if (feathers > 0) events.push({ type: 'featherGained', amount: feathers })
  events.push({ type: 'areaCleared', areaId, firstClear, newRecords, newMissions })
  // ぬしに勝つごとに、いそ が スキルを1つ覚える（M19 の N7）
  if (firstClear) {
    for (const spell of spellsLearnedBetween(cleared.length, cleared.length + 1, c.ctx.balance)) {
      events.push({ type: 'spellLearned', spell })
    }
  }
  return {
    save: {
      ...gained.save,
      progress: {
        ...gained.save.progress,
        clearedAreaIds: firstClear ? [...cleared, areaId] : cleared,
        lossStreaks: otherStreaks,
        shards: gained.save.progress.shards + bonus.amount,
        feathers: gained.save.progress.feathers + feathers,
      },
      records: {
        ...gained.save.records,
        [areaId]: { ...areaRecord, clears: areaRecord.clears + 1, boss: record },
      },
      run: { ...gained.run, battle, stageShards: gained.run.stageShards + bonus.amount },
    },
    events,
  }
}

/**
 * ステージ（ボスのステージを含む）をクリアしたときの かけら（M20 の D2・D5）：
 * はじめて取った王冠1つにつき shardsFirstMission、つれている かけらあつめ の子1匹ずつの量（気絶していても効く）
 */
function clearShards(
  c: BattleCtx,
  save: Save,
  run: RunState,
  newMissionCount: number,
): { amount: number; events: GameEvent[] } {
  const events: GameEvent[] = []
  const mission = newMissionCount * c.ctx.balance.whistle.shardsFirstMission
  if (mission > 0) events.push({ type: 'shardsGained', amount: mission, reason: 'mission' })
  const collector = run.members.reduce(
    (sum, m) => sum + (companionInfo(save, m.id, c.ctx)?.shardsAmount ?? 0),
    0,
  )
  if (collector > 0) events.push({ type: 'shardsGained', amount: collector, reason: 'collector' })
  return { amount: mission + collector, events }
}

/**
 * ステージの記録の更新（4.15。カウンタはステージの頭からの1回の挑戦ごと。M2 の D10・M13 の D2）。
 * ミッションの王冠も、ここで取る。一度 取った王冠は消えない（M13 の 7.2。判定は missions.ts）
 */
function updateRecord(
  previous: StageRecord | null,
  run: RunState,
  missions: readonly Mission[],
  partyHp: { readonly hp: number; readonly maxHp: number },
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
  const crowns = updateMissions(prev.missions, missions, run, partyHp)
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
  // 修行の負けは、エリアの連敗に数えない（M21 の D2）
  const withStreak: Save =
    stageNumber(c.run) === null
      ? c.save
      : {
          ...c.save,
          progress: {
            ...c.save.progress,
            lossStreaks: {
              ...c.save.progress.lossStreaks,
              [areaId]: { area: streak.area + 1, boss: streak.boss + (c.battle.isBoss ? 1 : 0) },
            },
          },
        }
  // v9 の全滅直後に移行したときだけ、旧HP割合で確定済みの量（0も有効）を一度使う。
  const { legacyDefeatExp, ...beforeLoss } = c.battle
  const battle: BattleState = { ...beforeLoss, phase: 'lost' }
  const amount = c.battle.isBoss ? bossLossExp(c.monster, c.battle, c.ctx.balance) : 0
  const gained = gainExp(withStreak, c.run, amount, 'bossDefeat', false, c.ctx)
  return {
    save: { ...gained.save, run: { ...gained.run, battle } },
    events: [{ type: 'playerDefeated' }, ...gained.events],
  }
}

// ── 仲間のスキル と いそ の スキル ──

/** 仲間の スキルを使う（M19 の D7）。使えなければ null */
function applySkill(c: BattleCtx, companionId: string): Outcome | null {
  if (!skillStatus(c.save, companionId, c.ctx).usable) return null
  const info = companionInfo(c.save, companionId, c.ctx)
  if (info === null) return null
  const skills = c.ctx.balance.party.skills
  const skill = info.monster.skill
  let run: RunState = {
    ...c.run,
    skillUses: c.run.skillUses + 1,
    readyIdle: 0,
    members: c.run.members.map((m) =>
      m.id === companionId ? { ...m, cooldown: info.cooldown } : m,
    ),
  }
  let battle: BattleState = { ...c.battle, skillUsers: [...c.battle.skillUsers, companionId] }
  const events: GameEvent[] = [{ type: 'companionSkill', companionId, skill }]
  if (isTimedEffect(skill)) {
    const effect = { by: companionId, left: duration(skill, info.evolved, c.ctx) }
    return { save: { ...c.save, run: { ...run, battle: { ...battle, [skill]: effect } } }, events }
  }
  if (skill === 'guardCircle') {
    const cover = { by: companionId, left: tierValue(skills.guardCircle, info.tier).times }
    return { save: { ...c.save, run: { ...run, battle: { ...battle, cover } } }, events }
  }
  if (info.art) {
    const art = info.art
    const prepared = prepareArt(companionId, art, c.ctx)
    const plan = skillPreview(c.save, companionId, c.ctx)
    if (art.n === 'びっくり箱') {
      // 抽選は発動時だけ。既存の「ため」に結果と回数を残し、早読みはこの場で一度だけ行う。
      const [roll, rngState] = nextInt(run.rngState, 0, 1)
      const kind = roll === 0 ? 'double' : 'starUp'
      battle = {
        ...battle,
        prepared: {
          kind,
          by: companionId,
          power: skills[kind].power,
          left: art.turns,
          keepOnMiss: false,
        },
      }
      run = { ...run, rngState }
    } else if (prepared) battle = { ...battle, prepared }
    if (plan) {
      if (plan.options) {
        battle = allyPanels(c.save, c.run, battle, [...plan.options], c.ctx)
        events.push({ type: 'genreOptionsRefreshed' })
      }
      run = {
        ...run,
        rngState: plan.rngState ?? run.rngState,
        spellCooldowns: plan.spellCooldowns ?? run.spellCooldowns,
        ...(plan.spellCuts ? { spellCuts: plan.spellCuts } : {}),
        members: (plan.members ?? run.members).map((m) =>
          m.id === companionId ? { ...m, cooldown: info.cooldown } : m,
        ),
      }
    } else if (art.n === 'かばう' || art.n === '受け流し' || art.n === '波の壁') {
      battle = { ...battle, cover: { by: companionId, left: art.turns } }
    }
    // 起こす、囲炉裏端は旧版と同じ。踏ん張り・雪の砦・大きな傘は skillUsers で判定。
    if (skill !== 'revive' && skill !== 'hearth')
      return { save: { ...c.save, run: { ...run, battle } }, events }
  }
  switch (skill) {
    case 'double':
    case 'steadyDouble':
      // 2ばい・まけない2ばい（M28 の D2）：段で効く回数が変わる。まけない2ばい は まちがえても消えない
      battle = {
        ...battle,
        prepared: {
          kind: 'double',
          by: companionId,
          power: skills[skill].power,
          left: tierValue(skills[skill], info.tier).uses,
          keepOnMiss: skill === 'steadyDouble',
        },
      }
      break
    case 'persistDouble':
    case 'honki':
      battle = {
        ...battle,
        prepared: {
          kind: 'double',
          by: companionId,
          power: skills[skill].power,
          left: 1,
          keepOnMiss: skill === 'persistDouble',
        },
      }
      break
    case 'starUp':
      battle = {
        ...battle,
        prepared: {
          kind: 'starUp',
          by: companionId,
          power: skills.starUp.power,
          left: tierValue(skills.starUp, info.tier).uses,
          keepOnMiss: false,
        },
      }
      break
    case 'starRead':
      // ほしよみ（テンモン。M27 の D2）：ほしあげ と同じ ため（starUp）で、★＋2 を2回（進化で3回）
      battle = {
        ...battle,
        prepared: {
          kind: 'starUp',
          by: companionId,
          power: skills.starRead.power,
          left: info.evolved ? skills.starRead.evolvedUses : skills.starRead.uses,
          keepOnMiss: false,
        },
      }
      break
    case 'chain':
      // れんけい（M24 の D2）：power は上限（段の cap）。次の正解1回で消える。まちがえたら消える
      battle = {
        ...battle,
        prepared: {
          kind: 'chain',
          by: companionId,
          power: tierValue(skills.chain, info.tier).cap,
          left: 1,
          keepOnMiss: false,
        },
      }
      break
    case 'oonigiwai':
      // おおにぎわい（M25 の D2）：power は今の上乗せ（1 から育つ）。uses 回の正解で終わる。まちがえたら消える
      battle = {
        ...battle,
        prepared: {
          kind: 'oonigiwai',
          by: companionId,
          power: Math.min(skills.oonigiwai.cap, 1),
          left: skills.oonigiwai.uses,
          keepOnMiss: false,
        },
      }
      break
    case 'harvest':
      battle = {
        ...battle,
        prepared: {
          kind: 'plus',
          by: companionId,
          power: skills.harvest.power,
          left: info.evolved ? skills.harvest.evolvedUses : skills.harvest.uses,
          keepOnMiss: skills.harvest.keepOnMiss,
        },
      }
      break
    case 'favoriteCall':
    case 'favoriteStar': {
      const starBoost = skills[skill].starBoost
      const result = applyFavoriteCall(
        run.rngState,
        c.save,
        run,
        battle,
        starBoost,
        skill === 'favoriteStar'
          ? starBoost
          : tierValue(skills.favoriteCall, info.tier).replaceBoost,
        c.ctx,
        skill === 'favoriteStar' ? 1 : tierValue(skills.favoriteCall, info.tier).slots,
      )
      if (result === null) return null
      const [genreOptions, rng] = result
      run = { ...run, rngState: rng }
      battle = allyPanels(c.save, c.run, battle, genreOptions, c.ctx)
      events.push({ type: 'genreOptionsRefreshed' })
      break
    }
    case 'openBook': {
      // ひらくほん（ショカン。M28 の D3）
      const result = applyOpenBook(
        run.rngState,
        c.save,
        run,
        battle,
        skills.openBook.starBoost,
        c.ctx,
      )
      if (result === null) return null
      const [genreOptions, rng] = result
      run = { ...run, rngState: rng }
      battle = allyPanels(c.save, c.run, battle, genreOptions, c.ctx)
      events.push({ type: 'genreOptionsRefreshed' })
      break
    }
    case 'quickRead':
      run = {
        ...run,
        spellCooldowns: tickSpellCooldowns(
          run.spellCooldowns,
          tierValue(skills.quickRead, info.tier).amount,
          c.ctx.balance,
        ),
      }
      break
    case 'resetSpells':
      // なおしや（M26 の D2）：いそ の スキルの残りを全部 0 に（1ステージに1回の こうたい の印は残す）
      run = { ...run, spellCooldowns: tickSpellCooldowns(run.spellCooldowns, null, c.ctx.balance) }
      break
    case 'waveWall': {
      const wall = skills.waveWall
      battle = {
        ...battle,
        cover: { by: companionId, left: info.evolved ? wall.evolvedUses : wall.uses },
      }
      break
    }
    case 'cover':
      battle = {
        ...battle,
        cover: { by: companionId, left: tierValue(skills.cover, info.tier).times },
      }
      break
    case 'resetAllies': {
      const targets = resetTargets(c.run, companionId, c.ctx)
      run = {
        ...run,
        members: run.members.map((m) => (targets.includes(m.id) ? { ...m, cooldown: 0 } : m)),
      }
      break
    }
    case 'cheer': {
      // おうえん（M24 の D2）：ほかの仲間の クールタイムを amount ずつ へらす（戻す技を持つ子・気絶した子には効かない）
      const targets = resetTargets(c.run, companionId, c.ctx)
      const amount = tierValue(skills.cheer, info.tier).amount
      run = {
        ...run,
        members: run.members.map((m) =>
          targets.includes(m.id) ? { ...m, cooldown: Math.max(0, m.cooldown - amount) } : m,
        ),
      }
      break
    }
    case 'endure':
      // ふんばり（M24 の D2）：battle.skillUsers に入ったことが効き目（このターンの敵の番で読む。新しい欄なし）
      break
    case 'hearth': {
      // いろりばた（M24 の D2）：気絶している仲間を全員、最大HP × healRate（切り上げ）で起こす
      const targets = reviveTargets(c.run)
      const rate = skills.hearth.healRate
      run = {
        ...run,
        members: run.members.map((m) => {
          if (!targets.includes(m.id)) return m
          const target = companionInfo(c.save, m.id, c.ctx)
          return target === null ? m : { ...m, hp: Math.max(1, ceilByRate(target.maxHp, rate)) }
        }),
      }
      break
    }
    case 'revive': {
      // おこす（ランク3。M28 の D2）：気絶している子を1匹（最大HP の いちばん高い子）、段の healRate で起こす
      const targetId = reviveTarget(c.save, c.run, c.ctx)
      const target = targetId === null ? null : companionInfo(c.save, targetId, c.ctx)
      if (target === null) return null
      const rate = tierValue(skills.revive, info.tier).healRate
      run = {
        ...run,
        members: run.members.map((m) =>
          m.id === target.id ? { ...m, hp: Math.max(1, ceilByRate(target.maxHp, rate)) } : m,
        ),
      }
      break
    }
    case 'shards':
    case 'expUp':
      return null
  }
  return { save: { ...c.save, run: { ...run, battle } }, events }
}

/** いそ の スキルを使ったら、その クールタイムを待つ（M19 の D6） */
function startCooldown(save: Save, run: RunState, spell: SpellId, ctx: GameContext): RunState {
  return {
    ...run,
    ...(run.spellCuts && limitedSpell(spell)
      ? { spellCuts: { ...run.spellCuts, [spell]: 0 } }
      : {}),
    spellCooldowns: {
      ...run.spellCooldowns,
      [spell]: spellWaitAfterCast(save, spell, ctx.balance),
    },
  }
}

/** いやし（気絶していない子の HP を、それぞれ最大HP の healRate だけ回復。最大HP で止める。気絶した子は起こさない） */
function heal(save: Save, run: RunState, ctx: GameContext): Outcome {
  let healed = 0
  const members = run.members.map((m) => {
    const info = companionInfo(save, m.id, ctx)
    if (isFainted(m) || info === null) return m
    const hp = Math.min(info.maxHp, m.hp + healAmount(info.maxHp, ctx.balance))
    healed += hp - m.hp
    return { ...m, hp }
  })
  return {
    save: { ...save, run: startCooldown(save, { ...run, members }, 'iyashi', ctx) },
    events: [{ type: 'spellCast', spell: 'iyashi', healed }],
  }
}

/** フィールドで使う（いやし だけ。M7 の D4） */
function castInField(save: Save, run: RunState, spell: SpellId, ctx: GameContext): Outcome | null {
  if (spell !== 'iyashi' || !canCast(save, spell, ctx)) return null
  return heal(save, run, ctx)
}

function castSpell(
  c: BattleCtx,
  spell: SpellId,
  swap: {
    readonly out?: string
    readonly in?: string
    readonly index?: number
    readonly genre?: GenreId
  },
): Outcome | null {
  if (!canCast(c.save, spell, c.ctx)) return null
  const run = startCooldown(c.save, c.run, spell, c.ctx)
  switch (spell) {
    case 'iyashi':
      return heal(c.save, c.run, c.ctx)
    case 'miyaburu': {
      // 弱点と、敵の得意が分かる（M19 の K13）
      const entry = c.save.bestiary[c.monster.id] ?? {
        status: 'met',
        defeated: 0,
        favoriteKnown: false,
      }
      const events: GameEvent[] = [{ type: 'spellCast', spell, genre: c.monster.weakness }]
      if (entry.status !== 'weaknessKnown') events.push({ type: 'weaknessRevealed', by: 'spell' })
      if (!entry.favoriteKnown) events.push({ type: 'favoriteRevealed', by: 'spell' })
      return {
        save: {
          ...c.save,
          bestiary: {
            ...c.save.bestiary,
            [c.monster.id]: { ...entry, status: 'weaknessKnown', favoriteKnown: true },
          },
          run,
        },
        events,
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
            ...run,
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
        visiblePanels(c.battle).flatMap((o) => (o.genre ? [o.genre] : [])),
      )
      return {
        save: {
          ...c.save,
          run: {
            ...run,
            rngState: rng,
            battle: { ...ordinaryPanels(c.battle), genreOptions, rerolled: true },
          },
        },
        events: [{ type: 'spellCast', spell }, { type: 'genreOptionsRefreshed' }],
      }
    }
    case 'mamorinotate':
      // 次の敵の攻撃を1回 0 にする（ためる番では消えない。M15 の D2）
      return {
        save: { ...c.save, run: { ...run, battle: { ...c.battle, shield: true } } },
        events: [{ type: 'spellCast', spell }],
      }
    case 'betsunomichi': {
      // 今の問題を、同じジャンル・同じ★の別の問題に替える（M23 の D7）。★の先出しの★（drawnStars）は そのまま
      const current = c.battle.current
      if (current === null) return null
      const alternates = shuffleAlternates(c.save, c.ctx)
      const [index, next] = nextInt(c.run.rngState, 0, Math.max(0, alternates.length - 1))
      const [question, r1] = alternates.length
        ? ([at(alternates, index), next] as const)
        : pickSwapQuestion(
            c.run.rngState,
            current.question,
            c.save.questions.seenIds,
            c.run.recentQuestionIds,
            c.ctx,
            c.save.questions.stats,
          )
      if (question === null) return null
      const [choiceOrder, r2] = shuffleChoices(r1, question)
      const recorded = recordShown(
        c.save.questions,
        c.run.recentQuestionIds,
        question,
        c.ctx.balance.recentQuestionWindow,
      )
      return {
        save: {
          ...c.save,
          questions: recorded.questions,
          run: {
            ...run,
            rngState: r2,
            recentQuestionIds: recorded.recentIds,
            battle: {
              ...c.battle,
              current: {
                drawnStars: current.drawnStars,
                ...(alternates.length ? { shuffleBonus: true as const } : {}),
                question,
                choiceOrder,
                removed: [],
                answered: null,
              },
            },
          },
        },
        // 出した問題の数（questionCount）と questionShown は増やさない（1問ぶんの出題のまま）
        events: [{ type: 'spellCast', spell }],
      }
    }
    case 'attakasupu': {
      // あったか スープ（M24 の D6）：HP の割合が いちばん低い仲間1匹を、最大HP まで回復
      const target = soupTarget(c.save, c.ctx)
      if (target === null) return null
      return {
        save: {
          ...c.save,
          run: {
            ...run,
            members: run.members.map((m) => (m.id === target.id ? { ...m, hp: target.maxHp } : m)),
          },
        },
        events: [{ type: 'spellCast', spell, targetId: target.id, healed: target.healed }],
      }
    }
    case 'saabisu': {
      // サービス もんだい（M25 の D3）：候補の★を それぞれ1つ下げる（下がらない候補は そのまま）
      const result = saabisuOptions(c.save, c.ctx)
      if (result === null) return null
      return {
        save: {
          ...c.save,
          run: { ...run, battle: changedPanels(c.save, c.run, c.battle, result.options, c.ctx) },
        },
        events: [{ type: 'spellCast', spell, lowered: result.lowered }],
      }
    }
    case 'koutai':
      return koutai(c, run, swap.out, swap.in)
    case 'shionoaizu': {
      const members = tidePlan(run, c.ctx)
      if (!members) return null
      const battle = { ...c.battle, skillUsers: [...c.battle.skillUsers, TIDE_USER] }
      return {
        save: { ...c.save, run: { ...run, members, battle } },
        events: [{ type: 'spellCast', spell }],
      }
    }
    case 'wakeai': {
      const transfer = wakeaiTransfer(c.save, c.ctx)
      if (transfer === null) return null
      const { from, to, amount } = transfer
      const members = run.members.map((m) => {
        if (m.id === from) return { ...m, hp: m.hp - amount }
        if (m.id === to) return { ...m, hp: m.hp + amount }
        return m
      })
      return {
        save: { ...c.save, run: { ...run, members } },
        events: [{ type: 'spellCast', spell }],
      }
    }
    case 'erabiboshi': {
      // えらびぼし（M27 の D3 の案 D）：候補 index の枠を genre に替える。★は その枠の★のまま（乱数を引かない）
      const from = visiblePanels(c.battle)[swap.index ?? -1]?.genre
      const genreOptions = erabiboshiOptions(c.save, swap.index, swap.genre, c.ctx)
      if (genreOptions === null || from === undefined || swap.genre === undefined) return null
      return {
        save: {
          ...c.save,
          run: {
            ...run,
            battle: changedPanels(c.save, c.run, c.battle, genreOptions, c.ctx, swap.index),
          },
        },
        events: [
          { type: 'spellCast', spell, from, genre: swap.genre },
          { type: 'genreOptionsRefreshed' },
        ],
      }
    }
    case 'mitooshi': {
      // みとおし（M28 の D4）：敵の次の番を求めて知らせる（状態は変えない。予告と実際は同じ決まり。enemyIntent.ts）
      const intent = enemyIntent(run, c.battle, c.monster, c.ctx.balance, c.save, c.ctx)
      return {
        save: { ...c.save, run: { ...run, battle: c.battle } },
        events: [
          intent.kind === 'attack'
            ? {
                type: 'spellCast',
                spell,
                intent: 'attack',
                targetIds: [...intent.targetIds],
                low: intent.low,
                high: intent.high,
                sweep: intent.sweep,
                charged: intent.charged,
                shielded: intent.shielded,
                covered: intent.covered,
              }
            : {
                type: 'spellCast',
                spell,
                intent: intent.kind,
                targetIds: [],
                low: 0,
                high: 0,
                sweep: false,
                charged: false,
                shielded: false,
                covered: false,
              },
        ],
      }
    }
  }
}

/**
 * こうたい（M26 の D3 の案 A）：顔ぶれの out の子（気絶していてもよい）を、連れていない仲間 in と入れ替える。
 * 来た子は満タン、スキルの クールタイムは ステージの頭と同じ（すぐは使えない）。並びは out の場所のまま。
 * 出ていった子の ため・かばう は消す（保存を読むときの repairSave と同じ結果にする。計画レビュー E1）。
 * progress.party（次の顔ぶれ）は変えない（こうたい は その回だけ。負けたら progress.party に戻す）
 */
function koutai(
  c: BattleCtx,
  run: RunState,
  out: string | undefined,
  incoming: string | undefined,
): Outcome | null {
  if (out === undefined || incoming === undefined) return null
  if (!canSwapMember(c.save, out, incoming, c.ctx)) return null
  const [fresh] = freshMembers(c.save, [incoming], c.ctx)
  if (fresh === undefined) return null
  const prepared = c.battle.prepared?.by === out ? null : c.battle.prepared
  const members = run.members.map((m) => (m.id === out ? fresh : m))
  const cover = c.battle.cover?.by === out ? null : c.battle.cover
  const events: GameEvent[] = [{ type: 'spellCast', spell: 'koutai', out, in: incoming }]
  if (c.battle.prepared !== null && prepared === null) {
    events.push({ type: 'preparedLost', prepared: c.battle.prepared.kind })
  }
  return {
    save: {
      ...c.save,
      run: {
        ...run,
        members,
        battle: { ...c.battle, prepared, cover, ...remainingEffects(c.battle, members, 'swap') },
      },
    },
    events,
  }
}
