// 場面を、出す順の並び（会話の窓と手紙）にする（M22 の D2・D4）。純粋関数。

import {
  PROLOGUE,
  STORY_CHAPTERS,
  STORY_TUTORIAL,
  type StoryLetter,
  type StoryLine,
} from '../text/story.ts'
import type { StoryScene } from '../ui/view/storyView.ts'

export type SceneStep =
  | {
      readonly kind: 'talk'
      readonly line: StoryLine /** 紙芝居の何枚目か */
      readonly page: number
    }
  | { readonly kind: 'letter'; readonly letter: StoryLetter }

const talk = (lines: readonly StoryLine[], page = 0): SceneStep[] =>
  lines.map((line) => ({ kind: 'talk', line, page }))

export function sceneSteps(scene: StoryScene): readonly SceneStep[] {
  if (scene.kind === 'prologue') return PROLOGUE.flatMap((lines, page) => talk(lines, page))
  if (scene.kind === 'tutorial') return talk(STORY_TUTORIAL[scene.part])
  const chapter = STORY_CHAPTERS[scene.areaId]
  if (chapter === undefined) return []
  switch (scene.kind) {
    case 'entry':
      return talk(chapter.entry)
    case 'road': {
      const line = chapter.road[scene.stageIndex] ?? null
      return line === null ? [] : talk([line])
    }
    case 'boss':
      return scene.first
        ? [
            ...talk(chapter.boss),
            { kind: 'letter', letter: chapter.letter },
            ...talk([chapter.afterLetter]),
          ]
        : talk([chapter.bossShort])
  }
}

/** ［とばす］を出すか：2窓以上。キノコンの会話は飛ばせない（story.md 5章） */
export function canSkip(scene: StoryScene): boolean {
  if (scene.kind === 'tutorial') return false
  return sceneSteps(scene).filter((s) => s.kind === 'talk').length >= 2
}

/** 飛ばした先：手紙がまだなら手紙（必ず1回は開く）、なければ終わり（null） */
export function skipTo(steps: readonly SceneStep[], index: number): number | null {
  const letter = steps.findIndex((s) => s.kind === 'letter')
  return letter > index ? letter : null
}
