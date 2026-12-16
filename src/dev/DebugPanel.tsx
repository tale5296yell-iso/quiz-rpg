// 開発用パネル（?debug。開発ビルドだけ。M3 の 2.10・D12・D21）。
// App.tsx から動的 import する。文言は子どもに見せないので、ここに直接書く（src/text の検査の対象外）。

import { type Dispatch, useState } from 'react'
import type { Save } from '../data/saveSchema.ts'
import { areaMonsterIds } from '../game/stages.ts'
import { summarizeLog } from '../ui/playtest/log.ts'
import { formatLogTime } from '../ui/playtest/storage.ts'
import { TRACK_IDS, type TrackId } from '../ui/sound/bgm/tracks.ts'
import { setBgmOverride } from '../ui/sound/player.ts'
import type { AppAction, AppState } from '../ui/state/appState.ts'
import { currentSave, playKey, readyCtx } from '../ui/state/appState.ts'
import type { StoryUi } from '../ui/story/types.ts'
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
  const [open, setOpen] = useState(false)
  const [listening, setListening] = useState<TrackId | null>(null)
  const [callId, setCallId] = useState('')
  const save = currentSave(state)
  const ctx = readyCtx(state)
  // 進行中のステージのエリア。なければ、ステージを選ぶ画面で開いているエリア（ボスの まえへ で鍵を外す）
  const areaId = save?.run?.areaId ?? (state.route === 'stages' ? state.stageAreaId : null) ?? null
  const area = areaId === null || ctx === null ? undefined : ctx.index.areaById.get(areaId)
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
  return (
    <div className="fixed right-1 bottom-1 z-50 max-w-[320px] text-xs">
      <button type="button" className={button} onClick={() => setOpen(!open)}>
        debug {open ? '▼' : '▲'}
      </button>
      {open ? (
        <div className="mt-1 flex max-h-[70dvh] flex-col gap-2 overflow-auto rounded border border-stone-400 bg-stone-50/95 p-2">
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
            <div className="mb-1">BGM を きく（いま：{listening ?? 'ばめんの きょく'}）</div>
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
                  {id}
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
