// 顔ぶれを選ぶ窓（M20 の D8）。ステージの札の3つの枠を押すと開く。
// 上：選んだ3匹（押すと外す）。真ん中：並べ方（レベル順・おすすめ）。下：仲間ぜんぶ（押して選ぶ・外す。スクロールしてよい）。
// おすすめの子には「おすすめ」の印（判断は stageView）。「まだ 弱い」の印は出さない（いその指摘 2026-12-12）。

import { lazy, Suspense, useState } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { GameContext } from '../../../game/context.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { COMMON, STAGE } from '../../../text/screens.ts'
import { Bar } from '../../components/Bar.tsx'
import { CmdButton } from '../../components/CmdButton.tsx'
import { GenreIcon } from '../../components/Icon.tsx'
import { MonsterFace } from '../../components/MonsterFace.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { useLongPress } from '../../components/useLongPress.ts'
import { Window } from '../../components/Window.tsx'
import { useDialogBack } from '../../effects/useDeviceBack.ts'
import { type PartyPick, type PickOrder, sortPicks } from '../../view/stageView.ts'

const SearchControls = lazy(() => import('../SearchControls.tsx'))

export function PartyPicker({
  ctx,
  list,
  party,
  max,
  training,
  refusedId,
  catalog,
  mode,
  onToggle,
  onDetail,
  onClose,
}: {
  readonly ctx: GameContext
  readonly list: readonly PartyPick[]
  readonly party: readonly string[]
  readonly max: number
  readonly training: boolean
  readonly refusedId: string | null
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  readonly onToggle: (id: string) => void
  /** 長押しで、その子の詳しい窓を開く（いその指摘 2026-12-12） */
  readonly onDetail: (id: string) => void
  readonly onClose: () => void
}) {
  useDialogBack(onClose)
  const [order, setOrder] = useState<PickOrder>('recommend')
  const [ids, setIds] = useState<ReadonlySet<string> | null>(null)
  const candidates = ids ? list.filter((m) => ids.has(m.id)) : list
  const picked = party.flatMap((id) => list.filter((m) => m.id === id))
  const slots = Array.from({ length: max }, (_, i) => picked[i] ?? null)
  return (
    <div className="qmodal pp-modal">
      <Window className="qmodal-win pp-win" role="dialog" ariaModal>
        <div className="qmodal-headbar">
          <h2 className="qmodal-title ruby-lines">
            <Ruby text={say(STAGE.partyHead)} mode={mode} />
            <span className="crew-count">{say(STAGE.partyCount, { n: party.length, max })}</span>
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
                <Ruby text={say(STAGE.pickOpen)} mode={mode} />
              </span>
            ) : (
              <PickFace
                key={m.id}
                member={m}
                catalog={catalog}
                mode={mode}
                refused={false}
                compact
                selection="remove"
                onToggle={() => onToggle(m.id)}
                onDetail={() => onDetail(m.id)}
              />
            ),
          )}
        </div>
        <p className="crew-save ruby-lines">
          <Ruby text={say(training ? STAGE.pickOnce : STAGE.pickSaved)} mode={mode} />
        </p>
        {refusedId !== null ? (
          <p className="pick-full ruby-lines" role="status">
            <Ruby text={say(STAGE.partyFull, { max })} mode={mode} />
          </p>
        ) : null}
        <Suspense fallback={<div className="h-14" />}>
          <SearchControls
            party
            items={list}
            mode={mode}
            ctx={ctx}
            count={candidates.length}
            level={order === 'level'}
            onLevel={(value) => setOrder(value ? 'level' : 'recommend')}
            onChange={setIds}
          />
        </Suspense>
        <p className="pp-hold-hint ruby-lines">
          <Ruby
            text={say(party.length >= max ? STAGE.pickLimit : STAGE.pickHoldHint)}
            mode={mode}
          />
        </p>
        <div className={`pick-list pp-list ${refusedId !== null ? 'pick-list-full' : ''}`}>
          {sortPicks(candidates, order).map((m) => (
            <PickFace
              key={m.id}
              member={m}
              catalog={catalog}
              mode={mode}
              refused={refusedId === m.id}
              selection={
                m.watching ? undefined : m.picked ? 'picked' : party.length >= max ? 'full' : 'add'
              }
              onToggle={() => onToggle(m.id)}
              onDetail={() => onDetail(m.id)}
            />
          ))}
        </div>
        <CmdButton wide onClick={onClose}>
          <Ruby text={say(COMMON.back)} mode={mode} />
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
  selection,
  mark,
  hp,
  onToggle,
  onDetail,
}: {
  readonly member: PartyPick
  /** 満員で入れられなかった子（橙の枠で揺れる） */
  readonly refused: boolean
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  /** 札の3つの枠（名前とスキルを省く） */
  readonly compact?: boolean
  readonly selection?: 'remove' | 'picked' | 'add' | 'full'
  readonly onToggle: () => void
  /** 長押しで詳しい窓を開く（無ければ長押しは何もしない） */
  readonly onDetail?: () => void
  /** 札の下に出す印（ふりがな記法つき。こうたい の「気絶」など。M26。あれば おすすめ の印の代わりに出す） */
  readonly mark?: string
  /** 今の HP（こうたい の1段目。ケガをした子を比べて選べるように。M26）。無ければ出さない */
  readonly hp?: { readonly value: number; readonly max: number }
}) {
  const press = useLongPress(onDetail, onToggle)
  return (
    <button
      type="button"
      className={`pick ${member.picked ? 'pick-on' : ''} ${refused ? 'pick-refused' : ''} ${compact ? 'pick-compact' : ''} ${member.watching ? 'pick-watching' : ''}`}
      data-selection={selection}
      aria-pressed={member.picked}
      disabled={member.watching}
      {...press}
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
        {selection === 'add' ? (
          <span className="crew-symbol">
            <span aria-hidden="true">＋</span>
            <span className="sr-only">
              <Ruby text={say(STAGE.pickAdd)} mode={mode} />
            </span>
          </span>
        ) : selection === 'picked' ? (
          <span className="crew-symbol" aria-hidden="true">
            ✓
          </span>
        ) : selection === undefined && member.picked ? (
          <span className="pick-check" aria-hidden="true" />
        ) : null}
      </span>
      <span className="pick-name ruby-lines">
        <Ruby text={member.name} mode={mode} />
      </span>
      {/* 1行目は Lv と仲よしの★、2行目はスキル（行を分ける。いその指摘 2026-12-12） */}
      <small className="pick-sub">
        Lv{member.level}
        {member.bond > 1 ? <span className="pick-bond"> {'★'.repeat(member.bond)}</span> : null}
      </small>
      {hp === undefined ? null : (
        <span style={{ width: '100%', padding: '0 4px' }}>
          <Bar value={hp.value} max={hp.max} tone="hp" />
          <small className="pick-sub">
            HP {hp.value}/{hp.max}
          </small>
        </span>
      )}
      {compact ? null : (
        <small className="pick-skill ruby-lines">
          <Ruby text={member.skillName} mode={mode} />
        </small>
      )}
      {selection === 'remove' ? (
        <small className="crew-remove">
          − <Ruby text={say(STAGE.pickRemove)} mode={mode} />
        </small>
      ) : null}
      {selection === 'picked' ? (
        <small className="crew-selected">
          <Ruby text={say(STAGE.pickJoined)} mode={mode} />
        </small>
      ) : null}
      {mark !== undefined ? (
        <small className="pick-mark pick-mark-weak ruby-lines">
          <Ruby text={mark} mode={mode} />
        </small>
      ) : member.watching ? (
        <small className="pick-mark pick-mark-watch ruby-lines">
          <Ruby text={say(STAGE.watchMark)} mode={mode} />
        </small>
      ) : !compact && member.recommended && !member.weak ? (
        // 「まだ 弱い」の札は出さない（いその指摘 2026-12-12。レベルの数字で分かる）
        <small className="pick-mark ruby-lines">
          <Ruby text={say(STAGE.recommendMark)} mode={mode} />
        </small>
      ) : null}
    </button>
  )
}
