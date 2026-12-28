// 会話の場面（M22 の D2）。プロローグ・エリアの入り口・道中は、道の絵を背景にした全面の場面。
// 知恵比べとぬしの前は、戦闘の画面の上に会話の窓だけを重ねる（相手はもう立っている）。
// 画面のどこを押しても次へ。文字送りの途中で押すと全部出す。何を出すかは sceneSteps（純粋関数）。

import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react'
import { toPlainText } from '../data/furigana.ts'
import { ART_URLS } from '../data/load.ts'
import type { Monster } from '../data/schema.ts'
import type { GameContext } from '../game/context.ts'
import type { DisplayMode } from '../game/types.ts'
import { say } from '../text/entry.ts'
import { TITLE } from '../text/screens.ts'
import { ART_TEXT, STORY_LABEL, type StoryLetter, type StoryLine } from '../text/story.ts'
import { preloadImage } from '../ui/art/preload.ts'
import { MonsterArt } from '../ui/components/MonsterArt.tsx'
import { Ruby } from '../ui/components/Ruby.tsx'
import { TypeText } from '../ui/components/TypeText.tsx'
import { INPUT_GUARD_MS } from '../ui/effects/playback.ts'
import { useInputGuard } from '../ui/effects/useInputGuard.ts'
import { useReducedMotion } from '../ui/effects/useReducedMotion.ts'
import { prepareBgm, setSceneBgm } from '../ui/sound/player.ts'
import type { StorySceneProps } from '../ui/story/types.ts'
import { backdropUrl } from '../ui/view/artView.ts'
import type { StoryScene } from '../ui/view/storyView.ts'
import { typeDurationMs } from '../ui/view/typewriter.ts'
import { CHALLENGE_HOLD_MS, CHALLENGE_MS, ChallengeBack, ChallengeBand } from './Challenge.tsx'
import { storyText } from './glue.ts'
import { LetterPaper, LetterSheet } from './LetterPaper.tsx'
import { type LogEntry, readLetter, speakerName, typedSoFar } from './logEntries.ts'
import { nextRoadUrl, RoadWalk, returnToRoad } from './RoadWalk.tsx'
import { pictureUrl, SceneLayer } from './SceneLayer.tsx'
import { SHARD_LAND_MS, ShardFall } from './ShardFall.tsx'
import { useStoryLog } from './StoryLog.tsx'
import { faceOf, standsFar } from './sceneArt.ts'
import {
  artKey,
  artOf,
  awaitsTap,
  COMPANION,
  canSkip,
  isPause,
  lightOf,
  onStage,
  resumeIndex,
  roadTalker,
  type SceneStep,
  sceneBgm,
  sceneSteps,
  skipTo,
  walksOn,
} from './sceneSteps.ts'
import { playCue, prepareSounds, setAmbience } from './sound.ts'
import { TalkBox } from './TalkBox.tsx'
import {
  CLOSE_MS,
  LETTER_CLOSE_MS,
  layerStart,
  TURN_MS,
  TURN_REDUCED,
  type Turn,
  TYPE_LAG_MS,
  turnOf,
} from './turn.ts'
import { useScreenSize } from './useScreenSize.ts'
import { afterVisible } from './visibleTimer.ts'

/** 白い霧が、画面をおおうまで（story.css の st-mist） */
const MIST_IN_MS = { end: 1800, skip: 1100 } as const
/**
 * 道中の会話の終わり（いその指摘 2026-12-14「ぶつ切り感」）：窓が閉じる → 話していた子が、はねて
 * 道のわきへ下がる → ひと呼吸 → 歩きだす。だれも立っていなければ、窓が閉じるだけ（story.css の st-part）
 */
const PART_MS = { withMonster: 1100, windowOnly: 520, reduced: 200, gone: 300 } as const
/** 章の終わりは、白い光や暗がりから、ゆっくり地図が見えてくる（story.css の st-part[data-scene="ending"]） */
const ENDING_OUT_MS = 900
/** 会話の文の字（story.css の .st-text と同じ太さ） */
const TALK_FONT = '500 17px "Zen Maru Gothic"'
/** そのほかの場面の終わり・［とばす］：場面ごと、すっと消す（story.css の st-fade-out・st-quick） */
const FADE_OUT_MS = 250
/** 場面に入ってから、はじめの窓が出るまで（後ろの絵が見えてから。戦闘の画面の上では、もう見えている） */
const FIRST_WAIT_MS = { full: 480, over: 200, card: 300, meet: 1300, move: 1300 } as const
// move：章の終わりは、ぬしの部屋から場所を移した後。何もない暗がりで、ひと呼吸おいてから文を出す
/** 暗い画面の文が出そろうまで（story.css の st-card-text） */
const CARD_TEXT_MS = 600
/** 題の絵が出そろうまで（story.css の st-title）。それまでの連打で、題を飛ばさない */
const TITLE_IN_MS = 3800
/** 次の絵の読み込みを待つ、いちばん長い時間（待つ間は、前の絵を出したまま） */
const LOAD_WAIT_MS = 3000
/** 溶けている途中に押されたとき、残りを速く終わらせる倍率 */
const HURRY = 4

