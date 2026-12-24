// ステージ一覧の下段。ぬしに勝つと「地図へ」の隣に出す。始められないときは理由を添える。

import { toPlainText } from '../../../data/furigana.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { say } from '../../../text/entry.ts'
import { TRAINING, WHISTLE } from '../../../text/screens.ts'
import { Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import type { TrainingCardState, TrainingCardView } from '../../view/trainingView.ts'

const NOTE: Readonly<Record<TrainingCardState, string | null>> = {
  ready: null,
  continue: null,
  feathers: say(TRAINING.noFeathers),
  run: say(WHISTLE.runBlocked),
}

export function TrainingCard({
  view,
  mode,
  onOpen,
}: {
  readonly view: TrainingCardView
  readonly mode: DisplayMode
  readonly onOpen: () => void
}) {
  const continuing = view.state === 'continue'
  const name = say(continuing ? TRAINING.resume : TRAINING.name)
  const note = NOTE[view.state]
  const count = say(TRAINING.feathers, { n: view.feathers })
  return (
    <button
      type="button"
      data-training={view.state}
      className="cbtn tr-card"
      disabled={note !== null}
      aria-label={[name, count, note]
        .filter((x): x is string => x !== null)
        .map((x) => toPlainText(x))
        .join(' ')}
      onClick={onOpen}
    >
      <span className="stage-action-main" aria-hidden="true">
        {continuing ? null : <Icon name="feather" />}
        <Ruby text={name} mode={mode} />
      </span>
      <span className="stage-action-note ruby-lines" aria-hidden="true">
        <Ruby text={note ?? count} mode={mode} />
      </span>
    </button>
  )
}
