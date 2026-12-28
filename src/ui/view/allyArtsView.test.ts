import { describe, expect, it } from 'vitest'
import { act, battleOf, enter, runOf, toStageClear, veteran } from '../../../tests/fixtures/play.ts'
import { findBareKanji, parseFurigana, toPlainText } from '../../data/furigana.ts'
import { loadContent } from '../../data/load.ts'
import type { Save } from '../../data/saveSchema.ts'
import { at } from '../../game/array.ts'
import { BALANCE } from '../../game/balance.ts'
import { createGameContext } from '../../game/context.ts'
import { companionInfo } from '../../game/party.ts'
import { skillNameOf, skillNoteOf, skillRuleOf } from '../../text/allyArts.ts'
import { countLines, TEXT_LAYOUT } from '../../text/layout.ts'
import { buildTimeline } from '../effects/timeline.ts'
import { battleView, memberChip, preparedNameOf } from './battleView.ts'
import { companionsView } from './companionsView.ts'
import { stageExpText } from './outcomeView.ts'

const ctx = createGameContext(await loadContent(), BALANCE)
const evolved = at(BALANCE.expTable, BALANCE.party.evolveLevel - 1)
const jelly = 'kasakurage-cave'
const mushroom = 'kinokon-forest'
const door = 'shiorin-library'

function ready(ids: string[]): Save {
  const save = enter(veteran(0, ids), ctx)
  const run = runOf(save)
  return { ...save, run: { ...run, members: run.members.map((m) => ({ ...m, cooldown: 0 })) } }
}

