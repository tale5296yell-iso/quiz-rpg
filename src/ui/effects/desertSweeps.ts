import {
  clamp,
  ease,
  glow,
  noise,
  type SweepFrame,
  type SweepPainter,
  spark,
  stroke,
} from './sweepBrush.ts'

type Brush = SweepFrame['c']
const { PI, sin, cos, min, max } = Math
const tau = 2 * PI

function mote(c: Brush, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fillStyle = color
  c.fill()
}

// シシオウ。吸い込んだ火の粉が口元で白熱し、一本の炎が扇状に広がる。
function fireBreath({ c, t, at, targets, s }: SweepFrame) {
  const mouth = at(0.46, 0.39)
  const charge = ease(t / 0.22)
  const hot = clamp((0.63 - t) * 7)
  if (hot > 0) {
    glow(c, mouth.x, mouth.y, 54 * s * charge, '#ff5704', hot)
    glow(c, mouth.x, mouth.y, 21 * s * charge, '#fff0a3', hot)
    for (let i = 0; i < 37; i++) {
      const q = clamp((t - noise(i) * 0.11) * 5.4)
      if (q === 0 || q === 1) continue
      const a = i * 2.4 + q * 2
      const r = (1 - q) * (66 + 29 * noise(i + 93)) * s
      spark(
        c,
        mouth.x + r * cos(a),
        mouth.y + r * sin(a),
        s * sin(PI * q) * (2 + noise(i + 9) * 4),
        '#ffdf71',
        a,
      )
    }
  }
  const head = clamp((t - 0.19) / 0.31) ** 1.55
  const tail = clamp((t - 0.46) / 0.23) ** 1.45
  const age = (t - 0.5) * 2
  for (const target of targets) {
    const dx = target.x - mouth.x,
      dy = target.y - mouth.y
    if (head > tail) {
      c.save()
      c.translate(mouth.x, mouth.y)
      c.rotate(Math.atan2(-dx, dy))
      const h = Math.hypot(dx, dy)
      c.globalAlpha *= clamp((1 - tail) * 2)
      const ember = c.createLinearGradient(0, h * tail, 0, h * head)
      ember.addColorStop(0, '#ff450466')
      ember.addColorStop(0.74, '#ff5107eb')
      ember.addColorStop(1, '#ffb927d9')
      const core = c.createLinearGradient(0, h * tail, 0, h * head)
      core.addColorStop(0, '#fffdc8')
      core.addColorStop(0.42, '#ffcc38ec')
      core.addColorStop(1, '#ff711b64')
      for (let k = 0; k < 4; k++) {
        c.beginPath()
        for (const dir of [1, -1]) {
          for (let j = 0; j <= 26; j++) {
            const f = dir === 1 ? j / 26 : 1 - j / 26
            const u = tail + (head - tail) * f
            const a = 16 * u - 53 * t + k
            const w =
              (6 + u * 34) *
              (1 - 0.23 * k) *
              (0.95 + 0.25 * cos(a * 1.34) + 0.19 * sin(3 * a + dir))
            const x =
              (8 * u * sin(a) +
                dir * w * ((1 - f ** 9) * (1 - (1 - f) ** 9 * clamp(tail * 7))) * (1 - tail ** 4)) *
              s
            c.lineTo(x, h * u)
          }
        }
        c.fillStyle = [ember, '#ff8821e8', core, '#fffad7'][k] ?? ember
        c.fill()
      }
      for (let i = 0; i < 23; i++) {
        const u = (t * 4 + noise(i * 13)) % 1
        if (u > head || u < tail) continue
        const x = sin(i * 2.4) * (4 + 36 * u) * s
        const w = s * (1 + 6 * noise(i + 8)) * clamp((head - u) * 13) * clamp((u - tail) * 11)
        const y = u * h
        c.beginPath()
        c.moveTo(x, y)
        c.bezierCurveTo(x + w * 3, y + 13, x + w, y + 19, x + w * 0.45, y + 28)
        c.bezierCurveTo(x + w * 2, y + 16, x - w * 1.45, y + 12, x, y)
        c.fillStyle = i % 3 ? '#fffab597' : '#ff5713c6'
        c.fill()
      }
      for (let i = 0; i < 42; i++) {
        const u = (t * 4 + noise(i)) % 1
        if (u > head || u < tail) continue
        const x = (i % 2 ? 1 : -1) * (7 + 53 * u) * (0.48 + noise(i + 52) * 0.62) * s
        c.beginPath()
        c.moveTo(x, u * h)
        c.lineTo(x * 0.87, h * u - (2 + noise(i * 33) * 10) * s)
        stroke(c, i % 3 ? '#ffd35b' : '#ff802a', s * (0.6 + noise(i + 9) * 1.8))
      }
      c.restore()
    }
    if (age < 0) continue
    c.save()
    c.translate(target.x, target.y)
    c.scale(s, s)
    c.globalAlpha *= clamp((1 - age) * 2.8)
    glow(c, 0, -15, 87, '#ff4800', clamp(1.3 - 2 * age))
    glow(c, 0, 0, 58, '#fff1a1', clamp(1 - age * 3))
    for (let j = 0; j < 16; j++) {
      const k = j * 19 + Math.round(target.x)
      const p = clamp((age - 0.1 * noise(k)) * 1.35)
      if (p === 1 || p === 0) continue
      const x = (noise(k * 27) - 0.5) * 118 * ease(p * 2)
      const h = (28 + noise(k + 7) * 78) * sin(PI * p ** 0.56)
      const drift = 23 * sin(15 * p + k)
      const g = c.createLinearGradient(x, 0, x, -h)
      g.addColorStop(0, '#fffbc0')
      g.addColorStop(0.45, '#ffac20e8')
      g.addColorStop(1, '#ff370077')
      c.beginPath()
      c.moveTo(x - 16, 3)
      c.bezierCurveTo(x - 10 + drift, -h * 0.58, x - drift - 10, -h * 0.62, x + drift, -h)
      c.bezierCurveTo(x - drift + 12, -h * 0.56, x + 22 + drift, -h * 0.48, x + 12, 3)
      c.fillStyle = g
      c.fill()
      c.beginPath()
      c.moveTo(x - 7, 3)
      c.quadraticCurveTo(x - 11 + drift, -h * 0.45, x - drift * 0.6, -h * 0.71)
      c.quadraticCurveTo(x + drift * 0.77, -h * 0.28, x + 9, 3)
      c.fillStyle = '#fff6a1ac'
      c.fill()
    }
    for (let i = 0; i < 49; i++) {
      const p = age - noise(i * 7) * 0.17
      if (p < 0) continue
      const x = (noise(i + 1) - 0.5) * (58 + 162 * p) + 9 * sin(13 * p + i)
      const y = -p * (54 + 119 * noise(i + 4))
      mote(c, x, y, (1 - p) * (0.65 + noise(i * 5) * 2), i % 3 ? '#ffd877' : '#ff641b')
    }
    c.restore()
  }
}

