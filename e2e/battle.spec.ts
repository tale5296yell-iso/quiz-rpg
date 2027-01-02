// 戦闘画面の計測（M9 の C8・C10・C7）：新しいプレイヤー → 地図 → 森（M10 で歩く演出が入った）→ 知恵比べ（M19 の D9。
// 1体目の キノコン。HP の代わりに「あと ○問」、3問正解で なかまに なる）を通し、
// 場面（ジャンル選択・出題中・結果表示・ザコの勝利のまとめ）ごとに、
// スクロールがないこと・押せるものが縦56px以上であることを測る。仲間がいる通常戦とボス戦で敵の箱の高さを比べ、
// なかまの帯から開く窓（いその［スキル］の窓・仲間の顔を押した窓）も測る。
// 最後にボスを倒して、クリアの画面もスクロールなしで収まるかを測る（画面の写しを test-results/ に残す）。
// 1ターンの長さ（回答 →［次へ］が押せるまで、［次へ］→ ジャンルが押せるまで）は記録として出す（合否にしない）。
// 正解は、開発用の fixtures の DB に保存された出題中の問題から読む。

import { expect, type Page, test } from '@playwright/test'
import {
  atEachViewport,
  clickChoice,
  correctAnswer,
  DEBUG_TOGGLE,
  expectLayout,
  expectLayoutEverywhere,
  idle,
  PARTY_FACE,
  passBossClear,
  passBossWin,
  playUntil,
  settle,
  VIEWPORTS,
} from './helpers.ts'

/** ザコの絵の箱の高さの下限（375×550。M9 の C10） */
const MIN_ZAKO = 64
/** ボス:ザコ の箱の高さの比。短い画面でも名札と仲間の帯の間に収まるよう、下限は M19 からの 1.25 倍を維持 */
const RATIO_MIN = 1.25
const RATIO_MAX = 2

/** 案内文が短くても、窓とボタンの下に余白を残す。 */
async function expectSheetLayout(page: Page, scene: string) {
  await atEachViewport(
    page,
    async (_, label) => {
      const name = `${scene}（${label}）`
      await expectLayout(page, name)
      const gaps = await page.locator('.status-wrap > .sheet').evaluate((sheet) => {
        const actions = sheet.querySelector('.sheet-actions')
        if (!actions) throw new Error('操作ボタンが見つからない')
        const frame = sheet.getBoundingClientRect()
        return {
          top: frame.top,
          bottom: window.innerHeight - frame.bottom,
          padding: frame.bottom - actions.getBoundingClientRect().bottom,
        }
      })
      expect(gaps.top, name).toBeGreaterThanOrEqual(8)
      expect(gaps.bottom, name).toBeGreaterThanOrEqual(8)
      expect(gaps.padding, name).toBeGreaterThanOrEqual(14)
    },
    [...VIEWPORTS, { width: 360, height: 697 }, { width: 390, height: 844 }],
  )
}

/** 通常戦とボス戦で、同じ高さの舞台に立つ敵の箱を比べる。 */
async function measureStages(page: Page) {
  const stages: {
    aligned: boolean
    gap: number
    scene: number
    height: number
    above: number
    below: number
  }[] = []
  await atEachViewport(page, async () => {
    stages.push(
      await page.locator('.battle').evaluate((battle) => {
        const box = (selector: string) => {
          const el = battle.querySelector(selector)
          if (!el) throw new Error(`${selector} が見つからない`)
          return el.getBoundingClientRect()
        }
        const enemy = box('.mon-stage')
        const plate = box('.plate')
        const ends = ['.scene-gear > span', '.mbtn > span'].map((selector) => box(selector).bottom)
        const label = box('.plate-name')
        const hp = box('.ehp .qbar')
        return {
          aligned: ends.every((end) => Math.abs(end - plate.bottom) < 1),
          gap: hp.top - label.bottom,
          scene: box('.scene').height,
          height: enemy.height,
          above: enemy.top - box('.ehp').bottom,
          below: box('.pband').top - enemy.bottom,
        }
      }),
    )
  })
  return stages
}

