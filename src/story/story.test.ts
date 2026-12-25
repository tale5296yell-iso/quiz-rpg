// 物語の場面の並びと、手書きの字（M22 の D2・D5）

import { describe, expect, it } from 'vitest'
import { toPlainText } from '../data/furigana.ts'
import { breakSentences } from '../text/sentences.ts'
import { STORY_CHAPTERS, type StoryView } from '../text/story.ts'
import { prologueArtTip, type StoryScene } from '../ui/view/storyView.ts'
import { glueRuby, storyText } from './glue.ts'
import { HANDS, handForLetter, handLines, letterGlyphs } from './handwriting.ts'
import { roomShown } from './roomLight.ts'
import { faceOf, standsFar } from './sceneArt.ts'
import {
  artKey,
  artOf,
  awaitsTap,
  canSkip,
  dawnLevel,
  isPause,
  lightOf,
  onStage,
  resumeIndex,
  type SceneStep,
  sceneBgm,
  sceneSteps,
  skipTo,
} from './sceneSteps.ts'
import { pictureBox, STORY_VIEWS, viewAnchor, viewTransform } from './storyViews.ts'
import { layerStart, turnOf } from './turn.ts'

describe('場面の並び', () => {
  it('手紙は空の神殿では初戦の前、ほかは章末に1回だけ', () => {
    for (const areaId of Object.keys(STORY_CHAPTERS)) {
      const ending = sceneSteps(
        areaId === 'skytemple' ? { kind: 'boss', first: true, areaId } : { kind: 'ending', areaId },
      )
      const at = ending.findIndex((s) => s.kind === 'letter')
      expect(ending.filter((s) => s.kind === 'letter')).toHaveLength(1)
      expect(ending[at]).toMatchObject({ letter: STORY_CHAPTERS[areaId]?.letter, cue: 'paper' })
      // 渡す窓と、読んだ後の窓が、同じ絵のまま続く
      const scenery = layerStart(ending, at)
      expect(ending[scenery]?.kind, areaId).not.toBe('card')
      expect(layerStart(ending, at + 1), areaId).toBe(scenery)
      for (const scene of [
        ...(areaId === 'skytemple' ? [] : [{ kind: 'boss', areaId, first: true } as const]),
        { kind: 'boss', areaId, first: false },
        { kind: 'won', areaId },
      ] as const)
        expect(
          sceneSteps(scene).every((s) => s.kind === 'talk' || isPause(s)),
          areaId,
        ).toBe(true)
    }
  })
  it('空の神殿では初戦前の手紙を飛ばせない。閉じてから森の手紙と並べ、再戦・章末では開かない', () => {
    const areaId = 'skytemple'
    const steps = sceneSteps({ kind: 'boss', areaId, first: true })
    const at = steps.findIndex((s) => s.kind === 'letter')
    expect(at).toBeGreaterThan(0)
    expect(skipTo(steps, 0)).toBe(at)
    expect(skipTo(steps, at + 1)).toBeNull()
    const both = steps.findIndex((s) => s.kind === 'still' && s.letters.length > 0)
    expect(both).toBeGreaterThan(at)
    const music = steps.map((step) => sceneBgm({ kind: 'boss', areaId, first: true }, step))
    for (const index of [at, both]) {
      expect(music.slice(index - 1, index + 2)).toEqual(['meet', null, 'meet'])
    }
    expect(steps[both]).toMatchObject({
      letters: [STORY_CHAPTERS.forest?.letter, STORY_CHAPTERS.skytemple?.letter],
    })
    expect(onStage(steps, both)).toBeNull()
    for (const scene of [
      { kind: 'ending', areaId },
      { kind: 'boss', areaId, first: false, cleared: true },
    ] as const)
      expect(sceneSteps(scene).some((s) => s.kind === 'letter')).toBe(false)
  })
  it('闇の森は声だけで始め、枝から舞い下りたところで初めてモリホウを見せる', () => {
    const steps = sceneSteps({ kind: 'boss', areaId: 'darkforest', first: true })
    const entrance = steps.findIndex((s) => s.kind === 'talk' && s.line.enters === 'shizumori')
    expect(entrance).toBeGreaterThan(0)
    expect(
      steps.slice(0, entrance).some((s) => s.kind === 'talk' && s.line.who === 'shizumori'),
    ).toBe(true)
    for (let i = 0; i < entrance; i++) {
      expect(steps[i]?.noFace).toBe(true)
      expect(onStage(steps, i, 'shizumori')).toBeNull()
    }
    expect(onStage(steps, entrance)).toBe('shizumori')
    expect(steps[entrance]).toMatchObject({
      kind: 'talk',
      line: { text: expect.stringContaining('ふわりと') },
    })
    const first = sceneSteps({ kind: 'road', areaId: 'darkforest', stageIndex: 0 })
    expect(first.every((s) => s.act !== 'hop')).toBe(true)
  })
  it('雪の中庭と霧の坂では、それぞれの足跡の挿絵の前にモンスターを立たせない', () => {
    for (const [areaId, art] of [
      ['ice', 'iceFootprints'],
      ['darkforest', 'caneMarks'],
    ] as const) {
      const steps = sceneSteps({ kind: 'road', areaId, stageIndex: 4 })
      const inserts = steps.flatMap((s, i) => (artOf(s) === art ? [i] : []))
      expect(inserts.length).toBeGreaterThan(1)
      for (const i of inserts) expect(onStage(steps, i, 'host')).toBeNull()
    }
  })
  it('暗転中の掛け合いには名札を出し、図書館と神殿の独り言には出さない', () => {
    for (const areaId of ['factory', 'library', 'seatemple']) {
      const spoken = sceneSteps({ kind: 'ending', areaId }).filter(
        (s) => s.kind === 'card' && s.line.who !== 'narration',
      )
      expect(spoken.length).toBeGreaterThan(0)
      for (const step of spoken) expect(step).toMatchObject({ showName: areaId === 'factory' })
    }
  })
  it('第10〜12章では小箱に地図をはめる場面を残し、残りの枚数は繰り返さない', () => {
    for (const areaId of ['volcano', 'seatemple', 'toyland']) {
      const cards = sceneSteps({ kind: 'ending', areaId }).flatMap((s) =>
        s.kind === 'card' ? [toPlainText(s.line.text).replaceAll(' ', '')] : [],
      )
      expect(cards.join(''), areaId).toContain('小箱のふたにはめた')
      expect(cards.join(''), areaId).not.toMatch(/あと[0-9一二三四五六七八九]+枚/u)
    }
  })
  it('2回目からの ぬしの前は1窓。負けた後はお父さんの伝言、勝った後の遊び直しは別の文（決めていなければ同じ）', () => {
    const line = (areaId: string, cleared: boolean) => {
      const steps = sceneSteps({ kind: 'boss', areaId, first: false, cleared })
      expect(steps).toHaveLength(1)
      return steps[0]?.kind === 'talk' ? steps[0].line.text : ''
    }
    expect(line('forest', false)).toContain('{伝言|でんごん}')
    expect(line('forest', true)).not.toContain('{伝言|でんごん}')
    expect(line('cave', true)).toBe(line('cave', false))
  })
  it('笑いの受けの間：窓の後に文のない間が入り、相手は立ったまま。動き・向きは決めた窓だけ（いその指摘 2026-12-14）', () => {
    const road = (areaId: string, stageIndex: number) =>
      sceneSteps({ kind: 'road', areaId, stageIndex })
    const hana = road('forest', 2)
    const beat = hana.findIndex(isPause)
    expect(hana[beat]).toMatchObject({ kind: 'still', art: null, act: 'hop' })
    expect(hana[beat + 1]?.act).toBeUndefined()
    expect(onStage(hana, beat, 'hanapyon')).toBe('hanapyon')
    // 石像は、いそが図鑑を見ている窓から最後まで反対を向き、はねずに下がる
    const neko = road('ruins', 4)
    const turned = neko.findIndex((s) => s.flip === true)
    expect(turned).toBeGreaterThan(0)
    expect(neko.slice(turned).every((s) => s.flip === true)).toBe(true)
    expect(neko.at(-1)).toMatchObject({ kind: 'still', quietly: true })
    // 間で光が暮れ、次の窓も暮れたまま
    const boss = sceneSteps({ kind: 'boss', areaId: 'ruins', first: true })
    const dusk = boss.findIndex(isPause)
    expect(lightOf(boss, dusk - 1)).toBe('late')
    expect(lightOf(boss, dusk)).toBe('dusk')
  })
  it('ヨーヨンといそが一緒に百回目を数える前、ホウキンが数え直す前に間を置く', () => {
    const yoyon = sceneSteps({ kind: 'road', areaId: 'festival', stageIndex: 3 })
    const houkin = sceneSteps({ kind: 'road', areaId: 'library', stageIndex: 6 })
    const beat = yoyon.findIndex(isPause)
    expect(beat).toBeGreaterThan(0)
    expect(yoyon[beat - 1]).toMatchObject({
      art: 'reviewFestival',
      line: { text: expect.stringContaining('九十九') },
    })
    expect(yoyon[beat]).toMatchObject({ kind: 'still', art: 'reviewFestival', inTalk: true })
    expect(yoyon[beat + 1]).toMatchObject({ line: { text: expect.stringContaining('百回目') } })
    expect(yoyon.slice(-3)).toMatchObject([
      { line: { who: 'yoyon', together: true, text: 'ひゃーく！' } },
      { line: { who: 'yoyon' } },
      { line: { who: 'iso' } },
    ])
    expect(yoyon.slice(beat).every((s) => artOf(s) === 'reviewFestival')).toBe(true)
    expect(houkin.slice(-3)).toMatchObject([
      { line: { who: 'iso' } },
      { kind: 'still', inTalk: true },
      { line: { who: 'houkin', text: '……1029、1030、1031……。' } },
    ])
  })
  it('「……。」だけの窓は、1つの章に1回まで', () => {
    for (const [areaId, chapter] of Object.entries(STORY_CHAPTERS)) {
      const lines = [...chapter.road.flat(), ...chapter.boss, ...chapter.after]
      const silent = lines.filter((l) => l.text === '……。')
      expect(silent.length, areaId).toBeLessThanOrEqual(1)
    }
  })
  it('章の終わりは、暗い画面（場所を移す時間）→ 絵だけ → 文（いその指摘 2026-12-14）', () => {
    for (const areaId of Object.keys(STORY_CHAPTERS)) {
      const ending = sceneSteps({ kind: 'ending', areaId })
      const at = ending.findIndex((s) => s.kind !== 'card')
      if (areaId === 'darkforest') {
        expect(at).toBe(0)
        expect(ending[0]).toMatchObject({ kind: 'still', art: 'forestLid', ms: 1050 })
        expect(ending.slice(1, 5).map(artOf)).toEqual(Array(4).fill('forestLid'))
        expect(onStage(ending, 1)).toBeNull()
      } else expect(at, areaId).toBeGreaterThan(0)
      expect(ending[at], areaId).toMatchObject({ kind: 'still', letters: [], veil: null })
      expect(ending[at + 1]?.kind, areaId).toBe('talk')
    }
    // 海の音は、出口に近づいてから
    const cave = sceneSteps({ kind: 'ending', areaId: 'cave' })
    expect(cave.slice(0, 2).map((s) => s.sound)).toEqual([undefined, 'waves'])
  })
  it('章の終わりを飛ばすと、手紙へ（必ず1回は開く）。手紙の後と、ほかの場面では終わり', () => {
    const ending = sceneSteps({ kind: 'ending', areaId: 'forest' })
    const letter = ending.findIndex((s) => s.kind === 'letter')
    expect(skipTo(ending, 0)).toBe(letter)
    expect(skipTo(ending, letter + 1)).toBeNull()
    expect(skipTo(sceneSteps({ kind: 'boss', areaId: 'forest', first: true }), 0)).toBeNull()
    expect(skipTo(sceneSteps({ kind: 'prologue' }), 0)).toBeNull()
  })
  it('［とばす］は2窓以上の場面だけ。キノコンの会話には出さない', () => {
    expect(canSkip({ kind: 'prologue' })).toBe(true)
    expect(canSkip({ kind: 'entry', areaId: 'cave' })).toBe(true)
    expect(canSkip({ kind: 'road', areaId: 'forest', stageIndex: 0 })).toBe(false)
    expect(canSkip({ kind: 'tutorial', areaId: 'forest', part: 'before' })).toBe(false)
    expect(canSkip({ kind: 'boss', areaId: 'forest', first: false })).toBe(false)
  })
  it('文のない場面（まだ作っていないエリア・足りないステージ）は空', () => {
    expect(sceneSteps({ kind: 'entry', areaId: 'not-yet' })).toEqual([])
    expect(sceneSteps({ kind: 'road', areaId: 'forest', stageIndex: 99 })).toEqual([])
  })
})

