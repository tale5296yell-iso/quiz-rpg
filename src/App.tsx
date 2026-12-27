// アプリの入口（M3 の 2.2、M4 の 2.2）：コンテンツの読み込み、保存先を開いてプレイヤーを読み込む、保存データが変わったら保存する、
// 画面の状態（useReducer）、画面の切り替え、演出の再生、
// 端末の設定とプレイテストの記録の書き込み、開発用パネル（開発ビルドだけ、動的 import）。

import {
  type CSSProperties,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import { toPlainText } from './data/furigana.ts'
import { ART_URLS, loadContent, loadFixtureContent } from './data/load.ts'
import type { Save } from './data/saveSchema.ts'
import { disconnectCloud, prepareCloudWrite, startCloud } from './db/cloudSync.ts'
import { SAVE_DB_NAME } from './db/db.ts'
import { loadSaves } from './db/loadSaves.ts'
import { openSaveStore, type SaveStore } from './db/saveStore.ts'
import { BALANCE } from './game/balance.ts'
import { createGameContext } from './game/context.ts'
import { say } from './text/entry.ts'
import { COMMON } from './text/screens.ts'
import { prefetchArt } from './ui/art/backdropPrefetch.ts'
import { EncounterArt } from './ui/art/encounterArt.tsx'
import { preloadImages, retryFailedArt } from './ui/art/preload.ts'
import { DeleteDialog } from './ui/components/DeleteDialog.tsx'
import { SvgDefs } from './ui/components/Icon.tsx'
import { ImportDialog } from './ui/components/ImportDialog.tsx'
import { applyUrlParams } from './ui/device/deviceSettings.ts'
import { loadDeviceSettings, saveDeviceSettings } from './ui/device/deviceStorage.ts'
import { areaSeed } from './ui/device/ids.ts'
import { DialogBack, useDeviceBack } from './ui/effects/useDeviceBack.ts'
import { useInputGuard } from './ui/effects/useInputGuard.ts'
import { usePlayback } from './ui/effects/usePlayback.ts'
import { useReducedMotion } from './ui/effects/useReducedMotion.ts'
import { useScreenTransition } from './ui/effects/useScreenTransition.ts'
import { loadPlaytestLog, savePlaytestLog } from './ui/playtest/storage.ts'
import { UpdatePrompt } from './ui/pwa/UpdatePrompt.tsx'
import { useGameUpdate } from './ui/pwa/useGameUpdate.ts'
import { AdultPanel } from './ui/screens/AdultPanel.tsx'
import { BattleScreen } from './ui/screens/battle/BattleScreen.tsx'
import { CompanionsScreen } from './ui/screens/CompanionsScreen.tsx'
import { DefeatScreen } from './ui/screens/DefeatScreen.tsx'
import { FieldScreen } from './ui/screens/field/FieldScreen.tsx'
import { MapScreen } from './ui/screens/map/MapScreen.tsx'
import { mapMemory } from './ui/screens/map/mapMemory.ts'
import { PlayerCreateScreen } from './ui/screens/PlayerCreateScreen.tsx'
import { PlayerSelectScreen } from './ui/screens/PlayerSelectScreen.tsx'
import { AudioSettingsModal, SettingsModal } from './ui/screens/SettingsModal.tsx'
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
import { type AppAction, currentSave, playKey, readyCtx } from './ui/state/appState.ts'
import { pausedAreaIds } from './ui/state/areaAccess.ts'
import { deviceBackAction } from './ui/state/deviceBack.ts'
import { planWrites } from './ui/state/persist.ts'
import { inputGuardMs, sceneKey, screenOf } from './ui/state/screen.ts'
import { needsUnloadGuard } from './ui/state/storageView.ts'
import type { StoryUi } from './ui/story/types.ts'
import { artPrefetchUrls, memberDecodeUrls } from './ui/view/artLoadView.ts'
import { areaArtUrls } from './ui/view/artView.ts'
import { deferredMonsterImages, deferredMonsterUrls } from './ui/view/deferredArt.ts'
import { routeArt } from './ui/view/routeArt.ts'
import {
  battleScene,
  endingScene,
  entryScene,
  firstCastleWin,
  letterTip,
  mapTop,
  prologueArtTip,
  prologueScene,
  roadAfter,
  type StoryScene,
  sceneId,
  sceneTip,
  withTalker,
} from './ui/view/storyView.ts'
import { firstWhistlePrompt, starGain, whistleResultView } from './ui/view/whistleView.ts'

/** 開発用パネル（本番のビルドでは import.meta.env.DEV が false になり、チャンクごと消える。D21） */
const DebugPanel = import.meta.env.DEV ? lazy(() => import('./dev/DebugPanel.tsx')) : null
/** 絵の確認の画面（?art。M8 の D9。本番のビルドには入らない） */
const ArtGallery = import.meta.env.DEV ? lazy(() => import('./dev/ArtGallery.tsx')) : null

/** 物語（M22 の D1）。物語を入れた版（本番のビルドも。Q7）だけ読む。印が空の版（開発サーバー・e2e 用）では、チャンクごと消える */
const loadStory = import.meta.env.VITE_STORY ? () => import('./story/index.tsx') : null
/** 仮公開の開発用の版のタイトル画面の近道（?debug・?story を押して開く。開発ビルドで、物語を入れた版だけ） */
const DevTitleLinks =
  import.meta.env.DEV && import.meta.env.VITE_STORY
    ? lazy(() => import('./dev/DevTitleLinks.tsx'))
    : null
/** 物語の文の確認の画面（?story。開発ビルドで、物語を入れた版だけ） */
const StoryGallery =
  import.meta.env.DEV && import.meta.env.VITE_STORY
    ? lazy(() => import('./dev/StoryGallery.tsx'))
    : null

type DevOptions = {
  readonly seed: number | null
  readonly debug: boolean
  readonly art: boolean
  readonly story: boolean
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
    story: false,
    autoNextMs: null,
  })
  const [adultOpen, setAdultOpen] = useState(false)
  // 物語（M22）。null なら物語なし（本番・読み込みに失敗したとき）で、今までの画面のまま
  const [story, setStory] = useState<StoryUi | null>(null)
  /** 道中の場面を出す間、預かっているステージの開始（場面を閉じたら送る。D3 の B） */
  const [held, setHeld] = useState<{
    readonly scene: StoryScene
    readonly action: AppAction
  } | null>(null)
  /** メニューの［はじまりの お話］で、プロローグを見返している */
  const [replay, setReplay] = useState(false)
  /** プロローグを見終えて、地図へ下りてくる演出の間（M22） */
  const [arriving, setArriving] = useState(false)
  // 設定から見直したプロローグの終わり：白い霧が晴れて、元の画面に戻る（いその指摘 2026-12-15「パッと唐突」）
  const [mistOut, setMistOut] = useState(false)

  // 保存先（M4 の 2.2）。起動の effect が開き、保存の effect が使う
  const storeRef = useRef<SaveStore | null>(null)
  const update = useGameUpdate()
  const [pendingWrites, setPendingWrites] = useState(0)
  /** 最後に保存の判断をした players（読み込み直後は null。M4 の 2.2） */
  const baselineRef = useRef<readonly Save[] | null>(null)

  // コンテンツの読み込み（開発ビルドでは ?content=fixtures などを読む）→ 保存先を開いて、プレイヤーを読み込む
  useEffect(() => {
    let cancelled = false
    let opened: SaveStore | null = null
    let stopCloud: (() => void) | undefined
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
            story: params.story,
            autoNextMs: params.autoNextMs,
          })
      }
      const content =
        source === 'production'
          ? await loadContent()
          : await loadFixtureContent(source === 'fixtures-full' ? 'full' : 'sparse')
      if (cancelled) return
      dispatch({
        type: 'contentLoaded',
        content,
        balance: BALANCE,
        paused: pausedAreaIds(content.areas, window.location.origin),
      })

      // 物語は、プレイヤーを画面に渡す前に読み終える（起動直後の操作で場面が抜けないように）。
      // 読めなければ、物語なしで遊べる
      if (loadStory !== null) {
        const ui = await loadStory().then(
          (m) => m.storyUi,
          () => null,
        )
        if (cancelled) return
        setStory(ui)
      }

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
      if (source === 'production' && loaded.store.kind === 'indexeddb')
        stopCloud = startCloud(loaded.players, loaded.skippedIds)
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
      stopCloud?.()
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
    if (plan.writes.length > 0) setPendingWrites((n) => n + plan.writes.length)
    for (const save of plan.writes) {
      let saved: ReturnType<typeof prepareCloudWrite> | undefined
      store
        .put(save, () => {
          saved = prepareCloudWrite(save)
        })
        .then(
          async () => {
            const localOnly = (await saved?.()) === 'localOnly'
            dispatch({ type: 'writeResult', save, id: save.id, ok: true, localOnly })
          },
          () => {
            // 失敗した取込前の表示に戻すとき、古い記録を新たな更新とみなして再送しない。
            if (state.importState?.kind === 'writing' && state.importState.save === save)
              baselineRef.current = state.importState.before.players
            dispatch({ type: 'writeResult', save, id: save.id, ok: false })
          },
        )
        .finally(() => setPendingWrites((n) => n - 1))
    }
  }, [state.players, state.storage, state.failedIds, state.importState])

  // 確かめの後で、保存先から1人分を消す。消えたことを確かめてから、画面の一覧から外す
  const deletingId = state.deletion?.kind === 'working' ? state.deletion.id : null
  useEffect(() => {
    if (deletingId === null) return
    const done = (ok: boolean) => dispatch({ type: 'deleteResult', id: deletingId, ok })
    const store = storeRef.current
    if (store === null) done(false)
    else
      store.remove(deletingId).then(
        () => {
          try {
            disconnectCloud(deletingId)
          } catch {
            /* クラウド本体の記録は残す */
          }
          done(true)
        },
        () => done(false),
      )
  }, [deletingId])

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

  // 電波が戻った回数（M28 の前の案B の 4.5）。戻ったら、読めなかった絵の一覧を空にし（世代を進める）、
  // 下の先読み・decode を呼び直す
  const [onlineCount, setOnlineCount] = useState(0)
  useEffect(() => {
    const onOnline = () => {
      retryFailedArt()
      setOnlineCount((n) => n + 1)
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [])
  // 先に保存しないモンスターの絵の組（森より後のエリアの子。修行の子は外さない）
  const deferredImages = useMemo(
    () => (ctx === null ? [] : deferredMonsterImages(ctx.content.areas, ctx.index.monsterById)),
    [ctx],
  )

  // 出発と初戦は同じ更新で始まる。ステージ一覧のうちに絵を開き、初戦の写しに間に合わせる。
  // 冒険の途中で別の一覧を開いた場合は、選んでいるエリアを優先する
  // エリアの絵を先に読む（M8 の D7。次の敵は advance で乱数で決まるので、エリアの全部）。
  // あわせて、今の顔ぶれと控えの絵も decode まで読む（別のエリアで育てた仲間の顔。案B の 4.4 の P1-1）。
  // 出発・再開・交代・仲間が増えた・電波が戻ったときに呼び直す
  const artAreaId = state.route === 'stages' ? state.stageAreaId : (save?.run?.areaId ?? null)
  const memberKey =
    ctx === null || save === null
      ? ''
      : memberDecodeUrls(
          save,
          deferredImages,
          ctx.index.monsterById,
          ctx.content.art,
          ART_URLS,
        ).join('\n')
  useEffect(() => {
    void onlineCount
    if (ctx === null) return
    const area = artAreaId === null ? undefined : ctx.index.areaById.get(artAreaId)
    const areaUrls =
      area === undefined ? [] : areaArtUrls(area, ctx.index.monsterById, ctx.content.art, ART_URLS)
    const members = memberKey === '' ? [] : memberKey.split('\n')
    if (areaUrls.length === 0 && members.length === 0) return
    void preloadImages([...areaUrls, ...members])
  }, [ctx, artAreaId, memberKey, onlineCount])
  // 先に保存しない絵（ステージ地図・木札・背景・モンスター・物語の挿絵）を裏で読む。
  const routePictures = useMemo(() => {
    const pictures: Record<string, string[]> = {}
    for (const area of ctx?.content.areas ?? []) {
      if (area.id === 'forest') continue
      const art = routeArt(area.id)
      if (art) pictures[area.id] = [art.map, art.sign]
    }
    return pictures
  }, [ctx])
  // 保存の一覧を読んだとき（だれも選ぶ前に、家族全員の今つれている仲間の顔）・選んだとき・エリアが行けるようになったとき・
  // 仲間が増えたとき・電波が戻ったとき
  const prefetchKey =
    ctx === null
      ? ''
      : artPrefetchUrls({
          players: state.players,
          current: save,
          areas: ctx.content.areas,
          monsterById: ctx.index.monsterById,
          catalog: ctx.content.art,
          urls: ART_URLS,
          deferredImages,
          routePictures,
          storyPictures: story?.storyPictures,
          selectedAreaId: artAreaId,
        }).join('\n')
  const quickUrls = useMemo(
    () =>
      new Set(
        ctx === null
          ? []
          : [
              ...deferredMonsterUrls(
                ctx.content.areas,
                ctx.index.monsterById,
                ctx.content.art,
                ART_URLS,
              ),
              ...Object.values(story?.storyPictures ?? {}).flat(),
              ...Object.values(routePictures).flat(),
            ],
      ),
    [ctx, story, routePictures],
  )
  useEffect(() => {
    void onlineCount
    const urls = prefetchKey ? prefetchKey.split('\n') : []
    prefetchArt(urls, quickUrls)
    // 初回の先読みがインストールより早かった分を、制御開始後にキャッシュへ入れ直す。
    const sw = navigator.serviceWorker
    if (!sw || sw.controller) return
    const claimed = () => prefetchArt(urls, quickUrls)
    sw.addEventListener('controllerchange', claimed, { once: true })
    return () => sw.removeEventListener('controllerchange', claimed)
  }, [prefetchKey, quickUrls, onlineCount])
  // 戦闘の間に出す物語の場面（登場の演出が終わってから出す）
  const battleTalk =
    story !== null && save !== null && state.route === 'play'
      ? battleScene(save, playKey(save), state.storySeenKey, story.has)
      : null
  const playback = usePlayback(
    state,
    dispatch,
    ctx,
    battleTalk?.kind === 'boss' && battleTalk.first,
  )
  useSfx(state, playback.cue, playback.cueIndex)
  const screen = screenOf(state, playback.playing)
  useBgm(state, screen, playback.cue)
  // プレイヤーを作る間に、プロローグの曲を用意しておく（M22）
  useEffect(() => {
    if (screen === 'create') story?.prepare()
    // ぬしと初めて会う所で曲を待たせない
    if (screen === 'battle') story?.prepareMeet()
  }, [story, screen])
  // 呼び笛（M20 の D7・D9）：結果がまだ見られていなければ演出を重ねる。地図・ステージ一覧では、1回目の笛の窓
  const whistle =
    save === null || ctx === null ? null : whistleResultView(save, state.whistleSeen, ctx)
  // 物語の場面（M22 の D3）。見終わったら印を付けて閉じる
  const onMap = screen === 'map' || screen === 'afterClear'
  const giftReady =
    whistle === null &&
    save !== null &&
    ctx !== null &&
    (screen === 'map' || screen === 'stages') &&
    !(save.run && state.paused.includes(save.run.areaId)) &&
    firstWhistlePrompt(save, ctx)
  const prologue = story !== null && save !== null && onMap ? prologueScene(save, story.has) : null
  const ending =
    story !== null && save !== null && onMap ? endingScene(save, story.has, state.paused) : null
  const top = mapTop({
    prologue: prologue !== null && whistle === null,
    ending: ending !== null && whistle === null,
    gift: giftReady,
  })
  const storyScene = ((): StoryScene | null => {
    if (story === null || save === null || ctx === null) return null
    if (replay) return { kind: 'prologue' }
    if (held !== null) return held.scene
    if (whistle !== null) return null
    if (top === 'prologue') return prologue
    if (top === 'ending') return ending
    if (top === 'gift') return null
    if (screen === 'stages' && state.stageAreaId !== null)
      return entryScene(save, state.stageAreaId, story.has)
    // 戦闘の上：演出の再生が終わってから
    if (state.route === 'play' && state.playedKey === playKey(save)) return battleTalk
    return null
  })()
  // 初勝利の直後だけ、手元が映るまで背後に同じ広間と魔王を残す。再開時は前の戦闘を作らない。
  const [leftHall, setLeftHall] = useState(false)
  const beforeWin = state.transition?.from ?? null
  const hall =
    !leftHall &&
    storyScene?.kind === 'won' &&
    storyScene.areaId === 'castle' &&
    firstCastleWin(beforeWin)
      ? beforeWin
      : null
  const gift = top === 'gift' && !arriving
  const firstArea = ctx?.content.areas[0]
  const storyId = sceneId(storyScene)
  // 場面が出た直後と閉じた直後も、入力を少し止める（連打が下の4択や［次へ］に当たらないように。D2）
  const scene = `${sceneKey(state, screen, playback.playing)}:${replay ? 'replay' : storyId}:${arriving ? 'arriving' : '-'}`
  const guard = useInputGuard(scene, playback.playing, inputGuardMs(state, screen))
  // 画面の切り替えの演出（ボタンの行動は、今の画面を覆ってから送る）
  const reduced = useReducedMotion()
  const transition = useScreenTransition(
    state,
    dispatch,
    screen,
    reduced,
    battleTalk?.kind === 'won',
  )
  // プレイヤーを選ぶ前の画面は ふりがな なし（M10 でユーザーが決めた）
  const mode = save?.profile.display ?? 'kanji'
  /** ステージを始める行動の前に、道中の場面があれば、行動を預かって場面を出す（D3 の B） */
  const dispatchUi = (sent: AppAction) => {
    let action = sent
    if (action.type === 'game' && story !== null && save !== null && ctx !== null) {
      // 切り替えの途中の行動は、今までどおり捨てる
      if (held !== null || transition.phase !== null) return
      const { has, talker } = story
      action = { ...action, bodies: withTalker(save, action.bodies, ctx, has, talker) }
      const road = roadAfter(save, action.bodies, ctx, has, talker)
      if (road !== null) {
        setHeld({ scene: road, action })
        return
      }
    }
    transition.dispatch(action)
  }
  /** 場面を見終えた。印・預かった行動を、同じ操作の中で送る（一覧がもう一度見えないよう、元の dispatch で） */
  const onSceneDone = () => {
    if (storyScene === null || save === null) return
    if (replay) {
      setReplay(false)
      if (storyScene.kind === 'prologue') setMistOut(true)
      return
    }
    const now = Date.now()
    if (
      (storyScene.kind === 'won' || storyScene.kind === 'ending') &&
      storyScene.areaId === 'castle'
    ) {
      setLeftHall(false)
      // 初読直後だけ、城を見ていたときの表示位置を忘れて家のある森を映す。
      if (!save.run || storyScene.kind === 'won') mapMemory.centers.delete(save.id)
      dispatch({ type: 'castleHome', now })
      return
    }
    const tip = sceneTip(storyScene)
    const letter =
      storyScene.kind === 'ending' && storyScene.areaId !== 'skytemple'
        ? [letterTip(storyScene.areaId)]
        : []
    if (tip !== null) dispatch({ type: 'storySeen', tips: [tip, ...letter], now })
    if (storyScene.kind === 'prologue') setArriving(true)
    if (storyScene.kind === 'boss' || storyScene.kind === 'tutorial' || storyScene.kind === 'won')
      dispatch({ type: 'storyPlayed', key: playKey(save) })
    if (held !== null) {
      setHeld(null)
      // 会話の背景と、歩きだす道は同じ絵。暗転をはさまず、そのまま続ける
      transition.cut(held.action)
    }
  }
  // 物語のない版は、今までと同じ（描画のたびに変わらない）関数を渡す。変わると、画面のタイマーがやり直しになる
  const base: ScreenProps = {
    state,
    dispatch: story === null ? transition.dispatch : dispatchUi,
    guard,
    mode,
  }
  const beforePlay = screen === 'title' || screen === 'create' || screen === 'select'
  const phase = transition.phase
  const txName = phase === null ? undefined : `${phase.kind}-${phase.stage}`

  const registerBack = useDeviceBack(
    screen !== 'title',
    phase !== null ||
      playback.playing ||
      storyScene !== null ||
      arriving ||
      mistOut ||
      gift ||
      whistle !== null,
    () => {
      const action = deviceBackAction(screen, Date.now())
      if (action !== null) transition.dispatch(action)
    },
  )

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
      story,
      storyOpen: storyScene !== null || arriving,
      arriving,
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
        // 終章の途中から再開したとき、裏の地図を城の位置で先に描かない。
        body =
          ending?.kind === 'ending' &&
          ending.areaId === 'castle' &&
          !save.run &&
          storyScene === ending ? null : (
            <MapScreen {...play} />
          )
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
        body = (
          <EncounterArt save={save} ctx={ctx}>
            <BattleScreen {...play} />
          </EncounterArt>
        )
        break
      case 'interlude':
        body = <FieldScreen {...play} />
        break
      case 'victory':
        // 勝った後の顔も、その出会いの写しで出す（案B の 4.4）
        body = (
          <EncounterArt save={save} ctx={ctx}>
            {hall ? <BattleScreen {...play} save={hall} /> : <VictoryScreen {...play} />}
          </EncounterArt>
        )
        break
      case 'defeat':
        body = <DefeatScreen {...play} />
        break
    }
  }

  return (
    <DialogBack value={registerBack}>
      <SvgDefs />
      <div
        ref={transition.hostRef}
        className="scr"
        inert={storyScene !== null}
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
      {gift && save !== null && ctx !== null ? (
        <WhistleGift
          ctx={ctx}
          mode={mode}
          guard={guard}
          story={story}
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
          story={story}
          onDone={() => dispatch({ type: 'whistleSeen', key: whistle.key })}
        />
      ) : null}
      {state.settingsOpen && beforePlay ? (
        <AudioSettingsModal {...base} update={update} />
      ) : state.settingsOpen && save !== null ? (
        <SettingsModal
          {...base}
          update={update}
          save={save}
          story={story}
          onPrologue={() => {
            dispatch({ type: 'settings', open: false, now: Date.now() })
            setReplay(true)
          }}
        />
      ) : null}
      {story !== null && storyScene !== null && ctx !== null ? (
        <story.Scene
          key={replay ? 'replay' : storyId}
          scene={storyScene}
          {...(hall ? { onVictoryShown: () => setLeftHall(true) } : {})}
          sound={state.device.sound}
          {...((storyScene.kind === 'won' || storyScene.kind === 'ending') &&
          storyScene.areaId === 'castle' &&
          save
            ? {
                seenArt: (page: string) =>
                  save.tutorial.seenTips.includes(`story:castle:at:${page}`),
                onArt: (page: string) =>
                  dispatch({
                    type: 'storySeen',
                    tips: [`story:castle:at:${page}`],
                    now: Date.now(),
                  }),
                onLetterRead: () =>
                  dispatch({ type: 'storySeen', tips: [letterTip('castle')], now: Date.now() }),
              }
            : {})}
          ctx={ctx}
          mode={mode}
          guard={guard}
          {...(storyScene.kind === 'boss' && storyScene.first
            ? {
                onLetterRead: () =>
                  dispatch({
                    type: 'storySeen',
                    tips: [letterTip(storyScene.areaId)],
                    now: Date.now(),
                  }),
              }
            : {})}
          {...(storyScene.kind === 'prologue' && !replay && save !== null
            ? {
                // 途中でアプリを閉じても、見ていた絵のはじめから（もう一度見るときは、最初から）
                seenArt: (art: string) => save.tutorial.seenTips.includes(prologueArtTip(art)),
                onArt: (art: string) =>
                  dispatch({ type: 'storySeen', tips: [prologueArtTip(art)], now: Date.now() }),
              }
            : {})}
          star={starGain(save, ctx)}
          onDone={onSceneDone}
        />
      ) : null}
      {story !== null && mistOut ? (
        <div className="st-mist-out" aria-hidden="true" onAnimationEnd={() => setMistOut(false)} />
      ) : null}
      {story !== null && arriving && ctx !== null && firstArea !== undefined ? (
        <story.MapArrival
          area={firstArea}
          ctx={ctx}
          mode={mode}
          onDone={() => setArriving(false)}
        />
      ) : null}
      {state.content.status === 'ready' ? (
        <>
          <ImportDialog
            state={state}
            dispatch={dispatch}
            guard={guard}
            mode={mode}
            balance={state.content.ctx.balance}
          />
          <DeleteDialog
            state={state}
            dispatch={dispatch}
            guard={guard}
            mode={mode}
            balance={state.content.ctx.balance}
          />
        </>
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
        update={update}
        saving={pendingWrites > 0}
        state={state}
        screen={screen}
        playing={playback.playing || transition.phase !== null}
        panelOpen={
          adultOpen || storyScene !== null || whistle !== null || gift || arriving || mistOut
        }
        guard={guard}
        mode={mode}
      />
      {ArtGallery !== null && dev.art && ctx !== null ? (
        <Suspense fallback={null}>
          <ArtGallery ctx={ctx} />
        </Suspense>
      ) : null}
      {StoryGallery !== null && dev.story && ctx !== null ? (
        <Suspense fallback={null}>
          <StoryGallery ctx={ctx} />
        </Suspense>
      ) : null}
      {DevTitleLinks !== null && screen === 'title' && !dev.debug && !dev.story && !dev.art ? (
        <Suspense fallback={null}>
          <DevTitleLinks />
        </Suspense>
      ) : null}
      {DebugPanel !== null && dev.debug ? (
        <Suspense fallback={null}>
          <DebugPanel
            state={state}
            dispatch={dispatch}
            play={story === null ? transition.dispatch : dispatchUi}
            story={story}
            // 登場の演出の途中も、この後に会話が出るなら押せないようにする（会話を飛ばすと、章の終わりも出なくなる）
            talking={
              storyScene !== null || held !== null || (playback.playing && battleTalk !== null)
            }
          />
        </Suspense>
      ) : null}
    </DialogBack>
  )
}
