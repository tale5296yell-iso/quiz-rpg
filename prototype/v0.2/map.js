// エリアの地図とステータス画面の試作
import { cluster, decorateWindows, E, f1, pick, pine, rr, seed } from './art.js'
import { AREAS, ruby, SPELLS } from './data.js'

const MAP_DEFS = `<defs>
<linearGradient id="mp-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d8fc2"/><stop offset="1" stop-color="#1c5785"/></linearGradient>
<radialGradient id="mp-shallow" cx=".5" cy=".5" r=".5"><stop offset=".7" stop-color="#7fd0e6" stop-opacity=".7"/><stop offset="1" stop-color="#7fd0e6" stop-opacity="0"/></radialGradient>
<linearGradient id="mp-sand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4e4b0"/><stop offset="1" stop-color="#dcc48a"/></linearGradient>
<linearGradient id="mp-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb85a"/><stop offset="1" stop-color="#8cc462"/></linearGradient>
<radialGradient id="mp-lake" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#9fe2f2"/><stop offset=".6" stop-color="#4aa8d0"/><stop offset="1" stop-color="#2a7aa8"/></radialGradient>
<linearGradient id="mp-rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8aa94"/><stop offset=".6" stop-color="#7d705e"/><stop offset="1" stop-color="#4e4638"/></linearGradient>
<linearGradient id="mp-sandstone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6d890"/><stop offset=".6" stop-color="#d8a85a"/><stop offset="1" stop-color="#9a6a2a"/></linearGradient>
<linearGradient id="mp-snow" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#dfe9f4"/><stop offset="1" stop-color="#a9bfd8"/></linearGradient>
<linearGradient id="mp-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8d4c8"/><stop offset=".6" stop-color="#8e8a7e"/><stop offset="1" stop-color="#55524a"/></linearGradient>
<linearGradient id="mp-purple" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9b8f0"/><stop offset=".6" stop-color="#7a64b8"/><stop offset="1" stop-color="#46357a"/></linearGradient>
<linearGradient id="mp-marble" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e6eef6"/><stop offset="1" stop-color="#b4c4d6"/></linearGradient>
<linearGradient id="mp-dark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a5a80"/><stop offset=".6" stop-color="#3a2e4a"/><stop offset="1" stop-color="#1e1628"/></linearGradient>
<radialGradient id="mp-lava" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff2a0"/><stop offset=".5" stop-color="#ff7a1a"/><stop offset="1" stop-color="#ff3a1a" stop-opacity="0"/></radialGradient>
<radialGradient id="mp-redglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff3a4a" stop-opacity=".55"/><stop offset="1" stop-color="#ff3a4a" stop-opacity="0"/></radialGradient>
<radialGradient id="mp-vig" cx=".5" cy=".5" r=".75"><stop offset=".7" stop-color="#04101a" stop-opacity="0"/><stop offset="1" stop-color="#04101a" stop-opacity=".5"/></radialGradient>
<filter id="mp-b14" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="mp-b3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="mp-gray"><feColorMatrix type="saturate" values=".12"/><feComponentTransfer><feFuncR type="linear" slope=".8" intercept=".08"/><feFuncG type="linear" slope=".8" intercept=".08"/><feFuncB type="linear" slope=".85" intercept=".1"/></feComponentTransfer></filter>
<clipPath id="mp-island"><path id="mp-island-p"/></clipPath>
</defs>`

/** 島の輪郭（超楕円＋ゆらぎ）。点を中点つなぎの2次曲線でなめらかにする */
function islandPath(shrink) {
  const pts = []
  const N = 90
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t)
    const k = 1 + 0.035 * Math.sin(5 * t + 1) + 0.025 * Math.sin(11 * t + 2) + 0.012 * Math.sin(23 * t)
    const a = (172 - shrink) * k, bb = (488 - shrink) * k
    pts.push([187.5 + a * Math.sign(c) * Math.abs(c) ** 0.45, 505 + bb * Math.sign(s) * Math.abs(s) ** 0.6])
  }
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  let d = `M${mid(pts[N - 1], pts[0]).map(f1).join(' ')}`
  for (let i = 0; i < N; i++) d += ` Q${pts[i].map(f1).join(' ')} ${mid(pts[i], pts[(i + 1) % N]).map(f1).join(' ')}`
  return d + 'Z'
}

