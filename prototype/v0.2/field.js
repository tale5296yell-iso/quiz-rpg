// エリアの中のフィールドの試作：道を歩く → くさむらで モンスターに であう → 戦闘
import { cluster, decorateWindows, E, f1, pick, pine, rr, seed } from './art.js'
import { ICON, openSettings, SPELL_ICON, typer } from './battle.js'
import { FIELD_LINES, ruby, SPELLS } from './data.js'
import { showStatus, smooth } from './map.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** 裏のタブでは rAF が止まるので、時計で進める（進み方は時刻で決まる） */
const tick = (f) => (document.hidden ? setTimeout(() => f(performance.now()), 16) : requestAnimationFrame(f))
const W = 375, H = 1500

/** 道の節：0 入口、1〜4 くさむら（ザコ）、5 ボスの すみか */
const NODES = [[188, 1130], [104, 958], [266, 800], [108, 640], [262, 482], [188, 236]]
const ROUTE = [[200, H + 30], [192, 1290], ...NODES]

/** 区間 i（節 i → i+1）だけの道。全体の smooth と同じ曲線になる */
function segPath(i) {
  const p = ROUTE, k = i + 2
  const p0 = p[k - 1] ?? p[k], p1 = p[k], p2 = p[k + 1], p3 = p[k + 2] ?? p2
  const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
  return `M${p1.join(' ')} C${c1.map(f1).join(' ')} ${c2.map(f1).join(' ')} ${p2.join(' ')}`
}

const DEFS = `<defs>
<linearGradient id="fd-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c4a34"/><stop offset=".3" stop-color="#4f8a46"/><stop offset=".7" stop-color="#6aa64e"/><stop offset="1" stop-color="#7cb856"/></linearGradient>
<linearGradient id="fd-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140a26" stop-opacity=".88"/><stop offset=".22" stop-color="#1e1236" stop-opacity=".55"/><stop offset=".42" stop-color="#1e1236" stop-opacity="0"/></linearGradient>
<radialGradient id="fd-sun" cx=".15" cy=".75" r=".6"><stop offset="0" stop-color="#fff6c8" stop-opacity=".5"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient>
<radialGradient id="fd-red" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff2a3a" stop-opacity=".6"/><stop offset=".6" stop-color="#a0102a" stop-opacity=".25"/><stop offset="1" stop-color="#a0102a" stop-opacity="0"/></radialGradient>
<linearGradient id="fd-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd0e6"/><stop offset="1" stop-color="#3a90c0"/></linearGradient>
<linearGradient id="fd-bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a1a14"/><stop offset=".4" stop-color="#5a3e2a"/><stop offset="1" stop-color="#1a100c"/></linearGradient>
<filter id="fd-b2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="fd-b8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>`

const PAL = [
  ['#1f4a28', '#2e6a34', '#4f9a46', '#9ad07a'],
  ['#1a3e2a', '#28583a', '#3f7e4a', '#86bc78'],
  ['#3a4a14', '#5a7a22', '#8ab43a', '#d0ea7a'],
]

