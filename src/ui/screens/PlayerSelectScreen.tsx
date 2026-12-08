// プレイヤー選択（design.md 6.1）：名前、Lv、クリアしたエリア、あたらしく つくる。
// 保存の知らせ、読めないデータの知らせ（一覧の下）、いちばん下の「大人の 人へ」の欄に「ファイルから 読み込む」（M4 の 2.6・D7）。

import { playerStatus } from '../../game/save.ts'
import { say } from '../../text/entry.ts'
import { COMMON, SELECT, STORAGE } from '../../text/screens.ts'
import { Button } from '../components/Button.tsx'
import { ImportButton } from '../components/ImportButton.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { ForAdults, StorageNotice } from '../components/StorageNotice.tsx'
import { hasSkippedSaves } from '../state/storageView.ts'
import type { ScreenProps } from './shared.ts'

export function PlayerSelectScreen({ state, dispatch, guard, mode }: ScreenProps) {
  const ctx = state.content.status === 'ready' ? state.content.ctx : null
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-4 p-4">
      <h1 className="text-ui text-2xl font-bold">
        <Ruby text={say(SELECT.heading)} mode={mode} />
      </h1>
      <StorageNotice state={state} mode={mode} />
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
      {hasSkippedSaves(state) ? (
        // 子どもが「自分の名前がない」と気づく場所に出す（D3）
        <p role="status" className="text-ui ruby-lines text-sm text-stone-700">
          <span aria-hidden="true" className="mr-1">
            ⚠
          </span>
          <Ruby text={say(STORAGE.skipped)} mode={mode} />
        </p>
      ) : null}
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
      <ForAdults mode={mode}>
        <ImportButton state={state} dispatch={dispatch} guard={guard} mode={mode} />
      </ForAdults>
    </main>
  )
}
