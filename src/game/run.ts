// エリアの進行と戦闘の状態遷移（design.md 3.2・4章・8.8、M2 の 2.3・D1〜D10・D16・D18・D19）。
// step は保存データ（SaveV1）を受け取り、新しい保存データを返す純粋関数。入力は書き換えない。
// 無効な行動では、受け取った save をそのまま（同じ参照で）返す。

import type { AreaRecord, BattleState, GameEvent, RunState, SaveV1 } from '../data/saveSchema.ts'
import type { Area, Monster } from '../data/schema.ts'
import { at } from './array.ts'
import type { GameContext } from './context.ts'
import { attackDamage, planAttack } from './damage.ts'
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
import { nextInt, type RngState, seedRng, shuffle } from './random.ts'
import { floorByRate } from './rate.ts'
import { lossStreakOf } from './save.ts'
import { canCast, healAmount, pickRemovedChoices } from './spells.ts'
import type { GenreId, SpellId } from './types.ts'

/** プレイヤーの行動。seq は、画面が見ていた save.eventSeq（D18） */
/** 行動の中身（seq を除いた部分） */
export type ActionBody =
  | { readonly type: 'startArea'; readonly areaId: string; readonly seed: number }
  | { readonly type: 'advance' }
  | { readonly type: 'exit' }
  | { readonly type: 'chooseGenre'; readonly genre: GenreId }
  | { readonly type: 'answer'; readonly choice: string }
  | { readonly type: 'castSpell'; readonly spell: SpellId }
  | { readonly type: 'next' }
  | { readonly type: 'retryBoss' }
  | { readonly type: 'restartArea' }

/** 行動。画面が見ていた eventSeq を seq に入れる（D18） */
export type Action = { readonly seq: number } & ActionBody

/** 行動の結果（events と eventSeq は step がまとめて入れる） */
type Outcome = { readonly save: SaveV1; readonly events: readonly GameEvent[] }

/**
 * 状態遷移。有効な行動なら events を置き換えて eventSeq を +1 した新しい save を、
 * 無効な行動なら受け取った save をそのまま返す。
 */
