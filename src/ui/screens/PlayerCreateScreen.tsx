// プレイヤー作成（design.md 6.1・4.1）：名前（1〜8文字）、難易度（初期値：のんびり）、表示モード（初期値：ふりがな。D9）。
// プレイヤーが1人もいないときだけ、いちばん下に「ファイルから 読み込む」（M4 の D7）。

import { type ReactNode, useState } from 'react'
import { normalizePlayerName, PLAYER_NAME_MAX } from '../../data/playerName.ts'
import { EMPTY_ART_CATALOG } from '../../data/schema.ts'
import { DIFFICULTIES, DISPLAY_MODES, type Difficulty, type DisplayMode } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { DIFFICULTY_TEXT, DISPLAY_TEXT } from '../../text/names.ts'
import { COMMON, CREATE } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { ImportButton } from '../components/ImportButton.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { SettingsButton } from '../components/SettingsButton.tsx'
import { ForAdults } from '../components/StorageNotice.tsx'
import { Window } from '../components/Window.tsx'
import { newPlayerId } from '../device/ids.ts'
import { MoveHint } from '../pwa/MoveHint.tsx'
import { MenuScreen } from './MenuScreen.tsx'
import type { ScreenProps } from './shared.ts'

type ChoiceProps<T extends string> = {
  readonly options: readonly T[]
  readonly value: T
  readonly onChange: (value: T) => void
  readonly render: (value: T) => ReactNode
  readonly name: string
}

/** 選択肢（ラジオボタン）。選んでいるものは枠と〇で示す（色だけにしない。設定の画面と同じ見た目） */
function Choice<T extends string>({ options, value, onChange, render, name }: ChoiceProps<T>) {
  return (
    <div className="flex flex-col gap-2" role="radiogroup" aria-label={name}>
      {options.map((option) => {
        const selected = option === value
        return (
          <label key={option} className={`cbtn q-option ${selected ? 'q-option-on' : ''}`}>
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={selected}
              onChange={() => onChange(option)}
            />
            <span className="flex-1">{render(option)}</span>
            <span aria-hidden="true" className="q-option-mark">
              {selected ? '〇' : ''}
            </span>
          </label>
        )
      })}
    </div>
  )
}

export function PlayerCreateScreen({ state, dispatch, guard, mode }: ScreenProps) {
  const [name, setName] = useState('')
  const [difficulty, setDifficulty] = useState<Difficulty>('relaxed')
  // 初期値は ふりがな なし（M10 でユーザーが決めた。design.md 4.12。必要な人は ここで選ぶ）
  const [display, setDisplay] = useState<DisplayMode>('kanji')
  const valid = normalizePlayerName(name) !== null
  const create = guard(() => {
    if (!valid) return
    dispatch({
      type: 'createPlayer',
      id: newPlayerId(),
      now: Date.now(),
      name,
      difficulty,
      display,
    })
  })
  return (
    <MenuScreen
      catalog={state.content.status === 'ready' ? state.content.ctx.content.art : EMPTY_ART_CATALOG}
      kind="title"
      heading={say(CREATE.heading)}
      mode={mode}
      className="create-screen"
      corner={<SettingsButton dispatch={dispatch} guard={guard} mode={mode} />}
      footer={
        <>
          <CmdButton variant="primary" wide go onClick={create} disabled={!valid}>
            <Ruby text={say(CREATE.create)} mode={display} />
          </CmdButton>
          <CmdButton
            variant="quiet"
            wide
            onClick={guard(() => dispatch({ type: 'navigate', route: 'title', now: Date.now() }))}
          >
            <Ruby text={say(COMMON.back)} mode={mode} />
          </CmdButton>
        </>
      }
    >
      <Window className="create-win">
        <label className="flex flex-col gap-1">
          <span className="create-label">
            <Ruby text={say(CREATE.name)} mode={mode} />
            <span className="create-hint">
              <Ruby text={say(CREATE.nameHint)} mode={mode} />
            </span>
          </span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={PLAYER_NAME_MAX * 2}
            autoComplete="off"
            className="create-input"
          />
        </label>
        <section className="flex flex-col gap-2">
          <h2 className="create-label">
            <Ruby text={say(CREATE.difficulty)} mode={display} />
          </h2>
          <Choice
            name="difficulty"
            options={DIFFICULTIES}
            value={difficulty}
            onChange={setDifficulty}
            render={(d) => (
              <>
                <span className="block text-lg font-bold">
                  <Ruby text={say(DIFFICULTY_TEXT[d].name)} mode={display} />
                </span>
                <span className="q-option-sub">
                  <Ruby text={say(DIFFICULTY_TEXT[d].description)} mode={display} />
                </span>
              </>
            )}
          />
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="create-label">
            <Ruby text={say(CREATE.display)} mode={display} />
          </h2>
          <Choice
            name="display"
            options={[...DISPLAY_MODES].reverse()}
            value={display}
            onChange={setDisplay}
            render={(m) => (
              <>
                <span className="block text-lg font-bold">
                  <Ruby text={say(DISPLAY_TEXT[m].name)} mode={m} />
                </span>
                <span className="q-option-sub">
                  <Ruby text={say(DISPLAY_TEXT[m].description)} mode={m} />
                </span>
              </>
            )}
          />
        </section>
      </Window>
      {state.players.length === 0 ? (
        // 別のブラウザで最初に開いたときは、選択の画面を通らないので、ここにも置く（M4 の D7）
        <ForAdults mode={mode}>
          <MoveHint state={state} mode={mode} />
          <ImportButton state={state} dispatch={dispatch} guard={guard} mode={mode} />
        </ForAdults>
      ) : null}
    </MenuScreen>
  )
}
