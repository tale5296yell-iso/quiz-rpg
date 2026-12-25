// 撤退の確かめの窓（子ども向け。問いを見出しにし、［続ける］を大きな主ボタン、［出る］は小さく下に置く。M3 の D32）。
// メニューの撤退と、修行の負けの画面の［エリアを 出る］で使う（金の はねが戻らないことを先に知らせる。M21 の D2）。

import type { DisplayMode } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { SETTINGS, TRAINING } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
import { useDialogBack } from '../effects/useDeviceBack.ts'

export function ExitConfirm({
  mode,
  training,
  saving,
  onStay,
  onLeave,
}: {
  readonly mode: DisplayMode
  /** 修行の途中か */
  readonly training: boolean
  /** 保存できている（閉じても消えないときだけ「ここから 遊べるよ」と言う。M4 の D11） */
  readonly saving: boolean
  readonly onStay: () => void
  readonly onLeave: () => void
}) {
  useDialogBack(onStay)
  return (
    <div className="qmodal qmodal-top">
      <Window className="qmodal-win" role="alertdialog" ariaModal>
        <h2 className="qmodal-title">
          <Ruby text={say(training ? TRAINING.exitTitle : SETTINGS.exitTitle)} mode={mode} />
        </h2>
        <p className="text-ui ruby-lines text-base">
          <Ruby text={say(training ? TRAINING.exitConfirm : SETTINGS.exitConfirm)} mode={mode} />
        </p>
        {saving && training ? (
          <p className="text-ui ruby-lines text-base font-bold text-emerald-300">
            <Ruby text={say(SETTINGS.exitResume)} mode={mode} />
          </p>
        ) : null}
        <CmdButton variant="primary" wide onClick={onStay}>
          <Ruby text={say(training ? TRAINING.exitStay : SETTINGS.exitStay)} mode={mode} />
        </CmdButton>
        <div className="flex justify-end">
          <CmdButton className="w-1/2" onClick={onLeave}>
            <Ruby text={say(training ? SETTINGS.exitLeave : SETTINGS.quit)} mode={mode} />
          </CmdButton>
        </div>
      </Window>
    </div>
  )
}
