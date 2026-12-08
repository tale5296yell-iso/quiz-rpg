// フィールドの一人称の景色：森の道を奥へ進む。区間ごとに景色を変える
import { cluster, E, f1, fern, grass, pick, pine, rr, seed } from './art.js'

export const VW = 375, VH = 560, HZ = 196
/** 区間ごとの景色（0 入口、1〜4 くさむら、4 のあとは ボスの手前） */
export const SCENES = [
  { kind: 'entrance', bend: -0.5, seed: 61 },
  { kind: 'meadow', bend: 0.6, seed: 62 },
  { kind: 'stream', bend: -0.3, seed: 63 },
  { kind: 'rocks', bend: 0.45, seed: 64 },
  { kind: 'dark', bend: 0.25, seed: 65 },
  { kind: 'boss', bend: 0, seed: 66 },
]

const defs = (p, night) => `<defs>
<linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1">${night ? '<stop offset="0" stop-color="#0b1228"/><stop offset=".55" stop-color="#2a2650"/><stop offset="1" stop-color="#4a3a6a"/>' : '<stop offset="0" stop-color="#cfe8c2"/><stop offset=".5" stop-color="#f4f4d2"/><stop offset="1" stop-color="#c4dc9a"/>'}</linearGradient>
<radialGradient id="${p}glow" cx="${night ? '.5' : '.3'}" cy="${night ? '.36' : '.08'}" r=".7"><stop offset="0" stop-color="${night ? '#ff5a4a' : '#fffbe2'}" stop-opacity="${night ? '.5' : '.95'}"/><stop offset="1" stop-color="${night ? '#ff5a4a' : '#fff3c0'}" stop-opacity="0"/></radialGradient>
<linearGradient id="${p}haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${night ? '#9a8ac8' : '#f4f6dc'}" stop-opacity="0"/><stop offset=".6" stop-color="${night ? '#9a8ac8' : '#f4f6dc'}" stop-opacity="${night ? '.35' : '.6'}"/><stop offset="1" stop-color="${night ? '#9a8ac8' : '#f4f6dc'}" stop-opacity="0"/></linearGradient>
<linearGradient id="${p}ground" x1="0" y1="0" x2="0" y2="1">${night ? '<stop offset="0" stop-color="#2a3a3a"/><stop offset="1" stop-color="#0e1a14"/>' : '<stop offset="0" stop-color="#a3d06e"/><stop offset=".35" stop-color="#77ad4c"/><stop offset="1" stop-color="#3a6a2c"/>'}</linearGradient>
<linearGradient id="${p}path" x1="0" y1="0" x2="0" y2="1">${night ? '<stop offset="0" stop-color="#6a5a6a"/><stop offset="1" stop-color="#3a2e30"/>' : '<stop offset="0" stop-color="#f0e0b0"/><stop offset=".5" stop-color="#d8b880"/><stop offset="1" stop-color="#a87e48"/>'}</linearGradient>
<linearGradient id="${p}bark" x1="0" y1="0" x2="1" y2="0">${night ? '<stop offset="0" stop-color="#1a1420"/><stop offset=".4" stop-color="#3a3040"/><stop offset="1" stop-color="#0e0a12"/>' : '<stop offset="0" stop-color="#4a3826"/><stop offset=".35" stop-color="#7d6243"/><stop offset=".6" stop-color="#6a5238"/><stop offset="1" stop-color="#2e2318"/>'}</linearGradient>
<linearGradient id="${p}ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe0" stop-opacity=".7"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></linearGradient>
<linearGradient id="${p}water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bff0fa"/><stop offset=".5" stop-color="#5ab4dc"/><stop offset="1" stop-color="#2a7ab0"/></linearGradient>
<linearGradient id="${p}plank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0b070"/><stop offset="1" stop-color="#9a6a34"/></linearGradient>
<linearGradient id="${p}board" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8c080"/><stop offset=".6" stop-color="#c08a4a"/><stop offset="1" stop-color="#8a5a2a"/></linearGradient>
<radialGradient id="${p}red" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff3a2a" stop-opacity=".7"/><stop offset="1" stop-color="#ff3a2a" stop-opacity="0"/></radialGradient>
<radialGradient id="${p}vig" cx=".5" cy=".42" r=".75"><stop offset=".55" stop-color="${night ? '#03060f' : '#0a2210'}" stop-opacity="0"/><stop offset="1" stop-color="${night ? '#03060f' : '#0a2210'}" stop-opacity="${night ? '.8' : '.55'}"/></radialGradient>
<filter id="${p}b1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="${p}b4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
</defs>`

