import type { Page } from './castleScript.ts'
import { afterVisible } from './visibleTimer.ts'

const LOAD_LIMIT_MS = 3000

/** 「見事だ」までは戦闘画面に会話だけを重ねる。絵が届かないときも魔王を残す。 */
export function victoryStage(page: Page | undefined, battle: boolean, handReady: boolean | null) {
  if (!battle || !page) return undefined
  if (page.id === 106 || (page.art === 'k4' && handReady === false)) return 'battle'
  if (page.id === 107) return handReady ? 'hand' : 'waiting'
  return undefined
}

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