/** 主人公（ちびの勇者）。足もとが 0,0 */
const HERO = `<g class="bob">
<ellipse cx="0" cy="0" rx="11" ry="3.6" fill="#000" opacity=".32"/>
<path d="M-8 -23 Q-13 -9 -10 -2 L10 -2 Q13 -9 8 -23Z" fill="#c8303a" stroke="#5a0a14" stroke-width="1.2"/>
<rect x="-6" y="-9" width="4.6" height="8" rx="2" fill="#3a2a5a"/><rect x="1.4" y="-9" width="4.6" height="8" rx="2" fill="#3a2a5a"/>
<ellipse cx="-3.8" cy="-1.2" rx="3.4" ry="2" fill="#6a3e1e"/><ellipse cx="3.8" cy="-1.2" rx="3.4" ry="2" fill="#6a3e1e"/>
<path d="M-8 -23 Q-9 -12 -7 -8 H7 Q9 -12 8 -23 Q0 -27 -8 -23Z" fill="#2f6ac0" stroke="#0e2a5a" stroke-width="1.2"/>
<path d="M-6 -21 Q-6 -14 -5 -10" stroke="#7fb0ff" stroke-width="1.4" fill="none" opacity=".7"/>
<rect x="-7.6" y="-12.5" width="15.2" height="3" rx="1" fill="#6a4a1a"/><rect x="-1.6" y="-13" width="3.2" height="4" rx=".6" fill="url(#gGold)"/>
<path d="M7 -21 L15 -42" stroke="#dfe8f0" stroke-width="2.6" stroke-linecap="round"/><path d="M4.5 -24.5 L10.5 -21" stroke="url(#gGold)" stroke-width="2.4" stroke-linecap="round"/>
<circle cx="0" cy="-33" r="10.5" fill="#ffd8b0" stroke="#8a5a3a" stroke-width="1.2"/>
<path d="M-11 -33 Q-12 -46 0 -45.5 Q12 -46 11 -33 Q9 -38 6 -37 L5 -41 L2 -37 L-1 -41.5 L-3 -37 Q-8 -39 -11 -33Z" fill="#7a4a22" stroke="#3a200c" stroke-width="1.1" stroke-linejoin="round"/>
<ellipse cx="-3.6" cy="-31.5" rx="1.5" ry="2.1" fill="#2a1a10"/><ellipse cx="3.6" cy="-31.5" rx="1.5" ry="2.1" fill="#2a1a10"/>
<circle cx="-3.1" cy="-32.3" r=".55" fill="#fff"/><circle cx="4.1" cy="-32.3" r=".55" fill="#fff"/>
<ellipse cx="-6.4" cy="-28.4" rx="1.8" ry="1.1" fill="#ff8a8a" opacity=".55"/><ellipse cx="6.4" cy="-28.4" rx="1.8" ry="1.1" fill="#ff8a8a" opacity=".55"/>
<path d="M-1.4 -27.6 Q0 -26.6 1.4 -27.6" stroke="#8a3a2a" stroke-width="1" fill="none" stroke-linecap="round"/>
</g>`

