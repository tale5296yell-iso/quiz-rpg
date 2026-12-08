// フィールドの絵：主人公・森の道・木・小川・看板・くさむら・ボスの すみか
import { E, f1, pick, rr, seed } from './art.js'
import { HERO_BODY, HERO_DEFS } from './hero.js'
import { smooth } from './map.js'
import { canopy, conifer, flower, leafTree, rock, scallop, shroom, tuft } from './paint.js'

export const W = 375, H = 1500

/** 道の節：0 入口、1〜4 くさむら（ザコ）、5 ボスの すみか */
export const NODES = [[188, 1130], [104, 958], [266, 800], [108, 640], [262, 482], [188, 236]]
const ROUTE = [[200, H + 30], [192, 1290], ...NODES]

/** 区間 i（節 i → i+1）だけの道。全体の smooth と同じ曲線になる */
export function segPath(i) {
  const p = ROUTE, k = i + 2
  const p0 = p[k - 1] ?? p[k], p1 = p[k], p2 = p[k + 1], p3 = p[k + 2] ?? p2
  const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
  return `M${p1.join(' ')} C${c1.map(f1).join(' ')} ${c2.map(f1).join(' ')} ${p2.join(' ')}`
}

const DEFS = `<defs>
<linearGradient id="fd-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c4a34"/><stop offset=".3" stop-color="#4a8442"/><stop offset=".7" stop-color="#62a04a"/><stop offset="1" stop-color="#74b252"/></linearGradient>
<linearGradient id="fd-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140a26" stop-opacity=".88"/><stop offset=".22" stop-color="#1e1236" stop-opacity=".55"/><stop offset=".42" stop-color="#1e1236" stop-opacity="0"/></linearGradient>
<radialGradient id="fd-sun" cx=".15" cy=".75" r=".6"><stop offset="0" stop-color="#fff6c8" stop-opacity=".45"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient>
<radialGradient id="fd-red" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff2a3a" stop-opacity=".6"/><stop offset=".6" stop-color="#a0102a" stop-opacity=".25"/><stop offset="1" stop-color="#a0102a" stop-opacity="0"/></radialGradient>
<linearGradient id="fd-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ee4f2"/><stop offset=".5" stop-color="#4aa8d4"/><stop offset="1" stop-color="#2a78b0"/></linearGradient>
<linearGradient id="fd-bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a1a14"/><stop offset=".4" stop-color="#5a3e2a"/><stop offset="1" stop-color="#1a100c"/></linearGradient>
<linearGradient id="fd-plank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8a868"/><stop offset="1" stop-color="#9a6a34"/></linearGradient>
<linearGradient id="fd-board" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0b878"/><stop offset=".55" stop-color="#c08a4a"/><stop offset="1" stop-color="#8a5a2a"/></linearGradient>
<pattern id="fd-grass" width="46" height="38" patternUnits="userSpaceOnUse">
<path d="M4 10 l1 -5 l1 5 M9 9 l-1 -4 M20 30 l1 -6 l1 6 M24 29 l2 -4 M34 16 l1 -5 l1 5 M38 15 l-2 -4 M14 22 l1 -3 M42 34 l1 -4 M29 6 l1 -3" stroke="#2e6a2e" stroke-width="1.1" fill="none" stroke-linecap="round"/>
<path d="M6 12 l1 -4 M22 32 l1 -4 M36 18 l1 -4 M16 24 l1 -3" stroke="#a8dc78" stroke-width=".9" fill="none" stroke-linecap="round" opacity=".8"/></pattern>
<pattern id="fd-dirt" width="30" height="30" patternUnits="userSpaceOnUse">
<circle cx="5" cy="7" r="1" fill="#9a7440"/><circle cx="18" cy="4" r=".7" fill="#f4e2b8"/><circle cx="24" cy="18" r="1.2" fill="#9a7440"/><circle cx="9" cy="23" r=".8" fill="#f4e2b8"/><path d="M13 14 q3 -1 5 0" stroke="#a8824a" stroke-width=".7" fill="none"/></pattern>
<filter id="fd-b2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="fd-b8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
${HERO_DEFS}
</defs>`

