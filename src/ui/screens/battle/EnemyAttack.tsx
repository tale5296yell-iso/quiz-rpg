// 敵の通常攻撃、ためた一撃、ぬしの全体技、魔王の三つの技。表示だけを担当し、当たり判定や進行には関与しない。
import { useLayoutEffect, useRef } from 'react'
import { ENEMY_FX_MS, paintEnemyAttack, paintFoxFire } from '../../effects/enemyPaint.ts'
import { enemyVisual, FOX_TAILS, hasSweep, specialHitMs } from '../../effects/enemyVisual.ts'
import { paintMaouMagic } from '../../effects/maouMagic.ts'

// 初期画面のコードから専用技を分離。戦闘に入った時点で読み、描画時計は取得完了を待たない。
let sweeps: typeof import('../../effects/bossSweeps.ts').bossSweeps | undefined
let loading: Promise<void> | undefined

export function prepareSweeps(baseId: string) {
  if (!hasSweep(baseId) || sweeps || loading) return
  loading = import('../../effects/bossSweeps.ts')
    .then((module) => {
      sweeps = module.bossSweeps
    })
    .catch(() => {
      // 回線が戻ったら次の技で再試行する。通常の被弾とダメージ表示は続ける。
      loading = undefined
    })
}

type Props = {
  baseId: string
  target: string
  sweepTargets?: readonly string[]
  strong: boolean
  timeScale: number
}

export function EnemyAttack({ baseId, target, strong, timeScale, sweepTargets }: Props) {
  const node = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = node.current
    const scene = canvas?.closest('.scene')
    const art = scene?.querySelector('.monster-art-pic')
    const faces = scene?.closest('.battle')?.querySelectorAll<HTMLElement>('.face-col')
    const cards = Array.from(faces ?? []).filter((el) =>
      sweepTargets ? sweepTargets.includes(el.dataset.member ?? '') : el.dataset.member === target,
    )
    const face = cards[0]
    if (!canvas || !scene || !art || !face) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches) return
    const c = canvas.getContext('2d')
    if (!c) return
    const visual = enemyVisual(baseId)
    const move = sweepTargets ? 'sweep' : strong ? 'enemyStrong' : 'enemyAttack'
    if (sweepTargets) prepareSweeps(baseId)
    const hit = specialHitMs(baseId, move)
    const duration = hit ? hit * 2 : ENEMY_FX_MS
    canvas.dataset.ready = hit ? move : visual.style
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
      if (hit) {
        c.setTransform(pixel, 0, 0, pixel, 0, 0)
        const from =
          baseId !== 'maou'
            ? {
                x: pic.left + pic.width * visual.x - room.left,
                y: pic.top + pic.height * visual.y - room.top,
              }
            : {
                // ため攻撃は画面右の握った拳、星の技は胸の宝石から。
                x: pic.left + pic.width * (move === 'enemyStrong' ? 0.86 : 0.598) - room.left,
                y: pic.top + pic.height * 0.405 - room.top,
              }
        const targets = cards.map((el) => {
          const rect = el.getBoundingClientRect()
          return { x: rect.left + rect.width / 2 - room.left, y: height - 2 }
        })
        return (time: number) => {
          if (width <= 0 || height < 4) return
          c.save()
          const t = time / duration
          if (baseId === 'maou') paintMaouMagic(c, move, t, from, targets, width, height)
          else if (hasSweep(baseId) && t > 0 && t < 1 && targets.length) {
            const at = (x: number, y: number) => ({
              x: pic.left + pic.width * x - room.left,
              y: pic.top + pic.height * y - room.top,
            })
            sweeps?.[baseId]({
              c,
              t,
              from,
              targets,
              width,
              height,
              s: Math.min(1.5, width / 350, height / 226),
              at,
            })
          }
          c.restore()
        }
      }
      const x = card.left + card.width / 2 - room.left
      const scale =
        Math.max(0.45, Math.min(1.18, width / 360, (height - 60) / 175)) * (strong ? 1.12 : 1)
      c.setTransform(pixel * scale, 0, 0, pixel * scale, x * pixel, height * pixel)
      const point = ({ x: fx, y: fy }: { x: number; y: number }) => ({
        x: (pic.left + fx * pic.width - room.left - x) / scale,
        y: Math.min(-12, (pic.top + fy * pic.height - room.top - height) / scale),
      })
      if (baseId === 'gouen' && strong) {
        const tails = FOX_TAILS.map(point)
        const targets = cards.map((el) => {
          const rect = el.getBoundingClientRect()
          return (rect.left + rect.width / 2 - room.left - x) / scale
        })
        return (time: number) => paintFoxFire(c, tails, targets, time)
      }
      const origin = point(visual)
      return (time: number) => paintEnemyAttack(c, visual.style, origin, time)
    }
    let paint = measure()
    const observer = new ResizeObserver(() => {
      paint = measure()
    })
    observer.observe(scene)
    for (const el of cards) observer.observe(el)
    observer.observe(art)
    const draw = () => {
      c.save()
      c.resetTransform()
      c.clearRect(0, 0, canvas.width, canvas.height)
      c.restore()
      const elapsed = (performance.now() - start) / timeScale
      if (elapsed >= duration || reduced.matches) {
        observer.disconnect()
        return
      }
      paint(elapsed)
      frame = requestAnimationFrame(draw)
    }
    draw()
    return () => {
      observer.disconnect()
      delete canvas.dataset.ready
      cancelAnimationFrame(frame)
    }
  }, [baseId, target, strong, timeScale, sweepTargets])
  return (
    <div aria-hidden="true">
      <canvas ref={node} className="bfx-enemy" />
    </div>
  )
}
