// 札の「つれていく 仲間」：見出しと、選んだ3匹の枠（M20 の D8）。どれを押しても、選ぶ窓が開く。
// ステージの札と、修行の札（M21）で使う。

import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { STAGE } from '../../../text/screens.ts'
import { Ruby } from '../../components/Ruby.tsx'
import type { PartyPick } from '../../view/stageView.ts'
import { SheetDivider } from './Missions.tsx'
import { PickFace } from './PartyPicker.tsx'

export function PartySlots({
  list,
  party,
  max,
  catalog,
  mode,
  onOpen,
  journal = false,
}: {
  readonly list: readonly PartyPick[]
  readonly party: readonly string[]
  readonly max: number
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  readonly journal?: boolean
  readonly onOpen: () => void
}) {
  return (
    <>
      {journal ? (
        <button type="button" className="journal-party" onClick={onOpen}>
          <Ruby text={say(STAGE.partyHead)} mode={mode} />
          <small>
            <Ruby text={say(STAGE.partyCount, { n: party.length, max })} mode={mode} />
          </small>
          <span className="journal-change">
            <Ruby text={say(STAGE.journalChange)} mode={mode} />
          </span>
        </button>
      ) : (
        <SheetDivider
          label={`${say(STAGE.partyHead)} ${say(STAGE.partyCount, { n: party.length, max })}`}
          mode={mode}
        />
      )}
      <div className="pp-slots pp-slots-sheet">
        {Array.from({ length: max }, (_, i) => {
          const m = list.find((x) => x.id === party[i])
          return m === undefined ? (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: 空いた枠は位置で区別する
              key={`empty-${i}`}
              type="button"
              className="pp-slot pp-slot-empty"
              aria-label={toPlainText(say(STAGE.pickSlot))}
              onClick={onOpen}
            >
              ＋
              <small>
                <Ruby text={say(STAGE.pickAdd)} mode={mode} />
              </small>
            </button>
          ) : (
            <PickFace
              key={m.id}
              member={m}
              catalog={catalog}
              mode={mode}
              refused={false}
              compact
              onToggle={onOpen}
            />
          )
        })}
      </div>
    </>
  )
}