// トロピケラ。踏み鳴らした足元から、床板を伝う震動が手前へ走る。
function tremor({ c, t, at, width, height, s, targets }: SweepFrame) {
  const foot = at(0.51, 0.967)
  const age = t * 2 - 1
  const depth = max(17 * s, height - foot.y)
  for (let j = 0; j < 3; j++) {
    const q = (t - j * 0.121) / 0.49
    if (q <= 0 || q >= 1) continue
    const r = ease(q) * width * 0.63
    c.save()
    c.globalAlpha *= sin(PI * q ** 0.58)
    glow(c, foot.x, foot.y, 68 * s, '#ffbc43', 0.64)
    c.beginPath()
    c.ellipse(foot.x, foot.y, r, depth * q, 0, 0, tau)
    stroke(c, '#a54d2180', 11 * s)
    stroke(c, '#ffad2b', 5 * s)
    stroke(c, '#fff3be', 1.8 * s)
    c.restore()
  }
  for (const [i, target] of targets.entries()) {
    const start = at(0.72, 0.88)
    const q = clamp((t - 0.29) / 0.21) ** 1.5
    if (q > 0 && age < 0.65) {
      c.save()
      c.globalAlpha *= clamp(1 - age * 1.6)
      c.beginPath()
      c.lineJoin = 'round'
      c.moveTo(start.x, start.y)
      for (let j = 1; j <= 20; j++) {
        const u = min(j / 20, q)
        const d = sin(PI * u) * s
        c.lineTo(
          start.x + (target.x - start.x) * u + (noise(j + i * 37) - 0.5) * 22 * d,
          start.y + (target.y - start.y) * u - 2 * d + 12 * d * (noise(3 * j + i) - 0.5),
        )
        if (u === q) break
      }
      stroke(c, '#552611', 6.5 * s)
      stroke(c, '#ff8925', 3.8 * s)
      stroke(c, '#fff6b0', 1.7 * s)
      c.restore()
    }
    if (age <= 0) continue
    c.save()
    c.translate(target.x, target.y)
    c.scale(s, s)
    c.globalAlpha *= clamp((1 - age) * 4)
    const burst = ease(age * 2.7)
    glow(c, 0, -6, 104, '#ffc04d', 1 - age)
    for (let j = 0; j < 12; j++) {
      const x = cos(j * 2.4) * 53 * burst
      const y = -burst * (9 + noise(j + 13) * 26) - age * 27
      glow(c, x, y, burst * (26 + 14 * noise(j)), '#ffcd89', (1 - age) * 0.53)
    }
    // 岩の塊がせり上がる。割れ目から光が漏れ、砕けた砂と花びらが飛ぶ。
    for (let j = 0; j < 7; j++) {
      const k = j + 17 * i
      const h = (37 + noise(k) * 42) * sin(PI * clamp(age * 1.63) ** 0.5)
      if (h < 1) continue
      c.save()
      c.translate((j - 3) * 16, 4)
      c.rotate((j - 3) * 0.145 + 0.17 * sin(k * 234))
      c.beginPath()
      c.moveTo(-16, 0)
      c.lineTo(-9 - 6 * noise(k), -h * 0.33)
      c.lineTo(-10, -h * 0.78)
      c.lineTo(-3, -h)
      c.lineTo(9, -h * 0.85)
      c.lineTo(8 + noise(k * 3) * 8, -h * 0.55)
      c.lineTo(15, 0)
      const g = c.createLinearGradient(-10, 0, 11, 0)
      g.addColorStop(0, '#63341f')
      g.addColorStop(0.35, '#914f29')
      g.addColorStop(0.38, '#ed9a4c')
      g.addColorStop(1, '#b86634')
      c.fillStyle = g
      c.fill()
      stroke(c, '#ffae3b', 1.8)
      c.beginPath()
      c.moveTo(-10, -h * 0.78)
      c.lineTo(-3, -h)
      c.lineTo(9, -h * 0.85)
      c.lineTo(0, -h * 0.74)
      c.fillStyle = '#ffdf91'
      c.fill()
      for (let n = 0; n < 9; n++) {
        const u = noise(k + n * 11)
        c.fillStyle = n % 3 ? '#63341f70' : '#ffdf91a8'
        c.fillRect(16 * noise(k * 3 + n) - 8, -h * (0.22 + 0.47 * u), 3 * u + 1, 1.5)
      }
      c.restore()
    }
    for (let j = 0; j < 70; j++) {
      const k = j + 113 * i
      const p = age - 0.11 * noise(11 * k)
      if (p < 0) continue
      const petal = j % 9 === 0
      const x = p * (noise(k) - 0.5) * 234
      const y = petal
        ? -sin(PI * p) * (68 + 89 * noise(k + 34))
        : p * (629 * p - 191 - 395 * noise(7 * k))
      if (y > 0) continue
      if (petal) {
        c.save()
        c.translate(x, y)
        c.rotate(k + p * 8)
        c.scale(1, cos(k + p * 13))
        c.beginPath()
        c.moveTo(-8, 0)
        c.bezierCurveTo(6, -10, 12, -1, 6, 0)
        c.bezierCurveTo(11, 5, 3, 8, -8, 0)
        c.fillStyle = j % 2 ? '#fe6d50' : '#ffca32'
        c.fill()
        stroke(c, '#ffefab', 0.75)
        c.restore()
      } else {
        const r = 0.7 + 3 * noise(13 * k) ** 4
        c.fillStyle = j % 3 ? '#f8ba60' : '#885129'
        c.fillRect(x, y, r, r * 1.6)
      }
    }
    c.restore()
  }
}

