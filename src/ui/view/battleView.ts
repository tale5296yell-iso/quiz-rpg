// 戦闘画面に出すものを、保存データから決める純粋関数（design.md 4.3〜4.13、M3 の 2.4・2.5、M19 の D11・D12）。
// 吹き出しは1度に1つ。優先順位：危険時の案内 ＞ ボスの ためる攻撃の案内（M15 の D2）＞ いやしの説明 ＞
// チュートリアル（T1〜T3）＞ ★の意味（T4）＞ 仲間の スキルの初回（T5 の後継）＞ 新しい いそ の スキルの案内（D25）。
// 「つよい こうげきが くる！」の札は吹き出しと別に、ためている間ずっと出す。
// 画面が出した説明は、seenTips に画面の ID で記録する（D24）。その判定は visibleTipIds が1か所で行う。

import type { BattleState, GameEvent, RunState, Save } from '../../data/saveSchema.ts'
import type { Monster, Question } from '../../data/schema.ts'
import { guardState } from '../../game/allyGuard.ts'
import { supportGroup, usedSupport } from '../../game/allySupport.ts'
import { isTimedEffect } from '../../game/battleEffects.ts'
import { breakCharge, breakLimit, hasBossBreak } from '../../game/bossBreak.ts'
import type { GameContext } from '../../game/context.ts'
import { retryBoostActive, turnChainBonus } from '../../game/damage.ts'
import { battleMaxHp, isChargeTurn, sweepComing } from '../../game/enemy.ts'
import { enemyIntent } from '../../game/enemyIntent.ts'
import { activeFavorites, companionInfo, isFainted, isPassiveSkill } from '../../game/party.ts'
import {
  dangerMemberIds,
  isFavoriteKnown,
  isHpDanger,
  isWeaknessKnown,
  spellsLearnedOnWin,
} from '../../game/save.ts'
import { visiblePanels } from '../../game/shufflePanel.ts'
import { isEnduring, pausesOnBoost, type SkillBlock, skillStatus } from '../../game/skills.ts'
import {
  anyoneHurt,
  canCast,
  healAmount,
  isPerStageSpell,
  learnedSpellsOf,
  lowestOptionStars,
  shieldAdvised,
  soupTarget,
  spellCooldownOf,
  spellWaitAfterCast,
  wakeaiStatus,
  wakeaiTransfer,
} from '../../game/spells.ts'
import { isRareMonster, isStageClearScene, runHasBoss } from '../../game/stages.ts'
import {
  type AttackKind,
  type CompanionSkillId,
  type GenreId,
  type PreparedKind,
  SPELL_IDS,
  type SpellId,
  type Stars,
} from '../../game/types.ts'
import { skillNameOf, skillNoteOf, skillRuleOf } from '../../text/allyArts.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { COMPANION_SKILL_TEXT, GENRE_TEXT, preparedSkillOf } from '../../text/names.ts'
import { SKILL_BATTLE } from '../../text/partySkills.ts'
import { SPELL_HINT, TIPS, TUTORIAL } from '../../text/tips.ts'
import { levelAttackRate, rateText } from './attackView.ts'
import { type SkillChange, skillChanges, spellPreview } from './skillPreviewView.ts'

/** 画面が seenTips に記録する説明の ID */
export const UI_TIP = {
  healIntroShown: 'ui:healIntroShown',
  /** T3「じゃくてん…2ばい」（弱点にはじめて正解した結果表示で1回だけ。チュートリアル戦に限らない） */
  weaknessDouble: 'ui:weaknessDouble',
  /** T4「★が 多いほど 難しいけど 強い 攻撃」（M9 の D9） */
  starMeaning: 'ui:starMeaning',
  bossBreak: 'ui:bossBreak',
  /** T5 の後継：はじめて仲間の スキルが使えるようになった（M19 の D12） */
  skillFirst: 'ui:skillFirst',
  /** 仲間が はじめて気絶した（M20。1回だけ） */
  faintFirst: 'ui:faintFirst',
  spellLearned: (spell: SpellId) => `ui:spell:${spell}`,
  spellHint: (spell: SpellId) => `ui:spellHint:${spell}`,
  /** はじめてのステージクリアで「HP が元に戻る」（M13 の D4） */
  stageClear: 'ui:stageClear',
  /** ためた 金の はねの使い道（2回目のステージクリア。M21 の D4） */
  featherFirst: 'ui:featherFirst',
  /** 修行できるようになった（ぬしに勝った後の地図。M21 の D4） */
  trainingOpen: 'ui:trainingOpen',
  /** ボスが はじめて ためたときの案内（たてなし／たてあり。M15 の D2） */
  chargeIntro: 'ui:chargeIntro',
  chargeShield: 'ui:chargeShield',
} as const

/** step が出す、いやしの説明のきっかけ（TIP_IDS） */
const HEAL_INTRO = 'healIntro'

export type BubbleId =
  | 'danger'
  | 'dangerCharge'
  | 'bossBreak'
  | 'chargeIntro'
  | 'chargeShield'
  | 'healIntro'
  | 'tutorialChooseWeakness'
  | 'tutorialCorrectAttacks'
  | 'tutorialWeaknessDouble'
  | 'tutorialStarMeaning'
  | 'skillFirst'
  | 'faintFirst'
  | 'spellHintMiyaburu'
  | 'spellHintFutatsukeshi'
  | 'spellHintBetsunomichi'
  | 'spellHintAttakasupu'
  | 'spellHintSaabisu'
  | 'spellHintKoutai'
  | 'spellHintErabiboshi'
  | 'spellHintShionoaizu'

export type Bubble = {
  readonly id: BubbleId
  /** ふりがな記法つき */
  readonly text: string
  /** 出す場所。出題中は問題文に重ねず、敵の欄に重ねる（2.4） */
  readonly place: 'message' | 'enemy'
  /** seenTips に記録する ID（毎回出す案内は null） */
  readonly tipId: string | null
}