describe('絵だけを見せる間と、静かな場面', () => {
  it('3章の終わりでは、1〜3章の手紙を章の順に並べる。2章の終わりでは、朝日を先に見せてから文', () => {
    const ruins = sceneSteps({ kind: 'ending', areaId: 'ruins' })
    const row = ruins.filter((s) => s.kind === 'still').find((s) => s.letters.length > 0)
    // 3章までの手紙（4章から先の章は、3章の終わりには並ばない）
    const order = Object.keys(STORY_CHAPTERS)
    expect(row?.letters).toEqual(
      order.slice(0, order.indexOf('ruins') + 1).map((id) => STORY_CHAPTERS[id]?.letter),
    )
    // 読み返している人を置いて、時間で先へ進まない
    expect(awaitsTap(row)).toBe(true)
    const cave = sceneSteps({ kind: 'ending', areaId: 'cave' })
    const still = cave.findIndex((s) => s.kind === 'still' && s.art === 'sunrise')
    expect(cave[still]).toMatchObject({ art: 'sunrise', title: false, letters: [] })
    expect(awaitsTap(cave[still])).toBe(false)
    // 手紙の間は真っ暗な海のまま。明かりを消してから、夜が明けはじめる
    const dawn = cave.findIndex((s) => artOf(s) === 'dawn')
    expect(cave.findIndex((s) => s.kind === 'letter')).toBeLessThan(dawn)
    expect(cave.slice(dawn, still).map((_, i) => dawnLevel(cave, dawn + i))).toEqual([0, 1, 2])
  })
  it('誕生日の窓辺から、父との約束を思い出し、翌朝ひとりで出発する', () => {
    const steps = sceneSteps({ kind: 'prologue' })
    const opening = steps.find((s) => s.kind === 'talk')
    expect(toPlainText(opening?.line.text ?? '').replace(/\s/gu, '')).toBe(
      '森のはずれの小さな家で、いそは今朝も窓に鼻をくっつけていた。',
    )
    for (const [art, words] of [
      ['homeCake', '13歳のお誕生日、おめでとう。'],
      ['memo', '今度はお父さんが待つ番だって。'],
      ['windowMother', '明日の朝、出発する！'],
      ['reviewPorch', '森のぬしに道を聞いてごらん。'],
      ['reviewPorch', 'いってらっしゃい。お父さんによろしくね。'],
    ] as const) {
      const text = steps.flatMap((s) =>
        s.kind === 'talk' && s.art === art ? [toPlainText(s.line.text)] : [],
      )
      expect(text.join('').replace(/\s/gu, ''), art).toContain(words)
    }
  })
  it('森の入り口で道に迷うのを恐れ、片足で止まった理由を勝負の後でキノコンに打ち明ける', () => {
    const entry = sceneSteps({ kind: 'entry', areaId: 'forest' })
    const before = sceneSteps({ kind: 'tutorial', areaId: 'forest', part: 'before' })
    const after = sceneSteps({ kind: 'tutorial', areaId: 'forest', part: 'after' })
    const text = (steps: readonly SceneStep[]) =>
      steps
        .flatMap((s) => (s.kind === 'talk' ? [toPlainText(s.line.text)] : []))
        .join('')
        .replace(/\s/gu, '')
    expect(text(entry)).toMatch(/道に迷ったら、どうしよう。.*右足を止めた。$/u)
    expect(text(before)).toMatch(
      /^ねえ、きみ。.*片足で何してるの？.*三つ正解したら、きみの勝ちだよ。/u,
    )
    expect(text(after)).toContain('僕も、さっき帰ろうかと思ってた。だから、ずっと片足で？')
    expect(text(after)).toContain('二人で行こう！')
  })
  it('窓辺で家の曲と鳥の声。封を切るときと丘を下りるときに曲が止まり、風の音にタイトルの曲が重なる', () => {
    const steps = sceneSteps({ kind: 'prologue' })
    const runs: string[] = []
    for (const s of steps) {
      const now = s.quiet === true ? '無音' : (s.bgm ?? '画面の曲')
      if (runs.at(-1) !== now) runs.push(now)
    }
    expect(runs).toEqual(['home', '無音', 'home', '無音', 'title'])
    expect(steps[0]).toMatchObject({ kind: 'still', art: 'reviewWaiting', sound: 'birds' })
    expect(steps.filter((s) => s.quiet)).toHaveLength(3)
    expect(steps.at(-2)).toMatchObject({
      kind: 'talk',
      art: 'reviewHill',
      quiet: true,
      sound: 'wind',
    })
    expect(steps.at(-1)).toMatchObject({ kind: 'still', title: true, bgm: 'title', sound: 'wind' })
  })
})

