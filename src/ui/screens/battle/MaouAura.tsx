import { useLayoutEffect, useRef } from 'react'
import { maouPainter } from '../../effects/maouPaint.ts'

export function MaouAura() {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current
    const brush = canvas?.getContext('2d')
    if (!canvas || !brush) return
    const paint = maouPainter(brush)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const start = performance.now()
    let last = -Infinity
    let frame = 0
    const tick = (now: number) => {
      if (now - last >= 1000 / 30 - 1) {
        paint((now - start) / 1000)
        last = now
      }
      frame = requestAnimationFrame(tick)
    }
    const refresh = () => {
      cancelAnimationFrame(frame)
      if (document.hidden) return
      if (reduced.matches) paint(0, true)
      else tick(performance.now())
    }
    refresh()
    reduced.addEventListener('change', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      cancelAnimationFrame(frame)
      reduced.removeEventListener('change', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return (
    <div aria-hidden="true">
      <canvas className="maou-aura" width={640} height={640} ref={ref} />
    </div>
  )
}
