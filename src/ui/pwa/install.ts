// Android のインストール確認は、ブラウザが渡したイベントを1回だけ、タップ中に使える。
// タイトル以外で届いた場合も、次にタイトルへ戻ったときまで保持する。
import { isIosStandalone } from '../device/standalone.ts'

type InstallEvent = Event & {
  prompt(): Promise<unknown>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function canPrompt(event: Event): event is InstallEvent {
  return 'prompt' in event && typeof event.prompt === 'function' && 'userChoice' in event
}

type Status = 'hidden' | 'manual' | 'ready' | 'asking'

export function createInstall() {
  let status: Status = 'manual'
  let pending: InstallEvent | null = null
  const listeners = new Set<() => void>()

  function update(next: Status) {
    status = next
    for (const listener of listeners) listener()
  }
  function capture(event: Event) {
    if (status === 'hidden' || !canPrompt(event)) return
    event.preventDefault()
    pending = event
    if (status !== 'asking') update('ready')
  }
  function installed() {
    pending = null
    update('hidden')
  }

  return {
    start(win: Window) {
      if (isIosStandalone() || win.matchMedia('(display-mode: standalone)').matches) {
        installed()
        return
      }
      win.addEventListener('beforeinstallprompt', capture)
      win.addEventListener('appinstalled', installed)
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    status: snapshot,
    async request(onFailure?: () => void) {
      if (pending === null || status !== 'ready') return
      const event = pending
      pending = null
      update('asking')
      try {
        await event.prompt()
        if ((await event.userChoice).outcome === 'accepted') installed()
      } catch {
        // ブラウザ側の制限で開けなければ、メニューからの手順を案内する。
        onFailure?.()
      } finally {
        if (snapshot() === 'asking') update(pending === null ? 'manual' : 'ready')
      }
    },
  }

  function snapshot() {
    return status
  }
}

export const appInstall = createInstall()
