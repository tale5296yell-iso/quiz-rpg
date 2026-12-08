// せってい（design.md 4.2・6.1、M3 の 2.4）：難易度（次の戦闘から）、表示モード、タイトルへ、
// エリアを出る（戦闘中も。間を空けて置き、確かめをはさむ。M3 の D32・T7）、
// いちばん下の「大人の 人へ」の欄に、ファイルへの書き出し（M4 の D7）。保存の知らせ（M4 の 2.6）。
// 選んでいるものは「〇」と枠で示す（色だけにしない）。

import type { ReactNode } from 'react'
import type { Save } from '../../data/saveSchema.ts'
import { exportSave } from '../../db/exportImport.ts'
import { canExit } from '../../game/run.ts'
import { DIFFICULTIES, DISPLAY_MODES } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { DIFFICULTY_TEXT, DISPLAY_TEXT } from '../../text/names.ts'
import { COMMON, SETTINGS } from '../../text/screens.ts'
import { Button } from '../components/Button.tsx'
import { Modal } from '../components/Modal.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { ForAdults, StorageNotice } from '../components/StorageNotice.tsx'
import { Window } from '../components/Window.tsx'
import { dateLabel, downloadText } from '../device/download.ts'
import { isSaving } from '../state/storageView.ts'
import { type ScreenProps, sendGame } from './shared.ts'

function Option({
  selected,
  onClick,
  children,
}: {
  readonly selected: boolean
  readonly onClick: () => void
  readonly children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`cbtn q-option ${selected ? 'q-option-on' : ''}`}
    >
      <span className="flex-1">{children}</span>
      <span aria-hidden="true" className="q-option-mark">
        {selected ? '〇' : ''}
      </span>
    </button>
  )
}

/** 撤退の確かめ（子ども向け。問いを見出しにし、［冒険を 続ける］を大きな主ボタン、［出る］は小さく下に置く） */
function ExitConfirm({
  save,
  dispatch,
  guard,
  saving,
}: Pick<ScreenProps, 'dispatch' | 'guard'> & { readonly save: Save; readonly saving: boolean }) {
  const mode = save.profile.display
  return (
    <div className="qmodal qmodal-top">
      <Window className="qmodal-win" role="alertdialog" ariaModal>
        <h2 className="qmodal-title">
          <Ruby text={say(SETTINGS.exitTitle)} mode={mode} />
        </h2>
        <p className="text-ui ruby-lines text-base">
          <Ruby text={say(SETTINGS.exitConfirm)} mode={mode} />
        </p>
        {saving ? (
          // 保存できているときだけ（閉じても消えないときだけ言う。M4 の D11）
          <p className="text-ui ruby-lines text-base font-bold text-emerald-300">
            <Ruby text={say(SETTINGS.exitResume)} mode={mode} />
          </p>
        ) : null}
        <Button onClick={guard(() => dispatch({ type: 'confirmExit', open: false }))}>
          <Ruby text={say(SETTINGS.exitStay)} mode={mode} />
        </Button>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            className="w-1/2"
            onClick={guard(() => sendGame(dispatch, save, [{ type: 'exit' }]))}
          >
            <Ruby text={say(SETTINGS.exitLeave)} mode={mode} />
          </Button>
        </div>
      </Window>
    </div>
  )
}

