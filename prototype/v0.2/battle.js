// 戦闘画面の試作（仮のデータで動く。本体の src/game とはつながない）
import { CREST, decorateWindows, drawDayForest, drawNightForest, GENRE_ICON, MONSTER_ART } from './art.js'
import { FOREST_ORDER, GENRES, MONSTERS, QUESTIONS, ruby, SPELLS } from './data.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const shuffle = (a) => {
  a = a.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const STARS = (n) => '★'.repeat(n) + '<s>' + '★'.repeat(5 - n) + '</s>'
const ICON = {
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe2a0" stroke-width="1.8"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9"/><circle cx="12" cy="12" r="6.4"/></svg>',
  spell: '<svg viewBox="0 0 32 32"><path d="M6 26 L20 12" stroke="#8a5a2a" stroke-width="3.4" stroke-linecap="round"/><path d="M6 26 L20 12" stroke="#e0b070" stroke-width="1.4" stroke-linecap="round"/><path d="M22 4l1.6 4.4L28 10l-4.4 1.6L22 16l-1.6-4.4L16 10l4.4-1.6Z" fill="#fff3b0" stroke="#d29a32" stroke-width="1"/><circle cx="10" cy="8" r="1.5" fill="#bfe8ff"/><circle cx="27" cy="20" r="1.2" fill="#bfe8ff"/></svg>',
  special: '<svg viewBox="0 0 32 32"><path d="M8 24 L24 6" stroke="#dfe8f0" stroke-width="4" stroke-linecap="round"/><path d="M8 24 L24 6" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><path d="M5 21l6 6M9 25l-4 3" stroke="#c99a3f" stroke-width="3" stroke-linecap="round"/><path d="M20 3l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="#fff3b0"/><path d="M27 12l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7Z" fill="#ffc23a"/></svg>',
  crown: '<svg viewBox="0 0 16 12"><path d="M1 11 L2 3 L5.5 6.5 L8 1 L10.5 6.5 L14 3 L15 11Z" fill="url(#gGold)" stroke="#4a3008" stroke-width=".8"/></svg>',
  cursor: '<svg class="cursor" viewBox="0 0 14 12" hidden><path d="M1 1 H13 L7 11Z" fill="url(#gGold)" stroke="#5a3a0e" stroke-width="1"/></svg>',
}

/** 文字送り：ルビと文字の塊ごとに出す。タップで全文 */
function typer(el, tapEl = el) {
  let skip = null
  tapEl.addEventListener('pointerdown', () => skip?.())
  return async (html, { fast = false } = {}) => {
    const toks = html.split(/(<ruby>.*?<\/ruby>|<[^>]+>)/).flatMap((t) => (t.startsWith('<') ? [t] : [...t]))
    if (fast || RM()) {
      el.innerHTML = html
      return
    }
    let done = false
    skip = () => {
      done = true
    }
    let out = ''
    for (const t of toks) {
      if (done) break
      out += t
      if (t.startsWith('<') && !t.startsWith('<ruby')) continue
      el.innerHTML = out
      await sleep(t === '　' || t === ' ' ? 10 : 26)
    }
    el.innerHTML = html
    skip = null
  }
}

