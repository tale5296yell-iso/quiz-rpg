// アプリの入口（M3 の 2.2、M4 の 2.2）：コンテンツの読み込み、保存先を開いてプレイヤーを読み込む、保存データが変わったら保存する、
// 画面の状態（useReducer）、画面の切り替え、演出の再生、
// 端末の設定とプレイテストの記録の書き込み、開発用パネル（開発ビルドだけ、動的 import）。

import {
  type CSSProperties,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react'
import { toPlainText } from './data/furigana.ts'
import { ART_URLS, loadContent, loadFixtureContent } from './data/load.ts'
import type { Save } from './data/saveSchema.ts'
import { SAVE_DB_NAME } from './db/db.ts'
import { loadSaves } from './db/loadSaves.ts'
import { openSaveStore, type SaveStore } from './db/saveStore.ts'
import { BALANCE } from './game/balance.ts'
import { createGameContext } from './game/context.ts'
import { say } from './text/entry.ts'
import { COMMON } from './text/screens.ts'
import { preloadImages } from './ui/art/preload.ts'
import { SvgDefs } from './ui/components/Icon.tsx'
import { ImportDialog } from './ui/components/ImportDialog.tsx'
import { applyUrlParams } from './ui/device/deviceSettings.ts'
import { loadDeviceSettings, saveDeviceSettings } from './ui/device/deviceStorage.ts'
import { areaSeed } from './ui/device/ids.ts'
import { useInputGuard } from './ui/effects/useInputGuard.ts'
import { usePlayback } from './ui/effects/usePlayback.ts'
import { useReducedMotion } from './ui/effects/useReducedMotion.ts'
import { useScreenTransition } from './ui/effects/useScreenTransition.ts'
import { loadPlaytestLog, savePlaytestLog } from './ui/playtest/storage.ts'
import { UpdatePrompt } from './ui/pwa/UpdatePrompt.tsx'
import { AdultPanel } from './ui/screens/AdultPanel.tsx'
import { BattleScreen } from './ui/screens/battle/BattleScreen.tsx'
import { CompanionsScreen } from './ui/screens/CompanionsScreen.tsx'
import { DefeatScreen } from './ui/screens/DefeatScreen.tsx'
import { FieldScreen } from './ui/screens/field/FieldScreen.tsx'
import { MapScreen } from './ui/screens/map/MapScreen.tsx'
import { PlayerCreateScreen } from './ui/screens/PlayerCreateScreen.tsx'
import { PlayerSelectScreen } from './ui/screens/PlayerSelectScreen.tsx'
import { SettingsModal } from './ui/screens/SettingsModal.tsx'
import { StatusScreen } from './ui/screens/StatusScreen.tsx'
import type { PlayProps, ScreenProps } from './ui/screens/shared.ts'
import { sendGame } from './ui/screens/shared.ts'
import { StageClearScreen } from './ui/screens/stage/StageClearScreen.tsx'
import { StageSelectScreen } from './ui/screens/stage/StageSelectScreen.tsx'
import { TitleScreen } from './ui/screens/TitleScreen.tsx'
import { VictoryScreen } from './ui/screens/VictoryScreen.tsx'
import { WhistleGift } from './ui/screens/whistle/WhistleGift.tsx'
import { WhistleOverlay } from './ui/screens/whistle/WhistleOverlay.tsx'
import { ZukanScreen } from './ui/screens/ZukanScreen.tsx'
import { useBgm } from './ui/sound/useBgm.ts'
import { useSfx } from './ui/sound/useSfx.ts'
import { appReducer, initialState } from './ui/state/appReducer.ts'
import { currentSave, readyCtx } from './ui/state/appState.ts'
import { planWrites } from './ui/state/persist.ts'
import { inputGuardMs, sceneKey, screenOf } from './ui/state/screen.ts'
import { needsUnloadGuard } from './ui/state/storageView.ts'
import { areaArtUrls } from './ui/view/artView.ts'
import { firstWhistlePrompt, whistleResultView } from './ui/view/whistleView.ts'

/** 開発用パネル（本番のビルドでは import.meta.env.DEV が false になり、チャンクごと消える。D21） */
const DebugPanel = import.meta.env.DEV ? lazy(() => import('./dev/DebugPanel.tsx')) : null
/** 絵の確認の画面（?art。M8 の D9。本番のビルドには入らない） */
const ArtGallery = import.meta.env.DEV ? lazy(() => import('./dev/ArtGallery.tsx')) : null

type DevOptions = {
  readonly seed: number | null
  readonly debug: boolean
  readonly art: boolean
  /** ?autonext（正解の結果表示を自動で進める試し。M9 の D6） */
  readonly autoNextMs: number | null
}

type ContentSource = 'production' | 'fixtures-full' | 'fixtures-sparse'

/** 開発用の fixtures では、読み込み元ごとに別の DB を使う（本番のプレイヤーを修復で壊さないように。M4 の D8） */
function dbNameFor(source: ContentSource): string {
  return source === 'production' ? SAVE_DB_NAME : `${SAVE_DB_NAME}-dev-${source}`
}

/** 最初の保存の後で1回だけ、データを消されにくくするよう頼む（design.md 8.9。使えない環境では何もしない） */
function requestPersist(): Promise<unknown> {
  const storage: StorageManager | undefined = navigator.storage
  return storage?.persist === undefined ? Promise.resolve(false) : storage.persist()
}

function init() {
  const device = applyUrlParams(loadDeviceSettings(), window.location.search)
  return initialState(device, loadPlaytestLog())
}

export function App() {
  const [state, dispatch] = useReducer(appReducer, undefined, init)
  const [dev, setDev] = useState<DevOptions>({
    seed: null,
    debug: false,
    art: false,
    autoNextMs: null,
  })
  const [adultOpen, setAdultOpen] = useState(false)

  // 保存先（M4 の 2.2）。起動の effect が開き、保存の effect が使う
  const storeRef = useRef<SaveStore | null>(null)
  /** 最後に保存の判断をした players（読み込み直後は null。M4 の 2.2） */
  const baselineRef = useRef<readonly Save[] | null>(null)

  // コンテンツの読み込み（開発ビルドでは ?content=fixtures などを読む）→ 保存先を開いて、プレイヤーを読み込む
  useEffect(() => {
    let cancelled = false
    let opened: SaveStore | null = null
    const boot = async () => {
      let source: ContentSource = 'production'
      if (import.meta.env.DEV) {
        const { parseDevParams } = await import('./dev/devParams.ts')
        const params = parseDevParams(window.location.search, true)
        source = params.content
        if (!cancelled)
          setDev({
            seed: params.seed,
            debug: params.debug,
            art: params.art,
            autoNextMs: params.autoNextMs,
          })
      }
      const content =
        source === 'production'
          ? await loadContent()
          : await loadFixtureContent(source === 'fixtures-full' ? 'full' : 'sparse')
      if (cancelled) return
      dispatch({ type: 'contentLoaded', content, balance: BALANCE })

      const store = await openSaveStore({
        dbName: dbNameFor(source),
        persist: requestPersist,
        onVersionChange: () => window.location.reload(),
      })
      opened = store
      if (cancelled) {
        // StrictMode の2回目の起動などで取り消された方は閉じる
        store.close()
        return
      }
      const loaded = await loadSaves(store, createGameContext(content, BALANCE))
      if (cancelled) return
      storeRef.current = loaded.store
      dispatch({
        type: 'savesLoaded',
        players: loaded.players,
        storage: loaded.store.kind === 'indexeddb' ? 'ready' : 'unavailable',
        skippedIds: loaded.skippedIds,
        droppedRunIds: loaded.droppedRunIds,
      })
    }
    boot().catch((error: unknown) => {
      if (!cancelled) dispatch({ type: 'contentFailed', message: String(error) })
    })
    return () => {
      cancelled = true
      opened?.close()
      // 閉じた store に書かないように（開発中の Fast Refresh で起動がやり直されるとき）
      storeRef.current = null
    }
  }, [])

  // プレイヤーの保存データが変わったら、保存先に書く（1問ごとの保存。design.md 8.9、M4 の D1）
  useEffect(() => {
    // 保存先がない間（起動のやり直しの途中）は baseline を進めない。次に書くときに、その間の変更も書く
    const store = storeRef.current
    if (store === null) return
    const plan = planWrites(baselineRef.current, state.players, state.storage, state.failedIds)
    baselineRef.current = plan.baseline
    for (const save of plan.writes) {
      store.put(save).then(
        () => dispatch({ type: 'writeResult', id: save.id, ok: true }),
        () => dispatch({ type: 'writeResult', id: save.id, ok: false }),
      )
    }
  }, [state.players, state.storage, state.failedIds])

  // 端末の設定とプレイテストの記録を、localStorage に書く
  useEffect(() => saveDeviceSettings(state.device), [state.device])
  useEffect(() => savePlaytestLog(state.playtestLog), [state.playtestLog])

  // 保存できないとき・書けなかったときだけ、ページを閉じる前に確かめる（M3 の D19 を M4 の 2.6 で改めた）
  const guardUnload = needsUnloadGuard(state)
  useEffect(() => {
    if (!guardUnload) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [guardUnload])

  const ctx = readyCtx(state)
  const save = currentSave(state)

  // 進行中のエリアの絵を先に読む（M8 の D7。次の敵は advance で乱数で決まるので、エリアの全部）
  const runAreaId = save?.run?.areaId ?? null
  useEffect(() => {
    if (ctx === null || runAreaId === null) return
    const area = ctx.index.areaById.get(runAreaId)
    if (area === undefined) return
    void preloadImages(areaArtUrls(area, ctx.index.monsterById, ctx.content.art, ART_URLS))
  }, [ctx, runAreaId])
  const playback = usePlayback(state, dispatch, ctx)
  useSfx(state, playback.cue, playback.cueIndex)
  const screen = screenOf(state, playback.playing)
  useBgm(state, screen, playback.cue)
  const scene = sceneKey(state, screen, playback.playing)
  const guard = useInputGuard(scene, playback.playing, inputGuardMs(state, screen))
  // 画面の切り替えの演出（ボタンの行動は、今の画面を覆ってから送る）
  const reduced = useReducedMotion()
  const transition = useScreenTransition(state, dispatch, screen, reduced)
  // プレイヤーを選ぶ前の画面は ふりがな なし（M10 でユーザーが決めた）
  const mode = save?.profile.display ?? 'kanji'
  const base: ScreenProps = { state, dispatch: transition.dispatch, guard, mode }
  const phase = transition.phase
  const txName = phase === null ? undefined : `${phase.kind}-${phase.stage}`
  // 呼び笛（M20 の D7・D9）：結果がまだ見られていなければ演出を重ねる。地図・ステージ一覧では、1回目の笛の窓
  const whistle =
    save === null || ctx === null ? null : whistleResultView(save, state.whistleSeen, ctx)
  const gift =
    whistle === null &&
    save !== null &&
    ctx !== null &&
    (screen === 'map' || screen === 'stages') &&
    firstWhistlePrompt(save, ctx)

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
      cueStartedAt: playback.cueStartedAt,
      revealed: playback.revealed,
      interruptible: playback.interruptible,
      finishPlayback: playback.finish,
      autoNextMs: dev.autoNextMs,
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
        body = <MapScreen {...play} justCleared />
        break
      case 'stages':
        body = <StageSelectScreen {...play} />
        break
      case 'stageClear':
        body = <StageClearScreen {...play} />
        break
      case 'status':
        body = <StatusScreen {...play} />
        break
      case 'zukan':
        body = <ZukanScreen {...play} />
        break
      case 'companions':
        body = <CompanionsScreen {...play} />
        break
      case 'battle':
        body = <BattleScreen {...play} />
        break
      case 'interlude':
        body = <FieldScreen {...play} />
        break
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
      <SvgDefs />
      <div
        ref={transition.hostRef}
        className="scr"
        data-tx={txName}
        style={phase === null ? undefined : ({ '--tx-ms': `${phase.ms}ms` } as CSSProperties)}
      >
        {body}
        {phase !== null ? (
          // 幕：切り替えの間のタップを受け止める
          <div key={phase.key} className="tx" aria-hidden="true">
            <i className="tx-vignette" />
            <i className="tx-veil" />
          </div>
        ) : null}
      </div>
      {playback.playing ? (
        // 再生中は、画面のどこをタップしても次の cue へ進める（ボタンには届かない。D10）
        <button
          type="button"
          aria-label={toPlainText(say(COMMON.skip))}
          className="fixed inset-0 z-30 cursor-pointer bg-transparent"
          onClick={playback.tap}
        />
      ) : null}
      {gift && save !== null ? (
        <WhistleGift
          mode={mode}
          onBlow={guard(() =>
            sendGame(dispatch, save, [
              { type: 'firstWhistle', seed: areaSeed(dev.seed, save.eventSeq) },
            ]),
          )}
        />
      ) : null}
      {whistle !== null && ctx !== null ? (
        <WhistleOverlay
          key={whistle.key}
          result={whistle}
          catalog={ctx.content.art}
          mode={mode}
          onDone={() => dispatch({ type: 'whistleSeen', key: whistle.key })}
        />
      ) : null}
      {state.settingsOpen && save !== null ? <SettingsModal {...base} save={save} /> : null}
      {state.content.status === 'ready' ? (
        <ImportDialog
          state={state}
          dispatch={dispatch}
          guard={guard}
          mode={mode}
          balance={state.content.ctx.balance}
        />
      ) : null}
      {adultOpen ? (
        <AdultPanel
          state={state}
          dispatch={dispatch}
          onClose={() => setAdultOpen(false)}
          balance={ctx?.balance ?? null}
        />
      ) : null}
      <UpdatePrompt
        state={state}
        screen={screen}
        playing={playback.playing}
        panelOpen={adultOpen}
        guard={guard}
        mode={mode}
      />
      {ArtGallery !== null && dev.art && ctx !== null ? (
        <Suspense fallback={null}>
          <ArtGallery ctx={ctx} />
        </Suspense>
      ) : null}
      {DebugPanel !== null && dev.debug ? (
        <Suspense fallback={null}>
          <DebugPanel state={state} dispatch={dispatch} />
        </Suspense>
      ) : null}
    </>
  )
}
