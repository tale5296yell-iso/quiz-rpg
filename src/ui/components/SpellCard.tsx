// 呪文の札（M15 の D8・D4）：アイコン・名前・効果・使える場面・消費MP。
// 勝利の画面の主役（big：光る縁）、ごほうびの窓の中（small：1行）、地図の「おぼえた！」の知らせで使う。

import type { CSSProperties } from 'react'
import type { DisplayMode, SpellId } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { SPELL_TEXT } from '../../text/names.ts'
import { Icon, type IconName } from './Icon.tsx'
import { Ruby } from './Ruby.tsx'

/** 呪文のアイコン（［じゅもん］のシートと同じ） */
export const SPELL_ICON: Readonly<Record<SpellId, IconName>> = {
  iyashi: 'heal',
  miyaburu: 'eye',
  futatsukeshi: 'book',
  hinotama: 'fire',
  yobinaoshi: 'bulb',
  mamorinotate: 'shield',
}

type Props = {
  readonly spell: SpellId
  readonly mpCost: number
  readonly mode: DisplayMode
  readonly size: 'big' | 'small'
  /** 札の下に添える一言（「こうげきは しないよ」など。big のときだけ） */
  readonly note?: string
  readonly style?: CSSProperties
}

export function SpellCard({ spell, mpCost, mode, size, note, style }: Props) {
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
          <Ruby text={say(BATTLE.mpCost, { mp: mpCost })} mode={mode} />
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
          <Ruby text={say(BATTLE.mpCost, { mp: mpCost })} mode={mode} />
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
