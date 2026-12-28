// 物語の通し（M22 の D10）。物語を入れた版（pnpm build:story の dist-story。開発用パネル入り）を 4174 番で配って当てる。
// プロローグ → 地図への演出 → 森の入り口 → キノコンの知恵比べ → ステージ1 → 笛の前の会話と笛の星 → 道中の場面 →
// ぬしの前（とばす → 手紙）→ 負けて もう一度（1窓）→ 勝って ぬしの後の窓 → 章の終わり → 地図の1行 → ［手紙］で見返す、を通す。
// 会話は窓ごとに台本の本文と照合する。3つの画面の大きさで はみ出しがないことを測る。
// ほかの e2e は物語なしの版に当てるので、ここだけが物語を見る。
//
// GitHub Actions で回す：gh workflow run e2e.yml --ref <ブランチ名> -f spec="story"

import { expect, type Locator, type Page, test } from '@playwright/test'
import { toPlainText } from '../src/data/furigana.ts'
import {
  PROLOGUE,
  STORY_BEFORE_WHISTLE,
  STORY_CHAPTERS,
  STORY_TUTORIAL,
  type StoryLine,
} from '../src/text/story.ts'
import {
  atEachViewport,
  clickWrongChoice,
  correctAnswer,
  createPlayer,
  debugPress,
  expectInside,
  expectLayout,
  MIN_TAP,
  PROD_DB_NAME,
  passBossClear,
  playUntil,
  settle,
  transitionDone,
} from './helpers.ts'

const SHOTS = 'test-results/story'
/** 出た直後の入力止め（0.4秒）を越えて待つ時間 */
const GUARD_MS = 550
const MAX_STEPS = 260
const MAX_WRONG = 60

const FOREST = STORY_CHAPTERS.forest

const scene = (kind: string) => `.st[data-scene="${kind}"]`
/** 文の出る所：会話の窓と、暗い画面に浮かぶ文（章の始めの「移動の文」など） */
const SAY = ':is(.st-say, .st-card-text)'

/** 会話の窓が、3つの画面の大きさで画面の中に収まっている */
async function measureScene(page: Page, name: string): Promise<void> {
  await atEachViewport(page, async (viewport, label) => {
    await expectInside(page, SAY, `${name}（${label}）`)
    await page.screenshot({ path: `${SHOTS}/${name}-${viewport.width}x${viewport.height}.png` })
  })
}

/** 絵だけの間は自動で進む。閉じかけの窓を拾わず、文字と続きの印がそろうまで待つ。 */
async function waitForLine(page: Page, kind: string): Promise<void> {
  const current = `${scene(kind)}:not(.st-closing)`
  await page.locator(current).locator('.st-cue').waitFor({ state: 'attached' })
  // 短いせりふでは、続きの印が出てもまだ入力を受け付けないことがある。
  await Promise.all([
    page.waitForTimeout(GUARD_MS),
    page.waitForFunction(
      (selector) => {
        const st = document.querySelector(selector)
        const cue = st?.querySelector('.st-cue')
        const last =
          st?.querySelector('.st-card-text') ??
          Array.from(st?.querySelectorAll('.st-text .type-ch') ?? []).at(-1)
        return (
          cue &&
          last &&
          getComputedStyle(cue).opacity === '1' &&
          getComputedStyle(last).opacity === '1'
        )
      },
      current,
      { timeout: 15_000 },
    ),
  ])
}

type ReadingStep = StoryLine | 'white' | 'black'

/** 1窓に1回だけ押し、台本どおりの順で最後まで進む。窓が多くても、抜けても失敗する。 */
async function readScene(
  page: Page,
  kind: string,
  name: string,
  steps: readonly ReadingStep[] | undefined,
): Promise<void> {
  if (!steps?.length) throw new Error(`${name} の台本がない`)
  const st = page.locator(scene(kind))
  await expect(st, `${name} の場面`).toBeVisible({ timeout: 20_000 })
  const layer = st.locator('.st-layer').last()
  let index = 0
  for (const line of steps) {
    if (typeof line === 'string') {
      // 白い光や暗がりに消える間も順番を確かめる。次の文は自動で現れる。
      await expect(layer.locator(`.st-veil-${line}`)).toBeVisible()
      continue
    }
    await waitForLine(page, kind)
    index++
    const label = `${name} の ${index} 窓目`
    // 読み上げ用の重複、名札、ふりがな、折り返しのための空白と不可視文字を除く。
    const actual = await st
      .locator('.st-text > [aria-hidden="true"], .st-card-text')
      .evaluate((el) => {
        const copy = el.cloneNode(true)
        if (!(copy instanceof Element)) throw new Error('物語の本文がない')
        for (const tag of copy.querySelectorAll('rt, rp, .st-name')) tag.remove()
        return copy.textContent ?? ''
      })
    expect(actual.replace(/[\s\u200b\u2060]/gu, ''), label).toBe(
      toPlainText(line.text).replace(/\s/gu, ''),
    )
    if (line.art) {
      await expect(layer.locator('.st-page'), label).toHaveAttribute('data-art', line.art)
      await expect(layer.locator('.st-page-art'), label).toBeVisible()
    }
    // 森の笛と小道・橋の挿絵は回想。章末は、たき火に戻るたびにもやが晴れる。
    const memory =
      kind !== 'prologue' &&
      line.art !== undefined &&
      line.art !== 'campfire' &&
      line.art !== 'reviewFlower'
    await expect(layer.locator('[data-memory="true"]'), label).toHaveCount(memory ? 1 : 0)
    if (line.blind !== undefined)
      await expect(layer.locator('.st-veil-black'), label).toHaveCount(line.blind ? 1 : 0)
    if (line.together) await expect(st.locator('.st-name'), label).toHaveText('いそとキノコン')
    if (index === 1) await measureScene(page, name)
    // 序章は最後の窓まで絵と文を確かめ、タイトルを飛ばして地図へ。
    const skip = kind === 'prologue' && index === steps.length
    await st.locator(skip ? '.st-skip' : '.st-tap').click()
    if (line.pause?.art === 'memo') {
      await expect(layer.locator('.st-page')).toHaveAttribute('data-art', 'memo')
      await expect(layer.locator('.st-page-art')).toBeVisible()
      await expect(st.locator(SAY)).toHaveCount(0)
    }
  }
  await expect(st, `${name} の最後の窓で閉じる`).toHaveCount(0)
}

