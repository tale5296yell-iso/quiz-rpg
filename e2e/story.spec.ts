// 物語の通し（M22 の D10）。物語を入れた版（pnpm build:story の dist-story。開発用パネル入り）を 4174 番で配って当てる。
// プロローグ → 地図への演出 → 森の入り口 → キノコンの知恵比べ → ステージ1 → 笛の前の会話と笛の星 → 道中の場面 →
// ぬしの前（とばす → 手紙）→ 負けて もう一度（1窓）→ 勝って ぬしの後の窓 → 章の終わり → 地図の1行 → ［手紙］で見返す、を通す。
// 窓の数は文を直すたびに変わるので、文のデータ（src/text/story.ts）から数えて比べる。3つの画面の大きさで はみ出しがないことを測る。
// ほかの e2e は物語なしの版に当てるので、ここだけが物語を見る。
//
// GitHub Actions で回す：gh workflow run e2e.yml --ref <ブランチ名> -f spec="story"

import { expect, type Page, test } from '@playwright/test'
import { STORY_BEFORE_WHISTLE, STORY_CHAPTERS, STORY_TUTORIAL } from '../src/text/story.ts'
import {
  atEachViewport,
  clickWrongChoice,
  correctAnswer,
  createPlayer,
  debugPress,
  expectInside,
  expectLayout,
  PROD_DB_NAME,
  passBossClear,
  playUntil,
  settle,
  transitionDone,
} from './helpers.ts'

const SHOTS = 'test-results/story'
/** 出た直後の入力止め（0.4秒）を越えて待つ時間 */
const GUARD_MS = 550
/** いちばん長い文の文字送りが終わるまで。出終わってから押せば、1窓につき1回で次へ進む */
const TYPED_MS = 3600
/** 前の窓が閉じて、次の絵と窓が見えるまで（story/turn.ts） */
const TURN_WAIT_MS = 1300
const MAX_WINDOWS = 24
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

/**
 * 窓の文字送りが終わるまで待つ（最後の1字の出る動きが終わったら）。1文ごとに改行するので、3行の窓は
 * TYPED_MS より長くかかることがある。暗い画面に浮かぶ文も、浮かび終わるまで待つ（章の終わりの「次の朝の出発」は、
 * 絵だけの間と暗がりへ替わる間の後に出るので、前の窓から TYPED_MS では まだ浮かんでいる途中のことがある）。
 * 途中で押すと「残りを全部出す」になり、1窓に2回押すことになる
 */
async function typed(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const last = [...document.querySelectorAll('.st-text .type-ch')].at(-1)
    return last === undefined || last.getAnimations().every((a) => a.playState === 'finished')
  })
}

/** 場面の会話を、1窓ずつ出終わるのを待って最後まで送る。窓の数を返す（終わりの、道のわきへ下がる間も待つ） */
async function readScene(page: Page, kind: string, name: string): Promise<number> {
  const st = page.locator(scene(kind))
  await expect(st, `${name} の場面`).toBeVisible({ timeout: 20_000 })
  for (let i = 0; i < MAX_WINDOWS; i++) {
    await page.waitForTimeout(TYPED_MS)
    // 章の終わりは、最後の窓の後に絵だけの間があり、時間で閉じる
    if (i > 0 && (await page.locator(SAY).count()) === 0) {
      await expect(st).toHaveCount(0)
      return i
    }
    if (i === 0) await measureScene(page, name)
    await typed(page)
    await page.locator('.st-tap').click()
    await page.waitForTimeout(80)
    if ((await page.locator('.st-part, .st-fade-out').count()) > 0) await expect(st).toHaveCount(0)
    if ((await st.count()) === 0) return i + 1
  }
  throw new Error(`${name} の会話が終わらない`)
}

