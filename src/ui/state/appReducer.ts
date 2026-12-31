// 画面の状態の reducer（M3 の 2.2・D1・D20〜D24）。純粋関数。
// ゲームの行動は step に渡す。ID・時刻・シードは action で受け取る（StrictMode で2回呼ばれても同じ結果）。
// 無効な操作では、受け取った状態をそのまま（同じ参照で）返す。プレイテストの記録もここで作る（D22）。

import { normalizePlayerName } from '../../data/playerName.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { GameContext } from '../../game/context.ts'
import { createGameContext } from '../../game/context.ts'
import { setParty } from '../../game/party.ts'
import { type ActionBody, canExit, step } from '../../game/run.ts'
import {
  byCreatedAt,
  markTipSeen,
  newSave,
  resetTutorial,
  STORY_TIP_PREFIX,
  setDifficulty,
  setDisplay,
} from '../../game/save.ts'
import { restorePanels } from '../../game/shufflePanel.ts'
import type { DeviceSettings } from '../device/deviceSettings.ts'
import { buildTimeline } from '../effects/timeline.ts'
import { type PlaytestLog, updateLog } from '../playtest/log.ts'
import { UI_TIP, visibleTipIds } from '../view/battleView.ts'
import { areaOpenTip } from '../view/mapView.ts'
import { showsFeatherFirst } from '../view/trainingView.ts'
import { type AppAction, type AppState, currentSave, playKey, readyCtx } from './appState.ts'
import { shouldAutoAdvance } from './field.ts'

export function initialState(device: DeviceSettings, playtestLog: PlaytestLog): AppState {
  return {
    content: { status: 'loading' },
    paused: [],
    players: [],
    currentId: null,
    route: 'title',
    stageAreaId: null,
    settingsOpen: false,
    renameOpen: false,
    spellMenuOpen: false,
    confirmExit: false,
    device,
    playedKey: null,
    whistleSeen: null,
    whistleRefill: null,
    storySeenKey: null,
    transition: null,
    playtestLog,
    storage: 'loading',
    failedIds: [],
    skippedIds: [],
    droppedRunIds: [],
    notice: null,
    importState: null,
    deletion: null,
    exported: false,
  }
}

/** 場面が変わるときに閉じるもの（モーダル・その場だけの知らせ） */
const CLOSED = {
  whistleRefill: null,
  settingsOpen: false,
  renameOpen: false,
  spellMenuOpen: false,
  confirmExit: false,
  notice: null,
  importState: null,
  deletion: null,
  exported: false,
} as const

function without(ids: readonly string[], id: string): readonly string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : ids
}

/** 書き込みの結果（M4 の 2.2）。同じ失敗の繰り返しでは同じ参照を返す（effect が回り続けないように） */
function applyWriteResult(state: AppState, id: string, ok: boolean): AppState {
  if (state.storage === 'loading' || state.storage === 'unavailable') return state
  if (ok) {
    const failedIds = without(state.failedIds, id)
    if (failedIds === state.failedIds) return state
    return { ...state, failedIds, storage: failedIds.length === 0 ? 'ready' : 'writeFailed' }
  }
  if (state.failedIds.includes(id) && state.storage === 'writeFailed') return state
  const failedIds = state.failedIds.includes(id) ? state.failedIds : [...state.failedIds, id]
  return { ...state, failedIds, storage: 'writeFailed' }
}

/** 保存先から消せたら、一覧・書き直しの予定・プレイテストの記録からも外す。消せなければ何も変えない */
function applyDeleteResult(state: AppState, id: string, ok: boolean): AppState {
  if (state.deletion?.kind !== 'working' || state.deletion.id !== id) return state
  const gone = state.players.find((p) => p.id === id)
  if (!ok || gone === undefined) return { ...state, deletion: { kind: 'failed' } }
  const failedIds = without(state.failedIds, id)
  const { [id]: _, ...logs } = state.playtestLog.players
  return {
    ...state,
    players: state.players.filter((p) => p.id !== id),
    failedIds,
    storage: state.storage === 'writeFailed' && failedIds.length === 0 ? 'ready' : state.storage,
    droppedRunIds: without(state.droppedRunIds, id),
    playtestLog: { ...state.playtestLog, players: logs },
    deletion: { kind: 'done', name: gone.profile.name },
    ...(state.currentId === id ? { currentId: null, playedKey: null, transition: null } : {}),
  }
}