describe('仲間の新しい技と画面表示', () => {
  it('全員の進化前後の技名・効果に読みが付き、説明の行数に収まる', () => {
    const errors: string[] = []
    const names = new Set<string>()
    for (const exp of [0, evolved]) {
      const save = veteran(exp, [...ctx.index.rankById.keys()])
      for (const id of ctx.index.rankById.keys()) {
        const info = companionInfo(save, id, ctx)
        if (!info?.art) throw new Error(id)
        const name = skillNameOf(info)
        expect(toPlainText(name)).toBe(info.art.n)
        names.add(info.art.n)
        for (const text of [
          name,
          skillNoteOf(info, BALANCE),
          skillRuleOf(info, BALANCE) ?? '',
          skillNoteOf(info, { ...BALANCE, starPreview: false }),
        ]) {
          const result = parseFurigana(text)
          if (!result.ok || findBareKanji(result.segs).length > 0) errors.push(text)
          const { perLine, maxLines } = text === name ? TEXT_LAYOUT.half : TEXT_LAYOUT.note
          if (countLines(text, perLine, 'furigana') > maxLines) errors.push(text)
        }
      }
    }
    expect(names.size).toBe(46)
    expect([...new Set(errors)]).toEqual([])
  })
  it.each([
    [0, 2],
    [evolved, 3],
  ])('ヤミネコの得意呼びは得意がない場合だけ複数出す（経験値%s）', (exp, amount) => {
    const id = 'yamineko-darkforest'
    const info = companionInfo(veteran(exp, [id]), id, ctx)
    if (!info) throw new Error(id)
    const note = toPlainText(skillNoteOf(info, BALANCE))
    expect(note).toContain(`今 選べる 中に 仲間の 得意が なければ ${amount}つまで ★＋1で 出す`)
    expect(toPlainText(skillRuleOf(info, BALANCE) ?? '')).toContain('得意が 全部 ★5なら 使えない')
    expect(note).toContain('あれば その 中で ★が 一番 少ない 1つだけ ★＋1')
  })
  it.each([
    ['yamaneru-snow', 0, '1匹で＋1、2匹で＋2、3匹で＋3'],
    ['yamaneru-snow', evolved, '1匹で＋2、2匹で＋3、3匹で＋4'],
    ['eimon-seatemple', evolved, '1匹で＋1、2匹で＋2、3匹で＋3'],
    ['haneuma-skytemple', evolved, '1匹で＋3、2匹で＋4、3匹で＋5'],
  ] as const)('連携は得意な仲間の数ごとに合計を示す（%s、経験値%s）', (id, exp, totals) => {
    const info = companionInfo(veteran(exp, [id]), id, ctx)
    if (!info) throw new Error(id)
    expect(toPlainText(skillNoteOf(info, BALANCE))).toContain(totals)
    expect(toPlainText(skillRuleOf(info, BALANCE) ?? '')).toContain('気絶した 仲間は 数えない')
  })

  it.each([
    [0, '2倍'],
    [1, '星上げ'],
  ] as const)(
    'びっくり箱は早読みの対象を先に、抽選結果を発動後に示す（乱数%s）',
    (rngState, name) => {
      const companionId = 'nikoperi-toyland'
      const base = ready([companionId])
      const before = { ...base, run: { ...runOf(base), rngState, spellCooldowns: { iyashi: 5 } } }
      const member = battleView(before, ctx)?.members[0]
      expect(toPlainText(member?.skillName ?? '')).toBe('びっくり箱')
      expect(toPlainText(member?.changes[0]?.to ?? '')).toContain('3問')
      expect(runOf(before).rngState).toBe(rngState)
      const after = act(before, { type: 'useSkill', companionId }, ctx)
      const cue = buildTimeline(before, after, ctx).find((c) => c.kind === 'skill')
      expect(toPlainText(cue?.text ?? '')).toContain(name)
      expect(cue?.prepared).toEqual(battleOf(after).prepared)
      const view = battleView(after, ctx)
      if (!view) throw new Error('戦闘中ではありません')
      expect(toPlainText(preparedNameOf(view.members, view.prepared) ?? '')).toBe(name)
    },
  )
  it('傘のしずくの短縮結果・回復量と、仲よしの最大HP特典を出す', () => {
    const save = ready([jelly, mushroom])
    const run = runOf(save)
    const before: Save = {
      ...save,
      run: {
        ...run,
        spellCooldowns: { mamorinotate: 6, iyashi: 2 },
        spellCuts: { mamorinotate: 1 },
        members: run.members.map((m) => (m.id === mushroom ? { ...m, hp: 1 } : m)),
      },
    }
    const member = battleView(before, ctx)?.members[0]
    expect(toPlainText(member?.skillName ?? '')).toBe('傘のしずく')
    expect(toPlainText(member?.skillRule ?? '')).toContain('合計4問分')
    expect(member?.changes.find((c) => c.key === 'mamorinotate')?.to).toContain('3{問|もん}')
    expect(member?.changes.find((c) => c.key === 'iyashi')?.to).toContain('0{問|もん}')
    expect(member?.changes.find((c) => c.key === mushroom)?.to).toMatch(/^HP ＋[1-9]/)
    const result = act(before, { type: 'useSkill', companionId: jelly }, ctx)
    expect(runOf(result).spellCooldowns.mamorinotate).toBe(3)
    expect(buildTimeline(before, result, ctx).map((c) => c.kind)).toContain('heal')
    const card = companionsView(before, ctx)
      .groups.flatMap((g) => g.cards)
      .find((c) => c.id === jelly)
    expect(card?.bondSteps[1]?.effect.kind).toBe('maxHp')
  })
  it('いそのスキルを早められない理由は、対象なしと同じ問題での使用済みを区別する', () => {
    const save = ready([jelly, 'konmen-festival'])
    const reason = (s: Save) => toPlainText(battleView(s, ctx)?.members[1]?.reason ?? '')
    expect(reason(save)).toContain('早められる')
    const waiting = { ...save, run: { ...runOf(save), spellCooldowns: { iyashi: 6 } } }
    expect(reason(waiting)).toBe('')
    expect(reason(act(waiting, { type: 'useSkill', companionId: jelly }, ctx))).toContain(
      'この 問題では もう',
    )
  })
  it('進行中の旧ステージは従来名と従来の待ちを保つ', () => {
    const save = ready([jelly, mushroom])
    const v = battleView({ ...save, run: { ...runOf(save), legacySkills: true } }, ctx)
    expect(toPlainText(v?.members[0]?.skillName ?? '')).toBe('早読み')
    expect(v?.members[0]?.need).toBe(4)
    expect(v?.members[0]?.skillRule).toBeNull()
  })
  it('倍率の発動とスキル待ちは顔の下に出さず、読み上げと詳細に残す', () => {
    const save = ready([mushroom, jelly])
    const next = act(save, { type: 'useSkill', companionId: mushroom }, ctx)
    const v = battleView(next, ctx)
    const m = v?.members[0]
    if (!m) throw new Error('仲間がいない')
    expect(m.pausePower).toBe(2)
    const waiting = { ...m, state: 'wait' as const }
    expect(memberChip(m, m.need, false)).toBe('')
    expect(memberChip(waiting, m.need, false)).toBe('')
    expect(toPlainText(memberChip(m, m.need, false, 'aria'))).toBe('発動中')
    expect(toPlainText(memberChip(waiting, m.need, false, 'aria'))).toBe('スキル待ち')
    expect(next.run?.battle?.prepared?.power).toBe(2)
    expect(v?.members[1]?.pausePower).toBeNull()
  })
  it('巣立ちで経験値に差が出たら、顔の順に実際の獲得量を表示する', () => {
    const save = toStageClear(ready([mushroom, 'hanadori-fruit']), ctx)
    const gains = save.progress.companions.map((c) => c.exp)
    expect(gains[0]).not.toBe(gains[1])
    expect(toPlainText(stageExpText(save, 1))).toBe(`経験値 +${gains.join(' / +')}`)
  })
  it('小さな扉の使用前に変更前後の星を見られ、確認だけでは乱数は進まない', () => {
    const save = ready([door])
    const favorite = ctx.index.monsterById.get(door)?.favorite
    if (!favorite) throw new Error('得意がない')
    const run = runOf(save)
    const before: Save = {
      ...save,
      run: { ...run, battle: { ...battleOf(save), genreOptions: [{ genre: favorite, stars: 5 }] } },
    }
    const check = () => battleView(before, ctx)?.members[0]?.changes
    const rows = check()
    expect(check()).toEqual(rows)
    expect(rows?.[0]?.from).toContain('★5')
    expect(rows?.[0]?.to).toContain('★2')
    expect(runOf(before).rngState).toBe(run.rngState)
    expect(
      battleOf(act(before, { type: 'useSkill', companionId: door }, ctx)).genreOptions[0]?.stars,
    ).toBe(2)
  })
})
