// BGM の切り替え（M11 の D7）。プレイヤーの選択・作成の画面の右上に置く
// （設定の窓はプレイヤーを選んだ後でしか開けず、［始める］の直後に鳴った曲を止められないため。ゲームデザイナー役の必須）。
// 状態を色だけで示さない：♪ のマークに、「あり／なし」の文字と、なしのときの斜線を添える。

import { say } from '../../text/entry.ts'
import { SETTINGS } from '../../text/screens.ts'
import type { ScreenProps } from '../screens/shared.ts'
import { Ruby } from './Ruby.tsx'

export function BgmToggle({ state, dispatch, guard, mode }: ScreenProps) {
  const on = state.device.bgm
  return (
    <button
      type="button"
      className={`bgm-toggle ${on ? '' : 'bgm-off'}`}
      aria-pressed={on}
      onClick={guard(() => dispatch({ type: 'setDevice', device: { ...state.device, bgm: !on } }))}
    >
      <span className="bgm-note" aria-hidden="true">
        ♪
      </span>
      <span className="bgm-label">
        <Ruby text={say(SETTINGS.bgm)} mode={mode} />
        <span className="bgm-state">
          <Ruby text={say(on ? SETTINGS.soundOn : SETTINGS.soundOff)} mode={mode} />
        </span>
      </span>
    </button>
  )
}