/**
 * 光らせるもの。spells：［スキル］、stars：ジャンルのボタンの★（T4）、member：仲間の顔（スキルの初回）
 */
export type Highlight = 'spells' | 'weaknessField' | 'stars' | { readonly genre: GenreId } | null

/** いそ の スキルのボタン（M19 の D6。クールタイムは答えた回数で減る） */
export type SpellButton = {
  readonly spell: SpellId
  readonly castable: boolean
  /** 押せない理由（押せるなら null。ふりがな記法つき） */
  readonly reason: string | null
  /** あと何回 答えたら使えるか（0 なら待ちなし）と、使った後の待ちの長さ */
  readonly wait: number
  readonly waitMax: number
  /** 1ステージに1回のスキル（こうたい。wait は「使った」の印。待ちの数を出さない。M26） */
  readonly perStage: boolean
  readonly changes?: readonly SkillChange[]
}

/** 仲間の顔の欄（M19 の D11。クールタイムは正解の数で減る） */
export type MemberView = {
  readonly id: string
  readonly monster: Monster
  readonly level: number
  readonly attackRate: string
  readonly hp: number
  readonly maxHp: number
  readonly fainted: boolean
  /** 次の敵の攻撃で倒れうる（HP のバーを赤く） */
  readonly danger: boolean
  readonly favorite: GenreId
  readonly skill: CompanionSkillId
  /** スキルが進化した（Lv25。名前を変えて見せる。M20 の K9） */
  readonly evolved: boolean
  /** スキルの段（名前と説明の数を選ぶ。M24 の D3） */
  readonly tier: number
  readonly skillName: string
  readonly skillNote: string
  readonly skillRule: string | null
  readonly pausePower: number | null
  readonly changes: readonly SkillChange[]
  readonly guarding: boolean
  readonly activeEffect?: string
  readonly wallLeft?: number
  /** 輪の粒：満ちた数と、全部の数（つれているだけで効く子は 0・0） */
  readonly filled: number
  readonly need: number
  /**
   * 仲間の状態。ready（技が満タン）・wait（たまる途中）・charged（発動中）・covering（かばう 中）・
   * enduring（ふんばり中。このターンに ふんばり を使った子。M24 の D2）・fainted（きぜつ）・passive（つれているだけで効く）
   */
  readonly state: 'ready' | 'wait' | 'charged' | 'covering' | 'enduring' | 'fainted' | 'passive'
  /** 今 押して使える */
  readonly usable: boolean
  /** 使えない理由（ふりがな記法つき。使えるなら null） */
  readonly reason: string | null
}

export type GenreButton = {
  /** シャッフルは選ぶまでジャンルを持たない */
  readonly genre: GenreId | null
  readonly stars: Stars | null
  /** 判明している弱点のジャンル */
  readonly isWeakness: boolean
  /** 気絶していない つれている子の得意（＋1） */
  readonly isFavorite: boolean
  /** 判明している敵の得意（−1。N13） */
  readonly isResisted: boolean
  /**
   * れんけい を ためているときの足し（その ジャンルが得意な 気絶していない仲間の数。上限 cap。札の「＋N」。M24 の D2・計画レビュー G3）。
   * れんけい を ためていなければ null
   */
  readonly chainBonus: number | null
}

export type ChoiceButton = {
  readonly text: string
  readonly removed: boolean
  /** 結果表示：正しい選択肢に〇、選んだまちがいに× */
  readonly mark: 'correct' | 'wrong' | null
}

export type AttackSummary = {
  readonly damage: number
  readonly kind: AttackKind
  /** ため を出した仲間の ID（ため でなければ null） */
  readonly by: string | null
  readonly weakness: boolean
  readonly favorite: boolean
  readonly resisted: boolean
}

export type BattleView = {
  readonly monster: Monster
  readonly battle: BattleState
  readonly run: RunState
  readonly weakness: GenreId | null
  /** 判明している敵の得意（N13） */
  readonly enemyFavorite: GenreId | null
  /** 敵の HP のバーの最大（難易度の倍率の後。知恵比べでは勝つのに要る正解の数） */
  readonly enemyMaxHp: number
  readonly bossBreak: {
    readonly charge: number
    readonly limit: number
    readonly multiplier: number
  } | null
  /** 知恵比べ：あと何問 正解で勝つか（知恵比べでなければ null） */
  readonly tutorialLeft: number | null
  readonly playerName: string
  readonly retryRate: string | null
  readonly members: readonly MemberView[]
  readonly combo: number
  /** 次の正解に乗る ため（2ばい・ほしあげ など）と、出した仲間。power は おおにぎわい の今の上乗せの札に使う */
  readonly prepared: {
    readonly kind: PreparedKind
    readonly by: string
    readonly left: number
    readonly power: number
  } | null
  /** かばう を出している仲間 */
  readonly coverBy: string | null
  readonly danger: boolean
  /** ボスが ためている（次の敵の番は つよい こうげき。M15 の D2） */
  readonly charging: boolean
  /** 次の敵の番は ぬしの全体攻撃（予告の札。M19、いその決定 2026-12-11） */
  readonly sweepComing: boolean
  /** 次の敵の番は ぬしが ちからを ためる番（攻撃しない。次の札で、狙われる仲間を出さない） */
  readonly chargeTurnComing: boolean
  /**
   * みとおし で見た、次の敵の番に ねらわれる仲間とダメージの幅（M28。吹き出しの後も、答えるまで顔の札に残す）。
   * みとおし を使っていない・攻撃して こない・たてで防ぐ ときは null
   */
  readonly foreseen: {
    readonly targetIds: readonly string[]
    readonly low: number
    readonly high: number
  } | null
  /** まもりのたてが立っている */
  readonly shield: boolean
  /** 相手がエリアのレアモンスター（戦闘中、まわりに金のきらめき。M16 の D3） */
  readonly rare: boolean
  /** 光らせる いそ の スキル（窓の中。新しいスキルの案内・危険時・ためる攻撃の案内） */
  readonly glowSpell: SpellId | null
  readonly shuffleRate: number
  readonly genres: readonly GenreButton[]
  readonly question: Question | null
  readonly choices: readonly ChoiceButton[]
  readonly result: {
    readonly correct: boolean
    readonly correctChoice: string
    readonly attack: AttackSummary | null
    /** とどめの一撃だった（敵の HP が0。結果表示で倒れた見た目にする。M3 の T2） */
    readonly defeated: boolean
  } | null
  /** ステージの進み具合（倒したザコの数、そのステージのザコの数、ボス戦か、最後のステージか。M3 の T6・M13） */
  readonly progress: {
    readonly defeated: number
    readonly stages: number
    readonly isBoss: boolean
    readonly lastStage: boolean
  }
  /** 覚えた いそ の スキル（知恵比べでは空） */
  readonly spells: readonly SpellButton[]
  readonly bubble: Bubble | null
  readonly highlight: Highlight
}

