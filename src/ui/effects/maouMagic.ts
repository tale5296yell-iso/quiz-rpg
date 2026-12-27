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

// 握り拳に火の粉を吸い込み、踏み込んだ瞬間だけ、進行方向に沿って空気を裂く。
function dragon(
  c: Brush,
  { head, target }: Shot,
  from: Point,
  scale: number,
  t: number,
  progress: number,
) {
  const charge = clamp(progress / 0.26)
  const travel = t * t
  const d = Math.hypot(head.x - from.x, head.y - from.y) / scale
  c.save()
  c.translate(head.x, head.y)
  c.rotate(Math.atan2(from.x - target.x, target.y - from.y))
  c.scale(scale, scale)
  // ためている間は手元が透けるよう、芯の光を抑える。
  glow(c, 0, -6, 56 + charge * 36, '#401070')
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4 + progress * 4
    const f = (charge + i * 0.618) % 1
    const r = 16 + 86 * (1 - f) ** 2
    c.save()
    c.globalAlpha *= sin(PI * f) * (1 - t)
    c.rotate(a)
    c.beginPath()
    c.moveTo(r, 0)
    c.quadraticCurveTo(r + 4, -4, r + 14, -5)
    stroke(c, i % 3 ? gold : violet, 1 + (i % 3))
    c.restore()
  }
  const width = 16 + charge * 11 + travel * 21
  const length = d + width * 1.7
  const fire = c.createLinearGradient(0, -length, 0, 5)
  fire.addColorStop(0, '#57239500')
  fire.addColorStop(0.45, '#7d3cf87a')
  fire.addColorStop(0.82, '#f97124c9')
  fire.addColorStop(1, pearl)
  c.save()
  c.globalAlpha *= 0.24 + 0.18 * t
  c.fillStyle = fire
  for (let i = 0; i < 24; i++) {
    const phase = i * 2.4 + progress * (i % 2 ? 11 : 17)
    const x = cos(phase) * width
    const y = -length * (0.76 + 0.23 * sin(i * 44))
    c.beginPath()
    c.moveTo(x * 0.15, 5)
    c.bezierCurveTo(x * 1.35, 0, x * 1.14, y * 0.45, x * 0.3, y)
    c.quadraticCurveTo(x * 0.32, y * 0.45, x * 0.15, 5)
    c.fill()
  }
  c.restore()
  // 拳の先端で押された空気が両側へ流れる。
  for (const side of [-1, 1]) {
    c.beginPath()
    c.moveTo(0, 11)
    c.bezierCurveTo(
      side * width * 1.2,
      8,
      side * width * 1.35,
      -20,
      side * width * 1.6,
      -length * 0.62,
    )
    stroke(c, '#ffa03d55', 7)
    stroke(c, '#fffbd9db', 1.8)
  }
  glow(c, 0, -4, width * 1.38, '#ff7816')
  glow(c, 0, -8, width * 0.75, pearl)
  c.restore()
}

// 着弾時に一度だけ白い芯がつぶれ、左右へ金色の衝撃が走る。欠片と火の粉は別の速度で落ちる。
function shockwave(c: Brush, age: number) {
  const t = clamp((age - 0.065) / 0.935)
  const burst = 1 - (1 - t) ** 5
  const radius = 18 + burst * 180
  glow(c, 0, -12, 155 * (1 - t), '#421261')
  for (let i = 0; i < 21; i++) {
    const a = 0.15 + ((i * 2.39) % 2.81),
      speed = 95 + sin(i * 31) * 63
    const x = cos(a) * speed * t * 1.7,
      y = -sin(a) * speed * t * 3 + 320 * t * t
    c.save()
    c.translate(x, y)
    c.rotate(a + t * 9)
    const size = (4 + (i % 6)) * (1 - t)
    c.beginPath()
    c.moveTo(-size, 0)
    c.lineTo(size * 0.33, -size * 0.65)
    c.lineTo(size, size)
    c.closePath()
    c.fillStyle = '#311839'
    c.fill()
    stroke(c, '#fd963d', 0.9)
    c.restore()
  }
  c.globalCompositeOperation = 'lighter'
  glow(c, 0, -10, 126 * (1 - burst), '#ffb233')
  c.save()
  c.scale(1, 0.18)
  glow(c, 0, -9, 225 * (1 - t) ** 3, '#ffbc65')
  c.restore()
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    for (let i = 0; i < 3; i++) {
      const r = radius * (1 - 0.14 * i)
      c.beginPath()
      c.moveTo(r, 0)
      c.bezierCurveTo(r, -r * 0.36, r * 0.48, -r * 0.54, r * 0.21, -r * 0.58)
      c.bezierCurveTo(r * 0.7, -r * 0.52, r * 0.84, -r * 0.2, r * 0.85, 0)
      c.fillStyle = i === 0 ? '#ff951f99' : '#a871ff61'
      c.fill()
      stroke(c, i === 0 ? '#fff3abbd' : '#d291fc80', 1.8)
    }
    c.restore()
  }
  for (let i = 0; i < 68; i++) {
    const a = 0.05 + ((i * 2.399) % 3.04),
      speed = 60 + 52 * sin(47 * i) + i
    const d = 10 + speed * t * 2
    const x = d * cos(a),
      y = -d * sin(a) + 128 * t * t
    const tail = speed * (0.72 * (1 - burst) + 0.06)
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x - tail * cos(a), y + tail * (sin(a) - t))
    stroke(c, i % 4 ? '#ffa646' : '#ffdfae', (i % 6 ? 1.5 : 5) * (1 - t))
    if (i % 4 === 0) glow(c, x, y, 10, '#ff6d20')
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
  if (move === 'enemyStrong') {
    ctx.fillStyle = `rgba(18, 7, 38, ${0.38 * clamp(progress * 5) * (1 - clamp(age * 3))})`
    ctx.fillRect(0, 0, width, height)
  }
  if (move === 'sweep') globe(ctx, width, frame.sphereY, scale, progress)
  for (const shot of shots) {
    if (age < 0.24 && (move !== 'sweep' || flight > 0)) {
      ctx.save()
      ctx.globalAlpha *= (1 - age / 0.24) * (move === 'sweep' ? clamp(flight * 4) : 1)
      if (move === 'enemyStrong') dragon(ctx, shot, from, scale, flight, progress)
      else meteor(ctx, shot, scale * (move === 'sweep' ? 14 : 25), flight, move === 'sweep')
      ctx.restore()
    }
    if (progress >= 0.5) impact(ctx, shot.target, move, scale, age)
  }
  ctx.restore()
}
