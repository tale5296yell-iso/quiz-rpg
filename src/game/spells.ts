import { changedPanels, visiblePanels } from './shufflePanel.ts'
// いそ の スキル（v0.3 までの呪文）を使えるか、効き目の量（design.md 4.8、M19 の D6）。
// MP はなく、使うと クールタイム（答えた回数）を待つ。覚えているかは、倒した ぬし の数から決める（N7）。
// 使っても ターンは消費しない（敵は攻撃しない）。効き目がない場面では使えない。
// 状態の書き換え（クールタイム、図鑑に記録するなど）は run.ts の step が行う。

import type { GenreOption, RunState, Save } from '../data/saveSchema.ts'
import { tidePlan } from './allySupport.ts'
import type { Balance } from './balance.ts'
import type { GameContext } from './context.ts'
import { enemyStats } from './enemy.ts'
import { activeMembers, companionInfo } from './party.ts'
import { learnedSpells } from './progression.ts'
import { canSwapQuestion, resolveStars } from './questionPicker.ts'
import { type RngResult, type RngState, sample } from './random.ts'
import { ceilByRate } from './rate.ts'
import { isFavoriteKnown, isWeaknessKnown } from './save.ts'
import { stageNumber, watchingId } from './stages.ts'
import { type GenreId, SPELL_IDS, type SpellId, STARS, type Stars } from './types.ts'

export type SpellStatus = {
  /** 覚えている */
  readonly learned: boolean
  /** 今この場面で使える */
  readonly castable: boolean
  /** 使えるまでの残り（答えた回数。0 は待たない） */
  readonly cooldown: number
}

/** いやしの回復量（最大HPの healRate、切り上げ。最大HPで止めるのは呼ぶ側） */
export function healAmount(maxHp: number, balance: Balance): number {
  return ceilByRate(maxHp, balance.spells.iyashi.healRate)
}

/** 覚えている いそ の スキル */
export function learnedSpellsOf(save: Save, balance: Balance): SpellId[] {
  return learnedSpells(save.progress.clearedAreaIds.length, balance)
}

/** 1ステージに1回だけのスキル（こうたい・わけあい・潮の合図）。残りは「使った」の印で、答えても・はやよみ・なおしや でも減らない */
export function isPerStageSpell(spell: SpellId, balance: Balance): boolean {
  return balance.spells[spell].perStage === true
}

/**
 * いそ の スキルの残りを by ずつ減らす（答えたとき・はやよみ）。1ステージに1回のスキルの印は そのまま。
 * by が null なら、ふつうのスキルの残りを全部 0 に（なおしや）
 */
export function tickSpellCooldowns(
  cooldowns: RunState['spellCooldowns'],
  by: number | null,
  balance: Balance,
): RunState['spellCooldowns'] {
  const next: RunState['spellCooldowns'] = {}
  for (const spell of SPELL_IDS) {
    const left = cooldowns[spell] ?? 0
    const rest = isPerStageSpell(spell, balance) ? left : by === null ? 0 : left - by
    if (rest > 0) next[spell] = rest
  }
  return next
}

/** はやよみ・なおしや で戻せる残りがあるか（1ステージに1回のスキルの印は数えない。空振りさせない） */
export function hasWaitingSpells(save: Save, balance: Balance): boolean {
  const cooldowns = save.run?.spellCooldowns ?? {}
  return SPELL_IDS.some((s) => !isPerStageSpell(s, balance) && (cooldowns[s] ?? 0) > 0)
}

// ぬしに勝つと進化する技。使用中の待ちは変えず、次の発動から反映する。
export const EVOLVING_SPELLS = ['yobinaoshi', 'erabiboshi', 'mitooshi', 'betsunomichi'] as const
export function spellWaitAfterCast(save: Save, spell: SpellId, balance: Balance): number {
  const id = EVOLVING_SPELLS.find((key) => key === spell)
  if (id) {
    const rule = balance.spells[id]
    if (save.progress.clearedAreaIds.includes(rule.evolveArea)) return rule.evolvedCooldown
  }
  return balance.spells[spell].cooldown
}