/** なめらかな道（Catmull-Rom → ベジェ） */
function smooth(pts) {
  let d = `M${pts[0].join(' ')}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1.map(f1).join(' ')} ${c2.map(f1).join(' ')} ${p2.join(' ')}`
  }
  return d
}

/* ---------- 目印の絵（中心 0,0、だいたい ±40） ---------- */
const LM = {
  forest(g) {
    E(g, 'ellipse', { cx: 0, cy: 26, rx: 40, ry: 9, fill: '#2a5a20', opacity: '.35' })
    for (const [x, y, r] of [[-22, 0, 15], [20, -2, 16], [0, -16, 20], [-8, 10, 13], [14, 12, 12]]) {
      E(g, 'rect', { x: x - 2, y: y + r * 0.4, width: 4, height: r * 0.9, fill: '#5a3e26' })
      cluster(g, x, y, r, ['#2e6a34', '#3f8a44', '#64b05a', '#a8e08a'], 9)
    }
    for (const [x, y] of [[-30, 22], [30, 20]]) {
      E(g, 'rect', { x: x - 1.5, y: y - 5, width: 3, height: 5, fill: '#f2e2c4' })
      E(g, 'path', { d: `M${x - 5} ${y - 4} Q${x} ${y - 12} ${x + 5} ${y - 4}Z`, fill: '#d9573e' })
    }
  },
  cave(g) {
    E(g, 'ellipse', { cx: 0, cy: 26, rx: 42, ry: 9, fill: '#1a3a50', opacity: '.35' })
    E(g, 'path', { d: 'M-40 26 Q-38 -10 -14 -24 Q4 -34 22 -22 Q42 -8 40 26Z', fill: 'url(#mp-rock)', stroke: '#3a3228', 'stroke-width': '2' })
    E(g, 'path', { d: 'M-30 -2 Q-20 -18 -6 -22 M8 -26 Q22 -22 30 -8', stroke: '#d8ccb6', 'stroke-width': '2', fill: 'none', opacity: '.7' })
    E(g, 'path', { d: 'M-14 26 Q-14 0 2 -4 Q18 0 16 26Z', fill: '#0e1418' })
    E(g, 'path', { d: 'M-14 26 Q-14 0 2 -4', stroke: '#6a5e4e', 'stroke-width': '2', fill: 'none' })
    for (const [x, y] of [[-6, 16], [6, 12]]) E(g, 'circle', { cx: x, cy: y, r: 1.6, fill: '#ffe08a' })
    E(g, 'path', { d: 'M-46 30 q6 -4 12 0 q6 4 12 0 M14 32 q6 -4 12 0 q6 4 12 0', stroke: '#e8f8ff', 'stroke-width': '2', fill: 'none', class: 'wave' })
    E(g, 'path', { d: 'M26 -10 l3 -14 l3 14z M33 -6 l2 -9 l2 9z', fill: '#4a9a5a' })
  },
  ruins(g) {
    E(g, 'ellipse', { cx: 0, cy: 26, rx: 42, ry: 8, fill: '#8a6a2a', opacity: '.35' })
    E(g, 'path', { d: 'M-34 24 L0 -30 L34 24Z', fill: 'url(#mp-sandstone)', stroke: '#6a4a1a', 'stroke-width': '2', 'stroke-linejoin': 'round' })
    for (let k = 1; k < 5; k++) { const y = -30 + k * 10.8, w = 34 * (k * 10.8) / 54; E(g, 'path', { d: `M${f1(-w)} ${f1(y)} H${f1(w)}`, stroke: '#9a6a2a', 'stroke-width': '1.2', opacity: '.7' }) }
    E(g, 'path', { d: 'M0 -30 L34 24 H10Z', fill: '#7a4a14', opacity: '.25' })
    E(g, 'rect', { x: -5, y: 10, width: 10, height: 14, rx: 2, fill: '#3a2410' })
    for (const [x, h] of [[-40, 22], [40, 16]]) { E(g, 'rect', { x: x - 4, y: 24 - h, width: 8, height: h, fill: 'url(#mp-sandstone)', stroke: '#6a4a1a', 'stroke-width': '1.2' }); E(g, 'rect', { x: x - 6, y: 22 - h, width: 12, height: 3, fill: '#e8c070', stroke: '#6a4a1a', 'stroke-width': '1' }) }
    E(g, 'path', { d: 'M-20 26 q4 -6 8 0', stroke: '#c9a45a', 'stroke-width': '1.4', fill: 'none' })
  },
  snow(g) {
    E(g, 'path', { d: 'M-44 24 L-10 -34 L6 -12 L16 -26 L44 24Z', fill: 'url(#mp-rock)', stroke: '#4a5a6a', 'stroke-width': '1.6', 'stroke-linejoin': 'round' })
    E(g, 'path', { d: 'M-10 -34 L-22 -14 L-14 -16 L-8 -10 L-2 -18 L6 -12Z M16 -26 L8 -14 L14 -16 L20 -12 L24 -16Z', fill: 'url(#mp-snow)' })
    for (const [x, c] of [[-20, '#c8453a'], [8, '#3a6ac8']]) {
      E(g, 'rect', { x: x - 9, y: 8, width: 18, height: 14, fill: '#f2e2c4', stroke: '#5a3e26', 'stroke-width': '1.4' })
      E(g, 'path', { d: `M${x - 12} 9 L${x} -2 L${x + 12} 9Z`, fill: c, stroke: '#3a1a10', 'stroke-width': '1.4', 'stroke-linejoin': 'round' })
      E(g, 'path', { d: `M${x - 12} 9 L${x} -2 L${x + 12} 9`, fill: 'none', stroke: '#fff', 'stroke-width': '2.4', opacity: '.9', 'stroke-dasharray': '3 2' })
      E(g, 'rect', { x: x - 3, y: 12, width: 6, height: 5, fill: '#ffd34a' })
    }
    pine(g, 30, 24, 26, 16, '#2e5a5a', '#4a8080', null, '#3a2a1a')
  },
  factory(g) {
    E(g, 'ellipse', { cx: 0, cy: 26, rx: 42, ry: 8, fill: '#3a3a30', opacity: '.35' })
    E(g, 'rect', { x: -30, y: -6, width: 46, height: 30, fill: 'url(#mp-metal)', stroke: '#3a3830', 'stroke-width': '1.8' })
    E(g, 'path', { d: 'M-30 -6 L-20 -16 L-10 -6 L0 -16 L10 -6 L16 -12 V-6Z', fill: '#7a766a', stroke: '#3a3830', 'stroke-width': '1.6', 'stroke-linejoin': 'round' })
    E(g, 'rect', { x: 18, y: -30, width: 9, height: 54, fill: '#8a5a3a', stroke: '#3a2418', 'stroke-width': '1.6' })
    E(g, 'rect', { x: 17, y: -30, width: 11, height: 4, fill: '#5a3a24' })
    for (const x of [-24, -12, 0]) E(g, 'rect', { x, y: 4, width: 7, height: 7, fill: '#ffd34a', stroke: '#3a3830', 'stroke-width': '1' })
    for (let k = 0; k < 3; k++) E(g, 'circle', { class: 'smoke', style: `animation-delay:${-k}s`, cx: 23, cy: -34, r: 6, fill: '#e8e4dc' })
    const gear = E(g, 'g', { transform: 'translate(-30 18)' })
    const gg = E(gear, 'g', { style: 'animation:spin 6s linear infinite;transform-box:fill-box;transform-origin:center' })
    let d = ''
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, r = k % 2 ? 9 : 12; d += (k ? 'L' : 'M') + f1(Math.cos(a) * r) + ' ' + f1(Math.sin(a) * r) }
    E(gg, 'path', { d: d + 'Z', fill: '#c9a45a', stroke: '#5a3e14', 'stroke-width': '1.4' })
    E(gg, 'circle', { r: 3.5, fill: '#5a3e14' })
  },
  library(g) {
    E(g, 'ellipse', { cx: 0, cy: 26, rx: 36, ry: 8, fill: '#2a1a4a', opacity: '.35' })
    E(g, 'rect', { x: -14, y: -20, width: 28, height: 44, fill: 'url(#mp-purple)', stroke: '#2a1a4a', 'stroke-width': '1.8' })
    E(g, 'path', { d: 'M-18 -20 Q0 -50 18 -20Z', fill: '#3a6ac8', stroke: '#1a2a5a', 'stroke-width': '1.8' })
    E(g, 'path', { d: 'M0 -46 v-8', stroke: '#ffd34a', 'stroke-width': '2' })
    E(g, 'circle', { cx: 0, cy: -56, r: 3, fill: '#ffd34a' })
    E(g, 'path', { d: 'M-6 24 V8 Q0 2 6 8 V24Z', fill: '#1a0e2a' })
    for (const y of [-12, -2]) E(g, 'rect', { x: -4, y, width: 8, height: 7, rx: 3, fill: '#ffe9a0' })
    const bk = [['#c8453a', -34, 10], ['#3aa05a', -28, 4], ['#3a6ac8', 26, 8]]
    for (const [c, x, y] of bk) { E(g, 'rect', { x, y, width: 10, height: 14, rx: 1, fill: c, stroke: '#2a1a1a', 'stroke-width': '1.2', transform: `rotate(${x < 0 ? -10 : 12} ${x} ${y})` }) }
    for (const [x, y] of [[-26, -26], [24, -32], [30, -6]]) E(g, 'path', { class: 'tw', d: `M${x} ${y} l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z`, fill: '#fff3b0' })
  },
  temple(g) {
    for (const [x, y, r] of [[-30, 20, 12], [-14, 24, 14], [6, 24, 15], [26, 22, 13], [38, 18, 9], [-40, 16, 8]]) E(g, 'circle', { cx: x, cy: y, r, fill: '#ffffff' })
    E(g, 'ellipse', { cx: 0, cy: 28, rx: 44, ry: 6, fill: '#c8dcf0' })
    E(g, 'rect', { x: -30, y: 8, width: 60, height: 6, fill: 'url(#mp-marble)', stroke: '#6a7a8a', 'stroke-width': '1.2' })
    for (const x of [-24, -10, 4, 18]) E(g, 'rect', { x, y: -18, width: 6, height: 26, fill: 'url(#mp-marble)', stroke: '#6a7a8a', 'stroke-width': '1.1' })
    E(g, 'rect', { x: -30, y: -22, width: 60, height: 5, fill: 'url(#mp-marble)', stroke: '#6a7a8a', 'stroke-width': '1.2' })
    E(g, 'path', { d: 'M-32 -22 L0 -40 L32 -22Z', fill: 'url(#mp-marble)', stroke: '#6a7a8a', 'stroke-width': '1.3', 'stroke-linejoin': 'round' })
    E(g, 'circle', { cx: 0, cy: -29, r: 3, fill: '#ffd34a', stroke: '#8a6a1a', 'stroke-width': '1' })
    for (const [x, y] of [[-40, -20], [38, -30]]) E(g, 'path', { class: 'tw', d: `M${x} ${y} l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z`, fill: '#fff' })
  },
  castle(g) {
    E(g, 'ellipse', { cx: 0, cy: 6, rx: 56, ry: 44, fill: 'url(#mp-redglow)' })
    E(g, 'path', { d: 'M-46 28 L-30 10 L30 10 L46 28Z', fill: '#2a2230' })
    E(g, 'rect', { x: -26, y: -14, width: 52, height: 30, fill: 'url(#mp-dark)', stroke: '#120c18', 'stroke-width': '1.8' })
    for (const [x, w, h] of [[-34, 12, 40], [22, 12, 40], [-8, 16, 54]]) {
      E(g, 'rect', { x, y: 16 - h, width: w, height: h, fill: 'url(#mp-dark)', stroke: '#120c18', 'stroke-width': '1.6' })
      E(g, 'path', { d: `M${x - 2} ${16 - h} L${x + w / 2} ${4 - h} L${x + w + 2} ${16 - h}Z`, fill: '#5a1a2a', stroke: '#120c18', 'stroke-width': '1.4', 'stroke-linejoin': 'round' })
      E(g, 'rect', { x: x + w / 2 - 1.8, y: 22 - h, width: 3.6, height: 5, rx: 1.8, fill: '#ff5a3a' })
    }
    E(g, 'path', { d: 'M-6 16 V4 Q0 -2 6 4 V16Z', fill: '#0a060e' })
    for (const x of [-18, 12]) E(g, 'rect', { x, y: -4, width: 5, height: 6, rx: 2.5, fill: '#ff7a4a' })
  },
}