/** いま出している窓 */
type Shown = {
  readonly index: number
  /** 下に残している前の1枚（その窓の番号）。溶け終わったら null */
  readonly under: number | null
  readonly turn: Turn | null
  /** 窓が出るまで待つ時間（ミリ秒）と、文字送りの始まる時刻 */
  readonly wait: number
  readonly at: number
  /** 窓を ふわっと出し直した番号（話す人が替わるだけの間は、出し直さない） */
  readonly boxAt: number
}
/** ?story の一覧で見るときの、笛の星の見本 */
const SAMPLE_STAR = { from: 0.4, to: 0.55 } as const
const hasBox = (step: SceneStep | undefined) => step?.kind === 'talk'
const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))
const readyForPicture = (url: string | null) =>
  url === null ? Promise.resolve() : Promise.race([preloadImage(url), wait(LOAD_WAIT_MS)])

/** 宙に浮く子の見た目（baseId → story.css のクラス）。ほかの子は道に立つ */
const FLOATING: Readonly<Record<string, string>> = {
  yorupata: 'st-mon-wing',
  chouchin: 'st-mon-float',
  // 神殿の道で泳ぐ子。砂から顔を出すチンアナと柱に巻きつくカドバンは足もとを浮かせない。
  otoshigon: 'st-mon-float',
  eimon: 'st-mon-float',
  kaigaraika: 'st-mon-float',
  kabutozame: 'st-mon-float',
  shachigane: 'st-mon-float',
  shizukazuno: 'st-mon-float',
  shizumori: 'st-mon-float',
}

/** 道中だけ、枠に収めた立ち絵を足もとを基準に拡大・縮小する。
 * 幅が同じでも翼や角が広い子は顔が小さくなる。戦闘の倍率とは別に、体格と顔の見え方で決める。
 * もともと幅の広いヨルパタと、背の高い子は［とばす］の下に収める。 */
const ROAD_ZOOM: Readonly<Record<string, number>> = {
  kinokon: 0.9,
  hanapyon: 0.92,
  hitoden: 0.9,
  hasamin: 1.04,
  chouchin: 1.12,
  sunapyon: 0.9,
  sasorin: 1.1,
  oumun: 1.04,
  suikame: 1.11,
  goringo: 1.32,
  yamaneru: 0.91,
  mochiyaku: 1.34,
  sorikuzuri: 1.25,
  konmen: 0.92,
  shishimee: 1.15,
  fuezuru: 1.15,
  nejichu: 0.9,
  joukisai: 1.4,
  tsukimin: 0.92,
  tsukiboe: 1.12,
  hoshikujaku: 1.2,
  tsukinowa: 1.22,
  nazofin: 1.12,
  houkin: 1.18,
  mojikui: 1.2,
  zousho: 1.44,
  kurozuno: 1.15,
  gotsutokage: 1.22,
  hibayabusa: 1.36,
  yoroiwani: 1.35,
  hinokiba: 1.38,
  kazandon: 1.5,
  eimon: 1.2,
  kadoban: 1.14,
  kabutozame: 1.38,
  shachigane: 1.45,
  kishabu: 1.22,
  burikinaito: 1.36,
  tsugihagi: 1.45,
  soratsubame: 1.1,
  haneuma: 1.46,
  kondoru: 1.5,
  kumoryu: 1.58,
  yoroipen: 1.15,
  tateazarashi: 1.2,
  fubukizuno: 1.41,
  ookiba: 1.59,
  yamineko: 1.12,
  kitsunebi: 1.22,
  kinoshishi: 1.38,
  kokejika: 1.53,
}

