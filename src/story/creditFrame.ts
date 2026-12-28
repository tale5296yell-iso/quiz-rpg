export const beat = 6400
const fade = 1150
const rise = beat / 2
export const lastBeat = rise + 4100 + fade

function smooth(ms: number) {
  const t = Math.min(1, Math.max(0, ms / fade))
  return t * t * (3 - 2 * t)
}

// 最後の二行は他の組と同じ速さで下から入り、中央で止まる。
export function creditFrame(index: number, ms: number, final: boolean, still: boolean) {
  if (still) return { offset: 0, image: 1, roll: 1 }
  if (final) {
    return {
      offset: Math.max(0, ((rise - ms) / beat) * 100),
      image: 1,
      roll: smooth(Math.min(ms, lastBeat - ms)),
    }
  }
  return {
    offset: (0.5 - index - ms / beat) * 100,
    image: smooth(Math.min(ms, beat - ms)),
    roll: index === 0 ? smooth(ms) : 1,
  }
}