describe('音と光', () => {
  it('シシオウの話が途切れてからいそが先へ行きたいと言うまで曲が止まる。勝負の前にまた明るくなる', () => {
    const steps = sceneSteps({ kind: 'boss', areaId: 'ruins', first: true })
    const stop = steps.findIndex((s) => s.quiet === true)
    expect([0, stop, stop + 5, steps.length - 1].map((i) => lightOf(steps, i))).toEqual([
      'day',
      'dusk',
      'dusk',
      'lit',
    ])
    const hushed = steps.filter((s) => s.quiet)
    expect(hushed).toHaveLength(9)
    expect(steps.slice(stop, -1)).toEqual(hushed)
    expect(hushed.at(-1)).toMatchObject({
      line: { who: 'iso', text: expect.stringContaining('たいです。') },
    })
    expect(steps.at(-1)).toMatchObject({ light: 'lit', line: { who: 'shishiou' } })
    expect(lightOf(sceneSteps({ kind: 'boss', areaId: 'forest', first: true }), 0)).toBeNull()
    // 勝った後も、夜の部屋のまま
    expect(lightOf(sceneSteps({ kind: 'won', areaId: 'ruins' }), 0)).toBe('lit')
    expect((['late', 'dusk', 'lit'] as const).map((from) => roomShown(from, 'dusk'))).toEqual([
      true,
      true,
      false,
    ])
  })
  it('ぬしとの初対面は専用の曲。道中はエリアの曲、2回目からの1窓は画面の曲のまま', () => {
    const at = (scene: StoryScene) => sceneBgm(scene, sceneSteps(scene)[0])
    for (const areaId of Object.keys(STORY_CHAPTERS)) {
      expect(at({ kind: 'boss', areaId, first: true }), areaId).toBe('meet')
      expect(at({ kind: 'boss', areaId, first: false }), areaId).toBeUndefined()
    }
    expect(at({ kind: 'road', areaId: 'forest', stageIndex: 0 })).toBe('forest')
  })
  it.each(Object.keys(STORY_CHAPTERS))(
    '%s：章末に地図の曲が混ざらず、手紙の前後は勝負後の曲',
    (areaId) => {
      const scene = { kind: 'ending', areaId } as const
      const steps = sceneSteps(scene)
      const music = steps.map((step) => sceneBgm(scene, step))
      expect(music).toContain('bond')
      // 章末は地図の上で開く。undefined のままだと地図の曲が流れる。
      expect(
        music.every((id) => id === 'bond' || (id === 'home' && areaId === 'forest') || id === null),
      ).toBe(true)
      const letter = steps.findIndex((step) => step.kind === 'letter')
      if (areaId === 'skytemple') {
        // 空の神殿だけは手紙を勝負前に受け取る。
        expect(letter).toBe(-1)
        return
      }
      expect(letter).toBeGreaterThan(0)
      expect(music.slice(letter - 1, letter + 2)).toEqual(['bond', null, 'bond'])
      const talk = steps.findIndex((step, i) => i > letter && step.kind === 'talk')
      expect(music[talk]).toBe('bond')
    },
  )
  it('春の朝の回想が白い光に消えて、季節がめぐる。各章の出発は暗い画面で終わる', () => {
    const steps = sceneSteps({ kind: 'ending', areaId: 'forest' })
    const white = steps.findIndex((s) => s.kind === 'still' && s.veil === 'white')
    expect(steps[white]).toMatchObject({ art: 'reviewWindowWave' })
    expect(steps[white + 1]).toMatchObject({ kind: 'card', drift: true })
    // 前のエリアのぬしの見送りは、次の章の入り口でなく、この章の終わりに出す（いその提案 2026-12-16）。
    // まだ次の章がない最後の章は、色に消えて終わってもよい（7章は、8章の前に出発を置いた。M26）
    const ids = Object.keys(STORY_CHAPTERS)
    for (const [i, areaId] of ids.entries()) {
      const ending = sceneSteps({ kind: 'ending', areaId })
      if (areaId === 'darkforest') {
        expect(ending.slice(-4)).toMatchObject([
          { kind: 'still', art: 'cane', ms: 2200, quiet: true },
          {
            kind: 'talk',
            art: 'cane',
            line: { who: 'iso', text: '……お{父|とう}さん。 もうすぐ{着|つ}くから。' },
          },
          { kind: 'still', art: 'cane', ms: 1400, quiet: true },
          { kind: 'talk', art: 'cane' },
        ])
        expect(ending.at(-1)).toMatchObject({
          kind: 'talk',
          art: 'cane',
          quiet: true,
          noFace: true,
          line: { who: 'iso', text: '……もうちょっとだけ、 {待|ま}ってて。' },
        })
        expect(onStage(ending, ending.length - 1)).toBeNull()
        continue
      }
      if (i === ids.length - 1 && ending.at(-1)?.kind === 'still') continue
      // 出発は、色に消えた後の暗い画面で始まり、暗い画面で終わる（途中に1枚絵の場面を挟んでもよい。6章の札。M26）
      const fade = ending.findLastIndex((s) => s.kind === 'still' && s.veil !== null)
      const from = fade >= 0 ? fade : ending.findLastIndex((s) => s.kind !== 'card')
      expect(ending[from], areaId).toMatchObject({ kind: 'still' })
      expect(
        ending.slice(from + 1).some((s) => s.kind === 'card'),
        areaId,
      ).toBe(true)
      expect(ending.at(-1)?.kind, areaId).toBe('card')
    }
  })
  it('手紙の音は、キノコンに見せるときと、誕生日の朝に封を切るときに一度ずつ鳴る', () => {
    const first = sceneSteps({ kind: 'tutorial', areaId: 'forest', part: 'after' })
    expect(first.flatMap((s) => s.cue ?? [])).toEqual(['paper'])
    const steps = sceneSteps({ kind: 'prologue' })
    const at = steps.findIndex((s) => s.cue === 'paper')
    expect(steps.flatMap((s) => s.cue ?? [])).toEqual(['paper'])
    expect(steps.slice(at, at + 3)).toMatchObject([
      { kind: 'talk', art: 'reviewEnvelope', quiet: true },
      { kind: 'still', art: 'memo', inTalk: true, quiet: true },
      {
        kind: 'talk',
        art: 'memo',
        line: { who: 'narration', text: expect.stringContaining('どこにも') },
      },
    ])
    const bridge = sceneSteps({ kind: 'road', areaId: 'forest', stageIndex: 2 })
    expect(bridge.some((s) => s.cue === 'paper')).toBe(false)
  })
  it('祭りの舞台で母の言葉を思い出す間だけ窓辺に戻り、花火の音で舞台に戻る', () => {
    const scene = { kind: 'boss', areaId: 'festival', first: true } as const
    const steps = sceneSteps(scene)
    const at = steps.findIndex((s) => artOf(s) === 'windowMother')
    expect(steps.slice(0, 2).map(artOf)).toEqual(['festivalSteps', 'festivalSteps'])
    expect(steps.filter((s) => artOf(s) === 'windowMother')).toHaveLength(1)
    expect(steps[at]).toMatchObject({ kind: 'talk', line: { who: 'mother' }, quiet: true })
    expect(steps[at + 1]).toMatchObject({ kind: 'talk', art: null, cue: 'fireworks' })
    expect(sceneBgm(scene, steps[at + 1])).toBe('meet')
    expect(onStage(steps, at)).toBeNull()
    expect(onStage(steps, at + 1)).toBe('mikeondo')
  })
  it('森と天文台では、星のかけらが降るときに音が鳴り、その後で笛に入る', () => {
    const forest = sceneSteps({ kind: 'road', areaId: 'forest', stageIndex: 1 })
    const roof = sceneSteps({ kind: 'ending', areaId: 'observatory' })
    for (const steps of [forest, roof]) {
      const effects = steps.flatMap((s) =>
        s.kind === 'talk' && s.line.fx ? [[s.line.fx, s.cue]] : [],
      )
      expect(effects).toEqual([
        ['fall', 'glint'],
        ['in', undefined],
      ])
    }
    const fall = roof.findIndex((s) => s.kind === 'talk' && s.line.fx === 'fall')
    expect(roof[fall - 1]).toMatchObject({
      art: 'observatoryRoof',
      line: { text: expect.stringContaining('いその {星|ほし}が') },
    })
    expect(roof[fall + 2]).toMatchObject({
      line: { who: 'tenmon', text: expect.stringContaining('『{分|わ}かった！』') },
    })
  })
  it('2章の入り口は、海に近づく所から始まり、はじめから波の音（森を出る朝は1章の終わりへ。いその提案 2026-12-16）', () => {
    const steps = sceneSteps({ kind: 'entry', areaId: 'cave' })
    const near = steps.findIndex((s) => s.sound === 'waves')
    expect(near).toBe(0)
    expect(steps.slice(near).every((s) => s.sound === 'waves')).toBe(true)
  })
  it('帽子で目が隠れると母の顔が消え、回想から橋に戻るとキノコンが見える', () => {
    const steps = sceneSteps({ kind: 'road', areaId: 'forest', stageIndex: 2 })
    const from = steps.findIndex((s) => s.blind === true)
    expect(from).toBeGreaterThan(0)
    expect(steps.slice(from, from + 2)).toMatchObject([
      { kind: 'talk', art: 'reviewHatTable', blind: true, noFace: true },
      { kind: 'still', art: 'reviewHatTable', blind: true, noFace: true },
    ])
    expect(steps.slice(from + 2).some((s) => s.blind === true)).toBe(false)
    expect(onStage(steps, from + 2)).toBe('kinokon')
  })
  it('手紙を閉じた後は、文を出さずに、絵と音だけの間を置く', () => {
    for (const areaId of Object.keys(STORY_CHAPTERS)) {
      const steps = sceneSteps(
        areaId === 'skytemple' ? { kind: 'boss', areaId, first: true } : { kind: 'ending', areaId },
      )
      const letter = steps.findIndex((s) => s.kind === 'letter')
      expect(steps[letter + 1], areaId).toMatchObject({ kind: 'still', letters: [] })
    }
  })
})

