// 魔王の胸飾りから仲間の札へ。座標は画布の CSS px、命中は再生時間のちょうど半分。
type Brush = CanvasRenderingContext2D
type Point = { x: number; y: number }
type Move = 'enemyAttack' | 'enemyStrong' | 'sweep'

const { cos, sin, PI } = Math
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const gold = '#ffcd63'
const pearl = '#fff8ca'
const violet = '#9762ff'

// 技ごとに違う予備動作のあと、同じ時刻に着弾。尾にも少し前の同じ軌道を使う。
export function maouMagicFrame(
  move: Move,
  progress: number,
  from: Point,
  targets: readonly Point[],
  width: number,
  height: number,
) {
  const first = targets[0]
  if (!first || progress <= 0 || progress >= 1 || width <= 0 || height <= 0) return null
  const scale = Math.min(1.4, width / 350, height / 230)
  const sphereY = Math.min(from.y + 32 * scale, height - 70 * scale)
  const age = clamp((progress - 0.5) * 2)
  const start = move === 'sweep' ? 0.24 : move === 'enemyStrong' ? 0.16 : 0.08
  const flight = clamp((progress - start) / (0.5 - start))
  const shots = (move === 'sweep' ? targets : [first]).map((target) => {
    const dx = target.x - from.x
    const dy = target.y - from.y
    function at(t: number) {
      if (t === 1) return target
      if (move === 'sweep') {
        // 天球の上側の星から、少しずつ外へ広がる流星雨。
        const x = width / 2 + (target.x - width / 2) * 0.68
        return {
          x: target.x + (x - target.x) * (1 - t),
          y: target.y - (target.y - sphereY + 42 * scale) * (1 - t * t),
        }
      }
      if (move === 'enemyStrong') return { x: from.x + dx * t * t, y: from.y + dy * t * t }
      const bend = (dx > 0 ? 1 : -1) * 66 * scale * 4 * t * (1 - t)
      return { x: from.x + dx * t + bend, y: from.y + dy * t * t }
    }
    const tail = Math.max(0, flight - 0.55)
    return { target, head: at(flight), tail: at(tail), mid: at((tail + flight) / 2) }
  })
  return { scale, age, flight, shots, sphereY }
}