function drawField(svg) {
  seed(52)
  svg.innerHTML = DEFS
  E(svg, 'rect', { width: W, height: H, fill: 'url(#fd-ground)' })
  // 地面のむら（明るい所・暗い所）
  const blot = E(svg, 'g', { filter: 'url(#fd-b8)', opacity: '.5' })
  for (let i = 0; i < 40; i++) E(blot, 'ellipse', { cx: f1(rr(0, W)), cy: f1(rr(300, H)), rx: f1(rr(20, 60)), ry: f1(rr(12, 34)), fill: pick(['#8ac460', '#3f7a3a', '#9ad06a', '#4a8a40']) })
  const rd = smooth(ROUTE)
  // 小川と橋（節2と節3のあいだ）
  const sy = 724
  let sd = `M-10 ${sy}`
  for (let x = 0; x <= W + 20; x += 25) sd += ` Q${x + 12} ${sy + (x % 50 ? 10 : -10)} ${x + 25} ${sy + rr(-4, 4)}`
  E(svg, 'path', { d: sd, stroke: '#2e5a3a', 'stroke-width': '30', fill: 'none', opacity: '.5' })
  E(svg, 'path', { d: sd, stroke: 'url(#fd-water)', 'stroke-width': '22', fill: 'none' })
  E(svg, 'path', { d: sd, stroke: '#e8f8ff', 'stroke-width': '1.6', fill: 'none', 'stroke-dasharray': '6 14', opacity: '.8', class: 'flow' })
  // 道
  E(svg, 'path', { d: rd, stroke: '#3a2e18', 'stroke-width': '34', fill: 'none', opacity: '.28', 'stroke-linecap': 'round', filter: 'url(#fd-b2)' })
  E(svg, 'path', { d: rd, stroke: '#b8925a', 'stroke-width': '27', fill: 'none', 'stroke-linecap': 'round' })
  E(svg, 'path', { d: rd, stroke: '#dcc08a', 'stroke-width': '19', fill: 'none', 'stroke-linecap': 'round' })
  E(svg, 'path', { d: rd, stroke: '#ead6a6', 'stroke-width': '7', fill: 'none', 'stroke-linecap': 'round', opacity: '.6' })
  // 道の点（距離をはかる）
  const probe = E(svg, 'path', { d: rd, fill: 'none', stroke: 'none' })
  const L = probe.getTotalLength(), pts = []
  for (let l = 0; l < L; l += 8) {
    const p = probe.getPointAtLength(l)
    pts.push([p.x, p.y])
  }
  probe.remove()
  const distPath = (x, y) => Math.min(...pts.map((p) => Math.hypot(p[0] - x, p[1] - y)))
  // 橋
  const cross = pts.reduce((a, p) => (Math.abs(p[1] - sy) < Math.abs(a[1] - sy) ? p : a))
  const br = E(svg, 'g', { transform: `translate(${f1(cross[0])} ${sy})` })
  E(br, 'rect', { x: -22, y: -16, width: 44, height: 32, rx: 3, fill: '#3a2414', opacity: '.35', transform: 'translate(2 3)' })
  for (let k = 0; k < 6; k++) E(br, 'rect', { x: -21, y: -15 + k * 5.2, width: 42, height: 4.6, rx: 1, fill: k % 2 ? '#a0703a' : '#b8824a', stroke: '#5a3a1a', 'stroke-width': '.8' })
  for (const x of [-23, 21]) E(br, 'rect', { x, y: -18, width: 3, height: 36, rx: 1.4, fill: '#6a4220' })
  // 道ばたの石・花・草
  const deco = E(svg, 'g')
  for (let i = 0; i < 330; i++) {
    const x = rr(0, W), y = rr(260, H), d = distPath(x, y)
    if (d < 16 || Math.abs(y - sy) < 18) continue
    const t = rr(0, 1)
    if (t < 0.55) {
      const h = rr(4, 9), c = pick(['#3f7a3a', '#5a9a46', '#8ac460'])
      E(deco, 'path', { d: `M${f1(x - 3)} ${f1(y)} l1 ${f1(-h)} l2 ${f1(h * 0.7)} l1.5 ${f1(-h * 1.1)} l1.5 ${f1(h * 1.1)} l2 ${f1(-h * 0.7)} l1 ${f1(h)}Z`, fill: c })
    } else if (t < 0.78 && d < 60) {
      const c = pick(['#fff', '#ffe060', '#ff9ab0', '#b8a0ff'])
      for (let k = 0; k < 5; k++) E(deco, 'circle', { cx: f1(x + Math.cos(k * 1.26) * 2.2), cy: f1(y + Math.sin(k * 1.26) * 2.2), r: '1.7', fill: c })
      E(deco, 'circle', { cx: f1(x), cy: f1(y), r: '1.2', fill: '#ffb020' })
    } else if (t < 0.9) {
      const r = rr(3, 7)
      E(deco, 'ellipse', { cx: f1(x + 1), cy: f1(y + 2), rx: f1(r * 1.2), ry: f1(r * 0.6), fill: '#000', opacity: '.2' })
      E(deco, 'ellipse', { cx: f1(x), cy: f1(y), rx: f1(r * 1.15), ry: f1(r * 0.8), fill: '#9a968a', stroke: '#4a463e', 'stroke-width': '.8' })
      E(deco, 'ellipse', { cx: f1(x - r * 0.3), cy: f1(y - r * 0.3), rx: f1(r * 0.5), ry: f1(r * 0.3), fill: '#d8d4c8', opacity: '.7' })
    } else if (d < 80) {
      E(deco, 'rect', { x: f1(x - 1), y: f1(y - 4), width: 2, height: 4, fill: '#f2e2c4' })
      E(deco, 'path', { d: `M${f1(x - 4)} ${f1(y - 3)} Q${f1(x)} ${f1(y - 9)} ${f1(x + 4)} ${f1(y - 3)}Z`, fill: '#d9473e' })
      E(deco, 'circle', { cx: f1(x - 1), cy: f1(y - 5.5), r: '.8', fill: '#fff' })
    }
  }
  // 木（奥から手前へ重ねる）
  const trees = []
  for (let i = 0; i < 520 && trees.length < 150; i++) {
    const x = rr(-20, W + 20), y = rr(80, H + 10), r = rr(15, 27)
    if (distPath(x, y + r * 0.6) < r + 20) continue
    if (Math.abs(y + r * 0.5 - sy) < 14) continue
    if (Math.hypot(x - 188, y - 236) < 90) continue
    if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < (t.r + r) * 0.62)) continue
    trees.push({ x, y, r, kind: rr(0, 1) < 0.18 ? 'pine' : 'leaf', pal: pick(y < 420 ? [PAL[1], PAL[1], PAL[0]] : PAL) })
  }
  trees.sort((a, b) => a.y - b.y)
  const tg = E(svg, 'g')
  for (const t of trees) {
    E(tg, 'ellipse', { cx: f1(t.x + 6), cy: f1(t.y + t.r * 0.95), rx: f1(t.r * 0.95), ry: f1(t.r * 0.38), fill: '#0e2a14', opacity: '.38' })
    if (t.kind === 'pine') pine(tg, t.x, t.y + t.r, t.r * 2.3, t.r * 1.5, '#1e4a36', '#3a7a52', '#a8e0b0', '#3a2414')
    else {
      E(tg, 'rect', { x: f1(t.x - 3), y: f1(t.y + t.r * 0.3), width: 6, height: f1(t.r * 0.7), rx: 2, fill: '#4a3020' })
      cluster(tg, t.x, t.y, t.r, t.pal, 8)
    }
  }
  // ボスの すみか（大きな うろの木）
  const lair = E(svg, 'g', { transform: 'translate(188 196)' })
  E(lair, 'ellipse', { cx: 0, cy: 20, rx: 120, ry: 80, fill: 'url(#fd-red)', class: 'pulse' })
  E(lair, 'ellipse', { cx: 6, cy: 46, rx: 70, ry: 14, fill: '#000', opacity: '.4' })
  for (const [dx, a] of [[-40, -1], [40, 1], [-18, -0.4], [22, 0.5]]) E(lair, 'path', { d: `M${dx * 0.4} 30 Q${dx} 36 ${dx * 1.4} ${44 + Math.abs(a) * 4}`, stroke: '#2a1a12', 'stroke-width': '9', fill: 'none', 'stroke-linecap': 'round' })
  E(lair, 'path', { d: 'M-34 44 Q-30 0 -40 -40 Q-20 -60 0 -56 Q24 -62 40 -42 Q30 0 36 44Z', fill: 'url(#fd-bark)', stroke: '#0e0806', 'stroke-width': '2' })
  for (let k = 0; k < 7; k++) E(lair, 'path', { d: `M${-26 + k * 8} 40 Q${-30 + k * 9} 0 ${-28 + k * 9} -44`, stroke: '#0e0806', 'stroke-width': '1.2', fill: 'none', opacity: '.5' })
  E(lair, 'path', { d: 'M-16 42 Q-18 10 0 4 Q18 10 16 42Z', fill: '#05030a' })
  E(lair, 'ellipse', { cx: -6, cy: 22, rx: 3.4, ry: 2.2, fill: '#ff3a3a', class: 'eyes' })
  E(lair, 'ellipse', { cx: 6, cy: 22, rx: 3.4, ry: 2.2, fill: '#ff3a3a', class: 'eyes' })
  for (const [x, y, r] of [[-60, -64, 36], [0, -84, 46], [58, -66, 36], [-30, -100, 30], [34, -104, 30]]) cluster(lair, x, y, r, ['#120a1e', '#1e1430', '#2e2448', '#4a3a6a'], 9)
  for (let k = 0; k < 7; k++) E(lair, 'circle', { cx: f1(rr(-80, 80)), cy: f1(rr(-110, -40)), r: '1.6', fill: '#c8ff5a', class: 'tw', style: `animation-delay:${f1(-rr(0, 2))}s` })
  // 奥ほど暗い・霧
  E(svg, 'rect', { width: W, height: H, fill: 'url(#fd-dark)' })
  const fog = E(svg, 'g', { filter: 'url(#fd-b8)', opacity: '.45' })
  for (let i = 0; i < 10; i++) E(fog, 'ellipse', { class: 'drift', style: `animation-delay:${f1(-rr(0, 8))}s`, cx: f1(rr(0, W)), cy: f1(rr(260, 420)), rx: f1(rr(40, 80)), ry: f1(rr(10, 18)), fill: '#b8a8d8' })
  // こもれび
  E(svg, 'rect', { x: 0, y: 760, width: W, height: H - 760, fill: 'url(#fd-sun)' })
  const rays = E(svg, 'g', { opacity: '.16' })
  for (let k = 0; k < 5; k++) E(rays, 'path', { d: `M${-60 + k * 70} 640 l40 0 l170 ${H - 640} l-60 0Z`, fill: '#fffbe0' })
  for (let k = 0; k < 14; k++) E(svg, 'circle', { class: 'mote', style: `animation-delay:${f1(-rr(0, 6))}s`, cx: f1(rr(10, W - 10)), cy: f1(rr(620, H - 40)), r: f1(rr(1.4, 3)), fill: 'url(#gMote)' })
}