test('物語の通し：プロローグから森のぬしと手紙まで', async ({ page }) => {
  test.setTimeout(10 * 60_000)
  if (!FOREST) throw new Error('はじまりの森の台本がない')
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/?debug&seed=7')
  await createPlayer(page)

  // 誕生日の窓辺から翌朝の丘まで。笛と帽子の回想と違い、同じケーキの絵にももやは掛けない。
  const prologue = PROLOGUE.flatMap<ReadingStep>(({ art, lines }) =>
    art === 'card' ? lines : lines.map((line) => ({ art, ...line })),
  )
  expect(prologue[0]).toMatchObject({ art: 'reviewWaiting' })
  await readScene(page, 'prologue', '01-prologue', prologue)
  await page.waitForTimeout(GUARD_MS)
  await page.locator('.ma .st-tap').click()
  await expect(page.locator('.ma')).toHaveCount(0)
  await settle(page)
  await expectLayout(page, '地図')

  // 森の入り口の会話 → ステージ1：知恵比べの前と、仲間になった後
  await page.locator('[data-spot="forest"]').click()
  await transitionDone(page)
  await readScene(page, 'entry', '02-entry', FOREST.entry)
  await settle(page)
  await page.locator('.route-marker[aria-pressed="true"]').click()
  await settle(page)
  await page.locator('.msheet .cbtn-primary').click()
  expect(await playUntil(page, { until: '.st', maxSteps: MAX_STEPS })).toBe(true)
  await readScene(page, 'tutorial', '02-kinokon-before', STORY_TUTORIAL.before)
  await settle(page)
  expect(await playUntil(page, { until: '.st', maxSteps: MAX_STEPS })).toBe(true)
  await readScene(page, 'tutorial', '03-kinokon-after', STORY_TUTORIAL.after)

  // ステージクリア →［次の ステージへ］→ 笛の前の会話 → 笛の星 → 1体目に勝って道中の場面
  expect(await playUntil(page, { until: '.stc-btns', maxSteps: MAX_STEPS })).toBe(true)
  await page.waitForTimeout(1300)
  await page.locator('.stc-btns .cbtn-primary').click()
  await readScene(page, 'whistle', '04-whistle-before', STORY_BEFORE_WHISTLE)
  const gift = page.locator('.wh-gift')
  await expect(gift.locator('.ws')).toBeVisible()
  await settle(page)
  await page.screenshot({ path: `${SHOTS}/04-whistle-gift.png` })
  await gift.locator('.cbtn-primary').click()
  const ok = page.locator('.wh-card .cbtn-primary')
  await expect(ok).toBeVisible({ timeout: 20_000 })
  await page.waitForTimeout(2300)
  await atEachViewport(page, async (viewport, label) => {
    await expectInside(page, '.wh-card', `笛の結果（${label}）`)
    await page.screenshot({
      path: `${SHOTS}/05-whistle-result-${viewport.width}x${viewport.height}.png`,
    })
  })
  await ok.click()
  expect(await playUntil(page, { until: '.st', maxSteps: MAX_STEPS })).toBe(true)
  await readScene(page, 'road', '06-road', FOREST.road[1])
  await settle(page)

  // ステージ2のクリア
  await debugPress(page, /けいけんち/, 8)
  expect(await playUntil(page, { until: '.stc-btns', maxSteps: MAX_STEPS })).toBe(true)
  await page.waitForTimeout(2300)
  await atEachViewport(page, async (viewport, label) => {
    // いちばん縦に長い場面（はねの案内・王冠・笛の案内が重なる）。clear.spec と同じ決まり：主なボタンが見える（M21）
    await expectInside(page, '.stc-btns .cbtn-primary', `ステージクリア（${label}）`)
    await page.screenshot({
      path: `${SHOTS}/07-stage-clear-${viewport.width}x${viewport.height}.png`,
    })
  })
  await page.locator('.stc-to-list').click()
  await transitionDone(page)
  await settle(page)
  await page.screenshot({ path: `${SHOTS}/08-stage-list.png` })

  // ステージ3：最初の相手（ハナピョン）に勝った後に話す。それから、開発用パネルで ぬしの前へ
  await page.locator('.route-marker[aria-pressed="true"]').click()
  await settle(page)
  await page.locator('.msheet .cbtn-primary').click()
  expect(await playUntil(page, { until: '.st', maxSteps: MAX_STEPS })).toBe(true)
  await readScene(page, 'road', '09-road-hanapyon', FOREST.road[2])
  await settle(page)
  expect(await playUntil(page, { until: '.gbtn:enabled', maxSteps: 40 })).toBe(true)
  await debugPress(page, /ボスの まえへ/)
  expect(await playUntil(page, { until: '.st', maxSteps: MAX_STEPS })).toBe(true)

  // ぬしの前：「勝ったら渡す物がある」まで。手紙はまだ渡さない
  await expect(page.locator(scene('boss'))).toBeVisible()
  await waitForLine(page, 'boss')
  await measureScene(page, '10-boss')
  await page.locator('.st-skip').click()
  await expect(page.locator(scene('boss'))).toHaveCount(0)
  await expect(page.locator('.lt-desk')).toHaveCount(0)
  await settle(page)

  // わざと負けて もう一度：お父さんの伝言の1窓だけ
  await debugPress(page, 'なかまの HP を 1')
  const over = page.locator('.over-screen')
  for (let i = 0; i < MAX_WRONG && !(await over.isVisible()); i++) {
    await playUntil(page, { until: '.cmd-answers .cbtn:enabled, .over-screen', maxSteps: 40 })
    if (await over.isVisible()) break
    await clickWrongChoice(page, await correctAnswer(page, PROD_DB_NAME))
    await settle(page)
  }
  await expect(over).toBeVisible()
  await page.waitForTimeout(1300)
  await over.locator('.cbtn-primary').last().click()
  expect(await playUntil(page, { until: '.st', maxSteps: 20 })).toBe(true)
  await readScene(page, 'boss', '13-boss-again', [FOREST.bossShort])
  await expect(page.locator('.lt-desk')).toHaveCount(0)
  await settle(page)

  // 勝って、ぬしの部屋での会話 → クリアの画面 → 章の終わり → 地図の窓の1行
  await debugPress(page, 'てきの HP を 1')
  expect(await playUntil(page, { until: '.st', maxSteps: MAX_STEPS })).toBe(true)
  await expect(page.locator('.bc')).toHaveCount(0)
  await readScene(page, 'won', '14-after-boss', FOREST.after)
  await expect(page.locator('.bc')).toBeVisible()
  await passBossClear(page, async () => {})
  // 章の終わり：［とばす］でも手紙は必ず開く → 読んだ後の会話
  await expect(page.locator(scene('ending'))).toBeVisible()
  await waitForLine(page, 'ending')
  await measureScene(page, '11-ending')
  await page.locator('.st-skip').click()
  await expect(page.locator('.lt-desk')).toBeVisible()
  await page.waitForTimeout(700)
  await atEachViewport(page, async (viewport, label) => {
    await expectInside(page, '.lt-foot', `手紙（${label}）`)
    await expectInside(page, '.lt-paper', `手紙（${label}）`)
    await page.screenshot({ path: `${SHOTS}/11-letter-${viewport.width}x${viewport.height}.png` })
  })
  await page.locator('.lt-foot .cbtn').click()
  await expect(page.locator('.lt-desk')).toHaveCount(0)
  const letterAt = FOREST.ending.findIndex((p) => p.show === 'letter')
  expect(letterAt).toBeGreaterThan(0)
  const after = FOREST.ending.slice(letterAt + 1).flatMap<ReadingStep>(({ show, art, lines }) => {
    if (show === 'white' || show === 'black') return [show]
    return art === 'card' ? lines : lines.map((line) => ({ art, ...line }))
  })
  await readScene(page, 'ending', '14-ending', after)
  await settle(page)
  await expect(page.locator('.sheetm')).toContainText('つなげる')
  await page.locator('.sheetm .cbtn').last().click()
  await expect(page.locator('.tr-open')).toBeVisible({ timeout: 15_000 })
  await settle(page)
  await page.locator('.tr-open .cbtn').last().click()
  await settle(page)

  // ［手紙］：読んだ手紙は未読の印なし。見返せる
  const tab = page.locator('.mtab-letters')
  await expect(tab.locator('.st-tab-new')).toHaveCount(0)
  await atEachViewport(page, async (viewport, label) => {
    await expectLayout(page, `手紙のタブのある地図（${label}）`)
    await page.screenshot({ path: `${SHOTS}/15-map-tabs-${viewport.width}x${viewport.height}.png` })
  })
  await tab.click()
  await expect(page.locator('.lt-env')).toHaveCount(2)
  await settle(page)
  await page.locator('button.lt-env').first().click()
  await expect(page.locator('.lt-paper')).toBeVisible()
  expect(errors).toEqual([])
})

