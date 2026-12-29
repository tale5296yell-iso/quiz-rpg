// 着弾時刻を過ぎても、画面にはまだ飛行中のコマが残り得る。
// まず画布・CSS に着弾を描く機会を渡し、次のコマで HP を更新する。
export function afterImpact(waitMs: number, update: () => void): () => void {
  let frame: number | undefined
  const timer = window.setTimeout(() => {
    frame = window.requestAnimationFrame(() => {
      frame = window.requestAnimationFrame(update)
    })
  }, waitMs)
  return () => {
    window.clearTimeout(timer)
    if (frame !== undefined) window.cancelAnimationFrame(frame)
  }
}
