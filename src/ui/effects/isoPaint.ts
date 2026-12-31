// 戦闘の実際の配置に、一度だけ原画の座標を合わせる。札や顔の文字は描き直さない。

import type { BattleState } from '../../data/saveSchema.ts'
import { visiblePanels } from '../../game/shufflePanel.ts'
import { type IsoBrush, type IsoStage, isoBrush, type Point } from './isoBrush.ts'
import { paintCards } from './isoCards.ts'
import { paintParty } from './isoParty.ts'
import { memberAnchor } from './memberAnchor.ts'
import type { CueMember, IsoCast } from './timeline.ts'

const { PI: pi, cos, sin } = Math
const tau = pi * 2,
  gold = '#ffcf65',
  ice = '#7bfbff',
  pale = '#fff6d5'

export function isoTargets(
  { event, members, options }: IsoCast,
  battle: BattleState,
  after: readonly CueMember[],
) {
  const changed = after.map((m) => {
    const before = members.find((prev) => prev.id === m.id)
    return {
      id: m.id,
      delta: m.hp - (before?.hp ?? m.hp),
      charged: m.cooldown < (before?.cooldown ?? 0),
    }
  })
  switch (event.spell) {
    case 'futatsukeshi':
      return (
        battle.current?.choiceOrder.flatMap((text, i) =>
          event.removed.includes(text) ? [i] : [],
        ) ?? []
      )
    case 'saabisu':
      return visiblePanels(battle).flatMap((o, i) =>
        (o.stars ?? 0) < (options[i]?.stars ?? 0) ? [i] : [],
      )
    case 'erabiboshi':
      return visiblePanels(battle).flatMap((o, i) => (o.genre === event.genre ? [i] : []))
    case 'attakasupu':
      return [event.targetId]
    case 'koutai':
      return [event.in]
    case 'mitooshi':
      return event.targetIds
    case 'wakeai':
      return changed
        .filter((m) => m.delta !== 0)
        .sort((a, b) => a.delta - b.delta)
        .map((m) => m.id)
    case 'iyashi':
      return changed.filter((m) => m.delta > 0).map((m) => m.id)
    case 'shionoaizu':
      return changed.filter((m) => m.charged).map((m) => m.id)
    default:
      return []
  }
}

