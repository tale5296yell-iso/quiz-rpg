// 演出の再生をタイマーで動かすフック（M3 の 2.6・D10・D23）。App.tsx で1回だけ使う。
// 再生中かどうかは描画の中で決める（state.playedKey と今の key）。フックは「何番目の cue か」とタイマーだけを持つ。
// 遷移の決まり（タップで次の cue へ、最低時間）は playback.ts の純粋関数にある。

import {
  type Dispatch,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { GameContext } from '../../game/context.ts'
import {
  type AppAction,
  type AppState,
  currentSave,
  isPlaying,
  playKey,
} from '../state/appState.ts'
import { afterImpact } from './afterImpact.ts'
import {
  advancePlayback,
  canInterrupt,
  nextTickMs,
  type PlaybackState,
  startPlayback,
} from './playback.ts'
import { buildTimeline, type Cue, cueAt, untilMeeting } from './timeline.ts'
import { useReducedMotion } from './useReducedMotion.ts'

export type Playback = {
  /** 再生中か（cue が残っている） */
  readonly playing: boolean
  readonly cue: Cue | null
  readonly cueIndex: number
  /** 今の cue を出し始めた時刻（performance.now。文字送りの起点。M9 の D3） */
  readonly cueStartedAt: number | null
  /** 今の cue の文を、タップで全文出した */
  readonly revealed: boolean
  /** 画面をタップした（文字送りの途中なら全文、そうでなければ次の cue へ。飛ばせないときは何もしない） */
  readonly tap: () => void
  /** 残りの cue が、途中でジャンル・答えを押してよいものだけか（playback.ts の canInterrupt） */
  readonly interruptible: boolean
  /** 再生を今すぐ終える（途中でジャンル・答えを押したとき） */
  readonly finish: () => void
}

export function usePlayback(
  state: AppState,
  dispatch: Dispatch<AppAction>,
  ctx: GameContext | null,
  /** この後に、ぬしとの初めての会話が出る（物語の版だけ） */
  meeting: boolean,
): Playback {
  const reduced = useReducedMotion()
  const save = currentSave(state)
  const key = save === null ? null : playKey(save)
  const wanted = isPlaying(state)
  const transition = state.transition

  // 再生する cue（直前の save と今の save から作る）
  const cues = useMemo<readonly Cue[]>(() => {
    if (!wanted || save === null || ctx === null || transition === null || transition.key !== key)
      return []
    const all = buildTimeline(transition.from, save, ctx, transition.fastBattle)
    return meeting ? untilMeeting(all) : all
  }, [wanted, save, ctx, transition, key, meeting])

  const [pb, setPb] = useState<PlaybackState | null>(null)
  // 描画の中で、今の key の再生かを確かめる（effect で始める前の一瞬も、0番目の cue を出す。D23）
  const current: PlaybackState | null =
    !wanted || key === null || cues.length === 0 ? null : pb !== null && pb.key === key ? pb : null
  // 最後の cue を出し終えても、再生済み（playedKey）になるまでは最後の cue を出し続ける。
  // playbackDone は effect から送るので、その間の1フレームに演出の後の画面（ザコの won など）が見えないように
  const index = Math.min(current?.index ?? 0, cues.length - 1)
  const landed = current?.landed ?? 0
  const cue = useMemo(
    () => (wanted && key !== null ? cueAt(cues, index, landed) : null),
    [wanted, key, cues, index, landed],
  )
  const playing = cue !== null

  // 再生を始める・終える
  useEffect(() => {
    if (!wanted || key === null) return
    if (cues.length === 0) {
      // cue がない（再開など）なら、すぐに再生済みにする
      dispatch({ type: 'playbackDone', key, now: Date.now() })
      return
    }
    if (pb === null || pb.key !== key) {
      setPb(startPlayback(key, performance.now()))
      return
    }
    if (pb.index >= cues.length) dispatch({ type: 'playbackDone', key, now: Date.now() })
  }, [wanted, key, cues, pb, dispatch])

  // 描画に時間がかかったときも、画布が動き始める前の時間を飛行時間に含めない。
  const attack = cue?.attack
  const attackStart = useRef(0)
  useLayoutEffect(() => {
    if (attack) attackStart.current = performance.now()
  }, [attack])

  // 途中の着弾で HP を減らし、表示時間を使い切ったら次の cue へ進む。
  useEffect(() => {
    if (current === null || cue === null || current.index >= cues.length) return
    const start = attack
      ? Math.max(attackStart.current, current.cueStartedAt)
      : current.cueStartedAt
    const elapsed = performance.now() - start
    const wait = Math.max(0, Math.ceil(nextTickMs(current, cue, reduced) - elapsed))
    const tick = () => {
      const now = performance.now()
      // 直前にタップで進めた場合、古いタイマーで次の予告まで飛ばさない。
      setPb((s) => {
        if (s !== current) return s
        return advancePlayback({ ...s, cueStartedAt: start }, cues, { type: 'tick', now }).state
      })
    }
    if (attack?.hits[current.landed]) return afterImpact(wait, tick)
    const timer = window.setTimeout(tick, wait)
    return () => window.clearTimeout(timer)
  }, [current, cue, cues, reduced, attack])

  // タップは最新の状態で判定する
  const latest = useRef({ current, cues, reduced })
  useLayoutEffect(() => {
    latest.current = { current, cues, reduced }
  })
  const tap = useCallback(() => {
    const { current: s, cues: list, reduced: r } = latest.current
    if (s === null) return
    const result = advancePlayback(s, list, { type: 'tap', now: performance.now(), reduced: r })
    if (result.state === s) return
    setPb(result.state)
    if (result.skipped !== null)
      dispatch({ type: 'cueSkipped', cue: result.skipped, now: Date.now() })
  }, [dispatch])

  const finish = useCallback(() => {
    const { current: s, cues: list } = latest.current
    if (s === null) return
    dispatch({ type: 'playbackDone', key: s.key, now: Date.now() })
    setPb({ ...s, index: list.length })
  }, [dispatch])

  return {
    playing,
    interruptible: playing && current !== null && canInterrupt(cues, index),
    finish,
    cue,
    cueIndex: index,
    cueStartedAt: current?.cueStartedAt ?? null,
    revealed: current?.revealed ?? false,
    tap,
  }
}
