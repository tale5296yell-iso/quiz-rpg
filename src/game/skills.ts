// 仲間のスキル（M19 の D7、docs/monster-roster.md の 3章・5章）。使えるかの判断と、効き目（状態の変え方）。
// 純粋関数。クールタイムを戻す・使った回数を数えるのは run.ts の step が行う。
// 決まり：1匹1ターン1回（battle.skillUsers）。ため の枠は1つ。知恵比べでは使えない。気絶した子は使えない。

import type { BattleState, GenreOption, RunState, Save } from '../data/saveSchema.ts'
import { guardState } from './allyGuard.ts'
import { supportGroup, supportPlan, usedSupport } from './allySupport.ts'
import type { AllyArt } from './balance.ts'
import { guardConflict, isTimedEffect } from './battleEffects.ts'

export { pausesOnBoost } from './allySupport.ts'

import { at } from './array.ts'
import type { GameContext } from './context.ts'
import { damageRange, enemyStats, isChargeTurn, isSweepTurn, sweepBase } from './enemy.ts'
import {
  activeFavorites,
  activeMembers,
  companionInfo,
  isFainted,
  isPassiveSkill,
} from './party.ts'
import { decideStars, resolveStars } from './questionPicker.ts'
import { nextInt, type RngState, shuffle } from './random.ts'
import { isWeaknessKnown } from './save.ts'
import { hasWaitingSpells } from './spells.ts'
import { type CompanionSkillId, type GenreId, STARS, type Stars } from './types.ts'

/** 使えない理由（画面の窓に出す） */
export type SkillBlock =
  /** つれているだけで効く（ボタンにしない） */
  | 'passive'
  | 'fainted'
  /** 正解の数が足りない */
  | 'cooldown'
  /** このターンに もう使った */
  | 'used'
  /** ため の枠が埋まっている */
  | 'slot'
  /** 今の場面では使えない（出題中など） */
  | 'phase'
  /** 押しても何も起きない */
  | 'noEffect'
  /** ふんばり：次の敵の番は攻撃してこない（ちからを ためる番。M24 の D2） */
  | 'noAttack'
  /** ふんばり：だれも次の攻撃で HP 0 になりえない（M24 の D2・計画レビュー G2） */
  | 'safe'
  /** ふんばり：このターンに もう ふんばっている（ほかの子が使った。M24 の実装レビュー） */
  | 'enduring'
  /** いろりばた：気絶している子がいない（M24 の D2） */
  | 'noneFainted'
  | 'conflict'
  | 'tutorial'

export type SkillStatus =
  | { readonly usable: true }
  | { readonly usable: false; readonly reason: SkillBlock }

const MAX_STARS: Stars = STARS[STARS.length - 1] ?? 5

function capStars(stars: number): Stars {
  return STARS.find((s) => s === Math.min(MAX_STARS, stars)) ?? MAX_STARS
}