test('図書館の章の終わりで手紙に飛ばしても、ショカンの絵が届いてからふわっと現れる', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  // 通常の絵だけを止める。まばたきの絵が先に着いても、目だけが浮かんではいけない。
  let release: (() => void) | undefined
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(/\/shokan-[\w-]{8}\.webp$/, async (route) => {
    await held
    await route.continue()
  })
  const portrait = page.locator('.st-mon-boss .monster-art')
  const opacity = () =>
    portrait.evaluate((art) => {
      let value = 1
      for (let el: Element | null = art; el; el = el.parentElement) {
        value *= Number(getComputedStyle(el).opacity)
      }
      return value
    })
  try {
    await page.goto('/?story')
    await page.getByRole('button', { name: /図書館/ }).click()
    await page.getByRole('button', { name: /章の終わり/ }).click()
    await page.locator('.st-skip').click()
    await page.locator('.lt-desk').waitFor()
    await page.waitForTimeout(GUARD_MS)
    await page.locator('.lt-foot button').click()
    await portrait.waitFor({ state: 'attached' })
    // 先にフェードが進んでしまう旧実装なら、ここで不透明になる。
    await page.waitForTimeout(1200)
    expect(await opacity()).toBe(0)
  } finally {
    release?.()
  }
  await expect
    .poll(
      async () => {
        const current = await opacity()
        return current > 0.05 && current < 0.95
      },
      { intervals: [50] },
    )
    .toBe(true)
  await expect.poll(opacity).toBe(1)
})

