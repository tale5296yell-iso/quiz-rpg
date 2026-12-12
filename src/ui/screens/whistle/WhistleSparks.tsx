// 笛の演出の光の粒（M20 の D9。試作の canvas をそのまま移した）。画面だけの飾りなので Math.random を使う。
// emit：流し続ける粒（予兆の光）。burst：1回だけはじける粒（キーが変わるたびに出す）。
// 動きを減らす設定では何も描かない。

import { useEffect, useRef } from 'react'

export type SparkColor = 'white' | 'rainbow' | 'gold' | 'red'

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  r: number
  color: SparkColor
  hue: number
  star: boolean
}

export type SparkEmit = {
  readonly color: SparkColor
  readonly speed: number
  readonly rate: number
}
export type SparkBurst = {
  readonly key: string
  readonly color: SparkColor
  readonly speed: number
  readonly count: number
  /** 舞台の中の位置（0〜1） */
  readonly y: number
}

function colorOf(p: Particle, now: number): string {
  if (p.color === 'rainbow') return `hsl(${(now / 6 + p.hue * 47) % 360} 100% 70%)`
  if (p.color === 'gold') return 'hsl(45 100% 62%)'
  if (p.color === 'red') return 'hsl(10 100% 60%)'
  return 'hsl(55 100% 94%)'
}

/** 粒を足す（x・y は舞台の中の px） */
function spawnInto(
  list: Particle[],
  color: SparkColor,
  x: number,
  y: number,
  speed: number,
  n: number,
  big: boolean,
): void {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2
    const v = (Math.random() * 0.8 + 0.2) * speed
    list.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - (big ? 0 : 0.2),
      life: 0,
      max: 50 + Math.random() * 60,
      r: (big ? 3 : 1.6) + Math.random() * 2.4,
      color,
      hue: Math.random() * 9,
      star: big && Math.random() < 0.5,
    })
  }
}

export function WhistleSparks({
  emit,
  burst,
  disabled,
}: {
  readonly emit: SparkEmit | null
  readonly burst: SparkBurst | null
  readonly disabled: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const parts = useRef<Particle[]>([])
  const emitRef = useRef<SparkEmit | null>(emit)
  const size = useRef({ w: 0, h: 0 })
  emitRef.current = emit
  const burstRef = useRef<SparkBurst | null>(burst)
  burstRef.current = burst
  const burstKey = burst?.key ?? null

  // 1回のはじけ（キーが変わったときだけ）
  useEffect(() => {
    const b = burstRef.current
    if (disabled || burstKey === null || b === null) return
    const { w, h } = size.current
    spawnInto(parts.current, b.color, w * 0.5, h * b.y, b.speed, b.count, true)
  }, [burstKey, disabled])

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas === null || disabled) return
    const ctx = canvas.getContext('2d')
    if (ctx === null) return
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      size.current = { w: rect.width, h: rect.height }
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    let raf = 0
    const loop = () => {
      const { w, h } = size.current
      ctx.clearRect(0, 0, w, h)
      const e = emitRef.current
      if (e !== null) spawnInto(parts.current, e.color, w * 0.52, h * 0.5, e.speed, e.rate, false)
      const now = performance.now()
      ctx.globalCompositeOperation = 'lighter'
      parts.current = parts.current.filter((p) => {
        p.life++
        p.x += p.vx
        p.y += p.vy
        p.vx *= 1.012
        p.vy *= 1.012
        const k = 1 - p.life / p.max
        if (k <= 0) return false
        ctx.fillStyle = colorOf(p, now)
        ctx.globalAlpha = k
        if (p.star) {
          const s = p.r * 3 * k + 2
          ctx.fillRect(p.x - s, p.y - 0.8, s * 2, 1.6)
          ctx.fillRect(p.x - 0.8, p.y - s, 1.6, s * 2)
        } else {
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r * (0.6 + k * 0.6), 0, Math.PI * 2)
          ctx.fill()
        }
        return true
      })
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [disabled])

  if (disabled) return null
  return (
    <span className="wh-sparks" aria-hidden="true">
      <canvas ref={canvasRef} />
    </span>
  )
}
