// 戦闘画面に出すものを、保存データから決める純粋関数（design.md 4.3〜4.13、M3 の 2.4・2.5）。
// 吹き出しは1度に1つ。優先順位：危険時の案内 ＞ ボスの ためる攻撃の案内（M15 の D2）＞ いやしの説明 ＞
// チュートリアル（T1〜T3）＞ ★の意味（T4）＞ はじめての満タン（T5）＞ 新しい呪文の案内（D25、M9 の D9）。
// 「つよい こうげきが くる！」の札は吹き出しと別に、ためている間ずっと出す。
// 画面が出した説明は、seenTips に画面の ID で記録する（D24）。その判定は visibleTipIds が1か所で行う。

import type { BattleState, GameEvent, GenreOption, RunState, Save } from '../../data/saveSchema.ts'
import type { Monster, Question } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import { isHpDanger, isWeaknessKnown, playerStatus, spellsLearnedOnWin } from '../../game/save.ts'
import { canCast, canPrepareSpecial, healAmount, shieldAdvised } from '../../game/spells.ts'
import { isLastStage, isRareMonster, isStageClearScene, stageAt } from '../../game/stages.ts'
import {
  ATTACK_SPELL_IDS,
  type AttackKind,
  type GenreId,
  type PreparedKind,
  type SpellId,
  type Stars,
} from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say, type TextEntry } from '../../text/entry.ts'
import { GENRE_TEXT } from '../../text/names.ts'
import { SPELL_HINT, TIPS, TUTORIAL } from '../../text/tips.ts'

/** 画面が seenTips に記録する説明の ID */
export const UI_TIP = {
  healIntroShown: 'ui:healIntroShown',
  /** T3「じゃくてん…2ばい」（弱点にはじめて正解した結果表示で1回だけ。チュートリアル戦に限らない） */
  weaknessDouble: 'ui:weaknessDouble',
  /** T4「★が 多いほど 難しいけど 強い 攻撃」（M9 の D9） */
  starMeaning: 'ui:starMeaning',
  /** T5 はじめてゲージが満タン（M9 の D9） */
  specialFull: 'ui:specialFull',
  spellLearned: (spell: SpellId) => `ui:spell:${spell}`,
  spellHint: (spell: SpellId) => `ui:spellHint:${spell}`,
  /** はじめてのステージクリアで「HP と MP が元に戻る」（M13 の D4） */
  stageClear: 'ui:stageClear',
  /** ボスが はじめて ためたときの案内（たてなし／たてあり。M15 の D2） */
  chargeIntro: 'ui:chargeIntro',
  chargeShield: 'ui:chargeShield',
} as const

/** step が出す、いやしの説明のきっかけ（TIP_IDS） */
const HEAL_INTRO = 'healIntro'

export type BubbleId =
  | 'danger'
  | 'dangerNoMp'
  | 'dangerCharge'
  | 'chargeIntro'
  | 'chargeShield'
  | 'healIntro'
  | 'tutorialChooseWeakness'
  | 'tutorialCorrectAttacks'
  | 'tutorialWeaknessDouble'
  | 'tutorialStarMeaning'
  | 'specialFull'
  | 'spellHintMiyaburu'
  | 'spellHintFutatsukeshi'
  | 'spellHintHinotama'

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
 * 光らせるもの。危険時・いやしの説明は［じゅもん］を光らせる（ショートカットはなくした。V4）。
 * stars：ジャンルのボタンの★（T4）、special：［ひっさつ］（T5）
 */
export type Highlight =
  | 'spells'
  | 'weaknessField'
  | 'stars'
  | 'special'
  | { readonly genre: GenreId }
  | null

export type SpellButton = {
  readonly spell: SpellId
  readonly castable: boolean
  /** 押せない理由（押せるなら null） */
  readonly reason: TextEntry | null
  readonly mpCost: number
  /** ［じゅもん］の段（たすける／こうげき。M7 の D4） */
  readonly group: 'support' | 'attack'
}

export type GenreButton = {
  readonly genre: GenreId
  readonly stars: Stars | null
  /** 判明している弱点のジャンル */
  readonly isWeakness: boolean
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
  readonly weakness: boolean
}

