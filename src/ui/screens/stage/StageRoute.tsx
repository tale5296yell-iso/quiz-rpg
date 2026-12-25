import { type ReactNode, useRef } from 'react'
import routeUrl from '../../../assets/darkforest-route.webp'
import { say } from '../../../text/entry.ts'
import { OUTCOME } from '../../../text/screens.ts'
import { Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import type { StageChip, stageGuideView } from '../../view/stageView.ts'
import type { PlayProps } from '../shared.ts'
import { CrownRow } from './Missions.tsx'

/** 指とホイールは標準のスクロール。マウスも押したまま地図を動かせる。 */
export function StageRoute({
  children,
  onError,
}: {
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
        // タップとの区別がついてから捕まえ、メダルの上で離しても札が開かないようにする
        if (!el.hasPointerCapture(e.pointerId)) {
          if (Math.abs(delta) < 6) return
          el.setPointerCapture(e.pointerId)
        }
        el.scrollTop = drag.current.top + delta
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div className="stage-route-art">
        <img
          src={routeUrl}
          width={724}
          height={2172}
          alt=""
          draggable={false}
          onLoad={(e) => {
            // 画像の実寸が分かってから、続きか次の面へ。札の開閉ではスクロールを戻さない。
            e.currentTarget.parentElement
              ?.querySelector('[aria-pressed="true"]')
              ?.scrollIntoView({ block: 'center' })
          }}
          onError={onError}
        />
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
  return (
    <button
      type="button"
      data-stage={chip.index}
      className={`route-marker ${chip.reachable ? '' : 'route-locked'} ${chip.boss ? 'route-boss' : ''}`}
      aria-label={label}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <span className="route-medal" aria-hidden="true">
        {!chip.reachable ? <Icon name="lock" className="route-icon" /> : chip.index + 1}
        {chip.boss ? (
          <span className="route-crest">
            <Ruby text={say(OUTCOME.boss)} mode={mode} />
          </span>
        ) : null}
        {chip.cleared ? (
          <span className="route-flag">
            <Icon name="flag" className="route-icon" />
          </span>
        ) : null}
      </span>
      <CrownRow missions={chip.missions} />
      {selected || badge !== null ? (
        <span className="route-sign" aria-hidden="true">
          {badge !== null ? (
            <b className="route-badge">
              <Ruby text={badge} mode={mode} />
            </b>
          ) : null}
          {selected ? (
            <>
              <strong>
                <Ruby text={title} mode={mode} />
              </strong>
              {guide !== null ? (
                <span>
                  <Ruby text={guide.guide} mode={mode} />
                </span>
              ) : null}
            </>
          ) : null}
        </span>
      ) : null}
    </button>
  )
}
