// iPhone のホーム画面のアプリで、プレイヤーが0人のときの一言（M18 の D9）。大人向けの欄の［ファイルから 読み込む］の上に置く。
// 出すかの判断は pwaView.showMoveHint。

import { say } from '../../text/entry.ts'
import { PWA } from '../../text/screens.ts'
import { Ruby } from '../components/Ruby.tsx'
import { isIosStandalone } from '../device/standalone.ts'
import type { ScreenProps } from '../screens/shared.ts'
import { showMoveHint } from '../view/pwaView.ts'

export function MoveHint({ state, mode }: Pick<ScreenProps, 'state' | 'mode'>) {
  if (!showMoveHint(isIosStandalone(), state.players.length)) return null
  return (
    <>
      <p className="ruby-lines notice-adult">
        <Ruby text={say(PWA.moveHint)} mode={mode} />
      </p>
      <p className="ruby-lines notice-adult">
        <Ruby text={say(PWA.moveHow)} mode={mode} />
      </p>
    </>
  )
}
