// 冒険者を選ぶ前の設定入口。音楽のオン・オフは設定の窓内でのみ変更する。
import { say } from '../../text/entry.ts'
import { COMMON } from '../../text/screens.ts'
import type { ScreenProps } from '../screens/shared.ts'
import { Icon } from './Icon.tsx'
import { Ruby } from './Ruby.tsx'

export function SettingsButton({
  dispatch,
  guard,
  mode,
}: Pick<ScreenProps, 'dispatch' | 'guard' | 'mode'>) {
  return (
    <button
      type="button"
      className="menu-corner-btn"
      aria-haspopup="dialog"
      onClick={guard(() => dispatch({ type: 'settings', open: true, now: Date.now() }))}
    >
      <Icon name="gear" />
      <Ruby text={say(COMMON.settings)} mode={mode} />
    </button>
  )
}
