// 開発用パネル（?debug。開発ビルドだけ。M3 の 2.10・D12・D21）。
// App.tsx から動的 import する。文言は子どもに見せないので、ここに直接書く（src/text の検査の対象外）。

import { type Dispatch, useEffect, useState } from 'react'
import { toPlainText } from '../data/furigana.ts'
import { ART_URLS } from '../data/load.ts'
import type { Save } from '../data/saveSchema.ts'
import { areaMonsterIds } from '../game/stages.ts'
import { preloadImages } from '../ui/art/preload.ts'
import { newPlayerId } from '../ui/device/ids.ts'
import { summarizeLog } from '../ui/playtest/log.ts'
import { formatLogTime } from '../ui/playtest/storage.ts'
import { TRACK_IDS, type TrackId } from '../ui/sound/bgm/tracks.ts'
import { setBgmOverride } from '../ui/sound/player.ts'
import type { AppAction, AppState } from '../ui/state/appState.ts'
import { currentSave, playKey, readyCtx } from '../ui/state/appState.ts'
import type { StoryUi } from '../ui/story/types.ts'
import { areaArtUrls } from '../ui/view/artView.ts'
import { battleScene, roadAfter } from '../ui/view/storyView.ts'
import {
  addCompanion,
  addExp,
  addFeathers,
  addShards,
  addVisits,
  atClear,
  clearNextArea,
  clearStage,
  defeatAreaMonsters,
  fillSkills,
  giveWhistle,
  pityToLimit,
  replayLastEnding,
  setCompanionsLevel,
  setEnemyHp,
  setMembersHp,
  skipToBoss,
  trainWithLastForm,
  unclearLastArea,
  whistleFor,
  winFight,
} from './debugOps.ts'
import { forestTrial, trialAreas } from './forestTrial.ts'
import { TRIALS, type Trial, trialActions } from './volcanoTrial.ts'

const EXP_STEP = 10

export type DebugPanelProps = {
  readonly state: AppState
  readonly dispatch: Dispatch<AppAction>
  /** 画面のボタンと同じ送り方（物語の会話をはさむ） */
  readonly play: (action: AppAction) => void
  readonly story: StoryUi | null
  /** 物語の会話の途中（進めると、会話が消えてしまう） */
  readonly talking: boolean
}