function findEvent<T extends GameEvent['type']>(
  events: readonly GameEvent[],
  type: T,
): Extract<GameEvent, { type: T }> | undefined {
  return events.find((e): e is Extract<GameEvent, { type: T }> => e.type === type)
}

function spellReason(save: Save, spell: SpellId, ctx: GameContext): string {
  const run = save.run
  const battle = run?.battle
  if (run === null || battle === null || battle === undefined) return say(BATTLE.reasonNotNow)
  if (battle.phase !== 'selectGenre' && battle.phase !== 'question') return say(BATTLE.reasonNotNow)
  const wait = spellCooldownOf(save, spell)
  if (wait > 0 && isPerStageSpell(spell, ctx.balance)) return say(SKILL_BATTLE.reasonUsedThisStage)
  if (wait > 0) return say(BATTLE.spellWaitNote, { n: wait })
  if (spell === 'iyashi') return say(BATTLE.reasonHpFull)
  if (spell === 'miyaburu') return say(BATTLE.reasonKnown)
  if (spell === 'futatsukeshi') {
    if (battle.phase === 'selectGenre') return say(BATTLE.reasonQuestionOnly)
    if ((battle.current?.removed.length ?? 0) > 0) return say(BATTLE.reasonUsed)
  }
  if (spell === 'saabisu' && battle.phase !== 'selectGenre') return say(BATTLE.reasonSelectOnly)
  if (spell === 'shionoaizu') {
    if (battle.phase !== 'selectGenre') return say(BATTLE.reasonSelectOnly)
    if (battle.isTutorial || run.mode !== 'stage') return say(BATTLE.reasonNotNow)
    return say(usedSupport(battle, 'ally', ctx) ? SKILL_BATTLE.allyCutUsed : SKILL_BATTLE.noAllyCut)
  }
  if (spell === 'wakeai') {
    if (battle.phase !== 'selectGenre') return say(BATTLE.reasonSelectOnly)
    if (battle.isTutorial || run.mode !== 'stage') return say(BATTLE.reasonNotNow)
    const { reason } = wakeaiStatus(save, ctx)
    if (reason === 'few') return say(SKILL_BATTLE.reasonShareFew)
    if (reason === 'full')
      return say(anyoneHurt(save, ctx) ? SKILL_BATTLE.reasonShareFull : BATTLE.reasonHpFull)
    if (reason === 'close') return say(SKILL_BATTLE.reasonShareClose)
    return say(BATTLE.reasonNotNow)
  }
  if (spell === 'koutai') {
    // こうたい（M26 の D3）：ジャンルを選ぶ前だけ。修行・知恵比べでは使えない。来られる子が いないと押せない
    if (battle.phase !== 'selectGenre') return say(BATTLE.reasonSelectOnly)
    if (battle.isTutorial || run.mode !== 'stage') return say(BATTLE.reasonNotNow)
    return say(SKILL_BATTLE.reasonNoSwap)
  }
  if (spell === 'erabiboshi') {
    // えらびぼし（M27 の D3）：ジャンルを選ぶ前だけ。修行・知恵比べでは使えない。呼べるジャンルが無いと押せない
    if (battle.phase !== 'selectGenre') return say(BATTLE.reasonSelectOnly)
    if (battle.isTutorial || run.mode !== 'stage') return say(BATTLE.reasonNotNow)
    return say(SKILL_BATTLE.reasonNoOtherGenre)
  }
  if (spell === 'yobinaoshi' || spell === 'mamorinotate') {
    if (battle.phase !== 'selectGenre') return say(BATTLE.reasonSelectOnly)
    if (battle.isTutorial) return say(BATTLE.reasonNotNow)
    if (spell === 'yobinaoshi' && battle.rerolled) return say(BATTLE.reasonUsed)
    if (spell === 'yobinaoshi') return say(BATTLE.reasonFewGenres)
    if (battle.shield) return say(BATTLE.reasonShieldUp)
  }
  return say(BATTLE.reasonNotNow)
}

/** ジャンル選択でも出題中でも使える型（それ以外は ジャンルを選ぶ前だけ） */
const ANYTIME_SKILLS: readonly CompanionSkillId[] = [
  'cover',
  'tailwind',
  'iceHeart',
  'shadowHide',
  'guardCircle',
  'waveWall',
  'quickRead',
  'resetSpells',
  'resetAllies',
  'cheer',
  'endure',
  'hearth',
  'revive',
]

