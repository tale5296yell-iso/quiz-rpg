// 縦長の地図を指・マウス・ホイール・キーで動かす窓（M14 の D4・D5・D8）。判断は panView（純粋関数）。
// 位置と速さは ref に持ち、requestAnimationFrame の中で動かす層の style.transform に直接書く
// （毎フレーム React の状態に流さない。計画レビューの参考）。動かすのは transform だけ。
// 入り口は子のボタンのネイティブの click で押す。ドラッグの後・慣性を止めたタップの後の click は、
// 窓の onClickCapture で1回止める（計画レビューの必須）。

import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type UIEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { useReducedMotion } from '../../effects/useReducedMotion.ts'
import { MAP_INSETS } from '../../view/mapView.ts'
import {
  centerFraction,
  clampPan,
  easeInOut,
  focusOffset,
  fromCenter,
  glideAt,
  inertiaStep,
  isOutside,
  isPointVisible,
  isTap,
  type PanBounds,
  type PointerSample,
  panBounds,
  releaseVelocity,
  type Vec,
  wheelDelta,
} from '../../view/panView.ts'
import type { Size } from '../../view/placeView.ts'
import { mapMemory } from './mapMemory.ts'

/** キーの1回で動かす量（px） */
const KEY_STEP = 64
/** ドラッグの後の click を止める時間（ms。キーボードの Enter の click まで止めないように） */
const SUPPRESS_CLICK_MS = 400
/** いまここ が「見えている」とみなす、窓のふちからの内側（px） */
const HERE_VISIBLE_MARGIN = 24
/** 地図の基準点から紋章の中心まで（.spot の余白 78、位置補正 −56、半径 34）。表示判定と移動先をそろえる。 */
const MEDAL_CENTER_OFFSET = 56
/** 離したときの速さを測るのに残す点の数 */
const MAX_SAMPLES = 8

type Anim =
  | { readonly kind: 'inertia'; velocity: Vec; last: number }
  | {
      readonly kind: 'glide'
      readonly from: Vec
      readonly to: Vec
      readonly start: number
      /** 長い距離を見せるときの時間（なければ、ふだんの寄せる動き） */
      readonly ms?: number
    }

type Drag = {
  readonly pointerId: number
  readonly start: Vec
  startOffset: Vec
  dragging: boolean
  samples: PointerSample[]
}

export type MapViewportProps = {
  /** 地図の高さ（地図の幅を 1 とした単位） */
  readonly heightRatio: number
  /** 開いたときに寄せる高さ（地図の高さに対する割合。いまここ）。null なら上の端 */
  readonly focusY: number | null
  /** 位置を覚える鍵（プレイヤーごと。ステージ一覧から戻ったら前の位置） */
  readonly memoryKey: string
  /** これが変わったら、その高さ（地図の高さに対する割合）へ寄せる（クリアした窓を閉じたとき） */
  readonly glideTo?: { readonly y: number; readonly key: string } | null
  /** 物語の始まり：いちばん上を hold ミリ秒見せてから、glide ミリ秒かけて いまここ まで下りる。null に戻ると、すぐ いまここ へ（M22） */
  readonly arrival?: { readonly hold: number; readonly glide: number } | null
  /** 地図の中身。幅（px）を受け取って描く */
  readonly children: (width: number) => ReactNode
  /** ［いまここへ］の中身（ボタンは窓が出す） */
  readonly hereLabel: ReactNode
  readonly hereAria: string
  /** 初めて開いた回（セッションで1回）の「ゆびで うごかせるよ」 */
  readonly hint: ReactNode
  /** 地図の窓の名前（読み上げ） */
  readonly label: string
}