export function SettingsModal({
  state,
  save,
  dispatch,
  guard,
}: ScreenProps & { readonly save: Save }) {
  const mode = save.profile.display
  // 遊んでいる最中で、決着した結果表示でなければ出られる（判定は step と同じ canExit）
  const exitable = state.route === 'play' && canExit(save)
  const close = guard(() => dispatch({ type: 'settings', open: false, now: Date.now() }))
  const saving = isSaving(state)
  const exportFile = guard(() => {
    const now = new Date()
    downloadText(exportSave(save, { exportedAt: now.getTime(), dateLabel: dateLabel(now) }))
    dispatch({ type: 'exported' })
  })
  return (
    <Modal
      title={<Ruby text={say(SETTINGS.heading)} mode={mode} />}
      onClose={close}
      closeLabel={<Ruby text={say(COMMON.close)} mode={mode} />}
      tone="window"
    >
      <StorageNotice state={state} mode={mode} />
      {saving ? (
        <p className="text-ui ruby-lines text-sm text-stone-700">
          <Ruby text={say(SETTINGS.autoSave)} mode={mode} />
        </p>
      ) : null}
      <section className="flex flex-col gap-2">
        <h3 className="text-ui font-bold">
          <Ruby text={say(SETTINGS.difficulty)} mode={mode} />
          <span className="ml-2 text-sm font-normal text-stone-600">
            <Ruby text={say(SETTINGS.difficultyNote)} mode={mode} />
          </span>
        </h3>
        {DIFFICULTIES.map((d) => (
          <Option
            key={d}
            selected={save.profile.difficulty === d}
            onClick={guard(() =>
              dispatch({ type: 'setDifficulty', difficulty: d, now: Date.now() }),
            )}
          >
            <span className="block text-lg font-bold">
              <Ruby text={say(DIFFICULTY_TEXT[d].name)} mode={mode} />
            </span>
            <span className="block text-sm text-stone-600">
              <Ruby text={say(DIFFICULTY_TEXT[d].description)} mode={mode} />
            </span>
          </Option>
        ))}
      </section>
      <section className="flex flex-col gap-2">
        <h3 className="text-ui font-bold">
          <Ruby text={say(SETTINGS.display)} mode={mode} />
        </h3>
        {[...DISPLAY_MODES].reverse().map((m) => (
          <Option
            key={m}
            selected={save.profile.display === m}
            onClick={guard(() => dispatch({ type: 'setDisplay', display: m, now: Date.now() }))}
          >
            <span className="block text-lg font-bold">
              <Ruby text={say(DISPLAY_TEXT[m].name)} mode={m} />
            </span>
          </Option>
        ))}
      </section>
      <section className="flex flex-col gap-2">
        <h3 className="text-ui font-bold">
          <Ruby text={say(SETTINGS.sound)} mode={mode} />
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {[true, false].map((on) => (
            <Option
              key={String(on)}
              selected={state.device.sound === on}
              onClick={guard(() =>
                dispatch({ type: 'setDevice', device: { ...state.device, sound: on } }),
              )}
            >
              <span className="block text-lg font-bold">
                <Ruby text={say(on ? SETTINGS.soundOn : SETTINGS.soundOff)} mode={mode} />
              </span>
            </Option>
          ))}
        </div>
      </section>
      <Button
        variant="quiet"
        onClick={guard(() => dispatch({ type: 'navigate', route: 'title', now: Date.now() }))}
      >
        <Ruby text={say(SETTINGS.toTitle)} mode={mode} />
      </Button>
      {exitable ? (
        <Button
          variant="secondary"
          className="mt-6"
          onClick={guard(() => dispatch({ type: 'confirmExit', open: true }))}
        >
          <Ruby text={say(SETTINGS.exitArea)} mode={mode} />
        </Button>
      ) : null}
      <ForAdults mode={mode}>
        <Button variant="quiet" onClick={exportFile}>
          <Ruby text={say(SETTINGS.export)} mode={mode} />
        </Button>
        {state.exported ? (
          <p role="status" className="text-ui text-center text-sm font-bold text-emerald-800">
            <span aria-hidden="true" className="mr-1">
              〇
            </span>
            <Ruby text={say(SETTINGS.exported)} mode={mode} />
          </p>
        ) : null}
        <p className="text-ui text-center text-xs text-stone-600">
          <Ruby text={say(SETTINGS.artCredit)} mode={mode} />
        </p>
      </ForAdults>
      {state.confirmExit ? (
        <ExitConfirm save={save} dispatch={dispatch} guard={guard} saving={saving} />
      ) : null}
    </Modal>
  )
}