/** 仲間の スキルを使えない理由（ふりがな記法つき） */
function skillReason(block: SkillBlock, skill: CompanionSkillId, cooldown: number): string {
  switch (block) {
    case 'conflict':
      return say(SKILL_BATTLE.conflict)
    case 'passive':
      return say(BATTLE.reasonPassive)
    case 'fainted':
      return say(BATTLE.faintedLabel)
    case 'cooldown':
      return say(BATTLE.memberWaitNote, { n: cooldown })
    case 'used':
      return say(BATTLE.reasonUsed)
    case 'slot':
      return say(BATTLE.reasonPrepared)
    case 'noEffect':
      return say(BATTLE.reasonNoEffect)
    case 'noAttack':
      return say(SKILL_BATTLE.reasonNoAttack)
    case 'safe':
      return say(SKILL_BATTLE.reasonSafe)
    case 'enduring':
      return say(SKILL_BATTLE.reasonEnduring)
    case 'noneFainted':
      return say(SKILL_BATTLE.reasonNoneFainted)
    case 'phase':
      // ため の型・とくいよび は、ジャンルを選ぶ前だけ
      return ANYTIME_SKILLS.includes(skill)
        ? say(BATTLE.reasonNotNow)
        : say(BATTLE.reasonSelectOnly)
    case 'tutorial':
      return say(BATTLE.reasonNotNow)
  }
}

/**
 * あったか スープ の効き目が大きいか（案内を出す条件。M24 の実装レビュー）：回復する子の HP が最大の半分以下か、
 * 次の攻撃で倒れうる（dangerMemberIds）とき
 */
export function soupIsWorthIt(save: Save, ctx: GameContext): boolean {
  const target = soupTarget(save, ctx)
  if (target === null) return false
  const hp = target.maxHp - target.healed
  return hp * 2 <= target.maxHp || dangerMemberIds(save, ctx).includes(target.id)
}

/** いやしが むだなく効く HP の子がいるか（回復量の分だけ減っている。4.13 のいやしの説明と同じ考え方） */
function healIsWorthIt(save: Save, run: RunState, ctx: GameContext): boolean {
  return run.members.some((m) => {
    const info = companionInfo(save, m.id, ctx)
    return (
      info !== null && !isFainted(m) && m.hp <= info.maxHp - healAmount(info.maxHp, ctx.balance)
    )
  })
}

function bubble(id: BubbleId, text: string, place: Bubble['place'], tipId: string | null): Bubble {
  return { id, text, place, tipId }
}

type Shown = { bubble: Bubble | null; highlight: Highlight; glow?: SpellId }