/** その スキルの残り（答えた回数） */
export function spellCooldownOf(save: Save, spell: SpellId): number {
  return save.run?.spellCooldowns[spell] ?? 0
}

/** まだ消していない、まちがいの選択肢 */
export function remainingWrongChoices(save: Save): string[] {
  const current = save.run?.battle?.current
  if (current === null || current === undefined) return []
  return current.choiceOrder.filter(
    (c) => c !== current.question.correct && !current.removed.includes(c),
  )
}

/** 気絶していない子のうち、HP が減っている子がいる（いやし が効く） */
export function anyoneHurt(save: Save, ctx: GameContext): boolean {
  const run = save.run
  if (run === null) return false
  return activeMembers(run.members).some((m) => {
    const info = companionInfo(save, m.id, ctx)
    return info !== null && m.hp < info.maxHp
  })
}

/**
 * あったか スープ（M24 の D6）で回復する子：気絶していない子のうち、HP の割合（HP ÷ 最大HP）が いちばん低い子。
 * 同じ割合なら顔ぶれの順。全員が満タンなら null。healed は回復する量（最大HP まで）
 */
export function soupTarget(
  save: Save,
  ctx: GameContext,
): { readonly id: string; readonly maxHp: number; readonly healed: number } | null {
  const run = save.run
  if (run === null) return null
  let best: { id: string; hp: number; maxHp: number } | null = null
  for (const m of activeMembers(run.members)) {
    const info = companionInfo(save, m.id, ctx)
    if (info === null || m.hp >= info.maxHp) continue
    // 割合を整数の掛け算で比べる（m.hp ÷ info.maxHp ＜ best.hp ÷ best.maxHp）
    if (best === null || m.hp * best.maxHp < best.hp * info.maxHp) {
      best = { id: m.id, hp: m.hp, maxHp: info.maxHp }
    }
  }
  return best === null ? null : { id: best.id, maxHp: best.maxHp, healed: best.maxHp - best.hp }
}

type WakeaiTransfer = { readonly from: string; readonly to: string; readonly amount: number }

/**
 * わけあい（M29）。戦える子の現在HPを比べ、同じなら先の子を選ぶ。
 * 渡しすぎてHPの多い方と少ない方が逆転したり、受け取る子が最大HPを超えたりしない量にする。
 */
export function wakeaiStatus(
  save: Save,
  ctx: GameContext,
):
  | { readonly transfer: WakeaiTransfer; readonly reason: null }
  | { readonly transfer: null; readonly reason: 'few' | 'full' | 'close' } {
  const members = activeMembers(save.run?.members ?? [])
  if (members.length < 2) return { transfer: null, reason: 'few' }
  const from = members.reduce((best, m) => (m.hp > best.hp ? m : best))
  let to: { id: string; hp: number; space: number } | null = null
  for (const m of members) {
    if (m.id === from.id || (to !== null && m.hp >= to.hp)) continue
    const info = companionInfo(save, m.id, ctx)
    if (info !== null && m.hp < info.maxHp) {
      to = { id: m.id, hp: m.hp, space: info.maxHp - m.hp }
    }
  }
  if (to === null) return { transfer: null, reason: 'full' }
  const amount = Math.min(Math.floor((from.hp - to.hp) / 2), to.space)
  if (amount < 1) return { transfer: null, reason: 'close' }
  return { transfer: { from: from.id, to: to.id, amount }, reason: null }
}

export function wakeaiTransfer(save: Save, ctx: GameContext): WakeaiTransfer | null {
  return wakeaiStatus(save, ctx).transfer
}

/**
 * サービス もんだい（M25 の D3 の案 A）の効き目：今の ジャンルの候補の★を、それぞれ1つ下げる。
 * 決め事（計画レビュー E7）：
 * (a) 候補に★がある（★の先出しがオン）ときだけ。★の無い候補は そのまま
 * (b) 候補ごとに、★−1 で引ける問題の★（resolveStars）が今の★より低いときだけ下げる（★1・下の★の問題が無い候補は そのまま）
 * (c) 使った後に よびなおし・とくいよび・みちしお で入れ替わった候補には効かない（候補の★を書き換えるだけで、印を残さない）
 * 1つも下がらなければ null。lowered は下げた候補の数
 */