describe('途中でやめた続き（resumeIndex）', () => {
  it('旧序章で丘まで見ていても、新序章で窓辺の母の返事を飛ばさない', () => {
    const opening = sceneSteps({ kind: 'prologue' })
    const seen = new Set(
      ['reviewPorch', 'leave', 'reviewHill'].map((name) => `story:prologue:at:${name}`),
    )
    const resume = () => resumeIndex(opening, (key) => seen.has(prologueArtTip(key)))
    expect(resume()).toBe(0)
    for (const name of ['reviewWaiting', 'homeCake', 'reviewEnvelope', 'memo', 'windowMother'])
      seen.add(prologueArtTip(name))
    expect(opening[resume()]).toMatchObject({ kind: 'talk', art: 'windowMother' })
  })
  const line = { who: 'narration', text: 'あ' }
  const talk = (art: 'homeCake' | 'memo' | 'leave'): SceneStep => ({ kind: 'talk', line, art })
  const steps: readonly SceneStep[] = [
    { kind: 'card', line },
    talk('homeCake'),
    talk('homeCake'),
    { kind: 'card', line },
    talk('memo'),
    talk('memo'),
    talk('leave'),
  ]
  const at = (...seen: string[]) => resumeIndex(steps, (art) => seen.includes(art))
  it('見ていた絵の、はじめの窓から。何も見ていなければ最初から', () => {
    expect(at()).toBe(0)
    expect(at('homeCake')).toBe(1)
    expect(at('homeCake', 'memo')).toBe(4)
    expect(at('homeCake', 'memo', 'leave')).toBe(6)
  })
  it('あとから足した絵を見ていなければ、その手前から（読み飛ばさない）', () => {
    expect(at('homeCake', 'leave')).toBe(1)
  })
  it('同じ絵がもう一度出る所は、別の絵として覚える（間を飛ばさない）', () => {
    const twice: readonly SceneStep[] = [
      talk('homeCake'),
      talk('memo'),
      talk('memo'),
      talk('homeCake'),
    ]
    expect(twice.map((_, i) => artKey(twice, i))).toEqual([
      'homeCake',
      'memo',
      'memo',
      'homeCake-2',
    ])
    const seen = ['homeCake', 'memo']
    expect(resumeIndex(twice, (key) => seen.includes(key))).toBe(1)
    expect(artKey(steps, 0)).toBeNull()
  })
  it('プロローグは、見始めたばかりなら最初から', () => {
    expect(resumeIndex(sceneSteps({ kind: 'prologue' }), () => false)).toBe(0)
  })
})

