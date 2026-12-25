// M29。開発用パネルは準備と戦闘の早送りにだけ使う。初クリアの通知と再開は実際の画面を通す。
import { expect, type Locator, type Page, test } from '@playwright/test'
import {
  addCompanions,
  atEachViewport,
  closeSheets,
  createPlayer,
  debugPress,
  expectInside,
  expectLayout,
  idle,
  PARTY_FACE,
  PROD_DB_NAME,
  passBossClear,
  playUntil,
  settle,
} from './helpers.ts'

const phones = [
  { width: 375, height: 550 },
  { width: 320, height: 568 },
  { width: 390, height: 844 },
] as const
const volcano = '[data-spot="volcano"]'
const temple = '[data-spot="seatemple"]'
const shots = 'test-results/volcano'
const opened = '.sheetm-wrap .sheetm'

test.use({ viewport: phones[0] })

// 1回目で窓が消えた後も、同じ場所を指で押す。ボタンを探し直すと背面への連打にならない。
async function doubleTap(page: Page, button: Locator) {
  await button.tap({ trial: true })
  const box = await button.boundingBox()
  if (!box) throw new Error('連打するボタンが見つからない')
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.touchscreen.tap(x, y)
  await page.waitForTimeout(110)
  await page.touchscreen.tap(x, y)
}

