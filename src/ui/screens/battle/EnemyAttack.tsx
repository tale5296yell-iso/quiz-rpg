// 敵の通常攻撃とためた一撃。表示だけを担当し、当たり判定や進行には関与しない。
import { useLayoutEffect, useRef } from 'react'
import { ENEMY_FX_MS, paintEnemyAttack } from '../../effects/enemyPaint.ts'
import { enemyVisual } from '../../effects/enemyVisual.ts'

type Props = { baseId: string; target: string; strong: boolean; timeScale: number }

export function EnemyAttack({ baseId, target, strong, timeScale }: Props) {
  const node = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = node.current
    const scene = canvas?.closest('.scene')
    const art = scene?.querySelector('.monster-art-pic')
    const faces = scene?.closest('.battle')?.querySelectorAll<HTMLElement>('.face-col')
    const face = faces && Array.from(faces).find((el) => el.dataset.member === target)
    if (!canvas || !scene || !art || !face) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches) return
    const c = canvas.getContext('2d')
    if (!c) return
    const visual = enemyVisual(baseId)
    canvas.dataset.ready = visual.style
    const start = performance.now()
    let frame = 0
    // 絵の上の起点と、実際に攻撃を受ける仲間の札の上端を結ぶ。
    // 立ち絵には一切加工を加えない。画布は名札・ダメージ数字・仲間の帯の奥。
    const measure = () => {
      const room = scene.getBoundingClientRect()
      const pic = art.getBoundingClientRect()
      const card = face.getBoundingClientRect()
      const pixel = Math.min(2, window.devicePixelRatio || 1)
      const height = Math.max(0, Math.min(room.height, card.top - room.top))
      const width = room.width
      if (canvas.width !== Math.round(width * pixel)) canvas.width = Math.round(width * pixel)
      if (canvas.height !== Math.round(height * pixel)) canvas.height = Math.round(height * pixel)
      canvas.style.height = `${height}px`
      const x = card.left + card.width / 2 - room.left
      const scale =
        Math.max(0.45, Math.min(1.18, width / 360, (height - 60) / 175)) * (strong ? 1.12 : 1)
      c.setTransform(pixel * scale, 0, 0, pixel * scale, x * pixel, height * pixel)
      return {
        x: (pic.left + visual.x * pic.width - room.left - x) / scale,
        y: Math.min(-12, (pic.top + visual.y * pic.height - room.top - height) / scale),
      }
    }
    let origin = measure()
    const observer = new ResizeObserver(() => {
      origin = measure()
    })
    observer.observe(scene)
    observer.observe(face)
    observer.observe(art)
    const draw = () => {
      c.save()
      c.resetTransform()
      c.clearRect(0, 0, canvas.width, canvas.height)
      c.restore()
      const elapsed = (performance.now() - start) / timeScale
      if (elapsed >= ENEMY_FX_MS || reduced.matches) {
        observer.disconnect()
        return
      }
      paintEnemyAttack(c, visual.style, origin, elapsed)
      frame = requestAnimationFrame(draw)
    }
    draw()
    return () => {
      observer.disconnect()
      delete canvas.dataset.ready
      cancelAnimationFrame(frame)
    }
  }, [baseId, target, strong, timeScale])
  return (
    <div aria-hidden="true">
      <canvas ref={node} className="bfx-enemy" />
    </div>
  )
}
