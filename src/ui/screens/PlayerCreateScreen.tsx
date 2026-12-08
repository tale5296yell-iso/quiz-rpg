// プレイヤー作成（design.md 6.1・4.1）：名前（1〜8文字）、難易度（初期値：のんびり）、表示モード（初期値：ふりがな。D9）。
// プレイヤーが1人もいないときだけ、いちばん下に「ファイルから 読み込む」（M4 の D7）。

import { type ReactNode, useState } from 'react'
import { normalizePlayerName, PLAYER_NAME_MAX } from '../../data/playerName.ts'
import { DIFFICULTIES, DISPLAY_MODES, type Difficulty, type DisplayMode } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { DIFFICULTY_TEXT, DISPLAY_TEXT } from '../../text/names.ts'
import { COMMON, CREATE } from '../../text/screens.ts'
import { Button } from '../components/Button.tsx'
import { ImportButton } from '../components/ImportButton.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { ForAdults } from '../components/StorageNotice.tsx'
import { newPlayerId } from '../device/ids.ts'
import type { ScreenProps } from './shared.ts'

type ChoiceProps<T extends string> = {
  readonly options: readonly T[]
  readonly value: T
  readonly onChange: (value: T) => void
  readonly render: (value: T) => ReactNode
  readonly name: string
}

/** 選択肢（ラジオボタン）。選んでいるものは枠と〇で示す（色だけにしない） */
function Choice<T extends string>({ options, value, onChange, render, name }: ChoiceProps<T>) {
  return (
    <div className="flex flex-col gap-2" role="radiogroup" aria-label={name}>
      {options.map((option) => {
        const selected = option === value
        return (
          <label
            key={option}
            className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-3 py-2 ${selected ? 'border-emerald-600 bg-emerald-50' : 'border-[var(--wood)] bg-[var(--parchment)]'}`}
          >
            <input
              type="radio"
              name={name}
              className="size-5 accent-emerald-600"
              checked={selected}
              onChange={() => onChange(option)}
            />
            <span className="text-ui flex-1">{render(option)}</span>
            <span aria-hidden="true" className="w-6 text-center text-lg font-bold text-emerald-700">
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
  const [display, setDisplay] = useState<DisplayMode>('furigana')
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
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-4 p-4">
      <h1 className="text-ui text-2xl font-bold">
        <Ruby text={say(CREATE.heading)} mode={mode} />
      </h1>
      <label className="flex flex-col gap-1">
        <span className="text-ui font-bold">
          <Ruby text={say(CREATE.name)} mode={mode} />
          <span className="ml-2 text-sm font-normal text-stone-600">
            <Ruby text={say(CREATE.nameHint)} mode={mode} />
          </span>
        </span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={PLAYER_NAME_MAX * 2}
          autoComplete="off"
          className="min-h-14 rounded-2xl border-2 border-[var(--wood)] bg-[var(--parchment)] px-3 text-xl"
        />
      </label>
      <section className="flex flex-col gap-2">
        <h2 className="text-ui font-bold">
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
              <span className="block text-sm text-stone-600">
                <Ruby text={say(DIFFICULTY_TEXT[d].description)} mode={display} />
              </span>
            </>
          )}
        />
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="text-ui font-bold">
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
              <span className="block text-sm text-stone-600">
                <Ruby text={say(DISPLAY_TEXT[m].description)} mode={m} />
              </span>
            </>
          )}
        />
      </section>
      <Button onClick={create} disabled={!valid}>
        <Ruby text={say(CREATE.create)} mode={display} />
      </Button>
      <Button
        variant="quiet"
        onClick={guard(() => dispatch({ type: 'navigate', route: 'title', now: Date.now() }))}
      >
        <Ruby text={say(COMMON.back)} mode={mode} />
      </Button>
      {state.players.length === 0 ? (
        // 別のブラウザで最初に開いたときは、選択の画面を通らないので、ここにも置く（M4 の D7）
        <ForAdults mode={mode}>
          <ImportButton state={state} dispatch={dispatch} guard={guard} mode={mode} />
        </ForAdults>
      ) : null}
    </main>
  )
}
