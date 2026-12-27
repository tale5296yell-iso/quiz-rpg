import { expect, it } from 'vitest'
import { DEFERRED_STORY_BASENAMES } from '../../scripts/lib/pwa-files.ts'
import { storyPictures } from './deferredPictures.ts'

it('初回保存から外す挿絵と、各章で先読みする絵は同じ55枚で、重複しない', () => {
  const names = Object.values(storyPictures)
    .flat()
    .map((url) =>
      url
        .split('/')
        .at(-1)
        ?.replace(/\.webp(?:\?.*)?$/, ''),
    )
  expect(new Set(names).size).toBe(55)
  expect(names).not.toContain('k3')
  expect(names.sort()).toEqual([...DEFERRED_STORY_BASENAMES].sort())
})

it('ぬしの会話は戦闘の絵を使い、専用の立ち絵を読み込まない', () => {
  expect(DEFERRED_STORY_BASENAMES.filter((name) => name.startsWith('talk-'))).toEqual([])
})