function glow(c: Brush, x: number, y: number, radius: number, color: string) {
  const halo = c.createRadialGradient(x, y, 0, x, y, radius)
  halo.addColorStop(0, color)
  halo.addColorStop(0.42, `${color}69`)
  halo.addColorStop(1, `${color}00`)
  c.fillStyle = halo
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

function stroke(c: Brush, color: string, width: number) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

// 胸飾りと同じ、長短のある八芒星。小さな火花は四つの光だけを残す。
function star(c: Brush, x: number, y: number, r: number, turn: number, jewel = false) {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  c.beginPath()
  const count = jewel ? 16 : 8
  for (let i = 0; i < count; i++) {
    const angle = (2 * PI * i) / count
    const d = i % 2 ? r * 0.24 : jewel && i % 4 ? r * 0.61 : r
    c.lineTo(d * cos(angle), d * sin(angle))
  }
  c.closePath()
  c.fillStyle = pearl
  if (jewel) {
    stroke(c, '#733652', r * 0.15)
    const shine = c.createLinearGradient(0, -r, 0, r)
    shine.addColorStop(0, '#ffae36')
    shine.addColorStop(0.45, '#fffddb')
    shine.addColorStop(0.68, gold)
    shine.addColorStop(1, '#ec762b')
    c.fillStyle = shine
  }
  c.fill()
  if (jewel) {
    c.beginPath()
    c.arc(0, 0, r * 0.21, 0, 2 * PI)
    c.fillStyle = '#d13c42'
    c.fill()
    stroke(c, pearl, r * 0.07)
  }
  c.restore()
}

type Shot = NonNullable<ReturnType<typeof maouMagicFrame>>['shots'][number]

function meteor(c: Brush, { head, mid, tail }: Shot, size: number, t: number, rain: boolean) {
  c.beginPath()
  c.moveTo(tail.x, tail.y)
  // 二次曲線の中点を軌道に合わせ、加速する先端にぴたりと尾を結ぶ。
  c.quadraticCurveTo(
    2 * mid.x - (tail.x + head.x) / 2,
    2 * mid.y - (tail.y + head.y) / 2,
    head.x,
    head.y,
  )
  const ribbon = c.createLinearGradient(tail.x, tail.y, head.x, head.y)
  ribbon.addColorStop(0, '#aa86ff00')
  ribbon.addColorStop(0.52, rain ? '#a689ffbf' : '#ffad4eb0')
  ribbon.addColorStop(1, pearl)
  c.strokeStyle = ribbon
  c.lineWidth = size * 0.7
  c.stroke()
  stroke(c, '#fffad7bd', size * 0.11)
  glow(c, head.x, head.y, size * 1.9, rain ? violet : '#ffa020')
  star(c, head.x, head.y, size, t * PI, true)
  if (rain) {
    for (const side of [-1, 1]) {
      const spread = side * size * 2
      const y = mid.y + size * (1 + side)
      c.beginPath()
      c.moveTo(tail.x + spread, tail.y)
      c.lineTo(mid.x + spread, y)
      stroke(c, '#e9d6ffa6', size * 0.14)
      star(c, mid.x + spread, y, size * 0.54, t)
    }
  } else {
    star(c, mid.x, mid.y, size * 0.35, -t)
    star(c, tail.x, tail.y, size * 0.18, t)
  }
}

// 拳の残光。進む向きに座標を合わせ、先端に収束する金と紫の軌跡を重ねる。
function dragon(c: Brush, { head, target }: Shot, from: Point, scale: number, t: number) {
  c.save()
  c.translate(head.x, head.y)
  c.rotate(Math.atan2(from.x - target.x, target.y - from.y))
  c.scale(scale, scale)
  const power = t * t
  const length = 48 + 160 * power
  glow(c, 0, -16, 55 + 48 * power, '#7930fa')
  const flame = c.createLinearGradient(0, -length, 0, 0)
  flame.addColorStop(0, '#6520e800')
  flame.addColorStop(0.45, '#973ffaab')
  flame.addColorStop(0.82, '#ff8e32')
  flame.addColorStop(1, pearl)
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 14; i++) {
    const phase = i * 2.4 + t * 5
    const x = sin(phase) * (38 + power * 47)
    const y = -length * (0.77 + 0.23 * cos(i * 7))
    const bend = cos(phase) * 55
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(x, y * 0.2, bend, y * 0.66, x * 0.7, y)
    c.quadraticCurveTo(bend, y * 0.44, 0, 0)
    c.fillStyle = flame
    c.fill()
    c.strokeStyle = flame
    c.lineWidth = i % 3 ? 1.2 : 3
    c.stroke()
  }
  glow(c, 0, -6, 30, gold)
  c.restore()
}

// 一瞬だけ衝撃を留め、割れた光の輪と、重力で落ちていく火の粉を残す。
function shockwave(c: Brush, age: number) {
  const t = clamp((age - 0.055) / 0.945)
  const reach = 1 - (1 - t) ** 4
  glow(c, 0, -9, 128 * (1 - t), '#6f31ed')
  c.globalCompositeOperation = 'lighter'
  glow(c, 0, -4, 92 * (1 - reach), '#ff9429')
  for (let i = 0; i < 10; i++) {
    const r = (25 + 150 * reach) * (i < 5 ? 1 : 0.76)
    const a = PI + ((i % 5) * PI) / 5
    c.beginPath()
    c.ellipse(0, 0, r, r * (i < 5 ? 0.5 : 0.9), 0, a, a + 0.62 - t * 0.32)
    stroke(c, i < 5 ? '#fa77149c' : '#984dffbf', 12 * (1 - reach) + 2)
    stroke(c, pearl, 2 * (1 - t))
  }
  for (let i = 0; i < 46; i++) {
    const a = (PI * (i + 0.5)) / 46
    const speed = 92 + 48 * sin(47 * i)
    const d = (0.2 + 1.8 * t) * speed
    const x = d * cos(a)
    const y = -d * sin(a) + 180 * t * t
    const tail = 0.6 * speed * (1 - reach) + 4
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x - tail * cos(a), y + tail * (sin(a) - 2 * t))
    stroke(c, i % 3 ? gold : '#dfabff', (i % 5 ? 1.6 : 5) * (1 - t))
    if (i % 4 === 0) glow(c, x, y, 11, i % 3 ? '#ff8420' : violet)
  }
}