test('図書館の道中でゾウショを足もとから拡大し、ペンドリは元の枠に収める', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?story')
  await page.getByRole('button', { name: /図書館/ }).click()
  for (const [stage, name] of [
    [9, 'ゾウショ'],
    [3, 'ペンドリ'],
  ] as const) {
    await page.getByRole('button', { name: new RegExp(`道中：ステージ ${stage}$`) }).click()
    const portrait = page.locator('.st-mon .monster-art')
    await expect(portrait).toHaveAttribute('aria-label', name)
    await atEachViewport(page, async (_, label) => {
      // 設定値だけでは、親の幅に合わせて縮んでしまうケースを検出できない。
      const box = await portrait.boundingBox()
      const frame = await portrait.locator('.monster-art-frame').boundingBox()
      if (!box || !frame) throw new Error(`${label}：${name}の立ち絵がない`)
      if (name === 'ゾウショ') expect(frame.width, label).toBeGreaterThan(box.width * 1.1)
      else expect(frame.width, label).toBeLessThanOrEqual(box.width + 1)
      expect(frame.y + frame.height, label).toBeCloseTo(box.y + box.height, 0)
    })
    await page.locator('.st-skip').click()
    await expect(page.locator('.st')).toHaveCount(0)
  }
})

test('物語の一覧でも、火山の再挑戦・再訪にゴウエンと闘技場が出る', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?story')
  await page.getByRole('button', { name: /火山/ }).click()
  for (const label of [/負けて もう一度/, /勝った後に また来た/]) {
    await page.getByRole('button', { name: label }).click()
    const boss = page.locator('.st[data-scene="boss"]')
    await expect(boss.locator('.st-page-art')).toHaveAttribute('src', /volcano-lair-/)
    await expect(boss.locator('.st-mon-boss .monster-art')).toHaveAttribute(
      'aria-label',
      'ゴウエン',
    )
    await page.waitForTimeout(GUARD_MS)
    await page.locator('.st-tap').click()
    await expect(boss).toHaveCount(0)
  }
})

test('空の神殿では初戦前に手紙を開き、森の手紙と並べる', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?story')
  await page.getByRole('button', { name: /空の神殿/ }).click()
  await page.getByRole('button', { name: /ぬしの前（はじめて）/ }).click()
  // 黒い背景を透過するとき、まばたきの下にある黒い瞳まで抜くと鐘や空が透ける。
  const bird = page.locator('.st-mon [data-sprite="amatsubasa"] .monster-art-pic img').first()
  const eyeOpaque = await bird.evaluate(async (image: HTMLImageElement) => {
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 48
    canvas.height = 40
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('アマツバサの目元を検査できない')
    ctx.drawImage(image, -501, -351)
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    return data.every((value, index) => index % 4 !== 3 || value === 255)
  })
  expect(eyeOpaque).toBe(true)
  await page.locator('.st-skip').click()
  await expect(page.locator('.lt-desk .lt-text[data-friend]')).toBeVisible()
  await expect(page.locator('.lt-paper .sr-only')).toContainText('いそへ')
  const behind = page.locator('.st-tap')
  await expect(behind).toBeDisabled()
  await behind.evaluate((button) => (button as HTMLButtonElement).focus())
  await expect(behind).not.toBeFocused()
  await expect(page.locator('.st-skip')).toHaveCount(0)
  await page.waitForTimeout(GUARD_MS)
  await behind.dispatchEvent('click')
  await expect(page.locator('.lt-desk')).toBeVisible()
  await page.waitForTimeout(GUARD_MS)
  await page.locator('.lt-foot button').press('Enter')
  await expect(behind).toBeEnabled()
  for (let i = 0; i < 2; i++) {
    await waitForLine(page, 'boss')
    await page.locator('.st-tap').click()
  }
  await expect(page.locator('.st-letters-one')).toHaveCount(2)
  await expect(page.locator('.st-letters-one:nth-child(2) .lt-text[data-friend]')).toBeVisible()
  await atEachViewport(page, async ({ width, height }, label) => {
    const [left, right] = await page
      .locator('.st-letters-one')
      .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().toJSON()))
    expect(left.right, label).toBeLessThan(right.left)
    expect(left.top, label).toBeCloseTo(right.top, 0)
    expect(left.left, label).toBeGreaterThanOrEqual(0)
    expect(right.right, label).toBeLessThanOrEqual(width)
    expect(Math.max(left.bottom, right.bottom), label).toBeLessThanOrEqual(height)
    await page.screenshot({ path: `${SHOTS}/13-letters-${width}x${height}.png` })
  })
})

