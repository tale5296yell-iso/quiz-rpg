// 開発用：物語の文の確認の画面（?story。M22 の D10）。pnpm dev:story のときだけ。本番のビルドには入らない。
// はじめは章の一覧：章 → 場面の一覧 → ▶ で、実際の見え方で流す（いその依頼 2026-12-16：エリア → ステージ → 場面と
// 掘っていけるように）。「全部の文」では、全部の場面の文・手紙の段階・図鑑の書き込み・笛の星を1枚に並べる。

import './letter-sample.css'
import { useState } from 'react'
import { toPlainText } from '../data/furigana.ts'
import type { GameContext } from '../game/context.ts'
import type { DisplayMode } from '../game/types.ts'
import { hasStory, StoryPlayer as Scene } from '../story/CastlePlayer.tsx'
import { castleLetter, castlePages } from '../story/castleScript.ts'
import { LetterPaper, LetterSheet } from '../story/LetterPaper.tsx'
import { sceneSteps } from '../story/sceneSteps.ts'
import { WhistleStar } from '../story/WhistleStar.tsx'
import { type LetterStage, STORY_CHAPTERS, STORY_LABEL, STORY_WHISTLE } from '../text/story.ts'
import { STORY_ZUKAN } from '../text/storyZukan.ts'
import { Ruby } from '../ui/components/Ruby.tsx'
import { type StoryScene, sceneId } from '../ui/view/storyView.ts'

const STAGES: readonly LetterStage[] = ['strong', 'thin', 'shaky', 'faint', 'trembling', 'friend']
const pass = (fn: () => void) => () => fn()

function scenesOf(ctx: GameContext): readonly { title: string; scenes: readonly StoryScene[] }[] {
  return [
    {
      title: 'プロローグと 知恵比べ',
      scenes: [
        { kind: 'prologue' },
        ...(['before', 'after', 'again'] as const).map(
          (part): StoryScene => ({ kind: 'tutorial', areaId: 'forest', part }),
        ),
        { kind: 'whistle' },
      ],
    },
    ...ctx.content.areas.map((area) => ({
      title: toPlainText(area.name),
      scenes: [
        { kind: 'entry', areaId: area.id } as const,
        ...area.stages.map((_, stageIndex) => ({
          kind: 'road' as const,
          areaId: area.id,
          stageIndex,
        })),
        { kind: 'boss', areaId: area.id, first: true } as const,
        { kind: 'boss', areaId: area.id, first: false } as const,
        { kind: 'boss', areaId: area.id, first: false, cleared: true } as const,
        { kind: 'won', areaId: area.id } as const,
        { kind: 'ending', areaId: area.id } as const,
      ].filter((s) => hasStory(s) && !(area.id === 'castle' && s.kind === 'ending')),
    })),
  ]
}

/** 場面の名前（一覧のボタン） */
function sceneLabel(scene: StoryScene): string {
  switch (scene.kind) {
    case 'prologue':
      return 'プロローグ'
    case 'tutorial':
      return `知恵比べ（${{ before: '前', after: '後', again: 'もう一度' }[scene.part]}）`
    case 'whistle':
      return '笛の星に気づく'
    case 'entry':
      return 'A 入り口（はじめて押したとき）'
    case 'road':
      return `B 道中：ステージ ${scene.stageIndex + 1}`
    case 'boss':
      return scene.first
        ? 'D ぬしの前（はじめて）'
        : scene.cleared === true
          ? 'D ぬしの前（勝った後に また来た）'
          : 'D ぬしの前（負けて もう一度）'
    case 'won':
      return scene.areaId === 'castle' ? '父さんからの三問と、そのあと' : 'E ぬしに勝った直後'
    case 'ending':
      if (scene.areaId === 'skytemple') return '章の終わり（夜 → 翌朝の鐘）'
      if (scene.areaId === 'darkforest') return '章の終わり（手紙 → 森の出口）'
      return '章の終わり（手紙 → 余韻 → 次の朝の出発）'
  }
}

function CastleText({ scene, mode }: { scene: StoryScene; mode: DisplayMode }) {
  return castlePages(scene).map((page) => {
    if (page.kind === 'letter')
      return <LetterSheet key="castle-letter" letter={castleLetter} mode={mode} />
    if (!page.text) return null
    return (
      <p key={page.id + page.text} className="leading-8">
        {page.who !== '-' && (
          <small className="text-amber-200">
            <Ruby text={page.who} mode={mode} />{' '}
          </small>
        )}
        <Ruby text={page.text} mode={mode} />
      </p>
    )
  })
}
const castleChapters = [
  [139, '魔王との会話から'],
  [146, '小さな木の下'],
  [205, 'こま'],
  [247, '小箱の光'],
  [252, '父の手紙'],
  [263, '帰り道'],
  [319, 'ただいま'],
  [328, 'お母さんとの再会から'],
  [348, 'お母さんと勝負'],
  [367, '星の夜'],
] as const

