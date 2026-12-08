// しってる！クエスト v0.2 試作：絵の部品（SVG をコードで描く）
// 本体とはつながない。決まった乱数の種で描くので、毎回同じ絵になる。

export const NS = 'http://www.w3.org/2000/svg'
export const E = (p, t, a = {}) => {
  const e = document.createElementNS(NS, t)
  for (const k in a) e.setAttribute(k, a[k])
  p.appendChild(e)
  return e
}
const RNG = (s) => () => {
  s |= 0
  s = (s + 0x6d2b79f5) | 0
  let t = Math.imul(s ^ (s >>> 15), 1 | s)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
let R = RNG(1)
export const seed = (s) => {
  R = RNG(s)
}
export const rr = (a, b) => a + (b - a) * R()
export const pick = (a) => a[Math.floor(R() * a.length)]
export const f1 = (n) => n.toFixed(1)

/* ---------- 共通の描き方 ---------- */

export const leaf = (g, x, y, s, rot, fill) =>
  E(g, 'path', {
    d: `M0 0 Q${f1(s * 0.5)} ${f1(-s * 0.42)} ${f1(s)} 0 Q${f1(s * 0.5)} ${f1(s * 0.42)} 0 0Z`,
    fill,
    transform: `translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)})`,
  })

/** 茂み：暗い層 → 中間 → 光の側 → ハイライト → 縁の葉（光は左上から） */
export const cluster = (g, cx, cy, r, pal, n = 14) => {
  for (let i = 0; i < n; i++) {
    const a = rr(0, 6.283), d = Math.sqrt(R()) * r
    E(g, 'circle', { cx: f1(cx + Math.cos(a) * d), cy: f1(cy + Math.sin(a) * d * 0.8 + r * 0.14), r: f1(rr(0.3, 0.5) * r), fill: pal[0] })
  }
  for (let i = 0; i < n * 0.8; i++) {
    const a = rr(0, 6.283), d = Math.sqrt(R()) * r * 0.85
    E(g, 'circle', { cx: f1(cx + Math.cos(a) * d - r * 0.05), cy: f1(cy + Math.sin(a) * d * 0.8 - r * 0.04), r: f1(rr(0.22, 0.38) * r), fill: pal[1] })
  }
  for (let i = 0; i < n * 0.55; i++) E(g, 'circle', { cx: f1(cx - rr(0, 0.55) * r), cy: f1(cy - rr(0.05, 0.6) * r), r: f1(rr(0.13, 0.26) * r), fill: pal[2] })
  for (let i = 0; i < n * 0.4; i++) E(g, 'circle', { cx: f1(cx - rr(0.1, 0.6) * r), cy: f1(cy - rr(0.25, 0.7) * r), r: f1(rr(0.04, 0.1) * r), fill: pal[3] })
  for (let i = 0; i < n * 1.4; i++) {
    const a = rr(0, 6.283)
    const x = cx + Math.cos(a) * r * rr(0.85, 1.12), y = cy + Math.sin(a) * r * 0.8 * rr(0.85, 1.12)
    leaf(g, x, y, rr(0.13, 0.22) * r, (a * 180) / Math.PI + rr(-35, 35), Math.sin(a) < -0.2 && Math.cos(a) < 0.3 ? pal[2] : Math.sin(a) < 0.2 ? pal[1] : pal[0])
  }
}

/** 幹：太さの変化、根元の広がり、樹皮の筋、苔、根 */
export const trunk = (g, x, yTop, yBot, w, lean, grad, barkCol, mossPal) => {
  const N = 14, L = [], Rt = []
  const at = (t) => [x + lean * (1 - t), (w / 2) * (0.6 + 0.4 * t) + (t > 0.82 ? (t - 0.82) * w * 1.6 : 0)]
  for (let i = 0; i <= N; i++) {
    const t = i / N, y = yTop + (yBot - yTop) * t, [cx, h] = at(t)
    L.push([cx - h + rr(-1, 1), y])
    Rt.push([cx + h + rr(-1, 1), y])
  }
  E(g, 'path', { d: 'M' + L.concat(Rt.reverse()).map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L') + 'Z', fill: grad })
  for (let k = 0; k < w / 3.2; k++) {
    const u = rr(-0.85, 0.85)
    let d = ''
    for (let i = 0; i <= N; i++) {
      const t = i / N, y = yTop + (yBot - yTop) * t, [cx, h] = at(t)
      d += (i ? ' L' : 'M') + f1(cx + u * h + rr(-1.4, 1.4)) + ' ' + f1(y)
    }
    E(g, 'path', { d, fill: 'none', stroke: barkCol, 'stroke-width': f1(rr(0.8, 2)), opacity: f1(rr(0.35, 0.7)) })
  }
  for (let k = 0; k < 9; k++) {
    const t = rr(0.25, 0.95), y = yTop + (yBot - yTop) * t, [cx, h] = at(t), side = lean > 0 ? -1 : 1
    E(g, 'ellipse', { cx: f1(cx + side * h * rr(0.3, 0.9)), cy: f1(y), rx: f1(rr(3, 7)), ry: f1(rr(5, 12)), fill: pick(mossPal), opacity: '.85' })
  }
  for (let k = 0; k < 3; k++) {
    const [cx, h] = at(1), dir = k - 1
    E(g, 'path', { d: `M${f1(cx + dir * h * 0.4)} ${yBot - 10} Q${f1(cx + dir * h * 1.3)} ${yBot - 4} ${f1(cx + dir * h * 1.9)} ${yBot + 6}`, stroke: barkCol, 'stroke-width': '5', fill: 'none', 'stroke-linecap': 'round', opacity: '.8' })
  }
}

export const fern = (g, x, y, len, ang, bend, c1, c2) => {
  let px = x, py = y, a = (ang * Math.PI) / 180
  const n = 16, st = len / n, pts = []
  for (let i = 0; i <= n; i++) {
    pts.push([px, py, a])
    px += Math.cos(a) * st
    py += Math.sin(a) * st
    a += bend / n
  }
  E(g, 'path', { d: 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L'), stroke: c1, 'stroke-width': '1.6', fill: 'none' })
  pts.forEach((p, i) => {
    if (!i) return
    const s = (1 - i / n) * len * 0.24 + 2
    for (const side of [-1, 1]) leaf(g, p[0], p[1], s, (p[2] * 180) / Math.PI + side * 62, i % 2 ? c1 : c2)
  })
}

export const grass = (g, x0, x1, y0, y1, n, cols, hMax = 14) => {
  for (let i = 0; i < n; i++) {
    const x = rr(x0, x1), y = rr(y0, y1), h = rr(5, hMax), l = rr(-5, 5)
    E(g, 'path', { d: `M${f1(x - 1.6)} ${f1(y)} Q${f1(x + l * 0.3)} ${f1(y - h * 0.6)} ${f1(x + l)} ${f1(y - h)} Q${f1(x + l * 0.3 + 1)} ${f1(y - h * 0.5)} ${f1(x + 1.6)} ${f1(y)}Z`, fill: pick(cols) })
  }
}

export const pine = (g, x, yb, h, w, dark, lit, rim, trunkCol = '#0d1518') => {
  E(g, 'rect', { x: f1(x - w * 0.05), y: f1(yb - h * 0.15), width: f1(w * 0.1), height: f1(h * 0.15), fill: trunkCol })
  for (let k = 0; k < 5; k++) {
    const top = yb - h + k * h * 0.17, bot = top + h * 0.32, tw = w * (0.22 + k * 0.08)
    const zig = (s) => {
      let d = ''
      for (let j = 0; j <= 4; j++) d += ` L${f1(x + s * tw * (1 - j / 4))} ${f1(bot + (j % 2 ? 4 * (h / 100) : 0))}`
      return d
    }
    E(g, 'path', { d: `M${f1(x)} ${f1(top)}` + zig(-1) + 'Z', fill: lit })
    E(g, 'path', { d: `M${f1(x)} ${f1(top)}` + zig(1) + 'Z', fill: dark })
    if (rim) E(g, 'path', { d: `M${f1(x)} ${f1(top)} L${f1(x - tw)} ${f1(bot)}`, stroke: rim, 'stroke-width': '1.2', opacity: '.55' })
  }
}

/** ふさのある輪郭（毛・羊毛・雲）。房の先は少し下へ流れる */
export const tufted = (cx, cy, rx, ry, a0, a1, n, tlen, sideBoost = 1) => {
  const P = (a, k = 0) => [cx + Math.cos(a) * (rx + k), cy + Math.sin(a) * (ry + k)]
  const da = (a1 - a0) / n
  let [x, y] = P(a0)
  let d = `M${f1(x)} ${f1(y)}`
  for (let i = 0; i < n; i++) {
    const a = a0 + da * i, t = tlen * rr(0.7, 1.25) * (0.55 + 0.45 * Math.abs(Math.cos(a)) * sideBoost)
    const [c1x, c1y] = P(a + da * 0.25, t * 0.85), [tx, ty] = P(a + da * 0.7, t), [c2x, c2y] = P(a + da * 0.85, t * 0.15), [bx, by] = P(a + da)
    const fy = t * 0.35
    d += ` Q${f1(c1x)} ${f1(c1y + fy * 0.5)} ${f1(tx)} ${f1(ty + fy)} Q${f1(c2x)} ${f1(c2y)} ${f1(bx)} ${f1(by)}`
  }
  return d
}

/** 毛の房（+x 方向に伸びる葉の形）。中に小さく明るい芯を重ねる */
export const clump = (g, x, y, len, w, deg, fill, op, inner) => {
  const sh = (L, W) => `M0 ${f1(-W)} Q${f1(L * 0.55)} ${f1(-W * 0.9)} ${f1(L)} 0 Q${f1(L * 0.5)} ${f1(W * 0.7)} 0 ${f1(W)} Q${f1(-W * 0.6)} 0 0 ${f1(-W)}Z`
  E(g, 'path', { d: sh(len, w), fill, opacity: op, transform: `translate(${x} ${y}) rotate(${deg})` })
  if (inner) E(g, 'path', { d: sh(len * 0.55, w * 0.45), fill: inner, opacity: '.6', transform: `translate(${x + 1} ${y - 1}) rotate(${deg})` })
}

/* ---------- 戦闘の背景 ---------- */

const DAY_DEFS = `<defs>
<linearGradient id="d-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe8c2"/><stop offset=".45" stop-color="#f1f3cf"/><stop offset="1" stop-color="#a9cf86"/></linearGradient>
<radialGradient id="d-glow" cx=".3" cy=".1" r=".8"><stop offset="0" stop-color="#fffbe2" stop-opacity=".95"/><stop offset=".5" stop-color="#fff3c0" stop-opacity=".35"/><stop offset="1" stop-color="#fff3c0" stop-opacity="0"/></radialGradient>
<linearGradient id="d-ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe0" stop-opacity=".7"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></linearGradient>
<linearGradient id="d-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6dc" stop-opacity="0"/><stop offset=".6" stop-color="#f4f6dc" stop-opacity=".55"/><stop offset="1" stop-color="#f4f6dc" stop-opacity="0"/></linearGradient>
<linearGradient id="d-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3d06e"/><stop offset=".45" stop-color="#77ad4c"/><stop offset="1" stop-color="#3f7430"/></linearGradient>
<linearGradient id="d-path" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8d7a6"/><stop offset="1" stop-color="#b98f55"/></linearGradient>
<linearGradient id="d-bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a3826"/><stop offset=".35" stop-color="#7d6243"/><stop offset=".6" stop-color="#6a5238"/><stop offset="1" stop-color="#2e2318"/></linearGradient>
<radialGradient id="d-vig" cx=".5" cy=".45" r=".72"><stop offset=".55" stop-color="#0a2210" stop-opacity="0"/><stop offset="1" stop-color="#0a2210" stop-opacity=".55"/></radialGradient>
<filter id="d-b1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter>
</defs>`

export function drawDayForest(s) {
  seed(21)
  s.innerHTML = DAY_DEFS
  E(s, 'rect', { width: 375, height: 345, fill: 'url(#d-sky)' })
  E(s, 'rect', { width: 375, height: 345, fill: 'url(#d-glow)' })
  const far = E(s, 'g')
  for (let x = -10; x < 395; x += 20) {
    const y = rr(70, 120)
    E(far, 'rect', { x: f1(x - 2), y: f1(y), width: 4, height: f1(240 - y), fill: '#a8c9a2' })
    cluster(far, x + rr(-4, 4), y, rr(20, 30), ['#a4cba3', '#b3d6b0', '#c6e2bf', '#d8ecd0'], 7)
  }
  E(s, 'rect', { x: 0, y: 120, width: 375, height: 130, fill: 'url(#d-haze)' })
  const mid = E(s, 'g')
  for (let x = 10; x < 390; x += 42) {
    const y = rr(50, 110)
    E(mid, 'rect', { x: f1(x - 4), y: f1(y), width: 8, height: f1(250 - y), fill: '#6f8662' })
    cluster(mid, x + rr(-6, 6), y, rr(28, 38), ['#5b955f', '#6aa86a', '#86c27a', '#b2df98'], 10)
  }
  E(s, 'rect', { x: 0, y: 170, width: 375, height: 90, fill: 'url(#d-haze)', opacity: '.8' })
  const sh = E(s, 'g', { opacity: '.6' })
  ;[[70, 30, 140, 50], [130, 26, 240, 34], [190, 22, 300, 44]].forEach(([x0, w0, x1, w1], i) =>
    E(sh, 'path', { class: 'shaft', style: `animation-delay:${-i * 2}s`, d: `M${x0} -10 L${x0 + w0} -10 L${x1 + w1} 345 L${x1} 345Z`, fill: 'url(#d-ray)' }),
  )
  E(s, 'path', { d: 'M0 232 Q190 212 375 232 V345 H0Z', fill: 'url(#d-ground)' })
  const moss = E(s, 'g')
  for (let i = 0; i < 160; i++) E(moss, 'ellipse', { cx: f1(rr(0, 375)), cy: f1(rr(232, 345)), rx: f1(rr(2, 6)), ry: f1(rr(1, 2.5)), fill: pick(['#5f9a3e', '#8cc45c', '#4c8434', '#a9d775']), opacity: '.55' })
  E(s, 'path', { d: 'M150 345 C168 300 214 268 206 226 L220 226 C232 268 216 304 240 345Z', fill: 'url(#d-path)' })
  const st = E(s, 'g')
  for (let i = 0; i < 14; i++) {
    const t = R(), y = 230 + t * 112, x = 213 - t * 18 + rr(-16, 16) * (0.3 + t)
    E(st, 'ellipse', { cx: f1(x), cy: f1(y), rx: f1(1.5 + t * 4), ry: f1(1 + t * 2), fill: '#a58457', opacity: '.8' })
    E(st, 'ellipse', { cx: f1(x - 0.6), cy: f1(y - 0.6), rx: f1(0.8 + t * 2), ry: f1(0.5 + t), fill: '#f4e6c0', opacity: '.8' })
  }
  const gr = E(s, 'g')
  grass(gr, 0, 375, 232, 246, 90, ['#6fae4a', '#8cc65a', '#5a9a3c'], 9)
  grass(gr, 0, 160, 250, 330, 70, ['#4f8c35', '#78b450', '#9ad06a'], 13)
  grass(gr, 245, 375, 250, 330, 70, ['#4f8c35', '#78b450', '#9ad06a'], 13)
  const fl = E(s, 'g')
  for (let i = 0; i < 18; i++) {
    const x = R() < 0.5 ? rr(40, 150) : rr(250, 340), y = rr(248, 320), c = pick(['#ffffff', '#ffd6e4', '#fff3a0', '#cfe4ff']), r = rr(1.6, 2.8)
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * 6.283
      E(fl, 'circle', { cx: f1(x + Math.cos(a) * r), cy: f1(y + Math.sin(a) * r), r: f1(r * 0.8), fill: c })
    }
    E(fl, 'circle', { cx: f1(x), cy: f1(y), r: f1(r * 0.6), fill: '#ffbf3a' })
  }
  const mu = E(s, 'g')
  ;[[64, 292, 1], [78, 297, 0.7], [312, 286, 0.8]].forEach(([x, y, k]) => {
    E(mu, 'rect', { x: f1(x - 2 * k), y: f1(y - 8 * k), width: f1(4 * k), height: f1(8 * k), rx: 1.5, fill: '#f2e2c4' })
    E(mu, 'path', { d: `M${f1(x - 8 * k)} ${f1(y - 7 * k)} Q${f1(x)} ${f1(y - 19 * k)} ${f1(x + 8 * k)} ${f1(y - 7 * k)}Z`, fill: '#d9573e' })
    E(mu, 'circle', { cx: f1(x - 2 * k), cy: f1(y - 11 * k), r: f1(1.4 * k), fill: '#fff4e4' })
  })
  const tr = E(s, 'g')
  trunk(tr, 18, -20, 306, 58, 14, 'url(#d-bark)', '#2a1d12', ['#6aa84a', '#86c05a', '#4f8a38'])
  trunk(tr, 360, -20, 300, 62, -16, 'url(#d-bark)', '#2a1d12', ['#6aa84a', '#86c05a', '#4f8a38'])
  const can = E(s, 'g')
  ;[[10, 8, 58], [80, -16, 46], [140, -26, 34], [300, -18, 44], [365, 6, 60], [40, 70, 30], [340, 72, 30]].forEach(([x, y, r]) => cluster(can, x, y, r, ['#24582f', '#337440', '#4f9550', '#86c46a'], 20))
  const fg = E(s, 'g', { filter: 'url(#d-b1)' })
  fern(fg, -6, 345, 90, -60, 0.9, '#25602c', '#2f7234')
  fern(fg, 10, 345, 70, -35, 0.7, '#2f7234', '#25602c')
  fern(fg, -10, 320, 60, -10, 0.5, '#25602c', '#2f7234')
  fern(fg, 381, 345, 90, -120, -0.9, '#25602c', '#2f7234')
  fern(fg, 366, 345, 70, -145, -0.7, '#2f7234', '#25602c')
  const mo = E(s, 'g')
  for (let i = 0; i < 16; i++) E(mo, 'circle', { class: 'mote', style: `animation-delay:${f1(-rr(0, 7))}s;animation-duration:${f1(rr(5, 9))}s`, cx: f1(rr(60, 320)), cy: f1(rr(40, 300)), r: f1(rr(1.2, 3.2)), fill: 'url(#gMote)' })
  E(s, 'rect', { width: 375, height: 345, fill: 'url(#d-vig)' })
}

const NIGHT_DEFS = `<defs>
<linearGradient id="n-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1228"/><stop offset=".5" stop-color="#1f2c55"/><stop offset="1" stop-color="#3e4676"/></linearGradient>
<radialGradient id="n-moon"><stop offset="0" stop-color="#fffbe0" stop-opacity=".75"/><stop offset=".3" stop-color="#bcd4ff" stop-opacity=".25"/><stop offset="1" stop-color="#bcd4ff" stop-opacity="0"/></radialGradient>
<radialGradient id="n-moonface" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffef2"/><stop offset=".7" stop-color="#f1e6b6"/><stop offset="1" stop-color="#d9c88a"/></radialGradient>
<linearGradient id="n-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c5640"/><stop offset="1" stop-color="#0f2419"/></linearGradient>
<linearGradient id="n-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9c8ff" stop-opacity="0"/><stop offset=".5" stop-color="#b9c8ff" stop-opacity=".22"/><stop offset="1" stop-color="#b9c8ff" stop-opacity="0"/></linearGradient>
<radialGradient id="n-red" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff3a2a" stop-opacity=".5"/><stop offset="1" stop-color="#ff3a2a" stop-opacity="0"/></radialGradient>
<radialGradient id="n-vig" cx=".5" cy=".45" r=".72"><stop offset=".5" stop-color="#03060f" stop-opacity="0"/><stop offset="1" stop-color="#03060f" stop-opacity=".75"/></radialGradient>
<filter id="n-b1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter>
</defs>`

export function drawNightForest(s) {
  seed(33)
  s.innerHTML = NIGHT_DEFS
  E(s, 'rect', { width: 375, height: 345, fill: 'url(#n-sky)' })
  const stars = E(s, 'g', { fill: '#fff' })
  for (let i = 0; i < 70; i++) E(stars, 'circle', { class: R() < 0.35 ? 'tw' : '', style: `animation-delay:${f1(-rr(0, 3))}s`, cx: f1(rr(0, 375)), cy: f1(rr(0, 170)), r: f1(rr(0.4, 1.4)), opacity: f1(rr(0.4, 1)) })
  E(s, 'circle', { cx: 78, cy: 72, r: 100, fill: 'url(#n-moon)' })
  E(s, 'circle', { cx: 78, cy: 72, r: 27, fill: 'url(#n-moonface)' })
  const cr = E(s, 'g', { fill: '#cbb97a', opacity: '.5' })
  ;[[70, 64, 5], [88, 80, 3.6], [84, 58, 2.4], [66, 84, 2.8], [92, 68, 1.8]].forEach(([x, y, r]) => E(cr, 'circle', { cx: x, cy: y, r }))
  E(s, 'path', { d: 'M20 92 Q70 82 130 90 Q90 96 40 98Z', fill: '#2a3660', opacity: '.8' })
  E(s, 'path', { d: 'M0 180 L40 150 L80 166 L130 128 L180 160 L232 134 L290 164 L340 140 L375 152 V260 H0Z', fill: '#24305a' })
  const far = E(s, 'g')
  for (let x = -10; x < 395; x += 16) pine(far, x + rr(-4, 4), 232, rr(60, 100), rr(26, 36), '#1b2c40', '#24394e', null)
  E(s, 'rect', { x: 0, y: 170, width: 375, height: 90, fill: 'url(#n-mist)' })
  const mid = E(s, 'g')
  ;[[-4, 250, 190, 90], [44, 246, 120, 58], [92, 240, 80, 40], [290, 240, 86, 42], [330, 250, 200, 92], [262, 244, 110, 50]].forEach(([x, yb, h, w]) => pine(mid, x, yb, h, w, '#132a2a', '#1f403c', '#8fb8d8'))
  E(s, 'path', { d: 'M0 240 Q190 218 375 240 V345 H0Z', fill: 'url(#n-ground)' })
  E(s, 'path', { d: 'M0 240 Q190 218 375 240', fill: 'none', stroke: '#a8c8ff', 'stroke-width': '1.4', opacity: '.3' })
  const moss = E(s, 'g')
  for (let i = 0; i < 120; i++) E(moss, 'ellipse', { cx: f1(rr(0, 375)), cy: f1(rr(240, 345)), rx: f1(rr(2, 6)), ry: f1(rr(1, 2.5)), fill: pick(['#1d3d2a', '#2f5a3c', '#14301f']), opacity: '.6' })
  E(s, 'ellipse', { cx: 187, cy: 300, rx: 150, ry: 34, fill: 'url(#n-red)' })
  const rk = E(s, 'g')
  ;[[60, 300, 22, 12], [318, 296, 26, 14], [120, 322, 14, 7]].forEach(([x, y, w, h]) => {
    E(rk, 'path', { d: `M${x - w} ${y} Q${x - w * 0.8} ${y - h} ${x - w * 0.1} ${y - h * 1.1} Q${x + w * 0.8} ${y - h} ${x + w} ${y}Z`, fill: '#2c3940' })
    E(rk, 'path', { d: `M${x - w * 0.85} ${y - h * 0.3} Q${x - w * 0.6} ${y - h} ${x - w * 0.1} ${y - h * 1.05}`, stroke: '#9cc0e0', 'stroke-width': '1.6', fill: 'none', opacity: '.6' })
    E(rk, 'path', { d: `M${x + w * 0.9} ${y - h * 0.2} Q${x + w * 0.7} ${y - h * 0.8} ${x + w * 0.2} ${y - h}`, stroke: '#ff5a3a', 'stroke-width': '1.6', fill: 'none', opacity: '.5' })
  })
  const gr = E(s, 'g')
  grass(gr, 0, 375, 238, 252, 80, ['#1f4a32', '#2c5e3e', '#173a26'], 9)
  grass(gr, 0, 375, 260, 340, 90, ['#163626', '#22482f', '#2e5a3a'], 13)
  E(s, 'rect', { x: 0, y: 244, width: 375, height: 70, fill: 'url(#n-mist)' })
  const fg = E(s, 'g', { filter: 'url(#n-b1)' })
  fern(fg, -6, 345, 92, -60, 0.9, '#0c1f16', '#12291c')
  fern(fg, 12, 345, 66, -32, 0.7, '#12291c', '#0c1f16')
  fern(fg, 381, 345, 92, -120, -0.9, '#0c1f16', '#12291c')
  fern(fg, 364, 345, 66, -148, -0.7, '#12291c', '#0c1f16')
  const ff = E(s, 'g')
  for (let i = 0; i < 12; i++) E(ff, 'circle', { class: 'mote', style: `animation-delay:${f1(-rr(0, 7))}s;animation-duration:${f1(rr(4, 8))}s`, cx: f1(rr(20, 355)), cy: f1(rr(150, 320)), r: f1(rr(3, 6)), fill: 'url(#gFly)' })
  E(s, 'rect', { width: 375, height: 345, fill: 'url(#n-vig)' })
}

/* ---------- モンスター ---------- */

const KINOKON = `<svg viewBox="0 0 200 200" role="img" aria-label="キノコン"><defs>
<radialGradient id="k-cap" cx=".36" cy=".26" r=".82"><stop offset="0" stop-color="#ffa48c"/><stop offset=".4" stop-color="#ec5350"/><stop offset=".8" stop-color="#b02a35"/><stop offset="1" stop-color="#7c1626"/></radialGradient>
<linearGradient id="k-stem" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffaf0"/><stop offset=".5" stop-color="#f5e2c3"/><stop offset="1" stop-color="#d2b086"/></linearGradient>
<radialGradient id="k-spot" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f6ead8"/><stop offset="1" stop-color="#e2cdb0"/></radialGradient>
<radialGradient id="k-eye" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#8a5236"/><stop offset=".6" stop-color="#3a1f1c"/><stop offset="1" stop-color="#1a0d10"/></radialGradient>
<radialGradient id="k-blush"><stop offset="0" stop-color="#ff8f99" stop-opacity=".85"/><stop offset="1" stop-color="#ff8f99" stop-opacity="0"/></radialGradient>
<linearGradient id="k-under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a47a"/><stop offset="1" stop-color="#f0dcbc"/></linearGradient>
<clipPath id="k-capclip"><path d="M18 108 C14 50 56 18 100 18 C144 18 186 50 182 108 C150 122 50 122 18 108Z"/></clipPath>
<clipPath id="k-stemclip"><path d="M70 104 C62 140 64 176 100 180 C136 176 138 140 130 104Z"/></clipPath>
<clipPath id="k-underclip"><ellipse cx="100" cy="110" rx="76" ry="13"/></clipPath>
<filter id="k-b2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>
<filter id="k-b4" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
</defs>
<ellipse cx="100" cy="186" rx="56" ry="9" fill="#1f4a16" opacity=".5" filter="url(#k-b2)"/>
<g class="breathe"><g class="body">
<ellipse cx="82" cy="180" rx="13" ry="7" fill="url(#k-stem)" stroke="#4a2530" stroke-width="3"/>
<ellipse cx="118" cy="180" rx="13" ry="7" fill="url(#k-stem)" stroke="#4a2530" stroke-width="3"/>
<ellipse cx="100" cy="110" rx="76" ry="13" fill="url(#k-under)" stroke="#4a2530" stroke-width="3"/>
<g id="k-gills" clip-path="url(#k-underclip)"></g>
<path d="M70 104 C62 140 64 176 100 180 C136 176 138 140 130 104Z" fill="url(#k-stem)"/>
<g clip-path="url(#k-stemclip)"><g id="k-fibers"></g>
<ellipse cx="100" cy="104" rx="42" ry="13" fill="#8a5d3c" opacity=".6" filter="url(#k-b4)"/>
<ellipse cx="138" cy="150" rx="15" ry="42" fill="#b8916a" opacity=".5" filter="url(#k-b4)"/>
<ellipse cx="72" cy="150" rx="4" ry="26" fill="#fff" opacity=".75" filter="url(#k-b2)"/></g>
<path d="M70 104 C62 140 64 176 100 180 C136 176 138 140 130 104" fill="none" stroke="#4a2530" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M18 108 C14 50 56 18 100 18 C144 18 186 50 182 108 C150 122 50 122 18 108Z" fill="url(#k-cap)"/>
<g clip-path="url(#k-capclip)"><g id="k-speck"></g>
<ellipse cx="100" cy="126" rx="96" ry="26" fill="#5a0e1c" opacity=".55" filter="url(#k-b4)"/>
<g id="k-spots"></g>
<ellipse cx="66" cy="40" rx="28" ry="12" transform="rotate(-24 66 40)" fill="#fff" opacity=".45" filter="url(#k-b2)"/>
<ellipse cx="57" cy="35" rx="8" ry="3.5" transform="rotate(-24 57 35)" fill="#fff" opacity=".95"/>
<path d="M170 60 C180 76 182 92 180 106" fill="none" stroke="#ffd0b8" stroke-width="4" opacity=".55" filter="url(#k-b2)"/></g>
<path d="M18 108 C14 50 56 18 100 18 C144 18 186 50 182 108 C150 122 50 122 18 108Z" fill="none" stroke="#4a2530" stroke-width="3.5" stroke-linejoin="round"/>
<g class="blink">
<ellipse cx="86" cy="140" rx="7.5" ry="10" fill="url(#k-eye)"/><ellipse cx="114" cy="140" rx="7.5" ry="10" fill="url(#k-eye)"/>
<circle cx="83.5" cy="136" r="3.2" fill="#fff"/><circle cx="111.5" cy="136" r="3.2" fill="#fff"/>
<circle cx="89" cy="144.5" r="1.3" fill="#fff" opacity=".9"/><circle cx="117" cy="144.5" r="1.3" fill="#fff" opacity=".9"/></g>
<ellipse cx="74" cy="155" rx="10" ry="6" fill="url(#k-blush)"/><ellipse cx="126" cy="155" rx="10" ry="6" fill="url(#k-blush)"/>
<path d="M93 156 Q100 164 107 156 Q100 160 93 156Z" fill="#7a2a33" stroke="#4a2530" stroke-width="2.5" stroke-linejoin="round"/>
<path class="shine" d="M150 40 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" fill="#fff"/>
</g></g></svg>`

function decorateKinokon(root) {
  seed(5)
  const q = (id) => root.querySelector('#' + id)
  const gills = q('k-gills')
  for (let i = 0; i < 46; i++) {
    const t = i / 45, x = 26 + t * 148
    E(gills, 'path', { d: `M${f1(x)} ${f1(118 - Math.abs(t - 0.5) * 6)} L${f1(100 + (x - 100) * 0.35)} 103`, stroke: '#a8805a', 'stroke-width': '0.9', opacity: '.75' })
  }
  const fib = q('k-fibers')
  for (let i = 0; i < 26; i++) {
    const x = rr(70, 130)
    E(fib, 'path', { d: `M${f1(x)} 108 Q${f1(x + rr(-3, 3))} 140 ${f1(x + rr(-4, 4))} ${f1(rr(150, 178))}`, stroke: '#d9bf98', 'stroke-width': f1(rr(0.6, 1.3)), fill: 'none', opacity: '.6' })
  }
  const sp = q('k-speck')
  for (let i = 0; i < 90; i++) E(sp, 'circle', { cx: f1(rr(16, 184)), cy: f1(rr(18, 116)), r: f1(rr(0.4, 1.1)), fill: pick(['#ffb3a2', '#9e2230']), opacity: f1(rr(0.25, 0.5)) })
  const spots = q('k-spots')
  ;[[54, 56, 14, 11], [104, 36, 11, 8], [146, 62, 10, 8], [88, 78, 8, 6], [24, 92, 9, 10], [178, 96, 9, 11], [126, 92, 6, 5], [72, 30, 5, 4], [160, 40, 5, 4]].forEach(([x, y, a, b]) => {
    E(spots, 'ellipse', { cx: x + 1.5, cy: y + 2.5, rx: a, ry: b, fill: '#6a1020', opacity: '.35' })
    E(spots, 'ellipse', { cx: x, cy: y, rx: a, ry: b, fill: 'url(#k-spot)', stroke: '#e2cdb0', 'stroke-width': '1' })
    E(spots, 'ellipse', { cx: x - a * 0.3, cy: y - b * 0.35, rx: a * 0.35, ry: b * 0.22, fill: '#fff', opacity: '.9' })
  })
}

const MOKOMOKO = `<svg viewBox="0 0 200 200" role="img" aria-label="モコモコ"><defs>
<radialGradient id="m-wool" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#eee9f4"/><stop offset="1" stop-color="#bdb2d0"/></radialGradient>
<radialGradient id="m-face" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#6a5c7c"/><stop offset=".6" stop-color="#433856"/><stop offset="1" stop-color="#2a2238"/></radialGradient>
<radialGradient id="m-eye" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#7cc0ff"/><stop offset=".55" stop-color="#2a5a9a"/><stop offset="1" stop-color="#0e1a33"/></radialGradient>
<radialGradient id="m-blush"><stop offset="0" stop-color="#ff9ab4" stop-opacity=".8"/><stop offset="1" stop-color="#ff9ab4" stop-opacity="0"/></radialGradient>
<clipPath id="m-bodyclip"><path id="m-bodyclip-p"/></clipPath>
<filter id="m-b2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>
<filter id="m-b5" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
</defs>
<ellipse cx="100" cy="188" rx="58" ry="8" fill="#1f4a16" opacity=".5" filter="url(#m-b2)"/>
<g class="breathe"><g class="body">
<g fill="url(#m-face)" stroke="#2a2238" stroke-width="3"><rect x="62" y="150" width="14" height="36" rx="7"/><rect x="124" y="150" width="14" height="36" rx="7"/><rect x="84" y="156" width="13" height="32" rx="6.5"/><rect x="104" y="156" width="13" height="32" rx="6.5"/></g>
<path id="m-body" fill="url(#m-wool)" stroke="#6a5a84" stroke-width="3" stroke-linejoin="round"/>
<g clip-path="url(#m-bodyclip)"><g id="m-curls"></g>
<ellipse cx="100" cy="172" rx="80" ry="22" fill="#8a7aa8" opacity=".45" filter="url(#m-b5)"/>
<ellipse cx="70" cy="78" rx="30" ry="14" transform="rotate(-20 70 78)" fill="#fff" opacity=".8" filter="url(#m-b5)"/></g>
<g fill="url(#m-face)" stroke="#2a2238" stroke-width="3" stroke-linejoin="round"><path d="M64 112 Q40 104 34 116 Q46 126 66 122Z"/><path d="M136 112 Q160 104 166 116 Q154 126 134 122Z"/></g>
<path d="M44 114 Q52 113 60 116" stroke="#ff9ab4" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/><path d="M156 114 Q148 113 140 116" stroke="#ff9ab4" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
<path d="M66 104 C66 84 80 78 100 78 C120 78 134 84 134 104 C134 132 120 150 100 150 C80 150 66 132 66 104Z" fill="url(#m-face)" stroke="#2a2238" stroke-width="3"/>
<path id="m-tuft" fill="url(#m-wool)" stroke="#6a5a84" stroke-width="2.6" stroke-linejoin="round"/>
<g class="blink">
<ellipse cx="86" cy="110" rx="9" ry="11" fill="#fff"/><ellipse cx="114" cy="110" rx="9" ry="11" fill="#fff"/>
<ellipse cx="87" cy="112" rx="6.5" ry="8.5" fill="url(#m-eye)"/><ellipse cx="113" cy="112" rx="6.5" ry="8.5" fill="url(#m-eye)"/>
<circle cx="84.5" cy="108" r="2.8" fill="#fff"/><circle cx="110.5" cy="108" r="2.8" fill="#fff"/><circle cx="89" cy="116" r="1.2" fill="#fff"/><circle cx="115" cy="116" r="1.2" fill="#fff"/></g>
<ellipse cx="76" cy="128" rx="9" ry="5" fill="url(#m-blush)"/><ellipse cx="124" cy="128" rx="9" ry="5" fill="url(#m-blush)"/>
<path d="M94 132 Q97 136 100 132 Q103 136 106 132" fill="none" stroke="#f4d6e4" stroke-width="2.4" stroke-linecap="round"/>
<ellipse cx="96" cy="88" rx="10" ry="4" fill="#9a8ab4" opacity=".5"/>
</g></g></svg>`

function decorateMokomoko(root) {
  seed(8)
  const body = tufted(100, 112, 74, 58, -Math.PI / 2, Math.PI * 1.5, 22, 12) + 'Z'
  root.querySelector('#m-body').setAttribute('d', body)
  root.querySelector('#m-bodyclip-p').setAttribute('d', body)
  root.querySelector('#m-tuft').setAttribute('d', tufted(100, 84, 30, 12, Math.PI * 1.02, Math.PI * 1.98, 7, 9) + ' Q100 92 70 84Z')
  const g = root.querySelector('#m-curls')
  for (let i = 0; i < 26; i++) {
    const x = rr(40, 160), y = rr(66, 168), r = rr(5, 9), lit = x + y < 200
    E(g, 'path', { d: `M${f1(x - r)} ${f1(y)} A${f1(r)} ${f1(r)} 0 1 1 ${f1(x + r * 0.6)} ${f1(y + r * 0.6)}`, fill: 'none', stroke: lit ? '#ffffff' : '#cfc4e0', 'stroke-width': '2', 'stroke-linecap': 'round', opacity: lit ? '.9' : '.7' })
  }
}

const KUMAGON = `<svg viewBox="-5 -20 250 240" role="img" aria-label="クマゴン" style="overflow:visible"><defs>
<linearGradient id="b-flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff2a1a" stop-opacity=".9"/><stop offset=".45" stop-color="#ff6a1a" stop-opacity=".6"/><stop offset="1" stop-color="#ffb02a" stop-opacity="0"/></linearGradient>
<linearGradient id="b-flame2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd25a" stop-opacity=".95"/><stop offset=".5" stop-color="#ff8a2a" stop-opacity=".6"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></linearGradient>
<radialGradient id="b-red" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff3a2a" stop-opacity=".5"/><stop offset="1" stop-color="#ff3a2a" stop-opacity="0"/></radialGradient>
<radialGradient id="b-fur" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#d0905a"/><stop offset=".5" stop-color="#9c5c34"/><stop offset="1" stop-color="#5a2c18"/></radialGradient>
<radialGradient id="b-belly" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#fff0d6"/><stop offset=".6" stop-color="#e9bf8f"/><stop offset="1" stop-color="#b98050"/></radialGradient>
<radialGradient id="b-ear" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#f6c4a0"/><stop offset="1" stop-color="#b86a4a"/></radialGradient>
<radialGradient id="b-iris" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#fff2a0"/><stop offset=".5" stop-color="#ffa21c"/><stop offset="1" stop-color="#a8360a"/></radialGradient>
<linearGradient id="b-crown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c0"/><stop offset=".4" stop-color="#f2c75c"/><stop offset=".75" stop-color="#a86e12"/><stop offset="1" stop-color="#e8b84a"/></linearGradient>
<radialGradient id="b-nose" cx=".4" cy=".3" r=".7"><stop offset="0" stop-color="#6a4434"/><stop offset="1" stop-color="#1a0e08"/></radialGradient>
<clipPath id="b-headclip"><path id="b-headclip-p"/></clipPath>
<clipPath id="b-bodyclip"><path id="b-bodyclip-p"/></clipPath>
<filter id="b-b3" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="b-b6" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="6"/></filter>
</defs>
<ellipse class="aura" cx="120" cy="140" rx="125" ry="105" fill="url(#b-red)" opacity=".9"/>
<g id="b-flames"></g>
<ellipse cx="120" cy="216" rx="100" ry="10" fill="#020604" opacity=".65" filter="url(#b-b3)"/>
<g class="breathe"><g class="body">
<path id="b-body" fill="url(#b-fur)"/>
<g clip-path="url(#b-bodyclip)"><g id="b-bodyclumps"></g><path id="b-bellyp" fill="url(#b-belly)"/><g id="b-bellyclumps"></g>
<ellipse cx="192" cy="200" rx="30" ry="50" fill="#2a0e06" opacity=".5" filter="url(#b-b6)"/>
<path d="M42 205 C40 178 56 160 78 150" fill="none" stroke="#a9ccff" stroke-width="5" opacity=".45" filter="url(#b-b3)"/>
<path d="M206 210 C204 190 196 176 184 168" fill="none" stroke="#ff4a2a" stroke-width="6" opacity=".55" filter="url(#b-b3)"/></g>
<path id="b-bodyline" fill="none" stroke="#3a1c0e" stroke-width="3.4" stroke-linejoin="round"/>
<circle cx="70" cy="50" r="24" fill="url(#b-fur)" stroke="#24120a" stroke-width="4"/><circle cx="170" cy="50" r="24" fill="url(#b-fur)" stroke="#24120a" stroke-width="4"/>
<circle cx="70" cy="52" r="12" fill="url(#b-ear)"/><circle cx="170" cy="52" r="12" fill="url(#b-ear)"/>
<path id="b-head" fill="url(#b-fur)"/>
<g clip-path="url(#b-headclip)"><g id="b-headclumps"></g>
<ellipse cx="120" cy="180" rx="80" ry="28" fill="#2a0e06" opacity=".55" filter="url(#b-b6)"/>
<ellipse cx="92" cy="58" rx="30" ry="12" transform="rotate(-18 92 58)" fill="#ffd9a8" opacity=".4" filter="url(#b-b3)"/>
<path d="M58 104 C54 76 70 54 92 44" fill="none" stroke="#a9ccff" stroke-width="5" opacity=".5" filter="url(#b-b3)"/>
<path d="M186 116 C190 130 184 146 172 156" fill="none" stroke="#ff4a2a" stroke-width="5" opacity=".5" filter="url(#b-b3)"/></g>
<path id="b-headline" fill="none" stroke="#3a1c0e" stroke-width="3.4" stroke-linejoin="round"/>
<ellipse cx="120" cy="136" rx="36" ry="27" fill="url(#b-belly)" stroke="#24120a" stroke-width="3.5"/>
<ellipse cx="110" cy="128" rx="14" ry="7" fill="#fff8ea" opacity=".5" filter="url(#b-b3)"/>
<circle cx="97" cy="106" r="11" fill="#ff9a1c" opacity=".45" filter="url(#b-b3)"/><circle cx="143" cy="106" r="11" fill="#ff9a1c" opacity=".45" filter="url(#b-b3)"/>
<g class="blink">
<path d="M82 104 Q96 94 108 108 Q96 116 84 110Z" fill="#fff6e0" stroke="#24120a" stroke-width="3" stroke-linejoin="round"/>
<path d="M158 104 Q144 94 132 108 Q144 116 156 110Z" fill="#fff6e0" stroke="#24120a" stroke-width="3" stroke-linejoin="round"/>
<circle cx="97" cy="106" r="6" fill="url(#b-iris)"/><circle cx="143" cy="106" r="6" fill="url(#b-iris)"/>
<ellipse cx="97.5" cy="106.5" rx="1.8" ry="3.4" fill="#1a0c08"/><ellipse cx="142.5" cy="106.5" rx="1.8" ry="3.4" fill="#1a0c08"/>
<circle cx="95.5" cy="103.5" r="1.6" fill="#fff"/><circle cx="141" cy="103.5" r="1.6" fill="#fff"/></g>
<path d="M72 90 Q92 86 111 101" fill="none" stroke="#24120a" stroke-width="7.5" stroke-linecap="round"/>
<path d="M168 90 Q148 86 129 101" fill="none" stroke="#24120a" stroke-width="7.5" stroke-linecap="round"/>
<path d="M108 120 Q120 112 132 120 Q130 132 120 134 Q110 132 108 120Z" fill="url(#b-nose)"/>
<ellipse cx="115" cy="118.5" rx="4" ry="2" fill="#fff" opacity=".65"/>
<path d="M100 148 Q120 136 140 148 Q132 162 120 162 Q108 162 100 148Z" fill="#4a1014" stroke="#24120a" stroke-width="3" stroke-linejoin="round"/>
<path d="M110 157 Q120 152 130 157 Q124 162 120 162 Q114 162 110 157Z" fill="#e0607a"/>
<path d="M104 146 l5 9 l4 -11z" fill="#fff8ea" stroke="#24120a" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M136 146 l-5 9 l-4 -11z" fill="#fff8ea" stroke="#24120a" stroke-width="1.5" stroke-linejoin="round"/>
<g fill="#e8eef8"><ellipse class="steam" cx="110" cy="132" rx="6" ry="4" style="--dx:-14px"/><ellipse class="steam" cx="130" cy="132" rx="6" ry="4" style="--dx:14px;animation-delay:-1.2s"/></g>
<path id="b-pawL" fill="url(#b-fur)" stroke="#3a1c0e" stroke-width="3.4" stroke-linejoin="round"/>
<path id="b-pawR" fill="url(#b-fur)" stroke="#3a1c0e" stroke-width="3.4" stroke-linejoin="round"/>
<g id="b-pawclumps"></g>
<g fill="#f4ecdc" stroke="#24120a" stroke-width="2" stroke-linejoin="round">
<path d="M34 174 l-6 -12 l11 7z"/><path d="M47 167 l-2 -13 l9 10z"/><path d="M61 168 l3 -12 l4 13z"/>
<path d="M206 174 l6 -12 l-11 7z"/><path d="M193 167 l2 -13 l-9 10z"/><path d="M179 168 l-3 -12 l-4 13z"/></g>
<path d="M84 44 L90 16 L105 33 L120 6 L135 33 L150 16 L156 44 Q120 53 84 44Z" fill="url(#b-crown)" stroke="#4a3008" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M88 40 Q120 47 152 40" fill="none" stroke="#fff6c8" stroke-width="2" opacity=".85"/>
<circle cx="120" cy="31" r="5.5" fill="url(#gRuby)" stroke="#4a3008" stroke-width="2"/>
<circle cx="100" cy="38" r="3.4" fill="url(#gGem)" stroke="#4a3008" stroke-width="1.5"/><circle cx="140" cy="38" r="3.4" fill="url(#gGem)" stroke="#4a3008" stroke-width="1.5"/>
<g fill="url(#b-crown)" stroke="#4a3008" stroke-width="1.2"><circle cx="90" cy="16" r="3.2"/><circle cx="120" cy="6" r="3.6"/><circle cx="150" cy="16" r="3.2"/></g>
<path class="shine" d="M134 22 l1.6 5 5 1.6 -5 1.6 -1.6 5 -1.6 -5 -5 -1.6 5 -1.6z" fill="#fff"/>
</g></g></svg>`

function decorateKumagon(root) {
  seed(13)
  const set = (id, d) => root.querySelector('#' + id).setAttribute('d', d)
  const head = tufted(120, 104, 70, 64, -Math.PI / 2, Math.PI * 1.5, 30, 9, 1.4) + 'Z'
  set('b-head', head)
  set('b-headline', head)
  set('b-headclip-p', head)
  const body = tufted(120, 230, 94, 88, Math.PI, Math.PI * 2, 18, 9) + ' L214 240 L26 240Z'
  set('b-body', body)
  set('b-bodyclip-p', body)
  set('b-bodyline', body)
  set('b-bellyp', tufted(120, 228, 44, 58, Math.PI, Math.PI * 2, 9, 7) + ' L164 240 L76 240Z')
  set('b-pawL', tufted(52, 190, 27, 23, -Math.PI / 2, Math.PI * 1.5, 14, 5) + 'Z')
  set('b-pawR', tufted(188, 190, 27, 23, -Math.PI / 2, Math.PI * 1.5, 14, 5) + 'Z')
  const q = (id) => root.querySelector('#' + id)
  const LIT = '#e0a066', LIT2 = '#f6cf9a', SH = '#4e220e'
  ;[[106, 50, 90], [120, 47, 92], [134, 50, 88]].forEach(([x, y, d]) => clump(q('b-headclumps'), x, y, 18, 6, d, LIT, '.55', LIT2))
  ;[[74, 70, 122], [64, 90, 112], [90, 60, 106]].forEach(([x, y, d]) => clump(q('b-headclumps'), x, y, 20, 6.5, d, LIT, '.5', LIT2))
  ;[[166, 70, 62], [176, 92, 72], [178, 118, 84]].forEach(([x, y, d]) => clump(q('b-headclumps'), x, y, 20, 6.5, d, SH, '.35'))
  ;[[60, 126, 140], [180, 128, 42]].forEach(([x, y, d]) => clump(q('b-headclumps'), x, y, 16, 6, d, SH, '.3'))
  ;[[60, 166, 122], [82, 154, 104], [44, 196, 112]].forEach(([x, y, d]) => clump(q('b-bodyclumps'), x, y, 22, 7, d, LIT, '.45', LIT2))
  ;[[160, 154, 78], [180, 168, 62], [198, 196, 72]].forEach(([x, y, d]) => clump(q('b-bodyclumps'), x, y, 22, 7, d, SH, '.4'))
  ;[[110, 184, 100], [130, 184, 80], [120, 196, 90], [100, 202, 108], [140, 202, 72]].forEach(([x, y, d]) => clump(q('b-bellyclumps'), x, y, 14, 4.5, d, '#fff4e2', '.55'))
  ;[[40, 186, 120], [176, 186, 120]].forEach(([x, y, d]) => clump(q('b-pawclumps'), x, y, 12, 4, d, LIT2, '.45'))
  const fl = q('b-flames')
  const flame = (g, h, w, fill) =>
    E(g, 'path', {
      class: 'flick',
      style: `animation-delay:${f1(-rr(0, 0.6))}s;animation-duration:${f1(rr(0.4, 0.8))}s`,
      d: `M${f1(-w)} 0 C${f1(-w * 1.1)} ${f1(-h * 0.45)} ${f1(-w * 0.2)} ${f1(-h * 0.62)} ${f1(rr(-3, 3))} ${f1(-h)} C${f1(w * 0.25)} ${f1(-h * 0.62)} ${f1(w * 1.1)} ${f1(-h * 0.45)} ${f1(w)} 0Z`,
      fill,
    })
  for (const [n, k, fill] of [[30, 1, 'url(#b-flame)'], [24, 0.55, 'url(#b-flame2)']]) {
    for (let i = 0; i < n; i++) {
      const deg = 165 + (i / (n - 1)) * 210 + rr(-4, 4), a = (deg * Math.PI) / 180
      const g = E(fl, 'g', { transform: `translate(${f1(120 + Math.cos(a) * 88)} ${f1(132 + Math.sin(a) * 86)}) rotate(${f1(deg + 90)})` })
      flame(g, rr(26, 50) * k * (Math.sin(a) < -0.6 ? 0.8 : 1), rr(9, 15) * k, fill)
    }
  }
}

/** 戦闘の背景（画像生成の試し）。y は 画像の たての 見せる位置（%） */
export const BACKDROP = {
  forest: { img: 'assets/bg-battle-forest.jpg', y: 40 },
  // ボス戦：同じ絵を 夕やみの 色に する（ボス用の背景が できるまでの 代わり）
  forestBoss: { img: 'assets/bg-battle-forest.jpg', y: 40, tint: 'dusk' },
}

export const MONSTER_ART = {
  // 画像生成で作った絵（試し）。svg の代わりに img を使う
  // blink：目を とじた絵。eyes の だ円（%）の 中だけを 一瞬 かさねる
  kinokon: { img: 'assets/kinokon.png', blink: 'assets/kinokon-blink.png', eyes: [55.6, 47.2, 22, 12], w: 594, h: 720 },
  kinokonSvg: { svg: KINOKON, decorate: decorateKinokon, w: 200, h: 200 },
  mokomoko: { svg: MOKOMOKO, decorate: decorateMokomoko, w: 200, h: 200 },
  // ボス：腕のない絵を 土台にし、元の絵から 腕だけを 切りぬいて 肩を 軸に 動かす（座標は 753×800 の 画像の 座標）
  kumagon: {
    img: 'assets/kumagon-noarms.png', full: 'assets/kumagon.png', blink: 'assets/kumagon-blink.png', eyes: [53.5, 15.6, 10.5, 4.6], w: 753, h: 800,
    arms: [
      { side: 'l', pivot: [262, 330], poly: [[0, 196], [140, 196], [200, 296], [268, 312], [280, 400], [266, 482], [175, 490], [100, 480], [30, 450], [0, 390]] },
      { side: 'r', pivot: [530, 330], poly: [[753, 196], [612, 196], [553, 296], [522, 312], [512, 400], [528, 482], [620, 490], [705, 480], [753, 440]] },
    ],
  },
  kumagonSvg: { svg: KUMAGON, decorate: decorateKumagon, w: 250, h: 240 },
}

/* ---------- ジャンルのアイコン（24×24、線の絵） ---------- */
const I = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="gi">${body}</svg>`
export const GENRE_ICON = {
  ikimono: I('<ellipse cx="12" cy="15.5" rx="5" ry="4.2"/><ellipse cx="6" cy="9.5" rx="2" ry="2.6"/><ellipse cx="10" cy="6" rx="2" ry="2.6"/><ellipse cx="14.5" cy="6" rx="2" ry="2.6"/><ellipse cx="18.5" cy="9.5" rx="2" ry="2.6"/>'),
  rika: I('<path d="M9 3h6M10 3v6l-5.2 9.2A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-2.8L14 9V3" class="o"/><path d="M7 16h10l1.6 2.8a1 1 0 0 1-.9 1.2H6.3a1 1 0 0 1-.9-1.2Z"/>'),
  chiri: I('<circle cx="12" cy="12" r="8.5" class="o"/><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17" class="o"/>'),
  rekishi: I('<path d="M3 6.5Q12 4 21 6.5" class="o w"/><path d="M5 10h14M7 6.5V21M17 6.5V21" class="o w"/>'),
  sansu: I('<path d="M6 4v6M3 7h6M15 7h6M4 15l4 4M8 15l-4 4M15 15h6M15 19h6" class="o w"/>'),
  kotoba: I('<path d="M12 6C9 4 5 4 3 5v14c2-1 6-1 9 1 3-2 7-2 9-1V5c-2-1-6-1-9 1Zm0 0v14" class="o"/>'),
  eigo: I('<path d="M3 19 7.5 5h1L13 19M4.8 14h6.4" class="o w"/><path d="M15 9.5h3.5a2.5 2.5 0 0 1 0 5H15Zm0 5h4a2.5 2.5 0 0 1 0 5h-4Z" class="o"/>'),
  tabemono: I('<path d="M12 3.5c3 0 9 9.5 8 14-.4 2-2.5 3-8 3s-7.6-1-8-3c-1-4.5 5-14 8-14Z" class="o"/><rect x="8" y="14" width="8" height="6.5" rx="1"/>'),
  sports: I('<circle cx="12" cy="12" r="8.5" class="o"/><path d="m12 8 3.3 2.4-1.3 3.9h-4l-1.3-3.9Z"/><path d="M12 8V3.5M15.3 10.4l4.3-1.4M14 14.3l2.6 3.7M10 14.3 7.4 18M8.7 10.4 4.4 9" class="o"/>'),
  norimono: I('<rect x="5" y="3.5" width="14" height="14" rx="3" class="o"/><path d="M7.5 6.5h9v5h-9Z"/><circle cx="8.5" cy="14.5" r="1.2"/><circle cx="15.5" cy="14.5" r="1.2"/><path d="m8 17.5-2.5 3M16 17.5l2.5 3" class="o"/>'),
  geijutsu: I('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2-1 1.5-2.2-.6-1.4.3-2.8 1.8-2.8H17a3.5 3.5 0 0 0 3.5-3.5c0-4.7-3.8-8.5-8.5-8.5Z" class="o"/><circle cx="7.5" cy="11" r="1.4"/><circle cx="10" cy="7.3" r="1.4"/><circle cx="14.5" cy="7.3" r="1.4"/><circle cx="17" cy="11" r="1.4"/>'),
  nazonazo: I('<path d="M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.5 14.5c-.8.6-1.5 1.6-1.5 2.5h-4c0-.9-.7-1.9-1.5-2.5Z" class="o"/><path d="M12 7.5v3" class="o w"/>'),
}

/* ---------- 共通の窓の飾り ---------- */
export const CORNER = '<svg class="cn" viewBox="0 0 40 40" aria-hidden="true"><path d="M3 37 V12 Q3 3 12 3 H37" fill="none" stroke="url(#gGold)" stroke-width="2.6"/><path d="M8 34 V14 Q8 8 14 8 H34" fill="none" stroke="#c9963f" stroke-width="1" opacity=".8"/><path d="M13 13 C21 11 24 21 18 23 C14 24 12.5 19 16 18" fill="none" stroke="url(#gGold)" stroke-width="1.8" stroke-linecap="round"/><path d="M22 4 C26 9 30 9 34 6" fill="none" stroke="url(#gGold)" stroke-width="1.4" stroke-linecap="round"/><path d="M4 22 C9 26 9 30 6 34" fill="none" stroke="url(#gGold)" stroke-width="1.4" stroke-linecap="round"/><path class="gem" d="M6 0 L12 6 L6 12 L0 6Z" fill="url(#gGem)" stroke="#3a2608" stroke-width="1"/></svg>'
export const CREST = '<svg class="crest" viewBox="0 0 96 20" aria-hidden="true"><path d="M4 12 Q20 2 38 9 L48 4 L58 9 Q76 2 92 12 Q74 8 60 13 L48 19 L36 13 Q22 8 4 12Z" fill="url(#gGold)" stroke="#5a3a0e" stroke-width="1"/><path class="gem" d="M48 3 L54 10 L48 17 L42 10Z" fill="url(#gGem)" stroke="#3a2608" stroke-width="1"/></svg>'
export function decorateWindows(root) {
  root.querySelectorAll('.win:not([data-deco])').forEach((w) => {
    w.dataset.deco = '1'
    for (const c of ['tl', 'tr', 'bl', 'br']) w.insertAdjacentHTML('beforeend', CORNER.replace('class="cn"', `class="cn ${c}"`))
  })
}
