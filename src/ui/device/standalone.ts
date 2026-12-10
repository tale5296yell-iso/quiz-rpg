// iPhone・iPad のホーム画面のアプリとして開いているか（M18 の D9）。
// iOS の Safari だけが navigator.standalone を持つ（ホーム画面のアプリで true）。Android や PC のブラウザにはない。

export function isIosStandalone(): boolean {
  if (typeof navigator === 'undefined') return false
  return 'standalone' in navigator && navigator.standalone === true
}
