// 描き込み用の共通の部品（光は左上から。影は右下へ落とす）
import { E, f1, pick, rr } from './art.js'

/** こぶのある ふち（茂み・雲・岩の形）。点を円周に置き、点と点を外にふくらむ弧でつなぐ */
export function scallop(cx, cy, rx, ry, n, jit = 0.12, a0 = 0) {
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * Math.PI * 2, k = 1 + rr(-jit, jit)
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k])
  }
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n], br = Math.hypot(q[0] - p[0], q[1] - p[1]) * rr(0.52, 0.64)
    d += ` A${f1(br)} ${f1(br)} 0 0 1 ${f1(q[0])} ${f1(q[1])}`
  }
  return d + 'Z'
}

/** 葉の茂み（上から見た木の冠）。pal: [影, 中間, 光, ハイライト] */
export function canopy(g, x, y, r, pal, rim = '#0a2010') {
  const n = Math.max(7, Math.round(r / 2.4))
  E(g, 'path', { d: scallop(x, y, r, r * 0.9, n, 0.1, rr(0, 1)), fill: pal[0], stroke: rim, 'stroke-width': f1(Math.max(0.8, r * 0.04)), 'stroke-opacity': '.6' })
  E(g, 'path', { d: scallop(x - r * 0.07, y - r * 0.1, r * 0.8, r * 0.7, n - 1, 0.13, rr(0, 1)), fill: pal[1] })
  // 葉のかたまりの影（中間の層の中に、下向きの弧）
  for (let i = 0; i < Math.round(r / 4.5); i++) {
    const a = rr(-0.3, Math.PI + 0.3), d = r * rr(0.25, 0.62), cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d * 0.8, s = r * rr(0.14, 0.22)
    E(g, 'path', { d: `M${f1(cx - s)} ${f1(cy)} a${f1(s)} ${f1(s * 0.8)} 0 0 0 ${f1(s * 2)} 0`, fill: 'none', stroke: pal[0], 'stroke-width': f1(Math.max(1, r * 0.07)), 'stroke-linecap': 'round', opacity: '.75' })
  }
  E(g, 'path', { d: scallop(x - r * 0.24, y - r * 0.28, r * 0.5, r * 0.42, Math.max(5, n - 3), 0.15, rr(0, 1)), fill: pal[2] })
  // 光の当たる葉のふち（上向きの弧）とハイライト
  for (let i = 0; i < Math.round(r / 5); i++) {
    const cx = x - r * rr(0.05, 0.55), cy = y - r * rr(0.1, 0.6), s = r * rr(0.08, 0.14)
    E(g, 'path', { d: `M${f1(cx - s)} ${f1(cy)} a${f1(s)} ${f1(s * 0.8)} 0 0 1 ${f1(s * 2)} 0`, fill: 'none', stroke: pal[3], 'stroke-width': f1(Math.max(0.8, r * 0.05)), 'stroke-linecap': 'round', opacity: '.9' })
  }
  for (let i = 0; i < Math.round(r / 7); i++) E(g, 'circle', { cx: f1(x - r * rr(0.15, 0.5)), cy: f1(y - r * rr(0.3, 0.6)), r: f1(r * rr(0.04, 0.07)), fill: '#fffbe0', opacity: '.55' })
}

/** 幹（根もとが広がる短い幹。茂みの下から見える） */
export function stem(g, x, y, w, h, col = '#5a3a20', dark = '#2e1c0e') {
  E(g, 'path', { d: `M${f1(x - w * 0.5)} ${f1(y)} Q${f1(x - w * 0.42)} ${f1(y + h * 0.7)} ${f1(x - w * 0.95)} ${f1(y + h)} L${f1(x + w * 0.95)} ${f1(y + h)} Q${f1(x + w * 0.42)} ${f1(y + h * 0.7)} ${f1(x + w * 0.5)} ${f1(y)}Z`, fill: col, stroke: dark, 'stroke-width': '.8' })
  E(g, 'path', { d: `M${f1(x + w * 0.1)} ${f1(y)} Q${f1(x + w * 0.2)} ${f1(y + h * 0.7)} ${f1(x + w * 0.7)} ${f1(y + h)}`, stroke: dark, 'stroke-width': f1(w * 0.3), fill: 'none', opacity: '.45' })
}

