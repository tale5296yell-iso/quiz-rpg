// 結果表示・決着の後の「次の札」（M19、いその案 2026-12-11）。
// メッセージの窓の高さは ほかの場面とそろえ、4択の段に1枚の大きな札を出して、押した後に起きることを先に見せる。
// 見出しだけの札は質素だった（いその指摘）ので、左に大きな絵（敵の顔・旗・王冠）、右に見出しと、
// 敵の番なら「狙われる仲間の顔」、とどめなら「仲間の顔」、次へ進むなら「進み具合の丸」を並べる。
// 札を押しても、窓を押しても次へ進む。ここは中身を決めるだけ（表示は screens/battle/NextCard.tsx）。

import type { BattlePhase } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'

/** 札の色：倒した＝金、敵の番＝赤、次へ進む＝青 */
export type NextCardTone = 'win' | 'enemy' | 'go'

/** 札の左の大きな絵 */
export type NextCardLead = 'enemy' | 'flag' | 'crown'

/**
 * 札の下の段：
 * aim＝敵の番で狙われる仲間（one＝だれか1匹、all＝全員、cover＝かばう仲間だけ）、
 * party＝とどめの後の仲間の顔、progress＝進み具合の丸、none＝出さない
 */
export type NextCardRow =
  | { readonly kind: 'aim'; readonly aim: 'one' | 'all' | 'cover'; readonly shield: boolean }
  | { readonly kind: 'party' }
  | { readonly kind: 'progress' }
  | { readonly kind: 'none' }

export type NextCardView = {
  readonly tone: NextCardTone
  readonly lead: NextCardLead
  /** 押した後に起きること */
  readonly title: string
  /** 下の段に添える一言（狙い・まもりのたて・ボスまでの残り） */
  readonly sub: string | null
  readonly row: NextCardRow
  /** 右下の ▼ の横の文言 */
  readonly label: string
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
  /** 次はボス戦か（旗の代わりに王冠） */
  readonly bossNext: boolean
}

/** 結果表示・決着の後でなければ null */
export function nextCard(input: NextCardInput): NextCardView | null {
  const label = say(BATTLE.next)
  if (input.phase === 'result' && input.defeated) {
    return {
      tone: 'win',
      lead: 'enemy',
      title: say(BATTLE.defeated, { monster: input.monster }),
      sub: say(BATTLE.winCheer),
      row: { kind: 'party' },
      label,
    }
  }
  if (input.phase === 'result') return enemyCard(input, label)
  if (input.phase === 'won') {
    return {
      tone: 'go',
      lead: input.bossNext ? 'crown' : 'flag',
      title: input.prompt.label,
      sub: input.prompt.info,
      row: { kind: 'progress' },
      label,
    }
  }
  if (input.phase === 'lost') {
    return { tone: 'enemy', lead: 'flag', title: label, sub: null, row: { kind: 'none' }, label }
  }
  return null
}

function enemyCard(input: NextCardInput, label: string): NextCardView {
  const monster = input.monster
  // ためる番は攻撃しないので、狙いは出さない
  if (input.incoming === 'charge') {
    return {
      tone: 'enemy',
      lead: 'enemy',
      title: say(BATTLE.enemyTurn, { monster }),
      sub: null,
      row: { kind: 'none' },
      label,
    }
  }
  const title =
    input.incoming === 'sweep'
      ? say(BATTLE.sweep, { monster })
      : input.incoming === 'strong'
        ? say(BATTLE.enemyStrong, { monster })
        : say(BATTLE.enemyAttack, { monster })
  const aim = input.coverBy !== null ? 'cover' : input.incoming === 'sweep' ? 'all' : 'one'
  const sub = input.shield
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
    sub,
    row: { kind: 'aim', aim, shield: input.shield },
    label,
  }
}