/** その子のスキルを、今この場面で使えるか */
export function skillStatus(save: Save, companionId: string, ctx: GameContext): SkillStatus {
  const run = save.run
  const battle = run?.battle
  const member = run?.members.find((m) => m.id === companionId)
  const info = companionInfo(save, companionId, ctx)
  if (run === null || run === undefined || member === undefined || info === null) {
    return { usable: false, reason: 'phase' }
  }
  const skill = info.monster.skill
  if (isPassiveSkill(skill)) return { usable: false, reason: 'passive' }
  if (isFainted(member)) return { usable: false, reason: 'fainted' }
  if (battle === null || battle === undefined) return { usable: false, reason: 'phase' }
  if (battle.isTutorial) return { usable: false, reason: 'tutorial' }
  if (member.cooldown > 0) return { usable: false, reason: 'cooldown' }
  if (battle.skillUsers.includes(companionId)) return { usable: false, reason: 'used' }
  const inSelect = battle.phase === 'selectGenre'
  const inQuestion = battle.phase === 'question' && battle.current?.answered === null
  if (guardConflict(save, battle, companionId, skill, ctx))
    return { usable: false, reason: 'conflict' }
  if (run.legacySkills && (isTimedEffect(skill) || skill === 'guardCircle'))
    return { usable: false, reason: 'noEffect' }
  if (isTimedEffect(skill)) {
    if (!inSelect && !inQuestion) return { usable: false, reason: 'phase' }
    if (battle[skill]) return { usable: false, reason: 'noEffect' }
    return { usable: true }
  }
  if (info.art) {
    const n = info.art.n
    if (
      (supportGroup(skill) && skill !== 'surpriseBox') ||
      skill === 'favoriteCall' ||
      skill === 'favoriteStar' ||
      skill === 'openBook'
    ) {
      if (!inSelect && !(inQuestion && supportGroup(skill)))
        return { usable: false, reason: 'phase' }
      return skillPreview(save, companionId, ctx)
        ? { usable: true }
        : { usable: false, reason: 'noEffect' }
    }
    if (
      (skill === 'cover' ||
        skill === 'endure' ||
        skill === 'waveWall' ||
        skill === 'guardCircle') &&
      (inSelect || inQuestion)
    ) {
      const enemy = ctx.index.monsterById.get(battle.monsterId)
      const turn = battle.enemyTurns + 1
      if (!enemy || isChargeTurn(enemy, turn, battle.charging, ctx.balance))
        return { usable: false, reason: 'noAttack' }
      if (
        (n === '雪の砦' || n === '受け流し') &&
        isSweepTurn(enemy, turn, battle.charging, ctx.balance)
      )
        return { usable: false, reason: 'noEffect' }
      if (
        battle.shield ||
        (n === '大きな傘' &&
          battle.cover &&
          ctx.index.monsterById.get(battle.cover.by)?.skill === 'waveWall') ||
        ((n === '大きな傘' || n === '波の壁') &&
          battle.skillUsers.some((id) => companionInfo(save, id, ctx)?.art?.n === '大きな傘'))
      )
        return { usable: false, reason: 'noEffect' }
      if (n === '大きな傘') return { usable: true }
    }
    if (
      inSelect &&
      ctx.balance.starPreview &&
      (n === '星拾い' || n === '星火') &&
      !battle.genreOptions.some(
        (o) =>
          o.stars === undefined ||
          (n === '星拾い'
            ? o.stars <= ctx.balance.allyRules.lowStar
            : o.stars >= ctx.balance.allyRules.fireStar),
      )
    )
      return { usable: false, reason: 'noEffect' }
  }
  switch (skill) {
    case 'double':
    case 'starUp':
    case 'starRead':
    case 'persistDouble':
    case 'honki':
    case 'surpriseBox':
    case 'steadyDouble':
    case 'harvest':
    case 'chain':
    case 'oonigiwai':
      // ため は ジャンル選択のときだけ（問題を見てから強い問題にだけ乗せる使い方をさせない）
      if (!inSelect) return { usable: false, reason: 'phase' }
      if (battle.prepared !== null) return { usable: false, reason: 'slot' }
      // びっくり箱は早読みの対象がなくても攻撃を強める。短縮の重ねがけはできない。
      if (skill === 'surpriseBox' && (!info.art || usedSupport(battle, 'spell', ctx))) {
        return { usable: false, reason: 'noEffect' }
      }
      // れんけい は、得意が合う仲間のいる候補が1つも無ければ効き目が無い（M24 の実装レビュー）
      if (skill === 'chain' && !chainHasMatch(run, battle, ctx)) {
        return { usable: false, reason: 'noEffect' }
      }
      return { usable: true }
    case 'favoriteCall':
    case 'favoriteStar':
      if (!inSelect) return { usable: false, reason: 'phase' }
      return favoritePlan(save, run, battle, ctx) === null
        ? { usable: false, reason: 'noEffect' }
        : { usable: true }
    case 'openBook':
      // ひらくほん（M28 の D3）：入れ替えられる枠が無ければ押せない
      if (!inSelect) return { usable: false, reason: 'phase' }
      return openBookPlan(save, run, battle, ctx) === null
        ? { usable: false, reason: 'noEffect' }
        : { usable: true }
    case 'quickRead':
    case 'resetSpells':
      // はやよみ・なおしや（M26 の D2）：いそ の スキルの残りが1つも無ければ空振りなので押せない
      if (!inSelect && !inQuestion) return { usable: false, reason: 'phase' }
      return hasWaitingSpells(save, ctx.balance)
        ? { usable: true }
        : { usable: false, reason: 'noEffect' }
    case 'guardCircle':
    case 'waveWall':
    case 'cover':
      if (!inSelect && !inQuestion) return { usable: false, reason: 'phase' }
      return battle.cover === null ? { usable: true } : { usable: false, reason: 'noEffect' }
    case 'resetAllies':
    case 'cheer':
      if (!inSelect && !inQuestion) return { usable: false, reason: 'phase' }
      return resetTargets(run, companionId, ctx).length > 0
        ? { usable: true }
        : { usable: false, reason: 'noEffect' }
    case 'endure': {
      if (!inSelect && !inQuestion) return { usable: false, reason: 'phase' }
      const need = endureNeed(save, run, battle, ctx)
      return need === 'ok' ? { usable: true } : { usable: false, reason: need }
    }
    case 'hearth':
    case 'revive':
      if (!inSelect && !inQuestion) return { usable: false, reason: 'phase' }
      return reviveTargets(run).length > 0
        ? { usable: true }
        : { usable: false, reason: 'noneFainted' }
  }
}

