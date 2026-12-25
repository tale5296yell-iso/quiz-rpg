import { say } from '../../text/entry.ts'
import { PWA } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
import { useDialogBack } from '../effects/useDeviceBack.ts'
import type { ScreenProps } from '../screens/shared.ts'
import type { Screen } from '../state/screen.ts'
import { shouldOfferUpdate } from '../view/pwaView.ts'
import type { GameUpdate } from './useGameUpdate.ts'

export type UpdatePromptProps = Pick<ScreenProps, 'state' | 'guard' | 'mode'> & {
  readonly screen: Screen
  readonly update: GameUpdate
  readonly saving: boolean
  readonly playing: boolean
  readonly panelOpen: boolean
}

export function UpdatePrompt({
  state,
  screen,
  update,
  saving,
  playing,
  panelOpen,
  guard,
  mode,
}: UpdatePromptProps) {
  const offer = shouldOfferUpdate(state, {
    needRefresh: update.ready,
    dismissed: update.dismissed,
    saving,
    screen,
    playing,
    panelOpen,
  })
  useDialogBack(!offer ? null : update.applying ? 'wait' : update.dismiss)
  if (!offer) return null
  return (
    <div className="qmodal qmodal-top">
      <Window className="qmodal-win" role="alertdialog" ariaModal>
        <h2 className="qmodal-title">
          <Ruby text={say(PWA.updateTitle)} mode={mode} />
        </h2>
        <CmdButton variant="primary" wide disabled={update.applying} onClick={guard(update.apply)}>
          <Ruby text={say(PWA.updateNow)} mode={mode} />
        </CmdButton>
        <CmdButton wide disabled={update.applying} onClick={guard(update.dismiss)}>
          <Ruby text={say(PWA.updateLater)} mode={mode} />
        </CmdButton>
      </Window>
    </div>
  )
}
