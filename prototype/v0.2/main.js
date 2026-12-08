// 試作の入口：画面の切り替えと、仮のゲームの状態
import { startBattle } from './battle.js'
import { showField } from './field.js'
import { showMap, showStatus } from './map.js'

const app = document.getElementById('app')
const device = document.getElementById('device')

const game = {
  hero: { name: 'ゆうしゃ', lv: 3, hp: 16, maxHp: 16, mp: 7, maxMp: 7, exp: 22, next: 30 },
  combo: 0,
  gauge: 0,
  charged: false,
  magic: null, // じゅんびした こうげきの まほう（つぎの 正解で とぶ）
  run: null, // エリアの中の すすみぐあい { at: 節の番号 }
  zukan: {},
  zukanDefeated: {},
  forestCleared: false,
  clears: 0,
  records: { maxCombo: 0 },
  furigana: true,
  setFurigana(v) {
    this.furigana = v
    app.classList.toggle('nofuri', !v)
    document.getElementById('furi').setAttribute('aria-pressed', String(v))
  },
  go(name, opts = {}) {
    cleanup?.()
    cleanup = null
    if (name === 'map') showMap(app, game, opts)
    if (name === 'field') cleanup = showField(app, game, opts)
    if (name === 'battle') {
      if (opts.fresh) {
        const h = game.hero
        h.hp = h.maxHp
        h.mp = h.maxMp
        game.combo = 0
        if (!opts.fullGauge) game.gauge = 0
        game.charged = false
        game.magic = null
        game.run = { at: Math.max(0, (opts.stage ?? 0)) }
      }
      cleanup = startBattle(app, game, opts)
    }
  },
}
let cleanup = null
window.__game = game // 確かめ用（試作だけ）

/* 画面の大きさ（PC で見るとき） */
const sizes = document.getElementById('sizes')
const setH = (h) => {
  device.style.setProperty('--h', h + 'px')
  sizes.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.h === h)))
}
sizes.onclick = (e) => {
  const b = e.target.closest('button')
  if (b) setH(+b.dataset.h)
}
setH(667)
new ResizeObserver(() => device.classList.toggle('short', device.clientHeight <= 600)).observe(device)

document.getElementById('jumps').onclick = (e) => {
  const j = e.target.closest('button')?.dataset.j
  if (!j) return
  if (j === 'map') game.go('map')
  if (j === 'field') game.go('field', { fresh: true })
  if (j === 'preboss') {
    game.run = { at: 4 }
    game.go('field', { after: 4 })
  }
  if (j === 'zako') game.go('battle', { stage: 0, fresh: true })
  if (j === 'boss') game.go('battle', { stage: 4, fresh: true })
  if (j === 'danger') game.go('battle', { stage: 1, danger: true })
  if (j === 'full') game.go('battle', { stage: 0, fresh: true, fullGauge: true })
  if (j === 'status') {
    game.go('map')
    showStatus(app, game)
  }
}
document.getElementById('furi').onclick = () => game.setFurigana(!game.furigana)

game.go('map')
