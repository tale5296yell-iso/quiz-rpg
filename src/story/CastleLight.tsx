import { useEffect, useRef } from 'react'
import { route } from './castleRoute.ts'

// 16枚をたどる光。通った後の道だけを残し、最後の点から塔へ光を移す。
export function CastleLight({
  moving,
  paused,
}: {
  readonly moving: boolean
  readonly paused: boolean
}) {
  const progress = useRef(0)
  const path = useRef<SVGPathElement>(null)
  const spark = useRef<SVGCircleElement>(null)
  const star = useRef<SVGPathElement>(null)
  useEffect(() => {
    const line = path.current,
      point = spark.current,
      goal = star.current
    if (!line || !point || !goal) return
    if (!moving || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      progress.current = 0
      // 光の途中で次を読んでも、ふたには城まで続く道が残る。
      line.style.strokeDashoffset = '0'
      point.style.opacity = '0'
      goal.style.opacity = '1'
      return
    }
    if (paused) return
    const total = line.getTotalLength()
    const probe = line.cloneNode(false) as SVGPathElement
    const parts = route.split(' C')
    const stops = [0]
    for (let i = 6; i <= parts.length; i++) {
      probe.setAttribute('d', parts.slice(0, i).join(' C'))
      stops.push(probe.getTotalLength())
    }
    line.style.strokeDasharray = String(total)
    let start = performance.now() - progress.current
    let frame = 0
    function draw(now: number) {
      if (!line || !point || !goal) return
      const elapsed = now - start
      progress.current = elapsed
      const u = Math.max(0, Math.min(1, (elapsed - 520) / 6150)) * (stops.length - 1)
      const n = Math.min(Math.floor(u), stops.length - 2),
        f = u - n
      const from = stops[n] ?? 0,
        to = stops[n + 1] ?? total
      const d = from + (to - from) * (f - 0.045 * Math.sin(2 * Math.PI * f))
      const loc = line.getPointAtLength(d)
      const bloom = Math.max(0, Math.min(1, (elapsed - 6670) / 460))
      line.style.strokeDashoffset = String(total - d)
      point.setAttribute('cx', String(loc.x))
      point.setAttribute('cy', String(loc.y - 53 * bloom * bloom * (3 - 2 * bloom)))
      point.style.opacity = String(
        Math.max(0, Math.min(1, (elapsed - 100) / 420, (8120 - elapsed) / 960)),
      )
      goal.style.opacity = String(0.25 + 0.75 * bloom)
      if (elapsed < 8120) frame = requestAnimationFrame(draw)
    }
    const onChange = () => {
      cancelAnimationFrame(frame)
      if (!document.hidden) {
        start = performance.now() - progress.current
        draw(performance.now())
      }
    }
    document.addEventListener('visibilitychange', onChange)
    onChange()
    return () => {
      document.removeEventListener('visibilitychange', onChange)
      cancelAnimationFrame(frame)
    }
  }, [moving, paused])
  return (
    <svg className="castle-light" viewBox="0 0 344 688" aria-hidden="true">
      <defs>
        <radialGradient id="travelling-light">
          <stop stopColor="white" offset="0%" />
          <stop stopColor="#fff5be" offset="9%" />
          <stop stopColor="#ffca53" stopOpacity=".65" offset="24%" />
          <stop stopColor="#ffab28" stopOpacity="0" offset="100%" />
        </radialGradient>
      </defs>
      <path
        ref={path}
        d={route}
        fill="none"
        stroke="#fff4b6"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle ref={spark} fill="url(#travelling-light)" r="28" opacity="0" />
      <path
        ref={star}
        d="M281 4L284 15L294 18L284 21L281 32L278 21L268 18L278 15Z"
        fill="#fff8cc"
      />
    </svg>
  )
}