test.describe('スキルの窓を閉じた直後の連打', () => {
  test.use({ hasTouch: true })

  test('下のジャンルや答えに当たらず、少し待てば知らせの途中でも選べる', async ({ page }) => {
    await page.routeWebSocket(/^ws:\/\/(?:localhost|127\.0\.0\.1):\d+\//, () => {})
    await page.goto('/?debug&volcano&seed=1')
    await page.getByRole('button', { name: 'Lv50 で開始' }).tap()
    const genre = page.locator('.gbtn').first()
    const face = page.locator(PARTY_FACE).first()
    const skills = page.locator('.pband-skill')
    const use = page.locator('.spell-use')
    await expect(genre).toBeEnabled()
    await settle(page)

    // 仲間の窓は、戻るだけなら戦闘の進行番号も変わらない。
    await face.tap()
    await doubleTap(page, page.locator('.msheet .cbtn-quiet'))
    await expect(page.locator('.msheet')).toHaveCount(0)
    await expect(genre).toBeVisible()
    await face.tap()
    await doubleTap(page, page.locator('.msheet .sheet-actions .cbtn').last())
    await expect(page.locator('.hud-quick .gbtn').first()).toBeVisible()
    await idle(page)
    await settle(page)

    await skills.tap()
    await settle(page)
    await doubleTap(page, page.locator('.sheet-close'))
    await expect(page.locator('.spell-sheet')).toHaveCount(0)
    await expect(genre).toBeVisible()
    await settle(page)
    await skills.tap()
    await settle(page)
    await page.locator('[data-group="genre"]').tap()
    await page.locator('[data-spell="miyaburu"]').tap()
    await doubleTap(page, use)
    // 連打からさらに350ms（合計460ms）なら、まだ演出中でも早送りできる。
    await page.waitForTimeout(350)
    await page.locator('.hud-quick .gbtn').first().tap()

    const answers = page.locator('.cmd-answers')
    await expect(answers).toHaveAttribute('data-armed', 'true')
    await skills.tap()
    await settle(page)
    await page.locator('[data-group="guard"]').tap()
    await page.locator('[data-spell="mitooshi"]').tap()
    await doubleTap(page, use)
    await page.waitForTimeout(350)
    await page.locator('.hud-quick .cmd-answers .cbtn').first().tap()
    await expect(answers).toHaveCount(0)
    await expect(page.locator('.cbtn-mark').first()).toBeVisible()
  })
})

async function prepare(page: Page, clears: number) {
  // 共有の開発サーバーで別ファイルを編集しても、検査中の画面を自動で開き直さない。
  await page.routeWebSocket(/^ws:\/\/(?:localhost|127\.0\.0\.1):\d+\//, () => {})
  await page.goto('/?seed=1&debug')
  await createPlayer(page)
  await expect(page.locator(volcano)).toContainText('？？？')
  await debugPress(page, 'つぎの エリアを クリアずみに', clears)
  await addCompanions(page, 3)
}

async function reopen(page: Page) {
  await page.reload()
  await expect(page.locator('main .cbtn-primary')).toBeEnabled({ timeout: 15_000 })
  await settle(page)
  await page.locator('main .cbtn-primary').click()
  await expect(page.locator('.sel-row').first()).toBeVisible()
  await settle(page)
  await page.locator('.sel-row').first().click()
  await expect(page.locator('.map-screen')).toBeVisible()
  await settle(page)
}

async function stages(page: Page, area = 'volcano') {
  const spot = page.locator(`[data-spot="${area}"]`)
  await spot.scrollIntoViewIfNeeded()
  await spot.click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await settle(page)
  await expect(page.locator('.route-marker[data-stage]')).toHaveCount(9)
}

async function enterFirst(page: Page, resume = false) {
  await stages(page)
  await page.locator('[data-stage="0"]').click()
  const start = page.locator('.msheet .cbtn-primary')
  await expect(start).toContainText(resume ? 'きから' : 'スタート')
  await start.click()
  expect(await playUntil(page, { until: '.gbtn:enabled', maxSteps: 100 })).toBe(true)
  await settle(page)
}

// 最終ステージの直前まで早送りし、実際のすみか・ぬしと、勝利後の地図を確認する。
async function clearBoss(page: Page, area: 'library' | 'volcano', name: string) {
  await stages(page, area)
  await debugPress(page, 'ボスの まえへ')
  const boss = page.locator('.route-marker.route-boss')
  await expect(boss.locator('.route-medal')).toHaveCSS(
    'background-image',
    new RegExp(`emblem-${area}[-.]`),
  )
  await boss.click()
  await expect(page.locator('.journal .msheet-banner-boss')).toHaveCSS('filter', /brightness\(0\)/)
  await page.locator('.msheet .cbtn-primary').click()
  expect(await playUntil(page, { until: '.gbtn:enabled', maxSteps: 100 })).toBe(true)
  await debugPress(page, 'ボスの まえへ')
  await expect(page.locator('.field-screen')).toBeVisible()
  expect(await playUntil(page, { until: '.q-boss .gbtn:enabled', maxSteps: 100 })).toBe(true)
  await settle(page)
  await expect(page.locator('.plate-name')).toContainText(name)
  await expect(page.locator('.scene .monster-art-pic img').first()).toBeVisible()
  await expect(page.locator('.scene-bg')).toHaveAttribute('src', new RegExp(`${area}-lair[-.]`))
  await page.screenshot({ path: `${shots}/${area}-boss.png` })
  // Lv1の仲間は強い攻撃で気絶する。ぬしのHPだけ1にして、問題への回答で勝つ。
  await debugPress(page, 'てきの HP を 1')
  expect(await playUntil(page, { until: '.bc', maxSteps: 100 })).toBe(true)
  await passBossClear(page, (i) => page.screenshot({ path: `${shots}/${area}-clear-${i}.png` }))
  await settle(page)
  await expect(page.locator(opened)).toBeVisible()
}

test('図書館の初クリアで火山が開き、火山クリアで神殿が開く', async ({ page }) => {
  test.setTimeout(4 * 60_000)
  await prepare(page, 8)
  await closeSheets(page)
  await clearBoss(page, 'library', 'ショカン')
  await expect(page.locator(opened)).toContainText('火山')
  await expect(page.locator(volcano)).toContainText('？？？')
  await page.locator(`${opened} .cbtn`).last().click()
  await expect(page.locator(volcano)).toContainText('火山')
  await expect(page.locator(temple)).toHaveClass(/spot-locked/)
  // 雲が晴れてから修行の案内が出る場合もある。開通の通知が再表示されないことを保存から確認する。
  await settle(page)
  await reopen(page)
  await expect(page.locator(opened).filter({ hasText: '行けるように' })).toHaveCount(0)
  await closeSheets(page)
  await clearBoss(page, 'volcano', 'ゴウエン')
  await expect(page.locator(opened)).toContainText('神殿')
  await expect(page.locator(temple)).toContainText('？？？')
  await page.locator(`${opened} .cbtn`).last().click()
  await expect(page.locator(volcano)).toHaveClass(/spot-flag/)
  const next = page.locator(temple)
  await expect(next).not.toHaveClass(/spot-soon|spot-locked/)
  await expect(next).toContainText('神殿')
  await settle(page)
  await stages(page, 'seatemple')
  await expect(page.locator('.stage-screen h1')).toContainText('神殿')
  await expect(page.locator('[data-stage="0"]')).toBeEnabled()
  await page.screenshot({ path: `${shots}/temple.png` })
  await page.locator('.stage-btns .cbtn').first().click()
  await expect(page.locator('.map-screen')).toBeVisible()
  await settle(page)
  await stages(page)
  const boss = page.locator('.route-marker.route-boss')
  await expect(boss.locator('.route-medal')).toHaveCSS('background-image', /emblem-volcano[-.]/)
  await boss.click()
  await expect(page.locator('.journal .msheet-banner-boss')).toHaveCSS('filter', 'none')
  await expect(page.locator('.msheet .cbtn-primary')).toBeEnabled()
})

test('図書館までクリア済みの保存では開通を1回だけ知らせ、火山の初戦を続きから遊べる', async ({
  page,
}) => {
  await prepare(page, 9)
  await reopen(page)
  const notice = page.locator(opened).filter({ hasText: '行けるように' })
  await expect(notice).toContainText('火山')
  await closeSheets(page)
  await reopen(page)
  await expect(notice).toHaveCount(0)
  await atEachViewport(
    page,
    async (_, label) => {
      const spot = page.locator(volcano)
      await spot.scrollIntoViewIfNeeded()
      await page.screenshot({ path: `${shots}/map-${label}.png` })
      await stages(page)
      await expect(page.locator('.stage-head.at-volcano')).toHaveCSS(
        'border-image-source',
        /sheet-volcano[-.]/,
      )
      await page.locator('.stage-btns .cbtn').first().click()
      await expect(page.locator('.map-screen')).toBeVisible()
      await settle(page)
    },
    phones,
  )
  await enterFirst(page)
  const enemy = await page.locator('.plate-name').allTextContents()
  expect(enemy).toHaveLength(1)
  const choices = await page.locator('.gbtn').allTextContents()
  await reopen(page)
  await enterFirst(page, true)
  await expect(page.locator('.plate-name')).toHaveText(enemy)
  await expect(page.locator('.gbtn')).toHaveText(choices)
  await debugPress(page, /この ステージを クリア/)
  expect(await playUntil(page, { until: '.stc-btns', maxSteps: 100 })).toBe(true)
  await expect(page.locator('.over-bg img')).toHaveAttribute('src', /volcano-field-1[-.]/)
})

// このテストだけの保存。敵の攻撃先とダメージの抽選に依存せず、3匹の残りHPに差を作る。
async function prepareHp(page: Page) {
  await page.evaluate(async (dbName) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(dbName)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('saves', 'readwrite')
      const store = tx.objectStore('saves')
      const all = store.getAll()
      all.onsuccess = () => {
        const save = all.result[0]
        if (save?.run?.areaId !== 'volcano' || save.run.members.length !== 3) {
          tx.abort()
          return
        }
        save.run.members[0].hp = 15
        save.run.members[1].hp = 10
        save.run.members[2].hp = 4
        store.put(save)
      }
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(new Error('火山の冒険の保存を用意できない'))
    })
    db.close()
  }, PROD_DB_NAME)
}

