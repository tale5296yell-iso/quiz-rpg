// ステージ一覧のいちばん下の「修行」のカード（M21 の D5）。金の縁と はねの印で、ステージのカードと見分ける。
// 始められないときは暗くして、わけを一言で出す（押せない）。判断は trainingView。

import { toPlainText } from '../../../data/furigana.ts'
import { ART_URLS } from '../../../data/load.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { STAGE, TRAINING, WHISTLE } from '../../../text/screens.ts'
import { Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { monsterArtView } from '../../view/artView.ts'
import type { TrainingCardState, TrainingCardView } from '../../view/trainingView.ts'

const NOTE: Readonly<Record<TrainingCardState, string | null>> = {
  ready: null,
  continue: null,
  locked: say(TRAINING.locked),
  feathers: say(TRAINING.noFeathers),
  run: say(WHISTLE.runBlocked),
}

export function TrainingCard({
  view,
  catalog,
  mode,
  onOpen,
}: {
  readonly view: TrainingCardView
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  readonly onOpen: () => void
}) {
  const open = view.state === 'ready' || view.state === 'continue'
  const note = NOTE[view.state]
  const first = view.forms[0]
  const art = first === undefined ? null : monsterArtView(first.monster.art, catalog, ART_URLS, [])
  const count = say(TRAINING.feathers, { n: view.feathers })
  const badge = view.state === 'continue' ? say(STAGE.hereBadge) : null
  return (
    <button
      type="button"
      data-training={view.state}
      className={`stage-card tr-card ${open ? '' : 'stage-card-locked tr-card-off'}`}
      disabled={!open}
      aria-label={[say(TRAINING.name), badge, count, note]
        .filter((x): x is string => x !== null)
        .map((x) => toPlainText(x))
        .join(' ')}
      onClick={onOpen}
    >
      <span className="stage-card-num" aria-hidden="true">
        <Icon name={view.state === 'locked' ? 'lock' : 'feather'} />
      </span>
      <span className="stage-card-text" aria-hidden="true">
        <span className="stage-card-head">
          <b className="stage-card-name ruby-lines">
            <Ruby text={say(TRAINING.name)} mode={mode} />
          </b>
          {badge !== null ? (
            <span className="stage-card-badge ruby-lines">
              <Ruby text={badge} mode={mode} />
            </span>
          ) : null}
          {note !== null && view.feathers > 0 ? (
            <span className="tr-count ruby-lines">
              <Ruby text={count} mode={mode} />
            </span>
          ) : null}
        </span>
        <span className="stage-card-sub ruby-lines">
          <Ruby text={note ?? count} mode={mode} />
        </span>
      </span>
      {art?.kind === 'image' ? (
        <img className="tr-card-art" src={art.still} alt="" draggable={false} />
      ) : null}
    </button>
  )
}