/** 吹き出しと、光らせるもの（優先順位どおりに1つだけ） */
function bubbleOf(
  save: Save,
  run: RunState,
  battle: BattleState,
  monster: Monster,
  members: readonly MemberView[],
  ctx: GameContext,
): Shown {
  const seen = save.tutorial.seenTips
  const learned = learnedSpellsOf(save, ctx.balance)
  const place: Bubble['place'] = battle.phase === 'selectGenre' ? 'message' : 'enemy'
  // たてを勧めるのは、たてが使えて、いやし も すぐ使えるときだけ（sim のボットと同じ判断）
  const canShield = shieldAdvised(save, ctx)

  // 0. 仲間が はじめて気絶した後のジャンル選択（1回だけ。敵の上に出す。M20）
  if (
    battle.phase === 'selectGenre' &&
    !seen.includes(UI_TIP.faintFirst) &&
    members.some((m) => m.fainted)
  ) {
    return {
      bubble: bubble('faintFirst', say(TIPS.faintFirst), 'enemy', UI_TIP.faintFirst),
      highlight: null,
    }
  }

  // 1. 危険時の案内（毎回）。ボスが ためていて たてを勧められるなら、たてを勧める（M15 の D2）
  if (isHpDanger(save, ctx)) {
    if (!battle.shadowHide && battle.charging && canShield) {
      return {
        bubble: bubble('dangerCharge', say(BATTLE.dangerCharge), place, null),
        highlight: 'spells',
        glow: 'mamorinotate',
      }
    }
    // 安全な子だけが傷ついている場合も いやし は使えるが、満タンの子の危険は減らせない
    const canHealDanger = members.some((m) => m.danger && m.hp < m.maxHp)
    return canHealDanger && canCast(save, 'iyashi', ctx)
      ? {
          bubble: bubble('danger', say(BATTLE.danger), place, null),
          highlight: 'spells',
          glow: 'iyashi',
        }
      : // 危ない子を回復できないときは、HP の赤と警告の札だけ出す（いその指摘 2026-12-12）
        { bubble: null, highlight: null }
  }

  // 1.5 ボスが はじめて ためたジャンル選択（1回ずつ。M15 の D2）
  if (battle.phase === 'selectGenre' && !battle.shadowHide && battle.charging && !battle.shield) {
    if (canShield && !seen.includes(UI_TIP.chargeShield)) {
      return {
        bubble: bubble('chargeShield', say(BATTLE.chargeShield), place, UI_TIP.chargeShield),
        highlight: 'spells',
        glow: 'mamorinotate',
      }
    }
    if (!learned.includes('mamorinotate') && !seen.includes(UI_TIP.chargeIntro)) {
      // いやし を勧めるのは、むだなく効く HP のときだけ（4.13。M16 の計画レビューの必須）
      const healNow = canCast(save, 'iyashi', ctx) && healIsWorthIt(save, run, ctx)
      return healNow
        ? {
            bubble: bubble('chargeIntro', say(BATTLE.chargeIntro), place, UI_TIP.chargeIntro),
            highlight: 'spells',
            glow: 'iyashi',
          }
        : {
            bubble: bubble('chargeIntro', say(BATTLE.chargeBrace), place, UI_TIP.chargeIntro),
            highlight: null,
          }
    }
  }

  // 2. いやしの説明（step が healIntro を出した後の、次のジャンル選択。D3）
  if (
    battle.phase === 'selectGenre' &&
    seen.includes(HEAL_INTRO) &&
    !seen.includes(UI_TIP.healIntroShown) &&
    canCast(save, 'iyashi', ctx)
  ) {
    return {
      bubble: bubble('healIntro', say(TIPS.healIntro), place, UI_TIP.healIntroShown),
      highlight: 'spells',
    }
  }

  // 3. チュートリアル（知恵比べ。T1・T2。D25・M19 の D9）
  if (battle.isTutorial) {
    const weakness = monster.weakness
    if (battle.phase === 'selectGenre' && !battle.weaknessHit) {
      if (visiblePanels(battle).some((o) => o.genre === weakness)) {
        const text = say(TUTORIAL.chooseWeakness, { genre: say(GENRE_TEXT[weakness].name) })
        return {
          bubble: bubble('tutorialChooseWeakness', text, place, null),
          highlight: { genre: weakness },
        }
      }
    }
    if (battle.phase === 'question' && battle.questionCount === 1) {
      const text = say(TUTORIAL.correctAttacks, { n: ctx.balance.tutorial.correctToWin })
      return { bubble: bubble('tutorialCorrectAttacks', text, place, null), highlight: null }
    }
  }

  // T3：弱点にはじめて正解した結果表示（1回だけ）
  if (
    battle.phase === 'result' &&
    findEvent(save.events, 'playerAttack')?.weakness === true &&
    !seen.includes(UI_TIP.weaknessDouble)
  ) {
    return {
      bubble: bubble(
        'tutorialWeaknessDouble',
        say(TUTORIAL.weaknessDouble),
        'enemy',
        UI_TIP.weaknessDouble,
      ),
      highlight: 'weaknessField',
    }
  }

  // 最初のぬし戦のジャンル選択で既存の案内欄を使う。危険・防御の案内が先。
  if (
    hasBossBreak(battle) &&
    battle.phase === 'selectGenre' &&
    battle.questionCount === 0 &&
    !seen.includes(UI_TIP.bossBreak)
  ) {
    return {
      bubble: bubble(
        'bossBreak',
        say(BATTLE.breakIntro, { n: ctx.balance.bossBreak.highStar }),
        place,
        UI_TIP.bossBreak,
      ),
      highlight: null,
    }
  }

  // T4：★の意味（M9 の D9）
  if (
    battle.phase === 'selectGenre' &&
    !seen.includes(UI_TIP.starMeaning) &&
    battle.genreOptions.some((o) => o.stars !== undefined) &&
    (seen.includes(UI_TIP.weaknessDouble) || !battle.isTutorial)
  ) {
    return {
      bubble: bubble('tutorialStarMeaning', say(TUTORIAL.starMeaning), place, UI_TIP.starMeaning),
      highlight: 'stars',
    }
  }

  // T5 の後継：はじめて仲間の スキルが使えるようになったジャンル選択（M19 の D12）
  const firstUsable = members.find((m) => m.usable)
  if (
    battle.phase === 'selectGenre' &&
    !battle.isTutorial &&
    !seen.includes(UI_TIP.skillFirst) &&
    firstUsable !== undefined
  ) {
    return {
      bubble: bubble('skillFirst', say(TIPS.skillFirst), place, UI_TIP.skillFirst),
      highlight: null,
    }
  }

  // 4. 新しい いそ の スキルの案内（D26）
  // あったか スープ は、効き目が大きいときだけ案内する（いやし の healIsWorthIt と同じ考え。M24 の実装レビュー）
  const hints: readonly {
    spell: SpellId
    when: BattleState['phase']
    id: BubbleId
    worth?: () => boolean
  }[] = [
    { spell: 'miyaburu', when: 'selectGenre', id: 'spellHintMiyaburu' },
    { spell: 'futatsukeshi', when: 'question', id: 'spellHintFutatsukeshi' },
    { spell: 'betsunomichi', when: 'question', id: 'spellHintBetsunomichi' },
    {
      spell: 'attakasupu',
      when: 'selectGenre',
      id: 'spellHintAttakasupu',
      worth: () => soupIsWorthIt(save, ctx),
    },
    // サービス もんだい（M25 の D3）：簡単な候補（★1）が無い ジャンル選択で1回
    {
      spell: 'saabisu',
      when: 'selectGenre',
      id: 'spellHintSaabisu',
      worth: () => (lowestOptionStars(save) ?? 0) >= ctx.balance.spells.saabisu.hintMinStars,
    },
    // こうたい（M26 の D3）：気絶した子がいる ジャンル選択で1回
    {
      spell: 'koutai',
      when: 'selectGenre',
      id: 'spellHintKoutai',
      worth: () => run.members.some(isFainted),
    },
    // えらびぼし（M27 の D3）：分かっている弱点も、仲間の得意も 候補に無い ジャンル選択で1回
    {
      spell: 'erabiboshi',
      when: 'selectGenre',
      id: 'spellHintErabiboshi',
      worth: () => {
        const weakness = isWeaknessKnown(save, monster.id) ? monster.weakness : null
        const favorites = activeFavorites(run.members, ctx)
        return !visiblePanels(battle).some(
          (o) => o.genre !== null && (o.genre === weakness || favorites.includes(o.genre)),
        )
      },
    },
    { spell: 'shionoaizu', when: 'selectGenre', id: 'spellHintShionoaizu' },
  ]
  for (const { spell, when, id, worth } of hints) {
    const hint = SPELL_HINT[spell]
    const tipId = UI_TIP.spellHint(spell)
    if (hint === undefined || seen.includes(tipId) || !canCast(save, spell, ctx)) continue
    if (battle.phase !== when) continue
    if (worth !== undefined && !worth()) continue
    return { bubble: bubble(id, say(hint), place, tipId), highlight: 'spells', glow: spell }
  }
  return { bubble: null, highlight: null }
}

