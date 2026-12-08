// 戦闘画面の試作（仮のデータで動く。本体の src/game とはつながない）
import { BACKDROP, CREST, decorateWindows, drawDayForest, drawNightForest, GENRE_ICON, MONSTER_ART } from './art.js'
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
export const ICON = {
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe2a0" stroke-width="1.8"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9"/><circle cx="12" cy="12" r="6.4"/></svg>',
  spell: '<svg viewBox="0 0 32 32"><path d="M6 26 L20 12" stroke="#8a5a2a" stroke-width="3.4" stroke-linecap="round"/><path d="M6 26 L20 12" stroke="#e0b070" stroke-width="1.4" stroke-linecap="round"/><path d="M22 4l1.6 4.4L28 10l-4.4 1.6L22 16l-1.6-4.4L16 10l4.4-1.6Z" fill="#fff3b0" stroke="#d29a32" stroke-width="1"/><circle cx="10" cy="8" r="1.5" fill="#bfe8ff"/><circle cx="27" cy="20" r="1.2" fill="#bfe8ff"/></svg>',
  special: '<svg viewBox="0 0 32 32"><path d="M8 24 L24 6" stroke="#dfe8f0" stroke-width="4" stroke-linecap="round"/><path d="M8 24 L24 6" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><path d="M5 21l6 6M9 25l-4 3" stroke="#c99a3f" stroke-width="3" stroke-linecap="round"/><path d="M20 3l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="#fff3b0"/><path d="M27 12l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7Z" fill="#ffc23a"/></svg>',
  crown: '<svg viewBox="0 0 16 12"><path d="M1 11 L2 3 L5.5 6.5 L8 1 L10.5 6.5 L14 3 L15 11Z" fill="url(#gGold)" stroke="#4a3008" stroke-width=".8"/></svg>',
  bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffd34a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M8.5 14.5A6 6 0 1 1 15.5 14.5c-.8.6-1.5 1.6-1.5 2.5h-4c0-.9-.7-1.9-1.5-2.5Z"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.8.7-5.1 4.6 1.5 6.7L12 17.3l-6.1 3.4 1.5-6.7-5.1-4.6 6.8-.7Z" fill="url(#gGold)" stroke="#6a4a10" stroke-width="1"/></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#2f8a3f" stroke="#c8ffd0" stroke-width="1.5"/><path d="M12 6.5l5 5.5h-3v5.5h-4V12H7Z" fill="#fff"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe2a0" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 6C9 4 5 4 3 5v14c2-1 6-1 9 1 3-2 7-2 9-1V5c-2-1-6-1-9 1Zm0 0v14"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe2a0" stroke-width="1.8" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
  combo: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe2a0" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M13 2 5 14h6l-1 8 8-12h-6Z"/></svg>',
}
export const SPELL_ICON = {
  fire: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9Z" fill="#ff7a1a" stroke="#7a1a00" stroke-width="1"/><path d="M12 12c1 2 3 3 3 5a3 3 0 0 1-6 0c0-1 1-2 1.5-2.5.2 1 .8 1.5 1.5 1.5 0-1.5-.5-2.5 0-4Z" fill="#ffe08a"/></svg>',
  ice: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h4l-2 18Z M13 3h4l-2 14Z" fill="#bfe8ff" stroke="#2a6a9a" stroke-width="1" stroke-linejoin="round"/><path d="M8 5v6M14 5v5" stroke="#fff" stroke-width="1"/></svg>',
  thunder: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-2 8 10-13h-7l1-7Z" fill="#fff06a" stroke="#7a5a00" stroke-width="1" stroke-linejoin="round"/></svg>',
  help: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11Z" fill="#7ee08a" stroke="#1a5a2a" stroke-width="1"/></svg>',
}