describe('道に立っているモンスター（onStage）', () => {
  const say = (who: string, art: 'memo' | null = null): SceneStep => ({
    kind: 'talk',
    line: { who, text: 'あ' },
    art,
  })
  it('話した子は、いそや地の文の番でも その場にいる。次の子が話すと替わる', () => {
    const steps = [say('narration'), say('hitoden'), say('iso'), say('narration'), say('hasamin')]
    expect(steps.map((_, i) => onStage(steps, i))).toEqual([
      null,
      'hitoden',
      'hitoden',
      'hitoden',
      'hasamin',
    ])
  })
  it('勝ったばかりの相手は、初めの地の文から立っている。姿の見えない窓と、暗い窓では出さない', () => {
    const hidden: SceneStep = {
      kind: 'talk',
      line: { who: 'narration', text: 'あ', unseen: true },
      art: null,
    }
    const card: SceneStep = { kind: 'card', line: { who: 'narration', text: 'あ' } }
    const at = (steps: SceneStep[]) => steps.map((_, i) => onStage(steps, i, 'sekizou'))
    expect(at([say('narration'), say('iso')])).toEqual(['sekizou', 'sekizou'])
    expect(at([hidden, say('iso')])).toEqual([null, 'sekizou'])
    expect(at([card, say('narration')])).toEqual([null, 'sekizou'])
  })
  it('物語の1枚絵では立たせない（絵の中に描いてある）', () => {
    const steps = [say('kumagon'), say('kumagon', 'memo'), say('iso', 'memo')]
    expect(steps.map((_, i) => onStage(steps, i))).toEqual(['kumagon', null, null])
  })
  it('その窓だけの絵（4章の いその絵）の後は、絵の前に話していた子が その場に戻る', () => {
    const drawing: SceneStep = {
      kind: 'talk',
      line: { who: 'iso', text: 'あ', art: 'isoDrawing' },
      art: 'isoDrawing',
    }
    const steps = [say('kabaron'), drawing, say('narration'), say('iso')]
    expect(steps.map((_, i) => onStage(steps, i))).toEqual(['kabaron', null, 'kabaron', 'kabaron'])
  })
  it('立つ印（enters）のある窓から、まだ話していない子が立つ。次の子が話すと替わる', () => {
    const enter: SceneStep = {
      kind: 'talk',
      line: { who: 'narration', text: 'あ', enters: 'takumin' },
      art: null,
    }
    const steps = [say('narration'), enter, say('iso'), say('takumin'), say('hasamin')]
    expect(steps.map((_, i) => onStage(steps, i))).toEqual([
      null,
      'takumin',
      'takumin',
      'takumin',
      'hasamin',
    ])
  })
  it('途中で飛ばしても、どの章も初対面の最後の窓でぬしと勝負を始められる', () => {
    for (const areaId of Object.keys(STORY_CHAPTERS)) {
      const steps = sceneSteps({ kind: 'boss', areaId, first: true })
      expect(onStage(steps, steps.length - 1), areaId).not.toBeNull()
    }
  })
  it('日誌のアップでは、話している間も無言の間もショカンを映さず、部屋に戻ると再び映す', () => {
    const steps = sceneSteps({ kind: 'boss', areaId: 'library', first: true })
    const journal = steps.map((s) => s.kind !== 'card' && s.art === 'libraryJournal')
    const start = journal.indexOf(true)
    const end = journal.lastIndexOf(true)
    expect(start).toBeGreaterThan(0)
    expect(onStage(steps, start - 1)).toBe('shokan')
    for (let i = start; i <= end; i++) expect(onStage(steps, i)).toBeNull()
    expect(onStage(steps, end + 1)).toBe('shokan')
  })
  it('手紙を閉じた後の間に、同じ場所にいたぬしだけが再び現れる', () => {
    for (const [areaId, who] of [
      ['library', 'shokan'],
      ['volcano', 'gouen'],
      ['seatemple', 'tamategame'],
      ['toyland', 'nikoperi'],
      ['observatory', null],
    ] as const) {
      const steps = sceneSteps({ kind: 'ending', areaId })
      const letter = steps.findIndex((s) => s.kind === 'letter')
      expect(steps[letter + 1]).toMatchObject({ kind: 'still', veil: null })
      for (let i = letter - 1; i <= letter + 2; i++) {
        expect(onStage(steps, i), `${areaId} の ${i + 1}窓目`).toBe(i === letter ? null : who)
      }
    }
  })
  it('10章は岩の印に寄ってから手紙を読む。岩の前後はゴウエンが立つ', () => {
    const steps = sceneSteps({ kind: 'ending', areaId: 'volcano' })
    const marks = steps.map((s) => s.kind !== 'card' && s.art === 'volcanoMarks')
    const start = marks.indexOf(true)
    const end = marks.lastIndexOf(true)
    expect(start).toBeGreaterThan(0)
    expect(onStage(steps, start - 1)).toBe('gouen')
    for (let i = start; i <= end; i++) expect(onStage(steps, i)).toBeNull()
    expect(onStage(steps, end + 1)).toBe('gouen')
    const letter = steps.findIndex((s) => s.kind === 'letter')
    expect(letter).toBeGreaterThan(end)
    expect(skipTo(steps, start)).toBe(letter)
    // 寄った後の手紙と翌朝に、一本少ない岩柱へ戻らない。
    for (const step of steps.slice(end + 1)) {
      if (step.kind !== 'card' && step.art === 'volcanoBridge') expect(step.view).toBe('bridgeFoot')
    }
  })
  it('さんごを見上げる一言のあと、タツカンムリが戻る。帰路は景色だけ', () => {
    const road = sceneSteps({ kind: 'road', areaId: 'seatemple', stageIndex: 1 })
    const first = road.findIndex((s) => artOf(s) === 'reviewCoral')
    expect(first).toBeGreaterThan(0)
    expect(onStage(road, first, 'otoshigon')).toBeNull()
    for (let i = first + 1; i < road.length; i++)
      expect(onStage(road, i, 'otoshigon')).toBe('otoshigon')
    const end = sceneSteps({ kind: 'ending', areaId: 'seatemple' })
    for (const [i, s] of end.entries())
      if (artOf(s) === 'reviewCoral') expect(onStage(end, i)).toBeNull()
  })
  it('エイモンは一回転した後、金の飾りに模様が映ったまま話し終わる', () => {
    const road = sceneSteps({ kind: 'road', areaId: 'seatemple', stageIndex: 3 })
    expect(road.flatMap((s) => s.act ?? [])).toEqual(['loop', 'tilt', 'tilt', 'reflect', 'reflect'])
    expect(road.at(-1)?.act).toBe('reflect')
  })
  it('11章は神殿で砂のついた手紙を読み、翌朝は浜辺でタマテガメに見送られる', () => {
    const steps = sceneSteps({ kind: 'ending', areaId: 'seatemple' })
    const letter = steps.findIndex((s) => s.kind === 'letter')
    expect(skipTo(steps, 0)).toBe(letter)
    expect(steps[letter]).toMatchObject({
      art: 'seatempleHall',
      quiet: true,
      letter: { stage: 'trembling', sandy: true },
    })
    const reef = steps.findIndex((s) => artOf(s) === 'reviewCoral')
    expect(reef).toBeGreaterThan(letter)
    expect(turnOf(steps, reef - 1, reef)).toBe('slow')
    expect(steps[reef]).toMatchObject({ kind: 'still', ms: 1100 })
    expect(steps[reef + 1]).toMatchObject({ kind: 'talk', art: 'reviewCoral' })
    expect(steps[reef + 2]).toMatchObject({
      kind: 'still',
      art: 'reviewCoral',
      veil: 'black',
      ms: 1600,
    })
    const beach = steps.findIndex((s) => s.kind === 'talk' && s.art === 'seatempleBeach')
    expect(beach).toBeGreaterThan(letter)
    expect(steps[beach]?.sound).toBe('waves')
    expect(onStage(steps, beach)).toBe('tamategame')
    expect(onStage(steps, steps.length - 1)).toBeNull()
  })
  it('12章は工房でこまを一度だけ回し、返してもらってから手紙を開く', () => {
    const steps = sceneSteps({ kind: 'ending', areaId: 'toyland' })
    const top = steps.map((s) => artOf(s) === 'toylandTop')
    const start = top.indexOf(true)
    const end = top.lastIndexOf(true)
    expect(start).toBeGreaterThan(0)
    expect(steps[start]).toMatchObject({ kind: 'still', veil: null })
    expect(onStage(steps, start - 1)).toBe('nikoperi')
    for (let i = start; i <= end; i++) {
      expect(top[i]).toBe(true)
      expect(onStage(steps, i)).toBeNull()
    }
    const notice = steps.findIndex((s) => s.kind === 'talk' && s.line.text.includes('ずれてる'))
    expect(top[notice]).toBe(true)
    expect(onStage(steps, end + 1)).toBe('nikoperi')
    const back = steps.findIndex((s) => s.kind === 'talk' && s.line.text.includes('{返|かえ}して'))
    expect(back).toBeGreaterThan(end)
    const letter = steps.findIndex((s) => s.kind === 'letter')
    expect(letter).toBeGreaterThan(back)
    expect(skipTo(steps, start)).toBe(letter)
    expect(steps[letter]).toMatchObject({
      art: 'toylandWorkshop',
      quiet: true,
      letter: { chapter: 12, stage: 'trembling' },
    })
    expect(onStage(steps, steps.length - 1)).toBeNull()
  })
  it('12章の朝は、こまを回し始めてから二人で笑うまで同じ挿絵を残す', () => {
    const steps = sceneSteps({ kind: 'ending', areaId: 'toyland' })
    const start = steps.findIndex((s) => artOf(s) === 'toylandHagiguma')
    const fade = steps.findIndex((s) => s.cue === 'laugh')
    expect(start).toBeGreaterThan(steps.findIndex((s) => s.kind === 'letter'))
    expect(fade).toBeGreaterThan(start)
    expect(steps[start]).toMatchObject({ kind: 'still', veil: null })
    expect(turnOf(steps, start - 1, start)).toBe('slow')
    for (let i = start; i <= fade; i++) {
      expect(artOf(steps[i])).toBe('toylandHagiguma')
      expect(onStage(steps, i)).toBeNull()
    }
    expect(steps[fade]).toMatchObject({ kind: 'still', veil: 'black' })
    expect(turnOf(steps, fade, fade + 1)).toBe('slow')
    expect(steps[fade + 1]?.kind).toBe('card')
  })
  it('7章の ぬしの前：姿を書く地の文の窓から、話すまでの窓も タクミンが立っている（M26）', () => {
    const steps = sceneSteps({ kind: 'boss', areaId: 'factory', first: true })
    const at = steps.findIndex((s) => s.kind === 'talk' && s.line.enters === 'takumin')
    const talks = steps.findIndex((s) => s.kind === 'talk' && s.line.who === 'takumin')
    expect(at).toBeGreaterThan(0)
    expect(talks).toBeGreaterThan(at)
    for (let i = 0; i < at; i++) expect(onStage(steps, i), `${i}`).toBeNull()
    for (let i = at; i <= talks; i++) expect(onStage(steps, i), `${i}`).toBe('takumin')
  })
  it('星灯りの道、満月の挿絵、池の挿絵で、話した子は次の窓でもその場に残る', () => {
    for (const [stageIndex, art, who] of [
      [1, null, 'namakeboshi'],
      [3, 'reviewMoon', 'yumebaku'],
      [6, 'reviewPond', 'hoshikujaku'],
    ] as const) {
      const steps = sceneSteps({ kind: 'road', areaId: 'observatory', stageIndex })
      expect(steps.length).toBeGreaterThan(1)
      steps.forEach((step, i) => {
        expect(artOf(step)).toBe(art)
        expect(onStage(steps, i)).toBe(who)
      })
    }
  })
  it('本棚の通路でしおりを図鑑と並べた後、ペンドリから手元の挿絵に切り替える', () => {
    const steps = sceneSteps({ kind: 'road', areaId: 'library', stageIndex: 2 })
    const at = steps.findIndex((step) => artOf(step) === 'reviewBookmark')
    expect(at).toBeGreaterThan(0)
    expect(steps[at - 1]).toMatchObject({
      line: { text: expect.stringContaining('しおりと {並|なら}べて') },
    })
    steps.forEach((step, i) => {
      expect(artOf(step)).toBe(i < at ? null : 'reviewBookmark')
      expect(onStage(steps, i)).toBe(i < at ? 'pendori' : null)
    })
  })
  it('立つ印は 2章のキノコン、7章の ぬしの前と、8章の屋根の上・朝の丸屋根の中、9章以降の ぬしの前・章末だけ', () => {
    const marked = Object.entries(STORY_CHAPTERS).flatMap(([id, c]) =>
      [
        ...c.entry,
        ...c.road.flat(),
        ...c.boss,
        c.bossShort,
        ...(c.bossAgain === undefined ? [] : [c.bossAgain]),
        ...c.after,
        ...c.ending.flatMap((p) => p.lines),
      ]
        .filter((l) => l.enters !== undefined)
        .map((l) => `${id}:${l.enters}`),
    )
    expect(marked).toEqual([
      'cave:kinokon',
      'factory:takumin',
      'observatory:tenmon',
      'observatory:tenmon',
      'library:shokan',
      'library:shokan',
      'volcano:gouen',
      'volcano:gouen',
      'seatemple:tamategame',
      'seatemple:tamategame',
      'seatemple:tamategame',
      'toyland:nikoperi',
      'toyland:nikoperi',
      'toyland:nikoperi',
      'skytemple:amatsubasa',
      'skytemple:amatsubasa',
      'skytemple:amatsubasa',
      'ice:shizukazuno',
      'darkforest:shizumori',
      'darkforest:shizumori',
    ])
  })
  it('4章の ぬしの前：絵を しまう 地の文の窓に、トロピケラが 立っている', () => {
    const steps = sceneSteps({ kind: 'boss', areaId: 'fruit', first: true })
    const i = steps.findIndex((s) => s.kind === 'talk' && s.line.text.includes('しまった'))
    expect(i).toBeGreaterThan(0)
    expect(onStage(steps, i)).toBe('kabaron')
  })
})

