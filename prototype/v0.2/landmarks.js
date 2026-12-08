// 地図の8エリアの目印（中心 0,0。幅 やく ±46、下の地面が y=26 あたり）。光は左上から
import { E, f1, rr, seed } from './art.js'
import { canopy, conifer, leafTree, scallop, shroom, stem, tuft } from './paint.js'

export const LM_DEFS = `
<linearGradient id="lm-rockL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2d6be"/><stop offset=".55" stop-color="#a8987c"/><stop offset="1" stop-color="#6a5c48"/></linearGradient>
<linearGradient id="lm-rockD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a6c58"/><stop offset="1" stop-color="#352c22"/></linearGradient>
<radialGradient id="lm-cavein" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#4a2e18"/><stop offset=".45" stop-color="#1a0e08"/><stop offset="1" stop-color="#050306"/></radialGradient>
<linearGradient id="lm-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ee8f6"/><stop offset="1" stop-color="#2a7ab0"/></linearGradient>
<linearGradient id="lm-sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2c4"/><stop offset="1" stop-color="#e0bc74"/></linearGradient>
<linearGradient id="lm-sst" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe8ac"/><stop offset="1" stop-color="#e0a858"/></linearGradient>
<linearGradient id="lm-sstD" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c08a40"/><stop offset="1" stop-color="#7a5020"/></linearGradient>
<linearGradient id="lm-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfdeee"/></linearGradient>
<linearGradient id="lm-roofR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a6a"/><stop offset=".5" stop-color="#d0342c"/><stop offset="1" stop-color="#7a1410"/></linearGradient>
<linearGradient id="lm-roofB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7ac0ff"/><stop offset=".5" stop-color="#2e6ac8"/><stop offset="1" stop-color="#143a7a"/></linearGradient>
<linearGradient id="lm-wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff6e4"/><stop offset="1" stop-color="#d8bc94"/></linearGradient>
<radialGradient id="lm-win" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffd050"/><stop offset="1" stop-color="#d07810"/></radialGradient>
<linearGradient id="lm-brick" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d88058"/><stop offset="1" stop-color="#7a3420"/></linearGradient>
<linearGradient id="lm-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f0e4"/><stop offset=".5" stop-color="#a8a496"/><stop offset="1" stop-color="#55524a"/></linearGradient>
<linearGradient id="lm-copper" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd0a0"/><stop offset=".4" stop-color="#d0864a"/><stop offset="1" stop-color="#6a3410"/></linearGradient>
<linearGradient id="lm-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8f4ff"/><stop offset="1" stop-color="#5a9ac8"/></linearGradient>
<linearGradient id="lm-tower" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e2d4ff"/><stop offset=".45" stop-color="#9a84d8"/><stop offset="1" stop-color="#46367e"/></linearGradient>
<linearGradient id="lm-dome" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9ad8ff"/><stop offset=".5" stop-color="#2e6ad0"/><stop offset="1" stop-color="#14286e"/></linearGradient>
<linearGradient id="lm-marble" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e6eef8"/><stop offset="1" stop-color="#a8b8d0"/></linearGradient>
<linearGradient id="lm-cloud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c4d6ee"/></linearGradient>
<linearGradient id="lm-castle" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a7aa4"/><stop offset=".45" stop-color="#4a3c5e"/><stop offset="1" stop-color="#1a1424"/></linearGradient>
<linearGradient id="lm-roofV" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b04a6a"/><stop offset=".5" stop-color="#6a1a3a"/><stop offset="1" stop-color="#2a0614"/></linearGradient>
<radialGradient id="lm-red" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#fff0a0"/><stop offset=".45" stop-color="#ff5a2a"/><stop offset="1" stop-color="#8a0a0a"/></radialGradient>
<radialGradient id="lm-aura" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff3a4a" stop-opacity=".55"/><stop offset=".6" stop-color="#8a1a5a" stop-opacity=".25"/><stop offset="1" stop-color="#8a1a5a" stop-opacity="0"/></radialGradient>
<radialGradient id="lm-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6b0" stop-opacity=".9"/><stop offset="1" stop-color="#fff6b0" stop-opacity="0"/></radialGradient>
<radialGradient id="lm-magic" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d8b8ff" stop-opacity=".75"/><stop offset="1" stop-color="#8a5aff" stop-opacity="0"/></radialGradient>
<radialGradient id="lm-cyan" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#bff8ff" stop-opacity=".9"/><stop offset="1" stop-color="#3ad0ff" stop-opacity="0"/></radialGradient>
<linearGradient id="lm-ray" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff6c0" stop-opacity=".7"/><stop offset="1" stop-color="#fff6c0" stop-opacity="0"/></linearGradient>`

const P = (pts) => 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L') + 'Z'
const glint = (g, x, y, s, fill = '#fff') => E(g, 'path', { class: 'tw', d: `M${x} ${y - s} L${x + s * 0.28} ${y - s * 0.28} L${x + s} ${y} L${x + s * 0.28} ${y + s * 0.28} L${x} ${y + s} L${x - s * 0.28} ${y + s * 0.28} L${x - s} ${y} L${x - s * 0.28} ${y - s * 0.28}Z`, fill, style: `animation-delay:${f1(-rr(0, 2.6))}s` })
const shadow = (g, rx, ry = 7, y = 27) => E(g, 'ellipse', { cx: 4, cy: y, rx, ry, fill: '#0a1a10', opacity: '.35' })
const LEAF = ['#1f4a28', '#2e7a38', '#56a84a', '#b4e48c']
const LEAF2 = ['#1a4a30', '#2a6a48', '#46a066', '#a8e8b8']
const PINE = ['#0e2a1e', '#1e4a36', '#3a7a52', '#a8e0b0']

