// 場面を、出す順の並び（会話の窓・暗い画面の文・手紙）にする（M22 の D2・D4）。純粋関数。

import { castleRematches, castleRetry } from '../text/castleStory.ts'
import {
  PROLOGUE,
  STORY_BEFORE_WHISTLE,
  STORY_CHAPTERS,
  STORY_TUTORIAL,
  type StoryAct,
  type StoryArt,
  type StoryBgm,
  type StoryCue,
  type StoryLetter,
  type StoryLight,
  type StoryLine,
  type StoryPage,
  type StorySound,
  type StoryView,
} from '../text/story.ts'
import { AREA_TRACKS, type TrackId } from '../ui/sound/bgm/tracks.ts'
import type { StoryScene } from '../ui/view/storyView.ts'

/** 絵の見せ方と音（story.ts の StoryPage・StoryLine） */
type Look = {
  readonly view?: StoryView
  readonly noFace?: true
  /** 目が隠れて、何も見えない */
  readonly blind?: true
  readonly quiet?: true
  readonly slow?: true
  readonly bgm?: StoryBgm
  readonly sound?: StorySound
  readonly cue?: StoryCue
  readonly light?: StoryLight
  readonly act?: StoryAct
  readonly flip?: true
  readonly asleep?: true
  readonly quietly?: true
  /** 暗い画面の後ろで、葉と雪が舞う（StoryPage の drift） */
  readonly drift?: true
}
export type SceneStep = Look &
  /** 会話の窓。art は物語の1枚絵（なければ、その場面のステージの道の絵） */
  (
    | { readonly kind: 'talk'; readonly line: StoryLine; readonly art: StoryArt | null }
    /** 窓を出さず、絵だけを見せる間（ms で次へ。押しても次へ）。手紙を並べたとき（letters）は、押すまで進まない（awaitsTap） */
    | {
        readonly kind: 'still'
        /** null なら、会話の途中の間（道や、立っている子だけが見える） */
        readonly art: StoryArt | null
        readonly ms: number
        readonly title: boolean
        /** 絵が消えていく色 */
        readonly veil: 'white' | 'black' | null
        readonly letters: readonly StoryLetter[]
        /** 会話の途中の間（StoryLine の pause）。窓ごとの1枚絵の上の間でも、会話の続きとして扱う（M23） */
        readonly inTalk?: true
      }
    /** 暗い画面の真ん中に、文だけ（プロローグの はじめと、時がたったとき） */
    | { readonly kind: 'card'; readonly line: StoryLine; readonly showName?: boolean }
    /** 手紙。art：後ろに残しておく絵 */
    | { readonly kind: 'letter'; readonly letter: StoryLetter; readonly art: StoryArt }
  )

const talk = (
  lines: readonly StoryLine[],
  art: StoryArt | null = null,
  look: Look = {},
): SceneStep[] => {
  // 寄る所は、次に替えるまで続く
  let view = look.view
  let flip = look.flip
  let blind: boolean | undefined = look.blind
  return lines.flatMap((line): SceneStep[] => {
    const { noFace, quiet, cue, light, act, asleep, quietly, pause } = line
    view = line.view ?? view
    flip = line.flip ?? flip
    blind = line.blind ?? blind
    const { sound, ...silent } = look
    const own: Look = {
      ...silent,
      ...(sound && line.noSound !== true && { sound }),
      ...(view && { view }),
      ...((noFace || blind) && { noFace: true as const }),
      ...(blind && { blind }),
      ...(quiet && { quiet }),
      ...(cue && { cue }),
      ...(light && { light }),
      ...(act && { act }),
      ...(flip && { flip }),
      ...(asleep && { asleep }),
      ...(quietly && { quietly }),
    }
    // 窓ごとの1枚絵（ぬしが差し出す物など）。なければ場面の絵
    const lineArt = line.art ?? art
    const step: SceneStep =
      line.dark === true
        ? { kind: 'card', line, ...own }
        : { kind: 'talk', line, art: lineArt, ...own }
    if (pause === undefined) return [step]
    // 間には、窓の音と動きを引きずらない
    const { cue: _cue, act: _act, light: _light, ...rest } = own
    const still: SceneStep = {
      ...rest,
      kind: 'still',
      art: pause.art ?? lineArt,
      ms: pause.ms,
      title: false,
      veil: null,
      letters: [],
      inTalk: true,
      ...(pause.act && { act: pause.act }),
      ...(pause.light && { light: pause.light }),
    }
    return [step, still]
  })
}

