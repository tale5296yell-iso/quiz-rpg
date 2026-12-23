// 森の試作で、タイトルから新しい冒険を始める。通常の「始める」からは保存した続きも遊べる。
// パネル経由と同じ初期状態にし、戦闘中に開発用のボタンを重ねない。
import { toPlainText } from '../data/furigana.ts'
import { newPlayerId } from '../ui/device/ids.ts'
import type { ScreenProps } from '../ui/screens/shared.ts'
import { readyCtx } from '../ui/state/appState.ts'
import { forestTrial } from './forestTrial.ts'

export default function DevTitleLinks({
  state,
  dispatch,
  guard,
}: Pick<ScreenProps, 'state' | 'dispatch' | 'guard'>) {
  const forest = readyCtx(state)?.index.areaById.get('forest')
  if (!forest || state.storage === 'loading' || state.storage === 'writeFailed') return null
  return (
    <nav className="fixed top-2 left-2 z-50 flex gap-1 text-xs" aria-label="森の試作を新しく始める">
      {[1, 3].map((index) => (
        <button
          key={index}
          type="button"
          className="flex min-h-14 flex-col items-center justify-center rounded-lg border border-amber-200 bg-slate-950/90 px-3 text-amber-50 shadow"
          onClick={guard(() => {
            for (const action of forestTrial(state, index, newPlayerId(), Date.now()))
              dispatch(action)
          })}
        >
          <small className="text-amber-200">第{index + 1}面から試す</small>
          <strong>{toPlainText(forest.stages[index]?.name ?? '')}</strong>
        </button>
      ))}
    </nav>
  )
}