test('戦闘画面（3つの画面の大きさで測る）', async ({ page }) => {
  await page.setViewportSize(VIEWPORTS[0])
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
  await page.locator('[data-stage][aria-pressed="true"]').click()
  await page.locator('.msheet .cbtn-primary').click()

  await expect(page.locator('.battle')).toBeVisible()
  await idle(page)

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
    await expectLayoutEverywhere(page, 'ジャンル選択')
    await settle(page)
    // 光っているジャンル（知恵比べの弱点）があれば、それを選ぶ
    const glowing = page.locator('.gbtn.q-glow')
    await ((await glowing.count()) > 0 ? glowing.first() : page.locator('.gbtn').first()).click()
    await idle(page)
    await expectLayoutEverywhere(page, '出題中')
    await settle(page)

    const answer = await correctAnswer(page)
    const answeredAt = Date.now()
    await clickChoice(page, answer)
    await idle(page)
    const next = page.locator('.msg-next')
    await expect(next).toBeVisible()
    // 4択の段は、右下の「次へ ▼」。次の札（.next-card）は とどめのときだけ出る（M20 の D17）
    await expect(page.locator('.cmd-next .next-card-hit')).toBeVisible()
    const answerToNext = Date.now() - answeredAt
    await expectLayoutEverywhere(page, '結果表示')
    if (turn === 0) {
      // 「次へ」のときも答えを拡大せず、スマホ幅で表示欄に収める。
      await expect(page.locator('.cmd-next-bare')).toBeVisible()
      await atEachViewport(
        page,
        async (_, label) => {
          const answer = page.locator('.msg-result-row .msg-ans b')
          await expect(answer).toHaveCSS('font-size', '17px')
          const overflow = await answer.evaluate((el) => el.scrollWidth - el.clientWidth)
          expect(overflow, label).toBeLessThanOrEqual(1)
        },
        [...VIEWPORTS, { width: 360, height: 697 }],
      )
    }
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
  await expect(page.locator('.msg-verdict-win')).toHaveCSS('font-size', '16px')
  await expect(page.locator(PARTY_FACE)).toHaveCount(1)
  await expectLayoutEverywhere(page, 'ザコの勝利のまとめ')
  await settle(page)

  // 知恵比べの間は仲間の帯がなく、舞台が高い。仲間を連れて次の敵と戦うところで測る。
  expect(await playUntil(page, { until: '.gbtn:enabled', maxSteps: 40 })).toBe(true)
  await settle(page)
  await expect(page.locator('.ehp-quiz, .mon-stage-boss')).toHaveCount(0)
  await expect(page.locator(PARTY_FACE)).toHaveCount(1)
  const normal = await measureStages(page)

  // ボス戦へ飛んで、敵の箱の高さを測る
  await page.locator(DEBUG_TOGGLE).first().click()
  await page.getByRole('button', { name: 'ボスの まえへ' }).click()
  await page.locator(DEBUG_TOGGLE).first().click()
  await settle(page)
  await page.locator('.cbtn-primary').first().click()
  await expect(page.locator('.mon-stage-boss')).toBeVisible()
  await idle(page)
  const boss = await measureStages(page)
  await expectLayoutEverywhere(page, 'ボス戦のジャンル選択')

  console.log(JSON.stringify({ turns }))
  for (const [i, viewport] of VIEWPORTS.entries()) {
    const label = `${viewport.width}×${viewport.height}`
    const enemy = normal[i]
    const chief = boss[i]
    if (!enemy || !chief) throw new Error(`戦闘の計測がない（${label}）`)
    for (const stage of [enemy, chief]) {
      expect(stage.aligned, `上の3つの窓の下端（${label}）`).toBe(true)
      expect(stage.gap, `名前とHPの間（${label}）`).toBeGreaterThanOrEqual(7)
    }
    expect(chief.scene, `通常戦とボス戦の舞台の高さ（${label}）`).toBeCloseTo(enemy.scene, 0)
    // 呼吸で名札に頭が重ならず、踏み込んでも仲間の帯に足が隠れない余白（battle.css）。
    expect(chief.above, `HP とボスの間（${label}）`).toBeGreaterThanOrEqual(10)
    expect(chief.below, `ボスと仲間の帯の間（${label}）`).toBeGreaterThanOrEqual(6)
    const zakoHeight = enemy.height
    const bossHeight = chief.height
    const ratio = bossHeight / zakoHeight
    console.log(
      JSON.stringify({
        viewport: label,
        zako: Math.round(zakoHeight),
        boss: Math.round(bossHeight),
        ratio: Math.round(ratio * 100) / 100,
      }),
    )
    if (viewport.height <= 550) {
      expect(zakoHeight, `ザコの箱の高さ（${label}）`).toBeGreaterThanOrEqual(MIN_ZAKO)
    }
    expect(ratio, `ボスとザコの箱の比（${label}）`).toBeGreaterThanOrEqual(RATIO_MIN)
    expect(ratio, `ボスとザコの箱の比（${label}）`).toBeLessThanOrEqual(RATIO_MAX)
  }

  // いその［スキル］の窓（1段目：スキルのボタンの一覧と［とじる］。M19 の D11 の U5）
  await settle(page)
  await page.locator('.pband-skill').click()
  await expect(page.locator('.status-wrap .sheet')).toBeVisible()
  await settle(page)
  await expectSheetLayout(page, 'スキルの窓')
  await page.locator('.status-wrap .sheet .sheet-close').click()
  await expect(page.locator('.status-wrap .sheet')).toHaveCount(0)
  await settle(page)

  // 仲間（キノコン）の顔を押した窓（名前・Lv・HP →「とくい」→「スキル」→［もどる］）
  await page.locator(PARTY_FACE).first().click({ force: true })
  await expect(page.locator('.status-wrap .msheet')).toBeVisible()
  await settle(page)
  await expectSheetLayout(page, '仲間の窓')
  await page.locator('.status-wrap .msheet .cbtn-quiet').first().click()
  await expect(page.locator('.status-wrap .msheet')).toHaveCount(0)

  // ボスの HP を 1 にして倒し、クリアの画面がスクロールなしで収まるかを測る（ユーザーの指摘で作り直した画面）
  await settle(page)
  await page.locator(DEBUG_TOGGLE).first().click()
  await page.getByRole('button', { name: 'てきの HP を 1' }).click()
  await page.locator(DEBUG_TOGGLE).first().click()
  await settle(page)
  await page.locator('.gbtn').first().click()
  await idle(page)
  await settle(page)
  await clickChoice(page, await correctAnswer(page))
  await idle(page)
  // 勝った瞬間の画面（部屋と ぬしと「勝った！」だけ）→ 押す → クリアの画面
  await expect(page.locator('.bw-title')).toContainText('った！')
  await expectLayout(page, 'ぬしに勝った瞬間')
  expect(await passBossWin(page)).toBe(true)
  await expect(page.locator('.bc')).toBeVisible({ timeout: 15_000 })
  // 枚ごと（もらった もの → 新しい スキル）に写して測り、地図へ出る
  await passBossClear(page, (i) =>
    atEachViewport(page, async (viewport, label) => {
      await page.screenshot({
        path: `test-results/clear-${viewport.width}x${viewport.height}-${i + 1}.png`,
      })
      await expectLayout(page, `クリアの画面の${i + 1}枚目（${label}）`)
    }),
  )
})
