// 戦闘画面の見え方（M3 の 2.4・2.5・C10、M19 の D11・D12）

import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import {
  act,
  answerRight,
  answerWrong,
  battleOf,
  choose,
  enter as enterArea,
  FIRST_COMPANION,
  fresh,
  runOf,
  veteran as veteranSave,
} from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { enemyStats } from '../../game/enemy.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { SKILL_BATTLE } from '../../text/partySkills.ts'
import { battleView, memberChip, UI_TIP, visibleTipIds, wakeaiView } from './battleView.ts'

it('満タンの技は今の場面で使えるときだけ「使える」。かばう予告を優先する', () => {
  const m = { state: 'ready', usable: false } as const
  expect(memberChip(m, 0, false)).toBe(say(BATTLE.memberFull))
  expect(memberChip({ ...m, usable: true }, 0, false)).toBe(say(BATTLE.memberReady))
  expect(memberChip(m, 1, false)).toBe('')
  expect(memberChip({ ...m, state: 'covering' }, 0, true)).toBe(say(BATTLE.coverAllLabel))
})

const ctx = fixtureContext('full')

/** 2匹目の仲間（モコモコ。得意は さんすう、スキルは かばう） */
const SECOND = 'mokomoko-forest'

function enter(save: Save = fresh()): Save {
  return enterArea(save, ctx, 3)
}

/** 知恵比べを終えたプレイヤー（キノコン、経験値 exp）。seenTips は既定で T4（★の意味）を見た後 */
function veteran(exp = 0, seenTips: string[] = [UI_TIP.starMeaning]): Save {
  const save = veteranSave(exp)
  return { ...save, tutorial: { ...save.tutorial, seenTips } }
}

/** ぬしを clears 回 倒した（いその スキルを覚える数）プレイヤー */
function withClears(save: Save, clears: number): Save {
  const cleared = ['forest', 'cave', 'ruins'].slice(0, clears)
  return { ...save, progress: { ...save.progress, clearedAreaIds: cleared } }
}

function withRun(save: Save, patch: Partial<NonNullable<Save['run']>>): Save {
  return { ...save, run: { ...runOf(save), ...patch } }
}

/** つれている子の HP・待ちを書き換える（id ごと） */
function withMembers(save: Save, patch: Record<string, { hp?: number; cooldown?: number }>): Save {
  const run = runOf(save)
  return withRun(save, { members: run.members.map((m) => ({ ...m, ...patch[m.id] })) })
}

/** 森の1体目（種 7。モコモコ、弱点 ikimono）。知恵比べの後で、弱点のジャンルが最初の候補に出る */
const WEAKNESS = 'ikimono'
function enterWeakness(): Save {
  return enterArea(veteran(), ctx, 7)
}

/** 弱点のジャンルを候補の先頭に入れる（候補の並びは乱数で決まるため） */
function withWeaknessOption(save: Save): Save {
  const battle = battleOf(save)
  return withRun(save, {
    battle: {
      ...battle,
      genreOptions: [
        { genre: WEAKNESS },
        ...battle.genreOptions.filter((o) => o.genre !== WEAKNESS),
      ],
    },
  })
}

function view(save: Save, c = ctx) {
  const v = battleView(save, c)
  if (v === null) throw new Error('戦闘中ではありません')
  return v
}

