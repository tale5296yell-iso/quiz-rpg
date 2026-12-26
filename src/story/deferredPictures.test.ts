import { expect, it } from 'vitest'
import { DEFERRED_STORY_BASENAMES } from '../../scripts/lib/pwa-files.ts'
import { storyPictures, talkPortraits } from './deferredPictures.ts'
import { talkPictures } from './pictureGroups.ts'

it('初回保存から外す挿絵と、各章で先読みする絵は同じ58枚で、重複しない', () => {
  const names = Object.values(storyPictures)
    .flat()
    .map((url) =>
      url
        .split('/')
        .at(-1)
        ?.replace(/\.webp(?:\?.*)?$/, ''),
    )
  expect(new Set(names).size).toBe(58)
  expect(names.sort()).toEqual([...DEFERRED_STORY_BASENAMES].sort())
})

it.each(Object.entries(talkPictures))('%s の会話の絵を、そのぬしの章で先読みする', (id, pose) => {
  const portrait = talkPortraits.get(id)
  expect(portrait?.url).toContain(`talk-${id}.webp`)
  expect(storyPictures[pose.area]).toContain(portrait?.url)
  if (pose.blink) {
    expect(portrait?.blink).toContain(`talk-${id}-blink.webp`)
    expect(storyPictures[pose.area]).toContain(portrait?.blink)
  } else {
    expect(portrait?.blink).toBeUndefined()
  }
})

it.each(['gouen', 'tamategame', 'shizukazuno'])('%s の会話は戦闘と同じ立ち絵を使う', (id) => {
  expect(talkPortraits.has(id)).toBe(false)
  expect(DEFERRED_STORY_BASENAMES).not.toContain(`talk-${id}`)
})
it('アマツバサは引き続き会話専用の絵を使う', () => {
  expect(talkPortraits.get('amatsubasa')?.url).toContain('talk-amatsubasa.webp')
})