function genreButtons(
  battle: BattleState,
  weakness: GenreId | null,
  favorites: readonly GenreId[],
  enemyFavorite: GenreId | null,
  chainOf: (genre: GenreId) => number | null,
): GenreButton[] {
  return visiblePanels(battle).map((o) => ({
    genre: o.genre,
    stars: o.stars ?? null,
    isWeakness: weakness !== null && o.genre === weakness,
    isFavorite: o.genre !== null && favorites.includes(o.genre),
    isResisted: enemyFavorite !== null && o.genre === enemyFavorite,
    chainBonus: o.genre === null ? null : chainOf(o.genre),
  }))
}

/**
 * れんけい の候補の札の「＋N」（M24 の D2・計画レビュー G3）：その ジャンルが得意な 気絶していない仲間の数（上限 cap）。
 * れんけい を ためていなければ null。正解したときの足し（damage.ts の partyAttack）と同じ数え方
 */
export function chainBonusOf(
  run: RunState,
  battle: BattleState,
  genre: GenreId,
  ctx: GameContext,
): number | null {
  const prepared = battle.prepared
  if (prepared?.kind !== 'chain') return null
  return turnChainBonus(run, battle, genre, ctx)
}

/** びっくり箱は、再開後も札に抽選結果の「2倍」「星上げ」を出す。 */
export function preparedNameOf(
  members: BattleView['members'],
  prepared: BattleView['prepared'],
): string | undefined {
  if (!prepared) return undefined
  const owner = members.find((m) => m.id === prepared.by)
  return owner?.skill === 'surpriseBox'
    ? skillName(preparedSkillOf(prepared.kind))
    : owner?.skillName
}

/**
 * おおにぎわい の ため の札の「＋N」（M25 の D2）：次の正解で 仲間1匹ずつに足す今の上乗せ。
 * おおにぎわい でなければ null（色だけで示さず、数を字で出す）
 */
export function preparedPlusOf(
  prepared: { readonly kind: PreparedKind; readonly power: number } | null | undefined,
): number | null {
  return prepared?.kind === 'oonigiwai' ? prepared.power : null
}

/**
 * ため の札の名前の後ろ（M25 の D2）：おおにぎわい は今の上乗せ「＋N」、ほかは残りが2回以上なら「あと n回」。
 * おおにぎわい は、上乗せの数のほうが大事で、札が長くなるので「あと n回」を出さない
 */
export function preparedChipSuffix(left: number, plus: number | null): string {
  if (plus !== null) return ` ${say(SKILL_BATTLE.preparedPlus, { n: String(plus) })}`
  return left > 1 ? ` ${say(BATTLE.preparedLeft, { n: String(left) })}` : ''
}

/**
 * 敵の攻撃で「ふんばった！」を出す子（M24 の D2）：battle は攻撃の前の戦闘（その ターンに ふんばり を使っていたか）、
 * before は攻撃の前の顔ぶれ（HP）、hits は enemyAttack の1匹ずつ。ふんばり が無ければ HP 0 になった
 * （受けた量 ≧ 攻撃の前の HP）のに、HP が残った子だけ（雪の砦も含む）（顔ぶれに当たった順。新しい欄は足さず、前の状態から出す）
 */
export function enduredIds(
  battle: BattleState | null,
  before: readonly { readonly id: string; readonly hp: number }[],
  hits: readonly { readonly targetId: string; readonly damage: number; readonly hpAfter: number }[],
  ctx: GameContext,
): string[] {
  if (battle === null || !isEnduring(battle, ctx)) return []
  return hits
    .filter((h) => {
      const hp = before.find((m) => m.id === h.targetId)?.hp
      return hp !== undefined && hp > 0 && h.hpAfter > 0 && h.damage >= hp
    })
    .map((h) => h.targetId)
}

/** 顔の欄（つれている順） */
function memberViews(
  save: Save,
  run: RunState,
  battle: BattleState,
  ctx: GameContext,
  fort: boolean,
): MemberView[] {
  const danger = dangerMemberIds(save, ctx)
  const enduring = isEnduring(battle, ctx)
  return run.members.flatMap((m): MemberView[] => {
    const info = companionInfo(save, m.id, ctx)
    if (info === null) return []
    const skill = info.monster.skill
    const effect = isTimedEffect(skill)
      ? battle[skill]
      : skill === 'guardCircle'
        ? run.battle?.cover
        : null
    const activeEffect =
      effect?.by === m.id && (isTimedEffect(skill) || skill === 'guardCircle')
        ? say(SKILL_BATTLE[skill], { n: effect.left })
        : undefined
    const passive = isPassiveSkill(skill)
    const fainted = isFainted(m)
    const status = skillStatus(save, m.id, ctx)
    let reason = status.usable ? null : skillReason(status.reason, skill, m.cooldown)
    if (info.art && !status.usable && status.reason === 'noEffect') {
      const group = supportGroup(skill)
      if (group) {
        const used = usedSupport(battle, group, ctx)
        reason =
          group === 'spell'
            ? say(used ? SKILL_BATTLE.spellCutUsed : SKILL_BATTLE.noSpellCut)
            : say(used ? SKILL_BATTLE.allyCutUsed : SKILL_BATTLE.noAllyCut)
      }
    }
    // ふんばり が効いているターンは、気絶していない全員に「ふんばり中」（ため・かばう の子は その札。M24 の実装レビュー）
    const state: MemberView['state'] = fainted
      ? 'fainted'
      : battle.prepared?.by === m.id && !passive
        ? 'charged'
        : battle.cover?.by === m.id && !passive
          ? 'covering'
          : enduring
            ? 'enduring'
            : passive
              ? 'passive'
              : m.cooldown > 0
                ? 'wait'
                : 'ready'
    return [
      {
        id: m.id,
        monster: info.monster,
        level: info.level,
        attackRate: levelAttackRate(info.level, ctx.balance),
        hp: m.hp,
        maxHp: info.maxHp,
        fainted,
        danger: danger.includes(m.id),
        favorite: info.monster.favorite,
        skill,
        evolved: info.evolved,
        tier: info.tier,
        skillName: skillNameOf(info),
        skillNote: skillNoteOf(info, ctx.balance),
        skillRule: skillRuleOf(info, ctx.balance),
        pausePower:
          !fainted && m.cooldown > 0 && pausesOnBoost(save, m.id, ctx)
            ? (battle.prepared?.power ?? null)
            : null,
        changes: status.usable && info.art ? skillChanges(save, m.id, run, ctx) : [],
        ...(activeEffect && !fainted ? { activeEffect } : {}),
        ...(skill === 'waveWall' && run.battle?.cover?.by === m.id && !fainted
          ? { wallLeft: run.battle.cover.left }
          : {}),
        guarding:
          !fainted && (fort || (info.art?.n === '大きな傘' && battle.skillUsers.includes(m.id))),
        filled: passive ? 0 : info.cooldown - Math.min(m.cooldown, info.cooldown),
        need: passive ? 0 : info.cooldown,
        state,
        usable: status.usable,
        reason,
      },
    ]
  })
}

