export const beat = 6400
const fade = 1150

function smooth(ms: number) {
  const t = Math.min(1, Math.max(0, ms / fade))
  return t * t * (3 - 2 * t)
}

// 一組の中央が来るのは対応する絵の中間。感謝の二行だけは絵と一緒に静止させる。
export function creditFrame(index: number, ms: number, final: boolean, still: boolean) {
  const opacity = still ? 1 : smooth(Math.min(ms, beat - ms))
  return {
    offset: final || still ? 0 : (0.5 - index - ms / beat) * 100,
    image: final ? 1 : opacity,
    roll: final ? opacity : index === 0 && !still ? smooth(ms) : 1,
  }
}
