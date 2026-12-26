// 物語の文の検査（M22 の D10）。画面の文言（text.test.ts）と同じ決まりに、物語だけの決まりを足す。

import { describe, expect, it } from 'vitest'
import areasJson from '../data/areas.json'
import { findBareKanji, parseFurigana, toPlainText } from '../data/furigana.ts'
import monstersJson from '../data/monsters.json'
import { BALANCE } from '../game/balance.ts'
import { fill } from './entry.ts'
import { countLines, TEXT_LAYOUT, type TextKind } from './layout.ts'
import { breakSentences } from './sentences.ts'
import {
  PROLOGUE,
  STORY_BEFORE_WHISTLE,
  STORY_CHAPTERS,
  STORY_LABEL,
  STORY_PENDING_AREAS,
  STORY_TUTORIAL,
  STORY_WHISTLE,
  type StoryLine,
  type StoryPage,
} from './story.ts'
import { STORY_ZUKAN } from './storyZukan.ts'

type Item = { readonly key: string; readonly kind: TextKind; readonly text: string }

/** 章を書き終えたエリア（章を待つエリアを除く。M23 の 6章） */
// 魔王の城は専用の台本と画面で進む。
const writtenAreas = areasJson.filter(
  (a) => a.id !== 'castle' && !STORY_PENDING_AREAS.includes(a.id),
)

const talk = (key: string, lines: readonly StoryLine[]): Item[] =>
  lines.map((l, i) => ({ key: `${key}.${i}`, kind: 'talk', text: l.text }))
const pages = (key: string, list: readonly StoryPage[]): Item[] =>
  list.flatMap((page, i) => talk(`${key}.${i}.${page.art}`, page.lines))

const LABEL_KIND: Partial<Record<keyof typeof STORY_LABEL, TextKind>> = {
  nextLetter: 'bubble',
  letterGot: 'bubble',
  mapTitle: 'bubble',
}
const ITEMS: readonly Item[] = [
  ...pages('prologue', PROLOGUE),
  ...talk('beforeWhistle', STORY_BEFORE_WHISTLE),
  ...Object.entries(STORY_TUTORIAL).flatMap(([k, lines]) => talk(`tutorial.${k}`, lines)),
  ...Object.entries(STORY_CHAPTERS).flatMap(([id, c]) => [
    ...talk(`${id}.entry`, c.entry),
    ...c.road.flatMap((lines, i) => talk(`${id}.road.${i}`, lines)),
    ...talk(`${id}.boss`, c.boss),
    ...talk(`${id}.bossShort`, [c.bossShort]),
    ...talk(`${id}.bossAgain`, c.bossAgain === undefined ? [] : [c.bossAgain]),
    ...talk(`${id}.after`, c.after),
    ...pages(`${id}.ending`, c.ending),
    ...c.letter.lines.map((text, i) => ({
      key: `${id}.letter.${i}`,
      kind: 'letter' as const,
      text,
    })),
  ]),
  { key: 'whistle.title', kind: 'bubble', text: STORY_WHISTLE.giftTitle },
  { key: 'whistle.line', kind: 'talk', text: STORY_WHISTLE.giftLine },
  { key: 'whistle.need', kind: 'note', text: fill(STORY_WHISTLE.guideNeed, { n: 40 }) },
  { key: 'whistle.full', kind: 'note', text: STORY_WHISTLE.guideFull },
  ...Object.entries(STORY_LABEL).map(([k, text]) => ({
    key: `label.${k}`,
    kind: LABEL_KIND[k as keyof typeof STORY_LABEL] ?? ('label' as const),
    text,
  })),
]
const ZUKAN: readonly Item[] = Object.entries(STORY_ZUKAN).map(([id, text]) => ({
  key: `zukan.${id}`,
  kind: 'note',
  text,
}))

