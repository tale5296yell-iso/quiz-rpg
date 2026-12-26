// メニュー（design.md 4.2・6.1、M3 の 2.4。M10 でユーザーの指摘を受けて作り直した）：
// ステージ中は「地図に 戻る」で続きが残る。続きが消える撤退は設定の下に分け、確かめをはさむ。
// 修行は従来の撤退、地図などからはプレイヤーの変更を上に置く。
// いちばん下の「大人の 人へ」の欄に、ファイルへの書き出し（M4 の D7）。保存の知らせ（M4 の 2.6）。
// 選んでいるものは「〇」と枠で示す（色だけにしない）。

import { type ReactNode, useState } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import { normalizePlayerName, PLAYER_NAME_MAX } from '../../data/playerName.ts'
import type { Save } from '../../data/saveSchema.ts'
import { exportSave } from '../../db/exportImport.ts'
import { isPreviewQuestion } from '../../game/previewQuestion.ts'
import { canExit } from '../../game/run.ts'
import { DIFFICULTIES, DISPLAY_MODES } from '../../game/types.ts'
import { CLOUD_SETTINGS } from '../../text/cloudSettings.ts'
import { say } from '../../text/entry.ts'
import { DIFFICULTY_TEXT, DISPLAY_TEXT } from '../../text/names.ts'
import { COMMON, CREATE, MAP, PWA, SETTINGS } from '../../text/screens.ts'
import { CloudSettings } from '../components/CloudSettings.tsx'
import { CmdButton } from '../components/CmdButton.tsx'
import { Emblem, Icon } from '../components/Icon.tsx'
import { Modal } from '../components/Modal.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { ForAdults, StorageNotice } from '../components/StorageNotice.tsx'
import { dateLabel, downloadText } from '../device/download.ts'
import type { GameUpdate } from '../pwa/useGameUpdate.ts'
import { isSaving } from '../state/storageView.ts'
import type { StoryUi } from '../story/types.ts'
import { ExitConfirm } from './ExitConfirm.tsx'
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

/** メニューの大きな行。設定の選ぶボタンと見分けがつく形と色 */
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

/** プレイヤー選択前も、冒険中と同じ端末設定を使う。 */
function AudioOptions({ state, dispatch, guard, mode }: ScreenProps) {
  return (
    <>
      {(['bgm', 'sound'] as const).map((key) => (
        <section className="menu-sec" key={key}>
          <h3 className="menu-sec-head">
            <Ruby text={say(SETTINGS[key])} mode={mode} />
          </h3>
          <fieldset className="menu-opts" aria-label={toPlainText(say(SETTINGS[key]))}>
            {[true, false].map((on) => (
              <Option
                key={String(on)}
                selected={state.device[key] === on}
                onClick={guard(() =>
                  dispatch({ type: 'setDevice', device: { ...state.device, [key]: on } }),
                )}
              >
                <Ruby text={say(on ? SETTINGS.soundOn : SETTINGS.soundOff)} mode={mode} />
              </Option>
            ))}
          </fieldset>
        </section>
      ))}
    </>
  )
}

/** ［後で］を選んだ後でも、設定から新しい版の案内をもう一度開ける。 */
function UpdateCheck({
  update,
  mode,
  guard,
  dispatch,
}: Pick<ScreenProps, 'mode' | 'guard' | 'dispatch'> & { readonly update: GameUpdate }) {
  const [requested, setRequested] = useState(false)
  if (!update.available) return null
  const busy = update.status === 'checking' || update.status === 'preparing'
  const check = () => {
    update.remind()
    if (update.ready) {
      dispatch({ type: 'settings', open: false, now: Date.now() })
      return
    }
    setRequested(true)
    update.check()
  }
  return (
    <section className="menu-sec">
      <CmdButton wide disabled={!update.ready && busy} onClick={guard(check)}>
        <Ruby text={say(update.ready ? PWA.openUpdate : PWA.check)} mode={mode} />
      </CmdButton>
      {!update.ready && update.status !== 'ready' && (requested || busy) ? (
        <p className="menu-note" role="status">
          <Ruby text={say(PWA[update.status])} mode={mode} />
        </p>
      ) : null}
    </section>
  )
}

export function AudioSettingsModal(props: ScreenProps & { readonly update: GameUpdate }) {
  const { mode, dispatch, guard, state } = props
  return (
    <Modal
      title={<Ruby text={say(COMMON.settings)} mode={mode} />}
      onClose={guard(() => dispatch({ type: 'settings', open: false, now: Date.now() }))}
      closeLabel={<Ruby text={say(COMMON.close)} mode={mode} />}
      closeAria={toPlainText(say(COMMON.close))}
      tone="window"
    >
      <AudioOptions {...props} />
      {state.route === 'title' && isSaving(state) ? <UpdateCheck {...props} /> : null}
    </Modal>
  )
}