/** letters：その章までの手紙（最後の1通が、その章で渡されるもの） */
const pages = (list: readonly StoryPage[], letters: readonly StoryLetter[] = []): SceneStep[] =>
  list.flatMap(({ art, lines, view, noFace, quiet, slow, bgm, sound, cue, still, show, drift }) => {
    const look: Look = {
      ...(drift && { drift }),
      ...(view && { view }),
      ...(noFace && { noFace }),
      ...(quiet && { quiet }),
      ...(slow && { slow }),
      ...(bgm && { bgm }),
      ...(sound && { sound }),
    }
    // 1回だけの音は、場面が出た所で鳴らす
    const first = (steps: SceneStep[]): SceneStep[] =>
      cue === undefined ? steps : steps.map((step, i) => (i === 0 ? { ...step, cue } : step))
    const own = letters.at(-1)
    // 紙を開く音は、どの手紙でも鳴らす
    if (show === 'letter')
      return own === undefined || art === 'card'
        ? []
        : [{ kind: 'letter', letter: own, art, ...look, cue: 'paper' }]
    if (art === 'card') {
      // 暗転中に複数の人が話すときだけ名札を出す。いその独り言は従来どおり文だけ。
      const voices = new Set(lines.map((l) => l.who).filter((who) => who !== 'narration'))
      const showName = voices.size > 1
      return first(lines.map((line) => ({ kind: 'card', line, showName, ...look })))
    }
    const silent: SceneStep[] =
      still === undefined
        ? []
        : [
            {
              kind: 'still',
              art,
              ms: still,
              title: show === 'title',
              veil: show === 'white' || show === 'black' ? show : null,
              letters: show === 'letters' ? letters : [],
              ...look,
            },
          ]
    return first([...silent, ...talk(lines, art, look)])
  })

/** その章までの手紙（章の順） */
function lettersUntil(areaId: string): readonly StoryLetter[] {
  const ids = Object.keys(STORY_CHAPTERS)
  return ids.slice(0, ids.indexOf(areaId) + 1).flatMap((id) => STORY_CHAPTERS[id]?.letter ?? [])
}

export function sceneSteps(scene: StoryScene): readonly SceneStep[] {
  if (scene.kind === 'prologue') return pages(PROLOGUE)
  if (scene.kind === 'whistle') return talk(STORY_BEFORE_WHISTLE)
  if (scene.kind === 'tutorial') return talk(STORY_TUTORIAL[scene.part])
  if (scene.kind === 'boss' && scene.areaId === 'castle' && !scene.first) {
    const index = (Math.max(1, scene.clears ?? 1) - 1) % castleRematches.length
    const lines = scene.cleared ? (castleRematches[index] ?? castleRematches[0]) : castleRetry
    return talk(lines, null, { noFace: true })
  }
  const chapter = STORY_CHAPTERS[scene.areaId]
  if (chapter === undefined) return []
  switch (scene.kind) {
    case 'entry':
      return talk(chapter.entry, null, chapter.entrySound && { sound: chapter.entrySound })
    case 'road':
      return talk(chapter.road[scene.stageIndex] ?? [])
    case 'boss':
      if (scene.first) {
        if (scene.areaId !== 'skytemple') return talk(chapter.boss)
        // 初戦の前に先に読む。手紙を閉じたら大鐘の間に戻り、最初の手紙と字を見比べる。
        const first = STORY_CHAPTERS.forest?.letter
        const pair = first ? [first, chapter.letter] : [chapter.letter]
        return talk(chapter.boss, 'skyHall').flatMap((step): SceneStep[] => {
          if (step.kind !== 'talk' || step.line.papers === undefined) return [step]
          const show = step.line.papers === 'open' ? 'letter' : 'letters'
          const art = 'skyHall'
          return [
            step,
            ...pages([{ art, show, quiet: true, still: 900, lines: [] }], pair),
            ...pages([{ art, still: 680, lines: [] }]),
          ]
        })
      }
      return talk([(scene.cleared ? chapter.bossAgain : undefined) ?? chapter.bossShort])
    case 'won':
      // 最初のひと言と、その直後の間だけ静かにする。間にも同じ指定が渡るよう、窓に分ける前に付ける
      return talk(chapter.after.map((line, i) => (i === 0 ? { ...line, quiet: true } : line)))
    case 'ending':
      return pages(chapter.ending, lettersUntil(scene.areaId))
  }
}

