// 結果表示・決着の後の「次の札」（M19、いその案 2026-12-11）。
// メッセージの窓の高さは ほかの場面とそろえ、4択の段に1枚の大きな札を出して、押した後に起きることを先に見せる。
// 形は「対決の一列」（デザイナー役のA案。いその決定 2026-12-11）：
//   上段＝見出し（中央）、中段＝左の大きな絵 → 中央の札（矢印・勝ち！）→ 右（狙われる仲間・仲間・進み具合）、
//   下段＝左に一言（ボスまでの残り）、右に「次へ ▼」。
// 札を押しても、窓を押しても次へ進む。ここは中身を決めるだけ（表示は screens/battle/NextCard.tsx）。
// M20 の D17（いその決定 P5）：札を出すのは とどめ（ザコ・ボス・知恵比べの最後）だけ。敵の番・次へ進む・負けは
// bare（札を出さず、4択の段は空けて、右下の「次へ ▼」だけ）。全体攻撃の予告は、ジャンルを選ぶときの窓と敵の番の後の一言で出ている。

import type { VictoryGain } from '../../game/party.ts'
import type { BattlePhase } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { OUTCOME } from '../../text/screens.ts'

/** 札の色：倒した＝金、敵の番＝赤、次へ進む＝青 */
export type NextCardTone = 'win' | 'enemy' | 'go'

/** 中段の左の大きな絵（次へ進むでは、道の終点の絵） */
export type NextCardLead = 'enemy' | 'flag' | 'crown'

/**
 * 中段の中央と右：
 * aim＝敵 → 仲間 の矢印（one＝だれか1匹で破線、all＝全員で実線、cover＝かばう仲間だけ）と狙われる仲間、
 * win＝「勝ち！」の札と仲間の顔、progress＝進み具合の丸、none＝出さない
 */
export type NextCardRow =
  | { readonly kind: 'aim'; readonly aim: 'one' | 'all' | 'cover'; readonly shield: boolean }
  | { readonly kind: 'win' }
  | { readonly kind: 'gain'; readonly gains: readonly VictoryGain[] }
  | { readonly kind: 'progress' }
  | { readonly kind: 'none' }

export type NextCardView = {
  readonly tone: NextCardTone
  readonly lead: NextCardLead
  /** 上段の見出し：押した後に起きること */
  readonly title: string
  readonly row: NextCardRow
  /** 中段の中央の札の文言（狙い・勝ち！） */
  readonly tag: string | null
  /** 下段の左の一言（ボスまでの残り） */
  readonly foot: string | null
  /** 下段の右の ▼ の横の文言 */
  readonly label: string
  /** 札を出さず「次へ ▼」だけ（D17） */
  readonly bare: boolean
  /** ザコへの とどめで、この戦闘で集めた ほしのかけら（D2。0 なら null） */
  readonly shards: number | null
  /** 下段の左の一言の前の絵（ザコへの とどめで、ボスに向かうなら王冠、ステージクリアに向かうなら旗。UI レビュー 2026-12-12） */
  readonly footIcon: 'flag' | 'crown' | null
}

export type NextCardInput = {
  readonly phase: BattlePhase
  /** 結果表示で、とどめの一撃だったか */
  readonly defeated: boolean
  /** 敵の名前（ふりがな記法） */
  readonly monster: string
  /** 次の敵の番の攻撃：sweep＝全体、strong＝ためた後の強い攻撃、charge＝ためる（攻撃しない） */
  readonly incoming: 'normal' | 'sweep' | 'strong' | 'charge'
  /** かばう を出している仲間の名前 */
  readonly coverBy: string | null
  /** まもりのたてが立っている */
  readonly shield: boolean
  /** ボスまでの残りなど、まとめの一言（outcomeView の nextPrompt） */
  readonly prompt: { readonly label: string; readonly info: string | null }
  /** 次はボス戦か（終点の王冠を光らせる） */
  readonly bossNext: boolean
  /** ステージのザコの残り（outcomeView の zakoLeft） */
  readonly left: number | null
  /** 最後のステージ（奥にボスがいる）か。終点が王冠か旗か */
  readonly lastStage: boolean
  /** 知恵比べなら、仲間になるまでの残りの問題の数（敵の番はない） */
  readonly tutorialLeft: number | null
  /** 仲間が全員気絶した（次へで負けに進む。敵の番はない） */
  readonly partyDown: boolean
  /** ザコへの とどめ：つれている子ごとの見込みと、倒した後の残り（outcomeView の zakoWinPreview）。ほかは null */
  readonly zakoWin: {
    readonly gains: readonly VictoryGain[]
    readonly left: number
    /** この戦闘で集めた ほしのかけら（battle.shardsGained。D2） */
    readonly shards: number
  } | null
  /** 珍しいモンスター（見出しを変える） */
  readonly rare: boolean
}

/** 札を出す形の既定（bare でない・かけらなし） */
const BASE = { bare: false, shards: null, footIcon: null } as const

