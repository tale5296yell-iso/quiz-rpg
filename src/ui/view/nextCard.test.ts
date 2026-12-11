import { describe, expect, it } from 'vitest'
import { type NextCardInput, nextCard } from './nextCard.ts'

const base: NextCardInput = {
  phase: 'result',
  defeated: false,
  monster: 'クマゴン',
  incoming: 'normal',
  coverBy: null,
  shield: false,
  prompt: { label: '{次|つぎ}へ {進|すす}む', info: 'あと 2{匹|ひき}で ボス！' },
  bossNext: false,
}

describe('nextCard（結果表示・決着の後の次の札）', () => {
  it('とどめの一撃なら、金の札で「倒した！」、中央に「勝ち！」と仲間の顔。攻撃の予告は出さない', () => {
    const card = nextCard({ ...base, defeated: true, incoming: 'sweep' })
    expect(card).toMatchObject({ tone: 'win', lead: 'enemy', row: { kind: 'win' } })
    expect(card?.tag).toContain('{勝|か}ち')
    expect(card?.title).toContain('{倒|たお}した')
    expect(card?.title).not.toContain('{全体|ぜんたい}')
  })

  it('ふつうの攻撃なら、だれか1匹を狙う（矢印の札は「だれかに」）', () => {
    const card = nextCard(base)
    expect(card).toMatchObject({ tone: 'enemy', row: { kind: 'aim', aim: 'one', shield: false } })
    expect(card?.title).toContain('クマゴンの {攻撃|こうげき}')
    expect(card?.tag).toBe('だれかに')
  })

  it('全体攻撃・強い攻撃は見出しで分かる。全体攻撃は全員を狙う', () => {
    const sweep = nextCard({ ...base, incoming: 'sweep' })
    expect(sweep?.title).toContain('{全体|ぜんたい}')
    expect(sweep?.row).toMatchObject({ kind: 'aim', aim: 'all' })
    expect(nextCard({ ...base, incoming: 'strong' })?.title).toContain('{強|つよ}い')
  })

  it('かばう・まもりのたては、狙いの一言に出す', () => {
    const cover = nextCard({ ...base, incoming: 'sweep', coverBy: 'キノコン' })
    expect(cover?.row).toMatchObject({ kind: 'aim', aim: 'cover' })
    expect(cover?.tag).toContain('キノコンが かばう')
    const shield = nextCard({ ...base, shield: true })
    expect(shield?.row).toMatchObject({ kind: 'aim', shield: true })
    expect(shield?.tag).toContain('{防|ふせ}ぐ')
  })

  it('ためる番は攻撃しないので、狙いを出さない', () => {
    expect(nextCard({ ...base, incoming: 'charge' })).toMatchObject({
      tone: 'enemy',
      tag: null,
      row: { kind: 'none' },
    })
  })

  it('倒した後のまとめなら、青い札で次の行き先・残り・進み具合。次がボスなら王冠', () => {
    expect(nextCard({ ...base, phase: 'won' })).toMatchObject({
      tone: 'go',
      lead: 'flag',
      title: base.prompt.label,
      foot: base.prompt.info,
      row: { kind: 'progress' },
    })
    expect(nextCard({ ...base, phase: 'won', bossNext: true })?.lead).toBe('crown')
  })

  it('ジャンル選び・出題中は札を出さない', () => {
    expect(nextCard({ ...base, phase: 'selectGenre' })).toBeNull()
    expect(nextCard({ ...base, phase: 'question' })).toBeNull()
  })
})
