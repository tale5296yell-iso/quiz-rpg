// 顔ぶれを選ぶ窓（M20 の D8）。ステージの札の3つの枠を押すと開く。
// 上：選んだ3匹（押すと外す）。真ん中：並べ方（レベル順・おすすめ）。下：仲間ぜんぶ（押して選ぶ・外す。スクロールしてよい）。
// おすすめの子には「おすすめ」、ずっと Lv の低い子には「まだ 弱い」の印（判断は stageView）。

import { useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { COMPANION_SKILL_TEXT } from '../../../text/names.ts'
import { COMMON, STAGE } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { GenreIcon } from '../../components/Icon.tsx'
import { MonsterFace } from '../../components/MonsterFace.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { type PartyPick, type PickOrder, sortPicks } from '../../view/stageView.ts'

export function PartyPicker({
  list,
  party,
  max,
  refusedId,
  catalog,
  mode,
  onToggle,
  onClose,
}: {
  readonly list: readonly PartyPick[]
  readonly party: readonly string[]
  readonly max: number
  readonly refusedId: string | null
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  readonly onToggle: (id: string) => void
  readonly onClose: () => void
}) {
  const [order, setOrder] = useState<PickOrder>('recommend')
  const picked = party.flatMap((id) => list.filter((m) => m.id === id))
  const slots = Array.from({ length: max }, (_, i) => picked[i] ?? null)
  return (
    <div className="qmodal pp-modal">
      <Window className="qmodal-win pp-win" role="dialog" ariaModal>
        <div className="qmodal-headbar">
          <h2 className="qmodal-title ruby-lines">
            <Ruby text={say(STAGE.pickTitle)} mode={mode} />
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="qmodal-x"
            aria-label={toPlainText(say(COMMON.close))}
          >
            ✕
          </button>
        </div>
        <div className="pp-slots">
          {slots.map((m, i) =>
            m === null ? (
              // biome-ignore lint/suspicious/noArrayIndexKey: 空いた枠は位置で区別する
              <span key={`empty-${i}`} className="pp-slot pp-slot-empty" aria-hidden="true">
                ＋
              </span>
            ) : (
              <PickFace
                key={m.id}
                member={m}
                catalog={catalog}
                mode={mode}
                refused={false}
                compact
                onToggle={() => onToggle(m.id)}
              />
            ),
          )}
        </div>
        {refusedId !== null ? (
          <p className="pick-full ruby-lines" role="status">
            <Ruby text={say(STAGE.partyFull, { max })} mode={mode} />
          </p>
        ) : null}
        <div className="pp-order">
          {(['recommend', 'level'] as const).map((o) => (
            <button
              key={o}
              type="button"
              aria-pressed={order === o}
              className={`pp-order-btn ${order === o ? 'pp-order-on' : ''}`}
              onClick={() => setOrder(o)}
            >
              {order === o ? '〇 ' : ''}
              <Ruby
                text={say(o === 'level' ? STAGE.orderLevel : STAGE.orderRecommend)}
                mode={mode}
              />
            </button>
          ))}
        </div>
        <div className={`pick-list pp-list ${refusedId !== null ? 'pick-list-full' : ''}`}>
          {sortPicks(list, order).map((m) => (
            <PickFace
              key={m.id}
              member={m}
              catalog={catalog}
              mode={mode}
              refused={refusedId === m.id}
              onToggle={() => onToggle(m.id)}
            />
          ))}
        </div>
        <CmdButton variant="primary" wide onClick={onClose}>
          <Ruby text={say(STAGE.pickDone)} mode={mode} />
        </CmdButton>
      </Window>
    </div>
  )
}

/** 仲間の顔の札（顔・得意・名前・Lv とスキル・仲よし★・おすすめ／まだ弱い の印） */
export function PickFace({
  member,
  catalog,
  mode,
  refused,
  compact = false,
  onToggle,
}: {
  readonly member: PartyPick
  /** 満員で入れられなかった子（橙の枠で揺れる） */
  readonly refused: boolean
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  /** 札の3つの枠（名前とスキルを省く） */
  readonly compact?: boolean
  readonly onToggle: () => void
}) {
  return (
    <button
      type="button"
      className={`pick ${member.picked ? 'pick-on' : ''} ${refused ? 'pick-refused' : ''} ${compact ? 'pick-compact' : ''} ${member.bond >= 3 ? 'pick-gold' : ''}`}
      aria-pressed={member.picked}
      onClick={onToggle}
    >
      <span className="pick-pic">
        <MonsterFace
          art={member.art}
          catalog={catalog}
          label={toPlainText(member.name)}
          className="face-art face-emoji"
        />
        <span className="face-fav">
          <GenreIcon genre={member.favorite} />
        </span>
        {member.picked ? <span className="pick-check" aria-hidden="true" /> : null}
      </span>
      <span className="pick-name ruby-lines">
        <Ruby text={member.name} mode={mode} />
      </span>
      <small className="pick-sub ruby-lines">
        Lv{member.level}
        {member.bond > 1 ? <span className="pick-bond"> {'★'.repeat(member.bond)}</span> : null}
        {compact ? null : (
          <>
            {' '}
            <Ruby text={say(COMPANION_SKILL_TEXT[member.skill].name)} mode={mode} />
          </>
        )}
      </small>
      {!compact && (member.recommended || member.weak) ? (
        <small className={`pick-mark ${member.weak ? 'pick-mark-weak' : ''} ruby-lines`}>
          <Ruby text={say(member.weak ? STAGE.weakMark : STAGE.recommendMark)} mode={mode} />
        </small>
      ) : null}
    </button>
  )
}