describe('海の底の神殿の技', () => {
  it('潮の合図の発動前に、対象と発動後の待ちが分かる', () => {
    const base = veteranSave(0, [FIRST_COMPANION, SECOND])
    const save = withMembers(
      enter({
        ...base,
        progress: {
          ...base.progress,
          clearedAreaIds: Array.from({ length: 11 }, (_, i) => String(i)),
        },
      }),
      { [FIRST_COMPANION]: { cooldown: 1 }, [SECOND]: { cooldown: 0 } },
    )
    const spell = (s: Save) => view(s).spells.find((x) => x.spell === 'shionoaizu')
    expect(spell(save)).toMatchObject({
      castable: true,
      perStage: true,
      changes: [{ key: FIRST_COMPANION, to: say(SKILL_BATTLE.allyChange, { from: 1, to: 0 }) }],
    })
    const used = act(save, { type: 'castSpell', spell: 'shionoaizu' }, ctx)
    expect(spell(used)).toMatchObject({
      castable: false,
      reason: say(SKILL_BATTLE.reasonUsedThisStage),
    })
    expect(view(used).members[0]?.usable).toBe(true)
  })

  it('波の壁は全体攻撃で肩代わりせず、顔の下に残り回数を出す', () => {
    const game = createGameContext(
      {
        ...ctx.content,
        monsters: ctx.content.monsters.map((m) =>
          m.id === FIRST_COMPANION ? { ...m, skill: 'waveWall' } : m,
        ),
      },
      BALANCE,
    )
    const base = enterArea(veteran(), game)
    const ready = withMembers(base, { [FIRST_COMPANION]: { cooldown: 0 } })
    const used = act(ready, { type: 'useSkill', companionId: FIRST_COMPANION }, game)
    const result = view(used, game)
    expect(result.coverBy).toBeNull()
    const member = result.members[0]
    if (!member) throw new Error('仲間がいない')
    expect(memberChip(member, member.need, true)).toBe(say(SKILL_BATTLE.waveWallChip, { n: 2 }))
  })
})

describe('知恵比べの台本（D25・M19 の D9）', () => {
  it('T1：ジャンル選択で、弱点のジャンルを光らせて案内する', () => {
    const v = view(enter())
    expect(v.bubble?.id).toBe('tutorialChooseWeakness')
    expect(v.highlight).toEqual({ genre: 'ikimono' })
  })

  it('T1：弱点のジャンルが候補にないときは出さない', () => {
    const save = enter()
    const b = battleOf(save)
    const noWeakness = withRun(save, {
      battle: { ...b, genreOptions: b.genreOptions.filter((o) => o.genre !== 'ikimono') },
    })
    expect(view(noWeakness).bubble?.id).not.toBe('tutorialChooseWeakness')
  })

  it('T2：1問目の出題中は「せいかい すると こうげき！」を敵の欄に出す', () => {
    const v = view(choose(enter(), ctx, 'ikimono'))
    expect(v.bubble?.id).toBe('tutorialCorrectAttacks')
    expect(v.bubble?.place).toBe('enemy')
  })

  it('知恵比べでは、敵の HP の代わりに「あと ○問」。仲間も いその スキルもない', () => {
    const v = view(enter())
    expect(v.tutorialLeft).toBe(BALANCE.tutorial.correctToWin)
    expect(v.enemyMaxHp).toBe(BALANCE.tutorial.correctToWin)
    expect(v.members).toEqual([])
    expect(v.spells).toEqual([])
    expect(v.danger).toBe(false)
    const after = view(answerRight(choose(enter(), ctx, 'ikimono'), ctx))
    expect(after.tutorialLeft).toBe(BALANCE.tutorial.correctToWin - 1)
  })

  it('知恵比べでは、弱点に正解しても攻撃がない（ダメージの代わりに「あと ○問」）ので T3 は出さない', () => {
    const v = view(answerRight(choose(enter(), ctx, 'ikimono'), ctx))
    expect(v.result?.correct).toBe(true)
    expect(v.result?.attack).toBeNull()
    expect(v.bubble?.id).not.toBe('tutorialWeaknessDouble')
  })

  it('T3：弱点に正解した結果表示で弱点の欄を光らせ、1回見たら（seenTips に記録されたら）、もう出さない', () => {
    const answered = answerRight(choose(enterWeakness(), ctx, WEAKNESS), ctx)
    const first = view(answered)
    expect(first.bubble?.id).toBe('tutorialWeaknessDouble')
    expect(first.highlight).toBe('weaknessField')
    expect(first.result?.attack?.weakness).toBe(true)
    expect(visibleTipIds(answered, ctx)).toEqual([UI_TIP.weaknessDouble])
    // 画面では reducer が、次の有効な操作のときに記録する（D24）
    const marked: Save = {
      ...answered,
      tutorial: {
        ...answered.tutorial,
        seenTips: [...answered.tutorial.seenTips, UI_TIP.weaknessDouble],
      },
    }
    const second = withWeaknessOption(act(marked, { type: 'next' }, ctx))
    const v = view(answerRight(choose(second, ctx, WEAKNESS), ctx))
    expect(v.result?.attack?.weakness).toBe(true)
    expect(v.bubble?.id).not.toBe('tutorialWeaknessDouble')
  })

  it('T3：知恵比べで弱点に当てなかった子にも、後の戦闘のはじめての弱点への正解で出す', () => {
    const entered = enter(veteran(0, []))
    const battle = battleOf(entered)
    expect(battle.isTutorial).toBe(false)
    const weakness = ctx.index.monsterById.get(battle.monsterId)?.weakness
    if (weakness === undefined) throw new Error('モンスターがいません')
    // 弱点のジャンルを候補に入れて選ぶ（候補の並びは乱数で決まるため）
    const withWeakness = withRun(entered, {
      battle: {
        ...battle,
        genreOptions: [
          { genre: weakness },
          ...battle.genreOptions.filter((o) => o.genre !== weakness),
        ],
      },
    })
    const v = view(answerRight(choose(withWeakness, ctx, weakness), ctx))
    expect(v.result?.attack?.weakness).toBe(true)
    expect(v.bubble?.id).toBe('tutorialWeaknessDouble')
  })
})