/** 結果表示・決着の後でなければ null。とどめ以外は bare（D17） */
export function nextCard(input: NextCardInput): NextCardView | null {
  const card = fullCard(input)
  if (card === null) return null
  const keep =
    input.phase === 'result' && input.defeated && (card.row.kind !== 'none' || card.tone === 'win')
  return keep ? card : { ...card, bare: true, shards: null, footIcon: null }
}

function fullCard(input: NextCardInput): NextCardView | null {
  const label = say(BATTLE.next)

  if (input.phase === 'result' && input.tutorialLeft !== null) return tutorialCard(input, label)
  // ザコへの とどめ（いその案 2026-12-11）：仲間の顔を真ん中に、顔の下に経験値と上がった Lv。
  // 倒した後のまとめは出さず、この札から次の場面へ進む。左下にステージの残り
  if (input.phase === 'result' && input.defeated && input.zakoWin !== null) {
    const foot = roadTag({ ...input, bossNext: false, left: input.zakoWin.left })
    return {
      tone: 'win',
      lead: 'enemy',
      title: input.rare
        ? say(OUTCOME.rareDefeated)
        : say(BATTLE.defeated, { monster: input.monster }),
      row: { kind: 'gain', gains: input.zakoWin.gains },
      tag: null,
      foot,
      label,
      ...BASE,
      shards: input.zakoWin.shards > 0 ? input.zakoWin.shards : null,
      footIcon: foot === null ? null : input.lastStage ? 'crown' : 'flag',
    }
  }
  if (input.phase === 'result' && input.defeated) {
    return {
      tone: 'win',
      lead: 'enemy',
      title: say(BATTLE.defeated, { monster: input.monster }),
      row: { kind: 'win' },
      tag: say(BATTLE.winTag),
      foot: null,
      label,
      ...BASE,
    }
  }
  if (input.phase === 'result' && input.partyDown) {
    return {
      tone: 'enemy',
      lead: 'enemy',
      title: say(BATTLE.playerDefeated),
      row: { kind: 'none' },
      tag: null,
      foot: null,
      label,
      ...BASE,
    }
  }
  if (input.phase === 'result') return enemyCard(input, label)
  if (input.phase === 'won') {
    // 道のり一列（デザイナー役の再レビューの1案）：旗は道の終点に1つだけ。残りは道の上の札に
    return {
      tone: 'go',
      lead: input.lastStage ? 'crown' : 'flag',
      title: input.prompt.label,
      row: { kind: 'progress' },
      tag: roadTag(input),
      foot: null,
      label,
      ...BASE,
    }
  }
  if (input.phase === 'lost') {
    return {
      tone: 'enemy',
      lead: 'flag',
      title: label,
      row: { kind: 'none' },
      tag: null,
      foot: null,
      label,
      ...BASE,
    }
  }
  return null
}

/** 知恵比べ：敵の番はないので、次の問題へ（残りの数を添える）。最後の正解の後は仲間になる */
function tutorialCard(input: NextCardInput, label: string): NextCardView {
  if (input.defeated) {
    return {
      tone: 'win',
      lead: 'enemy',
      title: say(BATTLE.joinNext, { monster: input.monster }),
      row: { kind: 'none' },
      tag: null,
      foot: null,
      label,
      ...BASE,
    }
  }
  return {
    tone: 'go',
    lead: 'enemy',
    title: say(BATTLE.tutorialNext),
    row: { kind: 'none' },
    tag: null,
    foot: say(BATTLE.tutorialLeft, { n: input.tutorialLeft ?? 0 }),
    label,
    ...BASE,
  }
}

function enemyCard(input: NextCardInput, label: string): NextCardView {
  const monster = input.monster
  // ためる番は攻撃しないので、狙いは出さない
  if (input.incoming === 'charge') {
    return {
      tone: 'enemy',
      lead: 'enemy',
      title: say(BATTLE.enemyTurn, { monster }),
      row: { kind: 'none' },
      tag: null,
      foot: null,
      label,
      ...BASE,
    }
  }
  const title =
    input.incoming === 'sweep'
      ? say(BATTLE.sweep, { monster })
      : input.incoming === 'strong'
        ? say(BATTLE.enemyStrong, { monster })
        : say(BATTLE.enemyAttack, { monster })
  const aim = input.coverBy !== null ? 'cover' : input.incoming === 'sweep' ? 'all' : 'one'
  const tag = input.shield
    ? say(BATTLE.aimShield)
    : aim === 'cover'
      ? say(BATTLE.aimCover, { name: input.coverBy ?? '' })
      : aim === 'all'
        ? say(BATTLE.aimAll)
        : say(BATTLE.aimOne)
  return {
    tone: 'enemy',
    lead: 'enemy',
    title,
    row: { kind: 'aim', aim, shield: input.shield },
    tag,
    foot: null,
    label,
    ...BASE,
  }
}

/** 道の上の札：次がボス・ボスまでの残り・ステージクリアまでの残り（まとめの一言 nextPrompt と同じ決め方） */
function roadTag(input: NextCardInput): string | null {
  if (input.bossNext || (input.lastStage && input.left === 0)) return say(BATTLE.roadBoss)
  if (input.left === null || input.left === 0) return null
  return say(input.lastStage ? BATTLE.roadLeftBoss : BATTLE.roadLeftClear, { n: input.left })
}
