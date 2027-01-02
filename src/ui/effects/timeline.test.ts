// 演出の cue（M3 の 2.6・C8、M19 の仲間が戦う形）

import { describe, expect, it } from 'vitest'
import { fixtureContent, fixtureContext } from '../../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter as enterArea,
  FIRST_COMPANION,
  fightUntilEnd,
  fresh,
  runOf,
  toBossGate,
  veteran,
} from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { say } from '../../text/entry.ts'
import { GENRE_TEXT } from '../../text/names.ts'
import { enemyImpact } from './enemyVisual.ts'
import { buildTimeline, untilMeeting } from './timeline.ts'

const ctx = fixtureContext('full')

/** 種 7 は、森の1体目（モコモコ）の弱点 ikimono が最初の候補に出る */
function enter(save: Save = veteran()): Save {
  return enterArea(save, ctx, 7)
}

/** 仲間の HP をみな hp にした save */
function withMembersHp(save: Save, hp: number): Save {
  const run = runOf(save)
  return { ...save, run: { ...run, members: run.members.map((m) => ({ ...m, hp })) } }
}

/** とどめの結果表示まで正解で進め、その save（「次へ」の前）を返す */
function finishingBlow(save: Save): Save {
  let s = save
  for (let i = 0; i < 100; i++) {
    s = answerRight(choose(s, ctx), ctx)
    if (battleOf(s).enemyHp === 0) return s
    s = act(s, { type: 'next' }, ctx)
  }
  throw new Error('倒せません')
}

describe('untilMeeting（ぬしと初めて話す前）', () => {
  it('道の演出だけを残し、戦闘の画面の登場は出さない', () => {
    const gate = toBossGate(veteran(5000), ctx)
    const cues = buildTimeline(gate, act(gate, { type: 'advance' }, ctx), ctx)
    expect(cues.map((c) => c.kind)).toEqual(['walkBoss', 'lair', 'bossAppear'])
    expect(untilMeeting(cues).map((c) => c.kind)).toEqual(['walkBoss', 'lair'])
  })
})

