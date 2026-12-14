// 画面の切り替えの演出（M10 の実機の指摘、2026-12-09）。種類と長さは view/transitionView.ts（純粋関数）が決める。
// ここは、ボタンの行動を少し遅らせて今の画面を覆い（cover）、切り替わったら新しい画面を見せる（reveal）だけ。
// 覆っている間と見せている間は、入力を受け付けない（上に重ねた幕がタップを受け止め、行動も捨てる）。
// 演出の再生（usePlayback）は元の dispatch を使うので、遅れない。

import {
  type Dispatch,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { appReducer } from '../state/appReducer.ts'
import { type AppAction, type AppState, currentSave } from '../state/appState.ts'
import { type Screen, screenOf } from '../state/screen.ts'
import {
  coverKind,
  REDUCED_REVEAL_MS,
  TRANSITION_MS,
  type TransitionKind,
  transitionFor,
} from '../view/transitionView.ts'

export type TransitionPhase = {
  readonly kind: TransitionKind
  readonly stage: 'cover' | 'reveal'
  readonly ms: number
  /** 同じ種類が続いたときも、演出をやり直すための番号 */
  readonly key: number
}

/** 地図の目印が描かれるのを待つ、最大のコマ数 */
const ORIGIN_RETRY_FRAMES = 6
/** 寄る位置の範囲（画面の要素の中の割合、%） */
const ORIGIN_MIN = 12
const ORIGIN_MAX = 88

/** 寄る先のセレクター */
function spotTargets(kind: TransitionKind, areaId: string | null): readonly string[] {
  const spot = areaId === null ? [] : [`[data-spot="${areaId}"]`]
  return kind === 'enter' ? ['.sheetm', ...spot] : spot
}

// ステージを選ぶ画面へは、押したエリアへ寄る（途中の冒険が別のエリアに残っていても。いその指摘 2026-12-11：
// どのエリアを押しても、続きの残る洞窟へ寄っていた）
const areaOf = (state: AppState): string | null =>
  state.route === 'stages' ? state.stageAreaId : (currentSave(state)?.run?.areaId ?? null)

/**
 * 寄る先（targets の最初に見つかった要素の真ん中）を、画面の要素の中での割合と、画面の上での位置で CSS の変数に書く。
 * 割合は、画面の要素が拡大・縮小されていても変わらない（同じ割合で縮むので）。
 * 寄る先を探していて、まだ描かれていなければ false（真ん中に置いておく）。
 */
function placeOrigin(host: HTMLElement, targets: readonly string[]): boolean {
  const screen = host.firstElementChild
  let spot: Element | null = null
  for (const selector of targets) {
    spot = spot ?? host.querySelector(selector)
  }
  if (!(screen instanceof HTMLElement) || spot === null) {
    host.style.setProperty('--tx-origin', '50% 50%')
    host.style.setProperty('--tx-x', '50%')
    host.style.setProperty('--tx-y', '50%')
    return targets.length === 0
  }
  const box = screen.getBoundingClientRect()
  const at = spot.getBoundingClientRect()
  const cx = at.left + at.width / 2
  const cy = at.top + at.height / 2
  // 目印が画面の外（地図の下の方など）にあっても、画面の内側の近い所へ向けて寄る
  const clamp = (v: number) => Math.min(ORIGIN_MAX, Math.max(ORIGIN_MIN, v))
  const rx = box.width > 0 ? clamp(((cx - box.left) / box.width) * 100) : 50
  const ry = box.height > 0 ? clamp(((cy - box.top) / box.height) * 100) : 50
  host.style.setProperty('--tx-origin', `${rx}% ${ry}%`)
  // 幕（画面いっぱいに固定）の中での位置。拡大の前の位置にする
  const vx = box.left + (rx / 100) * screen.offsetWidth
  const vy = box.top + (ry / 100) * screen.offsetHeight
  host.style.setProperty('--tx-x', `${(vx / window.innerWidth) * 100}%`)
  host.style.setProperty('--tx-y', `${(vy / window.innerHeight) * 100}%`)
  return true
}

export function useScreenTransition(
  state: AppState,
  rawDispatch: Dispatch<AppAction>,
  screen: Screen,
  reduced: boolean,
  /** 次の画面の上に、今と同じ景色の会話が続く（ぬしに勝った後の「まいった」）。見せる段を行わない */
  seamless: boolean,
): {
  readonly dispatch: Dispatch<AppAction>
  /** 覆わず、明けもせずに切り替える（前の場面と同じ景色のまま続くとき。M22 の道中の会話 → 歩きだす） */
  readonly cut: Dispatch<AppAction>
  readonly phase: TransitionPhase | null
  readonly hostRef: RefObject<HTMLDivElement | null>
} {
  const [phase, setPhase] = useState<TransitionPhase | null>(null)
  const hostRef = useRef<HTMLDivElement | null>(null)
  const stateRef = useRef(state)
  const reducedRef = useRef(reduced)
  const busy = useRef(false)
  /** 次の画面の切り替わりを、見せる段なしで行う */
  const cutting = useRef(false)
  /** 寄る先（CSS のセレクター。前から順に探す） */
  const targetsRef = useRef<readonly string[]>([])
  const prevScreen = useRef(screen)
  const counter = useRef(0)
  const timers = useRef<number[]>([])

  useLayoutEffect(() => {
    stateRef.current = state
    reducedRef.current = reduced
  })

  useEffect(
    () => () => {
      for (const id of timers.current) window.clearTimeout(id)
    },
    [],
  )

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }, [])

  /** 新しい画面を見せる。終わったら入力を受け付ける */
  const reveal = useCallback(
    (kind: TransitionKind) => {
      const ms = reducedRef.current ? REDUCED_REVEAL_MS : TRANSITION_MS[kind].reveal
      counter.current += 1
      const key = counter.current
      busy.current = true
      setPhase({ kind, stage: 'reveal', ms, key })
      later(() => {
        if (counter.current !== key) return
        busy.current = false
        setPhase(null)
      }, ms)
    },
    [later],
  )

  const dispatch = useCallback(
    (action: AppAction) => {
      if (busy.current) return
      const current = stateRef.current
      const from = screenOf(current, false)
      const next = appReducer(current, action)
      const kind = coverKind(from, screenOf(next, false))
      if (kind === null || reducedRef.current) {
        rawDispatch(action)
        return
      }
      // 入るときは押したエリアの窓（なければ目印）、出るときは出てきたエリアの目印に向けて動かす
      targetsRef.current = spotTargets(kind, kind === 'enter' ? areaOf(next) : areaOf(current))
      counter.current += 1
      busy.current = true
      setPhase({ kind, stage: 'cover', ms: TRANSITION_MS[kind].cover, key: counter.current })
      later(() => {
        rawDispatch(action)
        // 画面が変わらなかったとき（古い行動として捨てられたなど）も、幕を開ける
        reveal(kind)
      }, TRANSITION_MS[kind].cover)
    },
    [rawDispatch, later, reveal],
  )

  const cut = useCallback(
    (action: AppAction) => {
      const current = stateRef.current
      // 画面が変わらない行動では印を残さない（次の別の切り替えから、演出が抜けてしまう）
      cutting.current = screenOf(appReducer(current, action), false) !== screenOf(current, false)
      rawDispatch(action)
    },
    [rawDispatch],
  )

  // 演出の再生の後に切り替わったとき（勝ち・負けの画面など）は、見せる段だけ行う
  useLayoutEffect(() => {
    const from = prevScreen.current
    if (from === screen) return
    prevScreen.current = screen
    const still = cutting.current
    cutting.current = false
    if (busy.current || still || seamless) return
    const kind = transitionFor(from, screen)
    if (kind === null) return
    targetsRef.current = []
    reveal(kind)
  }, [screen, reveal, seamless])

  // 目印の位置は、描いた直後（色を塗る前）に測る。覆う段は今の地図、見せる段は新しい地図で測る
  useLayoutEffect(() => {
    const host = hostRef.current
    if (host === null || phase === null) return
    // 地図の目印は、絵の大きさを測ってから描かれる。見つからなければ、数コマ待って測り直す
    let frame = 0
    let tries = ORIGIN_RETRY_FRAMES
    const measure = () => {
      if (placeOrigin(host, targetsRef.current) || tries <= 0) return
      tries -= 1
      frame = window.requestAnimationFrame(measure)
    }
    measure()
    return () => window.cancelAnimationFrame(frame)
  }, [phase])

  return { dispatch, cut, phase, hostRef }
}
