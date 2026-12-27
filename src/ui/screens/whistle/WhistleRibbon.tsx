import { useLayoutEffect, useRef, useState } from 'react'
import { backdropFile } from '../../../data/art.ts'
import { ART_URLS } from '../../../data/load.ts'

type Paint = string | CanvasGradient
const colors: Record<string, readonly [string, string, string]> = {
  forest: ['#24be82', '#09725c', '#044336'],
  cave: ['#39ccda', '#087ca3', '#143769'],
  ruins: ['#e9ac45', '#a15316', '#7b2c16'],
  fruit: ['#ff8a81', '#d0254b', '#8e143d'],
  snow: ['#9be6ff', '#378ada', '#354f98'],
  festival: ['#fd714b', '#cf2a23', '#731433'],
  factory: ['#83a1a6', '#52606f', '#232937'],
  observatory: ['#8a74cc', '#414296', '#141650'],
  library: ['#b384c2', '#73428f', '#42204e'],
  volcano: ['#ed601b', '#9f2307', '#481116'],
  seatemple: ['#3bc5c2', '#067884', '#042849'],
  toyland: ['#f398c3', '#e23e7d', '#7b2667'],
  skytemple: ['#97cdff', '#e8f4ff', '#86bad4'],
  ice: ['#4fa8f1', '#295db3', '#0f2058'],
  darkforest: ['#7367ab', '#432952', '#181033'],
  castle: ['#ab2858', '#5f122e', '#260f23'],
}

export function WhistleRibbon({ area, name }: { readonly area: string; readonly name: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [unavailable, setUnavailable] = useState(false)
  useLayoutEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = typeof Path2D === 'undefined' ? null : canvas.getContext?.('2d')
    if (!ctx) {
      setUnavailable(true)
      return
    }
    // 紋章を待つ間と読み込みに失敗したときも、名前と飾りは表示しておく。
    draw(ctx, area, name, null)
    const url = ART_URLS[backdropFile(`emblem-${area}`)]
    if (!url) return
    const image = new Image()
    image.onload = () => draw(ctx, area, name, image)
    image.src = url
    return () => {
      image.onload = null
    }
  }, [area, name])
  if (unavailable) return <span className="wh-ribbon">{name}</span>
  return (
    <canvas
      className="wh-ribbon"
      ref={ref}
      width={1080}
      height={280}
      role="img"
      aria-label={name}
    />
  )
}