describe('吹き出しの優先順位', () => {
  it('危険時の案内がいちばん先。いやし を光らせ、危ない子の HP を赤く', () => {
    const v = view(withMembers(enter(veteran()), { [FIRST_COMPANION]: { hp: 1 } }))
    expect(v.danger).toBe(true)
    expect(v.members[0]?.danger).toBe(true)
    expect(v.bubble?.id).toBe('danger')
    expect(v.highlight).toBe('spells')
    expect(v.glowSpell).toBe('iyashi')
  })

  it('満タンの子だけが危険なら、別の子のために いやし を使えても勧めない', () => {
    // 敵の一撃は最大24。キノコンは満タンの24、モコモコは29/30で安全
    const strong = createGameContext(
      { ...ctx.content, monsters: ctx.content.monsters.map((m) => ({ ...m, attack: 20 })) },
      BALANCE,
    )
    const save = enterArea(veteranSave(0, [FIRST_COMPANION, SECOND]), strong, 3)
    const v = view(withMembers(save, { [SECOND]: { hp: 29 } }), strong)
    expect(v.danger).toBe(true)
    expect(v.members[0]).toMatchObject({ hp: 24, maxHp: 24, danger: true })
    expect(v.members[1]).toMatchObject({ hp: 29, maxHp: 30, danger: false })
    expect(v.spells.find((s) => s.spell === 'iyashi')?.castable).toBe(true)
    expect(v.bubble).toBeNull()
    expect(v.highlight).toBeNull()
    expect(v.glowSpell).toBeNull()
    // 満タンの子と、回復できる危険な子が混在するときは勧める
    const hurt = view(withMembers(save, { [SECOND]: { hp: 24 } }), strong)
    expect(hurt.glowSpell).toBe('iyashi')
  })

  it('いやし が待ちのときの危険時の案内は、いやしを勧めない（M19 の D6）', () => {
    const hurt = withMembers(enter(veteran()), { [FIRST_COMPANION]: { hp: 1 } })
    const v = view(withRun(hurt, { spellCooldowns: { iyashi: 3 } }))
    expect(v.bubble).toBeNull()
    expect(v.highlight).toBeNull()
    expect(v.glowSpell).toBeNull()
  })

  it('いやしの説明は、healIntro を step が出した後のジャンル選択で、まだ画面が出していなければ出す', () => {
    // 最大HP 24、回復 9。HP 10 なら むだなく効き、危なくもない
    const base = withMembers(enter(veteran()), { [FIRST_COMPANION]: { hp: 10 } })
    const save: Save = {
      ...base,
      tutorial: { ...base.tutorial, seenTips: [UI_TIP.starMeaning, 'healIntro'] },
    }
    const v = view(save)
    expect(v.bubble?.id).toBe('healIntro')
    expect(v.bubble?.tipId).toBe(UI_TIP.healIntroShown)
    expect(visibleTipIds(save, ctx)).toEqual([UI_TIP.healIntroShown])
    const seen: Save = {
      ...save,
      tutorial: { ...save.tutorial, seenTips: [...save.tutorial.seenTips, UI_TIP.healIntroShown] },
    }
    expect(view(seen).bubble?.id).not.toBe('healIntro')
  })

  it('新しい いその スキルの案内：みやぶる は、弱点が「？」の敵とのジャンル選択で1回だけ', () => {
    const save = enter(veteran())
    const v = view(save)
    expect(v.bubble?.id).toBe('spellHintMiyaburu')
    expect(v.highlight).toBe('spells')
    expect(v.glowSpell).toBe('miyaburu')
    const seen: Save = {
      ...save,
      tutorial: { ...save.tutorial, seenTips: [UI_TIP.starMeaning, UI_TIP.spellHint('miyaburu')] },
    }
    expect(view(seen).bubble).toBeNull()
  })

  it('新しい いその スキルの案内：ふたつけし は、覚えた後の出題中に1回だけ', () => {
    const tips = [UI_TIP.starMeaning, UI_TIP.spellHint('miyaburu')]
    const asked = choose(enter(withClears(veteran(0, tips), 2)), ctx)
    const v = view(asked)
    expect(v.bubble?.id).toBe('spellHintFutatsukeshi')
    expect(v.glowSpell).toBe('futatsukeshi')
  })
})

