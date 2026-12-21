import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ATTACK_STYLES } from '../../../game/types.ts'
import type { Cue } from '../../effects/timeline.ts'
import { MonsterFx } from './BattleFx.tsx'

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
  favoriteKnown: false,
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