export function saabisuOptions(
  save: Save,
  ctx: GameContext,
): { readonly options: GenreOption[]; readonly lowered: number } | null {
  const run = save.run
  const battle = run?.battle
  if (run === null || run === undefined || battle === null || battle === undefined) return null
  let lowered = 0
  const options = battle.genreOptions.map((o, i): GenreOption => {
    const stars = o.stars
    if (stars === undefined) return o
    const below = STARS.find((s) => s === stars - 1)
    if (below === undefined) return o
    const resolved: Stars =
      i === battle.shuffleIndex
        ? below
        : resolveStars(
            o.genre,
            below,
            save.questions.seenIds,
            run.recentQuestionIds,
            ctx,
            battle.difficulty,
          )
    if (resolved >= stars) return o
    lowered += 1
    return { genre: o.genre, stars: resolved }
  })
  // シャッフルの★を下げても未表示候補が足りない場合は通常札に戻る。
  // 実際に下がらない場合はこの枠を変えず、ほかにも対象がなければ技を消費しない。
  const i = battle.shuffleIndex
  if (i !== undefined) {
    const orig = battle.genreOptions[i]
    if (orig && options[i] !== orig) {
      const after = changedPanels(save, run, battle, options, ctx).genreOptions[i]
      if ((after?.stars ?? Infinity) >= (orig.stars ?? 0)) {
        options[i] = orig
        lowered--
      }
    }
  }
  return lowered === 0 ? null : { options, lowered }
}

/** 今の ジャンルの候補の いちばん低い★（★の先出しが無い・戦闘の外なら null。サービス もんだい の案内と sim のボット） */
export function lowestOptionStars(save: Save): number | null {
  const options = save.run?.battle?.genreOptions ?? []
  const stars = options.flatMap((o) => (o.stars === undefined ? [] : [o.stars]))
  return stars.length === 0 ? null : Math.min(...stars)
}

/**
 * こうたい（M26 の D3 の案 A）で来られる子：連れていない仲間（ほかのエリアの子も。仲間になった順）。
 * そのステージで見ている ぬし（watchingId）と、コンテンツにいない子は来られない。
 * 修行・戦闘の外では空（修行の顔ぶれは progress.party に書かないので、負けた後に戻す先が無い。計画レビュー G2）
 */
export function koutaiCandidates(save: Save, ctx: GameContext): string[] {
  const run = save.run
  if (run === null || run.mode !== 'stage') return []
  const area = ctx.index.areaById.get(run.areaId)
  if (area === undefined) return []
  const watching = watchingId(area, stageNumber(run))
  const inParty = run.members.map((m) => m.id)
  return save.progress.companions
    .map((c) => c.id)
    .filter((id) => !inParty.includes(id) && id !== watching && ctx.index.monsterById.has(id))
}

/**
 * こうたい の入れ替えを受け付けるか（計画レビュー E2。顔ぶれが重なると保存が丸ごと読めなくなるので、ロジックで守る）。
 * out は今の顔ぶれの子（気絶していてもよい）、in は koutaiCandidates の子
 */
export function canSwapMember(
  save: Save,
  out: string | undefined,
  incoming: string | undefined,
  ctx: GameContext,
): boolean {
  const run = save.run
  if (run === null || out === undefined || incoming === undefined) return false
  if (!run.members.some((m) => m.id === out)) return false
  return koutaiCandidates(save, ctx).includes(incoming)
}

/**
 * えらびぼし（M27 の D3 の案 D）で呼べるジャンル：今の候補に無いジャンルで、問題のあるもの（GENRE_IDS の順）。
 * 修行・知恵比べ・ジャンル選択でない・戦闘の外では空
 */