export const LM = {
  /** はじまりの森：大きな木（扉と窓のある木の家）とまわりの木・きのこ */
  forest(g) {
    seed(301)
    shadow(g, 46, 9)
    E(g, 'path', { d: scallop(0, 22, 44, 9, 12, 0.12), fill: '#4f9a3e', stroke: '#2a5a20', 'stroke-width': '1' })
    E(g, 'path', { d: scallop(-6, 20, 30, 5, 9, 0.12), fill: '#7ac05a' })
    conifer(g, -38, 20, 34, 17, PINE)
    conifer(g, 40, 18, 30, 15, PINE)
    leafTree(g, -24, -4, 13, LEAF2)
    leafTree(g, 26, -6, 13, LEAF)
    // 大きな木
    for (const [dx, a] of [[-14, -1], [14, 1], [-6, -0.5], [7, 0.5]]) E(g, 'path', { d: `M${dx * 0.4} 14 Q${dx} 18 ${dx * 1.5} ${22 + Math.abs(a)}`, stroke: '#4a2c14', 'stroke-width': '4', fill: 'none', 'stroke-linecap': 'round' })
    stem(g, 0, -6, 15, 26, '#7a4e2a', '#2e1a0a')
    E(g, 'path', { d: 'M-4 -2 Q-6 6 -4 14 M4 -4 Q6 4 5 12', stroke: '#3a2210', 'stroke-width': '.8', fill: 'none', opacity: '.6' })
    E(g, 'path', { d: 'M-4.6 19 V11 Q0 5 4.6 11 V19Z', fill: '#4a2a12', stroke: '#2a1408', 'stroke-width': '1' })
    E(g, 'path', { d: 'M-4.6 19 V11 Q0 5 4.6 11 V19', fill: 'none', stroke: '#c8945a', 'stroke-width': '.8' })
    E(g, 'circle', { cx: 2.6, cy: 14.4, r: '.8', fill: '#ffd34a' })
    E(g, 'circle', { cx: -5, cy: 3, r: 2.6, fill: 'url(#lm-win)', stroke: '#3a2008', 'stroke-width': '.9' })
    E(g, 'ellipse', { cx: -5, cy: 3, rx: 8, ry: 7, fill: 'url(#lm-glow)', opacity: '.5' })
    canopy(g, -14, -14, 14, LEAF)
    canopy(g, 15, -16, 14, LEAF)
    canopy(g, 0, -26, 20, LEAF)
    for (const [x, y, s] of [[-16, 24, 2.6], [-11, 25, 1.9], [18, 25, 2.2]]) shroom(g, x, y, s)
    tuft(g, -30, 26, 7, ['#3f7a3a', '#6ab04a'])
    tuft(g, 30, 26, 7, ['#3f7a3a', '#6ab04a'])
    for (const [x, y] of [[-20, -30], [22, -34], [32, 2]]) E(g, 'circle', { class: 'tw', cx: x, cy: y, r: 1.4, fill: '#e8ff8a', style: `animation-delay:${f1(-rr(0, 2))}s` })
  },

  /** うみべの洞窟：岩山の面・暗い口・つらら石・光る水晶・たいまつ・波 */
  cave(g) {
    seed(302)
    E(g, 'path', { d: 'M-50 22 Q-20 16 0 20 Q24 24 50 18 L50 32 L-50 32Z', fill: 'url(#lm-sea)' })
    E(g, 'path', { d: 'M-34 20 Q-10 14 14 18 Q30 20 40 16 L38 22 Q10 24 -34 24Z', fill: 'url(#lm-sand)' })
    E(g, 'path', { d: P([[-44, 22], [-42, 4], [-34, -14], [-20, -28], [-4, -36], [12, -32], [28, -22], [40, -6], [44, 22]]), fill: 'url(#lm-rockD)', stroke: '#241c14', 'stroke-width': '1.4', 'stroke-linejoin': 'round' })
    E(g, 'path', { d: P([[-42, 4], [-34, -14], [-20, -28], [-14, -10], [-30, 6]]), fill: 'url(#lm-rockL)' })
    E(g, 'path', { d: P([[-20, -28], [-4, -36], [12, -32], [4, -16], [-14, -10]]), fill: '#d8ccb4' })
    E(g, 'path', { d: P([[12, -32], [28, -22], [22, -6], [4, -16]]), fill: '#a8987c' })
    E(g, 'path', { d: P([[28, -22], [40, -6], [44, 22], [30, 22], [22, -6]]), fill: '#5a4c3c' })
    E(g, 'path', { d: P([[-42, 4], [-30, 6], [-26, 22], [-44, 22]]), fill: '#8a7a62' })
    E(g, 'path', { d: 'M-30 -6 l6 -6 l-2 -6 M14 -24 l4 8 l6 2 M32 4 l-4 8 M-36 12 l6 -2', stroke: '#2e261c', 'stroke-width': '.9', fill: 'none', opacity: '.7' })
    E(g, 'path', { d: scallop(-10, -32, 12, 4, 7, 0.2), fill: '#5aa04a' })
    E(g, 'path', { d: scallop(16, -28, 8, 3, 6, 0.2), fill: '#4a9040' })
    tuft(g, -14, -33, 6, ['#3f8a3a', '#6ab04a'])
    // 口
    E(g, 'path', { d: 'M-17 22 Q-19 -6 0 -11 Q19 -6 17 22Z', fill: 'url(#lm-cavein)', stroke: '#241c14', 'stroke-width': '1.4' })
    E(g, 'path', { d: 'M-17 22 Q-19 -6 0 -11', fill: 'none', stroke: '#e2d6be', 'stroke-width': '1.6', opacity: '.8' })
    for (const [x, l] of [[-9, 6], [-3, 9], [3, 7], [9, 5]]) E(g, 'path', { d: `M${x - 2} ${-9 + Math.abs(x) * 0.3} L${x} ${-9 + Math.abs(x) * 0.3 + l} L${x + 2} ${-9 + Math.abs(x) * 0.3}Z`, fill: '#6a5c48' })
    for (const [x, y] of [[-5, 13], [6, 10]]) E(g, 'circle', { cx: x, cy: y, r: 1.4, fill: '#ffe08a', class: 'eyes' })
    // 水晶
    E(g, 'ellipse', { cx: -32, cy: 12, rx: 12, ry: 10, fill: 'url(#lm-cyan)', class: 'pulse' })
    for (const [x, h, a] of [[-35, 13, -14], [-31, 17, 4], [-27, 10, 18]]) {
      E(g, 'path', { d: `M${x - 2.6} 20 L${x - 2} ${20 - h * 0.8} L${x} ${20 - h} L${x + 2} ${20 - h * 0.8} L${x + 2.6} 20Z`, fill: '#7ae0ff', stroke: '#1a6a9a', 'stroke-width': '.7', transform: `rotate(${a} ${x} 20)` })
      E(g, 'path', { d: `M${x - 1} ${20 - h * 0.75} L${x} ${20 - h * 0.95} V20`, stroke: '#e8fcff', 'stroke-width': '.8', transform: `rotate(${a} ${x} 20)` })
    }
    // たいまつ
    E(g, 'ellipse', { cx: 24, cy: 4, rx: 9, ry: 9, fill: 'url(#lm-glow)', class: 'flicker' })
    E(g, 'path', { d: 'M24 20 V6', stroke: '#5a3a1a', 'stroke-width': '2.2' })
    E(g, 'path', { d: 'M24 6 Q20.6 1 24 -4 Q27.4 1 24 6Z', fill: '#ff8a1a', class: 'flicker' })
    E(g, 'path', { d: 'M24 5 Q22.4 2 24 -1 Q25.6 2 24 5Z', fill: '#fff3a0' })
    E(g, 'path', { d: 'M-48 26 q6 -4 12 0 q6 4 12 0 M8 28 q6 -4 12 0 q6 4 12 0', stroke: '#ffffff', 'stroke-width': '1.8', fill: 'none', class: 'wave', 'stroke-linecap': 'round' })
  },

  /** さばくの遺跡：段のピラミッド・入口と金の帯・折れた柱・ヤシ・砂丘 */
  ruins(g) {
    seed(303)
    shadow(g, 48, 8)
    E(g, 'path', { d: 'M-50 28 Q-30 16 -6 22 Q20 14 50 26 L50 30 L-50 30Z', fill: 'url(#lm-sand)' })
    for (let k = 0; k < 4; k++) {
      const w = 36 - k * 8, yb = 24 - k * 11, h = 11, dep = 7
      E(g, 'path', { d: P([[w, yb], [w + dep, yb - 4], [w + dep, yb - h - 4], [w, yb - h]]), fill: 'url(#lm-sstD)', stroke: '#6a4418', 'stroke-width': '.8' })
      E(g, 'path', { d: P([[-w, yb - h], [w, yb - h], [w + dep, yb - h - 4], [-w + dep, yb - h - 4]]), fill: '#fff2c4', stroke: '#8a6024', 'stroke-width': '.7' })
      E(g, 'rect', { x: -w, y: yb - h, width: w * 2, height: h, fill: 'url(#lm-sst)', stroke: '#6a4418', 'stroke-width': '.9' })
      E(g, 'path', { d: `M${-w} ${yb - h / 2} H${w}`, stroke: '#b07a34', 'stroke-width': '.6', opacity: '.8' })
      for (let x = -w + 6; x < w; x += 8) E(g, 'path', { d: `M${x + (k % 2) * 4} ${yb - h} v${h / 2} M${x + 4 - (k % 2) * 4} ${yb - h / 2} v${h / 2}`, stroke: '#b07a34', 'stroke-width': '.5', opacity: '.7' })
    }
    E(g, 'path', { d: P([[-5, -20], [5, -20], [3, -27], [-3, -27]]), fill: 'url(#lm-sst)', stroke: '#6a4418', 'stroke-width': '.8' })
    E(g, 'path', { d: 'M-3 -27 L0 -33 L3 -27Z', fill: 'url(#gGold)', stroke: '#6a4010', 'stroke-width': '.6' })
    glint(g, 0, -33, 4)
    E(g, 'rect', { x: -12, y: 2, width: 24, height: 3, fill: 'url(#gGold)', stroke: '#6a4010', 'stroke-width': '.5' })
    for (let x = -10; x <= 10; x += 4) E(g, 'circle', { cx: x, cy: 3.5, r: '.8', fill: '#7a4a10' })
    E(g, 'path', { d: 'M-6 24 V12 Q0 6 6 12 V24Z', fill: '#2a1608', stroke: '#6a4418', 'stroke-width': '1' })
    E(g, 'ellipse', { cx: 0, cy: 18, rx: 3, ry: 4, fill: 'url(#lm-glow)', opacity: '.5' })
    for (const [x, h, broken] of [[-44, 24, false], [44, 16, true]]) {
      E(g, 'rect', { x: x - 4, y: 26 - h, width: 8, height: h, fill: 'url(#lm-sst)', stroke: '#6a4418', 'stroke-width': '.9' })
      E(g, 'path', { d: `M${x - 1.4} ${27 - h} V25 M${x + 1.6} ${27 - h} V25`, stroke: '#b07a34', 'stroke-width': '.7' })
      if (broken) E(g, 'path', { d: `M${x - 4} ${26 - h} l2 -3 l2 2 l2 -4 l2 5Z`, fill: '#ffe8ac', stroke: '#6a4418', 'stroke-width': '.7' })
      else E(g, 'rect', { x: x - 6, y: 23 - h, width: 12, height: 3.4, rx: 1, fill: '#ffe8ac', stroke: '#6a4418', 'stroke-width': '.8' })
    }
    E(g, 'path', { d: 'M38 26 l3 -2 l4 1 l2 2Z', fill: '#e0b060', stroke: '#6a4418', 'stroke-width': '.6' })
    const palmAt = (x, y, s) => {
      E(g, 'path', { d: `M${x} ${y} Q${x + 3 * s} ${y - 10 * s} ${x + 1 * s} ${y - 20 * s}`, stroke: '#7a5a32', 'stroke-width': f1(2.4 * s), fill: 'none', 'stroke-linecap': 'round' })
      for (const a of [-165, -125, -70, -30, 10]) {
        const r = (a * Math.PI) / 180
        E(g, 'path', { d: `M${x + s} ${y - 20 * s} q${f1(Math.cos(r) * 6 * s)} ${f1(Math.sin(r) * 6 * s - 3 * s)} ${f1(Math.cos(r) * 12 * s)} ${f1(Math.sin(r) * 12 * s + 2 * s)}`, stroke: '#2e8a3a', 'stroke-width': f1(2.8 * s), fill: 'none', 'stroke-linecap': 'round' })
      }
    }
    palmAt(-34, 26, 0.9)
    E(g, 'path', { d: 'M-24 28 q6 -4 12 0 M20 27 q5 -3 10 0', stroke: '#c8a060', 'stroke-width': '1', fill: 'none' })
  },

  /** ゆきやまの村：雪山・雪をかぶった家（あかりの窓・煙突）・雪の針葉樹・雪だるま */
  snow(g) {
    seed(304)
    shadow(g, 46, 7)
    E(g, 'path', { d: P([[-46, 18], [-12, -40], [6, -14], [18, -30], [46, 18]]), fill: 'url(#lm-rockD)', stroke: '#3a4450', 'stroke-width': '1.2', 'stroke-linejoin': 'round' })
    E(g, 'path', { d: P([[-46, 18], [-12, -40], [-6, -8], [-24, 18]]), fill: '#8a96a6' })
    E(g, 'path', { d: 'M-12 -40 L-24 -18 L-19 -20 L-15 -15 L-10 -22 L-6 -17 L-2 -25 Z', fill: 'url(#lm-snow)' })
    E(g, 'path', { d: 'M18 -30 L10 -18 L14 -19 L18 -15 L22 -20 L26 -17Z', fill: 'url(#lm-snow)' })
    E(g, 'path', { d: scallop(0, 22, 48, 9, 12, 0.1), fill: 'url(#lm-snow)', stroke: '#a8bcd4', 'stroke-width': '.8' })
    conifer(g, -40, 22, 26, 14, PINE, true)
    conifer(g, 42, 20, 24, 13, PINE, true)
    const house = (x, y, w, roof, big) => {
      const h = big ? 13 : 10
      E(g, 'rect', { x: x - w, y: y - h, width: w * 2, height: h, fill: 'url(#lm-wall)', stroke: '#5a3e26', 'stroke-width': '1' })
      E(g, 'path', { d: `M${x - w} ${y - h + 3} H${x + w} M${x - w * 0.4} ${y - h} V${y}`, stroke: '#8a5a32', 'stroke-width': '1' })
      E(g, 'rect', { x: x + w * 0.35, y: y - h - 9, width: 4, height: 8, fill: '#8a6a5a', stroke: '#3a2a20', 'stroke-width': '.7' })
      for (let k = 0; k < 3; k++) E(g, 'circle', { class: 'smoke', style: `animation-delay:${-k}s`, cx: x + w * 0.35 + 2, cy: y - h - 12, r: 3.4, fill: '#eef2f6' })
      E(g, 'path', { d: `M${x - w - 3} ${y - h + 1} L${x} ${y - h - 11} L${x + w + 3} ${y - h + 1}Z`, fill: roof, stroke: '#3a1a10', 'stroke-width': '1', 'stroke-linejoin': 'round' })
      E(g, 'path', { d: `M${x - w - 4} ${y - h + 1} L${x} ${y - h - 12} L${x + w + 4} ${y - h + 1} Q${x + w * 0.5} ${y - h - 1} ${x + w * 0.2} ${y - h + 2} Q${x - w * 0.3} ${y - h - 1} ${x - w - 4} ${y - h + 1}Z`, fill: '#ffffff', stroke: '#b8c8dc', 'stroke-width': '.6' })
      for (let k = 0; k < 4; k++) E(g, 'path', { d: `M${x - w + k * w * 0.6} ${y - h + 1} l1 3.5 l1 -3.5`, fill: '#d8f0ff' })
      E(g, 'rect', { x: x - w * 0.8, y: y - h + 5, width: 5, height: 4.4, fill: 'url(#lm-win)', stroke: '#5a3e26', 'stroke-width': '.7' })
      E(g, 'path', { d: `M${x - w * 0.8 + 2.5} ${y - h + 5} v4.4 M${x - w * 0.8} ${y - h + 7.2} h5`, stroke: '#5a3e26', 'stroke-width': '.5' })
      E(g, 'ellipse', { cx: x - w * 0.8 + 2.5, cy: y - h + 7, rx: 7, ry: 5, fill: 'url(#lm-glow)', opacity: '.45' })
      E(g, 'path', { d: `M${x + w * 0.1} ${y} v-6 h4.4 v6`, fill: '#6a3e1e', stroke: '#2e1a0a', 'stroke-width': '.6' })
    }
    house(-14, 20, 11, 'url(#lm-roofR)', true)
    house(15, 22, 9, 'url(#lm-roofB)', false)
    // 雪だるま
    E(g, 'circle', { cx: 32, cy: 23, r: 4.4, fill: '#ffffff', stroke: '#a8bcd4', 'stroke-width': '.7' })
    E(g, 'circle', { cx: 32, cy: 16.6, r: 3, fill: '#ffffff', stroke: '#a8bcd4', 'stroke-width': '.7' })
    E(g, 'path', { d: 'M29.4 18.6 h5.4 l1.6 2.6', stroke: '#e0283a', 'stroke-width': '1.6', fill: 'none', 'stroke-linecap': 'round' })
    E(g, 'circle', { cx: 31, cy: 16, r: '.45', fill: '#222' })
    E(g, 'circle', { cx: 33, cy: 16, r: '.45', fill: '#222' })
    E(g, 'path', { d: 'M32 17 l2 .6 l-2 .3Z', fill: '#ff8a1a' })
    for (const [x, y] of [[-30, -18], [30, -30], [6, -36], [-2, -4]]) glint(g, x, y, 1.8)
  },

  /** からくり工場：れんがの建物・のこぎり屋根・回る大歯車・煙突・銅のタンクと管 */
  factory(g) {
    seed(305)
    shadow(g, 46, 8)
    E(g, 'path', { d: scallop(0, 22, 46, 8, 12, 0.08), fill: '#8a8676', stroke: '#4a463a', 'stroke-width': '.8' })
    const gear = (x, y, r, teeth, dur, rev) => {
      const gg = E(E(g, 'g', { transform: `translate(${x} ${y})` }), 'g', { style: `animation:spin ${dur}s linear infinite${rev ? ' reverse' : ''};transform-box:fill-box;transform-origin:center` })
      let d = ''
      for (let k = 0; k < teeth * 2; k++) {
        const a0 = (k / (teeth * 2)) * Math.PI * 2, a1 = ((k + 1) / (teeth * 2)) * Math.PI * 2, rr2 = k % 2 ? r * 0.8 : r
        d += (k ? ' L' : 'M') + f1(Math.cos(a0) * rr2) + ' ' + f1(Math.sin(a0) * rr2) + ' L' + f1(Math.cos(a1) * rr2) + ' ' + f1(Math.sin(a1) * rr2)
      }
      E(gg, 'path', { d: d + 'Z', fill: 'url(#gGold)', stroke: '#5a3a0e', 'stroke-width': '1' })
      E(gg, 'circle', { r: r * 0.55, fill: 'none', stroke: '#8a5a14', 'stroke-width': '1.2' })
      for (let k = 0; k < 4; k++) E(gg, 'circle', { cx: f1(Math.cos(k * 1.571) * r * 0.42), cy: f1(Math.sin(k * 1.571) * r * 0.42), r: f1(r * 0.12), fill: '#5a3a0e' })
      E(gg, 'circle', { r: r * 0.18, fill: '#fff3c0', stroke: '#5a3a0e', 'stroke-width': '.8' })
    }
    gear(-26, -14, 15, 10, 8, false)
    gear(-8, -24, 8, 7, 4.5, true)
    // 煙突
    E(g, 'path', { d: 'M20 22 L21 -34 H29 L30 22Z', fill: 'url(#lm-brick)', stroke: '#3a1a0e', 'stroke-width': '1' })
    for (let y = -28; y < 20; y += 8) E(g, 'path', { d: `M21 ${y} H29`, stroke: '#5a2a14', 'stroke-width': '.7' })
    E(g, 'rect', { x: 19.4, y: -37, width: 11.2, height: 4, rx: 1, fill: '#3a3a3a', stroke: '#1a1a1a', 'stroke-width': '.7' })
    for (let k = 0; k < 3; k++) E(g, 'circle', { class: 'smoke', style: `animation-delay:${-k}s`, cx: 25, cy: -42, r: 6, fill: '#d8d4cc' })
    // 建物
    E(g, 'rect', { x: -32, y: -4, width: 48, height: 26, fill: 'url(#lm-brick)', stroke: '#3a1a0e', 'stroke-width': '1.2' })
    for (let y = 0; y < 22; y += 4) E(g, 'path', { d: `M-32 ${y} H16`, stroke: '#7a3820', 'stroke-width': '.5', opacity: '.8' })
    for (let y = 0; y < 22; y += 4) for (let x = -30 + ((y / 4) % 2) * 3; x < 16; x += 6) E(g, 'path', { d: `M${x} ${y - 4} v4`, stroke: '#7a3820', 'stroke-width': '.5', opacity: '.6' })
    for (let k = 0; k < 4; k++) {
      const x = -32 + k * 12
      E(g, 'path', { d: P([[x, -4], [x, -16], [x + 12, -4]]), fill: 'url(#lm-metal)', stroke: '#3a3830', 'stroke-width': '1', 'stroke-linejoin': 'round' })
      E(g, 'path', { d: P([[x + 1, -6], [x + 1, -13], [x + 8, -6]]), fill: 'url(#lm-glass)', opacity: '.9' })
    }
    for (const x of [-27, -17, -7, 3]) {
      E(g, 'path', { d: `M${x} 10 V5 Q${x + 3} 2 ${x + 6} 5 V10Z`, fill: 'url(#lm-win)', stroke: '#3a1a0e', 'stroke-width': '.8' })
      E(g, 'path', { d: `M${x + 3} 3 V10`, stroke: '#3a1a0e', 'stroke-width': '.5' })
    }
    E(g, 'rect', { x: -10, y: 13, width: 12, height: 9, fill: '#4a4a52', stroke: '#1a1a1a', 'stroke-width': '.8' })
    for (let x = -8; x <= 0; x += 4) E(g, 'path', { d: `M${x} 13 v9`, stroke: '#2a2a2a', 'stroke-width': '.6' })
    // 銅のタンクと管
    E(g, 'path', { d: 'M16 6 H34 M34 6 V12', stroke: 'url(#lm-copper)', 'stroke-width': '3', fill: 'none' })
    E(g, 'rect', { x: 32, y: 8, width: 14, height: 16, rx: 6, fill: 'url(#lm-copper)', stroke: '#4a2008', 'stroke-width': '1' })
    for (const y of [12, 20]) E(g, 'path', { d: `M32 ${y} H46`, stroke: '#8a4a1a', 'stroke-width': '.8' })
    E(g, 'circle', { cx: 39, cy: 16, r: 2.6, fill: '#fff6e0', stroke: '#4a2008', 'stroke-width': '.7' })
    E(g, 'path', { d: 'M39 16 l1.4 -1.4', stroke: '#c8202a', 'stroke-width': '.7' })
    for (let k = 0; k < 2; k++) E(g, 'circle', { class: 'smoke', style: `animation-delay:${-k * 1.5}s`, cx: 44, cy: 6, r: 3, fill: '#ffffff' })
  },

  /** まほうの図書館：紫の石の塔・青い丸屋根と金の筋・月と星の飾り・あかりの窓・本の山・魔法の光 */
  library(g) {
    seed(306)
    E(g, 'ellipse', { cx: 0, cy: -4, rx: 46, ry: 40, fill: 'url(#lm-magic)', class: 'pulse' })
    shadow(g, 38, 7)
    E(g, 'path', { d: P([[-26, 26], [-22, 20], [22, 20], [26, 26]]), fill: '#9a8cb8', stroke: '#3a2e5a', 'stroke-width': '.8' })
    // 横の小さな棟
    E(g, 'rect', { x: -32, y: 2, width: 14, height: 19, fill: 'url(#lm-tower)', stroke: '#2a1e4a', 'stroke-width': '1' })
    E(g, 'path', { d: 'M-34 3 L-25 -10 L-16 3Z', fill: 'url(#lm-dome)', stroke: '#14205a', 'stroke-width': '1', 'stroke-linejoin': 'round' })
    E(g, 'path', { d: 'M-28 18 V11 Q-25 8 -22 11 V18Z', fill: 'url(#lm-win)', stroke: '#2a1e4a', 'stroke-width': '.7' })
    // 塔
    E(g, 'path', { d: 'M-15 21 L-13 -22 H13 L15 21Z', fill: 'url(#lm-tower)', stroke: '#2a1e4a', 'stroke-width': '1.2' })
    for (let y = -16; y < 20; y += 6) E(g, 'path', { d: `M-14 ${y} Q0 ${y + 2} 14 ${y}`, stroke: '#5a4a90', 'stroke-width': '.6', fill: 'none', opacity: '.8' })
    E(g, 'path', { d: 'M-10 -20 V19', stroke: '#f4ecff', 'stroke-width': '1.4', opacity: '.5' })
    E(g, 'path', { d: 'M-16 -4 Q0 -1 16 -4 L16 -1.6 Q0 1.4 -16 -1.6Z', fill: 'url(#gGold)', stroke: '#5a3a0e', 'stroke-width': '.6' })
    for (const [x, y] of [[-6, -15], [6, -15], [-6, 4], [6, 4]]) {
      E(g, 'path', { d: `M${x - 2.6} ${y + 7} V${y + 2} Q${x} ${y - 1.6} ${x + 2.6} ${y + 2} V${y + 7}Z`, fill: 'url(#lm-win)', stroke: '#2a1e4a', 'stroke-width': '.7' })
    }
    E(g, 'path', { d: 'M-4 21 V13 Q0 9 4 13 V21Z', fill: '#2a1a3a', stroke: '#c9963f', 'stroke-width': '.8' })
    // 丸屋根
    E(g, 'path', { d: 'M-16 -21 Q-16 -44 0 -46 Q16 -44 16 -21Z', fill: 'url(#lm-dome)', stroke: '#14205a', 'stroke-width': '1.2' })
    for (const x of [-8, 0, 8]) E(g, 'path', { d: `M${x * 2} -21 Q${x * 1.2} -38 0 -46`, stroke: 'url(#gGold)', 'stroke-width': '1.1', fill: 'none' })
    E(g, 'path', { d: 'M-12 -30 Q-10 -40 -3 -43', stroke: '#d8f0ff', 'stroke-width': '1.4', fill: 'none', opacity: '.7', 'stroke-linecap': 'round' })
    E(g, 'rect', { x: -17, y: -23, width: 34, height: 3, rx: 1, fill: 'url(#gGold)', stroke: '#5a3a0e', 'stroke-width': '.6' })
    E(g, 'path', { d: 'M0 -46 V-52', stroke: 'url(#gGold)', 'stroke-width': '1.6' })
    E(g, 'path', { d: 'M2.6 -58 A4.6 4.6 0 1 0 2.6 -51 A3.6 3.6 0 1 1 2.6 -58Z', fill: 'url(#gGold)', stroke: '#5a3a0e', 'stroke-width': '.5' })
    glint(g, 4, -55, 2.2, '#fff3b0')
    // 本の山
    for (const [x, c, rot] of [[-22, '#c8453a', -6], [-19, '#3aa05a', 4], [24, '#3a6ac8', 8], [28, '#d8a040', -4]]) E(g, 'rect', { x: x - 5, y: 18, width: 10, height: 4, rx: '.8', fill: c, stroke: '#2a1a1a', 'stroke-width': '.7', transform: `rotate(${rot} ${x} 20)` })
    E(g, 'rect', { x: 20, y: 13.6, width: 9, height: 4, rx: '.8', fill: '#8a5ac8', stroke: '#2a1a1a', 'stroke-width': '.7' })
    for (const [x, y] of [[-30, -20], [26, -30], [32, -6], [-22, -36]]) glint(g, x, y, 2.4, '#f0e0ff')
  },

  /** そらの神殿：雲の上の白い神殿（柱・三角屋根と金の日輪）・後光 */
  temple(g) {
    seed(307)
    for (let k = 0; k < 9; k++) {
      const a = (-160 + k * 17.5) * (Math.PI / 180)
      E(g, 'path', { d: `M0 -14 L${f1(Math.cos(a - 0.06) * 60)} ${f1(-14 + Math.sin(a - 0.06) * 60)} L${f1(Math.cos(a + 0.06) * 60)} ${f1(-14 + Math.sin(a + 0.06) * 60)}Z`, fill: 'url(#lm-ray)', opacity: '.55' })
    }
    E(g, 'path', { d: scallop(0, 24, 48, 10, 12, 0.15), fill: '#b4c8e4' })
    E(g, 'path', { d: scallop(-2, 20, 44, 9, 12, 0.15), fill: 'url(#lm-cloud)', stroke: '#a8bcd8', 'stroke-width': '.8' })
    for (const [x, y, r] of [[-38, 14, 9], [-26, 16, 10], [30, 16, 10], [40, 14, 8]]) E(g, 'circle', { cx: x, cy: y, r, fill: '#ffffff' })
    E(g, 'path', { d: P([[-32, 14], [32, 14], [30, 10], [-30, 10]]), fill: 'url(#lm-marble)', stroke: '#6a7a9a', 'stroke-width': '.8' })
    E(g, 'path', { d: P([[-29, 10], [29, 10], [27, 6], [-27, 6]]), fill: 'url(#lm-marble)', stroke: '#6a7a9a', 'stroke-width': '.8' })
    for (const x of [-22, -11, 0, 11, 22]) {
      E(g, 'rect', { x: x - 3, y: -17, width: 6, height: 23, fill: 'url(#lm-marble)', stroke: '#6a7a9a', 'stroke-width': '.8' })
      E(g, 'path', { d: `M${x - 1} -16 V5 M${x + 1.2} -16 V5`, stroke: '#a8b8d0', 'stroke-width': '.6' })
      E(g, 'rect', { x: x - 4.2, y: -19, width: 8.4, height: 2.6, rx: '.8', fill: '#ffffff', stroke: '#6a7a9a', 'stroke-width': '.6' })
      E(g, 'rect', { x: x - 4, y: 4, width: 8, height: 2.2, fill: '#f4f8fc', stroke: '#6a7a9a', 'stroke-width': '.5' })
    }
    E(g, 'rect', { x: -30, y: -24, width: 60, height: 5.4, fill: 'url(#lm-marble)', stroke: '#6a7a9a', 'stroke-width': '.9' })
    for (let x = -27; x < 28; x += 5) E(g, 'rect', { x, y: -22.6, width: 2.4, height: 2.6, fill: '#c4d2e4' })
    E(g, 'path', { d: P([[-33, -24], [0, -42], [33, -24]]), fill: 'url(#lm-marble)', stroke: '#6a7a9a', 'stroke-width': '1', 'stroke-linejoin': 'round' })
    E(g, 'path', { d: P([[-25, -26.4], [0, -39.4], [25, -26.4]]), fill: '#e2eaf6', stroke: '#a8b8d0', 'stroke-width': '.6' })
    E(g, 'circle', { cx: 0, cy: -31, r: 4.4, fill: 'url(#gGold)', stroke: '#6a4010', 'stroke-width': '.7' })
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2
      E(g, 'path', { d: `M${f1(Math.cos(a) * 5.4)} ${f1(-31 + Math.sin(a) * 5.4)} L${f1(Math.cos(a) * 7.4)} ${f1(-31 + Math.sin(a) * 7.4)}`, stroke: 'url(#gGold)', 'stroke-width': '1.2' })
    }
    for (const x of [-33, 33]) E(g, 'path', { d: `M${x} -24 q${x < 0 ? -4 : 4} -6 ${x < 0 ? -1 : 1} -9 q${x < 0 ? 2 : -2} 4 0 9Z`, fill: 'url(#gGold)' })
    E(g, 'path', { d: 'M0 -42 V-46', stroke: 'url(#gGold)', 'stroke-width': '1.4' })
    glint(g, 0, -48, 3)
    for (const [x, y] of [[-40, -14], [42, -26], [36, 2]]) glint(g, x, y, 2)
  },

  /** まおうの城：岩山の上の黒い城・円すい屋根の塔・赤い窓・落とし格子の門・溶岩・旗・稲妻 */
  castle(g) {
    seed(308)
    E(g, 'ellipse', { cx: 0, cy: -4, rx: 60, ry: 48, fill: 'url(#lm-aura)', class: 'pulse' })
    E(g, 'path', { d: P([[-52, 30], [-48, 20], [-42, 16], [-38, 10], [-30, 12], [-26, 6], [26, 6], [31, 11], [38, 8], [44, 16], [48, 18], [52, 30]]), fill: 'url(#lm-rockD)', stroke: '#120c10', 'stroke-width': '1.2', 'stroke-linejoin': 'round' })
    E(g, 'path', { d: 'M-44 24 l6 -6 l4 4 M30 22 l6 -8 l5 6 M-10 26 l4 -4', stroke: '#120c10', 'stroke-width': '.8', fill: 'none', opacity: '.7' })
    E(g, 'path', { d: P([[-40, 12], [-26, 8], [-20, 20], [-36, 26]]), fill: '#5a4a50' })
    E(g, 'path', { d: 'M-46 28 Q-20 22 0 26 Q20 30 46 26', stroke: '#ff6a1a', 'stroke-width': '2.4', fill: 'none', class: 'pulse' })
    E(g, 'path', { d: 'M-46 28 Q-20 22 0 26 Q20 30 46 26', stroke: '#ffd060', 'stroke-width': '.8', fill: 'none' })
    // 城壁
    E(g, 'rect', { x: -28, y: -8, width: 56, height: 18, fill: 'url(#lm-castle)', stroke: '#0e0814', 'stroke-width': '1.2' })
    for (let x = -28; x < 28; x += 6) E(g, 'rect', { x, y: -12, width: 3.6, height: 4.4, fill: '#5a4a6a', stroke: '#0e0814', 'stroke-width': '.7' })
    for (let y = -4; y < 10; y += 4) E(g, 'path', { d: `M-28 ${y} H28`, stroke: '#2a2034', 'stroke-width': '.5', opacity: '.8' })
    // 門
    E(g, 'path', { d: 'M-7 10 V0 Q0 -7 7 0 V10Z', fill: 'url(#lm-red)', stroke: '#0e0814', 'stroke-width': '1' })
    for (let x = -5; x <= 5; x += 2.5) E(g, 'path', { d: `M${x} ${-4 + Math.abs(x) * 0.5} V10`, stroke: '#1a1018', 'stroke-width': '.9' })
    for (let y = 1; y < 10; y += 3) E(g, 'path', { d: `M-7 ${y} H7`, stroke: '#1a1018', 'stroke-width': '.9' })
    // 塔
    const tower = (x, w, top, roofH) => {
      E(g, 'rect', { x: x - w / 2, y: top, width: w, height: 10 - top, fill: 'url(#lm-castle)', stroke: '#0e0814', 'stroke-width': '1.1' })
      for (let y = top + 6; y < 10; y += 6) E(g, 'path', { d: `M${x - w / 2} ${y} H${x + w / 2}`, stroke: '#2a2034', 'stroke-width': '.5' })
      E(g, 'path', { d: `M${x - w / 2 - 2.4} ${top + 1} L${x} ${top - roofH} L${x + w / 2 + 2.4} ${top + 1}Z`, fill: 'url(#lm-roofV)', stroke: '#0e0814', 'stroke-width': '1', 'stroke-linejoin': 'round' })
      E(g, 'path', { d: `M${x - w / 2 - 1.4} ${top} L${x - 0.6} ${top - roofH + 2}`, stroke: '#e08aa8', 'stroke-width': '.8', opacity: '.7' })
      for (const y of [top + 5, top + 13]) if (y < 4) E(g, 'rect', { x: x - 1.2, y, width: 2.4, height: 4.4, rx: 1.2, fill: 'url(#lm-red)' })
    }
    tower(-32, 12, -26, 14)
    tower(32, 12, -26, 14)
    tower(-15, 10, -20, 11)
    tower(15, 10, -20, 11)
    tower(0, 16, -42, 18)
    // 旗
    E(g, 'path', { d: 'M0 -60 V-72', stroke: '#2a2030', 'stroke-width': '1.2' })
    E(g, 'path', { d: 'M0 -72 Q5 -74 10 -71 Q6 -69 10 -66 Q5 -68 0 -66Z', fill: '#8a1a3a', stroke: '#2a0614', 'stroke-width': '.6' })
    E(g, 'circle', { cx: 0, cy: -36, r: 3, fill: 'url(#lm-red)', stroke: '#0e0814', 'stroke-width': '.8' })
    // こうもり
    for (const [x, y, s] of [[-38, -40, 1], [30, -52, 0.8], [44, -30, 0.7]]) E(g, 'path', { class: 'bat', d: `M${x} ${y} q${-3 * s} ${-3 * s} ${-7 * s} ${-1 * s} q${2 * s} ${1 * s} ${1 * s} ${3 * s} q${3 * s} ${-1 * s} ${6 * s} ${1 * s} q${3 * s} ${-2 * s} ${6 * s} ${-1 * s} q${-1 * s} ${-2 * s} ${1 * s} ${-3 * s} q${-4 * s} ${-2 * s} ${-7 * s} ${1 * s}Z`, fill: '#1a1020' })
    // 稲妻
    E(g, 'path', { class: 'flick', d: 'M38 -66 L32 -52 L37 -52 L30 -38', stroke: '#fff6c0', 'stroke-width': '1.6', fill: 'none', 'stroke-linejoin': 'bevel' })
  },
}