/**
 * クールタイムを戻す技（ちえのおしえ・おうえん・なおしや）。同じく戻す技を持つ子には効かない（docs/monster-roster.md 3章）。
 * なおしや は いそ の スキルを戻す技だが、ちえのおしえ・おうえん で回すと CT より速く回るので対象から外す（M26 の計画レビュー G1）
 */
const RESET_SKILLS: readonly CompanionSkillId[] = [
  'resetAllies',
  'cheer',
  'resetSpells',
  'tailwind',
]

/**
 * ちえのおしえ・おうえん で クールタイムを戻せる子（気絶していない、ほかの子。戻す技を持つ子には効かない）。
 * 戻す技どうしの使い回しを止める（docs/monster-roster.md 3章。おうえん も両方向。M24 の計画レビュー E推2）
 */
export function resetTargets(run: RunState, by: string, ctx: GameContext): string[] {
  return run.members
    .filter((m) => m.id !== by && !isFainted(m) && m.cooldown > 0)
    .filter((m) => {
      const skill = ctx.index.monsterById.get(m.id)?.skill
      return skill === undefined || !RESET_SKILLS.includes(skill)
    })
    .map((m) => m.id)
}

/** いろりばた で起こす子（気絶している子。顔ぶれの順。M24 の D2） */
export function reviveTargets(run: RunState): string[] {
  return run.members.filter(isFainted).map((m) => m.id)
}

/**
 * おこす で起こす子（M28 の D2・Q3）：気絶している子のうち、最大HP の いちばん高い子。同じなら顔ぶれの並びの先。
 * いなければ null。選ぶ画面は作らない（子どもが迷わない）
 */
export function reviveTarget(save: Save, run: RunState, ctx: GameContext): string | null {
  let best: { id: string; maxHp: number } | null = null
  for (const id of reviveTargets(run)) {
    const maxHp = companionInfo(save, id, ctx)?.maxHp ?? 0
    if (best === null || maxHp > best.maxHp) best = { id, maxHp }
  }
  return best?.id ?? null
}

/** れんけい：今の ジャンルの候補の どれかに、得意が合う 気絶していない仲間がいる（M24 の実装レビュー） */
export function chainHasMatch(run: RunState, battle: BattleState, ctx: GameContext): boolean {
  const favorites = activeFavorites(run.members, ctx)
  return battle.genreOptions.some(
    (o, i) => i !== battle.shuffleIndex && favorites.includes(o.genre),
  )
}

/** このターンに ふんばり を使った子がいる（敵の番で HP の下限を 1 にする。新しい欄なし。M24 の D2） */
export function isEnduring(battle: BattleState, ctx: GameContext): boolean {
  return battle.skillUsers.some((id) => ctx.index.monsterById.get(id)?.skill === 'endure')
}

/**
 * ふんばり を押して効き目があるか（M24 の D2・計画レビュー G2・E推1）。
 * - noAttack：次の敵の番は ちからを ためる（攻撃しない）
 * - enduring：このターンに もう ふんばっている
 * - safe：だれも次の攻撃で HP 0 になりえない（たてが立っている も含む）。
 *   全体攻撃・ためた後の つよい攻撃・ゆれの最大で数える。かばう が立っていれば、その子が受ける分で数える
 */
