// 季節がめぐる暗い画面（プロローグの「夏が すぎて、葉が 落ちて、雪が 道を 隠した」）：
// 後ろで、はじめに葉が落ち、やがて雪に替わる（2026-12-15、いその決定）。動きを減らす設定では出さない（story.css）。

/** 葉（はじめの数秒だけ、1回ずつ落ちる）と雪（あとから、降り続ける）。位置と遅れは決まった値にする */
const LEAVES = [8, 22, 37, 51, 66, 79, 91, 15, 44, 72].map((x, i) => ({
  x,
  delay: (i * 0.37) % 2.6,
  hue: i % 3,
}))
const SNOW = Array.from({ length: 26 }, (_, i) => ({
  x: (i * 37 + 11) % 100,
  delay: 2.8 + ((i * 0.53) % 4.2),
  size: 3 + (i % 3) * 2,
}))

export function SeasonDrift() {
  return (
    <div className="st-drift" aria-hidden="true">
      {LEAVES.map(({ x, delay, hue }) => (
        <i
          key={`l${x}`}
          className={`st-leaf st-leaf-${hue}`}
          style={{ left: `${x}%`, animationDelay: `${delay}s` }}
        />
      ))}
      {SNOW.map(({ x, delay, size }) => (
        <i
          key={`s${x}`}
          className="st-drift-snow"
          style={{ left: `${x}%`, width: size, height: size, animationDelay: `${delay}s` }}
        />
      ))}
    </div>
  )
}
