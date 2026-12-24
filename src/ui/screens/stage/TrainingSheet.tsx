// 修行の札（M21 の D5）。修行ボタンを押すと開く。3つの姿（会っていなければ影。どれに会えるかは分からない）、
// 使う はねの数、つれていく 仲間、［スタート！］。続きがあれば［続きから］だけ。王冠・記録は出さない。

import type { ReactNode } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { MAP, STAGE, TRAINING, ZUKAN } from '../../../text/screens.ts'
import { CmdButton } from '../../components/CmdButton.tsx'
import { Icon } from '../../components/Icon.tsx'
import { MonsterArt } from '../../components/MonsterArt.tsx'
import { MonsterShadow } from '../../components/MonsterShadow.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import type { TrainingCardView, TrainingForm } from '../../view/trainingView.ts'
import { MissionSheet, SheetDivider } from './Missions.tsx'

/** 3つの姿の並び（会った姿は絵と名前、まだの姿は影と「？？？」） */
function TrainingForms({
  forms,
  catalog,
  mode,
}: {
  readonly forms: readonly TrainingForm[]
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
}) {
  return (
    <ul className="tr-forms">
      {forms.map(({ monster, met }) => (
        <li key={monster.id} className={met ? '' : 'tr-form-unseen'}>
          <span className="tr-form-art">
            {met ? (
              <MonsterArt
                art={monster.art}
                catalog={catalog}
                label={toPlainText(monster.name)}
                still
              />
            ) : (
              <MonsterShadow art={monster.art} catalog={catalog} />
            )}
          </span>
          <span className="ruby-lines">
            <Ruby text={met ? monster.name : say(ZUKAN.unseen)} mode={mode} />
          </span>
        </li>
      ))}
    </ul>
  )
}

export function TrainingSheet({
  view,
  canStart,
  banner,
  party,
  catalog,
  mode,
  onGo,
  onClose,
}: {
  readonly view: TrainingCardView
  /** 顔ぶれが1匹以上 */
  readonly canStart: boolean
  /** 見出しに敷く道の絵 */
  readonly banner: ReactNode
  /** つれていく 仲間の枠（PartySlots） */
  readonly party: ReactNode
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  readonly onGo: () => void
  readonly onClose: () => void
}) {
  const continuing = view.state === 'continue'
  return (
    <MissionSheet
      title={<Ruby text={say(TRAINING.name)} mode={mode} />}
      onClose={onClose}
      banner={banner}
      mark={
        <span className="stage-card-num tr-num" aria-hidden="true">
          <Icon name="feather" />
        </span>
      }
    >
      <SheetDivider label={say(TRAINING.formsHead)} mode={mode} />
      <TrainingForms forms={view.forms} catalog={catalog} mode={mode} />
      {continuing ? null : (
        <>
          {party}
          <p className="tr-cost ruby-lines">
            <Icon name="feather" />
            <span>
              <Ruby text={say(TRAINING.cost)} mode={mode} />
              <small>
                <Ruby text={say(TRAINING.have, { n: view.feathers })} mode={mode} />
              </small>
            </span>
          </p>
        </>
      )}
      {continuing || canStart ? (
        <CmdButton variant="primary" go wide onClick={onGo}>
          <Ruby text={say(continuing ? MAP.continue : STAGE.start)} mode={mode} />
        </CmdButton>
      ) : (
        <p className="msheet-note ruby-lines">
          <Ruby text={say(STAGE.partyEmpty)} mode={mode} />
        </p>
      )}
    </MissionSheet>
  )
}
