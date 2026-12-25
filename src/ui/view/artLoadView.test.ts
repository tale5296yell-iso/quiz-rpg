import { describe, expect, it } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { battleOf, enter, runOf, veteran } from '../../../tests/fixtures/play.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { Area, ArtCatalog, Monster } from '../../data/schema.ts'
import { newSave } from '../../game/save.ts'
import {
  activeMemberIds,
  artPrefetchUrls,
  encounterBlocked,
  encounterKey,
  growBlocked,
  memberDecodeUrls,
} from './artLoadView.ts'
import { monsterFaceView } from './artView.ts'

const missions = [
  { kind: 'noMiss' as const },
  { kind: 'quick' as const, questions: 9 },
  { kind: 'combo' as const, combo: 2 },
]
const area = (id: string, order: number, ids: string[]): Area => ({
  id,
  order,
  name: id,
  theme: ['ikimono'],
  stages: [{ zakoCount: 1, monsterIds: ids, missions }],
  bossId: ids[0] ?? '',
})
const areas = [area('forest', 1, ['kino']), area('cave', 2, ['tako', 'kani'])]
const eyes = { x: 0.5, y: 0.3, rx: 0.1, ry: 0.05 }
const catalog: ArtCatalog = {
  monsters: { kino: { aspect: 1, eyes }, tako: { aspect: 1, eyes }, kani: { aspect: 1, eyes } },
  backdrops: {},
}
const art = (image: string): Monster['art'] => ({ emoji: '🐾', image })
const monsterById = new Map<string, Pick<Monster, 'art'>>([
  ['kino', { art: art('kino') }],
  ['tako', { art: art('tako') }],
  ['kani', { art: art('kani') }],
])
const urls: Record<string, string> = {
  'monsters/kino': '/kino.webp',
  'monsters/kino-blink': '/kino-blink.webp',
  'monsters/tako': '/tako.webp',
  'monsters/tako-blink': '/tako-blink.webp',
  'monsters/kani': '/kani.webp',
  'monsters/kani-blink': '/kani-blink.webp',
}
const deferredImages = ['kani', 'tako']

function player(id: string, party: string[], owned: string[] = party): Save {
  const base = newSave({ id, now: 0, name: id, difficulty: 'normal', display: 'kanji' })
  return {
    ...base,
    progress: {
      ...base.progress,
      party,
      companions: owned.map((c) => ({ id: c, exp: 0, visits: 1 })),
    },
  }
}

const input = (players: Save[], current: Save | null) => ({
  players,
  current,
  areas,
  monsterById,
  catalog,
  urls,
  deferredImages,
})

describe('artPrefetchUrls（案B の 4.3）', () => {
  const mom = player('mom', ['tako'])
  const kid = player('kid', ['kani'])

  it('だれも選ぶ前でも、家族全員の今つれている仲間の通常の顔だけを読む（0番）', () => {
    expect(artPrefetchUrls(input([mom, kid], null))).toEqual(['/tako.webp', '/kani.webp'])
  })

  it('1人を選んでも、もう1人の顔は先頭に残る（0番 → 顔ぶれの差分 → 行けるエリア）', () => {
    const got = artPrefetchUrls(input([mom, kid], mom))
    expect(got.slice(0, 2)).toEqual(['/tako.webp', '/kani.webp'])
    expect(got).toContain('/tako-blink.webp')
    expect(got.indexOf('/tako-blink.webp')).toBeGreaterThan(1)
  })

  it('先に保存にある絵（森の子）は読まない・重複しない', () => {
    const forestKid = player('f', ['kino', 'tako'])
    const got = artPrefetchUrls(input([forestKid], forestKid))
    expect(got).not.toContain('/kino.webp')
    expect(new Set(got).size).toBe(got.length)
  })

  it('冒険の途中で こうたい した子（run.members だけにいる子）の顔も0番に入れる', () => {
    const base = player('kid2', ['tako'], ['tako', 'kani'])
    const swapped: Save = {
      ...base,
      run: {
        areaId: 'cave',
        mode: 'stage',
        stageIndex: 0,
        zakoIds: [],
        defeatedCount: 0,
        members: [{ id: 'kani', hp: 10, cooldown: 0 }],
        startExp: [],
        spellCooldowns: {},
        skillUses: 0,
        readyIdle: 0,
        combo: 0,
        recentQuestionIds: [],
        questionsAnswered: 0,
        damageTaken: 0,
        bestComboInRun: 0,
        stageAnswers: [],
        stageShards: 0,
        battle: null,
        rngState: 1,
      },
    }
    expect(activeMemberIds(swapped)).toEqual(['kani', 'tako'])
    expect(artPrefetchUrls(input([swapped], null))).toEqual(['/kani.webp', '/tako.webp'])
  })
})

describe('memberDecodeUrls', () => {
  it('顔ぶれと控えの、先に保存しない絵（通常 → 差分）', () => {
    const p = player('p', ['tako'], ['tako', 'kani', 'kino'])
    expect(memberDecodeUrls(p, deferredImages, monsterById, catalog, urls)).toEqual([
      '/tako.webp',
      '/kani.webp',
      '/tako-blink.webp',
      '/kani-blink.webp',
    ])
  })
})