test('闇の森の手紙は一行だけ。森の出口の杖に立ち絵を重ねない', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?story')
  await page.getByRole('button', { name: /闇の森/ }).click()
  await page.getByRole('button', { name: /章の終わり/ }).click()
  await page.locator('.st-skip').click()
  await expect(page.locator('.lt-desk .lt-text[data-friend]')).toBeVisible()
  await atEachViewport(page, async ({ width, height }, label) => {
    const baselines = await page
      .locator('.lt-ink .lt-word')
      .evaluateAll((words) => words.map((w) => w.getBoundingClientRect().bottom))
    expect(Math.max(...baselines) - Math.min(...baselines), label).toBeLessThan(12)
    await expectInside(page, '.lt-foot', label)
    await page.screenshot({ path: `${SHOTS}/15-letter-${width}x${height}.png` })
  })
  await page.locator('.lt-foot button').click()
  const pages = STORY_CHAPTERS.darkforest?.ending ?? []
  const after = pages.slice(pages.findIndex((p) => p.show === 'letter') + 1)
  for (const line of after.flatMap((p) => p.lines).slice(0, -1)) {
    await waitForLine(page, 'ending')
    await expect(page.locator('.st-say, .st-card-text').first(), line.text).toBeVisible()
    await page.locator('.st-tap').click()
  }
  await waitForLine(page, 'ending')
  await expect(page.locator('.st-mon, .st-face')).toHaveCount(0)
  await expect(page.locator('.st-text')).toContainText('もうちょっとだけ')
  await atEachViewport(page, async ({ width, height }, label) => {
    const art = page.locator('[data-art="cane"] .st-page-art')
    await expect(art).toHaveCSS('object-fit', 'contain')
    const image = await art.boundingBox()
    const box = await page.locator('.st-say').boundingBox()
    if (!image || !box) throw new Error('森の出口の絵か窓がない')
    expect(image.y + image.height, label).toBeLessThanOrEqual(box.y)
    await page.screenshot({ path: `${SHOTS}/15-cane-${width}x${height}.png` })
  })
})

test('開発版アプリの起動URLから章と面を選べる', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  const response = await page.request.get('/manifest.webmanifest')
  const manifest = await response.json()
  expect(manifest.start_url).toBe('/?debug')
  await page.goto(manifest.start_url)
  const panel = page.locator('[data-debug-panel]')
  await panel.getByRole('button', { name: 'debug ▲' }).click()
  const select = panel.getByRole('combobox', { name: '試す章' })
  await expect(select.locator('option')).toHaveCount(16)
  await expect(panel).toContainText('第1〜16章・全124面')
  await select.selectOption('castle')
  await panel.getByRole('button', { name: '火山の戦闘テストに切り替える' }).click()
  await expect(panel.getByRole('button', { name: 'Lv50 で開始' })).toBeVisible()
  await panel.getByRole('button', { name: '章と面を選ぶ' }).click()
  await expect(select).toHaveValue('castle')
  await panel.getByRole('button', { name: /^1\s/ }).click()
  await expect(page.locator('.cq[data-line="1"]')).toBeVisible()
})

test('工房のハギグマは横幅で縮まず、小さい画面では進行表示と仲間の間に収まる', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?debug&route=toyland&seed=7')
  await page.getByRole('button', { name: /^9\s/ }).click()
  await expect(page.locator('.route-marker').last()).toBeVisible()
  await settle(page)
  await page.locator('.route-marker').last().click()
  await settle(page)
  await page
    .getByRole('button', { name: /スタート/ })
    .last()
    .click()
  await expect(page.locator('.gbtn:enabled').first()).toBeVisible({ timeout: 30000 })
  const enemy = page.locator('.mon-stage .monster-art[aria-label="ハギグマ"]')
  await expect(enemy).toBeVisible()
  await atEachViewport(
    page,
    async ({ height }, label) => {
      const image = await enemy.locator('.monster-art-frame').boundingBox()
      const box = await enemy.boundingBox()
      const prog = await page.locator('.scene .prog').boundingBox()
      const hud = await page.locator('.hud').boundingBox()
      if (!image || !box || !prog || !hud) throw new Error(`${label}：戦闘の絵がない`)
      if (height >= 760) expect(image.height / box.height, label).toBeCloseTo(1.5, 2)
      expect(image.y, label).toBeGreaterThan(prog.y + prog.height)
      expect(image.y + image.height, label).toBeLessThan(hud.y)
    },
    [
      { width: 394, height: 763 },
      { width: 320, height: 568 },
      { width: 375, height: 550 },
      { width: 390, height: 844 },
    ],
  )
})

