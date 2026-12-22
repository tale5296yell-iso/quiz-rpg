// プレイヤー選択（design.md 6.1、M10 の D7）：タイトルの絵を暗く敷き、窓「だれが 遊ぶ？」に、プレイヤーごとの大きな行
// （紋章・名前・Lv・クリアしたエリア）。［新しく 作る］。保存の知らせ、読めないデータの知らせ（一覧の下）、
// いちばん下の「大人の 人へ」の欄に「ファイルから 読み込む」（M4 の 2.6・D7）と「セーブデータを 消す」。
// M16 の実機の指摘（ふだん使わない下半分が毎回出る）で：［戻る］は左上の［タイトル］に、「大人の 人へ」は
// 押すと開く1行にたたみ、遊び手がいれば［新しく 作る］は一覧の最後の点線の行にした（いなければ金の大きなボタン）。

import { EMPTY_ART_CATALOG } from '../../data/schema.ts'
import { highestCompanionLevel } from '../../game/party.ts'
import { say } from '../../text/entry.ts'
import { COMMON, DELETE, MAP, SELECT, STORAGE } from '../../text/screens.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { Emblem, Icon } from '../components/Icon.tsx'
import { ImportButton } from '../components/ImportButton.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { SettingsButton } from '../components/SettingsButton.tsx'
import { StorageNotice } from '../components/StorageNotice.tsx'
import { Window } from '../components/Window.tsx'
import { MoveHint } from '../pwa/MoveHint.tsx'
import { hasSkippedSaves } from '../state/storageView.ts'
import { MenuScreen } from './MenuScreen.tsx'
import type { ScreenProps } from './shared.ts'

export function PlayerSelectScreen({ state, dispatch, guard, mode }: ScreenProps) {
  const ctx = state.content.status === 'ready' ? state.content.ctx : null
  return (
    <MenuScreen
      catalog={ctx?.content.art ?? EMPTY_ART_CATALOG}
      kind="title"
      corner={<SettingsButton dispatch={dispatch} guard={guard} mode={mode} />}
      mode={mode}
      className="sel-screen"
      cornerLeft={
        <button
          type="button"
          className="menu-corner-btn menu-home"
          onClick={guard(() => dispatch({ type: 'navigate', route: 'title', now: Date.now() }))}
        >
          <Icon name="home" />
          <Ruby text={say(MAP.home)} mode={mode} />
        </button>
      }
      footer={
        <details className="adults-fold">
          <summary className="adults-fold-head">
            <Ruby text={say(STORAGE.forAdults)} mode={mode} />
          </summary>
          <MoveHint state={state} mode={mode} />
          <ImportButton state={state} dispatch={dispatch} guard={guard} mode={mode} />
          {state.players.length > 0 ? (
            <CmdButton variant="quiet" wide onClick={guard(() => dispatch({ type: 'deleteOpen' }))}>
              <Ruby text={say(DELETE.button)} mode={mode} />
            </CmdButton>
          ) : null}
        </details>
      }
    >
      {/* 見出しは窓と一緒に画面の真ん中あたりへ（下ががら空きにならないように。M16 の実機の指摘） */}
      <h1 className="menu-head sel-head ruby-lines">
        <Ruby text={say(SELECT.heading)} mode={mode} />
      </h1>
      <StorageNotice state={state} mode={mode} />
      {state.players.length > 0 ? (
        <Window className="sel-win">
          <ul className="sel-list">
            {state.players.map((player) => {
              const level = ctx === null ? 1 : (highestCompanionLevel(player, ctx.balance) ?? 1)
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
            <li>
              <button
                type="button"
                className="cbtn sel-row sel-new"
                onClick={guard(() =>
                  dispatch({ type: 'navigate', route: 'create', now: Date.now() }),
                )}
              >
                <span className="sel-new-plus" aria-hidden="true">
                  ＋
                </span>
                <span className="sel-new-text">
                  <Ruby text={say(SELECT.newPlayer)} mode={mode} />
                </span>
              </button>
            </li>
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
      {state.players.length === 0 ? (
        <CmdButton
          variant="primary"
          wide
          go
          onClick={guard(() => dispatch({ type: 'navigate', route: 'create', now: Date.now() }))}
        >
          <Ruby text={say(SELECT.newPlayer)} mode={mode} />
        </CmdButton>
      ) : null}
    </MenuScreen>
  )
}
