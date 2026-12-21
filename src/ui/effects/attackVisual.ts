import type { AttackStyle } from '../../game/types.ts'
import type { Cue } from './timeline.ts'

/** 攻撃の見た目と効果音で共用。ヒノキバの炎だけは遠吠えに合わせる。相性や保存値は変えない。 */
export function attackVisual(cue: Pick<Cue, 'attackStyle' | 'attacker'>): AttackStyle | 'howl' {
  if (cue.attackStyle === 'fire' && cue.attacker === 'hinokiba-volcano') return 'howl'
  return cue.attackStyle ?? 'strike'
}
