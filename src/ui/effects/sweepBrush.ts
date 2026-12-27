// 全体技は画面内の CSS px、t=0.5 がダメージの出る瞬間。at は立ち絵の中の位置。
type Point = { x: number; y: number }
type Brush = CanvasRenderingContext2D
export type SweepFrame = {
  c: Brush
  t: number
  from: Point
  targets: readonly Point[]
  width: number
  height: number
  s: number
  at: (x: number, y: number) => Point
}
export type SweepPainter = (frame: SweepFrame) => void
export const clamp = (v: number) => Math.max(0, Math.min(1, v))
export const ease = (v: number) => 1 - (1 - clamp(v)) ** 3
export function noise(i: number) {
  const v = Math.sin(i * 78.233 + 1.45) * 43758.5453
  return v - Math.floor(v)
}
export function glow(c: Brush, x: number, y: number, r: number, color: string, alpha = 1) {
  if (r <= 0 || alpha <= 0) return
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, `${color.slice(0, 7)}00`)
  c.save()
  c.globalAlpha *= clamp(alpha)
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
  c.restore()
}
export function spark(c: Brush, x: number, y: number, r: number, color: string, angle = 0) {
  if (r <= 0) return
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.beginPath()
  c.moveTo(0, -r)
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(r * 0.09, -r * 0.09, r * (i % 2 ? 1 : 0.72), 0)
    c.rotate(Math.PI / 2)
  }
  c.fillStyle = color
  c.fill()
  c.restore()
}
export function stroke(c: Brush, color: string | CanvasGradient, width: number) {
  if (width <= 0) return
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