/** 旅の仲間（道のわきへ下がらず、いっしょに前へ歩きだす。道中の相手にはならない） */
export const COMPANION = 'kinokon'

/** 道中で話すモンスター（baseId）。この子に勝った後に話す。だれも話さない・仲間と話すだけなら null */
export function roadTalker(areaId: string, stageIndex: number): string | null {
  const lines = STORY_CHAPTERS[areaId]?.road[stageIndex] ?? []
  return lines.find(({ who }) => !UNSEEN.has(who) && who !== COMPANION)?.who ?? null
}

/**
 * その窓の曲（null は無音、undefined なら画面の曲のまま）。
 * 道中はエリアの曲（勝負の後なので、後ろの画面の戦闘の曲を引きずらない）。
 * ぬしと初めて話す間は、専用の曲（いその決定 2026-12-14）。ぬしの曲は、話が終わって戦闘の画面が出るのと同時に入れる
 */
export function sceneBgm(
  scene: StoryScene,
  step: SceneStep | undefined,
): TrackId | null | undefined {
  if (step?.quiet === true) return null
  if (step?.bgm !== undefined) return step.bgm
  if (scene.kind === 'boss' && scene.first) return 'meet'
  // 章末は地図の上で再生する。手紙の前後で背後の地図の曲に戻さない。
  // 城の結末は勝利直後も中断からの再開も静寂を基本とし、専用画面で場面の曲を指定。
  if (scene.kind === 'won' || scene.kind === 'ending')
    return scene.areaId === 'castle' ? null : 'bond'
  return scene.kind === 'road' ? AREA_TRACKS[scene.areaId] : undefined
}

/**
 * 下に床があって、話す子を立たせてよい物語の1枚絵（8章の屋根の上と、朝の丸屋根の中。テンモンは立ち絵を重ねて出す。M27。9章の読書の部屋。M28）。
 * ほかの1枚絵は、絵の中に描いてあるか、だれも描かない絵なので立たせない
 */
const FLOOR_ARTS: ReadonlySet<StoryArt> = new Set([
  'reviewMoon',
  'reviewPond',
  'observatoryRoof',
  'observatoryDome',
  // 日誌の見開きには、話しているときもショカンの立ち絵を重ねない
  'libraryLair',
  // 10章は石橋の上だけ。岩の印に寄る間は、立ち絵を重ねない。
  'volcanoBridge',
  'reviewCoral',
  'seatempleHall',
  'seatempleBeach',
  'toylandWorkshop',
  'toylandMorning',
  'skyHall',
  'skyMorning',
  'iceHall',
  'forestHall',
])
/** 立ち絵を出せる背景か（道・ぬしの部屋、床のある1枚絵） */
const hasFloor = (art: StoryArt | null): boolean => art === null || FLOOR_ARTS.has(art)

/** 画面に立たない話し手（地の文と人。人は描かない） */
const UNSEEN: ReadonlySet<string> = new Set(['narration', 'iso', 'mother', 'father'])

/** 手紙を並べた所は、読み返す人がいるので、時間で送らない（いその指摘 2026-12-14「読み直してたのに」） */
export const awaitsTap = (step: SceneStep | undefined): boolean =>
  step?.kind === 'still' && step.letters.length > 0

/** 会話の途中の、文のない間（StoryLine の pause。物語の絵の上ではないもの） */
export const isPause = (step: SceneStep | undefined): boolean =>
  step?.kind === 'still' && (step.art === null || step.inTalk === true)

/**
 * その窓で道に立っているモンスター（いちばん最近に話した子）。いそや地の文の番でも、その場にいる。
 * まだだれも話していなければ host（勝ったばかりの相手。いなければ null）。
 * 物語の1枚絵（絵の中に描いてある。床のある絵 FLOOR_ARTS を除く）と、姿の見えない窓（StoryLine の unseen）では null。
 * その窓だけの絵（StoryLine の art。4章の いその絵）は、さかのぼるときに飛ばす（絵の前に話していた子が、絵の後も その場にいる）
 * 立つ印（StoryLine の enters）のある窓は、その子が話した窓と同じに扱う（話す前の地の文から立たせる。7章の ぬし）
 */