export function step(save: SaveV1, action: Action, ctx: GameContext): SaveV1 {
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
export function canExit(save: SaveV1): boolean {
  const run = save.run
  if (run === null) return false
  const battle = run.battle
  return !(battle !== null && battle.phase === 'result' && (battle.enemyHp === 0 || run.hp === 0))
}

function apply(save: SaveV1, action: Action, ctx: GameContext): Outcome | null {
  const run = save.run
  if (action.type === 'startArea') {
    return run === null ? startArea(save, action.areaId, action.seed, ctx) : null
  }
  if (run === null) return null
  // 撤退はエリアやモンスターを引く前に判定する（参照切れの run からも出られるように）
  if (action.type === 'exit') {
    return canExit(save) ? { save: { ...save, run: null }, events: [] } : null
  }
  const area = ctx.index.areaById.get(run.areaId)
  if (area === undefined) return null
  const battle = run.battle

  if (battle === null) {
    if (action.type === 'advance') return advance(save, run, area, ctx)
    return null
  }
  const monster = ctx.index.monsterById.get(battle.monsterId)
  if (monster === undefined) return null
  const c: BattleCtx = { save, run, battle, area, monster, ctx }

  switch (battle.phase) {
    case 'selectGenre':
      if (action.type === 'chooseGenre') return chooseGenre(c, action.genre)
      if (action.type === 'castSpell') return castSpell(c, action.spell)
      return null
    case 'question':
      if (action.type === 'answer') return answer(c, action.choice)
      if (action.type === 'castSpell') return castSpell(c, action.spell)
      return null
    case 'result':
      return action.type === 'next' ? resolveResult(c) : null
    case 'won':
      if (action.type !== 'next') return null
      // ザコなら「戦闘の間」、ボスならエリアを終える（クリアの反映は won に入るときに済んでいる）
      return battle.isBoss
        ? { save: { ...save, run: null }, events: [] }
        : { save: { ...save, run: { ...run, battle: null } }, events: [] }
    case 'lost':
      if (action.type === 'retryBoss' && battle.isBoss) return retryBoss(c)
      if (action.type === 'restartArea') return restartArea(c)
      return null
  }
}

type BattleCtx = {
  readonly save: SaveV1
  readonly run: RunState
  readonly battle: BattleState
  readonly area: Area
  readonly monster: Monster
  readonly ctx: GameContext
}

// ── エリアの開始と、挑戦の作り直し ──

function startArea(save: SaveV1, areaId: string, seed: number, ctx: GameContext): Outcome | null {
  const area = ctx.index.areaById.get(areaId)
  if (area === undefined) return null
  if (!unlockedAreaIds(ctx.content.areas, save.progress.clearedAreaIds).includes(areaId)) {
    return null
  }
  if (!Number.isFinite(seed)) return null
  return beginAttempt(save, area, seedRng(seed), [], ctx)
}

/** 入口からの新しい挑戦（HP・MP 全快、コンボ0、ザコの並びを決め、1体目の戦闘を始める） */
function beginAttempt(
  save: SaveV1,
  area: Area,
  rng: RngState,
  recentQuestionIds: readonly string[],
  ctx: GameContext,
): Outcome | null {
  const [zakoIds, r1] = pickZakoIds(rng, save, area, ctx)
  const { maxHp, maxMp } = playerLevel(save.progress.exp, ctx.balance)
  const first = zakoIds[0]
  if (first === undefined) return null
  const run: RunState = {
    areaId: area.id,
    zakoIds,
    defeatedCount: 0,
    hp: maxHp,
    mp: maxMp,
    combo: 0,
    recentQuestionIds: [...recentQuestionIds],
    questionsAnswered: 0,
    damageTaken: 0,
    bestComboInRun: 0,
    battle: null,
    rngState: r1,
  }
  return startBattle(save, run, area, first, false, ctx)
}

/**
 * ザコの並び（D5）。チュートリアル戦がまだなら、1体目はチュートリアルのザコ。
 * 残りは、図鑑で未遭遇のザコを優先して、重複なしで選ぶ（種類が足りなければ重複を許す）。
 */
function pickZakoIds(
  rng: RngState,
  save: SaveV1,
  area: Area,
  ctx: GameContext,
): [string[], RngState] {
  const tutorialId =
    !save.tutorial.firstBattleDone &&
    area.tutorialMonsterId !== undefined &&
    area.monsterIds.includes(area.tutorialMonsterId)
      ? area.tutorialMonsterId
      : null
  const rest = area.monsterIds.filter((id) => id !== tutorialId && ctx.index.monsterById.has(id))
  const [unmet, r1] = shuffle(
    rng,
    rest.filter((id) => save.bestiary[id] === undefined),
  )
  const [met, r2] = shuffle(
    r1,
    rest.filter((id) => save.bestiary[id] !== undefined),
  )
  const needed = area.stageCount - (tutorialId === null ? 0 : 1)
  const [chosen, r3] = shuffle(r2, [...unmet, ...met].slice(0, needed))
  let state = r3
  const all = tutorialId === null ? rest : [tutorialId, ...rest]
  while (chosen.length < needed && all.length > 0) {
    const [index, next] = nextInt(state, 0, all.length - 1)
    state = next
    chosen.push(at(all, index))
  }
  return [tutorialId === null ? chosen : [tutorialId, ...chosen], state]
}

function advance(save: SaveV1, run: RunState, area: Area, ctx: GameContext): Outcome | null {
  if (run.defeatedCount >= area.stageCount) {
    return startBattle(save, run, area, area.bossId, true, ctx)
  }
  const next = run.zakoIds[run.defeatedCount]
  if (next === undefined) return null
  return startBattle(save, run, area, next, false, ctx)
}

function retryBoss(c: BattleCtx): Outcome | null {
  const { maxHp, maxMp } = playerLevel(c.save.progress.exp, c.ctx.balance)
  const run: RunState = { ...c.run, hp: maxHp, mp: maxMp, combo: 0, battle: null }
  return startBattle(c.save, run, c.area, c.area.bossId, true, c.ctx)
}

function restartArea(c: BattleCtx): Outcome | null {
  return beginAttempt(c.save, c.area, c.run.rngState, c.run.recentQuestionIds, c.ctx)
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
  save: SaveV1,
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
    openingSpecialPending: isBoss && run.combo >= ctx.balance.combo.bossOpeningMin,
  }
  const [genreOptions, rng] = makeGenreOptions(
    run.rngState,
    difficulty,
    tutorialStarsOf(battle, monster),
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
        openingSpecial: battle.openingSpecialPending,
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
  const base: RunState = { ...c.run, questionsAnswered: c.run.questionsAnswered + 1 }
  const answeredCurrent = { ...current, answered: choice }

  if (correct) {
    const comboAfter = c.run.combo + 1
    const plan = planAttack(comboAfter, c.battle.openingSpecialPending, c.ctx.balance)
    const weakness = question.genre === c.monster.weakness
    const damage = attackDamage({ stars: question.stars, weakness, kind: plan.kind }, c.ctx.balance)
    const enemyHp = Math.max(0, c.battle.enemyHp - damage)
    const entry = c.save.bestiary[c.monster.id] ?? { status: 'met', defeated: 0 }
    const reveal = weakness && entry.status !== 'weaknessKnown'
    const events: GameEvent[] = [
      { type: 'answered', correct, choice, correctChoice: question.correct, comboAfter },
      {
        type: 'playerAttack',
        damage,
        kind: plan.kind,
        weakness,
        opening: plan.opening,
        enemyHpAfter: enemyHp,
        finishing: enemyHp === 0,
      },
    ]
    if (reveal) events.push({ type: 'weaknessRevealed', by: 'answer' })
    return {
      save: {
        ...c.save,
        questions: recordCorrect(c.save.questions, question),
        bestiary: reveal
          ? { ...c.save.bestiary, [c.monster.id]: { ...entry, status: 'weaknessKnown' } }
          : c.save.bestiary,
        run: {
          ...base,
          combo: comboAfter,
          bestComboInRun: Math.max(base.bestComboInRun, comboAfter),
          battle: {
            ...c.battle,
            phase: 'result',
            current: answeredCurrent,
            enemyHp,
            damageDealt: c.battle.damageDealt + damage,
            weaknessHit: c.battle.weaknessHit || weakness,
            openingSpecialPending: false,
          },
        },
      },
      events,
    }
  }

  const hpAfter = Math.max(0, c.run.hp - c.monster.attack)
  const taken = c.run.hp - hpAfter
  const events: GameEvent[] = [
    { type: 'answered', correct, choice, correctChoice: question.correct, comboAfter: 0 },
    { type: 'enemyAttack', damage: c.monster.attack, hpAfter, fatal: hpAfter === 0 },
  ]
  if (c.run.combo > 0) events.push({ type: 'comboReset', previous: c.run.combo })
  const showHealIntro = shouldShowHealIntro(c, hpAfter)
  if (showHealIntro) events.push({ type: 'tip', tip: 'healIntro' })
  const save: SaveV1 = {
    ...c.save,
    tutorial: showHealIntro
      ? { ...c.save.tutorial, seenTips: [...c.save.tutorial.seenTips, 'healIntro'] }
      : c.save.tutorial,
    run: {
      ...base,
      hp: hpAfter,
      combo: 0,
      damageTaken: base.damageTaken + taken,
      battle: { ...c.battle, phase: 'result', current: answeredCurrent },
    },
  }
  return { save, events }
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
  save: SaveV1,
  run: RunState,
  amount: number,
  reason: 'victory' | 'bossDefeat',
  heal: boolean,
  ctx: GameContext,
): { save: SaveV1; run: RunState; events: GameEvent[] } {
  const before = playerLevel(save.progress.exp, ctx.balance)
  const exp = save.progress.exp + amount
  const after = playerLevel(exp, ctx.balance)
  const events: GameEvent[] = [{ type: 'expGained', amount, reason }]
  const hpGain = after.maxHp - before.maxHp
  const mpGain = after.maxMp - before.maxMp
  if (after.level > before.level) {
    events.push({
      type: 'levelUp',
      from: before.level,
      to: after.level,
      maxHpGain: hpGain,
      maxMpGain: mpGain,
    })
    for (const spell of spellsLearnedBetween(before.level, after.level, ctx.balance)) {
      events.push({ type: 'spellLearned', spell })
    }
  }
  return {
    save: { ...save, progress: { ...save.progress, exp } },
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
    c.ctx,
  )
  return {
    save: {
      ...c.save,
      run: {
        ...c.run,
        rngState: rng,
        battle: { ...c.battle, phase: 'selectGenre', genreOptions, current: null },
      },
    },
    events: [],
  }
}

/** 勝利の反映（経験値はここで1回だけ付く。D4） */
function win(c: BattleCtx): Outcome {
  const entry = c.save.bestiary[c.monster.id] ?? { status: 'met', defeated: 0 }
  const withBestiary: SaveV1 = {
    ...c.save,
    bestiary: { ...c.save.bestiary, [c.monster.id]: { ...entry, defeated: entry.defeated + 1 } },
  }
  const gained = gainExp(withBestiary, c.run, c.monster.exp, 'victory', true, c.ctx)
  const events: GameEvent[] = [{ type: 'enemyDefeated', monsterId: c.monster.id }, ...gained.events]
  const battle: BattleState = { ...c.battle, phase: 'won' }

  if (!c.battle.isBoss) {
    return {
      save: {
        ...gained.save,
        tutorial: c.battle.isTutorial
          ? { ...gained.save.tutorial, firstBattleDone: true }
          : gained.save.tutorial,
        run: { ...gained.run, defeatedCount: gained.run.defeatedCount + 1, battle },
      },
      events,
    }
  }

  // ボス：エリアクリア（記録、クリア済み、連続敗北数を0に）
  const areaId = c.area.id
  const previous = gained.save.records[areaId]
  const { record, newRecords } = updateRecord(previous, gained.run)
  const otherStreaks = Object.fromEntries(
    Object.entries(gained.save.progress.lossStreaks).filter(([id]) => id !== areaId),
  )
  const cleared = gained.save.progress.clearedAreaIds
  events.push({ type: 'areaCleared', areaId, firstClear: previous === undefined, newRecords })
  return {
    save: {
      ...gained.save,
      progress: {
        ...gained.save.progress,
        clearedAreaIds: cleared.includes(areaId) ? cleared : [...cleared, areaId],
        lossStreaks: otherStreaks,
      },
      records: { ...gained.save.records, [areaId]: record },
      run: { ...gained.run, battle },
    },
    events,
  }
}

type RecordField = 'bestCombo' | 'fewestQuestions' | 'noDamageClear'

/** エリア記録の更新（4.15。カウンタは入口からの1回の挑戦ごと。D10） */
function updateRecord(
  previous: AreaRecord | undefined,
  run: RunState,
): { record: AreaRecord; newRecords: RecordField[] } {
  const prev: AreaRecord = previous ?? {
    clears: 0,
    bestCombo: 0,
    fewestQuestions: null,
    noDamageClear: false,
  }
  const newRecords: RecordField[] = []
  if (run.bestComboInRun > prev.bestCombo) newRecords.push('bestCombo')
  if (prev.fewestQuestions === null || run.questionsAnswered < prev.fewestQuestions) {
    newRecords.push('fewestQuestions')
  }
  const noDamage = run.damageTaken === 0
  if (noDamage && !prev.noDamageClear) newRecords.push('noDamageClear')
  return {
    record: {
      clears: prev.clears + 1,
      bestCombo: Math.max(prev.bestCombo, run.bestComboInRun),
      fewestQuestions:
        prev.fewestQuestions === null
          ? run.questionsAnswered
          : Math.min(prev.fewestQuestions, run.questionsAnswered),
      noDamageClear: prev.noDamageClear || noDamage,
    },
    newRecords,
  }
}

/** 敗北の反映（連続敗北数。ボスなら、与えたダメージに応じた経験値。回復はしない） */
function lose(c: BattleCtx): Outcome {
  const areaId = c.area.id
  const streak = lossStreakOf(c.save, areaId)
  const withStreak: SaveV1 = {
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

// ── 呪文 ──

function castSpell(c: BattleCtx, spell: SpellId): Outcome | null {
  if (!canCast(c.save, spell, c.ctx)) return null
  const mp = c.run.mp - c.ctx.balance.spells[spell].mpCost
  switch (spell) {
    case 'iyashi': {
      const { maxHp } = playerLevel(c.save.progress.exp, c.ctx.balance)
      const hp = Math.min(maxHp, c.run.hp + healAmount(maxHp, c.ctx.balance))
      return {
        save: { ...c.save, run: { ...c.run, mp, hp } },
        events: [{ type: 'spellCast', spell, healed: hp - c.run.hp }],
      }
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
    default:
      return null
  }
}
