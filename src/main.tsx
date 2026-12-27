import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { watchAppHeight } from './ui/appHeight.ts'
import { watchBrokenImages } from './ui/art/brokenImages.ts'
import { appInstall } from './ui/pwa/install.ts'
// フォント（Zen Maru Gothic）を同梱する（M3 の D14）
import '@fontsource/zen-maru-gothic/400.css'
import '@fontsource/zen-maru-gothic/700.css'
import './index.css'
// 見た目の土台と戦闘の画面・演出（M9 の D1。Tailwind の外）
import './ui/theme/theme.css'
import './ui/theme/battle.css'
import './ui/theme/battleFx.css'
import './ui/theme/field.css'
import './ui/theme/map.css'
import './ui/theme/stage.css'
import './ui/theme/journal.css'
import './ui/theme/menu.css'
import './ui/theme/status.css'
import './ui/theme/whistle.css'
import './ui/theme/training.css'
import './ui/theme/clear.css'
import './ui/theme/bossWin.css'
import './ui/theme/transition.css'
import './ui/theme/growth.css'

const root = document.getElementById('root')
if (!root) {
  throw new Error('#root が見つかりません')
}

appInstall.start(window)
watchAppHeight(window)
watchBrokenImages(window)

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