export default function StoryGallery({ ctx }: { readonly ctx: GameContext }) {
  const [mode, setMode] = useState<DisplayMode>('furigana')
  const params = new URLSearchParams(location.search)
  const from = params.get('castle')
  const round = Number(params.get('round'))
  const [startAt, setStartAt] = useState<number | undefined>(
    // 旧版の帰り道のリンクも、階段を下りたところから開く。
    from === '270' ? 263 : from && from !== 'rematch' ? Number(from) : undefined,
  )
  const [scene, setScene] = useState<StoryScene | null>(
    from === 'rematch'
      ? {
          kind: 'boss',
          areaId: 'castle',
          first: false,
          cleared: true,
          clears: Number.isSafeInteger(round) && round >= 2 ? round - 1 : 1,
        }
      : from && Number(from) >= 79 && Number(from) <= 105
        ? { kind: 'boss', areaId: 'castle', first: true }
        : from
          ? { kind: 'won', areaId: 'castle' }
          : null,
  )
  /** 開いている章（null は章の一覧、'all' は全部の文） */
  const [chapter, setChapter] = useState<string | null>(null)
  /** 場面の一覧で、文を開いている場面 */
  const [peek, setPeek] = useState<string | null>(null)
  const chapters = scenesOf(ctx)
  const opened = chapters.find((c) => c.title === chapter)
  const [letter, setLetter] = useState<{ id: string; stage: LetterStage } | null>(null)
  const open = letter === null ? undefined : STORY_CHAPTERS[letter.id]?.letter
  const whoName = (who: string) =>
    ctx.content.monsters.find((m) => m.baseId === who)?.name ??
    { narration: '（地の文）', iso: 'いそ', mother: 'お母さん', father: 'お父さん' }[who] ??
    who
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-800 p-3 text-stone-100">
      <div
        className="mx-auto flex max-w-[480px] flex-col gap-4"
        inert={scene !== null || letter !== null}
      >
        <h1 className="text-lg font-black">物語の文の確認（開発用。?story）</h1>
        <button
          type="button"
          className="min-h-14 rounded-xl bg-white/90 font-bold text-stone-900"
          onClick={() => setMode(mode === 'kanji' ? 'furigana' : 'kanji')}
        >
          今：{mode === 'kanji' ? '漢字モード' : 'ふりがなモード'}（押すと替わる）
        </button>
        {chapter === null ? (
          <section className="flex flex-col gap-2">
            <h2 className="text-base font-black">章を えらぶ</h2>
            {chapters.map(({ title, scenes }) => (
              <button
                key={title}
                type="button"
                className="min-h-14 rounded-xl bg-amber-200 px-3 text-left font-bold text-stone-900"
                onClick={() => setChapter(title)}
              >
                {title}（{scenes.length} 場面）
              </button>
            ))}
            <button
              type="button"
              className="min-h-14 rounded-xl bg-stone-600 px-3 text-left font-bold"
              onClick={() => setChapter('all')}
            >
              全部の文（手紙・笛の星・図鑑の書き込みも）
            </button>
          </section>
        ) : (
          <button
            type="button"
            className="min-h-14 rounded-xl bg-stone-600 px-3 text-left font-bold"
            onClick={() => {
              setChapter(null)
              setPeek(null)
            }}
          >
            ◀ 章の 一覧へ
          </button>
        )}
        {opened !== undefined ? (
          <section className="flex flex-col gap-2">
            <h2 className="text-base font-black">{opened.title}</h2>
            {opened.scenes.map((s) => (
              <div key={sceneId(s)} className="flex flex-col gap-1 rounded-xl bg-stone-700 p-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="min-h-14 flex-1 rounded-lg bg-amber-200 px-3 text-left font-bold text-stone-900"
                    onClick={() => setScene(s)}
                  >
                    ▶ {sceneLabel(s)}
                  </button>
                  <button
                    type="button"
                    className="min-h-14 rounded-lg bg-stone-500 px-3 font-bold"
                    onClick={() => setPeek(peek === sceneId(s) ? null : sceneId(s))}
                  >
                    {peek === sceneId(s) ? '文を とじる' : '文'}
                  </button>
                </div>
                {s.kind === 'won' && s.areaId === 'castle' && (
                  <div className="grid grid-cols-2 gap-2">
                    {castleChapters.map(([line, name]) => (
                      <button
                        key={line}
                        className="rounded-lg bg-stone-600 p-3"
                        type="button"
                        onClick={() => {
                          setStartAt(line)
                          setScene(s)
                        }}
                      >
                        ▶ {name}
                      </button>
                    ))}
                  </div>
                )}
                {peek === sceneId(s) && <CastleText scene={s} mode={mode} />}
                {peek === sceneId(s)
                  ? sceneSteps(s).map((step, i) =>
                      step.kind === 'letter' || step.kind === 'still' ? (
                        <p
                          key={step.kind === 'letter' ? 'letter' : `${step.art}-${i}`}
                          className="text-amber-200"
                        >
                          {step.kind === 'letter' ? '（手紙）' : '（絵だけを見せる間）'}
                        </p>
                      ) : (
                        <p key={step.line.text} className="leading-8">
                          <small className="text-amber-200">{whoName(step.line.who)}</small>{' '}
                          <Ruby text={step.line.text} mode={mode} />
                        </p>
                      ),
                    )
                  : null}
              </div>
            ))}
          </section>
        ) : null}
        {chapter === 'all' ? (
          <>
            {chapters.map(({ title, scenes }) => (
              <section key={title} className="flex flex-col gap-2">
                <h2 className="text-base font-black">{title}</h2>
                {scenes.map((s) => (
                  <div key={sceneId(s)} className="rounded-xl bg-stone-700 p-3">
                    <button
                      type="button"
                      className="mb-1 min-h-14 rounded-lg bg-amber-200 px-3 font-bold text-stone-900"
                      onClick={() => setScene(s)}
                    >
                      ▶ {sceneId(s)}
                    </button>
                    <CastleText scene={s} mode={mode} />
                    {sceneSteps(s).map((step, i) =>
                      step.kind === 'letter' || step.kind === 'still' ? (
                        <p
                          key={step.kind === 'letter' ? 'letter' : `${step.art}-${i}`}
                          className="text-amber-200"
                        >
                          {step.kind === 'letter' ? '（手紙）' : '（絵だけを見せる間）'}
                        </p>
                      ) : (
                        <p key={step.line.text} className="leading-8">
                          <small className="text-amber-200">{whoName(step.line.who)}</small>{' '}
                          <Ruby text={step.line.text} mode={mode} />
                        </p>
                      ),
                    )}
                  </div>
                ))}
              </section>
            ))}
            <section className="flex flex-col gap-3">
              <h2 className="text-base font-black">手紙（{STAGES.length}段階で見くらべる）</h2>
              {Object.entries(STORY_CHAPTERS).map(([id, c]) => (
                <div key={id} className="flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-2">
                    {STAGES.map((stage) => (
                      <button
                        key={stage}
                        type="button"
                        className="min-h-14 rounded-lg bg-amber-200 font-bold text-stone-900"
                        onClick={() => setLetter({ id, stage })}
                      >
                        {id}・{stage}
                      </button>
                    ))}
                  </div>
                  <LetterSheet letter={c.letter} mode={mode} />
                </div>
              ))}
            </section>
            <section>
              <h2 className="text-base font-black">笛の星</h2>
              <div className="flex flex-wrap gap-3 py-3">
                {[0, 0.25, 0.5, 0.9, 1].map((fill) => (
                  <WhistleStar key={fill} fill={fill} className="!w-[130px]" />
                ))}
              </div>
              {Object.entries(STORY_WHISTLE).map(([key, text]) => (
                <p key={key} className="leading-8">
                  <Ruby text={text} mode={mode} />
                </p>
              ))}
            </section>
            <section>
              <h2 className="text-base font-black">図鑑の お父さんの書き込み</h2>
              {Object.entries(STORY_ZUKAN).map(([id, text]) => (
                <p key={id} className="leading-8">
                  <small className="text-amber-200">{whoName(id)}</small>{' '}
                  <Ruby text={text} mode={mode} />
                </p>
              ))}
            </section>
          </>
        ) : null}
      </div>
      {scene !== null ? (
        <Scene
          key={sceneId(scene)}
          scene={scene}
          gallery
          startAt={startAt}
          ctx={ctx}
          mode={mode}
          guard={pass}
          onDone={() => {
            setStartAt(undefined)
            setScene(null)
          }}
        />
      ) : null}
      {letter !== null && open !== undefined ? (
        <LetterPaper
          letter={{
            ...open,
            chapter: open.stage === letter.stage ? open.chapter : 0,
            stage: letter.stage,
          }}
          mode={mode}
          heading={STORY_LABEL.letterGot}
          onClose={() => setLetter(null)}
        />
      ) : null}
    </div>
  )
}
