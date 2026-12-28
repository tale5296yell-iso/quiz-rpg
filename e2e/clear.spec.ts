// 森のクリアの通し（M12 の D2・C1、M13 でステージ制に、M19 の D18 で仲間が戦う形に）：本番のビルド（vite preview）で、
// 新しいプレイヤー（仲間0匹）→ 地図 → 森のステージ地図（手帳に「つれていく なかま」の欄は出ない）→
// 知恵比べ（HP の代わりに「あと ○問」。なかまの帯は出ない）→ 3問正解で キノコン が なかまに なる（帯に顔が1つ）→
// ザコ → ステージクリア →［次の ステージへ］…→ 最後のステージのボスにわざと外して負ける（キノコンが気絶）→
// ［もう一度 ボスへ］→ キノコンの スキル（顔を押して［つかう］）を使い、正解してクリア → 地図に旗・ボスの手帳に記録、を通す。
// 開発用の機能（?content=fixtures・?seed・?debug）は本番に入らないので使わない。
// 本物の問題・絵・チャンクの分け方で通ることを確かめる（design.md 4.10・4.11、11.1 の v0.1 の完了条件の1つ目）。
//
// 乱数は回ごとに変わる（?seed なし）。ジャンル・問題・負けるまでの問題数が毎回違っても通るよう、
// 画面に今出ているものを見て1手ずつ進める（上限を超えたら失敗）。演出はタップで飛ばす。
// 主な場面の画面写真を test-results/clear/ に残す（GitHub Actions はいつも残す）。
//
// 手元で回すとき：先に `pnpm build`（dist が要る）→ `pnpm e2e --project production`

import { expect, type Page, test } from '@playwright/test'
import {
  atEachViewport,
  blowFirstWhistle,
  clickChoice,
  clickWrongChoice,
  closeTrainingOpen,
  correctAnswer,
  expectInside,
  expectLayout,
  OVERLAY,
  PARTY_FACE,
  PROD_DB_NAME,
  passBossClear,
  passBossWin,
  settle,
  transitionDone,
} from './helpers.ts'

const SHOTS = 'test-results/clear'
/** 1手ずつ進める回数の上限（6ステージのザコ・ボス・負け・再挑戦を合わせて、ふつうは 450 手ほど。M13 の D8） */
const MAX_STEPS = 1800
/** ボスに負けるまでに外す問題の上限 */
const MAX_BOSS_WRONG = 60
/** 演出を飛ばしきるまでの上限 */
const SKIP_LIMIT_MS = 30_000
/** 勝つ段のボス戦で、仲間の顔を押して スキルを使おうとする回数の上限 */
const MAX_SKILL_TRIES = 2
/** 勝利・敗北の画面は入力を捨てる時間が長い（playback.ts の LONG_INPUT_GUARD_MS） */
const LONG_GUARD_MS = 1300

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

/**
 * ダメージがいちばん大きくなりそうなジャンルのボタンの番号（★の先出しはオン。e2e の端末の設定）。
 * ★の数に、弱点（「よわい」の札）なら ×2、仲間の得意（+1）・敵の得意（−1）の札を足し引きする（M19 の D8）。
 * 敵の得意で ★1 だと 0 になりうるので、ボスに負ける段の最初の1問（経験値のため）もこれで選ぶ
 */