/** 広葉樹 1本（影・幹・茂み） */
export function leafTree(g, x, y, r, pal, opt = {}) {
  E(g, 'ellipse', { cx: f1(x + r * 0.35), cy: f1(y + r * 1.05), rx: f1(r * 1.05), ry: f1(r * 0.4), fill: '#081a0c', opacity: '.35' })
  stem(g, x, y + r * 0.45, r * 0.26, r * 0.62, opt.bark, opt.barkDark)
  canopy(g, x, y, r, pal)
  if (opt.fruit) for (let i = 0; i < Math.round(r / 4); i++) E(g, 'circle', { cx: f1(x + rr(-0.6, 0.6) * r), cy: f1(y + rr(-0.5, 0.5) * r), r: f1(Math.max(1.4, r * 0.08)), fill: opt.fruit, stroke: '#5a0a10', 'stroke-width': '.5' })
}

/** 針葉樹（段になった三角。左が光、右が影。段の下は小さくぎざぎざ） */
export function conifer(g, x, yb, h, w, pal, snow = false) {
  E(g, 'ellipse', { cx: f1(x + w * 0.35), cy: f1(yb + 1), rx: f1(w * 0.75), ry: f1(w * 0.22), fill: '#081a0c', opacity: '.35' })
  E(g, 'rect', { x: f1(x - w * 0.06), y: f1(yb - h * 0.14), width: f1(w * 0.12), height: f1(h * 0.15), fill: '#4a2e1a' })
  const tiers = 4
  for (let k = 0; k < tiers; k++) {
    const bot = yb - h * 0.12 - (tiers - 1 - k) * h * 0.19, top = bot - h * 0.4, tw = (w / 2) * (0.45 + (0.55 * (k + 1)) / tiers)
    const edge = (dir) => {
      let d = ''
      for (let j = 1; j <= 3; j++) {
        const px = x + dir * tw * (1 - j / 3), mx = x + dir * tw * (1 - (j - 0.5) / 3)
        d += ` Q${f1(mx)} ${f1(bot + h * 0.035)} ${f1(px)} ${f1(bot - (j === 3 ? 0 : h * 0.01))}`
      }
      return d
    }
    E(g, 'path', { d: `M${f1(x)} ${f1(top)} L${f1(x - tw)} ${f1(bot)}${edge(-1)}Z`, fill: pal[2], stroke: pal[0], 'stroke-width': '.7' })
    E(g, 'path', { d: `M${f1(x)} ${f1(top)} L${f1(x + tw)} ${f1(bot)}${edge(1)}Z`, fill: pal[1], stroke: pal[0], 'stroke-width': '.7' })
    E(g, 'path', { d: `M${f1(x - 0.5)} ${f1(top + 1)} L${f1(x - tw * 0.85)} ${f1(bot - 1)}`, stroke: pal[3], 'stroke-width': '.9', opacity: '.7' })
    if (snow) E(g, 'path', { d: `M${f1(x)} ${f1(top)} L${f1(x - tw * 0.55)} ${f1(top + (bot - top) * 0.55)} Q${f1(x - tw * 0.2)} ${f1(top + (bot - top) * 0.62)} ${f1(x + tw * 0.15)} ${f1(top + (bot - top) * 0.42)}Z`, fill: '#f6fbff' })
  }
}

/** 岩（光の面・影の面・ひび・苔） */
export function rock(g, x, y, s, opt = {}) {
  const lit = opt.lit ?? '#c4bcac', mid = opt.mid ?? '#8e8676', dark = opt.dark ?? '#5a5448'
  E(g, 'ellipse', { cx: f1(x + s * 0.3), cy: f1(y + s * 0.5), rx: f1(s * 1.2), ry: f1(s * 0.42), fill: '#081a0c', opacity: '.3' })
  E(g, 'path', { d: `M${f1(x - s)} ${f1(y + s * 0.4)} L${f1(x - s * 0.8)} ${f1(y - s * 0.35)} L${f1(x - s * 0.15)} ${f1(y - s * 0.8)} L${f1(x + s * 0.7)} ${f1(y - s * 0.45)} L${f1(x + s)} ${f1(y + s * 0.4)}Z`, fill: mid, stroke: '#2e2a24', 'stroke-width': '.8', 'stroke-linejoin': 'round' })
  E(g, 'path', { d: `M${f1(x - s * 0.8)} ${f1(y - s * 0.35)} L${f1(x - s * 0.15)} ${f1(y - s * 0.8)} L${f1(x + s * 0.7)} ${f1(y - s * 0.45)} L${f1(x + s * 0.05)} ${f1(y - s * 0.05)}Z`, fill: lit })
  E(g, 'path', { d: `M${f1(x + s * 0.05)} ${f1(y - s * 0.05)} L${f1(x + s * 0.7)} ${f1(y - s * 0.45)} L${f1(x + s)} ${f1(y + s * 0.4)} L${f1(x + s * 0.2)} ${f1(y + s * 0.4)}Z`, fill: dark })
  E(g, 'path', { d: `M${f1(x - s * 0.3)} ${f1(y + s * 0.3)} l${f1(s * 0.2)} ${f1(-s * 0.35)} l${f1(-s * 0.1)} ${f1(-s * 0.2)}`, stroke: '#2e2a24', 'stroke-width': '.6', fill: 'none', opacity: '.7' })
  if (opt.moss) E(g, 'path', { d: scallop(x - s * 0.35, y - s * 0.45, s * 0.35, s * 0.18, 6, 0.2), fill: '#5a9a3a', opacity: '.9' })
}

