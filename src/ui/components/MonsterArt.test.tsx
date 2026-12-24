import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { MonsterArt } from './MonsterArt.tsx'

it('絵が届かず絵文字で戦う間にも、レアだけにきらめきを重ねる', () => {
  const draw = (glimmer: boolean) =>
    renderToStaticMarkup(
      <MonsterArt
        art={{ emoji: '🐑', image: 'tenshiro' }}
        catalog={{ monsters: {}, backdrops: {} }}
        label="テンシロ"
        placement="battle"
        glimmer={glimmer}
      />,
    )
  expect(draw(true)).toContain('🐑')
  expect(draw(true)).toContain('class="mon-rare"')
  expect(draw(false)).not.toContain('class="mon-rare"')
})