/** 主人公（hero.js の絵を縮めて使う）。足もとが 0,0 */
export const HERO = `<g class="bob"><g transform="scale(.27)">${HERO_BODY}</g></g>`

const PAL = [
  ['#1f4a28', '#2e6a34', '#4f9a46', '#a8dc84'],
  ['#173a26', '#245236', '#3a7a48', '#8cc47c'],
  ['#34480e', '#567a1e', '#86b236', '#d8f08a'],
  ['#1e4a3a', '#2a6a52', '#46a07a', '#a8e8c4'],
]
const PINE = ['#0e2a1e', '#1e4a36', '#3a7a52', '#a8e0b0']

export function drawField(svg) {
  seed(52)
  svg.innerHTML = DEFS
  const rd = smooth(ROUTE)
  // 道の点（距離をはかる）
  const probe = E(svg, 'path', { d: rd, fill: 'none', stroke: 'none' })
  const L = probe.getTotalLength(), pts = []
  for (let l = 0; l < L; l += 8) {
    const p = probe.getPointAtLength(l)
    pts.push([p.x, p.y])
  }
  probe.remove()
  const distPath = (x, y) => Math.min(...pts.map((p) => Math.hypot(p[0] - x, p[1] - y)))
  const sy = 724
  // 木の場所を先に決める（地面の影を先に描くため）
  const trees = []
  for (let i = 0; i < 700 && trees.length < 150; i++) {
    const x = rr(-20, W + 20), y = rr(80, H + 10), r = rr(14, 26)
    if (distPath(x, y + r * 0.6) < r + 22) continue
    if (Math.abs(y + r * 0.5 - sy) < 18) continue
    if (Math.hypot(x - 188, y - 236) < 92) continue
    if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < (t.r + r) * 0.64)) continue
    const dark = y < 430
    const k = rr(0, 1)
    trees.push({ x, y, r, kind: k < (dark ? 0.35 : 0.2) ? 'pine' : k < 0.26 ? 'fruit' : 'leaf', pal: dark ? pick([PAL[1], PAL[1], PAL[3]]) : pick(PAL) })
  }
  trees.sort((a, b) => a.y - b.y)

  // 地面
  E(svg, 'rect', { width: W, height: H, fill: 'url(#fd-ground)' })
  const blot = E(svg, 'g', { filter: 'url(#fd-b8)', opacity: '.55' })
  for (let i = 0; i < 46; i++) E(blot, 'ellipse', { cx: f1(rr(0, W)), cy: f1(rr(300, H)), rx: f1(rr(20, 60)), ry: f1(rr(12, 34)), fill: pick(['#8ac460', '#3f7a3a', '#a4d870', '#4a8a40']) })
  for (const t of trees) E(blot, 'ellipse', { cx: f1(t.x + t.r * 0.3), cy: f1(t.y + t.r * 0.8), rx: f1(t.r * 1.5), ry: f1(t.r * 0.9), fill: '#183a1a', opacity: '.8' })
  E(svg, 'rect', { width: W, height: H, fill: 'url(#fd-grass)', opacity: '.55' })
  E(svg, 'rect', { width: W, height: H, fill: 'url(#fd-grass)', opacity: '.35', transform: 'translate(19 13)' })
  // 小川（岸の石・あし・はすの葉）
  let sd = `M-10 ${sy}`
  for (let x = 0; x <= W + 20; x += 25) sd += ` Q${x + 12} ${sy + (x % 50 ? 10 : -10)} ${x + 25} ${sy + rr(-4, 4)}`
  E(svg, 'path', { d: sd, stroke: '#3a5a2a', 'stroke-width': '34', fill: 'none', opacity: '.55' })
  E(svg, 'path', { d: sd, stroke: '#8a7a5a', 'stroke-width': '27', fill: 'none' })
  E(svg, 'path', { d: sd, stroke: 'url(#fd-water)', 'stroke-width': '22', fill: 'none' })
  E(svg, 'path', { d: sd, stroke: '#2a6a9a', 'stroke-width': '6', fill: 'none', opacity: '.35', transform: 'translate(0 6)' })
  E(svg, 'path', { d: sd, stroke: '#e8f8ff', 'stroke-width': '1.4', fill: 'none', 'stroke-dasharray': '5 16', opacity: '.85', class: 'flow', transform: 'translate(0 -4)' })
  E(svg, 'path', { d: sd, stroke: '#e8f8ff', 'stroke-width': '1', fill: 'none', 'stroke-dasharray': '3 22', opacity: '.6', class: 'flow', transform: 'translate(0 4)' })
  const bank = E(svg, 'g')
  for (let x = 4; x < W; x += rr(14, 26)) {
    for (const side of [-1, 1]) {
      const y = sy + side * 13 + rr(-2, 2)
      if (Math.abs(x - 140) < 30) continue
      if (rr(0, 1) < 0.5) rock(bank, x, y, rr(2.6, 4.4))
      else tuft(bank, x, y + 2, rr(7, 11), ['#2e6a2e', '#4f9a46', '#6ab04a'])
    }
  }
  for (const [x, dy] of [[36, -2], [308, 3], [332, -3]]) {
    E(bank, 'path', { d: `M${x} ${sy + dy} m-5 0 a5 4 0 1 0 9 -2 l-4 2Z`, fill: '#3a9a4a', stroke: '#1e5a2a', 'stroke-width': '.6' })
    if (x === 308) flower(bank, x + 1, sy + dy - 1, 1.6, '#ffb0d0')
  }
  // 道（ふち・わだち・小石・はみ出す草）
  E(svg, 'path', { d: rd, stroke: '#2a2010', 'stroke-width': '36', fill: 'none', opacity: '.25', 'stroke-linecap': 'round', filter: 'url(#fd-b2)' })
  E(svg, 'path', { d: rd, stroke: '#9a7444', 'stroke-width': '29', fill: 'none', 'stroke-linecap': 'round' })
  E(svg, 'path', { d: rd, stroke: '#d4b47c', 'stroke-width': '24', fill: 'none', 'stroke-linecap': 'round' })
  E(svg, 'path', { d: rd, stroke: 'url(#fd-dirt)', 'stroke-width': '24', fill: 'none', 'stroke-linecap': 'round' })
  E(svg, 'path', { d: rd, stroke: '#e8d2a0', 'stroke-width': '9', fill: 'none', 'stroke-linecap': 'round', opacity: '.55' })
  for (const off of [-6, 6]) {
    const sh = pts.map((p, i) => {
      const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], dx = q[0] - o[0], dy = q[1] - o[1], n = Math.hypot(dx, dy) || 1
      return [p[0] - (dy / n) * off, p[1] + (dx / n) * off]
    })
    E(svg, 'path', { d: 'M' + sh.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L'), stroke: '#a8824a', 'stroke-width': '1.6', fill: 'none', 'stroke-dasharray': '18 7 9 6', opacity: '.7' })
  }
  const edge = E(svg, 'g')
  pts.forEach((p, i) => {
    if (i % 2 || Math.abs(p[1] - sy) < 22) return
    const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], dx = q[0] - o[0], dy = q[1] - o[1], n = Math.hypot(dx, dy) || 1
    for (const side of [-1, 1]) {
      const x = p[0] - (dy / n) * side * 14, y = p[1] + (dx / n) * side * 14
      const t = rr(0, 1)
      if (t < 0.55) tuft(edge, x, y + 2, rr(5, 9), ['#3f7a3a', '#5a9a46', '#8ac460'])
      else if (t < 0.66) rock(edge, x, y, rr(2.2, 3.6))
    }
    if (rr(0, 1) < 0.15) E(edge, 'ellipse', { cx: f1(p[0] + rr(-6, 6)), cy: f1(p[1] + rr(-4, 4)), rx: '1.6', ry: '1.1', fill: '#8a7a64', stroke: '#5a4a34', 'stroke-width': '.4' })
  })
  // 橋（板・木目・欄干の柱と縄）
  const cross = pts.reduce((a, p) => (Math.abs(p[1] - sy) < Math.abs(a[1] - sy) ? p : a))
  const br = E(svg, 'g', { transform: `translate(${f1(cross[0])} ${sy})` })
  E(br, 'rect', { x: -22, y: -17, width: 46, height: 36, rx: 3, fill: '#1a2a3a', opacity: '.35', transform: 'translate(2 4)' })
  for (let k = 0; k < 7; k++) {
    E(br, 'rect', { x: -21 + rr(-1, 1), y: -17 + k * 5, width: 42, height: 4.6, rx: 1, fill: 'url(#fd-plank)', stroke: '#5a3a1a', 'stroke-width': '.7' })
    E(br, 'path', { d: `M${f1(rr(-16, -4))} ${-15 + k * 5} h${f1(rr(8, 16))}`, stroke: '#8a5a2a', 'stroke-width': '.5', opacity: '.8' })
    for (const nx of [-17, 17]) E(br, 'circle', { cx: nx, cy: -14.7 + k * 5, r: '.6', fill: '#3a2a1a' })
  }
  for (const x of [-24, 22]) {
    E(br, 'path', { d: `M${x + 1} -18 Q${x + 2.5} 0 ${x + 1} 18`, stroke: '#c8a46a', 'stroke-width': '1.2', fill: 'none' })
    for (const y of [-19, 17]) {
      E(br, 'rect', { x, y: y - 2, width: 3.4, height: 6, rx: 1.2, fill: '#7a4a22', stroke: '#3a2008', 'stroke-width': '.6' })
      E(br, 'ellipse', { cx: x + 1.7, cy: y - 2, rx: 1.7, ry: 0.9, fill: '#c89a5a' })
    }
  }
  // 道ばたの 花・石・きのこ・切り株・倒れた木
  const deco = E(svg, 'g')
  for (let i = 0; i < 300; i++) {
    const x = rr(0, W), y = rr(300, H), d = distPath(x, y)
    if (d < 20 || Math.abs(y - sy) < 22 || trees.some((t) => Math.hypot(t.x - x, t.y + t.r * 0.4 - y) < t.r)) continue
    const t = rr(0, 1)
    if (t < 0.38) tuft(deco, x, y, rr(5, 9), ['#2e6a2e', '#4f9a46', '#7ab850'])
    else if (t < 0.66 && d < 70) {
      const c = pick(['#ffffff', '#ffe060', '#ff9ab0', '#c0a8ff', '#8ad0ff'])
      for (let k = 0; k < 3; k++) flower(deco, x + rr(-6, 6), y + rr(-4, 4), rr(1.3, 1.9), c)
    } else if (t < 0.8) rock(deco, x, y, rr(3, 6), { moss: rr(0, 1) < 0.4 })
    else if (t < 0.9 && d < 90) {
      shroom(deco, x, y, rr(2.2, 3.2))
      if (rr(0, 1) < 0.6) shroom(deco, x + 5, y + 2, rr(1.6, 2.2))
    }
  }
  for (const [x, y] of [[40, 1060], [330, 880], [52, 560]]) {
    // 切り株
    E(deco, 'ellipse', { cx: x + 3, cy: y + 4, rx: 10, ry: 3.6, fill: '#000', opacity: '.25' })
    E(deco, 'path', { d: `M${x - 7} ${y} v-6 h14 v6 Q${x} ${y + 3} ${x - 7} ${y}Z`, fill: '#6a4220', stroke: '#2e1a0a', 'stroke-width': '.7' })
    E(deco, 'ellipse', { cx: x, cy: y - 6, rx: 7, ry: 3, fill: '#d8b078', stroke: '#6a4220', 'stroke-width': '.8' })
    E(deco, 'ellipse', { cx: x, cy: y - 6, rx: 4, ry: 1.6, fill: 'none', stroke: '#a87a44', 'stroke-width': '.6' })
  }
  {
    // 倒れた木
    const g = E(deco, 'g', { transform: 'translate(318 1190) rotate(-14)' })
    E(g, 'ellipse', { cx: 4, cy: 6, rx: 30, ry: 4, fill: '#000', opacity: '.25' })
    E(g, 'rect', { x: -26, y: -5, width: 52, height: 10, rx: 4, fill: 'url(#fd-bark)', stroke: '#1a100a', 'stroke-width': '.8' })
    E(g, 'ellipse', { cx: -26, cy: 0, rx: 3, ry: 5, fill: '#d8b078', stroke: '#6a4220', 'stroke-width': '.7' })
    E(g, 'path', { d: scallop(4, -5, 8, 3, 6, 0.2), fill: '#5a9a3a' })
    shroom(g, 14, -4, 2)
  }
  // 木（奥から手前へ）
  const tg = E(svg, 'g')
  for (const t of trees) {
    if (t.kind === 'pine') conifer(tg, t.x, t.y + t.r, t.r * 2.4, t.r * 1.5, PINE)
    else leafTree(tg, t.x, t.y, t.r, t.pal, { fruit: t.kind === 'fruit' ? pick(['#e0283a', '#ffb020']) : null })
  }
  // ボスの すみか（大きな うろの木）
  const lair = E(svg, 'g', { transform: 'translate(188 196)' })
  E(lair, 'ellipse', { cx: 0, cy: 20, rx: 120, ry: 80, fill: 'url(#fd-red)', class: 'pulse' })
  E(lair, 'ellipse', { cx: 8, cy: 48, rx: 74, ry: 14, fill: '#000', opacity: '.45' })
  for (const [dx, a] of [[-46, -1], [46, 1], [-22, -0.4], [24, 0.5], [0, 0]]) E(lair, 'path', { d: `M${dx * 0.4} 30 Q${dx} 38 ${dx * 1.5} ${46 + Math.abs(a) * 5}`, stroke: '#2a1a12', 'stroke-width': '10', fill: 'none', 'stroke-linecap': 'round' })
  E(lair, 'path', { d: 'M-36 46 Q-30 0 -42 -40 Q-20 -62 0 -58 Q24 -64 42 -42 Q30 0 38 46Z', fill: 'url(#fd-bark)', stroke: '#0e0806', 'stroke-width': '2' })
  for (let k = 0; k < 8; k++) E(lair, 'path', { d: `M${-28 + k * 8} 42 Q${-32 + k * 9} 0 ${-30 + k * 9} -46`, stroke: '#0e0806', 'stroke-width': '1.2', fill: 'none', opacity: '.5' })
  E(lair, 'path', { d: 'M-30 20 Q-20 12 -26 -10 M28 24 Q20 10 26 -14', stroke: '#6a4a32', 'stroke-width': '1.4', fill: 'none', opacity: '.6' })
  E(lair, 'path', { d: 'M-17 44 Q-19 10 0 3 Q19 10 17 44Z', fill: '#05030a', stroke: '#2a1a12', 'stroke-width': '2' })
  E(lair, 'ellipse', { cx: -6, cy: 22, rx: 3.6, ry: 2.3, fill: '#ff3a3a', class: 'eyes' })
  E(lair, 'ellipse', { cx: 6, cy: 22, rx: 3.6, ry: 2.3, fill: '#ff3a3a', class: 'eyes' })
  const dpal = ['#0e0818', '#1e1430', '#30264c', '#5a4a80']
  for (const [x, y, r] of [[-62, -62, 34], [62, -64, 34], [-32, -100, 30], [36, -104, 30], [0, -84, 46]]) canopy(lair, x, y, r, dpal, '#05030a')
  for (const [x, y] of [[-48, 42], [52, 40], [-60, 30]]) {
    E(lair, 'path', { d: `M${x} ${y} v-5`, stroke: '#c8e8ff', 'stroke-width': '1.6' })
    E(lair, 'ellipse', { cx: x, cy: y - 6, rx: 3.4, ry: 2, fill: '#7ad8ff', class: 'tw' })
  }
  for (let k = 0; k < 9; k++) E(lair, 'circle', { cx: f1(rr(-90, 90)), cy: f1(rr(-120, -30)), r: '1.6', fill: '#c8ff5a', class: 'tw', style: `animation-delay:${f1(-rr(0, 2))}s` })
  // 奥ほど暗い・霧
  E(svg, 'rect', { width: W, height: H, fill: 'url(#fd-dark)' })
  const fog = E(svg, 'g', { filter: 'url(#fd-b8)', opacity: '.45' })
  for (let i = 0; i < 10; i++) E(fog, 'ellipse', { class: 'drift', style: `animation-delay:${f1(-rr(0, 8))}s`, cx: f1(rr(0, W)), cy: f1(rr(260, 420)), rx: f1(rr(40, 80)), ry: f1(rr(10, 18)), fill: '#b8a8d8' })
  // こもれび（光の斑点と筋）
  E(svg, 'rect', { x: 0, y: 760, width: W, height: H - 760, fill: 'url(#fd-sun)' })
  const dap = E(svg, 'g', { filter: 'url(#fd-b8)', opacity: '.22' })
  for (let i = 0; i < 18; i++) E(dap, 'ellipse', { cx: f1(rr(0, W)), cy: f1(rr(600, H)), rx: f1(rr(12, 28)), ry: f1(rr(6, 12)), fill: '#fffbe0' })
  const rays = E(svg, 'g', { opacity: '.13' })
  for (let k = 0; k < 5; k++) E(rays, 'path', { d: `M${-60 + k * 70} 640 l40 0 l170 ${H - 640} l-60 0Z`, fill: '#fffbe0' })
  for (let k = 0; k < 14; k++) E(svg, 'circle', { class: 'mote', style: `animation-delay:${f1(-rr(0, 6))}s`, cx: f1(rr(10, W - 10)), cy: f1(rr(620, H - 40)), r: f1(rr(1.4, 3)), fill: 'url(#gMote)' })
  // ちょうちょ
  for (const [x, y, c] of [[70, 1010, '#ffe060'], [300, 1100, '#ffffff'], [250, 880, '#ff9ab0']]) {
    const b = E(svg, 'g', { class: 'fly', style: `animation-delay:${f1(-rr(0, 4))}s` })
    const w = E(b, 'g', { class: 'wing' })
    E(w, 'path', { d: `M${x} ${y} q-5 -5 -6 0 q1 4 6 0 q5 -5 6 0 q-1 4 -6 0Z`, fill: c, stroke: '#5a4a1a', 'stroke-width': '.5' })
    E(b, 'path', { d: `M${x} ${y - 2} v4`, stroke: '#3a2a10', 'stroke-width': '1' })
  }
}