/** 文字送り：ルビと文字の塊ごとに出す。タップで全文 */
export function typer(el, tapEl = el) {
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
  const b = { stage: opts.stage ?? 0, phase: 'intro', busy: true, enemy: null, weakKnown: false, q: null, futatsu: false, genres: [] }
  if (opts.fullGauge) game.gauge = 3
  if (opts.danger) hero.hp = 1

  app.innerHTML = `
  <div class="battle">
    <div class="scene">
      <svg class="stage" viewBox="0 0 375 345" preserveAspectRatio="xMidYMax slice" aria-hidden="true"></svg>
      <img class="bgimg" alt="" hidden><div class="bgtint"></div>
      <svg class="grain" viewBox="0 0 375 345" preserveAspectRatio="none" aria-hidden="true"><rect width="375" height="345" filter="url(#fGrain)"/></svg>
      <button class="gear" aria-label="せってい"><span>${ICON.gear}</span></button>
      <div class="prog" aria-label="すすみぐあい"></div>
      <div class="plate"></div>
      <div class="ehp"><span class="cap l"></span><span class="lag"></span><i></i><span class="cap r"></span></div>
      <div class="mon"></div>
    </div>
    <div class="hud">
      <div class="win msg">${CREST}<div class="tab" hidden></div><div class="chips"></div><div class="text" aria-live="polite"></div></div>
      <div class="cmd"></div>
      <div class="win status"></div>
    </div>
    <div class="fx"></div>
  </div>`
  const $ = (s) => app.querySelector(s)
  const root = $('.battle'), scene = $('.scene'), hud = $('.hud'), msgText = $('.msg .text'), tab = $('.msg .tab'), cmd = $('.cmd'), fx = $('.fx')
  decorateWindows(app)
  const say = typer(msgText, $('.msg'))

  /* ---------- 表示 ---------- */
  const fxAdd = (cls, html = '', style = '', ms = 1400) => {
    const d = document.createElement('div')
    d.className = cls
    d.innerHTML = html
    if (style) d.style.cssText = style
    fx.appendChild(d)
    setTimeout(() => d.remove(), ms)
    return d
  }
  const fxPos = () => fx.getBoundingClientRect()
  const monCenter = () => {
    const mb = $('.mon').getBoundingClientRect(), fb = fxPos()
    return [mb.left - fb.left + mb.width / 2, mb.top - fb.top + mb.height * 0.48, mb]
  }
  const shake = () => {
    root.classList.remove('shake')
    void root.offsetWidth
    root.classList.add('shake')
  }

  function renderProg() {
    $('.prog').innerHTML = FOREST_ORDER.slice(0, 4).map((_, i) => `<i class="${i < b.stage ? 'done' : i === b.stage ? 'now' : ''}"></i>`).join('') + ICON.crown
  }
  function renderPlate() {
    const e = b.enemy
    const wk = b.weakKnown ? `<b class="known" title="${GENRES[e.weak]}">${GENRE_ICON[e.weak]}</b>${GENRES[e.weak]}` : '<b>?</b>'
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
  /** 窓の上の札：あぶない・まほうの じゅんび（メッセージの本文には書かない） */
  function renderChips() {
    const danger = hero.hp > 0 && hero.hp <= b.enemy.atk
    const m = game.magic
    $('.chips').innerHTML =
      (m ? `<span class="chip mg">${SPELL_ICON[m.fx]}${m.name} じゅんびOK</span>` : '') +
      (danger && b.phase !== 'result' ? `<span class="chip dg">あぶない！ いやしで かいふく</span>` : '')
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
    renderChips()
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
    const bd = m.boss ? BACKDROP.forestBoss : BACKDROP.forest, bgimg = $('.bgimg')
    bgimg.hidden = !bd
    scene.classList.toggle('painted', !!bd)
    scene.classList.toggle('dusk', bd?.tint === 'dusk')
    if (bd) {
      bgimg.src = bd.img
      bgimg.style.objectPosition = `50% ${bd.y}%`
      $('.stage').innerHTML = ''
    } else if (m.boss) drawNightForest($('.stage'))
    else drawDayForest($('.stage'))
    renderProg()
    renderPlate()
    renderEnemyHp(true)
    cmd.innerHTML = ''
    tab.hidden = true
    const mon = $('.mon')
    const art = MONSTER_ART[id]
    const blink = art.blink ? `<img class="blinkimg" src="${art.blink}" alt="" draggable="false" style="--ex:${art.eyes[0]}%;--ey:${art.eyes[1]}%;--erx:${art.eyes[2]}%;--ery:${art.eyes[3]}%">` : ''
    const pc = (v, n) => `${((v / n) * 100).toFixed(2)}%`
    const arms = (art.arms ?? []).map((a) => `<img class="arm arm-${a.side}" src="${art.full}" alt="" draggable="false" style="clip-path:polygon(${a.poly.map(([x, y]) => `${pc(x, art.w)} ${pc(y, art.h)}`).join(',')});transform-origin:${pc(a.pivot[0], art.w)} ${pc(a.pivot[1], art.h)}">`).join('')
    mon.innerHTML = art.img ? `<div class="pic"><img src="${art.img}" alt="" draggable="false">${arms}${blink}</div>` : art.svg
    art.decorate?.(mon)
    sizeMonster()
    b.busy = true
    renderStatus()
    fxAdd('iris-out', '', '', 700)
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

  async function toGenre(keep = false) {
    b.phase = 'genre'
    b.q = null
    tab.hidden = true
    if (!keep) {
      // ★の先出し：候補ごとに問題を先に決め、ボタンに★を出す（design.md 4.2 の starPreview をオンにした形）
      const has = new Set(['sansu', ...QUESTIONS.map((q) => q.g)])
      b.genres = shuffle(Object.keys(GENRES).filter((g) => has.has(g))).slice(0, 4)
      if (b.weakKnown && !b.genres.includes(b.enemy.weak) && Math.random() < 0.5) b.genres[3] = b.enemy.weak
      b.offers = Object.fromEntries(b.genres.map((g) => [g, makeQuestion(g)]))
    }
    cmd.innerHTML = b.genres
      .map(
        (g) =>
          `<button class="cbtn gbtn" data-g="${g}">${GENRE_ICON[g]}<span class="gname">${GENRES[g]}${b.weakKnown && g === b.enemy.weak ? '<span class="tag">じゃくてん</span>' : ''}</span><span class="gstars" aria-label="ほし ${b.offers[g].s}">${STARS(b.offers[g].s)}</span></button>`,
      )
      .join('')
    cmd.querySelectorAll('[data-g]').forEach((x) => (x.onclick = () => pickGenre(x.dataset.g)))
    setBusy(true)
    await say('どの ジャンルで たたかう？', { fast: keep })
    setBusy(false)
  }

  function makeQuestion(g) {
    if (g === 'sansu') {
      const s = 1 + Math.floor(Math.random() * 2), x = 3 + Math.floor(Math.random() * 7), y = 2 + Math.floor(Math.random() * 8)
      const a = x + y
      const w = shuffle([a - 1, a + 1, a + 2, a - 2, a + 10].filter((n) => n > 0 && n !== a)).slice(0, 3)
      return { g, s, q: `${x} ＋ ${y} ＝ ？`, a: String(a), w: w.map(String), x: `${x} ＋ ${y} ＝ ${a}` }
    }
    const pool = QUESTIONS.filter((q) => q.g === g)
    return pool[Math.floor(Math.random() * pool.length)]
  }
  const qHtml = () => `<span class="q">${ruby(b.q.q)}</span>`
  async function pickGenre(g) {
    if (b.busy) return
    b.phase = 'question'
    b.futatsu = false
    b.q = b.offers[g]
    b.order = shuffle([b.q.a, ...b.q.w])
    tab.hidden = false
    tab.innerHTML = `${GENRE_ICON[g]}${GENRES[g]}<span class="stars">${STARS(b.q.s)}</span>`
    cmd.innerHTML = b.order.map((t, i) => `<button class="cbtn" data-i="${i}"><span class="mk"></span>${ruby(t)}</button>`).join('')
    cmd.querySelectorAll('[data-i]').forEach((x) => (x.onclick = () => answer(+x.dataset.i)))
    setBusy(true)
    await say(qHtml(), { fast: true })
    setBusy(false)
  }

  async function answer(i) {
    if (b.busy) return
    setBusy(true)
    b.phase = 'result'
    const ok = b.order[i] === b.q.a
    ;[...cmd.querySelectorAll('[data-i]')].forEach((x, k) => {
      if (b.order[k] === b.q.a) {
        x.classList.add('correct')
        x.querySelector('.mk').textContent = '〇'
      } else if (k === i) {
        x.classList.add('wrong')
        x.querySelector('.mk').textContent = '✕'
      } else x.classList.add('dim')
    })
    renderChips()
    await sleep(450)
    if (ok) await hit()
    else await getHit()
  }

  /** 結果のメッセージ：見出し（〇×と札）＋ 解説。ダメージの数は画面の数字にまかせて、ここには書かない */
  const resultHtml = (ok, tags) =>
    `<div class="head ${ok ? 'ok' : 'ng'}">${ok ? '〇 せいかい！' : '✕ ざんねん…'}${tags.join('')}</div><div class="xp">${ICON.bulb}<span>${ruby(b.q.x)}</span></div>`

  async function hit() {
    game.combo++
    game.records.maxCombo = Math.max(game.records.maxCombo, game.combo)
    const e = b.enemy, weak = b.q.g === e.weak, sp = game.charged, mg = game.magic
    let dmg = b.q.s * (weak ? 2 : 1)
    if (mg?.add) dmg += mg.add
    if (mg?.mul) dmg *= mg.mul
    if (sp) dmg *= 2
    await say(`<div class="head ok">〇 せいかい！</div>`, { fast: true })
    if (sp) {
      fxAdd('cutin', '<b>ひっさつわざ！</b>', '', 1300)
      await sleep(RM() ? 1200 : 1150)
    }
    const [cx, cy] = monCenter()
    if (mg) await spellFx(mg.fx, cx, cy, sp)
    else await slashFx(cx, cy, sp)
    const mon = $('.mon')
    mon.classList.remove('hit')
    void mon.offsetWidth
    mon.classList.add('hit')
    if (sp || mg) shake()
    fxAdd(`dmg ${mg ? 'mg-' + mg.fx : ''}`, String(dmg), `left:${cx}px;top:${cy - 40}px${sp || mg ? ';font-size:58px' : ''}`, 1200)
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
    game.magic = null
    renderStatus()
    await sleep(500)
    if (e.hp <= 0) return defeat()
    const tags = [weak ? '<span class="hb weak">こうかばつぐん</span>' : '', sp ? '<span class="hb sp">ひっさつ</span>' : '', mg ? `<span class="hb mg">${mg.name}</span>` : '']
    await say(resultHtml(true, tags), { fast: true })
    nextButton(`<span class="ok">〇</span> こたえ：${ruby(b.q.a)}`, 'つぎへ', toGenre)
  }

  async function getHit() {
    game.combo = 0
    const e = b.enemy
    await say(`<div class="head ng">✕ ざんねん…</div>`, { fast: true })
    await sleep(400)
    const mon = $('.mon')
    mon.classList.remove('lunge')
    void mon.offsetWidth
    mon.classList.add('lunge')
    await sleep(220)
    fxAdd('redflash', '', '', 600)
    shake()
    const sb = $('.status').getBoundingClientRect(), fb = fxPos()
    fxAdd('dmg me', String(e.atk), `left:${sb.left - fb.left + 70}px;top:${sb.top - fb.top - 10}px`, 1200)
    hero.hp = Math.max(0, hero.hp - e.atk)
    const lostSp = game.charged, lostMg = game.magic
    if (lostSp) {
      game.charged = false
      game.gauge = 0
    }
    game.magic = null
    renderStatus()
    if (lostSp || lostMg) {
      const [cx, cy] = monCenter()
      fxAdd('fizzle', '', `left:${sb.left - fb.left + 290}px;top:${sb.top - fb.top + 30}px`, 900)
      void cx
      void cy
    }
    await sleep(700)
    if (hero.hp <= 0) return lose()
    const tags = [lostSp ? '<span class="hb lost">ためた ちからが きえた</span>' : '', lostMg ? `<span class="hb lost">${lostMg.name}が きえた</span>` : '']
    await say(resultHtml(false, tags), { fast: true })
    nextButton(`<span class="ok">〇</span> こたえ：${ruby(b.q.a)}`, 'つぎへ', toGenre)
  }

  function nextButton(info, label, fn) {
    cmd.innerHTML = `<div class="info">${info}</div><button class="cbtn wide primary go">${label}</button>`
    cmd.querySelector('button').onclick = () => fn()
    setBusy(true)
    setTimeout(() => setBusy(false), 500)
  }

  /* ---------- 攻撃の演出 ---------- */
  async function slashFx(cx, cy, sp) {
    for (let k = 0; k < (sp ? 3 : 1); k++) {
      fxAdd('slash', `<svg viewBox="0 0 240 240"><path d="M${30 + k * 20} ${40 + k * 10} Q120 ${90 - k * 20} ${210 - k * 10} ${200 - k * 15}"/><path d="M${210 - k * 20} 40 Q130 110 ${40 + k * 15} 200"/></svg>`, `top:${cy - 120}px;left:${cx}px`, 600)
      await sleep(sp ? 150 : 120)
    }
  }
  async function spellFx(kind, cx, cy) {
    const fb = fxPos()
    if (kind === 'fire') {
      const sx = fb.width / 2, sy = fb.height - 150
      for (let k = 0; k < 4; k++) fxAdd('fireball' + (k ? ' trail' : ''), '', `left:${sx}px;top:${sy}px;--tx:${cx - sx}px;--ty:${cy - sy}px;animation-delay:${k * 40}ms`, 800)
      await sleep(RM() ? 200 : 460)
      fxAdd('tint fire', '', '', 600)
      fxAdd('burst fire', '', `left:${cx}px;top:${cy}px`, 800)
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2
        fxAdd('ember', '', `left:${cx}px;top:${cy}px;--dx:${Math.cos(a) * 90}px;--dy:${Math.sin(a) * 70 - 20}px`, 900)
      }
      await sleep(250)
    } else if (kind === 'ice') {
      fxAdd('tint ice', '', '', 900)
      const ICICLE = '<svg viewBox="0 0 20 60"><defs><linearGradient id="icg" x1="0" x2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#bfe8ff"/><stop offset="1" stop-color="#5aa8e0"/></linearGradient></defs><path d="M2 0 H18 L10 60Z" fill="url(#icg)" stroke="#2a6a9a" stroke-width="1"/><path d="M6 2 L10 40" stroke="#fff" stroke-width="1.4"/></svg>'
      for (let k = 0; k < 6; k++) fxAdd('icicle', ICICLE, `left:${cx + (k - 2.5) * 22}px;top:${cy - 30 + (k % 2) * 12}px;animation-delay:${k * 60}ms`, 1000)
      await sleep(RM() ? 200 : 520)
      fxAdd('burst ice', '', `left:${cx}px;top:${cy}px`, 800)
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2
        fxAdd('shard', '', `left:${cx}px;top:${cy}px;--dx:${Math.cos(a) * 100}px;--dy:${Math.sin(a) * 80}px;--r:${k * 40}deg`, 900)
      }
      await sleep(250)
    } else if (kind === 'thunder') {
      fxAdd('darken', '', '', 900)
      await sleep(RM() ? 100 : 250)
      const w = fb.width, h = fb.height
      let d = `M${cx + 30} 0`, x = cx + 30
      for (let y = 30; y < cy; y += 26) {
        x += (Math.random() - 0.5) * 50
        d += ` L${x.toFixed(0)} ${y}`
      }
      d += ` L${cx} ${cy}`
      const bolt = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><path d="${d}" class="b1"/><path d="${d}" class="b2"/></svg>`
      fxAdd('bolt-fx', bolt, '', 700)
      fxAdd('flash', '', 'background:#fffbe0', 400)
      await sleep(120)
      fxAdd('bolt-fx', bolt, 'animation-delay:.12s', 700)
      fxAdd('burst thunder', '', `left:${cx}px;top:${cy}px`, 800)
      await sleep(260)
    }
  }

  /* ---------- 勝ち・負け ---------- */
  async function defeat() {
    const e = b.enemy, mon = $('.mon')
    mon.classList.add('down')
    const [cx, cy] = monCenter()
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2
      fxAdd('spark', '', `left:${cx}px;top:${cy + 10}px;--dx:${Math.cos(a) * 80}px;--dy:${Math.sin(a) * 60}px`, 900)
    }
    await sleep(900)
    game.zukanDefeated[e.id] = (game.zukanDefeated[e.id] ?? 0) + 1
    const lv0 = hero.lv, hp0 = hero.maxHp, mp0 = hero.maxMp
    const up = gainExp(e.exp)
    if (e.boss) return clear({ lv0, hp0, mp0, up })
    b.phase = 'won'
    tab.hidden = true
    const left = 4 - (b.stage + 1)
    await say(
      `<div class="head">${e.name}を やっつけた！</div><div class="rw"><span class="rc">${ICON.star}けいけんち ＋${e.exp}</span>${up ? `<span class="rc lv">${ICON.up}レベル ${hero.lv}！</span>` : ''}</div>`,
    )
    const info = up ? `さいだいHP ＋${hero.maxHp - hp0}　さいだいMP ＋${hero.maxMp - mp0}` : left > 0 ? `あと ${left}ひきで ボス` : 'この さきに ボスが いる…'
    nextButton(info, 'すすむ', () => game.go('field', { after: b.stage + 1 }))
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

  /** クリアの画面：見出し → 倒した相手（一言）→ ごほうび（行で並べる）→ 記録（3つの枠） */
  function clear({ lv0, hp0, mp0, up }) {
    game.forestCleared = true
    game.clears++
    const o = document.createElement('div')
    o.className = 'over clear'
    o.innerHTML = `<div class="ray"></div>
      <div class="title">エリア クリア！</div>
      <div class="subt">${ruby('{森|もり}の ぬし')} クマゴンを たおした！</div>
      <div class="win reward">
        <div class="rrow" style="--d:0"><span class="ric">${ICON.star}</span><span class="rl">けいけんち</span><span class="rv">＋${b.enemy.exp}</span></div>
        ${up ? `<div class="rrow lvup" style="--d:1"><span class="ric">${ICON.up}</span><span class="rl">レベル</span><span class="rv">${lv0} → <b>${hero.lv}</b></span></div>
        <div class="rnote" style="--d:2">さいだいHP ＋${hero.maxHp - hp0}　／　さいだいMP ＋${hero.maxMp - mp0}</div>` : ''}
        <div class="rgrid" style="--d:3">
          <div>${ICON.book}<b>${Object.keys(game.zukanDefeated).length}<small>/10</small></b><span>ずかん</span></div>
          <div>${ICON.eye}<b>${Object.keys(game.zukan).length}</b><span>じゃくてん</span></div>
          <div>${ICON.combo}<b>${game.records.maxCombo}</b><span>さいだい れんぞく</span></div>
        </div>
      </div>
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
        game.magic = null
        if (x.dataset.a === 'map') game.go('map')
        else if (x.dataset.a === 'boss') game.go('battle', { stage: 4 })
        else game.go('field', { fresh: true })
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
    else setBusy(false)
  }

  /* ---------- 呪文 ---------- */
  function openSpells() {
    if (b.busy) return
    const danger = hero.hp <= b.enemy.atk
    const why = (s) => {
      if (hero.mp < s.mp) return 'MPが たりない'
      if (s.id === 'iyashi' && hero.hp >= hero.maxHp) return 'HPは まんたん'
      if (s.id === 'miyaburu' && b.weakKnown) return 'もう わかっている'
      if (s.id === 'futatsukeshi' && b.phase !== 'question') return 'もんだいの ときに'
      if (s.id === 'futatsukeshi' && b.futatsu) return 'もう つかった'
      if (s.kind === 'attack' && game.magic) return 'じゅんび ずみ'
      return ''
    }
    const row = (s) => {
      const w = why(s)
      return `<button class="srow ${s.kind} ${s.id === 'iyashi' && danger && !w ? 'hint' : ''}" data-s="${s.id}" ${w ? 'disabled' : ''}>${SPELL_ICON[s.fx ?? 'help']}<span><b>${s.name}</b><small>${w || s.desc}</small></span><span class="mpc"><small>MP</small>${s.mp}</span></button>`
    }
    const sh = document.createElement('div')
    sh.className = 'win sheet'
    sh.style.bottom = $('.status').offsetHeight + 16 + 'px'
    sh.innerHTML = `<div class="sh-top"><h3>じゅもん</h3><span class="mpnow">MP ${hero.mp}</span></div>
      <p class="sgrp">たすける</p><div class="list">${SPELLS.filter((s) => s.kind === 'help').map(row).join('')}</div>
      <p class="sgrp">こうげき <small>つぎの せいかいが つよくなる</small></p><div class="list">${SPELLS.filter((s) => s.kind === 'attack').map(row).join('')}</div>
      <button class="cbtn back" data-s="close">もどる</button>`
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
    const sb = $('.status').getBoundingClientRect(), fb = fxPos()
    if (id === 'iyashi') {
      const n = Math.min(hero.maxHp - hero.hp, Math.ceil(hero.maxHp / 2))
      hero.hp += n
      for (let k = 0; k < 10; k++) fxAdd('heal-p', '', `left:${sb.left - fb.left + 20 + Math.random() * 180}px;top:${sb.top - fb.top + 30 + Math.random() * 30}px;animation-delay:${k * 60}ms`, 1600)
      fxAdd('dmg heal', '+' + n, `left:${sb.left - fb.left + 90}px;top:${sb.top - fb.top - 6}px`, 1200)
      renderStatus()
      await say(`いやしを となえた！ HPが かいふくした`)
    } else if (id === 'miyaburu') {
      b.weakKnown = true
      game.zukan[b.enemy.id] = true
      renderPlate()
      fxAdd('flash', '', 'background:#a6dcff', 400)
      await say(`${b.enemy.name}の じゃくてんは「${GENRES[b.enemy.weak]}」だ！`)
    } else if (id === 'futatsukeshi') {
      b.futatsu = true
      const wrongs = [...cmd.querySelectorAll('[data-i]')].filter((x) => b.order[+x.dataset.i] !== b.q.a)
      shuffle(wrongs).slice(0, 2).forEach((x) => {
        x.classList.add('gone')
        x.dataset.off = '1'
      })
      renderStatus()
      await say(`まちがいが 2つ きえた`)
    } else {
      game.magic = s
      fxAdd(`charge-ring ${s.fx}`, '', `left:${sb.left - fb.left + 100}px;top:${sb.top - fb.top + 20}px`, 1000)
      fxAdd(`tint ${s.fx}`, '', '', 500)
      renderStatus()
      await say(`${s.name}の じゅんびが できた！<br>せいかい すると まほうが とぶ`)
    }
    await sleep(700)
    if (b.phase === 'genre') await toGenre(true)
    else {
      await say(qHtml(), { fast: true })
      setBusy(false)
    }
  }

  /* ---------- 設定 ---------- */
  $('.gear').onclick = () => openSettings(app, game)

  const ro = new ResizeObserver(() => b.enemy && sizeMonster())
  ro.observe(scene)
  window.__proto = b // 確かめ用（試作だけ）
  enter()
  return () => ro.disconnect()
}

export function openSettings(app, game) {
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
    const w = m.querySelector('.win')
    w.innerHTML = `<h3>エリアを でる？</h3><p>${ruby('いままでの すすみぐあいは なくなるよ。{経験値|けいけんち}と レベルは のこるよ。')}</p><div class="btns"><button class="cbtn primary" data-a="no">つづける</button><button class="cbtn" data-a="yes">でる</button></div>`
    delete w.dataset.deco
    decorateWindows(m)
    m.querySelector('[data-a="no"]').onclick = () => m.remove()
    m.querySelector('[data-a="yes"]').onclick = () => {
      const h = game.hero
      h.hp = h.maxHp
      h.mp = h.maxMp
      game.combo = 0
      game.gauge = 0
      game.charged = false
      game.magic = null
      game.go('map')
    }
  }
}