/** 道の中心線（t=0 が手前、t=1 が地平線）と、その深さでの道の幅 */
function road(bend) {
  const P0 = [188, VH + 40], P1 = [188 + bend * 110, 380], P2 = [188 + bend * 26, HZ + 2]
  return (t) => {
    const u = 1 - t
    const x = u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0], y = u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1]
    return { x, y, w: 300 * u ** 1.35 + 10, s: (300 * u ** 1.35 + 10) / 310 }
  }
}

/** 景色を描く。p は id の頭（2枚を重ねるので別にする）。返り値は くさむら・ボスの位置 */
export function drawScene(svg, k, opt = {}) {
  const sc = SCENES[k], p = opt.prefix ?? 'a'
  const night = sc.kind === 'dark' || sc.kind === 'boss'
  const R = road(sc.bend)
  seed(sc.seed)
  svg.innerHTML = defs(p, night)
  const out = {}
  E(svg, 'rect', { width: VW, height: VH, fill: `url(#${p}sky)` })
  if (night) {
    const st = E(svg, 'g', { fill: '#fff' })
    for (let i = 0; i < 40; i++) E(st, 'circle', { class: rr(0, 1) < 0.4 ? 'tw' : '', cx: f1(rr(0, VW)), cy: f1(rr(0, 140)), r: f1(rr(0.4, 1.3)), opacity: f1(rr(0.4, 1)) })
  }
  E(svg, 'rect', { width: VW, height: VH, fill: `url(#${p}glow)` })
  // 地平線の森の壁（遠いほど かすむ）
  const far = E(svg, 'g')
  if (night) {
    E(far, 'path', { d: `M0 ${HZ - 30} L40 ${HZ - 60} L80 ${HZ - 44} L130 ${HZ - 80} L180 ${HZ - 50} L232 ${HZ - 72} L290 ${HZ - 46} L340 ${HZ - 66} L375 ${HZ - 50} V${HZ + 10} H0Z`, fill: '#2a2a50' })
    for (let x = -10; x < 395; x += 14) pine(far, x + rr(-4, 4), HZ + 6, rr(50, 90), rr(22, 32), '#1b2034', '#262c46', null)
  } else {
    for (let x = -10; x < 395; x += 18) {
      const y = HZ - rr(40, 90)
      E(far, 'rect', { x: f1(x - 2), y: f1(y), width: 4, height: f1(HZ - y + 6), fill: '#a8c9a2' })
      cluster(far, x + rr(-4, 4), y, rr(18, 28), ['#a4cba3', '#b3d6b0', '#c6e2bf', '#d8ecd0'], 6)
    }
  }
  E(svg, 'rect', { x: 0, y: HZ - 70, width: VW, height: 100, fill: `url(#${p}haze)` })
  if (sc.kind === 'boss') {
    // 道の先の ボスの すみか（大きな うろの木と赤い目）
    const L = E(svg, 'g', { transform: `translate(${f1(R(1).x)} ${HZ + 4})` })
    E(L, 'ellipse', { cx: 0, cy: -40, rx: 110, ry: 80, fill: `url(#${p}red)`, class: 'pulse' })
    E(L, 'path', { d: 'M-34 4 Q-28 -40 -40 -84 Q-18 -104 0 -100 Q22 -106 40 -86 Q28 -40 36 4Z', fill: `url(#${p}bark)`, stroke: '#05030a', 'stroke-width': '2' })
    for (let i = 0; i < 6; i++) E(L, 'path', { d: `M${-24 + i * 9} 0 Q${-28 + i * 10} -40 ${-26 + i * 10} -86`, stroke: '#05030a', 'stroke-width': '1.2', fill: 'none', opacity: '.6' })
    for (const [dx, d] of [[-46, -1], [46, 1], [-24, -0.5], [26, 0.5]]) E(L, 'path', { d: `M${dx * 0.4} -6 Q${dx} -2 ${dx * 1.5} 4`, stroke: '#1a1420', 'stroke-width': '8', fill: 'none', 'stroke-linecap': 'round' })
    E(L, 'path', { d: 'M-16 2 Q-18 -30 0 -38 Q18 -30 16 2Z', fill: '#020104' })
    E(L, 'ellipse', { cx: -6, cy: -20, rx: 4, ry: 2.6, fill: '#ff3a3a', class: 'eyes' })
    E(L, 'ellipse', { cx: 6, cy: -20, rx: 4, ry: 2.6, fill: '#ff3a3a', class: 'eyes' })
    for (const [x, y, r] of [[-56, -110, 40], [56, -112, 40], [0, -136, 52]]) cluster(L, x, y, r, ['#0e0818', '#1e1430', '#30264c', '#5a4a80'], 14)
    out.lair = { x: R(1).x, y: HZ - 20 }
  }
  // 地面と道
  E(svg, 'rect', { x: 0, y: HZ, width: VW, height: VH - HZ, fill: `url(#${p}ground)` })
  const ground = E(svg, 'g')
  for (let i = 0; i < 140; i++) {
    const y = HZ + (VH - HZ) * rr(0, 1) ** 1.6
    E(ground, 'ellipse', { cx: f1(rr(0, VW)), cy: f1(y), rx: f1(1 + ((y - HZ) / 300) * 8), ry: f1(0.6 + ((y - HZ) / 300) * 3), fill: night ? pick(['#1d3d2a', '#2f4a3c', '#14301f']) : pick(['#5f9a3e', '#8cc45c', '#4c8434', '#a9d775']), opacity: '.55' })
  }
  const L = [], Rr = []
  for (let i = 0; i <= 40; i++) {
    const q = R(i / 40)
    L.push([q.x - q.w / 2, q.y])
    Rr.push([q.x + q.w / 2, q.y])
  }
  const poly = 'M' + L.concat(Rr.reverse()).map((q) => f1(q[0]) + ' ' + f1(q[1])).join(' L') + 'Z'
  E(svg, 'path', { d: poly, fill: night ? '#1a1418' : '#6a5230', opacity: '.5', transform: 'translate(0 3)', filter: `url(#${p}b1)` })
  E(svg, 'path', { d: poly, fill: `url(#${p}path)` })
  // わだちと小石（遠いほど小さく）
  const rut = E(svg, 'g', { opacity: night ? '.4' : '.6' })
  for (const side of [-0.22, 0.22]) {
    let d = ''
    for (let i = 0; i <= 30; i++) {
      const q = R(i / 30)
      d += (i ? ' L' : 'M') + f1(q.x + side * q.w) + ' ' + f1(q.y)
    }
    E(rut, 'path', { d, stroke: night ? '#2a2028' : '#a8824a', 'stroke-width': '3', fill: 'none', 'stroke-dasharray': '30 12 18 10' })
  }
  for (let i = 0; i < 40; i++) {
    const t = rr(0, 0.96), q = R(t), x = q.x + rr(-0.45, 0.45) * q.w
    E(svg, 'ellipse', { cx: f1(x), cy: f1(q.y), rx: f1(1 + q.s * 6), ry: f1(0.6 + q.s * 3), fill: night ? '#3a3036' : '#a58457' })
    E(svg, 'ellipse', { cx: f1(x - q.s), cy: f1(q.y - q.s), rx: f1(0.5 + q.s * 3), ry: f1(0.3 + q.s * 1.5), fill: night ? '#6a5a6a' : '#f4e6c0', opacity: '.8' })
  }
  // 道のふちの草
  const edge = E(svg, 'g')
  for (let i = 0; i < 36; i++) {
    const t = (i / 36) * 0.97, q = R(t)
    for (const side of [-1, 1]) grass(edge, q.x + side * (q.w / 2) - 6 * q.s - 2, q.x + side * (q.w / 2) + 6 * q.s + 2, q.y - 1, q.y + 2, 3, night ? ['#1f4a32', '#2c5e3e', '#173a26'] : ['#5a9a3c', '#78b450', '#9ad06a'], 4 + q.s * 26)
  }
  // 区間ごとの目印
  if (sc.kind === 'stream') {
    const t = 0.7, q = R(t), h = 8 + q.s * 26
    let top = 'M-10 ' + f1(q.y - h / 2), bot = ''
    for (let x = 0; x <= VW + 20; x += 25) top += ` Q${x + 12} ${f1(q.y - h / 2 + (x % 50 ? 3 : -3))} ${x + 25} ${f1(q.y - h / 2)}`
    bot = ` L${VW + 20} ${f1(q.y + h / 2)} L-10 ${f1(q.y + h / 2)}Z`
    E(svg, 'path', { d: top + bot, fill: `url(#${p}water)`, stroke: '#6a8a5a', 'stroke-width': '1.5' })
    for (let k2 = 0; k2 < 8; k2++) E(svg, 'path', { class: 'flow', d: `M${f1(rr(0, VW))} ${f1(q.y + rr(-h / 4, h / 4))} h${f1(rr(10, 24))}`, stroke: '#ffffff', 'stroke-width': '1.4', 'stroke-dasharray': '6 10', opacity: '.8' })
    // 橋
    const a = R(t - 0.05), b = R(t + 0.05)
    E(svg, 'path', { d: `M${f1(a.x - a.w * 0.42)} ${f1(a.y)} L${f1(b.x - b.w * 0.42)} ${f1(b.y - 2)} L${f1(b.x + b.w * 0.42)} ${f1(b.y - 2)} L${f1(a.x + a.w * 0.42)} ${f1(a.y)}Z`, fill: `url(#${p}plank)`, stroke: '#4a2a10', 'stroke-width': '1' })
    for (let j = 1; j < 6; j++) {
      const c = R(t - 0.05 + (j / 6) * 0.1)
      E(svg, 'path', { d: `M${f1(c.x - c.w * 0.42)} ${f1(c.y)} H${f1(c.x + c.w * 0.42)}`, stroke: '#6a4220', 'stroke-width': '1' })
    }
    for (const side of [-1, 1]) {
      E(svg, 'path', { d: `M${f1(a.x + side * a.w * 0.44)} ${f1(a.y)} V${f1(a.y - 14 * a.s - 6)} M${f1(b.x + side * b.w * 0.44)} ${f1(b.y)} V${f1(b.y - 10 * b.s - 4)} M${f1(a.x + side * a.w * 0.44)} ${f1(a.y - 12 * a.s - 5)} L${f1(b.x + side * b.w * 0.44)} ${f1(b.y - 9 * b.s - 3)}`, stroke: '#7a4a22', 'stroke-width': '2', 'stroke-linecap': 'round' })
    }
  }
  if (sc.kind === 'meadow') {
    const fl = E(svg, 'g')
    for (let i = 0; i < 70; i++) {
      const t = rr(0.02, 0.9), q = R(t), side = rr(0, 1) < 0.5 ? -1 : 1, x = q.x + side * (q.w / 2 + rr(6, 120) * (q.s + 0.2)), r = 0.8 + q.s * 4.4, c = pick(['#ffffff', '#ffd6e4', '#fff3a0', '#cfe4ff', '#ffb0c8'])
      for (let j = 0; j < 5; j++) E(fl, 'circle', { cx: f1(x + Math.cos(j * 1.257) * r), cy: f1(q.y + Math.sin(j * 1.257) * r * 0.7), r: f1(r * 0.8), fill: c })
      E(fl, 'circle', { cx: f1(x), cy: f1(q.y), r: f1(r * 0.6), fill: '#ffbf3a' })
    }
    for (const [x, y, c] of [[110, 250, '#ffe060'], [270, 230, '#ffffff']]) {
      const b = E(svg, 'g', { class: 'fly' })
      E(E(b, 'g', { class: 'wing' }), 'path', { d: `M${x} ${y} q-6 -6 -8 0 q1 5 8 0 q6 -6 8 0 q-1 5 -8 0Z`, fill: c, stroke: '#5a4a1a', 'stroke-width': '.6' })
    }
  }
  if (sc.kind === 'rocks') {
    for (const [t, side, sz] of [[0.62, -1, 40], [0.5, 1, 56], [0.8, 1, 24]]) {
      const q = R(t), x = q.x + side * (q.w / 2 + sz * 0.9), y = q.y, s = sz * (q.s + 0.25)
      E(svg, 'ellipse', { cx: f1(x + s * 0.2), cy: f1(y), rx: f1(s * 1.2), ry: f1(s * 0.25), fill: '#1a3a14', opacity: '.35' })
      E(svg, 'path', { d: `M${f1(x - s)} ${f1(y)} Q${f1(x - s * 1.05)} ${f1(y - s * 0.9)} ${f1(x - s * 0.2)} ${f1(y - s * 1.05)} Q${f1(x + s * 0.9)} ${f1(y - s * 0.95)} ${f1(x + s)} ${f1(y)}Z`, fill: '#8a8676', stroke: '#3a3830', 'stroke-width': '1.2' })
      E(svg, 'path', { d: `M${f1(x - s * 0.9)} ${f1(y - s * 0.3)} Q${f1(x - s * 0.9)} ${f1(y - s * 0.9)} ${f1(x - s * 0.2)} ${f1(y - s)} Q${f1(x + s * 0.4)} ${f1(y - s * 0.98)} ${f1(x + s * 0.6)} ${f1(y - s * 0.8)} Q${f1(x)} ${f1(y - s * 0.7)} ${f1(x - s * 0.9)} ${f1(y - s * 0.3)}Z`, fill: '#5aa04a' })
      E(svg, 'path', { d: `M${f1(x - s * 0.6)} ${f1(y - s * 0.85)} Q${f1(x - s * 0.2)} ${f1(y - s * 1.0)} ${f1(x + s * 0.2)} ${f1(y - s * 0.95)}`, stroke: '#a8dc78', 'stroke-width': f1(1 + s * 0.05), fill: 'none', 'stroke-linecap': 'round' })
      E(svg, 'path', { d: `M${f1(x + s * 0.4)} ${f1(y - s * 0.5)} l${f1(s * 0.2)} ${f1(s * 0.3)} M${f1(x - s * 0.3)} ${f1(y - s * 0.2)} l${f1(s * 0.15)} ${f1(s * 0.2)}`, stroke: '#3a3830', 'stroke-width': '1', opacity: '.6' })
    }
    const ring = R(0.58)
    for (let j = 0; j < 7; j++) {
      const a = (j / 7) * Math.PI * 2, x = ring.x - ring.w * 0.9 + Math.cos(a) * 26 * (ring.s + 0.3), y = ring.y + Math.sin(a) * 6 * (ring.s + 0.3), k2 = (ring.s + 0.3) * 1.2
      E(svg, 'rect', { x: f1(x - 2 * k2), y: f1(y - 8 * k2), width: f1(4 * k2), height: f1(8 * k2), rx: 1.5, fill: '#f2e2c4' })
      E(svg, 'path', { d: `M${f1(x - 7 * k2)} ${f1(y - 7 * k2)} Q${f1(x)} ${f1(y - 18 * k2)} ${f1(x + 7 * k2)} ${f1(y - 7 * k2)}Z`, fill: '#d9573e', stroke: '#6a0a10', 'stroke-width': '.6' })
      E(svg, 'circle', { cx: f1(x - 2 * k2), cy: f1(y - 11 * k2), r: f1(1.3 * k2), fill: '#fff4e4' })
    }
  }
  // くさむら（モンスターが ひそむ）。木より奥なので先に置く
  if (opt.bush) {
    // 道の わきの こんもりした しげみ。すき間から 目が のぞく
    const bt = sc.kind === 'stream' ? 0.56 : 0.7, q = R(bt), s = q.s * 1.5 + 0.14
    const bx = q.x + (sc.bend >= 0 ? -1 : 1) * q.w * 0.22
    const g = E(svg, 'g', { class: 'bush near', transform: `translate(${f1(bx)} ${f1(q.y + 2)})` })
    const pal = night ? ['#0a1610', '#14261c', '#20382a', '#3c5c48'] : ['#1e5426', '#2e7034', '#4a9a44', '#9ad46c']
    E(g, 'ellipse', { cx: f1(6 * s), cy: 0, rx: f1(66 * s), ry: f1(10 * s), fill: '#0a1a0c', opacity: '.4' })
    cluster(g, -26 * s, -30 * s, 30 * s, pal, 7)
    cluster(g, 26 * s, -30 * s, 30 * s, pal, 7)
    cluster(g, 0, -44 * s, 34 * s, pal, 8)
    // 目の まわりの かげ
    E(g, 'ellipse', { cx: 0, cy: f1(-30 * s), rx: f1(22 * s), ry: f1(11 * s), fill: night ? '#050a08' : '#0c2412' })
    for (const ex of [-9, 9]) {
      E(g, 'ellipse', { cx: f1(ex * s), cy: f1(-30 * s), rx: f1(5 * s), ry: f1(3.6 * s), fill: '#fff6a0', class: 'eyes' })
      E(g, 'circle', { cx: f1((ex + 1) * s), cy: f1(-30.4 * s), r: f1(1.7 * s), fill: '#2a1a00' })
    }
    // 手前の ながい くさ
    const blade = (x0, h, lean, c) => E(g, 'path', { d: `M${f1(x0 - 3.5 * s)} 0 Q${f1(x0 + lean * 0.3)} ${f1(-h * 0.55)} ${f1(x0 + lean)} ${f1(-h)} Q${f1(x0 + lean * 0.2 + 1.2 * s)} ${f1(-h * 0.45)} ${f1(x0 + 3.5 * s)} 0Z`, fill: c })
    for (let j = 0; j < 20; j++) blade((-58 + j * 6.2) * s, (16 + ((j * 7) % 13)) * s, (j % 2 ? 6 : -6) * s, j % 3 ? pal[2] : pal[3])
    if (!night) for (const [fx, fy, c] of [[-44, -40, '#fff'], [-20, -62, '#ffd6e4'], [30, -52, '#fff'], [46, -30, '#ffd6e4'], [10, -70, '#fff']]) E(g, 'circle', { cx: f1(fx * s), cy: f1(fy * s), r: f1(2.2 * s), fill: c })
    out.bush = { x: bx, y: q.y - 66 * s }
  }
  // くさむらの あるなしで 木の ならびが 変わらないように、ここで 乱数を そろえる
  seed(sc.seed * 7 + 1)
  // 両側の木と茂み（奥から手前へ重ねる）
  const leafPal = night ? ['#0e0818', '#1e1830', '#2e2848', '#4a4070'] : ['#1f5028', '#2e6e38', '#4a924a', '#8cc86a']
  const bushPal = night ? ['#0c1a14', '#16281e', '#22382a', '#3a5a4a'] : ['#2a6a2e', '#3e8a3c', '#62ac4c', '#a8dc78']
  const items = []
  for (const side of [-1, 1]) {
    for (const t0 of [0.95, 0.89, 0.8, 0.66, 0.44, 0.16]) {
      const t = t0 + rr(-0.02, 0.02), q = R(t)
      items.push({ k: 'tree', t, side, x: q.x + side * (q.w / 2 + (30 + rr(0, 70)) * (q.s * 1.6 + 0.1)), y: q.y, s: q.s, wv: t < 0.5 ? rr(1.4, 2.1) : rr(0.8, 1.3) })
    }
    for (const t0 of [0.9, 0.76, 0.6, 0.38]) {
      const t = t0 + rr(-0.02, 0.02), q = R(t)
      items.push({ k: 'bush', t, side, x: q.x + side * (q.w / 2 + rr(8, 40) * (q.s * 1.6 + 0.1)), y: q.y, s: q.s })
    }
  }
  items.sort((a, b) => b.t - a.t)
  const tg = E(svg, 'g')
  const bands = [[0.84, 0.34], [0.7, 0.24], [0.52, 0.14]]
  let bi = 0
  for (const it of items) {
    while (bi < bands.length && it.t < bands[bi][0]) {
      E(tg, 'rect', { width: VW, height: f1(R(bands[bi][0]).y + 3), fill: night ? '#3a3060' : '#eef4d8', opacity: bands[bi][1] })
      bi++
    }
    const s = it.s * 1.3 + 0.07
    if (it.k === 'bush') {
      const r = 46 * s + 5
      E(tg, 'ellipse', { cx: f1(it.x + r * 0.2), cy: f1(it.y + 1), rx: f1(r * 1.1), ry: f1(r * 0.18), fill: '#0a1a0c', opacity: '.35' })
      cluster(tg, it.x, it.y - r * 0.45, r, bushPal, 9)
      if (!night && rr(0, 1) < 0.5) for (let j2 = 0; j2 < 4; j2++) E(tg, 'circle', { cx: f1(it.x + rr(-0.6, 0.6) * r), cy: f1(it.y - r * rr(0.2, 0.8)), r: f1(1 + r * 0.05), fill: pick(['#ffffff', '#ffd6e4', '#ff6a6a']) })
      continue
    }
    if (night && it.t > 0.6) {
      pine(tg, it.x, it.y + 2, 240 * s + 40, 110 * s + 16, '#132a2a', '#1f403c', '#8fb8d8')
      continue
    }
    const w = (34 * s + 3) * it.wv, top = -40
    E(tg, 'ellipse', { cx: f1(it.x + w * 0.5), cy: f1(it.y + 1), rx: f1(w * 1.4), ry: f1(w * 0.22), fill: '#0a1a0c', opacity: '.4' })
    const fl = w * 0.5
    E(tg, 'path', { d: `M${f1(it.x - w * 0.42)} ${f1(top)} L${f1(it.x - w * 0.5)} ${f1(it.y - fl)} Q${f1(it.x - w * 0.56)} ${f1(it.y - fl * 0.25)} ${f1(it.x - w * 0.98)} ${f1(it.y + 1)} L${f1(it.x + w * 0.98)} ${f1(it.y + 1)} Q${f1(it.x + w * 0.56)} ${f1(it.y - fl * 0.25)} ${f1(it.x + w * 0.5)} ${f1(it.y - fl)} L${f1(it.x + w * 0.42)} ${f1(top)}Z`, fill: `url(#${p}bark)` })
    E(tg, 'path', { d: `M${f1(it.x + w * 0.08)} ${f1(top)} L${f1(it.x + w * 0.12)} ${f1(it.y - fl)} Q${f1(it.x + w * 0.3)} ${f1(it.y - fl * 0.2)} ${f1(it.x + w * 0.98)} ${f1(it.y + 1)} L${f1(it.x + w * 0.5)} ${f1(it.y - fl)} L${f1(it.x + w * 0.42)} ${f1(top)}Z`, fill: '#000', opacity: '.28' })
    if (w > 6) {
      for (let j2 = 0; j2 < 4; j2++) {
        const u = -0.3 + j2 * 0.2 + rr(-0.05, 0.05)
        let d = ''
        for (let y = top; y < it.y - fl; y += 14) d += (d ? ' L' : 'M') + f1(it.x + u * w + rr(-0.06, 0.06) * w) + ' ' + f1(y)
        E(tg, 'path', { d, stroke: night ? '#05030a' : '#2a1d12', 'stroke-width': f1(Math.max(0.6, w * 0.05)), fill: 'none', opacity: '.45' })
      }
      if (!night) E(tg, 'path', { d: `M${f1(it.x - w * 0.34)} ${f1(top)} L${f1(it.x - w * 0.4)} ${f1(it.y - fl)}`, stroke: '#c8a878', 'stroke-width': f1(Math.max(0.6, w * 0.06)), opacity: '.45' })
      if (!night && it.t < 0.75) E(tg, 'path', { d: `M${f1(it.x - w * 0.5)} ${f1(it.y - fl * 0.6)} Q${f1(it.x - w * 0.2)} ${f1(it.y - fl * 1.6)} ${f1(it.x + w * 0.1)} ${f1(it.y - fl * 0.4)}`, stroke: '#5a9a3a', 'stroke-width': f1(w * 0.12), fill: 'none', opacity: '.6', 'stroke-linecap': 'round' })
    }
    if (it.t > 0.8) cluster(tg, it.x + rr(-6, 6), HZ - rr(70, 130), 60 * s + 18, leafPal, 10)
  }
  if (sc.kind === 'entrance') {
    // 入口の看板（正面を向く）
    const q = R(0.62), x = q.x - q.w / 2 - 30, y = q.y
    const g = E(svg, 'g', { transform: `translate(${f1(x)} ${f1(y)})` })
    E(g, 'ellipse', { cx: 4, cy: 2, rx: 36, ry: 5, fill: '#1a3a14', opacity: '.35' })
    for (const px of [-22, 22]) E(g, 'rect', { x: px - 2.4, y: -44, width: 4.8, height: 46, rx: 1.4, fill: '#6a4220', stroke: '#2e1a0a', 'stroke-width': '.8' })
    E(g, 'path', { d: 'M-40 -58 H40 L43 -54 V-36 L40 -32 H-40 L-43 -36 V-54Z', fill: `url(#${p}board)`, stroke: '#3a2008', 'stroke-width': '1.4', 'stroke-linejoin': 'round' })
    E(g, 'path', { d: 'M-36 -52 q18 -2 36 0 t32 1 M-36 -38 q22 2 44 -1 t24 1', stroke: '#9a6a34', 'stroke-width': '.7', fill: 'none', opacity: '.7' })
    for (const [cx, cy] of [[-37, -54], [37, -54], [-37, -36], [37, -36]]) E(g, 'circle', { cx, cy, r: 1.2, fill: '#4a3a2a' })
    E(g, 'text', { x: 0, y: -40.5, 'text-anchor': 'middle', 'font-size': '13', 'font-weight': '900', fill: '#3a1e08', textLength: '66', lengthAdjust: 'spacingAndGlyphs' }).textContent = 'はじまりの森'
    E(g, 'path', { d: 'M-30 2 q4 -10 8 0 M24 2 q3 -8 6 0', stroke: '#4f8a38', 'stroke-width': '2', fill: 'none' })
  }
  // 上を覆う葉（天井）と、両わきに垂れる葉
  const can = E(svg, 'g')
  for (let x = -20; x <= VW + 20; x += 46) cluster(can, x + rr(-8, 8), rr(-10, 30), rr(48, 66), leafPal, 16)
  for (const side of [-1, 1]) for (const y of [70, 130, 190]) cluster(can, side < 0 ? rr(-14, 10) : VW + rr(-10, 14), y + rr(-10, 10), rr(36, 50), leafPal, 12)
  // 光の筋・こもれび
  if (!night) {
    const sh = E(svg, 'g', { opacity: '.55' })
    ;[[60, 28, 140, 50], [130, 22, 230, 36], [200, 18, 300, 40]].forEach(([x0, w0, x1, w1], i) => E(sh, 'path', { class: 'shaft', style: `animation-delay:${-i * 2}s`, d: `M${x0} -10 L${x0 + w0} -10 L${x1 + w1} ${VH} L${x1} ${VH}Z`, fill: `url(#${p}ray)` }))
  } else {
    const mist = E(svg, 'g', { filter: `url(#${p}b4)`, opacity: '.5' })
    for (let i = 0; i < 8; i++) E(mist, 'ellipse', { class: 'drift', cx: f1(rr(0, VW)), cy: f1(rr(HZ - 10, HZ + 90)), rx: f1(rr(40, 90)), ry: f1(rr(8, 16)), fill: '#b8a8d8' })
  }
  // 手前のシダ
  const fg = E(svg, 'g', { filter: `url(#${p}b1)` })
  const fc = night ? ['#0c1f16', '#12291c'] : ['#25602c', '#2f7234']
  fern(fg, -6, VH, 110, -62, 0.9, fc[0], fc[1])
  fern(fg, 12, VH, 80, -36, 0.7, fc[1], fc[0])
  fern(fg, VW + 6, VH, 110, -118, -0.9, fc[0], fc[1])
  fern(fg, VW - 12, VH, 80, -144, -0.7, fc[1], fc[0])
  const mo = E(svg, 'g')
  for (let i = 0; i < 14; i++) E(mo, 'circle', { class: 'mote', style: `animation-delay:${f1(-rr(0, 7))}s;animation-duration:${f1(rr(5, 9))}s`, cx: f1(rr(30, 345)), cy: f1(rr(60, 420)), r: f1(rr(1.4, 3.4)), fill: night ? 'url(#gFly)' : 'url(#gMote)' })
  E(svg, 'rect', { width: VW, height: VH, fill: `url(#${p}vig)` })
  out.vp = { x: R(1).x, y: HZ }
  return out
}