export function startBattle(app, game, opts = {}) {
  const hero = game.hero
  const b = {
    stage: opts.stage ?? 0,
    phase: 'intro',
    busy: true,
    enemy: null,
    weakKnown: false,
    q: null,
    futatsu: false,
    genres: [],
  }
  if (opts.fullGauge) game.gauge = 3
  if (opts.danger) hero.hp = 1

  app.innerHTML = `
  <div class="battle">
    <div class="scene">
      <svg class="stage" viewBox="0 0 375 345" preserveAspectRatio="xMidYMax slice" aria-hidden="true"></svg>
      <svg class="grain" viewBox="0 0 375 345" preserveAspectRatio="none" aria-hidden="true"><rect width="375" height="345" filter="url(#fGrain)"/></svg>
      <button class="gear" aria-label="せってい"><span>${ICON.gear}</span></button>
      <div class="prog" aria-label="すすみぐあい"></div>
      <div class="plate"></div>
      <div class="ehp"><span class="cap l"></span><span class="lag"></span><i></i><span class="cap r"></span></div>
      <div class="mon"></div>
    </div>
    <div class="hud">
      <div class="win msg">${CREST}<div class="tab" hidden></div><div class="text" aria-live="polite"></div>${ICON.cursor}</div>
      <div class="cmd"></div>
      <div class="win status"></div>
    </div>
    <div class="fx"></div>
  </div>`
  const $ = (s) => app.querySelector(s)
  const root = $('.battle'), scene = $('.scene'), hud = $('.hud'), msgText = $('.msg .text'), tab = $('.msg .tab'), cmd = $('.cmd'), fx = $('.fx')
  decorateWindows(app)
  const type = typer(msgText, $('.msg'))

  /* ---------- 表示 ---------- */
  const say = (html, o) => type(html, o)
  const fxAdd = (cls, html = '', style = '', ms = 1400) => {
    const d = document.createElement('div')
    d.className = cls
    d.innerHTML = html
    if (style) d.style.cssText = style
    fx.appendChild(d)
    setTimeout(() => d.remove(), ms)
    return d
  }
  const monBox = () => $('.mon').getBoundingClientRect()
  const fxPos = () => fx.getBoundingClientRect()

  function renderProg() {
    $('.prog').innerHTML = FOREST_ORDER.slice(0, 4).map((_, i) => `<i class="${i < b.stage ? 'done' : i === b.stage ? 'now' : ''}"></i>`).join('') + ICON.crown
  }
  function renderPlate() {
    const e = b.enemy
    const wk = b.weakKnown
      ? `<b class="known" title="${GENRES[e.weak]}">${GENRE_ICON[e.weak]}</b>${GENRES[e.weak]}`
      : '<b>?</b>'
    $('.plate').innerHTML = `${e.boss ? '★ ボス　' : ''}${e.name}<span class="wk"><ruby>弱点<rt>じゃくてん</rt></ruby>${wk}</span>`
  }
  function renderEnemyHp(instant) {
    const p = Math.max(0, b.enemy.hp / b.enemy.maxHp) * 100
    const i = $('.ehp > i'), lag = $('.ehp .lag')
    if (instant) {
      i.style.transition = lag.style.transition = 'none'
      requestAnimationFrame(() => (i.style.transition = lag.style.transition = ''))
    }
    i.style.width = p + '%'
    lag.style.width = p + '%'
  }
  function sizeMonster() {
    const art = MONSTER_ART[b.enemy.id]
    const avail = scene.clientHeight - 30 - 64
    const h = Math.max(96, Math.min(b.enemy.boss ? 230 : 190, avail))
    const m = $('.mon')
    m.style.height = h + 'px'
    m.style.width = (h * art.w) / art.h + 'px'
    m.style.bottom = (b.enemy.boss ? 26 : 32) + 'px'
  }
  function renderStatus() {
    const danger = hero.hp > 0 && hero.hp <= b.enemy.atk
    const st = $('.status')
    st.classList.toggle('danger', danger)
    const gaugeFull = game.gauge >= 3
    const canAct = !b.busy && (b.phase === 'genre' || b.phase === 'question')
    const spReady = gaugeFull && !game.charged && canAct
    st.innerHTML = `
      <div class="st-left">
        <div class="st-top"><span>${hero.name}<span class="lv">Lv ${hero.lv}</span></span><span class="combo">れんぞく せいかい ${game.combo}</span></div>
        <div class="st-row"><span class="num">HP ${hero.hp}<small>/${hero.maxHp}</small></span><div class="bar hp"><i style="width:${(hero.hp / hero.maxHp) * 100}%"></i></div></div>
        <div class="st-row"><span class="num">MP ${hero.mp}<small>/${hero.maxMp}</small></span><div class="bar mp"><i style="width:${(hero.mp / hero.maxMp) * 100}%"></i></div></div>
        <div class="st-row"><span class="num" style="font-size:12px">ひっさつ</span><div class="sg ${gaugeFull ? 'full' : ''}"><i style="width:${(game.gauge / 3) * 100}%"></i></div></div>
      </div>
      <div class="st-btns">
        <button class="abtn sp-btn ${danger && hero.mp >= 3 && canAct ? 'hint' : ''}" ${canAct ? '' : 'disabled'}>${ICON.spell}じゅもん</button>
        <button class="abtn sa-btn ${game.charged ? 'charged' : spReady ? 'ready' : ''}" ${spReady ? '' : 'disabled'}>${ICON.special}${game.charged ? 'ためちゅう' : 'ひっさつ'}</button>
      </div>`
    delete st.dataset.deco
    decorateWindows(app)
    st.querySelector('.sp-btn').onclick = openSpells
    st.querySelector('.sa-btn').onclick = charge
  }
  const setBusy = (v) => {
    b.busy = v
    cmd.querySelectorAll('button').forEach((x) => (x.disabled = v || x.dataset.off === '1'))
    renderStatus()
  }

  /* ---------- 場面 ---------- */
  async function enter() {
    const id = FOREST_ORDER[b.stage]
    const m = MONSTERS[id]
    b.enemy = { id, ...m, maxHp: m.hp }
    b.weakKnown = !!game.zukan[id]
    root.classList.toggle('boss', !!m.boss)
    const stage = $('.stage')
    if (m.boss) drawNightForest(stage)
    else drawDayForest(stage)
    renderProg()
    renderPlate()
    renderEnemyHp(true)
    cmd.innerHTML = ''
    tab.hidden = true
    $('.msg .cursor').hidden = true
    const mon = $('.mon')
    mon.innerHTML = MONSTER_ART[id].svg
    MONSTER_ART[id].decorate(mon)
    sizeMonster()
    b.busy = true
    renderStatus()
    if (m.boss) {
      mon.style.visibility = 'hidden'
      fxAdd('dim-all', '', '', 1800)
      fxAdd('warn', '<b>ボスが くる！</b>', '', 1800)
      await sleep(RM() ? 1200 : 1700)
      mon.style.visibility = ''
      fxAdd('flash', '', '', 400)
    }
    mon.classList.remove('appear', 'down')
    void mon.offsetWidth
    mon.classList.add('appear')
    await sleep(500)
    await say(m.boss ? `${ruby(m.title)} ${m.name}が<br>あらわれた！` : `${m.name}が あらわれた！`)
    await sleep(m.boss ? 900 : 350)
    toGenre()
  }

  function genreMsg() {
    const danger = hero.hp <= b.enemy.atk
    const tip = danger ? `<span class="sub"><span class="ng">あぶない！</span> じゅもんの「いやし」で かいふく しよう</span>` : ''
    const ch = game.charged ? `<span class="sub"><span class="em">ちからを ためている！</span> つぎの せいかいで ひっさつわざ</span>` : ''
    return `どの ジャンルで たたかう？${tip || ch}`
  }
  async function toGenre(keep = false) {
    b.phase = 'genre'
    b.q = null
    tab.hidden = true
    if (!keep) b.genres = shuffle(Object.keys(GENRES)).slice(0, 4)
    cmd.innerHTML = b.genres
      .map((g) => `<button class="cbtn" data-g="${g}">${GENRE_ICON[g]}${GENRES[g]}${b.weakKnown && g === b.enemy.weak ? '<span class="tag">じゃくてん</span>' : ''}</button>`)
      .join('')
    cmd.querySelectorAll('[data-g]').forEach((x) => (x.onclick = () => pickGenre(x.dataset.g)))
    setBusy(true)
    await say(genreMsg(), { fast: keep })
    setBusy(false)
  }

  function makeQuestion(g) {
    if (g === 'sansu') {
      const s = 1 + Math.floor(Math.random() * 2), x = 3 + Math.floor(Math.random() * 7), y = 2 + Math.floor(Math.random() * 8)
      const a = x + y
      const w = shuffle([a - 1, a + 1, a + 2, a - 2, a + 10].filter((n) => n > 0 && n !== a)).slice(0, 3)
      return { g, s, q: `${x} ＋ ${y} ＝ ？`, a: String(a), w: w.map(String), x: `${x} ＋ ${y} ＝ ${a}。` }
    }
    const pool = QUESTIONS.filter((q) => q.g === g)
    return pool[Math.floor(Math.random() * pool.length)]
  }
  function qHtml() {
    const ch = game.charged ? `<span class="sub"><span class="em">ちからを ためている！</span> せいかい すると ひっさつわざ</span>` : ''
    return `<span class="q">${ruby(b.q.q)}</span>${ch}`
  }
  async function pickGenre(g) {
    if (b.busy) return
    b.phase = 'question'
    b.futatsu = false
    b.q = makeQuestion(g)
    b.order = shuffle([b.q.a, ...b.q.w])
    tab.hidden = false
    tab.innerHTML = `${GENRE_ICON[g]}${GENRES[g]}<span class="stars">${STARS(b.q.s)}</span>`
    renderAnswers()
    setBusy(true)
    await say(qHtml(), { fast: true })
    setBusy(false)
  }
  function renderAnswers() {
    cmd.innerHTML = b.order.map((t, i) => `<button class="cbtn" data-i="${i}"><span class="mk"></span>${ruby(t)}</button>`).join('')
    cmd.querySelectorAll('[data-i]').forEach((x) => (x.onclick = () => answer(+x.dataset.i)))
  }

  async function answer(i) {
    if (b.busy) return
    setBusy(true)
    b.phase = 'result'
    const pickedT = b.order[i], ok = pickedT === b.q.a
    const btns = [...cmd.querySelectorAll('[data-i]')]
    btns.forEach((x, k) => {
      const t = b.order[k]
      if (t === b.q.a) {
        x.classList.add('correct')
        x.querySelector('.mk').textContent = '〇'
      } else if (k === i) {
        x.classList.add('wrong')
        x.querySelector('.mk').textContent = '✕'
      } else x.classList.add('dim')
    })
    await sleep(450)
    if (ok) await hit()
    else await getHit()
  }

  async function hit() {
    game.combo++
    game.records.maxCombo = Math.max(game.records.maxCombo, game.combo)
    const e = b.enemy, weak = b.q.g === e.weak, sp = game.charged
    const dmg = b.q.s * (weak ? 2 : 1) * (sp ? 2 : 1)
    await say(`<span class="ok">〇 せいかい！</span>`, { fast: true })
    if (sp) {
      fxAdd('cutin', '<b>ひっさつわざ！</b>', '', 1300)
      await sleep(RM() ? 1200 : 1150)
    }
    // 攻撃：斬撃 → 敵が光って揺れる → 数字
    const mb = monBox(), fb = fxPos()
    const cx = mb.left - fb.left + mb.width / 2, cy = mb.top - fb.top + mb.height * 0.45
    const slashes = sp ? 3 : 1
    for (let k = 0; k < slashes; k++) {
      fxAdd('slash', `<svg viewBox="0 0 240 240"><path d="M${30 + k * 20} ${40 + k * 10} Q120 ${90 - k * 20} ${210 - k * 10} ${200 - k * 15}"/><path d="M${210 - k * 20} 40 Q130 110 ${40 + k * 15} 200"/></svg>`, `top:${cy - 120}px;left:${cx}px`, 600)
      await sleep(sp ? 150 : 120)
    }
    const mon = $('.mon')
    mon.classList.remove('hit')
    void mon.offsetWidth
    mon.classList.add('hit')
    if (sp) {
      root.classList.remove('shake')
      void root.offsetWidth
      root.classList.add('shake')
    }
    fxAdd('dmg', String(dmg), `left:${cx}px;top:${cy - 40}px${sp ? ';font-size:58px' : ''}`, 1200)
    e.hp = Math.max(0, e.hp - dmg)
    renderEnemyHp()
    if (weak) {
      await sleep(350)
      fxAdd('banner weak', 'こうかばつぐん！', '', 1300)
      if (!b.weakKnown) {
        b.weakKnown = true
        game.zukan[e.id] = true
        renderPlate()
      }
      await sleep(900)
    }
    if (sp) {
      game.gauge = 0
      game.charged = false
    } else game.gauge = Math.min(3, game.gauge + 1)
    renderStatus()
    await sleep(500)
    if (e.hp <= 0) return defeat()
    const line = `<span class="ok">〇 せいかい！</span> ${e.name}に ${dmg}の ダメージ${weak ? '（じゃくてん！）' : ''}${sp ? '（ひっさつ！）' : ''}`
    await say(`${line}<span class="sub">${ruby(b.q.x)}</span>`, { fast: true })
    nextButton(`<span class="ok">〇</span> こたえ：${ruby(b.q.a)}`, 'つぎへ', toGenre)
  }

  async function getHit() {
    game.combo = 0
    const e = b.enemy
    await say(`<span class="ng">✕ ざんねん…</span> こたえは「${ruby(b.q.a)}」`, { fast: true })
    await sleep(500)
    const mon = $('.mon')
    mon.classList.remove('lunge')
    void mon.offsetWidth
    mon.classList.add('lunge')
    await sleep(220)
    fxAdd('redflash', '', '', 600)
    root.classList.remove('shake')
    void root.offsetWidth
    root.classList.add('shake')
    const sb = $('.status').getBoundingClientRect(), fb = fxPos()
    fxAdd('dmg me', String(e.atk), `left:${sb.left - fb.left + 70}px;top:${sb.top - fb.top - 10}px`, 1200)
    hero.hp = Math.max(0, hero.hp - e.atk)
    const lost = game.charged
    if (lost) {
      game.charged = false
      game.gauge = 0
    }
    renderStatus()
    await sleep(700)
    if (hero.hp <= 0) return lose()
    const line = `<span class="ng">✕ ざんねん…</span> ${e.name}の こうげき！ ${e.atk}の ダメージ${lost ? '<br><span class="em">ためた ちからが ぬけてしまった…</span>' : ''}`
    await say(`${line}<span class="sub">${ruby(b.q.x)}</span>`, { fast: true })
    nextButton(`<span class="ok">〇</span> こたえ：${ruby(b.q.a)}`, 'つぎへ', toGenre)
  }

  function nextButton(info, label, fn) {
    cmd.innerHTML = `<div class="info">${info}</div><button class="cbtn wide primary go">${label}</button>`
    const btn = cmd.querySelector('button')
    btn.onclick = () => fn()
    setBusy(true)
    setTimeout(() => setBusy(false), 500)
  }

  async function defeat() {
    const e = b.enemy, mon = $('.mon')
    mon.classList.add('down')
    const mb = monBox(), fb = fxPos()
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2
      fxAdd('spark', '', `left:${mb.left - fb.left + mb.width / 2}px;top:${mb.top - fb.top + mb.height * 0.55}px;--dx:${Math.cos(a) * 80}px;--dy:${Math.sin(a) * 60}px`, 900)
    }
    await sleep(900)
    game.zukanDefeated[e.id] = (game.zukanDefeated[e.id] ?? 0) + 1
    const up = gainExp(e.exp)
    if (e.boss) return clear(up)
    const left = 4 - (b.stage + 1)
    const upLine = up ? `<br><span class="em">レベルが ${hero.lv}に あがった！</span>` : ''
    await say(`${e.name}を やっつけた！<span class="sub">けいけんち ＋${e.exp}${upLine}</span>`)
    const info = up ? `さいだいHP ＋3　さいだいMP ＋2` : left > 0 ? `あと ${left}ひきで ボス！` : `この さきに ボスが いる…`
    nextButton(info, left > 0 ? 'つぎへ すすむ' : 'ボスに いどむ', () => {
      b.stage++
      enter()
    })
  }

  function gainExp(n) {
    hero.exp += n
    let up = false
    while (hero.exp >= hero.next) {
      up = true
      hero.lv++
      hero.maxHp += 3
      hero.hp += 3
      hero.maxMp += 2
      hero.mp += 2
      hero.next += 20
    }
    renderStatus()
    return up
  }

  function clear(up) {
    game.forestCleared = true
    game.clears++
    const o = document.createElement('div')
    o.className = 'over'
    o.innerHTML = `<div class="ray"></div><div class="title">エリア クリア！</div>
      <div class="win">${ruby('{森|もり}の ぬし クマゴンを たおした！')}<br>けいけんち ＋${b.enemy.exp}${up ? `<br><span style="color:#ffe08a">レベルが ${hero.lv}に あがった！</span>` : ''}<br>ずかん ${Object.keys(game.zukanDefeated).length}/10　じゃくてん はっけん ${Object.keys(game.zukan).length}</div>
      <div class="btns"><button class="cbtn primary go">ちずに もどる</button></div>`
    root.appendChild(o)
    decorateWindows(o)
    o.querySelector('button').onclick = () => game.go('map', { justCleared: true })
  }

  function lose() {
    const boss = b.enemy.boss
    const o = document.createElement('div')
    o.className = 'over lose'
    o.innerHTML = `<div class="title">ちからつきた…</div>
      <div class="win">${boss ? 'たたかった ぶん けいけんちを もらえた！<br>' : ''}レベルと けいけんちは へらないよ。</div>
      <div class="btns">${boss ? '<button class="cbtn primary" data-a="boss">もういちど ボスへ</button>' : ''}<button class="cbtn ${boss ? '' : 'primary'}" data-a="start">いりぐちから ${boss ? 'きたえる' : 'やりなおす'}</button><button class="cbtn" data-a="map" style="min-height:48px;font-size:14px">ちずに もどる</button></div>`
    root.appendChild(o)
    decorateWindows(o)
    o.querySelectorAll('button').forEach((x) => {
      x.onclick = () => {
        hero.hp = hero.maxHp
        hero.mp = hero.maxMp
        game.combo = 0
        if (x.dataset.a === 'map') game.go('map')
        else game.go('battle', { stage: x.dataset.a === 'boss' ? 4 : 0 })
      }
    })
  }

  /* ---------- ひっさつ（自分で放つ） ---------- */
  async function charge() {
    if (b.busy || game.gauge < 3 || game.charged) return
    game.charged = true
    setBusy(true)
    fxAdd('flash', '', 'background:#ffd25a', 400)
    fxAdd('banner', 'ちからを ためた！', '', 1300)
    await sleep(RM() ? 600 : 900)
    if (b.phase === 'genre') await toGenre(true)
    else {
      await say(qHtml(), { fast: true })
      setBusy(false)
    }
  }

  /* ---------- 呪文 ---------- */
  function openSpells() {
    if (b.busy) return
    const danger = hero.hp <= b.enemy.atk
    const why = (s) => {
      if (hero.mp < s.mp) return 'MPが たりない'
      if (s.id === 'iyashi' && hero.hp >= hero.maxHp) return 'HPは まんたん'
      if (s.id === 'miyaburu' && b.weakKnown) return 'もう わかっている'
      if (s.id === 'futatsukeshi' && b.phase !== 'question') return 'もんだいの ときに つかえる'
      if (s.id === 'futatsukeshi' && b.futatsu) return 'もう つかった'
      return ''
    }
    const sh = document.createElement('div')
    sh.className = 'win sheet'
    sh.style.bottom = $('.status').offsetHeight + 16 + 'px'
    sh.innerHTML = `<h3>じゅもん（MP ${hero.mp}）</h3><div class="list">${SPELLS.map((s) => {
      const w = why(s)
      return `<button class="srow ${s.id === 'iyashi' && danger && !w ? 'hint' : ''}" data-s="${s.id}" ${w ? 'disabled' : ''}><span><b>${s.name}</b><small>${w || s.desc}</small></span><span class="mpc">MP ${s.mp}</span></button>`
    }).join('')}<button class="cbtn" data-s="close">もどる</button></div>`
    hud.appendChild(sh)
    decorateWindows(hud)
    sh.querySelectorAll('[data-s]').forEach((x) => {
      x.onclick = () => {
        sh.remove()
        if (x.dataset.s !== 'close') cast(x.dataset.s)
      }
    })
  }
  async function cast(id) {
    const s = SPELLS.find((x) => x.id === id)
    hero.mp -= s.mp
    setBusy(true)
    const restore = async () => {
      if (b.phase === 'genre') await toGenre(true)
      else {
        await say(qHtml(), { fast: true })
        setBusy(false)
      }
    }
    if (id === 'iyashi') {
      const n = Math.min(hero.maxHp - hero.hp, Math.ceil(hero.maxHp / 2))
      hero.hp += n
      const sb = $('.status').getBoundingClientRect(), fb = fxPos()
      for (let k = 0; k < 10; k++) fxAdd('heal-p', '', `left:${sb.left - fb.left + 20 + Math.random() * 180}px;top:${sb.top - fb.top + 30 + Math.random() * 30}px;animation-delay:${k * 60}ms`, 1600)
      fxAdd('dmg heal', '+' + n, `left:${sb.left - fb.left + 90}px;top:${sb.top - fb.top - 6}px`, 1200)
      renderStatus()
      await say(`いやしを となえた！ HPが ${n} かいふくした`)
    } else if (id === 'miyaburu') {
      b.weakKnown = true
      game.zukan[b.enemy.id] = true
      renderPlate()
      fxAdd('flash', '', 'background:#a6dcff', 400)
      await say(`みやぶるを となえた！<br>${b.enemy.name}の じゃくてんは「${GENRES[b.enemy.weak]}」だ！`)
    } else if (id === 'futatsukeshi') {
      b.futatsu = true
      const wrongs = [...cmd.querySelectorAll('[data-i]')].filter((x) => b.order[+x.dataset.i] !== b.q.a)
      shuffle(wrongs).slice(0, 2).forEach((x) => {
        x.classList.add('gone')
        x.dataset.off = '1'
      })
      renderStatus()
      await say(`ふたつけしを となえた！ まちがいが 2つ きえた`)
    }
    await sleep(700)
    await restore()
  }

  /* ---------- 設定 ---------- */
  $('.gear').onclick = () => {
    const m = document.createElement('div')
    m.className = 'modal'
    m.innerHTML = `<div class="win"><h3>せってい</h3>
      <button class="toggle" data-a="furi"><span>ふりがな</span><span>${game.furigana ? 'あり' : 'なし'}</span></button>
      <div class="btns"><button class="cbtn" data-a="exit">エリアを でる</button><button class="cbtn primary" data-a="close">とじる</button></div></div>`
    app.appendChild(m)
    decorateWindows(m)
    m.querySelector('[data-a="furi"]').onclick = (ev) => {
      game.setFurigana(!game.furigana)
      ev.currentTarget.lastElementChild.textContent = game.furigana ? 'あり' : 'なし'
    }
    m.querySelector('[data-a="close"]').onclick = () => m.remove()
    m.querySelector('[data-a="exit"]').onclick = () => {
      m.querySelector('.win').innerHTML = `<h3>エリアを でる？</h3><p>${ruby('いままでの すすみぐあいは なくなるよ。{経験値|けいけんち}と レベルは のこるよ。')}</p><div class="btns"><button class="cbtn primary" data-a="no">つづける</button><button class="cbtn" data-a="yes">でる</button></div>`
      delete m.querySelector('.win').dataset.deco
      decorateWindows(m)
      m.querySelector('[data-a="no"]').onclick = () => m.remove()
      m.querySelector('[data-a="yes"]').onclick = () => {
        hero.hp = hero.maxHp
        hero.mp = hero.maxMp
        game.combo = 0
        game.gauge = 0
        game.charged = false
        game.go('map')
      }
    }
  }

  const ro = new ResizeObserver(() => b.enemy && sizeMonster())
  ro.observe(scene)
  window.__proto = b // 確かめ用（試作だけ）
  enter()
  return () => ro.disconnect()
}