export function erabiboshiGenres(save: Save, ctx: GameContext): GenreId[] {
  const run = save.run
  const battle = run?.battle
  if (run === null || run === undefined || battle === null || battle === undefined) return []
  if (run.mode !== 'stage' || battle.isTutorial || battle.phase !== 'selectGenre') return []
  const offered = visiblePanels(battle).map((o) => o.genre)
  return ctx.index.availableGenres.filter((g) => !offered.includes(g))
}

/**
 * えらびぼし の効き目：候補 index の枠を genre に替えた、新しい候補（受け付けないなら null）。
 * ★は その枠の★を そのまま使う（乱数を引かない。その★の問題が そのジャンルに無ければ、questionPicker の決まりで近い★）。
 * ★の先出しが無い枠は★を持たせない。
 * null：index が候補の範囲の外（小数・負も）／genre が今の候補にある・問題が無い／ジャンル選択でない／知恵比べ・修行
 */
export function erabiboshiOptions(
  save: Save,
  index: number | undefined,
  genre: GenreId | undefined,
  ctx: GameContext,
): GenreOption[] | null {
  const run = save.run
  const options = run?.battle?.genreOptions
  if (run === null || run === undefined || options === undefined) return null
  if (index === undefined || genre === undefined || !Number.isInteger(index)) return null
  const slot = options[index]
  if (index < 0 || slot === undefined) return null
  if (!erabiboshiGenres(save, ctx).includes(genre)) return null
  const next = [...options]
  next[index] =
    slot.stars === undefined
      ? { genre }
      : {
          genre,
          stars: resolveStars(
            genre,
            slot.stars,
            save.questions.seenIds,
            run.recentQuestionIds,
            ctx,
            run.battle?.difficulty,
          ),
        }
  return next
}

/**
 * まもりのたて を勧めてよいか（画面の案内と sim のボットで同じ判断にする。M15 の実装レビューの必須）。
 * 使えて、いやし も すぐ使えるとき（いやし が待ちなら、HP の低いときは いやし を待つより たてを先に、とは言わない）
 */
export function shieldAdvised(save: Save, ctx: GameContext): boolean {
  return canCast(save, 'mamorinotate', ctx) && spellCooldownOf(save, 'iyashi') === 0
}

/**
 * その スキルを、今この場面で使えるか。
 * フィールド（run.battle が null）では いやし だけ。知恵比べ（チュートリアル戦）では使えない。
 * よびなおし・まもりのたて は ジャンル選択のときだけ、ふたつけし・べつのみち は出題中だけ（M15 の D1・D2、M23）。
 * あったか スープ は戦闘の中だけ（フィールドは いやし だけのまま。M24 の D6）。
 * サービス もんだい は ジャンル選択のときだけ（M25 の D3）。
 * こうたい は ジャンル選択のときだけ。ステージの run（修行でない）で、来られる子がいるとき（M26 の D3）。
 * えらびぼし は ジャンル選択のときだけ。ステージの run で、今の候補に無いジャンル（問題のあるもの）があるとき（M27 の D3）
 * みとおし は ジャンル選択か出題中（答える前）。戦える子がいるとき（M28 の D4）
 */
