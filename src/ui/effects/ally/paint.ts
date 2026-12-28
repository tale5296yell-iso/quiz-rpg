import { drawAttack } from './attack.ts'
import { type AllyBrush, type ArtName, allyBrush, type EffectOptions } from './brush.ts'
import { drawClassic } from './classic.ts'
import { drawDefense } from './defense.ts'
import { drawFlame } from './flame.ts'
import { drawGenre } from './genre.ts'
import { drawRewards } from './rewards.ts'
import { drawSky } from './sky.ts'
import { drawSupport } from './support.ts'
import { drawTools } from './tools.ts'
import { drawWater } from './water.ts'
export const drawings = {
  '2倍': (b) => drawClassic(b, '2倍'),
  星上げ: (b) => drawClassic(b, '星上げ'),
  かばう: (b) => drawClassic(b, 'かばう'),
  本気: (b) => drawFlame(b, '本気'),
  囲炉裏端: (b) => drawFlame(b, '囲炉裏端'),
  波の壁: (b) => drawWater(b, '波の壁'),
  雪の砦: (b) => drawWater(b, '雪の砦'),
  星読み: (b) => drawSky(b, '星読み'),
  闇隠れ: (b) => drawSky(b, '闇隠れ'),
  開く本: (b) => drawTools(b, '開く本'),
  直し屋: (b) => drawTools(b, '直し屋'),
  何度でも: (b) => drawAttack(b, '何度でも'),
  負けない2倍: (b) => drawAttack(b, '負けない2倍'),
  先駆け: (b) => drawAttack(b, '先駆け'),
  追い打ち: (b) => drawAttack(b, '追い打ち'),
  実りの歌: (b) => drawAttack(b, '実りの歌'),
  大にぎわい: (b) => drawAttack(b, '大にぎわい'),
  遠吠え: (b) => drawAttack(b, '遠吠え'),
  連携: (b) => drawAttack(b, '連携'),
  引き比べ: (b) => drawAttack(b, '引き比べ'),
  星火: (b) => drawDefense(b, '星火'),
  星拾い: (b) => drawDefense(b, '星拾い'),
  星の守り: (b) => drawDefense(b, '星の守り'),
  受け流し: (b) => drawDefense(b, '受け流し'),
  守りの輪: (b) => drawDefense(b, '守りの輪'),
  大きな傘: (b) => drawDefense(b, '大きな傘'),
  踏ん張り: (b) => drawDefense(b, '踏ん張り'),
  氷の心: (b) => drawDefense(b, '氷の心'),
  得意呼び: (b) => drawGenre(b, '得意呼び'),
  満ち潮: (b) => drawGenre(b, '満ち潮'),
  道しるべ: (b) => drawGenre(b, '道しるべ'),
  小さな扉: (b) => drawGenre(b, '小さな扉'),
  びっくり箱: (b) => drawGenre(b, 'びっくり箱'),
  早読み: (b) => drawSupport(b, '早読み'),
  傘のしずく: (b) => drawSupport(b, '傘のしずく'),
  聞き耳: (b) => drawSupport(b, '聞き耳'),
  応援: (b) => drawSupport(b, '応援'),
  もう一押し: (b) => drawSupport(b, 'もう一押し'),
  知恵の教え: (b) => drawSupport(b, '知恵の教え'),
  追い風: (b) => drawSupport(b, '追い風'),
  湯けむり: (b) => drawSupport(b, '湯けむり'),
  起こす: (b) => drawSupport(b, '起こす'),
  かけら集め: (b) => drawRewards(b, 0),
  経験アップ: (b) => drawRewards(b, 1),
  巣立ち: (b) => drawRewards(b, 2),
  流れ星: (b) => drawRewards(b, 3),
} satisfies Record<ArtName, (b: AllyBrush) => void>

// セリフ・選択肢・報酬の数字は実画面に任せ、原画の舞台だけを等倍で合わせる。
export function paintAlly(
  g: CanvasRenderingContext2D,
  options: EffectOptions,
  t: number,
  reward: boolean,
) {
  const { width, height } = g.canvas
  g.clearRect(0, 0, width, height)
  if (t <= 0 || t >= 1 || width === 0 || height === 0) return
  const b = allyBrush(g, options, t)
  const scale = Math.min(width / 592, height / (reward ? 540 : 474))
  g.save()
  try {
    g.lineJoin = 'round'
    g.lineCap = 'round'
    if (!reward) {
      g.fillStyle = b.grad(0, height, '#0b062200', '#010313', '#071526')
      g.globalAlpha = 0.57 * b.amp
      g.fillRect(0, 0, width, height)
      g.globalAlpha = 1
    }
    g.translate(width / 2, height / 2)
    g.scale(scale, scale)
    g.translate(-296, reward ? -270 : -265)
    if (!reward) {
      const bottom = 265 + height / (2 * scale)
      // 縦長端末でも発動光が顔の近くから入るようにする。
      if (bottom > 545 && t < 0.19) {
        b.plus(() => b.shoot((f) => [b.source, bottom - (bottom - 505) * f], t / 0.12, b.cl, 1.15))
      }
    }
    drawings[options.name](b)
  } finally {
    g.restore()
  }
}