test('目的別のスキルは選択だけでは発動しない。分け合いのHPと使用済みの印は再開しても残る', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await prepare(page, 10)
  await closeSheets(page)
  await enterFirst(page)
  await prepareHp(page)
  await reopen(page)
  await enterFirst(page, true)
  const hp = page.locator('.party .face-num')
  const before = [/^15\//, /^10\//, /^4\//]
  const after = [/^10\//, /^10\//, /^9\//]
  await expect(hp).toHaveText(before)
  const tab = (group: string) => page.locator(`.spell-tabs [data-group="${group}"]`)
  const skill = (id: string) => page.locator(`.sheet-grid .sbtn[data-spell="${id}"]`)
  const detail = page.locator('.spell-detail')
  const use = page.locator('.spell-use')
  const wakeai = skill('wakeai')
  const confirm = page.locator('.wakeai-win')
  await page.locator('.pband-skill').click()
  await settle(page)
  // 初回案内の点灯で最初のタブが変わっても、4つのタブで全12種類を探せる。
  for (const group of ['genre', 'quiz', 'guard', 'heal']) {
    await tab(group).click()
    const cards = page.locator('.sheet-grid .sbtn')
    await expect(cards).toHaveCount(3)
    const ready = await page.locator('.sheet-grid .sbtn:not(.sbtn-dim)').count()
    await expect(tab(group).locator('small')).toContainText(String(ready))
    await expect(use).toBeDisabled()
  }
  await skill('iyashi').dblclick()
  await expect(detail).toContainText('癒し')
  await expect(use).toBeEnabled()
  await expect(hp).toHaveText(before)
  await tab('guard').click()
  await expect(use).toBeDisabled()
  await tab('heal').click()
  await expect(use).toBeDisabled()
  await wakeai.dblclick()
  await expect(wakeai).toHaveAttribute('aria-pressed', 'true')
  await expect(detail).toContainText('分け合い')
  await expect(confirm).toHaveCount(0)
  await use.click()
  await expect(confirm.locator('.wakeai-hp')).toHaveText(['HP 15 → 10', 'HP 4 → 9'])
  await expect(confirm.locator('.wakeai-aim')).toHaveCount(0)
  // 確認中に背面のジャンルを選べず、取り消すと元のスキルから操作を続けられる。
  const dialog = page.locator('dialog.wakeai-dialog:modal')
  await expect(dialog).toBeVisible()
  const genre = page.locator('.gbtn').first()
  await genre.evaluate((button: HTMLElement) => button.focus())
  await expect(genre).not.toBeFocused()
  await expect(dialog.locator(':focus')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(confirm).toHaveCount(0)
  await expect(wakeai).toBeFocused()
  await expect(wakeai).toHaveAttribute('aria-pressed', 'true')
  await expect(hp).toHaveText(before)
  await expect(wakeai).toBeVisible()
  await expect(wakeai).not.toHaveClass(/sbtn-dim/)
  await settle(page)
  await tab('guard').click()
  await skill('mitooshi').click()
  await expect(detail).toContainText('見通し')
  await use.click()
  expect(await playUntil(page, { until: '.gbtn:enabled', maxSteps: 100 })).toBe(true)
  await settle(page)
  const aim = page.locator('.party .face-chip-warn')
  await expect(aim).toHaveText(/ねらい/)
  const forecast = await aim.textContent()
  if (!forecast) throw new Error('見通しの予告がない')
  await page.locator('.pband-skill').click()
  await settle(page)
  await tab('heal').click()
  await atEachViewport(
    page,
    async (_, label) => {
      await wakeai.click()
      await expectLayout(page, `スキルの効果（${label}）`)
      await expectInside(page, '.spell-tabs', label)
      await expectInside(page, '.spell-use', label)
      await page.screenshot({ path: `${shots}/skills-${label}.png` })
      await use.click()
      await expect(confirm.locator('.wakeai-aim')).toContainText(forecast)
      await expectInside(page, '.wakeai-win', label)
      await page.screenshot({ path: `${shots}/wakeai-${label}.png` })
      await confirm.locator('.cbtn-quiet').click()
      await settle(page)
    },
    phones,
  )
  await wakeai.click()
  await use.click()
  await confirm.locator('.cbtn-primary').click()
  expect(await playUntil(page, { until: '.gbtn:enabled', maxSteps: 100 })).toBe(true)
  await expect(hp).toHaveText(after)
  await expect(aim).toHaveText(forecast)
  await settle(page)
  await reopen(page)
  await enterFirst(page, true)
  await expect(hp).toHaveText(after)
  await page.locator('.pband-skill').click()
  await tab('heal').click()
  await expect(wakeai).toHaveClass(/sbtn-dim/)
  await expect(wakeai.locator('.sbtn-wait')).toBeVisible()
  await wakeai.click()
  await expect(detail).toContainText('もう 使った')
  await expect(use).toBeDisabled()
  await expect(hp).toHaveText(after)
})