export function canCast(save: Save, spell: SpellId, ctx: GameContext): boolean {
  const run = save.run
  if (run === null) return false
  if (!learnedSpellsOf(save, ctx.balance).includes(spell)) return false
  if (spellCooldownOf(save, spell) > 0) return false
  const battle = run.battle
  if (battle === null) return spell === 'iyashi' && anyoneHurt(save, ctx)
  if (battle.isTutorial) return false
  const inSelect = battle.phase === 'selectGenre'
  const inQuestion = battle.phase === 'question'
  switch (spell) {
    case 'iyashi':
      return (inSelect || inQuestion) && anyoneHurt(save, ctx)
    case 'miyaburu':
      return (
        (inSelect || inQuestion) &&
        (!isWeaknessKnown(save, battle.monsterId) || !isFavoriteKnown(save, battle.monsterId))
      )
    case 'futatsukeshi':
      return (
        inQuestion &&
        battle.current !== null &&
        battle.current.answered === null &&
        battle.current.removed.length === 0 &&
        remainingWrongChoices(save).length >= ctx.balance.spells.futatsukeshi.removeCount
      )
    case 'yobinaoshi':
      // ジャンル選択のとき、1ターンに1回。引き直しても同じ4つにしかならないとき（出せるジャンルが候補の数以下）は使わない
      return (
        inSelect &&
        !battle.rerolled &&
        ctx.index.availableGenres.length > ctx.balance.genreChoicesPerTurn
      )
    case 'mamorinotate':
      // ジャンル選択のとき、たてが立っていないとき（M15 の D2）
      return inSelect && !battle.shield
    case 'betsunomichi':
      // 出題中、答える前。同じジャンル・同じ★に ほかの問題があるとき（M23 の D7）
      return (
        inQuestion &&
        battle.current !== null &&
        battle.current.answered === null &&
        canSwapQuestion(battle.current.question, ctx)
      )
    case 'attakasupu':
      // ジャンル選択か出題中。HP の減った子（気絶していない）がいるとき（M24 の D6）
      return (inSelect || inQuestion) && soupTarget(save, ctx) !== null
    case 'saabisu':
      // ジャンル選択のとき。★が1つ以上 下がる候補があるとき（M25 の D3）
      return inSelect && saabisuOptions(save, ctx) !== null
    case 'koutai':
      return inSelect && run.members.length > 0 && koutaiCandidates(save, ctx).length > 0
    case 'erabiboshi':
      return inSelect && battle.genreOptions.length > 0 && erabiboshiGenres(save, ctx).length > 0
    case 'shionoaizu':
      return inSelect && run.mode === 'stage' && tidePlan(run, ctx) !== null
    case 'wakeai':
      return inSelect && run.mode === 'stage' && wakeaiTransfer(save, ctx) !== null
    case 'mitooshi':
      // ジャンル選択か出題中（答える前）。だれか戦える子がいるとき（M28 の D4）
      return (
        (inSelect || (inQuestion && battle.current?.answered === null)) &&
        run.members.some((m) => m.hp > 0)
      )
  }
}

/** スキルごとの「覚えているか・使えるか・残り」（画面のボタンに使う） */
export function spellAvailability(save: Save, ctx: GameContext): Record<SpellId, SpellStatus> {
  const learned = learnedSpellsOf(save, ctx.balance)
  const entry = (spell: SpellId): SpellStatus => ({
    learned: learned.includes(spell),
    castable: canCast(save, spell, ctx),
    cooldown: spellCooldownOf(save, spell),
  })
  return {
    iyashi: entry('iyashi'),
    miyaburu: entry('miyaburu'),
    futatsukeshi: entry('futatsukeshi'),
    yobinaoshi: entry('yobinaoshi'),
    mamorinotate: entry('mamorinotate'),
    betsunomichi: entry('betsunomichi'),
    attakasupu: entry('attakasupu'),
    saabisu: entry('saabisu'),
    koutai: entry('koutai'),
    erabiboshi: entry('erabiboshi'),
    mitooshi: entry('mitooshi'),
    wakeai: entry('wakeai'),
    shionoaizu: entry('shionoaizu'),
  }
}

/** ふたつけしで消す選択肢を選ぶ */
export function pickRemovedChoices(
  rng: RngState,
  save: Save,
  balance: Balance,
): RngResult<string[]> {
  return sample(rng, remainingWrongChoices(save), balance.spells.futatsukeshi.removeCount)
}

/** 今の敵の攻撃力（難易度の倍率を掛けた後。戦闘中でなければ null） */
export function currentEnemyAttack(save: Save, ctx: GameContext): number | null {
  const battle = save.run?.battle
  if (battle === null || battle === undefined || battle.isTutorial) return null
  const monster = ctx.index.monsterById.get(battle.monsterId)
  if (monster === undefined) return null
  return enemyStats(monster, battle.difficulty, ctx.balance).attack
}
