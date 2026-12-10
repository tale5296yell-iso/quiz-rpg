// 1枚絵（地図・道・タイトル）を、placeView の計算で箱に置く（M10 の D1・D2）。
// 箱の大きさは ResizeObserver で測る。絵が箱を覆いきれないときは、同じ絵を大きくして暗くした層を後ろに敷く
// （filter は使わない。暗い色の層を重ねる）。children は絵の上に、絵の幅・高さに対する % で置く。

import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import type { Placement, Size } from '../view/placeView.ts'

type Props = {
  readonly url: string | null
  /** 箱の大きさから、絵の置き方を決める */
  readonly place: (box: Size) => Placement
  readonly className?: string
  /** 絵の上に重ねるもの（絵の枠の中。% で置く） */
  readonly children?: ReactNode
  /** 絵の枠に足すクラス（動き） */
  readonly frameClassName?: string
  /** 絵の枠の transform-origin（絵の上の点。0〜1） */
  readonly origin?: readonly [number, number]
  /** 絵と重ねたものを、絵の上の点を中心に拡大する（道の奥へ寄る。M15 の D7）。1 なら何もしない */
  readonly depth?: { readonly scale: number; readonly origin: readonly [number, number] }
}

export function PlacedArt({
  url,
  place,
  className = '',
  children,
  frameClassName = '',
  origin,
  depth,
}: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size | null>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (el === null) return
    const measure = () => {
      // 拡大・縮小（画面の切り替えの演出の transform）を含まない、並べたときの大きさで測る。
      // getBoundingClientRect は拡大の途中の大きさを返し、切り替えの直後に測ると絵が大きいまま残った（2026-12-09）
      const rect = { width: el.offsetWidth, height: el.offsetHeight }
      setSize((prev) =>
        prev !== null && prev.width === rect.width && prev.height === rect.height
          ? prev
          : { width: rect.width, height: rect.height },
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const placement = size === null || size.width === 0 ? null : place(size)
  return (
    <div ref={box} className={`placed ${className}`}>
      {placement !== null && !placement.covers && url !== null ? (
        <div className="placed-under" aria-hidden="true">
          <img src={url} alt="" draggable={false} />
        </div>
      ) : null}
      {placement !== null ? (
        <div
          className={`placed-frame ${frameClassName}`}
          style={{
            left: `${placement.left}px`,
            top: `${placement.top}px`,
            width: `${placement.width}px`,
            height: `${placement.height}px`,
            ...(origin !== undefined
              ? { transformOrigin: `${origin[0] * 100}% ${origin[1] * 100}%` }
              : {}),
          }}
        >
          {depth !== undefined && depth.scale !== 1 ? (
            <div
              className="placed-depth"
              style={{
                transform: `scale(${depth.scale})`,
                transformOrigin: `${depth.origin[0] * 100}% ${depth.origin[1] * 100}%`,
              }}
            >
              {url !== null ? (
                <img className="placed-img" src={url} alt="" draggable={false} />
              ) : null}
              {children}
            </div>
          ) : (
            <>
              {url !== null ? (
                <img className="placed-img" src={url} alt="" draggable={false} />
              ) : null}
              {children}
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