async function bestGenre(page: Page): Promise<number> {
  return page.locator('.gbtn').evaluateAll((buttons) => {
    let best = 0
    let bestScore = -1
    buttons.forEach((b, i) => {
      const label = b.querySelector('.q-stars')?.getAttribute('aria-label') ?? ''
      const stars = Number(label.replace('★', '')) || 0
      const weak = b.querySelector('.cbtn-tag') !== null ? 2 : 1
      const up = b.querySelector('.gbtn-mod-up') !== null ? 1 : 0
      const down = b.querySelector('.gbtn-mod-down') !== null ? 1 : 0
      const score = stars * weak + up - down
      if (score > bestScore) {
        best = i
        bestScore = score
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

  // 森の入り口（いまここ）→ ステージ地図（窓は出ない。M13）→ 木札を押し、手帳の［スタート！］
  await page.locator('[data-spot="forest"]').click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await transitionDone(page)
  await settle(page)
  await shotOnce('02-stages')
  // 光っている木札を押すと手帳が開き、［スタート！］で始まる（M13 の 7.2）。
  // 仲間0匹の手帳には「つれていく なかま」の欄を出さない。それでも知恵比べのステージは始められる（M19 の D9・D10）
  await page.locator('.route-marker[aria-pressed="true"]').click()
  await expect(page.locator('.journal')).toBeVisible()
  await expect(page.locator('.journal .pick')).toHaveCount(0)
  await page.locator('.msheet .cbtn-primary').click()

  let lostOnce = false
  let stageClears = 0
  let bossWrong = 0
  let bossHits = 0
  let skillTries = 0
  let answered = 0
  let cleared = false
  // 知恵比べの画面（1問目のジャンル選択）と、キノコンが なかまに なったまとめを、それぞれ1回確かめたか
  let quizSeen = false
  let joinedSeen = false
  let whistled = false
  for (let step = 0; step < MAX_STEPS && !cleared; step++) {
    // 道中は一度だけ写して、演出を飛ばす
    if (await page.locator('.field-walk').isVisible()) await shotOnce('03-field')
    if ((await page.locator(OVERLAY).count()) > 0) {
      await skipPlayback(page)
      continue
    }

    // 森のステージ1のクリアの後：母の窓 → 1回目の笛（M20 の D7）。2匹目の仲間が来る
    if (await blowFirstWhistle(page)) {
      whistled = true
      await shotOnce('05b-first-whistle')
      continue
    }

    // 負けの画面（仲間がみんな気絶した）：経験値をもらえたこと（負けても育った）と、2つの選択が出る →［もう一度 ボスへ］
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

    // ステージクリアの画面 → 王冠と成長の記録 →［次の ステージへ］
    if (await page.locator('.stc-btns').isVisible()) {
      await page.waitForTimeout(LONG_GUARD_MS)
      await shotOnce('05-stage-clear')
      if (stageClears === 0) await expectLayout(page, 'ステージクリア')
      if (stageClears <= 1) {
        const crowns = page.locator('.stage-crowns')
        const report = page.locator('.stage-report')
        await expect(crowns.locator('svg')).toHaveCount(3)
        await expect(report).toBeHidden()
        await atEachViewport(page, async (_, label) => {
          await expectInside(page, '.stage-report-open', `記録のボタン（${label}）`)
          await expectInside(page, '.stc-btns .cbtn-primary', `ステージクリア（${label}）`)
        })
        // 初回は王冠から開き、端末の「戻る」で記録だけが閉じる。次は記録のボタンから開く。
        if (stageClears === 0) {
          await crowns.click()
          await expect(report).toBeVisible()
          await expect(report.locator('.stc-tip')).toContainText('HP')
          await page.goBack()
          await expect(report).toBeHidden()
          await expect(crowns).toBeVisible()
        }
        await page.locator('.stage-report-open').click()
        await expect(report).toBeVisible()
        await expect(report.locator('.mission-list li')).toHaveCount(3)
        await expect(report).toContainText('キノコン')
        if (stageClears === 1) {
          await expect(report.locator('.stc-tip')).toContainText('はね')
          await shotOnce('05c-stage-clear-feather')
        }
        await report.locator('.stage-report-close').click()
        await expect(report).toBeHidden()
      }
      await page.locator('.stc-btns .cbtn-primary').click()
      stageClears++
      await settle(page)
      continue
    }

    // クリアの画面 →［次へ］で地図へ
    if (await page.locator('.bc').isVisible()) {
      await page.waitForTimeout(LONG_GUARD_MS)
      const result = page.locator('.bc.celebration')
      await expect(result.locator('.stage-crowns svg')).toHaveCount(3)
      await expect(result.locator('.celebration-party .monster-art').first()).toBeVisible()
      await result.locator('.stage-report-open').click()
      const report = page.locator('.stage-report')
      await expect(report.locator('.mission-list li')).toHaveCount(3)
      await report.locator('.stage-report-close').click()
      await expect(report).toBeHidden()
      await expect(result).toBeVisible()
      await passBossClear(page, (i) => shotOnce(`07-clear-${i + 1}`))
      cleared = true
      continue
    }

    // スキルを覚えたザコの勝利の画面（戦闘の間で止まる。M19 から いそ は ぬしに勝って覚えるので、ふつうは出ない）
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
      // 知恵比べ（いちばん最初の戦闘）：敵の HP のバーの代わりに「あと ○問」の印。仲間はまだいないので、なかまの帯は出ない
      if (!quizSeen) {
        quizSeen = true
        await expect(page.locator('.ehp-quiz')).toBeVisible()
        await expect(page.locator('.pband')).toHaveCount(0)
        await shotOnce('03-quiz')
      }
      await shotOnce(boss ? '05-boss' : '04-zako')
      // 勝つ段のボス戦：スキルが溜まった仲間（顔の輪が満ちた子）がいれば、顔を押して［つかう］（キノコンの「2ばい」）。
      // ★1 が続くと2回目も負けうるため（M19 で［ひっさつ］の代わり）。顔は光る動きをくり返すので、止まるのを
      // 待たずに押す（待つと止まらない）。使えない・窓が開かないときに同じ所を回らないよう、試すのは2回まで
      const readyFace = page.locator(`${PARTY_FACE}.face-ready:enabled`)
      if (boss && !losing && skillTries < MAX_SKILL_TRIES && (await readyFace.count()) > 0) {
        skillTries++
        await readyFace.first().click({ force: true })
        await settle(page)
        const sheet = page.locator('.status-wrap .msheet')
        await expect(sheet).toBeVisible()
        if (skillTries === 1) await shotOnce('05-boss-skill')
        const use = sheet.locator('.sheet-actions .cbtn:not(.cbtn-quiet)')
        if ((await use.count()) > 0) await use.first().click()
        else await sheet.locator('.sheet-actions .cbtn-quiet').first().click()
        await settle(page)
        continue
      }
      const glowing = page.locator('.gbtn.q-glow:enabled')
      if ((await glowing.count()) > 0) {
        // 知恵比べの弱点など、光っているジャンル
        await glowing.first().click()
      } else if (losing && bossHits > 0) {
        await page.locator('.gbtn').first().click()
      } else {
        await page
          .locator('.gbtn')
          .nth(await bestGenre(page))
          .click()
      }
      await settle(page)
      continue
    }

    // 出題中：ボスに負けるまでは外し、それ以外は正解する。
    // ただし負ける段でも最初の1問だけは正解する（負けたときの経験値は与えたダメージに比例し、0 だと
    // 「経験値を もらえた！」が出ないため。クマゴンは HP 16 で、1問の正解は多くても 11（★5 の弱点 ×2 に
    // キノコンの得意 +1）なので倒しはしない。敵の得意 −1 で 0 にならないよう、ジャンルは bestGenre で選ぶ）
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

    if (await passBossWin(page)) continue

    // 結果表示・ザコの勝利のまとめ・負けの結果：メッセージの窓をタップで次へ
    const next = page.locator('.msg-has-next .msg-body')
    if (await next.isVisible()) {
      // 最初のザコの勝利のまとめ＝知恵比べの勝ち：「キノコンが なかまに なった！」と、なかまの帯に顔が1つ（M19 の D9）
      if (!joinedSeen && (await page.locator('.msg-verdict-win').isVisible())) {
        joinedSeen = true
        await expect(page.locator('.msg-verdict-win')).toContainText('仲間に')
        await expect(page.locator(PARTY_FACE)).toHaveCount(1)
        await shotOnce('04-joined')
      }
      await next.click()
      await settle(page)
      continue
    }
    await page.waitForTimeout(200)
  }

  expect(cleared, `森をクリアして地図に戻る（${MAX_STEPS} 手以内）`).toBe(true)
  expect(lostOnce, 'ボスに一度負けた').toBe(true)
  expect(stageClears, 'ボスの前のステージを順にクリアした').toBe(5)
  expect(quizSeen, '知恵比べを通った').toBe(true)
  expect(joinedSeen, 'キノコンが なかまに なった').toBe(true)
  expect(skillTries, '勝つ段のボス戦で、仲間の顔を押して スキルの窓を開いた').toBeGreaterThan(0)

  // クリアの後の地図：まず「次は 海辺の 洞窟！」の窓が開く →［閉じる］→
  // 森に旗。森のステージ地図では、ボスが選ばれて王冠が出る。手帳に最少問題数が残る
  await transitionDone(page)
  await settle(page)
  await page.waitForTimeout(LONG_GUARD_MS)
  await shotOnce('08-map-after')
  const clearedSheet = page.locator('.sheetm').filter({ hasText: '洞窟' })
  await expect(clearedSheet).toBeVisible()
  // 窓が出ている間は、晴れる予定の洞窟は雲の下のまま（名前を伏せる。M14 の実装レビューの必須）
  await expect(page.locator('[data-spot="cave"]')).toContainText('？？？')
  await clearedSheet.locator('.cbtn').last().click()
  await expect(page.locator('.sheetm')).toHaveCount(0)
  await settle(page)
  await expect(page.locator('[data-spot="forest"].spot-flag')).toBeVisible()
  // 雲が晴れた後に、修行の案内が1回（M21 の D4。ステージクリアごとの 金の はねが たまっている）→［うん］で閉じる
  await expect(page.locator('.tr-open')).toBeVisible()
  await shotOnce('08b-training-open')
  await closeTrainingOpen(page)
  // 地図では人数の札を出さず、読み上げ用の名前に人数を残す。
  // 知恵比べのキノコンと、1回目の笛で来た子の2匹（M20 の D7）
  expect(whistled, '母の窓から1回目の笛を吹いた').toBe(true)
  await expect(page.locator('.mtab-party .mtab-badge')).toHaveCount(0)
  await expect(page.locator('.mtab-party')).toHaveAccessibleName(/仲間\s*2匹/)
  // 洞窟は行ける（名前が見え、準備中の札はない。M16）。その先の行けないエリアは名前を伏せる（M14 の実機の指摘）。
  // はじめてのクリアの窓を閉じたので、「行けるように なった！」の窓は重ねて出ない（M16 の D4）
  await expect(page.locator('[data-spot="cave"]')).toContainText('洞窟')
  await expect(page.locator('[data-spot="cave"]')).not.toContainText('準備中')
  await expect(page.locator('[data-spot="ruins"]')).toContainText('？？？')
  await page.locator('[data-spot="forest"]').click()
  await expect(page.locator('.stage-screen')).toBeVisible()
  await settle(page)
  const boss = page.locator('.route-marker.route-boss[aria-pressed="true"]')
  await expect(boss).toBeVisible()
  await expect(boss).toHaveAccessibleName(/クリア/)
  await expect(boss.locator('.crown-row .crown')).toHaveCount(3)
  await shotOnce('09-stages-after')
  await boss.click()
  await expect(page.locator('.journal-best')).toContainText(/\d+\s*問/)
  await shotOnce('10-journal-after')

  expect(errors, 'ページの例外').toEqual([])
  // 記録（合否にしない）：通しの時間と答えた問題の数（演出はタップで飛ばしている）
  console.log(
    JSON.stringify({
      totalMs: Date.now() - startedAt,
      answered,
      bossWrong,
      skillTries,
      shots: [...taken],
    }),
  )
})
