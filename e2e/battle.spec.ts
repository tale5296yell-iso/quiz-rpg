// 戦闘画面の計測（M9 の C8・C10・C7）：新しいプレイヤー → 地図 → 森（M10 で歩く演出が入った）→ 知恵比べ（M19 の D9。
// 1体目の キノコン。HP の代わりに「あと ○問」、3問正解で なかまに なる）を通し、
// 場面（ジャンル選択・出題中・結果表示・ザコの勝利のまとめ）ごとに、
// スクロールがないこと・押せるものが縦56px以上であることを測る。ボス戦に飛んで、敵の箱の高さの比も測り、
// なかまの帯から開く窓（いその［スキル］の窓・仲間の顔を押した窓。知恵比べでは帯が出ないので、ボス戦で）も測る。
// 最後にボスを倒して、クリアの画面もスクロールなしで収まるかを測る（画面の写しを test-results/ に残す）。
// 1ターンの長さ（回答 →［次へ］が押せるまで、［次へ］→ ジャンルが押せるまで）は記録として出す（合否にしない）。
// 正解は、開発用の fixtures の DB に保存された出題中の問題から読む。

import { expect, type Page, test } from '@playwright/test'
import {
  clickChoice,
  correctAnswer,
  expectLayout,
  idle,
  PARTY_FACE,
  settle,
  VIEWPORTS,
} from './helpers.ts'

/** ザコの絵の箱の高さの下限（375×550。M9 の C10） */
const MIN_ZAKO = 64
/** ボス:ザコ の箱の高さの比（M8 でユーザーが決めた 1.5〜2:1。M19 で ぬしの箱の下を仲間の帯の後ろに隠し、いそが実機で大きさを決めた（2026-12-11）ので、下限を 1.25 に） */
const RATIO_MIN = 1.25
const RATIO_MAX = 2

async function stageHeight(page: Page): Promise<number> {
  return page.locator('.mon-stage').evaluate((el) => el.getBoundingClientRect().height)
}

