// 画面の高さ（--app-h）を、実際に見えている高さ（window.innerHeight）から決める。
// Android の Chrome で、100dvh が 下の帯（Chrome が描く下の余白）の分だけ高くなり、ページが少しスクロールして
// 上か下が見切れたため（M19、いその指摘 2026-12-11）。CSS は var(--app-h, 100dvh) で読む（JS が動く前は 100dvh）

export function watchAppHeight(win: Window): void {
  const root = win.document.documentElement
  const update = () => root.style.setProperty('--app-h', `${win.innerHeight}px`)
  update()
  win.addEventListener('resize', update)
  win.visualViewport?.addEventListener('resize', update)
}
