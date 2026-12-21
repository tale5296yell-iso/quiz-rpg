import { describe, expect, it } from 'vitest'
import { ATTACK_STYLES } from '../../game/types.ts'
import { attackVisual } from './attackVisual.ts'

describe('仲間の攻撃の見た目と音', () => {
  it.each(ATTACK_STYLES)('%s の攻撃は元の種類を使う', (attackStyle) => {
    expect(attackVisual({ attackStyle, attacker: null })).toBe(attackStyle)
  })

  it('炎の中でヒノキバだけが遠吠えする', () => {
    expect(attackVisual({ attackStyle: 'fire', attacker: 'hinokiba-volcano' })).toBe('howl')
    expect(attackVisual({ attackStyle: 'fire', attacker: 'gouen-volcano' })).toBe('fire')
    expect(attackVisual({ attackStyle: null, attacker: null })).toBe('strike')
  })
})