function drawMap(svg, game) {
  seed(77)
  svg.innerHTML = MAP_DEFS
  E(svg, 'rect', { width: 375, height: 1000, fill: 'url(#mp-sea)' })
  const waves = E(svg, 'g', { stroke: '#cfeeff', 'stroke-width': '1.6', fill: 'none', 'stroke-linecap': 'round', opacity: '.35' })
  for (let i = 0; i < 70; i++) { const x = rr(-10, 370), y = rr(0, 1000); E(waves, 'path', { class: 'wave', style: `animation-delay:${f1(-rr(0, 3))}s`, d: `M${f1(x)} ${f1(y)} q4 -3 8 0 q4 3 8 0` }) }
  const outer = islandPath(-8), sand = islandPath(0), inner = islandPath(12)
  E(svg, 'path', { d: outer, fill: 'url(#mp-shallow)', opacity: '.9' })
  E(svg, 'path', { d: sand, fill: 'url(#mp-sand)', stroke: '#ffffff', 'stroke-width': '3', opacity: '.95' })
  svg.querySelector('#mp-island-p').setAttribute('d', inner)
  E(svg, 'path', { d: inner, fill: 'url(#mp-grass)' })
  const land = E(svg, 'g', { 'clip-path': 'url(#mp-island)' })
  const blobs = E(land, 'g', { filter: 'url(#mp-b14)' })
  ;[[118, 880, 130, '#4f9a46'], [300, 760, 80, '#cdbf98'], [110, 640, 125, '#e8c87a'], [305, 640, 70, '#8a5a3a'], [262, 512, 130, '#eef4fa'], [96, 404, 110, '#a8a596'], [270, 292, 110, '#9a8acb'], [110, 176, 120, '#cfe6f8'], [255, 70, 150, '#4a3a5a']].forEach(([x, y, r, c]) => E(blobs, 'circle', { cx: x, cy: y, r, fill: c }))
  // 地域ごとの小さな描き込み
  const det = E(land, 'g')
  for (let i = 0; i < 34; i++) { const x = rr(30, 210), y = rr(800, 975); if (Math.hypot(x - 118, y - 862) < 40 || Math.hypot(x - 245, y - 905) < 60) continue; cluster(det, x, y, rr(6, 9), ['#2e6a34', '#3f8a44', '#64b05a', '#a8e08a'], 5) }
  for (let i = 0; i < 14; i++) { const x = rr(30, 190), y = rr(590, 700); E(det, 'path', { d: `M${f1(x)} ${f1(y)} q10 -6 20 0`, stroke: '#c9a45a', 'stroke-width': '1.6', fill: 'none', opacity: '.7' }) }
  for (let i = 0; i < 6; i++) { const x = rr(40, 180), y = rr(600, 690); E(det, 'path', { d: `M${f1(x)} ${f1(y)} v-9 m0 4 h-3 v-3 m3 3 h3 v-4`, stroke: '#4a8a3a', 'stroke-width': '2.2', fill: 'none', 'stroke-linecap': 'round' }) }
  for (let i = 0; i < 16; i++) { const x = rr(190, 350), y = rr(450, 590); if (Math.hypot(x - 266, y - 518) < 44) continue; pine(det, x, y, rr(14, 20), rr(9, 12), '#2e5a5a', '#5a8a8a', '#ffffff', '#3a2a1a') }
  for (let i = 0; i < 6; i++) { const x = rr(40, 170), y = rr(360, 450); E(det, 'path', { d: `M${f1(x)} ${f1(y)} h${f1(rr(14, 26))} v${f1(rr(-8, 8))}`, stroke: '#6a665a', 'stroke-width': '3', fill: 'none', 'stroke-linecap': 'round' }) }
  for (let i = 0; i < 10; i++) { const x = rr(200, 350), y = rr(240, 350); E(det, 'path', { d: `M${f1(x)} ${f1(y)} l3 -8 l3 8z`, fill: pick(['#b8a0f0', '#e0c8ff', '#8a70d0']), opacity: '.9' }) }
  for (let i = 0; i < 8; i++) { const x = rr(40, 200), y = rr(120, 240); for (const [dx, r] of [[0, 8], [8, 6], [-8, 6]]) E(det, 'circle', { cx: f1(x + dx), cy: f1(y), r, fill: '#ffffff', opacity: '.9' }) }
  for (let i = 0; i < 12; i++) { const x = rr(150, 360), y = rr(20, 150); E(det, 'path', { d: `M${f1(x)} ${f1(y)} l4 -10 l4 10z`, fill: '#2a2034' }) }
  // 湖
  E(land, 'ellipse', { cx: 245, cy: 905, rx: 56, ry: 30, fill: '#e8d9a8' })
  E(land, 'ellipse', { cx: 245, cy: 905, rx: 50, ry: 25, fill: 'url(#mp-lake)' })
  E(land, 'path', { d: 'M215 898 q8 -4 16 0 M248 912 q8 -4 16 0', stroke: '#e8f8ff', 'stroke-width': '1.6', fill: 'none', opacity: '.8', class: 'wave' })
  // 火山（飾り）
  const vol = E(land, 'g', { transform: 'translate(305 640)' })
  E(vol, 'path', { d: 'M-40 26 L-10 -22 L10 -22 L40 26Z', fill: 'url(#mp-rock)', stroke: '#3a2418', 'stroke-width': '1.8', 'stroke-linejoin': 'round' })
  E(vol, 'path', { d: 'M-10 -22 L-4 -6 L0 -14 L4 0 L10 -22Z', fill: '#ff6a1a' })
  E(vol, 'ellipse', { cx: 0, cy: -22, rx: 16, ry: 8, fill: 'url(#mp-lava)' })
  for (let k = 0; k < 3; k++) E(vol, 'circle', { class: 'smoke', style: `animation-delay:${-k}s`, cx: 0, cy: -30, r: 7, fill: '#8a8078' })
  // 道
  const route = [[150, 990], ...AREAS.map((a) => [a.x, a.y + 30])]
  const rd = smooth(route)
  E(svg, 'path', { d: rd, stroke: '#5a4420', 'stroke-width': '10', fill: 'none', opacity: '.35', 'stroke-linecap': 'round' })
  E(svg, 'path', { d: rd, stroke: '#f1dfae', 'stroke-width': '6', fill: 'none', 'stroke-linecap': 'round' })
  E(svg, 'path', { d: rd, stroke: '#a07a3a', 'stroke-width': '2', fill: 'none', 'stroke-dasharray': '0.5 9', 'stroke-linecap': 'round' })
  // 目印
  for (const a of AREAS) {
    const st = areaState(a, game)
    const g = E(svg, 'g', { transform: `translate(${a.x} ${a.y - 6})` })
    const inner2 = E(g, 'g', st === 'locked' ? { filter: 'url(#mp-gray)' } : {})
    LM[a.kind](inner2)
    if (st === 'locked') {
      const fog = E(g, 'g', { class: 'cloudfog', opacity: '.8' })
      for (const [x, y, r] of [[-30, 10, 16], [-8, 16, 18], [16, 12, 17], [34, 4, 13], [-20, -10, 12], [10, -8, 13]]) E(fog, 'circle', { cx: x, cy: y, r, fill: '#f4f6fa', filter: 'url(#mp-b3)' })
    }
  }
  // コンパス
  const cp = E(svg, 'g', { transform: 'translate(334 968)', opacity: '.9' })
  E(cp, 'circle', { r: 18, fill: '#f4e4b0', stroke: '#8a6a2a', 'stroke-width': '2' })
  E(cp, 'path', { d: 'M0 -15 L4 0 L0 15 L-4 0Z', fill: '#c8453a' })
  E(cp, 'path', { d: 'M-15 0 L0 -4 L15 0 L0 4Z', fill: '#5a4420' })
  E(cp, 'text', { y: -20, 'text-anchor': 'middle', 'font-size': '9', 'font-weight': '900', fill: '#fff' }).textContent = 'N'
  E(svg, 'rect', { width: 375, height: 1000, fill: 'url(#mp-vig)' })
}