describe('buildTimeline', () => {
  it('prev が null なら演出なし', () => {
    expect(buildTimeline(null, enter(), ctx)).toEqual([])
  })

  it('知恵比べの開始は、入口の歩き → 出会い → あらわれた（M10 の D2。テーマの一言は出さない）', () => {
    const before = fresh()
    const cues = buildTimeline(before, enter(before), ctx)
    expect(cues.map((c) => c.kind)).toEqual(['walkIn', 'encounter', 'appear'])
    expect(cues[0]?.typed).toBe(false)
  })

  it('知恵比べの後の挑戦の1体目も、テーマの一言は出さない（ユーザーの指摘で外した）', () => {
    const done = veteran()
    const cues = buildTimeline(done, enter(done), ctx)
    expect(cues.map((c) => c.kind)).toEqual(['walkIn', 'encounter', 'appear'])
  })

  it('2体目からは短い歩き、ボスは ボスの手前の歩き → すみか → ボスの登場（M10 の D2）', () => {
    const done = veteran()
    const won = fightUntilEnd(enter(done), ctx, true)
    const next = act(act(won, { type: 'next' }, ctx), { type: 'advance' }, ctx)
    expect(buildTimeline(won, next, ctx).map((c) => c.kind)).toEqual([
      'walk',
      'encounter',
      'appear',
    ])
    const gate = toBossGate(done, ctx)
    const boss = act(gate, { type: 'advance' }, ctx)
    expect(buildTimeline(gate, boss, ctx).map((c) => c.kind)).toEqual([
      'walkBoss',
      'lair',
      'bossAppear',
    ])
  })

  it('正解：〇 → こうげきと効果抜群を同時に出す → 弱点判明 → 相手の攻撃（交代制）', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const answered = answerRight(asked, ctx)
    const cues = buildTimeline(asked, answered, ctx)
    expect(cues.map((c) => c.kind)).toEqual([
      'correct',
      'attack',
      'weaknessRevealed',
      'enemyAttack',
    ])
    const hpBefore = battleOf(asked).enemyHp
    expect(cues[0]?.enemyHp).toBe(hpBefore)
    expect(cues[1]?.enemyHp).toBe(hpBefore)
    expect(cues[1]?.attack?.weakness).toBe(true)
    expect(cues[1]?.attack?.hits[0]?.enemyHp).toBe(battleOf(answered).enemyHp)
    expect(cues[2]?.enemyHp).toBe(battleOf(answered).enemyHp)
    expect(cues[1]?.amount).toBe(hpBefore - battleOf(answered).enemyHp)
  })

  it('仲間の連撃を1つの cue にまとめ、敵の HP は1匹ぶんずつ減る', () => {
    const party = [FIRST_COMPANION, 'mokomoko-forest', 'donguri-forest']
    const entered = enter(veteran(0, party))
    // 1回では倒れないよう、敵の HP を多くしておく
    const run = runOf(entered)
    const battle = battleOf(entered)
    const roomy: Save = { ...entered, run: { ...run, battle: { ...battle, enemyHp: 99 } } }
    const asked = choose(roomy, ctx, 'ikimono')
    const answered = answerRight(asked, ctx)
    const cues = buildTimeline(asked, answered, ctx)
    const attacks = cues.filter((c) => c.kind === 'attack' || c.kind === 'attackNext')
    expect(attacks).toHaveLength(1)
    const attack = attacks[0]?.attack
    const hits = attack?.hits ?? []
    expect(attack?.durationMs).toBe(3144)
    expect(attack?.totalMs).toBe(2268)
    expect(attack?.initialHp).toBe(99)
    expect(hits.map((h) => h.impactMs)).toEqual([456, 1128, 1800])
    const fast = buildTimeline(asked, answered, ctx, true).find((c) => c.attack)?.attack
    expect(fast?.hits.map((h) => h.impactMs)).toEqual([228, 564, 900])
    expect(fast?.durationMs).toBe(1572)
    expect(fast?.total).toBe(attack?.total)
    expect(hits.map((c) => c.attacker)).toEqual(party)
    expect(hits.every((c) => c.attackStyle === 'strike')).toBe(true)
    const total = hits.reduce((sum, c) => sum + (c.amount ?? 0), 0)
    expect(total).toBe(battleOf(asked).enemyHp - battleOf(answered).enemyHp)
    expect(attack?.total).toBe(total)
    expect(attacks[0]?.amount).toBe(total)
    expect(hits.at(-1)?.enemyHp).toBe(battleOf(answered).enemyHp)
  })

  it('倒し切ったら、残りの子の攻撃は出さない（M19 の N17）', () => {
    const party = [FIRST_COMPANION, 'mokomoko-forest', 'donguri-forest']
    const entered = enter(veteran(0, party))
    const run = runOf(entered)
    const battle = battleOf(entered)
    const last: Save = { ...entered, run: { ...run, battle: { ...battle, enemyHp: 1 } } }
    const asked = choose(last, ctx, 'ikimono')
    const cues = buildTimeline(asked, answerRight(asked, ctx), ctx)
    const attack = cues.find((c) => c.kind === 'attack')?.attack
    expect(attack?.hits).toHaveLength(1)
    expect(attack?.hits[0]?.enemyHp).toBe(0)
    expect(attack?.total).toBe(attack?.hits[0]?.amount)
    expect(attack?.durationMs).toBe(1560)
    const fast = buildTimeline(asked, answerRight(asked, ctx), ctx, true)
    expect(fast.find((c) => c.attack)?.attack?.durationMs).toBe(780)
  })

  it.each([
    ['kumagon', '{腕|うで}', '{大暴|おおあば}れ', 800],
    ['oodakon', 'ひれ', '{大波|おおなみ}', 1000],
    ['shishiou', '{息|いき}', '{炎|ほのお}', 870],
    ['kabaron', '{大|おお}きく {足|あし}を {踏|ふ}み{鳴|な}らした', '{地響|じひび}き', 820],
    ['yukiosa', 'マントを {大|おお}きく {翻|ひるがえ}した', '{吹雪|ふぶき}おろし', 980],
    [
      'mikeondo',
      '{扇子|せんす}を {広|ひろ}げると、{鈴|すず}が しゃらん',
      '{鈴|すず}{振|ふ}り {大|おお}{踊|おど}り',
      920,
    ],
    ['takumin', 'ハンマーを {高|たか}く {振|ふ}り{上|あ}げた', 'ハンマー {連打|れんだ}', 850],
    [
      'tenmon',
      '{首|くび}を {高|たか}く {上|あ}げ、{角|つの}の {星|ほし}を {光|ひか}らせた',
      '{流|なが}れ{星|ぼし}の {雨|あめ}',
      1000,
    ],
    ['shokan', '{大|おお}きな {本|ほん}を ばさりと {開|ひら}いた', 'ページの {嵐|あらし}', 940],
    [
      'gouen',
      '{五本|ごほん}の しっぽが {一斉|いっせい}に {燃|も}え{上|あ}がった',
      '{五|いつ}つ{火|び}の {舞|まい}',
      950,
    ],
    ['tamategame', '{海水|かいすい}を ぐっと {引|ひ}き{寄|よ}せた', '{大渦潮|おおうずしお}', 1000],
    [
      'nikoperi',
      'くちばしの {袋|ふくろ}を ぷくっと {膨|ふく}らませた',
      'おもちゃの {雨|あめ}',
      950,
    ],
    [
      'amatsubasa',
      '{両翼|りょうよく}を いっぱいに {広|ひろ}げた',
      '{雲|くも}を {吹|ふ}き{飛|と}ばす {大風|おおかぜ}',
      980,
    ],
    [
      'shizukazuno',
      '{額|ひたい}の {宝石|ほうせき}に {光|ひかり}が {集|あつ}まる',
      '{氷|こおり}の {嵐|あらし}',
      990,
    ],
    ['shizumori', '{翼|つばさ}が ざわざわと {鳴|な}りだした', '{木|こ}の{葉|は}の {渦|うず}', 960],
  ] as const)(
    '%sの全体攻撃：予告と技名、専用の絵の打点でHPが減る',
    (baseId, warning, attack, hit) => {
      const content = fixtureContent('full')
      const sweepCtx = createGameContext(
        {
          ...content,
          monsters: content.monsters.map((m) =>
            m.id === 'kumagon-forest' ? { ...m, baseId, sweep: true } : m,
          ),
        },
        BALANCE,
      )
      const gate = toBossGate(veteran(), sweepCtx)
      const boss = act(gate, { type: 'advance' }, sweepCtx)
      const withTurns = (turns: number): Save => {
        const run = runOf(boss)
        return { ...boss, run: { ...run, battle: { ...battleOf(boss), enemyTurns: turns } } }
      }
      const every = BALANCE.bossSweep.every
      const warnAsked = choose(withTurns(every - 2), sweepCtx)
      const warn = buildTimeline(warnAsked, answerWrong(warnAsked, sweepCtx), sweepCtx)
      expect(warn.map((c) => c.kind)).toContain('sweepWarning')
      expect(warn.find((c) => c.kind === 'sweepWarning')?.text).toContain(warning)
      const sweepAsked = choose(withTurns(every - 1), sweepCtx)
      const sweep = buildTimeline(sweepAsked, answerWrong(sweepAsked, sweepCtx), sweepCtx)
      const guarded = {
        ...sweepAsked,
        run: { ...runOf(sweepAsked), battle: { ...battleOf(sweepAsked), shield: true } },
      }
      const block = buildTimeline(guarded, answerWrong(guarded, sweepCtx), sweepCtx).find(
        (c) => c.kind === 'shieldBlock',
      )
      expect(block?.blockedSweep).toBe(true)
      expect(block?.targets).toEqual(sweep.find((c) => c.kind === 'sweep')?.targets)
      expect(sweep.find((c) => c.kind === 'sweep')?.text).toContain(attack)
      const impact = sweep.find((c) => c.kind === 'sweep')
      expect(impact?.enemyHitMs).toBe(hit)
      expect(impact?.beforeImpact?.map((m) => m.hp)).toEqual(
        hit ? runOf(sweepAsked).members.map((m) => m.hp) : undefined,
      )
      expect(block?.enemyHitMs).toBeUndefined()
      expect(block?.beforeImpact).toBeUndefined()
    },
  )

  it('魔王の星の矢、ためてからの竜王のこぶし、予告つきの全体技の順と命中時刻', () => {
    const content = fixtureContent('full')
    const castle = createGameContext(
      {
        ...content,
        monsters: content.monsters.map((m) =>
          m.id === 'kumagon-forest'
            ? { ...m, baseId: 'maou', name: '{魔王|まおう}', sweep: true, charge: true }
            : m,
        ),
      },
      { ...BALANCE, enemyDamageSpread: 0 },
    )
    const party = [FIRST_COMPANION, 'mokomoko-forest', 'donguri-forest']
    const gate = toBossGate(veteran(5000, party), castle)
    let save = act(gate, { type: 'advance' }, castle)
    const turn = () => {
      const asked = choose(save, castle)
      const answered = answerWrong(asked, castle)
      save = act(answered, { type: 'next' }, castle)
      const cues = buildTimeline(asked, answered, castle)
      for (const cue of cues) {
        if (cue.effect === 'memberHit') {
          expect(cue.enemyHitMs).toBe(cue.kind === 'enemyStrong' ? 820 : 550)
          expect(enemyImpact(cue)).toBe(cue.kind === 'enemyStrong' ? 984 : 660)
          expect(cue.beforeImpact).toEqual(runOf(asked).members)
          expect(cue.members).toEqual(runOf(answered).members)
        } else {
          expect(cue.enemyHitMs).toBeUndefined()
          expect(cue.beforeImpact).toBeUndefined()
        }
      }
      for (const cue of buildTimeline(asked, answered, castle, true)) {
        if (cue.effect === 'memberHit')
          expect(enemyImpact(cue)).toBe(cue.kind === 'enemyStrong' ? 492 : 330)
      }
      return cues
    }
    const arrow = turn().find((c) => c.kind === 'enemyAttack')
    expect(arrow?.text).toContain('{星|ほし}の {矢|や}')
    expect(arrow?.targets).toHaveLength(1)
    expect(turn().find((c) => c.kind === 'enemyAttack')?.text).toBe(arrow?.text)
    expect(turn().find((c) => c.kind === 'enemyCharge')?.text).toContain(
      '{拳|こぶし}に {力|ちから}',
    )
    const fist = turn().find((c) => c.kind === 'enemyStrong')
    expect(fist?.text).toContain('{竜王|りゅうおう}の こぶし')
    expect(fist?.amount).toBe((arrow?.amount ?? 0) * BALANCE.bossCharge.multiplier)
    expect(turn().some((c) => c.kind === 'sweepWarning')).toBe(true)
    const sweep = turn().find((c) => c.kind === 'sweep')
    expect(sweep?.text).toContain('{星|ほし}を ゆらす {一撃|いちげき}')
    expect(sweep?.targets).toEqual(party)
    save = { ...save, run: { ...runOf(save), battle: { ...battleOf(save), shield: true } } }
    turn()
    expect(turn().map((c) => c.kind)).toContain('shieldBlock')
  })

  it('弱点の欄は「じゃくてんは …！」の cue で判明に変わる（それより前の cue では「？」のまま）', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const cues = buildTimeline(asked, answerRight(asked, ctx), ctx)
    expect(cues.map((c) => c.weaknessKnown)).toEqual([false, false, true, true])
    // コンボは正解の cue から増える
    expect(cues[0]?.combo).toBe(1)
  })

  it('旧履歴の攻撃量はそのまま再生し、敵の得意の知らせは出さない', () => {
    const before = enter()
    const after: Save = {
      ...before,
      events: [
        {
          type: 'playerAttack',
          kind: 'normal',
          by: null,
          weakness: false,
          favorite: false,
          resisted: true,
          damage: 1,
          hits: [{ by: FIRST_COMPANION, favorite: false, damage: 1 }],
          enemyHpAfter: battleOf(before).enemyHp - 1,
          finishing: false,
        },
        { type: 'favoriteRevealed', by: 'answer' },
      ],
    }
    const cues = buildTimeline(before, after, ctx)
    expect(cues.map((c) => c.kind)).toEqual(['attack'])
    expect(cues[0]?.amount).toBe(1)
  })

  it('不正解でコンボが途切れても、cue は出さない（戦闘中はコンボの数字を出さない。M9 の D13）', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const withCombo: Save = { ...asked, run: { ...runOf(asked), combo: 3 } }
    const cues = buildTimeline(withCombo, answerWrong(withCombo, ctx), ctx)
    expect(cues.map((c) => c.kind)).toEqual(['wrong', 'enemyAttack'])
  })

  it('コンボの ほめる表示は、しきい値の正解の cue にだけ付く（M9 の D13）', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const withCombo = (combo: number): Save => ({ ...asked, run: { ...runOf(asked), combo } })
    const praiseAfter = (combo: number) =>
      buildTimeline(withCombo(combo), answerRight(withCombo(combo), ctx), ctx)[0]?.praise
    expect(praiseAfter(1)).toBeNull()
    expect(praiseAfter(2)).toBe(3)
    expect(praiseAfter(4)).toBe(5)
    expect(praiseAfter(9)).toBe(10)
    expect(praiseAfter(14)).toBe(15)
    expect(praiseAfter(12)).toBeNull()
  })

  it('攻撃の cue は攻撃の種類を持ち、見出しの cue は文字送りしない（M9 の D3・D5）', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const cues = buildTimeline(asked, answerRight(asked, ctx), ctx)
    expect(cues.find((c) => c.kind === 'attack')?.attackKind).toBe('normal')
    expect(cues.find((c) => c.kind === 'correct')?.typed).toBe(false)
    expect(cues.find((c) => c.kind === 'attack')?.typed).toBe(false)
    expect(cues.find((c) => c.kind === 'enemyAttack')?.typed).toBe(true)
  })

  it.each([false, true])('敵の通常攻撃とため攻撃は着弾まで気絶前のHPを保つ（倍速 %s）', (fast) => {
    const save = withMembersHp(enter(), 1)
    for (const charging of [false, true]) {
      const run = { ...runOf(save), battle: { ...battleOf(save), charging } }
      const asked = choose({ ...save, run }, ctx)
      const answered = answerWrong(asked, ctx)
      const hit = buildTimeline(asked, answered, ctx, fast).find((c) => c.effect === 'memberHit')
      if (!hit) throw new Error('攻撃がありません')
      expect(hit.kind).toBe(charging ? 'enemyStrong' : 'enemyAttack')
      expect(enemyImpact(hit)).toBe(fast ? 150 : 300)
      expect(hit.beforeImpact?.[0]?.hp).toBe(1)
      expect(hit.members[0]?.hp).toBe(0)
    }
  })

  it('不正解：× → てきの こうげき（ねらわれた子を揺らす）', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const answered = answerWrong(asked, ctx)
    const cues = buildTimeline(asked, answered, ctx)
    expect(cues.map((c) => c.kind)).toEqual(['wrong', 'enemyAttack'])
    expect(cues[0]?.members).toEqual(runOf(asked).members)
    expect(cues[1]?.members.map((m) => m.hp)).toEqual(runOf(answered).members.map((m) => m.hp))
    expect(cues[1]?.effect).toBe('memberHit')
    expect(cues[1]?.targets).toEqual([FIRST_COMPANION])
  })

  it('仲間が気絶すると「きぜつ」の cue、全員 気絶なら「次へ」で負けの cue（M19 の D5）', () => {
    const asked = choose(withMembersHp(enter(), 1), ctx)
    const answered = answerWrong(asked, ctx)
    expect(buildTimeline(asked, answered, ctx).map((c) => c.kind)).toEqual([
      'wrong',
      'enemyAttack',
      'fainted',
    ])
    const lost = act(answered, { type: 'next' }, ctx)
    expect(battleOf(lost).phase).toBe('lost')
    expect(buildTimeline(answered, lost, ctx).map((c) => c.kind)).toEqual(['playerDefeated'])
  })

  it('いやし：仲間の HP が増える', () => {
    const asked = choose(withMembersHp(enter(), 2), ctx, 'ikimono')
    const healed = act(asked, { type: 'castSpell', spell: 'iyashi' }, ctx)
    const cues = buildTimeline(asked, healed, ctx)
    expect(cues.map((c) => c.kind)).toEqual(['heal'])
    expect(cues[0]?.iso?.event.spell).toBe('iyashi')
    expect(cues[0]?.iso?.members).toEqual(runOf(asked).members)
    expect(cues[0]?.members.map((m) => m.hp)).toEqual(runOf(healed).members.map((m) => m.hp))
    expect(runOf(healed).members[0]?.hp ?? 0).toBeGreaterThan(2)
  })

  it('結果表示の「つぎへ」で次のターンに進むだけなら、cue はない', () => {
    const asked = choose(enter(), ctx, 'ikimono')
    const answered = answerWrong(asked, ctx)
    const next = act(answered, { type: 'next' }, ctx)
    expect(buildTimeline(answered, next, ctx)).toEqual([])
  })

  it('知恵比べ：正解は「あと ○問」、敵の番はない。3問目で「まいった」、次へで「なかまに なった」だけ（M19 の D9）', () => {
    let s = enter(fresh())
    expect(battleOf(s).isTutorial).toBe(true)
    const kinds: string[][] = []
    for (let i = 0; i < 3; i++) {
      // 抽選順に依存せず、2問目で初めて弱点に正解する。
      const genre =
        i === 1 ? 'ikimono' : battleOf(s).genreOptions.find((o) => o.genre !== 'ikimono')?.genre
      const asked = choose(s, ctx, genre)
      s = answerRight(asked, ctx)
      kinds.push(buildTimeline(asked, s, ctx).map((c) => c.kind))
      if (i < 2) s = act(s, { type: 'next' }, ctx)
    }
    expect(kinds).toEqual([
      ['correct', 'tutorialPoint'],
      ['correct', 'tutorialPoint', 'weaknessRevealed'],
      ['correct', 'tutorialGiveUp'],
    ])
    const won = act(s, { type: 'next' }, ctx)
    expect(won.events.some((e) => e.type === 'companionJoined')).toBe(true)
    const cues = buildTimeline(s, won, ctx)
    expect(cues.map((c) => c.kind)).toEqual(['joined'])
    expect(cues[0]?.members.map((m) => m.id)).toEqual([FIRST_COMPANION])
  })

  it('ザコに勝ったら演出はない（結果はメッセージ欄にまとめて出す。D31・10.10）', () => {
    const before = finishingBlow(enter(veteran((ctx.balance.expTable[1] ?? 0) - 1)))
    const won = act(before, { type: 'next' }, ctx)
    expect(won.events.map((e) => e.type)).toContain('levelUp')
    expect(buildTimeline(before, won, ctx)).toEqual([])
  })

  it('ボスに勝った後の［次へ］では、演出はない（勝った瞬間は、とどめの結果表示の BossWin。後はクリアの画面に任せる）', () => {
    const start = enter(veteran((ctx.balance.expTable[1] ?? 0) - 1))
    const asBoss: Save = {
      ...start,
      run: { ...runOf(start), battle: { ...battleOf(start), isBoss: true } },
    }
    const before = finishingBlow(asBoss)
    const won = act(before, { type: 'next' }, ctx)
    // 経験値・レベルアップ・説明文・残りは出さない（クリアの画面に並べて出す）
    expect(buildTimeline(before, won, ctx)).toEqual([])
  })
})

