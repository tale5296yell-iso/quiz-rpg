// いそ の スキルの札（M15 の D8・D4、M19 の D6）：アイコン・名前・効果・使える場面・使った後の待ち。
// 勝利の画面の主役（big：光る縁）、ごほうびの窓の中（small：1行）、地図の「おぼえた！」の知らせで使う。

import type { CSSProperties } from 'react'
import type { DisplayMode, SpellId } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { SPELL_TEXT } from '../../text/names.ts'
import { Icon, type IconName } from './Icon.tsx'
import { Ruby } from './Ruby.tsx'

/**
 * 使った後の待ちの一言（「使うと N回 待つ」。1ステージに1回のスキルは「1ステージに 1回」。M26）。ふりがな記法つき
 */
export function spellCooldownText(spell: SpellId, cooldown: number): string {
  const note = SPELL_TEXT[spell].cooldownNote
  return note === undefined ? say(BATTLE.spellCooldown, { n: cooldown }) : say(note)
}

/** いそ の スキルのアイコン（［スキル］の窓と同じ） */
export const SPELL_ICON: Readonly<Record<SpellId, IconName>> = {
  iyashi: 'heal',
  miyaburu: 'eye',
  futatsukeshi: 'book',
  yobinaoshi: 'bulb',
  mamorinotate: 'shield',
  betsunomichi: 'signpost',
  attakasupu: 'soup',
  saabisu: 'gift',
  koutai: 'swap',
  erabiboshi: 'pickStar',
  mitooshi: 'foresee',
  wakeai: 'shareHp',
  shionoaizu: 'tide',
}

type Props = {
  readonly spell: SpellId
  /** 使った後の待ち（答える回数） */
  readonly cooldown: number
  readonly mode: DisplayMode
  readonly size: 'big' | 'small'
  /** 札の下に添える一言（「こうげきは しないよ」など。big のときだけ） */
  readonly note?: string
  readonly style?: CSSProperties
}

export function SpellCard({ spell, cooldown, mode, size, note, style }: Props) {
  const text = SPELL_TEXT[spell]
  if (size === 'small') {
    return (
      <div className="scard scard-small" style={style}>
        <span className="scard-icon">
          <Icon name={SPELL_ICON[spell]} />
        </span>
        <b className="scard-name">
          <Ruby text={say(text.name)} mode={mode} />
        </b>
        <span className="scard-mp">
          <Ruby text={spellCooldownText(spell, cooldown)} mode={mode} />
        </span>
      </div>
    )
  }
  return (
    <div className="scard scard-big" style={style}>
      <div className="scard-head">
        <span className="scard-icon">
          <Icon name={SPELL_ICON[spell]} />
        </span>
        <b className="scard-name">
          <Ruby text={say(text.name)} mode={mode} />
        </b>
        <span className="scard-mp">
          <Ruby text={spellCooldownText(spell, cooldown)} mode={mode} />
        </span>
      </div>
      <p className="scard-body ruby-lines">
        <Ruby text={say(text.learned)} mode={mode} />
      </p>
      <p className="scard-when ruby-lines">
        <Ruby text={say(text.when)} mode={mode} />
      </p>
      {note === undefined ? null : (
        <p className="scard-note ruby-lines">
          <Ruby text={note} mode={mode} />
        </p>
      )}
    </div>
  )
}