export function Scene({
  scene,
  ctx,
  mode,
  guard,
  seenArt,
  onLetterRead,
  onArt,
  star = SAMPLE_STAR,
  gallery = false,
  onDone,
}: StorySceneProps) {
  const reduced = useReducedMotion()
  const screen = useScreenSize()
  const steps = sceneSteps(scene)
  // 戦闘の画面の上に窓だけを重ねるのは、知恵比べと、ぬしの前の2回目から。
  // ぬしと初めて話すときは、ぬしの部屋だけを見せる（いその決定 2026-12-14。どの ぬしも）
  const meeting = scene.kind === 'boss' && scene.first
  // 一覧で再戦の会話を読むときは、戦闘画面の代わりに部屋と立ち絵を出す。
  const showBoss = meeting || (gallery && scene.kind === 'boss')
  const over = scene.kind === 'tutorial' || (scene.kind === 'boss' && !showBoss)
  const [shown, setShown] = useState<Shown>(() => {
    const index =
      meeting && scene.afterLetter
        ? steps.findIndex((step) => step.kind === 'letter') + 1
        : seenArt === undefined
          ? 0
          : resumeIndex(steps, seenArt)
    const first = meeting
      ? 'meet'
      : steps[index]?.kind === 'card'
        ? scene.kind === 'ending'
          ? 'move'
          : 'card'
        : over
          ? 'over'
          : 'full'
    const before = reduced ? 0 : scene.kind === 'road' && index === 0 ? 1450 : FIRST_WAIT_MS[first]
    return {
      index,
      under: null,
      turn: null,
      wait: before,
      at: performance.now() + before,
      boxAt: index,
    }
  })
  const { index, under, turn, at: shownAt } = shown
  const step = steps[index]
  const log = useStoryLog(index, mode)
  const [revealed, setRevealed] = useState(false)
  /** 押されたら、待たずに全部出す */
  const lead = revealed ? 0 : shown.wait
  // 行き先。前の窓を閉じている間だけ入る
  const [closing, setClosing] = useState<number | null>(null)
  // 終わり方の間（ミリ秒）。プロローグは白い霧に包まれてから閉じ（その霧が晴れて、地図になる。
  // MapArrival）、道中は話していた子と別れてから歩きだす
  const [leaveMs, setLeaveMs] = useState<number | null>(null)
  const [quick, setQuick] = useState<'fade' | 'part' | null>(null)
  const leaving = leaveMs !== null
  // 別れの途中で地が抜けないよう、道が読めてから溶かし始め、終わりまでの時間を数える。
  const [roadReady, setRoadReady] = useState(false)
  const roadMs =
    step !== undefined && returnToRoad(scene, step, ctx)
      ? (reduced ? TURN_REDUCED : TURN_MS.melt).ms
      : 0
  const waitForRoad = roadMs > 0 && !roadReady
  const challenge = meeting && leaving
  const sceneRoot = useRef<HTMLDivElement>(null)
  const canSkipChallenge = useRef(false)
  useEffect(() => {
    if (!challenge) return
    // 裏で帯だけが消えてしまわないように、効果音と同じところで動きと入力待ちも止める。
    const sync = () => sceneRoot.current?.toggleAttribute('data-paused', document.hidden)
    sync()
    document.addEventListener('visibilitychange', sync)
    const cancel = afterVisible(CHALLENGE_HOLD_MS, () => {
      canSkipChallenge.current = true
    })
    return () => {
      document.removeEventListener('visibilitychange', sync)
      cancel()
    }
  }, [challenge])
  const rival = scene.kind === 'road' ? roadTalker(scene.areaId, scene.stageIndex) : null
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    if (leaveMs === null || waitForRoad) return
    return afterVisible(leaveMs, () => done.current())
  }, [leaveMs, waitForRoad])
  // ぬしに勝った会話の間に、次のクリアの画面の曲を作っておく（無音の間を作らない）。
  // 焚き火などの背景の音も、場面が替わる所で作ると画面が止まるので、先に作る
  useEffect(() => {
    if (scene.kind === 'boss') prepareBgm('boss')
    if (scene.kind !== 'won') return
    // 最初のひと言を読んでいる間に、続きの会話の曲を先に読む
    prepareBgm('bond')
    prepareBgm('clear')
    prepareSounds(sceneSteps({ kind: 'ending', areaId: scene.areaId }))
  }, [scene])
  // この場面の絵を、出す順に先に読み込んでおく
  // biome-ignore lint/correctness/useExhaustiveDependencies: 場面の始まりに1回だけ
  useEffect(() => {
    let on = true
    const urls = new Set(steps.slice(index).flatMap((s) => pictureUrl(scene, s, ctx) ?? []))
    if (scene.kind === 'road') {
      void readyForPicture(nextRoadUrl(scene, ctx)).then(() => {
        if (on) setRoadReady(true)
      })
    }
    void (async () => {
      for (const url of urls) if (on) await preloadImage(url)
    })()
    return () => {
      on = false
    }
  }, [])
  // この場面の文の字も先に読み込む（窓が開いてから、字の形が入れ替わって見えないように）
  // biome-ignore lint/correctness/useExhaustiveDependencies: 場面の始まりに1回だけ
  useEffect(() => {
    const text = steps.map((s) => (s.kind === 'talk' ? s.line.text : '')).join('')
    // 読めなくても、ブラウザが表示のときに読み直すか、代わりの字で出す
    document.fonts.load(TALK_FONT, text).catch(() => {})
  }, [])
  const layer = useRef<HTMLDivElement>(null)
  const stage = onStage(steps, index, rival)
  // 見ている絵を知らせる（続きから読めるように、App が印を付ける）
  const shownArt = artKey(steps, index)
  const artSeen = useRef(onArt)
  artSeen.current = onArt
  useEffect(() => {
    if (shownArt !== null) artSeen.current?.(shownArt)
  }, [shownArt])
  // 場面の曲。静かな窓では止め、決めていなければ画面の曲のまま。戻すのは場面が終わったときだけ
  // （曲が替わるたびに戻すと、間に画面の曲が一瞬 入ってしまう）
  const bgm = sceneBgm(scene, step)
  useEffect(() => setSceneBgm(bgm), [bgm])
  // 家の曲を使う章末だけ、会話曲を優先してから回想の録音を読む。
  const needsHome = scene.kind === 'ending' && steps.some((s) => s.bgm === 'home')
  useEffect(() => {
    if (needsHome) prepareBgm('home')
  }, [needsHome])
  useEffect(() => () => setSceneBgm(undefined), [])
  // 背景の音。場面の間は鳴らし続け、終わったら消す（押すたびに呼ぶのは、まだ鳴らせなかったときに鳴らし直すため）
  const sound = step?.sound ?? null
  // biome-ignore lint/correctness/useExhaustiveDependencies: 窓が替わるたびに確かめる
  useEffect(() => setAmbience(sound), [sound, index])
  useEffect(() => () => setAmbience(null), [])
  // 1回だけの音。会話の窓では文が出終わってから、絵だけの間と暗い画面では出たときに
  const cue = step?.cue
  const cueAt =
    step?.kind === 'talk' && !revealed
      ? typeDurationMs(storyText(step.line.text, mode), reduced)
      : 0
  // かけらの音は、文の終わりではなく、手もとに着いた時に
  const fxOf = (i: number) => {
    const s = steps[i]
    return s?.kind === 'talk' ? s.line.fx : undefined
  }
  const fx = fxOf(index) ?? (fxOf(index - 1) === undefined ? null : 'out')
  const cueDelay = fx === 'fall' ? SHARD_LAND_MS : cueAt + lead
  const cued = useRef(-1)
  useEffect(() => {
    if (cue === undefined || cued.current === index) return
    return afterVisible(cueDelay, () => {
      cued.current = index
      playCue(cue)
    })
  }, [cue, index, cueDelay])
  // 絵だけを見せる間は、時間で次へ進む
  const forward = useRef(() => {})
  const stillMs = step?.kind === 'still' && !awaitsTap(step) ? step.ms : null
  // biome-ignore lint/correctness/useExhaustiveDependencies: 窓が替わるたびに数え直す
  useEffect(() => {
    if (stillMs === null) return
    return afterVisible(stillMs + shown.wait, () => forward.current())
  }, [stillMs, index])
  // 会話から手紙に替わった直後の連打で、手紙を閉じてしまわないように
  const stepGuard = useInputGuard(
    `${step?.kind}:${layerStart(steps, index)}:${log.open}`,
    log.open,
    INPUT_GUARD_MS,
  )
  // 次の窓へ：絵が替わるなら、前の1枚を下に残して、次の1枚を上から溶かす
  const show = (to: number) => {
    const next = over ? null : turnOf(steps, index, to)
    const fresh = next !== null || !hasBox(step) || !hasBox(steps[to])
    const before = next === null ? 0 : (reduced ? TURN_REDUCED : TURN_MS[next]).wait
    setShown((s) => ({
      index: to,
      under: next === null ? s.under : index,
      turn: next ?? s.turn,
      wait: before,
      at: performance.now() + before + (fresh && !reduced ? TYPE_LAG_MS : 0),
      boxAt: fresh ? to : s.boxAt,
    }))
    setRevealed(false)
    setClosing(null)
  }
  const showNow = useRef(show)
  showNow.current = show
  const closeMs = reduced ? 0 : step?.kind === 'letter' ? LETTER_CLOSE_MS : CLOSE_MS
  // 窓を閉じ、次の絵が読み込めてから替える（待つ間は前の絵のまま。黒や白が出ない）
  // biome-ignore lint/correctness/useExhaustiveDependencies: 行き先が決まったときに1回だけ
  useEffect(() => {
    if (closing === null) return
    let on = true
    const url = pictureUrl(scene, steps[closing], ctx)
    void Promise.all([wait(closeMs), readyForPicture(url)]).then(() => {
      if (on) showNow.current(closing)
    })
    return () => {
      on = false
    }
  }, [closing])
  const meltMs = turn === null ? null : (reduced ? TURN_REDUCED : TURN_MS[turn]).ms
  const melted = useCallback(() => setShown((s) => ({ ...s, under: null })), [])
  // 溶け終わりの知らせが来なかったときの保険
  useEffect(() => {
    if (under === null || meltMs === null) return
    const timer = window.setTimeout(melted, meltMs + 1000)
    return () => window.clearTimeout(timer)
  }, [under, meltMs, melted])
  if (step === undefined) return null

  // この場面で実際に出た文だけ。途中から再開したり、手紙まで飛ばしたりしても先を見せない。
  const currentLine = (): LogEntry | null => {
    if (step.kind !== 'talk' && step.kind !== 'card') return null
    const elapsed = performance.now() - shownAt
    if (!revealed && elapsed < 0) return null
    const text = storyText(step.line.text, mode)
    return {
      speaker: speakerName(step.line, monsterOf(step.line.who, ctx)?.name),
      text: step.kind === 'talk' && !revealed && !reduced ? typedSoFar(text, elapsed) : text,
    }
  }
  // 別れ終わる時。入り口の会話は、そのあとステージ一覧へふわっと移る
  const goneAt = partMs(stage !== null, reduced)
  const go = (to: number | null) => {
    // 終わり方の間は、プロローグの霧なら待ち、道中なら押せばすぐ歩きだす
    if (leaving) {
      if (roadMs > 0) return
      if (challenge && !canSkipChallenge.current) return
      if (scene.kind !== 'prologue') onDone()
      return
    }
    if (closing !== null && to !== null) return
    if (to === null || to >= steps.length) {
      if (scene.kind === 'prologue') setLeaveMs(MIST_IN_MS[to === null ? 'skip' : 'end'])
      // ぬしと初めて話した後は、飛ばした人にも、勝負が始まる合図を見せる
      else if (meeting) {
        setLeaveMs(CHALLENGE_MS[reduced ? 'reduced' : 'full'])
      }
      // 最後の1枚も窓間と同じように溶かす。飛ばしたときは別れの動きだけ省く。
      else if (roadMs > 0) {
        if (to === null) setQuick('part')
        setLeaveMs(to === null ? roadMs : Math.max(goneAt, roadMs))
      }
      // 飛ばした人（to が null）は待たせない
      else if (to !== null && walksOn(scene))
        setLeaveMs(goneAt + (scene.kind === 'entry' && !reduced ? PART_MS.gone : 0))
      else if (to !== null && scene.kind === 'ending' && !reduced) setLeaveMs(ENDING_OUT_MS)
      else if (reduced) onDone()
      else {
        // 道中で場面ごと消すと、下の画面が見えるので、窓と立っている子だけを消す
        setQuick(scene.kind === 'road' ? 'part' : 'fade')
        setLeaveMs(FADE_OUT_MS)
      }
      setClosing(null)
      return
    }
    // 窓が閉じる・開く所と、絵が替わる所は、前の窓を閉じてから。続く窓は、すぐ替える
    log.remember(step.kind === 'letter' ? readLetter(step.letter) : currentLine())
    const turns = !over && turnOf(steps, index, to) !== null
    if (turns || (step.kind !== 'card' && (!hasBox(step) || !hasBox(steps[to])))) setClosing(to)
    else show(to)
  }
  /** 溶けている途中なら、残りを速く終わらせる */
  const hurry = () => {
    for (const a of layer.current?.getAnimations() ?? []) a.updatePlaybackRate(HURRY)
  }
  forward.current = () => {
    if (!leaving && step.kind === 'still') go(index + 1)
  }
  const line = step.kind === 'talk' ? step.line : null
  const art = 'art' in step ? step.art : null
  const letter = step.kind === 'letter' ? step.letter : null
  const title = step.kind === 'still' && step.title
  const text = line === null ? '' : storyText(line.text, mode)
  const typeMs = revealed ? 0 : typeDurationMs(text, reduced)
  // 押して先へ進める時（それまでに押したら、残りを全部出す）
  const readyMs =
    step.kind === 'talk' ? typeMs : step.kind === 'card' && !reduced ? CARD_TEXT_MS : 0
  const onTap = stepGuard(
    guard(
      () => {
        // 手紙を閉じる経路は［読んだよ］だけ。背後の会話を進めて読了印を飛ばさない。
        if (closing !== null || letter !== null) return
        hurry()
        const passed = performance.now() - shownAt
        if (title && !leaving && !reduced && passed < TITLE_IN_MS) return
        // 手紙を並べた所は、出てすぐの連打で閉じない
        if (step.kind === 'still' && awaitsTap(step) && !leaving && passed < step.ms) return
        if (step.kind === 'still' || revealed || leaving || passed >= readyMs) go(index + 1)
        else setRevealed(true)
      },
      { silent: true },
    ),
    { silent: true },
  )
  const face = step.kind === 'talk' ? faceOf(step) : null
  const speaker = line === null ? undefined : monsterOf(line.who, ctx)
  // 日誌のアップや、ぬしが出る前に飛ばしたら、最後の窓の部屋とぬしで勝負を始める。
  // 読んだ位置は動かさず、飛ばしたせりふや効果音を出さない。
  const backForChallenge = challenge && stage === null
  const pictureIndex = backForChallenge ? steps.length - 1 : index
  const actor = backForChallenge ? onStage(steps, pictureIndex) : stage
  const standing = actor === null ? undefined : monsterOf(actor, ctx)
  const fadeIn = !reduced && (showBoss || scene.kind === 'ending')
  const parting = leaving && scene.kind !== 'prologue'
  // 仲間になったばかりの子は、戦闘の画面ではもう仲間の帯へ移っている。会話の間は、相手のいた所に立たせておく
  const joined = scene.kind === 'tutorial' && scene.part === 'after'
  const light = lightOf(steps, index)
  return (
    <>
      <div
        ref={sceneRoot}
        className={[
          'st',
          over ? 'st-over' : 'st-full',
          index === 0 ? 'st-first' : '',
          scene.kind === 'road' && index === 0 && !revealed && !leaving && !quick
            ? 'st-arrive'
            : '',
          meeting || scene.kind === 'won' || (index === 0 && step.kind === 'card')
            ? 'st-at-once'
            : '',
          meeting ? 'st-meet' : '',
          closing === null ? '' : 'st-closing',
          // 次の窓でも同じ子が立っているなら、窓だけを閉じる
          closing !== null && onStage(steps, closing, rival) === stage ? 'st-stay' : '',
          step.quietly === true ? 'st-quietly' : '',
          challenge
            ? 'st-challenge'
            : quick === null
              ? parting
                ? 'st-part'
                : ''
              : quick === 'fade'
                ? 'st-fade-out'
                : 'st-quick',
        ].join(' ')}
        role="dialog"
        aria-modal="true"
        aria-hidden={letter === null ? undefined : true}
        data-scene={scene.kind}
        data-maou-talk={(over && scene.kind === 'boss' && scene.areaId === 'castle') || undefined}
        style={{ '--gone-at': `${goneAt}ms`, '--wait': `${lead}ms` } as CSSProperties}
      >
        {/* 前の1枚の上に、今の1枚。key は「いつから続いている1枚か」なので、下に回っても作り直されない */}
        {over
          ? null
          : [backForChallenge ? null : under, pictureIndex].map((i, top) =>
              i === null ? null : (
                <SceneLayer
                  key={layerStart(steps, i)}
                  ref={top === 1 ? layer : undefined}
                  scene={scene}
                  steps={steps}
                  index={i}
                  ctx={ctx}
                  mode={mode}
                  screen={screen}
                  meltMs={top === 1 && under !== null && !backForChallenge ? meltMs : null}
                  onMelted={melted}
                />
              ),
            )}
        {parting && roadMs > 0 && roadReady && scene.kind === 'road' ? (
          <div
            className="st-layer st-melt st-resume"
            style={{ '--melt': `${roadMs}ms` } as CSSProperties}
            aria-hidden="true"
          >
            <RoadWalk scene={scene} ctx={ctx} mode={mode} reflect={false} returning />
          </div>
        ) : null}
        {fx === null ? null : <ShardFall fx={fx} star={star} />}
        {!challenge ? null : <ChallengeBack />}
        {standing !== undefined && (!over || joined) ? (
          <div
            key={standing.id}
            data-art={artOf(steps[pictureIndex])}
            style={
              scene.kind === 'road'
                ? ({ '--road-zoom': ROAD_ZOOM[standing.baseId] } as CSSProperties)
                : undefined
            }
            className={`st-mon ${joined ? 'st-mon-joined' : standsFar(steps[pictureIndex]) ? 'st-mon-far' : showBoss || scene.kind === 'won' || scene.kind === 'ending' ? 'st-mon-boss' : stage === COMPANION ? 'st-mon-with' : ''} ${light === null ? '' : `st-tint-${light}`} ${FLOATING[standing.baseId] ?? ''}`}
          >
            <div className="st-entrance">
              <div
                className={[
                  'st-mon-act',
                  backForChallenge || step.act === undefined ? '' : `st-act-${step.act}`,
                  !backForChallenge && step.flip === true ? 'st-flip' : '',
                  !backForChallenge && step.asleep === true ? 'st-asleep' : '',
                ].join(' ')}
              >
                <MonsterArt
                  art={standing.art}
                  catalog={ctx.content.art}
                  label={toPlainText(standing.name)}
                  imageRef={fadeIn ? waitForPortrait : undefined}
                  className={fadeIn ? 'st-mon-art st-appear' : 'st-mon-art'}
                  emojiClassName="text-8xl"
                />
              </div>
            </div>
          </div>
        ) : null}
        {title ? <GameTitle ctx={ctx} /> : null}
        {step.kind === 'still' && step.letters.length > 0 ? (
          <>
            <LetterRow letters={step.letters} mode={mode} />
            <i
              className="st-cue st-cue-foot"
              style={{ animationDelay: `${step.ms + lead}ms, ${step.ms + lead}ms` }}
              aria-hidden="true"
            >
              ▼
            </i>
          </>
        ) : null}
        {line === null ? null : (
          <div key={shown.boxAt} className="st-box" aria-live="polite">
            <TalkBox who={line.who}>
              {/* 紙に書いてある字は絵の中にあるので、読み上げ用に文でも置く */}
              {art !== null && ART_TEXT[art] !== undefined ? (
                <p className="sr-only">{ART_TEXT[art]}</p>
              ) : null}
              {face === null ? null : (
                <img key={face} className="st-face" src={face} alt="" draggable={false} />
              )}
              <SpeakerName line={line} name={speaker?.name} mode={mode} />
              <p className="st-text ruby-lines">
                <TypeText
                  key={index}
                  text={text}
                  mode={mode}
                  startedAt={shownAt}
                  revealed={revealed}
                />
              </p>
              {/* 続きの印は、文が出そろってから */}
              <i
                key={`${index}-${revealed}`}
                className="st-cue"
                style={{ animationDelay: `${typeMs + lead}ms, ${typeMs + lead}ms` }}
                aria-hidden="true"
              >
                ▼
              </i>
            </TalkBox>
          </div>
        )}
        {step.kind === 'card' ? (
          <div className={`st-card ${revealed ? 'st-shown' : ''}`}>
            <p key={index} className="st-card-text ruby-lines" aria-live="polite">
              {step.showName ? (
                <SpeakerName
                  line={step.line}
                  name={monsterOf(step.line.who, ctx)?.name}
                  mode={mode}
                />
              ) : null}
              {/* 文ごとに行を分ける（「今日は、」が前の文の行に残らないように） */}
              {storyText(step.line.text, mode)
                .split('\n')
                .map((sentence) => (
                  <span key={sentence} className="block">
                    <Ruby text={sentence} mode={mode} />
                  </span>
                ))}
            </p>
            {/* 続きの印は、文が見えてから */}
            <i
              key={`${index}-${revealed}`}
              className="st-cue"
              style={{ animationDelay: `${lead + (revealed ? 0 : CARD_TEXT_MS)}ms` }}
              aria-hidden="true"
            >
              ▼
            </i>
          </div>
        ) : null}
        {!challenge || standing === undefined ? null : (
          <ChallengeBand name={standing.name} mode={mode} />
        )}
        <button
          type="button"
          className="st-tap"
          disabled={letter !== null}
          onClick={onTap}
          aria-label={toPlainText(STORY_LABEL.next)}
        />
        {leaving && !parting ? (
          <div className="st-mist" style={{ animationDuration: `${leaveMs}ms` }} />
        ) : null}
        {!leaving &&
        closing === null &&
        letter === null &&
        (step.kind !== 'still' || awaitsTap(step))
          ? log.button(currentLine)
          : null}
        {!parting &&
        !title &&
        letter === null &&
        canSkip(scene) &&
        skippable(scene, index, steps.length - (isPause(steps.at(-1)) ? 1 : 0)) ? (
          <button
            type="button"
            className="st-skip"
            disabled={log.open}
            onClick={guard(() => go(skipTo(steps, index)))}
          >
            <Ruby text={STORY_LABEL.skip} mode={mode} />
            <span aria-hidden="true">▶▶</span>
          </button>
        ) : null}
      </div>
      {letter === null ? null : (
        <LetterPaper
          letter={letter}
          mode={mode}
          heading={STORY_LABEL.letterGot}
          logButton={log.button(currentLine, closing !== null || leaving)}
          closing={closing !== null || leaving}
          onClose={stepGuard(
            guard(() => {
              if (closing !== null) return
              onLetterRead?.()
              go(index + 1)
            }),
            { silent: true },
          )}
        />
      )}
      {log.dialog}
    </>
  )
}