// 天球の環を左右に割り、星座の線ごと傾ける。
function globe(c: Brush, width: number, y: number, scale: number, p: number) {
  const split = clamp((p - 0.2) / 0.25)
  if (split === 1) return
  for (const side of [-1, 1]) {
    c.save()
    c.globalAlpha *= 1 - split ** 2
    c.translate(width / 2 + side * split * 33 * scale, y + side * 12 * split * scale)
    c.scale(side * scale, scale)
    c.rotate(0.32 * split + 0.08 * sin(p * 22))
    for (const angle of [-0.32, 0, 0.32]) {
      c.beginPath()
      c.ellipse(0, 0, 149, angle ? 32 : 70, angle, -PI / 2, PI / 2)
      stroke(c, angle ? '#e4d5ffe0' : gold, angle ? 1.2 : 2)
    }
    c.beginPath()
    c.moveTo(0, -65)
    c.lineTo(14, -30)
    c.lineTo(0, -15)
    c.lineTo(17, 6)
    c.lineTo(0, 47)
    c.lineTo(0, 69)
    if (split > 0) {
      stroke(c, '#8351ff9a', 7 * split + 1)
      stroke(c, pearl, 1.8)
    }
    const stars = [
      [0, -42],
      [38, -24],
      [68, -47],
      [115, -30],
      [131, 11],
      [88, 27],
      [58, 16],
      [19, 52],
    ] as const
    c.beginPath()
    for (const [x, dy] of stars) c.lineTo(x, dy)
    stroke(c, '#fff0bdc9', 1.5)
    for (const [x, dy] of stars) {
      glow(c, x, dy, 13, violet)
      star(c, x, dy, 7 + 1.6 * sin(x + p * 22), p)
    }
    c.restore()
  }
}

// 着弾点は札の上端。衝撃も星くずも上半分へ放つ。
function impact(c: Brush, target: Point, move: Move, scale: number, age: number) {
  const size = scale * (move === 'sweep' ? 0.72 : 1)
  const reach = 1 - (1 - age) ** 3
  c.save()
  c.translate(target.x, target.y)
  c.scale(size, size)
  c.globalAlpha *= 1 - age
  if (move === 'enemyStrong') {
    shockwave(c, age)
    c.restore()
    return
  }
  glow(c, 0, 0, 56 * (1 - age), gold)
  const radius = 14 + reach * 79
  c.beginPath()
  c.ellipse(0, 0, radius, radius * 0.39, 0, PI, 2 * PI)
  stroke(c, '#ffa64899', 9 * (1 - age))
  stroke(c, pearl, 2 * (1 - age))
  for (let i = 0; i < 13; i++) {
    const angle = (PI * (i + 1)) / 14
    const d = (22 + reach * 77) * (0.76 + 0.25 * sin(i * 17))
    const x = cos(angle) * d
    const y = -sin(angle) * d + 27 * age ** 2
    star(c, x, y, (i % 3 ? 4 : 8) * (1 - age), age * 2 + i)
  }
  c.restore()
}

export function paintMaouMagic(
  ctx: Brush,
  move: Move,
  progress: number,
  from: Point,
  targets: readonly Point[],
  width: number,
  height: number,
): void {
  const frame = maouMagicFrame(move, progress, from, targets, width, height)
  if (!frame) return
  const { shots, scale, age, flight } = frame
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.globalAlpha *= clamp(progress * 12)
  if (move === 'sweep') globe(ctx, width, frame.sphereY, scale, progress)
  for (const shot of shots) {
    if (age < 0.24 && (move !== 'sweep' || flight > 0)) {
      ctx.save()
      ctx.globalAlpha *= (1 - age / 0.24) * (move === 'sweep' ? clamp(flight * 4) : 1)
      if (move === 'enemyStrong') dragon(ctx, shot, from, scale, flight)
      else meteor(ctx, shot, scale * (move === 'sweep' ? 14 : 25), flight, move === 'sweep')
      ctx.restore()
    }
    if (progress >= 0.5) impact(ctx, shot.target, move, scale, age)
  }
  ctx.restore()
}