function areaState(a, game) {
  if (a.id === 'forest') return game.forestCleared ? 'cleared' : 'current'
  if (a.id === 'cave' && game.forestCleared) return 'next'
  return 'locked'
}

const EMBLEM = `<svg class="em" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3 L42 9 V22 C42 34 33 42 24 45 C15 42 6 34 6 22 V9Z" fill="url(#gGem)" stroke="url(#gGold)" stroke-width="3"/><path d="M24 10 L34 13.5 V22 C34 30 29 35 24 37 C19 35 14 30 14 22 V13.5Z" fill="#0c2a3a" opacity=".55"/><path d="M24 14 l2.6 6 6.4.5 -4.9 4.2 1.5 6.3 -5.6-3.4 -5.6 3.4 1.5-6.3 -4.9-4.2 6.4-.5Z" fill="url(#gGold)" stroke="#5a3a0e" stroke-width=".8"/></svg>`
const BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe2a0" stroke-width="1.8" stroke-linejoin="round"><path d="M12 6C9 4 5 4 3 5v14c2-1 6-1 9 1 3-2 7-2 9-1V5c-2-1-6-1-9 1Zm0 0v14"/></svg>'
const GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe2a0" stroke-width="1.8"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9"/><circle cx="12" cy="12" r="6.4"/></svg>'
const LOCK = '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="5" width="8" height="6" rx="1" fill="#9aa0a6"/><path d="M4 5V3.5a2 2 0 0 1 4 0V5" stroke="#9aa0a6" stroke-width="1.4" fill="none"/></svg>'
const FLAG = '<svg class="flag" viewBox="0 0 26 30" aria-hidden="true"><path d="M4 2 V29" stroke="#5a3e26" stroke-width="2.4" stroke-linecap="round"/><path d="M5 3 Q14 0 22 4 Q16 8 22 13 Q14 10 5 13Z" fill="#e0485a" stroke="#6a0a18" stroke-width="1.2"/><path d="M10 6 l1 2.4 2.6.2 -2 1.6 .7 2.5 -2.3-1.4 -2.2 1.4 .6-2.5 -2-1.6 2.6-.2Z" fill="#ffe08a"/></svg>'