/** ひっさつ のゲージと［ひっさつ］のボタン（M7 の D13） */
export type SpecialView = {
  readonly gauge: number
  readonly gaugeMax: number
  readonly prepared: PreparedKind | null
  /** 今［ひっさつ］を押せる（ジャンル選択で満タン、ため の枠が空き） */
  readonly canPrepare: boolean
  /**
   * ［ひっさつ］のボタンの状態（M9 の D8）：ready（押せる）、charged（ためた）、off（押しても ためない）。
   * off のとき押したら reason を1行出す（出題中なら「ジャンルを えらぶ まえに つかえるよ」）
   */
  readonly button: 'ready' | 'charged' | 'off'
  readonly reason: TextEntry | null
  /** 光らせない（チュートリアル戦では案内しないので、満タンでも光らせない。M9 の D9） */
  readonly quiet: boolean
}

export type BattleView = {
  readonly monster: Monster
  readonly battle: BattleState
  readonly run: RunState
  readonly weakness: GenreId | null
  readonly player: {
    readonly name: string
    readonly level: number
    readonly hp: number
    readonly maxHp: number
    readonly mp: number
    readonly maxMp: number
  }
  readonly combo: number
  readonly special: SpecialView
  readonly danger: boolean
  /** ボスが ためている（次の敵の番は つよい こうげき。M15 の D2） */
  readonly charging: boolean
  /** まもりのたてが立っている */
  readonly shield: boolean
  /** 相手がエリアのレアモンスター（戦闘中、まわりに金のきらめき。M16 の D3） */
  readonly rare: boolean
  /** 光らせる呪文（シートの中。新しい呪文の案内・危険時・ためる攻撃の案内） */
  readonly glowSpell: SpellId | null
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
  /** 習得した呪文（たすける の段が先、こうげき の段が後。いやし は先頭） */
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

function spellReason(save: Save, spell: SpellId, ctx: GameContext): TextEntry | null {
  if (canCast(save, spell, ctx)) return null
  const run = save.run
  const battle = run?.battle
  if (run === null || battle === null || battle === undefined) return BATTLE.reasonNotNow
  if (battle.phase !== 'selectGenre' && battle.phase !== 'question') return BATTLE.reasonNotNow
  if (run.mp < ctx.balance.spells[spell].mpCost) return BATTLE.reasonMp
  if (spell === 'iyashi') return BATTLE.reasonHpFull
  if (spell === 'miyaburu') return BATTLE.reasonKnown
  if (spell === 'futatsukeshi') {
    if (battle.phase === 'selectGenre') return BATTLE.reasonQuestionOnly
    if ((battle.current?.removed.length ?? 0) > 0) return BATTLE.reasonUsed
  }
  if (spell === 'hinotama') {
    if (battle.phase !== 'selectGenre') return BATTLE.reasonSelectOnly
    if (battle.prepared !== null) return BATTLE.reasonPrepared
  }
  if (spell === 'yobinaoshi' || spell === 'mamorinotate') {
    if (battle.phase !== 'selectGenre') return BATTLE.reasonSelectOnly
    if (battle.isTutorial) return BATTLE.reasonNotNow
    if (spell === 'yobinaoshi' && battle.rerolled) return BATTLE.reasonUsed
    if (spell === 'yobinaoshi') return BATTLE.reasonFewGenres
    if (battle.shield) return BATTLE.reasonShieldUp
  }
  return BATTLE.reasonNotNow
}

/** いやしが むだなく効く HP か（回復量の分だけ減っている。4.13 のいやしの説明と同じ考え方） */
function healIsWorthIt(save: Save, run: RunState, ctx: GameContext): boolean {
  const { maxHp } = playerStatus(save, ctx.balance)
  return run.hp <= maxHp - healAmount(maxHp, ctx.balance)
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
  ctx: GameContext,
): Shown {
  const seen = save.tutorial.seenTips
  const { spells } = playerStatus(save, ctx.balance)
  const place: Bubble['place'] = battle.phase === 'selectGenre' ? 'message' : 'enemy'
  // たてを勧めるのは、唱えた後も いやし の分の MP が残るときだけ（sim のボットと同じ判断）
  const canShield = shieldAdvised(save, ctx)

  // 1. 危険時の案内（毎回）。ボスが ためていて たてを勧められるなら、たてを勧める（M15 の D2）
  if (isHpDanger(save, ctx)) {
    if (battle.charging && canShield) {
      return {
        bubble: bubble('dangerCharge', say(BATTLE.dangerCharge), place, null),
        highlight: 'spells',
        glow: 'mamorinotate',
      }
    }
    const canHeal = spells.includes('iyashi') && run.mp >= ctx.balance.spells.iyashi.mpCost
    return canHeal
      ? {
          bubble: bubble('danger', say(BATTLE.danger), place, null),
          highlight: 'spells',
          glow: 'iyashi',
        }
      : { bubble: bubble('dangerNoMp', say(BATTLE.dangerNoMp), place, null), highlight: null }
  }

  // 1.5 ボスが はじめて ためたジャンル選択（1回ずつ。M15 の D2）。たてを唱えられれば たて、
  // たてを覚えていなければ いやし で そなえる案内
  if (battle.phase === 'selectGenre' && battle.charging && !battle.shield) {
    if (canShield && !seen.includes(UI_TIP.chargeShield)) {
      return {
        bubble: bubble('chargeShield', say(BATTLE.chargeShield), place, UI_TIP.chargeShield),
        highlight: 'spells',
        glow: 'mamorinotate',
      }
    }
    if (!spells.includes('mamorinotate') && !seen.includes(UI_TIP.chargeIntro)) {
      // いやし を勧めるのは、むだなく効く HP のときだけ（4.13。満タン近くで MP を使い切らせない。M16 の計画レビューの必須）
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

  // 3. チュートリアル（T1〜T4。D25）
  if (battle.isTutorial) {
    const weakness = monster.weakness
    if (battle.phase === 'selectGenre' && !battle.weaknessHit) {
      if (battle.genreOptions.some((o) => o.genre === weakness)) {
        const text = say(TUTORIAL.chooseWeakness, { genre: say(GENRE_TEXT[weakness].name) })
        return {
          bubble: bubble('tutorialChooseWeakness', text, place, null),
          highlight: { genre: weakness },
        }
      }
    }
    if (battle.phase === 'question' && battle.questionCount === 1) {
      return {
        bubble: bubble('tutorialCorrectAttacks', say(TUTORIAL.correctAttacks), place, null),
        highlight: null,
      }
    }
  }

  // T3：弱点にはじめて正解した結果表示（1回だけ。チュートリアル戦で弱点に当てなかった子にも出す）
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

  // T4：★の意味（弱点にはじめて正解した後の、はじめてのジャンル選択。チュートリアル戦で弱点に当てなかった子は、
  // 次の戦闘の最初のジャンル選択。★の先出しがオフなら出さない。M9 の D9）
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

  // T5：はじめてゲージが満タン（チュートリアル戦では案内しない。plan-v0.2 2章）
  if (
    battle.phase === 'selectGenre' &&
    !battle.isTutorial &&
    !seen.includes(UI_TIP.specialFull) &&
    canPrepareSpecial(save, ctx)
  ) {
    return {
      bubble: bubble('specialFull', say(TIPS.specialFull), place, UI_TIP.specialFull),
      highlight: 'special',
    }
  }

  // 4. 新しい呪文の案内（D26）。ひのたま は、覚えたイベントではなく「習得済みで未読」で出す（M7 の D14）
  const hints: readonly { spell: SpellId; when: BattleState['phase']; id: BubbleId }[] = [
    { spell: 'miyaburu', when: 'selectGenre', id: 'spellHintMiyaburu' },
    { spell: 'futatsukeshi', when: 'question', id: 'spellHintFutatsukeshi' },
    { spell: 'hinotama', when: 'selectGenre', id: 'spellHintHinotama' },
  ]
  for (const { spell, when, id } of hints) {
    const hint = SPELL_HINT[spell]
    const tipId = UI_TIP.spellHint(spell)
    if (hint === undefined || seen.includes(tipId) || !canCast(save, spell, ctx)) continue
    if (battle.phase !== when) continue
    return { bubble: bubble(id, say(hint), place, tipId), highlight: 'spells', glow: spell }
  }
  return { bubble: null, highlight: null }
}

function genreButtons(options: readonly GenreOption[], weakness: GenreId | null): GenreButton[] {
  return options.map((o) => ({
    genre: o.genre,
    stars: o.stars ?? null,
    isWeakness: weakness !== null && o.genre === weakness,
  }))
}

/** 戦闘画面の見え方。戦闘中でなければ null */
export function battleView(save: Save, ctx: GameContext): BattleView | null {
  const run = save.run
  const battle = run?.battle
  if (run === null || battle === null || battle === undefined) return null
  const monster = ctx.index.monsterById.get(battle.monsterId)
  if (monster === undefined) return null
  const status = playerStatus(save, ctx.balance)
  const weakness = isWeaknessKnown(save, monster.id) ? monster.weakness : null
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
  const attackSpells: readonly SpellId[] = ATTACK_SPELL_IDS
  const spellButtons: SpellButton[] = status.spells
    .map(
      (spell): SpellButton => ({
        spell,
        castable: canCast(save, spell, ctx),
        reason: spellReason(save, spell, ctx),
        mpCost: ctx.balance.spells[spell].mpCost,
        group: attackSpells.includes(spell) ? 'attack' : 'support',
      }),
    )
    .sort((a, b) => (a.group === b.group ? 0 : a.group === 'support' ? -1 : 1))
  const { bubble: shown, highlight, glow } = bubbleOf(save, run, battle, monster, ctx)
  const canPrepare = canPrepareSpecial(save, ctx)
  const gaugeMax = ctx.balance.special.gaugeMax
  const specialButton: SpecialView['button'] =
    battle.prepared === 'special' ? 'charged' : canPrepare ? 'ready' : 'off'
  const specialReason: TextEntry | null =
    specialButton !== 'off'
      ? null
      : run.gauge < gaugeMax
        ? BATTLE.specialNotFull
        : battle.prepared !== null
          ? BATTLE.reasonPrepared
          : BATTLE.specialNotNow
  return {
    monster,
    battle,
    run,
    weakness,
    player: {
      name: save.profile.name,
      level: status.level,
      hp: run.hp,
      maxHp: status.maxHp,
      mp: run.mp,
      maxMp: status.maxMp,
    },
    combo: run.combo,
    special: {
      gauge: run.gauge,
      gaugeMax,
      prepared: battle.prepared,
      canPrepare,
      button: specialButton,
      reason: specialReason,
      quiet: battle.isTutorial,
    },
    danger: isHpDanger(save, ctx),
    charging: battle.charging,
    shield: battle.shield,
    rare: (() => {
      const area = ctx.index.areaById.get(run.areaId)
      return area !== undefined && isRareMonster(area, monster.id)
    })(),
    glowSpell: glow ?? null,
    genres: battle.phase === 'selectGenre' ? genreButtons(battle.genreOptions, weakness) : [],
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
                    weakness: attack.weakness,
                  },
          }
        : null,
    progress: {
      defeated: run.defeatedCount,
      stages: (() => {
        const area = ctx.index.areaById.get(run.areaId)
        return (area === undefined ? undefined : stageAt(area, run.stageIndex))?.zakoCount ?? 0
      })(),
      lastStage: (() => {
        const area = ctx.index.areaById.get(run.areaId)
        return area === undefined || isLastStage(area, run.stageIndex)
      })(),
      isBoss: battle.isBoss,
    },
    spells: spellButtons,
    bubble: shown,
    highlight,
  }
}

/**
 * 今の画面に出ている、seenTips に記録する説明の ID（D24）。画面と reducer の両方がこれを使う。
 * 戦闘中は吹き出し、勝利・敗北の画面では覚えた呪文の説明。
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

/** ひのたま の強さ（「ダメージ +2」「ダメージ 2倍」。呪文のシートと唱えたときの文に入れる） */
export function hinotamaBoost(balance: GameContext['balance']): string {
  const h = balance.spells.hinotama
  return h.effect === 'plus'
    ? say(BATTLE.hinotamaPlus, { n: h.plus })
    : say(BATTLE.hinotamaDouble, { n: h.multiplier })
}