describe('手書きの字', () => {
  const lines = ['いそへ', '{水|みず}を ちゃんと {飲|の}めよ。', '{父|ちち}より']
  it('毎回同じ形になり、同じ字でも場所で形が変わる', () => {
    expect(handLines(lines, HANDS.thin)).toEqual(handLines(lines, HANDS.thin))
    const twice = handLines(['ああ'], HANDS.strong)[0]?.words[0]?.[0]?.glyphs
    expect(twice?.[0]?.tilt).not.toBe(twice?.[1]?.tilt)
  })
  it('語ごとに分け、ふりがなは漢字のかたまりに付く。最後の行は右に寄せる', () => {
    const out = handLines(lines, HANDS.strong)
    expect(out[1]?.words).toHaveLength(3)
    expect(out[1]?.words[0]?.[0]?.ruby).toBe('みず')
    expect(out.map((l) => l.sign)).toEqual([false, false, true])
  })
  it('弱りは線の細さと乱れで見せる（strong → thin → shaky → faint → trembling）', () => {
    expect(HANDS.thin.stroke).toBeLessThan(HANDS.strong.stroke)
    expect(HANDS.shaky.edge).toBeGreaterThan(HANDS.thin.edge)
    expect(HANDS.faint.edge).toBeGreaterThan(HANDS.shaky.edge * 2)
    expect(HANDS.trembling.edge).toBeGreaterThan(HANDS.faint.edge)
    expect(HANDS.trembling.rise).toBeGreaterThan(HANDS.faint.rise)
    expect(HANDS.strong.fading).toBe(0)
  })
  it('手紙の筆圧と行の傾きは章ごとに緩やかに変わる', () => {
    const letters = Object.values(STORY_CHAPTERS).map((c) => c.letter)
    expect(letters.map((l) => l.chapter)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
    ])
    const hands = letters.slice(0, 12).map(handForLetter)
    expect(letters.slice(12).map(handForLetter)).toEqual([HANDS.friend, HANDS.friend, HANDS.friend])
    expect(HANDS.friend.fading).toBe(0)
    expect(HANDS.friend.slope).toBeLessThan(HANDS.strong.slope)
    expect(handLines(letters.at(-1)?.lines ?? [], HANDS.friend)[0]?.sign).toBe(false)
    for (const [index, hand] of hands.entries()) {
      const prev = hands[index - 1]
      if (prev === undefined) continue
      expect(prev.stroke - hand.stroke).toBeGreaterThan(0)
      expect(prev.stroke - hand.stroke).toBeLessThan(0.1)
      expect(hand.slope).toBeGreaterThan(prev.slope)
      expect(hand.edge).toBeGreaterThanOrEqual(prev.edge)
      expect(hand.edge - prev.edge).toBeLessThanOrEqual(0.51)
    }
  })
  it('書体に入れる字は、ふりがなを除いて1回ずつ', () => {
    expect(letterGlyphs([{ lines: ['{水|みず}を を'] }])).toBe('を水')
  })
})