describe('物語の文', () => {
  it('会話の窓は、引用の閉じかっこの手前も含め、。！？… のどれかで終わる', () => {
    const open = ITEMS.filter(({ kind, key, text }) => {
      if (kind !== 'talk') return false
      const line = toPlainText(text)
      // いそが読み上げる図鑑の書き込みだけ、句点なしの原文をそのまま引用する。
      if (
        key.startsWith('factory.road.4.') &&
        line
          .replaceAll(' ', '')
          .endsWith('『おれが字を書き終わるまで、ホリモグがずっと手元を照らしてくれた』')
      )
        return false
      return !/[。！？…][」』]?$/u.test(line)
    })
    expect(open.map((i) => `${i.key}：${i.text}`)).toEqual([])
  })
  it('会話の窓は、1文ごとに行が変わる（「」と『』の中は続ける）', () => {
    const left = ITEMS.filter((i) => i.kind === 'talk').flatMap((i) =>
      toPlainText(breakSentences(i.text))
        .replace(/「[^」]*」|『[^』]*』/gu, '引用')
        .split('\n')
        .filter((row) => /[。！？](?![。！？]|$)/u.test(row)),
    )
    expect(left).toEqual([])
  })
  it('ふりがな記法として正しく、付け忘れがない', () => {
    const errors = [...ITEMS, ...ZUKAN].flatMap(({ key, text }) => {
      const parsed = parseFurigana(text)
      if (!parsed.ok) return [`${key}: ${parsed.error.message}`]
      const bare = findBareKanji(parsed.segs)
      return bare.length === 0 ? [] : [`${key}: ${bare.join('')}`]
    })
    expect(errors).toEqual([])
  })

  it('種類ごとの行数に、どちらの表示モードでも収まる', () => {
    const over = ITEMS.flatMap(({ key, kind, text }) => {
      const { perLine, maxLines } = TEXT_LAYOUT[kind]
      return (['kanji', 'furigana'] as const).flatMap((mode) => {
        // 会話の窓は、1文ごとに行を変えた形で数える
        const lines = countLines(kind === 'talk' ? breakSentences(text) : text, perLine, mode)
        return lines > maxLines ? [`${key}（${mode}）: ${lines}行 > ${maxLines}行「${text}」`] : []
      })
    })
    expect(over).toEqual([])
  })

  it('物語で使わない言葉（戦う・倒す・攻撃・ケガ・倒れる）がない（story.md 2章）', () => {
    // 「帽子掛けだけが」「片付けが」「生け垣（いけがき）」の「けが」と、「温（あたた）かい」の「たたか」は別の語
    const banned =
      /戦[うわいっえ]|(?<!あ)たたか|倒[すれさしせ]|たお[すれしさ]|攻撃|こうげき|ケガ|(?<![だ付づい])けが|怪我/
    const hits = [...ITEMS, ...ZUKAN].filter(({ key, text }) => {
      // ユキオサは、雪の中に出ていこうとするいその体を心配している。
      const checked = key.startsWith('snow.boss.')
        ? text.replace('おまえまで {雪|ゆき}の {中|なか}で {倒|たお}れたら、', '')
        : text
      // 「花畑が」の読みの末尾「けが」は、けがを示す語ではない。
      const parsed = parseFurigana(checked)
      const ruby = parsed.ok ? parsed.segs.map((s) => ('ruby' in s ? s.ruby : s.t)).join('') : ''
      return (
        banned.test(toPlainText(checked)) || banned.test(ruby.replace('はなばたけが', '花畑が'))
      )
    })
    expect(hits.map((x) => x.key)).toEqual([])
  })
})

