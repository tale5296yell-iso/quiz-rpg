// 裏では音声が休止するため、効果音や自動送りも画面を見ている間だけ数える。
export function afterVisible(
  ms: number,
  run: () => void,
  onStop?: (remaining: number) => void,
): () => void {
  let remaining = ms
  let start = 0
  let timer: number | undefined
  const cancel = () => {
    window.clearTimeout(timer)
    document.removeEventListener('visibilitychange', schedule)
  }
  const schedule = () => {
    if (timer !== undefined) {
      window.clearTimeout(timer)
      remaining -= performance.now() - start
      timer = undefined
    }
    if (document.hidden) return
    start = performance.now()
    timer = window.setTimeout(() => {
      if (document.hidden) return
      cancel()
      run()
    }, remaining)
  }
  document.addEventListener('visibilitychange', schedule)
  schedule()
  return () => {
    cancel()
    onStop?.(Math.max(0, remaining - (timer === undefined ? 0 : performance.now() - start)))
  }
}