/** 最後の1窓では、押せば終わるので［とばす］を出さない（プロローグは、どこでも飛ばせる） */
function skippable(scene: StoryScene, index: number, total: number): boolean {
  return scene.kind === 'prologue' || index < total - 1
}

/**
 * ぬしの実際の絵が描けてから登場させる。手紙へ飛ばすと、初めて絵を読むのが閉じた後になる。
 * 同じ立ち絵の間は ref を替えない。読み込み中も文送り・スキップは止めない。
 */
function waitForPortrait(box: HTMLSpanElement | null) {
  if (box === null) return
  box.dataset.waiting = ''
  let active = true
  const reveal = () => {
    if (active) delete box.dataset.waiting
  }
  // 体と腕がそろえば登場できる。まばたきの遅れでは待たず、失敗時は MonsterArt が絵文字に替える。
  const parts = box.querySelectorAll<HTMLImageElement>('img:not(.monster-art-blink)')
  void Promise.all(Array.from(parts, (image) => image.decode())).then(reveal, reveal)
  return () => {
    active = false
    delete box.dataset.waiting
  }
}

function monsterOf(who: string, ctx: GameContext): Monster | undefined {
  return ctx.content.monsters.find((m) => m.baseId === who)
}

function partMs(withMonster: boolean, reduced: boolean): number {
  if (reduced) return PART_MS.reduced
  return withMonster ? PART_MS.withMonster : PART_MS.windowOnly
}

