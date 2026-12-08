// プレイヤー選択（design.md 6.1）：名前、Lv、クリアしたエリア、あたらしく つくる。

import { playerStatus } from '../../game/save.ts'
import { say } from '../../text/entry.ts'
import { COMMON, SELECT } from '../../text/screens.ts'
import { Button } from '../components/Button.tsx'
import { Ruby } from '../components/Ruby.tsx'
import type { ScreenProps } from './shared.ts'

export function PlayerSelectScreen({ state, dispatch, guard, mode }: ScreenProps) {
  const ctx = state.content.status === 'ready' ? state.content.ctx : null
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-4 p-4">
      <h1 className="text-ui text-2xl font-bold">
        <Ruby text={say(SELECT.heading)} mode={mode} />
      </h1>
      <ul className="flex flex-col gap-3">
        {state.players.map((player) => {
          const level = ctx === null ? 1 : playerStatus(player, ctx.balance).level
          const cleared = player.progress.clearedAreaIds
            .map((id) => ctx?.index.areaById.get(id)?.name)
            .filter((name): name is string => name !== undefined)
          return (
            <li key={player.id}>
              <Button
                variant="secondary"
                className="flex w-full items-center justify-between gap-2 text-left"
                onClick={guard(() =>
                  dispatch({ type: 'selectPlayer', id: player.id, now: Date.now() }),
                )}
              >
                <span className="text-xl">{player.profile.name}</span>
                <span className="flex flex-col items-end text-sm">
                  <Ruby text={say(COMMON.level, { level })} mode={player.profile.display} />
                  {cleared.map((name) => (
                    <Ruby
                      key={name}
                      text={say(SELECT.cleared, { area: name })}
                      mode={player.profile.display}
                    />
                  ))}
                </span>
              </Button>
            </li>
          )
        })}
      </ul>
      <Button
        onClick={guard(() => dispatch({ type: 'navigate', route: 'create', now: Date.now() }))}
      >
        <Ruby text={say(SELECT.newPlayer)} mode={mode} />
      </Button>
      <Button
        variant="quiet"
        onClick={guard(() => dispatch({ type: 'navigate', route: 'title', now: Date.now() }))}
      >
        <Ruby text={say(COMMON.back)} mode={mode} />
      </Button>
    </main>
  )
}