/** 読み込んだ保存データを加える・置き換える（M4 の 2.7） */
function addImported(state: AppState, data: Save, runDropped: boolean): AppState {
  const incoming = forDevice(data, readyCtx(state))
  const exists = state.players.some((p) => p.id === incoming.id)
  const players = exists
    ? state.players.map((p) => (p.id === incoming.id ? incoming : p))
    : [...state.players, incoming].sort(byCreatedAt)
  // 今のプレイヤーを置き換えたら、選び直してもらう（古い save を指す演出の印を残さない）
  const replacedCurrent = state.currentId === incoming.id
  return {
    ...state,
    ...CLOSED,
    players,
    skippedIds: without(state.skippedIds, incoming.id),
    droppedRunIds: runDropped
      ? [...without(state.droppedRunIds, incoming.id), incoming.id]
      : without(state.droppedRunIds, incoming.id),
    route: 'select',
    importState:
      state.storage === 'unavailable'
        ? { kind: 'done', name: incoming.profile.name }
        : {
            kind: 'writing',
            save: incoming,
            before: {
              players: state.players,
              skippedIds: state.skippedIds,
              droppedRunIds: state.droppedRunIds,
            },
          },
    ...(replacedCurrent ? { currentId: null, playedKey: null, transition: null } : {}),
  }
}

function replacePlayer(state: AppState, save: Save): AppState {
  return { ...state, players: state.players.map((p) => (p.id === save.id ? save : p)) }
}

/**
 * 笛を吹く（M20 の D3・D7）。画面は元のまま（地図・ステージ一覧・ステージクリアの場面）。
 * 結果は whistleSeen が今の key と違う間、どの画面の上にも笛の演出として出る
 */
function blowFrom(
  state: AppState,
  save: Save,
  body: ActionBody,
  seq: number,
  now: number,
  ctx: GameContext,
): AppState {
  const next = step(save, { ...body, seq }, ctx)
  if (next === save) return state
  const stamped = { ...next, updatedAt: now }
  // 笛は戦闘の再生を伴わない。中断前に見終えた物語だけ、笛の後のキーに引き継ぐ。
  const key = playKey(stamped)
  return {
    ...replacePlayer(state, stamped),
    ...CLOSED,
    playedKey: key,
    transition: null,
    whistleRefill: state.route === 'stages' ? key : null,
    storySeenKey: state.storySeenKey === playKey(save) ? key : state.storySeenKey,
  }
}

// ★非表示への切り替え時は未選択の？だけ戻す。出題後の問題と印は維持する。
function forDevice(save: Save, ctx: GameContext | null): Save {
  const run = save.run,
    battle = run?.battle
  if (
    !ctx ||
    ctx.balance.starPreview ||
    !run ||
    battle?.shuffleIndex === undefined ||
    battle.phase !== 'selectGenre'
  )
    return save
  return { ...save, run: { ...run, battle: restorePanels(save, run, battle, ctx) } }
}
function playersForDevice(players: readonly Save[], ctx: GameContext | null) {
  if (
    !ctx ||
    ctx.balance.starPreview ||
    !players.some((p) => p.run?.battle?.shuffleIndex !== undefined)
  )
    return players
  return players.map((player) => forDevice(player, ctx))
}

