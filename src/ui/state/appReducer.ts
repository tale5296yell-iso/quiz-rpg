// 画面の状態の reducer（M3 の 2.2・D1・D20〜D24）。純粋関数。
// ゲームの行動は step に渡す。ID・時刻・シードは action で受け取る（StrictMode で2回呼ばれても同じ結果）。
// 無効な操作では、受け取った状態をそのまま（同じ参照で）返す。プレイテストの記録もここで作る（D22）。

import type { SaveV1 } from '../../data/saveSchema.ts'
import { createGameContext } from '../../game/context.ts'
import { step } from '../../game/run.ts'
import { markTipSeen, newSave, resetTutorial, setDifficulty, setDisplay } from '../../game/save.ts'
import type { DeviceSettings } from '../device/deviceSettings.ts'
import { buildTimeline } from '../effects/timeline.ts'
import { type PlaytestLog, updateLog } from '../playtest/log.ts'
import { visibleTipIds } from '../view/battleView.ts'
import { type AppAction, type AppState, currentSave, playKey, readyCtx } from './appState.ts'
import { normalizePlayerName } from './playerName.ts'
import { autoAdvanceOf } from './screen.ts'

export function initialState(device: DeviceSettings, playtestLog: PlaytestLog): AppState {
  return {
    content: { status: 'loading' },
    players: [],
    currentId: null,
    route: 'title',
    settingsOpen: false,
    spellMenuOpen: false,
    confirmExit: false,
    device,
    playedKey: null,
    transition: null,
    playtestLog,
  }
}

function replacePlayer(state: AppState, save: SaveV1): AppState {
  return { ...state, players: state.players.map((p) => (p.id === save.id ? save : p)) }
}

const CLOSED = { settingsOpen: false, spellMenuOpen: false, confirmExit: false } as const

function reduce(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'contentLoaded': {
      const balance = { ...action.balance, starPreview: state.device.starPreview }
      return {
        ...state,
        content: {
          status: 'ready',
          content: action.content,
          baseBalance: action.balance,
          ctx: createGameContext(action.content, balance),
        },
      }
    }
    case 'contentFailed':
      return { ...state, content: { status: 'error', message: action.message } }

    case 'createPlayer': {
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
        transition: null,
      }
    }

    case 'selectPlayer': {
      const save = state.players.find((p) => p.id === action.id)
      if (save === undefined) return state
      // 直前のイベントを再生し直さない（D23）
      return {
        ...state,
        ...CLOSED,
        currentId: save.id,
        route: 'map',
        playedKey: playKey(save),
        transition: null,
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
          return save === null ? state : { ...state, ...CLOSED, route: action.route }
        case 'play':
          // つづきから（run があるときだけ）
          if (save === null || save.run === null) return state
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
      if (state.route !== 'play' && first.type !== 'startArea') return state
      let next = save
      let seq = action.seq
      for (const body of action.bodies) {
        const stepped = step(next, { ...body, seq }, ctx)
        if (stepped === next) break
        next = stepped
        seq = stepped.eventSeq
      }
      if (next === save) return state
      // 出ていた説明を、見たことにする（D24）
      for (const tip of visibleTipIds(save, ctx)) next = markTipSeen(next, tip)
      next = { ...next, updatedAt: action.now }
      const prevBattle = save.run?.battle ?? null
      const route =
        next.run !== null
          ? 'play'
          : prevBattle?.phase === 'won' && prevBattle.isBoss
            ? 'afterClear'
            : 'map'
      const key = playKey(next)
      const cues = buildTimeline(save, next, ctx)
      return {
        ...replacePlayer(state, next),
        ...CLOSED,
        route,
        playedKey: cues.length === 0 ? key : state.playedKey,
        transition: { key, from: save },
      }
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

    case 'spellMenu':
      return state.spellMenuOpen === action.open ? state : { ...state, spellMenuOpen: action.open }
    case 'settings':
      return state.settingsOpen === action.open
        ? state
        : { ...state, settingsOpen: action.open, spellMenuOpen: false, confirmExit: false }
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

    case 'setDevice': {
      const device = action.device
      if (
        device.starPreview === state.device.starPreview &&
        device.showQuestionId === state.device.showQuestionId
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
      return { ...state, device, content: { ...content, ctx } }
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
      const next: SaveV1 = { ...applied, events: [], eventSeq: save.eventSeq + 1 }
      return {
        ...replacePlayer(state, next),
        ...CLOSED,
        playedKey: playKey(next),
        transition: null,
      }
    }
  }
}

function reduceAndLog(state: AppState, action: AppAction): AppState {
  const next = reduce(state, action)
  if (next === state) return state
  const playtestLog = updateLog(state, action, next)
  return playtestLog === next.playtestLog ? next : { ...next, playtestLog }
}

export function appReducer(state: AppState, action: AppAction): AppState {
  const next = reduceAndLog(state, action)
  if (next === state) return state
  // ザコに勝った演出が終わったら（または設定を閉じたら）、続けて次の戦闘へ進む（M3 の D31）。
  // 同じ reducer の中で行うので、自動の行動も記録を通り、二重に送られても step の seq で1回になる
  if (action.type !== 'playbackDone' && action.type !== 'settings') return next
  const auto = autoAdvanceOf(next)
  const save = currentSave(next)
  if (auto === null || save === null) return next
  return reduceAndLog(next, {
    type: 'game',
    seq: save.eventSeq,
    bodies: auto,
    via: 'auto',
    now: action.now,
  })
}