describe('★の意味（T4。M9 の D9）', () => {
  const preview = createGameContext(ctx.content, { ...BALANCE, starPreview: true })
  const noPreview = createGameContext(ctx.content, { ...BALANCE, starPreview: false })

  it('★の先出しのジャンル選択で、まだ見ていなければ★の意味を出し、★を光らせる', () => {
    const save = enterArea(veteran(0, []), preview, 3)
    const v = view(save, preview)
    expect(v.bubble?.id).toBe('tutorialStarMeaning')
    expect(v.highlight).toBe('stars')
    expect(visibleTipIds(save, preview)).toEqual([UI_TIP.starMeaning])
  })

  it('★の先出しがオフなら出さない。知恵比べでは弱点に正解して T3 を見るまで出さない', () => {
    expect(view(enterArea(veteran(0, []), noPreview, 3), noPreview).bubble?.id).not.toBe(
      'tutorialStarMeaning',
    )
    const tutorial = enterArea(fresh(), preview, 3)
    expect(view(tutorial, preview).bubble?.id).toBe('tutorialChooseWeakness')
    const noWeakness = withRun(tutorial, {
      battle: {
        ...battleOf(tutorial),
        genreOptions: battleOf(tutorial).genreOptions.filter((o) => o.genre !== 'ikimono'),
      },
    })
    expect(view(noWeakness, preview).bubble?.id).not.toBe('tutorialStarMeaning')
    const afterT3: Save = {
      ...tutorial,
      tutorial: { ...tutorial.tutorial, seenTips: [UI_TIP.weaknessDouble] },
    }
    const t4 = withRun(afterT3, { battle: { ...battleOf(afterT3), weaknessHit: true } })
    expect(view(t4, preview).bubble?.id).toBe('tutorialStarMeaning')
  })
})

