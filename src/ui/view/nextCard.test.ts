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
  left: 2,
  lastStage: true,
  tutorialLeft: null,
  partyDown: false,
  zakoWin: null,
  rare: false,
}

describe('nextCard（結果表示・決着の後の次の札）', () => {
  it('とどめの一撃なら、金の札で「〇〇に 勝った！」、中央に「勝ち！」と仲間の顔。攻撃の予告は出さない', () => {
    const card = nextCard({ ...base, defeated: true, incoming: 'sweep' })
    expect(card).toMatchObject({ tone: 'win', lead: 'enemy', row: { kind: 'win' } })
    expect(card?.tag).toContain('{勝|か}ち')
    expect(card?.title).toContain('勝')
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

  it('倒した後のまとめなら、青い札で次の行き先と道のり。残りは道の上の札', () => {
    expect(nextCard({ ...base, phase: 'won' })).toMatchObject({
      tone: 'go',
      lead: 'crown',
      title: base.prompt.label,
      tag: 'あと 2{匹|ひき}で ボス',
      foot: null,
      row: { kind: 'progress' },
    })
    expect(nextCard({ ...base, phase: 'won', bossNext: true, left: 0 })?.tag).toBe('つぎは ボス！')
    // ボスのいないステージは旗、残りはクリアまで
    const stage = nextCard({ ...base, phase: 'won', lastStage: false, left: 1 })
    expect(stage).toMatchObject({ lead: 'flag', tag: 'あと 1{匹|ひき}で クリア' })
    expect(nextCard({ ...base, phase: 'won', lastStage: false, left: 0 })?.tag).toBeNull()
  })

  it('知恵比べは敵の番がないので、次の問題へ（残りの数）。最後の正解の後は仲間になる', () => {
    const next = nextCard({ ...base, tutorialLeft: 2 })
    expect(next).toMatchObject({ tone: 'go', row: { kind: 'none' } })
    expect(next?.title).toContain('{問題|もんだい}')
    expect(next?.foot).toContain('2')
    const join = nextCard({ ...base, tutorialLeft: 0, defeated: true })
    expect(join).toMatchObject({ tone: 'win', row: { kind: 'none' } })
    expect(join?.title).toContain('{仲間|なかま}に なる')
  })

  it('仲間が全員気絶したら、敵の攻撃は出さない（次へで負け）', () => {
    const card = nextCard({ ...base, partyDown: true, incoming: 'sweep' })
    expect(card).toMatchObject({ tone: 'enemy', row: { kind: 'none' } })
    expect(card?.title).toContain('{気絶|きぜつ}')
    // 倒していれば勝ちが先（次へで勝ちに進む）
    expect(nextCard({ ...base, partyDown: true, defeated: true })?.tone).toBe('win')
  })

  it('ザコへの とどめは、仲間ごとの経験値と上がる Lv、左下にステージの残り', () => {
    const gains = [
      { id: 'a', exp: 9, levelTo: null },
      { id: 'b', exp: 9, levelTo: 4 },
    ]
    const card = nextCard({ ...base, defeated: true, zakoWin: { gains, left: 1, shards: 0 } })
    expect(card).toMatchObject({ tone: 'win', row: { kind: 'gain', gains }, tag: null })
    expect(card?.foot).toBe('あと 1{匹|ひき}で ボス')
    expect(
      nextCard({ ...base, defeated: true, zakoWin: { gains, left: 0, shards: 0 } })?.foot,
    ).toBe('つぎは ボス！')
    expect(
      nextCard({ ...base, defeated: true, rare: true, zakoWin: { gains, left: 1, shards: 0 } })
        ?.title,
    ).toContain('{珍|めずら}しい')
  })

  it('下段の絵：ボスに向かうなら王冠、ステージクリアに向かうなら旗（UI レビュー 2026-12-12）', () => {
    const zakoWin = { gains: [], left: 1, shards: 0 }
    expect(nextCard({ ...base, defeated: true, zakoWin })?.footIcon).toBe(
      base.lastStage ? 'crown' : 'flag',
    )
    expect(nextCard({ ...base, defeated: true, lastStage: true, zakoWin })?.footIcon).toBe('crown')
    expect(nextCard({ ...base, defeated: true, lastStage: false, zakoWin })?.footIcon).toBe('flag')
    expect(nextCard({ ...base, defeated: false })?.footIcon ?? null).toBeNull()
  })

  it('ジャンル選び・出題中は札を出さない', () => {
    expect(nextCard({ ...base, phase: 'selectGenre' })).toBeNull()
    expect(nextCard({ ...base, phase: 'question' })).toBeNull()
  })
})

describe('D17（M20、いその決定 P5）：札を出すのは とどめ だけ', () => {
  it('敵の番・ためる・負け・次へ進む・知恵比べの途中は bare（「次へ ▼」だけ）', () => {
    for (const input of [
      base,
      { ...base, incoming: 'charge' as const },
      { ...base, partyDown: true },
      { ...base, phase: 'won' as const },
      { ...base, phase: 'lost' as const },
      { ...base, tutorialLeft: 2 },
    ]) {
      expect(nextCard(input)?.bare, JSON.stringify(input)).toBe(true)
    }
  })

  it('ザコ・ボス・知恵比べの とどめは札を出す。ザコの札には この戦闘の かけら', () => {
    const zako = nextCard({
      ...base,
      defeated: true,
      zakoWin: { gains: [{ id: 'a', exp: 5, levelTo: null }], left: 1, shards: 4 },
    })
    expect(zako).toMatchObject({ bare: false, shards: 4, row: { kind: 'gain' } })
    expect(nextCard({ ...base, defeated: true })?.bare).toBe(false)
    expect(nextCard({ ...base, defeated: true, tutorialLeft: 0 })?.bare).toBe(false)
    const none = nextCard({
      ...base,
      defeated: true,
      zakoWin: { gains: [], left: 1, shards: 0 },
    })
    expect(none?.shards).toBeNull()
  })
})