describe('戦闘の写し（4.4）', () => {
  it('まだ decode できていない、先に保存しない絵と、失敗した絵を写す', () => {
    const blocked = encounterBlocked(['/tako.webp', '/kani.webp'], new Set(['/tako.webp']), [
      '/x.webp',
    ])
    expect(blocked).toEqual(['/kani.webp', '/x.webp'])
  })

  it('出会いの間は増えるだけ。変わらなければ同じ配列', () => {
    const blocked = ['/a.webp']
    expect(growBlocked(blocked, [])).toBe(blocked)
    expect(growBlocked(blocked, ['/a.webp'])).toBe(blocked)
    expect(growBlocked(blocked, ['/b.webp'])).toEqual(['/a.webp', '/b.webp'])
  })

  it('勝利演出では同じ絵を保ち、同じ敵との次の戦闘では取り直す', () => {
    const save = enter(veteran(0), fixtureContext('full'))
    const run = runOf(save)
    const battle = battleOf(save)
    const defeatedCount = run.defeatedCount + 1
    const won = { ...battle, phase: 'won' as const }
    const key = encounterKey(save)
    expect(key).not.toBeNull()
    expect(encounterKey({ ...save, run: { ...run, defeatedCount, battle: won } })).toBe(key)
    expect(encounterKey({ ...save, run: { ...run, defeatedCount } })).not.toBe(key)
    // ぬしに勝っても倒したザコの数は変わらない
    const boss = { ...battle, isBoss: true }
    expect(encounterKey({ ...save, run: { ...run, battle: { ...boss, phase: 'won' } } })).toBe(
      encounterKey({ ...save, run: { ...run, battle: boss } }),
    )
  })

  it('出会いのキーは、戦闘でなければ null', () => {
    expect(encounterKey(player('p', []))).toBeNull()
  })
})

describe('monsterFaceView は通常の絵1枚で決める（重点レビュー2回目 P1-1）', () => {
  it('目閉じだけが読めなくても、顔は絵で出す', () => {
    const view = monsterFaceView(art('tako'), catalog, urls, ['/tako-blink.webp'])
    expect(view.kind).toBe('image')
  })
  it('通常の絵が読めなければ絵文字', () => {
    expect(monsterFaceView(art('tako'), catalog, urls, ['/tako.webp']).kind).toBe('emoji')
  })
})

describe('ステージ地図と木札の先読み', () => {
  const child = player('kid', [])
  const routePictures = {
    cave: ['洞窟の地図', '洞窟の札'],
    ruins: ['遺跡の地図', '遺跡の札'],
    castle: ['城の地図', '城の札'],
  }
  const save = { ...child, progress: { ...child.progress, clearedAreaIds: ['forest', 'cave'] } }
  const params = {
    ...input([save], save),
    areas: [...areas, area('ruins', 3, []), area('castle', 4, [])],
    routePictures,
  }
  it('プレイヤーを選ぶまで地図を読まず、解放済みの地図と札だけを攻略中の章から読む', () => {
    expect(artPrefetchUrls({ ...params, current: null })).toEqual([])
    const plan = artPrefetchUrls({ ...params, selectedAreaId: 'castle' })
    expect(plan.filter((url) => !url.includes('/'))).toEqual([
      ...routePictures.ruins,
      ...routePictures.cave,
    ])
  })
  it('選んだ章の地図と札は攻略中の章や挿絵より先に一度だけ読む', () => {
    const plan = artPrefetchUrls({
      ...params,
      selectedAreaId: 'cave',
      storyPictures: { cave: ['洞窟の挿絵'] },
    })
    expect(plan.slice(0, 5)).toEqual([...routePictures.cave, ...routePictures.ruins, '洞窟の挿絵'])
    expect(new Set(plan).size).toBe(plan.length)
  })
})

describe('物語の挿絵の先読み', () => {
  const storyPictures = { cave: ['洞窟'], ruins: ['遺跡'], castle: ['城'] }
  const child = player('kid', [])
  function plan(clearedAreaIds: string[], selectedAreaId?: string) {
    const save = { ...child, progress: { ...child.progress, clearedAreaIds } }
    return artPrefetchUrls({
      ...input([save], save),
      areas: [...areas, area('ruins', 3, []), area('castle', 4, [])],
      storyPictures,
      selectedAreaId: selectedAreaId ?? null,
    }).filter((url) => !url.includes('/'))
  }
  it('今の章と次の章を用意し、その先の絵はまだ読まない', () => {
    expect(plan([], 'castle')).toEqual(['洞窟'])
    expect(plan(['forest'])).toEqual(['洞窟', '遺跡'])
    expect(plan(['forest', 'cave'])).toEqual(['遺跡', '城', '洞窟'])
  })
  it('読了後も選んだ章が先頭で、家族を選ぶ前には挿絵を読まない', () => {
    expect(plan(['forest', 'cave', 'ruins', 'castle'], 'castle')).toEqual(['城', '洞窟', '遺跡'])
    expect(artPrefetchUrls({ ...input([child], null), storyPictures })).toEqual([])
  })
})