/** 確定したときだけ名前を渡す。閉じる・端末の戻るでは入力ごと破棄する。 */
function RenamePlayer({
  save,
  guard,
  dispatch,
}: Pick<ScreenProps, 'dispatch' | 'guard'> & { readonly save: Save }) {
  const mode = save.profile.display
  const [draft, setDraft] = useState(save.profile.name)
  const name = normalizePlayerName(draft)
  const length = [...draft.trim()].length
  const error = length < 1 || length > PLAYER_NAME_MAX ? SETTINGS.nameLength : SETTINGS.nameSymbol
  return (
    <Modal
      title={<Ruby text={say(SETTINGS.rename)} mode={mode} />}
      onClose={guard(() => dispatch({ type: 'editName', open: false }))}
      closeLabel={<Ruby text={say(SETTINGS.quit)} mode={mode} />}
      closeAria={toPlainText(say(COMMON.close))}
      tone="window"
    >
      <label className="flex min-w-0 flex-col gap-1">
        <span className="create-label">
          <Ruby text={say(SETTINGS.newName)} mode={mode} />
          <span className="create-hint">
            <Ruby text={say(CREATE.nameHint)} mode={mode} />
          </span>
        </span>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="create-input min-w-0"
          autoComplete="off"
          aria-invalid={name === null}
        />
      </label>
      {name === null ? (
        <p className="menu-note" role="status">
          <Ruby text={say(error)} mode={mode} />
        </p>
      ) : null}
      <CmdButton
        wide
        disabled={name === null || name === save.profile.name}
        onClick={guard(() =>
          dispatch({ type: 'renamePlayer', playerId: save.id, name: draft, now: Date.now() }),
        )}
      >
        <Ruby text={say(SETTINGS.useName)} mode={mode} />
      </CmdButton>
    </Modal>
  )
}

export function SettingsModal({
  state,
  save,
  dispatch,
  guard,
  story,
  onPrologue,
  update,
}: ScreenProps & {
  readonly update: GameUpdate
  readonly save: Save
  readonly story: StoryUi | null
  /** ［はじまりの お話］：プロローグをもう一度見る（M22 の D6） */
  readonly onPrologue: () => void
}) {
  const mode = save.profile.display
  const [cloudOpen, setCloudOpen] = useState(false)
  if (state.renameOpen) {
    return <RenamePlayer key={save.id} save={save} guard={guard} dispatch={dispatch} />
  }
  if (cloudOpen) {
    return (
      <CloudSettings
        key={save.id}
        save={save}
        saving={isSaving(state)}
        onClose={() => setCloudOpen(false)}
      />
    )
  }
  // 遊んでいる最中で、決着した結果表示でなければ出られる（判定は step と同じ canExit）
  const inArea = state.route === 'play'
  const exitable = inArea && canExit(save)
  const canPause = exitable && save.run?.mode === 'stage'
  const leave = exitable ? (
    <MenuAction
      tone="exit"
      icon={<Icon name="door" />}
      title={<Ruby text={say(canPause ? SETTINGS.quitStage : SETTINGS.exitArea)} mode={mode} />}
      sub={<Ruby text={say(canPause ? SETTINGS.discardNote : SETTINGS.exitAreaSub)} mode={mode} />}
      onClick={guard(() => dispatch({ type: 'confirmExit', open: true }))}
    />
  ) : null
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
      {canPause ? (
        <MenuAction
          tone="normal"
          icon={<Icon name="home" />}
          title={<Ruby text={say(SETTINGS.returnToMap)} mode={mode} />}
          sub={<Ruby text={say(SETTINGS.resumeNote)} mode={mode} />}
          onClick={guard(() => dispatch({ type: 'navigate', route: 'map', now: Date.now() }))}
        />
      ) : inArea ? (
        leave
      ) : (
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
          {story === null ? null : (
            <MenuAction
              tone="normal"
              icon={<Icon name="book" />}
              title={<Ruby text={story.labels.prologue} mode={mode} />}
              sub={<Ruby text={story.labels.prologueSub} mode={mode} />}
              onClick={guard(onPrologue)}
            />
          )}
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
          <Ruby text={say(SETTINGS.battleSpeed)} mode={mode} />
          <small>
            <Ruby text={say(SETTINGS.battleSpeedNote)} mode={mode} />
          </small>
        </h3>
        <div className="menu-opts">
          {[false, true].map((fastBattle) => (
            <Option
              key={String(fastBattle)}
              selected={state.device.fastBattle === fastBattle}
              onClick={guard(() =>
                dispatch({ type: 'setDevice', device: { ...state.device, fastBattle } }),
              )}
            >
              <Ruby
                text={say(fastBattle ? SETTINGS.fastBattle : SETTINGS.standardBattle)}
                mode={mode}
              />
            </Option>
          ))}
        </div>
      </section>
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
          <Ruby text={say(CREATE.name)} mode={mode} />
          <bdi>{save.profile.name}</bdi>
        </h3>
        <CmdButton wide onClick={guard(() => dispatch({ type: 'editName', open: true }))}>
          <Ruby text={say(SETTINGS.rename)} mode={mode} />
        </CmdButton>
      </section>
      <AudioOptions state={state} dispatch={dispatch} guard={guard} mode={mode} />
      {canPause ? leave : null}
      {state.route === 'map' && saving ? (
        <UpdateCheck update={update} mode={mode} guard={guard} dispatch={dispatch} />
      ) : null}
      <ForAdults mode={mode}>
        <CmdButton variant="quiet" wide onClick={guard(() => setCloudOpen(true))}>
          <Ruby text={say(CLOUD_SETTINGS.title)} mode={mode} />
        </CmdButton>
        {isPreviewQuestion(save.run?.battle?.current?.question) ? (
          <p className="menu-note">
            <Ruby text={say(SETTINGS.previewQuestion)} mode={mode} />
          </p>
        ) : (
          <CmdButton variant="quiet" wide onClick={exportFile}>
            <Ruby text={say(SETTINGS.export)} mode={mode} />
          </CmdButton>
        )}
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
        <ExitConfirm
          mode={mode}
          training={save.run?.mode === 'training'}
          saving={saving}
          onStay={guard(() => dispatch({ type: 'confirmExit', open: false }))}
          onLeave={guard(() => sendGame(dispatch, save, [{ type: 'exit' }]))}
        />
      ) : null}
    </Modal>
  )
}
