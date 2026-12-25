import { useRegisterSW } from 'virtual:pwa-register/react'
import { useEffect, useRef, useState } from 'react'
import { type UpdateStatus, watchUpdates } from './watchUpdates.ts'

export function useGameUpdate() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>()
  const [status, setStatus] = useState<UpdateStatus>('checking')
  const [dismissed, setDismissed] = useState(false)
  const [changed, setChanged] = useState(false)
  const [applying, setApplying] = useState(false)
  const monitor = useRef<ReturnType<typeof watchUpdates> | null>(null)
  const accepted = useRef(false)
  const { updateServiceWorker } = useRegisterSW({
    onRegisteredSW: (_, sw) => setRegistration(sw),
    // 別のタブが先に更新しても、ここで遊んでいるゲームは勝手に読み込み直さない。
    // 切り替えは下の controllerchange で、本人の操作があった場合だけ行う。
    onNeedReload: () => setChanged(true),
  })

  useEffect(() => {
    if (!registration) return
    const watcher = watchUpdates(registration, setStatus, () => setDismissed(false))
    monitor.current = watcher
    let controller = navigator.serviceWorker.controller
    const controlled = () => {
      if (accepted.current) window.location.reload()
      else if (controller) setChanged(true)
      controller = navigator.serviceWorker.controller
    }
    navigator.serviceWorker.addEventListener('controllerchange', controlled)
    return () => {
      watcher.stop()
      monitor.current = null
      navigator.serviceWorker.removeEventListener('controllerchange', controlled)
    }
  }, [registration])

  // 切り替えに失敗しても、ボタンを押せないままにしない。
  useEffect(() => {
    if (!applying) return
    const timer = window.setTimeout(() => {
      accepted.current = false
      setApplying(false)
      monitor.current?.check()
    }, 10000)
    return () => window.clearTimeout(timer)
  }, [applying])

  const apply = () => {
    if (accepted.current) return
    if (!registration?.waiting) {
      if (changed) window.location.reload()
      else monitor.current?.check()
      return
    }
    accepted.current = true
    setApplying(true)
    void updateServiceWorker(true).catch(() => {
      accepted.current = false
      setApplying(false)
    })
  }
  return {
    available: !!registration,
    ready: changed || status === 'ready',
    status,
    dismissed,
    applying,
    apply,
    dismiss: () => setDismissed(true),
    remind: () => setDismissed(false),
    check: () => monitor.current?.check(),
  }
}

export type GameUpdate = ReturnType<typeof useGameUpdate>
