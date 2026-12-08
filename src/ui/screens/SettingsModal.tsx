// せってい（design.md 4.2・6.1、M3 の 2.4）：難易度（次の戦闘から）、表示モード、タイトルへ。
// 選んでいるものは「〇」と枠で示す（色だけにしない）。

import type { ReactNode } from 'react'
import type { SaveV1 } from '../../data/saveSchema.ts'
import { DIFFICULTIES, DISPLAY_MODES } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { DIFFICULTY_TEXT, DISPLAY_TEXT } from '../../text/names.ts'
import { COMMON, SETTINGS } from '../../text/screens.ts'
import { Button } from '../components/Button.tsx'
import { Modal } from '../components/Modal.tsx'
import { Ruby } from '../components/Ruby.tsx'
import type { ScreenProps } from './shared.ts'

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
      className={`text-ui flex min-h-14 items-center gap-2 rounded-2xl border-2 px-3 py-2 text-left ${selected ? 'border-emerald-600 bg-emerald-50' : 'border-[var(--wood)] bg-[var(--parchment)]'}`}
    >
      <span className="flex-1">{children}</span>
      <span aria-hidden="true" className="w-6 text-center text-lg font-bold text-emerald-700">
        {selected ? '〇' : ''}
      </span>
    </button>
  )
}

export function SettingsModal({ save, dispatch, guard }: ScreenProps & { readonly save: SaveV1 }) {
  const mode = save.profile.display
  const close = guard(() => dispatch({ type: 'settings', open: false }))
  return (
    <Modal
      title={<Ruby text={say(SETTINGS.heading)} mode={mode} />}
      onClose={close}
      closeLabel={<Ruby text={say(COMMON.close)} mode={mode} />}
    >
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
      <Button
        variant="quiet"
        onClick={guard(() => dispatch({ type: 'navigate', route: 'title', now: Date.now() }))}
      >
        <Ruby text={say(SETTINGS.toTitle)} mode={mode} />
      </Button>
    </Modal>
  )
}