describe('章の中身', () => {
  const baseIdOf = (id: string) => monstersJson.find((m) => m.id === id)?.baseId

  it('遊べるエリアには、すべて章がある（章を待つエリアを除く。M23）', () => {
    for (const area of writtenAreas) {
      const c = STORY_CHAPTERS[area.id]
      expect(c, area.id).toBeDefined()
      if (c === undefined) continue
      expect(c.entry.length, area.id).toBeGreaterThan(0)
      expect(c.road.length, area.id).toBeLessThanOrEqual(area.stages.length)
      if (area.id === 'darkforest')
        expect(c.letter.lines).toEqual(['いそ、 ここまで {来|き}たら、 もうすぐだ。'])
      else expect(c.letter.lines.at(-1), area.id).toBe('{父|ちち}より')
      if (area.id === 'toyland') {
        expect(c.letter).toMatchObject({ chapter: 12, stage: 'trembling' })
        expect(c.letter.lines).toHaveLength(5)
        expect(c.letter.lines[3]).toBe('おおきく なったな')
      }
    }
  })

  it('道中で初めて話す相手を、いそが名前で呼ぶ前に、会話の中でその名前が出ている', () => {
    for (const area of writtenAreas) {
      const chapter = STORY_CHAPTERS[area.id]
      if (!chapter) continue
      const heard = chapter.entry.filter((l) => l.who !== 'narration' && l.who !== 'iso')
      for (const lines of chapter.road) {
        const speakers = new Set(lines.map((l) => l.who))
        const partners = monstersJson.filter(
          (m) => m.id.endsWith(`-${area.id}`) && speakers.has(m.baseId),
        )
        for (const line of lines) {
          if (line.who === 'narration') continue
          if (line.who !== 'iso') {
            heard.push(line)
            continue
          }
          for (const { name } of partners) {
            // 父の図鑑を読み上げている引用の中では、初対面でも名前を読める。
            const spoken = line.text.replace(/『[^』]*』/gu, '')
            if (!spoken.includes(name)) continue
            // 闇の森のキノシシは最初の勝負で名札を見たあと、同じ相手が直前の窓で声をかけている。
            if (area.id === 'darkforest' && name === 'キノシシ') {
              expect(heard.at(-1)).toMatchObject({ who: 'kinoshishi' })
              expect(heard.at(-1)?.noFace).not.toBe(true)
              expect(baseIdOf(area.stages[4]?.monsterIds[0] ?? '')).toBe('kinoshishi')
              continue
            }
            expect(
              heard.some((l) => l.text.includes(name)),
              line.text,
            ).toBe(true)
          }
        }
      }
    }
  })

  const isAreaMonster = (who: string) =>
    !['narration', 'iso', 'mother', 'father', 'kinokon'].includes(who)

  it('道中で話すモンスターは1匹で、そのステージに出る（最初の相手になる）。相手は2体以上（勝った後に話すので）', () => {
    for (const area of areasJson) {
      for (const [i, lines] of (STORY_CHAPTERS[area.id]?.road ?? []).entries()) {
        const who = new Set(lines.map((l) => l.who).filter(isAreaMonster))
        const at = `${area.id} ${i + 1}`
        expect(who.size, at).toBeLessThanOrEqual(1)
        const stage = area.stages[i]
        for (const one of who) {
          expect(stage?.monsterIds.map(baseIdOf), at).toContain(one)
          expect(stage?.zakoCount, at).toBeGreaterThanOrEqual(2)
        }
      }
    }
  })

  it('ぬしは知恵比べの前に預かり物の話をし、空の神殿だけはそこで手紙も開く', () => {
    for (const area of writtenAreas) {
      const c = STORY_CHAPTERS[area.id]
      const boss = baseIdOf(area.bossId)
      const plain = (lines: readonly StoryLine[] = []) =>
        toPlainText(lines.map((l) => l.text).join('')).replaceAll(' ', '')
      const promises: Partial<Record<string, string>> = {
        skytemple: 'わたしに勝ったら、次の地図を渡しましょう。',
        ice: 'おまえたちが勝ったら、地図を渡して、ゆっくり話そう。',
        darkforest: 'おまえの父さんから預かった地図は、ちゃんとここにある。',
        volcano: 'おまえが勝ったら、次の地図も渡すぞ。',
        seatemple: '次の地図を預かったんじゃ。「いそが勝ったら、渡してくれ」とな。',
        toyland: '勝ったら、次の地図を渡すんだったな。',
        cave: '勝ったら、この船で一番の宝を渡そう。',
        observatory: '勝ったら、地図を渡して、屋根まで案内するよ。',
        library: '次の地図も、お父さんから預かっていますよ。',
      }
      const host = c?.boss.filter((l) => l.who === boss)
      expect(plain(host), area.id).toContain(promises[area.id] ?? '勝ったら渡')
      // 祭りの舞台でいそが話すのは、島で読んだ手紙のこと。
      const letters = c?.boss.flatMap((line) =>
        plain([line]).includes('手紙') ? [[line.who, plain([line])]] : [],
      )
      if (area.id === 'skytemple') {
        expect(plain(host)).toContain('勝負の前に渡してくれ')
        expect(plain(c?.boss)).toContain('2通の「いそへ」')
      } else if (area.id === 'darkforest') {
        expect(plain(host)).toContain('あの城の主、魔王だ。')
        expect(plain(host)).toContain('わしと魔王の、夜のあいさつだよ。')
        expect(plain(host)).toContain('ひと声でも聞けたら、あいつが元気でおると分かるんだがな。')
        expect(plain(c?.boss)).toContain('お父さんの隣で、一緒に笑ってたの、魔王だったんだ。')
      } else
        expect(letters, area.id).toEqual(
          area.id === 'festival'
            ? [
                [
                  'iso',
                  '二人が仲良くなったのは、お土産の果物がきっかけだって。お父さんの手紙にあったんです。',
                ],
              ]
            : [],
        )
      for (const line of [c?.boss.at(-1), c?.bossShort, c?.after[0]])
        expect(line?.who, area.id).toBe(boss)
      const at = c?.ending.findIndex((p) => p.show === 'letter') ?? -1
      if (area.id === 'skytemple') {
        expect(at).toBe(-1)
        continue
      }
      expect(at, area.id).toBeGreaterThan(0)
      expect(plain(c?.ending[at - 1]?.lines), area.id).toContain(
        area.id === 'library' ? '薄い封筒を一通置いた。お父さんの字だ。' : '手紙',
      )
    }
  })

  it('物語と図鑑でショカンの姿が一致する', () => {
    const entrance = STORY_CHAPTERS.library?.boss.find((line) => line.enters === 'shokan')
    const monster = monstersJson.find((m) => m.baseId === 'shokan')
    expect(entrance?.text).toContain('マントヒヒ')
    expect(monster?.description).toContain('マントヒヒ')
  })

  it('話し手のモンスターは、そのエリアにいる', () => {
    for (const area of areasJson) {
      const c = STORY_CHAPTERS[area.id]
      const here = new Set([
        baseIdOf(area.bossId),
        ...area.stages
          .flatMap((s) => ('monsterIds' in s ? (s.monsterIds as string[]) : []))
          .map(baseIdOf),
      ])
      const lines = [
        ...(c?.entry ?? []),
        ...(c?.road.flat() ?? []),
        ...(c?.boss ?? []),
        ...(c === undefined ? [] : [c.bossShort, c.bossAgain ?? c.bossShort]),
        ...(c?.after ?? []),
        ...(c?.ending.flatMap((p) => p.lines) ?? []),
      ]
      for (const line of lines) {
        if (line.who === 'father') expect(area.id).toBe('forest')
        if (line.who === 'mother') expect(['forest', 'festival']).toContain(area.id)
        // 最初の仲間のキノコンは、どの土地でも話してよい
        if (!isAreaMonster(line.who)) continue
        expect(here.has(line.who), `${area.id}: ${line.who}`).toBe(true)
      }
    }
  })
})

describe('図鑑の お父さんの書き込み', () => {
  it('全部のモンスターにあり、余分がない。45字まで', () => {
    const baseIdOf = (id: string) => monstersJson.find((m) => m.id === id)?.baseId
    const pending = new Set(
      areasJson
        .filter((a) => STORY_PENDING_AREAS.includes(a.id))
        .flatMap((a) => [
          a.bossId,
          ...('rareMonsterId' in a && typeof a.rareMonsterId === 'string' ? [a.rareMonsterId] : []),
          ...a.stages.flatMap((s) => ('monsterIds' in s ? (s.monsterIds as string[]) : [])),
        ])
        .map(baseIdOf),
    )
    expect(new Set(Object.keys(STORY_ZUKAN))).toEqual(
      new Set(monstersJson.map((m) => m.baseId).filter((id) => !pending.has(id))),
    )
    const max = BALANCE.contentLimits.monsterDescription
    const over = Object.entries(STORY_ZUKAN).filter(([, text]) => toPlainText(text).length > max)
    expect(over.map(([id, text]) => `${id}: ${toPlainText(text).length}`)).toEqual([])
  })
})