describe('仲間の顔の欄（M19 の D11・D12）', () => {
  /** みやぶる の案内も見た後 */
  const calm = () => veteran(0, [UI_TIP.starMeaning, UI_TIP.spellHint('miyaburu')])

  it('Lv・HP・得意・スキルと、スキルが貯まるまでの粒', () => {
    const v = view(enter(calm()))
    const m = v.members[0]
    expect(v.members.map((x) => x.id)).toEqual([FIRST_COMPANION])
    expect(m).toMatchObject({ level: 1, fainted: false, danger: false, skill: 'double' })
    expect(m?.hp).toBe(m?.maxHp)
    expect(m?.favorite).toBe(ctx.index.monsterById.get(FIRST_COMPANION)?.favorite)
    // ステージの頭は待ちが満ちていない
    expect(m?.state).toBe('wait')
    expect(m?.usable).toBe(false)
    expect(m?.filled).toBe(0)
    const cooldown = 3 // キノコンの進化前の「2倍」
    expect(m?.need).toBe(cooldown)
    expect(m?.reason).toBe(say(BATTLE.memberWaitNote, { n: cooldown }))
  })

  it('T5 の後継：はじめて スキルが使えるジャンル選択で、技の印の札を押すことを案内する（1回だけ）', () => {
    const save = withMembers(enter(calm()), { [FIRST_COMPANION]: { cooldown: 0 } })
    const v = view(save)
    expect(v.members[0]).toMatchObject({ state: 'ready', usable: true, reason: null })
    expect(v.bubble?.id).toBe('skillFirst')
    expect(visibleTipIds(save, ctx)).toEqual([UI_TIP.skillFirst])
    const seen: Save = {
      ...save,
      tutorial: { ...save.tutorial, seenTips: [...save.tutorial.seenTips, UI_TIP.skillFirst] },
    }
    expect(view(seen).bubble).toBeNull()
  })

  it('仲間が はじめて気絶した後のジャンル選択で、敵の上に1回だけ案内する（M20）', () => {
    const save = withMembers(enter(calm()), { [FIRST_COMPANION]: { hp: 0 } })
    const v = view(save)
    expect(v.members[0]?.fainted).toBe(true)
    expect(v.bubble).toMatchObject({ id: 'faintFirst', place: 'enemy', tipId: UI_TIP.faintFirst })
    const seen: Save = {
      ...save,
      tutorial: { ...save.tutorial, seenTips: [...save.tutorial.seenTips, UI_TIP.faintFirst] },
    }
    expect(view(seen).bubble?.id).not.toBe('faintFirst')
  })

  it('ため（2ばい）は ジャンル選択のときだけ。使うと「ため中」になり、次の正解に乗る', () => {
    const save = withMembers(enter(calm()), { [FIRST_COMPANION]: { cooldown: 0 } })
    const asked = choose(save, ctx)
    expect(view(asked).members[0]).toMatchObject({
      usable: false,
      reason: say(BATTLE.reasonSelectOnly),
    })
    const prepared = act(save, { type: 'useSkill', companionId: FIRST_COMPANION }, ctx)
    const v = view(prepared)
    expect(v.members[0]?.state).toBe('charged')
    expect(v.prepared).toEqual({ kind: 'double', by: FIRST_COMPANION, left: 1, power: 2 })
  })

  it('気絶した子は「きぜつ」。その子の得意は印を付けない', () => {
    const two = veteranSave(0, [FIRST_COMPANION, SECOND])
    const entered = enter({
      ...two,
      tutorial: { ...two.tutorial, seenTips: [UI_TIP.starMeaning, UI_TIP.spellHint('miyaburu')] },
    })
    const favorite = ctx.index.monsterById.get(FIRST_COMPANION)?.favorite
    if (favorite === undefined) throw new Error('モンスターがいません')
    const battle = battleOf(entered)
    const withFavorite = withRun(entered, {
      battle: {
        ...battle,
        genreOptions: [
          { genre: favorite },
          ...battle.genreOptions.filter((o) => o.genre !== favorite),
        ],
      },
    })
    expect(view(withFavorite).genres.find((g) => g.genre === favorite)?.isFavorite).toBe(true)
    const fainted = withMembers(withFavorite, { [FIRST_COMPANION]: { hp: 0 } })
    const v = view(fainted)
    expect(v.members[0]).toMatchObject({
      fainted: true,
      state: 'fainted',
      usable: false,
      reason: say(BATTLE.faintedLabel),
    })
    expect(v.members[1]?.fainted).toBe(false)
    expect(v.genres.find((g) => g.genre === favorite)?.isFavorite).toBe(false)
  })
})