function flake(c: Brush, x: number, y: number, r: number, a: number) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.beginPath()
  for (let j = 0; j < 6; j++) {
    c.moveTo(0, 0)
    c.lineTo(r, 0)
    c.moveTo(r * 0.8, r * 0.26)
    c.lineTo(r * 0.54, 0)
    c.lineTo(r * 0.8, -r * 0.26)
    c.rotate(PI / 3)
  }
  stroke(c, '#7fcaffac', r * 0.34)
  stroke(c, '#f3ffff', r * 0.15)
  c.restore()
}

// ユキオサ。マントの裾から、雪を巻き込んだ横風が吹き下りる。
function whiteout({ c, t, at, s, width, targets }: SweepFrame) {
  const cape = at(0.915, 0.14)
  const head = clamp((t - 0.055) / 0.445) ** 1.45
  const tail = ease((t - 0.38) / 0.35)
  const age = 2 * t - 1
  if (t < 0.73) {
    glow(c, cape.x, cape.y, 65 * s, '#c1fbff', sin((PI * t) / 0.73))
    for (let i = 0; i < 29; i++) {
      const p = (noise(i) + t * 3.65) % 1
      const a = i * 2.4 - p * 2
      const x = cape.x + cos(a) * 62 * s * (1 - p)
      const y = cape.y + sin(a) * 47 * s * (1 - p)
      mote(c, x, y, 2 * s * sin(p * PI), '#f1ffff')
    }
  }
  for (const [i, target] of targets.entries()) {
    if (tail < head) {
      const point = (u: number, lane: number) => {
        const bend = (0.18 + noise(i) * 0.09) * width * sin(u * PI * 2)
        const curl = lane * (1 - u ** 8) * s
        return {
          x: cape.x + (target.x - cape.x) * u - bend + curl * 0.61,
          y: cape.y + (target.y - cape.y) * u - 26 * s * sin(2 * u * PI) + curl,
        }
      }
      c.save()
      c.globalAlpha *= clamp((1 - tail) * 4)
      const ice = c.createLinearGradient(cape.x, cape.y, target.x, target.y)
      ice.addColorStop(0, '#cbf8ff28')
      ice.addColorStop(0.54, '#53b3f572')
      ice.addColorStop(1, '#d0ffffca')
      for (let j = 0; j < 10; j++) {
        const shift = sin(11 * t + j * 4) * 25
        c.beginPath()
        for (const side of [1, -1]) {
          for (let k = 0; k <= 23; k++) {
            const p = side === 1 ? k / 23 : 1 - k / 23
            const u = tail + (head - tail) * p
            const r = (j < 2 ? 18 : 0.76 + noise(j) * 2.3) * sin(PI * p)
            const { x, y } = point(u, shift + side * r + 9 * sin(13 * u + 14 * t + j))
            c.lineTo(x, y)
          }
        }
        c.fillStyle = j < 2 ? ice : j % 3 ? '#f1feffc7' : '#9be8ffb8'
        c.fill()
      }
      for (let j = 0; j < 83; j++) {
        const k = j + 191 * i
        const u = (t * 2.74 + noise(k)) % 1
        if (u < tail || u > head) continue
        const lane = (noise(k * 7) - 0.5) * 112
        const { x, y } = point(u, lane)
        if (j % 9 === 0) flake(c, x, y, s * (4 + 7 * noise(k * 23)), k - t * 6)
        else {
          const past = point(max(tail, u - 0.017 * noise(k + 42)), lane)
          c.beginPath()
          c.moveTo(past.x, past.y)
          c.lineTo(x, y)
          stroke(c, '#f6ffffeb', s * (0.75 + 1.7 * noise(9 * k)))
        }
      }
      c.restore()
    }
    if (age <= 0) continue
    c.save()
    c.translate(target.x, target.y)
    c.scale(s, s)
    c.globalAlpha *= clamp(3 - 3 * age)
    const cloud = ease(age * 3)
    for (let j = 0; j < 17; j++) {
      const x = cloud * (71 * cos(j * 2.4) - 39 * age)
      const y = -cloud * (5 + 27 * noise(7 * j)) - age * 11
      glow(c, x, y, cloud * (32 + 25 * noise(j)), j % 3 ? '#ebfcff' : '#6fc7f9', 0.87 * (1 - age))
    }
    for (let j = 0; j < 91; j++) {
      const k = j + i * 103
      const p = age - noise(k * 9) * 0.17
      if (p < 0) continue
      const x = sin(k) * 99 * ease(p * 1.8) - 69 * p * p
      const y = -sin(PI * p ** 0.57) * (15 + 102 * noise(k + 37))
      const size = (0.6 + 2.7 * noise(7 * k) ** 2) * (1 - p ** 2)
      if (j % 8 === 0) flake(c, x, y, 4 * size, k + p * 4)
      else mote(c, x, y, size, '#f7ffff')
    }
    c.restore()
  }
}

