// プレイヤー選択（design.md 6.1、M10 の D7）：タイトルの絵を暗く敷き、窓「だれが 遊ぶ？」に、プレイヤーごとの大きな行
// （紋章・名前・Lv・クリアしたエリア）。［新しく 作る］。保存の知らせ、読めないデータの知らせ（一覧の下）、
// いちばん下の「大人の 人へ」の欄に「ファイルから 読み込む」（M4 の 2.6・D7）。

import { EMPTY_ART_CATALOG } from '../../data/schema.ts'
import { playerStatus } from '../../game/save.ts'
import { say } from '../../text/entry.ts'
import { COMMON, SELECT, STORAGE } from '../../text/screens.ts'
import { BgmToggle } from '../components/BgmToggle.tsx'
import { CmdButton } from '../components/CmdButton.tsx'
import { Emblem } from '../components/Icon.tsx'
import { ImportButton } from '../components/ImportButton.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { ForAdults, StorageNotice } from '../components/StorageNotice.tsx'
import { Window } from '../components/Window.tsx'
import { hasSkippedSaves } from '../state/storageView.ts'
import { MenuScreen } from './MenuScreen.tsx'
import type { ScreenProps } from './shared.ts'

export function PlayerSelectScreen({ state, dispatch, guard, mode }: ScreenProps) {
  const ctx = state.content.status === 'ready' ? state.content.ctx : null
  return (
    <MenuScreen
      catalog={ctx?.content.art ?? EMPTY_ART_CATALOG}
      kind="title"
      corner={<BgmToggle state={state} dispatch={dispatch} guard={guard} mode={mode} />}
      heading={say(SELECT.heading)}
      mode={mode}
      footer={
        <CmdButton
          variant="quiet"
          wide
          onClick={guard(() => dispatch({ type: 'navigate', route: 'title', now: Date.now() }))}
        >
          <Ruby text={say(COMMON.back)} mode={mode} />
        </CmdButton>
      }
    >
      <StorageNotice state={state} mode={mode} />
      {state.players.length > 0 ? (
        <Window className="sel-win">
          <ul className="sel-list">
            {state.players.map((player) => {
              const level = ctx === null ? 1 : playerStatus(player, ctx.balance).level
              // クリアしたエリアのうち、一番奥のもの1つだけ（全部並べると行が縦に伸びる。M16 の実機の指摘）
              const cleared = player.progress.clearedAreaIds
                .map((id) => ctx?.index.areaById.get(id))
                .filter((area) => area !== undefined)
                .sort((a, b) => b.order - a.order)
                .slice(0, 1)
                .map((area) => area.name)
              return (
                <li key={player.id}>
                  <button
                    type="button"
                    className="cbtn sel-row"
                    onClick={guard(() =>
                      dispatch({ type: 'selectPlayer', id: player.id, now: Date.now() }),
                    )}
                  >
                    <Emblem />
                    <span className="sel-name">{player.profile.name}</span>
                    <span className="sel-meta">
                      <span className="sel-lv">
                        <Ruby text={say(COMMON.level, { level })} mode={player.profile.display} />
                      </span>
                      {cleared.map((name) => (
                        <span key={name} className="sel-clear">
                          <Ruby
                            text={say(SELECT.cleared, { area: name })}
                            mode={player.profile.display}
                          />
                        </span>
                      ))}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </Window>
      ) : null}
      {hasSkippedSaves(state) ? (
        // 子どもが「自分の名前がない」と気づく場所に出す（M4 の D3）
        <p role="status" className="notice notice-kid ruby-lines">
          <span aria-hidden="true" className="mr-1">
            ⚠
          </span>
          <Ruby text={say(STORAGE.skipped)} mode={mode} />
        </p>
      ) : null}
      <CmdButton
        variant="primary"
        wide
        go
        onClick={guard(() => dispatch({ type: 'navigate', route: 'create', now: Date.now() }))}
      >
        <Ruby text={say(SELECT.newPlayer)} mode={mode} />
      </CmdButton>
      <ForAdults mode={mode}>
        <ImportButton state={state} dispatch={dispatch} guard={guard} mode={mode} />
      </ForAdults>
    </MenuScreen>
  )
}