export function MapViewport(props: MapViewportProps) {
  const { heightRatio, focusY, memoryKey, glideTo, children, hereLabel, hereAria, hint, label } =
    props
  const reduced = useReducedMotion()
  const viewRef = useRef<HTMLElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<Size | null>(null)
  const [hereVisible, setHereVisible] = useState(true)
  const [showHint, setShowHint] = useState(() => !mapMemory.hintShown)

  // 画面幅の制限は外枠の CSS に揃える。上帯を除いた高さでは縦横を判定しない。
  const width = view?.width ?? 0
  const height = width * heightRatio

  const offsetRef = useRef<Vec>({ x: 0, y: 0 })
  const boundsRef = useRef<PanBounds>({ minX: 0, maxX: 0, minY: 0, maxY: 0 })
  const animRef = useRef<Anim | null>(null)
  const frameRef = useRef<number | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const suppressUntilRef = useRef(0)
  const geometryRef = useRef({ view: { width: 0, height: 0 }, map: { width: 0, height: 0 } })
  const hereVisibleRef = useRef(true)
  const focusYRef = useRef(focusY)
  focusYRef.current = focusY

  /** 位置を書く（transform だけ）。いまここ が見えるかが変わったときだけ状態にする */
  const apply = useCallback((offset: Vec) => {
    offsetRef.current = offset
    const world = worldRef.current
    if (world !== null) world.style.transform = `translate3d(${offset.x}px, ${offset.y}px, 0)`
    const fy = focusYRef.current
    const { view: v, map: m } = geometryRef.current
    if (fy === null || v.width === 0) return
    const visible = isPointVisible(
      { x: m.width / 2, y: fy * m.height + MEDAL_CENTER_OFFSET },
      offset,
      v,
      MAP_INSETS,
      HERE_VISIBLE_MARGIN,
    )
    if (visible !== hereVisibleRef.current) {
      hereVisibleRef.current = visible
      setHereVisible(visible)
    }
  }, [])

  const stopAnim = useCallback(() => {
    animRef.current = null
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    frameRef.current = null
  }, [])

  const tick = useCallback(
    (now: number) => {
      frameRef.current = null
      const anim = animRef.current
      if (anim === null) return
      if (anim.kind === 'inertia') {
        // rAF の時刻は performance.now() より前になりうる（負の dt で逆に戻らないように）
        const dt = Math.max(0, Math.min(now - anim.last, 64))
        anim.last = now
        const step = inertiaStep(offsetRef.current, anim.velocity, dt, boundsRef.current)
        anim.velocity = step.velocity
        apply(step.offset)
        if (step.done) animRef.current = null
      } else {
        const t = now - anim.start
        const step =
          anim.ms === undefined
            ? glideAt(anim.from, anim.to, t)
            : glideAt(anim.from, anim.to, t, anim.ms, easeInOut)
        apply(step.offset)
        if (step.done) animRef.current = null
      }
      if (animRef.current !== null) frameRef.current = requestAnimationFrame(tick)
    },
    [apply],
  )

  const startAnim = useCallback(
    (anim: Anim) => {
      stopAnim()
      animRef.current = anim
      frameRef.current = requestAnimationFrame(tick)
    },
    [stopAnim, tick],
  )

  /** 位置へ寄せる（動きを減らす設定では一瞬で移る） */
  const glide = useCallback(
    (to: Vec) => {
      if (reduced) {
        stopAnim()
        apply(to)
        return
      }
      startAnim({ kind: 'glide', from: offsetRef.current, to, start: performance.now() })
    },
    [reduced, stopAnim, apply, startAnim],
  )

  const focusOn = useCallback((y: number) => {
    const { view: v, map: m } = geometryRef.current
    return focusOffset(y * m.height + MEDAL_CENTER_OFFSET, v, m, MAP_INSETS, boundsRef.current)
  }, [])

  // 窓の大きさを測る
  useLayoutEffect(() => {
    const el = viewRef.current
    if (el === null) return
    // 画面の切り替えの演出で祖先が拡大されていても、レイアウトの大きさで測る（getBoundingClientRect は transform 込み）
    const measure = () => {
      const size = { width: el.clientWidth, height: el.clientHeight }
      setView((old) =>
        old !== null && old.width === size.width && old.height === size.height ? old : size,
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // 大きさが決まったら・変わったら：範囲を直し、最初は 覚えた位置 か いまここ
  const placedRef = useRef(false)
  useLayoutEffect(() => {
    if (view === null || width === 0) return
    const map = { width, height }
    const old = geometryRef.current
    geometryRef.current = { view, map }
    boundsRef.current = panBounds(view, map, MAP_INSETS)
    if (!placedRef.current) {
      placedRef.current = true
      const remembered = mapMemory.centers.get(memoryKey)
      apply(
        remembered !== undefined
          ? clampPan(fromCenter(remembered, view, map), boundsRef.current)
          : focusY === null
            ? clampPan({ x: 0, y: boundsRef.current.maxY }, boundsRef.current)
            : focusOn(focusY),
      )
    } else if (old.map.width > 0 && (old.map.width !== width || old.view.height !== view.height)) {
      // 大きさが変わったら（向きを変えたなど）、窓の真ん中に見ていた所を保つ
      stopAnim()
      const center = centerFraction(offsetRef.current, old.view, old.map)
      apply(clampPan(fromCenter(center, view, map), boundsRef.current))
    } else {
      apply(clampPan(offsetRef.current, boundsRef.current))
    }
  }, [view, width, height, memoryKey, focusY, apply, focusOn, stopAnim])

  // 離れるときに位置を覚える（アンマウントの1回だけ）
  useEffect(
    () => () => {
      stopAnim()
      const { view, map } = geometryRef.current
      if (placedRef.current && map.width > 0 && map.height > 0) {
        mapMemory.centers.set(memoryKey, centerFraction(offsetRef.current, view, map))
      }
    },
    [memoryKey, stopAnim],
  )

  // クリアした窓を閉じたときなど：指定の高さへ寄せる
  const glideKey = glideTo?.key ?? null
  const glideY = glideTo?.y ?? null
  useEffect(() => {
    if (glideKey === null || glideY === null || !placedRef.current) return
    glide(focusOn(glideY))
  }, [glideKey, glideY, glide, focusOn])

  // 物語の始まり（M22）：いちばん上から、いまここ まで下りる。途中で終わりにしたら、すぐ いまここ へ
  const arriveHold = props.arrival?.hold ?? null
  const arriveGlide = props.arrival?.glide ?? null
  useLayoutEffect(() => {
    if (arriveHold === null || arriveGlide === null || !placedRef.current) return
    const target = () => {
      const y = focusYRef.current
      return y === null ? offsetRef.current : focusOn(y)
    }
    if (!reduced) apply(clampPan({ x: 0, y: boundsRef.current.maxY }, boundsRef.current))
    const timer = window.setTimeout(() => {
      if (!reduced)
        startAnim({
          kind: 'glide',
          from: offsetRef.current,
          to: target(),
          start: performance.now(),
          ms: arriveGlide,
        })
    }, arriveHold)
    return () => {
      window.clearTimeout(timer)
      stopAnim()
      apply(target())
    }
  }, [arriveHold, arriveGlide, reduced, apply, focusOn, startAnim, stopAnim])

  // ホイール（passive にしないため addEventListener）
  useEffect(() => {
    const el = viewRef.current
    if (el === null) return
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return // ブラウザの拡大はそのまま
      e.preventDefault()
      stopAnim()
      const d = wheelDelta(e, geometryRef.current.view.height)
      const o = offsetRef.current
      apply(clampPan({ x: o.x + d.x, y: o.y + d.y }, boundsRef.current))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [apply, stopAnim])

  const hideHint = () => {
    if (!showHint) return
    mapMemory.hintShown = true
    setShowHint(false)
  }

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return
    // ［いまここへ］は地図の外のボタン：押し始めを地図の操作にしない（慣性の最中でも1回で寄せる。M14 の e2e で見つけた）
    if (e.target instanceof Element && e.target.closest('.map-here-btn') !== null) return
    // 慣性・寄せる動きの最中のタップは「止める」だけ（入り口は押さない）
    const wasMoving = animRef.current !== null
    stopAnim()
    if (wasMoving) suppressUntilRef.current = Number.POSITIVE_INFINITY
    else suppressUntilRef.current = 0
    dragRef.current = {
      pointerId: e.pointerId,
      start: { x: e.clientX, y: e.clientY },
      startOffset: offsetRef.current,
      dragging: false,
      samples: [{ t: e.timeStamp, x: e.clientX, y: e.clientY }],
    }
  }

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (drag === null || drag.pointerId !== e.pointerId) return
    const here = { x: e.clientX, y: e.clientY }
    if (!drag.dragging) {
      if (isTap(drag.start, here)) return
      // ドラッグと決まってからキャプチャする（先に取ると click の宛先が窓に移り、タップで入り口が押せない）
      drag.dragging = true
      viewRef.current?.setPointerCapture(e.pointerId)
      hideHint()
    }
    drag.samples.push({ t: e.timeStamp, x: here.x, y: here.y })
    if (drag.samples.length > MAX_SAMPLES) drag.samples.shift()
    const raw = {
      x: drag.startOffset.x + here.x - drag.start.x,
      y: drag.startOffset.y + here.y - drag.start.y,
    }
    // 範囲で止める（はね返りはしない。端の外の地の色を見せない。M14 の実機の指摘）。
    // 止まった分だけ押し始めの基準をずらし、引き返したときにすぐ動くようにする
    const clamped = clampPan(raw, boundsRef.current)
    drag.startOffset = {
      x: drag.startOffset.x + clamped.x - raw.x,
      y: drag.startOffset.y + clamped.y - raw.y,
    }
    apply(clamped)
  }

  const endDrag = (e: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (drag === null || drag.pointerId !== e.pointerId) return
    dragRef.current = null
    if (!drag.dragging) {
      // タップ。慣性を止めたタップなら、続く click を止める（時間で区切る）
      if (suppressUntilRef.current === Number.POSITIVE_INFINITY)
        suppressUntilRef.current = performance.now() + SUPPRESS_CLICK_MS
      return
    }
    suppressUntilRef.current = performance.now() + SUPPRESS_CLICK_MS
    if (viewRef.current?.hasPointerCapture(e.pointerId) === true)
      viewRef.current.releasePointerCapture(e.pointerId)
    const bounds = boundsRef.current
    const offset = offsetRef.current
    if (reduced) {
      apply(clampPan(offset, bounds))
      return
    }
    if (isOutside(offset, bounds)) {
      glide(clampPan(offset, bounds))
      return
    }
    const velocity = releaseVelocity(drag.samples, e.timeStamp)
    if (velocity.x !== 0 || velocity.y !== 0)
      startAnim({ kind: 'inertia', velocity, last: performance.now() })
  }

  const onClickCapture = (e: MouseEvent<HTMLElement>) => {
    if (performance.now() < suppressUntilRef.current) {
      e.stopPropagation()
      e.preventDefault()
    }
    suppressUntilRef.current = 0
  }

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const step: Record<string, Vec> = {
      ArrowUp: { x: 0, y: KEY_STEP },
      ArrowDown: { x: 0, y: -KEY_STEP },
      ArrowLeft: { x: KEY_STEP, y: 0 },
      ArrowRight: { x: -KEY_STEP, y: 0 },
    }
    const d = step[e.key]
    if (d === undefined) return
    e.preventDefault()
    stopAnim()
    const o = offsetRef.current
    apply(clampPan({ x: o.x + d.x, y: o.y + d.y }, boundsRef.current))
  }

  // Tab で入り口に焦点が移ったら、その入り口が見えるように寄せる（ブラウザに窓をスクロールさせない）
  const onFocus = (e: FocusEvent<HTMLElement>) => {
    const target =
      e.target instanceof HTMLElement ? e.target.closest<HTMLElement>('[data-y]') : null
    const y = target === null ? Number.NaN : Number(target.dataset.y)
    if (!Number.isFinite(y)) return
    const { view: v, map: m } = geometryRef.current
    const point = { x: m.width / 2, y: y * m.height + MEDAL_CENTER_OFFSET }
    if (!isPointVisible(point, offsetRef.current, v, MAP_INSETS, HERE_VISIBLE_MARGIN))
      glide(focusOn(y))
  }

  // overflow: clip が効かない古い Safari 向け：窓がスクロールされたら戻す
  const onScroll = (e: UIEvent<HTMLElement>) => {
    const el = e.currentTarget
    if (el.scrollTop !== 0) el.scrollTop = 0
    if (el.scrollLeft !== 0) el.scrollLeft = 0
  }

  return (
    <>
      <div className="atlas-top" aria-hidden="true">
        {showHint ? (
          <div className="atlas-hint">{hint}</div>
        ) : (
          <b className="atlas-name">{label}</b>
        )}
      </div>
      <section
        ref={viewRef}
        className="map-view"
        aria-label={label}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        onScroll={onScroll}
      >
        <div ref={worldRef} className="map-world" style={{ width, height }}>
          {width > 0 ? children(width) : null}
        </div>
        {!hereVisible && focusY !== null ? (
          <button
            type="button"
            className="map-here-btn"
            aria-label={hereAria}
            onClick={() => glide(focusOn(focusY))}
          >
            {hereLabel}
          </button>
        ) : null}
      </section>
    </>
  )
}