test('アマツバサは戦闘中に光輪から足元まで札や仲間の帯に隠れない', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?debug&route=skytemple&seed=31')
  await page.getByRole('button', { name: /^8\s/ }).click()
  const stage = page.locator('[data-stage="7"]')
  await expect(stage).toBeVisible()
  await settle(page)
  await stage.click()
  await settle(page)
  await page.locator('.msheet .cbtn-primary').click()
  await expect(page.locator('.gbtn:enabled').first()).toBeVisible({ timeout: 30000 })
  await debugPress(page, /ボスの まえへ/)
  expect(await playUntil(page, { until: '.st', maxSteps: MAX_STEPS })).toBe(true)
  // 会話が見えた直後は誤タップ防止中。最初の行を読み終えてから手紙まで飛ばす。
  await waitForLine(page, 'boss')
  await page.locator('.st-skip').click()
  await page.locator('.lt-desk').waitFor()
  await page.waitForTimeout(GUARD_MS)
  await page.locator('.lt-foot button').press('Enter')
  await expect(page.locator('.lt-desk')).toHaveCount(0)
  await waitForLine(page, 'boss')
  await page.locator('.st-skip').click()
  await expect(page.locator('.st')).toHaveCount(0)
  const enemy = page
    .locator('.mon-stage-boss [data-sprite="amatsubasa"] .monster-art-frame')
    .first()
  await expect(enemy).toBeVisible()
  await settle(page)
  await atEachViewport(
    page,
    async (_, label) => {
      const image = await enemy.boundingBox()
      const plate = await page.locator('.scene .plate').boundingBox()
      const prog = await page.locator('.scene .prog').boundingBox()
      const hud = await page.locator('.hud').boundingBox()
      if (!image || !plate || !prog || !hud) throw new Error(`${label}：ぬしの戦闘画面がない`)
      // 光輪の先は回転後も枠内にある。透明な四隅を含む回転後の外接矩形ではなく、描画枠を測る。
      expect(image.y, label).toBeGreaterThan(plate.y + plate.height + 3)
      expect(image.x + image.width * 0.52, label).toBeLessThan(prog.x)
      expect(image.y + image.height, label).toBeLessThan(hud.y)
      const room = hud.y - plate.y - plate.height
      expect(image.height, label).toBeGreaterThan(Math.min(room - 18, hud.width * 0.88))
    },
    [
      { width: 394, height: 763 },
      { width: 320, height: 568 },
      { width: 375, height: 550 },
      { width: 390, height: 844 },
      { width: 430, height: 932 },
    ],
  )

  await debugPress(page, 'なかまの HP を 1')
  await page.locator('.gbtn:enabled').first().click()
  await expect(page.locator('.scene-tip .qtip-danger')).toBeVisible()
  await atEachViewport(
    page,
    async (_, label) => {
      const image = await enemy.boundingBox()
      const tip = await page.locator('.scene-tip .qtip').boundingBox()
      const hud = await page.locator('.hud').boundingBox()
      if (!image || !tip || !hud) throw new Error(`${label}：危険時の案内がない`)
      expect(image.height, label).toBeGreaterThan(80)
      expect(image.y + image.height < tip.y || image.x + image.width * 1.015 < tip.x, label).toBe(
        true,
      )
      expect(tip.y + tip.height, label).toBeLessThan(hud.y)
    },
    [
      { width: 394, height: 763 },
      { width: 320, height: 568 },
      { width: 375, height: 550 },
    ],
  )
})

test('魔王の城の石橋は画面幅まで広がり、ラッパガエルが話すときに手前に来る', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 394, height: 763 })
  await page.goto('/?story')
  await page
    .getByRole('button', { name: /魔王の城/ })
    .first()
    .click()
  await page
    .getByRole('button', { name: /ステージ 2/ })
    .first()
    .click()
  const bridge = page.locator('.cq-frame[data-art="b2"] .cq-picture img')
  const frog = page.locator('.cq-guide [data-sprite="rappagaeru"] .monster-art-pic img').first()
  await expect(bridge).toHaveCSS('object-fit', 'cover')
  await expect(frog).toBeVisible()
  const far = await frog.boundingBox()
  await settle(page)
  await page.locator('.cq-next').click()
  await expect(page.locator('.cq-copy strong')).toHaveText('ラッパガエル')
  for (const [width, height] of [
    [394, 763],
    [320, 568],
    [768, 1024],
    [844, 390],
  ] as const) {
    await page.setViewportSize({ width, height })
    const picture = await bridge.boundingBox()
    const actor = await frog.boundingBox()
    const text = await page.locator('.cq-copy').boundingBox()
    if (!picture || !actor || !text || !far) throw new Error('橋、話し相手、会話窓が揃っていない')
    if (width < 500) expect(picture.width).toBeCloseTo(width, 0)
    expect(actor.width).toBeGreaterThan(far.width)
    expect(actor.x).toBeGreaterThanOrEqual(picture.x)
    expect(actor.x + actor.width).toBeLessThanOrEqual(picture.x + picture.width)
    expect(actor.y + actor.height).toBeLessThan(text.y)
  }
})