export function onStage(
  steps: readonly SceneStep[],
  index: number,
  host: string | null = null,
): string | null {
  const now = steps[index]
  // 絵だけに切り替わる間は立ち絵を外す
  if (now?.kind === 'still' && isPause(now))
    return hasFloor(now.art) ? onStage(steps, index - 1, host) : null
  // 手紙の間は立ち絵を外す。閉じた後の間に、同じ部屋に残っていた子だけをふわっと戻す。
  const prev = steps[index - 1]
  const beforeLetter = steps[index - 2]
  if (
    now?.kind === 'still' &&
    now.veil === null &&
    !now.title &&
    now.letters.length === 0 &&
    hasFloor(now.art) &&
    prev?.kind === 'letter' &&
    prev.art === now.art &&
    beforeLetter?.kind === 'talk' &&
    beforeLetter.art === now.art
  ) {
    return onStage(steps, index - 2, host)
  }
  if (now?.kind !== 'talk' || !hasFloor(now.art) || now.line.unseen === true) return null
  for (let i = index; i >= 0; i--) {
    const step = steps[i]
    if (isPause(step)) continue
    if (step?.kind === 'talk' && step.line.art !== undefined && !hasFloor(step.art)) continue
    if (step?.kind !== 'talk' || !hasFloor(step.art)) break
    if (!UNSEEN.has(step.line.who)) return step.line.who
    if (step.line.enters !== undefined) return step.line.enters
  }
  return host
}

/** 会話の後に歩きだす場面（別れてから進む間を入れる。すぐ戦闘や窓に続く場面には入れない） */
export const walksOn = (scene: StoryScene): boolean =>
  scene.kind === 'entry' || scene.kind === 'road'

/**
 * 途中でやめた続き：見た印のある、いちばん先の絵のはじめの窓（なければ最初から）。
 * 絵の名前で覚えるので、文が変わっても壊れない
 */
export function resumeIndex(steps: readonly SceneStep[], seen: (key: string) => boolean): number {
  const starts = artStarts(steps)
  // まだ見ていない絵の手前まで
  const unseen = starts.findIndex(({ key }) => !seen(key))
  const last = unseen === -1 ? starts.at(-1) : starts[unseen - 1]
  return last?.index ?? 0
}

/** その窓の絵の印の名前（絵の名前。同じ絵が離れてもう一度出たら home-2 のように分ける）。絵がなければ null */
export function artKey(steps: readonly SceneStep[], index: number): string | null {
  if (artOf(steps[index]) === null) return null
  return artStarts(steps).findLast((s) => s.index <= index)?.key ?? null
}

/** その窓の物語の1枚絵（なければ null） */
export function artOf(step: SceneStep | undefined): StoryArt | null {
  return step === undefined || step.kind === 'card' ? null : step.art
}

/** その窓の、部屋に さす光（印の付いた いちばん近い窓から続く。なければ null） */
export function lightOf(steps: readonly SceneStep[], index: number): StoryLight | null {
  return steps.slice(0, index + 1).findLast((s) => s.light !== undefined)?.light ?? null
}

/** 夜明けの線の明るさ（0〜）：dawn の絵が続いて何窓目か */
export function dawnLevel(steps: readonly SceneStep[], index: number): number {
  let level = 0
  while (artOf(steps[index - level - 1]) === 'dawn') level++
  return level
}

/** 絵が切り替わる窓（カードをはさんだ後も、切り替わり） */
function artStarts(
  steps: readonly SceneStep[],
): readonly { readonly index: number; readonly key: string }[] {
  const times = new Map<StoryArt, number>()
  return steps.flatMap((step, index) => {
    const art = artOf(step)
    if (art === null || artOf(steps[index - 1]) === art) return []
    const n = (times.get(art) ?? 0) + 1
    times.set(art, n)
    return [{ index, key: n === 1 ? art : `${art}-${n}` }]
  })
}

/** ［とばす］を出すか：2窓以上。キノコンの会話は飛ばせない（story.md 5章） */
export function canSkip(scene: StoryScene): boolean {
  if (scene.kind === 'tutorial') return false
  return sceneSteps(scene).filter((s) => s.kind !== 'letter').length >= 2
}

/** 飛ばした先：手紙がまだなら手紙（必ず1回は開く）、なければ終わり（null） */
export function skipTo(steps: readonly SceneStep[], index: number): number | null {
  const letter = steps.findIndex((s) => s.kind === 'letter')
  return letter > index ? letter : null
}