/**
 * みとおし の予告を顔の札に残すか（M28）。使った直後は残りの数が満タンで、答えると減る。
 * だから「満タンの間」が「使ってから、まだ答えていない間」。ねらいは今の状態から求め直す
 * （使った後に こうたい・かばう で顔ぶれが変われば、札も変わる。enemyIntent.ts）
 */
export function foreseenOf(
  run: RunState,
  battle: BattleState,
  monster: Monster,
  ctx: GameContext,
  save?: Save,
): BattleView['foreseen'] {
  if (battle.isTutorial) return null
  if (
    (run.spellCooldowns.mitooshi ?? 0) <
    (save
      ? spellWaitAfterCast(save, 'mitooshi', ctx.balance)
      : ctx.balance.spells.mitooshi.cooldown)
  )
    return null
  const intent = enemyIntent(run, battle, monster, ctx.balance, save, ctx)
  if (intent.kind !== 'attack' || intent.shielded) return null
  return { targetIds: intent.targetIds, low: intent.low, high: intent.high }
}

/** 顔の札と わけあい の窓で同じ予告を出す。かばう・ふんばり の札を優先するときは出さない。 */
export function aimLabel(m: MemberView, foreseen: BattleView['foreseen']): string | null {
  if (m.fainted || m.state === 'covering' || m.state === 'enduring') return null
  return foreseen?.targetIds.includes(m.id)
    ? say(BATTLE.foreseenLabel, { low: foreseen.low, high: foreseen.high })
    : null
}

export type WakeaiView = {
  readonly amount: number
  readonly from: MemberView
  readonly to: MemberView
  readonly aims: readonly { readonly id: string; readonly name: string; readonly label: string }[]
}

export function wakeaiView(save: Save, view: BattleView, ctx: GameContext): WakeaiView | null {
  if (!view.spells.some((s) => s.spell === 'wakeai' && s.castable)) return null
  const transfer = wakeaiTransfer(save, ctx)
  if (transfer === null) return null
  const from = view.members.find((m) => m.id === transfer.from)
  const to = view.members.find((m) => m.id === transfer.to)
  if (from === undefined || to === undefined) return null
  // 渡す子・受け取る子以外がねらわれることもある
  const aims = view.members.flatMap((m) => {
    const label = aimLabel(m, view.foreseen)
    return label === null ? [] : [{ id: m.id, name: m.monster.name, label }]
  })
  return { amount: transfer.amount, from, to, aims }
}

