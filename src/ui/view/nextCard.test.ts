import { describe, expect, it } from 'vitest'
import { type NextCardInput, nextCard } from './nextCard.ts'

const base: NextCardInput = {
  phase: 'result',
  defeated: false,
  monster: 'クマゴン',
  incoming: null,
  prompt: { label: '{次|つぎ}へ {進|すす}む', info: 'あと 2{匹|ひき}で ボス！' },
}

describe('nextCard（結果表示・決着の後の次の札）', () => {
  it('とどめの一撃なら、金の札で「倒した！」', () => {
    const card = nextCard({ ...base, defeated: true, incoming: 'sweep' })
    expect(card?.tone).toBe('win')
    expect(card?.title).toContain('クマゴンを')
    expect(card?.title).toContain('{倒|たお}した')
    // 倒したら、次の攻撃の予告は出さない
    expect(card?.sub).toBeNull()
  })

  it('倒していなければ、赤い札で敵の番。攻撃の予告を添える', () => {
    expect(nextCard(base)).toMatchObject({ tone: 'enemy', sub: null })
    expect(nextCard(base)?.title).toContain('クマゴンの')
    expect(nextCard({ ...base, incoming: 'sweep' })?.sub).toContain('{全体|ぜんたい}')
    expect(nextCard({ ...base, incoming: 'charge' })?.sub).toContain('{強|つよ}い')
  })

  it('倒した後のまとめなら、青い札で次の行き先と残り', () => {
    expect(nextCard({ ...base, phase: 'won' })).toMatchObject({
      tone: 'go',
      title: base.prompt.label,
      sub: base.prompt.info,
    })
  })

  it('負けたら、次へだけ', () => {
    expect(nextCard({ ...base, phase: 'lost' })).toMatchObject({ tone: 'enemy', sub: null })
  })

  it('ジャンル選び・出題中は札を出さない', () => {
    expect(nextCard({ ...base, phase: 'selectGenre' })).toBeNull()
    expect(nextCard({ ...base, phase: 'question' })).toBeNull()
  })
})