export function endureNeed(
  save: Save,
  run: RunState,
  battle: BattleState,
  ctx: GameContext,
): 'ok' | 'noAttack' | 'safe' | 'enduring' {
  const { balance } = ctx
  const monster = ctx.index.monsterById.get(battle.monsterId)
  if (monster === undefined) return 'safe'
  const turn = battle.enemyTurns + 1
  if (isChargeTurn(monster, turn, battle.charging, balance)) return 'noAttack'
  if (isEnduring(battle, ctx)) return 'enduring'
  if (battle.shield) return 'safe'
  const active = activeMembers(run.members)
  if (active.length === 0) return 'safe'
  const attack = enemyStats(monster, battle.difficulty, balance).attack
  const raw = attack * (battle.charging ? balance.bossCharge.multiplier : 1)
  const sweep = isSweepTurn(monster, turn, battle.charging, balance)
  const guard = guardState(save, battle, sweep, ctx)
  const high = guard.reduce(damageRange(sweep ? sweepBase(raw, balance) : raw, balance).high)
  const cover = guard.skipCover ? null : battle.cover
  const coverer = cover === null ? undefined : active.find((m) => m.id === cover.by)
  if (coverer !== undefined) {
    return coverer.hp <= high * (sweep ? active.length : 1) ? 'ok' : 'safe'
  }
  return active.some((m) => m.hp <= high) ? 'ok' : 'safe'
}

/**
 * とくいよび・みちしお で、どの候補をどう変えるか（効き目がなければ null）。
 * - 候補に得意（気絶していない つれている子の誰かの得意）がなければ、得意でない候補の1つを、候補にない得意のジャンルに入れ替える
 *   （みちしお は、入れ替えた候補の★も ＋starBoost）。分かっている敵の弱点の枠は入れ替えない
 *   （えらびぼし などで呼んだ弱点を上書きしない。M27 の計画レビュー E1）。入れ替えられる枠が無ければ効き目なし
 * - 候補に もう得意があれば、その中で★の いちばん低い候補の★を ＋starBoost（★5 なら効き目なし）
 * 位置と、入れ替えるジャンルは乱数で決めるので、ここでは「入れ替えるか、上げるか」だけを返す
 */
type FavoritePlan =
  | { readonly kind: 'replace'; readonly targets: readonly number[]; readonly genres: GenreId[] }
  | { readonly kind: 'boost'; readonly index: number }

function favoritePlan(
  save: Save,
  run: RunState,
  battle: BattleState,
  ctx: GameContext,
): FavoritePlan | null {
  const favorites = activeFavorites(run.members, ctx).filter((g) =>
    ctx.index.availableGenres.includes(g),
  )
  if (favorites.length === 0) return null
  const options = battle.genreOptions
  const inOptions = options
    .map((o, index) => ({ o, index }))
    .filter(({ o, index }) => index !== battle.shuffleIndex && favorites.includes(o.genre))
  if (inOptions.length === 0) {
    const genres = favorites.filter(
      (g) => !options.some((o, i) => i !== battle.shuffleIndex && o.genre === g),
    )
    const monster = ctx.index.monsterById.get(battle.monsterId)
    const weakness =
      monster !== undefined && isWeaknessKnown(save, monster.id) ? monster.weakness : null
    const targets = options.flatMap((o, index) =>
      index !== battle.shuffleIndex && o.genre === weakness ? [] : [index],
    )
    return genres.length === 0 || targets.length === 0 ? null : { kind: 'replace', targets, genres }
  }
  const lowest = [...inOptions]
    .filter(({ o }) => (o.stars ?? 1) < MAX_STARS)
    .sort((a, b) => (a.o.stars ?? 1) - (b.o.stars ?? 1))[0]
  return lowest === undefined ? null : { kind: 'boost', index: lowest.index }
}

/** 候補の★を引く（★の先出しがなければ、ここで決めて持たせる） */
function optionStars(
  rng: RngState,
  option: GenreOption,
  save: Save,
  run: RunState,
  battle: BattleState,
  ctx: GameContext,
): [Stars, RngState] {
  if (option.stars !== undefined) return [option.stars, rng]
  const [drawn, next] = decideStars(rng, option.genre, battle.difficulty, null, ctx.balance)
  return [
    resolveStars(
      option.genre,
      drawn,
      save.questions.seenIds,
      run.recentQuestionIds,
      ctx,
      battle.difficulty,
    ),
    next,
  ]
}

function boostedStars(
  genre: GenreId,
  stars: Stars,
  boost: number,
  save: Save,
  run: RunState,
  ctx: GameContext,
): Stars {
  const target = capStars(stars + boost)
  const resolved = resolveStars(
    genre,
    target,
    save.questions.seenIds,
    run.recentQuestionIds,
    ctx,
    run.battle?.difficulty,
  )
  // 出せる問題が近い★にしかなければ、それでも元より下げない
  return resolved > stars ? resolved : target
}

/**
 * とくいよび・みちしお の効き目。新しい候補と乱数を返す（効き目がなければ null）。
 * starBoost は候補に もう得意があるときに足す★、replaceBoost は得意に入れ替えた候補に足す★
 * （0 なら足さない。とくいよび は段3 から、みちしお は いつも。M24 の D3）
 */