export function showMap(app, game, opts = {}) {
  const h = game.hero
  app.innerHTML = `<div class="map">
    <div class="mapscroll"><div class="mapinner"><svg viewBox="0 0 375 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg></div></div>
    <div class="mhead">
      <button class="pchip" data-a="status" aria-label="ステータスを みる">${EMBLEM}<span><b>${h.name} <span style="color:#f0c75a">Lv ${h.lv}</span></b>
        <span class="bars"><span class="bar hp"><i style="width:${(h.hp / h.maxHp) * 100}%"></i></span><span class="bar mp"><i style="width:${(h.mp / h.maxMp) * 100}%"></i></span></span></span></button>
      <button class="hbtn" data-a="zukan">${BOOK}ずかん</button>
      <button class="hbtn" data-a="settings">${GEAR}せってい</button>
    </div>
  </div>`
  const map = app.querySelector('.map'), inner = app.querySelector('.mapinner'), scroll = app.querySelector('.mapscroll')
  drawMap(inner.querySelector('svg'), game)
  for (const a of AREAS) {
    const st = areaState(a, game)
    const b = document.createElement('button')
    b.className = `spot ${st === 'locked' ? 'locked' : ''} ${st === 'current' || st === 'next' ? 'current' : ''}`
    b.style.left = (a.x / 375) * 100 + '%'
    b.style.top = ((a.y + 10) / 1000) * 100 + '%'
    b.innerHTML = `${st === 'current' || st === 'next' ? '<span class="badge">いまここ</span>' : ''}${st === 'cleared' ? FLAG : ''}<span class="name">${st === 'locked' ? LOCK : ''}${ruby(a.name)}</span>`
    b.onclick = () => openArea(a, st)
    inner.appendChild(b)
  }
  const target = AREAS.find((a) => ['current', 'next'].includes(areaState(a, game))) ?? AREAS[0]
  requestAnimationFrame(() => {
    scroll.scrollTop = (target.y / 1000) * inner.offsetHeight - scroll.clientHeight * 0.6
  })

  function openArea(a, st) {
    map.querySelector('.sheetm')?.remove()
    const sh = document.createElement('div')
    sh.className = 'win sheetm'
    const rec = game.records
    if (a.id === 'forest') {
      sh.innerHTML = `<h3>${ruby(a.name)}</h3><p class="hint">${ruby(a.hint)}</p>
        <div class="recs"><div><b>${game.clears}</b>クリア</div><div><b>${rec.maxCombo || '-'}</b>さいだい れんぞく</div><div><b>${Object.keys(game.zukanDefeated).length}/10</b>ずかん</div><div><b>${game.forestCleared ? '〇' : '-'}</b>ノーダメージ</div></div>
        <div class="btns"><button class="cbtn" data-a="close">とじる</button><button class="cbtn primary go" data-a="go">${game.forestCleared ? 'もういちど いく' : 'いく！'}</button></div>`
    } else if (st === 'next') {
      sh.innerHTML = `<h3>${ruby(a.name)}</h3><p class="hint">つづきは じゅんびちゅう！<br>（v0.3 で あそべるように なるよ）</p><div class="btns" style="grid-template-columns:1fr"><button class="cbtn primary" data-a="close">とじる</button></div>`
    } else {
      const prev = AREAS[AREAS.indexOf(a) - 1]
      sh.innerHTML = `<h3>${ruby(a.name)}</h3><p class="hint">まだ いけないよ。<br>${ruby(prev.name)}を クリアしよう</p><div class="btns" style="grid-template-columns:1fr"><button class="cbtn primary" data-a="close">とじる</button></div>`
    }
    map.appendChild(sh)
    decorateWindows(map)
    sh.querySelector('[data-a="close"]').onclick = () => sh.remove()
    sh.querySelector('[data-a="go"]')?.addEventListener('click', () => game.go('battle', { stage: 0, fresh: true }))
  }

  map.querySelector('[data-a="status"]').onclick = () => showStatus(app, game)
  map.querySelector('[data-a="zukan"]').onclick = () => toast(app, 'ずかんの がめんは このあと つくるよ')
  map.querySelector('[data-a="settings"]').onclick = () => {
    const m = document.createElement('div')
    m.className = 'modal'
    m.innerHTML = `<div class="win"><h3>せってい</h3><button class="toggle" data-a="furi"><span>ふりがな</span><span>${game.furigana ? 'あり' : 'なし'}</span></button><div class="btns"><button class="cbtn primary" data-a="close">とじる</button></div></div>`
    app.appendChild(m)
    decorateWindows(m)
    m.querySelector('[data-a="furi"]').onclick = (ev) => {
      game.setFurigana(!game.furigana)
      ev.currentTarget.lastElementChild.textContent = game.furigana ? 'あり' : 'なし'
    }
    m.querySelector('[data-a="close"]').onclick = () => m.remove()
  }
  if (opts.justCleared) setTimeout(() => toast(app, 'はじまりの森を クリアした！'), 300)
}