/** 草むら（細い葉を扇に） */
export function tuft(g, x, y, h, cols) {
  for (let k = -3; k <= 3; k++) {
    const l = k * h * 0.22 + rr(-1, 1), hh = h * rr(0.7, 1.1) * (1 - Math.abs(k) * 0.08)
    E(g, 'path', { d: `M${f1(x + k * 0.9 - 1)} ${f1(y)} Q${f1(x + k + l * 0.4)} ${f1(y - hh * 0.6)} ${f1(x + k + l)} ${f1(y - hh)} Q${f1(x + k + l * 0.3 + 0.6)} ${f1(y - hh * 0.5)} ${f1(x + k * 0.9 + 1)} ${f1(y)}Z`, fill: pick(cols) })
  }
}

/** 花（5枚の花びら＋芯） */
export function flower(g, x, y, s, col) {
  for (let k = 0; k < 5; k++) E(g, 'ellipse', { cx: f1(x + Math.cos(k * 1.257) * s), cy: f1(y + Math.sin(k * 1.257) * s), rx: f1(s * 0.75), ry: f1(s * 0.55), fill: col, stroke: '#00000022', 'stroke-width': '.4', transform: `rotate(${f1(k * 72)} ${f1(x + Math.cos(k * 1.257) * s)} ${f1(y + Math.sin(k * 1.257) * s)})` })
  E(g, 'circle', { cx: f1(x), cy: f1(y), r: f1(s * 0.55), fill: '#ffb020' })
}

/** きのこ（赤い傘に白い水玉） */
export function shroom(g, x, y, s) {
  E(g, 'ellipse', { cx: f1(x + s * 0.3), cy: f1(y + 0.5), rx: f1(s * 1.1), ry: f1(s * 0.3), fill: '#000', opacity: '.2' })
  E(g, 'path', { d: `M${f1(x - s * 0.3)} ${f1(y)} L${f1(x - s * 0.25)} ${f1(y - s)} H${f1(x + s * 0.25)} L${f1(x + s * 0.3)} ${f1(y)}Z`, fill: '#f6ead0', stroke: '#8a6a4a', 'stroke-width': '.5' })
  E(g, 'path', { d: `M${f1(x - s)} ${f1(y - s * 0.8)} Q${f1(x - s)} ${f1(y - s * 1.9)} ${f1(x)} ${f1(y - s * 1.9)} Q${f1(x + s)} ${f1(y - s * 1.9)} ${f1(x + s)} ${f1(y - s * 0.8)}Z`, fill: '#e0383a', stroke: '#6a0a10', 'stroke-width': '.6' })
  E(g, 'circle', { cx: f1(x - s * 0.4), cy: f1(y - s * 1.35), r: f1(s * 0.22), fill: '#fff' })
  E(g, 'circle', { cx: f1(x + s * 0.35), cy: f1(y - s * 1.2), r: f1(s * 0.16), fill: '#fff' })
  E(g, 'path', { d: `M${f1(x - s * 0.7)} ${f1(y - s * 1.3)} Q${f1(x - s * 0.5)} ${f1(y - s * 1.75)} ${f1(x - s * 0.05)} ${f1(y - s * 1.8)}`, stroke: '#ff9a9a', 'stroke-width': f1(s * 0.15), fill: 'none', 'stroke-linecap': 'round' })
}
