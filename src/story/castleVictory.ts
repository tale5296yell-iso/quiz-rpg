import { afterVisible } from './visibleTimer.ts'

const LOAD_LIMIT_MS = 3000

/** 実際に重ねる絵が描けるまで待つ。通信が切れた場合は広間のまま話を続ける。 */
export function waitForHand(
  image: Pick<HTMLImageElement, 'decode'>,
  show: (ready: boolean) => void,
) {
  let active = true
  const stop = afterVisible(LOAD_LIMIT_MS, () => finish(false))
  function finish(ready: boolean) {
    if (!active) return
    active = false
    stop()
    show(ready)
  }
  image.decode().then(
    () => finish(true),
    () => finish(false),
  )
  return () => {
    active = false
    stop()
  }
}