describe('M27 の知らせ：ほしよみ は ためた子の技の名前で、えらびぼし は替えた前後のジャンルで（M27 の D2・D3）', () => {
  it('ほしよみ：使ったとき・正解で ため が効いたとき・まちがえて消えたとき', () => {
    const content = fixtureContent('full')
    const starCtx = createGameContext(
      {
        ...content,
        monsters: content.monsters.map((m) =>
          m.id === FIRST_COMPANION ? { ...m, skill: 'starRead' as const } : m,
        ),
      },
      BALANCE,
    )
    const entered = enterArea(veteran(), starCtx, 7)
    const run = runOf(entered)
    const ready: Save = {
      ...entered,
      run: { ...run, members: run.members.map((m) => ({ ...m, cooldown: 0 })) },
    }
    const used = act(ready, { type: 'useSkill', companionId: FIRST_COMPANION }, starCtx)
    const skill = buildTimeline(ready, used, starCtx).find((c) => c.kind === 'skill')
    expect(skill?.iso).toBeUndefined()
    expect(skill?.text).toContain('{星|ほし}{読|よ}み')
    const asked = choose(used, starCtx)
    const hit = answerRight(asked, starCtx)
    const prepared = buildTimeline(asked, hit, starCtx).find((c) => c.kind === 'preparedHit')
    expect(prepared?.text).toContain('{星|ほし}{読|よ}み')
    expect(prepared?.text).not.toContain('{星|ほし}{上|あ}げ')
    const missed = answerWrong(asked, starCtx)
    const lost = buildTimeline(asked, missed, starCtx).find((c) => c.kind === 'preparedLost')
    expect(lost?.text).toContain('{星|ほし}{読|よ}み')
  })

  it('えらびぼし：「○○を △△に 替えた」', () => {
    const v = veteran()
    const save = enter({
      ...v,
      progress: { ...v.progress, clearedAreaIds: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] },
    })
    const options = battleOf(save).genreOptions
    const index = options.findIndex((_, i) => i !== battleOf(save).shuffleIndex)
    const from = options[index]?.genre
    const genre = ctx.index.availableGenres.find((g) => !options.some((o) => o.genre === g))
    if (from === undefined || genre === undefined) throw new Error('前提が合いません')
    const used = act(save, { type: 'castSpell', spell: 'erabiboshi', index, genre }, ctx)
    const cues = buildTimeline(save, used, ctx)
    expect(cues.map((c) => c.kind)).toEqual(['erabiboshi'])
    const names = { from: genreLabel(from), genre: genreLabel(genre) }
    expect(cues[0]?.text).toContain(names.from)
    expect(cues[0]?.text).toContain(names.genre)
  })
})