/* ---------- 画像生成の景色（試し）。区間ごとの絵が そろうまでは 同じ絵を 時間帯の色で 変える ---------- */
export const PAINTED = { img: 'assets/field-forest-1.jpg', w: 788, h: 1400, vp: { x: 392, y: 700 }, sign: { x: 221, y: 771, w: 80, rot: -7 }, peek: { x: 556, y: 732 } }

/** 画像の景色を描く。返り値は drawScene と同じ形（座標は 画像の座標） */
export function drawPainted(svg, k, opt = {}) {
  const P = PAINTED, sc = SCENES[k], p = opt.prefix ?? 'a'
  const night = sc.kind === 'dark' || sc.kind === 'boss'
  svg.setAttribute('viewBox', `0 0 ${P.w} ${P.h}`)
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice')
  svg.innerHTML = `<defs><filter id="${p}blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
    <radialGradient id="${p}red"><stop offset="0" stop-color="#ff4a2a" stop-opacity=".75"/><stop offset="1" stop-color="#ff4a2a" stop-opacity="0"/></radialGradient></defs>`
  E(svg, 'image', { href: P.img, width: P.w, height: P.h })
  const out = { vp: P.vp }
  if (k === 0) {
    // 看板の 文字（絵の 看板は 白紙で 作ってもらった）
    // 板が 左回りに かたむいているので、文字も 同じだけ 回す
    E(svg, 'text', { x: 0, y: 8, transform: `translate(${P.sign.x} ${P.sign.y}) rotate(${P.sign.rot})`, 'text-anchor': 'middle', 'font-size': 23, 'font-weight': 900, fill: '#4a2a10', textLength: P.sign.w, lengthAdjust: 'spacingAndGlyphs', class: 'signtxt' }).textContent = 'はじまりの森'
  }
  if (night) {
    // 夜：むらさきを かけて 暗くし、奥に 霧
    E(svg, 'rect', { width: P.w, height: P.h, fill: '#2a2050', style: 'mix-blend-mode:multiply', opacity: '.82' })
    E(svg, 'rect', { width: P.w, height: P.h, fill: '#0a0614', opacity: '.25' })
    E(svg, 'ellipse', { cx: P.vp.x, cy: P.vp.y + 10, rx: 240, ry: 50, fill: '#9a8ac0', opacity: '.22', filter: `url(#${p}blur)` })
  }
  if (sc.kind === 'boss') {
    // 奥の すみか：赤い 光と 目
    E(svg, 'circle', { cx: P.vp.x, cy: P.vp.y - 30, r: 120, fill: `url(#${p}red)`, class: 'pulse' })
    const g = E(svg, 'g', { class: 'eyes' })
    for (const dx of [-14, 14]) E(g, 'ellipse', { cx: P.vp.x + dx, cy: P.vp.y - 34, rx: 7, ry: 4.5, fill: '#ff3a2a' })
    out.lair = { x: P.vp.x, y: P.vp.y - 34 }
  }
  if (opt.bush) {
    // しげみの すき間から 目が のぞく
    const q = P.peek, g = E(svg, 'g', { class: 'peek', transform: `translate(${q.x} ${q.y})` })
    E(g, 'ellipse', { cx: 0, cy: 0, rx: 46, ry: 25, fill: night ? '#020204' : '#0c2412', opacity: '.88', filter: `url(#${p}blur)` })
    for (const dx of [-16, 16]) {
      E(g, 'ellipse', { cx: dx, cy: 0, rx: 11, ry: 8, fill: '#fff6a0', class: 'eyes' })
      E(g, 'circle', { cx: dx + 2, cy: -0.5, r: 4, fill: '#2a1a00' })
    }
    for (let j = 0; j < 6; j++) E(g, 'ellipse', { class: 'leafp', cx: 0, cy: 0, rx: 6, ry: 3, fill: pick(['#5aa04a', '#8cc86a', '#3e8a3c']), style: `--lx:${Math.round(rr(-60, 60))}px;--ly:${Math.round(rr(-70, -20))}px;--lr:${Math.round(rr(-180, 180))}deg` })
    out.bush = { x: q.x, y: q.y - 10 }
  }
  return out
}
