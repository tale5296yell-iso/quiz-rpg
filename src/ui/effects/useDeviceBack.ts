// 端末・ブラウザの「戻る」。履歴には同じ URL の目印を1つだけ置き、画面や保存データは入れない。
import {
  createContext,
  useCallback,
  useContext,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

const ENTRY = 'iso-quest:back'
type Close = () => void
type Register = (close: Close) => () => void
export const DialogBack = createContext<Register | null>(null)

/** 窓を開いた順に、取り消す操作だけを登録する。描き直しで重なり順を変えない。 */
export function useDialogBack(close: Close | 'wait' | null) {
  const register = useContext(DialogBack)
  const open = close !== null
  const cancel = useEffectEvent(() => {
    if (typeof close === 'function') close()
  })
  useLayoutEffect(() => {
    if (open && register !== null) return register(() => cancel())
  }, [open, register])
}

export function useDeviceBack(inGame: boolean, blocked: boolean, onBack: Close): Register {
  const [dialogs, setDialogs] = useState<readonly Close[]>([])
  const register = useCallback((close: Close) => {
    setDialogs((list) => [...list, close])
    return () => setDialogs((list) => list.filter((item) => item !== close))
  }, [])
  const active = inGame || blocked || dialogs.length > 0
  const moving = useRef<'release' | 'restore' | null>(null)
  const back = useEffectEvent(() => {
    if (blocked) return
    const handle = dialogs.at(-1) ?? onBack
    handle()
  })

  useLayoutEffect(() => {
    const url = location.href
    const release = () => {
      if (moving.current !== null || history.state !== ENTRY) return
      moving.current = 'release'
      history.back()
    }
    const pop = (event: PopStateEvent) => {
      if (location.href !== url) return
      const movement = moving.current
      moving.current = null
      if (event.state === ENTRY) {
        // 復帰中に最後の窓が閉じたときだけ目印を外す。タイトルでの通常の「進む」は妨げない。
        if (!active && movement === 'restore') release()
        return
      }
      if (!active) return
      // 戻るたびに pushState すると、操作なしで足した履歴をブラウザが飛ばすことがある。
      moving.current = 'restore'
      history.forward()
      if (movement !== 'release') back()
    }
    try {
      if (active) {
        if (history.state !== ENTRY) history.pushState(ENTRY, '')
      } else release()
    } catch {
      // ブラウザが履歴の操作を許さない環境でも、画面内のボタンは使えるようにする。
      moving.current = null
      return
    }
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [active])
  return register
}
