// 物語の場面の並びと、手書きの字（M22 の D2・D5）

import { describe, expect, it } from 'vitest'
import { breakSentences } from '../text/sentences.ts'
import { STORY_CHAPTERS, type StoryView } from '../text/story.ts'
import type { StoryScene } from '../ui/view/storyView.ts'
import { glueRuby, storyText } from './glue.ts'
import { HANDS, handLines, letterGlyphs } from './handwriting.ts'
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
  it('手紙は、勝った後の章の終わりで1回だけ（いその決定 2026-12-14）。ぬしの前と、勝った直後には出ない', () => {
    for (const areaId of Object.keys(STORY_CHAPTERS)) {
      const ending = sceneSteps({ kind: 'ending', areaId })
      const at = ending.findIndex((s) => s.kind === 'letter')
      expect(ending.filter((s) => s.kind === 'letter')).toHaveLength(1)
      expect(ending[at]).toMatchObject({ letter: STORY_CHAPTERS[areaId]?.letter, cue: 'paper' })
      // 渡す窓と、読んだ後の窓が、同じ絵のまま続く
      const scenery = layerStart(ending, at)
      expect(ending[scenery]?.kind, areaId).not.toBe('card')
      expect(layerStart(ending, at + 1), areaId).toBe(scenery)
      for (const scene of [
        { kind: 'boss', areaId, first: true },
        { kind: 'boss', areaId, first: false },
        { kind: 'won', areaId },
      ] as const)
        expect(
          sceneSteps(scene).every((s) => s.kind === 'talk' || isPause(s)),
          areaId,
        ).toBe(true)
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
    const neko = road('ruins', 3)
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
  it('ヨーヨンは数え直した後、ホウキンは数え直す前に間を置く', () => {
    const yoyon = sceneSteps({ kind: 'road', areaId: 'festival', stageIndex: 2 })
    const houkin = sceneSteps({ kind: 'road', areaId: 'library', stageIndex: 4 })
    expect(yoyon.slice(-3)).toMatchObject([
      { line: { who: 'yoyon', text: '……いーち。' } },
      { kind: 'still', inTalk: true },
      { line: { who: 'narration' } },
    ])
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
      expect(at, areaId).toBeGreaterThan(0)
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
  it('プロローグは家の曲（別れの朝も鳴らし続ける）。手紙を開く所と丘の風だけ曲を止め、題でタイトルの曲になる', () => {
    const steps = sceneSteps({ kind: 'prologue' })
    const runs: string[] = []
    for (const s of steps) {
      const now = s.quiet === true ? '無音' : (s.bgm ?? '画面の曲')
      if (runs.at(-1) !== now) runs.push(now)
    }
    expect(runs).toEqual(['home', '無音', 'home', '無音', 'title'])
    const hushed = steps.filter((s) => s.quiet === true)
    expect(hushed.length).toBeLessThan(10)
    expect(steps.at(-1)).toMatchObject({ kind: 'still', title: true })
  })
})

describe('音と光', () => {
  it('シシオウの長話で日が暮れ、止まった所から、帽子に手がのるまでは曲も止まる。勝負の前に、また明るくなる', () => {
    const steps = sceneSteps({ kind: 'boss', areaId: 'ruins', first: true })
    const stop = steps.findIndex((s) => s.quiet === true)
    expect([0, stop, stop + 5, steps.length - 1].map((i) => lightOf(steps, i))).toEqual([
      'day',
      'dusk',
      'dusk',
      'lit',
    ])
    expect(steps.map((s, i) => (s.quiet ? i : -1)).filter((i) => i >= 0)).toEqual([
      stop,
      stop + 1,
      stop + 2,
      stop + 3,
      stop + 4,
      stop + 5,
      stop + 6,
    ])
    // 曲は、最後の窓（さあ、今度は…）で入り直す
    expect(stop + 7).toBe(steps.length - 1)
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
  it('春の朝は白い光に消えて、次の暗い画面へ。章の終わりは、色に消えた後、次の朝の出発（暗い画面）で終わる', () => {
    const steps = sceneSteps({ kind: 'prologue' })
    const white = steps.findIndex((s) => s.kind === 'still' && s.veil === 'white')
    expect(steps[white + 1]?.kind).toBe('card')
    // 前のエリアのぬしの見送りは、次の章の入り口でなく、この章の終わりに出す（いその提案 2026-12-16）。
    // まだ次の章がない最後の章は、色に消えて終わってもよい（7章は、8章の前に出発を置いた。M26）
    const ids = Object.keys(STORY_CHAPTERS)
    for (const [i, areaId] of ids.entries()) {
      const ending = sceneSteps({ kind: 'ending', areaId })
      if (i === ids.length - 1 && ending.at(-1)?.kind === 'still') continue
      // 出発は、色に消えた後の暗い画面で始まり、暗い画面で終わる（途中に1枚絵の場面を挟んでもよい。6章の札。M26）
      const fade = ending.findIndex((s) => s.kind === 'still' && s.veil !== undefined)
      const from = fade >= 0 ? fade : ending.findLastIndex((s) => s.kind !== 'card')
      expect(ending[from], areaId).toMatchObject({ kind: 'still' })
      expect(
        ending.slice(from + 1).some((s) => s.kind === 'card'),
        areaId,
      ).toBe(true)
      expect(ending.at(-1)?.kind, areaId).toBe('card')
    }
  })
  it('1回だけの音は、その場面の はじめの1つだけ', () => {
    const steps = sceneSteps({ kind: 'prologue' })
    expect(steps.flatMap((s) => s.cue ?? [])).toEqual(['paper'])
  })
  it('2章の入り口は、海に近づく所から始まり、はじめから波の音（森を出る朝は1章の終わりへ。いその提案 2026-12-16）', () => {
    const steps = sceneSteps({ kind: 'entry', areaId: 'cave' })
    const near = steps.findIndex((s) => s.sound === 'waves')
    expect(near).toBe(0)
    expect(steps.slice(near).every((s) => s.sound === 'waves')).toBe(true)
  })
  it('帽子で目が隠れたら、その場面の終わりまで真っ暗で、お母さんの顔も出さない', () => {
    const steps = sceneSteps({ kind: 'prologue' })
    const from = steps.findIndex((s) => s.blind === true)
    const end = steps.findIndex((s) => artOf(s) === 'leave')
    expect(from).toBeGreaterThan(0)
    // 最後の1つは、暗がりのまま ひと晩が過ぎる間
    expect(steps.slice(from, end - 1).every((s) => s.blind === true && s.noFace === true)).toBe(
      true,
    )
    expect(steps[end - 1]).toMatchObject({ kind: 'still', veil: 'black' })
    expect(steps.slice(end).some((s) => s.blind === true)).toBe(false)
  })
  it('手紙を閉じた後は、文を出さずに、絵と音だけの間を置く', () => {
    for (const areaId of Object.keys(STORY_CHAPTERS)) {
      const steps = sceneSteps({ kind: 'ending', areaId })
      const letter = steps.findIndex((s) => s.kind === 'letter')
      expect(steps[letter + 1], areaId).toMatchObject({ kind: 'still', letters: [] })
    }
  })
})

describe('途中でやめた続き（resumeIndex）', () => {
  const line = { who: 'narration', text: 'あ' }
  const talk = (art: 'home' | 'memo' | 'leave'): SceneStep => ({ kind: 'talk', line, art })
  const steps: readonly SceneStep[] = [
    { kind: 'card', line },
    talk('home'),
    talk('home'),
    { kind: 'card', line },
    talk('memo'),
    talk('memo'),
    talk('leave'),
  ]
  const at = (...seen: string[]) => resumeIndex(steps, (art) => seen.includes(art))
  it('見ていた絵の、はじめの窓から。何も見ていなければ最初から', () => {
    expect(at()).toBe(0)
    expect(at('home')).toBe(1)
    expect(at('home', 'memo')).toBe(4)
    expect(at('home', 'memo', 'leave')).toBe(6)
  })
  it('あとから足した絵を見ていなければ、その手前から（読み飛ばさない）', () => {
    expect(at('home', 'leave')).toBe(1)
  })
  it('同じ絵がもう一度出る所は、別の絵として覚える（間を飛ばさない）', () => {
    const twice: readonly SceneStep[] = [talk('home'), talk('memo'), talk('memo'), talk('home')]
    expect(twice.map((_, i) => artKey(twice, i))).toEqual(['home', 'memo', 'memo', 'home-2'])
    const seen = ['home', 'memo']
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
  it('11章は神殿で砂のついた手紙を読み、翌朝は浜辺でタマテガメに見送られる', () => {
    const steps = sceneSteps({ kind: 'ending', areaId: 'seatemple' })
    const letter = steps.findIndex((s) => s.kind === 'letter')
    expect(skipTo(steps, 0)).toBe(letter)
    expect(steps[letter]).toMatchObject({
      art: 'seatempleHall',
      quiet: true,
      letter: { stage: 'trembling', sandy: true },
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
    const back = steps.findIndex((s) => s.kind === 'talk' && s.line.text.includes('{返|かえ}すよ'))
    expect(back).toBeGreaterThan(end)
    const letter = steps.findIndex((s) => s.kind === 'letter')
    expect(letter).toBeGreaterThan(back)
    expect(skipTo(steps, start)).toBe(letter)
    expect(steps[letter]).toMatchObject({
      art: 'toylandWorkshop',
      quiet: true,
      letter: { stage: 'trembling', worn: true },
    })
    expect(onStage(steps, steps.length - 1)).toBeNull()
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
  it('立つ印は 7章の ぬしの前と、8章の屋根の上・朝の丸屋根の中、9〜12章の ぬしの前・章末だけ（ほかの章の見え方は変わらない）', () => {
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
    expect(handLines(['おおきく なったな'], HANDS.trembling)[0]?.sign).toBe(false)
  })
  it('弱りは線の細さと乱れで見せる（strong → thin → shaky → faint → trembling）', () => {
    expect(HANDS.thin.stroke).toBeLessThan(HANDS.strong.stroke)
    expect(HANDS.shaky.edge).toBeGreaterThan(HANDS.thin.edge)
    expect(HANDS.faint.edge).toBeGreaterThan(HANDS.shaky.edge * 2)
    expect(HANDS.trembling.edge).toBeGreaterThan(HANDS.faint.edge)
    expect(HANDS.trembling.rise).toBeGreaterThan(HANDS.faint.rise)
    expect(HANDS.strong.fading).toBe(0)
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
      'card→home slow',
      'home→mapNight slow',
      'mapNight→homeThree slow',
      'homeThree→doorway melt',
      'doorway→homeThree melt',
      'homeThree→springMorning melt',
      'springMorning→card slow',
      'card→homeCake slow',
      'homeCake→birthday melt',
      'birthday→memo melt',
      'memo→windowMother melt',
      'windowMother→gift melt',
      'gift→leave slow',
      'leave→hill slow',
    ])
    expect(turnsOf({ kind: 'ending', areaId: 'forest' })).toEqual([
      'card→campfire slow',
      'campfire→sewing slow',
      'sewing→campfire slow',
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
    const sewing = steps.findIndex((s) => artOf(s) === 'sewing')
    expect(layerStart(steps, sewing - 1)).toBe(steps.findIndex((s) => artOf(s) === 'campfire'))
    expect(layerStart(steps, sewing)).toBe(sewing)
    expect(layerStart(steps, steps.length - 1)).toBeGreaterThan(sewing)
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
  it('どの画面の大きさでも、狙う物が横の真ん中・窓より上に来る（笛。いその指摘 2026-12-14）', () => {
    for (const screen of SCREENS) {
      const [scale, x, y] = STORY_VIEWS.giftWhistle
      const focus = [22, 50] as const
      const box = pictureBox(screen)
      const over = Math.max(1, 9 / 16 / (box.width / box.height))
      const down = Math.max(1, box.width / box.height / (9 / 16))
      const [ax, ay] = viewAnchor('giftWhistle', screen, focus)
      const at = [
        ax + (x * over - (over - 1) * focus[0] - ax) * scale,
        ay + (y * down - (down - 1) * focus[1] - ay) * scale,
      ]
      expect(at[0]).toBeCloseTo(50)
      expect((at[1] ?? 100) / 100).toBeLessThan(1 - 205 / screen.height)
    }
  })
  it('寄った所は次に替えるまで続き、絵が替わると全体に戻る', () => {
    const steps = sceneSteps({ kind: 'prologue' })
    const top = steps.findIndex((s) => s.view === 'mapTop')
    expect(steps[top + 1]?.view).toBe('mapTop')
    const spring = steps.findIndex((s) => s.view === 'springFather')
    expect(steps[spring - 1]?.view).not.toBe('springFather')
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
    expect(viewsOf({ kind: 'prologue' })).toEqual([
      'mapNight:mapSea',
      'mapNight:mapTop',
      'mapNight:mapHome',
      'mapNight:mapTop',
      'springMorning:springFather',
      'gift:giftHat',
      'gift:giftWhistle',
      'gift:giftBook',
      'leave:near',
      'hill:low',
      'hill:hillTop',
      'hill:sky',
    ])
    expect(viewsOf({ kind: 'ending', areaId: 'forest' })).toEqual([
      'sewing:sewingNear',
      'campfire:fireUp',
    ])
    expect(viewsOf({ kind: 'ending', areaId: 'cave' })).toEqual([])
    expect(viewsOf({ kind: 'ending', areaId: 'ruins' })).toEqual(['desertNight:desertUp'])
  })
  it('顔は、絵の中に本人がいない場面だけ。お父さん・いそと地の文には出さない', () => {
    const steps = sceneSteps({ kind: 'prologue' })
    const shown = steps.filter((s) => faceOf(s) !== null)
    expect(shown.map((s) => (s.kind === 'talk' ? [s.line.who, s.art] : []))).toEqual([
      ['mother', 'homeCake'],
      ['mother', 'memo'],
      ['mother', 'memo'],
    ])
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