function reduce(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'contentLoaded': {
      const balance = { ...action.balance, starPreview: state.device.starPreview }
      const ctx = createGameContext(action.content, balance)
      return {
        ...state,
        paused: action.paused ?? [],
        players: playersForDevice(state.players, ctx),
        content: {
          status: 'ready',
          content: action.content,
          baseBalance: action.balance,
          ctx,
        },
      }
    }
    case 'contentFailed':
      return { ...state, content: { status: 'error', message: action.message } }

    case 'savesLoaded': {
      if (state.storage !== 'loading') return state
      return {
        ...state,
        players: playersForDevice(action.players, readyCtx(state)),
        storage: action.storage,
        skippedIds: action.skippedIds,
        droppedRunIds: action.droppedRunIds,
      }
    }
    case 'writeResult': {
      const next = applyWriteResult(state, action.id, action.ok)
      if (state.importState?.kind !== 'writing' || action.save !== state.importState.save)
        return next
      return {
        ...(action.ok ? next : { ...state, ...state.importState.before }),
        importState: action.ok
          ? action.localOnly
            ? { kind: 'localOnly' }
            : { kind: 'done', name: action.save.profile.name }
          : { kind: 'error', reason: 'failed' },
      }
    }

    case 'importLoaded': {
      // 保存先を読み終える前は受け付けない（savesLoaded が players を置き換えるため）
      if (state.storage === 'loading') return state
      const outcome = action.outcome
      if (!outcome.ok) return { ...state, importState: { kind: 'error', reason: outcome.reason } }
      const incoming = outcome.save
      const runDropped = outcome.runDropped
      const current = state.players.find((p) => p.id === incoming.id)
      if (current !== undefined) {
        return { ...state, importState: { kind: 'confirm', incoming, current, runDropped } }
      }
      if (state.skippedIds.includes(incoming.id)) {
        return {
          ...state,
          importState: { kind: 'confirm', incoming, current: 'unreadable', runDropped },
        }
      }
      return addImported(state, incoming, runDropped)
    }
    case 'importResolve': {
      const prompt = state.importState
      if (prompt === null || prompt.kind !== 'confirm') return state
      return action.accept
        ? addImported(state, prompt.incoming, prompt.runDropped)
        : { ...state, importState: null }
    }
    case 'importDismiss':
      return state.importState === null || state.importState.kind === 'writing'
        ? state
        : { ...state, importState: null }
    case 'deleteOpen':
      if (state.route !== 'select' || state.storage === 'loading') return state
      return state.players.length === 0 ? state : { ...state, deletion: { kind: 'choose' } }
    case 'deleteChoose':
      if (state.deletion?.kind !== 'choose') return state
      return state.players.some((p) => p.id === action.id)
        ? { ...state, deletion: { kind: 'confirm', id: action.id } }
        : state
    case 'deleteAccept':
      return state.deletion?.kind === 'confirm'
        ? { ...state, deletion: { kind: 'working', id: state.deletion.id } }
        : state
    case 'deleteResult':
      return applyDeleteResult(state, action.id, action.ok)
    case 'deleteClose':
      // 消している間は閉じない（結果を必ず知らせる）
      return state.deletion === null || state.deletion.kind === 'working'
        ? state
        : { ...state, deletion: null }
    case 'exported':
      return state.exported ? state : { ...state, exported: true }

    case 'createPlayer': {
      if (state.storage === 'loading') return state
      const name = normalizePlayerName(action.name)
      if (name === null || state.players.some((p) => p.id === action.id)) return state
      const save = newSave({
        id: action.id,
        now: action.now,
        name,
        difficulty: action.difficulty,
        display: action.display,
      })
      return {
        ...state,
        ...CLOSED,
        players: [...state.players, save],
        currentId: save.id,
        route: 'map',
        playedKey: playKey(save),
        whistleSeen: playKey(save),
        transition: null,
      }
    }

    case 'selectPlayer': {
      const save = state.players.find((p) => p.id === action.id)
      if (save === undefined) return state
      // 直前のイベントを再生し直さない（D23）
      // 読み込みの修復で run を捨てていたら、このプレイヤーのマップで1回だけ知らせる（M4 の D5）
      const dropped = state.droppedRunIds.includes(save.id)
      return {
        ...state,
        ...CLOSED,
        currentId: save.id,
        route: 'map',
        playedKey: playKey(save),
        whistleSeen: playKey(save),
        transition: null,
        droppedRunIds: without(state.droppedRunIds, save.id),
        notice: dropped ? 'runDropped' : null,
      }
    }

    case 'navigate': {
      const save = currentSave(state)
      switch (action.route) {
        case 'title':
          return { ...state, ...CLOSED, currentId: null, route: 'title' }
        case 'select':
        case 'create':
          return { ...state, ...CLOSED, route: action.route }
        case 'map':
        case 'afterClear':
        case 'status':
        case 'zukan':
        case 'companions':
          return save === null ? state : { ...state, ...CLOSED, route: action.route }
        case 'stages': {
          // 遊べるエリア（コンテンツにある）だけ。解放の確かめは画面（地図の錠）と step（startStage）が行う
          const areaId = action.areaId ?? state.stageAreaId
          const ctx = readyCtx(state)
          if (save === null || areaId === null || ctx === null) return state
          if (!ctx.index.areaById.has(areaId) || state.paused.includes(areaId)) return state
          return { ...state, ...CLOSED, route: 'stages', stageAreaId: areaId }
        }
        case 'play':
          // つづきから（run があるときだけ）
          if (save === null || save.run === null || state.paused.includes(save.run.areaId))
            return state
          return { ...state, ...CLOSED, route: 'play', playedKey: playKey(save), transition: null }
      }
      return state
    }

    case 'game': {
      const ctx = readyCtx(state)
      const save = currentSave(state)
      if (ctx === null || save === null) return state
      const first = action.bodies[0]
      if (first === undefined) return state
      // 切り替え先が休止中なら、今の冒険を終了する前に操作全体を止める。
      if (action.bodies.some((body) => 'areaId' in body && state.paused.includes(body.areaId)))
        return state
      // 笛は必ず単独の操作。別の操作に続けて戦闘中に吹いたり、意図せず中断を捨てたりしない。
      if (
        action.bodies.length > 1 &&
        action.bodies.some((body) => body.type === 'blowWhistle' || body.type === 'firstWhistle')
      )
        return state
      // 中断中の通常笛は、いま開いたステージ一覧のエリアでだけ。休止前の続きも残す。
      if (first.type === 'blowWhistle') {
        const allowed =
          save.run === null
            ? state.route === 'stages' || state.route === 'map'
            : state.route === 'stages' && state.stageAreaId === first.areaId
        return allowed ? blowFrom(state, save, first, action.seq, action.now, ctx) : state
      }
      // 休止している冒険自体の操作は、確認済みの「別のステージに変える」だけ許す。
      const pausedRun = save.run !== null && state.paused.includes(save.run.areaId)
      if (
        pausedRun &&
        !(
          state.route === 'stages' &&
          action.bodies.length === 2 &&
          first.type === 'exit' &&
          action.bodies[1]?.type === 'startStage'
        )
      )
        return state
      // ステージ一覧から：入る（startStage）か、別のステージの run から出て入る（exit → startStage）
      // 修行（M21 の D2）も、ステージ一覧から始める
      const fromStages =
        state.route === 'stages' &&
        (first.type === 'startStage' ||
          first.type === 'startTraining' ||
          (first.type === 'exit' && action.bodies[1]?.type === 'startStage'))
      // 1回目の笛は母の窓から。ステージクリアの場面（play）でも受け付ける。
      if (first.type === 'firstWhistle') {
        return state.route === 'stages' || state.route === 'map' || state.route === 'play'
          ? blowFrom(state, save, first, action.seq, action.now, ctx)
          : state
      }
      if (state.route !== 'play' && first.type !== 'startStage' && !fromStages) return state
      let next = save
      let seq = action.seq
      // 決着済みで「次へ」の直前に中断していたら、確認された切替の中で勝敗を一度だけ反映。
      // exit または新ステージ開始に失敗した場合は、下の処理で反映ごと取り消す。
      if (pausedRun && !canExit(save)) {
        next = step(save, { type: 'next', seq }, ctx)
        if (next === save) return state
        seq = next.eventSeq
      }
      for (const body of action.bodies) {
        const stepped = step(next, { ...body, seq }, ctx)
        if (stepped === next) {
          // 切り替え先に入れなければ、途中のステージから出る操作も取り消す。
          if (fromStages && first.type === 'exit') return state
          break
        }
        next = stepped
        seq = stepped.eventSeq
      }
      // フィールドで止まる理由がなければ、続けて1回だけ advance を当てる（M7 の D5）。
      // 無効なら（同じ参照）、そのままフィールドで止まり［すすむ］を待つ
      if (next !== save && shouldAutoAdvance(next)) {
        next = step(next, { type: 'advance', seq: next.eventSeq }, ctx)
      }
      if (next === save) return state
      // 出ていた説明を、見たことにする（D24）
      for (const tip of visibleTipIds(save, ctx)) next = markTipSeen(next, tip)
      const runArea = save.run === null ? undefined : ctx.index.areaById.get(save.run.areaId)
      if (runArea !== undefined && showsFeatherFirst(save, runArea, ctx))
        next = markTipSeen(next, UI_TIP.featherFirst)
      next = { ...next, updatedAt: action.now }
      const prevBattle = save.run?.battle ?? null
      // ステージクリアの画面から［ステージ一覧へ］（exit）は、そのエリアのステージ一覧へ（M13 の D4）
      const route =
        next.run !== null
          ? 'play'
          : prevBattle?.phase === 'won' && prevBattle.isBoss
            ? 'afterClear'
            : prevBattle?.phase === 'won'
              ? 'stages'
              : 'map'
      // afterClear でも、勝ったエリアを持つ（地図のクリアの窓が、やり直しのクリアでも そのエリアを指すように。M16 の実装レビューの必須）
      const stageAreaId =
        route === 'stages' || route === 'afterClear'
          ? (save.run?.areaId ?? null)
          : state.stageAreaId
      const key = playKey(next)
      const cues = buildTimeline(save, next, ctx, state.device.fastBattle)
      return {
        ...replacePlayer(state, next),
        ...CLOSED,
        route,
        stageAreaId,
        // 何も起きないターン切替では、面の集計用に残した笛の演出を再生しない。
        whistleSeen: next.events.at(-1)?.type === 'whistleBlown' ? key : state.whistleSeen,
        playedKey: cues.length === 0 ? key : state.playedKey,
        transition: { key, from: save, fastBattle: state.device.fastBattle },
      }
    }

    case 'setParty': {
      const ctx = readyCtx(state)
      const save = currentSave(state)
      if (ctx === null || save === null) return state
      const changed = setParty(save, action.party, ctx)
      if (changed === save) return state
      return replacePlayer(state, { ...changed, updatedAt: action.now })
    }

    case 'setDifficulty':
    case 'setDisplay': {
      const save = currentSave(state)
      if (save === null) return state
      const changed =
        action.type === 'setDifficulty'
          ? setDifficulty(save, action.difficulty)
          : setDisplay(save, action.display)
      if (changed === save) return state
      return replacePlayer(state, { ...changed, updatedAt: action.now })
    }

    case 'editName':
      // プレイヤー選択・作成中は、直前に遊んでいた人の ID が残る場合がある。
      if (
        state.renameOpen === action.open ||
        !state.settingsOpen ||
        state.confirmExit ||
        state.route === 'title' ||
        state.route === 'select' ||
        state.route === 'create' ||
        currentSave(state) === null
      )
        return state
      return { ...state, renameOpen: action.open }
    case 'renamePlayer': {
      const save = currentSave(state)
      if (!state.renameOpen || save === null || save.id !== action.playerId) return state
      const name = normalizePlayerName(action.name)
      if (name === null || name === save.profile.name) return state
      return {
        ...replacePlayer(state, {
          ...save,
          profile: { ...save.profile, name },
          updatedAt: action.now,
        }),
        renameOpen: false,
        exported: false,
      }
    }
    case 'spellMenu':
      return state.spellMenuOpen === action.open ? state : { ...state, spellMenuOpen: action.open }
    case 'settings':
      return state.settingsOpen === action.open
        ? state
        : {
            ...state,
            settingsOpen: action.open,
            renameOpen: false,
            spellMenuOpen: false,
            confirmExit: false,
            exported: false,
          }
    case 'confirmExit':
      if (state.confirmExit === action.open) return state
      // 確かめは設定を開いているときだけ
      return action.open && !state.settingsOpen ? state : { ...state, confirmExit: action.open }

    case 'resetTutorial': {
      const save = state.players.find((p) => p.id === action.playerId)
      if (save === undefined) return state
      const reset = resetTutorial(save)
      return reset === save ? state : replacePlayer(state, reset)
    }

    case 'areaOpenSeen': {
      const save = currentSave(state)
      const ctx = readyCtx(state)
      if (save === null || ctx === null || !ctx.index.areaById.has(action.areaId)) return state
      const marked = markTipSeen(save, areaOpenTip(action.areaId))
      return marked === save ? state : replacePlayer(state, { ...marked, updatedAt: action.now })
    }

    case 'trainingOpenSeen': {
      const save = currentSave(state)
      if (save === null) return state
      const marked = markTipSeen(save, UI_TIP.trainingOpen)
      return marked === save ? state : replacePlayer(state, { ...marked, updatedAt: action.now })
    }

    case 'castleHome': {
      // 最終戦の報酬はすでに加算済み。読了と帰宅を一回の保存で確定する。
      const save = currentSave(state)
      const ctx = readyCtx(state)
      if (
        !save ||
        !ctx ||
        !save.progress.clearedAreaIds.includes('castle') ||
        save.tutorial.seenTips.includes('story:castle:ending')
      )
        return state
      // 物語の読み込みが復旧したときは、別の面を中断していることがある。
      // 魔王の初勝利だけを終了し、その後に始めた冒険は現在地ごと残す。
      const firstVictory =
        save.run?.areaId === 'castle' &&
        save.run.battle?.isBoss &&
        save.run.battle.phase === 'won' &&
        save.events.some((e) => e.type === 'areaCleared' && e.firstClear)
      const done = firstVictory ? step(save, { type: 'next', seq: save.eventSeq }, ctx) : save
      if (firstVictory && done.run) return state
      const read = ['story:castle:letter', 'story:castle:ending'].reduce(markTipSeen, done)
      return {
        ...replacePlayer(state, {
          ...read,
          updatedAt: action.now,
          progress: read.run ? read.progress : { ...read.progress, lastAreaId: 'forest' },
        }),
        ...CLOSED,
        route: 'map',
        stageAreaId: null,
        transition: null,
        playedKey: null,
        storySeenKey: null,
      }
    }
    case 'storySeen': {
      const save = currentSave(state)
      if (save === null) return state
      const marked = action.tips
        .filter((tip) => tip.startsWith(STORY_TIP_PREFIX))
        .reduce(markTipSeen, save)
      return marked === save ? state : replacePlayer(state, { ...marked, updatedAt: action.now })
    }
    case 'storyPlayed':
      return state.storySeenKey === action.key ? state : { ...state, storySeenKey: action.key }

    case 'setDevice': {
      const device = action.device
      if (
        device.starPreview === state.device.starPreview &&
        device.showQuestionId === state.device.showQuestionId &&
        device.sound === state.device.sound &&
        device.bgm === state.device.bgm &&
        device.fastBattle === state.device.fastBattle
      ) {
        return state
      }
      const content = state.content
      if (content.status !== 'ready' || device.starPreview === state.device.starPreview) {
        return { ...state, device }
      }
      // ★の先出しは ctx.balance で切り替える（M2 の D13）
      const ctx = createGameContext(content.content, {
        ...content.baseBalance,
        starPreview: device.starPreview,
      })
      return {
        ...state,
        device,
        players: playersForDevice(state.players, ctx),
        content: { ...content, ctx },
      }
    }

    case 'clearLog': {
      if (action.playerId === 'all') {
        return { ...state, playtestLog: { ...state.playtestLog, players: {} } }
      }
      const players = Object.fromEntries(
        Object.entries(state.playtestLog.players).filter(([id]) => id !== action.playerId),
      )
      return { ...state, playtestLog: { ...state.playtestLog, players } }
    }

    case 'whistleSeen':
      return state.whistleSeen === action.key ? state : { ...state, whistleSeen: action.key }

    case 'playbackDone': {
      const save = currentSave(state)
      if (save === null || action.key !== playKey(save) || state.playedKey === action.key) {
        return state
      }
      return { ...state, playedKey: action.key }
    }

    case 'cueSkipped':
      // 記録だけを更新する（updateLog が作る）。プレイヤーがいなければ何もしない
      return currentSave(state) === null ? state : { ...state }

    case 'debug': {
      const save = currentSave(state)
      if (save === null) return state
      const applied = action.apply(save)
      if (applied === save) return state
      // 画面に残っている古い操作を無効にするため、eventSeq を進める（D21）
      const next: Save = {
        ...applied,
        events: action.keepEvents === true ? applied.events : [],
        eventSeq: save.eventSeq + 1,
      }
      return {
        ...replacePlayer(state, next),
        ...CLOSED,
        playedKey: playKey(next),
        transition: null,
      }
    }
  }
}

export function appReducer(state: AppState, action: AppAction): AppState {
  const next = reduce(state, action)
  if (next === state) return state
  const playtestLog = updateLog(state, action, next)
  return playtestLog === next.playtestLog ? next : { ...next, playtestLog }
}