/** 戦闘画面の見え方。戦闘中でなければ null */
export function battleView(save: Save, ctx: GameContext): BattleView | null {
  const run = save.run
  const battle = run?.battle
  if (run === null || battle === null || battle === undefined) return null
  const monster = ctx.index.monsterById.get(battle.monsterId)
  if (monster === undefined) return null
  const weakness = isWeaknessKnown(save, monster.id) ? monster.weakness : null
  const enemyFavorite = isFavoriteKnown(save, monster.id) ? monster.favorite : null
  const current = battle.current
  const answered = current?.answered ?? null
  const choices: ChoiceButton[] =
    current === null
      ? []
      : current.choiceOrder.map((text) => ({
          text,
          removed: current.removed.includes(text),
          mark:
            answered === null
              ? null
              : text === current.question.correct
                ? 'correct'
                : text === answered
                  ? 'wrong'
                  : null,
        }))
  const attack = findEvent(save.events, 'playerAttack')
  const learned = learnedSpellsOf(save, ctx.balance)
  const spellButtons: SpellButton[] = battle.isTutorial
    ? []
    : SPELL_IDS.filter((spell) => learned.includes(spell)).map((spell) => {
        const castable = canCast(save, spell, ctx)
        return {
          spell,
          castable,
          reason: castable ? null : spellReason(save, spell, ctx),
          wait: spellCooldownOf(save, spell),
          waitMax: spellWaitAfterCast(save, spell, ctx.balance),
          perStage: isPerStageSpell(spell, ctx.balance),
          ...(castable ? spellPreview(save, spell, run, ctx) : {}),
        }
      })
  // 闇隠れが切れるまでは敵のためを保持し、次の攻撃の予告だけを止める。
  const enemyActs = !battle.shadowHide
  const sweep = enemyActs && sweepComing(monster, battle.enemyTurns, battle.charging, ctx.balance)
  const guard = guardState(save, battle, sweep, ctx)
  // 受け流しの待機中や波の壁では、肩代わりの予告を出さない。
  const shownBattle = guard.skipCover ? { ...battle, cover: null } : battle
  const members = memberViews(save, run, shownBattle, ctx, guard.fort)
  const shown = bubbleOf(save, run, battle, monster, members, ctx)
  const area = ctx.index.areaById.get(run.areaId)
  return {
    monster,
    battle,
    run,
    weakness,
    enemyFavorite,
    bossBreak: hasBossBreak(battle)
      ? {
          charge: breakCharge(run, ctx.balance),
          limit: breakLimit(run, ctx.balance),
          multiplier: ctx.balance.bossBreak.multiplier,
        }
      : null,
    enemyMaxHp: battle.isTutorial
      ? ctx.balance.tutorial.correctToWin
      : battleMaxHp(monster, battle, ctx.balance),
    tutorialLeft: battle.isTutorial ? battle.enemyHp : null,
    playerName: save.profile.name,
    retryRate: retryBoostActive(save, ctx.balance)
      ? rateText(ctx.balance.relief.retryAttackPercent)
      : null,
    members,
    combo: run.combo,
    prepared:
      battle.prepared === null
        ? null
        : {
            kind: battle.prepared.kind,
            by: battle.prepared.by,
            left: battle.prepared.left,
            power: battle.prepared.power,
          },
    // かばう の子が気絶していたら、敵の番では かばわない（run.ts の enemyTurn は気絶した子を除く。実装レビュー）
    coverBy: coverer(shownBattle.cover, members),
    danger: isHpDanger(save, ctx),
    charging: enemyActs && battle.charging,
    sweepComing: sweep,
    chargeTurnComing:
      enemyActs && isChargeTurn(monster, battle.enemyTurns + 1, battle.charging, ctx.balance),
    foreseen: foreseenOf(run, battle, monster, ctx, save),
    shield: battle.shield,
    rare: area !== undefined && isRareMonster(area, monster.id),
    glowSpell: shown.glow ?? null,
    shuffleRate: ctx.balance.shuffleMultiplier,
    genres:
      battle.phase === 'selectGenre'
        ? genreButtons(
            battle,
            weakness,
            battle.isTutorial ? [] : activeFavorites(run.members, ctx),
            enemyFavorite,
            (genre) => chainBonusOf(run, battle, genre, ctx),
          )
        : [],
    question: current?.question ?? null,
    choices,
    result:
      battle.phase === 'result' && current !== null && answered !== null
        ? {
            correct: answered === current.question.correct,
            correctChoice: current.question.correct,
            defeated: battle.enemyHp === 0,
            attack:
              attack === undefined
                ? null
                : {
                    damage: attack.damage,
                    kind: attack.kind,
                    by: attack.by,
                    weakness: attack.weakness,
                    favorite: attack.favorite,
                    resisted: attack.resisted,
                  },
          }
        : null,
    progress: {
      defeated: run.defeatedCount,
      stages: run.zakoIds.length,
      lastStage: area === undefined || runHasBoss(area, run),
      isBoss: battle.isBoss,
    },
    spells: spellButtons,
    bubble: shown.bubble,
    highlight: shown.highlight,
  }
}

/** 仲間の スキルの名前（ふりがな記法つき） */
export function skillName(skill: CompanionSkillId): string {
  return say(COMPANION_SKILL_TEXT[skill].name)
}

/**
 * 今の画面に出ている、seenTips に記録する説明の ID（D24）。画面と reducer の両方がこれを使う。
 * 戦闘中は吹き出し、勝利・敗北の画面では覚えたスキルの説明。
 */
export function visibleTipIds(save: Save, ctx: GameContext): string[] {
  const battle = save.run?.battle
  if (battle === null || battle === undefined) return []
  if (battle.phase === 'won' || battle.phase === 'lost') {
    const area = save.run === null ? undefined : ctx.index.areaById.get(save.run.areaId)
    const stageClear =
      area !== undefined && isStageClearScene(save, area) ? [UI_TIP.stageClear] : []
    return [
      ...spellsLearnedOnWin(save).map((spell) => UI_TIP.spellLearned(spell)),
      ...stageClear,
    ].filter((id) => !save.tutorial.seenTips.includes(id))
  }
  const view = battleView(save, ctx)
  const tipId = view?.bubble?.tipId ?? null
  return tipId === null ? [] : [tipId]
}

/** 敵の番で かばう 仲間（気絶していない子だけ。run.ts の enemyTurn と同じ決め方） */
function coverer(cover: BattleState['cover'], members: readonly MemberView[]): string | null {
  if (cover === null) return null
  return members.some((m) => m.id === cover.by && !m.fainted) ? cover.by : null
}

/** 顔の札の文（ふりがな記法つき） */
export function memberChip(
  m: Pick<MemberView, 'state' | 'usable'> &
    Partial<Pick<MemberView, 'pausePower' | 'guarding' | 'wallLeft' | 'activeEffect'>>,
  wait: number,
  sweepComing: boolean,
  target: 'face' | 'aria' = 'face',
): string {
  // 倍率は問題窓の右上にまとめ、顔の下では繰り返さない。読み上げには誰の状態かを残す。
  if (target === 'aria' && m.pausePower && wait > 0 && m.state !== 'charged') {
    return say(SKILL_BATTLE.pauseChip)
  }
  if (m.activeEffect) return m.activeEffect
  if (m.wallLeft) return say(SKILL_BATTLE.waveWallChip, { n: m.wallLeft })
  if (m.guarding) return say(SKILL_BATTLE.guardChip)
  switch (m.state) {
    case 'fainted':
      return say(BATTLE.faintedLabel)
    case 'charged':
      return target === 'aria' ? say(BATTLE.memberCharged) : ''
    case 'covering':
      // 全体攻撃の予告中は、その子が みんなの分を まとめて受ける
      return sweepComing ? say(BATTLE.coverAllLabel) : say(COMPANION_SKILL_TEXT.cover.name)
    case 'enduring':
      // ふんばり を使ったターン（M24 の D2。色だけで示さない）
      return say(SKILL_BATTLE.enduring)
    case 'passive':
      return ''
    case 'wait':
    case 'ready':
      return wait > 0 ? '' : say(m.usable ? BATTLE.memberReady : BATTLE.memberFull)
  }
}
