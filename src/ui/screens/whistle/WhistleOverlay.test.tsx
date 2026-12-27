import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import art from '../../../data/art.json'
import monsters from '../../../data/monsters.json'
import { ArtCatalogSchema, MonsterSchema } from '../../../data/schema.ts'
import type { WhistleResult } from '../../view/whistleView.ts'
import { WhistleOverlay } from './WhistleOverlay.tsx'

vi.mock('../../effects/useReducedMotion.ts', () => ({ useReducedMotion: () => true }))

const catalog = ArtCatalogSchema.parse(art)
it.each([
  ['kinokon', 'zako', art.monsters.kinokon.battleScale],
  ['yoyon', 'zako', art.monsters.yoyon.battleScale],
  ['hamugia', 'zako', 1],
  ['ookiba', 'zako', art.monsters.ookiba.battleScale],
  ['tenshiro', 'rare', art.monsters.tenshiro.battleScale],
  ['amatsubasa', 'boss', 1.75],
] as const)('呼び笛で現れる %s は影絵の段階から結果と同じ枠に収める', (image, kind, scale) => {
  const monster = MonsterSchema.parse(monsters.find((m) => m.art.image === image))
  const result: WhistleResult = {
    key: image,
    areaId: 'forest',
    monster,
    kind,
    first: false,
    isNew: true,
    expGained: 0,
    shardsGained: 0,
    levelFrom: 0,
    levelTo: 33,
    attack: { was: '1.00', rate: '1.00' },
    bondFrom: 0,
    bondTo: 0,
    nextBondIn: 1,
    inParty: false,
    runNote: null,
    cost: 30,
    shards: 0,
    field: null,
    upgrade: false,
  }
  const html = renderToStaticMarkup(
    <WhistleOverlay
      result={result}
      catalog={catalog}
      story={null}
      mode="furigana"
      onDone={() => {}}
    />,
  )
  expect(html).toContain('wh-mon-shadow')
  expect(html).toContain(`--wh-scale:${scale}`)
  expect(html).toContain(`--wh-aspect:${art.monsters[image].aspect}`)
  expect(html).toContain('wh-card')
})