// 祭りの鈴。赤い組みひもと金色の反射、口の切り込み。
function bell(c: Brush, r: number) {
  c.scale(r, r)
  c.beginPath()
  for (const side of [1, -1]) {
    c.moveTo(0, -0.9)
    c.bezierCurveTo(1.3 * side, -1.9, 0.14 * side, -2.1, 0, -0.9)
    c.lineTo(0.78 * side, -1.08)
  }
  stroke(c, '#8d271c', 0.24)
  stroke(c, '#ff6043', 0.115)
  const gold = c.createRadialGradient(-0.34, -0.46, 0, -0.1, -0.12, 1.12)
  gold.addColorStop(0, '#fffdd5')
  gold.addColorStop(0.27, '#ffe376')
  gold.addColorStop(0.62, '#cf7322')
  gold.addColorStop(0.8, '#91420f')
  gold.addColorStop(1, '#ffd468')
  c.beginPath()
  c.arc(0, 0, 1, 0, tau)
  c.fillStyle = gold
  c.fill()
  stroke(c, '#fff5a6', 0.06)
  c.beginPath()
  c.moveTo(-1, -0.14)
  c.quadraticCurveTo(0, -0.52, 1, -0.14)
  stroke(c, '#ad5714', 0.19)
  stroke(c, '#ffec8b', 0.1)
  mote(c, 0, 0.27, 0.19, '#501d10')
  c.fillStyle = '#501d10'
  c.fillRect(-0.07, 0.32, 0.14, 0.64)
}

