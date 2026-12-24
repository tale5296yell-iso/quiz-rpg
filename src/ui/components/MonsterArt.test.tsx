import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { MonsterArt } from './MonsterArt.tsx'

it('会話の閉じ目は透明な差分をそのまま重ね、普段の目のマスクを使わない', () => {
  const html = renderToStaticMarkup(
    <MonsterArt
      art={{ emoji: '🦘', image: 'gouen' }}
      catalog={{ monsters: { gouen: { aspect: 0.8 } }, backdrops: {} }}
      label="ゴウエン"
      portrait={{ url: '/talk.webp', aspect: 1, blink: '/talk-blink.webp' }}
    />,
  )
  expect(html).toContain('src="/talk.webp"')
  expect(html).toContain('src="/talk-blink.webp"')
  expect(html).toContain('--eye-mask:none')
  expect(html).toContain('data-calm')
  expect(html).not.toContain('--eye-x')
})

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
