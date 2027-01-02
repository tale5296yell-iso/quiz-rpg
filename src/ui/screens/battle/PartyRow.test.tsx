import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { fixtureContext } from '../../../../tests/fixtures/content.ts'
import { answerRight, choose, enter, veteran } from '../../../../tests/fixtures/play.ts'
import type { AttackSequence } from '../../effects/attackSequence.ts'
import { buildTimeline, type Cue, cueAt } from '../../effects/timeline.ts'
import { battleView } from '../../view/battleView.ts'
import { PartyRow } from './PartyRow.tsx'

const ctx = fixtureContext('full')
const party = ['kinokon-forest', 'mokomoko-forest', 'donguri-forest'] as const
const asked = choose(enter(veteran(0, party), ctx, 7), ctx)
const view = battleView(asked, ctx)
const attack = buildTimeline(asked, answerRight(asked, ctx), ctx).find((c) => c.kind === 'attack')
if (!view || !attack) throw new Error('攻撃の場面がありません')
const members = view.members

// 顔の並びと着弾順を変え、攻撃しない真ん中の仲間には数字が出ないことも確かめる。
const volley: AttackSequence = {
  combined: true,
  initialHp: 1500,
  total: 1234,
  weakness: false,
  totalMs: 660,
  durationMs: 1440,
  hits: [
    {
      attacker: party[2],
      attackStyle: 'wind',
      favorite: false,
      amount: 1234,
      impactMs: 408,
      enemyHp: 266,
    },
    {
      attacker: party[0],
      attackStyle: 'fire',
      favorite: false,
      amount: 0,
      impactMs: 660,
      enemyHp: 266,
    },
  ],
}

function render(cue: Cue | null) {
  return renderToStaticMarkup(
    <PartyRow
      members={members}
      catalog={ctx.content.art}
      cue={cue}
      cueIndex={1}
      mode="kanji"
      onFace={vi.fn(() => vi.fn())}
      sweepComing={false}
      foreseen={null}
    />,
  )
}

function descriptions(html: string) {
  const damage = /aria-description="([^"]+)"/g
  expect(html).not.toContain('face-strike-damage')
  return html
    .split('data-member="')
    .slice(1)
    .flatMap((column) => {
      const id = column.split('"')[0]
      return Array.from(column.matchAll(damage), (m) => [id, m[1]])
    })
}

describe('ぬし戦で仲間が与えたダメージ', () => {
  it('顔に数字は重ねず、着弾した仲間にだけ読み上げ用の説明を残す', () => {
    const cues = [{ ...attack, attack: volley }]
    expect(descriptions(render(cueAt(cues, 0)))).toEqual([])
    expect(descriptions(render(cueAt(cues, 0, 1)))).toEqual([[party[2], '1234 ダメージ']])
    expect(descriptions(render(cueAt(cues, 0, 2)))).toEqual([
      [party[0], '0 ダメージ'],
      [party[2], '1234 ダメージ'],
    ])
    expect(descriptions(render(cueAt(cues, 1)))).toEqual([])
  })

  it('単独・全員0・通常戦では顔に攻撃の数字を出さない', () => {
    const single = { ...volley, hits: volley.hits.slice(0, 1) }
    const zero = { ...volley, total: 0, hits: volley.hits.map((hit) => ({ ...hit, amount: 0 })) }
    for (const seq of [single, zero, { ...volley, combined: false }]) {
      const cue = { ...attack, attack: seq, landed: seq.hits.length }
      expect(descriptions(render(cue))).toEqual([])
    }
  })

  it('敵の番には受けたダメージだけを出す', () => {
    const html = render({
      ...attack,
      kind: 'enemyAttack',
      effect: 'memberHit',
      attack: undefined,
      targets: [party[1]],
      targetAmounts: [7],
      amount: 7,
    })
    expect(html).not.toContain('face-strike-damage')
    expect(html).toMatch(/face-dmg"[^>]*>7</)
  })
})