for (const viewport of VIEWPORTS) {
  test(`戦闘画面 ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/?content=fixtures&seed=1&debug')

    // タイトル → 新しいプレイヤー → 地図（fixtures は絵がないので並べた形）→ 森のステージ一覧 →［行く！］→ 歩く・出会う
    await settle(page)
    await page.locator('main button').first().click()
    await page.locator('input').first().fill('テスト')
    await settle(page)
    await page.locator('main button').filter({ hasText: 'これで' }).click()
    await settle(page)
    await page.locator('.map-list button').first().click()
    await expect(page.locator('.stage-screen')).toBeVisible()
    await settle(page)
    // 光っているカード（最初は一番奥）を押すと札が開き、［スタート！］で始まる（M13 の 7.2）
    await page.locator('.stage-card-selected').click()
    await page.locator('.msheet .cbtn-primary').click()

    await expect(page.locator('.battle')).toBeVisible()
    await idle(page)
    const zako = await stageHeight(page)

    const turns: { answerToNext: number; nextToGenre: number }[] = []
    for (let turn = 0; turn < 12; turn++) {
      await idle(page)
      if (await page.locator('.msg-verdict-win').isVisible()) break
      // ジャンル選択（知恵比べ：敵の HP のバーの代わりに「あと ○問」。仲間はまだいないので、なかまの帯は出ない）
      await expect(page.locator('.gbtn').first()).toBeEnabled()
      if (turn === 0) {
        await expect(page.locator('.ehp-quiz')).toBeVisible()
        await expect(page.locator('.pband')).toHaveCount(0)
      }
      await expectLayout(page, 'ジャンル選択')
      await settle(page)
      // 光っているジャンル（知恵比べの弱点）があれば、それを選ぶ
      const glowing = page.locator('.gbtn.q-glow')
      await ((await glowing.count()) > 0 ? glowing.first() : page.locator('.gbtn').first()).click()
      await idle(page)
      await expectLayout(page, '出題中')
      await settle(page)

      const answer = await correctAnswer(page)
      const answeredAt = Date.now()
      await clickChoice(page, answer)
      await idle(page)
      const next = page.locator('.msg-next')
      await expect(next).toBeVisible()
      // 4択の段には「次の札」（押した後に起きること。窓の高さは ほかの場面とそろえる。M19、2026-12-11）
      await expect(page.locator('.next-card')).toBeVisible()
      const answerToNext = Date.now() - answeredAt
      await expectLayout(page, '結果表示')
      if (await page.locator('.msg-verdict-win').isVisible()) {
        turns.push({ answerToNext, nextToGenre: 0 })
        break
      }
      await settle(page)
      const nextAt = Date.now()
      // 本文は［次へ］の透明なボタンより前にある（長い解説をスクロールできるように）。本文のタップでも次へ進む
      await page.locator('.msg-has-next .msg-body').click()
      await idle(page)
      // とどめの後は、倒れる演出の後にザコの勝利のまとめ
      if (await page.locator('.msg-verdict-win').isVisible()) {
        turns.push({ answerToNext, nextToGenre: 0 })
        break
      }
      await expect(page.locator('.gbtn').first()).toBeEnabled()
      turns.push({ answerToNext, nextToGenre: Date.now() - nextAt })
    }

    // ザコの勝利のまとめ（知恵比べの勝ち：「キノコンが なかまに なった！」。なかまの帯に顔が1つ）
    await expect(page.locator('.msg-verdict-win')).toBeVisible()
    await expect(page.locator('.msg-verdict-win')).toContainText('仲間に')
    await expect(page.locator(PARTY_FACE)).toHaveCount(1)
    await expectLayout(page, 'ザコの勝利のまとめ')
    await settle(page)

    // ボス戦へ飛んで、敵の箱の高さを測る
    await page.locator('.fixed.right-1 button').first().click()
    await page.getByRole('button', { name: 'ボスの まえへ' }).click()
    await page.locator('.fixed.right-1 button').first().click()
    await settle(page)
    await page.locator('.cbtn-primary').first().click()
    await expect(page.locator('.mon-stage-boss')).toBeVisible()
    await idle(page)
    const boss = await stageHeight(page)
    await expectLayout(page, 'ボス戦のジャンル選択')

    const ratio = boss / zako
    console.log(
      JSON.stringify({
        viewport: `${viewport.width}x${viewport.height}`,
        zako: Math.round(zako),
        boss: Math.round(boss),
        ratio: Math.round(ratio * 100) / 100,
        turns,
      }),
    )
    if (viewport.height <= 550) expect(zako).toBeGreaterThanOrEqual(MIN_ZAKO)
    expect(ratio).toBeGreaterThanOrEqual(RATIO_MIN)
    expect(ratio).toBeLessThanOrEqual(RATIO_MAX)

    // いその［スキル］の窓（1段目：スキルのボタンの一覧と［とじる］。M19 の D11 の U5）
    await settle(page)
    await page.locator('.pband-skill').click()
    await expect(page.locator('.status-wrap .sheet')).toBeVisible()
    await settle(page)
    await expectLayout(page, 'スキルの窓')
    await page.locator('.status-wrap .sheet .sheet-close').click()
    await expect(page.locator('.status-wrap .sheet')).toHaveCount(0)
    await settle(page)

    // 仲間（キノコン）の顔を押した窓（名前・Lv・HP →「とくい」→「スキル」→［もどる］）
    await page.locator(PARTY_FACE).first().click({ force: true })
    await expect(page.locator('.status-wrap .msheet')).toBeVisible()
    await settle(page)
    await expectLayout(page, '仲間の窓')
    await page.locator('.status-wrap .msheet .cbtn-quiet').first().click()
    await expect(page.locator('.status-wrap .msheet')).toHaveCount(0)

    // ボスの HP を 1 にして倒し、クリアの画面がスクロールなしで収まるかを測る（ユーザーの指摘で作り直した画面）
    await settle(page)
    await page.locator('.fixed.right-1 button').first().click()
    await page.getByRole('button', { name: 'てきの HP を 1' }).click()
    await page.locator('.fixed.right-1 button').first().click()
    await settle(page)
    await page.locator('.gbtn').first().click()
    await idle(page)
    await settle(page)
    await clickChoice(page, await correctAnswer(page))
    await idle(page)
    // 「倒した！」の結果表示 →［次へ］→ ボスが消える演出 → クリアの画面
    await settle(page)
    await page.locator('.msg-has-next .msg-body').click()
    await idle(page)
    await expect(page.locator('.clr')).toBeVisible({ timeout: 15_000 })
    // 行が順に出る演出を待つ
    await page.waitForTimeout(2500)
    await page.screenshot({
      path: `test-results/clear-${viewport.width}x${viewport.height}.png`,
    })
    await expectLayout(page, 'クリアの画面')
  })
}