test('石橋でラッパが鳴る間も足場が動かず、とばすの見た目より広く押せる', async ({ page }) => {
  await checkTrumpet(page, 390, 795)
})

test('横画面の石橋でもラッパの前後で足場と橋の大きさが動かない', async ({ page }) => {
  await checkTrumpet(page, 844, 390)
})

async function checkTrumpet(page: Page, width: number, height: number) {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width, height })
  await page.goto('/?story')
  await page
    .getByRole('button', { name: /魔王の城/ })
    .first()
    .click()
  await page
    .getByRole('button', { name: /ステージ 2/ })
    .first()
    .click()
  const scene = page.locator('.cq')
  const next = scene.locator('.cq-next')
  await expect(scene).toBeVisible({ timeout: 60000 })
  await expect(page.locator('.cq.st-arrive')).toHaveCount(0)
  for (let line = 9; line < 18; line++) {
    await expect(scene).toHaveAttribute('data-line', String(line))
    await page.waitForTimeout(GUARD_MS)
    await next.click()
  }
  await expect(scene).toHaveAttribute('data-line', '18')
  await settle(page)
  // 息を吸う前後で絵の呼吸は再開する。伸縮の影響を受けない外枠と橋の実寸を比べる。
  const measure = () =>
    scene.evaluate((root) =>
      [
        '.cq-guide [data-sprite="rappagaeru"] .monster-art-frame',
        '.cq-frame[data-art="b2"] .cq-picture img',
      ].map((selector) => {
        const el = root.querySelector(selector)
        if (!el) throw new Error(`${selector} がありません`)
        const { x, y, width, height } = el.getBoundingClientRect()
        return { x, y, width, height }
      }),
    )
  const before = await measure()
  await next.click()
  await expect(scene).toHaveAttribute('data-line', '19')
  await expect(scene).toHaveAttribute('data-kind', 'pause')
  await expect(scene.locator('.cq-copy')).toBeHidden()
  expect(await measure()).toEqual(before)
  await expect(scene).toHaveAttribute('data-kind', 'line')
  await expect(scene).toHaveAttribute('data-line', '19')
  await expect(scene.locator('.st-say-iso')).toBeVisible()
  expect(await measure()).toEqual(before)

  const skip = scene.getByRole('button', { name: 'とばす' })
  const size = await skip.evaluate((el) => {
    const { width, height } = el.getBoundingClientRect()
    const bg = getComputedStyle(el, '::before')
    return {
      width,
      height,
      painted: Number.parseFloat(bg.height),
      offset: Number.parseFloat(bg.top),
      color: bg.backgroundColor,
    }
  })
  expect(size.height).toBeGreaterThanOrEqual(MIN_TAP)
  expect(size.width).toBeGreaterThanOrEqual(MIN_TAP)
  expect(size.painted).toBeGreaterThan(0)
  expect(size.painted).toBeLessThan(size.height)
  expect(size.color).not.toBe('rgba(0, 0, 0, 0)')
  expect(size.offset * 2 + size.painted).toBeCloseTo(size.height, 0)
  await expect(skip).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  // 横長の背景より上の透明部分に当たっても会話が終わる。
  await settle(page)
  await skip.click({ position: { x: size.width / 2, y: size.offset / 2 } })
  await expect(scene).toHaveCount(0)
}

test('城門では風景、番人、地の文、第一声の順に現れ、途中のタップで地の文を飛ばさない', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/?story')
  // 重い端末でもタップを登場中に当て、自然に表示が終わるのと区別する。
  await page.addStyleTag({ content: '.cq.st-arrive .cq-copy { animation-play-state: paused }' })
  await page
    .getByRole('button', { name: /魔王の城/ })
    .first()
    .click()
  await page
    .getByRole('button', { name: /ステージ 3/ })
    .first()
    .click()
  const first = page.locator('.cq[data-line="21"]')
  await expect(first).toBeVisible()
  const timing = await first.evaluate((root) =>
    ['.cq-frame', '.cq-guide-art', '.cq-copy'].map((selector) =>
      Number.parseFloat(getComputedStyle(root.querySelector(selector) as Element).animationDelay),
    ),
  )
  expect(timing[1]).toBeGreaterThan(timing[0] ?? 0)
  expect(timing[2]).toBeGreaterThan(timing[1] ?? 0)
  await settle(page)
  await page.locator('.cq-next').click()
  await expect(first.locator('.cq-copy .st-plain')).toBeVisible()
  await expect(first.locator('.cq-copy strong')).toHaveCount(0)
  await settle(page)
  await page.locator('.cq-next').click()
  await expect(first.locator('.cq-copy .win .st-name')).toHaveText('ヒヒバン')
  await settle(page)
  await page.locator('.cq-next').click()
  await expect(page.locator('.cq[data-line="22"] .st-say-iso .st-name')).toHaveText('いそ')
})