// 金の縁と折り返しは共通。布の色、左右の刺繍、地図の紋章をエリアごとに替える。
function draw(
  c: CanvasRenderingContext2D,
  area: string,
  name: string,
  crest: HTMLImageElement | null,
) {
  c.clearRect(0, 0, c.canvas.width, c.canvas.height)
  c.save()
  c.translate(540, 165)
  c.scale(1.84, 1.84)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const P = Math.PI,
    T = P * 2,
    { sin, cos } = Math,
    light = '#fff5ac',
    white = '#fffbed',
    amber = '#ffbd39',
    ice = '#a6faff',
    blue = '#1ccbd9',
    red = '#e93a4a',
    ink = '#522825'
  const [hi, mid, low] = colors[area] ?? ['#24be82', '#09725c', '#044336']
  function grad(y: number, Y: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, y, 0, Y)
    for (const [i, s] of colors.entries()) g.addColorStop(i / (colors.length - 1), s)
    return g
  }
  const gold = grad(-49, 53, '#ee9224', '#fff7ae', '#ffcf57', '#bb611e', '#ffed92', '#ffb432')
  function shape(data: string | Path2D, fill: Paint | null, stroke?: Paint, w = 1) {
    const q = typeof data === 'string' ? new Path2D(data) : data
    if (fill) {
      c.fillStyle = fill
      c.fill(q)
    }
    if (stroke) {
      c.lineWidth = w
      c.strokeStyle = stroke
      c.stroke(q)
    }
  }
  function line(p: string | Path2D, color: Paint = light, w = 1) {
    shape(p, null, color, w)
  }
  function move(x: number, y: number, rot: number, z: number, fn: () => void) {
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    c.scale(z, z)
    fn()
    c.restore()
  }
  function dot(x: number, y: number, r: number, color: Paint, stroke?: Paint, w?: number) {
    const p = new Path2D()
    p.arc(x, y, r, 0, T)
    shape(p, color, stroke, w)
  }
  function glint(x: number, y: number, r: number, color = light) {
    move(x, y, 0, r, () => {
      shape('M0 -1 Q.08 -.11 .75 0 Q.08 .11 0 1 Q-.08 .11 -.75 0 Q-.08 -.11 0 -1', color)
      dot(0, 0, 0.19, white)
    })
  }
  function stone(x: number, y: number, r: number, col: string) {
    move(x, y, 0, r, () => {
      shape('M0 -1 L.74 0 L0 1 L-.74 0Z', col, light, 0.11)
      shape('M0 -1 L0 .47 L-.74 0Z', '#ffffff85')
      shape('M.74 0 L0 1 L0 .27Z', '#28074488')
      dot(-0.12, -0.29, 0.12, 'white')
    })
  }
  function leaf(x: number, y: number, r: number, rot: number, col = '#6ed573') {
    move(x, y, rot, r, () => {
      shape('M0 0 Q-.1 -1 1 -1 Q1 -.06 0 0', col, light, 0.048)
      line('M0 0 L.84 -.84 M.4 -.4 L.4 -.73 M.54 -.54 L.84 -.55', light, 0.047)
    })
  }
  function pearl(x: number, y: number, r: number, col: string) {
    const g = c.createRadialGradient(x - r * 0.29, y - r * 0.35, r * 0.03, x, y, r)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(0.55, col)
    g.addColorStop(1, '#7c384477')
    dot(x, y, r, g, light, 1.2)
    dot(x - r * 0.3, y - r * 0.3, r * 0.18, 'white')
  }
  function wheel(x: number, y: number, r: number, n: number) {
    move(x, y, 0, r, () => {
      const p = new Path2D()
      for (let i = 0; i < 4 * n; i++) {
        const a = (i * T) / (4 * n),
          s = i % 4 < 2 ? 1 : 0.76
        p.lineTo(s * cos(a), s * sin(a))
      }
      p.closePath()
      shape(p, '#cb792c', light, 0.066)
      dot(0, 0, 0.55, low, amber, 0.115)
      dot(0, 0, 0.21, amber, white, 0.06)
    })
  }
  function ornament() {
    switch (area) {
      case 'forest':
        line('M111 14 Q144 16 165 -13 M117 26 Q137 13 163 24', gold, 1.8)
        for (let i = 0; i < 4; i++) {
          leaf(116 + 12 * i, 14 - 2 * i * i, 12 + i, -1.46, i % 2 ? '#31b482' : '#8ecc3b')
          leaf(116 + i * 12, 14 - i * i * 2, 10 + i, 0.5)
        }
        glint(164, -12, 10)
        break
      case 'cave':
        shape(
          'M110 16 Q127 22 139 8 C152 -9 168 -3 162 10 Q160 4 153 10 Q141 30 110 16',
          '#4be2e0',
          white,
          1.4,
        )
        line('M114 22 Q137 36 164 17', light, 1.8)
        pearl(138, -2, 8, '#ffcfdb')
        pearl(151, -12, 4.2, ice)
        pearl(120, 8, 3.5, ice)
        break
      case 'ruins':
        line(
          'M113 3 H124 V-7 H134 V-15 H157 M113 11 H123 V20 H134 V28 H155 M152 -7 H161 V16 H156',
          gold,
          3,
        )
        stone(141, 6, 17, '#00bfca')
        stone(119, 7, 5, amber)
        break
      case 'fruit':
        leaf(144, 0, 17, -1.23)
        leaf(141, -1, 16, -0.42)
        dot(142, 9, 15, '#ed7a18', light, 1.6)
        dot(142, 9, 12, '#ffb822', white, 1)
        for (let i = 0; i < 8; i++) move(142, 9, (i * P) / 4, 1, () => line('M0 0 L11 0', white, 1))
        pearl(121, 15, 6, red)
        pearl(158, 19, 7, red)
        break
      case 'snow':
        move(140, 5, 0, 1, () => {
          for (let i = 0; i < 6; i++) {
            c.rotate(P / 3)
            line('M0 0 V-20 M-5 -13 L0 -8 L5 -13 M-4 -18 L0 -14 L4 -18', white, 2.4)
          }
          dot(0, 0, 4.2, blue, white, 1.7)
        })
        glint(116, 14, 8)
        glint(162, -7, 7)
        break
      case 'festival':
        for (const [u, v, r, col] of [
          [148, 2, 19, light],
          [122, 11, 11, ice],
        ] as const)
          move(u, v, 0, r, () => {
            for (let j = 0; j < 12; j++) {
              c.rotate(P / 6)
              line('M0 -.3 L0 -.74', j % 2 ? white : col, 0.108)
              dot(0, -0.99, 0.067, col)
            }
          })
        line('M158 29 Q144 21 148 11 M132 26 Q123 24 123 17', amber, 1.3)
        break
      case 'factory':
        wheel(147, 2, 18, 11)
        wheel(121, 13, 10, 8)
        line('M131 25 H160', gold, 2)
        break
      case 'observatory':
        line('M114 11 L129 -7 L141 12 L157 -9 M141 12 L157 20', light, 1.28)
        for (const [u, v, r] of [
          [114, 11, 5],
          [129, -7, 9],
          [141, 12, 5],
          [157, -9, 11],
          [157, 20, 5],
        ] as const) {
          glint(u, v, r)
          dot(u, v, r * 0.24, white)
        }
        break
      case 'library':
        shape(
          'M119 21 Q121 -1 129 -5 L130 0 Q140 -15 165 -16 L155 -1 L149 1 L153 3 Q142 16 119 21',
          white,
          amber,
          1.5,
        )
        line('M111 26 L155 -9 M133 10 L133 1 M140 4 H148', gold, 2.1)
        stone(157, 16, 7, '#e161f0')
        break
      case 'volcano':
        shape(
          'M117 17 Q136 11 128 -8 L139 -1 Q138 -13 156 -21 Q147 -10 157 -2 Q165 5 159 18 L164 15 Q154 34 117 17',
          '#ff7521',
          light,
          1.5,
        )
        shape('M128 18 Q144 18 144 3 L147 9 L152 -3 Q164 24 128 18', light)
        stone(117, 1, 6, amber)
        break
      case 'seatemple':
        line(
          'M125 21 Q141 17 145 -13 M139 8 Q125 8 126 -5 M142 -1 L151 -7 V-13 M133 16 Q153 20 163 2 M152 13 V4',
          '#ff9889',
          4.5,
        )
        pearl(126, -7, 4, white)
        pearl(143, -13, 3.5, white)
        pearl(156, 20, 7, ice)
        pearl(116, 9, 4, ice)
        break
      case 'toyland':
        for (const [u, v, a, col, n] of [
          [125, 8, -0.26, blue, 3],
          [148, 1, 0.19, amber, 5],
        ] as const) {
          move(u, v, a, 1, () => {
            const p = new Path2D()
            if (p.roundRect) p.roundRect(-11, -11, 22, 22, 4)
            else p.rect(-11, -11, 22, 22)
            shape(p, col, white, 1.6)
            dot(0, 0, 2.3, low)
            for (let z = 0; z < n - 1; z++) {
              c.rotate(z === 2 ? P / 2 : P)
              dot(5.6, 5.6, 2.3, low)
            }
          })
        }
        glint(154, 21, 8)
        break
      case 'skytemple':
        shape(
          'M115 17 C120 -7 139 9 165 -21 Q166 -9 158 0 L164 -2 Q161 9 149 12 L156 13 Q136 29 115 17',
          white,
          '#b47419',
          1.7,
        )
        line('M116 17 Q145 10 157 -7 M132 13 L149 11 M132 13 L142 6', '#eab046', 1.8)
        stone(118, 14, 9, blue)
        break
      case 'ice':
        for (const [u, v, r] of [
          [124, 7, 0.65],
          [155, 7, 0.75],
          [140, 4, 1],
        ] as const)
          move(u, v, (u - 140) * 0.029, r, () => {
            shape('M0 -24 L10 -9 L8 15 L0 23 L-8 15 L-10 -9Z', ice, white, 1.4)
            shape('M0 -24 L0 22 L8 15 L10 -9Z', '#748ff8')
            shape('M0 -24 L-4 -9 L0 18 L4 -9Z', white)
            line('M-10 -9 H10', white)
          })
        break
      case 'darkforest':
        line('M111 19 Q125 3 135 22 C147 31 161 18 156 12 C143 -5 166 -2 163 11', '#c17edf', 2)
        move(135, 5, -0.27, 1, () => {
          shape('M-6 13 Q-1 -1 -5 -6 H5 Q2 8 8 15 Q0 19 -6 13', white, light)
          shape('M-17 1 C-17 -22 14 -24 16 0 Q-2 6 -17 1', '#c669f5', light, 1.5)
          dot(-6, -8, 3, white)
          dot(6, -5, 2, white)
        })
        glint(159, -10, 9, ice)
        glint(116, -4, 6)
        break
      case 'castle':
        shape(
          'M114 1 Q138 -16 165 -16 L157 -5 Q150 1 161 11 Q151 11 152 24 Q136 6 114 1',
          '#2a152d',
          gold,
          2,
        )
        line('M115 1 L156 -6 M115 1 L155 9', amber, 1.25)
        stone(130, 3, 15, '#ff1e4e')
        glint(129, -1, 7)
        break
    }
  }
  c.shadowColor = '#071122aa'
  c.shadowBlur = 28
  c.shadowOffsetY = 12
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(sign, 1)
    const folded = 'M142 -31 L240 -6 L211 19 L228 56 L134 35Z'
    shape(folded, grad(-25, 52, mid, low, mid), gold, 4)
    c.shadowColor = 'transparent'
    shape('M151 -23 L203 -15 L171 50 L135 36', '#12001366')
    line('M204 -8 L228 -3 L202 18 L218 46 L179 39', '#ffe898b5', 1)
    glint(195, 12, 10)
    glint(209, 1, 4)
    glint(200, 28, 4)
    c.restore()
  }
  const banner = new Path2D('M-181 -28 Q0 -83 181 -28 L170 52 Q0 12 -170 52Z')
  shape(banner, grad(-56, 56, hi, mid, mid, low, mid), ink, 10)
  c.shadowColor = 'transparent'
  c.shadowOffsetY = 0
  c.save()
  c.clip(banner)
  const shade = c.createLinearGradient(-180, 0, 180, 0)
  for (const [u, col] of [
    [0, '#180b2a9a'],
    [0.08, '#fffeda20'],
    [0.2, '#11082014'],
    [0.5, '#ffffff0d'],
    [0.8, '#11082014'],
    [0.92, '#fffeda20'],
    [1, '#180b2a9a'],
  ] as const)
    shade.addColorStop(u, col)
  c.fillStyle = shade
  c.fillRect(-182, -60, 364, 120)
  shape('M-180 -29 Q0 -80 180 -29 L180 -9 Q0 -58 -180 -9', '#fff5ad1a')
  c.restore()
  line(banner, gold, 6)
  c.save()
  c.scale(0.96, 0.84)
  line(banner, gold, 1.5)
  c.restore()
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(sign, 1)
    ornament()
    glint(175, -24, 10 + 2 * sin(sign))
    glint(168, 47, 7 + 2 * cos(sign))
    c.restore()
  }
  c.save()
  c.translate(0, -61)
  c.shadowColor = '#40200877'
  c.shadowBlur = 14
  c.shadowOffsetY = 6
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(sign, 1)
    shape('M16 -2 Q38 13 75 2 Q47 19 12 11Z', gold, ink, 0.8)
    glint(43, 6, 6)
    c.restore()
  }
  if (crest) {
    const z = 54 / Math.max(crest.width, crest.height)
    c.drawImage(
      crest,
      (-crest.width * z) / 2,
      (-crest.height * z) / 2,
      crest.width * z,
      crest.height * z,
    )
  } else {
    stone(0, 0, 15, amber)
  }
  c.restore()
  glint(17, -74, 5, white)
  c.textAlign = 'center'
  c.font = 'bold 42px "Noto Sans CJK JP","Hiragino Sans",sans-serif'
  // 長い名前は中央の幅に収め、縁の飾りにかぶらないようにする。
  const letters = Array.from(name),
    step = Math.min(43, 207 / letters.length),
    sy = Math.min(1, step / 36 + 0.14)
  letters.forEach((letter, i) => {
    c.save()
    const x = (i - (letters.length - 1) / 2) * step
    c.translate(x, 11 + x * x * 0.00075 - (1 - sy) * 14)
    c.rotate(x * 0.0015)
    c.scale(Math.min(1, step / (c.measureText(letter).width || 42)), sy)
    c.lineWidth = 5
    c.strokeStyle = area === 'skytemple' ? '#fffbe4' : low
    c.strokeText(letter, 0, 0)
    c.fillStyle = area === 'skytemple' ? '#204e84' : '#fffde2'
    c.fillText(letter, 0, 0)
    c.restore()
  })
  c.restore()
}