describe('glueRuby（ふりがなの前後で行を切らない）', () => {
  it('かなと ふりがなの字の間に、切らない印を入れる', () => {
    expect(glueRuby('お{父|とう}さん')).toBe('お⁠{父|とう}⁠さん')
    expect(glueRuby('{木|き}{陰|かげ}')).toBe('{木|き}⁠{陰|かげ}')
  })
  it('空白・句読点・閉じかっこの所では切れるまま', () => {
    const text = 'いそ。{行|い}く 「{夢|ゆめ}」{見|み} {朝|あさ}、{夜|よる}'
    expect(glueRuby(text)).toBe('いそ。{行|い}⁠く 「⁠{夢|ゆめ}」{見|み} {朝|あさ}、{夜|よる}')
  })
  it('2回かけても同じ', () => {
    const once = glueRuby('お{父|とう}さんの {帽子|ぼうし}よ')
    expect(glueRuby(once)).toBe(once)
  })
})

describe('breakSentences（1文ごとに行を変える）', () => {
  it('。！？ の後で改行する（。の後に空白はなく、！？ の後には空白がある）', () => {
    expect(breakSentences('どういう こと。そう 聞く。え？ うん！？ ……{待|ま}って。')).toBe(
      'どういう こと。\nそう 聞く。\nえ？\nうん！？\n……{待|ま}って。',
    )
  })
  it('かっこの中は続ける', () => {
    expect(breakSentences('「石像だ。いなかった」と 書いて あった。ほら')).toBe(
      '「石像だ。いなかった」と 書いて あった。\nほら',
    )
  })
})

describe('storyText（漢字だけの表示では、分かち書きの空白を見せない）', () => {
  it('空白は、幅のない「切ってよい印」になる。かっこの中の「！」「？」の後の空白は残る', () => {
    expect(storyText('{森|もり}へ 歩く。「はい！ 行く」', 'kanji')).toBe(
      '{森|もり}\u2060へ\u200b歩く。\n「はい！ 行く」',
    )
  })
  it('ふりがなの表示では、空白のまま', () => {
    expect(storyText('いそは 行く', 'furigana')).toBe('いそは 行く')
  })
})

describe('ぬしに勝った直後（いその指摘 2026-12-14：丸いアイコンに話させない）', () => {
  it.each(Object.keys(STORY_CHAPTERS))(
    '%s：最初のひと言とその間は無音。次の窓からは間も含めて会話の曲',
    (areaId) => {
      const scene = { kind: 'won', areaId } as const
      const steps = sceneSteps(scene)
      let lines = 0
      for (const step of steps) {
        if (step.kind === 'talk') lines++
        expect(sceneBgm(scene, step)).toBe(lines < 2 ? null : 'bond')
      }
      expect(lines).toBeGreaterThanOrEqual(2)
    },
  )
  it('どの章も、ぬし本人が立って話し始め、最後まで その場にいる', () => {
    for (const areaId of Object.keys(STORY_CHAPTERS)) {
      const steps = sceneSteps({ kind: 'won', areaId })
      const boss = steps[0]?.kind === 'talk' ? steps[0].line.who : null
      expect(boss, areaId).not.toBe('narration')
      steps.forEach((_, i) => {
        expect(onStage(steps, i), areaId).toBe(boss)
      })
    }
  })
})

const VIEWS = Object.keys(STORY_VIEWS).filter((k): k is StoryView => k in STORY_VIEWS)
const SCREENS = [
  { width: 393, height: 852 },
  // いその端末の Chrome（上下の帯を除く）
  { width: 412, height: 733 },
  { width: 375, height: 667 },
  { width: 768, height: 1024 },
  { width: 1280, height: 720 },
]

describe('絵の替わり方（いその指摘 2026-12-14「ぱっと切り替わるのがぶつ切り感」）', () => {
  const turnsOf = (scene: StoryScene) => {
    const steps = sceneSteps(scene)
    const name = (i: number) => {
      const s = steps[i]
      return s?.kind === 'card' ? 'card' : s !== undefined && 'art' in s ? (s.art ?? 'place') : ''
    }
    return steps.flatMap((_, i) => {
      const turn = i === 0 ? null : turnOf(steps, i - 1, i)
      return turn === null ? [] : [`${name(i - 1)}→${name(i)} ${turn}`]
    })
  }
  it('続く絵はふつうに溶け、時間や場所が飛ぶ所と、暗い画面や白い光を通る所はゆっくり', () => {
    expect(turnsOf({ kind: 'prologue' })).toEqual([
      'reviewWaiting→homeCake melt',
      'homeCake→reviewEnvelope melt',
      'reviewEnvelope→memo melt',
      'memo→windowMother melt',
      'windowMother→reviewPorch slow',
      'reviewPorch→leave melt',
      'leave→reviewHill slow',
    ])
    expect(turnsOf({ kind: 'road', areaId: 'seatemple', stageIndex: 1 })).toEqual([
      'place→reviewCoral melt',
    ])
    expect(turnsOf({ kind: 'whistle' })).toEqual([
      'place→homeCake melt',
      'homeCake→reviewBird melt',
      'reviewBird→place melt',
    ])
    expect(turnsOf({ kind: 'road', areaId: 'forest', stageIndex: 1 })).toEqual([
      'place→mapNight melt',
      'mapNight→place melt',
    ])
    expect(turnsOf({ kind: 'road', areaId: 'forest', stageIndex: 2 })).toEqual([
      'place→homeCake melt',
      'homeCake→reviewHatTable melt',
      'reviewHatTable→place melt',
    ])
    expect(turnsOf({ kind: 'ending', areaId: 'forest' })).toEqual([
      'card→campfire slow',
      'campfire→homeThree slow',
      'homeThree→doorway melt',
      'doorway→homeThree melt',
      'homeThree→reviewWindowWave melt',
      'reviewWindowWave→card slow',
      'card→campfire slow',
      'campfire→sewing slow',
      'sewing→reviewSew slow',
      'reviewSew→campfire slow',
      'campfire→card slow',
    ])
    expect(turnsOf({ kind: 'ending', areaId: 'cave' })).toEqual([
      'card→nightSea slow',
      'nightSea→dawn melt',
      'dawn→sunrise slow',
      'sunrise→card slow',
    ])
    expect(turnsOf({ kind: 'ending', areaId: 'ruins' })).toEqual([
      'card→desertNight slow',
      'desertNight→card slow',
    ])
  })
  it('同じ絵が続く間は、同じ1枚。離れてもう一度出たら、別の1枚', () => {
    const steps = sceneSteps({ kind: 'ending', areaId: 'forest' })
    const campfires = steps.flatMap((step, i) =>
      artOf(step) === 'campfire' ? [layerStart(steps, i)] : [],
    )
    const starts = [...new Set(campfires)]
    expect(starts).toHaveLength(3)
    expect(starts.map((i) => artKey(steps, i))).toEqual(['campfire', 'campfire-2', 'campfire-3'])
  })
})

