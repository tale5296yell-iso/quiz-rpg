// 新しい版の知らせ（M18 の D9。design.md 8.10）。Service Worker を登録し、新しい版が待っていて、
// 出してよいとき（pwaView.shouldOfferUpdate）だけ、小さな窓で［新しく する］［あとで］を聞く。
// 開発サーバーでは、vite-plugin-pwa の登録の部品が何もしない（needRefresh は false のまま）。

import { useRegisterSW } from 'virtual:pwa-register/react'
import { useState } from 'react'
import { say } from '../../text/entry.ts'
import { PWA } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
import type { ScreenProps } from '../screens/shared.ts'
import type { Screen } from '../state/screen.ts'
import { shouldOfferUpdate } from '../view/pwaView.ts'

export type UpdatePromptProps = Pick<ScreenProps, 'state' | 'guard' | 'mode'> & {
  readonly screen: Screen
  readonly playing: boolean
  readonly panelOpen: boolean
}

export function UpdatePrompt({
  state,
  screen,
  playing,
  panelOpen,
  guard,
  mode,
}: UpdatePromptProps) {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW()
  // ［あとで］は、この起動の間だけ覚える（次に開いたときは、また聞く）
  const [dismissed, setDismissed] = useState(false)
  if (!shouldOfferUpdate(state, { needRefresh, dismissed, screen, playing, panelOpen })) return null
  return (
    <div className="qmodal qmodal-top">
      <Window className="qmodal-win" role="alertdialog" ariaModal>
        <h2 className="qmodal-title">
          <Ruby text={say(PWA.updateTitle)} mode={mode} />
        </h2>
        <CmdButton variant="primary" wide onClick={guard(() => void updateServiceWorker(true))}>
          <Ruby text={say(PWA.updateNow)} mode={mode} />
        </CmdButton>
        <CmdButton wide onClick={guard(() => setDismissed(true))}>
          <Ruby text={say(PWA.updateLater)} mode={mode} />
        </CmdButton>
      </Window>
    </div>
  )
}