describe('いその スキルのボタン（M19 の D6）', () => {
  it('覚えた スキルだけを並べ、押せない理由を具体的に出す。使うと待ちに入る', () => {
    const save = enter(veteran())
    const v = view(save)
    expect(v.spells.map((s) => s.spell)).toEqual(['iyashi', 'miyaburu'])
    expect(v.spells[0]).toMatchObject({
      castable: false,
      reason: say(BATTLE.reasonHpFull),
      wait: 0,
      waitMax: BALANCE.spells.iyashi.cooldown,
    })
    expect(v.spells[1]).toMatchObject({ castable: true, reason: null })
    const hurt = withMembers(save, { [FIRST_COMPANION]: { hp: 10 } })
    const healed = act(hurt, { type: 'castSpell', spell: 'iyashi' }, ctx)
    expect(view(healed).spells[0]).toMatchObject({
      castable: false,
      wait: BALANCE.spells.iyashi.cooldown,
      reason: say(BATTLE.spellWaitNote, { n: BALANCE.spells.iyashi.cooldown }),
    })
  })

  it('ふたつけしは、ジャンル選択中は「もんだいが でたら つかえる」', () => {
    const v = view(enter(withClears(veteran(), 2)))
    expect(v.spells.find((s) => s.spell === 'futatsukeshi')?.reason).toBe(
      say(BATTLE.reasonQuestionOnly),
    )
  })

  it('弱点だけが判明した敵にも、みやぶるを案内せず、使えない理由を示す', () => {
    const save = enter(veteran())
    const v = view({
      ...save,
      bestiary: {
        [battleOf(save).monsterId]: { status: 'weaknessKnown', defeated: 0, favoriteKnown: false },
      },
    })
    expect(v.bubble?.id).not.toBe('spellHintMiyaburu')
    expect(v.spells.find((s) => s.spell === 'miyaburu')).toMatchObject({
      castable: false,
      reason: say(BATTLE.reasonKnown),
    })
  })
})

describe('ジャンルと選択肢', () => {
  it('判明している弱点のジャンルに印を付ける。★の先出しなら★を持つ', () => {
    const preview = createGameContext(ctx.content, { ...BALANCE, starPreview: true })
    const save = enterArea(fresh(), preview, 3)
    const monster = ctx.index.monsterById.get(battleOf(save).monsterId)
    if (monster === undefined) throw new Error('モンスターがいません')
    const known: Save = {
      ...save,
      bestiary: {
        ...save.bestiary,
        [monster.id]: { status: 'weaknessKnown', defeated: 0, favoriteKnown: true },
      },
    }
    const v = view(known, preview)
    expect(v.weakness).toBe('ikimono')
    expect(v.genres.find((g) => g.genre === 'ikimono')?.isWeakness).toBe(true)
    expect(v.genres.every((g) => g.stars !== null)).toBe(true)
  })

  it('ザコ戦の敵の HP のバーの最大は、難易度の倍率の後の HP', () => {
    const save = enter(veteran())
    const monster = ctx.index.monsterById.get(battleOf(save).monsterId)
    if (monster === undefined) throw new Error('モンスターがいません')
    const v = view(save)
    expect(v.tutorialLeft).toBeNull()
    expect(v.enemyMaxHp).toBe(enemyStats(monster, battleOf(save).difficulty, BALANCE).hp)
  })

  it('不正解の結果表示：正しい選択肢に〇、選んだ選択肢に×', () => {
    const answered = answerWrong(choose(enter(), ctx, 'ikimono'), ctx)
    const v = view(answered)
    expect(v.result?.correct).toBe(false)
    expect(v.choices.filter((c) => c.mark === 'correct')).toHaveLength(1)
    expect(v.choices.filter((c) => c.mark === 'wrong')).toHaveLength(1)
  })
})

describe('みとおし の予告を顔の札に残す（M28）', () => {
  const cast = (save: Save) =>
    withRun(save, { spellCooldowns: { mitooshi: BALANCE.spells.mitooshi.cooldown } })

  it('使っていなければ出さない', () => {
    expect(view(enter(veteran())).foreseen).toBeNull()
  })

  it('使った直後（残りが満タン）は、ねらわれる子と幅を出す。答えて残りが減れば消える', () => {
    const v = view(cast(enter(veteran())))
    expect(v.foreseen?.targetIds.length).toBe(1)
    expect(v.members.map((m) => m.id)).toContain(v.foreseen?.targetIds[0])
    expect(v.foreseen?.low).toBeLessThanOrEqual(v.foreseen?.high ?? 0)
    const later = withRun(enter(veteran()), {
      spellCooldowns: { mitooshi: BALANCE.spells.mitooshi.cooldown - 1 },
    })
    expect(view(later).foreseen).toBeNull()
  })

  it('まもりのたて が立っていれば出さない（吹き出しの「たてで 防げる」と同じ）', () => {
    const save = cast(enter(veteran()))
    const battle = battleOf(save)
    expect(view(withRun(save, { battle: { ...battle, shield: true } })).foreseen).toBeNull()
  })
})