/** 節の目印：入口の看板・くさむら（ひそむ目）・たおした あと */
export function drawNodes(g, at) {
  g.innerHTML = ''
  const [ex, ey] = NODES[0]
  const sign = E(g, 'g', { transform: `translate(${ex + 46} ${ey - 2})` })
  E(sign, 'ellipse', { cx: 3, cy: 14, rx: 22, ry: 3.4, fill: '#000', opacity: '.28' })
  for (const x of [-16, 16]) {
    E(sign, 'rect', { x: x - 1.8, y: -10, width: 3.6, height: 24, rx: 1, fill: '#6a4220', stroke: '#2e1a0a', 'stroke-width': '.7' })
    tuft(sign, x, 14, 6, ['#3f7a3a', '#5a9a46'])
  }
  E(sign, 'path', { d: 'M-34 -24 H34 L36 -21 V-6 L34 -3 H-34 L-36 -6 V-21Z', fill: 'url(#fd-board)', stroke: '#3a2008', 'stroke-width': '1.2', 'stroke-linejoin': 'round' })
  E(sign, 'path', { d: 'M-30 -20 q16 -2 32 0 t28 1 M-30 -8 q20 2 40 -1 t20 1', stroke: '#9a6a34', 'stroke-width': '.6', fill: 'none', opacity: '.7' })
  E(sign, 'path', { d: 'M-34 -24 H34', stroke: '#f4d8a0', 'stroke-width': '1', opacity: '.8' })
  for (const [x, y] of [[-31, -21], [31, -21], [-31, -6], [31, -6]]) E(sign, 'circle', { cx: x, cy: y, r: '1', fill: '#4a3a2a' })
  const tx = E(sign, 'text', { x: 0, y: -9.4, 'text-anchor': 'middle', 'font-size': '10', 'font-weight': '900', fill: '#3a1e08', textLength: '56', lengthAdjust: 'spacingAndGlyphs' })
  tx.textContent = 'はじまりの森'
  for (let i = 1; i <= 4; i++) {
    const [x, y] = NODES[i]
    const n = E(g, 'g', { transform: `translate(${x} ${y})` })
    if (i <= at) {
      E(n, 'ellipse', { cx: 0, cy: 2, rx: 20, ry: 5, fill: '#6a9a3a', opacity: '.5' })
      for (let k = 0; k < 11; k++) E(n, 'path', { d: `M${-18 + k * 3.6} 4 l${k % 2 ? 6 : -6} -3`, stroke: k % 3 ? '#7aa850' : '#a8cc70', 'stroke-width': '2', 'stroke-linecap': 'round' })
      const b = E(n, 'g', { transform: 'translate(-28 -10)' })
      E(b, 'circle', { r: 8.5, fill: '#1e5a2e', stroke: 'url(#gGold)', 'stroke-width': '2.2' })
      E(b, 'path', { d: 'M-3.8 0 L-1 2.9 L4.2 -3.2', stroke: '#fff', 'stroke-width': '2.3', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    } else {
      const bush = E(n, 'g', { class: `bush ${i === at + 1 ? 'near' : ''}` })
      E(bush, 'ellipse', { cx: 2, cy: 5, rx: 26, ry: 7, fill: '#081a0c', opacity: '.4' })
      for (let k = 0; k < 16; k++) {
        const bx = -19 + k * 2.6, h = 12 + ((k * 5) % 7)
        E(bush, 'path', { d: `M${f1(bx - 2.6)} 3 Q${f1(bx)} ${f1(-h * 0.5)} ${f1(bx + (k % 2 ? 2 : -2))} ${-h} Q${f1(bx + 1)} ${f1(-h * 0.4)} ${f1(bx + 2.6)} 3Z`, fill: '#123a1c' })
      }
      for (let k = 0; k < 22; k++) {
        const bx = -21 + k * 2, h = 15 + ((k * 7) % 11), lean = (k % 2 ? 1 : -1) * (2 + (k % 3))
        E(bush, 'path', { d: `M${f1(bx - 2.2)} 5 Q${f1(bx + lean * 0.3)} ${f1(-h * 0.55)} ${f1(bx + lean)} ${-h} Q${f1(bx + lean * 0.2 + 1)} ${f1(-h * 0.4)} ${f1(bx + 2.2)} 5Z`, fill: k % 4 === 0 ? '#6ab04a' : k % 3 ? '#2e6a34' : '#4f9a46', stroke: '#0e2a14', 'stroke-width': '.4' })
      }
      E(bush, 'ellipse', { cx: -4.4, cy: -6, rx: 2.4, ry: 1.6, fill: '#fff6a0', class: 'eyes' })
      E(bush, 'ellipse', { cx: 4.4, cy: -6, rx: 2.4, ry: 1.6, fill: '#fff6a0', class: 'eyes' })
      E(bush, 'circle', { cx: -4, cy: -6.4, r: '.6', fill: '#3a2a00' })
      E(bush, 'circle', { cx: 4.8, cy: -6.4, r: '.6', fill: '#3a2a00' })
      for (let k = 0; k < 6; k++) {
        const bx = -18 + k * 7, h = 9 + (k % 3) * 3
        E(bush, 'path', { d: `M${bx - 2} 6 Q${bx} ${-h * 0.4} ${bx + (k % 2 ? 3 : -3)} ${-h} Q${bx + 1} ${-h * 0.3} ${bx + 2} 6Z`, fill: '#4f9a46', stroke: '#0e2a14', 'stroke-width': '.4' })
      }
    }
  }
}