/** 節の目印：入口の看板・くさむら（ひそむ目）・たおした あと */
function drawNodes(g, at) {
  g.innerHTML = ''
  const [ex, ey] = NODES[0]
  const sign = E(g, 'g', { transform: `translate(${ex + 34} ${ey - 4})` })
  E(sign, 'rect', { x: -1.6, y: -6, width: 3.2, height: 20, fill: '#5a3a1a' })
  E(sign, 'rect', { x: -22, y: -20, width: 44, height: 16, rx: 3, fill: '#c89a5a', stroke: '#5a3a1a', 'stroke-width': '1.6' })
  E(sign, 'text', { x: 0, y: -8.5, 'text-anchor': 'middle', 'font-size': '9', 'font-weight': '900', fill: '#3a2210' }).textContent = 'はじまりの森'
  for (let i = 1; i <= 4; i++) {
    const [x, y] = NODES[i]
    const n = E(g, 'g', { transform: `translate(${x} ${y})` })
    if (i <= at) {
      for (let k = 0; k < 9; k++) E(n, 'path', { d: `M${-16 + k * 4} 4 l${k % 2 ? 5 : -5} -4`, stroke: '#7aa850', 'stroke-width': '2', 'stroke-linecap': 'round' })
      const b = E(n, 'g', { transform: 'translate(-26 -10)' })
      E(b, 'circle', { r: 8, fill: '#1e5a2e', stroke: 'url(#gGold)', 'stroke-width': '2' })
      E(b, 'path', { d: 'M-3.6 0 L-1 2.8 L4 -3', stroke: '#fff', 'stroke-width': '2.2', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    } else {
      const bush = E(n, 'g', { class: `bush ${i === at + 1 ? 'near' : ''}` })
      E(bush, 'ellipse', { cx: 0, cy: 4, rx: 22, ry: 6, fill: '#0e2a14', opacity: '.35' })
      for (let k = 0; k < 15; k++) {
        const bx = -18 + k * 2.6, h = 14 + ((k * 7) % 9)
        E(bush, 'path', { d: `M${f1(bx - 2.4)} 4 Q${f1(bx)} ${-h * 0.5} ${f1(bx + (k % 2 ? 3 : -3))} ${-h} Q${f1(bx + 1)} ${-h * 0.4} ${f1(bx + 2.4)} 4Z`, fill: k % 3 ? '#2e6a34' : '#4f9a46' })
      }
      E(bush, 'ellipse', { cx: -4, cy: -6, rx: 2, ry: 1.4, fill: '#fff6a0', class: 'eyes' })
      E(bush, 'ellipse', { cx: 4, cy: -6, rx: 2, ry: 1.4, fill: '#fff6a0', class: 'eyes' })
    }
  }
}

export function showField(app, game, opts = {}) {
  const hero = game.hero
  if (opts.fresh || !game.run) {
    game.run = { at: 0 }
    hero.hp = hero.maxHp
    hero.mp = hero.maxMp
    game.combo = 0
    game.gauge = 0
    game.charged = false
    game.magic = null
  }
  if (opts.after != null) game.run.at = opts.after
  const run = game.run
  let busy = false

  app.innerHTML = `<div class="field">
    <div class="fview"><div class="fcam"><svg class="fmap" viewBox="0 0 ${W} ${H}" aria-hidden="true"></svg></div></div>
    <div class="fvig"></div>
    <div class="fhead">
      <div class="fplate">${ruby('はじまりの{森|もり}')}<span class="pips" aria-label="すすみぐあい"></span></div>
      <button class="gear" aria-label="せってい"><span>${ICON.gear}</span></button>
    </div>
    <div class="fhud">
      <div class="win fstat"></div>
      <div class="win msg fmsg">${''}<div class="text" aria-live="polite"></div></div>
      <div class="fcmd"><button class="cbtn sm" data-a="spell">${ICON.spell}じゅもん</button><button class="cbtn sm" data-a="status">${ICON.book}つよさ</button><button class="cbtn primary go big" data-a="go"></button></div>
    </div>
    <div class="fx"></div>
  </div>`
  const $ = (s) => app.querySelector(s)
  const svg = $('.fmap'), cam = $('.fcam'), view = $('.fview'), fx = $('.fx')
  drawField(svg)
  const nodesG = E(svg, 'g')
  const heroG = E(svg, 'g', { class: 'fhero' })
  heroG.innerHTML = HERO
  drawNodes(nodesG, run.at)
  decorateWindows(app)
  const say = typer($('.fmsg .text'), $('.fmsg'))

  let heroY = 0
  const place = (x, y) => {
    heroY = y
    heroG.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) scale(1.3)`)
  }
  /** カメラ：主人公より すこし先（ボスの手前では すみかが見えるまで）を見せる */
  const camTo = (y) => {
    const sc = view.clientWidth / W, vh = view.clientHeight, hud = $('.fhud').offsetHeight
    const target = (vh - hud) * (run.at >= 4 ? 0.9 : 0.72)
    const ty = Math.max(vh - H * sc, Math.min(0, target - y * sc))
    cam.style.transform = `translateY(${f1(ty)}px)`
  }
  const [hx, hy] = NODES[run.at]
  place(hx, hy)
  requestAnimationFrame(() => camTo(hy))
  const ro = new ResizeObserver(() => camTo(heroY))
  ro.observe(view)

  function renderStat() {
    const st = $('.fstat')
    st.innerHTML = `<span class="nm">${hero.name}<span class="lv">Lv ${hero.lv}</span></span>
      <span class="num">HP ${hero.hp}<small>/${hero.maxHp}</small></span><span class="bar hp"><i style="width:${(hero.hp / hero.maxHp) * 100}%"></i></span>
      <span class="num">MP ${hero.mp}<small>/${hero.maxMp}</small></span><span class="bar mp"><i style="width:${(hero.mp / hero.maxMp) * 100}%"></i></span>`
    $('.pips').innerHTML = [1, 2, 3, 4].map((i) => `<i class="${i <= run.at ? 'done' : ''}">${i <= run.at ? '✓' : ''}</i>`).join('') + ICON.crown
    const go = $('[data-a="go"]')
    go.textContent = run.at >= 4 ? 'いどむ' : 'すすむ'
    go.classList.toggle('boss', run.at >= 4)
  }
  const setBusy = (v) => {
    busy = v
    app.querySelectorAll('.fcmd button').forEach((b) => (b.disabled = v))
  }

  async function intro() {
    renderStat()
    setBusy(true)
    fxAdd('iris-out', '', 700)
    const line = run.at >= 4 ? `この さきに ${ruby('{森|もり}の ぬし')}が いる…<br>じゅんびは いい？` : ruby(FIELD_LINES[run.at])
    await say(line)
    setBusy(false)
  }
  function fxAdd(cls, style = '', ms = 1200) {
    const d = document.createElement('div')
    d.className = cls
    if (style) d.style.cssText = style
    fx.appendChild(d)
    setTimeout(() => d.remove(), ms)
    return d
  }

  async function walk(i, stopBefore = 0) {
    const p = E(svg, 'path', { d: segPath(i), fill: 'none', stroke: 'none' })
    const L = p.getTotalLength() - stopBefore
    const dur = RM() ? 0 : Math.max(900, L * 7)
    heroG.classList.add('walking')
    const t0 = performance.now()
    await new Promise((res) => {
      const step = (now) => {
        const t = dur ? Math.min(1, (now - t0) / dur) : 1
        const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
        const q = p.getPointAtLength(L * (0.12 * t + 0.88 * e))
        place(q.x, q.y)
        camTo(q.y)
        if (t < 1) tick(step)
        else res()
      }
      tick(step)
    })
    heroG.classList.remove('walking')
    p.remove()
  }

  async function advance() {
    if (busy) return
    setBusy(true)
    const next = run.at + 1
    const boss = next === 5
    await say(boss ? 'おくへ すすんだ…' : pick2(['みちを すすんだ…', 'ずんずん すすむ…', 'もりの おくへ…']), { fast: true })
    await walk(run.at, boss ? 80 : 50)
    if (boss) {
      fxAdd('redflash', '', 700)
      await say(`${ruby('{森|もり}の ぬし')}の すみかだ！`)
      await sleep(500)
    } else {
      const bush = nodesG.querySelectorAll('.bush')[0]
      bush?.classList.add('rustle')
      await sleep(RM() ? 200 : 450)
      const [x, y] = NODES[next]
      const bub = E(svg, 'g', { class: 'bang', transform: `translate(${x + 12} ${y - 52})` })
      bub.innerHTML = '<path d="M-11 -12 H11 Q15 -12 15 -8 V6 Q15 10 11 10 H4 L0 16 L-3 10 H-11 Q-15 10 -15 6 V-8 Q-15 -12 -11 -12Z" fill="#fff" stroke="#3a2a10" stroke-width="1.6"/><text x="0" y="5" text-anchor="middle" font-size="17" font-weight="900" fill="#d8331f">！</text>'
      await say('くさむらから なにかが とびだしてきた！')
      await sleep(RM() ? 300 : 450)
    }
    // であいの演出：2回 光って、まるく とじる
    if (!RM()) {
      fxAdd('flash', '', 300)
      await sleep(160)
      fxAdd('flash', '', 300)
      await sleep(160)
    }
    const hb = heroG.getBoundingClientRect(), fb = fx.getBoundingClientRect()
    fxAdd('iris-in', `left:${f1(hb.left - fb.left + hb.width / 2)}px;top:${f1(hb.top - fb.top + hb.height / 2)}px`, 2000)
    await sleep(RM() ? 300 : 650)
    run.at = next === 5 ? 4 : next
    game.go('battle', { stage: next - 1 })
  }
  const pick2 = (a) => a[Math.floor(Math.random() * a.length)]

  function openSpells() {
    if (busy) return
    const why = (s) => {
      if (s.id !== 'iyashi') return 'たたかいで つかう'
      if (hero.mp < s.mp) return 'MPが たりない'
      if (hero.hp >= hero.maxHp) return 'HPは まんたん'
      return ''
    }
    const row = (s) => {
      const w = why(s)
      return `<button class="srow ${s.kind}" data-s="${s.id}" ${w ? 'disabled' : ''}>${SPELL_ICON[s.fx ?? 'help']}<span><b>${s.name}</b><small>${w || s.desc}</small></span><span class="mpc"><small>MP</small>${s.mp}</span></button>`
    }
    const sh = document.createElement('div')
    sh.className = 'win sheet'
    sh.style.bottom = $('.fcmd').offsetHeight + 16 + 'px'
    sh.innerHTML = `<div class="sh-top"><h3>じゅもん</h3><span class="mpnow">MP ${hero.mp}</span></div>
      <p class="sgrp">たすける</p><div class="list">${SPELLS.filter((s) => s.kind === 'help').map(row).join('')}</div>
      <p class="sgrp">こうげき</p><div class="list">${SPELLS.filter((s) => s.kind === 'attack').map(row).join('')}</div>
      <button class="cbtn back" data-s="close">もどる</button>`
    $('.fhud').appendChild(sh)
    decorateWindows(sh)
    sh.querySelectorAll('[data-s]').forEach((x) => {
      x.onclick = async () => {
        sh.remove()
        if (x.dataset.s !== 'iyashi') return
        const s = SPELLS.find((v) => v.id === 'iyashi')
        hero.mp -= s.mp
        hero.hp = Math.min(hero.maxHp, hero.hp + Math.ceil(hero.maxHp / 2))
        renderStat()
        const hb = heroG.getBoundingClientRect(), fb = fx.getBoundingClientRect()
        for (let k = 0; k < 10; k++) fxAdd('heal-p', `left:${f1(hb.left - fb.left + rr(-4, hb.width + 4))}px;top:${f1(hb.top - fb.top + rr(10, hb.height))}px;animation-delay:${k * 60}ms`, 1600)
        await say('いやしを となえた！ HPが かいふくした')
      }
    })
  }

  $('[data-a="go"]').onclick = advance
  $('[data-a="spell"]').onclick = openSpells
  $('[data-a="status"]').onclick = () => showStatus(app, game)
  $('.gear').onclick = () => openSettings(app, game)
  intro()
  return () => ro.disconnect()
}