describe('絵への寄りと、話す人の顔（いその指摘 2026-12-14）', () => {
  it('どの寄りでも、絵の端の外は見えない', () => {
    for (const view of VIEWS) {
      expect(STORY_VIEWS[view][0], view).toBeGreaterThanOrEqual(1)
      for (const screen of SCREENS)
        for (const at of viewAnchor(view, screen)) {
          expect(at, view).toBeGreaterThanOrEqual(0)
          expect(at, view).toBeLessThanOrEqual(100)
        }
    }
    expect(viewTransform('whole', { width: 393, height: 852 })).toBe('scale(1) translate(0%, 0%)')
  })
  it('夜空は、拡大せずに目線だけを上げる（たき火・砂漠の夜・浜の夕暮れ。いその指摘 2026-12-14・16）', () => {
    expect(STORY_VIEWS.fireUp[0]).toBe(STORY_VIEWS.fireLow[0])
    expect(STORY_VIEWS.desertUp[0]).toBe(STORY_VIEWS.desertLow[0])
    expect(STORY_VIEWS.duskUp[0]).toBe(STORY_VIEWS.duskLow[0])
    for (const screen of SCREENS) {
      const down = (view: StoryView) => viewAnchor(view, screen)[1]
      expect([down('fireLow'), down('desertLow'), down('duskLow')]).toEqual([100, 100, 100])
      expect([down('fireUp'), down('desertUp'), down('duskUp')]).toEqual([0, 0, 0])
    }
  })
  it('どの画面の大きさでも、狙う物が横の真ん中・窓より上に来る（地図のてっぺん。いその指摘 2026-12-14）', () => {
    for (const screen of SCREENS) {
      const [scale, x, y] = STORY_VIEWS.mapTop
      const focus = [38, 50] as const
      const box = pictureBox(screen)
      const over = Math.max(1, 9 / 16 / (box.width / box.height))
      const down = Math.max(1, box.width / box.height / (9 / 16))
      const [ax, ay] = viewAnchor('mapTop', screen, focus)
      const at = [
        ax + (x * over - (over - 1) * focus[0] - ax) * scale,
        ay + (y * down - (down - 1) * focus[1] - ay) * scale,
      ]
      expect(at[0]).toBeCloseTo(50)
      expect((at[1] ?? 100) / 100).toBeLessThan(1 - 205 / screen.height)
    }
  })
  it('寄った所は次に替えるまで続き、絵が替わると全体に戻る', () => {
    const steps = sceneSteps({ kind: 'road', areaId: 'forest', stageIndex: 1 })
    const top = steps.findIndex((s) => s.view === 'mapTop')
    expect(top).toBeGreaterThan(0)
    expect(steps[top + 1]?.view).toBe('mapTop')
    const last = steps.findLastIndex((s) => artOf(s) === 'mapNight')
    expect(steps[last]?.view).toBe('mapTop')
    expect(steps[last + 1]).toMatchObject({ art: null, view: 'whole' })
  })
  it('寄る所の一覧（差し出す・指さす・見つめている物だけ。足すときは、storyViews.ts の物さしで確かめる）', () => {
    const viewsOf = (scene: StoryScene) => {
      const runs: string[] = []
      for (const s of sceneSteps(scene)) {
        const now = 'art' in s && s.art !== null ? `${s.art}:${s.view ?? 'whole'}` : null
        if (now !== null && runs.at(-1) !== now) runs.push(now)
      }
      return runs.filter((key) => !key.endsWith(':whole'))
    }
    expect(viewsOf({ kind: 'prologue' })).toEqual(['reviewHill:sky'])
    expect(viewsOf({ kind: 'road', areaId: 'forest', stageIndex: 1 })).toEqual([
      'mapNight:mapSea',
      'mapNight:mapTop',
      'mapNight:mapHome',
      'mapNight:mapTop',
    ])
    expect(viewsOf({ kind: 'ending', areaId: 'forest' })).toEqual([
      'reviewWindowWave:springFather',
      'sewing:sewingNear',
      'campfire:fireUp',
    ])
    expect(viewsOf({ kind: 'ending', areaId: 'cave' })).toEqual([])
    expect(viewsOf({ kind: 'ending', areaId: 'ruins' })).toEqual(['desertNight:desertUp'])
  })
  it('顔は、絵の中に本人がいない場面だけ。お父さん・いそと地の文には出さない', () => {
    const faces = (scene: StoryScene) =>
      sceneSteps(scene).flatMap((s) =>
        s.kind === 'talk' && faceOf(s) !== null ? [[s.line.who, s.art]] : [],
      )
    expect(faces({ kind: 'prologue' })).toEqual([
      ['mother', 'reviewWaiting'],
      ['mother', 'homeCake'],
      ['mother', 'homeCake'],
      ['mother', 'memo'],
      ['mother', 'reviewPorch'],
      ['mother', 'reviewPorch'],
      ['mother', 'reviewPorch'],
    ])
    expect(faces({ kind: 'road', areaId: 'forest', stageIndex: 1 })).toEqual([])
    expect(faces({ kind: 'road', areaId: 'forest', stageIndex: 2 })).toEqual([
      ['mother', 'reviewHatTable'],
      ['mother', 'reviewHatTable'],
    ])
    expect(faces({ kind: 'boss', areaId: 'festival', first: true })).toEqual([])
  })
})

describe('立ち絵を離して置く（standsFar。M27・M28）', () => {
  it('話す窓だけでなく、同じ絵の上の間（still）でも離れた置き方のまま（間の窓で ぬしの位置に一瞬 戻らない）', () => {
    const still = {
      kind: 'still',
      art: 'observatoryRoof',
      ms: 900,
      title: false,
      veil: null,
      letters: [],
      inTalk: true,
    } as const
    expect(standsFar(still)).toBe(true)
    expect(standsFar({ ...still, art: 'observatoryBox' })).toBe(false)
    expect(standsFar({ ...still, art: 'libraryJournal' })).toBe(false)
    expect(standsFar({ ...still, art: 'libraryLair' })).toBe(false)
    expect(standsFar({ ...still, art: null })).toBe(false)
    expect(standsFar(undefined)).toBe(false)
  })
})
