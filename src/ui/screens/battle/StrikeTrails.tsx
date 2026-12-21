// 戦闘画面と帯の高さは端末で違う。軌跡だけを実際の顔と敵の位置に合わせ、レイアウトや判定には触らない。
import { type CSSProperties, useLayoutEffect, useRef } from 'react'
import { flightMs } from '../../effects/attackSequence.ts'
import { attackVisual } from '../../effects/attackVisual.ts'
import type { Cue } from '../../effects/timeline.ts'

const SWEEP_COLOR = '#ff9945'
const DIRECT_COLOR = '#ff4951'

const colors = {
  fire: '#ff802e',
  slash: '#a7c5ff',
  wind: '#42ffcb',
  leaf: '#cdff58',
  water: '#46dcff',
  strike: '#ffc259',
  spark: '#ffef76',
  light: '#f7bdff',
  howl: '#ff556b',
}

function Trail({
  id,
  color,
  start,
  travel = 200,
  reverse,
  wide,
  block,
}: {
  readonly id: string
  readonly color: string
  readonly start: number
  readonly travel?: number
  readonly reverse: boolean
  readonly wide: boolean
  readonly block: boolean
}) {
  const line = useRef<SVGGElement>(null)
  useLayoutEffect(() => {
    const group = line.current
    const frame = group?.closest('.battle')
    const target = frame?.querySelector('.mon-stage')
    const face = Array.from(frame?.querySelectorAll<HTMLElement>('.face-col') ?? []).find(
      (el) => el.dataset.member === id,
    )
    if (!group || !frame || !target || !face) return
    const draw = () => {
      const root = frame.getBoundingClientRect()
      const mon = target.getBoundingClientRect(),
        source = face.getBoundingClientRect()
      const x = source.left + source.width / 2 - root.left,
        y = source.top - root.top + (block ? -8 : 16)
      const mx = mon.left + mon.width / 2 - root.left,
        my = mon.top + mon.height * 0.56 - root.top
      const bend = (x + mx) / 2 + (x < mx ? -1 : 1) * Math.min(52, Math.abs(y - my) * 0.34)
      const path = reverse
        ? `M${mx} ${my} Q${bend} ${my} ${x} ${y}`
        : `M${x} ${y} Q${bend} ${my} ${mx} ${my}`
      // 先端の星は曲線上の始点・中点・終点をたどる。画面の回転でもずれないようまとめて更新。
      group.style.setProperty('--origin', `${x}px ${y}px`)
      group.style.setProperty('--from', `translate(${x}px,${y}px)`)
      group.style.setProperty(
        '--mid',
        `translate(${(x + 2 * bend + mx) / 4}px,${(y + 3 * my) / 4}px)`,
      )
      group.style.setProperty('--to', `translate(${mx}px,${my}px)`)
      for (const p of group.querySelectorAll('path')) p.setAttribute('d', path)
      group.querySelector('circle')?.setAttribute('cx', String(x))
      group.querySelector('circle')?.setAttribute('cy', String(y))
    }
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(frame)
    observer.observe(target)
    return () => observer.disconnect()
  }, [id, reverse, block])
  return (
    <g
      data-reverse={reverse}
      ref={line}
      style={{ color, '--flight': `${start}ms`, '--travel': `${travel}ms` } as CSSProperties}
    >
      <path pathLength="1" strokeWidth={wide ? 29 : 17} stroke="currentColor" strokeOpacity=".35" />
      <path pathLength="1" strokeWidth={wide ? 14 : 8} stroke="currentColor" />
      <path pathLength="1" strokeWidth={wide ? 6 : 3} stroke="#ffffed" />
      {!reverse ? (
        <g className="bfx-comet">
          <ellipse rx="23" ry="23" fill="currentColor" opacity=".28" />
          <ellipse rx="12" ry="12" fill="currentColor" />
          <polygon points="0,-23 4,-5 19,0 4,5 0,23 -4,5 -19,0 -4,-5" fill="#fffbe2" />
          <ellipse rx="5" ry="5" fill="white" />
        </g>
      ) : null}
      {reverse ? (
        <circle r={block ? 50 : 30} stroke={block ? '#96faff' : color} strokeWidth="5" />
      ) : null}
    </g>
  )
}

export function StrikeTrails({ cue }: { readonly cue: Cue }) {
  const travel = cue.attack ? flightMs(cue.attack) : 200
  const block = cue.kind === 'shieldBlock'
  const sweep = cue.kind === 'sweep' || cue.kind === 'sweepWarning' || cue.blockedSweep
  const warning = cue.kind === 'sweepWarning' || cue.kind === 'enemyCharge'
  const enemyColor = sweep ? SWEEP_COLOR : DIRECT_COLOR
  if (warning)
    return (
      <svg
        className="bfx-forecast"
        aria-hidden="true"
        viewBox="-65 0 130 75"
        fill="none"
        strokeLinecap="round"
      >
        {(sweep ? [-1, 0, 1] : [0]).map((i) => (
          <g key={i} transform={`rotate(${i * 42} 0 8)`}>
            <path d="M0 8 Q-10 28 0 58 L-12 48 M0 58 L8 45" stroke={enemyColor} strokeWidth="9" />
            <path d="M0 8 Q-10 28 0 58 L-12 48 M0 58 L8 45" stroke="#fff6da" strokeWidth="3" />
          </g>
        ))}
      </svg>
    )
  const counter = cue.kind === 'enemyAttack' || cue.kind === 'enemyStrong' || cue.kind === 'sweep'
  if (!cue.attack && !counter && !block) return null
  return (
    <svg aria-hidden="true" className="bfx-trails" fill="none" strokeLinecap="round">
      {cue.attack?.hits.map((h) => (
        <Trail
          key={h.attacker}
          id={h.attacker}
          start={h.impactMs - travel}
          travel={travel}
          color={colors[attackVisual(h)]}
          reverse={false}
          wide={cue.attackKind !== 'normal'}
          block={false}
        />
      ))}
      {counter || block
        ? cue.targets.map((id) => (
            <Trail
              key={id}
              id={id}
              start={50}
              color={enemyColor}
              wide={cue.kind !== 'enemyAttack'}
              reverse
              block={block}
            />
          ))
        : null}
    </svg>
  )
}
