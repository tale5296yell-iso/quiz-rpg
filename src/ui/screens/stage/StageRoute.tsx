import { type CSSProperties, type ReactNode, useRef } from 'react'
import { say } from '../../../text/entry.ts'
import { OUTCOME } from '../../../text/screens.ts'
import { Ruby } from '../../components/Ruby.tsx'
import type { routeArt } from '../../view/routeArt.ts'
import type { StageChip, stageGuideView } from '../../view/stageView.ts'
import type { PlayProps } from '../shared.ts'
import { CrownRow } from './Missions.tsx'
import '../../theme/routeMotion.css'

// 入口から奥まで、道の両脇と中央に散らす。札の開閉でも位置と動きが続くよう配置を固定。
const routeParticles = [19, 74, 9, 46, 89, 28, 63, 12, 83, 40, 91, 17, 57, 32, 80, 10, 68, 24].map(
  (x, i, positions) => (
    <i
      key={x}
      style={{
        left: `${x}%`,
        top: `${((i + 0.5) / positions.length) * 100}%`,
        animationDelay: `-${1.3 + i * 1.57}s`,
      }}
    />
  ),
)

/** 指とホイールは標準のスクロール。マウスも押したまま地図を動かせる。 */
export function StageRoute({
  art,
  aspect,
  children,
  onError,
}: {
  readonly art: NonNullable<ReturnType<typeof routeArt>>
  readonly aspect: number
  readonly children: ReactNode
  readonly onError: () => void
}) {
  const drag = useRef<{ y: number; top: number } | null>(null)
  const end = () => {
    drag.current = null
  }
  return (
    <div
      className="stage-route"
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button === 0)
          drag.current = { y: e.clientY, top: e.currentTarget.scrollTop }
      }}
      onPointerMove={(e) => {
        if (drag.current === null || e.pointerType !== 'mouse') return
        if (!(e.buttons & 1)) return end()
        const delta = drag.current.y - e.clientY
        const el = e.currentTarget
        // タップとの区別がついてから捕まえ、道しるべの上で離しても札が開かないようにする
        if (!el.hasPointerCapture(e.pointerId)) {
          if (Math.abs(delta) < 6) return
          el.setPointerCapture(e.pointerId)
        }
        el.scrollTop = drag.current.top + delta
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div
        className="stage-route-art"
        style={
          {
            aspectRatio: 1 / aspect,
            '--route-art': `url("${art.map}")`,
            '--route-sign': `url("${art.sign}")`,
            '--route-emblem': `url("${art.boss}")`,
          } as CSSProperties
        }
      >
        <img
          src={art.map}
          fetchPriority="high"
          alt=""
          draggable={false}
          onLoad={(e) => {
            // 地図を読み込んだら、続きか次の面へ。札の開閉ではスクロールを戻さない。
            const art = e.currentTarget.parentElement
            const viewport = art?.parentElement
            const pin = art?.querySelector('[aria-pressed="true"]')?.parentElement
            if (!art || !viewport || !pin) return
            // 入口側と奥側のどちらかに寄せて見渡す。札が端に寄りすぎるときは中央へ。
            // 木札は中心を top に合わせている。画面遷移の拡大率を含まない座標を使う。
            const y = pin.offsetTop
            const room = viewport.clientHeight
            const height = art.clientHeight
            const fits = Math.min(y, height - y) + pin.offsetHeight <= room
            viewport.scrollTop = fits ? (y < height / 2 ? 0 : height - room) : y - room / 2
          }}
          onError={onError}
        />
        {/* 背景として表示する道しるべも、読み込み失敗時には一覧へ戻す。 */}
        <img hidden src={art.sign} alt="" onError={onError} />
        <img hidden src={art.boss} alt="" onError={onError} />
        <div className="route-air" aria-hidden="true">
          {routeParticles}
        </div>
        <ol>{children}</ol>
      </div>
    </div>
  )
}

export function RouteMarker({
  chip,
  selected,
  title,
  badge,
  guide,
  mode,
  label,
  onSelect,
}: {
  readonly chip: StageChip
  readonly selected: boolean
  readonly title: string
  readonly badge: string | null
  readonly guide: ReturnType<typeof stageGuideView>
  readonly mode: PlayProps['mode']
  readonly label: string
  readonly onSelect: () => void
}) {
  const status =
    badge === null ? null : (
      <b className="route-badge" aria-hidden="true">
        <Ruby text={badge} mode={mode} />
      </b>
    )
  return (
    <button
      type="button"
      data-stage={chip.index}
      className={`route-marker ${chip.reachable ? '' : 'route-locked'} ${chip.boss ? 'route-boss' : ''} ${badge === null ? '' : 'route-lit'}`}
      aria-label={label}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <span className="route-medal" aria-hidden="true">
        {chip.reachable ? <span className="route-number">{chip.index + 1}</span> : null}
        {chip.boss ? (
          <span className="route-crest">
            <Ruby text={say(OUTCOME.boss)} mode={mode} />
          </span>
        ) : null}
      </span>
      {chip.cleared ? <CrownRow missions={chip.missions} /> : null}
      {selected ? (
        <span className="route-sign" aria-hidden="true">
          {status}
          <strong>
            <Ruby text={title} mode={mode} />
          </strong>
          {guide !== null ? (
            <span>
              <Ruby text={guide.guide} mode={mode} />
            </span>
          ) : null}
        </span>
      ) : (
        status
      )}
    </button>
  )
}