function toast(app, text) {
  const t = document.createElement('div')
  t.className = 'toast'
  t.textContent = text
  app.appendChild(t)
  setTimeout(() => t.remove(), 2100)
}

export function showStatus(app, game) {
  const h = game.hero
  const s = document.createElement('div')
  s.className = 'status-screen'
  s.innerHTML = `<h2>ステータス</h2>
    <div class="win"><div class="hero">${EMBLEM}<div><b>${h.name}</b><span class="lv">Lv ${h.lv}</span><small>つぎの レベルまで あと ${h.next - h.exp}</small></div></div>
      <div class="kv"><span>HP</span><span class="bar hp"><i style="width:${(h.hp / h.maxHp) * 100}%"></i></span><span class="v">${h.hp}/${h.maxHp}</span></div>
      <div class="kv"><span>MP</span><span class="bar mp"><i style="width:${(h.mp / h.maxMp) * 100}%"></i></span><span class="v">${h.mp}/${h.maxMp}</span></div>
      <div class="kv"><span>けいけんち</span><span class="bar exp"><i style="width:${Math.min(100, (h.exp / h.next) * 100)}%"></i></span><span class="v">${h.exp}/${h.next}</span></div></div>
    <div class="win"><p class="sec">おぼえた じゅもん</p><div class="spells">
      ${SPELLS.map((x) => `<div><span>${x.name}<small>${x.desc}</small></span><span class="mpc">MP ${x.mp}</span></div>`).join('')}
      <div class="no"><span>？？？<small>Lv 6 で おぼえる</small></span><span></span></div>
      <div class="no"><span>？？？<small>Lv 10 で おぼえる</small></span><span></span></div></div></div>
    <div class="win"><p class="sec">きろく</p><div class="stat3"><div><b>${Object.keys(game.zukanDefeated).length}/10</b>ずかん</div><div><b>${Object.keys(game.zukan).length}</b>じゃくてん はっけん</div><div><b>${game.records.maxCombo}</b>さいだい れんぞく</div></div></div>
    <button class="cbtn primary" style="width:100%" data-a="back">もどる</button>`
  app.appendChild(s)
  decorateWindows(s)
  s.querySelector('[data-a="back"]').onclick = () => s.remove()
}
