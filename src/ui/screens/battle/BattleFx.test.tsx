import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ATTACK_STYLES } from '../../../game/types.ts'
import type { Cue } from '../../effects/timeline.ts'
import { BreakFlash, BreakFx, MonsterFx, ScreenFx } from './BattleFx.tsx'
import { EnemyAttack } from './EnemyAttack.tsx'

const attack: Cue = {
  kind: 'attack',
  text: '',
  effect: 'enemyHit',
  amount: 4,
  enemyHp: 8,
  members: [],
  targets: [],
  targetAmounts: [],
  weaknessKnown: false,
  combo: 0,
  prepared: null,
  shield: false,
  charging: false,
  attackKind: 'normal',
  favorite: false,
  attacker: null,
  attackStyle: null,
  praise: null,
  typed: false,
  rare: false,
}

function render(cue: Cue) {
  return renderToStaticMarkup(<MonsterFx cue={cue} cueIndex={1} beaten={false} final={false} />)
}
describe('仲間の攻撃の演出', () => {
  it.each(ATTACK_STYLES)('%s は専用の絵とダメージを1回だけ出す', (attackStyle) => {
    const html = render({ ...attack, attackStyle })
    expect(html).toContain(`bfx-hit-${attackStyle}`)
    expect(html.match(/<svg/g)).toHaveLength(1)
    expect(html.match(/>4<\/b>/g)).toHaveLength(1)
  })
  it('連続攻撃の途中でもヒノキバだけが炎の音波を重ねる', () => {
    const cue: Cue = { ...attack, attackStyle: 'fire', kind: 'attackNext', attackKind: 'double' }
    const wolf = render({ ...cue, attacker: 'hinokiba-volcano' })
    expect(wolf).toContain('bfx-echo')
    expect(wolf).toContain('bfx-hit-big')
    expect(render({ ...cue, attacker: 'gouen-volcano' })).not.toContain('bfx-echo')
  })
  it('相手の番には仲間の攻撃が残らない', () => {
    expect(render({ ...attack, kind: 'enemyAttack', effect: 'memberHit' })).toBe('')
  })
})

it('仲間の個別技の絵には全画面の金色の光を重ねない', () => {
  const skill: Cue = { ...attack, kind: 'skill', effect: 'flash' }
  const ally = {
    name: '2倍',
    caster: 'kinokon-forest',
    recipientIndices: [],
    genres: [],
    durationMs: 1920,
    spellBoost: false,
  } as const
  expect(
    renderToStaticMarkup(<ScreenFx cue={{ ...skill, ally }} cueIndex={0} mode="kanji" />),
  ).toBe('')
  expect(renderToStaticMarkup(<ScreenFx cue={skill} cueIndex={0} mode="kanji" />)).toContain(
    'bfx-flash-gold',
  )
})

describe('敵の予告', () => {
  it.each(['enemyCharge', 'sweepWarning'] as const)(
    '%s は舞台の画布だけで描き、矢印や旧演出を重ねない',
    (kind) => {
      const cue: Cue = { ...attack, kind, effect: 'none' }
      expect(render(cue)).toBe('')
      expect(renderToStaticMarkup(<ScreenFx cue={cue} cueIndex={1} mode="kanji" />)).toBe('')
      const html = renderToStaticMarkup(
        <EnemyAttack baseId="shishiou" warning={kind} timeScale={0.6} />,
      )
      expect(html.match(/<canvas/g)).toHaveLength(1)
      expect(html).toContain('--warning-ms:780ms')
      expect(html).not.toMatch(/bfx-enemy|<svg/)
    },
  )
})