/** 名前の札。地の文は付けない */
function SpeakerName({
  line,
  name,
  mode,
}: {
  readonly line: StoryLine
  readonly name: string | undefined
  readonly mode: StorySceneProps['mode']
}) {
  const text = speakerName(line, name)
  if (text === null) return null
  return (
    <span className="st-name">
      <Ruby text={text} mode={mode} />
    </span>
  )
}

/** 旅の始まりに、ゲームの題を出す */
function GameTitle({ ctx }: { readonly ctx: GameContext }) {
  const logo = Object.entries(ctx.content.art.backdrops).find(([, b]) => b.kind === 'logo')
  const url = logo === undefined ? null : backdropUrl(logo[0], ART_URLS)
  return url === null ? null : (
    <img className="st-title" src={url} alt={toPlainText(say(TITLE.gameName))} draggable={false} />
  )
}

/** これまでに読んだ手紙を、左から順に並べる（字の太さの違いに、気づく人だけが気づく） */
function LetterRow({
  letters,
  mode,
}: {
  readonly letters: readonly StoryLetter[]
  readonly mode: DisplayMode
}) {
  return (
    <div className="st-letters" aria-hidden="true">
      {letters.map((letter) => (
        <div key={letter.lines.join()} className="st-letters-one">
          <LetterSheet letter={letter} mode={mode} />
        </div>
      ))}
    </div>
  )
}
