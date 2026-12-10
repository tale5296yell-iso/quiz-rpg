// 森のクリアの通し（M12 の D2・C1、M13 でステージ制に）：本番のビルド（vite preview）で、新しいプレイヤー →
// 地図 → 森のステージ一覧 → チュートリアル戦 → ザコ → ステージクリア →［次の ステージへ］…→ 最後のステージの
// ボスにわざと外して負ける →［もう一度 ボスへ］→ 正解してクリア → 地図に旗・ステージ一覧のボスに記録、を通す。開発用の機能（?content=fixtures・?seed・?debug）は本番に入らないので使わない。
// 本物の問題・絵・チャンクの分け方で通ることを確かめる（design.md 4.10・4.11、11.1 の v0.1 の完了条件の1つ目）。
//
// 乱数は回ごとに変わる（?seed なし）。ジャンル・問題・負けるまでの問題数が毎回違っても通るよう、
// 画面に今出ているものを見て1手ずつ進める（上限を超えたら失敗）。演出はタップで飛ばす。
// 主な場面の画面写真を test-results/clear/ に残す（GitHub Actions はいつも残す）。
//
// 手元で回すとき：先に `pnpm build`（dist が要る）→ `pnpm e2e --project production`

import { expect, type Page, test } from '@playwright/test'
import {
  clickChoice,
  clickWrongChoice,
  correctAnswer,
  expectLayout,
  OVERLAY,
  PROD_DB_NAME,
  settle,
  transitionDone,
} from './helpers.ts'

const SHOTS = 'test-results/clear'
/** 1手ずつ進める回数の上限（5ステージのザコ・ボス・負け・再挑戦を合わせて、ふつうは 450 手ほど。M13 の D8） */
const MAX_STEPS = 1800
/** ボスに負けるまでに外す問題の上限 */
const MAX_BOSS_WRONG = 60
/** 演出を飛ばしきるまでの上限 */
const SKIP_LIMIT_MS = 30_000
/** 勝つ段のボス戦で［ひっさつ］を押す回数の上限 */
const MAX_SPECIAL_TRIES = 2
/** 勝利・敗北の画面は入力を捨てる時間が長い（playback.ts の LONG_INPUT_GUARD_MS） */
const LONG_GUARD_MS = 1300
/** クリアの画面の行が順に出る演出を待つ */
const CLEAR_ROWS_MS = 2500

/** 再生中の演出をタップで飛ばし、入力を受け付けるまで待つ */
async function skipPlayback(page: Page): Promise<void> {
  const overlay = page.locator(OVERLAY)
  const until = Date.now() + SKIP_LIMIT_MS
  while ((await overlay.count()) > 0) {
    if (Date.now() > until) throw new Error('演出が終わらない')
    await overlay
      .first()
      .click({ timeout: 1000 })
      .catch(() => undefined)
    await page.waitForTimeout(150)
  }
  await settle(page)
}

/** ★がいちばん多いジャンルのボタンの番号（★の先出しはオン。e2e の端末の設定） */
async function mostStars(page: Page): Promise<number> {
  return page.locator('.gbtn').evaluateAll((buttons) => {
    let best = 0
    let bestStars = -1
    buttons.forEach((b, i) => {
      const label = b.querySelector('.q-stars')?.getAttribute('aria-label') ?? ''
      const stars = Number(label.replace('★', '')) || 0
      if (stars > bestStars) {
        best = i
        bestStars = stars
      }
    })
    return best
  })
}

