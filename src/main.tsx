import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
// フォント（Zen Maru Gothic）を同梱する（M3 の D14）
import '@fontsource/zen-maru-gothic/400.css'
import '@fontsource/zen-maru-gothic/700.css'
import './index.css'

const root = document.getElementById('root')
if (!root) {
  throw new Error('#root が見つかりません')
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