describe('表示する連撃の合計', () => {
  const hits = [
    {
      attacker: 'a',
      attackStyle: 'wind',
      favorite: false,
      amount: 650,
      impactMs: 210,
      enemyHp: 400,
    },
    { attacker: 'b', attackStyle: 'fire', favorite: false, amount: 650, impactMs: 480, enemyHp: 0 },
  ] as const
  const seq = { hits, total: 1300, initialHp: 1050, weakness: true, totalMs: 690, durationMs: 1350 }
  it('連撃は共通の画布1枚で描き、別の軌跡や着弾の絵を重ねない', () => {
    const cue = { ...attack, attack: seq }
    const out = render(cue)
    expect(out.match(/<canvas class="bfx-magic"/g)).toHaveLength(1)
    expect(out).not.toContain('bfx-hit')
    const screen = renderToStaticMarkup(<ScreenFx cue={cue} cueIndex={1} mode="kanji" />)
    expect(screen).toContain('bfx-weak-mark')
    expect(screen).not.toMatch(/bfx-trails|bfx-comet/)
  })
  it('各数字と合計を1回、4桁の光の筋、最後の打撃までの遅延', () => {
    const out = render({ ...attack, attack: seq })
    expect(out).toContain('volley-rays')
    expect(out.match(/>650</g)).toHaveLength(2)
    expect(out.match(/>1,300</g)).toHaveLength(1)
    expect(out).toContain('--reveal:690ms')
    expect(out).toContain('--impact:480ms')
  })
  it.each([{}, { breakReady: true }, { burst: 2 }])(
    'ぬしの上に着弾した分だけを順に残す %o',
    (extra) => {
      const three = [
        { ...hits[0], amount: 95 },
        { ...hits[1], amount: 0, enemyHp: 400 },
        { ...hits[1], amount: 1234, attacker: 'c', impactMs: 690 },
      ]
      for (const landed of [0, 1, 2, 3]) {
        const html = render({
          ...attack,
          landed,
          attack: { ...seq, ...extra, hits: three, total: 1329, combined: true },
        })
        const points = [...html.matchAll(/class="volley-point volley-hit">([0-9]+)</g)]
        expect(points.map((m) => Number(m[1]))).toEqual([95, 0, 1234].slice(0, landed))
        expect(html.match(/>1,329</g)).toHaveLength(1)
        expect(html).toContain('--reveal:690ms')
      }
    },
  )

  it('ぬし戦も単独なら合計と個別を二重に表示しない', () => {
    const out = render({
      ...attack,
      landed: 1,
      attack: { ...seq, hits: hits.slice(0, 1), total: 650, combined: true },
    })
    expect(out).not.toContain('volley-point')
    expect(out.match(/>650</g)).toHaveLength(1)
  })
  it('0ダメージでも満タンになったらブレイクの成立と実ダメージを表示する', () => {
    const out = render({
      ...attack,
      attack: {
        ...seq,
        hits: hits.map((h) => ({ ...h, amount: 0 })),
        total: 0,
        combined: true,
        breakReady: true,
      },
    })
    expect(out).toContain('volley-open')
    expect(out).not.toContain('volley-point')
    expect(out).not.toContain('ブレイク！')
    const flash = renderToStaticMarkup(<BreakFlash onDone={() => {}} />)
    expect(flash).toContain('ブレイク！')
    expect(flash).toContain('break-cracks')
    expect(flash).toContain('break-bolts')
    expect(out).toContain('>0</b>')
    expect(out).not.toContain('volley-zero')
    expect(out).not.toContain('<canvas')
  })
  it('満タンで再開したときと、まだたまっていないときは演出を出さない', () => {
    expect(renderToStaticMarkup(<BreakFx ready />)).toBe('')
    expect(renderToStaticMarkup(<BreakFx ready={false} />)).toBe('')
  })
  it('単独なら合計札を重ねず、0ダメージの列だけに専用の文を表示', () => {
    const single = render({ ...attack, attack: { ...seq, hits: hits.slice(0, 1), total: 650 } })
    expect(single).not.toContain('volley-label')
    expect(single.match(/>650</g)).toHaveLength(1)
    const zero = render({
      ...attack,
      attack: { ...seq, hits: hits.map((h) => ({ ...h, amount: 0 })), total: 0 },
    })
    expect(zero).toContain('volley-zero')
    expect(zero).not.toContain('bfx-hit')
    expect(zero).not.toContain('<canvas')
  })
})
