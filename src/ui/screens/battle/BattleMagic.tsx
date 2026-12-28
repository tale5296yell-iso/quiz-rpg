// 攻撃中だけ1枚の画布を敵の手前・数字の奥に置く。仲間の顔の位置を使うのは発射時だけ。
// 着弾と残りHPは attackSequence が決める。途中で描画を止めても進行や音には触れない。

import { useLayoutEffect, useRef } from 'react'
import { type AttackSequence, attackTime, flightMs } from '../../effects/attackSequence.ts'
import { attackVisual } from '../../effects/attackVisual.ts'
import { memberAnchor } from '../../effects/memberAnchor.ts'
import { burst, fly } from '../../effects/spellPaint.ts'

type Props = {
  readonly attack: AttackSequence
  readonly strong: boolean
  readonly fallback: (value: boolean) => void
}

export function BattleMagic({ attack, strong, fallback }: Props) {
  const node = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = node.current
    const stage = canvas?.closest('.mon-stage')
    const scene = canvas?.closest('.scene')
    const battle = scene?.closest('.battle')
    if (!canvas || !stage || !scene || !battle) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches) return
    const c = canvas.getContext('2d')
    if (!c) {
      fallback(true)
      return
    }
    const start = performance.now()
    const travel = flightMs(attack)
    const span = attackTime(600, attack.fast)
    const shots = attack.hits.map((hit, index) => ({
      hit,
      style: attackVisual(hit),
      last: index === attack.hits.length - 1,
      origin: 0,
    }))
    let frame = 0
    let scale = 1
    let bottom = 0
    const measure = () => {
      const room = scene.getBoundingClientRect()
      const mon = stage.getBoundingClientRect()
      const mark = canvas.parentElement?.getBoundingClientRect()
      if (!mark) return
      const x = mark.left - room.left,
        y = mark.top - room.top
      const pixel = Math.min(2, window.devicePixelRatio || 1)
      const width = Math.round(room.width * pixel)
      const height = Math.round(room.height * pixel)
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      canvas.style.left = `${-x}px`
      canvas.style.top = `${-y}px`
      const faces = Array.from(battle.querySelectorAll<HTMLElement>('.face-col'))
      for (const shot of shots) {
        const card = faces.find((f) => f.dataset.member === shot.hit.attacker)
        const face = card && memberAnchor(card).getBoundingClientRect()
        shot.origin = face ? face.left + face.width / 2 - mark.left : 0
      }
      bottom = room.height - y - 5
      scale = Math.min(
        1.12,
        room.width / 346,
        Math.max(0.46, mon.height / 255),
        Math.max(0.46, (room.height - 44) / 225),
      )
      c.setTransform(pixel, 0, 0, pixel, x * pixel, y * pixel)
    }
    const draw = () => {
      if (reduced.matches) return
      const elapsed = performance.now() - start
      c.save()
      c.resetTransform()
      c.clearRect(0, 0, canvas.width, canvas.height)
      c.restore()
      let active = false
      for (const { hit, style, last, origin } of shots) {
        const ms = elapsed - hit.impactMs
        if (hit.amount === 0 || ms >= span) continue
        active = true
        if (ms < -travel) continue
        c.save()
        const size = scale * (strong && last ? 1.08 : attack.weakness || hit.favorite ? 1 : 0.88)
        c.scale(size, size)
        if (ms < 0) fly(c, style, origin / size, bottom / size, 1 + ms / travel)
        else burst(c, style, ms / span, last && strong)
        c.restore()
      }
      if (active) frame = requestAnimationFrame(draw)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(scene)
    observer.observe(stage)
    draw()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [attack, strong, fallback])
  return <canvas className="bfx-magic" ref={node} />
}