export default function DebugPanel({ state, dispatch, play, story, talking }: DebugPanelProps) {
  const params = new URLSearchParams(window.location.search)
  const routeRequested = params.has('forest') || params.has('route')
  const [routeArea, setRouteArea] = useState(
    () => trialAreas.find((a) => a === params.get('route')) ?? 'forest',
  )
  const toy = params.has('toyland')
  const temple = !toy && params.has('seatemple')
  const trialId = toy ? 'toyland' : temple ? 'seatemple' : 'volcano'
  const battleRequested = toy || temple || params.has('volcano')
  const trialLabel = toy ? 'おもちゃの国' : temple ? '海の底の神殿' : '火山'
  // ホーム画面からは章指定のない /?debug で起動する。専用の試遊リンクだけ戦闘を優先する。
  const [chooseChapter, setChooseChapter] = useState(routeRequested || !battleRequested)
  const [open, setOpen] = useState(
    () => state.route === 'title' && (routeRequested || battleRequested),
  )
  const [trial, setTrial] = useState<Trial>('boss')
  const [listening, setListening] = useState<TrackId | null>(null)
  const [callId, setCallId] = useState('')
  const save = currentSave(state)
  const ctx = readyCtx(state)
  const trialArea =
    open && state.route === 'title'
      ? ctx?.index.areaById.get(chooseChapter ? routeArea : trialId)
      : undefined
  const chapters = ctx?.content.areas.filter((a) => trialAreas.includes(a.id)) ?? []
  const [prepared, setPrepared] = useState(false)
  // 試遊では一覧を経由しない。戦闘開始時の絵の写しを取る前に敵と仲間の読み込みを済ませる。
  useEffect(() => {
    if (trialArea === undefined || ctx === null) return
    let current = true
    setPrepared(false)
    const urls = areaArtUrls(trialArea, ctx.index.monsterById, ctx.content.art, ART_URLS)
    void preloadImages(urls).then(() => {
      if (current) setPrepared(true)
    })
    return () => {
      current = false
    }
  }, [trialArea, ctx])
  // 進行中のステージのエリア。なければ、ステージを選ぶ画面で開いているエリア（ボスの まえへ で鍵を外す）
  const areaId = save?.run?.areaId ?? (state.route === 'stages' ? state.stageAreaId : null) ?? null
  const area = areaId === null || ctx === null ? undefined : ctx.index.areaById.get(areaId)
  const trackName = (id: TrackId) => {
    if (id === 'title') return 'メインテーマ'
    if (id === 'map') return '冒険の地図'
    const field = ctx?.index.areaById.get(id)
    return field === undefined ? id : toPlainText(field.name)
  }
  const log = save === null ? undefined : state.playtestLog.players[save.id]
  const inRun = save !== null && ctx !== null && save.run !== null && !talking
  /** 次へ進むと、道中の会話が出る */
  const roadNext = (s: Save) =>
    story !== null &&
    ctx !== null &&
    roadAfter(s, [{ type: 'next' }], ctx, story.has, story.talker) !== null
  const talks = (s: Save) =>
    story !== null && (battleScene(s, playKey(s), null, story.has) !== null || roadNext(s))
  const button =
    'min-h-10 rounded border border-stone-400 bg-white px-2 text-xs disabled:opacity-40'
  // 戦闘中は右下の回答札を覆わず、敵の横に細く出す。
  const sideTab = !open && state.route === 'play' && inRun && save.run?.battle != null
  return (
    <div
      data-debug-panel=""
      className={`fixed z-50 max-w-[min(320px,calc(100vw-8px))] text-stone-900 text-xs ${sideTab ? 'top-[max(72px,14dvh)] left-0' : 'right-1 bottom-1'}`}
    >
      <button
        type="button"
        className={
          sideTab
            ? 'min-h-14 rounded-r border border-stone-400 bg-white/80 px-1 py-1 [writing-mode:vertical-rl]'
            : button
        }
        onClick={() => setOpen(!open)}
      >
        debug {open ? '▼' : '▲'}
      </button>
      {open ? (
        <div className="mt-1 flex max-h-[70dvh] flex-col gap-2 overflow-auto rounded border border-stone-400 bg-stone-50/95 p-2">
          {story !== null && (
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                className="min-h-14 rounded border border-stone-400 bg-white px-2"
                onClick={() => window.location.assign('/?story&castle=139')}
              >
                魔王との会話から
              </button>
              <button
                type="button"
                className="min-h-14 rounded border border-stone-400 bg-white px-2"
                onClick={() => window.location.assign('/?story&castle=328')}
              >
                お母さんとの再会から
              </button>
            </div>
          )}
          {trialArea !== undefined && (
            <button
              type="button"
              className={button}
              onClick={() => setChooseChapter(!chooseChapter)}
            >
              {chooseChapter ? `${trialLabel}の戦闘テストに切り替える` : '章と面を選ぶ'}
            </button>
          )}
          {chooseChapter && trialArea !== undefined ? (
            <section className="grid gap-1 rounded border border-emerald-500 bg-emerald-50 p-2">
              <strong className="text-sm">
                第1〜{chapters.length}章・全{chapters.reduce((n, a) => n + a.stages.length, 0)}面
              </strong>
              <select
                className="rounded border bg-white p-2 text-base"
                aria-label="試す章"
                value={routeArea}
                onChange={(e) => setRouteArea(e.target.value)}
              >
                {chapters.map((a) => (
                  <option key={a.id} value={a.id}>
                    第{a.order}章　{toPlainText(a.name)}
                  </option>
                ))}
              </select>
              <span>
                選んだ面まで開いた新しい冒険で、一覧を表示します。
                {routeArea === 'forest' ? '第1面はパネルを閉じて「始める」から。' : ''}
              </span>
              {trialArea.stages.map((stage, i) =>
                i === 0 && routeArea === 'forest' ? null : (
                  <button
                    key={stage.name}
                    type="button"
                    className={button}
                    disabled={
                      !prepared ||
                      talking ||
                      state.storage === 'loading' ||
                      state.storage === 'writeFailed'
                    }
                    onClick={() => {
                      const actions = forestTrial(state, i, newPlayerId(), Date.now(), routeArea)
                      for (const action of actions) dispatch(action)
                      if (actions.length > 0) setOpen(false)
                    }}
                  >
                    {i + 1}　{toPlainText(stage.name ?? '')}
                  </button>
                ),
              )}
            </section>
          ) : trialArea !== undefined ? (
            <section className="grid gap-1 rounded border border-amber-500 bg-amber-50 p-2">
              <strong className="text-sm">{trialLabel}で試す（ふつう）</strong>
              {toy || temple ? (
                <button
                  type="button"
                  className={button}
                  disabled={
                    !prepared ||
                    talking ||
                    state.storage === 'loading' ||
                    state.storage === 'writeFailed'
                  }
                  onClick={() => {
                    const actions = trialActions(
                      state,
                      trial,
                      28,
                      newPlayerId(),
                      Date.now(),
                      trialId,
                      true,
                    )
                    for (const action of actions) dispatch(action)
                    if (actions.length > 0) setOpen(false)
                  }}
                >
                  {toy
                    ? 'おもちゃの国の入口から（Lv28・神殿の仲間）'
                    : '神殿の入口から（Lv28・火山の仲間）'}
                </button>
              ) : null}
              <div className="grid grid-cols-3 gap-1">
                {TRIALS.map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={key === trial}
                    className="min-h-14 rounded border border-stone-400 bg-white px-1 aria-pressed:border-amber-900 aria-pressed:bg-amber-200 aria-pressed:font-bold"
                    onClick={() => setTrial(key)}
                  >
                    {key === trial ? '✓ ' : ''}
                    {toy && key === 'road'
                      ? '道中・びっくりばこ'
                      : temple && key === 'road'
                        ? '道中・波の壁'
                        : label}
                  </button>
                ))}
              </div>
              <p>
                {toy ? (
                  <>コマワリス・バネガエル・{trial === 'road' ? 'ニコペリ' : 'アヒルップ'}</>
                ) : temple ? (
                  <>タツカンムリ・カブトフカ・{trial === 'road' ? 'タマテガメ' : 'カイガライカ'}</>
                ) : (
                  <>ヒバヤブサ・マグトラ・{trial === 'road' ? 'ゴウエン' : 'ヒノキバ'}</>
                )}
              </p>
              <p>
                {prepared
                  ? 'スキル満タン。押すと試遊用のプレイヤーを1人追加します。'
                  : '絵を読み込み中…'}
              </p>
              <div className="grid grid-cols-2 gap-1">
                {(toy || temple ? ([28, 50] as const) : ([27, 50] as const)).map((level) => (
                  <button
                    key={level}
                    type="button"
                    className="min-h-14 rounded bg-emerald-900 font-bold text-white disabled:opacity-40"
                    disabled={
                      !prepared ||
                      state.storage === 'loading' ||
                      state.storage === 'writeFailed' ||
                      talking
                    }
                    onClick={() => {
                      const actions = trialActions(
                        state,
                        trial,
                        level,
                        newPlayerId(),
                        Date.now(),
                        trialId,
                      )
                      for (const action of actions) dispatch(action)
                      if (actions.length > 0) setOpen(false)
                    }}
                  >
                    Lv{level} で開始
                  </button>
                ))}
              </div>
            </section>
          ) : state.route !== 'title' ? (
            <button
              type="button"
              className="min-h-12 rounded border border-amber-600 bg-amber-100 font-bold"
              disabled={talking || state.storage === 'loading' || state.storage === 'writeFailed'}
              onClick={() => dispatch({ type: 'navigate', route: 'title', now: Date.now() })}
            >
              {chooseChapter ? '章と面を選ぶ' : `${trialLabel}で試す`}（タイトルに戻って選ぶ）
            </button>
          ) : null}
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              className={`${button} bg-amber-200`}
              disabled={!inRun || atClear(save, ctx)}
              onClick={() => {
                if (!inRun) return
                if (roadNext(save))
                  play({
                    type: 'game',
                    seq: save.eventSeq,
                    bodies: [{ type: 'next' }],
                    via: 'button',
                    now: Date.now(),
                  })
                else
                  dispatch({
                    type: 'debug',
                    apply: (s) => clearStage(s, ctx, talks),
                    keepEvents: true,
                  })
              }}
            >
              この ステージを クリア（会話で 止まる）
            </button>
            <button
              type="button"
              className={`${button} bg-amber-200`}
              disabled={
                !inRun ||
                save.run?.battle == null ||
                ['won', 'lost'].includes(save.run.battle.phase)
              }
              onClick={() => {
                if (ctx !== null)
                  dispatch({ type: 'debug', apply: (s) => winFight(s, ctx), keepEvents: true })
              }}
            >
              この 勝負に 勝つ
            </button>
            <button
              type="button"
              className={button}
              disabled={save?.run == null}
              onClick={() => dispatch({ type: 'debug', apply: (s) => setMembersHp(s, 1) })}
            >
              なかまの HP を 1
            </button>
            <button
              type="button"
              className={button}
              disabled={save?.run == null}
              onClick={() => dispatch({ type: 'debug', apply: fillSkills })}
            >
              スキルを みたす
            </button>
            <button
              type="button"
              className={button}
              disabled={save === null || ctx === null}
              onClick={() => {
                if (ctx !== null)
                  dispatch({
                    type: 'debug',
                    apply: (s) =>
                      addCompanion(
                        s,
                        ctx.content.monsters
                          .filter((m) => !ctx.content.areas.some((x) => x.bossId === m.id))
                          .map((m) => m.id),
                      ),
                  })
              }}
            >
              なかまを たす
            </button>
            <button
              type="button"
              className={button}
              disabled={save?.run?.battle == null}
              onClick={() => dispatch({ type: 'debug', apply: (s) => setEnemyHp(s, 1) })}
            >
              てきの HP を 1
            </button>
            <button
              type="button"
              className={button}
              disabled={save === null}
              onClick={() => dispatch({ type: 'debug', apply: (s) => addExp(s, EXP_STEP) })}
            >
              なかまに けいけんち +{EXP_STEP}
            </button>
            <button
              type="button"
              className={button}
              disabled={area === undefined}
              onClick={() => {
                if (area !== undefined)
                  dispatch({ type: 'debug', apply: (s) => skipToBoss(s, area) })
              }}
            >
              ボスの まえへ
            </button>
            <button
              type="button"
              className={button}
              disabled={save === null || ctx === null}
              onClick={() => {
                if (ctx !== null)
                  dispatch({ type: 'debug', apply: (s) => clearNextArea(s, ctx.content.areas) })
              }}
            >
              つぎの エリアを クリアずみに
            </button>
            <button
              type="button"
              className={button}
              disabled={save === null || ctx === null || talking}
              onClick={() => {
                if (ctx !== null)
                  dispatch({ type: 'debug', apply: (s) => unclearLastArea(s, ctx.content.areas) })
              }}
            >
              さいごの エリアを みクリアに
            </button>
            <button
              type="button"
              className={button}
              disabled={save === null || ctx === null || talking}
              onClick={() => {
                if (ctx !== null)
                  dispatch({ type: 'debug', apply: (s) => replayLastEnding(s, ctx.content.areas) })
              }}
            >
              さいごの 章の おわりを もう一度（地図で）
            </button>
            <button
              type="button"
              className={button}
              onClick={() => window.location.assign('/?story')}
            >
              物語の 場面を えらんで 見る
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              className={button}
              disabled={save === null}
              onClick={() => dispatch({ type: 'debug', apply: (s) => addShards(s, 40) })}
            >
              かけら +40（いま {save?.progress.shards ?? '-'}）
            </button>
            <button
              type="button"
              className={button}
              disabled={save === null || save.progress.whistle.given}
              onClick={() => dispatch({ type: 'debug', apply: giveWhistle })}
            >
              ふえを もらった ことに
            </button>
            <button
              type="button"
              className={button}
              disabled={save === null}
              onClick={() => dispatch({ type: 'debug', apply: (s) => addFeathers(s, 5) })}
            >
              金の はね +5（いま {save?.progress.feathers ?? '-'}）
            </button>
            <button
              type="button"
              className={button}
              disabled={ctx === null || save?.run?.mode !== 'training'}
              onClick={() => {
                if (ctx !== null)
                  dispatch({
                    type: 'debug',
                    apply: (s) => trainWithLastForm(s, ctx.content.areas),
                  })
              }}
            >
              この あとの 修行は 3段目
            </button>
            <button
              type="button"
              className={button}
              disabled={area === undefined}
              onClick={() => {
                if (area !== undefined)
                  dispatch({ type: 'debug', apply: (s) => defeatAreaMonsters(s, area) })
              }}
            >
              この エリアの 子を たおした ことに
            </button>
            <button
              type="button"
              className={button}
              disabled={area === undefined || ctx === null}
              onClick={() => {
                if (area !== undefined && ctx !== null)
                  dispatch({
                    type: 'debug',
                    apply: (s) => pityToLimit(s, area.id, ctx.balance.whistle.pityLimit),
                  })
              }}
            >
              つぎの ふえで ぬし（クリア後）
            </button>
            <button
              type="button"
              className={button}
              disabled={save === null}
              onClick={() => dispatch({ type: 'debug', apply: addVisits })}
            >
              なかよし（きた かいすう +1）
            </button>
            <button
              type="button"
              className={button}
              disabled={save === null || ctx === null}
              onClick={() => {
                if (ctx !== null)
                  dispatch({
                    type: 'debug',
                    apply: (s) =>
                      setCompanionsLevel(s, ctx.balance.party.evolveLevel, ctx.balance.expTable),
                  })
              }}
            >
              なかまを Lv{ctx?.balance.party.evolveLevel ?? '-'}（しんか）に
            </button>
            <button
              type="button"
              className={button}
              disabled={save === null || ctx === null}
              onClick={() => {
                if (ctx !== null)
                  dispatch({
                    type: 'debug',
                    apply: (s) => setCompanionsLevel(s, 1, ctx.balance.expTable),
                  })
              }}
            >
              なかまを Lv1 に
            </button>
          </div>
          <div className="grid grid-cols-[1fr_auto] gap-1">
            <select
              className={button}
              value={callId}
              disabled={area === undefined}
              onChange={(e) => setCallId(e.target.value)}
            >
              <option value="">ふえで よぶ 子（ステージ一覧で）</option>
              {area === undefined || ctx === null
                ? null
                : [
                    ...new Set([
                      ...areaMonsterIds(area),
                      ...(area.rareMonsterId === undefined ? [] : [area.rareMonsterId]),
                    ]),
                  ].map((id) => (
                    <option key={id} value={id}>
                      {id === area.bossId ? 'ぬし：' : id === area.rareMonsterId ? 'レア：' : ''}
                      {ctx.index.monsterById.get(id)?.name ?? id}
                    </option>
                  ))}
            </select>
            <button
              type="button"
              className={button}
              disabled={area === undefined || ctx === null || callId === '' || save?.run != null}
              onClick={() => {
                if (area !== undefined && ctx !== null && callId !== '')
                  dispatch({
                    type: 'debug',
                    apply: (s) => whistleFor(s, area, callId, ctx),
                    keepEvents: true,
                  })
              }}
            >
              よぶ
            </button>
          </div>
          <div>
            <div className="mb-1">
              BGM を きく（いま：{listening === null ? 'ばめんの きょく' : trackName(listening)}）
            </div>
            <div className="grid grid-cols-3 gap-1">
              {TRACK_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={button}
                  onClick={() => {
                    setListening(id)
                    setBgmOverride(id)
                  }}
                >
                  {trackName(id)}
                </button>
              ))}
              <button
                type="button"
                className={button}
                onClick={() => {
                  setListening(null)
                  setBgmOverride(undefined)
                }}
              >
                もどす
              </button>
            </div>
          </div>
          <details>
            <summary>直前のイベント（eventSeq {save?.eventSeq ?? '-'}）</summary>
            <pre className="whitespace-pre-wrap">{JSON.stringify(save?.events ?? [], null, 1)}</pre>
          </details>
          <details>
            <summary>プレイテストの記録</summary>
            <pre className="whitespace-pre-wrap">
              {log === undefined ? '（なし）' : summarizeLog(log, formatLogTime)}
            </pre>
          </details>
        </div>
      ) : null}
    </div>
  )
}