export function playIso(
  canvas: HTMLCanvasElement,
  cast: IsoCast,
  battle: BattleState,
  after: readonly CueMember[],
  start: number,
  ms: number,
  signal: AbortSignal,
) {
  const g = canvas.getContext('2d'),
    root = canvas.closest('.battle')
  if (!g || !root || signal.aborted) return
  const keys = isoTargets(cast, battle, after)
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  function measure(layer: Element, ctx: CanvasRenderingContext2D): IsoStage {
    const box = canvas.getBoundingClientRect()
    const scale = 592 / Math.max(1, box.width)
    const pixelRatio = Math.min(1.5, window.devicePixelRatio / scale)
    canvas.width = Math.round(592 * pixelRatio)
    canvas.height = Math.round(box.height * scale * pixelRatio)
    ctx.scale(pixelRatio, pixelRatio)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const center = (el: Element): Point => {
      const r = el.getBoundingClientRect()
      return [(r.left - box.left + r.width / 2) * scale, (r.top - box.top + r.height / 2) * scale]
    }
    const buttons = Array.from(layer.querySelectorAll('.cmd > button.cbtn'))
    const cards = buttons.map(center)
    const bounds = buttons[0]?.getBoundingClientRect()
    const members = new Map(
      Array.from(layer.querySelectorAll<HTMLElement>('.face-col'), (el) => [
        el.dataset.member,
        center(memberAnchor(el.querySelector('.face') ?? el)),
      ]),
    )
    const enemy =
      layer.querySelector('.monster-art-pic, .mon-stage .monster-emoji') ??
      layer.querySelector('.mon-stage')
    const targets: Point[] = []
    for (const key of keys) {
      const p = typeof key === 'number' ? cards[key] : members.get(key)
      if (p) targets.push(p)
    }
    return {
      spell: cast.event.spell,
      targets,
      members: [...members.values()],
      cards,
      cardW: (bounds?.width ?? 0) * scale,
      cardH: (bounds?.height ?? 0) * scale,
      enemy: enemy ? center(enemy) : [296, 260],
    }
  }
  // 対応する画素密度が1未満のときも、右端・下端まで消す。
  const clear = () => {
    g.save()
    g.resetTransform()
    g.clearRect(0, 0, canvas.width, canvas.height)
    g.restore()
  }
  let stage = measure(root, g)
  const resize = new ResizeObserver(() => {
    stage = measure(root, g)
  })
  resize.observe(root)
  // 盾の原画は発動中だけ保持する。画面の回転後も位置は最新の stage で決める。
  const shieldArt = stage.spell === 'mamorinotate' ? prepareShield(stage) : null
  let frame = 0
  const draw = (now: number) => {
    clear()
    const t = Math.max(0, (now - start) / ms)
    if (t >= 1 || signal.aborted || motion.matches) return
    const b = isoBrush(g, stage, t)
    g.save()
    if (b.spell === 'miyaburu') reveal(b)
    else if (shieldArt) shield(b, shieldArt)
    else if (b.spell === 'mitooshi') vision(b)
    else {
      paintParty(b)
      paintCards(b)
    }
    g.restore()
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      clear()
    },
    { once: true },
  )
}
function reveal(b: IsoBrush) {
  const { t, cl, amp, s, glow, thread, shoot, path, ring, on, glitter, plus } = b
  plus(() => {
    const [x, y] = b.enemy,
      d = 109 * (0.62 + 0.38 * on)
    for (let j = 0; j < 3; j++)
      ring(x, y, d + 6 * j, d + 6 * j, cl, amp * (j === 1 ? 0.32 : 0.82), j === 0 ? 2.5 : 1)
    for (let j = 0; j < 60; j++) {
      const p = t * 1.7 + (j * tau) / 60,
        h = j % 5 ? 5 : 14
      path(
        [
          [x + cos(p) * (d + 8), y + sin(p) * (d + 8)],
          [x + cos(p) * (d + 8 + h), y + sin(p) * (d + 8 + h)],
        ],
        j % 5 ? 1 : 3,
        ice,
        amp * 0.8,
      )
    }
    const yy = y - 140 + 270 * s((t - 0.02) / 0.56)
    glow(x, yy, 189, 32, cl, amp * 0.64)
    thread(
      [
        [x - 175, yy],
        [x, yy],
        [x + 175, yy],
      ],
      ice,
      amp,
      2,
    )
    for (const j of [-1, 1])
      shoot((f) => [x + j * (95 + sin(pi * f) * 70), y - 220 * f], (t - 0.33) * 3, cl, 1)
    glitter(x, y, 257, 232, 60, cl, amp)
  })
}
// 六角形の模様と発光する縁は変わらない。最大描画倍率で一度だけ描き、
// 星や光の粒にまで shadowBlur がかからないよう描画先を分ける。
function prepareShield(stage: IsoStage) {
  const outline = new Path2D(
    'M0 -138 C53 -101 134 -102 211 -104 C209 6 161 102 0 142 C-161 102 -209 6 -211 -104 C-134 -102 -53 -101 0 -138 Z',
  )

  const layer = document.createElement('canvas')
  layer.width = 768
  layer.height = 576
  const ctx = layer.getContext('2d')
  const drawBase = ({ g, paint, grad, arc, polygon, cl }: IsoBrush) => {
    paint(() => {
      g.clip(outline)
      g.fillStyle = grad(-138, 280, '#d1ffff98', '#186ad75e', '#152a836b', '#65edffc4')
      g.fillRect(-215, -140, 430, 284)
      for (let j = -4; j <= 4; j++)
        for (let k = -5; k <= 5; k++) {
          const x = 48 * j + (k % 2) * 24,
            y = k * 42
          const pts = arc((f) => [x + 28 * sin(tau * f), y + 28 * cos(tau * f)], 6)
          polygon(pts, '#8bc5ff10', 1, '#9fefff73')
        }
    })
    paint(() => {
      g.shadowBlur = 21
      g.shadowColor = cl
      g.lineWidth = 6
      g.strokeStyle = '#79dfff'
      g.stroke(outline)
      g.lineWidth = 2
      g.strokeStyle = '#fffde3'
      g.stroke(outline)
    })
  }
  if (ctx) {
    ctx.translate(layer.width / 2, layer.height / 2)
    ctx.scale(1.5, 1.5)
    ctx.lineJoin = 'round'
    drawBase(isoBrush(ctx, stage, 1))
  }
  return { outline, layer: ctx ? layer : null, drawBase }
}

