// メニュー（design.md 4.2・6.1、M3 の 2.4。M10 でユーザーの指摘を受けて作り直した）：
// いちばん上に見出しと［✕］（スクロールしても押せる）、その下に「エリアを 出る」（エリアの中。扉の印の赤い大きな行。
// 確かめをはさむ。M3 の D32・T7）か「プレイヤーを 変える」（地図などから）。設定（難しさ・文字の表示・効果音）は横に並べる。
// いちばん下の「大人の 人へ」の欄に、ファイルへの書き出し（M4 の D7）。保存の知らせ（M4 の 2.6）。
// 選んでいるものは「〇」と枠で示す（色だけにしない）。

import type { ReactNode } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import type { Save } from '../../data/saveSchema.ts'
import { exportSave } from '../../db/exportImport.ts'
import { canExit } from '../../game/run.ts'
import { DIFFICULTIES, DISPLAY_MODES } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { DIFFICULTY_TEXT, DISPLAY_TEXT } from '../../text/names.ts'
import { COMMON, MAP, SETTINGS } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { Emblem, Icon } from '../components/Icon.tsx'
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
        <CmdButton
          variant="primary"
          wide
          onClick={guard(() => dispatch({ type: 'confirmExit', open: false }))}
        >
          <Ruby text={say(SETTINGS.exitStay)} mode={mode} />
        </CmdButton>
        <div className="flex justify-end">
          <CmdButton
            className="w-1/2"
            onClick={guard(() => sendGame(dispatch, save, [{ type: 'exit' }]))}
          >
            <Ruby text={say(SETTINGS.exitLeave)} mode={mode} />
          </CmdButton>
        </div>
      </Window>
    </div>
  )
}

