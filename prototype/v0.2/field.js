// エリアの中のフィールドの試作：道を歩く → くさむらで モンスターに であう → 戦闘
import { decorateWindows, E, f1, rr } from './art.js'
import { ICON, openSettings, SPELL_ICON, typer } from './battle.js'
import { FIELD_LINES, ruby, SPELLS } from './data.js'
import { drawField, drawNodes, H, HERO, NODES, segPath, W } from './field-art.js'
import { showStatus } from './map.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** 裏のタブでは rAF が止まるので、時計で進める（進み方は時刻で決まる） */
const tick = (f) => (document.hidden ? setTimeout(() => f(performance.now()), 16) : requestAnimationFrame(f))
export function showField(app, game, opts = {}) {
  const hero = game.hero
  if (opts.fresh || !game.run) {
    game.run = { at: 0 }
    hero.hp = hero.maxHp
    hero.mp = hero.maxMp
    game.combo = 0
    game.gauge = 0
    game.charged = false
    game.magic = null
  }
  if (opts.after != null) game.run.at = opts.after
  const run = game.run
  let busy = false

  app.innerHTML = `<div class="field">
    <div class="fview"><div class="fcam"><svg class="fmap" viewBox="0 0 ${W} ${H}" aria-hidden="true"></svg></div></div>
    <div class="fvig"></div>
    <div class="fhead">
      <div class="fplate">${ruby('はじまりの{森|もり}')}<span class="pips" aria-label="すすみぐあい"></span></div>
      <button class="gear" aria-label="せってい"><span>${ICON.gear}</span></button>
    </div>
    <div class="fhud">
      <div class="win fstat"></div>
      <div class="win msg fmsg">${''}<div class="text" aria-live="polite"></div></div>
      <div class="fcmd"><button class="cbtn sm" data-a="spell">${ICON.spell}じゅもん</button><button class="cbtn sm" data-a="status">${ICON.book}つよさ</button><button class="cbtn primary go big" data-a="go"></button></div>
    </div>
    <div class="fx"></div>
  </div>`
  const $ = (s) => app.querySelector(s)
  const svg = $('.fmap'), cam = $('.fcam'), view = $('.fview'), fx = $('.fx')
  drawField(svg)
  const nodesG = E(svg, 'g')
  const heroG = E(svg, 'g', { class: 'fhero' })
  heroG.innerHTML = HERO
  drawNodes(nodesG, run.at)
  decorateWindows(app)
  const say = typer($('.fmsg .text'), $('.fmsg'))

  let heroY = 0
  const place = (x, y) => {
    heroY = y
    heroG.setAttribute('transform', `translate(${f1(x)} ${f1(y)})`)
  }
  /** カメラ：主人公より すこし先（ボスの手前では すみかが見えるまで）を見せる */
  const camTo = (y) => {
    const sc = view.clientWidth / W, vh = view.clientHeight, hud = $('.fhud').offsetHeight
    const target = (vh - hud) * (run.at >= 4 ? 0.9 : 0.72)
    const ty = Math.max(vh - H * sc, Math.min(0, target - y * sc))
    cam.style.transform = `translateY(${f1(ty)}px)`
  }
  const [hx, hy] = NODES[run.at]
  place(hx, hy)
  requestAnimationFrame(() => camTo(hy))
  const ro = new ResizeObserver(() => camTo(heroY))
  ro.observe(view)

  function renderStat() {
    const st = $('.fstat')
    st.innerHTML = `<span class="nm">${hero.name}<span class="lv">Lv ${hero.lv}</span></span>
      <span class="num">HP ${hero.hp}<small>/${hero.maxHp}</small></span><span class="bar hp"><i style="width:${(hero.hp / hero.maxHp) * 100}%"></i></span>
      <span class="num">MP ${hero.mp}<small>/${hero.maxMp}</small></span><span class="bar mp"><i style="width:${(hero.mp / hero.maxMp) * 100}%"></i></span>`
    $('.pips').innerHTML = [1, 2, 3, 4].map((i) => `<i class="${i <= run.at ? 'done' : ''}">${i <= run.at ? '✓' : ''}</i>`).join('') + ICON.crown
    const go = $('[data-a="go"]')
    go.textContent = run.at >= 4 ? 'いどむ' : 'すすむ'
    go.classList.toggle('boss', run.at >= 4)
  }
  const setBusy = (v) => {
    busy = v
    app.querySelectorAll('.fcmd button').forEach((b) => (b.disabled = v))
  }

  async function intro() {
    renderStat()
    setBusy(true)
    fxAdd('iris-out', '', 700)
    const line = run.at >= 4 ? `この さきに ${ruby('{森|もり}の ぬし')}が いる…<br>じゅんびは いい？` : ruby(FIELD_LINES[run.at])
    await say(line)
    setBusy(false)
  }
  function fxAdd(cls, style = '', ms = 1200) {
    const d = document.createElement('div')
    d.className = cls
    if (style) d.style.cssText = style
    fx.appendChild(d)
    setTimeout(() => d.remove(), ms)
    return d
  }

  async function walk(i, stopBefore = 0) {
    const p = E(svg, 'path', { d: segPath(i), fill: 'none', stroke: 'none' })
    const L = p.getTotalLength() - stopBefore
    const dur = RM() ? 0 : Math.max(900, L * 7)
    heroG.classList.add('walking')
    const t0 = performance.now()
    await new Promise((res) => {
      const step = (now) => {
        const t = dur ? Math.min(1, (now - t0) / dur) : 1
        const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
        const q = p.getPointAtLength(L * (0.12 * t + 0.88 * e))
        place(q.x, q.y)
        camTo(q.y)
        if (t < 1) tick(step)
        else res()
      }
      tick(step)
    })
    heroG.classList.remove('walking')
    p.remove()
  }

  async function advance() {
    if (busy) return
    setBusy(true)
    const next = run.at + 1
    const boss = next === 5
    await say(boss ? 'おくへ すすんだ…' : pick2(['みちを すすんだ…', 'ずんずん すすむ…', 'もりの おくへ…']), { fast: true })
    await walk(run.at, boss ? 80 : 50)
    if (boss) {
      fxAdd('redflash', '', 700)
      await say(`${ruby('{森|もり}の ぬし')}の すみかだ！`)
      await sleep(500)
    } else {
      const bush = nodesG.querySelectorAll('.bush')[0]
      bush?.classList.add('rustle')
      await sleep(RM() ? 200 : 450)
      const [x, y] = NODES[next]
      const bub = E(svg, 'g', { class: 'bang', transform: `translate(${x + 12} ${y - 52})` })
      bub.innerHTML = '<path d="M-11 -12 H11 Q15 -12 15 -8 V6 Q15 10 11 10 H4 L0 16 L-3 10 H-11 Q-15 10 -15 6 V-8 Q-15 -12 -11 -12Z" fill="#fff" stroke="#3a2a10" stroke-width="1.6"/><text x="0" y="5" text-anchor="middle" font-size="17" font-weight="900" fill="#d8331f">！</text>'
      await say('くさむらから なにかが とびだしてきた！')
      await sleep(RM() ? 300 : 450)
    }
    // であいの演出：2回 光って、まるく とじる
    if (!RM()) {
      fxAdd('flash', '', 300)
      await sleep(160)
      fxAdd('flash', '', 300)
      await sleep(160)
    }
    const hb = heroG.getBoundingClientRect(), fb = fx.getBoundingClientRect()
    fxAdd('iris-in', `left:${f1(hb.left - fb.left + hb.width / 2)}px;top:${f1(hb.top - fb.top + hb.height / 2)}px`, 2000)
    await sleep(RM() ? 300 : 650)
    run.at = next === 5 ? 4 : next
    game.go('battle', { stage: next - 1 })
  }
  const pick2 = (a) => a[Math.floor(Math.random() * a.length)]

  function openSpells() {
    if (busy) return
    const why = (s) => {
      if (s.id !== 'iyashi') return 'たたかいで つかう'
      if (hero.mp < s.mp) return 'MPが たりない'
      if (hero.hp >= hero.maxHp) return 'HPは まんたん'
      return ''
    }
    const row = (s) => {
      const w = why(s)
      return `<button class="srow ${s.kind}" data-s="${s.id}" ${w ? 'disabled' : ''}>${SPELL_ICON[s.fx ?? 'help']}<span><b>${s.name}</b><small>${w || s.desc}</small></span><span class="mpc"><small>MP</small>${s.mp}</span></button>`
    }
    const sh = document.createElement('div')
    sh.className = 'win sheet'
    sh.style.bottom = $('.fcmd').offsetHeight + 16 + 'px'
    sh.innerHTML = `<div class="sh-top"><h3>じゅもん</h3><span class="mpnow">MP ${hero.mp}</span></div>
      <p class="sgrp">たすける</p><div class="list">${SPELLS.filter((s) => s.kind === 'help').map(row).join('')}</div>
      <p class="sgrp">こうげき</p><div class="list">${SPELLS.filter((s) => s.kind === 'attack').map(row).join('')}</div>
      <button class="cbtn back" data-s="close">もどる</button>`
    $('.fhud').appendChild(sh)
    decorateWindows(sh)
    sh.querySelectorAll('[data-s]').forEach((x) => {
      x.onclick = async () => {
        sh.remove()
        if (x.dataset.s !== 'iyashi') return
        const s = SPELLS.find((v) => v.id === 'iyashi')
        hero.mp -= s.mp
        hero.hp = Math.min(hero.maxHp, hero.hp + Math.ceil(hero.maxHp / 2))
        renderStat()
        const hb = heroG.getBoundingClientRect(), fb = fx.getBoundingClientRect()
        for (let k = 0; k < 10; k++) fxAdd('heal-p', `left:${f1(hb.left - fb.left + rr(-4, hb.width + 4))}px;top:${f1(hb.top - fb.top + rr(10, hb.height))}px;animation-delay:${k * 60}ms`, 1600)
        await say('いやしを となえた！ HPが かいふくした')
      }
    })
  }

  $('[data-a="go"]').onclick = advance
  $('[data-a="spell"]').onclick = openSpells
  $('[data-a="status"]').onclick = () => showStatus(app, game)
  $('.gear').onclick = () => openSettings(app, game)
  intro()
  return () => ro.disconnect()
}