function shield(b: IsoBrush, { outline, layer, drawBase }: ReturnType<typeof prepareShield>) {
  const { g, t, cl, amp, u, s, paint, plus, grad, star, polygon, thread, glitter } = b
  const x = b.members.length ? b.members.reduce((sum, p) => sum + p[0], 0) / b.members.length : 296
  const y = b.members[0]?.[1] ?? b.enemy[1] + 235
  const z = s(t * 2.5)
  paint(() => {
    g.translate(x, y - 90 * z)
    g.scale(0.4 + 0.6 * z, 0.3 + 0.7 * z)
    g.globalAlpha = amp
    if (layer) g.drawImage(layer, -256, -192, 512, 384)
    else drawBase(b)
    paint(() => {
      g.clip(outline)
      plus(() => {
        const p = 760 * u - 370
        thread(
          [
            [p - 80, -166],
            [p, 0],
            [p + 80, 166],
          ],
          ice,
          0.74,
          27,
        )
      })
    })
    g.scale(0.952, 0.93)
    g.lineWidth = 1.7
    g.strokeStyle = '#fadd90'
    g.stroke(outline)
    for (const j of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const q = j * 33,
          y = k * 19 - 9
        polygon(
          [
            [q, y],
            [j * (128 - k * 16), y - 41 + k * 3],
            [j * (104 - k * 15), y - 13 + k * 3],
            [q, y + 11],
          ],
          grad(y - 35, 50, '#fffddb', '#88dbff', '#efffff'),
          1.7,
          '#ecdbab',
        )
      }
    polygon(
      [
        [0, -88],
        [44, -26],
        [0, 48],
        [-44, -26],
      ],
      '#205694',
      5,
      gold,
    )
    polygon(
      [
        [0, -71],
        [29, -26],
        [0, 27],
        [-29, -26],
      ],
      grad(-65, 95, pale, ice, '#1578f6'),
      2,
      pale,
    )
    plus(() => {
      star(0, -26, 49, 0.95)
      glitter(0, -25, 389, 208, 63, cl, 1)
    })
  })
}
function vision(b: IsoBrush) {
  const { t, u, on, amp, cl, plus, path, arc, thread, ring, star, glow, shoot, glitter } = b
  const x = b.enemy[0],
    y = b.enemy[1] + 50,
    w = 153 * on,
    h = 64 * on
  plus(() => {
    glow(x, y, 193, 83, '#9726ff', amp * 0.72)
    for (const j of [-1, 1]) {
      const pt = arc((f) => [x + w * (2 * f - 1), y + j * h * sin(pi * f)])
      thread(pt, cl, amp, 2.4)
      for (let k = 0; k < 15; k++) {
        const xx = (k + 0.5) / 15,
          yy = y + j * h * sin(pi * xx),
          a = xx * 2 - 1
        path(
          [
            [x + a * w, yy + j * 10],
            [x + a * (w + 12), yy + j * (k % 2 ? 15 : 24)],
          ],
          1.6,
          cl,
          amp,
        )
      }
    }
    const xx = x - 43 + 43 * cos(t * 6)
    ring(xx, y, 40, 40, cl, amp, 2)
    ring(xx, y, 34, 34, '#ffe8fb', amp, 1)
    for (let k = 0; k < 30; k++) {
      const z = (k * tau) / 30 + u
      path(
        [
          [xx + 20 * cos(z), y + 20 * sin(z)],
          [xx + 32 * cos(z), y + 32 * sin(z)],
        ],
        2,
        cl,
        amp * 0.75,
      )
    }
    star(xx, y, 29, amp)
    for (const [tx, ty] of b.targets)
      shoot(
        (f) => [xx + (tx - xx) * f, y + (ty - y) * f - 37 * sin(pi * f)],
        (t - 0.38) * 3.5,
        cl,
        1.45,
      )
    glitter(x, y, 335, 175, 40, cl, amp)
  })
}
