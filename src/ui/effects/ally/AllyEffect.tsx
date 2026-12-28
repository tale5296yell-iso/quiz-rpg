import { useLayoutEffect, useRef } from 'react'
import { memberAnchor } from '../memberAnchor.ts'
import type { EffectOptions } from './brush.ts'

type Props = EffectOptions & {
  durationMs: number
  startedAt?: number
  onComplete?: () => void
}

// 初回ロードに原画を含めない。進行・報酬は描画の成否に依存しない。
export function AllyEffect({
  name,
  startedAt,
  durationMs,
  spellBoost,
  genre,
  surprise,
  casterIndex,
  partySize,
  recipientIndices,
  onComplete,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const complete = useRef(onComplete)
  useLayoutEffect(() => {
    complete.current = onComplete
  }, [onComplete])
  useLayoutEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const g = canvas.getContext('2d')
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const reward = startedAt === undefined
    const start = startedAt ?? performance.now()
    let disposed = false,
      frame = 0,
      timer = 0
    const end = () => {
      if (disposed) return
      disposed = true
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      canvas.style.opacity = '0'
      complete.current?.()
    }
    if (!g || media.matches || durationMs <= 0) {
      end()
      return
    }
    const options: EffectOptions = {
      spellBoost,
      name,
      genre,
      surprise,
      casterIndex,
      partySize,
      recipientIndices,
    }
    const resize = () => {
      const dpr = Math.min(
        2,
        window.devicePixelRatio || 1,
        920 / Math.max(1, canvas.clientWidth, canvas.clientHeight),
      )
      canvas.width = Math.round(canvas.clientWidth * dpr)
      canvas.height = Math.round(canvas.clientHeight * dpr)
      const battle = canvas.closest('.battle')
      if (!battle || reward) return
      const room = canvas.getBoundingClientRect()
      const scale = Math.min(room.width / 592, room.height / 474)
      if (!scale) return
      const center = (el: Element) => {
        const rect = memberAnchor(el).getBoundingClientRect()
        return 296 + (rect.left + rect.width / 2 - room.left - room.width / 2) / scale
      }
      const xs = Array.from(battle.querySelectorAll('.face-col'), center)
      const skill = battle.querySelector('.pband-skill')
      if (skill) xs[3] = center(skill)
      options.cardX = xs
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    const reduce = () => {
      if (media.matches) end()
    }
    media.addEventListener('change', reduce)
    canvas.style.opacity = '0'
    timer = window.setTimeout(end, Math.max(0, start + durationMs - performance.now()))
    import('./paint.ts')
      .then(({ paintAlly }) => {
        if (disposed) return
        let previous = -Infinity
        function draw() {
          if (disposed || !g || !canvas) return
          const now = performance.now()
          const t = (now - start) / durationMs
          if (t >= 1) {
            end()
            return
          }
          if (now - previous >= 1000 / 32) {
            previous = now
            try {
              paintAlly(g, options, t, reward)
              canvas.style.opacity = String(
                Math.max(0, Math.min(1, t / 0.072, (1 - t) / (reward ? 0.16 : 0.13))),
              )
            } catch (error) {
              console.error('仲間の技の描画を中止しました', error)
              end()
              return
            }
          }
          frame = requestAnimationFrame(draw)
        }
        draw()
      })
      .catch(end)
    return () => {
      disposed = true
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      observer.disconnect()
      media.removeEventListener('change', reduce)
    }
  }, [
    name,
    spellBoost,
    startedAt,
    durationMs,
    genre,
    surprise,
    casterIndex,
    partySize,
    recipientIndices,
  ])
  return (
    <canvas
      ref={ref}
      data-ally-effect={name}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 3,
      }}
    />
  )
}