// ミケオンド。扇子が描く弧に沿って跳ねた鈴から、札の上に花火が咲く。
function dance({ c, t, from, at, targets, s }: SweepFrame) {
  const knot = at(0.048, 0.667)
  const age = t * 2 - 1
  if (t < 0.45) {
    const beat = sin((t * PI) / 0.45)
    glow(c, knot.x, knot.y, 41 * s, '#ffb823', beat)
    spark(c, knot.x - 7 * s, knot.y - 4 * s, beat * 17 * s, '#fff4af', t)
    for (let j = 0; j < 3; j++) {
      const p = clamp(t * 4 - j * 0.34)
      c.beginPath()
      c.arc(knot.x, knot.y, (13 + 33 * p) * s, 0, tau)
      stroke(c, '#ffdf79', 2.2 * (1 - p) * s)
    }
  }
  for (const [i, target] of targets.entries()) {
    const head = clamp((t - 0.04 - i * 0.047) / (0.46 - i * 0.047))
    const tail = clamp((t - 0.29) / 0.32)
    const red = i % 2 === 0
    if (head > tail) {
      const atBeat = (u: number) => {
        const a = PI * u
        const x = from.x + (target.x - from.x) * u + (i % 2 ? 47 : -65) * sin(2 * a) * s
        const y = from.y + (target.y - from.y) * u * u - (36 - i * 7) * sin(2 * a) * s
        return { x, y }
      }
      const center = atBeat(head)
      c.save()
      c.globalAlpha *= clamp((1 - tail) * 3)
      for (let j = 0; j < 4; j++) {
        c.beginPath()
        for (let k = 0; k <= 32; k++) {
          const p = k / 32
          const u = tail + (head - tail) * p
          const { x, y } = atBeat(u)
          const w = sin(u * 24 + j * 1.5) * s * sin(PI * p)
          c.lineTo(x + 7 * w, y + 5 * w)
        }
        stroke(
          c,
          j === 0 ? (red ? '#ed403a9f' : '#ffb728b9') : j === 1 ? '#ffdf76' : '#fffac4',
          s * ([8, 2.7, 1.6][j] ?? 0.86),
        )
      }
      glow(c, center.x, center.y, 32 * s, '#ffc93a')
      if (t < 0.5) {
        c.translate(center.x, center.y)
        c.rotate(0.71 * sin(17 * head))
        bell(c, (6 + 11 * head) * s)
      }
      c.restore()
    }
    if (age <= 0) continue
    c.save()
    c.translate(target.x, target.y)
    c.scale(s, s)
    c.globalAlpha *= clamp((1 - age) * 4)
    const bloom = ease(2 * age)
    const color = red ? '#ff6345' : '#ffbe27'
    glow(c, 0, -9, 80, color, clamp(1 - 1.6 * age))
    glow(c, 0, -6, 51, '#fff39b', clamp(1 - 3 * age))
    for (let j = 0; j < 27; j++) {
      const a = (PI * (j + 0.5)) / 27
      const r = bloom * (53 + noise(j + i + 7) * 52)
      const x = r * cos(a),
        y = -r * sin(a) + age * age * 55
      c.save()
      c.globalAlpha *= clamp(1.4 - age * 2.4)
      c.beginPath()
      c.moveTo(x * bloom * 0.8, y * bloom * 0.8)
      c.lineTo(x, y)
      stroke(c, color, 3.2)
      stroke(c, '#fff1a3', 1)
      spark(c, x, y, 3.6 + 2.9 * sin(j + age * 21), '#fff8ae', a)
      c.restore()
    }
    for (let j = 0; j < 46; j++) {
      const k = j + i * 53
      const p = age - noise(k) * 0.13
      if (p <= 0) continue
      const x = cos(k) * 84 * ease(p * 1.4) + 6 * sin(21 * p + k)
      const y = -(43 + 104 * noise(k + 13)) * sin(PI * p ** 0.61)
      c.save()
      c.translate(x, y)
      c.rotate(6 * p + k)
      c.scale(1, cos(p * 15 + k))
      c.fillStyle =
        j % 4 === 0 ? '#fff8bc' : j % 4 === 1 ? '#ff505b' : j % 4 === 2 ? '#ffc94c' : '#83e9dc'
      c.fillRect(-3, -1.6, 6.8, 3.2)
      c.restore()
    }
    c.restore()
  }
}

export const desertSweeps = {
  shishiou: fireBreath,
  kabaron: tremor,
  yukiosa: whiteout,
  mikeondo: dance,
} satisfies Record<string, SweepPainter>