/** ジャンルの名前（ふりがな記法つき） */
function genreLabel(genre: keyof typeof GENRE_TEXT): string {
  return say(GENRE_TEXT[genre].name)
}

describe('火山の技の演出（M29）', () => {
  it('わけあいの知らせと同時に2匹のHPを動かす', () => {
    const player = veteran(0, [FIRST_COMPANION, 'mokomoko-forest'])
    const before = enter({
      ...player,
      progress: {
        ...player.progress,
        clearedAreaIds: Array.from({ length: 10 }, (_, i) => `area${i}`),
      },
    })
    const run = runOf(before)
    const hurt = {
      ...before,
      run: {
        ...run,
        members: run.members.map((m) => ({ ...m, hp: m.id === FIRST_COMPANION ? 5 : 19 })),
      },
    }
    const used = act(hurt, { type: 'castSpell', spell: 'wakeai' }, ctx)
    const cues = buildTimeline(hurt, used, ctx)
    expect(cues.map((c) => c.kind)).toEqual(['wakeai'])
    expect(cues[0]?.members.map((m) => m.hp)).toEqual([12, 12])
  })

  it('3倍の攻撃に技の名前「ほんき」を出す', () => {
    const content = fixtureContent('full')
    const game = createGameContext(
      {
        ...content,
        monsters: content.monsters.map((m) =>
          m.id === FIRST_COMPANION ? { ...m, skill: 'honki' } : m,
        ),
      },
      BALANCE,
    )
    const before = enterArea(veteran(), game)
    const run = runOf(before)
    const ready = {
      ...before,
      run: { ...run, members: run.members.map((m) => ({ ...m, cooldown: 0 })) },
    }
    const question = choose(
      act(ready, { type: 'useSkill', companionId: FIRST_COMPANION }, game),
      game,
    )
    const cues = buildTimeline(question, answerRight(question, game), game)
    expect(cues.find((c) => c.kind === 'preparedHit')?.text).toContain('{本気|ほんき}')
  })
})
