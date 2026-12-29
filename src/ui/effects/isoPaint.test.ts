import { expect, it, vi } from 'vitest'
import { fixtureContext } from '../../../tests/fixtures/content.ts'
import { battleOf, choose, enter, runOf, veteran } from '../../../tests/fixtures/play.ts'
import { isoTargets, playIso } from './isoPaint.ts'
import { buildTimeline, type IsoCast } from './timeline.ts'

const ctx = fixtureContext('full')
const saved = enter(veteran(), ctx, 7)
const battle = battleOf(choose(saved, ctx, 'ikimono'))
const members = runOf(saved).members
const options = battle.genreOptions
const first = members[0]
if (!first) throw new Error('仲間がいません')

it('二つ消しの光は表示順のうち実際に消した選択肢だけに出す', () => {
  const order = battle.current?.choiceOrder
  if (!order?.[1] || !order[2]) throw new Error('選択肢が足りません')
  const event = { type: 'spellCast', spell: 'futatsukeshi', removed: [order[2], order[1]] } as const
  expect(
    isoTargets(
      { members, options, event: { ...event, removed: [...event.removed] } },
      battle,
      members,
    ),
  ).toEqual([1, 2])
})
it('分け合いは渡す側から受け取る側へ。回復と潮は実際に変わった子だけ', () => {
  const before = [
    { ...first, id: 'a', hp: 1, cooldown: 3 },
    { ...first, id: 'b', hp: 8, cooldown: 2 },
    { ...first, id: 'c', hp: 5, cooldown: 0 },
  ]
  const after = before.map((m) => ({
    ...m,
    hp: m.id === 'c' ? 5 : 4,
    cooldown: m.id === 'b' ? 1 : m.cooldown,
  }))
  const targets = (event: IsoCast['event']) =>
    isoTargets({ members: before, options, event }, battle, after)
  expect(targets({ type: 'spellCast', spell: 'wakeai' })).toEqual(['b', 'a'])
  expect(targets({ type: 'spellCast', spell: 'iyashi', healed: 3 })).toEqual(['a'])
  expect(targets({ type: 'spellCast', spell: 'shionoaizu' })).toEqual(['b'])
  expect(targets({ type: 'spellCast', spell: 'koutai', out: 'c', in: 'd' })).toEqual(['d'])
  expect(targets({ type: 'spellCast', spell: 'attakasupu', targetId: 'c', healed: 5 })).toEqual([
    'c',
  ])
})
it('サービス問題は星が下がった札、選び星は差し替えた札だけ', () => {
  const before = options.map((o) => ({ ...o, stars: 2 as const }))
  const genreOptions = before.map((o, i) => (i === 1 ? { ...o, stars: 1 as const } : o))
  const targets = (event: IsoCast['event']) =>
    isoTargets({ members, options: before, event }, { ...battle, genreOptions }, members)
  expect(targets({ type: 'spellCast', spell: 'saabisu', lowered: 1 })).toEqual([1])
  const slot = genreOptions[2]
  if (!slot) throw new Error('札が足りません')
  expect(
    targets({ type: 'spellCast', spell: 'erabiboshi', from: 'ikimono', genre: slot.genre }),
  ).toEqual([2])
})
it('潮の合図の演出開始時に短縮された待ち時間を使う', () => {
  const run = runOf(saved)
  const before = { ...saved, run: { ...run, members: [{ ...first, cooldown: 2 }] } }
  const [cue] = buildTimeline(
    before,
    {
      ...saved,
      run: { ...run, members: [{ ...first, cooldown: 1 }] },
      events: [{ type: 'spellCast', spell: 'shionoaizu' }],
    },
    ctx,
  )
  if (!cue?.iso) throw new Error('潮の合図の演出がありません')
  expect(isoTargets(cue.iso, battleOf(saved), cue.members)).toEqual([first.id])
})

it('守りの盾は縁だけを初回にぼかし、粒を描くときは原画を再利用する', () => {
  const drawImage = vi.fn()
  function context() {
    return new Proxy(
      { drawImage, shadowBlur: 0 },
      {
        get: (target, key) => Reflect.get(target, key) ?? (() => ({ addColorStop: () => {} })),
      },
    )
  }
  const main = context()
  const art = context()
  const layer = { getContext: () => art }
  const createElement = vi.fn(() => layer)
  const canvas = {
    getContext: () => main,
    closest: () => ({ querySelectorAll: () => [], querySelector: () => null }),
    getBoundingClientRect: () => ({ width: 800, height: 1280 }),
  } as unknown as HTMLCanvasElement
  let frame: FrameRequestCallback = () => {}
  vi.stubGlobal('Path2D', class {})
  vi.stubGlobal('window', { devicePixelRatio: 2, matchMedia: () => ({ matches: false }) })
  vi.stubGlobal('document', { createElement })
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => {
    frame = f
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', () => {})
  try {
    const ctl = new AbortController()
    const cast: IsoCast = { members, options, event: { type: 'spellCast', spell: 'mamorinotate' } }
    playIso(canvas, cast, battle, members, 0, 1000, ctl.signal)
    for (const t of [100, 500, 900]) frame(t)
    ctl.abort()
    expect(createElement).toHaveBeenCalledTimes(1)
    expect(drawImage.mock.calls.map((call) => call[0])).toEqual([layer, layer, layer])
    expect(main.shadowBlur).toBe(0)
  } finally {
    vi.unstubAllGlobals()
  }
})
