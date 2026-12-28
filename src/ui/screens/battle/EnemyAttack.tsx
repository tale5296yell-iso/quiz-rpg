// 敵の通常攻撃、ためた一撃、ぬしの全体技、魔王の三つの技。表示だけを担当し、当たり判定や進行には関与しない。

import { type CSSProperties, useLayoutEffect, useRef } from 'react'
import {
  ENEMY_FX_MS,
  enemyVisual,
  FOX_TAILS,
  hasSweep,
  specialHitMs,
} from '../../effects/enemyVisual.ts'
import { paintMaouMagic } from '../../effects/maouMagic.ts'
import { memberAnchor } from '../../effects/memberAnchor.ts'
import { CUE_MS } from '../../effects/playback.ts'

// 敵と仲間の絵は入場時に先読み。取得中にも進行や数値の表示は止めない。
let enemy: typeof import('../../effects/enemyPaint.ts') | undefined
export function prepareBattlePaint() {
  void import('../../effects/enemyPaint.ts').then(
    (module) => {
      enemy = module
    },
    () => undefined,
  )
  void import('../../effects/ally/paint.ts').catch(() => undefined)
}

// 初期画面のコードから専用技を分離。戦闘に入った時点で読み、描画時計は取得完了を待たない。
let sweeps: typeof import('../../effects/bossSweeps.ts') | undefined
let loading: Promise<void> | undefined

export function prepareSweeps() {
  if (loading) return loading
  loading = import('../../effects/bossSweeps.ts')
    .then((module) => {
      sweeps = module
    })
    .catch(() => {
      // 回線が戻ったら次の技で再試行する。通常の被弾とダメージ表示は続ける。
      loading = undefined
    })
  return loading
}

type Props = {
  baseId: string
  timeScale: number
} & (
  | {
      warning: 'sweepWarning' | 'enemyCharge'
      target?: never
      sweepTargets?: never
      strong?: never
    }
  | { warning?: never; target: string; sweepTargets?: readonly string[]; strong: boolean }
)

export function EnemyAttack({ baseId, target, strong, timeScale, sweepTargets, warning }: Props) {
  const node = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = node.current
    const scene = canvas?.closest('.scene')
    const portrait = scene?.querySelector('.monster-art-pic')
    // 立ち絵が届かず絵文字で遊ぶときも、予告は中央に出す。
    const art = portrait ?? (warning ? scene?.querySelector('.mon-stage .monster-emoji') : null)
    const faces = scene?.closest('.battle')?.querySelectorAll<HTMLElement>('.face-col')
    const cards = Array.from(faces ?? []).filter((el) =>
      warning
        ? !el.classList.contains('face-out')
        : sweepTargets
          ? sweepTargets.includes(el.dataset.member ?? '')
          : el.dataset.member === target,
    )
    const face = cards[0]
    if (!canvas || !scene || !art || !face) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches && !warning) return
    const c = canvas.getContext('2d')
    if (!c) return
    const visual = enemyVisual(baseId)
    const move = sweepTargets ? 'sweep' : strong ? 'enemyStrong' : 'enemyAttack'
    if (!enemy && !warning && !sweepTargets) prepareBattlePaint()
    const pending = sweepTargets || warning ? prepareSweeps() : undefined
    const hit = specialHitMs(baseId, move)
    const duration = warning ? CUE_MS[warning] : hit ? hit * 2 : ENEMY_FX_MS
    canvas.dataset.ready = warning ?? (hit ? move : visual.style)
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
      if (hit || warning) {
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
          const rect = memberAnchor(el).getBoundingClientRect()
          return { x: rect.left + rect.width / 2 - room.left, y: height - 2 }
        })
        return (time: number) => {
          if (width <= 0 || height < 4) return
          c.save()
          const t = time / duration
          const at = (x: number, y: number) => ({
            x: pic.left + pic.width * x - room.left,
            y: pic.top + pic.height * y - room.top,
          })
          if (warning) {
            if (sweeps) {
              const origin = sweeps.warningOrigin(baseId, warning, !!portrait)
              sweeps.paintEnemyWarning(
                { c, t, from: at(origin.x, origin.y), width, height, targets },
                warning,
              )
            }
          } else if (baseId === 'maou') paintMaouMagic(c, move, t, from, targets, width, height)
          else if (hasSweep(baseId) && t > 0 && t < 1 && targets.length) {
            sweeps?.bossSweeps[baseId]({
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
      const aim = memberAnchor(face).getBoundingClientRect()
      const x = aim.left + aim.width / 2 - room.left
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
          const rect = memberAnchor(el).getBoundingClientRect()
          return (rect.left + rect.width / 2 - room.left - x) / scale
        })
        return (time: number) => enemy?.paintFoxFire(c, tails, targets, time)
      }
      const origin = point(visual)
      return (time: number) => enemy?.paintEnemyAttack(c, visual.style, origin, time)
    }
    let paint = measure()
    let active = true
    const still = () => {
      if (active && warning && reduced.matches) {
        c.clearRect(0, 0, canvas.width, canvas.height)
        paint(duration * 0.6)
      }
    }
    const observer = new ResizeObserver(() => {
      paint = measure()
      still()
    })
    observer.observe(scene)
    for (const el of cards) observer.observe(el)
    observer.observe(art)
    let previous = -Infinity
    const draw = () => {
      const elapsed = (performance.now() - start) / timeScale
      // 予告の試作は毎秒30コマ。高速でも時計を基準にし、遅れたコマは追いかけない。
      if (warning && !reduced.matches && elapsed < duration && elapsed - previous < 31) {
        frame = requestAnimationFrame(draw)
        return
      }
      previous = elapsed
      c.save()
      c.resetTransform()
      c.clearRect(0, 0, canvas.width, canvas.height)
      c.restore()
      if (warning && reduced.matches) {
        still()
        return
      }
      if (elapsed >= duration || reduced.matches) {
        observer.disconnect()
        return
      }
      paint(elapsed)
      frame = requestAnimationFrame(draw)
    }
    draw()
    if (warning && pending && !sweeps) void pending.then(still)
    return () => {
      active = false
      observer.disconnect()
      delete canvas.dataset.ready
      cancelAnimationFrame(frame)
    }
  }, [baseId, target, strong, timeScale, sweepTargets, warning])
  return (
    <div
      aria-hidden="true"
      className={warning ? 'bfx-warning' : undefined}
      style={
        warning
          ? ({ '--warning-ms': `${CUE_MS[warning] * timeScale}ms` } as CSSProperties)
          : undefined
      }
    >
      <canvas ref={node} className={warning ? undefined : 'bfx-enemy'} />
    </div>
  )
}
