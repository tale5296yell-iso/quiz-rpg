import { INSTALL } from '../../text/install.ts'

export function installSteps(userAgent: string, touchPoints: number) {
  // iPadOS の Safari は Mac と名乗ることがある。
  if (/iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)) {
    return [INSTALL.safari, INSTALL.share, INSTALL.webApp, INSTALL.restore]
  }
  if (/Android/i.test(userAgent))
    return [INSTALL.chrome, INSTALL.menu, INSTALL.confirm, INSTALL.restore]
  return [INSTALL.desktop, INSTALL.desktopMenu, INSTALL.restore]
}