test('海の底の神殿でエイモンの一回転が終わっても登場し直さない', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/?story')
  await page
    .getByRole('button', { name: /海の底の神殿/ })
    .first()
    .click()
  await page.getByRole('button', { name: /道中：ステージ 4$/ }).click()
  const actor = page.locator('.st-mon-art')
  await expect(actor).toHaveAttribute('data-sprite', 'eimon')
  const advance = async () => {
    await settle(page)
    await page.locator('.st-tap').click()
  }
  for (let i = 0; i < 8 && !(await page.locator('.st-act-loop').count()); i++) await advance()
  await expect(actor).toHaveCSS('animation-name', 'st-loop')
  await page.waitForTimeout(1100)
  await advance()
  if (await page.locator('.st-act-loop').count()) await advance()
  await expect(page.locator('.st-act-loop')).toHaveCount(0)
  await expect(actor).toHaveCSS('animation-name', 'none')
  await expect(page.locator('.st-entrance')).toHaveCSS('opacity', '1')
})

// 城の台詞は折り返し用の不可視文字が入る。見える文字と順番はそのまま照合する。
async function expectCastleText(line: Locator, word: string, timeout = 5000) {
  await expect
    .poll(async () => (await line.textContent({ timeout }))?.replace(/[\u200b\u2060]/gu, ''), {
      timeout,
    })
    .toContain(word)
}

test('初対面でいそのつぶやきのあとに手が開き、間を詰めても文は飛ばない', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/?story&castle=86')
  await page.addStyleTag({
    content: '.cq[data-hold="true"] .cq-copy { animation-play-state: paused !important }',
  })
  const next = page.locator('.cq-next')
  const text = page.locator('.cq-copy .st-text')
  const frame = page.locator('.cq-frame')
  await frame.waitFor({ timeout: 60000 })
  await expect(frame).toHaveAttribute('data-art', 'k0')
  await expect(text).toBeHidden()
  const tap = async () => {
    await page.waitForTimeout(400)
    await next.click()
  }
  await tap()
  await expect(text).toBeVisible()
  await expectCastleText(text, 'っていた……')
  await tap()
  await expect(frame).toHaveAttribute('data-art', 'k0')
  await tap()
  await expectCastleText(text, '腕')
  await tap()
  await expect(frame).toHaveAttribute('data-art', 'k1')
  await expect(text).toBeHidden()
  // 間を詰めた指がもう一度当たっても、表示したばかりの文を送らない。
  await page.waitForTimeout(400)
  await next.evaluate(async (button) => {
    if (!(button instanceof HTMLButtonElement)) throw new Error('つぎへのボタンが見つかりません')
    button.click()
    await new Promise((resolve) => window.setTimeout(resolve, 60))
    button.click()
  })
  await expectCastleText(text, '開')
  await expect(text).toBeVisible()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await tap()
  await expect(text).toBeVisible()
  await expectCastleText(text, '今')
})

test('城の入口では無言の絵だけが自動で進み、朝もやの向こうに地図が開く', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 394, height: 763 })
  await page.goto('/?debug&route=castle')
  await page.getByRole('button', { name: /^1\s/ }).first().click()
  const line = page.locator('.cq-copy .st-text')
  await expectCastleText(line, '桃色', 60000)
  await page.waitForTimeout(1700)
  await expectCastleText(line, '桃色')
  for (const word of ['灯', 'ちゃんと', 'よし']) {
    await page.waitForTimeout(450)
    await page.locator('.cq-next').click()
    await expectCastleText(line, word)
  }
  await page.waitForTimeout(450)
  await page.locator('.cq-next').click()
  await expect(page.locator('.cq-dawn')).toBeAttached()
  await expect(page.locator('.cq-next')).toHaveCount(0)
  await expect(page.locator('.cq')).toHaveCount(0, { timeout: 6500 })
  await expect(page.locator('.stage-route-art')).toBeVisible()
})

test('魔王の登場はログを閉じたら自動で進み、最初の文で止まる', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?story&castle=79')
  const frame = page.locator('.cq-frame')
  await expect(frame).toHaveAttribute('data-art', 'b9', { timeout: 60000 })
  await page.locator('.st-log-button').click()
  await page.waitForTimeout(800)
  await expect(frame).toHaveAttribute('data-art', 'b9')
  await page.locator('.st-log .qmodal-x').click()
  await expect(frame).toHaveAttribute('data-art', 'k0')
  await expectCastleText(page.locator('.cq-copy .st-text'), 'あご')
})