describe('わけあいの確かめ（M29）', () => {
  const ids = [FIRST_COMPANION, SECOND, 'donguri-forest']
  const player = veteranSave(5000, ids)
  const save = withMembers(
    enter({
      ...player,
      progress: {
        ...player.progress,
        clearedAreaIds: Array.from({ length: 10 }, (_, i) => `area${i}`),
      },
    }),
    {
      [FIRST_COMPANION]: { hp: 60 },
      [SECOND]: { hp: 30 },
      'donguri-forest': { hp: 15 },
    },
  )

  it('戦える人数・受け取る側が満タン・HP差の不足を区別する', () => {
    const reason = (s: Save) => view(s).spells.find((x) => x.spell === 'wakeai')?.reason
    const full = enter({ ...player, progress: save.progress })
    expect(reason(full)).toBe(say(BATTLE.reasonHpFull))
    // 最大HPの高い子だけが傷ついているときも、渡す相手は全員満タン
    const max = runOf(full).members.find((m) => m.id === SECOND)?.hp ?? 0
    expect(reason(withMembers(full, { [SECOND]: { hp: max - 1 } }))).toBe(
      say(SKILL_BATTLE.reasonShareFull),
    )
    expect(reason(withMembers(save, { [SECOND]: { hp: 0 }, 'donguri-forest': { hp: 0 } }))).toBe(
      say(SKILL_BATTLE.reasonShareFew),
    )
    for (const hp of [15, 16]) {
      expect(reason(withMembers(save, { [FIRST_COMPANION]: { hp }, [SECOND]: { hp: 0 } }))).toBe(
        say(SKILL_BATTLE.reasonShareClose),
      )
    }
    expect(
      reason(withMembers(save, { [FIRST_COMPANION]: { hp: 17 }, [SECOND]: { hp: 0 } })),
    ).toBeNull()
  })

  it('渡す子・受け取る子は攻撃先に左右されず、3匹のどれでも顔に出た予告を添える', () => {
    const v = view(save)
    for (const targetIds of [[FIRST_COMPANION], [SECOND], ['donguri-forest'], ids]) {
      const confirmed = wakeaiView(save, { ...v, foreseen: { targetIds, low: 7, high: 10 } }, ctx)
      expect(confirmed).toMatchObject({
        amount: 22,
        from: { id: FIRST_COMPANION, hp: 60 },
        to: { id: 'donguri-forest', hp: 15 },
      })
      expect(confirmed?.aims.map((a) => a.id)).toEqual(targetIds)
      expect(confirmed?.aims.map((a) => a.label)).toEqual(
        targetIds.map(() => say(BATTLE.foreseenLabel, { low: 7, high: 10 })),
      )
    }
  })

  it('予告がない、消えた、かばう・ふんばりの札が優先されるときは知らせない', () => {
    for (const s of [save, withRun(save, { spellCooldowns: { mitooshi: 1 } })])
      expect(wakeaiView(s, view(s), ctx)?.aims).toEqual([])
    const v = view(save)
    for (const state of ['covering', 'enduring'] as const) {
      const members = v.members.map((m) => ({ ...m, state }))
      expect(
        wakeaiView(save, { ...v, members, foreseen: { targetIds: ids, low: 7, high: 10 } }, ctx)
          ?.aims,
      ).toEqual([])
    }
    const used = act(save, { type: 'castSpell', spell: 'wakeai' }, ctx)
    expect(wakeaiView(used, view(used), ctx)).toBeNull()
  })
})
