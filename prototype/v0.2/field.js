// エリアの中のフィールドの試作（一人称）：森の道を奥へ進む → くさむらで モンスターに であう → 戦闘
import { decorateWindows, f1, rr } from './art.js'
import { ICON, openSettings, SPELL_ICON, typer } from './battle.js'
import { FIELD_LINES, ruby, SPELLS } from './data.js'
import { drawPainted, drawScene, VH, VW } from './fpv.js'
import { showStatus } from './map.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const pick2 = (a) => a[Math.floor(Math.random() * a.length)]

/** いまの景色の番号：くさむらで であう景色は 1〜4、ボスの手前は 5 */
const USE_PAINTED = true
const sceneFor = (at, encounter) => (encounter ? at + 1 : at >= 4 ? 5 : at)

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
    <div class="fview"></div>
    <div class="fhead">
      <div class="fplate">${ruby('はじまりの{森|もり}')}<span class="pips" aria-label="すすみぐあい"></span></div>
      <button class="gear" aria-label="せってい"><span>${ICON.gear}</span></button>
    </div>
    <div class="fhud">
      <div class="win fstat"></div>
      <div class="win msg fmsg"><div class="text" aria-live="polite"></div></div>
      <div class="fcmd"><button class="cbtn sm" data-a="spell">${ICON.spell}じゅもん</button><button class="cbtn sm" data-a="status">${ICON.book}つよさ</button><button class="cbtn primary go big" data-a="go"></button></div>
    </div>
    <div class="fx"></div>
  </div>`
  const $ = (s) => app.querySelector(s)
  const view = $('.fview'), fx = $('.fx')
  decorateWindows(app)
  const say = typer($('.fmsg .text'), $('.fmsg'))

  /* ---------- 景色の重ね（2枚を入れ替えて進む） ---------- */
  let flip = false
  const mkLayer = (k, bush) => {
    const d = document.createElement('div')
    d.className = 'fpv'
    d.innerHTML = `<svg viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMin slice" aria-hidden="true"></svg>`
    view.appendChild(d)
    flip = !flip
    // 画像の景色（試し）。SVG の景色は drawScene に のこしてある
    d.info = (USE_PAINTED ? drawPainted : drawScene)(d.firstChild, k, { prefix: flip ? 'fa' : 'fb', bush })
    return d
  }
  /** 景色の座標 → 画面の座標（その景色の svg の 変換を つかう。動かす前に よぶ） */
  const toScreen = (p, el = layer) => {
    const svg = el.firstChild, m = svg.getScreenCTM(), vr = view.getBoundingClientRect()
    const pt = svg.createSVGPoint()
    pt.x = p.x
    pt.y = p.y
    const q = pt.matrixTransform(m)
    return [q.x - vr.left, q.y - vr.top]
  }
  const zoomed = (p, o, z) => [o[0] + (p[0] - o[0]) * z, o[1] + (p[1] - o[1]) * z]
  let layer = mkLayer(sceneFor(run.at, false), false)

  async function walkTo(k, bush) {
    const old = layer, nl = mkLayer(k, bush)
    const [vx, vy] = toScreen(nl.info.vp, nl)
    for (const l of [old, nl]) l.style.transformOrigin = `${f1(vx)}px ${f1(vy)}px`
    layer = nl
    if (RM()) {
      old.remove()
      return
    }
    view.classList.add('walking')
    old.classList.add('out')
    nl.classList.add('in')
    await sleep(1150)
    old.remove()
    nl.classList.remove('in')
    view.classList.remove('walking')
  }

  function renderStat() {
    $('.fstat').innerHTML = `<span class="nm">${hero.name}<span class="lv">Lv ${hero.lv}</span></span>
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
  function fxAdd(cls, style = '', ms = 1200, html = '') {
    const d = document.createElement('div')
    d.className = cls
    if (style) d.style.cssText = style
    if (html) d.innerHTML = html
    fx.appendChild(d)
    setTimeout(() => d.remove(), ms)
    return d
  }

  async function intro() {
    renderStat()
    setBusy(true)
    fxAdd('iris-out', '', 700)
    const line = run.at >= 4 ? `みちの さきに ${ruby('{森|もり}の ぬし')}の すみかが みえる…<br>じゅんびは いい？` : ruby(FIELD_LINES[run.at])
    await say(line)
    setBusy(false)
  }

  async function advance() {
    if (busy) return
    setBusy(true)
    const next = run.at + 1
    if (next === 5) {
      // ボスの すみかへ ふみこむ
      await say('おくへ すすむ…', { fast: true })
      const [lx, ly] = toScreen(layer.info.vp)
      layer.style.transformOrigin = `${f1(lx)}px ${f1(ly - 20)}px`
      if (!RM()) {
        layer.classList.add('plunge')
        await sleep(900)
      }
      fxAdd('redflash', '', 700)
      await say(`${ruby('{森|もり}の ぬし')}の すみかに ふみこんだ！`)
      await sleep(400)
      fxAdd('iris-in', `left:${f1(lx)}px;top:${f1(ly)}px`, 2000)
      await sleep(RM() ? 300 : 650)
      game.go('battle', { stage: 4 })
      return
    }
    await say(pick2(['みちを すすんだ…', 'ずんずん すすむ…', 'もりの おくへ…']), { fast: true })
    await walkTo(sceneFor(run.at, true), true)
    // くさむらが ゆれる → 近づく → 「！」
    const bush = layer.info.bush
    layer.querySelector('.bush, .peek')?.classList.add('rustle')
    await say('くさむらが ゆれている…')
    await sleep(RM() ? 200 : 300)
    const o = toScreen(bush)
    layer.style.transformOrigin = `${f1(o[0])}px ${f1(o[1])}px`
    if (!RM()) {
      layer.classList.add('approach')
      await sleep(600)
    }
    const [bx, by] = RM() ? o : zoomed(o, o, 1.4)
    fxAdd('bangd', `left:${f1(bx)}px;top:${f1(by - 34)}px`, 3000, '<b>！</b>')
    await say('くさむらから なにかが とびだしてきた！')
    await sleep(RM() ? 300 : 450)
    if (!RM()) {
      fxAdd('flash', '', 300)
      await sleep(160)
      fxAdd('flash', '', 300)
      await sleep(160)
    }
    fxAdd('iris-in', `left:${f1(bx)}px;top:${f1(by)}px`, 2000)
    await sleep(RM() ? 300 : 650)
    game.go('battle', { stage: next - 1 })
  }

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
        const sb = $('.fstat').getBoundingClientRect(), fb = fx.getBoundingClientRect()
        for (let k = 0; k < 12; k++) fxAdd('heal-p', `left:${f1(sb.left - fb.left + rr(20, sb.width - 20))}px;top:${f1(sb.top - fb.top + rr(0, 20))}px;animation-delay:${k * 60}ms`, 1600)
        await say('いやしを となえた！ HPが かいふくした')
      }
    })
  }

  $('[data-a="go"]').onclick = advance
  $('[data-a="spell"]').onclick = openSpells
  $('[data-a="status"]').onclick = () => showStatus(app, game)
  $('.gear').onclick = () => openSettings(app, game)
  intro()
  return () => {}
}