test('物語の通し：プロローグから森のぬしと手紙まで', async ({ page }) => {
  test.setTimeout(10 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/?debug&seed=7')
  await createPlayer(page)

  // プロローグ：暗い画面の1窓を進めてから［とばす］ → 地図への演出は、押せば終わる
  const prologue = page.locator(scene('prologue'))
  await expect(prologue).toBeVisible()
  await page.waitForTimeout(TURN_WAIT_MS)
  await page.locator('.st-tap').click()
  await page.waitForTimeout(TURN_WAIT_MS)
  await measureScene(page, '01-prologue')
  await page.locator('.st-tap').click()
  await page.waitForTimeout(GUARD_MS)
  await page.locator('.st-skip').click()
  await expect(prologue).toHaveCount(0)
  await page.waitForTimeout(GUARD_MS)
  await page.locator('.ma .st-tap').click()
  await expect(page.locator('.ma')).toHaveCount(0)
  await settle(page)
  await expectLayout(page, '地図')

  // 森の入り口の会話 → ステージ1：知恵比べの前と、仲間になった後
  await page.locator('[data-spot="forest"]').click()
  await transitionDone(page)
  expect(await readScene(page, 'entry', '02-entry')).toBe(FOREST?.entry.length)
  await settle(page)
  await page.locator('.stage-card-selected').click()
  await settle(page)
  await page.locator('.msheet .cbtn-primary').click()
  expect(await playUntil(page, { until: '.st', maxSteps: MAX_STEPS })).toBe(true)
  expect(await readScene(page, 'tutorial', '02-kinokon-before')).toBe(STORY_TUTORIAL.before.length)
  await settle(page)
  expect(await playUntil(page, { until: '.st', maxSteps: MAX_STEPS })).toBe(true)
  expect(await readScene(page, 'tutorial', '03-kinokon-after')).toBe(STORY_TUTORIAL.after.length)

  // ステージクリア →［次の ステージへ］→ 笛の前の会話 → 笛の星 → 1体目に勝って道中の場面
  expect(await playUntil(page, { until: '.stc-btns', maxSteps: MAX_STEPS })).toBe(true)
  await page.waitForTimeout(1300)
  await page.locator('.stc-btns .cbtn-primary').click()
  expect(await readScene(page, 'whistle', '04-whistle-before')).toBe(STORY_BEFORE_WHISTLE.length)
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
  expect(await readScene(page, 'road', '06-road')).toBe(FOREST?.road[1]?.length)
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
  await page.locator('.stage-card-selected').click()
  await settle(page)
  await page.locator('.msheet .cbtn-primary').click()
  expect(await playUntil(page, { until: '.st', maxSteps: MAX_STEPS })).toBe(true)
  expect(await readScene(page, 'road', '09-road-hanapyon')).toBe(FOREST?.road[2]?.length)
  await settle(page)
  expect(await playUntil(page, { until: '.gbtn:enabled', maxSteps: 40 })).toBe(true)
  await debugPress(page, /ボスの まえへ/)
  expect(await playUntil(page, { until: '.st', maxSteps: MAX_STEPS })).toBe(true)

  // ぬしの前：「勝ったら渡す物がある」まで。手紙はまだ渡さない
  await expect(page.locator(scene('boss'))).toBeVisible()
  await page.waitForTimeout(GUARD_MS)
  await page.locator('.st-tap').click()
  await page.waitForTimeout(TURN_WAIT_MS)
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
  expect(await readScene(page, 'boss', '13-boss-again')).toBe(1)
  await expect(page.locator('.lt-desk')).toHaveCount(0)
  await settle(page)

  // 勝って、ぬしの部屋での会話 → クリアの画面 → 章の終わり → 地図の窓の1行
  await debugPress(page, 'てきの HP を 1')
  expect(await playUntil(page, { until: '.st', maxSteps: MAX_STEPS })).toBe(true)
  await expect(page.locator('.bc')).toHaveCount(0)
  expect(await readScene(page, 'won', '14-after-boss')).toBe(FOREST?.after.length)
  await expect(page.locator('.bc')).toBeVisible()
  await passBossClear(page, async () => {})
  // 章の終わり：［とばす］でも手紙は必ず開く → 読んだ後の会話
  await expect(page.locator(scene('ending'))).toBeVisible()
  await page.waitForTimeout(TURN_WAIT_MS)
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
  const letterAt = FOREST?.ending.findIndex((p) => p.show === 'letter') ?? -1
  const after = FOREST?.ending.slice(letterAt + 1) ?? []
  // 途中の「絵が色に消える間」（文のない場面）は、押して進めるので1つと数える。最後の間は時間で閉じる
  // （章の終わりの後に、次の朝の出発の暗い画面がある。M24 の いその提案 2026-12-16）
  const veils = after.filter((p, i) => p.lines.length === 0 && i < after.length - 1).length
  expect(await readScene(page, 'ending', '14-ending')).toBe(
    after.flatMap((p) => p.lines).length + veils,
  )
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
    [7, 'ゾウショ'],
    [2, 'ペンドリ'],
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
