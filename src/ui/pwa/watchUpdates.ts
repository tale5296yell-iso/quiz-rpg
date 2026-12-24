// 起動・前面復帰・通信復帰で確認する。表示中だけ定期確認し、裏に回ったら通信を止める。
export type UpdateStatus = 'checking' | 'preparing' | 'ready' | 'current' | 'failed'

export function watchUpdates(
  registration: ServiceWorkerRegistration,
  report: (status: UpdateStatus) => void,
  onResume: () => void,
) {
  let stopped = false
  let checking = false
  let lastCheck = -Infinity
  let installing: ServiceWorker | null = null

  // 初回のインストールと、新版を使える状態（既存の版と待機中の版がある）を区別する。
  // 登録前から待っていた版や、別タブが見つけた版も拾う。
  function sync() {
    if (stopped) return
    const failed = installing?.state === 'redundant'
    if (installing !== registration.installing) {
      installing?.removeEventListener('statechange', sync)
      installing = registration.installing
      installing?.addEventListener('statechange', sync)
    }
    if (registration.waiting && registration.active) report('ready')
    else if (installing) report('preparing')
    else if (failed) report('failed')
    else if (!checking) report('current')
  }

  async function check(force = false) {
    if (stopped || document.hidden || checking) return
    if (registration.installing || registration.waiting || !registration.active) {
      sync()
      return
    }
    // 復帰時に visibilitychange、pageshow、focus が続いても更新要求は一度だけ。
    if (!force && performance.now() - lastCheck < 3000) return
    if (!navigator.onLine) {
      report('failed')
      return
    }
    lastCheck = performance.now()
    checking = true
    report('checking')
    try {
      await registration.update()
      checking = false
      sync()
    } catch {
      checking = false
      if (!stopped) report('failed')
    }
  }

  const poll = () => void check()
  const resume = () => {
    if (document.hidden) return
    onResume()
    poll()
  }
  const show = (event: PageTransitionEvent) => {
    if (event.persisted) resume()
  }
  const online = () => void check(true)
  registration.addEventListener('updatefound', sync)
  document.addEventListener('visibilitychange', resume)
  window.addEventListener('pageshow', show)
  window.addEventListener('focus', poll)
  window.addEventListener('online', online)
  const timer = window.setInterval(poll, import.meta.env.MODE === 'story' ? 30_000 : 60_000)
  poll()
  return {
    check: online,
    stop() {
      stopped = true
      window.clearInterval(timer)
      registration.removeEventListener('updatefound', sync)
      installing?.removeEventListener('statechange', sync)
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('pageshow', show)
      window.removeEventListener('focus', poll)
      window.removeEventListener('online', online)
    },
  }
}