export function applyFavoriteCall(
  rng: RngState,
  save: Save,
  run: RunState,
  battle: BattleState,
  starBoost: number,
  replaceBoost: number,
  ctx: GameContext,
  slots = 1,
): [GenreOption[], RngState] | null {
  const plan = favoritePlan(save, run, battle, ctx)
  if (plan === null) return null
  const options = [...battle.genreOptions]
  let state = rng
  if (plan.kind === 'boost') {
    const option = options[plan.index]
    if (option === undefined) return null
    const [stars, r1] = optionStars(state, option, save, run, battle, ctx)
    state = r1
    options[plan.index] = {
      genre: option.genre,
      stars: boostedStars(option.genre, stars, starBoost, save, run, ctx),
    }
    return [options, state]
  }
  // 入れ替える枠の数（とくいよび の段4 は 2。M28 の D2）。枠もジャンルも重ねない
  const targets = [...plan.targets]
  const genres = [...plan.genres]
  const count = Math.min(slots, targets.length, genres.length)
  for (let k = 0; k < count; k++) {
    const [slotIndex, r1] = nextInt(state, 0, targets.length - 1)
    const [genreIndex, r2] = nextInt(r1, 0, genres.length - 1)
    state = r2
    const slot = targets[slotIndex]
    const genre = genres[genreIndex]
    if (slot === undefined || genre === undefined) return null
    targets.splice(slotIndex, 1)
    genres.splice(genreIndex, 1)
    const [option, r3] = replacedOption(state, genre, replaceBoost, save, run, battle, ctx)
    state = r3
    options[slot] = option
  }
  return [options, state]
}

/** 得意に入れ替えた枠（boost が 0 より大きければ★を足す。★の先出しが無く、足さないなら★は持たせない） */
function replacedOption(
  rng: RngState,
  genre: GenreId,
  boost: number,
  save: Save,
  run: RunState,
  battle: BattleState,
  ctx: GameContext,
): [GenreOption, RngState] {
  const boostOnReplace = boost > 0
  if (!ctx.balance.starPreview && !boostOnReplace) return [{ genre }, rng]
  const [stars, next] = optionStars(rng, { genre }, save, run, battle, ctx)
  return [
    { genre, stars: boostOnReplace ? boostedStars(genre, stars, boost, save, run, ctx) : stars },
    next,
  ]
}

/**
 * ひらくほん（ショカン。M28 の D3）で入れ替える枠と、入れ替え先のジャンル（効き目がなければ null）。
 * 枠：つれている子（気絶していない）の得意でない候補。分かっている敵の弱点の枠は入れ替えない（design.md 4.16）。
 * ジャンル：得意のうち、問題があって、まだ候補に無い物（同じジャンルを重ねない。favoritePlan と同じ確かめ）
 */
export function openBookPlan(
  save: Save,
  run: RunState,
  battle: BattleState,
  ctx: GameContext,
): { readonly targets: readonly number[]; readonly genres: readonly GenreId[] } | null {
  const favorites = activeFavorites(run.members, ctx).filter((g) =>
    ctx.index.availableGenres.includes(g),
  )
  const options = battle.genreOptions
  const monster = ctx.index.monsterById.get(battle.monsterId)
  const weakness =
    monster !== undefined && isWeaknessKnown(save, monster.id) ? monster.weakness : null
  const targets = options.flatMap((o, index) =>
    index !== battle.shuffleIndex && (favorites.includes(o.genre) || o.genre === weakness)
      ? []
      : [index],
  )
  const genres = favorites.filter(
    (g) => !options.some((o, i) => i !== battle.shuffleIndex && o.genre === g),
  )
  return targets.length === 0 || genres.length === 0 ? null : { targets, genres }
}

/**
 * ひらくほん の効き目：入れ替えられる分だけ（枠とジャンルの少ない方の数）、得意のジャンルに替え、その★を ＋starBoost。
 * 得意のジャンルが枠より少なければ、どの枠を替えるかは乱数で選ぶ
 */