/** メニューのいちばん上の大きな行（エリアを出る・プレイヤーを変える）。設定の選ぶボタンと見分けがつく形と色 */
function MenuAction({
  icon,
  title,
  sub,
  tone,
  onClick,
}: {
  readonly icon: ReactNode
  readonly title: ReactNode
  readonly sub: ReactNode
  readonly tone: 'exit' | 'normal'
  readonly onClick: () => void
}) {
  return (
    <button type="button" onClick={onClick} className={`menu-action menu-action-${tone}`}>
      <span className="menu-action-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="menu-action-text">
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      <span className="menu-action-go" aria-hidden="true">
        ▶
      </span>
    </button>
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
  const inArea = state.route === 'play'
  const exitable = inArea && canExit(save)
  const close = guard(() => dispatch({ type: 'settings', open: false, now: Date.now() }))
  const saving = isSaving(state)
  const exportFile = guard(() => {
    const now = new Date()
    downloadText(exportSave(save, { exportedAt: now.getTime(), dateLabel: dateLabel(now) }))
    dispatch({ type: 'exported' })
  })
  const difficulty = save.profile.difficulty
  return (
    <Modal
      title={<Ruby text={say(SETTINGS.heading)} mode={mode} />}
      onClose={close}
      closeLabel={<Ruby text={say(COMMON.close)} mode={mode} />}
      closeAria={toPlainText(say(COMMON.close))}
      tone="window"
    >
      {/* いちばん上：エリアを出る（エリアの中）／プレイヤーを変える（地図などから）。ユーザーの指摘で、設定の下から上へ移し、形を変えた */}
      {exitable ? (
        <MenuAction
          tone="exit"
          icon={<Icon name="door" />}
          title={<Ruby text={say(SETTINGS.exitArea)} mode={mode} />}
          sub={<Ruby text={say(SETTINGS.exitAreaSub)} mode={mode} />}
          onClick={guard(() => dispatch({ type: 'confirmExit', open: true }))}
        />
      ) : inArea ? null : (
        // 戦闘の結果の場面など、エリアの中で出られないときは出さない（実装レビューの推奨）
        <>
          <MenuAction
            tone="normal"
            icon={<Emblem />}
            title={<Ruby text={say(MAP.changePlayer)} mode={mode} />}
            sub={<Ruby text={say(SETTINGS.changePlayerSub)} mode={mode} />}
            onClick={guard(() => dispatch({ type: 'navigate', route: 'select', now: Date.now() }))}
          />
          {/* タイトルへ（地図の上の帯から移した。UI レビュー 2026-12-12） */}
          <MenuAction
            tone="normal"
            icon={<Icon name="home" />}
            title={<Ruby text={say(SETTINGS.toTitle)} mode={mode} />}
            sub={<Ruby text={say(SETTINGS.toTitleSub)} mode={mode} />}
            onClick={guard(() => dispatch({ type: 'navigate', route: 'title', now: Date.now() }))}
          />
        </>
      )}
      <StorageNotice state={state} mode={mode} />
      {saving ? (
        <p className="menu-note ruby-lines">
          <Ruby text={say(SETTINGS.autoSave)} mode={mode} />
        </p>
      ) : null}
      <section className="menu-sec">
        <h3 className="menu-sec-head">
          <Ruby text={say(SETTINGS.difficulty)} mode={mode} />
          <small>
            <Ruby text={say(SETTINGS.difficultyNote)} mode={mode} />
          </small>
        </h3>
        <div className="menu-opts menu-opts-3">
          {DIFFICULTIES.map((d) => (
            <Option
              key={d}
              selected={difficulty === d}
              onClick={guard(() =>
                dispatch({ type: 'setDifficulty', difficulty: d, now: Date.now() }),
              )}
            >
              <Ruby text={say(DIFFICULTY_TEXT[d].name)} mode={mode} />
            </Option>
          ))}
        </div>
        <p className="menu-note ruby-lines">
          <Ruby text={say(DIFFICULTY_TEXT[difficulty].description)} mode={mode} />
        </p>
      </section>
      <section className="menu-sec">
        <h3 className="menu-sec-head">
          <Ruby text={say(SETTINGS.display)} mode={mode} />
        </h3>
        <div className="menu-opts">
          {[...DISPLAY_MODES].reverse().map((m) => (
            <Option
              key={m}
              selected={save.profile.display === m}
              onClick={guard(() => dispatch({ type: 'setDisplay', display: m, now: Date.now() }))}
            >
              <Ruby text={say(DISPLAY_TEXT[m].name)} mode={m} />
            </Option>
          ))}
        </div>
      </section>
      <section className="menu-sec">
        <h3 className="menu-sec-head">
          <Ruby text={say(SETTINGS.bgm)} mode={mode} />
        </h3>
        <div className="menu-opts">
          {[true, false].map((on) => (
            <Option
              key={String(on)}
              selected={state.device.bgm === on}
              onClick={guard(() =>
                dispatch({ type: 'setDevice', device: { ...state.device, bgm: on } }),
              )}
            >
              <Ruby text={say(on ? SETTINGS.soundOn : SETTINGS.soundOff)} mode={mode} />
            </Option>
          ))}
        </div>
      </section>
      <section className="menu-sec">
        <h3 className="menu-sec-head">
          <Ruby text={say(SETTINGS.sound)} mode={mode} />
        </h3>
        <div className="menu-opts">
          {[true, false].map((on) => (
            <Option
              key={String(on)}
              selected={state.device.sound === on}
              onClick={guard(() =>
                dispatch({ type: 'setDevice', device: { ...state.device, sound: on } }),
              )}
            >
              <Ruby text={say(on ? SETTINGS.soundOn : SETTINGS.soundOff)} mode={mode} />
            </Option>
          ))}
        </div>
      </section>
      <ForAdults mode={mode}>
        <CmdButton variant="quiet" wide onClick={exportFile}>
          <Ruby text={say(SETTINGS.export)} mode={mode} />
        </CmdButton>
        {state.exported ? (
          <p role="status" className="menu-note menu-note-ok">
            <span aria-hidden="true" className="mr-1">
              〇
            </span>
            <Ruby text={say(SETTINGS.exported)} mode={mode} />
          </p>
        ) : null}
        <p className="menu-note">
          <Ruby text={say(SETTINGS.artCredit)} mode={mode} />
        </p>
      </ForAdults>
      {state.confirmExit ? (
        <ExitConfirm save={save} dispatch={dispatch} guard={guard} saving={saving} />
      ) : null}
    </Modal>
  )
}