test('森のクリア（本番のビルド） 375×667', async ({ page }) => {
  test.setTimeout(10 * 60_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 375, height: 667 })
  const startedAt = Date.now()
  const taken = new Set<string>()
  const shotOnce = async (name: string) => {
    if (taken.has(name)) return
    taken.add(name)
    await page.screenshot({ path: `${SHOTS}/${name}.png` })
  }

  // タイトル → 作成（名前だけ入れる。難しさは初期値の「のんびり」）→ 地図
  await page.goto('/')
  await settle(page)
  await page.locator('main button').first().click()
  await settle(page)
  await page.locator('input').first().fill('テスト')
  await settle(page)
  await shotOnce('01-create')
  await page.locator('main button').filter({ hasText: 'これで' }).click()
  await expect(page.locator('.map-screen')).toBeVisible()
  await settle(page)
  await shotOnce('02-map')

  // 森の入り口（いまここ）→ ステージ一覧（窓は出ない。M13）→ カードを押し、札の［スタート！］
  await page.locator('[data-spot="forest"]').click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await shotOnce('02-stages')
  // 光っているカード（最初は一番奥）を押すと札が開き、［スタート！］で始まる（M13 の 7.2）
  await page.locator('.stage-card-selected').click()
  await page.locator('.msheet .cbtn-primary').click()

  let lostOnce = false
  let stageClears = 0
  let bossWrong = 0
  let bossHits = 0
  let specialTries = 0
  let answered = 0
  let cleared = false
  for (let step = 0; step < MAX_STEPS && !cleared; step++) {
    // 道中は一度だけ写して、演出を飛ばす
    if (await page.locator('.field-walk').isVisible()) await shotOnce('03-field')
    if ((await page.locator(OVERLAY).count()) > 0) {
      await skipPlayback(page)
      continue
    }

    // 負けの画面：経験値をもらえたこと（負けても育った）と、2つの選択が出る →［もう一度 ボスへ］
    if (await page.locator('.over-lose').isVisible()) {
      expect(lostOnce, 'ボスに負けるのは1回だけ').toBe(false)
      await page.waitForTimeout(LONG_GUARD_MS)
      await shotOnce('06-defeat')
      await expect(
        page.locator('.over-lose .over-sub').filter({ hasText: 'もらえた' }),
      ).toBeVisible()
      const retry = page.locator('.over-lose .cbtn').filter({ hasText: 'ボスへ' })
      await expect(retry).toBeVisible()
      await expect(page.locator('.over-lose .cbtn').filter({ hasText: 'ステージの' })).toBeVisible()
      await retry.click()
      lostOnce = true
      await settle(page)
      continue
    }

    // ステージクリアの画面 →［次の ステージへ］（M13）。M15 から、呪文を覚えたザコの勝利・敗北の画面にも
    // .stc が付く（同じ骨組み）ので、ステージクリアだけにあるボタンの並び .stc-btns で見分ける
    if (await page.locator('.stc-btns').isVisible()) {
      await page.waitForTimeout(LONG_GUARD_MS)
      await shotOnce('05-stage-clear')
      if (stageClears === 0) await expectLayout(page, 'ステージクリア')
      await page.locator('.stc-btns .cbtn-primary').click()
      stageClears++
      await settle(page)
      continue
    }

    // クリアの画面 →［次へ］で地図へ
    if (await page.locator('.clr:not(.stc)').isVisible()) {
      await page.waitForTimeout(CLEAR_ROWS_MS)
      await shotOnce('07-clear')
      await page.locator('.over-screen .cbtn-primary').last().click()
      await expect(page.locator('.map-screen')).toBeVisible({ timeout: 15_000 })
      cleared = true
      continue
    }

    // 呪文を覚えたザコの勝利の画面（戦闘の間で止まる）
    if (await page.locator('.over-screen').isVisible()) {
      await page.waitForTimeout(LONG_GUARD_MS)
      await page.locator('.over-screen .cbtn-primary').last().click()
      await settle(page)
      continue
    }

    const battle = page.locator('.battle')
    if (!(await battle.isVisible())) {
      await page.waitForTimeout(200)
      continue
    }
    const boss = await page.locator('.battle.q-boss').isVisible()
    const losing = boss && !lostOnce

    // ジャンル選択
    if ((await page.locator('.gbtn:enabled').count()) > 0) {
      await shotOnce(boss ? '05-boss' : '04-zako')
      // 勝つ段のボス戦：ゲージが満たんなら［ひっさつ］をためてから選ぶ（★1 が続くと2回目も負けうるため）
      // ボタンは はずむ動き（transform をくり返す）なので、止まるのを待たずに押す（待つと止まらない）。
      // 押しても ためた状態にならないときに同じ所を回らないよう、押すのは2回まで
      const ready = page.locator('.status-btns .abtn-ready')
      if (boss && !losing && specialTries < MAX_SPECIAL_TRIES && (await ready.count()) > 0) {
        specialTries++
        await ready.click({ force: true })
        await settle(page)
        continue
      }
      const glowing = page.locator('.gbtn.q-glow:enabled')
      if ((await glowing.count()) > 0) {
        // チュートリアルの弱点など、光っているジャンル
        await glowing.first().click()
      } else if (losing) {
        await page.locator('.gbtn').first().click()
      } else {
        await page
          .locator('.gbtn')
          .nth(await mostStars(page))
          .click()
      }
      await settle(page)
      continue
    }

    // 出題中：ボスに負けるまでは外し、それ以外は正解する。
    // ただし負ける段でも最初の1問だけは正解する（負けたときの経験値は与えたダメージに比例し、0 だと
    // 「経験値を もらえた！」が出ないため。クマゴンは HP 16 で、1問の正解は多くても 10 なので倒しはしない）
    if ((await page.locator('.cmd .cbtn:enabled').count()) > 0) {
      const correct = await correctAnswer(page, PROD_DB_NAME)
      if (losing && bossHits === 0) {
        bossHits++
        await clickChoice(page, correct)
      } else if (losing) {
        bossWrong++
        expect(bossWrong, 'ボスに負けるまでに外す問題の数').toBeLessThanOrEqual(MAX_BOSS_WRONG)
        await clickWrongChoice(page, correct)
      } else {
        await clickChoice(page, correct)
      }
      answered++
      await settle(page)
      continue
    }

    // 結果表示・ザコの勝利のまとめ・負けの結果：メッセージの窓をタップで次へ
    const next = page.locator('.msg-has-next .msg-body')
    if (await next.isVisible()) {
      await next.click()
      await settle(page)
      continue
    }
    await page.waitForTimeout(200)
  }

  expect(cleared, `森をクリアして地図に戻る（${MAX_STEPS} 手以内）`).toBe(true)
  expect(lostOnce, 'ボスに一度負けた').toBe(true)
  expect(stageClears, 'ボスの前のステージを順にクリアした').toBe(4)

  // クリアの後の地図：まず「クリア！」の窓が開く（次の エリアに 行けるように なった）→［閉じる］→
  // 森に旗。森のステージ一覧では、ボスのカードが選ばれていて、クリアの印と記録（何問でクリア）が出る
  await transitionDone(page)
  await settle(page)
  await page.waitForTimeout(LONG_GUARD_MS)
  await shotOnce('08-map-after')
  const clearedSheet = page.locator('.sheetm').filter({ hasText: 'クリア' })
  await expect(clearedSheet).toBeVisible()
  // 窓が出ている間は、晴れる予定の洞窟は雲の下のまま（名前を伏せる。M14 の実装レビューの必須）
  await expect(page.locator('[data-spot="cave"]')).toContainText('？？？')
  await clearedSheet.locator('.cbtn').last().click()
  await expect(page.locator('.sheetm')).toHaveCount(0)
  await settle(page)
  await expect(page.locator('[data-spot="forest"].spot-flag')).toBeVisible()
  // 洞窟は行ける（名前が見え、準備中の札はない。M16）。その先の行けないエリアは名前を伏せる（M14 の実機の指摘）。
  // はじめてのクリアの窓を閉じたので、「行けるように なった！」の窓は重ねて出ない（M16 の D4）
  await expect(page.locator('[data-spot="cave"]')).toContainText('洞窟')
  await expect(page.locator('[data-spot="cave"]')).not.toContainText('準備中')
  await expect(page.locator('[data-spot="ruins"]')).toContainText('？？？')
  await page.locator('[data-spot="forest"]').click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await expect(
    page.locator('.stage-card-boss.stage-card-cleared.stage-card-selected'),
  ).toBeVisible()
  await expect(page.locator('.stage-card-boss .stage-card-rec').first()).toContainText(/\d/)
  await shotOnce('09-stages-after')

  expect(errors, 'ページの例外').toEqual([])
  // 記録（合否にしない）：通しの時間と答えた問題の数（演出はタップで飛ばしている）
  console.log(
    JSON.stringify({ totalMs: Date.now() - startedAt, answered, bossWrong, shots: [...taken] }),
  )
})
