// アプリの入口（M3 の 2.2）：コンテンツの読み込み、画面の状態（useReducer）、画面の切り替え、演出の再生、
// 端末の設定とプレイテストの記録の書き込み、開発用パネル（開発ビルドだけ、動的 import）。

import { lazy, type ReactNode, Suspense, useEffect, useReducer, useState } from 'react'
import { toPlainText } from './data/furigana.ts'
import { loadContent, loadFixtureContent } from './data/load.ts'
import { BALANCE } from './game/balance.ts'
import { say } from './text/entry.ts'
import { COMMON } from './text/screens.ts'
import {
  applyUrlParams,
  loadDeviceSettings,
  saveDeviceSettings,
} from './ui/device/deviceSettings.ts'
import { useInputGuard } from './ui/effects/useInputGuard.ts'
import { usePlayback } from './ui/effects/usePlayback.ts'
import { loadPlaytestLog, savePlaytestLog } from './ui/playtest/storage.ts'
import { AdultPanel } from './ui/screens/AdultPanel.tsx'
import { AfterClearScreen } from './ui/screens/AfterClearScreen.tsx'
import { BattleScreen } from './ui/screens/BattleScreen.tsx'
import { DefeatScreen } from './ui/screens/DefeatScreen.tsx'
import { MapScreen } from './ui/screens/MapScreen.tsx'
import { PlayerCreateScreen } from './ui/screens/PlayerCreateScreen.tsx'
import { PlayerSelectScreen } from './ui/screens/PlayerSelectScreen.tsx'
import { SettingsModal } from './ui/screens/SettingsModal.tsx'
import type { PlayProps, ScreenProps } from './ui/screens/shared.ts'
import { TitleScreen } from './ui/screens/TitleScreen.tsx'
import { VictoryScreen } from './ui/screens/VictoryScreen.tsx'
import { appReducer, initialState } from './ui/state/appReducer.ts'
import { currentSave, readyCtx } from './ui/state/appState.ts'
import { inputGuardMs, sceneKey, screenOf } from './ui/state/screen.ts'

/** 開発用パネル（本番のビルドでは import.meta.env.DEV が false になり、チャンクごと消える。D21） */
const DebugPanel = import.meta.env.DEV ? lazy(() => import('./dev/DebugPanel.tsx')) : null

type DevOptions = { readonly seed: number | null; readonly debug: boolean }

function init() {
  const device = applyUrlParams(loadDeviceSettings(), window.location.search)
  return initialState(device, loadPlaytestLog())
}

export function App() {
  const [state, dispatch] = useReducer(appReducer, undefined, init)
  const [dev, setDev] = useState<DevOptions>({ seed: null, debug: false })
  const [adultOpen, setAdultOpen] = useState(false)

  // コンテンツの読み込み（開発ビルドでは ?content=fixtures などを読む）
  useEffect(() => {
    let cancelled = false
    const boot = async () => {
      let source: 'production' | 'fixtures-full' | 'fixtures-sparse' = 'production'
      if (import.meta.env.DEV) {
        const { parseDevParams } = await import('./dev/devParams.ts')
        const params = parseDevParams(window.location.search, true)
        source = params.content
        if (!cancelled) setDev({ seed: params.seed, debug: params.debug })
      }
      const content =
        source === 'production'
          ? await loadContent()
          : await loadFixtureContent(source === 'fixtures-full' ? 'full' : 'sparse')
      if (!cancelled) dispatch({ type: 'contentLoaded', content, balance: BALANCE })
    }
    boot().catch((error: unknown) => {
      if (!cancelled) dispatch({ type: 'contentFailed', message: String(error) })
    })
    return () => {
      cancelled = true
    }
  }, [])

  // 端末の設定とプレイテストの記録を、localStorage に書く
  useEffect(() => saveDeviceSettings(state.device), [state.device])
  useEffect(() => savePlaytestLog(state.playtestLog), [state.playtestLog])

  // メモリ上のプレイヤーなので、ページを閉じる前に確かめる（M4 で保存ができたら外す。D19）
  const hasPlayers = state.players.length > 0
  useEffect(() => {
    if (!hasPlayers) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [hasPlayers])

  const ctx = readyCtx(state)
  const save = currentSave(state)
  const playback = usePlayback(state, dispatch, ctx)
  const screen = screenOf(state, playback.playing)
  const scene = sceneKey(state, screen, playback.playing)
  const guard = useInputGuard(scene, playback.playing, inputGuardMs(state, screen))
  const mode = save?.profile.display ?? 'furigana'
  const base: ScreenProps = { state, dispatch, guard, mode }

  let body: ReactNode
  if (save === null || ctx === null) {
    body =
      screen === 'select' ? (
        <PlayerSelectScreen {...base} />
      ) : screen === 'create' ? (
        <PlayerCreateScreen {...base} />
      ) : (
        <TitleScreen {...base} onOpenAdmin={() => setAdultOpen(true)} />
      )
  } else {
    const play: PlayProps = {
      ...base,
      save,
      ctx,
      cue: playback.cue,
      cueIndex: playback.cueIndex,
      fixedSeed: dev.seed,
      showQuestionId: dev.debug || state.device.showQuestionId,
    }
    switch (screen) {
      case 'title':
        body = <TitleScreen {...base} onOpenAdmin={() => setAdultOpen(true)} />
        break
      case 'select':
        body = <PlayerSelectScreen {...base} />
        break
      case 'create':
        body = <PlayerCreateScreen {...base} />
        break
      case 'map':
        body = <MapScreen {...play} />
        break
      case 'afterClear':
        body = <AfterClearScreen {...play} />
        break
      case 'battle':
        body = <BattleScreen {...play} />
        break
      case 'interlude':
      case 'victory':
        body = <VictoryScreen {...play} />
        break
      case 'defeat':
        body = <DefeatScreen {...play} />
        break
    }
  }

  return (
    <>
      {body}
      {playback.playing ? (
        // 再生中は、画面のどこをタップしても次の cue へ進める（ボタンには届かない。D10）
        <button
          type="button"
          aria-label={toPlainText(say(COMMON.skip))}
          className="fixed inset-0 z-30 cursor-pointer bg-transparent"
          onClick={playback.tap}
        />
      ) : null}
      {state.settingsOpen && save !== null ? <SettingsModal {...base} save={save} /> : null}
      {adultOpen ? (
        <AdultPanel state={state} dispatch={dispatch} onClose={() => setAdultOpen(false)} />
      ) : null}
      {DebugPanel !== null && dev.debug ? (
        <Suspense fallback={null}>
          <DebugPanel state={state} dispatch={dispatch} />
        </Suspense>
      ) : null}
    </>
  )
}