export function applyOpenBook(
  rng: RngState,
  save: Save,
  run: RunState,
  battle: BattleState,
  starBoost: number,
  ctx: GameContext,
): [GenreOption[], RngState] | null {
  const plan = openBookPlan(save, run, battle, ctx)
  if (plan === null) return null
  const [slots, r1] = shuffle(rng, plan.targets)
  const [genres, r2] = shuffle(r1, plan.genres)
  let state = r2
  const options = [...battle.genreOptions]
  const count = Math.min(slots.length, genres.length)
  for (let k = 0; k < count; k++) {
    const slot = at(slots, k)
    const [option, next] = replacedOption(state, at(genres, k), starBoost, save, run, battle, ctx)
    state = next
    options[slot] = option
  }
  return [options, state]
}

/** 発動前に示した札と発動後の札は、同じ乱数から一度だけ決める。 */
function artOptions(
  save: Save,
  run: RunState,
  battle: BattleState,
  art: AllyArt,
  ctx: GameContext,
): [GenreOption[], RngState] | null {
  const { n, amt, extra } = art
  if (n === '開く本') return applyOpenBook(run.rngState, save, run, battle, art.extra, ctx)
  const options = [...battle.genreOptions]
  const monster = ctx.index.monsterById.get(battle.monsterId)
  const weakness = monster && isWeaknessKnown(save, monster.id) ? monster.weakness : null
  const favorites = activeFavorites(run.members, ctx).filter((g) =>
    ctx.index.availableGenres.includes(g),
  )
  const has = (genre: GenreId) =>
    options.some((o, i) => i !== battle.shuffleIndex && o.genre === genre)
  let state = run.rngState
  if (
    n === '道しるべ' &&
    weakness &&
    ctx.index.availableGenres.includes(weakness) &&
    !has(weakness)
  ) {
    const i = options.findIndex((o, i) => i === battle.shuffleIndex || !favorites.includes(o.genre))
    const [option, next] = replacedOption(state, weakness, 0, save, run, battle, ctx)
    options[Math.max(i, 0)] = option
    return [options, next]
  }
  if (n === '得意呼び' || n === '道しるべ')
    return applyFavoriteCall(state, save, run, battle, 1, extra, ctx, amt || 1)
  const existing = options
    .map((o, i) => ({ o, i }))
    .filter((x) => x.i !== battle.shuffleIndex && favorites.includes(x.o.genre))
  const targets = options.flatMap((o, i) =>
    i !== battle.shuffleIndex && (o.genre === weakness || favorites.includes(o.genre)) ? [] : [i],
  )
  const missing = favorites.filter((g) => !has(g))
  const count = Math.min(amt, targets.length, missing.length)
  for (let j = 0; j < count; j++) {
    const i = at(targets, j),
      genre = at(missing, j)
    if (n === '小さな扉') options[i] = { genre, stars: ctx.balance.allyRules.lowStar }
    else {
      const [option, next] = replacedOption(state, genre, extra, save, run, battle, ctx)
      options[i] = option
      state = next
    }
  }
  let changed = count
  if (n === '小さな扉') {
    const stars = ctx.balance.allyRules.lowStar
    for (const { o, i } of existing) {
      if (changed >= amt) break
      if (o.stars !== undefined && o.stars <= stars) continue
      options[i] = { genre: o.genre, stars }
      changed++
    }
  } else {
    const lowest = existing
      .filter((x) => (x.o.stars ?? 1) < MAX_STARS)
      .sort((a, b) => (a.o.stars ?? 1) - (b.o.stars ?? 1))[0]
    if (lowest) {
      const { o, i } = lowest
      const [stars, next] = optionStars(state, o, save, run, battle, ctx)
      state = next
      options[i] = { genre: o.genre, stars: boostedStars(o.genre, stars, extra, save, run, ctx) }
      changed++
    }
  }
  return changed ? [options, state] : null
}

type SkillPreview = {
  readonly members?: RunState['members']
  readonly spellCooldowns?: RunState['spellCooldowns']
  readonly spellCuts?: RunState['spellCuts']
  readonly options?: BattleState['genreOptions']
  readonly rngState?: RngState
}

export function skillPreview(save: Save, id: string, ctx: GameContext): SkillPreview | null {
  const run = save.run,
    battle = run?.battle
  const info = companionInfo(save, id, ctx)
  if (!run || !battle || !info?.art) return null
  const skill = info.monster.skill
  if (supportGroup(skill)) return supportPlan(save, run, battle, id, info.art, info.evolved, ctx)
  if (skill === 'favoriteCall' || skill === 'favoriteStar' || skill === 'openBook') {
    if (battle.phase !== 'selectGenre') return null
    const plan = artOptions(save, run, battle, info.art, ctx)
    return plan ? { options: plan[0], rngState: plan[1] } : null
  }
  return null
}
